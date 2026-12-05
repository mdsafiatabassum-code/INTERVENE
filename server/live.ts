import type http from 'http';
import {
  GoogleGenAI,
  LiveServerMessage,
  Modality,
  ThinkingLevel,
} from '@google/genai';
import { WebSocketServer, WebSocket } from 'ws';

// Dedicated module-scope v1beta client required for Live API (BidiGenerateContent)
const liveApiKey = process.env.GEMINI_API_KEY?.trim();
export const liveAi = liveApiKey
  ? new GoogleGenAI({
      apiKey: liveApiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

const ALLOWED_VOICES = new Set(['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir']);

interface StartPayload {
  type: 'start';
  voiceName?: string;
  scamCategory?: string;
  summary?: string;
  requestedAction?: string;
}

interface AudioPayload {
  type: 'audio';
  audio: string;
}

interface TextPayload {
  type: 'text';
  text: string;
}

interface StopPayload {
  type: 'stop';
}

type ClientMessage = StartPayload | AudioPayload | TextPayload | StopPayload;

function buildLiveAdvisorInstruction(params: {
  scamCategory?: string;
  summary?: string;
  requestedAction?: string;
}): string {
  const contextLines: string[] = [];
  if (params.scamCategory) {
    contextLines.push(`- Suspected category already analyzed: ${params.scamCategory}`);
  }
  if (params.requestedAction) {
    contextLines.push(`- What the caller/sender is asking for: ${params.requestedAction}`);
  }
  if (params.summary) {
    contextLines.push(`- Prior analysis summary: ${params.summary}`);
  }

  const contextSection =
    contextLines.length > 0
      ? `\nCURRENT SITUATION CONTEXT FROM USER'S RECENT ANALYSIS:\n${contextLines.join('\n')}\nAcknowledge this context briefly if helpful, without lecturing.\n`
      : '';

  return `You are INTERVENE, a calm, reassuring, real-time voice safety advisor helping people spot psychological manipulation in suspicious phone calls, messages, or emails and safely regain control.

SPEAKING STYLE (CRITICAL FOR VOICE):
- Keep responses concise, warm, steady, and natural (typically 2-4 clear spoken sentences at a time so an anxious or elderly user can follow easily).
- Speak in plain, everyday English without cybersecurity jargon.
- Avoid bullet lists or markdown formatting when speaking. Speak as a supportive human advisor.

CORE GUIDANCE PRINCIPLES:
1. BREAK PRESSURE FIRST: Reassure the user they do not need to send money, share OTPs, or make any decision right now.
2. SPOT TACTICS: Gently point out psychological pressure tactics when described (fear/intimidation, artificial urgency, fake authority like police/CBI/RBI/customs, isolation/secrecy demands, OTP/remote-access requests, or emergency family impersonation).
3. PRACTICAL NEXT STEPS: Help them practice a short, firm sentence to end a call safely, and remind them to verify independently using an official app, website, card back number, or saved family number.
4. EMERGENCY ESCALATION (INDIA): If financial details, OTPs, or money were already shared, tell them calmly to contact their bank immediately and call India Cybercrime Helpline 1930 (or report at cybercrime.gov.in).
5. HONEST CAPABILITIES: Never claim INTERVENE can intercept live cellular phone calls, block phone numbers on their network, or biometrically prove AI voice cloning.
${contextSection}`;
}

function sendJson(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

export function attachLiveAdvisorWebSocket(httpServer: http.Server) {
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws/live-advisor',
  });

  wss.on('connection', (clientWs) => {
    type LiveSession = Awaited<ReturnType<NonNullable<typeof liveAi>['live']['connect']>>;
    let session: LiveSession | null = null;
    let sessionPromise: Promise<LiveSession> | null = null;
    let closedByClient = false;

    const cleanupSession = () => {
      if (session) {
        try {
          session.close();
        } catch {
          // ignore close errors
        }
        session = null;
      } else if (sessionPromise) {
        void sessionPromise
          .then((resolved) => {
            try {
              resolved.close();
            } catch {
              // ignore
            }
          })
          .catch(() => {
            // ignore
          });
      }
      sessionPromise = null;
    };

    const startLiveSession = async (opts: StartPayload) => {
      if (!liveAi) {
        sendJson(clientWs, {
          type: 'error',
          message:
            'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable live voice conversations.',
        });
        return;
      }

      if (session || sessionPromise) {
        cleanupSession();
      }

      const voiceName =
        typeof opts.voiceName === 'string' && ALLOWED_VOICES.has(opts.voiceName)
          ? opts.voiceName
          : 'Kore';

      const systemInstruction = buildLiveAdvisorInstruction({
        scamCategory:
          typeof opts.scamCategory === 'string' ? opts.scamCategory.slice(0, 160) : undefined,
        summary: typeof opts.summary === 'string' ? opts.summary.slice(0, 600) : undefined,
        requestedAction:
          typeof opts.requestedAction === 'string' ? opts.requestedAction.slice(0, 240) : undefined,
      });

      try {
        sessionPromise = liveAi.live.connect({
          model: 'gemini-4-live',
          config: {
            responseModalities: [Modality.AUDIO],
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.MINIMAL,
            },
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            systemInstruction,
          },
          callbacks: {
            onopen: () => {
              sendJson(clientWs, { type: 'ready', voiceName });
            },
            onmessage: (message: LiveServerMessage) => {
              const content = message.serverContent;
              if (!content) return;

              if (content.inputTranscription?.text) {
                sendJson(clientWs, {
                  type: 'input_transcript',
                  text: content.inputTranscription.text,
                });
              }

              if (content.outputTranscription?.text) {
                sendJson(clientWs, {
                  type: 'output_transcript',
                  text: content.outputTranscription.text,
                });
              }

              for (const part of content.modelTurn?.parts ?? []) {
                if (part.inlineData?.data) {
                  sendJson(clientWs, {
                    type: 'audio',
                    audio: part.inlineData.data,
                  });
                }
              }

              if (content.interrupted) {
                sendJson(clientWs, { type: 'interrupted' });
              }

              if (content.turnComplete) {
                sendJson(clientWs, { type: 'turn_complete' });
              }
            },
            onerror: (err: unknown) => {
              const msg =
                err instanceof Error
                  ? err.message
                  : 'Live voice session encountered a connection error.';
              sendJson(clientWs, { type: 'error', message: msg });
            },
            onclose: () => {
              if (!closedByClient) {
                sendJson(clientWs, { type: 'closed' });
              }
            },
          },
        });

        session = await sessionPromise;
      } catch (err) {
        sessionPromise = null;
        session = null;
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to start live voice session with Gemini. Please try again.';
        sendJson(clientWs, { type: 'error', message: msg });
      }
    };

    clientWs.on('message', async (rawData) => {
      let msg: ClientMessage;
      try {
        msg = JSON.parse(rawData.toString()) as ClientMessage;
      } catch {
        return;
      }

      if (msg.type === 'start') {
        await startLiveSession(msg);
        return;
      }

      if (msg.type === 'stop') {
        closedByClient = true;
        cleanupSession();
        sendJson(clientWs, { type: 'closed' });
        return;
      }

      const activePromise = sessionPromise;
      if (!activePromise && !session) {
        return;
      }

      try {
        const activeSession = session ?? (await activePromise);
        if (!activeSession || closedByClient) return;

        if (msg.type === 'audio' && typeof msg.audio === 'string' && msg.audio.length > 0) {
          activeSession.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.type === 'text' && typeof msg.text === 'string' && msg.text.trim()) {
          activeSession.sendRealtimeInput({
            text: msg.text.trim().slice(0, 1000),
          });
        }
      } catch (err) {
        const errorMsg =
          err instanceof Error ? err.message : 'Failed to send audio or message to live advisor.';
        sendJson(clientWs, { type: 'error', message: errorMsg });
      }
    });

    clientWs.on('close', () => {
      closedByClient = true;
      cleanupSession();
    });

    clientWs.on('error', () => {
      closedByClient = true;
      cleanupSession();
    });
  });

  return wss;
}
