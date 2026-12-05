import {
  ArrowRight,
  AudioLines,
  BookOpen,
  FileAudio,
  HeartHandshake,
  History,
  MessageSquareText,
  Mic,
  PhoneCall,
  ShieldAlert,
} from 'lucide-react';
import type { AppPage, SavedIncident } from '../types.ts';
import { RiskIndicator } from './RiskIndicator.tsx';

export type AnalyzeTabPreset = 'text' | 'upload' | 'mic' | 'family';

interface DashboardPageProps {
  incidents: SavedIncident[];
  onStartAnalyze: (preset: AnalyzeTabPreset) => void;
  onNavigate: (page: AppPage) => void;
  onSelectIncident: (incident: SavedIncident) => void;
  onOpenPanicBreak: () => void;
}

export function DashboardPage({
  incidents,
  onStartAnalyze,
  onNavigate,
  onSelectIncident,
  onOpenPanicBreak,
}: DashboardPageProps) {
  const recent = incidents.slice(0, 4);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-medium text-[#C8F135]">Protection Workspace</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#F4F3EE]">
            What would you like to check?
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#A4A6AC]">
            Choose how you want to inspect a suspicious call, message, or recording. If you are on a
            stressful call right now, open Panic Break for immediate calm guidance.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPanicBreak}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-amber-400/40 bg-amber-400/10 px-4 py-2.5 text-sm font-semibold text-amber-300 transition-colors hover:bg-amber-400/20 whitespace-nowrap shrink-0"
        >
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          <span>I’m Under Pressure Right Now</span>
        </button>
      </div>

      {/* Featured Real-Time Voice Conversation Card */}
      <div className="mt-8 flex flex-col justify-between gap-4 rounded-xl border border-[#C8F135]/35 bg-[#121418] p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#C8F135]/30 bg-[#C8F135]/10">
            <AudioLines className="h-5 w-5 text-[#C8F135]" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C8F135]">
              Hands-Free Live Voice Support
            </p>
            <h2 className="mt-1 font-display text-xl font-semibold text-[#F4F3EE]">
              Talk Live With Your Safety Advisor
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#A4A6AC]">
              Prefer talking instead of typing? Have a real-time spoken conversation to calm pressure,
              spot manipulation tactics, and practice saying no safely.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('intervention')}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#C8F135] px-5 py-2.5 text-sm font-semibold text-[#0A0B0D] transition-colors hover:bg-[#d6f65b] whitespace-nowrap shrink-0"
        >
          <span>Start Voice Chat</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Action-oriented cards */}
      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        <button
          type="button"
          onClick={() => onStartAnalyze('text')}
          className="group flex flex-col justify-between rounded-xl border border-white/10 bg-[#121418] p-6 text-left transition-colors hover:border-[#C8F135]/50"
        >
          <div>
            <MessageSquareText className="h-6 w-6 text-[#C8F135]" aria-hidden="true" />
            <h2 className="mt-4 font-display text-lg font-semibold text-[#F4F3EE]">
              Analyze Suspicious Conversation
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#A4A6AC]">
              Paste a call transcript, WhatsApp chat, SMS, or email to inspect manipulation tactics
              and trust gaps.
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#C8F135]">
            <span>Paste Text</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onStartAnalyze('upload')}
          className="group flex flex-col justify-between rounded-xl border border-white/10 bg-[#121418] p-6 text-left transition-colors hover:border-[#C8F135]/50"
        >
          <div>
            <FileAudio className="h-6 w-6 text-[#C8F135]" aria-hidden="true" />
            <h2 className="mt-4 font-display text-lg font-semibold text-[#F4F3EE]">
              Upload Call Recording
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#A4A6AC]">
              Upload MP3, WAV, M4A, or WebM audio. Gemini transcribes the recording and analyzes
              pressure tactics.
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#C8F135]">
            <span>Upload Audio</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onStartAnalyze('mic')}
          className="group flex flex-col justify-between rounded-xl border border-white/10 bg-[#121418] p-6 text-left transition-colors hover:border-[#C8F135]/50"
        >
          <div>
            <Mic className="h-6 w-6 text-[#C8F135]" aria-hidden="true" />
            <h2 className="mt-4 font-display text-lg font-semibold text-[#F4F3EE]">
              Start Microphone Recording
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#A4A6AC]">
              Use browser microphone permissions to capture speakerphone audio or describe what the
              caller said.
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#C8F135]">
            <span>Open Recorder</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onStartAnalyze('family')}
          className="group flex flex-col justify-between rounded-xl border border-white/10 bg-[#121418] p-6 text-left transition-colors hover:border-[#C8F135]/50"
        >
          <div>
            <HeartHandshake className="h-6 w-6 text-amber-400" aria-hidden="true" />
            <h2 className="mt-4 font-display text-lg font-semibold text-[#F4F3EE]">
              Family Verification Mode
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#A4A6AC]">
              Check suspected relative impersonation, emergency money requests, and secrecy demands
              with a verification checklist.
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#F4F3EE]">
            <span>Verify Family Claim</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('simulator')}
          className="group flex flex-col justify-between rounded-xl border border-white/10 bg-[#121418] p-6 text-left transition-colors hover:border-[#C8F135]/50"
        >
          <div>
            <BookOpen className="h-6 w-6 text-[#C8F135]" aria-hidden="true" />
            <h2 className="mt-4 font-display text-lg font-semibold text-[#F4F3EE]">
              Try Scam Simulator
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#A4A6AC]">
              Practice spotting digital arrest, fake KYC, courier, job offer, investment, and family
              emergency scripts.
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#F4F3EE]">
            <span>Start Practice</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('safety')}
          className="group flex flex-col justify-between rounded-xl border border-white/10 bg-[#121418] p-6 text-left transition-colors hover:border-[#C8F135]/50"
        >
          <div>
            <PhoneCall className="h-6 w-6 text-red-400" aria-hidden="true" />
            <h2 className="mt-4 font-display text-lg font-semibold text-[#F4F3EE]">
              Safety Center — India
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#A4A6AC]">
              Access Cybercrime Helpline 1930, cybercrime.gov.in reporting links, and bank freeze
              action steps.
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#F4F3EE]">
            <span>View Official Helplines</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>
      </div>

      {/* Recent Analyses (Real local history only, never fake metrics) */}
      <section className="mt-12 border-t border-white/10 pt-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F4F3EE]">Recent Analyses</h2>
            <p className="mt-1 text-sm text-[#A4A6AC]">
              Stored locally on your device. Audio files are never saved.
            </p>
          </div>
          {incidents.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-[#F4F3EE] hover:bg-white/10 whitespace-nowrap shrink-0"
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Manage All History ({incidents.length})</span>
            </button>
          )}
        </div>

        {recent.length === 0 ? (
          <div className="mt-6 rounded-xl border border-white/10 bg-[#121418] p-8 text-center">
            <p className="text-base font-medium text-[#F4F3EE]">No analyses saved yet</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#A4A6AC]">
              When you analyze a suspicious message, transcript, or recording, a summary will
              appear here for quick review.
            </p>
            <button
              type="button"
              onClick={() => onStartAnalyze('text')}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#C8F135] px-5 py-2.5 text-sm font-semibold text-[#0A0B0D] hover:bg-[#d6f65b]"
            >
              <span>Analyze Your First Conversation</span>
            </button>
          </div>
        ) : (
          <div className="mt-6 divide-y divide-white/10 rounded-xl border border-white/10 bg-[#121418]">
            {recent.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectIncident(item)}
                className="flex w-full flex-col justify-between gap-3 p-5 text-left transition-colors hover:bg-white/[0.03] sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#A4A6AC]">
                    <RiskIndicator level={item.analysis.risk_level} />
                    <span aria-hidden="true">·</span>
                    <span>{item.analysis.scam_category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                    {item.isDemo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Fictional Demo</span>
                      </>
                    )}
                  </div>
                  <p className="mt-2 truncate text-sm font-medium text-[#F4F3EE]">
                    {item.analysis.summary}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8F135] shrink-0">
                  <span>Open Findings</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
