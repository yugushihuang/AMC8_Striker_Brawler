import { AMCQuestion, Difficulty, QUESTIONS, TOPICS, Topic } from '../data/questions';

export type MatchMode =
  | 'league'
  | 'easy'
  | 'medium'
  | 'hard'
  | 'exam'
  | 'full_mock'
  | 'vault'
  | 'single'
  | 'syllabus_unit';

export type HonorRollDivision = 'adaptive' | 'easy' | 'medium' | 'hard';

export interface HonorRollReadiness {
  projectedScore: number; // 0..25
  targetScore: number; // 19 (Top 5% Honor Roll benchmark)
  tierLabel: 'Building Base' | 'Achievement Track' | 'Honor Roll Ready' | 'Distinguished HR';
  easySolved: number;
  easyTotal: number;
  mediumSolved: number;
  mediumTotal: number;
  hardSolved: number;
  hardTotal: number;
  weakestTopic: Topic;
  topicStats: Array<{
    topic: Topic;
    solved: number;
    total: number;
    pct: number;
  }>;
}

export function computeHonorRollReadiness(
  state: PlayerState,
  allQuestions: readonly AMCQuestion[] = QUESTIONS
): HonorRollReadiness {
  const solvedSet = new Set(state.solvedIds);
  const easyPool = allQuestions.filter((q) => q.difficulty === 'easy');
  const medPool = allQuestions.filter((q) => q.difficulty === 'medium');
  const hardPool = allQuestions.filter((q) => q.difficulty === 'hard');

  const easySolved = easyPool.filter((q) => solvedSet.has(q.id)).length;
  const mediumSolved = medPool.filter((q) => solvedSet.has(q.id)).length;
  const hardSolved = hardPool.filter((q) => solvedSet.has(q.id)).length;

  // Projected AMC 8 score out of 25: weighted by real exam blueprint (10 easy + 8 med + 7 hard).
  // Reaches full tier credit at ~15 solved per tier so progress feels tangible yet rigorous.
  const easyFactor = Math.min(1, easySolved / Math.min(14, Math.max(1, easyPool.length)));
  const medFactor = Math.min(1, mediumSolved / Math.min(14, Math.max(1, medPool.length)));
  const hardFactor = Math.min(1, hardSolved / Math.min(14, Math.max(1, hardPool.length)));
  const accMult = state.attempts >= 5 ? 0.65 + 0.35 * (state.goals / Math.max(1, state.attempts)) : 1;

  const projectedScore = Math.min(
    25,
    Math.round((easyFactor * 10 + medFactor * 8 + hardFactor * 7) * accMult)
  );

  let tierLabel: HonorRollReadiness['tierLabel'] = 'Building Base';
  if (projectedScore >= 22) tierLabel = 'Distinguished HR';
  else if (projectedScore >= 19) tierLabel = 'Honor Roll Ready';
  else if (projectedScore >= 14) tierLabel = 'Achievement Track';

  const topicStats = TOPICS.map((topic) => {
    const pool = allQuestions.filter((q) => q.topic === topic);
    const solved = pool.filter((q) => solvedSet.has(q.id)).length;
    const pct = pool.length > 0 ? Math.round((solved / pool.length) * 100) : 0;
    return { topic, solved, total: pool.length, pct };
  });

  const sortedTopics = [...topicStats].sort((a, b) => a.pct - b.pct);
  const weakestTopic = sortedTopics[0]?.topic ?? 'Geometry';

  return {
    projectedScore,
    targetScore: 19,
    tierLabel,
    easySolved,
    easyTotal: easyPool.length,
    mediumSolved,
    mediumTotal: medPool.length,
    hardSolved,
    hardTotal: hardPool.length,
    weakestTopic,
    topicStats,
  };
}

export function pickAdaptiveBrawlQuestion(
  allQuestions: readonly AMCQuestion[],
  division: HonorRollDivision,
  missedIds: readonly string[],
  solvedIds: readonly string[],
  lastId: string | null,
  weakestTopic?: Topic,
  rng: () => number = Math.random
): AMCQuestion {
  const filterByDiv = (list: readonly AMCQuestion[]): AMCQuestion[] => {
    if (division === 'adaptive') return [...list];
    return list.filter((q) => q.difficulty === division);
  };

  const candidates = filterByDiv(allQuestions);
  const pool = candidates.length > 0 ? candidates : [...allQuestions];
  const notLast = (q: AMCQuestion) => q.id !== lastId;

  // 1. Prioritize missed questions (spaced repetition VAR remediation)
  const missed = pool.filter((q) => missedIds.includes(q.id) && notLast(q));
  if (missed.length > 0 && rng() < 0.45) {
    return missed[Math.floor(rng() * missed.length)];
  }

  // 2. In adaptive mode, steer toward weakest topic & unsolved Honor Roll problems
  const unsolved = pool.filter((q) => !solvedIds.includes(q.id) && notLast(q));
  if (unsolved.length > 0) {
    if (division === 'adaptive' && weakestTopic && rng() < 0.5) {
      const weakUnsolved = unsolved.filter((q) => q.topic === weakestTopic);
      if (weakUnsolved.length > 0) {
        return weakUnsolved[Math.floor(rng() * weakUnsolved.length)];
      }
    }
    return unsolved[Math.floor(rng() * unsolved.length)];
  }

  const fallback = pool.filter(notLast);
  return fallback[Math.floor(rng() * fallback.length)] ?? pool[0];
}

export type BrawlGameMode =
  | 'brawl_ball'
  | 'gem_grab'
  | 'bounty'
  | 'showdown'
  | 'heist'
  | 'boss_fight';

export type UnlockTierRequirement = 'any' | 'medium_plus' | 'hard_only';

export interface BrawlModeUnlockRule {
  id: BrawlGameMode;
  title: string;
  subtitle: string;
  objective: string;
  minAccuracy: number; // 0..100
  minSolved: number;
  requiredTier: UnlockTierRequirement;
  minDomains: number; // 0..5 official AMC 8 syllabus topics
  tierBadge: string;
  accentColor: string;
}

export const BRAWL_MODE_RULES: readonly BrawlModeUnlockRule[] = [
  {
    id: 'brawl_ball',
    title: 'Brawl Ball 3v3',
    subtitle: '3v3 Soccer',
    objective: 'First team to 2 goals wins.',
    minAccuracy: 0,
    minSolved: 0,
    requiredTier: 'any',
    minDomains: 0,
    tierBadge: 'Open',
    accentColor: '#10B981',
  },
  {
    id: 'gem_grab',
    title: 'Gem Grab',
    subtitle: '3v3 Gem Hunt',
    objective: 'Hold 10 Star Gems for 15 seconds.',
    minAccuracy: 65,
    minSolved: 3,
    requiredTier: 'any',
    minDomains: 0,
    tierBadge: 'Any Tier',
    accentColor: '#A855F7',
  },
  {
    id: 'bounty',
    title: 'Bounty',
    subtitle: '3v3 Star Hunt',
    objective: 'Collect overhead stars — first to 20★ wins.',
    minAccuracy: 70,
    minSolved: 3,
    requiredTier: 'medium_plus',
    minDomains: 2,
    tierBadge: '#11–18',
    accentColor: '#38BDF8',
  },
  {
    id: 'showdown',
    title: 'Solo Showdown',
    subtitle: '6-Player Arena',
    objective: 'Last player standing wins.',
    minAccuracy: 75,
    minSolved: 6,
    requiredTier: 'medium_plus',
    minDomains: 3,
    tierBadge: '#11–18',
    accentColor: '#F59E0B',
  },
  {
    id: 'heist',
    title: 'Heist',
    subtitle: '3v3 Safe Battle',
    objective: 'Break the other team’s Trophy Safe first.',
    minAccuracy: 75,
    minSolved: 3,
    requiredTier: 'hard_only',
    minDomains: 4,
    tierBadge: '#19–25',
    accentColor: '#F97316',
  },
  {
    id: 'boss_fight',
    title: 'Boss Fight',
    subtitle: '3v1 Robo-Keeper',
    objective: 'Team up to defeat the Robo-Keeper.',
    minAccuracy: 80,
    minSolved: 6,
    requiredTier: 'hard_only',
    minDomains: 5,
    tierBadge: '#19–25',
    accentColor: '#F43F5E',
  },
] as const;

export interface ModeUnlockStatus {
  rule: BrawlModeUnlockRule;
  unlocked: boolean;
  accuracyMet: boolean;
  solvedMet: boolean;
  domainsMet: boolean;
  currentAccuracy: number;
  currentSolved: number;
  currentDomains: number;
  tierSolvedLabel: string;
  requirementLabel: string;
}

export type BadgeId =
  | 'first_goal'
  | 'hat_trick'
  | 'comeback'
  | 'geo_sniper'
  | 'boss_slayer'
  | 'clean_sheet';

export interface RankTier {
  name: string;
  minXp: number;
}

export interface BadgeDef {
  id: BadgeId;
  title: string;
  desc: string;
  iconKey: 'goal' | 'flame' | 'rotate' | 'compass' | 'crown' | 'shield';
}

export interface PlayerState {
  name: string;
  num: number;
  xp: number;
  goals: number;
  attempts: number;
  streak: number;
  bestStreak: number;
  comebacks: number;
  solvedIds: string[];
  missedIds: string[];
  badges: BadgeId[];
  unlockedModes: BrawlGameMode[];
  sound: boolean;
}

export interface MatchSession {
  mode: MatchMode;
  questions: AMCQuestion[];
  index: number;
  us: number;
  them: number;
  opponent: string;
  selected: number | null;
  answered: boolean;
  stepIdx: number;
  twinDone: boolean;
  timeLeft: number;
}

export interface MasteryGateState {
  required: boolean;
  conceptStepsDone: number;
  totalConceptSteps: number;
  conceptPassed: boolean;
  similarProblemPassed: boolean;
  canContinue: boolean;
  nextRequirement: 'done' | 'concept_check' | 'similar_problem';
}

export function evaluateMasteryGate(
  isWrong: boolean,
  conceptStepsDone: number,
  totalConceptSteps: number,
  similarProblemPassed: boolean
): MasteryGateState {
  const safeTotal = Math.max(1, totalConceptSteps);
  const safeDone = Math.max(0, Math.min(safeTotal, conceptStepsDone));

  if (!isWrong) {
    return {
      required: false,
      conceptStepsDone: safeDone,
      totalConceptSteps: safeTotal,
      conceptPassed: true,
      similarProblemPassed: true,
      canContinue: true,
      nextRequirement: 'done',
    };
  }

  const conceptPassed = safeDone >= safeTotal;
  const canContinue = conceptPassed && similarProblemPassed;
  const nextRequirement: MasteryGateState['nextRequirement'] = !conceptPassed
    ? 'concept_check'
    : !similarProblemPassed
      ? 'similar_problem'
      : 'done';

  return {
    required: true,
    conceptStepsDone: safeDone,
    totalConceptSteps: safeTotal,
    conceptPassed,
    similarProblemPassed,
    canContinue,
    nextRequirement,
  };
}

export const STORAGE_KEY = 'striker_amc8_v1';

export const RANKS: readonly RankTier[] = [
  { name: 'Youth Academy', minXp: 0 },
  { name: 'Varsity Striker', minXp: 150 },
  { name: 'Premier League Pro', minXp: 350 },
  { name: 'Golden Boot Winner', minXp: 650 },
  { name: 'AMC 8 Honor Roll Legend', minXp: 1200 },
] as const;

export const BADGES: readonly BadgeDef[] = [
  { id: 'first_goal', title: 'First Goal', desc: 'Score your first goal', iconKey: 'goal' },
  { id: 'hat_trick', title: 'Hat-Trick Hero', desc: '3 goals in a row', iconKey: 'flame' },
  { id: 'comeback', title: 'Comeback Kid', desc: "Nail a Coach's Twin Drill", iconKey: 'rotate' },
  { id: 'geo_sniper', title: 'Geometry Sniper', desc: 'Master 3 Geometry problems', iconKey: 'compass' },
  { id: 'boss_slayer', title: 'Boss Slayer', desc: 'Solve AMC 8 Problem #25', iconKey: 'crown' },
  { id: 'clean_sheet', title: 'Clean Sheet', desc: 'Win a 5-Q match 5–0', iconKey: 'shield' },
] as const;

export const OPPONENTS: readonly string[] = [
  'ALGEBRA UNITED',
  'GEOMETRY FC',
  'PROBABILITY ATHLETIC',
  'PRIME REAL',
  'CHAMPIONS XI',
] as const;

export const DEFAULT_PLAYER_STATE: PlayerState = {
  name: 'Jeremy',
  num: 19,
  xp: 0,
  goals: 0,
  attempts: 0,
  streak: 0,
  bestStreak: 0,
  comebacks: 0,
  solvedIds: [],
  missedIds: [],
  badges: [],
  unlockedModes: ['brawl_ball'],
  sound: true,
};

export function createDefaultState(): PlayerState {
  return {
    ...DEFAULT_PLAYER_STATE,
    solvedIds: [],
    missedIds: [],
    badges: [],
    unlockedModes: ['brawl_ball'],
  };
}

export function sanitizeLoadedState(parsed: unknown): PlayerState {
  const base = createDefaultState();
  if (!parsed || typeof parsed !== 'object') return base;
  const raw = parsed as Partial<PlayerState>;
  const validModeIds = new Set<BrawlGameMode>(BRAWL_MODE_RULES.map((r) => r.id));
  const rawModes = Array.isArray(raw.unlockedModes)
    ? raw.unlockedModes.filter((m): m is BrawlGameMode => validModeIds.has(m as BrawlGameMode))
    : [];
  const mergedModes: BrawlGameMode[] = Array.from(new Set<BrawlGameMode>(['brawl_ball', ...rawModes]));

  const isLegacyDefault = raw.name === 'Striker' && raw.num === 10;
  const loaded: PlayerState = {
    name:
      !isLegacyDefault && typeof raw.name === 'string' && raw.name.trim()
        ? raw.name.trim().slice(0, 16)
        : base.name,
    num:
      !isLegacyDefault &&
      typeof raw.num === 'number' &&
      Number.isInteger(raw.num) &&
      raw.num >= 1 &&
      raw.num <= 99
        ? raw.num
        : base.num,
    xp: typeof raw.xp === 'number' && raw.xp >= 0 ? Math.floor(raw.xp) : base.xp,
    goals: typeof raw.goals === 'number' && raw.goals >= 0 ? Math.floor(raw.goals) : base.goals,
    attempts: typeof raw.attempts === 'number' && raw.attempts >= 0 ? Math.floor(raw.attempts) : base.attempts,
    streak: typeof raw.streak === 'number' && raw.streak >= 0 ? Math.floor(raw.streak) : base.streak,
    bestStreak: typeof raw.bestStreak === 'number' && raw.bestStreak >= 0 ? Math.floor(raw.bestStreak) : base.bestStreak,
    comebacks: typeof raw.comebacks === 'number' && raw.comebacks >= 0 ? Math.floor(raw.comebacks) : base.comebacks,
    solvedIds: Array.isArray(raw.solvedIds) ? raw.solvedIds.filter((x): x is string => typeof x === 'string') : [],
    missedIds: Array.isArray(raw.missedIds) ? raw.missedIds.filter((x): x is string => typeof x === 'string') : [],
    badges: Array.isArray(raw.badges)
      ? raw.badges.filter((x): x is BadgeId => BADGES.some((b) => b.id === x))
      : [],
    unlockedModes: mergedModes,
    sound: typeof raw.sound === 'boolean' ? raw.sound : true,
  };
  return {
    ...loaded,
    unlockedModes: evaluateModeUnlocks(loaded),
  };
}

function countTierSolved(
  solvedIds: readonly string[],
  tier: UnlockTierRequirement,
  allQuestions: readonly AMCQuestion[] = QUESTIONS
): number {
  const solvedSet = new Set(solvedIds);
  if (tier === 'any') return solvedSet.size;
  if (tier === 'medium_plus') {
    return allQuestions.filter(
      (q) => (q.difficulty === 'medium' || q.difficulty === 'hard') && solvedSet.has(q.id)
    ).length;
  }
  return allQuestions.filter((q) => q.difficulty === 'hard' && solvedSet.has(q.id)).length;
}

function countCoveredDomains(
  solvedIds: readonly string[],
  allQuestions: readonly AMCQuestion[] = QUESTIONS
): number {
  const solvedSet = new Set(solvedIds);
  return TOPICS.filter((topic) =>
    allQuestions.some((q) => q.topic === topic && solvedSet.has(q.id))
  ).length;
}

export function evaluateModeUnlocks(
  state: PlayerState,
  allQuestions: readonly AMCQuestion[] = QUESTIONS
): BrawlGameMode[] {
  const unlocked = new Set<BrawlGameMode>(['brawl_ball', ...(state.unlockedModes ?? [])]);
  const acc = getAccuracyPercent(state.goals, state.attempts);
  const domainsCovered = countCoveredDomains(state.solvedIds, allQuestions);

  for (const rule of BRAWL_MODE_RULES) {
    const tierSolved = countTierSolved(state.solvedIds, rule.requiredTier, allQuestions);
    if (acc >= rule.minAccuracy && tierSolved >= rule.minSolved && domainsCovered >= rule.minDomains) {
      unlocked.add(rule.id);
    }
  }
  return Array.from(unlocked);
}

export function getModeUnlockStatuses(
  state: PlayerState,
  allQuestions: readonly AMCQuestion[] = QUESTIONS
): ModeUnlockStatus[] {
  const unlockedSet = new Set<BrawlGameMode>(evaluateModeUnlocks(state, allQuestions));
  const currentAccuracy = getAccuracyPercent(state.goals, state.attempts);
  const currentDomains = countCoveredDomains(state.solvedIds, allQuestions);

  return BRAWL_MODE_RULES.map((rule) => {
    const unlocked = unlockedSet.has(rule.id);
    const currentSolved = countTierSolved(state.solvedIds, rule.requiredTier, allQuestions);
    const accuracyMet = currentAccuracy >= rule.minAccuracy;
    const solvedMet = currentSolved >= rule.minSolved;
    const domainsMet = currentDomains >= rule.minDomains;
    const tierSolvedLabel =
      rule.requiredTier === 'hard_only'
        ? '#19–25'
        : rule.requiredTier === 'medium_plus'
          ? '#11–18+'
          : 'Solved';
    const requirementLabel =
      rule.minSolved === 0
        ? 'Unlocked from Start'
        : `${rule.minAccuracy}% Acc · ${rule.minSolved} ${tierSolvedLabel}${rule.minDomains > 0 ? ` · ${rule.minDomains}/5 Topics` : ''}`;
    return {
      rule,
      unlocked,
      accuracyMet,
      solvedMet,
      domainsMet,
      currentAccuracy,
      currentSolved,
      currentDomains,
      tierSolvedLabel,
      requirementLabel,
    };
  });
}

export function getXpForDifficulty(difficulty: Difficulty): number {
  if (difficulty === 'hard') return 45;
  if (difficulty === 'medium') return 30;
  return 20;
}

export interface RankProgress {
  current: RankTier;
  next: RankTier | null;
  progressPercent: number;
  xpRemaining: number;
}

export function getRankProgress(xp: number): RankProgress {
  let current = RANKS[0];
  let next: RankTier | null = RANKS[1];

  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) {
      current = RANKS[i];
      next = RANKS[i + 1] ?? null;
    }
  }

  if (!next) {
    return {
      current,
      next: null,
      progressPercent: 100,
      xpRemaining: 0,
    };
  }

  const span = next.minXp - current.minXp;
  const earned = xp - current.minXp;
  const progressPercent = Math.min(100, Math.max(0, Math.round((earned / span) * 100)));

  return {
    current,
    next,
    progressPercent,
    xpRemaining: Math.max(0, next.minXp - xp),
  };
}

export function getAccuracyPercent(goals: number, attempts: number): number {
  if (attempts <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((goals / attempts) * 100)));
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildMatchPool(
  mode: MatchMode,
  allQuestions: readonly AMCQuestion[],
  missedIds: readonly string[],
  singleQuestionId?: string,
  rng: () => number = Math.random,
  recentIds: readonly string[] = []
): { questions: AMCQuestion[]; timedSeconds: number } {
  const recentSet = new Set<string>(recentIds);
  const pickFresh = (pool: readonly AMCQuestion[], count: number): AMCQuestion[] => {
    const fresh = shuffleArray(pool.filter((q) => !recentSet.has(q.id)), rng);
    if (fresh.length >= count) return fresh.slice(0, count);
    const recent = shuffleArray(pool.filter((q) => recentSet.has(q.id)), rng);
    return [...fresh, ...recent].slice(0, count);
  };

  if (mode === 'single' && singleQuestionId) {
    return {
      questions: allQuestions.filter((q) => q.id === singleQuestionId),
      timedSeconds: 0,
    };
  }

  if (mode === 'easy') {
    return {
      questions: pickFresh(
        allQuestions.filter((q) => q.difficulty === 'easy'),
        5
      ),
      timedSeconds: 0,
    };
  }

  if (mode === 'medium') {
    return {
      questions: pickFresh(
        allQuestions.filter((q) => q.difficulty === 'medium'),
        5
      ),
      timedSeconds: 0,
    };
  }

  if (mode === 'hard') {
    return {
      questions: pickFresh(
        allQuestions.filter((q) => q.difficulty === 'hard'),
        5
      ),
      timedSeconds: 0,
    };
  }

  if (mode === 'vault') {
    return {
      questions: shuffleArray(
        allQuestions.filter((q) => missedIds.includes(q.id)),
        rng
      ),
      timedSeconds: 0,
    };
  }

  if (mode === 'full_mock') {
    // Official MAA AMC 8 blueprint: 25 questions in 40:00 (10 easy + 8 medium + 7 hard)
    const easy = pickFresh(allQuestions.filter((q) => q.difficulty === 'easy'), 10);
    const med = pickFresh(allQuestions.filter((q) => q.difficulty === 'medium'), 8);
    const hard = pickFresh(allQuestions.filter((q) => q.difficulty === 'hard'), 7);
    return {
      questions: [...easy, ...med, ...hard],
      timedSeconds: 40 * 60,
    };
  }

  if (mode === 'exam') {
    const easy = pickFresh(allQuestions.filter((q) => q.difficulty === 'easy'), 4);
    const med = pickFresh(allQuestions.filter((q) => q.difficulty === 'medium'), 3);
    const hard = pickFresh(allQuestions.filter((q) => q.difficulty === 'hard'), 3);
    return {
      questions: [...easy, ...med, ...hard],
      timedSeconds: 16 * 60,
    };
  }

  // Default balanced 5-question league match
  const easy = pickFresh(allQuestions.filter((q) => q.difficulty === 'easy'), 2);
  const med = pickFresh(allQuestions.filter((q) => q.difficulty === 'medium'), 2);
  const hard = pickFresh(allQuestions.filter((q) => q.difficulty === 'hard'), 1);
  return {
    questions: [...easy, ...med, ...hard],
    timedSeconds: 0,
  };
}

export function evaluateBadges(
  state: PlayerState,
  solvedQuestion?: AMCQuestion,
  allQuestions: readonly AMCQuestion[] = QUESTIONS
): BadgeId[] {
  const badges = new Set<BadgeId>(state.badges);
  if (state.goals >= 1) badges.add('first_goal');
  if (state.streak >= 3) badges.add('hat_trick');
  if (state.comebacks >= 1) badges.add('comeback');
  if (solvedQuestion?.id === '2024-25' || state.solvedIds.includes('2024-25')) {
    badges.add('boss_slayer');
  }
  const geoSolved = allQuestions.filter(
    (q) => q.topic === 'Geometry' && state.solvedIds.includes(q.id)
  ).length;
  if (geoSolved >= 3) badges.add('geo_sniper');
  return Array.from(badges);
}

export function applyShotResult(
  state: PlayerState,
  question: AMCQuestion,
  selectedIndex: number,
  allQuestions: readonly AMCQuestion[] = QUESTIONS
): {
  nextState: PlayerState;
  isCorrect: boolean;
  xpGain: number;
  newlyUnlockedModes: BrawlGameMode[];
} {
  const prevModes = new Set<BrawlGameMode>(state.unlockedModes ?? ['brawl_ball']);
  const isCorrect = selectedIndex === question.answer;
  if (isCorrect) {
    const xpGain = getXpForDifficulty(question.difficulty);
    const nextStreak = state.streak + 1;
    const nextSolved = state.solvedIds.includes(question.id)
      ? state.solvedIds
      : [...state.solvedIds, question.id];
    const nextMissed = state.missedIds.filter((id) => id !== question.id);

    const draft: PlayerState = {
      ...state,
      attempts: state.attempts + 1,
      goals: state.goals + 1,
      streak: nextStreak,
      bestStreak: Math.max(state.bestStreak, nextStreak),
      xp: state.xp + xpGain,
      solvedIds: nextSolved,
      missedIds: nextMissed,
    };

    const nextUnlocked = evaluateModeUnlocks(draft);
    const newlyUnlockedModes = nextUnlocked.filter((m) => !prevModes.has(m));

    return {
      nextState: {
        ...draft,
        badges: evaluateBadges(draft, question, allQuestions),
        unlockedModes: nextUnlocked,
      },
      isCorrect: true,
      xpGain,
      newlyUnlockedModes,
    };
  }

  const nextMissed = state.missedIds.includes(question.id)
    ? state.missedIds
    : [...state.missedIds, question.id];

  return {
    nextState: {
      ...state,
      attempts: state.attempts + 1,
      streak: 0,
      missedIds: nextMissed,
    },
    isCorrect: false,
    xpGain: 0,
    newlyUnlockedModes: [],
  };
}

export function applyTwinDrillSuccess(
  state: PlayerState,
  isComeback: boolean,
  allQuestions: readonly AMCQuestion[] = QUESTIONS
): PlayerState {
  const draft: PlayerState = {
    ...state,
    xp: state.xp + 20,
    comebacks: isComeback ? state.comebacks + 1 : state.comebacks,
  };
  return {
    ...draft,
    badges: evaluateBadges(draft, undefined, allQuestions),
  };
}

export function applyMatchCompletionBadges(
  state: PlayerState,
  questionCount: number,
  usScore: number,
  themScore: number
): PlayerState {
  if (questionCount >= 5 && usScore === questionCount && themScore === 0) {
    if (!state.badges.includes('clean_sheet')) {
      return {
        ...state,
        badges: [...state.badges, 'clean_sheet'],
      };
    }
  }
  return state;
}

export function validateProfileInput(
  rawName: string,
  rawNum: string
): { valid: true; name: string; num: number } | { valid: false; error: string } {
  const trimmed = rawName.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a player name (1–16 characters).' };
  }
  const parsed = Number(rawNum);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 99) {
    return { valid: false, error: 'Jersey number must be a whole number from 1 to 99.' };
  }
  return { valid: true, name: trimmed.slice(0, 16), num: parsed };
}
