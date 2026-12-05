import { useState } from 'react';
import { ArrowRight, CheckCircle2, Circle, RotateCcw } from 'lucide-react';
import { DIFFICULTY_LABELS, Difficulty, QUESTIONS, TOPICS, Topic } from '../data/questions';
import { PlayerState } from '../utils/gameEngine';

interface DrillsViewProps {
  player: PlayerState;
  onSelectQuestion: (questionId: string) => void;
}

export function DrillsView({ player, onSelectQuestion }: DrillsViewProps) {
  const [topicFilter, setTopicFilter] = useState<'All' | Topic>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | Difficulty>('All');
  const [visibleCount, setVisibleCount] = useState(24);

  const filtered = QUESTIONS.filter((q) => {
    const matchTopic = topicFilter === 'All' || q.topic === topicFilter;
    const matchDiff = difficultyFilter === 'All' || q.difficulty === difficultyFilter;
    return matchTopic && matchDiff;
  });

  const shown = filtered.slice(0, visibleCount);

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            AMC 8 Honor Roll Problem Bank ({QUESTIONS.length} Verified Problems)
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
            Past MAA AMC 8 problems plus full Honor Roll #1–#25 coverage across all 5 contest domains. Every problem includes Coach&apos;s VAR diagnosis, interactive steps, and a Soccer Twin Drill.
          </p>
        </div>
        <p className="font-mono text-sm text-slate-400 tabular-nums">
          Showing {shown.length} of {filtered.length}
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter by topic"
          className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#121C25] p-1"
        >
          {(['All', ...TOPICS] as const).map((t) => {
            const active = topicFilter === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTopicFilter(t)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>

        <div
          role="group"
          aria-label="Filter by difficulty"
          className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#121C25] p-1"
        >
          {(['All', 'easy', 'medium', 'hard'] as const).map((d) => {
            const active = difficultyFilter === d;
            const label = d === 'All' ? 'All Levels' : DIFFICULTY_LABELS[d];
            return (
              <button
                key={d}
                type="button"
                onClick={() => setDifficultyFilter(d)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Problem Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121C25] p-10 text-center">
          <p className="text-base font-semibold text-white">No problems match this combination.</p>
          <p className="mt-1 text-sm text-slate-400">Clear one of the filters to see more AMC 8 problems.</p>
          <button
            type="button"
            onClick={() => {
              setTopicFilter('All');
              setDifficultyFilter('All');
            }}
            className="mt-4 inline-flex h-10 items-center rounded-lg bg-emerald-500 px-4 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {shown.map((q) => {
              const solved = player.solvedIds.includes(q.id);
              const missed = player.missedIds.includes(q.id);
              const sourceShort = q.source.replace(' (MAA)', '').replace(' (MAA — Final Boss)', ' — Final Boss');

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onSelectQuestion(q.id)}
                  className="group flex flex-col justify-between rounded-xl border border-white/10 bg-[#121C25] p-5 text-left transition-colors hover:border-emerald-400/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                      <span className="font-mono font-semibold text-sky-300">{sourceShort}</span>
                      <span aria-hidden="true">·</span>
                      <span>{DIFFICULTY_LABELS[q.difficulty]}</span>
                    </div>
                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-200">
                      {q.text}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/10 pt-3.5 text-xs font-medium">
                    <span className="text-slate-400">{q.topic}</span>
                    <span
                      className={`inline-flex items-center gap-1.5 ${
                        solved
                          ? 'text-emerald-400'
                          : missed
                            ? 'text-amber-300'
                            : 'text-slate-400 group-hover:text-white'
                      }`}
                    >
                      {solved ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Mastered</span>
                        </>
                      ) : missed ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Needs VAR Review</span>
                        </>
                      ) : (
                        <>
                          <Circle className="h-3 w-3" aria-hidden="true" />
                          <span>Train</span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                        </>
                      )}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          {shown.length < filtered.length && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 24)}
                className="inline-flex h-11 items-center rounded-xl border border-white/15 bg-[#121C25] px-6 text-xs font-semibold text-slate-200 hover:border-emerald-400/50 hover:text-white"
              >
                Load 24 More Problems ({filtered.length - shown.length} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
