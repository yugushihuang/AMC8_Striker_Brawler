import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  HelpCircle,
  LogOut,
  RotateCcw,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { DIFFICULTY_LABELS } from '../data/questions';
import { MatchSession, formatTimer, getXpForDifficulty } from '../utils/gameEngine';
import { QuestionDiagram } from './QuestionDiagram';
import { TacticalScratchpad } from './TacticalScratchpad';

interface MatchArenaViewProps {
  match: MatchSession;
  playerName: string;
  soundEnabled: boolean;
  onSelectOption: (idx: number) => void;
  onSubmitAnswer: () => void;
  onNextQuestion: () => void;
  onExitMatch: () => void;
  onToggleSound: () => void;
  onStepCorrect: () => void;
  onTwinSolved: (isComeback: boolean) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;
const TWIN_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function MatchArenaView({
  match,
  playerName,
  soundEnabled,
  onSelectOption,
  onSubmitAnswer,
  onNextQuestion,
  onExitMatch,
  onToggleSound,
  onStepCorrect,
  onTwinSolved,
}: MatchArenaViewProps) {
  const q = match.questions[match.index];
  const [showHint, setShowHint] = useState(false);

  // Interactive VAR coaching state per question
  const [unlockedStepCount, setUnlockedStepCount] = useState(1);
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});
  const [wrongMiniChoices, setWrongMiniChoices] = useState<Record<string, boolean>>({});
  const [skippedToFull, setSkippedToFull] = useState(false);

  // Twin drill state per question
  const [showTwin, setShowTwin] = useState(false);
  const [twinSolved, setTwinSolved] = useState(false);
  const [twinWrongChoices, setTwinWrongChoices] = useState<Record<number, boolean>>({});

  // Reset per-question local interactive UI whenever question index changes
  useEffect(() => {
    setShowHint(false);
    setUnlockedStepCount(1);
    setCompletedSteps({});
    setWrongMiniChoices({});
    setSkippedToFull(false);
    setShowTwin(false);
    setTwinSolved(false);
    setTwinWrongChoices({});
  }, [match.index, q.id]);

  const isCorrect = match.answered && match.selected === q.answer;
  const isWrong = match.answered && match.selected !== q.answer;
  const xpGain = getXpForDifficulty(q.difficulty);
  const isLastQuestion = match.index + 1 >= match.questions.length;

  const progressPct =
    match.questions.length > 1
      ? Math.round((match.index / (match.questions.length - 1)) * 90)
      : 45;

  const handleMiniChoice = (stepIndex: number, choiceIndex: number) => {
    if (completedSteps[stepIndex]) return;
    const step = q.steps[stepIndex];
    if (choiceIndex === step.correct) {
      setCompletedSteps((prev) => ({ ...prev, [stepIndex]: true }));
      onStepCorrect();
      if (stepIndex + 1 < q.steps.length) {
        setUnlockedStepCount((prev) => Math.max(prev, stepIndex + 2));
      } else {
        setShowTwin(true);
      }
    } else {
      setWrongMiniChoices((prev) => ({ ...prev, [`${stepIndex}-${choiceIndex}`]: true }));
    }
  };

  const handleSkipSteps = () => {
    setSkippedToFull(true);
    setShowTwin(true);
  };

  const handleTwinChoice = (choiceIndex: number, isComeback: boolean) => {
    if (twinSolved) return;
    if (choiceIndex === q.twin.answer) {
      setTwinSolved(true);
      onTwinSolved(isComeback);
    } else {
      setTwinWrongChoices((prev) => ({ ...prev, [choiceIndex]: true }));
    }
  };

  const allStepsFinished = Object.keys(completedSteps).length >= q.steps.length;

  return (
    <div className="space-y-5" data-testid="match-arena">
      {/* Match Scoreboard */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#121C25] px-5 py-4">
        <div className="flex flex-wrap items-center gap-3.5">
          <span className="font-display text-lg font-bold tracking-wide text-emerald-400">
            {playerName.toUpperCase()}
          </span>
          <div
            className="rounded-lg border border-amber-400/40 bg-[#0B1218] px-3.5 py-1 font-mono text-xl font-bold tracking-widest text-amber-400 tabular-nums"
            aria-label={`Score ${match.us} to ${match.them}`}
          >
            {match.us} – {match.them}
          </div>
          <span className="font-display text-lg font-bold tracking-wide text-slate-300">
            {match.opponent}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-xs font-semibold text-slate-300 tabular-nums">
            Shot {match.index + 1} / {match.questions.length}
          </span>

          {match.timeLeft > 0 && (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-amber-300 tabular-nums">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{formatTimer(match.timeLeft)}</span>
            </span>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#172430] text-slate-300 transition-colors hover:border-white/25 hover:text-white"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onExitMatch}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-[#172430] px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-white/25 hover:text-white whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Exit</span>
          </button>
        </div>
      </div>

      {/* Pitch Possession Progress Bar */}
      <div
        className="relative flex h-9 items-center overflow-hidden rounded-lg border border-emerald-400/25 bg-gradient-to-r from-[#064E3B] via-[#047857] to-[#064E3B] px-3"
        aria-label={`Match progress: question ${match.index + 1} of ${match.questions.length}`}
      >
        <div className="absolute inset-y-0 left-1/2 w-px bg-white/30" aria-hidden="true" />
        <div
          className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/30"
          aria-hidden="true"
        />
        <div className="relative mr-20 h-full flex-1">
          <div
            className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-900 bg-white shadow transition-all duration-300"
            style={{ left: `${Math.max(4, Math.min(96, progressPct))}%` }}
            aria-hidden="true"
          />
        </div>
        <span className="relative z-10 text-[11px] font-mono font-semibold text-emerald-100/85 whitespace-nowrap">
          GOAL LINE
        </span>
      </div>

      {/* Two-Zone Sandbox Layout: Question + Coach (Left) | Scratchpad (Right) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="rounded-2xl border border-white/10 bg-[#121C25] p-6 lg:col-span-7 lg:p-7">
          {/* Unboxed Metadata Line (Zero-Pill Discipline) */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-slate-400">
            <span className="font-mono font-semibold text-sky-300">{q.source}</span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-300">{q.topic}</span>
            <span aria-hidden="true">·</span>
            <span>{DIFFICULTY_LABELS[q.difficulty]}</span>
          </div>

          {/* Problem Statement */}
          <p className="mt-4 text-[17px] font-medium leading-relaxed text-slate-100">{q.text}</p>

          {/* Optional Vector Diagram */}
          {q.diagramId && <QuestionDiagram diagramId={q.diagramId} />}

          {/* Multiple-Choice Options A-E */}
          <div className="mt-5 grid gap-2.5" role="radiogroup" aria-label="Answer choices">
            {q.options.map((opt, idx) => {
              const selected = match.selected === idx;
              const isRightChoice = match.answered && idx === q.answer;
              const isWrongPick = match.answered && selected && idx !== q.answer;

              let borderClasses = 'border-white/10 bg-[#172430] hover:border-emerald-400/50';
              if (isRightChoice) {
                borderClasses = 'border-emerald-400 bg-emerald-500/15';
              } else if (isWrongPick) {
                borderClasses = 'border-rose-400 bg-rose-500/15';
              } else if (selected) {
                borderClasses = 'border-sky-400 bg-sky-500/15';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={match.answered}
                  onClick={() => onSelectOption(idx)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left text-[15px] font-semibold text-slate-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:cursor-default ${borderClasses}`}
                >
                  <span className="flex items-center gap-3.5">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold ${
                        isRightChoice
                          ? 'bg-emerald-500 text-slate-950'
                          : isWrongPick
                            ? 'bg-rose-500 text-white'
                            : selected
                              ? 'bg-sky-400 text-slate-950'
                              : 'bg-white/10 text-slate-200'
                      }`}
                    >
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span>{opt}</span>
                  </span>

                  {isRightChoice && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>Correct</span>
                    </span>
                  )}
                  {isWrongPick && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-300">
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      <span>Missed</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Submit & Hint Controls */}
          {!match.answered && (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onSubmitAnswer}
                disabled={match.selected === null}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
              >
                <span>Take Shot</span>
              </button>

              <button
                type="button"
                aria-expanded={showHint}
                onClick={() => setShowHint((prev) => !prev)}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-[#172430] px-4 text-xs font-semibold text-slate-200 transition-colors hover:border-sky-400/50 hover:text-sky-200 whitespace-nowrap"
              >
                <HelpCircle className="h-4 w-4 text-sky-400" aria-hidden="true" />
                <span>{showHint ? 'Hide Hint' : 'Sideline Hint'}</span>
              </button>
            </div>
          )}

          {showHint && !match.answered && (
            <div className="mt-4 rounded-xl border border-sky-400/30 bg-sky-500/10 p-4 text-sm leading-relaxed text-sky-100">
              <strong className="font-semibold text-sky-300">Sideline Hint:</strong> {q.hint}
            </div>
          )}

          {/* SUCCESS PANEL */}
          {isCorrect && (
            <div className="mt-6 rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-bold text-emerald-300">
                  Goal Scored — Top-Corner Finish
                </h2>
                <span className="font-mono text-sm font-bold text-amber-300 tabular-nums">
                  +{xpGain} XP
                </span>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-200">{q.fullExplanation}</p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onNextQuestion}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 whitespace-nowrap"
                >
                  <span>{isLastQuestion ? 'Final Whistle' : 'Next Possession'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                {!showTwin && (
                  <button
                    type="button"
                    onClick={() => setShowTwin(true)}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-[#121C25] px-4 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-400/50 hover:text-amber-200 whitespace-nowrap"
                  >
                    <span>Bonus Twin Drill (+20 XP)</span>
                  </button>
                )}
              </div>

              {showTwin && (
                <TwinDrillBlock
                  qTwin={q.twin}
                  isComeback={false}
                  twinSolved={twinSolved}
                  twinWrongChoices={twinWrongChoices}
                  onAnswer={handleTwinChoice}
                />
              )}
            </div>
          )}

          {/* COACH'S VAR TUTOR (ON WRONG ANSWER) */}
          {isWrong && (
            <div
              className="mt-6 rounded-xl border border-amber-400/40 bg-[#0E1821] p-5"
              data-testid="var-tutor-panel"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl font-bold text-amber-300">
                    Coach&apos;s VAR Review
                  </h2>
                  <p className="text-xs text-slate-400">
                    Saved to your VAR Film Room · Master the play in 3 quick checks
                  </p>
                </div>
              </div>

              {/* Choice-Specific Diagnosis */}
              <div className="mt-4 rounded-lg border border-rose-400/30 bg-rose-500/10 p-3.5 text-sm leading-relaxed text-rose-100">
                <strong className="font-semibold text-rose-200">
                  Why ({OPTION_LETTERS[match.selected ?? 0]}) {q.options[match.selected ?? 0]} missed:
                </strong>{' '}
                {q.wrongFeedback[match.selected ?? 0] ??
                  'Let us break down the exact game plan step by step.'}
              </div>

              {/* Interactive Socratic Steps OR Full Solution */}
              <div className="mt-4 space-y-3">
                {skippedToFull ? (
                  <div className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 p-4">
                    <p className="text-sm font-semibold text-emerald-300">
                      Full Solution — Correct Answer: ({OPTION_LETTERS[q.answer]}) {q.options[q.answer]}
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                      {q.fullExplanation}
                    </p>
                  </div>
                ) : (
                  <>
                    {q.steps.slice(0, unlockedStepCount).map((step, sIdx) => {
                      const stepDone = Boolean(completedSteps[sIdx]);
                      return (
                        <div
                          key={sIdx}
                          className={`rounded-lg border p-4 ${
                            stepDone
                              ? 'border-emerald-400/35 bg-emerald-500/[0.07]'
                              : 'border-white/10 bg-[#121C25]'
                          }`}
                        >
                          <p className="whitespace-pre-line text-sm font-medium leading-relaxed text-slate-100">
                            {step.prompt}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            {step.choices.map((ch, cIdx) => {
                              const isWrongMini = Boolean(wrongMiniChoices[`${sIdx}-${cIdx}`]);
                              const isRightMini = stepDone && cIdx === step.correct;
                              return (
                                <button
                                  key={cIdx}
                                  type="button"
                                  disabled={stepDone || isWrongMini}
                                  onClick={() => handleMiniChoice(sIdx, cIdx)}
                                  className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                                    isRightMini
                                      ? 'border-emerald-400 bg-emerald-500 text-slate-950 opacity-100'
                                      : isWrongMini
                                        ? 'border-rose-400/50 bg-rose-500/20 text-rose-200 line-through opacity-75'
                                        : 'border-white/15 bg-[#172430] text-slate-100 hover:border-amber-400/60'
                                  }`}
                                >
                                  {ch}
                                </button>
                              );
                            })}
                          </div>
                          {stepDone && (
                            <p className="mt-2.5 text-xs font-medium text-emerald-300">
                              Correct — {step.explain}
                            </p>
                          )}
                          {!stepDone &&
                            step.choices.some((_, cIdx) => wrongMiniChoices[`${sIdx}-${cIdx}`]) && (
                              <p className="mt-2.5 text-xs font-medium text-rose-300">
                                Not quite — try one of the remaining options.
                              </p>
                            )}
                        </div>
                      );
                    })}

                    {allStepsFinished && (
                      <div className="rounded-lg border border-emerald-400/35 bg-emerald-500/10 p-4">
                        <p className="text-sm font-semibold text-emerald-300">
                          Playbook Mastered — Answer: ({OPTION_LETTERS[q.answer]}) {q.options[q.answer]}
                        </p>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                          {q.fullExplanation}
                        </p>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Rebound Shot (Soccer Twin Drill) */}
              {showTwin && (
                <TwinDrillBlock
                  qTwin={q.twin}
                  isComeback={true}
                  twinSolved={twinSolved}
                  twinWrongChoices={twinWrongChoices}
                  onAnswer={handleTwinChoice}
                />
              )}

              {/* VAR Footer Actions */}
              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
                {!skippedToFull && !allStepsFinished && (
                  <button
                    type="button"
                    onClick={handleSkipSteps}
                    className="inline-flex h-10 items-center rounded-lg border border-white/15 bg-[#172430] px-4 text-xs font-semibold text-slate-200 transition-colors hover:border-white/30 hover:text-white whitespace-nowrap"
                  >
                    Skip to Full Solution
                  </button>
                )}

                <button
                  type="button"
                  onClick={onNextQuestion}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-500 px-5 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 whitespace-nowrap"
                >
                  <span>{isLastQuestion ? 'Final Whistle' : 'Next Possession'}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Zone: Tactical Scratchpad */}
        <div className="lg:col-span-5">
          <TacticalScratchpad resetKey={`${match.index}-${q.id}`} />
        </div>
      </div>
    </div>
  );
}

interface TwinDrillBlockProps {
  qTwin: {
    text: string;
    options: string[];
    answer: number;
    explain: string;
  };
  isComeback: boolean;
  twinSolved: boolean;
  twinWrongChoices: Record<number, boolean>;
  onAnswer: (choiceIdx: number, isComeback: boolean) => void;
}

function TwinDrillBlock({
  qTwin,
  isComeback,
  twinSolved,
  twinWrongChoices,
  onAnswer,
}: TwinDrillBlockProps) {
  return (
    <div
      className="mt-4 rounded-xl border border-dashed border-sky-400/50 bg-sky-500/10 p-4"
      data-testid="twin-drill-box"
    >
      <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        <span>
          {isComeback
            ? 'Rebound Shot — Prove You Mastered It (+20 XP)'
            : 'Bonus Soccer Twin Drill (+20 XP)'}
        </span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-slate-100">{qTwin.text}</p>

      <div className="mt-3 flex flex-wrap gap-2">
        {qTwin.options.map((opt, idx) => {
          const isWrong = Boolean(twinWrongChoices[idx]);
          const isRight = twinSolved && idx === qTwin.answer;
          return (
            <button
              key={idx}
              type="button"
              disabled={twinSolved || isWrong}
              onClick={() => onAnswer(idx, isComeback)}
              className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                isRight
                  ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                  : isWrong
                    ? 'border-rose-400/50 bg-rose-500/20 text-rose-200 line-through opacity-75'
                    : 'border-white/15 bg-[#121C25] text-slate-100 hover:border-sky-400'
              }`}
            >
              ({TWIN_LETTERS[idx]}) {opt}
            </button>
          );
        })}
      </div>

      {twinSolved && (
        <p className="mt-3 text-xs font-medium leading-relaxed text-emerald-300">
          Rebound Goal (+20 XP) — {qTwin.explain}
        </p>
      )}
      {!twinSolved && Object.keys(twinWrongChoices).length > 0 && (
        <p className="mt-3 text-xs font-medium text-rose-300">
          Almost — apply the same method from Coach&apos;s breakdown and try another option.
        </p>
      )}
    </div>
  );
}
