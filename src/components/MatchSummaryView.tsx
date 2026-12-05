import { Award, Home, Play, RotateCcw } from 'lucide-react';
import { MatchMode } from '../utils/gameEngine';

export interface MatchSummaryData {
  mode: MatchMode;
  us: number;
  them: number;
  total: number;
  opponent: string;
  missedInVault: number;
  timedOut?: boolean;
}

interface MatchSummaryViewProps {
  summary: MatchSummaryData;
  onPlayAgain: (mode: MatchMode) => void;
  onOpenVault: () => void;
  onBackHome: () => void;
}

export function MatchSummaryView({
  summary,
  onPlayAgain,
  onOpenVault,
  onBackHome,
}: MatchSummaryViewProps) {
  const won = summary.us >= summary.them;
  const accuracy = summary.total > 0 ? Math.round((summary.us / summary.total) * 100) : 0;

  return (
    <div
      className="mx-auto max-w-2xl rounded-2xl border border-white/10 bg-[#121C25] p-8 text-center"
      data-testid="match-summary-view"
    >
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-400">
        <Award className="h-7 w-7" aria-hidden="true" />
      </div>

      <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-white">
        {summary.timedOut
          ? 'Time’s Up — Full Time!'
          : won
            ? `Victory vs. ${summary.opponent}`
            : `Full Time vs. ${summary.opponent}`}
      </h1>

      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-300">
        {won
          ? 'Great job! Every solved problem builds speed and confidence for the AMC 8.'
          : 'Any missed problems are saved in your Mistakes tab so you can come back and master them.'}
      </p>

      <div className="mt-6 inline-block rounded-xl border border-amber-400/40 bg-[#0B1218] px-7 py-3 font-mono text-4xl font-bold tracking-widest text-amber-400 tabular-nums">
        {summary.us} – {summary.them}
      </div>

      <div className="mt-8 grid grid-cols-3 gap-4 border-y border-white/10 py-5">
        <div>
          <p className="font-mono text-2xl font-bold text-emerald-400 tabular-nums">
            {summary.us}/{summary.total}
          </p>
          <p className="mt-1 text-xs text-slate-400">Correct</p>
        </div>
        <div>
          <p className="font-mono text-2xl font-bold text-amber-400 tabular-nums">{accuracy}%</p>
          <p className="mt-1 text-xs text-slate-400">Accuracy</p>
        </div>
        <div>
          <p className="font-mono text-2xl font-bold text-sky-400 tabular-nums">
            {summary.missedInVault}
          </p>
          <p className="mt-1 text-xs text-slate-400">To Review</p>
        </div>
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => onPlayAgain(summary.mode === 'single' || summary.mode === 'syllabus_unit' ? 'league' : summary.mode)}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 whitespace-nowrap"
        >
          <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          <span>Practice Again</span>
        </button>

        {summary.missedInVault > 0 && (
          <button
            type="button"
            onClick={onOpenVault}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-400/10 px-5 text-sm font-semibold text-amber-200 transition-colors hover:bg-amber-400/20 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Review Mistakes ({summary.missedInVault})</span>
          </button>
        )}

        <button
          type="button"
          data-testid="summary-back-arena-btn"
          onClick={onBackHome}
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-[#172430] px-5 text-sm font-semibold text-slate-200 transition-colors hover:border-white/30 hover:text-white whitespace-nowrap"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          <span>Back to Arena</span>
        </button>
      </div>
    </div>
  );
}
