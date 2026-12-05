import { useState } from 'react';
import {
  Award,
  Clock,
  Compass,
  Crown,
  Flame,
  Pencil,
  Play,
  RotateCcw,
  Shield,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { QUESTIONS } from '../data/questions';
import {
  BADGES,
  BadgeDef,
  MatchMode,
  PlayerState,
  getAccuracyPercent,
  getRankProgress,
} from '../utils/gameEngine';

interface LockerRoomViewProps {
  player: PlayerState;
  onStartMatch: (mode: MatchMode) => void;
  onOpenVault: () => void;
  onOpenProfile: () => void;
  onRequestReset: () => void;
  onToggleSound: () => void;
}

const HERO_IMAGE_PATH = '/src/assets/images/stadium_pitch_hero_1796433294820.jpg';

function BadgeIcon({ iconKey, unlocked }: { iconKey: BadgeDef['iconKey']; unlocked: boolean }) {
  const cls = unlocked ? 'h-5 w-5 text-amber-400' : 'h-5 w-5 text-slate-500';
  switch (iconKey) {
    case 'goal':
      return <Target className={cls} aria-hidden="true" />;
    case 'flame':
      return <Flame className={cls} aria-hidden="true" />;
    case 'rotate':
      return <RotateCcw className={cls} aria-hidden="true" />;
    case 'compass':
      return <Compass className={cls} aria-hidden="true" />;
    case 'crown':
      return <Crown className={cls} aria-hidden="true" />;
    case 'shield':
      return <Shield className={cls} aria-hidden="true" />;
  }
}

export function LockerRoomView({
  player,
  onStartMatch,
  onOpenVault,
  onOpenProfile,
  onRequestReset,
  onToggleSound,
}: LockerRoomViewProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const rank = getRankProgress(player.xp);
  const accuracy = getAccuracyPercent(player.goals, player.attempts);

  return (
    <div className="space-y-10">
      {/* Hero Split — 2 Columns Balanced with items-stretch */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Left: Editorial Headline, Player Jersey Trigger, and Match Actions */}
        <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#121C25] p-7 lg:col-span-7 lg:p-9">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={onOpenProfile}
                className="group inline-flex items-center gap-2.5 text-sm font-medium text-slate-300 transition-colors hover:text-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                <span className="font-mono font-semibold text-amber-400 tabular-nums">
                  #{player.num}
                </span>
                <span className="font-semibold text-white">{player.name}</span>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span>{rank.current.name}</span>
                <Pencil className="h-3.5 w-3.5 text-slate-400 transition-colors group-hover:text-emerald-300" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onToggleSound}
                aria-label={player.sound ? 'Mute stadium audio' : 'Unmute stadium audio'}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-[#0B1218] px-3 text-xs font-medium text-slate-300 transition-colors hover:border-white/25 hover:text-white whitespace-nowrap shrink-0"
              >
                {player.sound ? (
                  <>
                    <Volume2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    <span>Audio On</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    <span>Audio Off</span>
                  </>
                )}
              </button>
            </div>

            <h1 className="mt-6 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.04]">
              Train Like a Pro. Crush the AMC 8.
            </h1>

            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-slate-300">
              Solve <strong className="font-semibold text-white">16 authentic past MAA AMC 8 problems</strong> to
              score goals against rival math clubs. Miss a shot and{' '}
              <strong className="font-semibold text-white">Coach&apos;s VAR Tutor</strong> diagnoses your exact mistake,
              walks you through interactive steps, and sets up a Soccer Twin Drill to lock in mastery.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onStartMatch('league')}
              className="inline-flex h-12 items-center gap-2.5 rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-slate-950 transition-all hover:bg-emerald-400 active:scale-[0.99] whitespace-nowrap shrink-0"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>Kick Off 5-Question Match</span>
            </button>

            <button
              type="button"
              onClick={() => onStartMatch('exam')}
              className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/15 bg-[#172430] px-5 text-sm font-semibold text-slate-100 transition-colors hover:border-amber-400/50 hover:text-amber-200 whitespace-nowrap shrink-0"
            >
              <Clock className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span>Timed Mini-Exam</span>
            </button>
          </div>
        </div>

        {/* Right: Stadium Atmospheric Backdrop + Season Progress Telemetry */}
        <div className="relative flex flex-col justify-end overflow-hidden rounded-2xl border border-white/10 bg-[#121C25] lg:col-span-5">
          {!heroImgFailed ? (
            <img
              src={HERO_IMAGE_PATH}
              alt="Floodlit European soccer pitch at dusk"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-950 via-[#0E1F2A] to-[#0B1218]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1218] via-[#0B1218]/85 to-[#0B1218]/40" />

          <div className="relative z-10 p-7">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-300">Season Progress</p>
                <p className="mt-0.5 font-display text-2xl font-bold text-white">{rank.current.name}</p>
              </div>
              <p className="font-mono text-xl font-bold text-amber-400 tabular-nums">
                {player.xp} XP
              </p>
            </div>

            <div className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-all duration-300"
                style={{ width: `${rank.progressPercent}%` }}
              />
            </div>

            <p className="mt-2 text-xs text-slate-300">
              {rank.next
                ? `Next rank: ${rank.next.name} (${rank.xpRemaining} XP remaining)`
                : 'Top rank achieved — World Cup Legend'}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-4 border-t border-white/15 pt-5">
              <div>
                <p className="font-mono text-2xl font-bold text-emerald-400 tabular-nums">
                  {player.solvedIds.length}/{QUESTIONS.length}
                </p>
                <p className="mt-0.5 text-xs text-slate-300">Mastered</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold text-amber-400 tabular-nums">
                  {accuracy}%
                </p>
                <p className="mt-0.5 text-xs text-slate-300">Shot Accuracy</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold text-sky-400 tabular-nums">
                  {player.comebacks}
                </p>
                <p className="mt-0.5 text-xs text-slate-300">Comebacks</p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-5 text-xs text-slate-300 tabular-nums">
              <span>
                Goals <strong className="font-mono text-white">{player.goals}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Streak <strong className="font-mono text-white">{player.streak}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                VAR Queue <strong className="font-mono text-white">{player.missedIds.length}</strong>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column Training Modes Strip */}
      <section aria-labelledby="modes-heading">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 id="modes-heading" className="font-display text-2xl font-bold tracking-tight text-white">
            Match Modes
          </h2>
          <p className="text-sm text-slate-400">Choose your competition intensity</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#121C25] p-6 transition-colors hover:border-emerald-500/40">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>5 Questions</span>
                <Trophy className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              </div>
              <h3 className="mt-3 font-display text-xl font-bold text-white">Match Day</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                Play a balanced fixture against rival math clubs across Academy, Pro, and Champions levels.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onStartMatch('league')}
              className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-lg bg-emerald-500/15 px-4 text-sm font-semibold text-emerald-300 transition-colors hover:bg-emerald-500 hover:text-slate-950 whitespace-nowrap"
            >
              Play Match
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#121C25] p-6 transition-colors hover:border-emerald-500/40">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Problems #1–#8</span>
                <Zap className="h-4 w-4 text-sky-400" aria-hidden="true" />
              </div>
              <h3 className="mt-3 font-display text-xl font-bold text-white">Warm-Up Academy</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                Build crisp speed and zero-mistake confidence on early-exam AMC 8 fundamentals.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onStartMatch('easy')}
              className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-lg border border-white/10 bg-[#172430] px-4 text-sm font-semibold text-slate-200 transition-colors hover:border-white/25 hover:text-white whitespace-nowrap"
            >
              Start Warm-Up
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#121C25] p-6 transition-colors hover:border-amber-500/40">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Problems #9–#25</span>
                <Crown className="h-4 w-4 text-amber-400" aria-hidden="true" />
              </div>
              <h3 className="mt-3 font-display text-xl font-bold text-white">Champions Cup</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                Take on mid- and late-exam AMC 8 bosses with full interactive VAR step-by-step coaching.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onStartMatch('hard')}
              className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-lg bg-amber-500/15 px-4 text-sm font-semibold text-amber-300 transition-colors hover:bg-amber-500 hover:text-slate-950 whitespace-nowrap"
            >
              Enter Cup
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#121C25] p-6 transition-colors hover:border-white/25">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{player.missedIds.length} queued</span>
                <RotateCcw className="h-4 w-4 text-rose-400" aria-hidden="true" />
              </div>
              <h3 className="mt-3 font-display text-xl font-bold text-white">VAR Film Room</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                Replay every missed question until you clear the tape and lock in Comeback Goals.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenVault}
              className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-lg border border-white/10 bg-[#172430] px-4 text-sm font-semibold text-slate-200 transition-colors hover:border-white/25 hover:text-white whitespace-nowrap"
            >
              Open Film Room
            </button>
          </div>
        </div>
      </section>

      {/* Trophy Cabinet */}
      <section aria-labelledby="trophies-heading" className="border-t border-white/10 pt-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="trophies-heading" className="font-display text-2xl font-bold tracking-tight text-white">
              Trophy Cabinet
            </h2>
            <p className="mt-0.5 text-sm text-slate-400">
              {player.badges.length} of {BADGES.length} badges unlocked through goals, streaks, and comebacks.
            </p>
          </div>

          <button
            type="button"
            onClick={onRequestReset}
            className="inline-flex h-10 items-center rounded-lg border border-white/10 bg-[#121C25] px-4 text-xs font-medium text-slate-300 transition-colors hover:border-rose-400/50 hover:text-rose-200 whitespace-nowrap shrink-0"
          >
            Reset Stats
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {BADGES.map((badge) => {
            const unlocked = player.badges.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`flex items-start gap-4 rounded-xl border p-4 transition-colors ${
                  unlocked
                    ? 'border-amber-400/40 bg-[#15212B]'
                    : 'border-white/10 bg-[#121C25]/70 opacity-75'
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                    unlocked ? 'bg-amber-400/15' : 'bg-white/5'
                  }`}
                >
                  <BadgeIcon iconKey={badge.iconKey} unlocked={unlocked} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-sans text-sm font-semibold text-white">{badge.title}</h3>
                    <span
                      className={`text-xs font-medium ${
                        unlocked ? 'text-amber-300' : 'text-slate-500'
                      }`}
                    >
                      {unlocked ? 'Unlocked' : 'Locked'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{badge.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Subtle attribution line */}
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-6 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <Award className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
          Authentic MAA AMC 8 problems (2017–2024) attributed for educational practice.
        </span>
        <span>Progress saves locally in your browser.</span>
      </footer>
    </div>
  );
}
