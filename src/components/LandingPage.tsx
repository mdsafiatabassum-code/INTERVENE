import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  HeartHandshake,
  MessageSquareWarning,
  Pause,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { AppPage } from '../types.ts';

interface LandingPageProps {
  onNavigate: (page: AppPage) => void;
  onLaunchDemoAnalysis: () => void;
  onOpenPanicBreak: () => void;
}

const DEMO_STAGES = [
  {
    id: 'conversation',
    stepLabel: '01 · Incoming Pressure',
    title: 'Suspicious Conversation',
    caption: 'Fictional example of a high-pressure impersonation call',
    quote:
      '“Hello, this is an officer from the cybercrime department. Your Aadhaar has been linked to illegal activity. Transfer your funds immediately and do not tell anyone.”',
    highlight: 'Demands secrecy, instant payment, and claims official authority.',
    badge: 'Transcript or Audio Input',
  },
  {
    id: 'detect',
    stepLabel: '02 · Detect',
    title: 'AI Pattern Detection',
    caption: 'Identifies manipulation signals grounded in exact words',
    quote: 'Authority ("cybercrime department") · Fear ("illegal activity") · Isolation ("do not tell anyone")',
    highlight: 'Recognizes coercion patterns rather than flagging urgency alone.',
    badge: 'Evidence-Grounded AI',
  },
  {
    id: 'explain',
    stepLabel: '03 · Explain',
    title: 'Manipulation & Trust Gaps Revealed',
    caption: 'Plain-English explanation of what the caller asks you to trust',
    quote:
      'Trust Gap: The caller’s identity and payment instruction have not been independently verified through official channels.',
    highlight: 'Real police never demand money transfers to verify innocence.',
    badge: 'Zero Jargon',
  },
  {
    id: 'intervene',
    stepLabel: '04 · Intervene',
    title: 'Panic Break & Safe Escape',
    caption: 'Calm guidance to pause, disconnect, and verify safely',
    quote:
      '“I will verify this independently through official channels before taking any action. I am ending this call now.”',
    highlight: 'Breaks psychological urgency before money or OTPs are shared.',
    badge: 'Immediate Protection',
  },
];

export function LandingPage({
  onNavigate,
  onLaunchDemoAnalysis,
  onOpenPanicBreak,
}: LandingPageProps) {
  const [activeStage, setActiveStage] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  useEffect(() => {
    if (!isAutoPlaying) return;
    const timer = window.setInterval(() => {
      setActiveStage((prev) => (prev + 1) % DEMO_STAGES.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying]);

  const currentStage = DEMO_STAGES[activeStage];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 lg:pt-16">
      {/* Hero Split */}
      <section className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
        <div className="flex flex-col justify-between lg:col-span-6">
          <div>
            <p className="mb-4 text-xs font-semibold tracking-wider text-[#C8F135] uppercase">
              Detect · Explain · Intervene
            </p>
            <h1 className="font-display text-4xl font-bold leading-[1.06] tracking-tight text-[#F4F3EE] sm:text-5xl lg:text-[3.5rem]">
              THEY CREATE PANIC.
              <br />
              WE GIVE YOU CONTROL.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#B8BAC0] sm:text-lg">
              AI that detects scam manipulation, exposes psychological tactics, and helps you stop
              before money or personal information is lost.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate('analyze')}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#C8F135] px-6 py-3 text-sm font-semibold text-[#0A0B0D] transition-colors hover:bg-[#d6f65b] whitespace-nowrap shrink-0"
              >
                <span>Start Protection</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onOpenPanicBreak}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-[#F4F3EE] transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                <ShieldAlert className="h-4 w-4 text-amber-400" aria-hidden="true" />
                <span>Try Panic Break</span>
              </button>
            </div>
          </div>

          <div className="mt-10 border-t border-white/10 pt-5 text-xs leading-relaxed text-[#8E9199]">
            Designed for moments of high stress — analyze pasted messages, uploaded call recordings,
            or live microphone audio. Browser tools cannot monitor cellular calls automatically; you
            stay in full control of what is analyzed.
          </div>
        </div>

        {/* Interactive Animated Product Demonstration */}
        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#121418] p-6 lg:col-span-6">
          <div>
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="text-xs font-medium text-[#A4A6AC]">
                  Interactive Workflow Walkthrough (Fictional Demo)
                </p>
                <h2 className="mt-0.5 font-display text-lg font-semibold text-[#F4F3EE]">
                  How INTERVENE Breaks Scam Pressure
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setIsAutoPlaying((prev) => !prev)}
                aria-label={isAutoPlaying ? 'Pause walkthrough animation' : 'Play walkthrough animation'}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#D0D2D6] hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                {isAutoPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Play</span>
                  </>
                )}
              </button>
            </div>

            {/* Stage selector tabs */}
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {DEMO_STAGES.map((stage, idx) => {
                const isActive = idx === activeStage;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => {
                      setIsAutoPlaying(false);
                      setActiveStage(idx);
                    }}
                    className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                      isActive
                        ? 'border-[#C8F135]/60 bg-[#C8F135]/10 text-[#C8F135]'
                        : 'border-white/10 bg-[#0A0B0D] text-[#A4A6AC] hover:text-[#F4F3EE]'
                    }`}
                  >
                    <span className="block truncate">{stage.stepLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Animated Stage Display */}
            <motion.div
              key={currentStage.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="mt-5 rounded-xl border border-white/10 bg-[#0A0B0D] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A4A6AC]">
                <span>{currentStage.stepLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{currentStage.badge}</span>
              </div>

              <h3 className="mt-2 font-display text-xl font-semibold text-[#F4F3EE]">
                {currentStage.title}
              </h3>
              <p className="mt-1 text-sm text-[#A4A6AC]">{currentStage.caption}</p>

              <div className="mt-4 rounded-lg border border-white/10 bg-[#14171D] p-4 text-sm leading-relaxed text-[#F4F3EE]">
                {currentStage.quote}
              </div>

              <div className="mt-4 flex items-start gap-2.5 text-sm text-[#C8F135]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{currentStage.highlight}</span>
              </div>
            </motion.div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <span className="text-xs text-[#A4A6AC]">
              Test this exact fictional conversation with live Gemini AI analysis
            </span>
            <button
              type="button"
              onClick={onLaunchDemoAnalysis}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#C8F135]/40 bg-[#C8F135]/15 px-4 py-2 text-xs font-semibold text-[#C8F135] transition-colors hover:bg-[#C8F135]/25 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Run Live AI Demo</span>
            </button>
          </div>
        </div>
      </section>

      {/* Core Workflow: Detect -> Explain -> Intervene */}
      <section className="mt-20 border-t border-white/10 pt-14">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-[#F4F3EE] sm:text-3xl">
            Why focusing on human psychology stops modern scams
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#A4A6AC]">
            Scammers constantly change phone numbers and links, yet their emotional playbook stays
            the same: fear, urgency, fake authority, and secrecy.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-[#121418] p-6">
            <div className="flex items-center justify-between text-xs font-mono text-[#A4A6AC]">
              <span>01</span>
              <Eye className="h-4 w-4 text-[#C8F135]" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-xl font-semibold text-[#F4F3EE]">Detect</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#B8BAC0]">
              Paste suspicious chats, upload call recordings, or use microphone capture to spot
              coercion patterns grounded in exact quotes.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#121418] p-6">
            <div className="flex items-center justify-between text-xs font-mono text-[#A4A6AC]">
              <span>02</span>
              <MessageSquareWarning className="h-4 w-4 text-amber-400" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-xl font-semibold text-[#F4F3EE]">Explain</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#B8BAC0]">
              See in plain English what the caller wants you to feel and believe, plus the exact
              Trust Gaps you are being asked to accept without proof.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#121418] p-6">
            <div className="flex items-center justify-between text-xs font-mono text-[#A4A6AC]">
              <span>03</span>
              <ShieldCheck className="h-4 w-4 text-[#C8F135]" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-xl font-semibold text-[#F4F3EE]">Intervene</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#B8BAC0]">
              Trigger Panic Break for a calm 30-second escape plan, safe phrases to read aloud, and
              trusted-contact verification steps.
            </p>
          </div>
        </div>
      </section>

      {/* Secondary Entry Strip */}
      <section className="mt-14 grid grid-cols-1 gap-6 border-t border-white/10 pt-12 md:grid-cols-2">
        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#121418] p-6">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-[#C8F135]">
              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
              <span>For Families & Elderly Loved Ones</span>
            </div>
            <h3 className="mt-2 font-display text-xl font-semibold text-[#F4F3EE]">
              Family Verification & Safe-Word Check
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#B8BAC0]">
              Received an urgent message from an unknown number claiming a relative is in trouble?
              Check for emotional pressure and verify safely using known numbers.
            </p>
          </div>
          <div className="mt-5">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-[#F4F3EE] hover:bg-white/10 whitespace-nowrap shrink-0"
            >
              <span>Open Protection Dashboard</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#121418] p-6">
          <div>
            <p className="text-sm font-semibold text-amber-400">Practice Before It Happens</p>
            <h3 className="mt-2 font-display text-xl font-semibold text-[#F4F3EE]">
              Interactive Scam Simulator & India Safety Center
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#B8BAC0]">
              Train on realistic fictional scenarios — Digital Arrest, Fake Bank KYC, Courier, Job
              Offers, and Family Impersonation — or access verified helpline 1930 guidance.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('simulator')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-[#F4F3EE] hover:bg-white/10 whitespace-nowrap shrink-0"
            >
              <span>Try Scam Simulator</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('safety')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-[#F4F3EE] hover:bg-white/10 whitespace-nowrap shrink-0"
            >
              <span>Safety Center (India)</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
