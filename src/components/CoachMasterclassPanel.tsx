import { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  ListChecks,
  Lock,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { AMCQuestion } from '../data/questions';
import { buildBigExplanation } from '../utils/explanationBuilder';

interface CoachMasterclassPanelProps {
  question: AMCQuestion;
  selectedIndex: number;
  twinPrompt: string;
  twinSolved: boolean;
  onStepCorrect: () => void;
  onStepsProgress?: (completedCount: number) => void;
  onTwinSolved: () => void;
}

const TWIN_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function CoachMasterclassPanel({
  question,
  selectedIndex,
  twinPrompt,
  twinSolved,
  onStepCorrect,
  onStepsProgress,
  onTwinSolved,
}: CoachMasterclassPanelProps) {
  const data = buildBigExplanation(question, selectedIndex);

  const [showWorkedSolution, setShowWorkedSolution] = useState(false);
  const [unlockedStepCount, setUnlockedStepCount] = useState(1);
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});
  const [wrongMiniChoices, setWrongMiniChoices] = useState<Record<string, boolean>>({});
  const [twinWrongChoices, setTwinWrongChoices] = useState<Record<number, boolean>>({});

  // Reset local mastery checkpoints when question changes
  useEffect(() => {
    setShowWorkedSolution(false);
    setUnlockedStepCount(1);
    setCompletedSteps({});
    setWrongMiniChoices({});
    setTwinWrongChoices({});
    onStepsProgress?.(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id]);

  const completedCount = Object.keys(completedSteps).length;
  const totalSteps = question.steps.length;
  const conceptPassed = completedCount >= totalSteps;

  const handleMiniChoice = (stepIndex: number, choiceIndex: number) => {
    if (completedSteps[stepIndex]) return;
    const step = question.steps[stepIndex];
    if (choiceIndex === step.correct) {
      const nextCompleted = { ...completedSteps, [stepIndex]: true };
      const nextCount = Object.keys(nextCompleted).length;
      setCompletedSteps(nextCompleted);
      onStepCorrect();
      onStepsProgress?.(nextCount);
      if (stepIndex + 1 < question.steps.length) {
        setUnlockedStepCount((prev) => Math.max(prev, stepIndex + 2));
      }
    } else {
      setWrongMiniChoices((prev) => ({ ...prev, [`${stepIndex}-${choiceIndex}`]: true }));
    }
  };

  const handleTwinChoice = (choiceIndex: number) => {
    if (!conceptPassed || twinSolved) return;
    if (choiceIndex === question.twin.answer) {
      onTwinSolved();
    } else {
      setTwinWrongChoices((prev) => ({ ...prev, [choiceIndex]: true }));
    }
  };

  return (
    <section
      className="mt-6 space-y-5 rounded-2xl border border-amber-400/35 bg-[#0C151E] p-5 sm:p-6"
      data-testid="coach-masterclass"
      aria-label="Mastery Check"
    >
      {/* Header + 2-Stage Mastery Gate Progress */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>
              {data.topic} · {data.source}
            </span>
          </div>
          <h3 className="mt-1 font-display text-2xl font-bold tracking-wide text-white sm:text-3xl">
            Let&apos;s Master This Idea Before Moving On
          </h3>
        </div>

        {/* Live 2-Step Gate Tracker */}
        <div
          className="flex flex-wrap items-center gap-2"
          data-testid="mastery-gate-tracker"
        >
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold ${
              conceptPassed
                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                : 'border-amber-400/50 bg-amber-400/15 text-amber-200'
            }`}
          >
            {conceptPassed ? (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              1. Concept ({completedCount}/{totalSteps})
            </span>
          </span>

          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold ${
              twinSolved
                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                : conceptPassed
                  ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                  : 'border-white/10 bg-[#121D27] text-slate-400'
            }`}
          >
            {twinSolved ? (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : conceptPassed ? (
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>2. Similar Problem</span>
          </span>
        </div>
      </div>

      {/* Why Your Pick Missed + Key Formula */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-300">
            <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Why ({data.yourPickLetter}) {data.yourPickText} Missed
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-rose-100">{data.trapDiagnosis}</p>
        </div>

        <div className="rounded-xl border border-sky-400/30 bg-[#101C28] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
            <Lightbulb className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Key Rule · {data.coreConceptTitle}</span>
          </div>
          <p className="mt-2 font-mono text-xs leading-relaxed text-slate-100">
            {data.keyFormula}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">{data.examShortcut}</p>
        </div>
      </div>

      {/* Optional Worked Walkthrough Toggle (if student wants to review the full explanation) */}
      <div>
        <button
          type="button"
          onClick={() => setShowWorkedSolution((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-sky-200"
        >
          {showWorkedSolution ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {showWorkedSolution ? 'Hide Full Worked Solution' : 'Need a refresher? View Full Worked Solution'}
          </span>
        </button>

        {showWorkedSolution && (
          <div className="mt-3 space-y-2.5 rounded-xl border border-white/10 bg-[#111B24] p-4">
            {data.workedStages.map((stage) => (
              <div key={stage.stepNumber} className="text-sm leading-relaxed text-slate-200">
                <span className="font-semibold text-emerald-300">Step {stage.stepNumber}:</span>{' '}
                {stage.detail}
              </div>
            ))}
            <div className="border-t border-white/10 pt-2.5 text-sm font-medium text-emerald-200">
              Answer: ({data.correctLetter}) {data.correctText} — {data.finalSynthesis}
            </div>
          </div>
        )}
      </div>

      {/* CHECKPOINT 1: Interactive Concept Check (Required) */}
      <div
        className="space-y-3 border-t border-white/10 pt-5"
        data-testid="concept-checkpoint-box"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-2 text-sm font-bold text-amber-300">
            <ListChecks className="h-4 w-4" aria-hidden="true" />
            <span>Step 1 · Check the Concept ({completedCount}/{totalSteps})</span>
          </h4>
          {conceptPassed && (
            <span className="text-xs font-semibold text-emerald-300">
              Passed — Similar Problem Unlocked!
            </span>
          )}
        </div>

        <div className="space-y-3">
          {question.steps.slice(0, unlockedStepCount).map((step, sIdx) => {
            const done = Boolean(completedSteps[sIdx]);
            return (
              <div
                key={sIdx}
                data-testid={`concept-step-${sIdx}`}
                className={`rounded-xl border p-4 ${
                  done
                    ? 'border-emerald-400/35 bg-emerald-500/10'
                    : 'border-amber-400/30 bg-[#121D27]'
                }`}
              >
                <p className="whitespace-pre-line text-sm font-medium leading-relaxed text-slate-100">
                  {step.prompt}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {step.choices.map((ch, cIdx) => {
                    const isWrong = Boolean(wrongMiniChoices[`${sIdx}-${cIdx}`]);
                    const isRight = done && cIdx === step.correct;
                    return (
                      <button
                        key={cIdx}
                        type="button"
                        disabled={done || isWrong}
                        data-testid={`concept-step-${sIdx}-choice-${cIdx}`}
                        onClick={() => handleMiniChoice(sIdx, cIdx)}
                        className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                          isRight
                            ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                            : isWrong
                              ? 'border-rose-400/50 bg-rose-500/20 text-rose-200 line-through'
                              : 'border-white/15 bg-[#172430] text-slate-100 hover:border-amber-400'
                        }`}
                      >
                        {ch}
                      </button>
                    );
                  })}
                </div>
                {done && (
                  <p className="mt-2.5 text-sm leading-relaxed text-emerald-300">
                    Correct — {step.explain}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* CHECKPOINT 2: Similar Problem Mastery Check (Unlocks after Checkpoint 1) */}
      <div
        className="space-y-3 border-t border-white/10 pt-5"
        data-testid="twin-drill-box"
      >
        <div
          className={`rounded-xl border p-4 ${
            twinSolved
              ? 'border-emerald-400/50 bg-emerald-500/10'
              : conceptPassed
                ? 'border-dashed border-sky-400/60 bg-sky-500/10'
                : 'border-white/10 bg-[#101922] opacity-75'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p
              className={`flex items-center gap-2 text-sm font-bold ${
                twinSolved
                  ? 'text-emerald-300'
                  : conceptPassed
                    ? 'text-sky-300'
                    : 'text-slate-400'
              }`}
            >
              {conceptPassed ? (
                <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>Step 2 · Try a Similar Problem</span>
            </p>
            {!conceptPassed && (
              <span className="text-xs font-medium text-slate-400">
                Finish Step 1 above to unlock
              </span>
            )}
          </div>

          {conceptPassed ? (
            <>
              <p className="mt-1.5 text-xs font-medium text-sky-200">{twinPrompt}</p>
              <p className="mt-2.5 text-sm font-medium leading-relaxed text-slate-100">
                {question.twin.text}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {question.twin.options.map((opt, idx) => {
                  const isWrong = Boolean(twinWrongChoices[idx]);
                  const isRight = twinSolved && idx === question.twin.answer;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={twinSolved || isWrong}
                      data-testid={`twin-choice-${idx}`}
                      onClick={() => handleTwinChoice(idx)}
                      className={`rounded-lg border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        isRight
                          ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                          : isWrong
                            ? 'border-rose-400/50 bg-rose-500/20 text-rose-200 line-through'
                            : 'border-white/15 bg-[#121C25] text-slate-100 hover:border-sky-400'
                      }`}
                    >
                      ({TWIN_LETTERS[idx]}) {opt}
                    </button>
                  );
                })}
              </div>
              {twinSolved && (
                <p className="mt-3 text-sm font-semibold text-emerald-300">
                  Mastered! (+20 XP) — {question.twin.explain}
                </p>
              )}
              {!twinSolved && Object.keys(twinWrongChoices).length > 0 && (
                <p className="mt-2.5 text-xs font-medium text-rose-300">
                  Not quite — check the Key Rule above and try another choice!
                </p>
              )}
            </>
          ) : (
            <p className="mt-2 text-xs text-slate-400">
              Complete the concept check above, then solve a fresh similar problem to prove you&apos;ve got it.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
