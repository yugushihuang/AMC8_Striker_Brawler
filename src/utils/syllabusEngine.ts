import { AMCQuestion, Difficulty, QUESTIONS, TOPICS, Topic } from '../data/questions';

export type SyllabusStage = 1 | 2 | 3;

export interface SyllabusUnit {
  id: string;
  topic: Topic;
  difficulty: Difficulty;
  stage: SyllabusStage;
  stageLabel: string;
  keySkills: string;
  solvedCount: number;
  targetCount: number;
  totalInBank: number;
  cleared: boolean;
  pct: number;
}

export interface SyllabusProgress {
  units: SyllabusUnit[];
  clearedUnits: number;
  totalUnits: number;
  domainsCovered: number; // 0..5 topics with >= 1 solved
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  nextMission: SyllabusUnit;
  warmUpGraduated: boolean;
}

export type CoachDifficultyTrack = 'syllabus' | 'medium' | 'hard';

const STAGE_META: Record<Difficulty, { stage: SyllabusStage; label: string; target: number }> = {
  easy: { stage: 1, label: '#1–10 Foundations', target: 2 },
  medium: { stage: 2, label: '#11–18 Core Contest', target: 3 },
  hard: { stage: 3, label: '#19–25 Honor Roll', target: 3 },
};

const SYLLABUS_SKILLS: Record<Topic, Record<Difficulty, string>> = {
  'Number Sense': {
    easy: 'Reverse Percentages · Ratios · Unit Rates · Estimation',
    medium: 'Weighted Averages · Harmonic Speed · Mixture Rates',
    hard: 'Telescoping Products · Nested Percent Chains · Invariants',
  },
  Algebra: {
    easy: 'Linear Word Problems · Consecutive Integers · Patterns',
    medium: '2-Variable Systems · Arithmetic Series · Age & Work Equations',
    hard: 'Cyclic 3-Variable Systems · Functional Equations · Sequences',
  },
  Geometry: {
    easy: 'Perimeter & Area · Angles · Right Triangle Basics',
    medium: 'Trapezoid & Polygon Area · Similar Triangles · Coordinate Area',
    hard: 'Shaded Regions · Circles & Sectors · 3D Solids & Pythagoras',
  },
  'Counting & Probability': {
    easy: 'Multiplication Principle · Organized Lists · Basic Probability',
    medium: 'Venn Diagrams (PIE) · Casework · Complementary Counting',
    hard: 'Combinations Without Replacement · Grid Paths · Conditional Odds',
  },
  'Number Theory': {
    easy: 'Divisibility Rules · Multiples & Factors · Parity',
    medium: 'Prime Factorization · Counting Divisors · GCD & LCM',
    hard: 'Modular Cycles · Last Digits · Remainder Theorems',
  },
};

const DIFFICULTY_ORDER: readonly Difficulty[] = ['easy', 'medium', 'hard'];

export function computeSyllabusProgress(
  solvedIds: readonly string[],
  allQuestions: readonly AMCQuestion[] = QUESTIONS
): SyllabusProgress {
  const solvedSet = new Set(solvedIds);
  const units: SyllabusUnit[] = [];

  // Build in spiral order: all 5 domains at Stage 1, then all 5 at Stage 2, then all 5 at Stage 3.
  // This ensures systematic coverage across all 5 AMC 8 topics at every difficulty tier.
  for (const difficulty of DIFFICULTY_ORDER) {
    const meta = STAGE_META[difficulty];
    for (const topic of TOPICS) {
      const pool = allQuestions.filter((q) => q.topic === topic && q.difficulty === difficulty);
      const solvedCount = pool.filter((q) => solvedSet.has(q.id)).length;
      const targetCount = Math.min(meta.target, Math.max(1, pool.length));
      const cleared = solvedCount >= targetCount;
      const pct = Math.min(100, Math.round((solvedCount / targetCount) * 100));

      units.push({
        id: `${topic}:${difficulty}`,
        topic,
        difficulty,
        stage: meta.stage,
        stageLabel: meta.label,
        keySkills: SYLLABUS_SKILLS[topic][difficulty],
        solvedCount,
        targetCount,
        totalInBank: pool.length,
        cleared,
        pct,
      });
    }
  }

  const clearedUnits = units.filter((u) => u.cleared).length;
  const domainsCovered = TOPICS.filter((topic) =>
    allQuestions.some((q) => q.topic === topic && solvedSet.has(q.id))
  ).length;

  const easySolved = allQuestions.filter((q) => q.difficulty === 'easy' && solvedSet.has(q.id)).length;
  const mediumSolved = allQuestions.filter((q) => q.difficulty === 'medium' && solvedSet.has(q.id)).length;
  const hardSolved = allQuestions.filter((q) => q.difficulty === 'hard' && solvedSet.has(q.id)).length;

  // Next syllabus mission is the first uncleared unit in spiral order (Stage 1 -> Stage 2 -> Stage 3).
  // If all 15 syllabus units are cleared, keep pushing #19-25 Honor Roll mastery on the lowest-solved hard unit.
  const firstUncleared = units.find((u) => !u.cleared);
  const fallbackHard =
    [...units]
      .filter((u) => u.difficulty === 'hard')
      .sort((a, b) => a.solvedCount - b.solvedCount)[0] ?? units[units.length - 1];

  const nextMission = firstUncleared ?? fallbackHard;
  const stage1Units = units.filter((u) => u.stage === 1);
  const warmUpGraduated = stage1Units.every((u) => u.cleared);

  return {
    units,
    clearedUnits,
    totalUnits: units.length,
    domainsCovered,
    easySolved,
    mediumSolved,
    hardSolved,
    nextMission,
    warmUpGraduated,
  };
}

/**
 * Picks the next AMC 8 problem for Brawl matches using the Systematic Coach Syllabus Ladder.
 * Never allows camping on #1-10 Warm-Up:
 * - 'syllabus': automatically follows the student's next uncleared Syllabus Unit (auto-escalates to #11-18 and #19-25!)
 * - 'medium': forces #11-18 Core Competition across the weakest uncovered domain
 * - 'hard': forces #19-25 Honor Roll Boss questions across the weakest uncovered domain
 */
function shuffleList<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function pickSyllabusGuidedQuestion(
  allQuestions: readonly AMCQuestion[],
  track: CoachDifficultyTrack,
  missedIds: readonly string[],
  solvedIds: readonly string[],
  lastId: string | null,
  rng: () => number = Math.random,
  recentIds: readonly string[] = []
): { question: AMCQuestion; targetUnit: SyllabusUnit } {
  const progress = computeSyllabusProgress(solvedIds, allQuestions);
  const recentSet = new Set<string>(recentIds);
  if (lastId) recentSet.add(lastId);
  const notRecent = (q: AMCQuestion) => !recentSet.has(q.id);
  const notLast = (q: AMCQuestion) => q.id !== lastId;

  let targetUnit = progress.nextMission;
  if (track === 'medium' || track === 'hard') {
    const tierUnits = progress.units.filter((u) => u.difficulty === track);
    targetUnit =
      tierUnits.find((u) => !u.cleared) ??
      [...tierUnits].sort((a, b) => a.solvedCount - b.solvedCount)[0] ??
      progress.nextMission;
  }

  // 1. Prioritize missed questions inside this target unit (spaced repetition VAR)
  const unitPool = allQuestions.filter(
    (q) => q.topic === targetUnit.topic && q.difficulty === targetUnit.difficulty
  );
  const freshMissed = unitPool.filter((q) => missedIds.includes(q.id) && notRecent(q));
  const unitMissed =
    freshMissed.length > 0
      ? freshMissed
      : unitPool.filter((q) => missedIds.includes(q.id) && notLast(q));
  if (unitMissed.length > 0 && rng() < 0.5) {
    return {
      question: unitMissed[Math.floor(rng() * unitMissed.length)],
      targetUnit,
    };
  }

  // 2. Pick a fresh unsolved question in the exact target Syllabus Unit (avoiding recent history!)
  const freshUnitUnsolved = unitPool.filter((q) => !solvedIds.includes(q.id) && notRecent(q));
  if (freshUnitUnsolved.length > 0) {
    return {
      question: freshUnitUnsolved[Math.floor(rng() * freshUnitUnsolved.length)],
      targetUnit,
    };
  }
  const unitUnsolved = unitPool.filter((q) => !solvedIds.includes(q.id) && notLast(q));
  if (unitUnsolved.length > 0) {
    return {
      question: unitUnsolved[Math.floor(rng() * unitUnsolved.length)],
      targetUnit,
    };
  }

  // 3. Fallback to any fresh unsolved question at the same difficulty tier across other topics
  const freshTierUnsolved = allQuestions.filter(
    (q) => q.difficulty === targetUnit.difficulty && !solvedIds.includes(q.id) && notRecent(q)
  );
  if (freshTierUnsolved.length > 0) {
    return {
      question: freshTierUnsolved[Math.floor(rng() * freshTierUnsolved.length)],
      targetUnit,
    };
  }
  const tierUnsolved = allQuestions.filter(
    (q) => q.difficulty === targetUnit.difficulty && !solvedIds.includes(q.id) && notLast(q)
  );
  if (tierUnsolved.length > 0) {
    return {
      question: tierUnsolved[Math.floor(rng() * tierUnsolved.length)],
      targetUnit,
    };
  }

  // 4. Final fallback: any question in unitPool or bank
  const freshFallback = unitPool.filter(notRecent);
  const fallback = freshFallback.length > 0 ? freshFallback : unitPool.filter(notLast);
  return {
    question: fallback[Math.floor(rng() * fallback.length)] ?? unitPool[0] ?? allQuestions[0],
    targetUnit,
  };
}

/**
 * Builds a focused shuffled 5-question drill for a given Syllabus Unit (topic + difficulty),
 * prioritizing missed then fresh unseen unsolved questions so drills never start on the same problem.
 */
export function buildSyllabusUnitDrill(
  topic: Topic,
  difficulty: Difficulty,
  solvedIds: readonly string[],
  missedIds: readonly string[],
  allQuestions: readonly AMCQuestion[] = QUESTIONS,
  size = 5,
  recentIds: readonly string[] = [],
  rng: () => number = Math.random
): AMCQuestion[] {
  const recentSet = new Set<string>(recentIds);
  const unitPool = allQuestions.filter((q) => q.topic === topic && q.difficulty === difficulty);
  const missedFresh = shuffleList(
    unitPool.filter((q) => missedIds.includes(q.id) && !recentSet.has(q.id)),
    rng
  );
  const missedRecent = shuffleList(
    unitPool.filter((q) => missedIds.includes(q.id) && recentSet.has(q.id)),
    rng
  );
  const unsolvedFresh = shuffleList(
    unitPool.filter((q) => !solvedIds.includes(q.id) && !missedIds.includes(q.id) && !recentSet.has(q.id)),
    rng
  );
  const unsolvedRecent = shuffleList(
    unitPool.filter((q) => !solvedIds.includes(q.id) && !missedIds.includes(q.id) && recentSet.has(q.id)),
    rng
  );
  const rest = shuffleList(
    unitPool.filter((q) => solvedIds.includes(q.id)),
    rng
  );

  const picked: AMCQuestion[] = [
    ...missedFresh,
    ...unsolvedFresh,
    ...missedRecent,
    ...unsolvedRecent,
    ...rest,
  ].slice(0, size);

  if (picked.length < size) {
    const pickedIds = new Set(picked.map((q) => q.id));
    const sameTier = shuffleList(
      allQuestions.filter((q) => q.difficulty === difficulty && !pickedIds.has(q.id)),
      rng
    );
    picked.push(...sameTier.slice(0, size - picked.length));
  }
  return picked;
}
