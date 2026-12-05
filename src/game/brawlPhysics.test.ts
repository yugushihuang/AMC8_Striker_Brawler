import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAmcPowerUp,
  computeAutoAimAngle,
  createBrawlWorld,
  createEmptyInput,
  extractHudSnapshot,
  firePrimary,
  fireSuper,
  stepBrawlWorld,
} from './brawlPhysics';

test('world initializes with 3 blue + 3 red brawlers, distinct rival archetypes, and centered ball', () => {
  const world = createBrawlWorld('striker', 'Leo', 'playing');
  assert.equal(world.actors.length, 6);
  const reds = world.actors.filter((a) => a.team === 'red');
  assert.equal(reds.length, 3);
  const archetypes = new Set(reds.map((r) => r.archetype));
  assert.deepEqual(archetypes, new Set(['chaser', 'sniper', 'charger']));
  assert.equal(world.ball.x, world.width / 2);
  assert.equal(world.ball.y, world.height / 2);
});

test('player survives opening seconds without input and movement responds to WASD', () => {
  const world = createBrawlWorld('blitz', 'Leo', 'playing');
  const input = createEmptyInput();
  const player = world.actors.find((a) => a.isPlayer)!;
  const startX = player.x;

  // Simulate 2 seconds idle — player must survive
  for (let i = 0; i < 60; i++) {
    stepBrawlWorld(world, input, 1 / 30);
  }
  assert.equal(player.alive, true);

  // Move right for 0.5s
  input.right = true;
  for (let i = 0; i < 15; i++) {
    stepBrawlWorld(world, input, 1 / 30);
  }
  assert.ok(player.x > startX + 40, `Expected player to move right from ${startX}, got ${player.x}`);
});

test('firing primary consumes ammo, kicks ball when carried, and super shot breaks crates', () => {
  const world = createBrawlWorld('striker', 'Leo', 'playing');
  const player = world.actors.find((a) => a.isPlayer)!;
  const input = createEmptyInput();

  // Primary attack without ball spawns projectile and consumes 1 ammo
  assert.equal(firePrimary(world, player, 0), true);
  assert.equal(player.ammo, 2);
  assert.ok(world.projectiles.some((p) => p.active && p.ownerId === player.id));

  // Give player ball + full super -> Super Shot launches fiery golden ball that breaks crate
  world.ball.ownerId = player.id;
  player.superCharge = 100;
  const targetCrate = world.obstacles.find((o) => o.kind === 'crate' && o.x > world.width / 2)!;
  player.x = targetCrate.x - 80;
  player.y = targetCrate.y + targetCrate.h / 2;
  player.attackCooldown = 0;

  assert.equal(fireSuper(world, player, 0), true);
  assert.equal(world.ball.ownerId, null);
  assert.equal(world.ball.isSuperShot, true);

  for (let i = 0; i < 15; i++) {
    stepBrawlWorld(world, input, 1 / 60);
  }
  assert.equal(targetCrate.destroyed, true, 'Super shot must smash destructible arena crate');
});

test('ball entering right goal triggers AMC 8 Goal Shot challenge and first to 2 wins', () => {
  const world = createBrawlWorld('striker', 'Leo', 'playing');
  const input = createEmptyInput();

  // Negative dt frame must never produce >120s match time or negative super charge
  stepBrawlWorld(world, input, -0.2);
  const afterNeg = extractHudSnapshot(world);
  assert.equal(afterNeg.matchTime, 120);
  assert.equal(afterNeg.superCharge, 0);

  // Shot 1 into right goal -> triggers AMC 8 goal_shot challenge!
  world.ball.ownerId = null;
  world.ball.x = world.width - 10;
  world.ball.y = world.height / 2;
  world.ball.vx = 400;
  stepBrawlWorld(world, input, 1 / 60);
  assert.equal(world.pendingMathTrigger, 'goal_shot');
  assert.equal(world.blueScore, 0);

  // Missing goal_shot -> Rival Keeper saves & clears ball!
  world.pendingMathTrigger = null;
  applyAmcPowerUp(world, 'miss', 'goal_shot');
  assert.equal(world.blueScore, 0);
  assert.ok(world.ball.vx < 0, 'Keeper save should clear ball back upfield');

  // Shot 2 -> Solve AMC 8 correctly -> Goal 1!
  world.ball.x = world.width - 10;
  world.ball.y = world.height / 2;
  world.ball.vx = 400;
  stepBrawlWorld(world, input, 1 / 60);
  assert.equal(world.pendingMathTrigger, 'goal_shot');
  world.pendingMathTrigger = null;
  applyAmcPowerUp(world, 'correct', 'goal_shot');
  assert.equal(world.blueScore, 1);

  // Advance past goal celebration freeze
  for (let i = 0; i < 120; i++) {
    stepBrawlWorld(world, input, 1 / 60);
  }

  // Shot 3 -> Comeback Twin Drill -> Goal 2 & Match Victory!
  world.ball.ownerId = null;
  world.ball.x = world.width - 10;
  world.ball.y = world.height / 2;
  world.ball.vx = 400;
  stepBrawlWorld(world, input, 1 / 60);
  assert.equal(world.pendingMathTrigger, 'goal_shot');
  world.pendingMathTrigger = null;
  applyAmcPowerUp(world, 'comeback', 'goal_shot');
  assert.equal(world.blueScore, 2);
  assert.equal(world.winner, 'blue');

  for (let i = 0; i < 50; i++) {
    stepBrawlWorld(world, input, 1 / 60);
  }
  assert.equal(world.phase, 'gameover');
});

test('clutch GK save challenge and AMC 8 star drop super unlock work as designed', () => {
  const world = createBrawlWorld('keeper', 'Leo', 'playing');
  const input = createEmptyInput();
  const player = world.actors.find((a) => a.isPlayer)!;

  // Passive super charge stops at 75% cap until AMC 8 challenge unlocks 100%
  player.superCharge = 74;
  for (let i = 0; i < 60; i++) {
    stepBrawlWorld(world, input, 1 / 30);
  }
  assert.equal(Math.floor(player.superCharge), 75);

  // Red shot entering Blue goal triggers clutch_save
  world.ball.ownerId = null;
  world.ball.x = 10;
  world.ball.y = world.height / 2;
  world.ball.vx = -400;
  stepBrawlWorld(world, input, 1 / 60);
  assert.equal(world.pendingMathTrigger, 'clutch_save');
  assert.equal(world.redScore, 0);

  // Solving clutch_save clears ball upfield and unlocks 100% Super + Hypercharge!
  world.pendingMathTrigger = null;
  applyAmcPowerUp(world, 'correct', 'clutch_save');
  const snap = extractHudSnapshot(world);
  assert.equal(world.redScore, 0);
  assert.equal(snap.superCharge, 100);
  assert.equal(snap.hypercharged, true);
  assert.equal(snap.mathSolvedInMatch, 1);
});

test('Gem Grab mode spawns trophy gems, awards +3 gems on AMC 8 vault solve, and starts 10-gem countdown', () => {
  const world = createBrawlWorld('striker', 'Leo', 'playing', 'gem_grab');
  const input = createEmptyInput();
  const player = world.actors.find((a) => a.isPlayer)!;
  assert.equal(world.mode, 'gem_grab');
  assert.ok(world.pickups.some((p) => p.active && p.kind === 'gem'));

  // Solving gem_vault grants +3 gems + 100% Super
  player.gemsHeld = 7;
  applyAmcPowerUp(world, 'correct', 'gem_vault');
  assert.equal(player.gemsHeld, 10);
  assert.equal(player.superCharge, 100);

  // Stepping world starts Blue 15-second Gem Grab countdown
  stepBrawlWorld(world, input, 1 / 30);
  const snap = extractHudSnapshot(world);
  assert.equal(snap.blueGems, 10);
  assert.equal(snap.gemCountdownTeam, 'blue');
  assert.ok(snap.gemCountdownSeconds >= 14);
});

test('Solo Showdown spawns 6 FFA brawlers, closes poison storm, and grants +3 Power Cubes on AMC 8 solve', () => {
  const world = createBrawlWorld('blitz', 'Leo', 'playing', 'showdown');
  const input = createEmptyInput();
  const player = world.actors.find((a) => a.isPlayer)!;
  assert.equal(world.actors.length, 6);
  const baseMaxHp = player.maxHp;

  // AMC 8 showdown_crate adds +3 Power Cubes (+1050 Max HP)
  applyAmcPowerUp(world, 'correct', 'showdown_crate');
  assert.equal(player.powerCubes, 3);
  assert.equal(player.maxHp, baseMaxHp + 1050);

  // Advance past 4s so poison storm starts closing in
  for (let i = 0; i < 160; i++) {
    stepBrawlWorld(world, input, 1 / 30);
  }
  assert.ok(world.stormInset > 0, 'Showdown poison storm must close in after opening 4s');
});

test('Boss Fight spawns 24,000 HP Robo-Keeper and AMC 8 boss_shield deals 3,200 crit damage + stun', () => {
  const world = createBrawlWorld('keeper', 'Leo', 'playing', 'boss_fight');
  const boss = world.actors.find((a) => a.isBoss)!;
  assert.ok(boss);
  assert.equal(boss.maxHp, 24000);
  boss.invulnTimer = 0;

  applyAmcPowerUp(world, 'correct', 'boss_shield');
  assert.equal(boss.hp, 24000 - 3200);
  assert.ok(boss.stunTimer > 2.0, 'AMC 8 Orbital Strike must stun the Boss');
});

test('Bounty: Star Striker tracks overhead star bounties, +3 star AMC 8 surge, and 20-star victory', () => {
  const world = createBrawlWorld('striker', 'Leo', 'playing', 'bounty');
  const input = createEmptyInput();
  const player = world.actors.find((a) => a.isPlayer)!;
  assert.equal(world.mode, 'bounty');
  assert.equal(player.bountyStars, 2);
  assert.ok(world.pickups.some((p) => p.active && p.kind === 'bounty_star'));

  // Solving bounty_star awards +3 Stars to Blue team + raises player bounty + 100% Super
  applyAmcPowerUp(world, 'correct', 'bounty_star');
  assert.equal(world.blueScore, 3);
  assert.equal(player.bountyStars, 3);
  assert.equal(player.superCharge, 100);

  // Pushing Blue stars to 20 ends match with Blue victory
  world.blueScore = 18;
  applyAmcPowerUp(world, 'correct', 'bounty_star');
  assert.ok(world.blueScore >= 20);
  assert.equal(world.winner, 'blue');

  for (let i = 0; i < 50; i++) {
    stepBrawlWorld(world, input, 1 / 60);
  }
  assert.equal(world.phase, 'gameover');
});

test('Heist: Vault Breakers spawns 18,000 HP safes, applies projectile siege damage, and fires 4,500-DMG AMC 8 barrage', () => {
  const world = createBrawlWorld('striker', 'Leo', 'playing', 'heist');
  const input = createEmptyInput();
  const player = world.actors.find((a) => a.isPlayer)!;
  assert.equal(world.mode, 'heist');
  assert.equal(world.blueSafeHp, 18000);
  assert.equal(world.redSafeHp, 18000);

  // Direct primary shot at Red Safe deals siege damage
  player.x = 1275 - 120;
  player.y = world.height / 2;
  player.attackCooldown = 0;
  assert.equal(firePrimary(world, player, 0), true);
  for (let i = 0; i < 20; i++) {
    stepBrawlWorld(world, input, 1 / 60);
  }
  assert.ok(world.redSafeHp < 18000, 'Blue projectile must damage the Red Trophy Safe');

  // AMC 8 heist_barrage deals 4,500 crit damage to Red Safe and repairs Blue Safe by +2,000
  world.blueSafeHp = 12000;
  const redBefore = world.redSafeHp;
  applyAmcPowerUp(world, 'correct', 'heist_barrage');
  assert.equal(world.redSafeHp, Math.max(0, redBefore - 4500));
  assert.equal(world.blueSafeHp, 14000);
  assert.equal(player.superCharge, 100);
});

test('all 6 game modes automatically trigger mandatory AMC 8 challenges without Star Drops or input', () => {
  const modes = ['brawl_ball', 'gem_grab', 'bounty', 'showdown', 'heist', 'boss_fight'] as const;
  for (const mode of modes) {
    const world = createBrawlWorld('striker', 'Jeremy', 'playing', mode);
    const input = createEmptyInput();
    // Freeze actors safely away from Star Drops so we test the pure mandatory checkpoint clock
    world.starDrop.spawnTimer = 999;
    let triggered: string | null = null;
    for (let i = 0; i < 650; i++) {
      stepBrawlWorld(world, input, 1 / 30);
      if (world.pendingMathTrigger) {
        triggered = world.pendingMathTrigger;
        break;
      }
    }
    assert.ok(triggered !== null, `Mode "${mode}" MUST trigger a mandatory AMC 8 challenge within 20s`);
    // Timer stays at 0 if dodged, and resets to 25s only once applyAmcPowerUp completes
    if (triggered === 'match_checkpoint') {
      assert.equal(world.mathCheckpointTimer, 0);
    }
    world.pendingMathTrigger = null;
    applyAmcPowerUp(world, 'correct', triggered as Parameters<typeof applyAmcPowerUp>[2]);
    assert.equal(world.mathCheckpointTimer, 25);
  }
});

test('Showdown ends cleanly when matchTime reaches 0 and Brawl Ball Overtime is capped', () => {
  const sd = createBrawlWorld('blitz', 'Jeremy', 'playing', 'showdown');
  const input = createEmptyInput();
  sd.matchTime = 0.05;
  sd.mathCheckpointTimer = 25;
  stepBrawlWorld(sd, input, 0.05);
  assert.equal(sd.phase, 'gameover', 'Showdown must end when matchTime hits 0');

  const bb = createBrawlWorld('striker', 'Jeremy', 'playing', 'brawl_ball');
  bb.overtime = true;
  bb.overtimeTimer = 0.04;
  bb.mathCheckpointTimer = 25;
  stepBrawlWorld(bb, input, 0.05);
  assert.equal(bb.phase, 'gameover', 'Brawl Ball Overtime must cap and never run forever');
});

test('analog touch joystick moves player smoothly in any direction and auto-aim shoots toward targets', () => {
  const world = createBrawlWorld('striker', 'Jeremy', 'playing', 'brawl_ball', 25, 19);
  assert.equal(world.playerNum, 19);
  const input = createEmptyInput();
  const player = world.actors.find((a) => a.isPlayer)!;
  const startX = player.x;
  const startY = player.y;

  // Drag virtual joystick diagonally down-right (iPad touch analog axis)
  input.moveAxisX = 0.8;
  input.moveAxisY = 0.6;
  input.usePointerAim = false;
  for (let i = 0; i < 20; i++) {
    stepBrawlWorld(world, input, 1 / 30);
  }
  assert.ok(player.x > startX + 80, `Expected joystick to move player right from ${startX}, got ${player.x}`);
  assert.ok(player.y > startY + 50, `Expected joystick to move player down from ${startY}, got ${player.y}`);

  // Auto-aim quick-fire triggers projectile cleanly toward nearest rival
  const aimAngle = computeAutoAimAngle(world, player);
  assert.ok(Number.isFinite(aimAngle), 'computeAutoAimAngle must return a valid finite angle');
  input.autoFireJustPressed = true;
  stepBrawlWorld(world, input, 1 / 60);
  assert.ok(
    world.projectiles.some((p) => p.active && p.ownerId === player.id),
    'Auto-aim quick-fire must spawn a player projectile'
  );
});

test('out-of-combat HP auto-regeneration heals damaged player after 3 seconds without combat', () => {
  const world = createBrawlWorld('striker', 'Jeremy', 'playing', 'brawl_ball', 25, 19);
  const input = createEmptyInput();
  const player = world.actors.find((a) => a.isPlayer)!;

  // Move rivals far away so they don't hit the player during regen window
  for (const a of world.actors) {
    if (a.team === 'red') {
      a.x = 1350;
      a.y = 750;
      a.stunTimer = 10;
    }
  }
  player.hp = Math.round(player.maxHp * 0.5);
  player.timeSinceCombat = 0;
  const hpAfterDamage = player.hp;

  // After 2.0s out of combat -> should NOT regen yet
  for (let i = 0; i < 60; i++) {
    stepBrawlWorld(world, input, 1 / 30);
  }
  assert.equal(player.hp, hpAfterDamage, 'HP should not regenerate before 3.0s out of combat');

  // After 2.5 more seconds (4.5s total) -> MUST regenerate HP!
  for (let i = 0; i < 75; i++) {
    stepBrawlWorld(world, input, 1 / 30);
  }
  assert.ok(player.hp > hpAfterDamage + 300, `Expected HP regen above ${hpAfterDamage + 300}, got ${player.hp}`);
});




