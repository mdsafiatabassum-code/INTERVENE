import { useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { ScamAnalysisResult } from '../types.ts';
import { useLiveVoiceAdvisor, type LiveVoiceName } from '../hooks/useLiveVoiceAdvisor.ts';

interface LiveVoiceAdvisorPanelProps {
  analysis: ScamAnalysisResult | null;
}

const VOICE_OPTIONS: { id: LiveVoiceName; label: string }[] = [
  { id: 'Kore', label: 'Kore — Calm & Steady' },
  { id: 'Zephyr', label: 'Zephyr — Warm & Clear' },
  { id: 'Charon', label: 'Charon — Measured' },
  { id: 'Puck', label: 'Puck — Friendly' },
  { id: 'Fenrir', label: 'Fenrir — Grounded' },
];

const QUICK_VOICE_PROMPTS = [
  'Help me practice a calm sentence to hang up right now',
  'They are threatening arrest if I hang up',
  'They asked me to share an OTP or install an app',
];

export function LiveVoiceAdvisorPanel({ analysis }: LiveVoiceAdvisorPanelProps) {
  const {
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
  } = useLiveVoiceAdvisor(analysis);

  const [typedInput, setTypedInput] = useState('');

  const isActive =
    sessionState === 'connecting' ||
    sessionState === 'listening' ||
    sessionState === 'speaking';

  function handleSendTyped(e: React.FormEvent) {
    e.preventDefault();
    if (!typedInput.trim()) return;
    sendTextMessage(typedInput);
    setTypedInput('');
  }

  return (
    <section
      aria-label="Live Voice Safety Advisor"
      className="mt-6 rounded-xl border border-[#C8F135]/30 bg-[#121418] p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C8F135]">
            Real-Time Voice Conversation
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#F4F3EE]">
            Talk Live With Your Safety Advisor
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#A4A6AC]">
            Speak hands-free about a suspicious call or message and get calm, step-by-step coaching
            in real time. Uses your browser microphone directly—it does not intercept phone calls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-[#A4A6AC]">
            <span className="sr-only">Advisor Voice</span>
            <select
              aria-label="Select live advisor voice"
              disabled={isActive}
              value={voiceName}
              onChange={(e) => setVoiceName(e.target.value as LiveVoiceName)}
              className="min-h-[44px] rounded-lg border border-white/15 bg-[#0A0B0D] px-3 py-2 text-xs text-[#F4F3EE] focus:border-[#C8F135] focus:outline-none disabled:opacity-50"
            >
              {VOICE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>

          {!isActive ? (
            <button
              type="button"
              onClick={() => void startSession()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#C8F135] px-5 py-2.5 text-sm font-semibold text-[#0A0B0D] transition-colors hover:bg-[#d6f65b] whitespace-nowrap shrink-0"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              <span>Start Voice Conversation</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={toggleMute}
                aria-pressed={isMuted}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isMuted
                    ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                    : 'border-white/15 bg-white/5 text-[#F4F3EE] hover:bg-white/10'
                }`}
              >
                {isMuted ? (
                  <>
                    <MicOff className="h-4 w-4" aria-hidden="true" />
                    <span>Unmute Mic</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4 text-[#C8F135]" aria-hidden="true" />
                    <span>Mute Mic</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={stopSession}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-red-400/40 bg-red-500/15 px-4 py-2 text-xs font-semibold text-red-200 transition-colors hover:bg-red-500/25 whitespace-nowrap shrink-0"
              >
                <PhoneOff className="h-4 w-4" aria-hidden="true" />
                <span>End Conversation</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Analysis Context Banner */}
      {analysis && (
        <div className="mt-4 rounded-lg border border-white/10 bg-[#0A0B0D] px-4 py-3 text-xs text-[#D0D2D6]">
          <span className="font-semibold text-[#C8F135]">Context Ready: </span>
          <span>
            {analysis.scam_category} ({analysis.risk_level} risk). When you start talking, the
            advisor already knows what you analyzed.
          </span>
        </div>
      )}

      {/* Active Session Status & Audio Level Bar */}
      {isActive && (
        <div className="mt-4 rounded-xl border border-white/10 bg-[#0A0B0D] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm font-medium text-[#F4F3EE]">
              {sessionState === 'connecting' && (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#C8F135]" aria-hidden="true" />
                  <span>Connecting live voice session...</span>
                </>
              )}
              {sessionState === 'listening' && (
                <>
                  {isMuted ? (
                    <MicOff className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  ) : (
                    <Mic className="h-4 w-4 text-[#C8F135]" aria-hidden="true" />
                  )}
                  <span>
                    {isMuted
                      ? 'Microphone muted — click Unmute Mic or type below'
                      : 'Listening — tell the advisor what happened'}
                  </span>
                </>
              )}
              {sessionState === 'speaking' && (
                <>
                  <Volume2 className="h-4 w-4 text-[#C8F135]" aria-hidden="true" />
                  <span>Advisor speaking — speak anytime to interrupt</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-[#A4A6AC]">
              <span>Mic Level</span>
              <div className="h-2 w-24 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-[#C8F135] transition-all duration-75"
                  style={{ width: `${Math.round(micLevel * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Quick prompts & discreet typed input while live */}
          <div className="mt-4 flex flex-wrap gap-2">
            {QUICK_VOICE_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendTextMessage(prompt)}
                disabled={sessionState === 'connecting'}
                className="min-h-[36px] rounded-lg border border-white/15 bg-[#121418] px-3 py-1.5 text-xs text-[#D0D2D6] transition-colors hover:border-[#C8F135]/50 hover:text-[#F4F3EE] disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form onSubmit={handleSendTyped} className="mt-3 flex gap-2">
            <input
              type="text"
              value={typedInput}
              onChange={(e) => setTypedInput(e.target.value)}
              disabled={sessionState === 'connecting'}
              placeholder="Or type discreetly if you cannot speak aloud right now..."
              className="flex-1 rounded-lg border border-white/15 bg-[#121418] px-3.5 py-2 text-sm text-[#F4F3EE] placeholder-[#6B6E76] focus:border-[#C8F135] focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!typedInput.trim() || sessionState === 'connecting'}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#C8F135]/40 bg-[#C8F135]/10 px-4 py-2 text-xs font-semibold text-[#C8F135] hover:bg-[#C8F135]/20 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Send</span>
            </button>
          </form>
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-500/40 bg-red-500/10 p-3.5 text-sm text-red-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Live Transcript */}
      {transcript.length > 0 && (
        <div className="mt-5 rounded-xl border border-white/10 bg-[#0A0B0D] p-4">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A4A6AC]">
              Live Conversation Transcript
            </p>
            <button
              type="button"
              onClick={clearTranscript}
              className="inline-flex items-center gap-1 text-xs text-[#8E9199] hover:text-[#F4F3EE]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          <div className="mt-3 max-h-64 space-y-3 overflow-y-auto pr-1">
            {transcript.map((turn) => (
              <div
                key={turn.id}
                className={`rounded-lg p-3 text-sm leading-relaxed ${
                  turn.role === 'advisor'
                    ? 'border border-[#C8F135]/25 bg-[#121418] text-[#F4F3EE]'
                    : 'border border-white/10 bg-white/[0.03] text-[#D0D2D6]'
                }`}
              >
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[#A4A6AC]">
                  {turn.role === 'advisor' ? 'INTERVENE Advisor' : 'You'}
                </p>
                <p>{turn.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
