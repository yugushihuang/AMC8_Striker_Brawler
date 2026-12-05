import { ArrowRight, Play, ShieldCheck } from 'lucide-react';
import { DIFFICULTY_LABELS, QUESTIONS } from '../data/questions';
import { MatchMode, PlayerState } from '../utils/gameEngine';

interface VaultViewProps {
  player: PlayerState;
  onStartMatch: (mode: MatchMode) => void;
  onSelectQuestion: (questionId: string) => void;
}

export function VaultView({ player, onStartMatch, onSelectQuestion }: VaultViewProps) {
  const missedQuestions = QUESTIONS.filter((q) => player.missedIds.includes(q.id));

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            VAR Film Room
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
            Every missed question is logged here automatically. Re-solve each play cleanly to clear it from your Film Room.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onStartMatch('vault')}
          disabled={missedQuestions.length === 0}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
        >
          <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          <span>Train All Missed Shots ({missedQuestions.length})</span>
        </button>
      </div>

      {missedQuestions.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-[#121C25] px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
            <ShieldCheck className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-bold text-white">
            Clean Sheet — Zero Unresolved Mistakes
          </h2>
          <p className="mt-2 max-w-md text-sm text-slate-400">
            Whenever you miss a shot in Match Day, Timed Mini-Exam, or Skill Drills, it is saved here so you can study the play and clear it.
          </p>
          <button
            type="button"
            onClick={() => onStartMatch('league')}
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 whitespace-nowrap"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>Kick Off a Match</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {missedQuestions.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => onSelectQuestion(q.id)}
              className="group flex flex-col justify-between rounded-xl border border-rose-400/35 bg-[#121C25] p-5 text-left transition-colors hover:border-amber-400/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                  <span className="font-mono font-semibold text-rose-300">
                    {q.source.replace(' (MAA)', '')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{q.topic}</span>
                  <span aria-hidden="true">·</span>
                  <span>{DIFFICULTY_LABELS[q.difficulty]}</span>
                </div>
                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-200">{q.text}</p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5 text-xs font-semibold text-amber-300">
                <span>Replay and Clear</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
