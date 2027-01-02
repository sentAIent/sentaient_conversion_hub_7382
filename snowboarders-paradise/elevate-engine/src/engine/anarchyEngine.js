// Pure GTA-Style Unstrap & Mountain Anarchy Free-For-All Combat Engine
// Zero DOM/Three imports — 100% deterministic and Node unit-testable.

export const WEAPONS = {
  FISTS: { id: 'FISTS', label: 'FISTS', hotkey: '1' },
  SNOWBOARD: { id: 'SNOWBOARD', label: 'BOARD', hotkey: '2' },
  SKI_POLE: { id: 'SKI_POLE', label: 'POLE', hotkey: '3' },
};

export const WEAPON_LIST = ['FISTS', 'SNOWBOARD', 'SKI_POLE'];

export const ATTACKS = {
  FISTS_LIGHT_1:   { id: 'FISTS_LIGHT_1',   label: 'LEFT JAB',            weapon: 'FISTS',     kind: 'LIGHT',    anim: 'JAB',         dmg: 22,  range: 3.5,  arcCos: 0.2,   cost: 8,  kb: 9,  launchY: 5.5,  cd: 0.25, hitStop: 0.03,  pts: 90 },
  FISTS_LIGHT_2:   { id: 'FISTS_LIGHT_2',   label: 'CROSS HOOK',          weapon: 'FISTS',     kind: 'LIGHT',    anim: 'CROSS',       dmg: 28,  range: 3.7,  arcCos: 0.15,  cost: 11, kb: 13, launchY: 6.5,  cd: 0.29, hitStop: 0.045, pts: 130 },
  FISTS_LIGHT_3:   { id: 'FISTS_LIGHT_3',   label: 'SPIN UPPERCUT',       weapon: 'FISTS',     kind: 'LIGHT',    anim: 'UPPERCUT',    dmg: 42,  range: 4.0,  arcCos: 0.05,  cost: 16, kb: 22, launchY: 12.5, cd: 0.42, hitStop: 0.09,  pts: 220 },
  FISTS_LIGHT_4:   { id: 'FISTS_LIGHT_4',   label: 'ROUNDHOUSE KICK',     weapon: 'FISTS',     kind: 'LIGHT',    anim: 'KICK',        dmg: 48,  range: 4.3,  arcCos: -0.2,  cost: 16, kb: 26, launchY: 9.5,  cd: 0.42, hitStop: 0.085, pts: 260 },
  FISTS_HEAVY:     { id: 'FISTS_HEAVY',     label: 'HAYMAKER',            weapon: 'FISTS',     kind: 'HEAVY',    anim: 'UPPERCUT',    dmg: 55,  range: 4.2,  arcCos: 0.0,   cost: 24, kb: 28, launchY: 11.0, cd: 0.55, hitStop: 0.12,  pts: 310 },
  DROPKICK:        { id: 'DROPKICK',        label: 'FLYING DROPKICK',     weapon: 'FISTS',     kind: 'DROPKICK', anim: 'DROPKICK',    dmg: 68,  range: 4.8,  arcCos: 0.1,   cost: 22, kb: 36, launchY: 13.5, cd: 0.62, hitStop: 0.13,  pts: 380 },
  COUNTER_STRIKE:  { id: 'COUNTER_STRIKE',  label: 'PERFECT COUNTER!',    weapon: 'FISTS',     kind: 'COUNTER',  anim: 'UPPERCUT',    dmg: 75,  range: 4.6,  arcCos: -0.4,  cost: 0,  kb: 34, launchY: 14.0, cd: 0.35, hitStop: 0.14,  pts: 420 },
  GROUND_STOMP:    { id: 'GROUND_STOMP',    label: 'GROUND STOMP!',       weapon: 'FISTS',     kind: 'STOMP',    anim: 'STOMP',       dmg: 110, range: 3.6,  arcCos: -1.0,  cost: 10, kb: 16, launchY: 11.0, cd: 0.45, hitStop: 0.13,  pts: 360 },
  SPEAR_TACKLE:    { id: 'SPEAR_TACKLE',    label: 'SPEAR TACKLE!',       weapon: 'FISTS',     kind: 'SPEAR',    anim: 'SPEAR',       dmg: 72,  range: 4.8,  arcCos: 0.15,  cost: 18, kb: 32, launchY: 8.5,  cd: 0.58, hitStop: 0.12,  pts: 340 },
  AURA_FINISHER:   { id: 'AURA_FINISHER',   label: '1000× AURA SUPERNOVA',weapon: 'FISTS',     kind: 'FINISHER', anim: 'FINISHER',    dmg: 140, range: 11.5, arcCos: -1.0,  cost: 0,  kb: 44, launchY: 19.0, cd: 0.85, hitStop: 0.18,  pts: 750 },
  SNOWBOARD_LIGHT: { id: 'SNOWBOARD_LIGHT', label: 'EDGE SLASH',          weapon: 'SNOWBOARD', kind: 'LIGHT',    anim: 'BOARD_SMASH', dmg: 38,  range: 4.9,  arcCos: -0.05, cost: 16, kb: 20, launchY: 8.5,  cd: 0.4,  hitStop: 0.065, pts: 190 },
  SNOWBOARD_HEAVY: { id: 'SNOWBOARD_HEAVY', label: 'BOARD SMASH',         weapon: 'SNOWBOARD', kind: 'HEAVY',    anim: 'BOARD_SMASH', dmg: 76,  range: 5.6,  arcCos: -0.3,  cost: 28, kb: 38, launchY: 13.0, cd: 0.68, hitStop: 0.14,  pts: 450 },
  SKI_POLE_LIGHT:  { id: 'SKI_POLE_LIGHT',  label: 'POLE THRUST',         weapon: 'SKI_POLE',  kind: 'LIGHT',    anim: 'POLE_SWEEP',  dmg: 30,  range: 5.1,  arcCos: 0.32,  cost: 12, kb: 15, launchY: 6.5,  cd: 0.31, hitStop: 0.04,  pts: 150 },
  SKI_POLE_HEAVY:  { id: 'SKI_POLE_HEAVY',  label: 'CROWD SWEEP',         weapon: 'SKI_POLE',  kind: 'HEAVY',    anim: 'POLE_SWEEP',  dmg: 50,  range: 5.4,  arcCos: -0.15, cost: 22, kb: 26, launchY: 9.5,  cd: 0.54, hitStop: 0.1,   pts: 280 },
};

export const HEAT_TIERS = [
  'CHILL APRÈS',
  'LIFT-LINE BRAWL',
  'PATROL ALERT',
  'MOUNTAIN RIOT',
  'HELI MANHUNT',
  'FULL ALPINE ANARCHY',
];

function pushFeed(feed, text) {
  return [{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text }, ...(feed || [])].slice(0, 5);
}

export function createAnarchyState() {
  return {
    isUnstrapped: false,
    weapon: 'FISTS',
    hp: 100,
    maxHp: 100,
    stamina: 100,
    maxStamina: 100,
    rage: 0,
    comboHits: 0,
    comboStep: 0,
    comboTimer: 0,
    koCount: 0,
    koStreak: 0,
    score: 0,
    heat: 0,
    wantedStars: 0,
    isBlocking: false,
    status: 'ACTIVE',
    wastedTimer: 0,
    attackCd: 0,
    dodgeTimer: 0,
    dodgeCd: 0,
    dodgeDirX: 0,
    dodgeDirZ: 0,
    iFrames: 0,
    parryWindow: 0,
    grabbedNpcId: null,
    grabTimer: 0,
    lockedTargetId: null,
    droppedBoardPos: null,
    feed: [],
  };
}

export function toggleUnstrap(state, pos = { x: 0, y: 0, z: 880 }, rotY = Math.PI) {
  if (state.status === 'WASTED') return state;
  const nextUnstrapped = !state.isUnstrapped;
  if (nextUnstrapped) {
    return {
      ...state,
      isUnstrapped: true,
      isBlocking: false,
      comboStep: 0,
      droppedBoardPos: {
        x: pos.x + Math.cos(rotY) * 1.25,
        y: pos.y || 0,
        z: pos.z - Math.sin(rotY) * 1.25,
        rotY,
      },
      feed: pushFeed(state.feed, 'UNSTRAPPED — MOUNTAIN ANARCHY!'),
    };
  }
  return {
    ...state,
    isUnstrapped: false,
    isBlocking: false,
    comboStep: 0,
    droppedBoardPos: null,
    feed: pushFeed(state.feed, 'STRAPPED IN — BACK TO SHREDDING'),
  };
}

export function setWeapon(state, weaponId) {
  const w = String(weaponId || '').toUpperCase();
  if (!WEAPONS[w] || state.weapon === w) return state;
  return {
    ...state,
    weapon: w,
    comboStep: 0,
    feed: pushFeed(state.feed, `EQUIPPED ${WEAPONS[w].label}`),
  };
}

export function triggerAttack(state, kind = 'LIGHT') {
  if (!state.isUnstrapped || state.status === 'WASTED') {
    return { state, spec: null, ok: false };
  }
  const mode = String(kind).toUpperCase();
  if (mode !== 'COUNTER' && state.attackCd > 0) {
    return { state, spec: null, ok: false };
  }

  let key;
  let nextStep = state.comboStep || 0;
  let rageCost = 0;

  if (mode === 'DROPKICK') {
    key = 'DROPKICK';
    nextStep = 0;
  } else if (mode === 'COUNTER') {
    key = 'COUNTER_STRIKE';
    nextStep = 0;
  } else if (mode === 'STOMP') {
    key = 'GROUND_STOMP';
    nextStep = 0;
  } else if (mode === 'SPEAR') {
    key = 'SPEAR_TACKLE';
    nextStep = 0;
  } else if (mode === 'FINISHER') {
    if ((state.rage || 0) < 60) return { state, spec: null, ok: false };
    key = 'AURA_FINISHER';
    rageCost = 60;
    nextStep = 0;
  } else {
    const isHeavy = mode === 'HEAVY';
    if (state.weapon === 'FISTS' && !isHeavy) {
      const step = nextStep % 4;
      key = `FISTS_LIGHT_${step + 1}`;
      nextStep = (step + 1) % 4;
    } else {
      key = `${state.weapon}_${isHeavy ? 'HEAVY' : 'LIGHT'}`;
      nextStep = 0;
    }
  }

  const spec = ATTACKS[key];
  if (!spec || state.stamina < spec.cost) {
    return { state, spec: null, ok: false };
  }
  return {
    ok: true,
    spec,
    state: {
      ...state,
      stamina: Math.max(0, state.stamina - spec.cost),
      rage: Math.max(0, (state.rage || 0) - rageCost),
      attackCd: spec.cd,
      comboStep: nextStep,
      isBlocking: false,
      parryWindow: 0,
    },
  };
}

export function triggerDodge(state, dirX = 0, dirZ = 1) {
  if (!state.isUnstrapped || state.status === 'WASTED' || state.dodgeCd > 0 || state.stamina < 14) {
    return { ok: false, state };
  }
  const len = Math.hypot(dirX, dirZ) || 1;
  return {
    ok: true,
    state: {
      ...state,
      stamina: Math.max(0, state.stamina - 14),
      dodgeTimer: 0.34,
      dodgeCd: 0.55,
      iFrames: 0.36,
      dodgeDirX: dirX / len,
      dodgeDirZ: dirZ / len,
      isBlocking: false,
      parryWindow: 0,
    },
  };
}

export function triggerParryStart(state) {
  if (!state.isUnstrapped || state.status === 'WASTED') return state;
  return { ...state, isBlocking: true, parryWindow: 0.32 };
}

export function checkPerfectParry(state) {
  return Boolean(state && (state.parryWindow || 0) > 0);
}

export function findLockTarget(playerPos, heading = 0, npcs = [], maxDist = 14) {
  const fx = Math.sin(heading);
  const fz = Math.cos(heading);
  let best = null;
  let bestScore = Infinity;
  for (let i = 0; i < npcs.length; i++) {
    const n = npcs[i];
    if (!n || n.knockedOut || n.faction === 'RIDER' || n.isGrabbed) continue;
    const dx = n.x - playerPos.x;
    const dz = n.z - playerPos.z;
    const d = Math.hypot(dx, dz);
    if (d > maxDist) continue;
    const dot = d > 0.01 ? (dx / d) * fx + (dz / d) * fz : 1;
    // Prefer close targets roughly in front of the player
    const score = d - dot * 3.5;
    if (score < bestScore) {
      bestScore = score;
      best = n;
    }
  }
  return best;
}

export function findDownedTarget(playerPos, npcs = [], maxDist = 3.5) {
  let best = null;
  let bestD = maxDist;
  for (let i = 0; i < npcs.length; i++) {
    const n = npcs[i];
    if (!n || n.knockedOut || n.faction === 'RIDER' || (n.knockdownTimer || 0) <= 0) continue;
    const d = Math.hypot(n.x - playerPos.x, n.z - playerPos.z);
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

export function resolveDominoImpact(flyingNpc, victimNpc) {
  if (!flyingNpc || !victimNpc || victimNpc.knockedOut || victimNpc.faction === 'RIDER' || flyingNpc.id === victimNpc.id) {
    return { hit: false, dmg: 0, ko: false, kb: { x: 0, y: 0, z: 0 } };
  }
  const spd = Math.hypot(flyingNpc.vx || 0, flyingNpc.vz || 0);
  if (spd < 9) return { hit: false, dmg: 0, ko: false, kb: { x: 0, y: 0, z: 0 } };
  const dx = victimNpc.x - flyingNpc.x;
  const dz = victimNpc.z - flyingNpc.z;
  const dist = Math.hypot(dx, dz);
  if (dist > 2.1 || Math.abs((victimNpc.y || 0) - (flyingNpc.y || 0)) > 2.8) {
    return { hit: false, dmg: 0, ko: false, kb: { x: 0, y: 0, z: 0 } };
  }
  const dmg = 48;
  const rem = Math.max(0, (victimNpc.hp ?? 95) - dmg);
  const ko = rem <= 0;
  const nx = dist > 0.01 ? dx / dist : (flyingNpc.vx || 0) / spd;
  const nz = dist > 0.01 ? dz / dist : (flyingNpc.vz || 0) / spd;
  return {
    hit: true,
    dmg,
    ko,
    remainingHp: rem,
    kb: { x: nx * spd * 0.78, y: 11.0, z: nz * spd * 0.78 },
  };
}

// 1000× Snowboarder Aura Balance:
// Snowboarders are practically immortal vs. skiers & Ski Patrol — hits barely register (0.001 HP/hit),
// can NEVER drop HP below 50 (or KO/WASTE you), and skiers bounce back with Aura recoil!
export const SKIER_AURA_CHIP_DMG = 0.001;
export const SNOWBOARDER_AURA_DMG_MULT = 2.5;
export const SNOWBOARDER_AURA_KB_MULT = 1.75;

export function isSkierAttacker(sourceLabel = '') {
  const s = String(sourceLabel || '').toUpperCase();
  return s.includes('SKIER') || s.includes('PATROL');
}

export function resolveHit(attacker, target, spec) {
  if (!attacker || !target || !spec || target.knockedOut || (target.hp ?? 100) <= 0) {
    return { hit: false, dmg: 0, ko: false, remainingHp: target?.hp ?? 0, kb: { x: 0, y: 0, z: 0 } };
  }
  const dx = target.x - attacker.x;
  const dz = target.z - attacker.z;
  const dy = (target.y ?? attacker.y ?? 0) - (attacker.y ?? 0);
  const dist = Math.hypot(dx, dz);
  if (dist > spec.range || Math.abs(dy) > 3.6) {
    return { hit: false, dmg: 0, ko: false, remainingHp: target.hp ?? 100, kb: { x: 0, y: 0, z: 0 } };
  }
  const fx = Math.sin(attacker.rotY || 0);
  const fz = Math.cos(attacker.rotY || 0);
  const nx = dist > 0.01 ? dx / dist : fx;
  const nz = dist > 0.01 ? dz / dist : fz;
  if (dist > 0.01 && nx * fx + nz * fz < spec.arcCos) {
    return { hit: false, dmg: 0, ko: false, remainingHp: target.hp ?? 100, kb: { x: 0, y: 0, z: 0 } };
  }
  const targetIsSkier = target.isSkier || isSkierAttacker(target.faction);
  const auraDmgMult = targetIsSkier ? SNOWBOARDER_AURA_DMG_MULT : 1.0;
  const auraKbMult = targetIsSkier ? SNOWBOARDER_AURA_KB_MULT : 1.0;
  const rageMult = 1 + Math.min(0.65, (attacker.rage || 0) / 150);
  const dmg = Math.round(spec.dmg * rageMult * auraDmgMult);
  const rem = Math.max(0, (target.hp ?? 100) - dmg);
  const ko = rem <= 0;
  const kbForce = spec.kb * auraKbMult * (ko ? 1.4 : 0.85);
  return {
    hit: true,
    dmg,
    ko,
    remainingHp: rem,
    kb: { x: nx * kbForce, y: spec.launchY || (ko ? 14 : 6.2), z: nz * kbForce },
  };
}

export function escalateHeat(state, weight = 0.65) {
  const heat = Math.min(5.99, Math.max(0, (state.heat || 0) + weight));
  const wantedStars = Math.min(5, Math.floor(heat));
  const leveled = wantedStars > (state.wantedStars || 0);
  return {
    ...state,
    heat,
    wantedStars,
    feed: leveled ? pushFeed(state.feed, `★${wantedStars} ${HEAT_TIERS[wantedStars]}`) : state.feed,
  };
}

export function registerHitLanded(state, spec, ko, targetLabel = 'RIVAL') {
  const comboHits = (state.comboHits || 0) + 1;
  const mult = Math.min(4.0, 1 + (comboHits - 1) * 0.25);
  const pts = Math.round((spec.pts || 100) * mult + (ko ? 350 : 0));
  let next = {
    ...state,
    comboHits,
    comboTimer: 3.4,
    rage: Math.min(100, (state.rage || 0) + (ko ? 24 : 12)),
    koCount: ko ? (state.koCount || 0) + 1 : state.koCount || 0,
    koStreak: ko ? (state.koStreak || 0) + 1 : state.koStreak || 0,
    score: (state.score || 0) + pts,
    feed: ko ? pushFeed(state.feed, `KO! ${targetLabel} (${spec.label}) +${pts}`) : state.feed,
  };
  if (ko) next = escalateHeat(next, targetLabel.includes('PATROL') ? 1.25 : 0.65);
  return next;
}

export function registerAuraKO(state, targetLabel = 'SKIER') {
  const label = String(targetLabel || 'SKIER').toUpperCase();
  const next = {
    ...state,
    koCount: (state.koCount || 0) + 1,
    koStreak: (state.koStreak || 0) + 1,
    score: (state.score || 0) + 450,
    rage: Math.min(100, (state.rage || 0) + 18),
    feed: pushFeed(state.feed, `1000× AURA VAPORIZED ${label} +450!`),
  };
  return escalateHeat(next, label.includes('PATROL') ? 0.9 : 0.45);
}

export function applyPlayerDamage(state, rawDmg, sourceLabel = 'RIVAL') {
  if (state.status === 'WASTED') return state;

  // 1000× Snowboarder Aura: skiers & ski patrol barely scratch you and can NEVER drop HP below 50 or KO/WASTE you!
  if (isSkierAttacker(sourceLabel)) {
    const chip = state.isBlocking ? SKIER_AURA_CHIP_DMG * 0.25 : SKIER_AURA_CHIP_DMG;
    const floorHp = state.hp >= 50 ? 50 : Math.max(1, state.hp);
    const hp = Math.max(floorHp, +(state.hp - chip).toFixed(4));
    const rage = Math.min(100, (state.rage || 0) + (state.isBlocking ? 15 : 10));
    return {
      ...state,
      hp,
      rage,
      feed: state.isBlocking ? pushFeed(state.feed, `AURA DEFLECTED ${sourceLabel}`) : state.feed,
    };
  }

  const dmg = Math.max(0, Math.round(state.isBlocking ? rawDmg * 0.25 : rawDmg));
  const hp = Math.max(0, state.hp - dmg);
  const rage = Math.min(100, (state.rage || 0) + (state.isBlocking ? 15 : 7));
  if (hp <= 0) {
    return {
      ...state,
      hp: 0,
      rage,
      status: 'WASTED',
      wastedTimer: 2.5,
      comboHits: 0,
      comboTimer: 0,
      koStreak: 0,
      isBlocking: false,
      feed: pushFeed(state.feed, `WASTED BY ${sourceLabel}`),
    };
  }
  return {
    ...state,
    hp,
    rage,
    feed: state.isBlocking ? pushFeed(state.feed, `BLOCKED ${sourceLabel}`) : state.feed,
  };
}

export function tickAnarchy(state, dtRaw = 0.016) {
  const dt = Math.max(0, Math.min(dtRaw, 0.2));
  if (state.status === 'WASTED') {
    const wastedTimer = Math.max(0, state.wastedTimer - dt);
    if (wastedTimer <= 0) {
      return {
        ...state,
        status: 'ACTIVE',
        hp: state.maxHp,
        stamina: state.maxStamina,
        wastedTimer: 0,
        comboHits: 0,
        comboTimer: 0,
        feed: pushFeed(state.feed, 'RESPAWNED — ROUND 2!'),
      };
    }
    return { ...state, wastedTimer };
  }
  const attackCd = Math.max(0, state.attackCd - dt);
  const dodgeTimer = Math.max(0, (state.dodgeTimer || 0) - dt);
  const dodgeCd = Math.max(0, (state.dodgeCd || 0) - dt);
  const iFrames = Math.max(0, (state.iFrames || 0) - dt);
  const parryWindow = Math.max(0, (state.parryWindow || 0) - dt);
  const grabTimer = Math.max(0, (state.grabTimer || 0) - dt);
  const grabbedNpcId = grabTimer <= 0 ? null : state.grabbedNpcId;
  const hp = Math.min(state.maxHp, +(state.hp + 2.5 * dt).toFixed(4));
  const stamina = Math.min(state.maxStamina, state.stamina + (state.isBlocking ? 8 : 24) * dt);
  const comboTimer = Math.max(0, state.comboTimer - dt);
  const comboHits = comboTimer <= 0 ? 0 : state.comboHits;
  const rage = Math.max(0, state.rage - 2.0 * dt);
  return { ...state, attackCd, dodgeTimer, dodgeCd, iFrames, parryWindow, grabTimer, grabbedNpcId, hp, stamina, comboTimer, comboHits, rage };
}

export function addFeedEvent(state, text) {
  return { ...state, feed: pushFeed(state.feed, text) };
}

// True Mountain-Wide Free-For-All Target Selector:
// Skiers fight Snowboarders, Snowboarders fight Skiers, everyone jumps nearby brawlers,
// and Ski Patrol hunts the player aggressively!
export function pickBrawlTarget(npc, player, allNpcs = [], aggroRadius = 62) {
  if (!npc || npc.knockedOut) return null;
  const isPatrol = npc.faction === 'PATROL';
  let best = null;
  let bestDist = isPatrol ? aggroRadius * 1.6 : aggroRadius;

  // Fellow snowboarders (RIDER) team up with the player to demolish skiers & Ski Patrol!
  if (npc.faction !== 'RIDER' && player && player.status !== 'WASTED') {
    const pDist = Math.hypot(player.x - npc.x, player.z - npc.z);
    if (isPatrol && pDist < bestDist) {
      return { kind: 'PLAYER', x: player.x, y: player.y, z: player.z, dist: pDist };
    }
    if (pDist < bestDist) {
      bestDist = pDist;
      best = { kind: 'PLAYER', x: player.x, y: player.y, z: player.z, dist: pDist };
    }
  }

  for (let i = 0; i < allNpcs.length; i++) {
    const other = allNpcs[i];
    if (!other || other.id === npc.id || other.knockedOut) continue;
    if (other.faction === npc.faction) continue;
    const d = Math.hypot(other.x - npc.x, other.z - npc.z);
    if (d < bestDist) {
      bestDist = d;
      best = { kind: 'NPC', npc: other, x: other.x, y: other.y, z: other.z, dist: d };
    }
  }
  return best;
}
