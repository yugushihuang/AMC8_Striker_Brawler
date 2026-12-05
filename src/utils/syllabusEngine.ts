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
export function pickSyllabusGuidedQuestion(
  allQuestions: readonly AMCQuestion[],
  track: CoachDifficultyTrack,
  missedIds: readonly string[],
  solvedIds: readonly string[],
  lastId: string | null,
  rng: () => number = Math.random
): { question: AMCQuestion; targetUnit: SyllabusUnit } {
  const progress = computeSyllabusProgress(solvedIds, allQuestions);
  const notLast = (q: AMCQuestion) => q.id !== lastId;

  let targetUnit = progress.nextMission;
  if (track === 'medium' || track === 'hard') {
    const tierUnits = progress.units.filter((u) => u.difficulty === track);
    targetUnit =
      tierUnits.find((u) => !u.cleared) ??
      [...tierUnits].sort((a, b) => a.solvedCount - b.solvedCount)[0] ??
      progress.nextMission;
  }

  // 1. Prioritize missed questions inside this target unit or same difficulty (spaced repetition VAR)
  const unitPool = allQuestions.filter(
    (q) => q.topic === targetUnit.topic && q.difficulty === targetUnit.difficulty
  );
  const unitMissed = unitPool.filter((q) => missedIds.includes(q.id) && notLast(q));
  if (unitMissed.length > 0 && rng() < 0.5) {
    return {
      question: unitMissed[Math.floor(rng() * unitMissed.length)],
      targetUnit,
    };
  }

  // 2. Pick an unsolved question in the exact target Syllabus Unit
  const unitUnsolved = unitPool.filter((q) => !solvedIds.includes(q.id) && notLast(q));
  if (unitUnsolved.length > 0) {
    return {
      question: unitUnsolved[Math.floor(rng() * unitUnsolved.length)],
      targetUnit,
    };
  }

  // 3. Fallback to any unsolved question at the same difficulty tier across other topics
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
  const fallback = unitPool.filter(notLast);
  return {
    question: fallback[Math.floor(rng() * fallback.length)] ?? unitPool[0] ?? allQuestions[0],
    targetUnit,
  };
}

/**
 * Builds a focused 5-question drill specifically for a given Syllabus Unit (topic + difficulty),
 * prioritizing missed then unsolved questions, with overflow from the same difficulty tier if needed.
 */
export function buildSyllabusUnitDrill(
  topic: Topic,
  difficulty: Difficulty,
  solvedIds: readonly string[],
  missedIds: readonly string[],
  allQuestions: readonly AMCQuestion[] = QUESTIONS,
  size = 5
): AMCQuestion[] {
  const unitPool = allQuestions.filter((q) => q.topic === topic && q.difficulty === difficulty);
  const missed = unitPool.filter((q) => missedIds.includes(q.id));
  const unsolved = unitPool.filter((q) => !solvedIds.includes(q.id) && !missedIds.includes(q.id));
  const rest = unitPool.filter((q) => solvedIds.includes(q.id));

  const picked: AMCQuestion[] = [...missed, ...unsolved, ...rest].slice(0, size);
  if (picked.length < size) {
    const pickedIds = new Set(picked.map((q) => q.id));
    const sameTier = allQuestions.filter((q) => q.difficulty === difficulty && !pickedIds.has(q.id));
    picked.push(...sameTier.slice(0, size - picked.length));
  }
  return picked;
}
