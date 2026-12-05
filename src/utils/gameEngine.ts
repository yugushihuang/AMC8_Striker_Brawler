import { AMCQuestion, Difficulty, QUESTIONS } from '../data/questions';

export type MatchMode = 'league' | 'easy' | 'hard' | 'exam' | 'vault' | 'single';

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

export const STORAGE_KEY = 'striker_amc8_v1';

export const RANKS: readonly RankTier[] = [
  { name: 'Youth Academy', minXp: 0 },
  { name: 'Varsity Striker', minXp: 150 },
  { name: 'Premier League Pro', minXp: 350 },
  { name: 'Golden Boot Winner', minXp: 650 },
  { name: 'World Cup Legend', minXp: 1000 },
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
  name: 'Striker',
  num: 10,
  xp: 0,
  goals: 0,
  attempts: 0,
  streak: 0,
  bestStreak: 0,
  comebacks: 0,
  solvedIds: [],
  missedIds: [],
  badges: [],
  sound: true,
};

export function createDefaultState(): PlayerState {
  return {
    ...DEFAULT_PLAYER_STATE,
    solvedIds: [],
    missedIds: [],
    badges: [],
  };
}

export function sanitizeLoadedState(parsed: unknown): PlayerState {
  const base = createDefaultState();
  if (!parsed || typeof parsed !== 'object') return base;
  const raw = parsed as Partial<PlayerState>;
  return {
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 16) : base.name,
    num: typeof raw.num === 'number' && Number.isInteger(raw.num) && raw.num >= 1 && raw.num <= 99 ? raw.num : base.num,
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
    sound: typeof raw.sound === 'boolean' ? raw.sound : true,
  };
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
  return Math.round((goals / attempts) * 100);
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
  rng: () => number = Math.random
): { questions: AMCQuestion[]; timedSeconds: number } {
  if (mode === 'single' && singleQuestionId) {
    return {
      questions: allQuestions.filter((q) => q.id === singleQuestionId),
      timedSeconds: 0,
    };
  }

  if (mode === 'easy') {
    return {
      questions: shuffleArray(
        allQuestions.filter((q) => q.difficulty === 'easy'),
        rng
      ).slice(0, 5),
      timedSeconds: 0,
    };
  }

  if (mode === 'hard') {
    return {
      questions: shuffleArray(
        allQuestions.filter((q) => q.difficulty === 'hard' || q.difficulty === 'medium'),
        rng
      ).slice(0, 5),
      timedSeconds: 0,
    };
  }

  if (mode === 'vault') {
    return {
      questions: allQuestions.filter((q) => missedIds.includes(q.id)),
      timedSeconds: 0,
    };
  }

  if (mode === 'exam') {
    const easy = shuffleArray(allQuestions.filter((q) => q.difficulty === 'easy'), rng).slice(0, 4);
    const med = shuffleArray(allQuestions.filter((q) => q.difficulty === 'medium'), rng).slice(0, 3);
    const hard = shuffleArray(allQuestions.filter((q) => q.difficulty === 'hard'), rng).slice(0, 3);
    return {
      questions: [...easy, ...med, ...hard],
      timedSeconds: 16 * 60,
    };
  }

  // Default balanced 5-question league match
  const easy = shuffleArray(allQuestions.filter((q) => q.difficulty === 'easy'), rng).slice(0, 2);
  const med = shuffleArray(allQuestions.filter((q) => q.difficulty === 'medium'), rng).slice(0, 2);
  const hard = shuffleArray(allQuestions.filter((q) => q.difficulty === 'hard'), rng).slice(0, 1);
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
): { nextState: PlayerState; isCorrect: boolean; xpGain: number } {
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

    return {
      nextState: {
        ...draft,
        badges: evaluateBadges(draft, question, allQuestions),
      },
      isCorrect: true,
      xpGain,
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
