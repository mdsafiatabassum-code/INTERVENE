import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileAudio,
  HeartHandshake,
  Info,
  Loader2,
  MessageSquareText,
  Mic,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import type {
  EvidenceItem,
  InputSourceType,
  ScamAnalysisResult,
  TimelineEventItem,
} from '../types.ts';
import { DEMO_CONVERSATIONS } from '../data/scenarios.ts';
import { analyzeConversationApi, transcribeAudioApi } from '../services/api.ts';
import { AudioRecorderPanel } from './AudioRecorderPanel.tsx';
import { RiskIndicator, SeverityText } from './RiskIndicator.tsx';
import { SpokenGuidanceButton } from './SpokenGuidanceButton.tsx';
import { WebVerificationPanel } from './WebVerificationPanel.tsx';
import type { AnalyzeTabPreset } from './DashboardPage.tsx';

interface AnalysisWorkspaceProps {
  initialPreset: AnalyzeTabPreset;
  currentTranscript: string;
  currentAnalysis: ScamAnalysisResult | null;
  isCurrentDemo: boolean;
  autoTriggerDemo: boolean;
  onClearAutoTrigger: () => void;
  onAnalysisComplete: (params: {
    transcript: string;
    analysis: ScamAnalysisResult;
    sourceType: InputSourceType;
    isDemo: boolean;
  }) => void;
  onOpenPanicBreak: () => void;
  onOpenInterventionCenter: () => void;
}

type WorkspaceTab = 'text' | 'upload' | 'mic';

export function AnalysisWorkspace({
  initialPreset,
  currentTranscript,
  currentAnalysis,
  isCurrentDemo,
  autoTriggerDemo,
  onClearAutoTrigger,
  onAnalysisComplete,
  onOpenPanicBreak,
  onOpenInterventionCenter,
}: AnalysisWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(
    initialPreset === 'upload' ? 'upload' : initialPreset === 'mic' ? 'mic' : 'text'
  );
  const [familyModeActive, setFamilyModeActive] = useState(initialPreset === 'family');
  const [transcriptInput, setTranscriptInput] = useState(currentTranscript);
  const [isDemoSelection, setIsDemoSelection] = useState(isCurrentDemo);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const [selectedEvidence, setSelectedEvidence] = useState<EvidenceItem | null>(null);
  const [selectedTimelineId, setSelectedTimelineId] = useState<string | null>(null);

  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialPreset === 'upload') setActiveTab('upload');
    else if (initialPreset === 'mic') setActiveTab('mic');
    else if (initialPreset === 'family') {
      setActiveTab('text');
      setFamilyModeActive(true);
    } else {
      setActiveTab('text');
    }
  }, [initialPreset]);

  useEffect(() => {
    setTranscriptInput(currentTranscript);
  }, [currentTranscript]);

  useEffect(() => {
    if (autoTriggerDemo) {
      const demo = DEMO_CONVERSATIONS[0];
      setActiveTab('text');
      setTranscriptInput(demo.transcript);
      setIsDemoSelection(true);
      onClearAutoTrigger();
      runAnalysis(demo.transcript, 'demo', true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoTriggerDemo]);

  async function runAnalysis(
    textToAnalyze: string,
    sourceType: InputSourceType,
    isDemo: boolean
  ) {
    const trimmed = textToAnalyze.trim();
    if (trimmed.length < 10) {
      setErrorMessage('Please enter at least 10 characters of conversation text before analyzing.');
      return;
    }

    setErrorMessage(null);
    setSelectedEvidence(null);
    setSelectedTimelineId(null);
    setIsAnalyzing(true);
    setStatusMessage('Analyzing psychological tactics, evidence, and trust gaps with Gemini AI...');

    try {
      const modeHint = familyModeActive
        ? 'family_impersonation_check'
        : isDemo
          ? 'fictional_demo_transcript'
          : undefined;

      const analysis = await analyzeConversationApi(trimmed, modeHint);
      onAnalysisComplete({
        transcript: trimmed,
        analysis,
        sourceType: familyModeActive && sourceType === 'transcript' ? 'family_check' : sourceType,
        isDemo,
      });
      setStatusMessage(null);
      window.setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch (err) {
      setStatusMessage(null);
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to complete analysis. Please try again.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleAudioBlobWorkflow(
    blob: Blob,
    filename: string,
    sourceType: 'audio_upload' | 'microphone'
  ) {
    setErrorMessage(null);
    setIsAnalyzing(true);
    setStatusMessage('Transcribing spoken audio with Gemini...');

    try {
      const { transcript } = await transcribeAudioApi(blob, filename);
      setTranscriptInput(transcript);
      setIsDemoSelection(false);
      setStatusMessage('Transcription complete. Analyzing manipulation tactics...');
      const analysis = await analyzeConversationApi(
        transcript,
        familyModeActive ? 'family_impersonation_check' : undefined
      );
      onAnalysisComplete({
        transcript,
        analysis,
        sourceType,
        isDemo: false,
      });
      setStatusMessage(null);
      window.setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch (err) {
      setStatusMessage(null);
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Audio transcription or analysis failed. Please try pasting the text manually.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  function handleFileSelected(ev: React.ChangeEvent<HTMLInputElement>) {
    const file = ev.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      setErrorMessage('Audio file must be under 20 MB.');
      return;
    }
    setUploadedFileName(file.name);
    handleAudioBlobWorkflow(file, file.name, 'audio_upload');
    ev.target.value = '';
  }

  // Safely highlight evidence quotes or selected timeline segment inside transcript without HTML injection
  const highlightedTranscriptNodes = useMemo(() => {
    const text = currentTranscript;
    if (!text) return null;

    const activeTimeline: TimelineEventItem | undefined =
      currentAnalysis?.timeline_events.find((e) => e.id === selectedTimelineId);

    const targets: { quote: string; severity: 'LOW' | 'MEDIUM' | 'HIGH'; evidence?: EvidenceItem }[] =
      [];

    if (activeTimeline?.text_segment) {
      targets.push({
        quote: activeTimeline.text_segment,
        severity: activeTimeline.severity,
      });
    } else if (currentAnalysis?.evidence) {
      for (const item of currentAnalysis.evidence) {
        if (item.quoted_text) {
          targets.push({
            quote: item.quoted_text,
            severity: item.severity,
            evidence: item,
          });
        }
      }
    }

    if (targets.length === 0) {
      return <span>{text}</span>;
    }

    // Find first non-overlapping matches in order
    interface Span {
      start: number;
      end: number;
      severity: 'LOW' | 'MEDIUM' | 'HIGH';
      evidence?: EvidenceItem;
    }
    const spans: Span[] = [];
    const lowerText = text.toLowerCase();

    for (const target of targets) {
      const idx = lowerText.indexOf(target.quote.toLowerCase());
      if (idx === -1) continue;
      const end = idx + target.quote.length;
      const overlaps = spans.some((s) => idx < s.end && end > s.start);
      if (!overlaps) {
        spans.push({
          start: idx,
          end,
          severity: target.severity,
          evidence: target.evidence,
        });
      }
    }

    spans.sort((a, b) => a.start - b.start);

    if (spans.length === 0) {
      return <span>{text}</span>;
    }

    const nodes: React.ReactNode[] = [];
    let cursor = 0;

    spans.forEach((span, idx) => {
      if (span.start > cursor) {
        nodes.push(<span key={`plain-${idx}`}>{text.slice(cursor, span.start)}</span>);
      }
      const slice = text.slice(span.start, span.end);
      const colorCls =
        span.severity === 'HIGH'
          ? 'bg-red-500/25 text-red-100 border-b-2 border-red-400'
          : span.severity === 'MEDIUM'
            ? 'bg-amber-400/20 text-amber-100 border-b-2 border-amber-400'
            : 'bg-[#C8F135]/20 text-[#F4F3EE] border-b-2 border-[#C8F135]';

      nodes.push(
        <mark
          key={`mark-${idx}`}
          onClick={() => {
            if (span.evidence) setSelectedEvidence(span.evidence);
          }}
          className={`rounded-sm px-1 py-0.5 ${colorCls} ${
            span.evidence ? 'cursor-pointer hover:brightness-125' : ''
          }`}
        >
          {slice}
        </mark>
      );
      cursor = span.end;
    });

    if (cursor < text.length) {
      nodes.push(<span key="plain-tail">{text.slice(cursor)}</span>);
    }

    return nodes;
  }, [currentTranscript, currentAnalysis, selectedTimelineId]);

  const showFamilyPanel =
    familyModeActive || Boolean(currentAnalysis?.family_impersonation.detected);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-medium text-[#C8F135]">AI Detection & Explanation</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#F4F3EE]">
            Analysis Workspace
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#A4A6AC]">
            Inspect suspicious transcripts, uploaded call recordings, or microphone audio for
            psychological coercion and unverified claims.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFamilyModeActive((prev) => !prev)}
          aria-pressed={familyModeActive}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            familyModeActive
              ? 'border-[#C8F135] bg-[#C8F135]/15 text-[#C8F135]'
              : 'border-white/15 bg-white/5 text-[#D0D2D6] hover:bg-white/10'
          }`}
        >
          <HeartHandshake className="h-4 w-4" aria-hidden="true" />
          <span>Family Verification Mode: {familyModeActive ? 'On' : 'Off'}</span>
        </button>
      </div>

      {/* Input Panel */}
      <section className="mt-8 rounded-xl border border-white/10 bg-[#121418] p-6">
        {/* Segmented input mode tabs */}
        <div
          role="tablist"
          aria-label="Conversation input method"
          className="inline-flex flex-wrap gap-1 rounded-lg bg-[#0A0B0D] p-1 border border-white/10"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'text'}
            onClick={() => setActiveTab('text')}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'text'
                ? 'bg-[#1B1F27] text-[#C8F135]'
                : 'text-[#A4A6AC] hover:text-[#F4F3EE]'
            }`}
          >
            <MessageSquareText className="h-4 w-4" aria-hidden="true" />
            <span>Paste Transcript / Message</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'upload'}
            onClick={() => setActiveTab('upload')}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'upload'
                ? 'bg-[#1B1F27] text-[#C8F135]'
                : 'text-[#A4A6AC] hover:text-[#F4F3EE]'
            }`}
          >
            <FileAudio className="h-4 w-4" aria-hidden="true" />
            <span>Upload Audio Recording</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'mic'}
            onClick={() => setActiveTab('mic')}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'mic'
                ? 'bg-[#1B1F27] text-[#C8F135]'
                : 'text-[#A4A6AC] hover:text-[#F4F3EE]'
            }`}
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
            <span>Microphone Recording</span>
          </button>
        </div>

        {/* Tab 1: Text Transcript */}
        {activeTab === 'text' && (
          <div className="mt-6 space-y-4">
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="transcript-textarea"
                  className="text-sm font-medium text-[#F4F3EE]"
                >
                  Conversation, Call Transcript, SMS, or Email
                </label>
                <span className="text-xs text-[#A4A6AC] tabular-nums">
                  {transcriptInput.length} / 25,000 characters
                </span>
              </div>

              <textarea
                id="transcript-textarea"
                rows={6}
                value={transcriptInput}
                onChange={(e) => {
                  setTranscriptInput(e.target.value);
                  setIsDemoSelection(false);
                }}
                placeholder="Paste what the caller or sender wrote or said..."
                className="w-full rounded-xl border border-white/15 bg-[#0A0B0D] p-4 text-base leading-relaxed text-[#F4F3EE] placeholder-[#6B6E76] focus:border-[#C8F135] focus:outline-none"
              />
            </div>

            {/* Quick-load fictional demo samples */}
            <div>
              <p className="mb-2 text-xs font-medium text-[#A4A6AC]">
                Load a Fictional Sample to Test Live AI Analysis:
              </p>
              <div className="flex flex-wrap gap-2">
                {DEMO_CONVERSATIONS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => {
                      setTranscriptInput(sample.transcript);
                      setIsDemoSelection(true);
                      setErrorMessage(null);
                    }}
                    className="min-h-[38px] rounded-lg border border-white/10 bg-[#0A0B0D] px-3 py-1.5 text-xs font-medium text-[#D0D2D6] transition-colors hover:border-[#C8F135]/40 hover:text-[#F4F3EE] disabled:opacity-50"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() =>
                  runAnalysis(
                    transcriptInput,
                    isDemoSelection ? 'demo' : 'transcript',
                    isDemoSelection
                  )
                }
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#C8F135] px-6 py-3 text-sm font-semibold text-[#0A0B0D] transition-colors hover:bg-[#d6f65b] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {isAnalyzing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{isAnalyzing ? 'Analyzing...' : 'Analyze Conversation'}</span>
              </button>

              {transcriptInput && (
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => {
                    setTranscriptInput('');
                    setIsDemoSelection(false);
                    setErrorMessage(null);
                  }}
                  className="inline-flex min-h-[48px] items-center rounded-lg border border-white/15 bg-white/5 px-4 py-3 text-sm font-medium text-[#D0D2D6] hover:bg-white/10 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  Clear Text
                </button>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Upload Audio */}
        {activeTab === 'upload' && (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-dashed border-white/20 bg-[#0A0B0D] p-8 text-center">
              <Upload className="mx-auto h-8 w-8 text-[#C8F135]" aria-hidden="true" />
              <h2 className="mt-3 font-display text-lg font-semibold text-[#F4F3EE]">
                Upload a Call Recording or Voice Note
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-sm text-[#A4A6AC]">
                Supported formats: MP3, WAV, M4A, OGG, WebM (up to 20 MB). Gemini transcribes your
                audio verbatim and inspects it for manipulation tactics. Raw audio is not saved to
                browser history.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm"
                onChange={handleFileSelected}
                className="sr-only"
                id="audio-upload-input"
              />

              <div className="mt-5">
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#C8F135] px-6 py-2.5 text-sm font-semibold text-[#0A0B0D] hover:bg-[#d6f65b] disabled:opacity-50"
                >
                  <FileAudio className="h-4 w-4" aria-hidden="true" />
                  <span>{isAnalyzing ? 'Processing Audio...' : 'Choose Audio File'}</span>
                </button>
              </div>

              {uploadedFileName && (
                <p className="mt-3 text-xs text-[#A4A6AC]">Selected: {uploadedFileName}</p>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Microphone Recorder */}
        {activeTab === 'mic' && (
          <div className="mt-6">
            <AudioRecorderPanel
              isBusy={isAnalyzing}
              onTranscribeAndAnalyze={(blob, filename) =>
                handleAudioBlobWorkflow(blob, filename, 'microphone')
              }
            />
          </div>
        )}

        {/* Status & Error Banners */}
        {statusMessage && (
          <div
            role="status"
            className="mt-5 flex items-center gap-3 rounded-lg border border-[#C8F135]/30 bg-[#C8F135]/10 p-4 text-sm text-[#F4F3EE]"
          >
            <Loader2 className="h-4 w-4 animate-spin text-[#C8F135] shrink-0" aria-hidden="true" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-3 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}
      </section>

      {/* AI Findings Output */}
      {currentAnalysis && (
        <div ref={resultsRef} className="mt-10 space-y-10">
          {isCurrentDemo && (
            <div className="flex items-center gap-3 rounded-lg border border-white/15 bg-[#121418] px-4 py-3 text-xs text-[#C8C9CE]">
              <Info className="h-4 w-4 text-[#C8F135] shrink-0" aria-hidden="true" />
              <span>
                Fictional Demonstration: This transcript is a fictional educational sample analyzed
                live by Gemini AI.
              </span>
            </div>
          )}

          {/* 1. Verdict & Intervention Callout */}
          <section className="rounded-xl border border-white/10 bg-[#121418] p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-6 border-b border-white/10 pb-6">
              <div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#A4A6AC]">
                  <RiskIndicator level={currentAnalysis.risk_level} />
                  <span aria-hidden="true">·</span>
                  <span>{currentAnalysis.scam_category}</span>
                  <span aria-hidden="true">·</span>
                  <span>AI Confidence: {currentAnalysis.confidence}</span>
                </div>

                <h2 className="mt-3 font-display text-2xl font-bold text-[#F4F3EE] sm:text-3xl">
                  {currentAnalysis.intervention_required
                    ? 'Stop & Verify Before Taking Any Action'
                    : 'Assessment & Context Summary'}
                </h2>

                <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#D0D2D6]">
                  {currentAnalysis.summary}
                </p>
              </div>

              <div className="flex flex-col items-start rounded-xl border border-white/10 bg-[#0A0B0D] px-5 py-4 sm:items-end shrink-0">
                <span className="text-xs text-[#A4A6AC]">Pattern Intensity Indicator</span>
                <span className="mt-1 font-mono text-3xl font-bold tabular-nums text-[#F4F3EE]">
                  {currentAnalysis.risk_score}
                  <span className="text-base font-normal text-[#7C7E85]"> / 100</span>
                </span>
                <span className="mt-1 text-[11px] text-[#8E9199]">
                  Signal strength indicator, not a statistical probability
                </span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A4A6AC]">
                  What They Are Pushing You To Do
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#F4F3EE]">
                  {currentAnalysis.requested_action}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A4A6AC]">
                  Uncertainty & Context Note
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#B8BAC0]">
                  {currentAnalysis.uncertainty_note}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/10 pt-6">
              {currentAnalysis.intervention_required && (
                <button
                  type="button"
                  onClick={onOpenPanicBreak}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#C8F135] px-5 py-2.5 text-sm font-semibold text-[#0A0B0D] hover:bg-[#d6f65b] whitespace-nowrap shrink-0"
                >
                  <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                  <span>Open Panic Break</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenInterventionCenter}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-[#F4F3EE] hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                <span>Live Voice Advisor & Escape Plan</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <SpokenGuidanceButton
                text={`${currentAnalysis.summary} Recommended action: ${currentAnalysis.escape_plan.steps
                  .slice(0, 3)
                  .join(' ')}`}
                label="Listen to Summary"
              />
            </div>
          </section>

          {/* 2. Evidence Highlighted Transcript */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-white/10 bg-[#121418] p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#F4F3EE]">
                    Evidence Highlighting
                  </h3>
                  <p className="mt-0.5 text-xs text-[#A4A6AC]">
                    Click any highlighted phrase to inspect why it was flagged.
                  </p>
                </div>
                {selectedTimelineId && (
                  <button
                    type="button"
                    onClick={() => setSelectedTimelineId(null)}
                    className="text-xs font-medium text-[#C8F135] hover:underline"
                  >
                    Show All Evidence Highlights
                  </button>
                )}
              </div>

              <div className="mt-4 rounded-lg border border-white/10 bg-[#0A0B0D] p-5 text-base leading-relaxed text-[#E5E6EB] whitespace-pre-wrap">
                {highlightedTranscriptNodes}
              </div>

              {selectedEvidence && (
                <div className="mt-4 rounded-lg border border-[#C8F135]/40 bg-[#C8F135]/10 p-4 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#C8F135]">{selectedEvidence.tactic}</span>
                    <SeverityText severity={selectedEvidence.severity} />
                  </div>
                  <p className="mt-1.5 text-[#F4F3EE]">{selectedEvidence.explanation}</p>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-[#121418] p-6 lg:col-span-5">
              <h3 className="font-display text-lg font-semibold text-[#F4F3EE]">
                Flagged Statements ({currentAnalysis.evidence.length})
              </h3>
              <p className="mt-0.5 text-xs text-[#A4A6AC]">
                Strictly quoted from your conversation text.
              </p>

              {currentAnalysis.evidence.length === 0 ? (
                <div className="mt-4 rounded-lg border border-white/10 bg-[#0A0B0D] p-4 text-sm text-[#A4A6AC]">
                  No specific coercive statements were identified in this text.
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {currentAnalysis.evidence.map((item, idx) => (
                    <button
                      key={`${item.tactic}-${idx}`}
                      type="button"
                      onClick={() => setSelectedEvidence(item)}
                      className="w-full rounded-lg border border-white/10 bg-[#0A0B0D] p-4 text-left transition-colors hover:border-[#C8F135]/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#C8F135]">{item.tactic}</span>
                        <SeverityText severity={item.severity} />
                      </div>
                      <p className="mt-2 text-sm italic text-[#F4F3EE]">“{item.quoted_text}”</p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#A4A6AC]">
                        {item.explanation}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* 3. Psychological Manipulation Intelligence */}
          <section className="rounded-xl border border-white/10 bg-[#121418] p-6 sm:p-8">
            <div className="max-w-2xl">
              <h3 className="font-display text-2xl font-semibold text-[#F4F3EE]">
                Psychological Manipulation Intelligence
              </h3>
              <p className="mt-1.5 text-sm text-[#A4A6AC]">
                How the conversation attempts to influence your emotions and decision-making, in
                plain English.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {currentAnalysis.psychological_profile.map((tactic) => (
                <div
                  key={tactic.key}
                  className={`flex flex-col justify-between rounded-xl border p-5 ${
                    tactic.detected
                      ? 'border-white/20 bg-[#0A0B0D]'
                      : 'border-white/5 bg-[#0E1014] opacity-70'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-display text-base font-semibold text-[#F4F3EE]">
                        {tactic.label}
                      </h4>
                      <SeverityText severity={tactic.severity} />
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-[#B8BAC0]">
                      {tactic.what_it_is}
                    </p>

                    {tactic.detected && tactic.evidence_quote && (
                      <div className="mt-3 rounded-lg border border-white/10 bg-[#14171D] p-3 text-xs italic text-[#F4F3EE]">
                        “{tactic.evidence_quote}”
                      </div>
                    )}
                  </div>

                  {tactic.detected && (
                    <div className="mt-4 space-y-2 border-t border-white/10 pt-3 text-xs">
                      <p className="text-[#D0D2D6]">
                        <span className="font-semibold text-[#F4F3EE]">Goal: </span>
                        {tactic.scammer_goal}
                      </p>
                      <p className="text-[#A4A6AC]">
                        <span className="font-semibold text-amber-300">Why it matters: </span>
                        {tactic.why_concerning}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* 4. Trust Gap Analysis */}
          <section className="rounded-xl border border-white/10 bg-[#121418] p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#C8F135]">
                  Trust Gap Analysis
                </p>
                <h3 className="mt-1 font-display text-2xl font-semibold text-[#F4F3EE]">
                  What is the caller asking you to trust without verifying?
                </h3>
              </div>
              <p className="max-w-sm text-xs text-[#A4A6AC]">
                An unverified claim is a signal to pause and check independently — it does not prove
                fraud by itself.
              </p>
            </div>

            {currentAnalysis.trust_gaps.length === 0 ? (
              <p className="mt-5 text-sm text-[#A4A6AC]">
                No major unverified authority or financial claims were detected in this excerpt.
              </p>
            ) : (
              <div className="mt-6 divide-y divide-white/10">
                {currentAnalysis.trust_gaps.map((gap, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-4 py-5 first:pt-0 last:pb-0 md:grid-cols-3"
                  >
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#A4A6AC]">
                        Claim
                      </p>
                      <p className="mt-1.5 text-sm font-medium text-[#F4F3EE]">{gap.claim}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                        What Is Missing
                      </p>
                      <p className="mt-1.5 text-sm text-[#D0D2D6]">{gap.missing_verification}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#C8F135]">
                        How To Verify Safely
                      </p>
                      <p className="mt-1.5 text-sm text-[#D0D2D6]">{gap.how_to_verify_safely}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <WebVerificationPanel
              scamCategory={currentAnalysis.scam_category}
              trustGaps={currentAnalysis.trust_gaps}
            />
          </section>

          {/* 5. Scam Conversation Replay Timeline */}
          {currentAnalysis.timeline_events.length > 0 && (
            <section className="rounded-xl border border-white/10 bg-[#121418] p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#F4F3EE]">
                    Conversation Escalation Replay
                  </h3>
                  <p className="mt-1 text-sm text-[#A4A6AC]">
                    Select any step to highlight that segment in the transcript above and review a
                    safe reply.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs text-[#A4A6AC]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ordered by conversation progression</span>
                </span>
              </div>

              <div className="mt-6 space-y-4">
                {currentAnalysis.timeline_events.map((evt) => {
                  const active = selectedTimelineId === evt.id;
                  return (
                    <button
                      key={evt.id}
                      type="button"
                      onClick={() => setSelectedTimelineId(active ? null : evt.id)}
                      className={`w-full rounded-xl border p-5 text-left transition-colors ${
                        active
                          ? 'border-[#C8F135] bg-[#C8F135]/10'
                          : 'border-white/10 bg-[#0A0B0D] hover:border-white/25'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2.5 text-xs">
                          <span className="font-mono font-semibold text-[#C8F135] tabular-nums">
                            {evt.order_label}
                          </span>
                          <span aria-hidden="true" className="text-[#7C7E85]">
                            ·
                          </span>
                          <span className="font-medium text-[#F4F3EE]">{evt.speaker}</span>
                          <span aria-hidden="true" className="text-[#7C7E85]">
                            ·
                          </span>
                          <span className="text-[#A4A6AC]">{evt.tactic}</span>
                        </div>
                        <SeverityText severity={evt.severity} />
                      </div>

                      <p className="mt-3 text-sm italic text-[#F4F3EE]">“{evt.text_segment}”</p>
                      <p className="mt-2 text-xs leading-relaxed text-[#B8BAC0]">
                        {evt.explanation}
                      </p>

                      {evt.recommended_response && (
                        <p className="mt-3 border-t border-white/10 pt-2.5 text-xs text-[#C8F135]">
                          Suggested reply here: “{evt.recommended_response}”
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* 6. Family Verification Mode */}
          {showFamilyPanel && (
            <section className="rounded-xl border border-amber-400/30 bg-[#121418] p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                    <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                    <span>Family Verification Mode</span>
                  </div>
                  <h3 className="mt-1 font-display text-2xl font-semibold text-[#F4F3EE]">
                    Suspected Family Impersonation & Voice Scam Protocol
                  </h3>
                </div>
                <p className="max-w-sm text-xs text-[#A4A6AC]">
                  Note: Automated tools cannot verify a caller’s voice identity or prove AI voice
                  cloning definitively. Always confirm directly with your family.
                </p>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <h4 className="text-sm font-semibold text-[#F4F3EE]">
                    Signals Checked in This Conversation
                  </h4>
                  {currentAnalysis.family_impersonation.signals.length > 0 ? (
                    <ul className="mt-3 space-y-2 text-sm text-[#D0D2D6]">
                      {currentAnalysis.family_impersonation.signals.map((sig, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <AlertTriangle
                            className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
                            aria-hidden="true"
                          />
                          <span>{sig}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-sm text-[#A4A6AC]">
                      Even if no clear impersonation keywords appeared, treat any unexpected urgent
                      money request from an unfamiliar number with caution.
                    </p>
                  )}

                  <div className="mt-5 rounded-lg border border-white/10 bg-[#0A0B0D] p-4">
                    <h5 className="text-xs font-semibold uppercase tracking-wider text-[#C8F135]">
                      Family Safe-Word Tip
                    </h5>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#B8BAC0]">
                      Agree offline with close family members on a simple private safe-word or
                      personal question (never shared online). If someone calls claiming an
                      emergency, ask for that safe-word before sending a single rupee.
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-[#F4F3EE]">
                    Trusted Family Verification Checklist
                  </h4>
                  <ul className="mt-3 space-y-2.5 text-sm text-[#D0D2D6]">
                    {(currentAnalysis.family_impersonation.verification_steps.length > 0
                      ? currentAnalysis.family_impersonation.verification_steps
                      : [
                          'Hang up and dial the relative’s previously saved phone number directly.',
                          'Call a second family member (spouse, parent, sibling) to cross-check their location.',
                          'Never transfer money to a stranger’s account, driver, or unknown UPI ID.',
                          'Ask a personal verification question or your offline family safe-word.',
                        ]
                    ).map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#C8F135]"
                          aria-hidden="true"
                        />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          )}

          {/* 7. Bottom Escape & Safe Response CTA */}
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#121418] p-6">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 text-[#C8F135] shrink-0" aria-hidden="true" />
              <div>
                <h3 className="font-display text-lg font-semibold text-[#F4F3EE]">
                  Ready to take protective action?
                </h3>
                <p className="mt-0.5 text-sm text-[#A4A6AC]">
                  Copy context-aware safe replies, launch Calm Mode, or notify a trusted contact.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenInterventionCenter}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#C8F135] px-5 py-2.5 text-sm font-semibold text-[#0A0B0D] hover:bg-[#d6f65b] whitespace-nowrap shrink-0"
            >
              <span>Open Intervention Center</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
