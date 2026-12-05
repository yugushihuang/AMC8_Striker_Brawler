import test from 'node:test';
import assert from 'node:assert/strict';
import { QUESTIONS } from '../data/questions';
import {
  applyMatchCompletionBadges,
  applyShotResult,
  applyTwinDrillSuccess,
  buildMatchPool,
  computeHonorRollReadiness,
  createDefaultState,
  formatTimer,
  getAccuracyPercent,
  getRankProgress,
  getXpForDifficulty,
  pickAdaptiveBrawlQuestion,
  sanitizeLoadedState,
  validateProfileInput,
} from './gameEngine';

test('AMC 8 Honor Roll question bank has 1,000+ verified unique problems balanced across all 15 syllabus cells', async () => {
  const { TOPICS } = await import('../data/questions');
  assert.ok(QUESTIONS.length >= 1000, `Expected >= 1,000 AMC 8 questions, got ${QUESTIONS.length}`);
  const ids = new Set<string>();
  const texts = new Set<string>();
  for (const q of QUESTIONS) {
    assert.ok(!ids.has(q.id), `Duplicate id ${q.id}`);
    ids.add(q.id);
    assert.ok(!texts.has(q.text), `Duplicate prompt text in ${q.id}: ${q.text}`);
    texts.add(q.text);
    assert.equal(q.options.length, 5, `${q.id} must have 5 choices`);
    assert.equal(new Set(q.options).size, 5, `${q.id} must have 5 distinct choices: ${q.options.join(', ')}`);
    assert.ok(q.answer >= 0 && q.answer <= 4, `${q.id} answer out of bounds`);
    assert.ok(q.steps.length >= 2 && q.steps.length <= 3, `${q.id} must have 2-3 coaching steps`);
    for (const step of q.steps) {
      assert.ok(step.correct >= 0 && step.correct < step.choices.length, `${q.id} invalid step correct`);
      assert.equal(new Set(step.choices).size, step.choices.length, `${q.id} duplicate step choices`);
    }
    assert.ok(q.twin.options.length >= 4, `${q.id} twin must have 4 options`);
    assert.equal(new Set(q.twin.options).size, q.twin.options.length, `${q.id} duplicate twin options`);
    assert.ok(q.twin.answer >= 0 && q.twin.answer < q.twin.options.length, `${q.id} invalid twin answer`);
    for (let i = 0; i < 5; i++) {
      if (i !== q.answer) {
        assert.ok(q.wrongFeedback[i], `${q.id} missing wrongFeedback for choice ${i}`);
      }
    }
  }
  // Verify every one of the 15 syllabus cells (5 official domains x 3 tiers) has >= 60 problems
  for (const topic of TOPICS) {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      const count = QUESTIONS.filter((q) => q.topic === topic && q.difficulty === difficulty).length;
      assert.ok(count >= 60, `Syllabus cell (${topic}, ${difficulty}) has only ${count} questions (need >= 60)`);
    }
  }
});

test('rank progression calculates current tier, next tier, and percentage accurately', () => {
  const start = getRankProgress(0);
  assert.equal(start.current.name, 'Youth Academy');
  assert.equal(start.next?.name, 'Varsity Striker');
  assert.equal(start.progressPercent, 0);
  assert.equal(start.xpRemaining, 150);

  const mid = getRankProgress(250);
  assert.equal(mid.current.name, 'Varsity Striker');
  assert.equal(mid.next?.name, 'Premier League Pro');
  assert.equal(mid.progressPercent, 50);
  assert.equal(mid.xpRemaining, 100);

  const legend = getRankProgress(1200);
  assert.equal(legend.current.name, 'AMC 8 Honor Roll Legend');
  assert.equal(legend.next, null);
  assert.equal(legend.progressPercent, 100);
  assert.equal(legend.xpRemaining, 0);
});

test('shot result updates XP, streak, solvedIds, missedIds, and badges correctly', () => {
  const q1 = QUESTIONS[0]; // 2024-1 easy, answer index 1
  const initial = createDefaultState();

  // Wrong answer adds to missedIds, resets streak, no XP
  const miss = applyShotResult(initial, q1, 0);
  assert.equal(miss.isCorrect, false);
  assert.equal(miss.xpGain, 0);
  assert.equal(miss.nextState.attempts, 1);
  assert.equal(miss.nextState.goals, 0);
  assert.deepEqual(miss.nextState.missedIds, ['2024-1']);

  // Correct answer clears missedIds, adds solvedIds, awards XP, unlocks first_goal
  const hit = applyShotResult(miss.nextState, q1, q1.answer);
  assert.equal(hit.isCorrect, true);
  assert.equal(hit.xpGain, getXpForDifficulty(q1.difficulty));
  assert.equal(hit.nextState.goals, 1);
  assert.equal(hit.nextState.streak, 1);
  assert.deepEqual(hit.nextState.missedIds, []);
  assert.deepEqual(hit.nextState.solvedIds, ['2024-1']);
  assert.ok(hit.nextState.badges.includes('first_goal'));
});

test('hat-trick, comeback, boss_slayer, geo_sniper, and clean_sheet badges unlock at exact thresholds', () => {
  let state = createDefaultState();
  const geoQuestions = QUESTIONS.filter((q) => q.topic === 'Geometry');
  assert.ok(geoQuestions.length >= 3);

  // Solve 3 geometry questions in a row -> unlocks first_goal, hat_trick, geo_sniper
  for (let i = 0; i < 3; i++) {
    state = applyShotResult(state, geoQuestions[i], geoQuestions[i].answer).nextState;
  }
  assert.ok(state.badges.includes('hat_trick'));
  assert.ok(state.badges.includes('geo_sniper'));

  // Solve Problem #25 -> unlocks boss_slayer
  const boss = QUESTIONS.find((q) => q.id === '2024-25')!;
  state = applyShotResult(state, boss, boss.answer).nextState;
  assert.ok(state.badges.includes('boss_slayer'));

  // Comeback Twin Drill -> unlocks comeback and +20 XP
  const prevXp = state.xp;
  state = applyTwinDrillSuccess(state, true);
  assert.equal(state.xp, prevXp + 20);
  assert.equal(state.comebacks, 1);
  assert.ok(state.badges.includes('comeback'));

  // 5-0 clean sheet -> unlocks clean_sheet
  state = applyMatchCompletionBadges(state, 5, 5, 0);
  assert.ok(state.badges.includes('clean_sheet'));
});

test('buildMatchPool builds expected sizes and timed exam clock', () => {
  const fixedRng = () => 0.25;

  const league = buildMatchPool('league', QUESTIONS, [], undefined, fixedRng);
  assert.equal(league.questions.length, 5);
  assert.equal(league.timedSeconds, 0);

  const exam = buildMatchPool('exam', QUESTIONS, [], undefined, fixedRng);
  assert.equal(exam.questions.length, 10);
  assert.equal(exam.timedSeconds, 16 * 60);

  const fullMock = buildMatchPool('full_mock', QUESTIONS, [], undefined, fixedRng);
  assert.equal(fullMock.questions.length, 25);
  assert.equal(fullMock.timedSeconds, 40 * 60);

  const easy = buildMatchPool('easy', QUESTIONS, [], undefined, fixedRng);
  assert.equal(easy.questions.length, 5);
  assert.ok(easy.questions.every((q) => q.difficulty === 'easy'));

  const vault = buildMatchPool('vault', QUESTIONS, ['2024-1', '2024-25'], undefined, fixedRng);
  assert.equal(vault.questions.length, 2);

  const single = buildMatchPool('single', QUESTIONS, [], '2024-11', fixedRng);
  assert.equal(single.questions.length, 1);
  assert.equal(single.questions[0].id, '2024-11');
});

test('Honor Roll readiness projection and adaptive Brawl picker work accurately', () => {
  const empty = computeHonorRollReadiness(createDefaultState(), QUESTIONS);
  assert.equal(empty.projectedScore, 0);
  assert.equal(empty.tierLabel, 'Building Base');

  let state = createDefaultState();
  const easy14 = QUESTIONS.filter((q) => q.difficulty === 'easy').slice(0, 14);
  const med14 = QUESTIONS.filter((q) => q.difficulty === 'medium').slice(0, 14);
  const hard10 = QUESTIONS.filter((q) => q.difficulty === 'hard').slice(0, 10);
  for (const q of [...easy14, ...med14, ...hard10]) {
    state = applyShotResult(state, q, q.answer, QUESTIONS).nextState;
  }
  const ready = computeHonorRollReadiness(state, QUESTIONS);
  assert.ok(ready.projectedScore >= 19, `Expected Honor Roll ready >= 19, got ${ready.projectedScore}`);
  assert.ok(ready.tierLabel === 'Honor Roll Ready' || ready.tierLabel === 'Distinguished HR');

  const hardPick = pickAdaptiveBrawlQuestion(QUESTIONS, 'hard', [], [], null);
  assert.equal(hardPick.difficulty, 'hard');
});

test('timer, accuracy, profile validation, and storage sanitization handle edge cases safely', () => {
  assert.equal(formatTimer(965), '16:05');
  assert.equal(formatTimer(0), '0:00');
  assert.equal(formatTimer(-5), '0:00');

  assert.equal(getAccuracyPercent(0, 0), 0);
  assert.equal(getAccuracyPercent(3, 4), 75);

  const badName = validateProfileInput('   ', '10');
  assert.equal(badName.valid, false);

  const badNum = validateProfileInput('Leo', '105');
  assert.equal(badNum.valid, false);

  const good = validateProfileInput('Leo', '7');
  assert.equal(good.valid, true);
  if (good.valid) {
    assert.equal(good.name, 'Leo');
    assert.equal(good.num, 7);
  }

  const sanitized = sanitizeLoadedState({ name: '', num: 999, xp: -10, badges: ['fake', 'first_goal'] });
  assert.equal(sanitized.name, 'Jeremy');
  assert.equal(sanitized.num, 19);
  assert.equal(sanitized.xp, 0);
  assert.deepEqual(sanitized.badges, ['first_goal']);
  assert.deepEqual(sanitized.unlockedModes, ['brawl_ball']);
});

test('all 1,000+ AMC 8 options have clean formatting with zero "+ 1" fallback artifacts and rich Big Explanations', async () => {
  const { buildBigExplanation } = await import('./explanationBuilder');
  for (const q of QUESTIONS) {
    for (const opt of q.options) {
      assert.ok(
        !/\s\+\s-?\d+$/.test(opt),
        `Malformed arithmetic-fallback option "${opt}" in ${q.id}`
      );
    }
    const wrongIdx = q.answer === 0 ? 1 : 0;
    const big = buildBigExplanation(q, wrongIdx);
    assert.equal(big.workedStages.length, q.steps.length);
    assert.ok(big.keyFormula.length > 10);
    assert.ok(big.examShortcut.includes(q.hint));
    assert.equal(big.otherTraps.length, 3);
  }
});

test('tier-gated 6-mode Brawl Stars ladder blocks warm-up camping and requires #11–18, #19–25, and all 5 domains', async () => {
  const { getModeUnlockStatuses } = await import('./gameEngine');
  const { TOPICS } = await import('../data/questions');
  let state = createDefaultState();

  // Initially only Brawl Ball is unlocked
  assert.deepEqual(state.unlockedModes, ['brawl_ball']);

  // Solve 10 EASY (#1-10) questions at 100% accuracy across all 5 topics -> MUST ONLY unlock gem_grab!
  const easyQuestions = QUESTIONS.filter((q) => q.difficulty === 'easy').slice(0, 10);
  for (const q of easyQuestions) {
    state = applyShotResult(state, q, q.answer, QUESTIONS).nextState;
  }
  assert.ok(state.unlockedModes.includes('gem_grab'), 'Gem Grab should unlock after 3 easy solves');
  assert.ok(!state.unlockedModes.includes('bounty'), 'Farming #1-10 must NOT unlock Bounty');
  assert.ok(!state.unlockedModes.includes('showdown'), 'Farming #1-10 must NOT unlock Solo Showdown');
  assert.ok(!state.unlockedModes.includes('heist'), 'Farming #1-10 must NOT unlock Heist');
  assert.ok(!state.unlockedModes.includes('boss_fight'), 'Farming #1-10 must NOT unlock Boss Fight');

  // Solve 3 MEDIUM (#11-18) across >= 2 topics -> unlocks bounty!
  const medByTopic = TOPICS.flatMap((t) =>
    QUESTIONS.filter((q) => q.topic === t && q.difficulty === 'medium').slice(0, 2)
  );
  for (let i = 0; i < 3; i++) {
    state = applyShotResult(state, medByTopic[i], medByTopic[i].answer, QUESTIONS).nextState;
  }
  assert.ok(state.unlockedModes.includes('bounty'), 'Bounty should unlock with 3 #11-18 solves & >=2 topics');
  assert.ok(!state.unlockedModes.includes('showdown'));

  // Solve 3 more MEDIUM (#11-18, total 6 mid+) across >= 3 topics -> unlocks showdown!
  for (let i = 3; i < 6; i++) {
    state = applyShotResult(state, medByTopic[i], medByTopic[i].answer, QUESTIONS).nextState;
  }
  assert.ok(state.unlockedModes.includes('showdown'), 'Solo Showdown should unlock with 6 #11-18+ solves & >=3 topics');
  assert.ok(!state.unlockedModes.includes('heist'), 'Medium solves must NOT unlock Heist (#19-25 req)');

  // Solve 3 HARD (#19-25) across >= 4 topics -> unlocks heist!
  const hardByTopic = TOPICS.flatMap((t) =>
    QUESTIONS.filter((q) => q.topic === t && q.difficulty === 'hard').slice(0, 2)
  );
  for (let i = 0; i < 3; i++) {
    state = applyShotResult(state, hardByTopic[i], hardByTopic[i].answer, QUESTIONS).nextState;
  }
  assert.ok(state.unlockedModes.includes('heist'), 'Heist should unlock with 3 #19-25 solves & >=4 topics');
  assert.ok(!state.unlockedModes.includes('boss_fight'));

  // Solve 3 more HARD (#19-25, total 6 hard) covering all 5 topics -> unlocks boss_fight!
  for (let i = 3; i < 6; i++) {
    state = applyShotResult(state, hardByTopic[i], hardByTopic[i].answer, QUESTIONS).nextState;
  }
  assert.ok(state.unlockedModes.includes('boss_fight'), 'Boss Fight should unlock with 6 #19-25 solves & all 5 topics');

  // Missing a hard question later should NEVER revoke already-unlocked modes
  const nextHard = hardByTopic[6];
  const wrongChoice = nextHard.answer === 0 ? 1 : 0;
  state = applyShotResult(state, nextHard, wrongChoice, QUESTIONS).nextState;
  const statuses = getModeUnlockStatuses(state, QUESTIONS);
  assert.equal(statuses.length, 6);
  assert.ok(statuses.every((s) => s.unlocked));
});

test('Systematic AMC 8 Syllabus Engine spirals across all 5 domains and auto-escalates past #1–10 Warm-Up', async () => {
  const { TOPICS } = await import('../data/questions');
  const { computeSyllabusProgress, pickSyllabusGuidedQuestion, buildSyllabusUnitDrill } = await import(
    './syllabusEngine'
  );

  // Fresh student starts on Stage 1 (Number Sense, easy)
  const fresh = computeSyllabusProgress([], QUESTIONS);
  assert.equal(fresh.totalUnits, 15);
  assert.equal(fresh.clearedUnits, 0);
  assert.equal(fresh.warmUpGraduated, false);
  assert.equal(fresh.nextMission.difficulty, 'easy');
  assert.equal(fresh.nextMission.topic, TOPICS[0]);

  // Clear all 5 Stage-1 (#1-10) units (2 solved per topic) -> automatically graduates to Stage 2 (#11-18)!
  const stage1Ids = TOPICS.flatMap((t) =>
    QUESTIONS.filter((q) => q.topic === t && q.difficulty === 'easy')
      .slice(0, 2)
      .map((q) => q.id)
  );
  const graduated = computeSyllabusProgress(stage1Ids, QUESTIONS);
  assert.equal(graduated.warmUpGraduated, true);
  assert.equal(graduated.clearedUnits, 5);
  assert.equal(graduated.nextMission.difficulty, 'medium');

  // Coach Syllabus picker must now serve #11-18 medium questions automatically (no warm-up camping!)
  const pick = pickSyllabusGuidedQuestion(QUESTIONS, 'syllabus', [], stage1Ids, null);
  assert.equal(pick.question.difficulty, 'medium');
  assert.equal(pick.targetUnit.difficulty, 'medium');

  // Targeted 5-Q unit drill builds 5 matching problems and avoids repeating recent opening questions
  const drill1 = buildSyllabusUnitDrill('Geometry', 'hard', [], [], QUESTIONS, 5);
  assert.equal(drill1.length, 5);
  assert.ok(drill1.every((q) => q.topic === 'Geometry' && q.difficulty === 'hard'));

  const drill2 = buildSyllabusUnitDrill(
    'Geometry',
    'hard',
    [],
    [],
    QUESTIONS,
    5,
    drill1.map((q) => q.id)
  );
  assert.equal(drill2.length, 5);
  assert.ok(
    !drill1.some((q) => q.id === drill2[0].id),
    'New unit drill must not repeat questions from the previous drill when unseen questions exist'
  );

  // Sequential guided picks with recentIds history never repeat the same opening question
  const seen: string[] = [];
  for (let i = 0; i < 20; i++) {
    const res = pickSyllabusGuidedQuestion(QUESTIONS, 'syllabus', [], [], seen[0] ?? null, Math.random, seen);
    assert.ok(!seen.includes(res.question.id), `Repeated recent question ${res.question.id} within 20 picks`);
    seen.unshift(res.question.id);
  }
});

test('Mandatory Mastery Gate blocks skipping after a wrong answer until concept check AND similar problem both pass', async () => {
  const { evaluateMasteryGate } = await import('./gameEngine');

  // Correct answer -> no gate required
  const onCorrect = evaluateMasteryGate(false, 0, 2, false);
  assert.equal(onCorrect.required, false);
  assert.equal(onCorrect.canContinue, true);

  // Wrong answer, 0/2 concept steps done -> blocked at concept_check
  const wrongStart = evaluateMasteryGate(true, 0, 2, false);
  assert.equal(wrongStart.required, true);
  assert.equal(wrongStart.conceptPassed, false);
  assert.equal(wrongStart.canContinue, false);
  assert.equal(wrongStart.nextRequirement, 'concept_check');

  // Wrong answer, 1/2 concept steps done -> still blocked at concept_check
  const midConcept = evaluateMasteryGate(true, 1, 2, false);
  assert.equal(midConcept.canContinue, false);
  assert.equal(midConcept.nextRequirement, 'concept_check');

  // Wrong answer, 2/2 concept steps done, similar problem NOT solved -> blocked at similar_problem
  const conceptOnly = evaluateMasteryGate(true, 2, 2, false);
  assert.equal(conceptOnly.conceptPassed, true);
  assert.equal(conceptOnly.canContinue, false);
  assert.equal(conceptOnly.nextRequirement, 'similar_problem');

  // Wrong answer, similar problem somehow solved without concept steps -> still blocked!
  const skipConcept = evaluateMasteryGate(true, 0, 2, true);
  assert.equal(skipConcept.canContinue, false);

  // Wrong answer, BOTH 2/2 concept steps AND similar problem passed -> UNLOCKED!
  const mastered = evaluateMasteryGate(true, 2, 2, true);
  assert.equal(mastered.conceptPassed, true);
  assert.equal(mastered.similarProblemPassed, true);
  assert.equal(mastered.canContinue, true);
  assert.equal(mastered.nextRequirement, 'done');
});



