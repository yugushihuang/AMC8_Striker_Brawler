import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Lightbulb,
  ListChecks,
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
  onTwinSolved: () => void;
}

const TWIN_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function CoachMasterclassPanel({
  question,
  selectedIndex,
  twinPrompt,
  twinSolved,
  onStepCorrect,
  onTwinSolved,
}: CoachMasterclassPanelProps) {
  const data = buildBigExplanation(question, selectedIndex);

  // Default to Full Big Explanation immediately so students see the complete breakdown right away!
  const [studyMode, setStudyMode] = useState<'full' | 'interactive'>('full');
  const [unlockedStepCount, setUnlockedStepCount] = useState(1);
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});
  const [wrongMiniChoices, setWrongMiniChoices] = useState<Record<string, boolean>>({});
  const [twinWrongChoices, setTwinWrongChoices] = useState<Record<number, boolean>>({});

  const handleMiniChoice = (stepIndex: number, choiceIndex: number) => {
    if (completedSteps[stepIndex]) return;
    const step = question.steps[stepIndex];
    if (choiceIndex === step.correct) {
      setCompletedSteps((prev) => ({ ...prev, [stepIndex]: true }));
      onStepCorrect();
      if (stepIndex + 1 < question.steps.length) {
        setUnlockedStepCount((prev) => Math.max(prev, stepIndex + 2));
      }
    } else {
      setWrongMiniChoices((prev) => ({ ...prev, [`${stepIndex}-${choiceIndex}`]: true }));
    }
  };

  const handleTwinChoice = (choiceIndex: number) => {
    if (twinSolved) return;
    if (choiceIndex === question.twin.answer) {
      onTwinSolved();
    } else {
      setTwinWrongChoices((prev) => ({ ...prev, [choiceIndex]: true }));
    }
  };

  const allInteractiveDone = Object.keys(completedSteps).length >= question.steps.length;

  return (
    <section
      className="mt-6 space-y-6 rounded-2xl border border-amber-400/35 bg-[#0C151E] p-5 sm:p-6"
      data-testid="coach-masterclass"
      aria-label="Coach's Masterclass Big Explanation"
    >
      {/* Header + View Mode Switch */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>Coach&apos;s Masterclass · Deep-Dive Breakdown</span>
          </div>
          <h3 className="mt-1 font-display text-3xl font-bold tracking-wide text-white">
            Full AMC 8 Solution &amp; Mistake Review
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            {data.source} · {data.topic} · {data.tierLabel} · Saved to VAR Film Room
          </p>
        </div>

        <div
          className="inline-flex rounded-xl border border-white/10 bg-[#121D27] p-1"
          role="tablist"
          aria-label="Explanation mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={studyMode === 'full'}
            onClick={() => setStudyMode('full')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              studyMode === 'full'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Full Big Explanation
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={studyMode === 'interactive'}
            onClick={() => setStudyMode('interactive')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              studyMode === 'interactive'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Interactive Step Quiz
          </button>
        </div>
      </div>

      {/* 01. Exact Mistake Diagnosis: Your Pick vs Correct Answer */}
      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-slate-200">
          01. Mistake Diagnosis — Why Your Choice Missed
        </h4>
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-300">
              <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Your Pick: ({data.yourPickLetter}) {data.yourPickText}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-rose-100">{data.trapDiagnosis}</p>
          </div>

          <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {studyMode === 'full' || allInteractiveDone
                  ? `Correct Answer: (${data.correctLetter}) ${data.correctText}`
                  : 'Correct Answer (Complete steps below to reveal)'}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-emerald-100">
              {studyMode === 'full' || allInteractiveDone
                ? data.finalSynthesis
                : 'Switch to Full Big Explanation or walk through each checkpoint below to derive the exact answer.'}
            </p>
          </div>
        </div>
      </div>

      {/* 02. Core Strategy, Key Formula & Exam-Day Shortcut */}
      <div className="space-y-3 border-t border-white/10 pt-5">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-sky-300">
          <Lightbulb className="h-4 w-4" aria-hidden="true" />
          <span>02. Core Concept &amp; AMC 8 Honor Roll Playbook — {data.coreConceptTitle}</span>
        </h4>
        <div className="rounded-xl border border-sky-400/25 bg-[#101C28] p-4 space-y-3">
          <div>
            <p className="text-xs font-semibold text-sky-300">Key Formulas &amp; Theorems</p>
            <p className="mt-1 font-mono text-xs leading-relaxed text-slate-100 sm:text-sm">
              {data.keyFormula}
            </p>
          </div>
          <div className="border-t border-white/10 pt-3">
            <p className="text-xs font-semibold text-amber-300">Exam-Day Strategy &amp; Hint</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-200">{data.examShortcut}</p>
          </div>
        </div>
      </div>

      {/* 03. Complete Step-by-Step Worked Solution OR Interactive Step Quiz */}
      <div className="space-y-3 border-t border-white/10 pt-5">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
          <ListChecks className="h-4 w-4" aria-hidden="true" />
          <span>
            {studyMode === 'full'
              ? '03. Complete Step-by-Step Worked Walkthrough'
              : '03. Interactive Step-by-Step Checkpoint Quiz'}
          </span>
        </h4>

        {studyMode === 'full' ? (
          <div className="space-y-3">
            {data.workedStages.map((stage) => (
              <div
                key={stage.stepNumber}
                className="rounded-xl border border-white/10 bg-[#121D27] p-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-white">
                    Step {stage.stepNumber}. {stage.title}
                  </p>
                  <span className="font-mono text-xs font-bold text-emerald-300">
                    Result: {stage.keyResult}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-200">{stage.detail}</p>
              </div>
            ))}

            {/* Complete Worked Conclusion */}
            <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-4">
              <p className="text-xs font-semibold text-emerald-300">
                Complete Solution Summary · Final Answer: ({data.correctLetter}) {data.correctText}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-100">
                {data.finalSynthesis}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {question.steps.slice(0, unlockedStepCount).map((step, sIdx) => {
              const done = Boolean(completedSteps[sIdx]);
              return (
                <div
                  key={sIdx}
                  className={`rounded-xl border p-4 ${
                    done
                      ? 'border-emerald-400/35 bg-emerald-500/10'
                      : 'border-white/10 bg-[#121D27]'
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
        )}
      </div>

      {/* 04. Other Common AMC 8 Traps to Watch Out For */}
      {data.otherTraps.length > 0 && (
        <div className="space-y-3 border-t border-white/10 pt-5">
          <h4 className="flex items-center gap-2 text-sm font-semibold text-amber-300">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            <span>04. Other AMC 8 Decoy Traps in This Problem</span>
          </h4>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {data.otherTraps.map((trap) => (
              <div
                key={trap.letter}
                className="rounded-xl border border-white/10 bg-[#111B24] p-3.5"
              >
                <p className="font-mono text-xs font-bold text-slate-200">
                  ({trap.letter}) {trap.optionText}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{trap.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 05. Rebound Twin Drill — Prove Mastery Immediately */}
      <div
        className="space-y-3 border-t border-white/10 pt-5"
        data-testid="twin-drill-box"
      >
        <div className="rounded-xl border border-dashed border-sky-400/50 bg-sky-500/10 p-4">
          <p className="flex items-center gap-2 text-xs font-semibold text-sky-300">
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>05. {twinPrompt}</span>
          </p>
          <p className="mt-2 text-sm font-medium leading-relaxed text-slate-100">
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
              Comeback Mastery Confirmed (+20 XP) — {question.twin.explain}
            </p>
          )}
          {!twinSolved && Object.keys(twinWrongChoices).length > 0 && (
            <p className="mt-2.5 text-xs font-medium text-rose-300">
              Check Step 02 &amp; Step 03 above and try another option!
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
