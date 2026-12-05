import { useCallback, useEffect, useRef, useState } from 'react';
import type { ScamAnalysisResult } from '../types.ts';

export type LiveVoiceName = 'Kore' | 'Zephyr' | 'Puck' | 'Charon' | 'Fenrir';

export type LiveSessionState =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'speaking'
  | 'error';

export interface LiveTranscriptTurn {
  id: string;
  role: 'user' | 'advisor';
  text: string;
}

interface ServerWsMessage {
  type: 'ready' | 'audio' | 'input_transcript' | 'output_transcript' | 'interrupted' | 'turn_complete' | 'closed' | 'error';
  audio?: string;
  text?: string;
  message?: string;
  voiceName?: string;
}

const TARGET_INPUT_SAMPLE_RATE = 16000;
const OUTPUT_SAMPLE_RATE = 24000;

function downsampleFloat32(
  input: Float32Array,
  inputSampleRate: number,
  targetSampleRate: number
): Float32Array {
  if (inputSampleRate === targetSampleRate) {
    return input;
  }
  const ratio = inputSampleRate / targetSampleRate;
  const newLength = Math.max(1, Math.round(input.length / ratio));
  const result = new Float32Array(newLength);
  for (let i = 0; i < newLength; i++) {
    const srcIndex = i * ratio;
    const low = Math.floor(srcIndex);
    const high = Math.min(low + 1, input.length - 1);
    const frac = srcIndex - low;
    result[i] = input[low] * (1 - frac) + input[high] * frac;
  }
  return result;
}

function float32ToPcm16Base64(floatSamples: Float32Array): string {
  const buffer = new ArrayBuffer(floatSamples.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < floatSamples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, floatSamples[i]));
    const int16 = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    view.setInt16(i * 2, int16, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...sub);
  }
  return btoa(binary);
}

function base64Pcm24kToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const float32 = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

export function useLiveVoiceAdvisor(analysis: ScamAnalysisResult | null) {
  const [sessionState, setSessionState] = useState<LiveSessionState>('idle');
  const [isMuted, setIsMuted] = useState(false);
  const [voiceName, setVoiceName] = useState<LiveVoiceName>('Kore');
  const [micLevel, setMicLevel] = useState(0);
  const [transcript, setTranscript] = useState<LiveTranscriptTurn[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const zeroGainRef = useRef<GainNode | null>(null);

  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const isMutedRef = useRef<boolean>(false);
  const sessionReadyRef = useRef<boolean>(false);
  const closingIntentionallyRef = useRef<boolean>(false);
  const turnOpenRef = useRef<{ user: boolean; advisor: boolean }>({
    user: false,
    advisor: false,
  });

  const clearPlaybackQueue = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // already stopped
      }
      try {
        src.disconnect();
      } catch {
        // ignore
      }
    }
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
  }, []);

  const teardownMediaAndSocket = useCallback(
    (notifyServerStop: boolean) => {
      sessionReadyRef.current = false;
      clearPlaybackQueue();

      if (processorRef.current) {
        try {
          processorRef.current.disconnect();
        } catch {
          // ignore
        }
        processorRef.current.onaudioprocess = null;
        processorRef.current = null;
      }

      if (sourceNodeRef.current) {
        try {
          sourceNodeRef.current.disconnect();
        } catch {
          // ignore
        }
        sourceNodeRef.current = null;
      }

      if (zeroGainRef.current) {
        try {
          zeroGainRef.current.disconnect();
        } catch {
          // ignore
        }
        zeroGainRef.current = null;
      }

      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
        streamRef.current = null;
      }

      if (inputCtxRef.current) {
        void inputCtxRef.current.close().catch(() => {});
        inputCtxRef.current = null;
      }

      if (outputCtxRef.current) {
        void outputCtxRef.current.close().catch(() => {});
        outputCtxRef.current = null;
      }

      const ws = wsRef.current;
      wsRef.current = null;
      if (ws) {
        try {
          if (notifyServerStop && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'stop' }));
          }
          if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
            ws.close();
          }
        } catch {
          // ignore
        }
      }

      setMicLevel(0);
    },
    [clearPlaybackQueue]
  );

  const playPcm24kChunk = useCallback((base64Audio: string) => {
    const outputCtx = outputCtxRef.current;
    if (!outputCtx) return;

    const floatSamples = base64Pcm24kToFloat32(base64Audio);
    if (floatSamples.length === 0) return;

    const audioBuffer = outputCtx.createBuffer(1, floatSamples.length, OUTPUT_SAMPLE_RATE);
    audioBuffer.getChannelData(0).set(floatSamples);

    const source = outputCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(outputCtx.destination);

    const now = outputCtx.currentTime;
    const startAt = Math.max(now, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + audioBuffer.duration;

    activeSourcesRef.current.add(source);
    setSessionState('speaking');

    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0 && sessionReadyRef.current) {
        setSessionState('listening');
      }
    };
  }, []);

  const appendTranscript = useCallback((role: 'user' | 'advisor', chunk: string) => {
    if (!chunk) return;
    setTranscript((prev) => {
      const shouldAppend =
        role === 'user'
          ? turnOpenRef.current.user && prev[prev.length - 1]?.role === 'user'
          : turnOpenRef.current.advisor && prev[prev.length - 1]?.role === 'advisor';

      if (shouldAppend) {
        const updated = [...prev];
        const last = updated[updated.length - 1];
        updated[updated.length - 1] = {
          ...last,
          text: `${last.text}${chunk}`,
        };
        return updated;
      }

      if (role === 'user') {
        turnOpenRef.current = { user: true, advisor: false };
      } else {
        turnOpenRef.current = { user: false, advisor: true };
      }

      return [
        ...prev,
        {
          id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role,
          text: chunk.trimStart(),
        },
      ];
    });
  }, []);

  const startSession = useCallback(async () => {
    if (sessionState === 'connecting' || sessionState === 'listening' || sessionState === 'speaking') {
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setErrorMessage('Microphone access is not supported in this browser.');
      setSessionState('error');
      return;
    }

    setErrorMessage(null);
    setSessionState('connecting');
    setIsMuted(false);
    isMutedRef.current = false;
    closingIntentionallyRef.current = false;
    turnOpenRef.current = { user: false, advisor: false };

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: TARGET_INPUT_SAMPLE_RATE });
      const outputCtx = new AudioContext({ sampleRate: OUTPUT_SAMPLE_RATE });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;

      await Promise.all([
        inputCtx.state === 'suspended' ? inputCtx.resume() : Promise.resolve(),
        outputCtx.state === 'suspended' ? outputCtx.resume() : Promise.resolve(),
      ]);

      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${wsProtocol}//${window.location.host}/ws/live-advisor`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'start',
            voiceName,
            scamCategory: analysis?.scam_category,
            summary: analysis?.summary,
            requestedAction: analysis?.requested_action,
          })
        );
      };

      ws.onmessage = (event) => {
        let msg: ServerWsMessage;
        try {
          msg = JSON.parse(String(event.data)) as ServerWsMessage;
        } catch {
          return;
        }

        if (msg.type === 'ready') {
          sessionReadyRef.current = true;
          setSessionState('listening');
          return;
        }

        if (msg.type === 'audio' && msg.audio) {
          playPcm24kChunk(msg.audio);
          return;
        }

        if (msg.type === 'input_transcript' && msg.text) {
          appendTranscript('user', msg.text);
          return;
        }

        if (msg.type === 'output_transcript' && msg.text) {
          appendTranscript('advisor', msg.text);
          return;
        }

        if (msg.type === 'interrupted') {
          clearPlaybackQueue();
          turnOpenRef.current.advisor = false;
          if (sessionReadyRef.current) {
            setSessionState('listening');
          }
          return;
        }

        if (msg.type === 'turn_complete') {
          turnOpenRef.current.advisor = false;
          if (activeSourcesRef.current.size === 0 && sessionReadyRef.current) {
            setSessionState('listening');
          }
          return;
        }

        if (msg.type === 'error') {
          setErrorMessage(msg.message || 'Live voice session encountered an error.');
          setSessionState('error');
          closingIntentionallyRef.current = true;
          teardownMediaAndSocket(false);
          return;
        }

        if (msg.type === 'closed') {
          if (!closingIntentionallyRef.current) {
            setSessionState('idle');
            teardownMediaAndSocket(false);
          }
        }
      };

      ws.onerror = () => {
        if (!closingIntentionallyRef.current) {
          setErrorMessage('Could not maintain the live voice WebSocket connection.');
          setSessionState('error');
          teardownMediaAndSocket(false);
        }
      };

      ws.onclose = () => {
        if (!closingIntentionallyRef.current && sessionReadyRef.current) {
          setSessionState('idle');
          teardownMediaAndSocket(false);
        }
      };

      // Wire 16kHz PCM mic capture
      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      const zeroGain = inputCtx.createGain();
      zeroGain.gain.value = 0;

      sourceNodeRef.current = source;
      processorRef.current = processor;
      zeroGainRef.current = zeroGain;

      source.connect(processor);
      processor.connect(zeroGain);
      zeroGain.connect(inputCtx.destination);

      processor.onaudioprocess = (audioEvent) => {
        if (isMutedRef.current || !sessionReadyRef.current) {
          setMicLevel(0);
          return;
        }
        const activeWs = wsRef.current;
        if (!activeWs || activeWs.readyState !== WebSocket.OPEN) {
          return;
        }

        const rawChannel = audioEvent.inputBuffer.getChannelData(0);

        // Compute RMS volume for simple visual indicator
        let sumSq = 0;
        for (let i = 0; i < rawChannel.length; i++) {
          sumSq += rawChannel[i] * rawChannel[i];
        }
        const rms = Math.sqrt(sumSq / rawChannel.length);
        setMicLevel(Math.min(1, rms * 5));

        const resampled = downsampleFloat32(
          rawChannel,
          inputCtx.sampleRate,
          TARGET_INPUT_SAMPLE_RATE
        );
        const base64Pcm = float32ToPcm16Base64(resampled);
        activeWs.send(JSON.stringify({ type: 'audio', audio: base64Pcm }));
      };
    } catch (err) {
      const msg =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Allow microphone access in your browser to start a voice conversation.'
          : err instanceof Error
            ? err.message
            : 'Unable to start microphone capture.';
      setErrorMessage(msg);
      setSessionState('error');
      teardownMediaAndSocket(false);
    }
  }, [
    analysis?.requested_action,
    analysis?.scam_category,
    analysis?.summary,
    appendTranscript,
    clearPlaybackQueue,
    playPcm24kChunk,
    sessionState,
    teardownMediaAndSocket,
    voiceName,
  ]);

  const stopSession = useCallback(() => {
    closingIntentionallyRef.current = true;
    teardownMediaAndSocket(true);
    setSessionState('idle');
  }, [teardownMediaAndSocket]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      isMutedRef.current = next;
      if (streamRef.current) {
        for (const track of streamRef.current.getAudioTracks()) {
          track.enabled = !next;
        }
      }
      if (next) setMicLevel(0);
      return next;
    });
  }, []);

  const sendTextMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      const ws = wsRef.current;
      if (!trimmed || !ws || ws.readyState !== WebSocket.OPEN || !sessionReadyRef.current) {
        return;
      }
      turnOpenRef.current.user = false;
      appendTranscript('user', trimmed);
      turnOpenRef.current.user = false;
      ws.send(JSON.stringify({ type: 'text', text: trimmed }));
    },
    [appendTranscript]
  );

  const clearTranscript = useCallback(() => {
    setTranscript([]);
    turnOpenRef.current = { user: false, advisor: false };
  }, []);

  useEffect(() => {
    return () => {
      closingIntentionallyRef.current = true;
      teardownMediaAndSocket(true);
    };
  }, [teardownMediaAndSocket]);

  return {
    sessionState,
    isMuted,
    voiceName,
    setVoiceName,
    micLevel,
    transcript,
    errorMessage,
    startSession,
    stopSession,
    toggleMute,
    sendTextMessage,
    clearTranscript,
  };
}
