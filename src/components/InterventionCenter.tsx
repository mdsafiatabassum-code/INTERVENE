import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Heart,
  Loader2,
  Mail,
  MessageSquare,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Share2,
  ShieldAlert,
  Sparkles,
  Square,
  Trash2,
  UserPlus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ScamAnalysisResult, TrustedContactItem } from '../types.ts';
import {
  createTrustedContactApi,
  deleteTrustedContactApi,
  fetchTrustedContactsApi,
  generateSafeResponsesApi,
} from '../services/api.ts';
import {
  deleteTrustedContactFromFirestore,
  loadTrustedContactsFromFirestore,
  saveTrustedContactToFirestore,
} from '../lib/firebase.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useWebSpeech } from '../hooks/useWebSpeech.ts';
import { LiveVoiceAdvisorPanel } from './LiveVoiceAdvisorPanel.tsx';

interface InterventionCenterProps {
  analysis: ScamAnalysisResult | null;
  onOpenPanicBreak: () => void;
}

const DEFAULT_ESCAPE_STEPS = [
  'Pause any money transfer, UPI request, or credential entry.',
  'Do not share OTPs, PINs, CVVs, or remote-access codes.',
  'Disconnect if the caller is threatening, rushing, or demanding secrecy.',
  'Verify the claim independently using an official number or saved contact.',
  'If financial details or OTPs were shared, call your bank and helpline 1930 immediately.',
];

const DEFAULT_CALM_PHRASES = [
  'I will verify this independently before taking any action.',
  'I am going to pause here and check with my bank or family using a number I already trust.',
];

const DEFAULT_ASSERTIVE_PHRASES = [
  'I will not share financial credentials or transfer funds over an unexpected call.',
  'I am ending this conversation now and contacting the official organization directly.',
];

const CALM_DOWN_MESSAGE =
  'Breathe slowly for 4 seconds. You are safe to pause. No legitimate bank, police department, or family member requires you to send money or share an OTP without checking first.';

export function InterventionCenter({
  analysis,
  onOpenPanicBreak,
}: InterventionCenterProps) {
  const [calmMode, setCalmMode] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [tone, setTone] = useState<'calm' | 'assertive'>('calm');
  const [calmList, setCalmList] = useState<string[]>(
    analysis?.safe_responses.calm ?? DEFAULT_CALM_PHRASES
  );
  const [assertiveList, setAssertiveList] = useState<string[]>(
    analysis?.safe_responses.assertive ?? DEFAULT_ASSERTIVE_PHRASES
  );
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [generatingAlt, setGeneratingAlt] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Trusted Contact Alert state
  const { user, authReady, getIdToken, signInWithGoogle } = useAuth();
  const [trustedName, setTrustedName] = useState('');
  const [alertMessage, setAlertMessage] = useState(
    'I received a suspicious call or message involving urgent pressure. Please help me independently verify the situation before I take any action.'
  );
  const [confirmedAlert, setConfirmedAlert] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const [savedContacts, setSavedContacts] = useState<TrustedContactItem[]>([]);
  const [newContactRelationship, setNewContactRelationship] = useState('Family');
  const [savingContact, setSavingContact] = useState(false);

  const speech = useWebSpeech();

  useEffect(() => {
    let active = true;
    async function loadContacts() {
      if (!authReady || !user) {
        if (active) setSavedContacts([]);
        return;
      }
      try {
        const token = await getIdToken();
        if (token && active) {
          const list = await fetchTrustedContactsApi(token);
          if (active && list.length > 0) {
            setSavedContacts(list);
            return;
          }
        }
        const fsList = await loadTrustedContactsFromFirestore(user);
        if (active) setSavedContacts(fsList);
      } catch {
        // Keep empty list gracefully on error
      }
    }
    void loadContacts();
    return () => {
      active = false;
    };
  }, [authReady, user, getIdToken]);

  useEffect(() => {
    if (analysis) {
      setCalmList(
        analysis.safe_responses.calm.length > 0
          ? analysis.safe_responses.calm
          : DEFAULT_CALM_PHRASES
      );
      setAssertiveList(
        analysis.safe_responses.assertive.length > 0
          ? analysis.safe_responses.assertive
          : DEFAULT_ASSERTIVE_PHRASES
      );
      setAlertMessage(
        `I received a suspicious contact (${analysis.scam_category}) involving pressure to act quickly. Please call me or help me independently verify this before I do anything.`
      );
    }
  }, [analysis]);

  function handleToggleTtsEnabled() {
    if (ttsEnabled) {
      speech.stop();
    }
    setTtsEnabled((prev) => !prev);
  }

  const activePhrases = tone === 'calm' ? calmList : assertiveList;
  const escapeHeadline = analysis?.escape_plan.headline ?? 'STOP. DO NOT TRANSFER MONEY.';
  const escapeSteps =
    analysis?.escape_plan.steps && analysis.escape_plan.steps.length > 0
      ? analysis.escape_plan.steps
      : DEFAULT_ESCAPE_STEPS;

  const aiGuidanceText = analysis
    ? `${analysis.summary} Recommended steps: ${analysis.recommended_actions.join('. ')}`
    : `${CALM_DOWN_MESSAGE} Follow the escape steps below whenever someone pressures you to act immediately.`;

  const fullBriefingText = `${CALM_DOWN_MESSAGE} ${
    analysis ? `AI assessment: ${analysis.summary}` : ''
  } ${escapeHeadline}. ${escapeSteps.join('. ')}`;

  async function handleCopyPhrase(text: string, idx: number) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      window.setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // ignore
    }
  }

  async function handleGenerateAlternatives() {
    setGenError(null);
    setGeneratingAlt(true);
    try {
      const fresh = await generateSafeResponsesApi({
        tone,
        scamCategory: analysis?.scam_category ?? 'Suspicious Call or Message',
        requestedAction: analysis?.requested_action ?? 'Urgent payment or verification',
        summary:
          analysis?.summary ??
          'Caller is creating urgency and asking the user to act without verifying.',
        existingResponses: activePhrases,
      });

      if (tone === 'calm') {
        setCalmList(fresh);
      } else {
        setAssertiveList(fresh);
      }
    } catch (err) {
      setGenError(
        err instanceof Error ? err.message : 'Could not generate new phrases right now.'
      );
    } finally {
      setGeneratingAlt(false);
    }
  }

  const personalizedAlert = trustedName.trim()
    ? `Hi ${trustedName.trim()}, ${alertMessage}`
    : alertMessage;

  async function handleWebShare() {
    if (!confirmedAlert) return;
    setShareFeedback(null);

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Please Help Me Verify a Suspicious Call',
          text: personalizedAlert,
        });
        setShareFeedback(
          'Your device share sheet was opened. Confirm sending inside your chosen messaging app.'
        );
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(personalizedAlert);
      setShareFeedback(
        'Message copied to your clipboard. Paste it into your SMS or WhatsApp chat with your trusted contact.'
      );
    } catch {
      setShareFeedback('Could not open device sharing. Please copy the message text manually.');
    }
  }

  async function handleSaveTrustedContact() {
    if (!user || !trustedName.trim()) return;
    setSavingContact(true);
    const contact: TrustedContactItem = {
      id: `tc-${Date.now()}`,
      name: trustedName.trim().slice(0, 100),
      relationship: newContactRelationship.trim().slice(0, 60) || 'Family',
      preferredChannel: 'sms',
      note: 'Saved for independent verification checks',
    };
    try {
      const token = await getIdToken();
      if (token) {
        await createTrustedContactApi(token, contact);
      }
      await saveTrustedContactToFirestore(user, contact);
      setSavedContacts((prev) => [contact, ...prev]);
    } catch {
      setShareFeedback('Could not save trusted contact to your account right now.');
    } finally {
      setSavingContact(false);
    }
  }

  async function handleRemoveTrustedContact(id: string) {
    setSavedContacts((prev) => prev.filter((c) => c.id !== id));
    if (!user) return;
    try {
      const token = await getIdToken();
      if (token) {
        await deleteTrustedContactApi(token, id);
      }
      await deleteTrustedContactFromFirestore(user, id);
    } catch {
      // ignore transient error
    }
  }

  function renderSpeechButton(id: string, text: string, idleLabel: string, compact = false) {
    if (!ttsEnabled) return null;
    const isThisActive = speech.activeId === id && speech.status !== 'idle';

    return (
      <button
        type="button"
        disabled={!speech.isSupported}
        onClick={() => speech.speak(text, id)}
        aria-label={isThisActive ? `Stop reading: ${idleLabel}` : idleLabel}
        className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'px-3.5 py-2' : 'px-4 py-2.5'
        } ${
          isThisActive
            ? 'border-[#C8F135] bg-[#C8F135]/15 text-[#C8F135]'
            : 'border-white/15 bg-white/5 text-[#F4F3EE] hover:bg-white/10 disabled:opacity-40'
        }`}
      >
        {isThisActive ? (
          <Square className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <Volume2 className="h-4 w-4 shrink-0 text-[#C8F135]" aria-hidden="true" />
        )}
        <span>{isThisActive ? 'Stop Reading' : idleLabel}</span>
      </button>
    );
  }

  return (
    <div
      className={`mx-auto max-w-5xl px-4 pb-24 pt-8 sm:px-6 transition-colors ${
        calmMode ? 'max-w-3xl' : ''
      }`}
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-medium text-[#C8F135]">Intervention Center</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#F4F3EE]">
            Break the Pressure & Respond Safely
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#A4A6AC]">
            Follow a calm 30-second escape plan, listen to spoken guidance when feeling overwhelmed,
            and reach out to a trusted person for a second opinion.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleToggleTtsEnabled}
            aria-pressed={ttsEnabled}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              ttsEnabled
                ? 'border-[#C8F135]/50 bg-[#C8F135]/10 text-[#C8F135]'
                : 'border-white/15 bg-white/5 text-[#A4A6AC] hover:text-[#F4F3EE]'
            }`}
          >
            {ttsEnabled ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Spoken Guidance: {ttsEnabled ? 'On' : 'Off'}</span>
          </button>

          <button
            type="button"
            onClick={() => setCalmMode((prev) => !prev)}
            aria-pressed={calmMode}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              calmMode
                ? 'border-[#C8F135] bg-[#C8F135]/15 text-[#C8F135]'
                : 'border-white/15 bg-white/5 text-[#F4F3EE] hover:bg-white/10'
            }`}
          >
            <Heart className="h-4 w-4" aria-hidden="true" />
            <span>Calm Mode: {calmMode ? 'On' : 'Off'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenPanicBreak}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#C8F135] px-4 py-2 text-xs font-semibold text-[#0A0B0D] hover:bg-[#d6f65b] whitespace-nowrap shrink-0"
          >
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <span>Full-Screen Panic Break</span>
          </button>
        </div>
      </div>

      {/* Optional Web Speech API Controls */}
      {ttsEnabled && (
        <section
          aria-label="Spoken guidance controls"
          className="mt-6 rounded-xl border border-white/10 bg-[#121418] p-4 sm:p-5"
        >
          {!speech.isSupported ? (
            <p className="text-sm text-[#A4A6AC]">
              Text-to-Speech via the Web Speech API is not supported in this browser. All written
              guidance and escape steps remain available below.
            </p>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A4A6AC]">
                  Voice Reader
                </span>

                {/* Pace toggle */}
                <div className="inline-flex rounded-lg border border-white/10 bg-[#0A0B0D] p-1">
                  <button
                    type="button"
                    onClick={() => speech.setRate(0.88)}
                    className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      speech.rate < 0.95
                        ? 'bg-[#1B1F27] text-[#C8F135]'
                        : 'text-[#A4A6AC] hover:text-[#F4F3EE]'
                    }`}
                  >
                    Gentle Pace
                  </button>
                  <button
                    type="button"
                    onClick={() => speech.setRate(1.0)}
                    className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      speech.rate >= 0.95
                        ? 'bg-[#1B1F27] text-[#C8F135]'
                        : 'text-[#A4A6AC] hover:text-[#F4F3EE]'
                    }`}
                  >
                    Standard Pace
                  </button>
                </div>

                {speech.voices.length > 0 && (
                  <label className="flex items-center gap-2 text-xs text-[#A4A6AC]">
                    <span className="sr-only">Select voice</span>
                    <select
                      aria-label="Select spoken voice"
                      value={speech.selectedVoiceURI}
                      onChange={(e) => speech.setSelectedVoiceURI(e.target.value)}
                      className="max-w-[210px] truncate rounded-lg border border-white/15 bg-[#0A0B0D] px-3 py-2 text-xs text-[#F4F3EE] focus:border-[#C8F135] focus:outline-none"
                    >
                      {speech.voices.map((v) => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {renderSpeechButton('full-briefing', fullBriefingText, 'Read Full Calm Briefing')}

                {speech.status === 'speaking' && (
                  <button
                    type="button"
                    onClick={speech.pause}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#F4F3EE] hover:bg-white/10 whitespace-nowrap"
                  >
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </button>
                )}

                {speech.status === 'paused' && (
                  <button
                    type="button"
                    onClick={speech.resume}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#C8F135]/40 bg-[#C8F135]/10 px-3.5 py-2 text-xs font-medium text-[#C8F135] hover:bg-[#C8F135]/20 whitespace-nowrap"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Resume</span>
                  </button>
                )}

                {speech.status !== 'idle' && (
                  <button
                    type="button"
                    onClick={speech.stop}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#D0D2D6] hover:bg-white/10 whitespace-nowrap"
                  >
                    <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Stop</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {speech.errorMsg && (
            <p role="alert" className="mt-3 text-xs text-red-300">
              {speech.errorMsg}
            </p>
          )}
        </section>
      )}

      {/* Real-Time Live Voice Conversation (Gemini 4 Live) */}
      <LiveVoiceAdvisorPanel analysis={analysis} />

      {/* Calm-Down Grounding & AI Guidance */}
      <section className="mt-6 rounded-xl border border-[#C8F135]/25 bg-[#121418] p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C8F135]">
              Calm-Down Grounding
            </p>
            <p
              className={`mt-2 leading-relaxed text-[#F4F3EE] ${
                calmMode ? 'text-xl font-medium' : 'text-base'
              }`}
            >
              {CALM_DOWN_MESSAGE}
            </p>
          </div>

          {renderSpeechButton('calm-down-msg', CALM_DOWN_MESSAGE, 'Read Calm Message')}
        </div>

        {analysis && (
          <div className="mt-6 border-t border-white/10 pt-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A4A6AC]">
                  AI Guidance for This Situation · {analysis.scam_category}
                </p>
                <p
                  className={`mt-2 leading-relaxed text-[#D0D2D6] ${
                    calmMode ? 'text-lg' : 'text-sm'
                  }`}
                >
                  {analysis.summary}
                </p>
                {analysis.recommended_actions.length > 0 && (
                  <ul className="mt-3 space-y-1.5 text-sm text-[#E5E6EB]">
                    {analysis.recommended_actions.slice(0, 3).map((act, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#C8F135]"
                          aria-hidden="true"
                        />
                        <span>{act}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {renderSpeechButton('ai-guidance', aiGuidanceText, 'Read AI Guidance')}
            </div>
          </div>
        )}
      </section>

      {/* 1. 30-Second Escape Plan */}
      <section className="mt-8 rounded-xl border border-white/10 bg-[#121418] p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              30-Second Escape Plan
            </p>
            <h2
              className={`mt-1 font-display font-bold text-[#F4F3EE] ${
                calmMode ? 'text-2xl sm:text-3xl' : 'text-2xl'
              }`}
            >
              {escapeHeadline}
            </h2>
          </div>
          {renderSpeechButton(
            'escape-plan',
            `${escapeHeadline}. ${escapeSteps.join('. ')}`,
            'Read Plan Aloud'
          )}
        </div>

        <ol className="mt-6 space-y-4">
          {escapeSteps.map((step, idx) => (
            <li key={idx} className="flex items-start gap-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#0A0B0D] font-mono text-sm font-semibold tabular-nums text-[#C8F135]">
                {idx + 1}
              </span>
              <span
                className={`pt-1 leading-relaxed text-[#F4F3EE] ${
                  calmMode ? 'text-lg' : 'text-base'
                }`}
              >
                {step}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {/* 2. Safe Response Generator */}
      <section className="mt-8 rounded-xl border border-white/10 bg-[#121418] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#F4F3EE]">
              Safe Response Generator
            </h2>
            <p className="mt-1 text-sm text-[#A4A6AC]">
              Read one of these phrases aloud or copy it into your chat to shut down pressure safely.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-white/10 bg-[#0A0B0D] p-1">
              <button
                type="button"
                onClick={() => setTone('calm')}
                className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  tone === 'calm'
                    ? 'bg-[#1B1F27] text-[#C8F135]'
                    : 'text-[#A4A6AC] hover:text-[#F4F3EE]'
                }`}
              >
                Calm Tone
              </button>
              <button
                type="button"
                onClick={() => setTone('assertive')}
                className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  tone === 'assertive'
                    ? 'bg-[#1B1F27] text-[#C8F135]'
                    : 'text-[#A4A6AC] hover:text-[#F4F3EE]'
                }`}
              >
                Assertive Tone
              </button>
            </div>

            <button
              type="button"
              disabled={generatingAlt}
              onClick={handleGenerateAlternatives}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#C8F135]/40 bg-[#C8F135]/10 px-4 py-2 text-xs font-semibold text-[#C8F135] hover:bg-[#C8F135]/20 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {generatingAlt ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{generatingAlt ? 'Generating...' : 'Generate Alternative'}</span>
            </button>
          </div>
        </div>

        {genError && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2.5 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
            <span>{genError}</span>
          </div>
        )}

        <div className="mt-6 space-y-3">
          {activePhrases.map((phrase, idx) => (
            <div
              key={`${tone}-${idx}`}
              className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#0A0B0D] p-5 sm:flex-row sm:items-center"
            >
              <p
                className={`leading-relaxed text-[#F4F3EE] ${
                  calmMode ? 'text-lg' : 'text-base'
                }`}
              >
                “{phrase}”
              </p>

              <div className="flex items-center gap-2 shrink-0">
                {renderSpeechButton(`phrase-${tone}-${idx}`, phrase, 'Speak', true)}
                <button
                  type="button"
                  onClick={() => handleCopyPhrase(phrase, idx)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#F4F3EE] hover:bg-white/10 whitespace-nowrap shrink-0"
                >
                  {copiedIdx === idx ? (
                    <>
                      <Check className="h-4 w-4 text-[#C8F135]" aria-hidden="true" />
                      <span className="text-[#C8F135]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Trusted Contact Alert */}
      <section className="mt-8 rounded-xl border border-white/10 bg-[#121418] p-6 sm:p-8">
        <div className="border-b border-white/10 pb-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C8F135]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Trusted Contact Safety Check</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-semibold text-[#F4F3EE]">
            Ask Someone You Trust to Help Verify
          </h2>
          <p className="mt-1.5 text-sm text-[#A4A6AC]">
            Prepare a clear message to share with a family member or friend. Nothing is sent
            automatically—you review, confirm, and send through your device’s own messaging or
            email app.
          </p>
        </div>

        <div className="mt-6 space-y-4">
          {user ? (
            <div className="rounded-lg border border-white/10 bg-[#0A0B0D] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A4A6AC]">
                  Your Saved Verification Contacts
                </p>
                {trustedName.trim() && (
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Contact relationship"
                      value={newContactRelationship}
                      onChange={(e) => setNewContactRelationship(e.target.value)}
                      className="rounded-md border border-white/15 bg-[#121418] px-2.5 py-1.5 text-xs text-[#F4F3EE]"
                    >
                      <option value="Family">Family</option>
                      <option value="Friend">Friend</option>
                      <option value="Spouse">Spouse</option>
                      <option value="Colleague">Colleague</option>
                    </select>
                    <button
                      type="button"
                      disabled={savingContact}
                      onClick={handleSaveTrustedContact}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[#C8F135]/40 bg-[#C8F135]/10 px-3 py-1 text-xs font-semibold text-[#C8F135] hover:bg-[#C8F135]/20"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{savingContact ? 'Saving...' : 'Save Contact'}</span>
                    </button>
                  </div>
                )}
              </div>

              {savedContacts.length === 0 ? (
                <p className="mt-2 text-xs text-[#8E9199]">
                  Type a contact name below and click “Save Contact” so you can reach them in one
                  tap next time.
                </p>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  {savedContacts.map((c) => (
                    <div
                      key={c.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#121418] pl-3 pr-1.5 py-1 text-xs text-[#F4F3EE]"
                    >
                      <button
                        type="button"
                        onClick={() => setTrustedName(c.name)}
                        className="font-medium hover:text-[#C8F135]"
                      >
                        {c.name} ({c.relationship})
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${c.name}`}
                        onClick={() => handleRemoveTrustedContact(c.id)}
                        className="p-1 text-[#7C7E85] hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#0A0B0D] px-4 py-3 text-xs text-[#A4A6AC]">
              <span>Sign in with Google to save trusted family contacts across sessions.</span>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3 py-1.5 font-semibold text-[#F4F3EE] hover:bg-white/10"
              >
                <UserPlus className="h-3.5 w-3.5 text-[#C8F135]" aria-hidden="true" />
                <span>Sign In</span>
              </button>
            </div>
          )}

          <div>
            <label htmlFor="trusted-name" className="mb-1.5 block text-xs font-medium text-[#D0D2D6]">
              Trusted Contact Name (Optional)
            </label>
            <input
              id="trusted-name"
              type="text"
              value={trustedName}
              onChange={(e) => setTrustedName(e.target.value)}
              placeholder="e.g., Priya, Dad, Rohan"
              className="w-full max-w-md rounded-lg border border-white/15 bg-[#0A0B0D] px-4 py-2.5 text-sm text-[#F4F3EE] placeholder-[#6B6E76] focus:border-[#C8F135] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="trusted-msg" className="mb-1.5 block text-xs font-medium text-[#D0D2D6]">
              Safety Check Message
            </label>
            <textarea
              id="trusted-msg"
              rows={3}
              value={alertMessage}
              onChange={(e) => setAlertMessage(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#0A0B0D] p-4 text-sm leading-relaxed text-[#F4F3EE] focus:border-[#C8F135] focus:outline-none"
            />
          </div>

          <label className="flex items-start gap-3 rounded-lg border border-white/10 bg-[#0A0B0D] p-4 text-sm text-[#D0D2D6] cursor-pointer">
            <input
              type="checkbox"
              checked={confirmedAlert}
              onChange={(e) => setConfirmedAlert(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#C8F135]"
            />
            <span>
              I confirm I want to prepare and share this safety-check message using my own messaging
              or email app.
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={!confirmedAlert}
              onClick={handleWebShare}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#C8F135] px-5 py-2.5 text-sm font-semibold text-[#0A0B0D] hover:bg-[#d6f65b] disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>Share / Copy Safety Check</span>
            </button>

            <a
              href={
                confirmedAlert
                  ? `sms:?&body=${encodeURIComponent(personalizedAlert)}`
                  : undefined
              }
              onClick={(e) => {
                if (!confirmedAlert) e.preventDefault();
              }}
              aria-disabled={!confirmedAlert}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-[#F4F3EE] whitespace-nowrap shrink-0 ${
                confirmedAlert ? 'hover:bg-white/10' : 'opacity-40 cursor-not-allowed'
              }`}
            >
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              <span>Open SMS App</span>
            </a>

            <a
              href={
                confirmedAlert
                  ? `mailto:?subject=${encodeURIComponent(
                      'Please help me verify a suspicious call'
                    )}&body=${encodeURIComponent(personalizedAlert)}`
                  : undefined
              }
              onClick={(e) => {
                if (!confirmedAlert) e.preventDefault();
              }}
              aria-disabled={!confirmedAlert}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-[#F4F3EE] whitespace-nowrap shrink-0 ${
                confirmedAlert ? 'hover:bg-white/10' : 'opacity-40 cursor-not-allowed'
              }`}
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>Open Email Draft</span>
            </a>
          </div>

          {shareFeedback && (
            <p role="status" className="text-xs text-[#C8F135]">
              {shareFeedback}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
