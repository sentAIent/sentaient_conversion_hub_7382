// Comprehensive Unit Tests for Elevate Engine (Terrain, Shredders Physics, GTA Mountain Anarchy)
const assert = require('assert');

async function run() {
  console.log('--- Starting Elevate Engine Core Test Suite ---');
  const terrain = await import('../src/engine/noiseTerrain.js');
  const shred = await import('../src/engine/shredPhysics.js');
  const anarchy = await import('../src/engine/anarchyEngine.js');
  const { createReplaySystem } = await import('../src/engine/replaySystem.js');
  const shopMod = await import('../src/engine/shopCatalog.js');
  const eventMod = await import('../src/engine/eventEngine.js');
  const lbMod = await import('../src/engine/leaderboardStore.js');
  const liftMod = await import('../src/engine/liftSystem.js');
  const avMod = await import('../src/engine/avalancheEngine.js');
  const rigMod = await import('../src/engine/characterRig.js');

  let passed = 0;
  let total = 0;
  function test(name, fn) {
    total++;
    try {
      fn();
      console.log(`  PASS: ${name}`);
      passed++;
    } catch (e) {
      console.error(`  FAIL: ${name}`);
      console.error(e);
      process.exitCode = 1;
    }
  }

  test('Terrain heightfield is deterministic and summit sits above valley', () => {
    const h1 = terrain.getHeight(12, 600);
    const h2 = terrain.getHeight(12, 600);
    assert.strictEqual(h1, h2);
    assert(terrain.getHeight(0, 880) > terrain.getHeight(0, -400) + 400);
    assert(terrain.getHeight(180, 0) > terrain.getHeight(0, 0), 'Canyon walls rise at edges');
  });

  test('Terrain normals are unit length and slope degrees stay physically valid', () => {
    const n = terrain.getNormal(10, 300);
    const len = Math.hypot(n.x, n.y, n.z);
    assert(Math.abs(len - 1.0) < 0.001, `Normal length ${len} should be ~1`);
    assert(n.y > 0.25);
    const deg = terrain.getSlopeDegrees(0, 500);
    assert(deg >= 0 && deg <= 75, `Unexpected slope deg ${deg}`);
  });

  test('Snow track buffer returns null safely in headless Node', () => {
    assert.strictEqual(terrain.createSnowTrackBuffer(), null);
  });

  test('Shred physics accelerates downhill and caps terminal speed', () => {
    let s = shred.createShredState(0, 880, terrain.getHeight(0, 880));
    for (let i = 0; i < 60; i++) {
      s = shred.stepShredPhysics(s, { forward: true }, terrain, [], 0.02);
    }
    assert(s.speed > 18, `Expected speed > 18, got ${s.speed}`);
    assert(s.speed <= 46.01, `Speed exceeded terminal cap: ${s.speed}`);
    assert(s.z < 870, 'Rider should move downhill (-Z)');
  });

  test('Ollie pop charges on hold, launches on release, and scores grabs + stomp', () => {
    let s = shred.createShredState(0, 700, terrain.getHeight(0, 700));
    for (let i = 0; i < 15; i++) s = shred.stepShredPhysics(s, { jump: true }, terrain, [], 0.025);
    assert(s.popCharge > 0.5, 'Pop charge should accumulate while holding Space');
    s = shred.stepShredPhysics(s, { jump: false }, terrain, [], 0.02);
    assert.strictEqual(s.isAirborne, true, 'Releasing Space should launch airborne');
    assert(s.vy > 15, `Expected strong pop vy > 15, got ${s.vy}`);

    // Hold Method Air grab and spin
    for (let i = 0; i < 15; i++) s = shred.stepShredPhysics(s, { grab: true, left: true }, terrain, [], 0.025);
    assert.strictEqual(s.activeGrab, 'METHOD AIR');
    assert(s.airPoints > 200);
  });

  test('Carving turns produce slashIntensity & lean angle', () => {
    let s = shred.createShredState(0, 800, terrain.getHeight(0, 800));
    s = { ...s, vx: 0, vz: -26, speed: 26 };
    for (let i = 0; i < 12; i++) s = shred.stepShredPhysics(s, { left: true }, terrain, [], 0.02);
    assert(Math.abs(s.leanAngle) > 0.1, 'Board should lean into carve');
    assert(s.slashIntensity > 0.3, 'Carving should throw powder spray');
  });

  test('Anarchy unstrap drops board & 3-hit combo progresses into Spinning Uppercut', () => {
    let st = anarchy.createAnarchyState();
    st = anarchy.toggleUnstrap(st, { x: 5, y: 10, z: 20 }, 0);
    assert.strictEqual(st.isUnstrapped, true);
    assert(st.droppedBoardPos !== null);

    const a1 = anarchy.triggerAttack(st, 'LIGHT');
    assert.strictEqual(a1.ok, true);
    assert.strictEqual(a1.spec.id, 'FISTS_LIGHT_1');
    const a2 = anarchy.triggerAttack({ ...a1.state, attackCd: 0 }, 'LIGHT');
    assert.strictEqual(a2.spec.id, 'FISTS_LIGHT_2');
    const a3 = anarchy.triggerAttack({ ...a2.state, attackCd: 0 }, 'LIGHT');
    assert.strictEqual(a3.spec.id, 'FISTS_LIGHT_3');
    assert(a3.spec.dmg > a1.spec.dmg);
  });

  test('Snowboard heavy smash delivers huge knockback & cone check rejects behind targets', () => {
    let st = anarchy.toggleUnstrap(anarchy.createAnarchyState(), { x: 0, y: 0, z: 0 }, 0);
    st = anarchy.setWeapon(st, 'SNOWBOARD');
    const atk = anarchy.triggerAttack(st, 'HEAVY');
    assert.strictEqual(atk.spec.id, 'SNOWBOARD_HEAVY');
    const hit = anarchy.resolveHit({ x: 0, y: 0, z: 0, rotY: 0, rage: 0 }, { x: 0, y: 0, z: 3.5, hp: 70 }, atk.spec);
    assert.strictEqual(hit.hit, true);
    assert.strictEqual(hit.ko, true);
    assert(hit.kb.z > 40);

    const behind = anarchy.resolveHit({ x: 0, y: 0, z: 0, rotY: 0, rage: 0 }, { x: 0, y: 0, z: -4.5, hp: 100 }, atk.spec);
    assert.strictEqual(behind.hit, false);
  });

  test('1000x Snowboarder Aura: skiers need 30+ min to chip below 50% HP and can NEVER KO rider', () => {
    let st = anarchy.createAnarchyState();
    // Simulate 1,000 consecutive hits from a pack of skiers
    for (let i = 0; i < 1000; i++) {
      st = anarchy.applyPlayerDamage(st, 15, i % 2 === 0 ? 'RIVAL SKIER' : 'SKI PATROL');
    }
    assert(st.hp > 90, `After 1,000 skier hits, snowboarder HP must stay > 90 (got ${st.hp})`);
    assert.strictEqual(st.status, 'ACTIVE', 'Skiers must never trigger WASTED');

    // Even after 20,000 hits, skiers STILL cannot drop the snowboarder below 50 HP or KO them
    for (let i = 0; i < 20000; i++) {
      st = anarchy.applyPlayerDamage(st, 50, 'RIVAL SKIER');
    }
    assert(st.hp >= 50, `HP must never drop below 50 from skiers (got ${st.hp})`);
    assert.strictEqual(st.status, 'ACTIVE');

    // Rival snowboarder (not a skier) still obeys normal 75% block + WASTED + respawn
    let vsRider = { ...anarchy.createAnarchyState(), isBlocking: true };
    vsRider = anarchy.applyPlayerDamage(vsRider, 40, 'RIVAL RIDER');
    assert.strictEqual(vsRider.hp, 90);
    vsRider = anarchy.applyPlayerDamage({ ...vsRider, isBlocking: false }, 200, 'RIVAL RIDER');
    assert.strictEqual(vsRider.status, 'WASTED');
    const revived = anarchy.tickAnarchy({ ...vsRider, wastedTimer: 0.05 }, 0.1);
    assert.strictEqual(revived.status, 'ACTIVE');
    assert.strictEqual(revived.hp, 100);

    // Aura power boost against skier targets
    const vsSkierHit = anarchy.resolveHit({ x: 0, y: 0, z: 0, rotY: 0, rage: 0 }, { x: 0, y: 0, z: 2.0, hp: 100, isSkier: true, faction: 'SKIER' }, anarchy.ATTACKS.FISTS_LIGHT_1);
    const vsRiderHit = anarchy.resolveHit({ x: 0, y: 0, z: 0, rotY: 0, rage: 0 }, { x: 0, y: 0, z: 2.0, hp: 100, isSkier: false, faction: 'RIDER' }, anarchy.ATTACKS.FISTS_LIGHT_1);
    assert(vsSkierHit.dmg > vsRiderHit.dmg, 'Snowboarder aura should hit skiers significantly harder');

    let heated = anarchy.createAnarchyState();
    for (let i = 0; i < 12; i++) heated = anarchy.escalateHeat(heated, 0.7);
    assert.strictEqual(heated.wantedStars, 5);
  });

  test('FFA pickBrawlTarget pits Skiers vs Riders and Patrol vs Player', () => {
    const player = { x: 0, y: 0, z: 25, status: 'ACTIVE' };
    const skier = { id: 1, x: 0, y: 0, z: 0, faction: 'SKIER', knockedOut: false };
    const rider = { id: 2, x: 4, y: 0, z: 2, faction: 'RIDER', knockedOut: false };
    const patrol = { id: 9, x: 0, y: 0, z: -20, faction: 'PATROL', knockedOut: false };
    const all = [skier, rider, patrol];

    assert.strictEqual(anarchy.pickBrawlTarget(skier, player, all).npc.id, 2);
    assert.strictEqual(anarchy.pickBrawlTarget(patrol, player, all).kind, 'PLAYER');

    // Fellow snowboarders (RIDER) NEVER target the player even when standing 1m away
    const closePlayer = { x: 4, y: 0, z: 3, status: 'ACTIVE' };
    const riderTarget = anarchy.pickBrawlTarget(rider, closePlayer, all);
    assert.strictEqual(riderTarget.kind, 'NPC', 'RIDER NPC must not attack player');
    assert.strictEqual(riderTarget.npc.id, 1, 'RIDER NPC should target SKIER instead of player');
  });

  test('Snowbike optional equipment climbs uphill under 450cc throttle and lands moto tricks', () => {
    const zStart = 500;
    const yStart = terrain.getHeight(0, zStart);
    let bike = { ...shred.createShredState(0, zStart, yStart), heading: 0, vx: 0, vz: 0, speed: 0 }; // Facing UPHILL (+Z)
    for (let i = 0; i < 45; i++) {
      bike = shred.stepSnowbikePhysics(bike, { forward: true }, terrain, 0.025);
    }
    assert(bike.z > zStart + 4, `Expected snowbike to climb uphill (+Z), went ${zStart} -> ${bike.z}`);
    assert(bike.y > yStart, `Expected elevation gain climbing uphill, went ${yStart} -> ${bike.y}`);

    // Pop airborne and perform Superman Seat Grab
    for (let i = 0; i < 12; i++) bike = shred.stepSnowbikePhysics(bike, { jump: true }, terrain, 0.025);
    bike = shred.stepSnowbikePhysics(bike, { jump: false }, terrain, 0.02);
    assert.strictEqual(bike.isAirborne, true, 'Snowbike should launch cleanly on pop release');
    for (let i = 0; i < 14; i++) bike = shred.stepSnowbikePhysics(bike, { grab: true, forward: true }, terrain, 0.025);
    assert.strictEqual(bike.activeGrab, 'SUPERMAN SEAT GRAB');
    assert(bike.airPoints > 300);
  });

  test('All 3 Mountain Zones + Aspen 22ft Olympic Superpipe + Base Village plateau', () => {
    const zones = Object.keys(terrain.MOUNTAIN_ZONES);
    assert.deepStrictEqual(zones, ['CHUGACH', 'HOKKAIDO', 'ASPEN_PARK']);

    terrain.setActiveZone('ASPEN_PARK');
    const pipeFloor = terrain.getHeight(0, 320);
    const pipeWall = terrain.getHeight(15, 320);
    assert(pipeWall - pipeFloor > 5.0, `Expected sculpted Olympic superpipe wall > 5m above floor (got ${pipeWall - pipeFloor})`);

    // Base Village flat plaza check
    const vCenter = terrain.getHeight(0, -800);
    const vEdge = terrain.getHeight(25, -790);
    assert(Math.abs(vCenter - vEdge) < 0.5, 'Base Village plaza should be flat');

    // Hokkaido returns valid distinct heightfield
    terrain.setActiveZone('HOKKAIDO');
    assert(Number.isFinite(terrain.getHeight(0, 400)));
    terrain.setActiveZone('CHUGACH');
  });

  test('Switch riding toggles on odd 180° landing & ground nose/tail butters score flow', () => {
    let s = shred.createShredState(0, 500, terrain.getHeight(0, 500));
    s = { ...s, vx: 0, vz: -18, speed: 18 };
    // Ground nose butter press (Shift + W)
    for (let i = 0; i < 10; i++) s = shred.stepShredPhysics(s, { grab: true, forward: true }, terrain, [], 0.02);
    assert.strictEqual(s.butterType, 'NOSE PRESS');
    assert(s.butterTilt > 0.15);
    assert(s.score > 0);

    // Simulate landing a 180° spin cleanly -> flips isSwitch to true!
    let air = {
      ...shred.createShredState(0, 400, terrain.getHeight(0, 400) + 0.05),
      isAirborne: true,
      vy: -6,
      heading: Math.PI, // aligned with fall line
      spinAccumDeg: 185,
      airPoints: 250,
      pitch: 0,
      isSwitch: false,
    };
    const landed = shred.stepShredPhysics(air, {}, terrain, [], 0.02);
    assert.strictEqual(landed.isAirborne, false);
    assert.strictEqual(landed.isSwitch, true, 'Landing an odd 180° spin should switch stance');
  });

  test('Replay ring buffer records, enters, scrubs, and plays in slow-mo', () => {
    const replay = createReplaySystem(60);
    for (let i = 0; i < 20; i++) replay.record({ x: i, y: 100, z: 800 - i });
    assert.strictEqual(replay.enter(), true);
    replay.setScrub(0.5);
    const mid = replay.getCurrentFrame();
    assert(mid && mid.x >= 8 && mid.x <= 12);
    replay.setSpeed(0.25);
    assert.strictEqual(replay.getState().speed, 0.25);
    replay.step(0.2);
    assert.strictEqual(replay.exit(), false);
  });

  test('Drip & Quiver Shop buys, guards insufficient funds, and equips loadout', () => {
    let st = shopMod.createShopState(600);
    const failBuy = shopMod.buyOrEquipItem(st, 'kits', 'GOLD_LEGEND');
    assert.strictEqual(failBuy.ok, false);
    assert.strictEqual(failBuy.reason, 'INSUFFICIENT_FUNDS');

    const okBuy = shopMod.buyOrEquipItem(st, 'kits', 'STEALTH_BLACKOUT');
    assert.strictEqual(okBuy.ok, true);
    assert.strictEqual(okBuy.action, 'BOUGHT');
    assert.strictEqual(okBuy.state.bank, 100);
    assert.strictEqual(shopMod.getEquippedLoadout(okBuy.state).kit.id, 'STEALTH_BLACKOUT');

    // Re-equipping owned free kit costs 0
    const reEquip = shopMod.buyOrEquipItem(okBuy.state, 'kits', 'BONE_OG');
    assert.strictEqual(reEquip.ok, true);
    assert.strictEqual(reEquip.action, 'EQUIPPED');
    assert.strictEqual(reEquip.state.bank, 100);
  });

  test('Extreme Run gate progression, Superpipe Jam 1.5x hype & Ghost Recorder interpolation', () => {
    let ev = eventMod.startEvent('EXTREME_RUN');
    assert.strictEqual(ev.active, true);
    assert.strictEqual(ev.totalGates, 6);
    const g1 = eventMod.EXTREME_GATES[0];
    let res = eventMod.stepEvent(ev, { x: g1.x, z: g1.z }, 200, 0.5, 200);
    assert.strictEqual(res.event.type, 'GATE_PASS');
    assert.strictEqual(res.state.gatesPassed, 1);
    assert(res.state.runScore >= 700);

    // Finish run at last gate -> time bonus awarded
    const last = { ...res.state, gateIndex: eventMod.EXTREME_GATES.length - 1 };
    const gl = eventMod.EXTREME_GATES[eventMod.EXTREME_GATES.length - 1];
    res = eventMod.stepEvent(last, { x: gl.x, z: gl.z }, 0, 0.1, 0);
    assert.strictEqual(res.event.type, 'EVENT_FINISH');
    assert.strictEqual(res.state.finished, true);
    assert(res.event.timeBonus > 0);

    // Superpipe Jam 1.5x hype multiplier when crowdHype >= 60
    let jam = { ...eventMod.startEvent('SUPERPIPE_JAM'), crowdHype: 80 };
    jam = eventMod.stepEvent(jam, { x: 0, z: 300 }, 1000, 0.1, 1000).state;
    assert.strictEqual(jam.runScore, 1500);

    // Ghost Recorder linear interpolation
    const rec = eventMod.createGhostRecorder(0.1);
    rec.sample(0, { x: 0, y: 100, z: 800, heading: Math.PI, pitch: 0 });
    rec.sample(1, { x: 10, y: 90, z: 700, heading: Math.PI, pitch: 0.2 });
    const mid = rec.evaluateAt(rec.getFrames(), 0.5);
    assert(Math.abs(mid.x - 5) < 0.01 && Math.abs(mid.z - 750) < 0.01);
  });

  test('Leaderboards seed per zone, rank immutably, cap at 8, and detect records', () => {
    const base = lbMod.createDefaultLeaderboards();
    assert(base.CHUGACH.shred.length >= 3);
    assert(base.ASPEN_PARK.trick.length >= 3);
    const sub = lbMod.submitScore(base, { zone: 'CHUGACH', category: 'shred', name: 'YOU', score: 99999, detail: '6/6 GATES' });
    assert.strictEqual(sub.isNewRecord, true);
    assert.strictEqual(sub.rank, 1);
    assert.strictEqual(sub.boards.CHUGACH.shred[0].name, 'YOU');
    assert(base.CHUGACH.shred[0].name !== 'YOU', 'submitScore must be immutable');
    // Cap at 8 entries
    let many = sub.boards;
    for (let i = 0; i < 12; i++) {
      many = lbMod.submitScore(many, { zone: 'CHUGACH', category: 'anarchy', name: `R${i}`, score: 100 + i }).boards;
    }
    assert.strictEqual(many.CHUGACH.anarchy.length, 8);
    assert.deepStrictEqual(lbMod.loadBestGhost('CHUGACH'), { score: 0, frames: [] });
  });

  test('registerAuraKO increments KO count, streak, score, heat, and logs feed', () => {
    let st = anarchy.createAnarchyState();
    st = anarchy.registerAuraKO(st, 'PATROL');
    assert.strictEqual(st.koCount, 1);
    assert.strictEqual(st.koStreak, 1);
    assert.strictEqual(st.score, 450);
    assert(st.heat > 0);
    assert(st.feed[0].text.includes('1000× AURA VAPORIZED PATROL'));
  });

  test('Shop catalog uses Extreme branding and provides trim colors on all kits', () => {
    const allIds = Object.values(shopMod.SHOP_ITEMS).flat().map((i) => i.id);
    const allNames = Object.values(shopMod.SHOP_ITEMS).flat().map((i) => i.name.toLowerCase());
    assert(allIds.includes('EXTREME_STEALTH'), 'Expected EXTREME_STEALTH bike livery');
    assert(!allIds.some((id) => id.includes('RED_BULL')), 'No RED_BULL IDs allowed');
    assert(!allNames.some((n) => n.includes('red bull')), 'No Red Bull names allowed');
    assert(shopMod.SHOP_ITEMS.kits.every((k) => typeof k.trim === 'number'), 'Every kit must define trim hex color');
    assert(shopMod.SHOP_ITEMS.kits.some((k) => k.id === 'ARCTIC_TECH'));
    assert(shopMod.SHOP_ITEMS.kits.some((k) => k.id === 'CYBER_CARBON'));
  });

  test('Alpine Lift System: Chairlift, Gondola, Tram, T-Bar boarding, uphill motion & mid-air bail', () => {
    const sys = liftMod.createLiftSystem((x, z) => terrain.getHeight(x, z));
    assert.deepStrictEqual(Object.keys(liftMod.LIFT_TYPES), ['CHAIRLIFT', 'GONDOLA', 'TRAM', 'TBAR']);
    assert(sys.getAllCarriers().length === 38, 'Expected 14+10+2+12 = 38 carriers');

    const ride = sys.boardLiftByType('TRAM', 0);
    assert.strictEqual(ride.active, true);
    const before = sys.getRidePose(ride);
    for (let i = 0; i < 20; i++) sys.step(0.05, true, ride);
    const after = sys.getRidePose(ride);
    assert(after.z > before.z + 30, `Expected boosted tram to move uphill > 30m, got ${after.z - before.z}`);

    // Nearby boarding check
    const found = sys.findNearestBoardableCarrier(after.x + 2, after.z + 2, 18);
    assert(found && found.liftDef.id === 'TRAM');

    // Bail mid-air from Peak Aerial Tram (~26m high!) with board strapped on
    const baseShred = shred.createShredState(0, 0, terrain.getHeight(0, 0));
    const bail = sys.bailFromLift(ride, baseShred, (x, z) => terrain.getHeight(x, z));
    assert.strictEqual(bail.shred.isAirborne, true);
    assert(bail.shred.vz < 0, 'Bail should launch downhill (-Z)');
    assert(bail.dropHeight > 20, `Expected tram dropHeight > 20m, got ${bail.dropHeight}`);
    assert(bail.shred.airPoints >= 600);

    // Bail smoothly from surface Glacier T-Bar
    const tbarRide = sys.boardLiftByType('TBAR', 100);
    const tBail = sys.bailFromLift(tbarRide, baseShred, (x, z) => terrain.getHeight(x, z));
    assert.strictEqual(tBail.shred.isAirborne, true);
    assert(tBail.shred.vy > 5);
  });

  test('GTA Combat Overhaul: 4-hit combo, dropkick, dodge iFrames, parry, finisher & domino', () => {
    let st = anarchy.toggleUnstrap(anarchy.createAnarchyState(), { x: 0, y: 0, z: 0 }, 0);
    // 4-hit combo ends with Roundhouse Kick
    const a1 = anarchy.triggerAttack(st, 'LIGHT');
    const a2 = anarchy.triggerAttack({ ...a1.state, attackCd: 0 }, 'LIGHT');
    const a3 = anarchy.triggerAttack({ ...a2.state, attackCd: 0 }, 'LIGHT');
    const a4 = anarchy.triggerAttack({ ...a3.state, attackCd: 0 }, 'LIGHT');
    assert.strictEqual(a4.spec.id, 'FISTS_LIGHT_4');
    assert.strictEqual(a4.spec.anim, 'KICK');

    // Dropkick & Finisher rage gate
    const dk = anarchy.triggerAttack({ ...st, attackCd: 0, stamina: 100 }, 'DROPKICK');
    assert.strictEqual(dk.ok, true);
    assert.strictEqual(dk.spec.anim, 'DROPKICK');
    assert.strictEqual(anarchy.triggerAttack({ ...st, rage: 20 }, 'FINISHER').ok, false);
    const fin = anarchy.triggerAttack({ ...st, rage: 80 }, 'FINISHER');
    assert.strictEqual(fin.ok, true);
    assert.strictEqual(fin.state.rage, 20);

    // Dodge roll stamina & iFrames
    const dg = anarchy.triggerDodge({ ...st, stamina: 100 }, 1, 0);
    assert.strictEqual(dg.ok, true);
    assert(dg.state.iFrames > 0);
    assert.strictEqual(anarchy.triggerDodge(dg.state, 1, 0).ok, false, 'Respect dodge cooldown');

    // Timed Perfect Parry window
    const parried = anarchy.triggerParryStart(st);
    assert.strictEqual(anarchy.checkPerfectParry(parried), true);
    let expired = parried;
    for (let i = 0; i < 3; i++) expired = anarchy.tickAnarchy(expired, 0.15);
    assert.strictEqual(anarchy.checkPerfectParry(expired), false);

    // Target lock-on ignores friendly RIDER NPCs
    const npcs = [
      { id: 1, x: 0, z: 2, faction: 'RIDER', knockedOut: false },
      { id: 2, x: 0, z: 5, faction: 'SKIER', knockedOut: false },
    ];
    assert.strictEqual(anarchy.findLockTarget({ x: 0, z: 0 }, 0, npcs, 14).id, 2);

    // Domino Bowling impact
    const dom = anarchy.resolveDominoImpact(
      { id: 10, x: 0, y: 0, z: 0, vx: 20, vz: 0 },
      { id: 11, x: 1.5, y: 0, z: 0, hp: 40, faction: 'SKIER', knockedOut: false }
    );
    assert.strictEqual(dom.hit, true);
    assert.strictEqual(dom.ko, true);
    assert(dom.kb.x > 10);
  });

  test('Dynamic Avalanche Escape buries skiers, skips riders, crests & finishes at Base Village', () => {
    let av = avMod.startAvalanche(900);
    const npcs = [
      { id: 1, x: 0, z: 895, faction: 'SKIER', knockedOut: false },
      { id: 2, x: 0, z: 895, faction: 'RIDER', knockedOut: false },
    ];
    let res = avMod.stepAvalanche(av, { x: 0, z: 880 }, npcs, 0.1);
    assert(res.state.frontZ < 900, 'Avalanche wall should advance downhill (-Z)');
    assert.strictEqual(res.caughtNpcs.length, 1, 'Should bury SKIER only, not RIDER');
    assert.strictEqual(res.caughtNpcs[0].id, 1);

    const crest = avMod.stepAvalanche({ ...res.state, frontZ: 800 }, { x: 0, z: 804 }, [], 0.05);
    assert.strictEqual(crest.playerCrested, true, 'Player inside crest window should surf');

    const win = avMod.stepAvalanche(res.state, { x: 0, z: -740 }, [], 0.05);
    assert.strictEqual(win.survivedNow, true);
    assert.strictEqual(win.state.active, false);
  });

  test('Ground Stomp, Spear Tackle & findDownedTarget work deterministically', () => {
    let st = anarchy.toggleUnstrap(anarchy.createAnarchyState(), { x: 0, y: 0, z: 0 }, 0);
    const stomp = anarchy.triggerAttack({ ...st, stamina: 100 }, 'STOMP');
    assert.strictEqual(stomp.ok, true);
    assert.strictEqual(stomp.spec.id, 'GROUND_STOMP');
    const spear = anarchy.triggerAttack({ ...st, stamina: 100 }, 'SPEAR');
    assert.strictEqual(spear.ok, true);
    assert.strictEqual(spear.spec.id, 'SPEAR_TACKLE');

    const downed = anarchy.findDownedTarget({ x: 0, z: 0 }, [
      { id: 1, x: 0, z: 1.5, faction: 'RIDER', knockedOut: false, knockdownTimer: 1.0 },
      { id: 2, x: 0, z: 2.0, faction: 'SKIER', knockedOut: false, knockdownTimer: 1.2 },
    ], 3.5);
    assert.strictEqual(downed.id, 2, 'findDownedTarget must ignore friendly RIDER NPCs');
  });

  test('Leaderboards merge deduplicates & challenge code round-trips cleanly', async () => {
    const a = lbMod.createDefaultLeaderboards();
    const b = lbMod.submitScore(a, { zone: 'CHUGACH', category: 'shred', name: 'FRIEND', score: 22000, detail: '6/6 GATES' }).boards;
    const merged = lbMod.mergeLeaderboards(a, b);
    assert.strictEqual(merged.CHUGACH.shred[0].name, 'FRIEND');
    assert(merged.CHUGACH.shred.filter((r) => r.name === 'TRAVIS_X').length === 1, 'Should deduplicate identical rows');

    const code = lbMod.encodeChallengeCode(merged, 'CHUGACH');
    assert(code.startsWith('ELV-'));
    const decoded = lbMod.decodeChallengeCode(code);
    assert(decoded && decoded.CHUGACH.shred[0].name === 'FRIEND');
    assert.strictEqual(lbMod.decodeChallengeCode('BAD_CODE'), null);

    const cloud = await lbMod.syncLeaderboardsCloud(merged, '');
    assert.strictEqual(cloud.mode, 'LOCAL');
    assert.strictEqual(cloud.synced, false);
  });

  test('Stance switch rotates snowboard & bindings 180° locked together with boots/hips', () => {
    const rig = rigMod.createCharacterRig({ isSkier: false });
    // Regular stance at rest
    for (let i = 0; i < 40; i++) {
      rigMod.animateCharacterRig(rig, { mode: 'RIDE', stance: 'REGULAR', isSwitch: false, time: i * 0.02 }, 0.03);
    }
    assert(Math.abs(rig.underBoard.rotation.y) < 0.02, `Expected board near 0 in REGULAR, got ${rig.underBoard.rotation.y}`);
    assert(Math.abs((rig.hips.rotation.y - rig.underBoard.rotation.y) - Math.PI * 0.48) < 0.001);

    // Switch to GOOFY and verify board + hips stay locked at every intermediate frame
    for (let i = 0; i < 50; i++) {
      rigMod.animateCharacterRig(rig, { mode: 'RIDE', stance: 'GOOFY', isSwitch: false, time: i * 0.02 }, 0.03);
      const offset = rig.hips.rotation.y - rig.underBoard.rotation.y;
      assert(Math.abs(offset - Math.PI * 0.48) < 0.001, `Boots drifted from bindings at frame ${i}: offset=${offset}`);
    }
    assert(Math.abs(rig.underBoard.rotation.y - Math.PI) < 0.03, `Expected board near PI in GOOFY, got ${rig.underBoard.rotation.y}`);
  });

  console.log(`\nElevate Engine Tests Completed: ${passed}/${total} Passed.`);
  if (passed === total) console.log('ALL ELEVATE ENGINE TESTS PASSED PERFECTLY!\n');
}

run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
