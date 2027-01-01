// Automated Unit Tests: GTA-Style Unstrap & Mountain Anarchy Combat Engine
// Validates: Unstrap toggle, weapon cycling, 3-hit combos, heavy board smash, hit cone detection,
// block mitigation, WASTED respawn timer, wanted star escalation, and FFA NPC targeting AI.

const assert = require('assert');

async function loadModule() {
  return import('../services/anarchyCombatEngine.js');
}

async function runTests() {
  console.log('--- Starting Mountain Anarchy Combat Test Suite ---');
  const combat = await loadModule();
  let passed = 0;
  let total = 0;

  function test(name, fn) {
    total++;
    try {
      fn();
      console.log(`  PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(`  FAIL: ${name}`);
      console.error(err);
      process.exitCode = 1;
    }
  }

  test('toggleUnstrapMode drops board on unstrap and clears on strap-in immutably', () => {
    const s0 = combat.createInitialAnarchyState();
    assert.strictEqual(s0.isUnstrapped, false);
    assert.strictEqual(s0.droppedBoardPos, null);

    const s1 = combat.toggleUnstrapMode(s0, { x: 10, y: 50, z: 200 }, Math.PI);
    assert.strictEqual(s0.isUnstrapped, false, 'Original state must not mutate');
    assert.strictEqual(s1.isUnstrapped, true);
    assert(s1.droppedBoardPos && typeof s1.droppedBoardPos.x === 'number');
    assert(s1.brawlFeed.length === 1);

    const s2 = combat.toggleUnstrapMode(s1, { x: 12, y: 49, z: 198 }, Math.PI);
    assert.strictEqual(s2.isUnstrapped, false);
    assert.strictEqual(s2.droppedBoardPos, null);
  });

  test('cycleWeaponMode switches between FISTS, SNOWBOARD, and SKI_POLE', () => {
    let s = combat.createInitialAnarchyState();
    assert.strictEqual(s.weaponMode, 'FISTS');
    s = combat.cycleWeaponMode(s);
    assert.strictEqual(s.weaponMode, 'SNOWBOARD');
    s = combat.cycleWeaponMode(s);
    assert.strictEqual(s.weaponMode, 'SKI_POLE');
    s = combat.cycleWeaponMode(s);
    assert.strictEqual(s.weaponMode, 'FISTS');
    s = combat.cycleWeaponMode(s, 'SNOWBOARD');
    assert.strictEqual(s.weaponMode, 'SNOWBOARD');
  });

  test('FISTS light attacks progress through 3-hit combo and consume stamina', () => {
    let s = combat.toggleUnstrapMode(combat.createInitialAnarchyState(), { x: 0, y: 0, z: 0 }, 0);
    const a1 = combat.computePlayerAttack(s, 'LIGHT');
    assert.strictEqual(a1.performed, true);
    assert.strictEqual(a1.attackSpec.id, 'FISTS_LIGHT_1');
    s = combat.tickAnarchyTimers({ ...a1.nextState, attackCooldown: 0 }, 0.01);

    const a2 = combat.computePlayerAttack(s, 'LIGHT');
    assert.strictEqual(a2.performed, true);
    assert.strictEqual(a2.attackSpec.id, 'FISTS_LIGHT_2');
    s = { ...a2.nextState, attackCooldown: 0 };

    const a3 = combat.computePlayerAttack(s, 'LIGHT');
    assert.strictEqual(a3.performed, true);
    assert.strictEqual(a3.attackSpec.id, 'FISTS_LIGHT_3');
    assert(a3.attackSpec.damage > a1.attackSpec.damage, 'Combo finisher should hit harder');
    assert(a3.nextState.stamina < 100);
  });

  test('SNOWBOARD heavy attack delivers massive damage & knockback', () => {
    let s = combat.toggleUnstrapMode(combat.createInitialAnarchyState(), { x: 0, y: 0, z: 0 }, 0);
    s = combat.cycleWeaponMode(s, 'SNOWBOARD');
    const heavy = combat.computePlayerAttack(s, 'HEAVY');
    assert.strictEqual(heavy.performed, true);
    assert.strictEqual(heavy.attackSpec.id, 'SNOWBOARD_HEAVY');
    assert(heavy.attackSpec.damage >= 65);
    assert(heavy.attackSpec.knockback >= 30);
    assert(heavy.attackSpec.range >= 5.0);
  });

  test('resolveMeleeHit honors range and facing cone', () => {
    const attacker = { x: 0, y: 0, z: 0, rotY: 0, rage: 0 }; // Facing +Z
    const spec = combat.ATTACK_SPECS.FISTS_LIGHT_1;

    const frontHit = combat.resolveMeleeHit(attacker, { x: 0, y: 0, z: 2.5, hp: 100 }, spec);
    assert.strictEqual(frontHit.hit, true);
    assert(frontHit.damage > 0);
    assert(frontHit.knockback.z > 0);

    const tooFar = combat.resolveMeleeHit(attacker, { x: 0, y: 0, z: 10, hp: 100 }, spec);
    assert.strictEqual(tooFar.hit, false);

    const behind = combat.resolveMeleeHit(attacker, { x: 0, y: 0, z: -2.5, hp: 100 }, spec);
    assert.strictEqual(behind.hit, false);
  });

  test('applyDamageToPlayer mitigates 75% while blocking and triggers WASTED + respawn', () => {
    let s = combat.createInitialAnarchyState();
    s = { ...s, isBlocking: true };
    const blocked = combat.applyDamageToPlayer(s, 40, 'SKIER');
    assert.strictEqual(blocked.hp, 90, '75% of 40 blocked => 10 damage taken');
    assert.strictEqual(blocked.rage, 15);

    const wasted = combat.applyDamageToPlayer({ ...blocked, isBlocking: false }, 200, 'PATROL');
    assert.strictEqual(wasted.status, 'WASTED');
    assert.strictEqual(wasted.hp, 0);
    assert(wasted.wastedTimer > 0);

    const revived = combat.tickAnarchyTimers({ ...wasted, wastedTimer: 0.1 }, 0.2);
    assert.strictEqual(revived.status, 'ACTIVE');
    assert.strictEqual(revived.hp, 100);
  });

  test('Wanted stars escalate cleanly from 0 to 5 capped', () => {
    let s = combat.createInitialAnarchyState();
    for (let i = 0; i < 12; i++) {
      s = combat.escalateWantedStars(s, 0.8);
    }
    assert.strictEqual(s.wantedStars, 5);
    assert.strictEqual(combat.getHeatTierLabel(5), 'FULL ALPINE ANARCHY');
  });

  test('selectAnarchyTarget creates true FFA (Skiers fight Riders AND Player; Patrol hunts Player)', () => {
    const playerPos = { x: 0, y: 0, z: 20 };
    const skier = { id: 1, x: 0, y: 0, z: 0, isSkier: true, faction: 'SKIER', knockedOut: false };
    const rider = { id: 2, x: 3, y: 0, z: 2, isSkier: false, faction: 'RIDER', knockedOut: false };
    const otherSkier = { id: 3, x: 1, y: 0, z: 1, isSkier: true, faction: 'SKIER', knockedOut: false };
    const patrol = { id: 99, x: 0, y: 0, z: -30, isSkier: true, faction: 'PATROL', knockedOut: false };

    const all = [skier, rider, otherSkier, patrol];
    assert.strictEqual(combat.selectAnarchyTarget(skier, playerPos, false, all), null, 'No brawl while strapped in');

    const skierTarget = combat.selectAnarchyTarget(skier, playerPos, true, all);
    assert.strictEqual(skierTarget.kind, 'NPC');
    assert.strictEqual(skierTarget.id, 2, 'Skier should pick nearest opposing Rider over distant Player or ally Skier');

    const patrolTarget = combat.selectAnarchyTarget(patrol, playerPos, true, all);
    assert.strictEqual(patrolTarget.kind, 'PLAYER', 'Patrol prioritizes the player');
  });

  console.log(`\nMountain Anarchy Combat Tests Completed: ${passed}/${total} Passed.`);
  if (passed === total) console.log('ALL ANARCHY COMBAT TESTS PASSED PERFECTLY!\n');
}

runTests().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
