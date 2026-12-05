import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Landmark,
  PhoneCall,
  ShieldCheck,
} from 'lucide-react';
import { SupportMapPanel } from './SupportMapPanel.tsx';

export function SafetyCenterPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6">
      <div className="border-b border-white/10 pb-6">
        <p className="text-xs font-medium text-[#C8F135]">Verified Official Resources</p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#F4F3EE]">
          Safety Center — India
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#A4A6AC]">
          Immediate reporting channels and practical steps if you suspect financial fraud, shared an
          OTP, or already transferred money. Reporting promptly improves the chance of freezing
          disputed funds, though recovery cannot be guaranteed.
        </p>
      </div>

      {/* Primary Official Channels */}
      <section className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="flex flex-col justify-between rounded-xl border border-white/15 bg-[#121418] p-6 sm:p-7">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-red-400">
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              <span>National Cybercrime Helpline (24×7)</span>
            </div>
            <h2 className="mt-2 font-display text-4xl font-bold tabular-nums text-[#F4F3EE]">
              1930
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#B8BAC0]">
              Operated by the Indian Cyber Crime Coordination Centre (I4C), Ministry of Home
              Affairs. Call immediately if money has left your bank, wallet, or UPI account so a
              financial fraud ticket can be logged rapidly.
            </p>
          </div>
          <div className="mt-6">
            <a
              href="tel:1930"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#C8F135] px-5 py-2.5 text-sm font-semibold text-[#0A0B0D] hover:bg-[#d6f65b]"
            >
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              <span>Call 1930</span>
            </a>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-white/15 bg-[#121418] p-6 sm:p-7">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C8F135]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Official Government Portal</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#F4F3EE]">
              National Cyber Crime Reporting Portal
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#B8BAC0]">
              File formal cybercrime, digital arrest impersonation, financial fraud, or suspicious
              communication complaints online through the Government of India portal.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="https://cybercrime.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-semibold text-[#F4F3EE] hover:bg-white/10"
            >
              <span>Visit cybercrime.gov.in</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="https://sancharsaathi.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-[#D0D2D6] hover:bg-white/10"
            >
              <span>Chakshu / Sanchar Saathi</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* Interactive Support & Verification Location Finder */}
      <SupportMapPanel />

      {/* Action Checklists */}
      <section className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#121418] p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-red-400">
            <Landmark className="h-4 w-4" aria-hidden="true" />
            <span>If You Already Transferred Money</span>
          </div>
          <ol className="mt-4 space-y-3 text-sm leading-relaxed text-[#D0D2D6]">
            <li className="flex items-start gap-2.5">
              <span className="font-mono font-semibold text-[#C8F135]">1.</span>
              <span>
                Call <strong className="text-[#F4F3EE]">1930</strong> immediately with the exact
                transaction date, amount, and UTR / UPI reference ID.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono font-semibold text-[#C8F135]">2.</span>
              <span>
                Contact your bank’s official fraud helpline (from the back of your card or official
                bank app) to block your debit/credit card, UPI, and net-banking access.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono font-semibold text-[#C8F135]">3.</span>
              <span>
                Submit a written complaint on{' '}
                <strong className="text-[#F4F3EE]">cybercrime.gov.in</strong> and keep your
                acknowledgement number for bank and police follow-up.
              </span>
            </li>
          </ol>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#121418] p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            <span>If You Shared an OTP, PIN, or Screen Access</span>
          </div>
          <ol className="mt-4 space-y-3 text-sm leading-relaxed text-[#D0D2D6]">
            <li className="flex items-start gap-2.5">
              <span className="font-mono font-semibold text-[#C8F135]">1.</span>
              <span>
                Disconnect Wi-Fi and mobile data immediately if you installed any remote-access app
                (AnyDesk, QuickSupport, TeamViewer), then uninstall that app.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono font-semibold text-[#C8F135]">2.</span>
              <span>
                From a separate clean device, change your net-banking, UPI PIN, and primary email
                passwords right away.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono font-semibold text-[#C8F135]">3.</span>
              <span>
                Notify your bank’s official fraud desk to place a temporary hold or monitor
                unauthorized logins.
              </span>
            </li>
          </ol>
        </div>
      </section>

      {/* Evidence Preservation Checklist */}
      <section className="mt-8 rounded-xl border border-white/10 bg-[#121418] p-6 sm:p-8">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#C8F135]">
          <FileText className="h-4 w-4" aria-hidden="true" />
          <span>Evidence Preservation Checklist</span>
        </div>
        <h3 className="mt-2 font-display text-xl font-semibold text-[#F4F3EE]">
          Save These Details Before Blocking or Deleting Chats
        </h3>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            'Transaction UTR / Reference Numbers, exact amounts, date, and timestamps',
            'Beneficiary UPI ID, bank account number, or wallet handle where funds were sent',
            'Caller phone numbers, WhatsApp/SMS screenshots, and profile display details',
            'Suspicious URLs, APK filenames, or fake notice PDFs sent during the interaction',
          ].map((item, idx) => (
            <div
              key={idx}
              className="flex items-start gap-3 rounded-lg border border-white/10 bg-[#0A0B0D] p-4 text-sm text-[#D0D2D6]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C8F135]" aria-hidden="true" />
              <span>{item}</span>
            </div>
          ))}
        </div>

        <p className="mt-6 border-t border-white/10 pt-4 text-xs leading-relaxed text-[#8E9199]">
          Verification Note: Always type official website addresses directly or use numbers printed
          on official bank cards and government portals. Beware of fake “refund recovery agents”
          online who charge fees to recover lost money—only official banks and law enforcement
          handle formal recovery workflows.
        </p>
      </section>
    </div>
  );
}
