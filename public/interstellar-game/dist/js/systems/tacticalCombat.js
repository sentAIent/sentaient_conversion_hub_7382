/**
 * Tactical Shield/Armor/Hull Space Combat & Turret/Fleet Targeting (vs. EVE Online)
 */
(function (global) {
  const DAMAGE_PROFILES = {
    EM: { shield: 1.5, armor: 0.7, hull: 0.8 },
    THERMAL: { shield: 1.0, armor: 1.35, hull: 1.0 },
    KINETIC: { shield: 0.8, armor: 1.15, hull: 1.3 },
    EXPLOSIVE: { shield: 0.6, armor: 1.4, hull: 1.4 },
  };

  function createShipDefenseState(config) {
    const c = config || {};
    return {
      id: c.id || `ship-${Date.now()}`,
      name: c.name || 'Valkyrie Cruiser',
      shield: c.shield ?? 1200,
      maxShield: c.shield ?? 1200,
      armor: c.armor ?? 900,
      maxArmor: c.armor ?? 900,
      hull: c.hull ?? 750,
      maxHull: c.hull ?? 750,
      capacitor: c.capacitor ?? 100,
      weapons: c.weapons || [
        { id: 'railgun', name: 'Hyper-Railgun', damageType: 'KINETIC', baseDamage: 180, cooldownMs: 1800, lastFiredAt: 0, capCost: 8 },
        { id: 'pulse-laser', name: 'Tachyon Pulse Laser', damageType: 'EM', baseDamage: 150, cooldownMs: 1400, lastFiredAt: 0, capCost: 10 },
        { id: 'torpedo', name: 'Plasma Torpedo', damageType: 'EXPLOSIVE', baseDamage: 320, cooldownMs: 3600, lastFiredAt: 0, capCost: 15 },
      ],
    };
  }

  function applyTacticalDamage(target, rawDamage, damageType) {
    const profile = DAMAGE_PROFILES[damageType] || DAMAGE_PROFILES.KINETIC;
    let remaining = Math.max(0, rawDamage);

    if (target.shield > 0 && remaining > 0) {
      const eff = remaining * profile.shield;
      const absorbed = Math.min(target.shield, eff);
      target.shield = Number((target.shield - absorbed).toFixed(1));
      remaining = Math.max(0, (eff - absorbed) / profile.shield);
    }

    if (target.armor > 0 && remaining > 0) {
      const eff = remaining * profile.armor;
      const absorbed = Math.min(target.armor, eff);
      target.armor = Number((target.armor - absorbed).toFixed(1));
      remaining = Math.max(0, (eff - absorbed) / profile.armor);
    }

    if (target.hull > 0 && remaining > 0) {
      const eff = remaining * profile.hull;
      target.hull = Math.max(0, Number((target.hull - eff).toFixed(1)));
    }

    return {
      destroyed: target.hull <= 0,
      shieldPct: Math.round((target.shield / target.maxShield) * 100),
      armorPct: Math.round((target.armor / target.maxArmor) * 100),
      hullPct: Math.round((target.hull / target.maxHull) * 100),
    };
  }

  function fireWeaponAtTarget(attacker, weaponId, target, nowMs) {
    const now = nowMs || Date.now();
    const weapon = attacker.weapons.find((w) => w.id === weaponId);
    if (!weapon) return { fired: false, reason: 'UNKNOWN_WEAPON' };
    if (now - weapon.lastFiredAt < weapon.cooldownMs) {
      return { fired: false, reason: 'COOLDOWN', remainingMs: weapon.cooldownMs - (now - weapon.lastFiredAt) };
    }
    if (attacker.capacitor < weapon.capCost) {
      return { fired: false, reason: 'LOW_CAPACITOR' };
    }
    attacker.capacitor = Math.max(0, attacker.capacitor - weapon.capCost);
    weapon.lastFiredAt = now;
    const result = applyTacticalDamage(target, weapon.baseDamage, weapon.damageType);
    return { fired: true, weapon: weapon.name, damageType: weapon.damageType, ...result };
  }

  global.InterstellarCombat = {
    DAMAGE_PROFILES,
    createShipDefenseState,
    applyTacticalDamage,
    fireWeaponAtTarget,
  };
})(window);
