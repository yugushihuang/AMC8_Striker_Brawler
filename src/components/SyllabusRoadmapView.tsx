import { CheckCircle2, Flame, Play } from 'lucide-react';
import { Difficulty, TOPICS, Topic } from '../data/questions';
import { SyllabusProgress, SyllabusUnit } from '../utils/syllabusEngine';

interface SyllabusRoadmapViewProps {
  syllabus: SyllabusProgress;
  onStartSyllabusUnit: (topic: Topic, difficulty: Difficulty) => void;
}

const STAGES: Array<{
  difficulty: Difficulty;
  title: string;
  accent: string;
  headerBg: string;
}> = [
  {
    difficulty: 'easy',
    title: '#1–10 Foundations',
    accent: 'text-emerald-300',
    headerBg: 'border-emerald-400/25 bg-emerald-500/10',
  },
  {
    difficulty: 'medium',
    title: '#11–18 Core',
    accent: 'text-sky-300',
    headerBg: 'border-sky-400/25 bg-sky-500/10',
  },
  {
    difficulty: 'hard',
    title: '#19–25 Challenge',
    accent: 'text-amber-300',
    headerBg: 'border-amber-400/25 bg-amber-500/10',
  },
];

export function SyllabusRoadmapView({
  syllabus,
  onStartSyllabusUnit,
}: SyllabusRoadmapViewProps) {
  const unitMap = new Map<string, SyllabusUnit>();
  for (const unit of syllabus.units) {
    unitMap.set(`${unit.topic}:${unit.difficulty}`, unit);
  }

  const next = syllabus.nextMission;

  return (
    <div className="space-y-6" data-testid="syllabus-roadmap">
      {/* Up Next Mission Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-400/30 bg-[#111D27] p-5">
        <div>
          <p className="text-xs font-semibold text-emerald-300">
            Up Next · {syllabus.clearedUnits}/{syllabus.totalUnits} Units Done
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            {next.topic} · <span className="text-amber-300">{next.stageLabel}</span>
          </h2>
          <p className="mt-1 text-sm text-slate-300">{next.keySkills}</p>
        </div>

        <button
          type="button"
          onClick={() => onStartSyllabusUnit(next.topic, next.difficulty)}
          data-testid="start-next-mission-btn"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-300 whitespace-nowrap"
        >
          <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          <span>Start 5-Q Drill</span>
        </button>
      </div>

      {/* 5 Topics × 3 Levels Matrix */}
      <div className="space-y-3">
        <div className="hidden grid-cols-12 gap-3 lg:grid">
          <div className="col-span-3 flex items-center px-2 text-xs font-semibold text-slate-400">
            Topic
          </div>
          {STAGES.map((st) => (
            <div
              key={st.difficulty}
              className={`col-span-3 rounded-xl border px-3.5 py-2.5 ${st.headerBg}`}
            >
              <p className={`text-sm font-bold ${st.accent}`}>{st.title}</p>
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
                <div className="flex flex-col justify-between rounded-xl border border-white/5 bg-[#0C141C] p-3.5 lg:col-span-3">
                  <div>
                    <p className="font-display text-lg font-bold text-white">{topic}</p>
                    <p className="mt-1 text-xs text-slate-400">{topicCleared}/3 cleared</p>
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
                            className={`inline-flex items-center gap-1 text-xs font-semibold ${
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
                                <span>Done</span>
                              </>
                            ) : isNext ? (
                              <>
                                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Up Next</span>
                              </>
                            ) : (
                              <span>Practice</span>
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
                          <span>{unit.totalInBank} problems</span>
                          <span className="font-semibold text-emerald-300 group-hover:underline">
                            Start →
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
    </div>
  );
}
