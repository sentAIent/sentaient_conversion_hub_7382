/**
 * TacticalCombatSystem.js
 * Three-layer Shield / Armor / Hull tactical combat engine with weapon cooldowns,
 * damage types, and subsystem target locks.
 */

export const DAMAGE_TYPE_MULTIPLIERS = {
  emp: { shield: 1.75, armor: 0.45, hull: 0.5 },
  thermal: { shield: 1.2, armor: 1.15, hull: 0.9 },
  kinetic: { shield: 0.65, armor: 1.35, hull: 1.45 },
  plasma: { shield: 1.05, armor: 1.25, hull: 1.25 },
};

export function createCombatShip(id, overrides = {}) {
  return {
    id,
    name: overrides.name || 'Interceptor',
    shieldPoints: overrides.shieldPoints ?? 1000,
    maxShieldPoints: overrides.maxShieldPoints ?? 1000,
    armorPoints: overrides.armorPoints ?? 750,
    maxArmorPoints: overrides.maxArmorPoints ?? 750,
    hullIntegrity: overrides.hullIntegrity ?? 1200,
    maxHullIntegrity: overrides.maxHullIntegrity ?? 1200,
    shieldRegenPerSec: overrides.shieldRegenPerSec ?? 18,
    targetLock: null,
    subsystems: {
      shields: 100,
      weapons: 100,
      engines: 100,
      reactor: 100,
    },
    weapons: overrides.weapons || [
      { id: 'ion-cannon', name: 'Ion Disruptor', damage: 180, damageType: 'emp', weaponCooldown: 2.2, remainingCooldown: 0 },
      { id: 'railgun', name: 'Gauss Railgun', damage: 240, damageType: 'kinetic', weaponCooldown: 3.4, remainingCooldown: 0 },
      { id: 'plasma-lance', name: 'Plasma Lance', damage: 310, damageType: 'plasma', weaponCooldown: 4.8, remainingCooldown: 0 },
    ],
  };
}

export function acquireTargetLock(attacker, targetId, subsystem = 'shields') {
  attacker.targetLock = {
    targetId,
    subsystem,
    lockedAt: Date.now(),
  };
  return attacker.targetLock;
}

export function applyTacticalDamage(target, baseDamage, damageType = 'plasma', targetedSubsystem = null) {
  const mult = DAMAGE_TYPE_MULTIPLIERS[damageType] || DAMAGE_TYPE_MULTIPLIERS.plasma;
  let remaining = Math.max(0, Number(baseDamage) || 0);
  const breakdown = { shieldDmg: 0, armorDmg: 0, hullDmg: 0, subsystemHit: null };

  if (target.shieldPoints > 0 && remaining > 0) {
    const effective = remaining * mult.shield;
    const absorbed = Math.min(target.shieldPoints, effective);
    target.shieldPoints = Math.max(0, Number((target.shieldPoints - absorbed).toFixed(1)));
    breakdown.shieldDmg = absorbed;
    remaining = Math.max(0, remaining - absorbed / mult.shield);
  }

  if (target.armorPoints > 0 && remaining > 0) {
    const effective = remaining * mult.armor;
    const absorbed = Math.min(target.armorPoints, effective);
    target.armorPoints = Math.max(0, Number((target.armorPoints - absorbed).toFixed(1)));
    breakdown.armorDmg = absorbed;
    remaining = Math.max(0, remaining - absorbed / mult.armor);
  }

  if (target.hullIntegrity > 0 && remaining > 0) {
    const effective = remaining * mult.hull;
    const absorbed = Math.min(target.hullIntegrity, effective);
    target.hullIntegrity = Math.max(0, Number((target.hullIntegrity - absorbed).toFixed(1)));
    breakdown.hullDmg = absorbed;

    if (targetedSubsystem && target.subsystems && typeof target.subsystems[targetedSubsystem] === 'number') {
      target.subsystems[targetedSubsystem] = Math.max(0, Math.round(target.subsystems[targetedSubsystem] - absorbed * 0.08));
      breakdown.subsystemHit = targetedSubsystem;
    }
  }

  return {
    destroyed: target.hullIntegrity <= 0,
    breakdown,
    remaining: {
      shieldPoints: target.shieldPoints,
      armorPoints: target.armorPoints,
      hullIntegrity: target.hullIntegrity,
    },
  };
}

export function fireWeapon(attacker, target, weaponId) {
  const weapon = attacker.weapons.find((w) => w.id === weaponId);
  if (!weapon) return { fired: false, reason: 'Weapon not found' };
  if (weapon.remainingCooldown > 0) {
    return { fired: false, reason: 'Cooling down', remainingCooldown: weapon.remainingCooldown };
  }

  weapon.remainingCooldown = weapon.weaponCooldown;
  const subsystem = attacker.targetLock?.targetId === target.id ? attacker.targetLock.subsystem : null;
  const result = applyTacticalDamage(target, weapon.damage, weapon.damageType, subsystem);
  return { fired: true, weaponId: weapon.id, damageType: weapon.damageType, ...result };
}

export function tickCombatShip(ship, deltaSeconds) {
  const dt = Math.max(0, Number(deltaSeconds) || 0);
  for (const w of ship.weapons) {
    if (w.remainingCooldown > 0) {
      w.remainingCooldown = Math.max(0, Number((w.remainingCooldown - dt).toFixed(2)));
    }
  }
  if (ship.hullIntegrity > 0 && ship.shieldPoints < ship.maxShieldPoints && ship.subsystems.shields > 0) {
    const regenFactor = ship.subsystems.shields / 100;
    ship.shieldPoints = Math.min(
      ship.maxShieldPoints,
      Number((ship.shieldPoints + ship.shieldRegenPerSec * regenFactor * dt).toFixed(1))
    );
  }
}
