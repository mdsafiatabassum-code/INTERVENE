import { useCallback, useEffect, useState } from 'react';

export type SpeechStatus = 'idle' | 'speaking' | 'paused';

export interface WebSpeechVoiceOption {
  voiceURI: string;
  name: string;
  lang: string;
}

export function useWebSpeech() {
  const isSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const [status, setStatus] = useState<SpeechStatus>('idle');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [voices, setVoices] = useState<WebSpeechVoiceOption[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [rate, setRate] = useState<number>(0.88);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupported) return;

    const loadVoices = () => {
      const rawVoices = window.speechSynthesis.getVoices();
      if (!rawVoices || rawVoices.length === 0) return;

      const englishVoices = rawVoices.filter((v) =>
        v.lang.toLowerCase().startsWith('en')
      );
      const list = (englishVoices.length > 0 ? englishVoices : rawVoices).map((v) => ({
        voiceURI: v.voiceURI,
        name: v.name,
        lang: v.lang,
      }));

      setVoices(list);
      setSelectedVoiceURI((prev) => {
        if (prev && list.some((v) => v.voiceURI === prev)) return prev;
        const preferred =
          rawVoices.find((v) => v.lang === 'en-IN') ||
          rawVoices.find((v) => v.default && v.lang.startsWith('en')) ||
          list[0];
        return preferred?.voiceURI || '';
      });
    };

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);

    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [isSupported]);

  const stop = useCallback(() => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    setStatus('idle');
    setActiveId(null);
  }, [isSupported]);

  const pause = useCallback(() => {
    if (!isSupported || status !== 'speaking') return;
    window.speechSynthesis.pause();
    setStatus('paused');
  }, [isSupported, status]);

  const resume = useCallback(() => {
    if (!isSupported || status !== 'paused') return;
    window.speechSynthesis.resume();
    setStatus('speaking');
  }, [isSupported, status]);

  const speak = useCallback(
    (text: string, id: string) => {
      setErrorMsg(null);
      if (!isSupported) {
        setErrorMsg('Spoken guidance is not supported in this browser.');
        return;
      }

      const trimmed = text.trim();
      if (!trimmed) return;

      // Toggle off if clicking the currently active item
      if (activeId === id && status === 'speaking') {
        stop();
        return;
      }

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(trimmed);
      utterance.rate = rate;
      utterance.pitch = 1.0;

      if (selectedVoiceURI) {
        const matched = window.speechSynthesis
          .getVoices()
          .find((v) => v.voiceURI === selectedVoiceURI);
        if (matched) {
          utterance.voice = matched;
        }
      }

      utterance.onstart = () => {
        setStatus('speaking');
        setActiveId(id);
      };
      utterance.onend = () => {
        setStatus('idle');
        setActiveId(null);
      };
      utterance.onerror = (ev) => {
        // 'interrupted' or 'canceled' happens intentionally on stop/switch
        if (ev.error !== 'interrupted' && ev.error !== 'canceled') {
          setErrorMsg('Could not play spoken audio on this device.');
        }
        setStatus('idle');
        setActiveId(null);
      };

      setStatus('speaking');
      setActiveId(id);
      window.speechSynthesis.speak(utterance);
    },
    [isSupported, activeId, status, rate, selectedVoiceURI, stop]
  );

  return {
    isSupported,
    status,
    activeId,
    voices,
    selectedVoiceURI,
    setSelectedVoiceURI,
    rate,
    setRate,
    errorMsg,
    speak,
    pause,
    resume,
    stop,
  };
}
