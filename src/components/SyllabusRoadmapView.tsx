import { CheckCircle2, Compass, Flame, Lock, Play, Sparkles, Unlock } from 'lucide-react';
import { Difficulty, TOPICS, Topic } from '../data/questions';
import { ModeUnlockStatus } from '../utils/gameEngine';
import { SyllabusProgress, SyllabusUnit } from '../utils/syllabusEngine';

interface SyllabusRoadmapViewProps {
  syllabus: SyllabusProgress;
  modeStatuses: ModeUnlockStatus[];
  onStartSyllabusUnit: (topic: Topic, difficulty: Difficulty) => void;
}

const STAGES: Array<{
  difficulty: Difficulty;
  title: string;
  subtitle: string;
  accent: string;
  headerBg: string;
}> = [
  {
    difficulty: 'easy',
    title: 'Stage 1 · #1–10 Foundations',
    subtitle: '2 solved per topic to graduate',
    accent: 'text-emerald-300',
    headerBg: 'border-emerald-400/25 bg-emerald-500/10',
  },
  {
    difficulty: 'medium',
    title: 'Stage 2 · #11–18 Core Contest',
    subtitle: 'Unlocks Bounty & Solo Showdown',
    accent: 'text-sky-300',
    headerBg: 'border-sky-400/25 bg-sky-500/10',
  },
  {
    difficulty: 'hard',
    title: 'Stage 3 · #19–25 Honor Roll',
    subtitle: 'Unlocks Heist & Robo-Keeper Boss',
    accent: 'text-amber-300',
    headerBg: 'border-amber-400/25 bg-amber-500/10',
  },
];

export function SyllabusRoadmapView({
  syllabus,
  modeStatuses,
  onStartSyllabusUnit,
}: SyllabusRoadmapViewProps) {
  const unitMap = new Map<string, SyllabusUnit>();
  for (const unit of syllabus.units) {
    unitMap.set(`${unit.topic}:${unit.difficulty}`, unit);
  }

  const next = syllabus.nextMission;

  return (
    <div className="space-y-6" data-testid="syllabus-roadmap">
      {/* Coach Syllabus Progress & Next Mission Hero */}
      <div className="grid gap-4 rounded-2xl border border-emerald-400/30 bg-[#111D27] p-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-emerald-300">
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>SYSTEMATIC AMC 8 CURRICULUM · 5 OFFICIAL DOMAINS × 3 TIERS</span>
          </div>
          <h2 className="mt-1.5 font-display text-2xl font-bold text-white sm:text-3xl">
            {syllabus.clearedUnits} / {syllabus.totalUnits} Syllabus Units Cleared
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Coach spirals through all 5 MAA AMC 8 domains so every skill stays sharp and you never
            get stuck farming #1–10 warm-ups. Next up:{' '}
            <strong className="text-amber-300">
              {next.topic} ({next.stageLabel})
            </strong>
            .
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-400">
            <span className="rounded-md border border-white/10 bg-[#0C151D] px-2.5 py-1 font-semibold text-slate-200">
              Domains Covered: <strong className="text-emerald-300">{syllabus.domainsCovered}/5</strong>
            </span>
            <span className="rounded-md border border-white/10 bg-[#0C151D] px-2.5 py-1 font-semibold text-slate-200">
              Stage 1 Foundations:{' '}
              <strong className={syllabus.warmUpGraduated ? 'text-emerald-300' : 'text-amber-300'}>
                {syllabus.warmUpGraduated ? 'Graduated → Auto #11–18+' : 'In Progress'}
              </strong>
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-400/30 bg-[#0D1720] p-4 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Next Coach Mission</span>
              </span>
              <span className="font-mono text-slate-300">
                {next.solvedCount}/{next.targetCount} solved
              </span>
            </div>
            <p className="mt-1 font-display text-lg font-bold text-white">
              {next.topic} · {next.stageLabel}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">{next.keySkills}</p>
          </div>

          <button
            type="button"
            onClick={() => onStartSyllabusUnit(next.topic, next.difficulty)}
            data-testid="start-next-mission-btn"
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 text-xs font-extrabold uppercase tracking-wide text-slate-950 transition-colors hover:bg-emerald-300"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>Start 5-Q Unit Drill ({next.topic})</span>
          </button>
        </div>
      </div>

      {/* 5 Domains × 3 Stages Mastery Matrix */}
      <div className="space-y-3">
        <div className="hidden grid-cols-12 gap-3 lg:grid">
          <div className="col-span-3 flex items-center px-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            Official MAA Domain
          </div>
          {STAGES.map((st) => (
            <div
              key={st.difficulty}
              className={`col-span-3 rounded-xl border px-3.5 py-2.5 ${st.headerBg}`}
            >
              <p className={`text-xs font-bold ${st.accent}`}>{st.title}</p>
              <p className="text-[11px] text-slate-300">{st.subtitle}</p>
            </div>
          ))}
        </div>

        <div className="space-y-3">
          {TOPICS.map((topic) => {
            const topicUnits = STAGES.map((s) => unitMap.get(`${topic}:${s.difficulty}`)!);
            const topicCleared = topicUnits.filter((u) => u.cleared).length;

            return (
              <div
                key={topic}
                className="grid grid-cols-1 gap-3 rounded-2xl border border-white/10 bg-[#101A23] p-3.5 lg:grid-cols-12 lg:items-stretch"
              >
                {/* Domain Row Label */}
                <div className="flex flex-col justify-between rounded-xl border border-white/5 bg-[#0C141C] p-3.5 lg:col-span-3">
                  <div>
                    <p className="font-display text-lg font-bold text-white">{topic}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {topicCleared}/3 tiers cleared
                    </p>
                  </div>
                  <div className="mt-3 flex gap-1.5">
                    {topicUnits.map((u) => (
                      <span
                        key={u.id}
                        className={`h-1.5 flex-1 rounded-full ${
                          u.cleared
                            ? 'bg-emerald-400'
                            : u.solvedCount > 0
                            ? 'bg-amber-400'
                            : 'bg-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* 3 Difficulty Cells */}
                {STAGES.map((stage) => {
                  const unit = unitMap.get(`${topic}:${stage.difficulty}`)!;
                  const isNext = next.id === unit.id;

                  return (
                    <button
                      key={unit.id}
                      type="button"
                      onClick={() => onStartSyllabusUnit(unit.topic, unit.difficulty)}
                      data-testid={`syllabus-cell-${unit.topic}-${unit.difficulty}`}
                      className={`group flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all lg:col-span-3 ${
                        isNext
                          ? 'border-amber-400/70 bg-amber-500/10 ring-1 ring-amber-400/30 hover:bg-amber-500/15'
                          : unit.cleared
                          ? 'border-emerald-400/40 bg-emerald-500/10 hover:border-emerald-300'
                          : 'border-white/10 bg-[#13202B] hover:border-sky-400/50 hover:bg-[#172836]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[11px] font-bold lg:hidden ${stage.accent}`}>
                            {stage.title}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                              unit.cleared
                                ? 'text-emerald-300'
                                : isNext
                                ? 'text-amber-300'
                                : 'text-slate-400'
                            }`}
                          >
                            {unit.cleared ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Cleared</span>
                              </>
                            ) : isNext ? (
                              <>
                                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Next Mission</span>
                              </>
                            ) : (
                              <span>Drill Unit</span>
                            )}
                          </span>
                          <span className="font-mono text-xs font-bold text-white tabular-nums">
                            {unit.solvedCount}/{unit.targetCount}
                          </span>
                        </div>

                        <p className="mt-2 text-xs leading-relaxed text-slate-300">
                          {unit.keySkills}
                        </p>
                      </div>

                      <div className="mt-3 space-y-1.5">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full transition-all ${
                              unit.cleared
                                ? 'bg-emerald-400'
                                : isNext
                                ? 'bg-amber-400'
                                : 'bg-sky-400'
                            }`}
                            style={{ width: `${unit.pct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>{unit.totalInBank} problems in bank</span>
                          <span className="font-semibold text-emerald-300 opacity-90 group-hover:underline">
                            Train 5-Q →
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Tier-Gated 6 Brawl Stars Modes Unlock Ladder */}
      <div className="rounded-2xl border border-white/10 bg-[#101A23] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-white">
              Tier-Gated Brawl Stars Mode Ladder (6 Modes)
            </h3>
            <p className="text-xs text-slate-400">
              Easy #1–10 warm-ups only unlock Gem Grab. Advance to #11–18 and #19–25 across all 5 AMC 8 domains to unlock Bounty, Solo Showdown, Heist, and Boss Fight.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {modeStatuses.map((status) => (
            <div
              key={status.rule.id}
              className={`rounded-xl border p-3 ${
                status.unlocked
                  ? 'border-emerald-400/35 bg-emerald-500/10'
                  : 'border-white/10 bg-[#0C141C]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">{status.rule.title}</span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                    status.unlocked ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {status.unlocked ? (
                    <>
                      <Unlock className="h-3 w-3" aria-hidden="true" />
                      <span>Unlocked</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      <span>{status.rule.tierBadge}</span>
                    </>
                  )}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">{status.requirementLabel}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
