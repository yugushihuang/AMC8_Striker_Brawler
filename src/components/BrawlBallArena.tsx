import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Crown,
  Flame,
  Gem,
  Lock,
  Map,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Star,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AMCQuestion, QUESTIONS } from '../data/questions';
import {
  applyAmcPowerUp,
  createBrawlWorld,
  createEmptyInput,
  extractHudSnapshot,
  stepBrawlWorld,
} from '../game/brawlPhysics';
import { renderBrawlWorld, screenToWorldPoint } from '../game/brawlRenderer';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BRAWLER_LIST,
  BrawlerId,
  BrawlHudSnapshot,
  BrawlWorld,
  GEMS_TO_WIN,
  InputState,
  MathTriggerReason,
  PASSIVE_SUPER_CAP,
} from '../game/brawlTypes';
import {
  BRAWL_MODE_RULES,
  BrawlGameMode,
  ModeUnlockStatus,
  UnlockTierRequirement,
  formatTimer,
} from '../utils/gameEngine';
import {
  CoachDifficultyTrack,
  SyllabusProgress,
  pickSyllabusGuidedQuestion,
} from '../utils/syllabusEngine';
import { playTone } from '../utils/sound';
import { MathPowerUpModal } from './MathPowerUpModal';

interface BrawlBallArenaProps {
  playerName: string;
  playerNum: number;
  playerXp: number;
  accuracyPct: number;
  projectedHonorRoll: number;
  syllabus: SyllabusProgress;
  modeStatuses: ModeUnlockStatus[];
  newlyUnlockedMode: BrawlGameMode | null;
  missedIds: string[];
  solvedIds: string[];
  soundEnabled: boolean;
  autostart: boolean;
  trainingOpen: boolean;
  onToggleSound: () => void;
  onOpenTraining: (tab?: 'syllabus' | 'drills' | 'vault' | 'playbook' | 'trophies') => void;
  onStartTierDrill: (requiredTier: UnlockTierRequirement) => void;
  onDismissUnlockBanner: () => void;
  onAmcAttempt: (question: AMCQuestion, selectedIdx: number) => boolean;
  onAmcStepCorrect: () => void;
  onAmcTwinSolved: () => void;
  onMatchGoalBonus: (won: boolean, blueScore: number) => void;
}

const TRACK_OPTIONS: Array<{ id: CoachDifficultyTrack; label: string; sub: string }> = [
  { id: 'syllabus', label: 'Coach Syllabus ↑', sub: 'Auto-Escalates' },
  { id: 'medium', label: 'Push #11–18', sub: 'Mid-Tier (2× XP)' },
  { id: 'hard', label: 'Honor Roll #19–25', sub: 'Boss Tier (3× XP)' },
];

const MODE_CTA_LABEL: Record<BrawlGameMode, string> = {
  brawl_ball: 'PLAY BRAWL BALL',
  gem_grab: 'PLAY GEM GRAB',
  bounty: 'PLAY BOUNTY',
  showdown: 'PLAY SHOWDOWN',
  heist: 'PLAY HEIST',
  boss_fight: 'FIGHT ROBO-KEEPER',
};

const MODE_RULES_COPY: Record<BrawlGameMode, string> = {
  brawl_ball:
    'Solve AMC 8 problems to bury Goal Shots, make Clutch GK Saves, and break the 75% Super Cap!',
  gem_grab:
    'Grab Star Gems from the center mine & hold 10 for 15s. AMC 8 Star Drops award +3 Bonus Gems & 100% Super!',
  bounty:
    'KO rivals to steal their overhead ★ Bounties (first to 20★ wins). AMC 8 Star Drops award +3★ & Shield!',
  showdown:
    '6-Brawler Free-For-All! Smash Power-Cube Crates, outrun the Poison Storm, and solve AMC 8 for +3 Power Cubes!',
  heist:
    'Smash the enemy 18,000 HP Armored Trophy Safe! AMC 8 Star Drops fire a 4,500-DMG Cannon Barrage + Safe Repair!',
  boss_fight:
    '3v1 Raid against 24,000 HP Robo-Keeper! Solve AMC 8 at 70% & 35% HP to fire 3,200-DMG Orbital Strikes!',
};

function ModeIcon({ mode, className }: { mode: BrawlGameMode; className?: string }) {
  if (mode === 'gem_grab') return <Gem className={className} aria-hidden="true" />;
  if (mode === 'bounty') return <Star className={className} aria-hidden="true" />;
  if (mode === 'showdown') return <Crown className={className} aria-hidden="true" />;
  if (mode === 'heist') return <Flame className={className} aria-hidden="true" />;
  if (mode === 'boss_fight') return <ShieldAlert className={className} aria-hidden="true" />;
  return <Swords className={className} aria-hidden="true" />;
}

function hudSignature(s: BrawlHudSnapshot): string {
  return `${s.mode}|${s.phase}|${s.blueScore}|${s.redScore}|${s.matchTime}|${s.overtime ? 1 : 0}|${s.hp}|${s.ammo}|${s.superCharge}|${s.hypercharged ? 1 : 0}|${s.playerAlive ? 1 : 0}|${s.respawnSeconds}|${s.hasBall ? 1 : 0}|${s.starDropReady ? 1 : 0}|${s.blueGems}|${s.redGems}|${s.gemCountdownTeam ?? ''}|${s.gemCountdownSeconds}|${s.aliveCount}|${s.playerCubes}|${s.blueSafeHp}|${s.redSafeHp}|${s.bossHp}|${s.bossPhase}|${s.goalBannerText ?? ''}`;
}

export function BrawlBallArena({
  playerName,
  playerNum,
  playerXp,
  accuracyPct,
  projectedHonorRoll,
  syllabus,
  modeStatuses,
  newlyUnlockedMode,
  missedIds,
  solvedIds,
  soundEnabled,
  autostart,
  trainingOpen,
  onToggleSound,
  onOpenTraining,
  onStartTierDrill,
  onDismissUnlockBanner,
  onAmcAttempt,
  onAmcStepCorrect,
  onAmcTwinSolved,
  onMatchGoalBonus,
}: BrawlBallArenaProps) {
  const [selectedBrawler, setSelectedBrawler] = useState<BrawlerId>('striker');
  const [selectedMode, setSelectedMode] = useState<BrawlGameMode>('brawl_ball');
  const [coachTrack, setCoachTrack] = useState<CoachDifficultyTrack>('syllabus');
  const [activeMathQ, setActiveMathQ] = useState<AMCQuestion | null>(null);
  const [activeMathReason, setActiveMathReason] = useState<MathTriggerReason>('star_drop');
  const activeMathReasonRef = useRef<MathTriggerReason>('star_drop');
  const lastMathIdRef = useRef<string | null>(null);
  const matchEndReportedRef = useRef(false);

  // Refs decoupled from 60Hz loop
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<BrawlWorld>(
    createBrawlWorld('striker', playerName, autostart ? 'playing' : 'title', 'brawl_ball')
  );
  const inputRef = useRef<InputState>(createEmptyInput());
  const soundRef = useRef(soundEnabled);
  const trainingOpenRef = useRef(trainingOpen);
  const missedRef = useRef(missedIds);
  const solvedRef = useRef(solvedIds);
  const coachTrackRef = useRef<CoachDifficultyTrack>(coachTrack);
  const playerNameRef = useRef(playerName);
  const brawlerRef = useRef<BrawlerId>(selectedBrawler);
  const modeRef = useRef<BrawlGameMode>(selectedMode);
  const onMatchGoalBonusRef = useRef(onMatchGoalBonus);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);
  useEffect(() => {
    trainingOpenRef.current = trainingOpen;
  }, [trainingOpen]);
  useEffect(() => {
    missedRef.current = missedIds;
  }, [missedIds]);
  useEffect(() => {
    solvedRef.current = solvedIds;
  }, [solvedIds]);
  useEffect(() => {
    coachTrackRef.current = coachTrack;
  }, [coachTrack]);
  useEffect(() => {
    playerNameRef.current = playerName;
  }, [playerName]);
  useEffect(() => {
    brawlerRef.current = selectedBrawler;
  }, [selectedBrawler]);
  useEffect(() => {
    modeRef.current = selectedMode;
  }, [selectedMode]);
  useEffect(() => {
    onMatchGoalBonusRef.current = onMatchGoalBonus;
  }, [onMatchGoalBonus]);

  const [hud, setHud] = useState<BrawlHudSnapshot>(() => extractHudSnapshot(worldRef.current));

  const syncBodyState = useCallback((phase: BrawlWorld['phase']) => {
    document.body.dataset.state = phase === 'math' ? 'paused' : phase;
  }, []);

  const clearInputs = useCallback(() => {
    const inp = inputRef.current;
    inp.up = false;
    inp.down = false;
    inp.left = false;
    inp.right = false;
    inp.fireJustPressed = false;
    inp.superJustPressed = false;
    inp.fireBufferTimer = 0;
    inp.superBufferTimer = 0;
  }, []);

  const startNewMatch = useCallback(
    (brawlerOverride?: BrawlerId, modeOverride?: BrawlGameMode) => {
      const bId = brawlerOverride ?? brawlerRef.current;
      const mId = modeOverride ?? modeRef.current;
      const fresh = createBrawlWorld(bId, playerNameRef.current, 'playing', mId);
      worldRef.current = fresh;
      matchEndReportedRef.current = false;
      clearInputs();
      setActiveMathQ(null);
      syncBodyState('playing');
      setHud(extractHudSnapshot(fresh));
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      playTone('whistle', soundRef.current);
    },
    [clearInputs, syncBodyState]
  );

  const openTitleScreen = useCallback(() => {
    const demo = createBrawlWorld(brawlerRef.current, playerNameRef.current, 'title', modeRef.current);
    worldRef.current = demo;
    matchEndReportedRef.current = false;
    clearInputs();
    setActiveMathQ(null);
    syncBodyState('title');
    setHud(extractHudSnapshot(demo));
  }, [clearInputs, syncBodyState]);

  const togglePause = useCallback(() => {
    const w = worldRef.current;
    if (w.phase === 'playing') {
      w.phase = 'paused';
      clearInputs();
      syncBodyState('paused');
      setHud(extractHudSnapshot(w));
    } else if (w.phase === 'paused') {
      w.phase = 'playing';
      clearInputs();
      syncBodyState('playing');
      setHud(extractHudSnapshot(w));
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    }
  }, [clearInputs, syncBodyState]);

  const triggerMathPowerUp = useCallback(
    (reason: MathTriggerReason = 'manual_super') => {
      const w = worldRef.current;
      if (w.phase !== 'playing') return;
      w.phase = 'math';
      clearInputs();
      syncBodyState('math');
      const { question: q } = pickSyllabusGuidedQuestion(
        QUESTIONS,
        coachTrackRef.current,
        missedRef.current,
        solvedRef.current,
        lastMathIdRef.current
      );
      lastMathIdRef.current = q.id;
      activeMathReasonRef.current = reason;
      setActiveMathReason(reason);
      setActiveMathQ(q);
      setHud(extractHudSnapshot(w));
    },
    [clearInputs, syncBodyState]
  );

  const handleMathResume = useCallback(
    (outcome: 'correct' | 'comeback' | 'miss') => {
      const w = worldRef.current;
      applyAmcPowerUp(w, outcome, activeMathReasonRef.current);
      w.phase = 'playing';
      clearInputs();
      setActiveMathQ(null);
      syncBodyState('playing');
      setHud(extractHudSnapshot(w));
      if (outcome !== 'miss') {
        playTone('super', soundRef.current);
      }
    },
    [clearInputs, syncBodyState]
  );

  const handleSelectBrawler = (id: BrawlerId) => {
    setSelectedBrawler(id);
    brawlerRef.current = id;
    if (worldRef.current.phase === 'title') {
      worldRef.current = createBrawlWorld(id, playerNameRef.current, 'title', modeRef.current);
    }
  };

  const handleSelectMode = (mode: BrawlGameMode) => {
    setSelectedMode(mode);
    modeRef.current = mode;
    if (worldRef.current.phase === 'title') {
      const demo = createBrawlWorld(brawlerRef.current, playerNameRef.current, 'title', mode);
      worldRef.current = demo;
      setHud(extractHudSnapshot(demo));
    }
  };

  // Mount Canvas & 60 FPS Simulation Loop ONCE (strict React <-> rAF decoupling)
  useEffect(() => {
    const canvas = canvasRef.current;
    const mount = mountRef.current;
    if (!canvas || !mount) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    syncBodyState(worldRef.current.phase);

    let cssW = mount.clientWidth || window.innerWidth;
    let cssH = mount.clientHeight || window.innerHeight;

    const resize = () => {
      cssW = mount.clientWidth || window.innerWidth;
      cssH = mount.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(cssW * dpr));
      canvas.height = Math.max(1, Math.floor(cssH * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderBrawlWorld(ctx, cssW, cssH, worldRef.current, inputRef.current);
    };
    resize();

    const ro = new ResizeObserver(() => resize());
    ro.observe(mount);

    let rafId = 0;
    let lastTs = 0;
    let prevPhase = worldRef.current.phase;
    let prevHudSig = hudSignature(extractHudSnapshot(worldRef.current));

    const loop = (now: number) => {
      const rawDt = lastTs === 0 ? 0.016 : Math.max(0, (now - lastTs) / 1000);
      lastTs = now;

      const world = worldRef.current;
      const input = inputRef.current;

      const frozen =
        trainingOpenRef.current ||
        world.phase === 'paused' ||
        world.phase === 'math' ||
        world.phase === 'gameover';

      if (!frozen) {
        stepBrawlWorld(world, input, rawDt);
      }

      if (world.pendingSounds.length > 0) {
        for (const ev of world.pendingSounds) {
          playTone(ev.type, soundRef.current);
        }
        world.pendingSounds.length = 0;
      }

      if (world.pendingMathTrigger) {
        const reason = world.pendingMathTrigger;
        world.pendingMathTrigger = null;
        world.phase = 'math';
        clearInputs();
        syncBodyState('math');
        const { question: q } = pickSyllabusGuidedQuestion(
          QUESTIONS,
          coachTrackRef.current,
          missedRef.current,
          solvedRef.current,
          lastMathIdRef.current
        );
        lastMathIdRef.current = q.id;
        activeMathReasonRef.current = reason;
        setActiveMathReason(reason);
        setActiveMathQ(q);
      }

      if (world.phase === 'gameover' && !matchEndReportedRef.current) {
        matchEndReportedRef.current = true;
        onMatchGoalBonusRef.current(world.winner === 'blue', world.blueScore);
      }

      if (!frozen || world.phase !== prevPhase) {
        renderBrawlWorld(ctx, cssW, cssH, world, input);
      }

      const snap = extractHudSnapshot(world);
      const sig = hudSignature(snap);
      if (sig !== prevHudSig) {
        if (world.phase !== prevPhase) {
          syncBodyState(world.phase);
          prevPhase = world.phase;
        }
        prevHudSig = sig;
        setHud(snap);
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    const onKeyDown = (e: KeyboardEvent) => {
      if (trainingOpenRef.current) return;
      const w = worldRef.current;

      if (w.phase === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          startNewMatch();
        }
        return;
      }

      if (w.phase === 'math') return;

      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        togglePause();
        return;
      }

      if (e.code === 'KeyM') {
        onToggleSound();
        return;
      }

      if (e.code === 'KeyR' && (w.phase === 'playing' || w.phase === 'paused')) {
        startNewMatch();
        return;
      }

      if (e.code === 'KeyQ' && w.phase === 'playing') {
        e.preventDefault();
        triggerMathPowerUp();
        return;
      }

      if (w.phase !== 'playing') return;

      const inp = inputRef.current;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') inp.up = true;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') inp.down = true;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') inp.left = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') inp.right = true;
      if ((e.code === 'Space' || e.code === 'KeyE') && !e.repeat) {
        e.preventDefault();
        inp.superJustPressed = true;
      }
      if (e.code === 'KeyJ' && !e.repeat) {
        inp.fireJustPressed = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const inp = inputRef.current;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') inp.up = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') inp.down = false;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') inp.left = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') inp.right = false;
    };

    const onBlur = () => clearInputs();
    const onVisibility = () => {
      if (document.hidden) clearInputs();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [clearInputs, onToggleSound, startNewMatch, syncBodyState, togglePause, triggerMathPowerUp]);

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pt = screenToWorldPoint(
      e.clientX,
      e.clientY,
      canvas.getBoundingClientRect(),
      ARENA_WIDTH,
      ARENA_HEIGHT
    );
    inputRef.current.mouseWorldX = pt.x;
    inputRef.current.mouseWorldY = pt.y;
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (worldRef.current.phase !== 'playing') return;
    handleCanvasPointerMove(e);
    if (e.button === 2) {
      inputRef.current.superJustPressed = true;
    } else {
      inputRef.current.fireJustPressed = true;
    }
  };

  const superReady = hud.superCharge >= 100;
  const superCircumference = 2 * Math.PI * 24;
  const superDashOffset = superCircumference * (1 - hud.superCharge / 100);
  const unlockedRule = newlyUnlockedMode
    ? BRAWL_MODE_RULES.find((r) => r.id === newlyUnlockedMode)
    : null;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#081018] select-none">
      {/* Isolated Full-Bleed 2D Brawl Stars Arena Canvas */}
      <div ref={mountRef} className="absolute inset-0">
        <canvas
          ref={canvasRef}
          data-testid="brawl-arena-canvas"
          onPointerMove={handleCanvasPointerMove}
          onPointerDown={handleCanvasPointerDown}
          onContextMenu={(e) => e.preventDefault()}
          className="block h-full w-full cursor-crosshair touch-none"
        />
      </div>

      {/* ==================== TITLE SCREEN OVERLAY ==================== */}
      {hud.phase === 'title' && (
        <div
          className="pointer-events-auto absolute inset-0 z-20 flex flex-col justify-between overflow-y-auto p-5 sm:p-8"
          style={{
            background:
              'linear-gradient(100deg, rgba(6, 12, 18, 0.94) 0%, rgba(8, 16, 24, 0.86) 54%, rgba(6, 12, 18, 0.72) 100%)',
          }}
        >
          {/* Top Bar: Jersey + AMC 8 Accuracy + Honor Roll Readiness */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5 text-sm font-semibold text-slate-200">
              <span className="font-mono text-amber-400 tabular-nums">#{playerNum}</span>
              <span>{playerName}</span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="font-mono text-amber-300 tabular-nums">
                Accuracy: {accuracyPct}%
              </span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="font-mono text-emerald-300 tabular-nums">
                AMC 8 Proj: {projectedHonorRoll}/25
              </span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="font-mono text-sky-300 tabular-nums">
                {solvedIds.length}/{QUESTIONS.length} Mastered
              </span>
              <span className="hidden text-slate-500 md:inline" aria-hidden="true">·</span>
              <span className="hidden font-mono text-slate-400 tabular-nums md:inline">{playerXp} XP</span>
            </div>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleSound();
              }}
              aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-slate-700 bg-[#0D1720] text-slate-200 transition-colors hover:border-amber-400"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-500" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Newly Unlocked Game Mode Celebration Strip */}
          {unlockedRule && (
            <div
              className="mx-auto mt-2 flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-amber-400 bg-[#142331] px-4 py-2.5 shadow-lg"
              data-testid="mode-unlock-banner"
            >
              <div className="flex items-center gap-2.5 text-sm font-semibold text-amber-200">
                <Trophy className="h-5 w-5 text-amber-400" aria-hidden="true" />
                <span>
                  New Brawl Mode Unlocked: <strong className="text-white">{unlockedRule.title}</strong>!
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleSelectMode(unlockedRule.id);
                    onDismissUnlockBanner();
                    startNewMatch(undefined, unlockedRule.id);
                  }}
                  className="rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
                >
                  Play {unlockedRule.title}
                </button>
                <button
                  type="button"
                  onClick={onDismissUnlockBanner}
                  className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 hover:text-white"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Main 2-Column Lobby: Left (Title + Brawler + Coach Syllabus Escalator + Start) | Right (6 Tier-Gated Brawl Modes) */}
          <div className="mx-auto my-auto grid w-full max-w-[1320px] grid-cols-1 items-center gap-6 py-2 lg:grid-cols-12">
            {/* Left Column */}
            <div className="lg:col-span-5">
              <svg
                viewBox="0 0 560 112"
                className="w-full max-w-[460px]"
                role="img"
                aria-label="STRIKER BRAWL — AMC 8 Honor Roll"
              >
                <path
                  d="M42 10 L74 20 L70 66 L42 92 L14 66 L10 20 Z"
                  fill="#F59E0B"
                  stroke="#090D12"
                  strokeWidth="5"
                  strokeLinejoin="round"
                />
                <path
                  d="M42 19 L64 26 L61 61 L42 80 L23 61 L20 26 Z"
                  fill="#10B981"
                  stroke="#090D12"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                <circle cx="42" cy="49" r="14" fill="#FFFFFF" stroke="#090D12" strokeWidth="3" />
                <circle cx="42" cy="49" r="5" fill="#0F172A" />

                <text
                  x="92"
                  y="56"
                  fill="#FFFFFF"
                  stroke="#090D12"
                  strokeWidth="7"
                  style={{
                    fontFamily: '"Barlow Condensed", sans-serif',
                    fontSize: '52px',
                    fontWeight: 700,
                    paintOrder: 'stroke fill',
                    letterSpacing: '1px',
                  }}
                >
                  STRIKER BRAWL
                </text>
                <text
                  x="94"
                  y="90"
                  fill="#FDE047"
                  stroke="#090D12"
                  strokeWidth="5"
                  style={{
                    fontFamily: '"Barlow Condensed", sans-serif',
                    fontSize: '23px',
                    fontWeight: 700,
                    paintOrder: 'stroke fill',
                    letterSpacing: '1.4px',
                  }}
                >
                  6 BRAWL MODES · AMC 8 SYLLABUS LADDER
                </text>
              </svg>

              {/* 3 Playable Brawler Cards */}
              <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Choose your soccer brawler">
                {BRAWLER_LIST.map((b) => {
                  const active = selectedBrawler === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => handleSelectBrawler(b.id)}
                      className={`rounded-xl border-2 p-2.5 text-left transition-transform active:scale-[0.98] ${
                        active
                          ? 'border-amber-400 bg-[#152432] shadow-lg'
                          : 'border-slate-700/80 bg-[#0E1822]/90 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="h-3 w-3 rounded-full border-2 border-[#090D12]"
                          style={{ backgroundColor: b.accentColor }}
                        />
                        <span className="font-mono text-[11px] font-bold text-slate-300 tabular-nums">
                          {b.maxHp} HP
                        </span>
                      </div>
                      <p className="mt-1 font-display text-base font-bold tracking-wide text-white">
                        {b.name}
                      </p>
                      <p className="text-[11px] font-medium text-slate-400">{b.role}</p>
                    </button>
                  );
                })}
              </div>

              {/* Anti-Warm-Up-Camping Coach Syllabus Escalator (No manual Stay-on-Warm-Up toggle!) */}
              <div
                className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl border border-slate-700/80 bg-[#0D1720]/95 p-1"
                role="radiogroup"
                aria-label="AMC 8 syllabus challenge track"
              >
                {TRACK_OPTIONS.map((opt) => {
                  const active = coachTrack === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setCoachTrack(opt.id)}
                      className={`rounded-lg px-2 py-1.5 text-center transition-colors ${
                        active
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <p className="font-mono text-xs font-bold leading-tight">{opt.label}</p>
                      <p className={`text-[10px] font-medium ${active ? 'text-slate-900' : 'text-slate-400'}`}>
                        {opt.sub}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Systematic Next AMC 8 Syllabus Mission Card */}
              <div
                className="mt-3 rounded-xl border border-emerald-400/30 bg-[#0E1B24]/95 p-3"
                data-testid="next-syllabus-mission"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    Next AMC 8 Syllabus Mission
                  </span>
                  <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                    {syllabus.clearedUnits}/{syllabus.totalUnits} Units · {syllabus.domainsCovered}/5 Topics
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-white">
                      {syllabus.nextMission.topic} ·{' '}
                      <span className="text-amber-300">{syllabus.nextMission.stageLabel}</span>
                    </p>
                    <p className="text-[11px] text-slate-400">{syllabus.nextMission.keySkills}</p>
                  </div>
                  <span className="font-mono text-xs font-bold text-sky-300 tabular-nums whitespace-nowrap">
                    {syllabus.nextMission.solvedCount}/{syllabus.nextMission.targetCount}
                  </span>
                </div>
              </div>

              <p className="mt-2.5 text-xs font-medium leading-relaxed text-slate-300">
                <span className="font-semibold text-amber-300">Active Mode:</span>{' '}
                {MODE_RULES_COPY[selectedMode]}
              </p>

              {/* Primary Start CTA + Systematic Syllabus Hub Action */}
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  data-start="true"
                  onClick={() => startNewMatch()}
                  className="inline-flex h-12 items-center gap-2 rounded-xl border-2 border-[#090D12] bg-amber-400 px-6 font-display text-2xl font-bold tracking-wide text-slate-950 shadow-[0_4px_0_#92400E] transition-transform hover:bg-amber-300 active:translate-y-0.5 whitespace-nowrap"
                >
                  <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                  <span>{MODE_CTA_LABEL[selectedMode]}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenTraining('syllabus')}
                  className="inline-flex h-12 items-center gap-2 rounded-xl border-2 border-emerald-500/50 bg-[#13212E] px-4 text-xs font-bold text-emerald-200 transition-colors hover:border-emerald-400 hover:text-white whitespace-nowrap"
                >
                  <Map className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  <span>
                    AMC 8 Syllabus Map ({QUESTIONS.length} Qs{missedIds.length > 0 ? ` · ${missedIds.length} VAR` : ''})
                  </span>
                </button>
              </div>
            </div>

            {/* Right Column: 6 Unlockable Brawl Stars Modes (Tier-Gated & Syllabus-Driven Locker) */}
            <div
              className="rounded-2xl border border-white/12 bg-[#0D1720]/95 p-4 lg:col-span-7"
              data-testid="brawl-mode-locker"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-2.5">
                <div>
                  <h2 className="font-display text-2xl font-bold tracking-wide text-white">
                    Brawl Stars Mode Locker (6 Games)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Higher modes require #11–18 &amp; #19–25 Honor Roll mastery — no Warm-Up farming!
                  </p>
                </div>
                <span className="font-mono text-xs font-bold text-emerald-300 tabular-nums">
                  {modeStatuses.filter((m) => m.unlocked).length} / {modeStatuses.length} Unlocked
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {modeStatuses.map((status) => {
                  const { rule, unlocked } = status;
                  const isSelected = selectedMode === rule.id;
                  const accPctBar =
                    rule.minAccuracy > 0
                      ? Math.min(100, Math.round((status.currentAccuracy / rule.minAccuracy) * 100))
                      : 100;
                  const solvedPctBar =
                    rule.minSolved > 0
                      ? Math.min(100, Math.round((status.currentSolved / rule.minSolved) * 100))
                      : 100;

                  const trainLabel =
                    rule.requiredTier === 'hard_only'
                      ? 'Train #19–25 HR to Unlock'
                      : rule.requiredTier === 'medium_plus'
                        ? 'Train #11–18 Core to Unlock'
                        : 'Train Next Mission';

                  return (
                    <div
                      key={rule.id}
                      data-testid={`mode-card-${rule.id}`}
                      onClick={unlocked ? () => handleSelectMode(rule.id) : undefined}
                      className={`flex flex-col justify-between rounded-xl border-2 p-3 transition-colors ${
                        isSelected && unlocked
                          ? 'cursor-pointer border-amber-400 bg-[#162736]'
                          : unlocked
                            ? 'cursor-pointer border-white/12 bg-[#111E2A] hover:border-emerald-400/60'
                            : 'border-white/8 bg-[#0B131B]/90'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-black/40 text-slate-950"
                              style={{ backgroundColor: unlocked ? rule.accentColor : '#334155' }}
                            >
                              {unlocked ? (
                                <ModeIcon mode={rule.id} className="h-3.5 w-3.5" />
                              ) : (
                                <Lock className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
                              )}
                            </span>
                            <div>
                              <p className="font-display text-base font-bold leading-tight text-white">
                                {rule.title}
                              </p>
                              <p className="text-[11px] text-slate-400">{rule.subtitle}</p>
                            </div>
                          </div>
                          <span
                            className={`font-mono text-[10px] font-bold whitespace-nowrap ${
                              unlocked ? 'text-emerald-300' : 'text-amber-300'
                            }`}
                          >
                            {unlocked ? 'OPEN' : rule.tierBadge}
                          </span>
                        </div>

                        <p className="mt-1.5 text-[11px] leading-snug text-slate-300">
                          {rule.objective}
                        </p>
                      </div>

                      {unlocked ? (
                        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/10 pt-2">
                          <span className="font-mono text-[11px] font-semibold text-emerald-300">
                            {isSelected ? 'Selected' : 'Unlocked'}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectMode(rule.id);
                            }}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${
                              isSelected
                                ? 'bg-amber-400 text-slate-950'
                                : 'border border-white/15 bg-[#172634] text-slate-100 hover:border-amber-400'
                            }`}
                          >
                            {isSelected ? 'Active Mode' : 'Select Mode'}
                          </button>
                        </div>
                      ) : (
                        <div className="mt-2.5 space-y-1.5 border-t border-white/10 pt-2">
                          <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono tabular-nums">
                            <span className={status.accuracyMet ? 'text-emerald-300' : 'text-amber-300'}>
                              Acc {status.currentAccuracy}%/{rule.minAccuracy}%
                            </span>
                            <span className={status.solvedMet ? 'text-emerald-300' : 'text-sky-300'}>
                              {status.tierSolvedLabel} {status.currentSolved}/{rule.minSolved}
                            </span>
                            {rule.minDomains > 0 && (
                              <span className={status.domainsMet ? 'text-emerald-300' : 'text-purple-300'}>
                                {status.currentDomains}/{rule.minDomains} Topics
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                              <div
                                className="h-full bg-amber-400"
                                style={{ width: `${accPctBar}%` }}
                              />
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                              <div
                                className="h-full bg-sky-400"
                                style={{ width: `${solvedPctBar}%` }}
                              />
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onStartTierDrill(rule.requiredTier)}
                            className="w-full rounded-lg border border-amber-400/40 bg-amber-400/15 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-400/25"
                          >
                            {trainLabel}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Flat Borderless Control Hint in Bottom Safe Margin */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-slate-300">
            <span>
              WASD / Arrows Move · Left Click Shoot / Kick · Space / Right Click Super · Q AMC 8 Power-Up · P Pause
            </span>
            <span className="text-slate-400">Wrong Answers Trigger Full Coach&apos;s Masterclass Breakdown</span>
          </div>
        </div>
      )}

      {/* ==================== PLAYING HUD (>= 85% Unobstructed, pointer-events: none) ==================== */}
      {hud.phase === 'playing' && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-4 sm:p-5">
          {/* Top Row: Mode Objective + Mode Scoreboard + Top-Right Utility Controls */}
          <div className="relative flex items-start justify-between">
            {/* Top-Left Mode Objective Indicator */}
            <div className="hidden sm:block">
              <p
                className="font-display text-sm font-bold tracking-wider text-slate-200"
                style={{ textShadow: '0 2px 4px #000' }}
              >
                {hud.mode === 'brawl_ball'
                  ? 'BRAWL BALL · FIRST TO 2 GOALS'
                  : hud.mode === 'gem_grab'
                    ? `GEM GRAB · HOLD ${GEMS_TO_WIN} GEMS FOR 15s`
                    : hud.mode === 'bounty'
                      ? 'BOUNTY · FIRST TO 20★ STARS'
                      : hud.mode === 'showdown'
                        ? `SOLO SHOWDOWN · ⚡${hud.playerCubes} POWER CUBES`
                        : hud.mode === 'heist'
                          ? 'HEIST · CRACK THE ENEMY SAFE'
                          : `BOSS FIGHT · PHASE ${hud.bossPhase} / 3`}
              </p>
              {hud.hypercharged && (
                <p
                  className="font-display text-sm font-bold tracking-wider text-purple-300"
                  style={{ textShadow: '0 2px 4px #000' }}
                >
                  AMC 8 HYPERCHARGE ACTIVE
                </p>
              )}
            </div>

            {/* Top-Center Mode-Aware Scoreboard */}
            {hud.mode === 'boss_fight' ? (
              <div
                className="mx-auto w-72 rounded-xl border-2 border-rose-500/80 bg-[#0E1822]/92 px-4 py-2 shadow-lg sm:w-96"
                aria-label={`Robo-Keeper Boss HP ${hud.bossHp} of ${hud.bossMaxHp}`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="font-display tracking-wider text-rose-300">
                    ROBO-KEEPER MK-VIII
                  </span>
                  <span className="font-mono text-amber-300 tabular-nums">
                    {hud.bossHp.toLocaleString()} / {hud.bossMaxHp.toLocaleString()} HP · {formatTimer(hud.matchTime)}
                  </span>
                </div>
                <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-slate-900">
                  <div
                    className="h-full bg-rose-500"
                    style={{ width: `${Math.round((hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%` }}
                  />
                </div>
              </div>
            ) : hud.mode === 'heist' ? (
              <div
                className="mx-auto flex items-center gap-3 rounded-xl border-2 border-orange-400/70 bg-[#0E1822]/92 px-4 py-1.5 shadow-lg"
                aria-label={`Blue safe ${hud.blueScore}%, Red safe ${hud.redScore}%`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-display text-xs font-bold tracking-wider text-sky-300">BLUE SAFE</span>
                  <span className="font-display text-3xl font-bold leading-none text-sky-400 tabular-nums">
                    {Math.round((hud.blueSafeHp / Math.max(1, hud.safeMaxHp)) * 100)}%
                  </span>
                </div>
                <div className="border-x border-white/15 px-3 text-center">
                  <span className="font-mono text-base font-bold text-amber-300 tabular-nums">
                    {formatTimer(hud.matchTime)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-3xl font-bold leading-none text-orange-400 tabular-nums">
                    {Math.round((hud.redSafeHp / Math.max(1, hud.safeMaxHp)) * 100)}%
                  </span>
                  <span className="font-display text-xs font-bold tracking-wider text-orange-300">RED SAFE</span>
                </div>
              </div>
            ) : hud.mode === 'bounty' ? (
              <div
                className="mx-auto flex items-center gap-3 rounded-xl border-2 border-sky-400/70 bg-[#0E1822]/92 px-4 py-1.5 shadow-lg"
                aria-label={`Blue ${hud.blueScore} stars, Red ${hud.redScore} stars`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-display text-xs font-bold tracking-wider text-sky-300">BLUE</span>
                  <span className="font-display text-3xl font-bold leading-none text-amber-300 tabular-nums">
                    ★{hud.blueScore}
                  </span>
                </div>
                <div className="border-x border-white/15 px-3 text-center">
                  <span className="font-mono text-base font-bold text-slate-200 tabular-nums">
                    {formatTimer(hud.matchTime)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-3xl font-bold leading-none text-rose-400 tabular-nums">
                    ★{hud.redScore}
                  </span>
                  <span className="font-display text-xs font-bold tracking-wider text-rose-300">RED</span>
                </div>
              </div>
            ) : hud.mode === 'showdown' ? (
              <div
                className="mx-auto flex items-center gap-4 rounded-xl border-2 border-[#090D12] bg-[#0E1822]/92 px-5 py-1.5 shadow-lg"
                aria-label={`Showdown ${hud.aliveCount} alive, ${hud.playerCubes} power cubes`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-display text-xs font-bold tracking-wider text-amber-300">
                    BRAWLERS LEFT
                  </span>
                  <span className="font-display text-3xl font-bold leading-none text-white tabular-nums">
                    {hud.aliveCount}
                  </span>
                </div>
                <div className="border-l border-white/15 pl-4 font-mono text-sm font-bold text-emerald-300 tabular-nums">
                  ⚡ {hud.playerCubes} CUBES
                </div>
              </div>
            ) : hud.mode === 'gem_grab' ? (
              <div
                className="mx-auto flex items-center gap-3 rounded-xl border-2 border-purple-400/70 bg-[#0E1822]/92 px-4 py-1.5 shadow-lg"
                aria-label={`Blue ${hud.blueGems} gems, Red ${hud.redGems} gems`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-display text-xs font-bold tracking-wider text-sky-300">BLUE</span>
                  <span className="font-display text-3xl font-bold leading-none text-purple-300 tabular-nums">
                    ◆{hud.blueGems}
                  </span>
                </div>
                <div className="border-x border-white/15 px-3 text-center">
                  <span
                    className={`font-mono text-base font-bold tabular-nums ${
                      hud.gemCountdownTeam ? 'text-amber-300' : 'text-slate-200'
                    }`}
                  >
                    {hud.gemCountdownTeam
                      ? `${hud.gemCountdownTeam.toUpperCase()} ${hud.gemCountdownSeconds}s`
                      : formatTimer(hud.matchTime)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-3xl font-bold leading-none text-rose-400 tabular-nums">
                    ◆{hud.redGems}
                  </span>
                  <span className="font-display text-xs font-bold tracking-wider text-rose-300">RED</span>
                </div>
              </div>
            ) : (
              <div
                className="mx-auto flex items-center gap-3 rounded-xl border-2 border-[#090D12] bg-[#0E1822]/92 px-4 py-1.5 shadow-lg"
                aria-label={`Blue ${hud.blueScore}, Red ${hud.redScore}, time ${formatTimer(hud.matchTime)}`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-display text-xs font-bold tracking-wider text-sky-300">BLUE</span>
                  <span
                    className="font-display text-3xl font-bold leading-none text-sky-400 tabular-nums"
                    style={{ WebkitTextStroke: '1px #090D12' }}
                  >
                    {hud.blueScore}
                  </span>
                </div>

                <div className="border-x border-white/15 px-3 text-center">
                  <span className="font-mono text-base font-bold text-amber-300 tabular-nums">
                    {hud.overtime ? 'OT' : formatTimer(hud.matchTime)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className="font-display text-3xl font-bold leading-none text-rose-400 tabular-nums"
                    style={{ WebkitTextStroke: '1px #090D12' }}
                  >
                    {hud.redScore}
                  </span>
                  <span className="font-display text-xs font-bold tracking-wider text-rose-300">RED</span>
                </div>
              </div>
            )}

            {/* Top-Right Compact Utility Buttons */}
            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  triggerMathPowerUp();
                }}
                aria-label="AMC 8 Power-Up challenge"
                className={`inline-flex h-10 items-center gap-1.5 rounded-lg border-2 px-3 font-display text-sm font-bold tracking-wide transition-colors whitespace-nowrap ${
                  hud.starDropReady
                    ? 'border-amber-300 bg-amber-400 text-slate-950'
                    : 'border-[#090D12] bg-[#13212E] text-amber-300 hover:border-amber-400'
                }`}
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>AMC 8 [Q]</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleSound();
                }}
                aria-label={soundEnabled ? 'Mute audio [M]' : 'Unmute audio [M]'}
                className="flex h-10 w-10 items-center justify-center rounded-lg border-2 border-[#090D12] bg-[#13212E] text-slate-200 hover:border-slate-500"
              >
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4 text-slate-500" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  togglePause();
                }}
                aria-label="Pause match [P]"
                className="flex h-10 w-10 items-center justify-center rounded-lg border-2 border-[#090D12] bg-[#13212E] text-slate-200 hover:border-slate-500"
              >
                <Pause className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  startNewMatch();
                }}
                aria-label="Restart match [R]"
                className="flex h-10 w-10 items-center justify-center rounded-lg border-2 border-[#090D12] bg-[#13212E] text-slate-200 hover:border-slate-500"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Center Event Banner */}
          {hud.goalBannerText && (
            <div className="mx-auto my-auto rounded-2xl border-2 border-amber-400 bg-[#09121A]/95 px-8 py-4 text-center shadow-2xl">
              <p className="font-display text-5xl font-bold tracking-wider text-amber-300">
                {hud.goalBannerText}
              </p>
            </div>
          )}

          {/* Bottom Row: Brawler Vitality + Circular Brawl SUPER Gauge */}
          <div className="flex items-end justify-between gap-4">
            <div className="flex items-center gap-3 rounded-xl border-2 border-[#090D12] bg-[#0E1822]/92 px-3.5 py-2.5">
              <div>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-display text-xs font-bold tracking-wider text-slate-400">
                    HP
                  </span>
                  <span className="font-mono text-sm font-bold text-emerald-400 tabular-nums">
                    {hud.playerAlive ? `${hud.hp} / ${hud.maxHp}` : `KO · ${hud.respawnSeconds}s`}
                  </span>
                </div>
                <div className="mt-1 h-2.5 w-36 overflow-hidden rounded-full bg-slate-900">
                  <div
                    className="h-full bg-emerald-400"
                    style={{ width: `${Math.round((hud.hp / Math.max(1, hud.maxHp)) * 100)}%` }}
                  />
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  {[0, 1, 2].map((slot) => {
                    const fill = Math.max(0, Math.min(1, hud.ammo - slot));
                    return (
                      <div key={slot} className="h-2 w-11 overflow-hidden rounded-sm bg-slate-900">
                        <div
                          className={`h-full ${fill >= 1 ? 'bg-amber-400' : 'bg-slate-500'}`}
                          style={{ width: `${Math.round(fill * 100)}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {hud.hasBall && (
              <div className="hidden rounded-lg border border-amber-400/50 bg-[#0E1822]/90 px-4 py-1.5 font-display text-base font-bold tracking-wider text-amber-300 sm:block">
                {superReady
                  ? 'BALL + SUPER READY · PRESS SPACE FOR GOLDEN SUPER SHOT'
                  : 'SHOOT INTO GOAL TO TRIGGER AMC 8 GOAL SHOT CHALLENGE'}
              </div>
            )}

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                if (superReady) {
                  inputRef.current.superJustPressed = true;
                } else {
                  triggerMathPowerUp('manual_super');
                }
              }}
              aria-label={
                superReady
                  ? 'Trigger Super ability [Space]'
                  : hud.superCharge >= PASSIVE_SUPER_CAP
                    ? 'Super capped at 75% — press Q to solve AMC 8 and unlock 100%'
                    : `Super charging ${hud.superCharge}% — press Q to solve AMC 8`
              }
              className={`pointer-events-auto relative flex h-16 w-16 items-center justify-center rounded-full border-2 bg-[#0E1822]/95 shadow-lg ${
                superReady
                  ? 'border-amber-300 cursor-pointer'
                  : hud.superCharge >= PASSIVE_SUPER_CAP
                    ? 'border-sky-400 cursor-pointer'
                    : 'border-slate-700 cursor-pointer'
              }`}
            >
              <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56">
                <circle cx="28" cy="28" r="24" fill="none" stroke="#1E293B" strokeWidth="5" />
                <circle
                  cx="28"
                  cy="28"
                  r="24"
                  fill="none"
                  stroke={superReady ? '#FACC15' : '#38BDF8'}
                  strokeWidth="5"
                  strokeDasharray={superCircumference}
                  strokeDashoffset={superDashOffset}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span
                  className={`font-display text-xs font-bold leading-none ${
                    superReady ? 'text-amber-300' : 'text-slate-200'
                  }`}
                >
                  {superReady ? 'SUPER' : `${hud.superCharge}%`}
                </span>
                <span className="mt-0.5 font-mono text-[9px] text-amber-300">
                  {superReady ? 'SPACE' : hud.superCharge >= PASSIVE_SUPER_CAP ? 'PRESS Q' : 'AMC 8'}
                </span>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* ==================== PAUSE MODAL ==================== */}
      {hud.phase === 'paused' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#060C12]/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
        >
          <div className="w-full max-w-sm rounded-2xl border-2 border-slate-600 bg-[#111C26] p-6 text-center shadow-2xl">
            <h2 id="pause-title" className="font-display text-4xl font-bold tracking-wide text-white">
              MATCH PAUSED
            </h2>
            <p className="mt-1 font-mono text-sm text-amber-300 tabular-nums">
              {hud.mode === 'brawl_ball'
                ? `BLUE ${hud.blueScore} – ${hud.redScore} RED · ${formatTimer(hud.matchTime)}`
                : hud.mode === 'gem_grab'
                  ? `BLUE ◆${hud.blueGems} – ◆${hud.redGems} RED`
                  : hud.mode === 'bounty'
                    ? `BLUE ★${hud.blueScore} – ★${hud.redScore} RED`
                    : hud.mode === 'showdown'
                      ? `${hud.aliveCount} BRAWLERS LEFT · ⚡${hud.playerCubes}`
                      : hud.mode === 'heist'
                        ? `BLUE SAFE ${Math.round((hud.blueSafeHp / Math.max(1, hud.safeMaxHp)) * 100)}% – ${Math.round((hud.redSafeHp / Math.max(1, hud.safeMaxHp)) * 100)}% RED`
                        : `BOSS HP: ${hud.bossHp.toLocaleString()}`}
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={togglePause}
                className="inline-flex h-12 items-center justify-center rounded-xl bg-emerald-500 font-display text-xl font-bold tracking-wide text-slate-950 hover:bg-emerald-400"
              >
                RESUME MATCH
              </button>
              <button
                type="button"
                onClick={() => startNewMatch()}
                className="inline-flex h-11 items-center justify-center rounded-xl border border-white/15 bg-[#172430] text-sm font-semibold text-slate-100 hover:border-white/30"
              >
                Restart Match
              </button>
              <button
                type="button"
                onClick={() => onOpenTraining('syllabus')}
                className="inline-flex h-11 items-center justify-center rounded-xl border border-white/15 bg-[#172430] text-sm font-semibold text-amber-300 hover:border-amber-400/50"
              >
                AMC 8 Syllabus Hub
              </button>
              <button
                type="button"
                onClick={openTitleScreen}
                className="inline-flex h-11 items-center justify-center rounded-xl border border-white/10 bg-[#0E1822] text-sm font-semibold text-slate-300 hover:text-white"
              >
                Mode Locker &amp; Title
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== VICTORY / GAME OVER MODAL ==================== */}
      {hud.phase === 'gameover' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#060C12]/84 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gameover-title"
        >
          <div className="w-full max-w-md rounded-2xl border-2 border-amber-400/60 bg-[#111C26] p-7 text-center shadow-2xl">
            <h2
              id="gameover-title"
              className={`font-display text-5xl font-bold tracking-wide ${
                hud.winner === 'blue' ? 'text-amber-300' : 'text-rose-400'
              }`}
            >
              {hud.winner === 'blue' ? 'VICTORY!' : 'MATCH OVER'}
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              {hud.winner === 'blue'
                ? 'Championship win! Keep clearing #11–18 and #19–25 syllabus units to unlock all 6 Brawl modes.'
                : 'Tough match! Use AMC 8 Star Drops and study Coach’s Big Explanations to power up!'}
            </p>

            <div className="mt-5 inline-block rounded-xl border border-amber-400/40 bg-[#0B1218] px-7 py-2.5 font-mono text-3xl font-bold tracking-wider text-white tabular-nums">
              {hud.mode === 'showdown' ? (
                <span>RANK #{hud.showdownRank} / 6</span>
              ) : hud.mode === 'boss_fight' ? (
                <span>BOSS HP: {hud.bossHp.toLocaleString()}</span>
              ) : hud.mode === 'heist' ? (
                <>
                  <span className="text-sky-400">
                    {Math.round((hud.blueSafeHp / Math.max(1, hud.safeMaxHp)) * 100)}%
                  </span>{' '}
                  –{' '}
                  <span className="text-orange-400">
                    {Math.round((hud.redSafeHp / Math.max(1, hud.safeMaxHp)) * 100)}%
                  </span>
                </>
              ) : hud.mode === 'bounty' ? (
                <>
                  <span className="text-amber-300">★{hud.blueScore}</span> –{' '}
                  <span className="text-rose-400">★{hud.redScore}</span>
                </>
              ) : hud.mode === 'gem_grab' ? (
                <>
                  <span className="text-purple-300">◆{hud.blueGems}</span> –{' '}
                  <span className="text-rose-400">◆{hud.redGems}</span>
                </>
              ) : (
                <>
                  <span className="text-sky-400">{hud.blueScore}</span> –{' '}
                  <span className="text-rose-400">{hud.redScore}</span>
                </>
              )}
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 border-y border-white/10 py-4">
              <div>
                <p className="font-mono text-2xl font-bold text-emerald-400 tabular-nums">{hud.kos}</p>
                <p className="text-xs text-slate-400">K.O.s</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold text-amber-300 tabular-nums">
                  {hud.mathSolvedInMatch}
                </p>
                <p className="text-xs text-slate-400">AMC 8 Boosts</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold text-sky-300 tabular-nums">
                  {hud.damageDealt}
                </p>
                <p className="text-xs text-slate-400">Damage</p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={() => startNewMatch()}
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-amber-400 px-6 font-display text-xl font-bold tracking-wide text-slate-950 hover:bg-amber-300"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>{hud.winner === 'blue' ? 'PLAY AGAIN' : 'TRY AGAIN'}</span>
              </button>
              <button
                type="button"
                onClick={openTitleScreen}
                className="inline-flex h-12 items-center rounded-xl border border-white/15 bg-[#172430] px-5 text-sm font-semibold text-slate-200 hover:text-white"
              >
                Mode Locker
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== FUSED AMC 8 MATCH CHALLENGE MODAL ==================== */}
      {hud.phase === 'math' && activeMathQ && (
        <MathPowerUpModal
          question={activeMathQ}
          reason={activeMathReason}
          onAttempt={(idx) => onAmcAttempt(activeMathQ, idx)}
          onStepCorrect={onAmcStepCorrect}
          onTwinSolved={onAmcTwinSolved}
          onResumeMatch={handleMathResume}
        />
      )}
    </div>
  );
}
