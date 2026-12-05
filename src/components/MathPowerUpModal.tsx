import { useEffect, useState } from 'react';
import { CheckCircle2, HelpCircle, Lock, PenTool, Sparkles, XCircle } from 'lucide-react';
import { AMCQuestion, DIFFICULTY_LABELS } from '../data/questions';
import { MathTriggerReason } from '../game/brawlTypes';
import { evaluateMasteryGate } from '../utils/gameEngine';
import { CoachMasterclassPanel } from './CoachMasterclassPanel';
import { QuestionDiagram } from './QuestionDiagram';
import { TacticalScratchpad } from './TacticalScratchpad';

interface MathPowerUpModalProps {
  question: AMCQuestion;
  reason: MathTriggerReason;
  onAttempt: (selectedIdx: number) => boolean;
  onStepCorrect: () => void;
  onTwinSolved: () => void;
  onResumeMatch: (outcome: 'correct' | 'comeback' | 'miss') => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

const TRIGGER_COPY: Record<
  MathTriggerReason,
  {
    eyebrow: string;
    heading: string;
    borderClass: string;
    accentClass: string;
    correctBanner: string;
    correctCta: string;
    twinPrompt: string;
    comebackCta: string;
    missCta: string;
  }
> = {
  goal_shot: {
    eyebrow: 'AMC 8 GOAL SHOT CHALLENGE · MATCH PAUSED ON GOAL LINE',
    heading: 'Solve to Slam the Ball Past the Keeper & Score!',
    borderClass: 'border-emerald-400/70',
    accentClass: 'text-emerald-300',
    correctBanner: 'AMC 8 GOLAZO! Goal Scored + 100% Super & Hypercharge!',
    correctCta: 'Score Goal & Kick Off!',
    twinPrompt: 'Rebound Shot! Nail this Twin Drill to bury the REBOUND GOAL!',
    comebackCta: 'Score Rebound Goal!',
    missCta: 'Keeper Saved — Resume Match',
  },
  clutch_save: {
    eyebrow: 'CLUTCH GK SAVE · RIVAL SHOT HEADED FOR YOUR NET!',
    heading: 'Solve to Make a Diving Super Save & Counter-Attack!',
    borderClass: 'border-sky-400/70',
    accentClass: 'text-sky-300',
    correctBanner: 'SUPER GK SAVE! Shot Blocked + Counter-Attack & 100% Super!',
    correctCta: 'Clear Ball & Counter-Attack!',
    twinPrompt: 'Reflex Save! Nail this Twin Drill to deflect the ball away!',
    comebackCta: 'Make Reflex Save!',
    missCta: 'Rival Scored — Kick Off',
  },
  gem_vault: {
    eyebrow: 'GEM GRAB STAR VAULT · +3 BONUS TROPHY GEMS',
    heading: 'Solve to Claim +3 Star Gems & 100% Super!',
    borderClass: 'border-purple-400/70',
    accentClass: 'text-purple-300',
    correctBanner: '+3 TROPHY GEMS CLAIMED + Full Heal & 100% Super!',
    correctCta: 'Claim +3 Gems & Resume!',
    twinPrompt: 'Rebound Heist! Solve this Twin Drill to still grab +2 Gems & Super!',
    comebackCta: 'Claim +2 Comeback Gems!',
    missCta: 'Resume Gem Grab',
  },
  bounty_star: {
    eyebrow: 'BOUNTY STAR SURGE · +3 TEAM BOUNTY STARS',
    heading: 'Solve to Claim +3 Team Stars & +1 Overhead Bounty!',
    borderClass: 'border-sky-400/70',
    accentClass: 'text-sky-300',
    correctBanner: '+3 BOUNTY STARS CLAIMED + 100% Super & Shield!',
    correctCta: 'Claim +3★ & Hunt!',
    twinPrompt: 'Rebound Bounty! Solve this Twin Drill to still grab +2★ & Super!',
    comebackCta: 'Claim +2★ Comeback!',
    missCta: 'Resume Bounty',
  },
  showdown_crate: {
    eyebrow: 'SHOWDOWN GOLDEN VAULT · +3 POWER CUBES',
    heading: 'Solve to Power Up (+3 Cubes + Shield + 100% Super)!',
    borderClass: 'border-amber-400/70',
    accentClass: 'text-amber-300',
    correctBanner: '+3 POWER CUBES + Instant Shield & 100% Super!',
    correctCta: 'Claim Power Cubes & Fight!',
    twinPrompt: 'Comeback Crate! Solve this Twin Drill to still grab +2 Power Cubes!',
    comebackCta: 'Claim +2 Comeback Cubes!',
    missCta: 'Resume Showdown',
  },
  heist_barrage: {
    eyebrow: 'HEIST SAFE-BREAKER BARRAGE · 4,500 ENEMY SAFE DMG',
    heading: 'Solve to Blast the Enemy Safe (-4,500 HP) & Repair Yours!',
    borderClass: 'border-orange-400/70',
    accentClass: 'text-orange-300',
    correctBanner: '4,500-DMG SAFE BARRAGE + 2,000 Safe Repair & 100% Super!',
    correctCta: 'Fire Safe Barrage!',
    twinPrompt: 'Backup Siege! Solve this Twin Drill to still deal 2,800 Safe Damage!',
    comebackCta: 'Fire Backup Barrage!',
    missCta: 'Resume Heist',
  },
  boss_shield: {
    eyebrow: 'ROBO-KEEPER PHASE SHIELD · ORBITAL AMC 8 STRIKE',
    heading: 'Solve to Shatter the Boss Shield for 3,200 Crit Damage!',
    borderClass: 'border-rose-400/70',
    accentClass: 'text-rose-300',
    correctBanner: 'SHIELD SHATTERED! 3,200 Boss Damage + 2.5s Stun + Team Heal!',
    correctCta: 'Fire Orbital Strike!',
    twinPrompt: 'Backup Strike! Solve this Twin Drill to still shatter the Boss Shield!',
    comebackCta: 'Fire Comeback Strike!',
    missCta: 'Boss Repelled — Resume Fight',
  },
  star_drop: {
    eyebrow: 'AMC 8 STAR DROP · BREAK THE 75% SUPER CAP',
    heading: 'Solve to Unlock 100% Golden Super & Hypercharge!',
    borderClass: 'border-amber-400/70',
    accentClass: 'text-amber-300',
    correctBanner: '100% SUPER & HYPERCHARGE UNLOCKED + Full Heal!',
    correctCta: 'Return to Pitch with Super!',
    twinPrompt: 'Comeback Twin Drill — Nail it to still unlock 100% Super!',
    comebackCta: 'Return with Comeback Super!',
    missCta: 'Resume Match',
  },
  manual_super: {
    eyebrow: 'AMC 8 SUPER CHARGE · BREAK THE 75% CAP',
    heading: 'Solve to Unlock 100% Golden Super & Hypercharge!',
    borderClass: 'border-amber-400/70',
    accentClass: 'text-amber-300',
    correctBanner: '100% SUPER & HYPERCHARGE UNLOCKED + Full Heal!',
    correctCta: 'Return to Pitch with Super!',
    twinPrompt: 'Comeback Twin Drill — Nail it to still unlock 100% Super!',
    comebackCta: 'Return with Comeback Super!',
    missCta: 'Resume Match',
  },
  match_checkpoint: {
    eyebrow: 'AMC 8 MATCH CHECKPOINT · SOLVE TO CONTINUE',
    heading: 'Solve This AMC 8 Problem to Power Up & Keep Playing!',
    borderClass: 'border-amber-400/80',
    accentClass: 'text-amber-300',
    correctBanner: 'CHECKPOINT CLEARED! 100% Super, Hypercharge & Mode Bonus!',
    correctCta: 'Power Up & Keep Playing!',
    twinPrompt: 'Solve this similar problem with new numbers to get back in the match!',
    comebackCta: 'Comeback Power-Up & Resume!',
    missCta: 'Resume Match',
  },
};

export function MathPowerUpModal({
  question,
  reason,
  onAttempt,
  onStepCorrect,
  onTwinSolved,
  onResumeMatch,
}: MathPowerUpModalProps) {
  const copy = TRIGGER_COPY[reason];
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [wasCorrect, setWasCorrect] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showScratchpad, setShowScratchpad] = useState(false);
  const [stepsDone, setStepsDone] = useState(0);
  const [twinSolved, setTwinSolved] = useState(false);

  useEffect(() => {
    setSelected(null);
    setAnswered(false);
    setWasCorrect(false);
    setShowHint(false);
    setStepsDone(0);
    setTwinSolved(false);
  }, [question.id]);

  const handleSubmit = () => {
    if (selected === null || answered) return;
    const ok = onAttempt(selected);
    setAnswered(true);
    setWasCorrect(ok);
  };

  const isWrong = answered && !wasCorrect;
  const gate = evaluateMasteryGate(isWrong, stepsDone, question.steps.length, twinSolved);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (!answered) {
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
        if (e.code in keyMap && keyMap[e.code] < question.options.length) {
          setSelected(keyMap[e.code]);
          return;
        }
        if (e.code === 'Enter' && selected !== null) {
          e.preventDefault();
          const ok = onAttempt(selected);
          setAnswered(true);
          setWasCorrect(ok);
        }
      } else if (e.code === 'Enter') {
        if (wasCorrect) {
          e.preventDefault();
          onResumeMatch('correct');
        } else if (gate.canContinue) {
          e.preventDefault();
          onResumeMatch('comeback');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [answered, gate.canContinue, onAttempt, onResumeMatch, question.options.length, selected, wasCorrect]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#060C12]/90 p-3 sm:items-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="amc-powerup-title"
      data-testid="amc-powerup-modal"
    >
      <div
        className={`my-auto w-full ${
          isWrong ? 'max-w-5xl' : 'max-w-4xl'
        } max-h-[94vh] overflow-y-auto rounded-2xl border-2 ${copy.borderClass} bg-[#111C26] p-5 shadow-2xl sm:p-6`}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <div className={`flex items-center gap-2 text-xs font-semibold ${copy.accentClass}`}>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{copy.eyebrow}</span>
            </div>
            <h2 id="amc-powerup-title" className="mt-1 font-display text-3xl font-bold text-white">
              {copy.heading}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setShowScratchpad((p) => !p)}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-[#172430] px-3.5 text-xs font-semibold text-slate-200 hover:border-emerald-400/50 hover:text-white whitespace-nowrap"
          >
            <PenTool className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>{showScratchpad ? 'Hide Scratchpad' : 'Scratchpad'}</span>
          </button>
        </div>

        <div className={`mt-5 grid gap-5 ${showScratchpad ? 'lg:grid-cols-12' : 'grid-cols-1'}`}>
          <div className={showScratchpad ? 'lg:col-span-7' : ''}>
            {/* Metadata */}
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-400">
              <span className="font-mono font-semibold text-sky-300">{question.source}</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-300">{question.topic}</span>
              <span aria-hidden="true">·</span>
              <span>{DIFFICULTY_LABELS[question.difficulty]}</span>
            </div>

            <p className="mt-3 text-base font-medium leading-relaxed text-slate-100">
              {question.text}
            </p>

            {question.diagramId && <QuestionDiagram diagramId={question.diagramId} />}

            {/* Choices */}
            <div className="mt-4 grid gap-2" role="radiogroup" aria-label="AMC 8 answer choices">
              {question.options.map((opt, idx) => {
                const isSel = selected === idx;
                const isRight = answered && idx === question.answer;
                const isWrongPick = answered && isSel && idx !== question.answer;
                return (
                  <button
                    key={idx}
                    type="button"
                    role="radio"
                    aria-checked={isSel}
                    disabled={answered}
                    onClick={() => setSelected(idx)}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-semibold text-slate-100 transition-colors ${
                      isRight
                        ? 'border-emerald-400 bg-emerald-500/20'
                        : isWrongPick
                          ? 'border-rose-400 bg-rose-500/20'
                          : isSel
                            ? 'border-amber-400 bg-amber-400/15'
                            : 'border-white/10 bg-[#172430] hover:border-emerald-400/50'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/10 font-mono text-xs font-bold">
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span>{opt}</span>
                    </span>
                    {isRight && (
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-300">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Correct
                      </span>
                    )}
                    {isWrongPick && (
                      <span className="inline-flex items-center gap-1 text-xs text-rose-300">
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        Missed
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {!answered && (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={selected === null}
                  onClick={handleSubmit}
                  className="inline-flex h-11 items-center rounded-xl bg-amber-400 px-6 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-300 disabled:opacity-40 whitespace-nowrap"
                >
                  Lock Answer &amp; Claim Boost
                </button>
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-[#172430] px-4 text-xs font-semibold text-slate-200 hover:border-sky-400/50 whitespace-nowrap"
                >
                  <HelpCircle className="h-4 w-4 text-sky-400" aria-hidden="true" />
                  <span>{showHint ? 'Hide Hint' : 'Sideline Hint'}</span>
                </button>
              </div>
            )}

            {showHint && !answered && (
              <div className="mt-3 rounded-xl border border-sky-400/30 bg-sky-500/10 p-3.5 text-xs leading-relaxed text-sky-100">
                <strong className="text-sky-300">Hint:</strong> {question.hint}
              </div>
            )}

            {/* CORRECT RESULT */}
            {answered && wasCorrect && (
              <div className="mt-5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-4">
                <p className="font-display text-2xl font-bold text-emerald-300">
                  {copy.correctBanner}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                  {question.fullExplanation}
                </p>
                <button
                  type="button"
                  onClick={() => onResumeMatch('correct')}
                  className="mt-4 inline-flex h-11 items-center rounded-xl bg-emerald-500 px-6 text-sm font-bold text-slate-950 hover:bg-emerald-400"
                >
                  {copy.correctCta}
                </button>
              </div>
            )}

            {/* WRONG RESULT -> MANDATORY 2-STAGE MASTERY GATE */}
            {isWrong && (
              <div data-testid="math-modal-var">
                <CoachMasterclassPanel
                  question={question}
                  selectedIndex={selected ?? 0}
                  twinPrompt={copy.twinPrompt}
                  twinSolved={twinSolved}
                  onStepCorrect={onStepCorrect}
                  onStepsProgress={setStepsDone}
                  onTwinSolved={() => {
                    setTwinSolved(true);
                    onTwinSolved();
                  }}
                />

                <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={!gate.canContinue}
                    data-testid="mastery-continue-btn"
                    onClick={() => onResumeMatch('comeback')}
                    className={`inline-flex h-11 items-center gap-2 rounded-xl px-6 text-sm font-bold transition-colors ${
                      gate.canContinue
                        ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                        : 'cursor-not-allowed border border-white/10 bg-[#172430] text-slate-400'
                    }`}
                  >
                    {!gate.canContinue && <Lock className="h-4 w-4" aria-hidden="true" />}
                    <span>
                      {gate.canContinue
                        ? copy.comebackCta
                        : gate.nextRequirement === 'concept_check'
                          ? `Pass Concept Check (${gate.conceptStepsDone}/${gate.totalConceptSteps}) to Continue`
                          : 'Solve Similar Problem to Continue'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {showScratchpad && (
            <div className="lg:col-span-5">
              <TacticalScratchpad resetKey={question.id} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
