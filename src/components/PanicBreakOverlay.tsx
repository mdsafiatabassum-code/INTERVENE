import { useState } from 'react';
import {
  CheckCircle2,
  PhoneOff,
  SearchCheck,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { ScamAnalysisResult } from '../types.ts';
import { RiskIndicator } from './RiskIndicator.tsx';
import { SpokenGuidanceButton } from './SpokenGuidanceButton.tsx';

interface PanicBreakOverlayProps {
  isOpen: boolean;
  analysis: ScamAnalysisResult | null;
  onClose: () => void;
  onOpenTrustedContact: () => void;
  onOpenSafetyCenter: () => void;
}

type ActiveGuide = 'none' | 'end_call' | 'verify' | 'get_help';

export function PanicBreakOverlay({
  isOpen,
  analysis,
  onClose,
  onOpenTrustedContact,
  onOpenSafetyCenter,
}: PanicBreakOverlayProps) {
  const [activeGuide, setActiveGuide] = useState<ActiveGuide>('none');

  if (!isOpen) return null;

  const riskLevel = analysis?.risk_level ?? 'HIGH';
  const mainTactic =
    analysis?.manipulation_tactics[0]?.name ??
    'Pressure to act immediately without verifying';
  const evidenceQuote =
    analysis?.evidence[0]?.quoted_text ??
    'Any request demanding secrecy, immediate payment, OTPs, or threatening arrest.';
  const immediateRec =
    analysis?.recommended_actions[0] ??
    'Pause right now. Do not transfer money, share an OTP, or install any screen-sharing app.';

  const spokenSummary = `Stop. Take a moment. This conversation shows suspicious manipulation tactics. You do not need to make an immediate financial decision. ${immediateRec}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="panic-break-title"
      className="fixed inset-0 z-50 overflow-y-auto bg-[#090A0C]/98 px-4 py-8 sm:px-6"
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="mx-auto max-w-3xl"
      >
        {/* Top bar inside calm modal */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-[#C8F135]">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <span>Panic Break · Calm Intervention</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Exit Panic Break"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#F4F3EE] hover:bg-white/10"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Return to App</span>
          </button>
        </div>

        {/* Calm Centerpiece */}
        <div className="mt-8">
          <RiskIndicator level={riskLevel} />
          <h1
            id="panic-break-title"
            className="mt-3 font-display text-3xl font-bold tracking-tight text-[#F4F3EE] sm:text-5xl"
          >
            STOP. TAKE A MOMENT.
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-[#D0D2D6]">
            This conversation contains suspicious manipulation tactics. You do not need to make an
            immediate financial decision.
          </p>

          <div className="mt-5">
            <SpokenGuidanceButton text={spokenSummary} label="Hear Calm Voice Guidance" />
          </div>
        </div>

        {/* Grounded Summary */}
        <div className="mt-8 grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-[#121418] p-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A4A6AC]">
              Main Tactic Identified
            </p>
            <p className="mt-1.5 text-base font-semibold text-[#F4F3EE]">{mainTactic}</p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C8F135]">
              Immediate Recommendation
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#F4F3EE]">{immediateRec}</p>
          </div>

          <div className="border-t border-white/10 pt-4 sm:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A4A6AC]">
              Evidence From Conversation
            </p>
            <p className="mt-1.5 text-sm italic text-[#D0D2D6]">“{evidenceQuote}”</p>
          </div>
        </div>

        {/* Three Large Action Buttons */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => setActiveGuide(activeGuide === 'end_call' ? 'none' : 'end_call')}
            className={`flex min-h-[76px] flex-col items-start justify-center rounded-xl border p-5 text-left transition-colors ${
              activeGuide === 'end_call'
                ? 'border-[#C8F135] bg-[#C8F135] text-[#0A0B0D]'
                : 'border-white/20 bg-[#15181E] text-[#F4F3EE] hover:border-[#C8F135]/60'
            }`}
          >
            <div className="flex items-center gap-2 font-display text-lg font-bold">
              <PhoneOff className="h-5 w-5" aria-hidden="true" />
              <span>END CALL</span>
            </div>
            <span
              className={`mt-1 text-xs ${
                activeGuide === 'end_call' ? 'text-[#0A0B0D]/80' : 'text-[#A4A6AC]'
              }`}
            >
              How to disconnect safely
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveGuide(activeGuide === 'verify' ? 'none' : 'verify')}
            className={`flex min-h-[76px] flex-col items-start justify-center rounded-xl border p-5 text-left transition-colors ${
              activeGuide === 'verify'
                ? 'border-[#C8F135] bg-[#C8F135] text-[#0A0B0D]'
                : 'border-white/20 bg-[#15181E] text-[#F4F3EE] hover:border-[#C8F135]/60'
            }`}
          >
            <div className="flex items-center gap-2 font-display text-lg font-bold">
              <SearchCheck className="h-5 w-5" aria-hidden="true" />
              <span>VERIFY</span>
            </div>
            <span
              className={`mt-1 text-xs ${
                activeGuide === 'verify' ? 'text-[#0A0B0D]/80' : 'text-[#A4A6AC]'
              }`}
            >
              Independent check checklist
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveGuide(activeGuide === 'get_help' ? 'none' : 'get_help')}
            className={`flex min-h-[76px] flex-col items-start justify-center rounded-xl border p-5 text-left transition-colors ${
              activeGuide === 'get_help'
                ? 'border-[#C8F135] bg-[#C8F135] text-[#0A0B0D]'
                : 'border-white/20 bg-[#15181E] text-[#F4F3EE] hover:border-[#C8F135]/60'
            }`}
          >
            <div className="flex items-center gap-2 font-display text-lg font-bold">
              <Users className="h-5 w-5" aria-hidden="true" />
              <span>GET HELP</span>
            </div>
            <span
              className={`mt-1 text-xs ${
                activeGuide === 'get_help' ? 'text-[#0A0B0D]/80' : 'text-[#A4A6AC]'
              }`}
            >
              Trusted contact & 1930
            </span>
          </button>
        </div>

        {/* Guided Panels */}
        {activeGuide === 'end_call' && (
          <div className="mt-6 rounded-xl border border-white/15 bg-[#121418] p-6">
            <h2 className="font-display text-xl font-semibold text-[#F4F3EE]">
              How to Disconnect Safely
            </h2>
            <p className="mt-1.5 text-xs text-[#A4A6AC]">
              Note: This website cannot terminate phone calls on your device. Use your phone’s own
              hang-up button.
            </p>
            <ol className="mt-4 space-y-2.5 text-sm text-[#D0D2D6]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C8F135]" />
                <span>
                  Say calmly: “I will verify this independently before taking any action,” then tap
                  the red Hang Up button on your phone.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C8F135]" />
                <span>
                  If they call back repeatedly, enable Airplane Mode for 2 minutes or silence unknown
                  callers so you have space to think.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C8F135]" />
                <span>
                  Do not uninstall or stay on any screen-sharing app (AnyDesk, TeamViewer,
                  QuickSupport). Disconnect Wi-Fi/Mobile Data if one was opened.
                </span>
              </li>
            </ol>
          </div>
        )}

        {activeGuide === 'verify' && (
          <div className="mt-6 rounded-xl border border-white/15 bg-[#121418] p-6">
            <h2 className="font-display text-xl font-semibold text-[#F4F3EE]">
              Independent Verification Checklist
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[#D0D2D6]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C8F135]" />
                <span>
                  Never use phone numbers, links, or UPI IDs provided inside the suspicious call or
                  message.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C8F135]" />
                <span>
                  For banks: check your official banking app or call the number printed on the back
                  of your physical debit/credit card.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C8F135]" />
                <span>
                  For police/government claims: visit your local police station or verify via
                  official <span className="font-mono text-[#F4F3EE]">.gov.in</span> portals. Real
                  officers do not conduct arrests over video calls or demand verification transfers.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C8F135]" />
                <span>
                  For family emergencies: call your relative’s previously saved phone number
                  directly.
                </span>
              </li>
            </ul>
          </div>
        )}

        {activeGuide === 'get_help' && (
          <div className="mt-6 rounded-xl border border-white/15 bg-[#121418] p-6">
            <h2 className="font-display text-xl font-semibold text-[#F4F3EE]">
              Get Help From Someone You Trust
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#B8BAC0]">
              Scammers rely on keeping you isolated. Talking to one trusted family member or friend
              for 60 seconds breaks the illusion immediately.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenTrustedContact();
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#C8F135] px-5 py-2.5 text-sm font-semibold text-[#0A0B0D] hover:bg-[#d6f65b]"
              >
                <span>Prepare Trusted Contact Alert</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSafetyCenter();
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-medium text-[#F4F3EE] hover:bg-white/10"
              >
                <span>Open Safety Center (Helpline 1930)</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
