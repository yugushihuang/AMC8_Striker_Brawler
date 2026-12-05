import { useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Clock,
  Compass,
  Flame,
  Pencil,
  RotateCcw,
  Target,
  Trophy,
} from 'lucide-react';
import { Difficulty, QUESTIONS, Topic } from '../data/questions';
import {
  BADGES,
  MatchMode,
  ModeUnlockStatus,
  PlayerState,
  computeHonorRollReadiness,
  getAccuracyPercent,
  getRankProgress,
} from '../utils/gameEngine';
import { SyllabusProgress } from '../utils/syllabusEngine';
import { DrillsView } from './DrillsView';
import { VaultView } from './VaultView';
import { PlaybookView } from './PlaybookView';
import { SyllabusRoadmapView } from './SyllabusRoadmapView';

export type TrainingDrawerTab = 'syllabus' | 'drills' | 'vault' | 'playbook' | 'trophies';

interface TrainingDrawerProps {
  player: PlayerState;
  syllabus: SyllabusProgress;
  modeStatuses: ModeUnlockStatus[];
  initialTab?: TrainingDrawerTab;
  onClose: () => void;
  onStartQuizMatch: (mode: MatchMode, singleQuestionId?: string) => void;
  onStartSyllabusUnit: (topic: Topic, difficulty: Difficulty) => void;
  onOpenProfile: () => void;
  onRequestReset: () => void;
}

export function TrainingDrawer({
  player,
  syllabus,
  modeStatuses,
  initialTab = 'syllabus',
  onClose,
  onStartQuizMatch,
  onStartSyllabusUnit,
  onOpenProfile,
  onRequestReset,
}: TrainingDrawerProps) {
  const [tab, setTab] = useState<TrainingDrawerTab>(initialTab);
  const rank = getRankProgress(player.xp);
  const acc = getAccuracyPercent(player.goals, player.attempts);
  const readiness = computeHonorRollReadiness(player, QUESTIONS);

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-[#0B1218] text-slate-100"
      role="dialog"
      aria-modal="true"
      aria-label="AMC 8 Honor Roll Training Camp"
    >
      <div className="sticky top-0 z-10 border-b border-white/10 bg-[#0B1218]/95">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-[#121C25] px-4 text-xs font-semibold text-white transition-colors hover:border-emerald-400/50 whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            <span>Back to Brawl Arena</span>
          </button>

          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#121C25] p-1">
            <button
              type="button"
              onClick={() => setTab('syllabus')}
              data-testid="tab-syllabus"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
                tab === 'syllabus' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>AMC 8 Syllabus ({syllabus.clearedUnits}/{syllabus.totalUnits})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('drills')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
                tab === 'drills' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Target className="h-3.5 w-3.5" aria-hidden="true" />
              <span>AMC 8 Bank ({QUESTIONS.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('vault')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
                tab === 'vault' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>VAR Film Room ({player.missedIds.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('playbook')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
                tab === 'playbook' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Playbook</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('trophies')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
                tab === 'trophies' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Honor Roll &amp; Badges</span>
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-7 px-4 py-7 sm:px-6">
        {/* Honor Roll Readiness Dashboard Banner */}
        <div className="grid gap-4 rounded-2xl border border-amber-400/30 bg-[#111C26] p-5 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Award className="h-4 w-4" aria-hidden="true" />
              <span>AMC 8 HONOR ROLL TRACKER · TOP 5% GOAL (19+/25)</span>
            </div>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="font-display text-5xl font-bold text-white tabular-nums">
                {readiness.projectedScore}
                <span className="text-2xl text-slate-400">/25</span>
              </span>
              <span className="font-display text-lg font-bold tracking-wide text-emerald-300">
                {readiness.tierLabel}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              Mastered {player.solvedIds.length} of {QUESTIONS.length} problems · Next syllabus unit:{' '}
              <strong className="text-sky-300">
                {syllabus.nextMission.topic} ({syllabus.nextMission.stageLabel})
              </strong>
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 lg:col-span-4">
            <div className="rounded-xl border border-white/10 bg-[#0D161E] p-3">
              <p className="text-[11px] font-semibold text-slate-400">#1–10 Base</p>
              <p className="mt-1 font-mono text-lg font-bold text-emerald-300 tabular-nums">
                {readiness.easySolved}/{readiness.easyTotal}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0D161E] p-3">
              <p className="text-[11px] font-semibold text-slate-400">#11–18 Mid</p>
              <p className="mt-1 font-mono text-lg font-bold text-sky-300 tabular-nums">
                {readiness.mediumSolved}/{readiness.mediumTotal}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0D161E] p-3">
              <p className="text-[11px] font-semibold text-slate-400">#19–25 HR</p>
              <p className="mt-1 font-mono text-lg font-bold text-amber-300 tabular-nums">
                {readiness.hardSolved}/{readiness.hardTotal}
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-center gap-2 lg:col-span-3">
            <button
              type="button"
              onClick={() => onStartQuizMatch('full_mock')}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-amber-400 px-3.5 text-xs font-bold text-slate-950 hover:bg-amber-300 whitespace-nowrap"
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>25-Q Official Mock (40:00)</span>
            </button>
            <button
              type="button"
              onClick={() => onStartQuizMatch('hard')}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 whitespace-nowrap"
            >
              <Flame className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span>Honor Roll Gauntlet (#19–25)</span>
            </button>
          </div>
        </div>

        {tab === 'syllabus' && (
          <SyllabusRoadmapView
            syllabus={syllabus}
            modeStatuses={modeStatuses}
            onStartSyllabusUnit={onStartSyllabusUnit}
          />
        )}

        {tab === 'drills' && (
          <DrillsView
            player={player}
            onSelectQuestion={(id) => onStartQuizMatch('single', id)}
          />
        )}

        {tab === 'vault' && (
          <VaultView
            player={player}
            onStartMatch={(mode) => onStartQuizMatch(mode)}
            onSelectQuestion={(id) => onStartQuizMatch('single', id)}
          />
        )}

        {tab === 'playbook' && <PlaybookView />}

        {tab === 'trophies' && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#121C25] p-6">
              <div>
                <p className="text-xs font-medium text-slate-400">Striker Profile</p>
                <div className="mt-1 flex items-center gap-3">
                  <span className="font-mono text-2xl font-bold text-amber-400">#{player.num}</span>
                  <h2 className="font-display text-3xl font-bold text-white">{player.name}</h2>
                  <button
                    type="button"
                    onClick={onOpenProfile}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-[#172430] px-3 text-xs font-semibold text-slate-200 hover:border-emerald-400/50"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit Jersey</span>
                  </button>
                </div>
                <p className="mt-2 text-sm text-slate-300">
                  {rank.current.name} · <span className="font-mono text-amber-300">{player.xp} XP</span> ·{' '}
                  {player.solvedIds.length}/{QUESTIONS.length} Mastered · {acc}% Math Accuracy
                </p>
              </div>
              <button
                type="button"
                onClick={onRequestReset}
                className="inline-flex h-10 items-center rounded-lg border border-rose-400/30 bg-rose-500/10 px-4 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
              >
                Reset Stats
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {BADGES.map((b) => {
                const unlocked = player.badges.includes(b.id);
                return (
                  <div
                    key={b.id}
                    className={`rounded-xl border p-4 ${
                      unlocked
                        ? 'border-amber-400/40 bg-[#15212B]'
                        : 'border-white/10 bg-[#121C25]/70 opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-white">{b.title}</h3>
                      <span className={`text-xs font-semibold ${unlocked ? 'text-amber-300' : 'text-slate-500'}`}>
                        {unlocked ? 'Unlocked' : 'Locked'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{b.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
