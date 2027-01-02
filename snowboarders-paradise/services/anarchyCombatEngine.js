// Grand Theft Auto-Style Unstrap & Mountain Anarchy Free-For-All Combat Engine
// Pure immutable state transitions + runtime pub/sub bus for 60fps R3F & React HUD sync.

export const WEAPONS = {
  FISTS: {
    id: 'FISTS',
    label: 'FISTS',
    icon: '🥊',
    hotkey: '1',
    description: 'Fast 3-hit street brawl combo (Jab → Cross → Spinning Uppercut)',
  },
  SNOWBOARD: {
    id: 'SNOWBOARD',
    label: 'SNOWBOARD',
    icon: '🏂',
    hotkey: '2',
    description: 'Heavy sweeping deck smash — huge knockback & instant KO threat',
  },
  SKI_POLE: {
    id: 'SKI_POLE',
    label: 'SKI POLE',
    icon: '⛷️',
    hotkey: '3',
    description: 'Long-reach aluminum pole slashes to keep crowds back',
  },
};

export const WEAPON_ORDER = ['FISTS', 'SNOWBOARD', 'SKI_POLE'];

export const ATTACK_SPECS = {
  FISTS_LIGHT_1: {
    id: 'FISTS_LIGHT_1',
    label: 'LEFT JAB',
    weapon: 'FISTS',
    kind: 'LIGHT',
    damage: 20,
    range: 3.4,
    arcCos: 0.25,
    staminaCost: 8,
    knockback: 7,
    cooldown: 0.26,
    hitStopMs: 0,
    score: 90,
  },
  FISTS_LIGHT_2: {
    id: 'FISTS_LIGHT_2',
    label: 'CROSS HOOK',
    weapon: 'FISTS',
    kind: 'LIGHT',
    damage: 26,
    range: 3.6,
    arcCos: 0.2,
    staminaCost: 11,
    knockback: 11,
    cooldown: 0.3,
    hitStopMs: 40,
    score: 120,
  },
  FISTS_LIGHT_3: {
    id: 'FISTS_LIGHT_3',
    label: 'SPINNING UPPERCUT',
    weapon: 'FISTS',
    kind: 'LIGHT',
    damage: 38,
    range: 3.9,
    arcCos: 0.1,
    staminaCost: 16,
    knockback: 19,
    cooldown: 0.42,
    hitStopMs: 90,
    score: 210,
  },
  FISTS_HEAVY: {
    id: 'FISTS_HEAVY',
    label: 'POWER HAYMAKER',
    weapon: 'FISTS',
    kind: 'HEAVY',
    damage: 52,
    range: 4.1,
    arcCos: 0.05,
    staminaCost: 24,
    knockback: 26,
    cooldown: 0.56,
    hitStopMs: 120,
    score: 300,
  },
  SNOWBOARD_LIGHT: {
    id: 'SNOWBOARD_LIGHT',
    label: 'EDGE SLASH',
    weapon: 'SNOWBOARD',
    kind: 'LIGHT',
    damage: 34,
    range: 4.8,
    arcCos: 0.0,
    staminaCost: 16,
    knockback: 18,
    cooldown: 0.42,
    hitStopMs: 65,
    score: 180,
  },
  SNOWBOARD_HEAVY: {
    id: 'SNOWBOARD_HEAVY',
    label: 'BOARD SMASH',
    weapon: 'SNOWBOARD',
    kind: 'HEAVY',
    damage: 70,
    range: 5.5,
    arcCos: -0.25,
    staminaCost: 30,
    knockback: 36,
    cooldown: 0.72,
    hitStopMs: 145,
    score: 420,
  },
  SKI_POLE_LIGHT: {
    id: 'SKI_POLE_LIGHT',
    label: 'POLE THRUST',
    weapon: 'SKI_POLE',
    kind: 'LIGHT',
    damage: 28,
    range: 5.0,
    arcCos: 0.35,
    staminaCost: 12,
    knockback: 14,
    cooldown: 0.32,
    hitStopMs: 45,
    score: 140,
  },
  SKI_POLE_HEAVY: {
    id: 'SKI_POLE_HEAVY',
    label: 'POLE SWEEP',
    weapon: 'SKI_POLE',
    kind: 'HEAVY',
    damage: 46,
    range: 5.3,
    arcCos: -0.1,
    staminaCost: 22,
    knockback: 24,
    cooldown: 0.58,
    hitStopMs: 110,
    score: 260,
  },
};

export const ANARCHY_HEAT_TIERS = [
  'CHILL APRÈS',
  'SLOPE BRAWL',
  'PATROL ALERT',
  'LIFT LINE RIOT',
  'SKI PATROL LOCKDOWN',
  'FULL ALPINE ANARCHY',
];

const MAX_FEED_ITEMS = 5;

function pushFeed(feed, text) {
  const entry = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text };
  return [entry, ...(Array.isArray(feed) ? feed : [])].slice(0, MAX_FEED_ITEMS);
}

export function createInitialAnarchyState() {
  return {
    isUnstrapped: false,
    weaponMode: 'FISTS',
    hp: 100,
    maxHp: 100,
    stamina: 100,
    maxStamina: 100,
    rage: 0,
    comboHits: 0,
    comboTimer: 0,
    comboStep: 0,
    koStreak: 0,
    anarchyScore: 0,
    wantedStars: 0,
    crimeHeat: 0,
    isBlocking: false,
    status: 'ACTIVE',
    wastedTimer: 0,
    attackCooldown: 0,
    lastAttackLabel: null,
    droppedBoardPos: null,
    brawlFeed: [],
  };
}

export function getHeatTierLabel(stars) {
  const clamped = Math.max(0, Math.min(5, Math.floor(stars || 0)));
  return ANARCHY_HEAT_TIERS[clamped];
}

export function toggleUnstrapMode(state, playerPos = null, playerRotY = Math.PI) {
  if (!state) state = createInitialAnarchyState();
  if (state.status === 'WASTED') return state;

  const nextUnstrapped = !state.isUnstrapped;
  if (nextUnstrapped) {
    const boardPos = playerPos
      ? {
          x: playerPos.x + Math.cos(playerRotY) * 1.15,
          y: playerPos.y || 0,
          z: playerPos.z - Math.sin(playerRotY) * 1.15,
          rotY: playerRotY,
        }
      : { x: 0, y: 0, z: 0, rotY: playerRotY };

    return {
      ...state,
      isUnstrapped: true,
      droppedBoardPos: boardPos,
      isBlocking: false,
      comboStep: 0,
      brawlFeed: pushFeed(state.brawlFeed, 'UNSTRAPPED — MOUNTAIN ANARCHY!'),
    };
  }

  return {
    ...state,
    isUnstrapped: false,
    droppedBoardPos: null,
    isBlocking: false,
    comboStep: 0,
    brawlFeed: pushFeed(state.brawlFeed, 'STRAPPED IN — BACK TO FREERIDE'),
  };
}

export function cycleWeaponMode(state, requestedMode = null) {
  if (!state) state = createInitialAnarchyState();
  let nextMode = requestedMode ? String(requestedMode).toUpperCase() : null;
  if (!nextMode || !WEAPONS[nextMode]) {
    const idx = WEAPON_ORDER.indexOf(state.weaponMode);
    nextMode = WEAPON_ORDER[(idx + 1) % WEAPON_ORDER.length];
  }
  if (nextMode === state.weaponMode) return state;

  return {
    ...state,
    weaponMode: nextMode,
    comboStep: 0,
    brawlFeed: pushFeed(state.brawlFeed, `EQUIPPED ${WEAPONS[nextMode].icon} ${WEAPONS[nextMode].label}`),
  };
}

export function computePlayerAttack(state, attackKind = 'LIGHT') {
  if (!state) state = createInitialAnarchyState();
  if (!state.isUnstrapped || state.status === 'WASTED' || state.attackCooldown > 0) {
    return { nextState: state, attackSpec: null, performed: false };
  }

  const kind = String(attackKind || 'LIGHT').toUpperCase() === 'HEAVY' ? 'HEAVY' : 'LIGHT';
  let specKey;
  let nextStep = state.comboStep || 0;

  if (state.weaponMode === 'FISTS' && kind === 'LIGHT') {
    const step = (state.comboStep || 0) % 3;
    specKey = `FISTS_LIGHT_${step + 1}`;
    nextStep = (step + 1) % 3;
  } else {
    specKey = `${state.weaponMode}_${kind}`;
    nextStep = 0;
  }

  const attackSpec = ATTACK_SPECS[specKey] || ATTACK_SPECS.FISTS_LIGHT_1;
  if (state.stamina < attackSpec.staminaCost) {
    return { nextState: state, attackSpec: null, performed: false };
  }

  const nextState = {
    ...state,
    stamina: Math.max(0, state.stamina - attackSpec.staminaCost),
    attackCooldown: attackSpec.cooldown,
    comboStep: nextStep,
    isBlocking: false,
    lastAttackLabel: attackSpec.label,
  };

  return { nextState, attackSpec, performed: true };
}

export function resolveMeleeHit(attacker, target, attackSpec) {
  const miss = { hit: false, damage: 0, ko: false, knockback: { x: 0, y: 0, z: 0 } };
  if (!attacker || !target || !attackSpec) return miss;
  if (target.knockedOut || (typeof target.hp === 'number' && target.hp <= 0)) return miss;

  const dx = target.x - attacker.x;
  const dz = target.z - attacker.z;
  const dy = (target.y ?? attacker.y ?? 0) - (attacker.y ?? 0);
  const horizDist = Math.hypot(dx, dz);

  if (horizDist > attackSpec.range || Math.abs(dy) > 3.5) {
    return miss;
  }

  // Check facing cone using attacker rotationY (forward vector = (sin(rotY), cos(rotY)))
  const rotY = attacker.rotY ?? attacker.rotationY ?? 0;
  const fx = Math.sin(rotY);
  const fz = Math.cos(rotY);

  if (horizDist > 0.01) {
    const nx = dx / horizDist;
    const nz = dz / horizDist;
    const dot = nx * fx + nz * fz;
    if (dot < attackSpec.arcCos) {
      return miss;
    }
    const rageBonus = 1 + Math.min(0.6, (attacker.rage || 0) / 160);
    const damage = Math.round(attackSpec.damage * rageBonus);
    const remainingHp = (typeof target.hp === 'number' ? target.hp : 100) - damage;
    const ko = remainingHp <= 0;
    const kb = attackSpec.knockback * (ko ? 1.35 : 0.85);
    return {
      hit: true,
      damage,
      ko,
      remainingHp: Math.max(0, remainingHp),
      knockback: {
        x: nx * kb,
        y: ko ? 15 : 6,
        z: nz * kb,
      },
    };
  }

  // Overlapping point-blank hit
  const damage = Math.round(attackSpec.damage);
  const remainingHp = (typeof target.hp === 'number' ? target.hp : 100) - damage;
  const ko = remainingHp <= 0;
  return {
    hit: true,
    damage,
    ko,
    remainingHp: Math.max(0, remainingHp),
    knockback: {
      x: fx * attackSpec.knockback,
      y: ko ? 15 : 6,
      z: fz * attackSpec.knockback,
    },
  };
}

export function registerPlayerHitSuccess(state, attackSpec, ko = false, targetLabel = 'BRAWLER') {
  if (!state) state = createInitialAnarchyState();
  const nextHits = (state.comboHits || 0) + 1;
  const comboMult = Math.min(4.0, 1 + (nextHits - 1) * 0.25);
  const pts = Math.round((attackSpec?.score || 100) * comboMult + (ko ? 350 : 0));
  const nextRage = Math.min(100, (state.rage || 0) + (ko ? 24 : 12));
  const nextKoStreak = ko ? (state.koStreak || 0) + 1 : state.koStreak || 0;
  const feedText = ko
    ? `KO! ${targetLabel} (${attackSpec?.label || 'HIT'}) +${pts}`
    : `${attackSpec?.label || 'HIT'} x${nextHits} +${pts}`;

  let next = {
    ...state,
    comboHits: nextHits,
    comboTimer: 3.5,
    rage: nextRage,
    koStreak: nextKoStreak,
    anarchyScore: (state.anarchyScore || 0) + pts,
    brawlFeed: ko ? pushFeed(state.brawlFeed, feedText) : state.brawlFeed,
  };

  if (ko) {
    next = escalateWantedStars(next, targetLabel.includes('PATROL') ? 1.25 : 0.65);
  }
  return next;
}

export function applyDamageToPlayer(state, rawDamage, sourceLabel = 'RIVAL') {
  if (!state) state = createInitialAnarchyState();
  if (state.status === 'WASTED') return state;

  const isBlocked = Boolean(state.isBlocking);
  const dmg = Math.max(0, Math.round(isBlocked ? rawDamage * 0.25 : rawDamage));
  const nextHp = Math.max(0, (state.hp ?? 100) - dmg);
  const nextRage = Math.min(100, (state.rage || 0) + (isBlocked ? 15 : 6));

  if (nextHp <= 0) {
    return {
      ...state,
      hp: 0,
      rage: nextRage,
      status: 'WASTED',
      wastedTimer: 2.5,
      comboHits: 0,
      comboTimer: 0,
      koStreak: 0,
      isBlocking: false,
      brawlFeed: pushFeed(state.brawlFeed, `WASTED BY ${sourceLabel}!`),
    };
  }

  return {
    ...state,
    hp: nextHp,
    rage: nextRage,
    brawlFeed: isBlocked ? pushFeed(state.brawlFeed, `BLOCKED ${sourceLabel} (+15 RAGE)`) : state.brawlFeed,
  };
}

export function tickAnarchyTimers(state, dt = 0.016) {
  if (!state) return createInitialAnarchyState();
  const safeDt = Math.max(0, Math.min(dt, 0.25));

  if (state.status === 'WASTED') {
    const remaining = Math.max(0, (state.wastedTimer || 0) - safeDt);
    if (remaining <= 0) {
      return {
        ...state,
        status: 'ACTIVE',
        hp: state.maxHp || 100,
        stamina: state.maxStamina || 100,
        wastedTimer: 0,
        comboHits: 0,
        comboTimer: 0,
        isBlocking: false,
        brawlFeed: pushFeed(state.brawlFeed, 'BACK ON YOUR FEET — ROUND 2!'),
      };
    }
    return {
      ...state,
      wastedTimer: remaining,
    };
  }

  const nextCooldown = Math.max(0, (state.attackCooldown || 0) - safeDt);
  const regenRate = state.isBlocking ? 8 : 22;
  const nextStamina = Math.min(state.maxStamina || 100, (state.stamina ?? 100) + regenRate * safeDt);
  const nextComboTimer = Math.max(0, (state.comboTimer || 0) - safeDt);
  const nextComboHits = nextComboTimer <= 0 ? 0 : state.comboHits;
  const nextRage = Math.max(0, (state.rage || 0) - 2.0 * safeDt);

  if (
    nextCooldown === state.attackCooldown &&
    nextStamina === state.stamina &&
    nextComboTimer === state.comboTimer &&
    nextComboHits === state.comboHits &&
    nextRage === state.rage
  ) {
    return state;
  }

  return {
    ...state,
    attackCooldown: nextCooldown,
    stamina: nextStamina,
    comboTimer: nextComboTimer,
    comboHits: nextComboHits,
    rage: nextRage,
  };
}

export function escalateWantedStars(state, crimeWeight = 0.5) {
  if (!state) state = createInitialAnarchyState();
  const nextHeat = Math.max(0, Math.min(5.99, (state.crimeHeat || 0) + crimeWeight));
  const nextStars = Math.min(5, Math.floor(nextHeat));
  const escalated = nextStars > (state.wantedStars || 0);
  return {
    ...state,
    crimeHeat: nextHeat,
    wantedStars: nextStars,
    brawlFeed: escalated
      ? pushFeed(state.brawlFeed, `★${nextStars} ${ANARCHY_HEAT_TIERS[nextStars]}`)
      : state.brawlFeed,
  };
}

export function selectAnarchyTarget(npc, playerPos, isPlayerUnstrapped, allNpcs = [], aggroRadius = 55) {
  if (!npc || npc.knockedOut || !isPlayerUnstrapped) return null;

  const isPatrol = npc.faction === 'PATROL';
  const myFaction = npc.faction || (npc.isSkier ? 'SKIER' : 'RIDER');
  let bestTarget = null;
  let bestDist = aggroRadius;

  // Ski Patrol prioritizes the player immediately once anarchy heat is up
  if (playerPos && (isPatrol || Math.hypot(playerPos.x - npc.x, playerPos.z - npc.z) < aggroRadius)) {
    const pDist = Math.hypot(playerPos.x - npc.x, playerPos.z - npc.z);
    if (isPatrol && pDist < aggroRadius * 1.4) {
      return { kind: 'PLAYER', id: 'PLAYER', x: playerPos.x, y: playerPos.y ?? 0, z: playerPos.z, dist: pDist };
    }
    if (pDist < bestDist) {
      bestDist = pDist;
      bestTarget = { kind: 'PLAYER', id: 'PLAYER', x: playerPos.x, y: playerPos.y ?? 0, z: playerPos.z, dist: pDist };
    }
  }

  // Free-For-All: Skiers fight Snowboarders and vice-versa!
  if (Array.isArray(allNpcs)) {
    for (let i = 0; i < allNpcs.length; i++) {
      const other = allNpcs[i];
      if (!other || other.id === npc.id || other.knockedOut) continue;
      const otherFaction = other.faction || (other.isSkier ? 'SKIER' : 'RIDER');
      if (otherFaction === myFaction) continue;
      const d = Math.hypot(other.x - npc.x, other.z - npc.z);
      if (d < bestDist) {
        bestDist = d;
        bestTarget = { kind: 'NPC', id: other.id, npc: other, x: other.x, y: other.y ?? 0, z: other.z, dist: d };
      }
    }
  }

  return bestTarget;
}

export function addBrawlFeedEvent(state, message) {
  if (!state) state = createInitialAnarchyState();
  return {
    ...state,
    brawlFeed: pushFeed(state.brawlFeed, message),
  };
}

// ─── Lightweight Runtime Bus (syncs window.anarchyState without React spam) ───
let runtimeState = createInitialAnarchyState();
const listeners = new Set();

if (typeof window !== 'undefined') {
  if (window.anarchyState) {
    runtimeState = { ...runtimeState, ...window.anarchyState };
  } else {
    window.anarchyState = runtimeState;
  }
}

export function getAnarchyRuntime() {
  if (typeof window !== 'undefined' && window.anarchyState) {
    return window.anarchyState;
  }
  return runtimeState;
}

export function setAnarchyRuntime(nextState, notify = true) {
  if (!nextState || nextState === runtimeState) return runtimeState;
  runtimeState = nextState;
  if (typeof window !== 'undefined') {
    window.anarchyState = nextState;
    if (nextState.wantedStars > (window.wantedStars || 0)) {
      window.wantedStars = nextState.wantedStars;
    }
  }
  if (notify) {
    listeners.forEach((fn) => {
      try {
        fn(nextState);
      } catch {}
    });
  }
  return runtimeState;
}

export function subscribeAnarchy(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
