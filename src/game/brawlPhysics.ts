import { BrawlGameMode } from '../utils/gameEngine';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  Actor,
  ArenaObstacle,
  ArenaPickup,
  BLUE_SAFE_X,
  BOSS_MAX_HP,
  BOUNTY_STARS_TO_WIN,
  BRAWLERS,
  BrawlerId,
  BrawlHudSnapshot,
  BrawlWorld,
  EnemyArchetype,
  FloatingText,
  GEMS_TO_WIN,
  GEM_COUNTDOWN_DURATION,
  GOAL_DEPTH,
  GOAL_HEIGHT,
  GOALS_TO_WIN,
  HEIST_SAFE_MAX_HP,
  HEIST_SAFE_RADIUS,
  InputState,
  MATCH_DURATION,
  MATH_CHECKPOINT_INTERVAL,
  MATH_FIRST_CHECKPOINT,
  MathTriggerReason,
  OVERTIME_MAX_DURATION,
  PASSIVE_SUPER_CAP,
  Particle,
  Projectile,
  RED_SAFE_X,
  SoundEvent,
  Team,
} from './brawlTypes';

const MAX_PROJECTILES = 64;
const MAX_PARTICLES = 160;
const MAX_FLOATING_TEXTS = 24;

let pickupSeq = 1;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function distSq(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function areOpponents(world: BrawlWorld, a: Actor, b: Actor): boolean {
  if (a.id === b.id) return false;
  if (world.mode === 'showdown') return true;
  return a.team !== b.team;
}

function createObstacles(mode: BrawlGameMode): ArenaObstacle[] {
  const cx = ARENA_WIDTH / 2;
  const cy = ARENA_HEIGHT / 2;

  if (mode === 'gem_grab') {
    return [
      // Symmetrical cover framing the center Star Gem Mine
      { id: 'gg-w1', x: cx - 230, y: cy - 170, w: 92, h: 46, kind: 'wall', hp: 999, destroyed: false },
      { id: 'gg-w2', x: cx - 230, y: cy + 124, w: 92, h: 46, kind: 'wall', hp: 999, destroyed: false },
      { id: 'gg-w3', x: cx + 138, y: cy - 170, w: 92, h: 46, kind: 'wall', hp: 999, destroyed: false },
      { id: 'gg-w4', x: cx + 138, y: cy + 124, w: 92, h: 46, kind: 'wall', hp: 999, destroyed: false },
      { id: 'gg-c1', x: 250, y: cy - 45, w: 48, h: 90, kind: 'crate', hp: 1, destroyed: false },
      { id: 'gg-c2', x: ARENA_WIDTH - 298, y: cy - 45, w: 48, h: 90, kind: 'crate', hp: 1, destroyed: false },
      { id: 'gg-b1', x: cx - 150, y: 55, w: 300, h: 72, kind: 'bush', hp: 999, destroyed: false },
      { id: 'gg-b2', x: cx - 150, y: ARENA_HEIGHT - 127, w: 300, h: 72, kind: 'bush', hp: 999, destroyed: false },
    ];
  }

  if (mode === 'showdown') {
    return [
      // 8 destructible Power-Cube Crates (2600 HP each)
      { id: 'sd-c1', x: cx - 130, y: cy - 110, w: 54, h: 54, kind: 'crate', hp: 2600, maxHp: 2600, destroyed: false },
      { id: 'sd-c2', x: cx + 76, y: cy - 110, w: 54, h: 54, kind: 'crate', hp: 2600, maxHp: 2600, destroyed: false },
      { id: 'sd-c3', x: cx - 130, y: cy + 56, w: 54, h: 54, kind: 'crate', hp: 2600, maxHp: 2600, destroyed: false },
      { id: 'sd-c4', x: cx + 76, y: cy + 56, w: 54, h: 54, kind: 'crate', hp: 2600, maxHp: 2600, destroyed: false },
      { id: 'sd-c5', x: 310, y: cy - 27, w: 54, h: 54, kind: 'crate', hp: 2600, maxHp: 2600, destroyed: false },
      { id: 'sd-c6', x: ARENA_WIDTH - 364, y: cy - 27, w: 54, h: 54, kind: 'crate', hp: 2600, maxHp: 2600, destroyed: false },
      { id: 'sd-c7', x: cx - 27, y: 155, w: 54, h: 54, kind: 'crate', hp: 2600, maxHp: 2600, destroyed: false },
      { id: 'sd-c8', x: cx - 27, y: ARENA_HEIGHT - 209, w: 54, h: 54, kind: 'crate', hp: 2600, maxHp: 2600, destroyed: false },
      // Solid tactical pillars
      { id: 'sd-w1', x: 430, y: 170, w: 80, h: 46, kind: 'wall', hp: 999, destroyed: false },
      { id: 'sd-w2', x: ARENA_WIDTH - 510, y: 170, w: 80, h: 46, kind: 'wall', hp: 999, destroyed: false },
      { id: 'sd-w3', x: 430, y: ARENA_HEIGHT - 216, w: 80, h: 46, kind: 'wall', hp: 999, destroyed: false },
      { id: 'sd-w4', x: ARENA_WIDTH - 510, y: ARENA_HEIGHT - 216, w: 80, h: 46, kind: 'wall', hp: 999, destroyed: false },
      // Stealth bushes
      { id: 'sd-b1', x: cx - 80, y: cy - 35, w: 160, h: 70, kind: 'bush', hp: 999, destroyed: false },
      { id: 'sd-b2', x: 180, y: 180, w: 90, h: 120, kind: 'bush', hp: 999, destroyed: false },
      { id: 'sd-b3', x: ARENA_WIDTH - 270, y: ARENA_HEIGHT - 300, w: 90, h: 120, kind: 'bush', hp: 999, destroyed: false },
    ];
  }

  if (mode === 'bounty') {
    return [
      // Sniper lanes & flanking stealth bushes around midfield Golden Star
      { id: 'bn-w1', x: cx - 270, y: cy - 135, w: 88, h: 46, kind: 'wall', hp: 999, destroyed: false },
      { id: 'bn-w2', x: cx - 270, y: cy + 89, w: 88, h: 46, kind: 'wall', hp: 999, destroyed: false },
      { id: 'bn-w3', x: cx + 182, y: cy - 135, w: 88, h: 46, kind: 'wall', hp: 999, destroyed: false },
      { id: 'bn-w4', x: cx + 182, y: cy + 89, w: 88, h: 46, kind: 'wall', hp: 999, destroyed: false },
      { id: 'bn-c1', x: cx - 26, y: 150, w: 52, h: 52, kind: 'crate', hp: 1, destroyed: false },
      { id: 'bn-c2', x: cx - 26, y: ARENA_HEIGHT - 202, w: 52, h: 52, kind: 'crate', hp: 1, destroyed: false },
      { id: 'bn-b1', x: 250, y: 65, w: 220, h: 76, kind: 'bush', hp: 999, destroyed: false },
      { id: 'bn-b2', x: ARENA_WIDTH - 470, y: 65, w: 220, h: 76, kind: 'bush', hp: 999, destroyed: false },
      { id: 'bn-b3', x: 250, y: ARENA_HEIGHT - 141, w: 220, h: 76, kind: 'bush', hp: 999, destroyed: false },
      { id: 'bn-b4', x: ARENA_WIDTH - 470, y: ARENA_HEIGHT - 141, w: 220, h: 76, kind: 'bush', hp: 999, destroyed: false },
    ];
  }

  if (mode === 'heist') {
    return [
      // Armored siege barriers protecting left & right Trophy Safes + 2-lane midfield cover
      { id: 'hs-c1', x: 235, y: cy - 110, w: 46, h: 86, kind: 'crate', hp: 1, destroyed: false },
      { id: 'hs-c2', x: 235, y: cy + 24, w: 46, h: 86, kind: 'crate', hp: 1, destroyed: false },
      { id: 'hs-c3', x: ARENA_WIDTH - 281, y: cy - 110, w: 46, h: 86, kind: 'crate', hp: 1, destroyed: false },
      { id: 'hs-c4', x: ARENA_WIDTH - 281, y: cy + 24, w: 46, h: 86, kind: 'crate', hp: 1, destroyed: false },
      { id: 'hs-w1', x: cx - 200, y: 170, w: 96, h: 48, kind: 'wall', hp: 999, destroyed: false },
      { id: 'hs-w2', x: cx - 200, y: ARENA_HEIGHT - 218, w: 96, h: 48, kind: 'wall', hp: 999, destroyed: false },
      { id: 'hs-w3', x: cx + 104, y: 170, w: 96, h: 48, kind: 'wall', hp: 999, destroyed: false },
      { id: 'hs-w4', x: cx + 104, y: ARENA_HEIGHT - 218, w: 96, h: 48, kind: 'wall', hp: 999, destroyed: false },
      { id: 'hs-b1', x: cx - 70, y: cy - 85, w: 140, h: 170, kind: 'bush', hp: 999, destroyed: false },
    ];
  }

  if (mode === 'boss_fight') {
    return [
      // Four steel bunker cover walls around boss arena
      { id: 'bf-w1', x: 340, y: 190, w: 96, h: 50, kind: 'wall', hp: 999, destroyed: false },
      { id: 'bf-w2', x: 340, y: ARENA_HEIGHT - 240, w: 96, h: 50, kind: 'wall', hp: 999, destroyed: false },
      { id: 'bf-w3', x: ARENA_WIDTH - 436, y: 190, w: 96, h: 50, kind: 'wall', hp: 999, destroyed: false },
      { id: 'bf-w4', x: ARENA_WIDTH - 436, y: ARENA_HEIGHT - 240, w: 96, h: 50, kind: 'wall', hp: 999, destroyed: false },
      { id: 'bf-c1', x: cx - 180, y: cy - 36, w: 50, h: 72, kind: 'crate', hp: 1, destroyed: false },
      { id: 'bf-c2', x: cx + 130, y: cy - 36, w: 50, h: 72, kind: 'crate', hp: 1, destroyed: false },
    ];
  }

  // Default: Brawl Ball 3v3
  return [
    { id: 'c-b1', x: 165, y: cy - 120, w: 46, h: 90, kind: 'crate', hp: 1, destroyed: false },
    { id: 'c-b2', x: 165, y: cy + 30, w: 46, h: 90, kind: 'crate', hp: 1, destroyed: false },
    { id: 'c-r1', x: ARENA_WIDTH - 211, y: cy - 120, w: 46, h: 90, kind: 'crate', hp: 1, destroyed: false },
    { id: 'c-r2', x: ARENA_WIDTH - 211, y: cy + 30, w: 46, h: 90, kind: 'crate', hp: 1, destroyed: false },

    { id: 'w-tl', x: cx - 255, y: 155, w: 96, h: 48, kind: 'wall', hp: 999, destroyed: false },
    { id: 'w-bl', x: cx - 255, y: ARENA_HEIGHT - 203, w: 96, h: 48, kind: 'wall', hp: 999, destroyed: false },
    { id: 'w-tr', x: cx + 159, y: 155, w: 96, h: 48, kind: 'wall', hp: 999, destroyed: false },
    { id: 'w-br', x: cx + 159, y: ARENA_HEIGHT - 203, w: 96, h: 48, kind: 'wall', hp: 999, destroyed: false },

    { id: 'b-top', x: cx - 120, y: 46, w: 240, h: 68, kind: 'bush', hp: 999, destroyed: false },
    { id: 'b-bot', x: cx - 120, y: ARENA_HEIGHT - 114, w: 240, h: 68, kind: 'bush', hp: 999, destroyed: false },
    { id: 'b-l1', x: 310, y: cy - 48, w: 66, h: 96, kind: 'bush', hp: 999, destroyed: false },
    { id: 'b-r1', x: ARENA_WIDTH - 376, y: cy - 48, w: 66, h: 96, kind: 'bush', hp: 999, destroyed: false },
  ];
}

function makeActor(params: {
  id: string;
  name: string;
  team: Team;
  isPlayer: boolean;
  isBoss?: boolean;
  brawlerId: BrawlerId;
  archetype?: EnemyArchetype;
  x: number;
  y: number;
  hpOverride?: number;
  speedOverride?: number;
  damageOverride?: number;
  radiusOverride?: number;
}): Actor {
  const spec = BRAWLERS[params.brawlerId];
  const isRed = params.team === 'red';
  const maxHp =
    params.hpOverride ??
    (params.isPlayer ? spec.maxHp : isRed ? Math.round(spec.maxHp * 0.85) : Math.round(spec.maxHp * 0.9));
  const speed = params.speedOverride ?? (params.isPlayer ? spec.speed : Math.round(spec.speed * 0.86));
  const damage = params.damageOverride ?? (params.isPlayer ? spec.damage : Math.round(spec.damage * 0.72));

  return {
    id: params.id,
    name: params.name,
    team: params.team,
    isPlayer: params.isPlayer,
    isBoss: params.isBoss,
    brawlerId: params.brawlerId,
    archetype: params.archetype,
    x: params.x,
    y: params.y,
    vx: 0,
    vy: 0,
    radius: params.radiusOverride ?? (params.brawlerId === 'keeper' ? 26 : 22),
    angle: params.team === 'blue' ? 0 : Math.PI,
    hp: maxHp,
    maxHp,
    ghostHp: maxHp,
    ammo: 3,
    maxAmmo: 3,
    reloadTime: spec.reloadTime,
    superCharge: 0,
    speed,
    damage,
    alive: true,
    respawnTimer: 0,
    koTimer: 0,
    koDirX: 0,
    koDirY: 0,
    hitFlash: 0,
    invulnTimer: 1.5,
    hyperchargeTimer: 0,
    stunTimer: 0,
    dashTimer: 0,
    dashVx: 0,
    dashVy: 0,
    attackCooldown: 0,
    gemsHeld: 0,
    powerCubes: 0,
    bountyStars: 2,
    telegraphTimer: 0,
    telegraphDuration: 0,
    telegraphAngle: 0,
    telegraphKind: 'none',
    stridePhase: 0,
    squashX: 1,
    squashY: 1,
    inBush: false,
    timeSinceCombat: 0,
    regenTickAccum: 0,
  };
}

function spawnPositions(mode: BrawlGameMode): Record<string, { x: number; y: number }> {
  const cy = ARENA_HEIGHT / 2;
  if (mode === 'showdown') {
    return {
      'blue-player': { x: 155, y: cy },
      'sd-bot-1': { x: 480, y: 105 },
      'sd-bot-2': { x: ARENA_WIDTH - 410, y: 105 },
      'sd-bot-3': { x: ARENA_WIDTH - 155, y: cy },
      'sd-bot-4': { x: ARENA_WIDTH - 410, y: ARENA_HEIGHT - 105 },
      'sd-bot-5': { x: 480, y: ARENA_HEIGHT - 105 },
    };
  }
  if (mode === 'boss_fight') {
    return {
      'blue-player': { x: 240, y: cy },
      'blue-ally-1': { x: 220, y: cy - 190 },
      'blue-ally-2': { x: 220, y: cy + 190 },
      'red-boss': { x: ARENA_WIDTH - 260, y: cy },
    };
  }
  return {
    'blue-player': { x: 520, y: cy },
    'blue-ally-1': { x: 350, y: cy - 175 },
    'blue-ally-2': { x: 260, y: cy + 135 },
    'red-chaser': { x: ARENA_WIDTH - 360, y: cy },
    'red-sniper': { x: ARENA_WIDTH - 290, y: cy - 175 },
    'red-charger': { x: ARENA_WIDTH - 290, y: cy + 175 },
  };
}

function createActorsForMode(mode: BrawlGameMode, playerBrawler: BrawlerId, playerName: string): Actor[] {
  const pos = spawnPositions(mode);

  if (mode === 'showdown') {
    return [
      makeActor({
        id: 'blue-player',
        name: playerName || 'STRIKER',
        team: 'blue',
        isPlayer: true,
        brawlerId: playerBrawler,
        x: pos['blue-player'].x,
        y: pos['blue-player'].y,
      }),
      makeActor({
        id: 'sd-bot-1',
        name: 'PYTHAGORAS',
        team: 'red',
        isPlayer: false,
        brawlerId: 'blitz',
        archetype: 'chaser',
        x: pos['sd-bot-1'].x,
        y: pos['sd-bot-1'].y,
      }),
      makeActor({
        id: 'sd-bot-2',
        name: 'EULER',
        team: 'red',
        isPlayer: false,
        brawlerId: 'striker',
        archetype: 'sniper',
        x: pos['sd-bot-2'].x,
        y: pos['sd-bot-2'].y,
      }),
      makeActor({
        id: 'sd-bot-3',
        name: 'GAUSS',
        team: 'red',
        isPlayer: false,
        brawlerId: 'keeper',
        archetype: 'charger',
        x: pos['sd-bot-3'].x,
        y: pos['sd-bot-3'].y,
      }),
      makeActor({
        id: 'sd-bot-4',
        name: 'FERMAT',
        team: 'red',
        isPlayer: false,
        brawlerId: 'blitz',
        archetype: 'chaser',
        x: pos['sd-bot-4'].x,
        y: pos['sd-bot-4'].y,
      }),
      makeActor({
        id: 'sd-bot-5',
        name: 'NOETHER',
        team: 'red',
        isPlayer: false,
        brawlerId: 'striker',
        archetype: 'sniper',
        x: pos['sd-bot-5'].x,
        y: pos['sd-bot-5'].y,
      }),
    ];
  }

  if (mode === 'boss_fight') {
    return [
      makeActor({
        id: 'blue-player',
        name: playerName || 'STRIKER',
        team: 'blue',
        isPlayer: true,
        brawlerId: playerBrawler,
        x: pos['blue-player'].x,
        y: pos['blue-player'].y,
      }),
      makeActor({
        id: 'blue-ally-1',
        name: 'NOVA',
        team: 'blue',
        isPlayer: false,
        brawlerId: playerBrawler === 'blitz' ? 'striker' : 'blitz',
        archetype: 'sniper',
        x: pos['blue-ally-1'].x,
        y: pos['blue-ally-1'].y,
      }),
      makeActor({
        id: 'blue-ally-2',
        name: 'ATLAS',
        team: 'blue',
        isPlayer: false,
        brawlerId: playerBrawler === 'keeper' ? 'striker' : 'keeper',
        archetype: 'charger',
        x: pos['blue-ally-2'].x,
        y: pos['blue-ally-2'].y,
      }),
      makeActor({
        id: 'red-boss',
        name: 'ROBO-KEEPER MK-VIII',
        team: 'red',
        isPlayer: false,
        isBoss: true,
        brawlerId: 'keeper',
        archetype: 'boss',
        x: pos['red-boss'].x,
        y: pos['red-boss'].y,
        hpOverride: BOSS_MAX_HP,
        speedOverride: 165,
        damageOverride: 620,
        radiusOverride: 44,
      }),
    ];
  }

  // Brawl Ball & Gem Grab (3v3)
  return [
    makeActor({
      id: 'blue-player',
      name: playerName || 'STRIKER',
      team: 'blue',
      isPlayer: true,
      brawlerId: playerBrawler,
      x: pos['blue-player'].x,
      y: pos['blue-player'].y,
    }),
    makeActor({
      id: 'blue-ally-1',
      name: 'NOVA',
      team: 'blue',
      isPlayer: false,
      brawlerId: playerBrawler === 'blitz' ? 'striker' : 'blitz',
      archetype: 'sniper',
      x: pos['blue-ally-1'].x,
      y: pos['blue-ally-1'].y,
    }),
    makeActor({
      id: 'blue-ally-2',
      name: 'ATLAS',
      team: 'blue',
      isPlayer: false,
      brawlerId: playerBrawler === 'keeper' ? 'striker' : 'keeper',
      archetype: 'charger',
      x: pos['blue-ally-2'].x,
      y: pos['blue-ally-2'].y,
    }),
    makeActor({
      id: 'red-chaser',
      name: 'ALGEBRA X',
      team: 'red',
      isPlayer: false,
      brawlerId: 'blitz',
      archetype: 'chaser',
      x: pos['red-chaser'].x,
      y: pos['red-chaser'].y,
    }),
    makeActor({
      id: 'red-sniper',
      name: 'VECTOR',
      team: 'red',
      isPlayer: false,
      brawlerId: 'striker',
      archetype: 'sniper',
      x: pos['red-sniper'].x,
      y: pos['red-sniper'].y,
    }),
    makeActor({
      id: 'red-charger',
      name: 'TITAN BOT',
      team: 'red',
      isPlayer: false,
      brawlerId: 'keeper',
      archetype: 'charger',
      x: pos['red-charger'].x,
      y: pos['red-charger'].y,
    }),
  ];
}

export function createBrawlWorld(
  playerBrawler: BrawlerId,
  playerName: string,
  startPhase: 'title' | 'playing' = 'title',
  mode: BrawlGameMode = 'brawl_ball',
  initialMathTimer: number = MATH_FIRST_CHECKPOINT,
  playerNum: number = 19
): BrawlWorld {
  const goalTop = (ARENA_HEIGHT - GOAL_HEIGHT) / 2;
  const goalBottom = goalTop + GOAL_HEIGHT;

  const actors = createActorsForMode(mode, playerBrawler, playerName);

  const projectiles: Projectile[] = Array.from({ length: MAX_PROJECTILES }, () => ({
    active: false,
    team: 'blue',
    ownerId: '',
    x: 0,
    y: 0,
    prevX: 0,
    prevY: 0,
    vx: 0,
    vy: 0,
    radius: 8,
    damage: 0,
    remainingRange: 0,
    isSuper: false,
    breaksCrates: false,
    color: '#38BDF8',
  }));

  const particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 4,
    life: 0,
    maxLife: 0.4,
    color: '#FFFFFF',
    kind: 'spark',
  }));

  const floatingTexts: FloatingText[] = Array.from({ length: MAX_FLOATING_TEXTS }, () => ({
    active: false,
    x: 0,
    y: 0,
    vy: -40,
    text: '',
    color: '#FFFFFF',
    life: 0,
    maxLife: 0.8,
  }));

  const initialPickups: ArenaPickup[] = [];
  if (mode === 'gem_grab') {
    // Seed 1 opening gem beside center mine so action begins immediately
    initialPickups.push({
      id: `gem-init-${pickupSeq++}`,
      kind: 'gem',
      x: ARENA_WIDTH / 2,
      y: ARENA_HEIGHT / 2,
      vx: 0,
      vy: 0,
      radius: 14,
      pulse: 0,
      active: true,
    });
  } else if (mode === 'bounty') {
    // Center Golden Tiebreaker Star (+2 Stars)
    initialPickups.push({
      id: `bstar-init-${pickupSeq++}`,
      kind: 'bounty_star',
      x: ARENA_WIDTH / 2,
      y: ARENA_HEIGHT / 2,
      vx: 0,
      vy: 0,
      radius: 18,
      pulse: 0,
      active: true,
    });
  }

  return {
    mode,
    playerNum,
    width: ARENA_WIDTH,
    height: ARENA_HEIGHT,
    goalTop,
    goalBottom,
    goalDepth: GOAL_DEPTH,
    phase: startPhase,
    blueScore: 0,
    redScore: 0,
    goalsToWin: GOALS_TO_WIN,
    matchTime: mode === 'boss_fight' ? 180 : mode === 'bounty' ? 90 : MATCH_DURATION,
    overtimeTimer: OVERTIME_MAX_DURATION,
    elapsedTime: 0,
    overtime: false,
    goalFreezeTimer: 0,
    goalBannerText: null,
    hitstopTimer: 0,
    shakeTrauma: 0,
    actors,
    ball: {
      x: ARENA_WIDTH / 2,
      y: ARENA_HEIGHT / 2,
      vx: 0,
      vy: 0,
      radius: 15,
      ownerId: null,
      pickupCooldown: 0,
      isSuperShot: false,
      spinAngle: 0,
      lastTouchTeam: null,
    },
    obstacles: createObstacles(mode),
    pickups: initialPickups,
    projectiles,
    particles,
    particleCursor: 0,
    floatingTexts,
    starDrop: {
      active: false,
      x: ARENA_WIDTH / 2,
      y: 230,
      radius: 22,
      pulse: 0,
      spawnTimer: 5,
    },
    gemSpawnTimer: 3.2,
    gemCountdownTeam: null,
    gemCountdownTimer: 0,
    gemVault5Triggered: false,
    gemVault10Triggered: false,
    bountySurge6Triggered: false,
    bountySurge14Triggered: false,
    showdownFinal3Triggered: false,
    heistShield65Triggered: false,
    heistShield30Triggered: false,
    stormInset: 0,
    showdownRank: 6,
    blueSafeHp: HEIST_SAFE_MAX_HP,
    redSafeHp: HEIST_SAFE_MAX_HP,
    safeMaxHp: HEIST_SAFE_MAX_HP,
    bossShield70Triggered: false,
    bossShield35Triggered: false,
    bossPhase: 1,
    winner: null,
    playerKos: 0,
    playerDamageDealt: 0,
    mathSolvedInMatch: 0,
    mathCheckpointTimer: clamp(initialMathTimer, 2, MATH_CHECKPOINT_INTERVAL),
    clutchSavesLeft: 2,
    attackTokens: 3,
    pendingSounds: [],
    pendingMathTrigger: null,
  };
}

export function createEmptyInput(): InputState {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    moveAxisX: 0,
    moveAxisY: 0,
    mouseWorldX: ARENA_WIDTH * 0.65,
    mouseWorldY: ARENA_HEIGHT / 2,
    usePointerAim: true,
    aimStickActive: false,
    aimStickAngle: 0,
    aimStickIsSuper: false,
    aimStickCanceled: false,
    fireJustPressed: false,
    superJustPressed: false,
    autoFireJustPressed: false,
    autoSuperJustPressed: false,
    fireBufferTimer: 0,
    superBufferTimer: 0,
    autoFireBufferTimer: 0,
    autoSuperBufferTimer: 0,
  };
}

export function findAutoAimTarget(
  world: BrawlWorld,
  actor: Actor
): { x: number; y: number; kind: 'goal' | 'enemy' | 'safe' | 'crate' } | null {
  // 1. In Brawl Ball, if carrying the soccer ball, auto-aim directly at the opponent's goal!
  if (world.mode === 'brawl_ball' && world.ball.ownerId === actor.id) {
    const targetGoalX = actor.team === 'blue' ? world.width - 12 : 12;
    const goalCy = (world.goalTop + world.goalBottom) / 2;
    // Slight aim offset away from closest defender blocking the line
    let targetGoalY = goalCy;
    const goalie = world.actors.find(
      (a) =>
        a.alive &&
        areOpponents(world, actor, a) &&
        Math.abs(a.x - targetGoalX) < 260 &&
        Math.abs(a.y - goalCy) < 110
    );
    if (goalie) {
      targetGoalY = goalie.y >= goalCy ? world.goalTop + 44 : world.goalBottom - 44;
    }
    return { x: targetGoalX, y: targetGoalY, kind: 'goal' };
  }

  // 2. Nearest visible opponent within generous Brawl Stars auto-aim range
  const spec = BRAWLERS[actor.brawlerId];
  const maxAimRange = Math.max(spec.range + 180, 520);
  let bestEnemy: Actor | null = null;
  let bestD2 = maxAimRange * maxAimRange;
  for (const other of world.actors) {
    if (!other.alive || !areOpponents(world, actor, other)) continue;
    // Don't lock onto hidden enemies deep in bushes
    if (other.inBush && !other.isBoss && distSq(actor.x, actor.y, other.x, other.y) > 165 * 165) {
      continue;
    }
    const d2 = distSq(actor.x, actor.y, other.x, other.y);
    if (d2 < bestD2) {
      bestD2 = d2;
      bestEnemy = other;
    }
  }
  if (bestEnemy) {
    // Mild lead prediction for moving targets
    const leadT = Math.min(0.18, Math.sqrt(bestD2) / Math.max(400, spec.projectileSpeed) * 0.45);
    return {
      x: clamp(bestEnemy.x + bestEnemy.vx * leadT, 24, world.width - 24),
      y: clamp(bestEnemy.y + bestEnemy.vy * leadT, 24, world.height - 24),
      kind: 'enemy',
    };
  }

  // 3. In Heist, lock onto enemy Armored Trophy Safe if within reach
  if (world.mode === 'heist') {
    const safeX = actor.team === 'blue' ? RED_SAFE_X : BLUE_SAFE_X;
    const safeY = world.height / 2;
    if (distSq(actor.x, actor.y, safeX, safeY) <= 560 * 560) {
      return { x: safeX, y: safeY, kind: 'safe' };
    }
  }

  // 4. In Showdown, lock onto nearest Power-Cube crate
  if (world.mode === 'showdown') {
    let bestCrate: { x: number; y: number } | null = null;
    let bestCrateD2 = 460 * 460;
    for (const obs of world.obstacles) {
      if (obs.destroyed || obs.kind !== 'crate') continue;
      const cx = obs.x + obs.w / 2;
      const cy = obs.y + obs.h / 2;
      const d2 = distSq(actor.x, actor.y, cx, cy);
      if (d2 < bestCrateD2) {
        bestCrateD2 = d2;
        bestCrate = { x: cx, y: cy };
      }
    }
    if (bestCrate) {
      return { x: bestCrate.x, y: bestCrate.y, kind: 'crate' };
    }
  }

  return null;
}

export function computeAutoAimAngle(world: BrawlWorld, actor: Actor): number {
  const target = findAutoAimTarget(world, actor);
  if (target) {
    return Math.atan2(target.y - actor.y, target.x - actor.x);
  }
  return actor.angle;
}

function pushSound(world: BrawlWorld, event: SoundEvent): void {
  if (world.phase === 'playing') {
    world.pendingSounds.push(event);
  }
}

export function spawnParticles(
  world: BrawlWorld,
  x: number,
  y: number,
  count: number,
  color: string,
  speedMin: number,
  speedMax: number,
  size: number,
  kind: Particle['kind'] = 'spark'
): void {
  for (let i = 0; i < count; i++) {
    const p = world.particles[world.particleCursor];
    world.particleCursor = (world.particleCursor + 1) % MAX_PARTICLES;
    const ang = Math.random() * Math.PI * 2;
    const spd = speedMin + Math.random() * (speedMax - speedMin);
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(ang) * spd;
    p.vy = Math.sin(ang) * spd;
    p.size = size * (0.7 + Math.random() * 0.6);
    p.maxLife = kind === 'confetti' ? 0.9 + Math.random() * 0.5 : 0.28 + Math.random() * 0.25;
    p.life = p.maxLife;
    p.color = color;
    p.kind = kind;
  }
}

function spawnRingEffect(world: BrawlWorld, x: number, y: number, color: string, maxRadius: number): void {
  const p = world.particles[world.particleCursor];
  world.particleCursor = (world.particleCursor + 1) % MAX_PARTICLES;
  p.active = true;
  p.x = x;
  p.y = y;
  p.vx = 0;
  p.vy = 0;
  p.size = maxRadius;
  p.maxLife = 0.34;
  p.life = 0.34;
  p.color = color;
  p.kind = 'ring';
}

function spawnFloatingText(world: BrawlWorld, x: number, y: number, text: string, color: string): void {
  const slot = world.floatingTexts.find((ft) => !ft.active) ?? world.floatingTexts[0];
  slot.active = true;
  slot.x = x;
  slot.y = y;
  slot.vy = -48;
  slot.text = text;
  slot.color = color;
  slot.maxLife = 0.85;
  slot.life = slot.maxLife;
}

function spawnPickup(world: BrawlWorld, kind: 'gem' | 'cube' | 'bounty_star', x: number, y: number, speed = 130): void {
  const ang = Math.random() * Math.PI * 2;
  world.pickups.push({
    id: `${kind}-${pickupSeq++}`,
    kind,
    x,
    y,
    vx: Math.cos(ang) * speed,
    vy: Math.sin(ang) * speed,
    radius: kind === 'bounty_star' ? 18 : kind === 'gem' ? 14 : 15,
    pulse: 0,
    active: true,
  });
}

function spawnProjectile(
  world: BrawlWorld,
  owner: Actor,
  angle: number,
  speed: number,
  damage: number,
  range: number,
  radius: number,
  isSuper: boolean,
  breaksCrates: boolean,
  color: string
): void {
  const slot = world.projectiles.find((p) => !p.active);
  if (!slot) return;
  slot.active = true;
  slot.team = owner.team;
  slot.ownerId = owner.id;
  const sx = owner.x + Math.cos(angle) * (owner.radius + 10);
  const sy = owner.y + Math.sin(angle) * (owner.radius + 10);
  slot.x = sx;
  slot.y = sy;
  slot.prevX = sx;
  slot.prevY = sy;
  slot.vx = Math.cos(angle) * speed;
  slot.vy = Math.sin(angle) * speed;
  slot.radius = radius;
  slot.damage = damage;
  slot.remainingRange = range;
  slot.isSuper = isSuper;
  slot.breaksCrates = breaksCrates;
  slot.color = color;
}

function circleRectPushOut(
  cx: number,
  cy: number,
  r: number,
  rect: ArenaObstacle
): { hit: boolean; x: number; y: number; nx: number; ny: number } {
  const closestX = clamp(cx, rect.x, rect.x + rect.w);
  const closestY = clamp(cy, rect.y, rect.y + rect.h);
  const dx = cx - closestX;
  const dy = cy - closestY;
  const d2 = dx * dx + dy * dy;
  if (d2 >= r * r) {
    return { hit: false, x: cx, y: cy, nx: 0, ny: 0 };
  }
  const d = Math.sqrt(d2);
  if (d > 0.0001) {
    const nx = dx / d;
    const ny = dy / d;
    return { hit: true, x: closestX + nx * r, y: closestY + ny * r, nx, ny };
  }
  const leftDist = Math.abs(cx - rect.x);
  const rightDist = Math.abs(rect.x + rect.w - cx);
  const topDist = Math.abs(cy - rect.y);
  const botDist = Math.abs(rect.y + rect.h - cy);
  const minDist = Math.min(leftDist, rightDist, topDist, botDist);
  if (minDist === leftDist) return { hit: true, x: rect.x - r, y: cy, nx: -1, ny: 0 };
  if (minDist === rightDist) return { hit: true, x: rect.x + rect.w + r, y: cy, nx: 1, ny: 0 };
  if (minDist === topDist) return { hit: true, x: cx, y: rect.y - r, nx: 0, ny: -1 };
  return { hit: true, x: cx, y: rect.y + rect.h + r, nx: 0, ny: 1 };
}

function applyCubeBoost(actor: Actor, count: number): void {
  actor.powerCubes += count;
  const hpGain = count * 350;
  actor.maxHp += hpGain;
  actor.hp = Math.min(actor.maxHp, actor.hp + hpGain);
  actor.ghostHp = actor.hp;
}

function getEffectiveDamage(actor: Actor): number {
  const hyperMult = actor.hyperchargeTimer > 0 ? 1.25 : 1;
  const cubeMult = 1 + actor.powerCubes * 0.14;
  return Math.round(actor.damage * hyperMult * cubeMult);
}

export function firePrimary(world: BrawlWorld, actor: Actor, angle: number): boolean {
  if (!actor.alive || actor.stunTimer > 0 || actor.ammo < 1 || actor.attackCooldown > 0) return false;
  actor.timeSinceCombat = 0;
  actor.angle = angle;

  // In Brawl Ball: if actor holds the soccer ball -> KICK / PASS!
  if (world.mode === 'brawl_ball' && world.ball.ownerId === actor.id) {
    actor.ammo = Math.max(0, actor.ammo - 1);
    actor.attackCooldown = 0.24;
    actor.squashX = 1.24;
    actor.squashY = 0.8;
    const kickSpeed = actor.hyperchargeTimer > 0 ? 920 : 790;
    world.ball.ownerId = null;
    world.ball.pickupCooldown = 0.26;
    world.ball.isSuperShot = false;
    world.ball.x = actor.x + Math.cos(angle) * (actor.radius + world.ball.radius + 4);
    world.ball.y = actor.y + Math.sin(angle) * (actor.radius + world.ball.radius + 4);
    world.ball.vx = Math.cos(angle) * kickSpeed;
    world.ball.vy = Math.sin(angle) * kickSpeed;
    world.ball.lastTouchTeam = actor.team;
    spawnParticles(world, world.ball.x, world.ball.y, 7, '#F8FAFC', 80, 220, 4, 'dust');
    pushSound(world, { type: 'kick' });
    return true;
  }

  // Otherwise fire brawler primary attack
  const spec = BRAWLERS[actor.brawlerId];
  actor.ammo = Math.max(0, actor.ammo - 1);
  actor.attackCooldown = 0.26;
  actor.squashX = 0.84;
  actor.squashY = 1.18;

  const dmg = getEffectiveDamage(actor);
  const count = spec.projectileCount;
  const color = actor.isPlayer ? spec.accentColor : actor.team === 'blue' ? spec.accentColor : '#FB7185';
  for (let i = 0; i < count; i++) {
    const offset = count === 1 ? 0 : (i / (count - 1) - 0.5) * spec.spreadAngle;
    spawnProjectile(
      world,
      actor,
      angle + offset,
      spec.projectileSpeed,
      dmg,
      spec.range,
      actor.brawlerId === 'keeper' ? 11 : 7,
      false,
      false,
      color
    );
  }
  spawnParticles(
    world,
    actor.x + Math.cos(angle) * (actor.radius + 8),
    actor.y + Math.sin(angle) * (actor.radius + 8),
    4,
    color,
    60,
    170,
    3.5
  );
  pushSound(world, { type: 'shoot' });
  return true;
}

export function fireSuper(world: BrawlWorld, actor: Actor, angle: number): boolean {
  if (!actor.alive || actor.stunTimer > 0 || actor.superCharge < 100) return false;
  actor.timeSinceCombat = 0;
  actor.angle = angle;
  actor.superCharge = 0;
  actor.attackCooldown = 0.3;
  actor.squashX = 1.3;
  actor.squashY = 0.74;
  world.shakeTrauma = Math.min(1, world.shakeTrauma + 0.45);
  world.hitstopTimer = Math.max(world.hitstopTimer, 0.045);
  spawnRingEffect(world, actor.x, actor.y, '#FACC15', actor.brawlerId === 'keeper' ? 175 : 74);

  // In Brawl Ball: if holding the soccer ball -> GOLDEN SUPER SHOT
  if (world.mode === 'brawl_ball' && world.ball.ownerId === actor.id) {
    const superKickSpeed = 1220;
    world.ball.ownerId = null;
    world.ball.pickupCooldown = 0.3;
    world.ball.isSuperShot = true;
    world.ball.x = actor.x + Math.cos(angle) * (actor.radius + world.ball.radius + 6);
    world.ball.y = actor.y + Math.sin(angle) * (actor.radius + world.ball.radius + 6);
    world.ball.vx = Math.cos(angle) * superKickSpeed;
    world.ball.vy = Math.sin(angle) * superKickSpeed;
    world.ball.lastTouchTeam = actor.team;
    spawnParticles(world, world.ball.x, world.ball.y, 18, '#FBBF24', 120, 380, 5.5);
    spawnFloatingText(world, actor.x, actor.y - 34, 'SUPER SHOT!', '#FDE047');
    pushSound(world, { type: 'super' });
    return true;
  }

  const cubeMult = 1 + actor.powerCubes * 0.14;

  if (actor.brawlerId === 'blitz') {
    actor.dashTimer = 0.28;
    actor.dashVx = Math.cos(angle) * 860;
    actor.dashVy = Math.sin(angle) * 860;
    actor.invulnTimer = Math.max(actor.invulnTimer, 0.35);
    spawnParticles(world, actor.x, actor.y, 16, '#34D399', 100, 320, 5);
    spawnFloatingText(world, actor.x, actor.y - 34, 'TURBO DASH!', '#6EE7B7');
  } else if (actor.brawlerId === 'keeper') {
    const stompRadius = 175;
    spawnParticles(world, actor.x, actor.y, 24, '#F59E0B', 140, 420, 6);
    spawnFloatingText(world, actor.x, actor.y - 34, 'SHOCKWAVE!', '#FCD34D');
    for (const obs of world.obstacles) {
      if (obs.kind === 'crate' && !obs.destroyed) {
        const ocx = obs.x + obs.w / 2;
        const ocy = obs.y + obs.h / 2;
        if (distSq(actor.x, actor.y, ocx, ocy) <= (stompRadius + 40) ** 2) {
          destroyCrate(world, obs);
        }
      }
    }
    for (const target of world.actors) {
      if (areOpponents(world, actor, target) && target.alive) {
        const d2 = distSq(actor.x, actor.y, target.x, target.y);
        if (d2 <= stompRadius * stompRadius) {
          const ang = Math.atan2(target.y - actor.y, target.x - actor.x);
          applyDamage(
            world,
            actor,
            target,
            Math.round(1400 * cubeMult),
            Math.cos(ang) * 440,
            Math.sin(ang) * 440
          );
        }
      }
    }
  } else {
    for (let i = -1; i <= 1; i++) {
      spawnProjectile(
        world,
        actor,
        angle + i * 0.16,
        920,
        Math.round(1080 * cubeMult),
        560,
        13,
        true,
        true,
        '#FBBF24'
      );
    }
    spawnParticles(world, actor.x, actor.y, 16, '#FBBF24', 110, 340, 5.5);
    spawnFloatingText(world, actor.x, actor.y - 34, 'MEGA VOLLEY!', '#FDE047');
  }

  pushSound(world, { type: 'super' });
  return true;
}

function destroyCrate(world: BrawlWorld, obs: ArenaObstacle): void {
  if (obs.destroyed) return;
  obs.destroyed = true;
  const cx = obs.x + obs.w / 2;
  const cy = obs.y + obs.h / 2;
  spawnParticles(world, cx, cy, 14, '#D97706', 90, 260, 5);
  spawnRingEffect(world, cx, cy, '#F59E0B', 56);
  pushSound(world, { type: 'crate' });
  if (world.mode === 'showdown') {
    spawnPickup(world, 'cube', cx, cy, 90);
  }
}

function spawnBossDrones(world: BrawlWorld, boss: Actor): void {
  const existing = world.actors.filter((a) => a.id.startsWith('red-drone-')).length;
  for (let i = 0; i < 2; i++) {
    const id = `red-drone-${existing + i + 1}`;
    world.actors.push(
      makeActor({
        id,
        name: 'MINI-BOT',
        team: 'red',
        isPlayer: false,
        brawlerId: 'blitz',
        archetype: 'chaser',
        x: clamp(boss.x + (i === 0 ? -70 : 70), 80, world.width - 80),
        y: clamp(boss.y + (i === 0 ? -90 : 90), 80, world.height - 80),
        hpOverride: 1900,
        speedOverride: 250,
        damageOverride: 300,
        radiusOverride: 18,
      })
    );
  }
}

function applyDamage(
  world: BrawlWorld,
  attacker: Actor | null,
  target: Actor,
  amount: number,
  knockVx: number,
  knockVy: number
): void {
  if (!target.alive || target.invulnTimer > 0) return;

  target.hp = Math.max(0, target.hp - amount);
  target.hitFlash = 0.08;
  target.timeSinceCombat = 0;
  target.regenTickAccum = 0;
  if (attacker) attacker.timeSinceCombat = 0;
  const knockScale = target.isBoss ? 0.15 : 1;
  target.vx += knockVx * knockScale;
  target.vy += knockVy * knockScale;

  if (attacker && attacker.isPlayer) {
    world.playerDamageDealt += amount;
  }
  if (attacker) {
    const cap = attacker.isPlayer ? PASSIVE_SUPER_CAP : 100;
    if (attacker.superCharge < cap) {
      attacker.superCharge = Math.min(cap, attacker.superCharge + 24);
    }
  }

  spawnFloatingText(world, target.x, target.y - (target.radius + 8), `-${amount}`, '#FCA5A5');
  spawnParticles(world, target.x, target.y, 8, target.team === 'red' ? '#FB7185' : '#38BDF8', 70, 220, 4);

  // Boss Fight Phase Shield triggers (70% & 35% HP -> AMC 8 Orbital Strike!)
  if (world.mode === 'boss_fight' && target.isBoss && world.phase === 'playing') {
    const hpRatio = target.hp / target.maxHp;
    if (!world.bossShield70Triggered && hpRatio <= 0.7 && target.hp > 0) {
      world.bossShield70Triggered = true;
      world.bossPhase = 2;
      spawnBossDrones(world, target);
      world.pendingMathTrigger = 'boss_shield';
      pushSound(world, { type: 'whistle' });
    } else if (!world.bossShield35Triggered && hpRatio <= 0.35 && target.hp > 0) {
      world.bossShield35Triggered = true;
      world.bossPhase = 3;
      target.speed = 215;
      spawnBossDrones(world, target);
      world.pendingMathTrigger = 'boss_shield';
      pushSound(world, { type: 'whistle' });
    }
  }

  if (target.hp <= 0) {
    target.alive = false;
    target.respawnTimer = world.mode === 'showdown' ? 9999 : world.mode === 'boss_fight' ? 6.5 : 4.0;
    target.koTimer = 0.45;
    const len = Math.hypot(knockVx, knockVy) || 1;
    target.koDirX = knockVx / len;
    target.koDirY = knockVy / len;
    target.telegraphTimer = 0;
    target.telegraphKind = 'none';

    // Mode-specific KO drops
    if (world.mode === 'brawl_ball' && world.ball.ownerId === target.id) {
      world.ball.ownerId = null;
      world.ball.pickupCooldown = 0.25;
      world.ball.vx = target.koDirX * 220;
      world.ball.vy = target.koDirY * 220;
    }

    if (world.mode === 'gem_grab' && target.gemsHeld > 0) {
      const dropCount = target.gemsHeld;
      target.gemsHeld = 0;
      for (let i = 0; i < dropCount; i++) {
        spawnPickup(world, 'gem', target.x, target.y, 120 + Math.random() * 90);
      }
    }

    if (world.mode === 'bounty') {
      const bountyValue = Math.max(2, target.bountyStars);
      const scoringTeam: Team = attacker ? attacker.team : target.team === 'blue' ? 'red' : 'blue';
      if (scoringTeam === 'blue') {
        world.blueScore += bountyValue;
      } else {
        world.redScore += bountyValue;
      }
      if (attacker) {
        attacker.bountyStars = Math.min(7, attacker.bountyStars + 1);
      }
      target.bountyStars = 2;
      spawnFloatingText(
        world,
        target.x,
        target.y - 60,
        `+${bountyValue}★ BOUNTY!`,
        scoringTeam === 'blue' ? '#38BDF8' : '#FDA4AF'
      );
      if (world.blueScore >= BOUNTY_STARS_TO_WIN || world.redScore >= BOUNTY_STARS_TO_WIN) {
        world.winner = world.blueScore >= world.redScore ? 'blue' : 'red';
        world.goalBannerText =
          world.winner === 'blue' ? 'STAR BOUNTY VICTORY!' : 'RIVAL TEAM HIT 20★!';
        world.goalFreezeTimer = 0.7;
      } else if (world.phase === 'playing' && !world.pendingMathTrigger) {
        if (!world.bountySurge6Triggered && world.blueScore >= 6) {
          world.bountySurge6Triggered = true;
          world.pendingMathTrigger = 'bounty_star';
          pushSound(world, { type: 'whistle' });
        } else if (!world.bountySurge14Triggered && world.blueScore >= 14) {
          world.bountySurge14Triggered = true;
          world.pendingMathTrigger = 'bounty_star';
          pushSound(world, { type: 'whistle' });
        }
      }
    }

    if (world.mode === 'showdown') {
      const cubeDrops = 1 + Math.floor(target.powerCubes / 2);
      target.powerCubes = 0;
      for (let i = 0; i < cubeDrops; i++) {
        spawnPickup(world, 'cube', target.x, target.y, 110 + Math.random() * 80);
      }
      const aliveList = world.actors.filter((a) => a.alive);
      if (target.isPlayer) {
        world.showdownRank = aliveList.length + 1;
        world.winner = 'red';
        world.goalBannerText = `ELIMINATED · RANK #${world.showdownRank}`;
        world.goalFreezeTimer = 0.7;
      } else if (aliveList.length === 1 && aliveList[0].isPlayer) {
        world.showdownRank = 1;
        world.winner = 'blue';
        world.goalBannerText = 'GOLDEN BOOT VICTORY #1!';
        world.goalFreezeTimer = 0.7;
      } else if (
        world.phase === 'playing' &&
        !world.pendingMathTrigger &&
        !world.showdownFinal3Triggered &&
        aliveList.length <= 3 &&
        aliveList.some((a) => a.isPlayer)
      ) {
        world.showdownFinal3Triggered = true;
        world.pendingMathTrigger = 'showdown_crate';
        pushSound(world, { type: 'whistle' });
      }
    }

    if (world.mode === 'boss_fight') {
      if (target.isBoss) {
        world.winner = 'blue';
        world.goalBannerText = 'ROBO-KEEPER DEFEATED!';
        world.goalFreezeTimer = 0.75;
      } else if (target.team === 'blue') {
        const blueAlive = world.actors.some((a) => a.team === 'blue' && a.alive);
        if (!blueAlive) {
          world.winner = 'red';
          world.goalBannerText = 'SQUAD WIPED OUT!';
          world.goalFreezeTimer = 0.75;
        }
      }
    }

    if (attacker && attacker.isPlayer) {
      world.playerKos += 1;
      if (attacker.superCharge < PASSIVE_SUPER_CAP) {
        attacker.superCharge = Math.min(PASSIVE_SUPER_CAP, attacker.superCharge + 20);
      }
    }

    world.hitstopTimer = Math.max(world.hitstopTimer, 0.055);
    world.shakeTrauma = Math.min(1, world.shakeTrauma + 0.5);
    spawnParticles(world, target.x, target.y, 20, '#FBBF24', 110, 360, 5.5);
    spawnRingEffect(world, target.x, target.y, target.team === 'red' ? '#FB7185' : '#38BDF8', 78);
    spawnFloatingText(world, target.x, target.y - 42, 'K.O.!', '#FDE047');
    pushSound(world, { type: 'ko' });
  } else {
    pushSound(world, { type: 'hit' });
  }
}

export function applyAmcPowerUp(
  world: BrawlWorld,
  outcome: 'correct' | 'comeback' | 'miss',
  reason: MathTriggerReason = 'star_drop'
): void {
  // Completing any AMC 8 challenge resets the recurring mandatory checkpoint clock
  world.mathCheckpointTimer = MATH_CHECKPOINT_INTERVAL;

  const player = world.actors.find((a) => a.isPlayer);
  if (!player) return;

  if (reason === 'goal_shot') {
    if (outcome === 'correct' || outcome === 'comeback') {
      world.mathSolvedInMatch += 1;
      player.superCharge = 100;
      player.hp = player.maxHp;
      player.ghostHp = player.maxHp;
      player.ammo = player.maxAmmo;
      player.hyperchargeTimer = outcome === 'correct' ? 7.0 : 4.0;
      scoreGoal(world, 'blue');
      world.goalBannerText = outcome === 'correct' ? 'AMC 8 GOLAZO!!' : 'REBOUND GOAL!!';
    } else {
      world.ball.ownerId = null;
      world.ball.x = world.width - 235;
      world.ball.y = world.height / 2;
      world.ball.vx = -520;
      world.ball.vy = (Math.random() - 0.5) * 200;
      world.ball.pickupCooldown = 0.28;
      world.ball.isSuperShot = false;
      player.invulnTimer = Math.max(player.invulnTimer, 1.2);
      spawnParticles(world, world.width - 50, world.height / 2, 16, '#FB7185', 100, 280, 5);
      spawnFloatingText(world, world.width - 140, world.height / 2 - 40, 'KEEPER SAVE!', '#FDA4AF');
      pushSound(world, { type: 'miss' });
    }
    return;
  }

  if (reason === 'clutch_save') {
    if (outcome === 'correct' || outcome === 'comeback') {
      world.mathSolvedInMatch += 1;
      world.ball.ownerId = null;
      world.ball.x = 240;
      world.ball.y = world.height / 2;
      world.ball.vx = 580;
      world.ball.vy = (Math.random() - 0.5) * 160;
      world.ball.pickupCooldown = 0.24;
      world.ball.isSuperShot = true;
      player.superCharge = 100;
      player.hp = player.maxHp;
      player.ghostHp = player.maxHp;
      player.ammo = player.maxAmmo;
      player.hyperchargeTimer = 6.0;
      player.invulnTimer = Math.max(player.invulnTimer, 1.8);
      spawnParticles(world, 60, world.height / 2, 22, '#38BDF8', 120, 340, 5.5, 'confetti');
      spawnFloatingText(world, 180, world.height / 2 - 42, 'CLUTCH AMC 8 SAVE!', '#7DD3FC');
      pushSound(world, { type: 'super' });
    } else {
      scoreGoal(world, 'red');
    }
    return;
  }

  if (reason === 'gem_vault') {
    if (outcome === 'correct' || outcome === 'comeback') {
      const gemGain = outcome === 'correct' ? 3 : 2;
      world.mathSolvedInMatch += 1;
      player.gemsHeld += gemGain;
      const blueAfter = getTeamGems(world, 'blue');
      if (blueAfter >= 5) world.gemVault5Triggered = true;
      if (blueAfter >= GEMS_TO_WIN) world.gemVault10Triggered = true;
      player.superCharge = 100;
      player.hp = player.maxHp;
      player.ghostHp = player.maxHp;
      player.ammo = player.maxAmmo;
      player.hyperchargeTimer = 7.0;
      player.invulnTimer = Math.max(player.invulnTimer, 1.8);
      spawnParticles(world, player.x, player.y, 26, '#C084FC', 120, 360, 6, 'confetti');
      spawnFloatingText(world, player.x, player.y - 44, `+${gemGain} STAR GEMS!`, '#E9D5FF');
    } else {
      player.invulnTimer = Math.max(player.invulnTimer, 1.2);
    }
    return;
  }

  if (reason === 'showdown_crate') {
    if (outcome === 'correct' || outcome === 'comeback') {
      const cubeGain = outcome === 'correct' ? 3 : 2;
      world.mathSolvedInMatch += 1;
      applyCubeBoost(player, cubeGain);
      player.superCharge = 100;
      player.hp = player.maxHp;
      player.ghostHp = player.maxHp;
      player.ammo = player.maxAmmo;
      player.hyperchargeTimer = 7.5;
      player.invulnTimer = Math.max(player.invulnTimer, 2.0);
      spawnParticles(world, player.x, player.y, 26, '#4ADE80', 120, 360, 6, 'confetti');
      spawnFloatingText(world, player.x, player.y - 44, `+${cubeGain} POWER CUBES!`, '#86EFAC');
    } else {
      player.invulnTimer = Math.max(player.invulnTimer, 1.2);
    }
    return;
  }

  if (reason === 'bounty_star') {
    if (outcome === 'correct' || outcome === 'comeback') {
      const starGain = outcome === 'correct' ? 3 : 2;
      world.mathSolvedInMatch += 1;
      world.blueScore += starGain;
      player.bountyStars = Math.min(7, player.bountyStars + 1);
      player.superCharge = 100;
      player.hp = player.maxHp;
      player.ghostHp = player.maxHp;
      player.ammo = player.maxAmmo;
      player.hyperchargeTimer = 7.0;
      player.invulnTimer = Math.max(player.invulnTimer, 2.0);
      spawnParticles(world, player.x, player.y, 26, '#38BDF8', 120, 360, 6, 'confetti');
      spawnFloatingText(world, player.x, player.y - 44, `+${starGain}★ BOUNTY SURGE!`, '#7DD3FC');
      if (world.blueScore >= BOUNTY_STARS_TO_WIN) {
        world.winner = 'blue';
        world.goalBannerText = 'STAR BOUNTY VICTORY!';
        world.goalFreezeTimer = 0.7;
      }
    } else {
      player.invulnTimer = Math.max(player.invulnTimer, 1.2);
    }
    return;
  }

  if (reason === 'heist_barrage') {
    if (outcome === 'correct' || outcome === 'comeback') {
      const barrageDmg = outcome === 'correct' ? 4500 : 2800;
      const healSafe = outcome === 'correct' ? 2000 : 1000;
      world.mathSolvedInMatch += 1;
      world.redSafeHp = Math.max(0, world.redSafeHp - barrageDmg);
      world.blueSafeHp = Math.min(world.safeMaxHp, world.blueSafeHp + healSafe);
      world.playerDamageDealt += barrageDmg;
      player.superCharge = 100;
      player.hp = player.maxHp;
      player.ghostHp = player.maxHp;
      player.ammo = player.maxAmmo;
      player.hyperchargeTimer = 7.0;
      player.invulnTimer = Math.max(player.invulnTimer, 1.8);
      world.shakeTrauma = Math.min(1, world.shakeTrauma + 0.65);
      spawnParticles(world, RED_SAFE_X, world.height / 2, 34, '#FB923C', 140, 420, 6.5, 'confetti');
      spawnFloatingText(world, RED_SAFE_X, world.height / 2 - 58, `SAFE BARRAGE -${barrageDmg}!`, '#FDBA74');
      if (world.redSafeHp <= 0) {
        world.winner = 'blue';
        world.goalBannerText = 'ENEMY SAFE CRACKED!';
        world.goalFreezeTimer = 0.75;
      }
    } else {
      player.invulnTimer = Math.max(player.invulnTimer, 1.2);
    }
    return;
  }

  if (reason === 'boss_shield') {
    const boss = world.actors.find((a) => a.isBoss && a.alive);
    if (outcome === 'correct' || outcome === 'comeback') {
      const crit = outcome === 'correct' ? 3200 : 2000;
      world.mathSolvedInMatch += 1;
      for (const ally of world.actors) {
        if (ally.team === 'blue' && ally.alive) {
          ally.hp = ally.maxHp;
          ally.ghostHp = ally.maxHp;
          ally.invulnTimer = Math.max(ally.invulnTimer, 1.8);
        }
      }
      player.superCharge = 100;
      player.ammo = player.maxAmmo;
      player.hyperchargeTimer = 7.0;
      if (boss) {
        boss.stunTimer = outcome === 'correct' ? 2.5 : 1.8;
        applyDamage(world, player, boss, crit, 0, 0);
        spawnParticles(world, boss.x, boss.y, 34, '#FACC15', 140, 420, 6.5, 'confetti');
        spawnFloatingText(world, boss.x, boss.y - 62, `ORBITAL STRIKE -${crit}!`, '#FDE047');
      }
    } else {
      player.invulnTimer = Math.max(player.invulnTimer, 1.5);
    }
    return;
  }

  // Star Drop or Manual [Q] Super Unlock (adapts bonus to active mode!)
  if (outcome === 'correct') {
    world.mathSolvedInMatch += 1;
    player.superCharge = 100;
    player.hp = player.maxHp;
    player.ghostHp = player.maxHp;
    player.ammo = player.maxAmmo;
    player.hyperchargeTimer = 8.0;
    player.invulnTimer = Math.max(player.invulnTimer, 1.5);
    if (world.mode === 'gem_grab') {
      player.gemsHeld += 2;
      spawnFloatingText(world, player.x, player.y - 44, '+2 GEMS & SUPER!', '#E9D5FF');
    } else if (world.mode === 'bounty') {
      world.blueScore += 2;
      spawnFloatingText(world, player.x, player.y - 44, '+2★ & SUPER!', '#7DD3FC');
      if (world.blueScore >= BOUNTY_STARS_TO_WIN) {
        world.winner = 'blue';
        world.goalBannerText = 'STAR BOUNTY VICTORY!';
        world.goalFreezeTimer = 0.7;
      }
    } else if (world.mode === 'showdown') {
      applyCubeBoost(player, 2);
      spawnFloatingText(world, player.x, player.y - 44, '+2 CUBES & SUPER!', '#86EFAC');
    } else if (world.mode === 'heist') {
      world.redSafeHp = Math.max(0, world.redSafeHp - 3000);
      spawnParticles(world, RED_SAFE_X, world.height / 2, 24, '#FB923C', 110, 340, 6, 'confetti');
      spawnFloatingText(world, RED_SAFE_X, world.height / 2 - 54, 'SAFE STRIKE -3000!', '#FDBA74');
      if (world.redSafeHp <= 0) {
        world.winner = 'blue';
        world.goalBannerText = 'ENEMY SAFE CRACKED!';
        world.goalFreezeTimer = 0.75;
      }
    } else if (world.mode === 'boss_fight') {
      const boss = world.actors.find((a) => a.isBoss && a.alive);
      if (boss) {
        boss.stunTimer = 1.6;
        applyDamage(world, player, boss, 2200, 0, 0);
      }
      spawnFloatingText(world, player.x, player.y - 44, 'AMC 8 BOSS STRIKE!', '#FDE047');
    } else {
      spawnFloatingText(world, player.x, player.y - 42, 'AMC 8 HYPERCHARGE!', '#FDE047');
    }
    spawnParticles(world, player.x, player.y, 24, '#FBBF24', 120, 380, 6, 'confetti');
  } else if (outcome === 'comeback') {
    world.mathSolvedInMatch += 1;
    player.superCharge = 100;
    player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.65));
    player.ammo = player.maxAmmo;
    player.hyperchargeTimer = 5.0;
    if (world.mode === 'gem_grab') player.gemsHeld += 1;
    if (world.mode === 'bounty') world.blueScore += 1;
    if (world.mode === 'showdown') applyCubeBoost(player, 1);
    if (world.mode === 'heist') world.redSafeHp = Math.max(0, world.redSafeHp - 1500);
    spawnParticles(world, player.x, player.y, 18, '#34D399', 100, 300, 5, 'confetti');
    spawnFloatingText(world, player.x, player.y - 42, 'COMEBACK SUPER!', '#6EE7B7');
  } else {
    player.invulnTimer = Math.max(player.invulnTimer, 1.2);
  }
}

function resetPositionsAfterGoal(world: BrawlWorld): void {
  const pos = spawnPositions(world.mode);
  for (const a of world.actors) {
    const p = pos[a.id];
    if (p) {
      a.x = p.x;
      a.y = p.y;
    }
    a.vx = 0;
    a.vy = 0;
    a.hp = a.maxHp;
    a.ghostHp = a.maxHp;
    a.ammo = a.maxAmmo;
    a.alive = true;
    a.respawnTimer = 0;
    a.koTimer = 0;
    a.invulnTimer = 1.6;
    a.telegraphTimer = 0;
    a.telegraphKind = 'none';
    a.dashTimer = 0;
  }

  world.ball.x = world.width / 2;
  world.ball.y = world.height / 2;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.ownerId = null;
  world.ball.pickupCooldown = 0.25;
  world.ball.isSuperShot = false;

  for (const p of world.projectiles) {
    p.active = false;
  }
}

function scoreGoal(world: BrawlWorld, scoringTeam: Team): void {
  if (scoringTeam === 'blue') {
    world.blueScore += 1;
    world.goalBannerText = 'BLUE TEAM GOAL!';
    pushSound(world, { type: 'goal' });
  } else {
    world.redScore += 1;
    world.goalBannerText = 'RIVAL CLUB GOAL!';
    pushSound(world, { type: 'miss' });
  }

  world.shakeTrauma = 0.85;
  spawnParticles(
    world,
    scoringTeam === 'blue' ? world.width - 20 : 20,
    world.height / 2,
    42,
    scoringTeam === 'blue' ? '#34D399' : '#FB7185',
    180,
    560,
    7,
    'confetti'
  );

  if (world.overtime || world.blueScore >= world.goalsToWin || world.redScore >= world.goalsToWin) {
    world.winner = world.blueScore > world.redScore ? 'blue' : 'red';
    world.goalFreezeTimer = 0.65;
    return;
  }

  world.goalFreezeTimer = 1.65;
}

function updateBossAi(world: BrawlWorld, boss: Actor, dt: number): void {
  if (boss.stunTimer > 0) {
    boss.vx *= 0.8;
    boss.vy *= 0.8;
    return;
  }

  // Telegraph windup release
  if (boss.telegraphTimer > 0) {
    boss.telegraphTimer -= dt;
    boss.vx *= 0.78;
    boss.vy *= 0.78;
    if (boss.telegraphTimer <= 0) {
      if (boss.telegraphKind === 'charge') {
        boss.dashTimer = 0.42;
        boss.dashVx = Math.cos(boss.telegraphAngle) * 680;
        boss.dashVy = Math.sin(boss.telegraphAngle) * 680;
        spawnParticles(world, boss.x, boss.y, 16, '#F43F5E', 100, 280, 5.5);
      } else if (boss.telegraphKind === 'boss_fan') {
        const orbs = world.bossPhase >= 3 ? 7 : 5;
        const spread = world.bossPhase >= 3 ? 1.15 : 0.85;
        for (let i = 0; i < orbs; i++) {
          const offset = (i / (orbs - 1) - 0.5) * spread;
          spawnProjectile(
            world,
            boss,
            boss.telegraphAngle + offset,
            590,
            boss.damage,
            560,
            11,
            true,
            true,
            world.bossPhase >= 3 ? '#F43F5E' : '#F59E0B'
          );
        }
        pushSound(world, { type: 'super' });
      }
      boss.telegraphKind = 'none';
    }
    return;
  }

  // Pick nearest living Blue striker
  let target: Actor | null = null;
  let bestD2 = Infinity;
  for (const a of world.actors) {
    if (a.team === 'blue' && a.alive) {
      const d2 = distSq(boss.x, boss.y, a.x, a.y);
      if (d2 < bestD2) {
        bestD2 = d2;
        target = a;
      }
    }
  }
  if (!target) return;

  const ang = Math.atan2(target.y - boss.y, target.x - boss.x);
  const d = Math.sqrt(bestD2);
  boss.angle = ang;

  if (boss.attackCooldown <= 0) {
    if (d < 290 && Math.random() < 0.45) {
      boss.attackCooldown = world.bossPhase >= 3 ? 2.0 : 2.8;
      boss.telegraphKind = 'charge';
      boss.telegraphDuration = 0.6;
      boss.telegraphTimer = 0.6;
      boss.telegraphAngle = ang;
    } else {
      boss.attackCooldown = world.bossPhase >= 3 ? 1.55 : 2.1;
      boss.telegraphKind = 'boss_fan';
      boss.telegraphDuration = 0.58;
      boss.telegraphTimer = 0.58;
      boss.telegraphAngle = ang;
    }
    return;
  }

  const moveSpd = boss.speed * (d > 260 ? 1 : 0.45);
  boss.vx = Math.cos(ang) * moveSpd;
  boss.vy = Math.sin(ang) * moveSpd;
}

function updateAiActor(world: BrawlWorld, actor: Actor, dt: number, isDemo: boolean): void {
  if (!actor.alive) return;
  if (actor.isBoss) {
    updateBossAi(world, actor, dt);
    return;
  }

  const isBlue = actor.team === 'blue';
  const targetGoalX = isBlue ? world.width - 10 : 10;
  const ownGoalX = isBlue ? 60 : world.width - 60;
  const cy = world.height / 2;

  const kickoffPoise = !isDemo && !isBlue && world.elapsedTime < 0.85 ? 0.35 : 1;
  const ramp = isDemo ? 0.78 : clamp(0.82 + (world.elapsedTime / 90) * 0.24, 0.82, 1.08);
  const effectiveSpeed = actor.speed * ramp * kickoffPoise;

  // Brawl Ball ball-carrier AI
  if (world.mode === 'brawl_ball' && world.ball.ownerId === actor.id) {
    const goalAngle = Math.atan2(cy - actor.y, targetGoalX - actor.x);
    actor.angle = goalAngle;
    const distToGoal = Math.hypot(targetGoalX - actor.x, cy - actor.y);

    if (isBlue && !isDemo) {
      const player = world.actors.find((a) => a.isPlayer && a.alive);
      if (player && player.x > actor.x + 80 && distToGoal > 300) {
        const passAngle = Math.atan2(player.y - actor.y, player.x - actor.x);
        firePrimary(world, actor, passAngle);
        return;
      }
    }

    if (distToGoal < 285 && actor.ammo >= 1) {
      if (actor.superCharge >= 100) {
        fireSuper(world, actor, goalAngle);
      } else {
        firePrimary(world, actor, goalAngle);
      }
      return;
    }

    actor.vx = Math.cos(goalAngle) * effectiveSpeed * 0.94;
    actor.vy = Math.sin(goalAngle) * effectiveSpeed * 0.94;
    return;
  }

  // Active attack telegraph countdown
  if (actor.telegraphTimer > 0) {
    actor.telegraphTimer -= dt;
    actor.vx *= 0.75;
    actor.vy *= 0.75;
    if (actor.telegraphTimer <= 0) {
      if (actor.telegraphKind === 'charge') {
        actor.dashTimer = 0.34;
        actor.dashVx = Math.cos(actor.telegraphAngle) * 650;
        actor.dashVy = Math.sin(actor.telegraphAngle) * 650;
        spawnParticles(world, actor.x, actor.y, 10, '#F59E0B', 90, 250, 4.5);
      } else if (actor.telegraphKind === 'shot') {
        firePrimary(world, actor, actor.telegraphAngle);
      }
      actor.telegraphKind = 'none';
    }
    return;
  }

  // Locate nearest visible opponent
  let nearestEnemy: Actor | null = null;
  let nearestEnemyD2 = Infinity;
  for (const other of world.actors) {
    if (areOpponents(world, actor, other) && other.alive) {
      const hidden =
        other.inBush &&
        world.ball.ownerId !== other.id &&
        distSq(actor.x, actor.y, other.x, other.y) > 150 * 150;
      if (hidden) continue;
      const d2 = distSq(actor.x, actor.y, other.x, other.y);
      if (d2 < nearestEnemyD2) {
        nearestEnemyD2 = d2;
        nearestEnemy = other;
      }
    }
  }

  // Gem Grab AI: grab nearby loose gems or fall back when carrying 4+ gems!
  if (world.mode === 'gem_grab') {
    let bestGem: ArenaPickup | null = null;
    let bestGemD2 = Infinity;
    for (const pk of world.pickups) {
      if (pk.active && pk.kind === 'gem') {
        const d2 = distSq(actor.x, actor.y, pk.x, pk.y);
        if (d2 < bestGemD2) {
          bestGemD2 = d2;
          bestGem = pk;
        }
      }
    }

    if (actor.gemsHeld >= 4) {
      // Fall back toward home side to protect gems
      const safeX = isBlue ? 230 : world.width - 230;
      const ang = Math.atan2(cy - actor.y, safeX - actor.x);
      actor.angle = nearestEnemy
        ? Math.atan2(nearestEnemy.y - actor.y, nearestEnemy.x - actor.x)
        : ang;
      actor.vx = Math.cos(ang) * effectiveSpeed * 0.88;
      actor.vy = Math.sin(ang) * effectiveSpeed * 0.88;
      if (nearestEnemy && nearestEnemyD2 < 360 * 360 && actor.ammo >= 1 && actor.attackCooldown <= 0 && world.attackTokens > 0) {
        world.attackTokens -= 1;
        actor.telegraphKind = 'shot';
        actor.telegraphDuration = 0.38;
        actor.telegraphTimer = 0.38;
        actor.telegraphAngle = Math.atan2(nearestEnemy.y - actor.y, nearestEnemy.x - actor.x);
      }
      return;
    }

    if (bestGem && bestGemD2 < 420 * 420) {
      const ang = Math.atan2(bestGem.y - actor.y, bestGem.x - actor.x);
      actor.angle = ang;
      actor.vx = Math.cos(ang) * effectiveSpeed;
      actor.vy = Math.sin(ang) * effectiveSpeed;
      return;
    }
  }

  // Bounty AI: grab midfield Golden Star immediately when active
  if (world.mode === 'bounty') {
    const goldenStar = world.pickups.find((pk) => pk.active && pk.kind === 'bounty_star');
    if (goldenStar && distSq(actor.x, actor.y, goldenStar.x, goldenStar.y) < 380 * 380) {
      const ang = Math.atan2(goldenStar.y - actor.y, goldenStar.x - actor.x);
      actor.angle = ang;
      actor.vx = Math.cos(ang) * effectiveSpeed;
      actor.vy = Math.sin(ang) * effectiveSpeed;
      return;
    }
  }

  // Heist AI: push down-lane and siege the enemy Armored Trophy Safe
  if (world.mode === 'heist') {
    const targetSafeX = isBlue ? RED_SAFE_X : BLUE_SAFE_X;
    const targetSafeY = cy;
    const safeD2 = distSq(actor.x, actor.y, targetSafeX, targetSafeY);
    if (safeD2 < 340 * 340) {
      const ang = Math.atan2(targetSafeY - actor.y, targetSafeX - actor.x);
      actor.angle = ang;
      actor.vx = Math.cos(ang) * (safeD2 > 220 * 220 ? effectiveSpeed * 0.7 : 0);
      actor.vy = Math.sin(ang) * (safeD2 > 220 * 220 ? effectiveSpeed * 0.7 : 0);
      if (actor.ammo >= 1 && actor.attackCooldown <= 0 && world.attackTokens > 0) {
        world.attackTokens -= 1;
        actor.telegraphKind = 'shot';
        actor.telegraphDuration = 0.38;
        actor.telegraphTimer = 0.38;
        actor.telegraphAngle = ang;
      }
      return;
    }
    if (!nearestEnemy || nearestEnemyD2 > 280 * 280) {
      const laneY = actor.id.endsWith('1') ? 190 : actor.id.endsWith('2') ? world.height - 190 : cy;
      const ang = Math.atan2(laneY - actor.y, targetSafeX - actor.x);
      actor.angle = ang;
      actor.vx = Math.cos(ang) * effectiveSpeed * 0.9;
      actor.vy = Math.sin(ang) * effectiveSpeed * 0.9;
      return;
    }
  }

  // Solo Showdown AI: stay inside safe zone, chase nearby cubes, or shoot crates/rivals
  if (world.mode === 'showdown') {
    const safeMinX = world.stormInset + 70;
    const safeMaxX = world.width - world.stormInset - 70;
    const safeMinY = world.stormInset + 70;
    const safeMaxY = world.height - world.stormInset - 70;
    if (actor.x < safeMinX || actor.x > safeMaxX || actor.y < safeMinY || actor.y > safeMaxY) {
      const ang = Math.atan2(world.height / 2 - actor.y, world.width / 2 - actor.x);
      actor.angle = ang;
      actor.vx = Math.cos(ang) * effectiveSpeed;
      actor.vy = Math.sin(ang) * effectiveSpeed;
      return;
    }

    const nearCube = world.pickups.find(
      (pk) => pk.active && pk.kind === 'cube' && distSq(actor.x, actor.y, pk.x, pk.y) < 320 * 320
    );
    if (nearCube) {
      const ang = Math.atan2(nearCube.y - actor.y, nearCube.x - actor.x);
      actor.angle = ang;
      actor.vx = Math.cos(ang) * effectiveSpeed;
      actor.vy = Math.sin(ang) * effectiveSpeed;
      return;
    }

    // Opening Showdown phase: bots farm nearby Power-Cube crates before rushing rivals
    if (world.elapsedTime < 4.5) {
      let nearCrate: ArenaObstacle | null = null;
      let nearCrateD2 = 360 * 360;
      for (const obs of world.obstacles) {
        if (obs.destroyed || obs.kind !== 'crate') continue;
        const cx = obs.x + obs.w / 2;
        const cy = obs.y + obs.h / 2;
        const d2 = distSq(actor.x, actor.y, cx, cy);
        if (d2 < nearCrateD2) {
          nearCrateD2 = d2;
          nearCrate = obs;
        }
      }
      if (nearCrate) {
        const cx = nearCrate.x + nearCrate.w / 2;
        const cy = nearCrate.y + nearCrate.h / 2;
        const ang = Math.atan2(cy - actor.y, cx - actor.x);
        actor.angle = ang;
        if (nearCrateD2 > 140 * 140) {
          actor.vx = Math.cos(ang) * effectiveSpeed * 0.85;
          actor.vy = Math.sin(ang) * effectiveSpeed * 0.85;
        } else {
          actor.vx *= 0.7;
          actor.vy *= 0.7;
        }
        if (actor.ammo >= 1 && actor.attackCooldown <= 0 && world.attackTokens > 0) {
          world.attackTokens -= 1;
          actor.telegraphKind = 'shot';
          actor.telegraphDuration = 0.34;
          actor.telegraphTimer = 0.34;
          actor.telegraphAngle = ang;
        }
        return;
      }
    }
  }

  const distToBall = Math.hypot(world.ball.x - actor.x, world.ball.y - actor.y);
  const archetype: EnemyArchetype = actor.archetype ?? 'chaser';

  // Policy 1: CHASER
  if (archetype === 'chaser') {
    const chaseX = world.mode === 'brawl_ball' ? world.ball.x : nearestEnemy ? nearestEnemy.x : world.width / 2;
    const chaseY = world.mode === 'brawl_ball' ? world.ball.y : nearestEnemy ? nearestEnemy.y : world.height / 2;
    const ang = Math.atan2(chaseY - actor.y, chaseX - actor.x);
    actor.angle = ang;
    actor.vx = Math.cos(ang) * effectiveSpeed;
    actor.vy = Math.sin(ang) * effectiveSpeed;

    if (
      nearestEnemy &&
      nearestEnemyD2 < 270 * 270 &&
      actor.ammo >= 1 &&
      actor.attackCooldown <= 0 &&
      world.attackTokens > 0
    ) {
      world.attackTokens -= 1;
      actor.telegraphKind = 'shot';
      actor.telegraphDuration = 0.34;
      actor.telegraphTimer = 0.34;
      actor.telegraphAngle = Math.atan2(nearestEnemy.y - actor.y, nearestEnemy.x - actor.x);
    }
    return;
  }

  // Policy 2: SNIPER
  if (archetype === 'sniper') {
    if (world.mode === 'brawl_ball' && world.ball.ownerId === null && distToBall < 180) {
      const ang = Math.atan2(world.ball.y - actor.y, world.ball.x - actor.x);
      actor.vx = Math.cos(ang) * effectiveSpeed;
      actor.vy = Math.sin(ang) * effectiveSpeed;
      actor.angle = ang;
      return;
    }
    if (nearestEnemy) {
      const d = Math.sqrt(nearestEnemyD2);
      const ang = Math.atan2(nearestEnemy.y - actor.y, nearestEnemy.x - actor.x);
      actor.angle = ang;
      const strafeDir = Math.sin(world.elapsedTime * 1.4 + actor.x * 0.01) >= 0 ? 1 : -1;
      let moveX = -Math.sin(ang) * strafeDir * 0.7;
      let moveY = Math.cos(ang) * strafeDir * 0.7;
      if (d < 230) {
        moveX -= Math.cos(ang) * 0.85;
        moveY -= Math.sin(ang) * 0.85;
      } else if (d > 380) {
        moveX += Math.cos(ang) * 0.75;
        moveY += Math.sin(ang) * 0.75;
      }
      const mLen = Math.hypot(moveX, moveY) || 1;
      actor.vx = (moveX / mLen) * effectiveSpeed * 0.92;
      actor.vy = (moveY / mLen) * effectiveSpeed * 0.92;

      if (d < 410 && actor.ammo >= 1 && actor.attackCooldown <= 0 && world.attackTokens > 0) {
        world.attackTokens -= 1;
        actor.telegraphKind = 'shot';
        actor.telegraphDuration = 0.45;
        actor.telegraphTimer = 0.45;
        actor.telegraphAngle = ang;
      }
    } else {
      const homeY = isBlue ? cy - 160 : cy + 160;
      const ang = Math.atan2(homeY - actor.y, world.width / 2 - actor.x);
      actor.vx = Math.cos(ang) * effectiveSpeed * 0.6;
      actor.vy = Math.sin(ang) * effectiveSpeed * 0.6;
    }
    return;
  }

  // Policy 3: CHARGER
  if (world.mode === 'brawl_ball' && world.ball.ownerId === null && distToBall < 195) {
    const ang = Math.atan2(world.ball.y - actor.y, world.ball.x - actor.x);
    actor.angle = ang;
    actor.vx = Math.cos(ang) * effectiveSpeed;
    actor.vy = Math.sin(ang) * effectiveSpeed;
    return;
  }

  if (nearestEnemy && nearestEnemyD2 < 265 * 265 && actor.attackCooldown <= 0 && world.attackTokens > 0) {
    world.attackTokens -= 1;
    const ang = Math.atan2(nearestEnemy.y - actor.y, nearestEnemy.x - actor.x);
    actor.angle = ang;
    actor.attackCooldown = 2.6;
    actor.telegraphKind = 'charge';
    actor.telegraphDuration = 0.55;
    actor.telegraphTimer = 0.55;
    actor.telegraphAngle = ang;
    return;
  }

  const guardX =
    world.mode === 'brawl_ball'
      ? isBlue
        ? ownGoalX + 210
        : ownGoalX - 210
      : nearestEnemy
        ? nearestEnemy.x
        : world.width / 2;
  const guardY =
    world.mode === 'brawl_ball'
      ? clamp(world.ball.y, world.goalTop - 70, world.goalBottom + 70)
      : nearestEnemy
        ? nearestEnemy.y
        : cy;

  const dGuard = Math.hypot(guardX - actor.x, guardY - actor.y);
  if (dGuard > 24) {
    const ang = Math.atan2(guardY - actor.y, guardX - actor.x);
    actor.angle = ang;
    actor.vx = Math.cos(ang) * effectiveSpeed * 0.85;
    actor.vy = Math.sin(ang) * effectiveSpeed * 0.85;
  } else {
    actor.vx *= 0.8;
    actor.vy *= 0.8;
  }
}

function getTeamGems(world: BrawlWorld, team: Team): number {
  return world.actors
    .filter((a) => a.team === team && a.alive)
    .reduce((sum, a) => sum + a.gemsHeld, 0);
}

export function stepBrawlWorld(world: BrawlWorld, input: InputState, rawDt: number): void {
  const dt = Math.max(0, Math.min(rawDt, 0.05));

  // Decay screen shake & hit flashes in real dt
  world.shakeTrauma = Math.max(0, world.shakeTrauma - dt * 1.9);
  for (const a of world.actors) {
    if (a.hitFlash > 0) a.hitFlash = Math.max(0, a.hitFlash - dt);
    a.ghostHp += (a.hp - a.ghostHp) * Math.min(1, dt * 6);
    a.squashX += (1 - a.squashX) * Math.min(1, dt * 12);
    a.squashY += (1 - a.squashY) * Math.min(1, dt * 12);
  }

  for (const p of world.particles) {
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
  }
  for (const ft of world.floatingTexts) {
    if (!ft.active) continue;
    ft.life -= dt;
    if (ft.life <= 0) {
      ft.active = false;
      continue;
    }
    ft.y += ft.vy * dt;
  }

  if (world.phase === 'paused' || world.phase === 'math' || world.phase === 'gameover') {
    return;
  }

  if (world.hitstopTimer > 0) {
    world.hitstopTimer = Math.max(0, world.hitstopTimer - dt);
    return;
  }

  const isDemo = world.phase === 'title';

  if (world.goalFreezeTimer > 0) {
    world.goalFreezeTimer -= dt;
    if (world.goalFreezeTimer <= 0) {
      world.goalBannerText = null;
      if (world.winner) {
        world.phase = 'gameover';
      } else {
        resetPositionsAfterGoal(world);
      }
    }
    return;
  }

  world.elapsedTime += dt;

  // Mode-specific match clocks & win mechanics
  if (!isDemo) {
    // Universal Mandatory AMC 8 Checkpoint Clock — no game mode can run endlessly without math!
    if (!world.pendingMathTrigger && world.goalFreezeTimer <= 0) {
      world.mathCheckpointTimer = Math.max(0, world.mathCheckpointTimer - dt);
      if (world.mathCheckpointTimer <= 0) {
        world.pendingMathTrigger = 'match_checkpoint';
        pushSound(world, { type: 'whistle' });
        return;
      }
    }

    if (world.mode === 'brawl_ball') {
      if (!world.overtime) {
        world.matchTime = Math.max(0, world.matchTime - dt);
        if (world.matchTime <= 0) {
          if (world.blueScore !== world.redScore) {
            world.winner = world.blueScore > world.redScore ? 'blue' : 'red';
            world.phase = 'gameover';
            pushSound(world, { type: 'whistle' });
            return;
          } else {
            world.overtime = true;
            world.overtimeTimer = OVERTIME_MAX_DURATION;
            world.goalBannerText = 'OVERTIME — NEXT GOAL WINS!';
            for (const obs of world.obstacles) {
              if (obs.kind === 'crate' && !obs.destroyed) destroyCrate(world, obs);
            }
            pushSound(world, { type: 'whistle' });
            world.shakeTrauma = 0.6;
          }
        }
      } else {
        world.overtimeTimer = Math.max(0, world.overtimeTimer - dt);
        if (world.overtimeTimer <= 0) {
          world.winner = world.blueScore >= world.redScore ? 'blue' : 'red';
          world.phase = 'gameover';
          pushSound(world, { type: 'whistle' });
          return;
        }
      }
    } else if (world.mode === 'gem_grab') {
      world.matchTime = Math.max(0, world.matchTime - dt);
      world.gemSpawnTimer -= dt;
      if (world.gemSpawnTimer <= 0) {
        world.gemSpawnTimer = 3.4;
        const activeGems = world.pickups.filter((p) => p.active && p.kind === 'gem').length;
        if (activeGems < 14) {
          spawnPickup(world, 'gem', world.width / 2, world.height / 2, 135);
          spawnParticles(world, world.width / 2, world.height / 2, 10, '#C084FC', 60, 180, 4);
        }
      }

      const blueGems = getTeamGems(world, 'blue');
      const redGems = getTeamGems(world, 'red');
      world.blueScore = blueGems;
      world.redScore = redGems;

      const leader: Team | null =
        blueGems >= GEMS_TO_WIN && blueGems > redGems
          ? 'blue'
          : redGems >= GEMS_TO_WIN && redGems > blueGems
            ? 'red'
            : null;

      if (leader) {
        if (world.gemCountdownTeam !== leader) {
          world.gemCountdownTeam = leader;
          world.gemCountdownTimer = GEM_COUNTDOWN_DURATION;
          pushSound(world, { type: 'whistle' });
        } else {
          world.gemCountdownTimer = Math.max(0, world.gemCountdownTimer - dt);
          if (world.gemCountdownTimer <= 0) {
            world.winner = leader;
            world.goalBannerText = leader === 'blue' ? 'BLUE GEM GRAB VICTORY!' : 'RIVAL TEAM TOOK THE GEMS!';
            world.goalFreezeTimer = 0.7;
            pushSound(world, { type: leader === 'blue' ? 'goal' : 'miss' });
            return;
          }
        }
      } else {
        world.gemCountdownTeam = null;
        world.gemCountdownTimer = 0;
      }

      if (!world.pendingMathTrigger) {
        if (!world.gemVault5Triggered && blueGems >= 5) {
          world.gemVault5Triggered = true;
          world.pendingMathTrigger = 'gem_vault';
          pushSound(world, { type: 'whistle' });
        } else if (!world.gemVault10Triggered && blueGems >= GEMS_TO_WIN) {
          world.gemVault10Triggered = true;
          world.pendingMathTrigger = 'gem_vault';
          pushSound(world, { type: 'whistle' });
        }
      }

      if (world.matchTime <= 0) {
        world.winner = blueGems >= redGems ? 'blue' : 'red';
        world.phase = 'gameover';
        pushSound(world, { type: 'whistle' });
        return;
      }
    } else if (world.mode === 'bounty') {
      world.matchTime = Math.max(0, world.matchTime - dt);
      if (world.matchTime <= 0) {
        world.winner = world.blueScore >= world.redScore ? 'blue' : 'red';
        world.phase = 'gameover';
        pushSound(world, { type: 'whistle' });
        return;
      }
    } else if (world.mode === 'heist') {
      world.matchTime = Math.max(0, world.matchTime - dt);
      world.blueScore = Math.round((world.blueSafeHp / world.safeMaxHp) * 100);
      world.redScore = Math.round((world.redSafeHp / world.safeMaxHp) * 100);
      if (world.matchTime <= 0) {
        world.winner = world.blueSafeHp >= world.redSafeHp ? 'blue' : 'red';
        world.phase = 'gameover';
        pushSound(world, { type: 'whistle' });
        return;
      }
    } else if (world.mode === 'showdown') {
      if (world.elapsedTime > 4) {
        world.stormInset = Math.min(540, world.stormInset + dt * 7.8);
      }
      world.matchTime = Math.max(0, world.matchTime - dt);
      if (world.matchTime <= 0) {
        const aliveList = world.actors.filter((a) => a.alive);
        const playerAlive = aliveList.some((a) => a.isPlayer);
        world.showdownRank = playerAlive ? Math.max(1, aliveList.length) : world.showdownRank;
        world.winner = playerAlive && aliveList.length === 1 ? 'blue' : 'red';
        world.phase = 'gameover';
        pushSound(world, { type: 'whistle' });
        return;
      }
    } else if (world.mode === 'boss_fight') {
      world.matchTime = Math.max(0, world.matchTime - dt);
      if (world.matchTime <= 0) {
        world.winner = 'red';
        world.phase = 'gameover';
        pushSound(world, { type: 'whistle' });
        return;
      }
    }
  } else if (world.mode === 'gem_grab') {
    world.gemSpawnTimer -= dt;
    if (world.gemSpawnTimer <= 0) {
      world.gemSpawnTimer = 3.8;
      if (world.pickups.filter((p) => p.active).length < 8) {
        spawnPickup(world, 'gem', world.width / 2, world.height / 2, 120);
      }
    }
  }

  // Input buffer timers
  if (input.fireJustPressed) {
    input.fireBufferTimer = 0.14;
    input.fireJustPressed = false;
  } else {
    input.fireBufferTimer = Math.max(0, input.fireBufferTimer - dt);
  }

  if (input.superJustPressed) {
    input.superBufferTimer = 0.14;
    input.superJustPressed = false;
  } else {
    input.superBufferTimer = Math.max(0, input.superBufferTimer - dt);
  }

  if (input.autoFireJustPressed) {
    input.autoFireBufferTimer = 0.14;
    input.autoFireJustPressed = false;
  } else {
    input.autoFireBufferTimer = Math.max(0, input.autoFireBufferTimer - dt);
  }

  if (input.autoSuperJustPressed) {
    input.autoSuperBufferTimer = 0.14;
    input.autoSuperJustPressed = false;
  } else {
    input.autoSuperBufferTimer = Math.max(0, input.autoSuperBufferTimer - dt);
  }

  // Star Drop (Golden AMC 8 Power-Up) spawning in active match
  if (!isDemo) {
    if (!world.starDrop.active) {
      world.starDrop.spawnTimer -= dt;
      if (world.starDrop.spawnTimer <= 0) {
        world.starDrop.active = true;
        world.starDrop.x = world.width / 2;
        world.starDrop.y = Math.random() > 0.5 ? 210 : world.height - 210;
        world.starDrop.pulse = 0;
        spawnParticles(world, world.starDrop.x, world.starDrop.y, 14, '#FDE047', 60, 200, 4.5);
      }
    } else {
      world.starDrop.pulse += dt * 4;
    }
  }

  world.attackTokens = 3;

  // Update all actors
  for (const actor of world.actors) {
    if (!actor.alive) {
      if (actor.koTimer > 0) {
        actor.koTimer = Math.max(0, actor.koTimer - dt);
        actor.x += actor.koDirX * 120 * dt;
        actor.y += actor.koDirY * 120 * dt;
      }
      if (world.mode !== 'showdown' && !actor.isBoss && !actor.id.startsWith('red-drone-')) {
        actor.respawnTimer -= dt;
        if (actor.respawnTimer <= 0) {
          const home = spawnPositions(world.mode)[actor.id];
          actor.x = home ? home.x : actor.team === 'blue' ? 240 : world.width - 240;
          actor.y = home ? home.y : world.height / 2;
          actor.hp = actor.maxHp;
          actor.ghostHp = actor.maxHp;
          actor.ammo = actor.maxAmmo;
          actor.alive = true;
          actor.invulnTimer = 2.0;
          actor.vx = 0;
          actor.vy = 0;
          spawnParticles(world, actor.x, actor.y, 12, '#FFFFFF', 60, 180, 4);
        }
      }
      continue;
    }

    if (actor.invulnTimer > 0) actor.invulnTimer = Math.max(0, actor.invulnTimer - dt);
    if (actor.attackCooldown > 0) actor.attackCooldown = Math.max(0, actor.attackCooldown - dt);
    if (actor.hyperchargeTimer > 0) actor.hyperchargeTimer = Math.max(0, actor.hyperchargeTimer - dt);
    if (actor.stunTimer > 0) actor.stunTimer = Math.max(0, actor.stunTimer - dt);

    // Solo Showdown poison floodlight storm damage
    if (world.mode === 'showdown' && !isDemo && world.stormInset > 8) {
      const inStorm =
        actor.x < world.stormInset ||
        actor.x > world.width - world.stormInset ||
        actor.y < world.stormInset * 0.65 ||
        actor.y > world.height - world.stormInset * 0.65;
      if (inStorm) {
        actor.hp = Math.max(0, actor.hp - 450 * dt);
        if (actor.hp <= 0) {
          applyDamage(world, null, actor, 1, 0, 0);
          continue;
        }
      }
    }

    if (actor.ammo < actor.maxAmmo) {
      const reloadRate = (1 / actor.reloadTime) * (actor.hyperchargeTimer > 0 ? 1.35 : 1);
      actor.ammo = Math.min(actor.maxAmmo, actor.ammo + reloadRate * dt);
    }

    if (actor.isPlayer && !isDemo && actor.superCharge < PASSIVE_SUPER_CAP) {
      actor.superCharge = Math.min(PASSIVE_SUPER_CAP, actor.superCharge + 2.2 * dt);
    }

    // Brawl Stars out-of-combat health regeneration (3.0s out of combat -> +13% maxHp/s)
    if (!actor.isBoss) {
      actor.timeSinceCombat += dt;
      if (actor.timeSinceCombat >= 3.0 && actor.hp < actor.maxHp) {
        const healAmount = actor.maxHp * 0.13 * dt;
        actor.hp = Math.min(actor.maxHp, actor.hp + healAmount);
        actor.ghostHp = Math.max(actor.ghostHp, actor.hp);
        actor.regenTickAccum += healAmount;
        if (actor.regenTickAccum >= Math.max(180, actor.maxHp * 0.08)) {
          const tickVal = Math.round(actor.regenTickAccum);
          actor.regenTickAccum = 0;
          if (actor.isPlayer) {
            spawnFloatingText(world, actor.x, actor.y - actor.radius - 16, `+${tickVal}`, '#4ADE80');
          }
          spawnParticles(world, actor.x, actor.y, 3, '#4ADE80', 30, 80, 3.2);
        }
      }
    }

    if (actor.dashTimer > 0) {
      actor.dashTimer -= dt;
      actor.vx = actor.dashVx;
      actor.vy = actor.dashVy;
      for (const other of world.actors) {
        if (areOpponents(world, actor, other) && other.alive) {
          const minD = actor.radius + other.radius + 6;
          if (distSq(actor.x, actor.y, other.x, other.y) <= minD * minD) {
            const ang = Math.atan2(other.y - actor.y, other.x - actor.x);
            applyDamage(
              world,
              actor,
              other,
              actor.isBoss ? 1150 : 900,
              Math.cos(ang) * 380,
              Math.sin(ang) * 380
            );
            actor.dashTimer = 0;
            break;
          }
        }
      }
    } else if (actor.isPlayer && !isDemo) {
      const keyX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const keyY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      const analogMag = Math.hypot(input.moveAxisX, input.moveAxisY);

      let ix = 0;
      let iy = 0;
      if (keyX !== 0 || keyY !== 0) {
        const kLen = Math.hypot(keyX, keyY);
        ix = keyX / kLen;
        iy = keyY / kLen;
      } else if (analogMag > 0.08) {
        const clampedMag = Math.min(1, analogMag);
        ix = (input.moveAxisX / analogMag) * clampedMag;
        iy = (input.moveAxisY / analogMag) * clampedMag;
      }

      const speedMult = actor.hyperchargeTimer > 0 ? 1.24 : 1;
      const targetVx = ix * actor.speed * speedMult;
      const targetVy = iy * actor.speed * speedMult;
      actor.vx += (targetVx - actor.vx) * Math.min(1, dt * 16);
      actor.vy += (targetVy - actor.vy) * Math.min(1, dt * 16);

      // Update facing angle: active touch aim stick > desktop mouse pointer > movement direction
      if (input.aimStickActive) {
        actor.angle = input.aimStickAngle;
      } else if (input.usePointerAim) {
        actor.angle = Math.atan2(input.mouseWorldY - actor.y, input.mouseWorldX - actor.x);
      } else if (Math.hypot(ix, iy) > 0.08) {
        actor.angle = Math.atan2(iy, ix);
      }

      if (input.autoSuperBufferTimer > 0 && actor.superCharge >= 100) {
        const autoAng = computeAutoAimAngle(world, actor);
        if (fireSuper(world, actor, autoAng)) {
          input.autoSuperBufferTimer = 0;
        }
      } else if (input.superBufferTimer > 0 && actor.superCharge >= 100) {
        if (fireSuper(world, actor, actor.angle)) {
          input.superBufferTimer = 0;
        }
      } else if (input.autoFireBufferTimer > 0 && actor.ammo >= 1 && actor.attackCooldown <= 0) {
        const autoAng = computeAutoAimAngle(world, actor);
        if (firePrimary(world, actor, autoAng)) {
          input.autoFireBufferTimer = 0;
        }
      } else if (input.fireBufferTimer > 0 && actor.ammo >= 1 && actor.attackCooldown <= 0) {
        if (firePrimary(world, actor, actor.angle)) {
          input.fireBufferTimer = 0;
        }
      }
    } else {
      updateAiActor(world, actor, dt, isDemo);
    }

    const prevX = actor.x;
    const prevY = actor.y;
    actor.x += actor.vx * dt;
    actor.y += actor.vy * dt;
    const stepDist = Math.hypot(actor.x - prevX, actor.y - prevY);
    actor.stridePhase += stepDist * 0.085;

    // Subtle sprint dust when moving fast on turf
    if (actor.isPlayer && stepDist > 3.2 && Math.random() < 0.22) {
      spawnParticles(world, actor.x, actor.y + actor.radius * 0.55, 1, 'rgba(226, 232, 240, 0.55)', 12, 36, 3.2, 'dust');
    }

    actor.x = clamp(actor.x, actor.radius + 16, world.width - actor.radius - 16);
    actor.y = clamp(actor.y, actor.radius + 16, world.height - actor.radius - 16);

    actor.inBush = false;
    for (const obs of world.obstacles) {
      if (obs.destroyed) continue;
      if (obs.kind === 'bush') {
        if (
          actor.x > obs.x &&
          actor.x < obs.x + obs.w &&
          actor.y > obs.y &&
          actor.y < obs.y + obs.h
        ) {
          actor.inBush = true;
        }
        continue;
      }
      const push = circleRectPushOut(actor.x, actor.y, actor.radius, obs);
      if (push.hit) {
        actor.x = push.x;
        actor.y = push.y;
        // Smooth Brawl Stars corner-slide assist so thumbstick movement glides past crate corners
        if (actor.isPlayer) {
          const vMag = Math.hypot(actor.vx, actor.vy);
          if (vMag > 30) {
            const tx = -push.ny;
            const ty = push.nx;
            const slideDot = (actor.vx * tx + actor.vy * ty) / vMag;
            if (Math.abs(slideDot) > 0.15) {
              actor.x += tx * Math.sign(slideDot) * vMag * 0.25 * dt;
              actor.y += ty * Math.sign(slideDot) * vMag * 0.25 * dt;
            }
          }
        }
      }
    }

    // Star Drop pickup by player (triggers mode-matched AMC 8 Challenge!)
    if (actor.isPlayer && !isDemo && world.starDrop.active) {
      const pickupR = actor.radius + world.starDrop.radius + 4;
      if (distSq(actor.x, actor.y, world.starDrop.x, world.starDrop.y) <= pickupR * pickupR) {
        world.starDrop.active = false;
        world.starDrop.spawnTimer = 13;
        world.pendingMathTrigger =
          world.mode === 'gem_grab'
            ? 'gem_vault'
            : world.mode === 'bounty'
              ? 'bounty_star'
              : world.mode === 'showdown'
                ? 'showdown_crate'
                : world.mode === 'heist'
                  ? 'heist_barrage'
                  : world.mode === 'boss_fight'
                    ? 'boss_shield'
                    : 'star_drop';
        pushSound(world, { type: 'pickup' });
      }
    }
  }

  // Update & collect Arena Pickups (Gems / Power Cubes / Bounty Star)
  for (const pk of world.pickups) {
    if (!pk.active) continue;
    pk.pulse += dt * 5;
    pk.x = clamp(pk.x + pk.vx * dt, 36, world.width - 36);
    pk.y = clamp(pk.y + pk.vy * dt, 36, world.height - 36);
    const drag = Math.pow(0.06, dt);
    pk.vx *= drag;
    pk.vy *= drag;

    for (const actor of world.actors) {
      if (!actor.alive || actor.isBoss) continue;
      const rSum = actor.radius + pk.radius + 6;
      if (distSq(actor.x, actor.y, pk.x, pk.y) <= rSum * rSum) {
        pk.active = false;
        if (pk.kind === 'gem') {
          actor.gemsHeld += 1;
          spawnFloatingText(world, actor.x, actor.y - 34, '+1 GEM', '#E9D5FF');
          spawnParticles(world, pk.x, pk.y, 10, '#C084FC', 60, 180, 4);
        } else if (pk.kind === 'bounty_star') {
          if (actor.team === 'blue') world.blueScore += 2;
          else world.redScore += 2;
          actor.bountyStars = Math.min(7, actor.bountyStars + 1);
          spawnFloatingText(world, actor.x, actor.y - 38, '+2★ CENTER STAR!', '#FDE047');
          spawnParticles(world, pk.x, pk.y, 16, '#FACC15', 80, 220, 5, 'confetti');
        } else {
          applyCubeBoost(actor, 1);
          spawnFloatingText(world, actor.x, actor.y - 34, '+1 POWER CUBE', '#86EFAC');
          spawnParticles(world, pk.x, pk.y, 10, '#4ADE80', 60, 180, 4);
        }
        pushSound(world, { type: 'pickup' });
        break;
      }
    }
  }
  if (world.pickups.length > 32) {
    world.pickups = world.pickups.filter((p) => p.active);
  }

  // Soft actor-actor separation
  for (let i = 0; i < world.actors.length; i++) {
    const a = world.actors[i];
    if (!a.alive) continue;
    for (let j = i + 1; j < world.actors.length; j++) {
      const b = world.actors[j];
      if (!b.alive) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const minD = a.radius + b.radius;
      if (d > 0.001 && d < minD) {
        const push = (minD - d) * 0.5;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }

  // Update projectiles
  for (const proj of world.projectiles) {
    if (!proj.active) continue;
    proj.prevX = proj.x;
    proj.prevY = proj.y;
    const step = Math.hypot(proj.vx * dt, proj.vy * dt);
    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;
    proj.remainingRange -= step;

    if (
      proj.remainingRange <= 0 ||
      proj.x < 10 ||
      proj.x > world.width - 10 ||
      proj.y < 10 ||
      proj.y > world.height - 10
    ) {
      proj.active = false;
      continue;
    }

    let hitWall = false;
    for (const obs of world.obstacles) {
      if (obs.destroyed || obs.kind === 'bush') continue;
      const hit = circleRectPushOut(proj.x, proj.y, proj.radius, obs);
      if (hit.hit) {
        if (obs.kind === 'crate' && (proj.breaksCrates || world.mode === 'showdown')) {
          if (proj.breaksCrates) {
            destroyCrate(world, obs);
          } else {
            obs.hp -= proj.damage;
            spawnParticles(world, proj.x, proj.y, 6, '#F59E0B', 60, 160, 3.5);
            if (obs.hp <= 0) destroyCrate(world, obs);
            else pushSound(world, { type: 'hit' });
          }
        } else {
          spawnParticles(world, proj.x, proj.y, 5, proj.color, 50, 150, 3);
        }
        hitWall = true;
        break;
      }
    }
    if (hitWall) {
      proj.active = false;
      continue;
    }

    // Heist mode: projectile collision with enemy Armored Trophy Safe
    if (world.mode === 'heist' && !isDemo) {
      const targetSafeX = proj.team === 'blue' ? RED_SAFE_X : BLUE_SAFE_X;
      const targetSafeY = world.height / 2;
      const rSum = proj.radius + HEIST_SAFE_RADIUS;
      if (distSq(proj.x, proj.y, targetSafeX, targetSafeY) <= rSum * rSum) {
        proj.active = false;
        const owner = world.actors.find((a) => a.id === proj.ownerId) ?? null;
        if (proj.team === 'blue') {
          world.redSafeHp = Math.max(0, world.redSafeHp - proj.damage);
          if (owner?.isPlayer) world.playerDamageDealt += proj.damage;
          spawnParticles(world, proj.x, proj.y, 10, '#FB923C', 70, 210, 4.5);
          spawnFloatingText(world, targetSafeX, targetSafeY - 48, `-${Math.round(proj.damage)}`, '#FDBA74');
          if (world.redSafeHp <= 0) {
            world.winner = 'blue';
            world.goalBannerText = 'ENEMY SAFE CRACKED!';
            world.goalFreezeTimer = 0.75;
            pushSound(world, { type: 'goal' });
          } else {
            const safeRatio = world.redSafeHp / Math.max(1, world.safeMaxHp);
            if (!world.pendingMathTrigger && !world.heistShield65Triggered && safeRatio <= 0.65) {
              world.heistShield65Triggered = true;
              world.pendingMathTrigger = 'heist_barrage';
              pushSound(world, { type: 'whistle' });
            } else if (!world.pendingMathTrigger && !world.heistShield30Triggered && safeRatio <= 0.3) {
              world.heistShield30Triggered = true;
              world.pendingMathTrigger = 'heist_barrage';
              pushSound(world, { type: 'whistle' });
            } else {
              pushSound(world, { type: 'crate' });
            }
          }
        } else {
          world.blueSafeHp = Math.max(0, world.blueSafeHp - proj.damage);
          spawnParticles(world, proj.x, proj.y, 10, '#38BDF8', 70, 210, 4.5);
          if (world.blueSafeHp <= 0) {
            world.winner = 'red';
            world.goalBannerText = 'OUR SAFE WAS CRACKED!';
            world.goalFreezeTimer = 0.75;
            pushSound(world, { type: 'miss' });
          } else {
            pushSound(world, { type: 'crate' });
          }
        }
        continue;
      }
    }

    const owner = world.actors.find((a) => a.id === proj.ownerId) ?? null;
    for (const target of world.actors) {
      if (!target.alive) continue;
      if (owner ? !areOpponents(world, owner, target) : target.team === proj.team) continue;
      const rSum = proj.radius + target.radius;
      if (distSq(proj.x, proj.y, target.x, target.y) <= rSum * rSum) {
        const len = Math.hypot(proj.vx, proj.vy) || 1;
        const knock = proj.isSuper ? 360 : 120;
        applyDamage(world, owner, target, proj.damage, (proj.vx / len) * knock, (proj.vy / len) * knock);
        proj.active = false;
        break;
      }
    }
  }

  // Soccer ball physics run ONLY in Brawl Ball mode
  if (world.mode !== 'brawl_ball') return;

  const ball = world.ball;
  if (ball.pickupCooldown > 0) ball.pickupCooldown = Math.max(0, ball.pickupCooldown - dt);

  if (ball.ownerId) {
    const carrier = world.actors.find((a) => a.id === ball.ownerId && a.alive);
    if (!carrier) {
      ball.ownerId = null;
    } else {
      ball.x = carrier.x + Math.cos(carrier.angle) * (carrier.radius + ball.radius - 2);
      ball.y = carrier.y + Math.sin(carrier.angle) * (carrier.radius + ball.radius - 2);
      ball.vx = carrier.vx;
      ball.vy = carrier.vy;
      ball.spinAngle += Math.hypot(carrier.vx, carrier.vy) * dt * 0.04;
    }
  } else {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    const drag = Math.pow(0.24, dt);
    ball.vx *= drag;
    ball.vy *= drag;
    const spd = Math.hypot(ball.vx, ball.vy);
    ball.spinAngle += spd * dt * 0.03;

    if (ball.isSuperShot && spd > 220) {
      spawnParticles(world, ball.x, ball.y, 1, '#FBBF24', 10, 50, 5);
    }
    if (spd < 180) {
      ball.isSuperShot = false;
    }

    if (ball.y < ball.radius + 16) {
      ball.y = ball.radius + 16;
      ball.vy = Math.abs(ball.vy) * 0.78;
    } else if (ball.y > world.height - ball.radius - 16) {
      ball.y = world.height - ball.radius - 16;
      ball.vy = -Math.abs(ball.vy) * 0.78;
    }

    const inGoalY = ball.y > world.goalTop + 8 && ball.y < world.goalBottom - 8;
    if (ball.x < ball.radius + 16) {
      if (inGoalY) {
        if (!isDemo) {
          if (world.clutchSavesLeft > 0) {
            world.clutchSavesLeft -= 1;
            ball.x = ball.radius + 20;
            ball.vx = 0;
            ball.vy = 0;
            world.pendingMathTrigger = 'clutch_save';
            pushSound(world, { type: 'whistle' });
            return;
          }
          scoreGoal(world, 'red');
          return;
        } else {
          resetPositionsAfterGoal(world);
          return;
        }
      } else {
        ball.x = ball.radius + 16;
        ball.vx = Math.abs(ball.vx) * 0.78;
      }
    } else if (ball.x > world.width - ball.radius - 16) {
      if (inGoalY) {
        if (!isDemo) {
          ball.x = world.width - ball.radius - 20;
          ball.vx = 0;
          ball.vy = 0;
          world.pendingMathTrigger = 'goal_shot';
          pushSound(world, { type: 'whistle' });
          return;
        } else {
          resetPositionsAfterGoal(world);
          return;
        }
      } else {
        ball.x = world.width - ball.radius - 16;
        ball.vx = -Math.abs(ball.vx) * 0.78;
      }
    }

    for (const obs of world.obstacles) {
      if (obs.destroyed || obs.kind === 'bush') continue;
      const hit = circleRectPushOut(ball.x, ball.y, ball.radius, obs);
      if (hit.hit) {
        if (obs.kind === 'crate' && ball.isSuperShot) {
          destroyCrate(world, obs);
          world.shakeTrauma = Math.min(1, world.shakeTrauma + 0.35);
        } else {
          ball.x = hit.x;
          ball.y = hit.y;
          const dot = ball.vx * hit.nx + ball.vy * hit.ny;
          if (dot < 0) {
            ball.vx = (ball.vx - 2 * dot * hit.nx) * 0.78;
            ball.vy = (ball.vy - 2 * dot * hit.ny) * 0.78;
          }
        }
      }
    }

    if (ball.pickupCooldown <= 0) {
      for (const actor of world.actors) {
        if (!actor.alive) continue;
        const pickupR = actor.radius + ball.radius + 4;
        if (distSq(actor.x, actor.y, ball.x, ball.y) <= pickupR * pickupR) {
          ball.ownerId = actor.id;
          ball.isSuperShot = false;
          ball.lastTouchTeam = actor.team;
          break;
        }
      }
    }
  }
}

export function extractHudSnapshot(world: BrawlWorld): BrawlHudSnapshot {
  const player = world.actors.find((a) => a.isPlayer) ?? world.actors[0];
  const boss = world.actors.find((a) => a.isBoss);
  const blueGems = world.mode === 'gem_grab' ? getTeamGems(world, 'blue') : 0;
  const redGems = world.mode === 'gem_grab' ? getTeamGems(world, 'red') : 0;
  const aliveCount = world.actors.filter((a) => a.alive).length;

  return {
    mode: world.mode,
    phase: world.phase,
    blueScore: world.blueScore,
    redScore: world.redScore,
    matchTime: Math.ceil(world.matchTime),
    overtime: world.overtime,
    hp: Math.round(player.hp),
    maxHp: Math.round(player.maxHp),
    ammo: Math.floor(player.ammo * 4) / 4,
    superCharge: Math.floor(player.superCharge),
    hypercharged: player.hyperchargeTimer > 0,
    playerAlive: player.alive,
    respawnSeconds: Math.ceil(player.respawnTimer),
    hasBall: world.mode === 'brawl_ball' && world.ball.ownerId === player.id,
    starDropReady: world.starDrop.active,
    goalBannerText: world.goalBannerText,
    kos: world.playerKos,
    damageDealt: Math.round(world.playerDamageDealt),
    mathSolvedInMatch: world.mathSolvedInMatch,
    nextMathSeconds: Math.ceil(world.mathCheckpointTimer),
    clutchSavesLeft: world.clutchSavesLeft,
    blueGems,
    redGems,
    gemCountdownTeam: world.gemCountdownTeam,
    gemCountdownSeconds: Math.ceil(world.gemCountdownTimer),
    aliveCount,
    playerCubes: player.powerCubes,
    showdownRank: world.showdownRank,
    blueSafeHp: Math.round(world.blueSafeHp),
    redSafeHp: Math.round(world.redSafeHp),
    safeMaxHp: world.safeMaxHp,
    bossHp: boss ? Math.round(boss.hp) : 0,
    bossMaxHp: boss ? Math.round(boss.maxHp) : BOSS_MAX_HP,
    bossPhase: world.bossPhase,
    winner: world.winner,
  };
}
