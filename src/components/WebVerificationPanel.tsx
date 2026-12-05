import { useState } from 'react';
import { ExternalLink, Globe, Loader2, Search, AlertCircle } from 'lucide-react';
import type { SearchVerificationResult, TrustGapItem } from '../types.ts';
import { saveCloudVerificationApi, verifyClaimSearchApi } from '../services/api.ts';
import { useAuth } from '../contexts/AuthContext.tsx';

interface WebVerificationPanelProps {
  scamCategory: string;
  trustGaps: TrustGapItem[];
}

export function WebVerificationPanel({ scamCategory, trustGaps }: WebVerificationPanelProps) {
  const { user, getIdToken } = useAuth();
  const [queryInput, setQueryInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<SearchVerificationResult | null>(null);
  const [lastQuery, setLastQuery] = useState('');

  async function runVerification(queryText: string) {
    const trimmed = queryText.trim();
    if (trimmed.length < 4) {
      setErrorMsg('Enter a phone claim, department name, bank, or scam alert to verify.');
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    setLastQuery(trimmed);

    try {
      const res = await verifyClaimSearchApi({
        query: trimmed,
        context: `Suspected category: ${scamCategory}`,
      });
      setResult(res);

      if (user) {
        const token = await getIdToken();
        if (token) {
          saveCloudVerificationApi(token, { query: trimmed, ...res }).catch(() => {
            // Do not interrupt user display if cloud logging fails
          });
        }
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to verify via live web search right now.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-6 rounded-xl border border-white/10 bg-[#0A0B0D] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C8F135]">
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Live Web Fact-Check (Google Search Grounding)</span>
          </div>
          <p className="mt-1 text-sm text-[#A4A6AC]">
            Cross-check official websites, helplines, or government advisories directly against live
            web search results.
          </p>
        </div>
      </div>

      {trustGaps.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-medium text-[#A4A6AC]">
            Quick-verify a claim from this conversation:
          </p>
          <div className="flex flex-wrap gap-2">
            {trustGaps.slice(0, 3).map((gap, idx) => (
              <button
                key={idx}
                type="button"
                disabled={loading}
                onClick={() => {
                  const q = `Official verification and known scam advisories for: ${gap.claim}`;
                  setQueryInput(q);
                  void runVerification(q);
                }}
                className="min-h-[38px] rounded-lg border border-white/15 bg-[#121418] px-3 py-1.5 text-left text-xs text-[#D0D2D6] transition-colors hover:border-[#C8F135]/40 hover:text-[#F4F3EE] disabled:opacity-50"
              >
                Verify: “{gap.claim.slice(0, 68)}
                {gap.claim.length > 68 ? '…' : ''}”
              </button>
            ))}
          </div>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runVerification(queryInput);
        }}
        className="mt-4 flex flex-col gap-3 sm:flex-row"
      >
        <input
          type="text"
          value={queryInput}
          onChange={(e) => setQueryInput(e.target.value)}
          placeholder="e.g., Does CBI or TRAI conduct digital arrest video calls in India?"
          aria-label="Claim or organization to verify via web search"
          className="flex-1 rounded-lg border border-white/15 bg-[#121418] px-4 py-2.5 text-sm text-[#F4F3EE] placeholder-[#6B6E76] focus:border-[#C8F135] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#C8F135] px-5 py-2.5 text-xs font-semibold text-[#0A0B0D] hover:bg-[#d6f65b] disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Search className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{loading ? 'Checking Web...' : 'Verify With Google Search'}</span>
        </button>
      </form>

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2.5 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {result && (
        <div className="mt-5 rounded-lg border border-white/10 bg-[#121418] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A4A6AC]">
            Search-Grounded Check · {lastQuery}
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#E5E6EB]">
            {result.answer}
          </p>

          {result.sources.length > 0 && (
            <div className="mt-4 border-t border-white/10 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#C8F135]">
                Verified Web Sources ({result.sources.length})
              </p>
              <ul className="mt-2.5 space-y-2">
                {result.sources.map((src, idx) => (
                  <li key={`${src.uri}-${idx}`}>
                    <a
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D0D2D6] underline decoration-white/25 underline-offset-4 hover:text-[#C8F135]"
                    >
                      <span>{src.title}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
