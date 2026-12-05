import test from 'node:test';
import assert from 'node:assert/strict';
import { QUESTIONS } from '../data/questions';
import {
  applyMatchCompletionBadges,
  applyShotResult,
  applyTwinDrillSuccess,
  buildMatchPool,
  createDefaultState,
  formatTimer,
  getAccuracyPercent,
  getRankProgress,
  getXpForDifficulty,
  sanitizeLoadedState,
  validateProfileInput,
} from './gameEngine';

test('AMC 8 question bank has 16 verified problems with valid schema and coaching steps', () => {
  assert.equal(QUESTIONS.length, 16);
  const ids = new Set<string>();
  for (const q of QUESTIONS) {
    assert.ok(!ids.has(q.id), `Duplicate id ${q.id}`);
    ids.add(q.id);
    assert.equal(q.options.length, 5, `${q.id} must have 5 choices`);
    assert.ok(q.answer >= 0 && q.answer <= 4, `${q.id} answer out of bounds`);
    assert.ok(q.steps.length === 3, `${q.id} must have 3 coaching steps`);
    for (const step of q.steps) {
      assert.ok(step.correct >= 0 && step.correct < step.choices.length);
    }
    assert.ok(q.twin.answer >= 0 && q.twin.answer < q.twin.options.length);
    // Ensure wrongFeedback covers every wrong choice
    for (let i = 0; i < 5; i++) {
      if (i !== q.answer) {
        assert.ok(q.wrongFeedback[i], `${q.id} missing wrongFeedback for choice ${i}`);
      }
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
  assert.equal(legend.current.name, 'World Cup Legend');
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

  const easy = buildMatchPool('easy', QUESTIONS, [], undefined, fixedRng);
  assert.equal(easy.questions.length, 5);
  assert.ok(easy.questions.every((q) => q.difficulty === 'easy'));

  const vault = buildMatchPool('vault', QUESTIONS, ['2024-1', '2024-25'], undefined, fixedRng);
  assert.equal(vault.questions.length, 2);

  const single = buildMatchPool('single', QUESTIONS, [], '2024-11', fixedRng);
  assert.equal(single.questions.length, 1);
  assert.equal(single.questions[0].id, '2024-11');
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
  assert.equal(sanitized.name, 'Striker');
  assert.equal(sanitized.num, 10);
  assert.equal(sanitized.xp, 0);
  assert.deepEqual(sanitized.badges, ['first_goal']);
});
