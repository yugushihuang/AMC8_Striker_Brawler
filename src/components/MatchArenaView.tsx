import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  HelpCircle,
  Lock,
  RotateCcw,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { DIFFICULTY_LABELS } from '../data/questions';
import { MatchSession, evaluateMasteryGate, formatTimer, getXpForDifficulty } from '../utils/gameEngine';
import { CoachMasterclassPanel } from './CoachMasterclassPanel';
import { QuestionDiagram } from './QuestionDiagram';
import { TacticalScratchpad } from './TacticalScratchpad';

interface MatchArenaViewProps {
  match: MatchSession;
  playerName: string;
  soundEnabled: boolean;
  onSelectOption: (idx: number) => void;
  onSubmitAnswer: () => void;
  onNextQuestion: () => void;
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
  onToggleSound,
  onStepCorrect,
  onTwinSolved,
}: MatchArenaViewProps) {
  const q = match.questions[match.index];
  const [showHint, setShowHint] = useState(false);

  // Mastery gate & twin drill state per question
  const [showTwin, setShowTwin] = useState(false);
  const [stepsDone, setStepsDone] = useState(0);
  const [twinSolved, setTwinSolved] = useState(false);
  const [twinWrongChoices, setTwinWrongChoices] = useState<Record<number, boolean>>({});

  // Reset per-question local interactive UI whenever question index changes
  useEffect(() => {
    setShowHint(false);
    setShowTwin(false);
    setStepsDone(0);
    setTwinSolved(false);
    setTwinWrongChoices({});
  }, [match.index, q.id]);

  const isCorrect = match.answered && match.selected === q.answer;
  const isWrong = match.answered && match.selected !== q.answer;
  const gate = evaluateMasteryGate(isWrong, stepsDone, q.steps.length, twinSolved);
  const xpGain = getXpForDifficulty(q.difficulty);
  const isLastQuestion = match.index + 1 >= match.questions.length;

  const progressPct = Math.round(
    ((match.index + (match.answered ? 1 : 0)) / Math.max(1, match.questions.length)) * 100
  );

  // Keyboard shortcuts: A-E / 1-5 select answer, Enter submits or advances when unlocked
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (!match.answered) {
        const keyMap: Record<string, number> = {
          KeyA: 0,
          Digit1: 0,
          KeyB: 1,
          Digit2: 1,
          KeyC: 2,
          Digit3: 2,
          KeyD: 3,
          Digit4: 3,
          KeyE: 4,
          Digit5: 4,
        };
        if (e.code in keyMap && keyMap[e.code] < q.options.length) {
          onSelectOption(keyMap[e.code]);
          return;
        }
        if (e.code === 'Enter' && match.selected !== null) {
          e.preventDefault();
          onSubmitAnswer();
        }
      } else if (e.code === 'Enter' && gate.canContinue) {
        e.preventDefault();
        onNextQuestion();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    gate.canContinue,
    match.answered,
    match.selected,
    onNextQuestion,
    onSelectOption,
    onSubmitAnswer,
    q.options.length,
  ]);

  const handleTwinChoice = (choiceIndex: number, isComeback: boolean) => {
    if (twinSolved) return;
    if (choiceIndex === q.twin.answer) {
      setTwinSolved(true);
      onTwinSolved(isComeback);
    } else {
      setTwinWrongChoices((prev) => ({ ...prev, [choiceIndex]: true }));
    }
  };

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

          {/* MANDATORY 2-STAGE MASTERY GATE (ON WRONG ANSWER) */}
          {isWrong && (
            <div data-testid="var-tutor-panel">
              <CoachMasterclassPanel
                question={q}
                selectedIndex={match.selected ?? 0}
                twinPrompt="Solve this similar problem with new numbers to continue (+20 XP)"
                twinSolved={twinSolved}
                onStepCorrect={onStepCorrect}
                onStepsProgress={setStepsDone}
                onTwinSolved={() => {
                  setTwinSolved(true);
                  onTwinSolved(true);
                }}
              />

              <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={!gate.canContinue}
                  data-testid="mastery-continue-btn"
                  onClick={onNextQuestion}
                  className={`inline-flex h-11 items-center gap-2 rounded-xl px-6 text-sm font-semibold transition-colors whitespace-nowrap ${
                    gate.canContinue
                      ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                      : 'cursor-not-allowed border border-white/10 bg-[#172430] text-slate-400'
                  }`}
                >
                  {!gate.canContinue && <Lock className="h-4 w-4" aria-hidden="true" />}
                  <span>
                    {gate.canContinue
                      ? isLastQuestion
                        ? 'Finish Drill'
                        : 'Next Problem'
                      : gate.nextRequirement === 'concept_check'
                        ? `Pass Concept Check (${gate.conceptStepsDone}/${gate.totalConceptSteps}) to Continue`
                        : 'Solve Similar Problem to Continue'}
                  </span>
                  {gate.canContinue && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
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
