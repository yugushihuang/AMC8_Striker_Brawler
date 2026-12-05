import { BrawlGameMode } from '../utils/gameEngine';

export type GamePhase = 'title' | 'playing' | 'paused' | 'math' | 'gameover';

export type MathTriggerReason =
  | 'goal_shot'
  | 'clutch_save'
  | 'star_drop'
  | 'manual_super'
  | 'match_checkpoint'
  | 'gem_vault'
  | 'bounty_star'
  | 'showdown_crate'
  | 'heist_barrage'
  | 'boss_shield';

export type Team = 'blue' | 'red';

export type BrawlerId = 'striker' | 'blitz' | 'keeper';

export type EnemyArchetype = 'chaser' | 'sniper' | 'charger' | 'boss';

export interface BrawlerSpec {
  id: BrawlerId;
  name: string;
  role: string;
  tagline: string;
  maxHp: number;
  speed: number;
  damage: number;
  reloadTime: number;
  projectileSpeed: number;
  projectileCount: number;
  spreadAngle: number;
  range: number;
  accentColor: string;
  secondaryColor: string;
  superDesc: string;
}

export const BRAWLERS: Record<BrawlerId, BrawlerSpec> = {
  striker: {
    id: 'striker',
    name: 'EL STRIKER',
    role: 'All-Round Forward',
    tagline: '3-round power burst · Wall-breaking Super Volley',
    maxHp: 4200,
    speed: 275,
    damage: 720,
    reloadTime: 1.15,
    projectileSpeed: 740,
    projectileCount: 1,
    spreadAngle: 0,
    range: 420,
    accentColor: '#38BDF8',
    secondaryColor: '#0284C7',
    superDesc: 'Mega Volley (breaks crates)',
  },
  blitz: {
    id: 'blitz',
    name: 'BLITZ',
    role: 'Speed Winger',
    tagline: 'Rapid 3-pellet spread · Turbo Dash Tackle',
    maxHp: 3500,
    speed: 325,
    damage: 410,
    reloadTime: 0.95,
    projectileSpeed: 780,
    projectileCount: 3,
    spreadAngle: 0.28,
    range: 330,
    accentColor: '#34D399',
    secondaryColor: '#059669',
    superDesc: 'Turbo Dash + Shock Kick',
  },
  keeper: {
    id: 'keeper',
    name: 'TITAN KEEPER',
    role: 'Heavy Defender',
    tagline: 'High HP & knockback cannon · Shockwave Stomp',
    maxHp: 5600,
    speed: 245,
    damage: 1050,
    reloadTime: 1.35,
    projectileSpeed: 640,
    projectileCount: 1,
    spreadAngle: 0,
    range: 340,
    accentColor: '#F59E0B',
    secondaryColor: '#B45309',
    superDesc: 'Area Shockwave Stomp',
  },
};

export const BRAWLER_LIST: BrawlerSpec[] = [
  BRAWLERS.striker,
  BRAWLERS.blitz,
  BRAWLERS.keeper,
];

export interface ArenaObstacle {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'wall' | 'crate' | 'bush';
  hp: number;
  maxHp?: number;
  destroyed: boolean;
}

export interface ArenaPickup {
  id: string;
  kind: 'gem' | 'cube' | 'bounty_star';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  pulse: number;
  active: boolean;
}

export interface Actor {
  id: string;
  name: string;
  team: Team;
  isPlayer: boolean;
  isBoss?: boolean;
  brawlerId: BrawlerId;
  archetype?: EnemyArchetype;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  hp: number;
  maxHp: number;
  ghostHp: number;
  ammo: number;
  maxAmmo: number;
  reloadTime: number;
  superCharge: number; // 0..100
  speed: number;
  damage: number;
  alive: boolean;
  respawnTimer: number;
  koTimer: number;
  koDirX: number;
  koDirY: number;
  hitFlash: number;
  invulnTimer: number;
  hyperchargeTimer: number;
  stunTimer: number;
  dashTimer: number;
  dashVx: number;
  dashVy: number;
  attackCooldown: number;
  // Mode-specific holdings
  gemsHeld: number;
  powerCubes: number;
  bountyStars: number;
  // Windup telegraph state (for enemy attacks, chargers & boss)
  telegraphTimer: number;
  telegraphDuration: number;
  telegraphAngle: number;
  telegraphKind: 'none' | 'shot' | 'charge' | 'boss_fan';
  // Movement animation & Brawl Stars regen
  stridePhase: number;
  squashX: number;
  squashY: number;
  inBush: boolean;
  timeSinceCombat: number;
  regenTickAccum: number;
}

export interface SoccerBall {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  ownerId: string | null;
  pickupCooldown: number;
  isSuperShot: boolean;
  spinAngle: number;
  lastTouchTeam: Team | null;
}

export interface Projectile {
  active: boolean;
  team: Team;
  ownerId: string;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  remainingRange: number;
  isSuper: boolean;
  breaksCrates: boolean;
  color: string;
}

export interface StarDrop {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  pulse: number;
  spawnTimer: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'spark' | 'dust' | 'ring' | 'confetti';
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  // Analog joystick vector in [-1, 1] (used by iPad/mobile & on-screen Move Stick)
  moveAxisX: number;
  moveAxisY: number;
  // Pointer world aim (used by desktop mouse)
  mouseWorldX: number;
  mouseWorldY: number;
  // Touch aim joystick state (Brawl Stars drag-to-aim right sticks)
  usePointerAim: boolean;
  aimStickActive: boolean;
  aimStickAngle: number;
  aimStickIsSuper: boolean;
  aimStickCanceled: boolean;
  // Edge-triggered one-shot actions
  fireJustPressed: boolean;
  superJustPressed: boolean;
  autoFireJustPressed: boolean;
  autoSuperJustPressed: boolean;
  fireBufferTimer: number;
  superBufferTimer: number;
  autoFireBufferTimer: number;
  autoSuperBufferTimer: number;
}

export interface SoundEvent {
  type: 'shoot' | 'super' | 'hit' | 'kick' | 'crate' | 'ko' | 'goal' | 'miss' | 'pickup' | 'whistle';
  pitchJitter?: number;
}

export interface BrawlHudSnapshot {
  mode: BrawlGameMode;
  phase: GamePhase;
  blueScore: number;
  redScore: number;
  matchTime: number;
  overtime: boolean;
  hp: number;
  maxHp: number;
  ammo: number;
  superCharge: number;
  hypercharged: boolean;
  playerAlive: boolean;
  respawnSeconds: number;
  hasBall: boolean;
  starDropReady: boolean;
  goalBannerText: string | null;
  kos: number;
  damageDealt: number;
  mathSolvedInMatch: number;
  nextMathSeconds: number;
  clutchSavesLeft: number;
  // Gem Grab state
  blueGems: number;
  redGems: number;
  gemCountdownTeam: Team | null;
  gemCountdownSeconds: number;
  // Solo Showdown state
  aliveCount: number;
  playerCubes: number;
  showdownRank: number;
  // Heist state
  blueSafeHp: number;
  redSafeHp: number;
  safeMaxHp: number;
  // Boss Fight state
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
  winner: Team | 'draw' | null;
}

export interface BrawlWorld {
  mode: BrawlGameMode;
  playerNum: number;
  width: number;
  height: number;
  goalTop: number;
  goalBottom: number;
  goalDepth: number;
  phase: GamePhase;
  blueScore: number;
  redScore: number;
  goalsToWin: number;
  matchTime: number;
  overtimeTimer: number;
  elapsedTime: number;
  overtime: boolean;
  goalFreezeTimer: number;
  goalBannerText: string | null;
  hitstopTimer: number;
  shakeTrauma: number;
  actors: Actor[];
  ball: SoccerBall;
  obstacles: ArenaObstacle[];
  pickups: ArenaPickup[];
  projectiles: Projectile[];
  particles: Particle[];
  particleCursor: number;
  floatingTexts: FloatingText[];
  starDrop: StarDrop;
  // Mode-specific arena state
  gemSpawnTimer: number;
  gemCountdownTeam: Team | null;
  gemCountdownTimer: number;
  gemVault5Triggered: boolean;
  gemVault10Triggered: boolean;
  bountySurge6Triggered: boolean;
  bountySurge14Triggered: boolean;
  showdownFinal3Triggered: boolean;
  heistShield65Triggered: boolean;
  heistShield30Triggered: boolean;
  stormInset: number; // Solo Showdown poison cloud margin (px from each edge)
  showdownRank: number;
  // Heist safes
  blueSafeHp: number;
  redSafeHp: number;
  safeMaxHp: number;
  bossShield70Triggered: boolean;
  bossShield35Triggered: boolean;
  bossPhase: number;
  winner: Team | 'draw' | null;
  playerKos: number;
  playerDamageDealt: number;
  mathSolvedInMatch: number;
  mathCheckpointTimer: number;
  clutchSavesLeft: number;
  attackTokens: number;
  pendingSounds: SoundEvent[];
  pendingMathTrigger: MathTriggerReason | null;
}

export const ARENA_WIDTH = 1400;
export const ARENA_HEIGHT = 860;
export const GOAL_HEIGHT = 240;
export const GOAL_DEPTH = 64;
export const MATCH_DURATION = 120; // 2:00 Brawl Ball regulation
export const OVERTIME_MAX_DURATION = 45; // Cap sudden-death overtime so matches never loop forever
export const MATH_FIRST_CHECKPOINT = 18; // First mandatory AMC 8 checkpoint in any game mode (seconds)
export const MATH_CHECKPOINT_INTERVAL = 25; // Recurring mandatory AMC 8 checkpoint interval (seconds)
export const GOALS_TO_WIN = 2;
export const PASSIVE_SUPER_CAP = 75; // Solve an AMC 8 challenge to unlock 100% Super!
export const GEMS_TO_WIN = 10;
export const GEM_COUNTDOWN_DURATION = 15;
export const BOUNTY_STARS_TO_WIN = 20;
export const HEIST_SAFE_MAX_HP = 18000;
export const HEIST_SAFE_RADIUS = 46;
export const BLUE_SAFE_X = 125;
export const RED_SAFE_X = ARENA_WIDTH - 125;
export const BOSS_MAX_HP = 24000;

