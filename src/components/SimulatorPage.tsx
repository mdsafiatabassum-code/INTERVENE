import { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronRight,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { SIMULATOR_SCENARIOS } from '../data/scenarios.ts';
import {
  loadSimulatorProgress,
  resetSimulatorProgress,
  saveSimulatorProgress,
  type SimulatorProgress,
} from '../services/storage.ts';

export function SimulatorPage() {
  const [progress, setProgress] = useState<SimulatorProgress>(() => loadSimulatorProgress());
  const [activeId, setActiveId] = useState<string>(SIMULATOR_SCENARIOS[0].id);

  const scenario =
    SIMULATOR_SCENARIOS.find((s) => s.id === activeId) ?? SIMULATOR_SCENARIOS[0];
  const selectedOptionId = progress.selectedAnswers[scenario.id];
  const hasAnswered = Boolean(selectedOptionId);
  const chosenOption = scenario.options.find((o) => o.id === selectedOptionId);

  function handleAnswer(optionId: string, isCorrect: boolean) {
    if (hasAnswered) return;
    const next: SimulatorProgress = {
      completedIds: progress.completedIds.includes(scenario.id)
        ? progress.completedIds
        : [...progress.completedIds, scenario.id],
      correctIds:
        isCorrect && !progress.correctIds.includes(scenario.id)
          ? [...progress.correctIds, scenario.id]
          : progress.correctIds,
      selectedAnswers: {
        ...progress.selectedAnswers,
        [scenario.id]: optionId,
      },
    };
    setProgress(next);
    saveSimulatorProgress(next);
  }

  function handleReset() {
    const empty = resetSimulatorProgress();
    setProgress(empty);
  }

  function goToNextScenario() {
    const currentIndex = SIMULATOR_SCENARIOS.findIndex((s) => s.id === scenario.id);
    const nextScenario = SIMULATOR_SCENARIOS[(currentIndex + 1) % SIMULATOR_SCENARIOS.length];
    setActiveId(nextScenario.id);
  }

  const totalScenarios = SIMULATOR_SCENARIOS.length;
  const completedCount = progress.completedIds.length;
  const correctCount = progress.correctIds.length;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-medium text-[#C8F135]">
            Educational Simulation · Fictional Scenarios Only
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#F4F3EE]">
            Interactive Scam Simulator
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#A4A6AC]">
            Practice recognizing psychological manipulation in realistic fictional scripts before
            encountering them in real life. Progress is saved locally in your browser.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="rounded-lg border border-white/10 bg-[#121418] px-4 py-2.5 text-right">
            <p className="text-[11px] text-[#A4A6AC]">Practice Progress</p>
            <p className="font-mono text-sm font-semibold tabular-nums text-[#F4F3EE]">
              {correctCount}/{totalScenarios} Correct · {completedCount}/{totalScenarios} Completed
            </p>
          </div>

          {completedCount > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#D0D2D6] hover:bg-white/10 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Scenario Selector */}
        <aside className="space-y-2 lg:col-span-4">
          {SIMULATOR_SCENARIOS.map((item, idx) => {
            const isActive = item.id === scenario.id;
            const isDone = progress.completedIds.includes(item.id);
            const isCorrect = progress.correctIds.includes(item.id);

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                className={`w-full rounded-xl border p-4 text-left transition-colors ${
                  isActive
                    ? 'border-[#C8F135] bg-[#14181F]'
                    : 'border-white/10 bg-[#121418] hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-[#A4A6AC]">
                  <span className="font-mono tabular-nums">
                    0{idx + 1} · {item.category}
                  </span>
                  {isDone &&
                    (isCorrect ? (
                      <CheckCircle2 className="h-4 w-4 text-[#C8F135]" aria-label="Correct" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-400" aria-label="Reviewed" />
                    ))}
                </div>
                <p className="mt-1.5 font-display text-base font-semibold text-[#F4F3EE]">
                  {item.title}
                </p>
                <p className="mt-0.5 text-xs text-[#8E9199]">
                  {item.difficulty} · {item.channel}
                </p>
              </button>
            );
          })}
        </aside>

        {/* Active Simulation Stage */}
        <main className="rounded-xl border border-white/10 bg-[#121418] p-6 sm:p-8 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4 text-xs text-[#A4A6AC]">
            <span>Fictional Educational Simulation</span>
            <span>{scenario.fictionalCaller}</span>
          </div>

          <h2 className="mt-4 font-display text-2xl font-bold text-[#F4F3EE]">
            {scenario.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#B8BAC0]">{scenario.setup}</p>

          {/* Script Messages */}
          <div className="mt-6 space-y-3">
            {scenario.messages.map((msg) => (
              <div
                key={msg.id}
                className="rounded-xl border border-white/10 bg-[#0A0B0D] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#D0D2D6]">{msg.speaker}</span>
                  {hasAnswered && msg.tactic && (
                    <span className="font-medium text-amber-300">{msg.tactic}</span>
                  )}
                </div>
                <p className="mt-2 text-base leading-relaxed text-[#F4F3EE]">“{msg.text}”</p>
                {hasAnswered && msg.explanation && (
                  <p className="mt-2 border-t border-white/10 pt-2 text-xs text-[#A4A6AC]">
                    {msg.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Decision Question */}
          <div className="mt-8 border-t border-white/10 pt-6">
            <h3 className="font-display text-lg font-semibold text-[#F4F3EE]">
              {scenario.question}
            </h3>

            <div className="mt-4 space-y-2.5">
              {scenario.options.map((opt) => {
                const isSelected = selectedOptionId === opt.id;
                let borderStyle = 'border-white/15 bg-[#0A0B0D] hover:border-[#C8F135]/50';
                if (hasAnswered) {
                  if (opt.isCorrect) {
                    borderStyle = 'border-[#C8F135] bg-[#C8F135]/10';
                  } else if (isSelected && !opt.isCorrect) {
                    borderStyle = 'border-red-400 bg-red-500/10';
                  } else {
                    borderStyle = 'border-white/10 bg-[#0A0B0D] opacity-60';
                  }
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={hasAnswered}
                    onClick={() => handleAnswer(opt.id, opt.isCorrect)}
                    className={`flex w-full items-start justify-between gap-3 rounded-xl border p-4 text-left text-sm transition-colors ${borderStyle}`}
                  >
                    <span className="leading-relaxed text-[#F4F3EE]">{opt.label}</span>
                    {hasAnswered && opt.isCorrect && (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#C8F135]" />
                    )}
                    {hasAnswered && isSelected && !opt.isCorrect && (
                      <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Debrief Reveal */}
          {hasAnswered && (
            <div className="mt-8 space-y-5 rounded-xl border border-white/15 bg-[#0A0B0D] p-6">
              <div className="flex items-center gap-2.5">
                {chosenOption?.isCorrect ? (
                  <>
                    <Award className="h-5 w-5 text-[#C8F135]" aria-hidden="true" />
                    <span className="font-display text-lg font-semibold text-[#C8F135]">
                      Spot On — You Recognized the Manipulation
                    </span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-5 w-5 text-amber-400" aria-hidden="true" />
                    <span className="font-display text-lg font-semibold text-amber-300">
                      Here Is What Happened Under the Surface
                    </span>
                  </>
                )}
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A4A6AC]">
                  Correct Interpretation
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#F4F3EE]">
                  {scenario.correctInterpretation}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                    Psychological Tactic
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#F4F3EE]">
                    {scenario.psychologicalTactic}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#C8F135]">
                    Safe Response
                  </p>
                  <p className="mt-1 text-sm italic text-[#F4F3EE]">“{scenario.safeResponse}”</p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A4A6AC]">
                  Key Red Flags
                </p>
                <ul className="mt-2 space-y-1.5 text-sm text-[#D0D2D6]">
                  {scenario.redFlags.map((flag, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-[#C8F135]" aria-hidden="true">
                        ·
                      </span>
                      <span>{flag}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="border-t border-white/10 pt-4 text-xs leading-relaxed text-[#A4A6AC]">
                {scenario.explanation}
              </p>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={goToNextScenario}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#C8F135] px-5 py-2.5 text-sm font-semibold text-[#0A0B0D] hover:bg-[#d6f65b]"
                >
                  <span>Next Scenario</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
