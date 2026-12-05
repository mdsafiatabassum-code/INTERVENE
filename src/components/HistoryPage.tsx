import { useState } from 'react';
import { ArrowRight, Lock, LogIn, Search, Trash2 } from 'lucide-react';
import type { RiskLevel, SavedIncident } from '../types.ts';
import type { PrivacyPrefs } from '../services/storage.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { RiskIndicator } from './RiskIndicator.tsx';

interface HistoryPageProps {
  incidents: SavedIncident[];
  privacyPrefs: PrivacyPrefs;
  onUpdatePrivacyPrefs: (next: PrivacyPrefs) => void;
  onViewIncident: (incident: SavedIncident) => void;
  onDeleteIncident: (id: string) => void;
  onClearAll: () => void;
  onStartAnalyze: () => void;
}

export function HistoryPage({
  incidents,
  privacyPrefs,
  onUpdatePrivacyPrefs,
  onViewIncident,
  onDeleteIncident,
  onClearAll,
  onStartAnalyze,
}: HistoryPageProps) {
  const { user, isSigningIn, signInWithGoogle } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'ALL' | RiskLevel>('ALL');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const filtered = incidents.filter((item) => {
    if (riskFilter !== 'ALL' && item.analysis.risk_level !== riskFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.analysis.scam_category.toLowerCase().includes(q) ||
      item.analysis.summary.toLowerCase().includes(q) ||
      item.transcriptSnippet.toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-medium text-[#C8F135]">
            {user ? 'Synced to Your Signed-In Account & Device' : 'Local Device Storage'}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#F4F3EE]">
            Incident History & Privacy
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#A4A6AC]">
            {user
              ? `Signed in as ${user.email}. Your saved incident analyses are backed up to your private account. Raw audio files are never stored.`
              : 'Review past scam analyses stored privately on this device. Sign in with Google to back up your reports across sessions. Raw audio files are never stored.'}
          </p>
          {!user && (
            <button
              type="button"
              disabled={isSigningIn}
              onClick={() => void signInWithGoogle()}
              className="mt-3 inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-[#F4F3EE] hover:bg-white/10"
            >
              <LogIn className="h-3.5 w-3.5 text-[#C8F135]" aria-hidden="true" />
              <span>{isSigningIn ? 'Signing in...' : 'Sign In with Google to Sync History'}</span>
            </button>
          )}
        </div>

        {incidents.length > 0 && (
          <div className="flex items-center gap-2">
            {!confirmClearAll ? (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20 whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear All History</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClearAll(false);
                  }}
                  className="inline-flex min-h-[42px] items-center rounded-lg bg-red-500 px-4 py-2 text-xs font-semibold text-white hover:bg-red-600"
                >
                  Confirm Delete All
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="inline-flex min-h-[42px] items-center rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs text-[#D0D2D6] hover:bg-white/10"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Privacy Controls */}
      <section className="mt-6 rounded-xl border border-white/10 bg-[#121418] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-5 w-5 text-[#C8F135] shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#F4F3EE]">
                Privacy Controls
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[#A4A6AC]">
                Audio recordings are discarded immediately after transcription. Toggle whether
                conversation text is kept in local history for transcript replay.
              </p>
            </div>
          </div>

          <label className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#0A0B0D] px-4 py-2.5 text-xs font-medium text-[#F4F3EE] cursor-pointer">
            <input
              type="checkbox"
              checked={privacyPrefs.saveTranscriptText}
              onChange={(e) =>
                onUpdatePrivacyPrefs({ saveTranscriptText: e.target.checked })
              }
              className="h-4 w-4 accent-[#C8F135]"
            />
            <span>Save transcript text locally</span>
          </label>
        </div>
      </section>

      {/* Search & Filter */}
      {incidents.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C7E85]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search category, summary, or text..."
              aria-label="Search incident history"
              className="w-full rounded-lg border border-white/15 bg-[#121418] py-2.5 pl-10 pr-4 text-sm text-[#F4F3EE] placeholder-[#6B6E76] focus:border-[#C8F135] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#121418] p-1">
            {(['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setRiskFilter(level)}
                className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  riskFilter === level
                    ? 'bg-[#1D212A] text-[#C8F135]'
                    : 'text-[#A4A6AC] hover:text-[#F4F3EE]'
                }`}
              >
                {level === 'ALL' ? 'All Levels' : level}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* List */}
      {incidents.length === 0 ? (
        <div className="mt-8 rounded-xl border border-white/10 bg-[#121418] p-10 text-center">
          <p className="font-display text-lg font-semibold text-[#F4F3EE]">
            No Saved Incidents Yet
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#A4A6AC]">
            Analyses you run in the workspace are saved locally here so you can review tactics and
            recommendations later.
          </p>
          <button
            type="button"
            onClick={onStartAnalyze}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#C8F135] px-5 py-2.5 text-sm font-semibold text-[#0A0B0D] hover:bg-[#d6f65b]"
          >
            <span>Analyze a Conversation</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-8 rounded-xl border border-white/10 bg-[#121418] p-8 text-center text-sm text-[#A4A6AC]">
          No saved incidents match your current filter.
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {filtered.map((item) => {
            const detectedTactics = item.analysis.psychological_profile
              .filter((p) => p.detected)
              .map((p) => p.label);

            return (
              <article
                key={item.id}
                className="rounded-xl border border-white/10 bg-[#121418] p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#A4A6AC]">
                      <RiskIndicator level={item.analysis.risk_level} />
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#F4F3EE]">
                        {item.analysis.scam_category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {new Date(item.createdAt).toLocaleString()}
                      </span>
                      {item.isDemo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Fictional Demo</span>
                        </>
                      )}
                    </div>
                    <p className="mt-2.5 text-base font-medium leading-relaxed text-[#F4F3EE]">
                      {item.analysis.summary}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onViewIncident(item)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#C8F135] px-4 py-2 text-xs font-semibold text-[#0A0B0D] hover:bg-[#d6f65b] whitespace-nowrap"
                    >
                      <span>View Report</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteIncident(item.id)}
                      aria-label={`Delete incident from ${new Date(item.createdAt).toLocaleString()}`}
                      className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[#A4A6AC] hover:border-red-400/50 hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 text-xs md:grid-cols-2">
                  <div>
                    <p className="font-semibold uppercase tracking-wider text-[#A4A6AC]">
                      Detected Psychological Tactics
                    </p>
                    <p className="mt-1 text-sm text-[#D0D2D6]">
                      {detectedTactics.length > 0
                        ? detectedTactics.join(' · ')
                        : 'No major coercion tactics flagged'}
                    </p>
                  </div>

                  <div>
                    <p className="font-semibold uppercase tracking-wider text-[#A4A6AC]">
                      Key Recommended Actions
                    </p>
                    <ul className="mt-1 space-y-1 text-sm text-[#D0D2D6]">
                      {item.analysis.recommended_actions.slice(0, 2).map((act, idx) => (
                        <li key={idx}>· {act}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
