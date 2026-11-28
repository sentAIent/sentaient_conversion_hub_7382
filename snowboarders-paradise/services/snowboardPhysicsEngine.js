// snowboardPhysicsEngine.js - Burton / Carv Benchmark Integration
// Implements: Camber vs Rocker, Sidecut Radius arcs, Longitudinal/Torsional Flex, and Snow-Temp Wax Dynamics

export const BOARD_PROFILES = {
  TRADITIONAL_CAMBER: {
    name: 'Traditional Camber',
    edgeHoldMultiplier: 1.4,
    popEnergy: 1.35,
    powderFloat: 0.85,
    description: 'Supreme edge bite on hardpack and ice; snappy ollie rebound.'
  },
  ROCKER_REVERSE: {
    name: 'Continuous Rocker',
    edgeHoldMultiplier: 0.9,
    popEnergy: 0.85,
    powderFloat: 1.45,
    description: 'Catch-free buttering and effortless float in deep champagne powder.'
  },
  HYBRID_CAMROCK: {
    name: 'Directional CamRock',
    edgeHoldMultiplier: 1.25,
    popEnergy: 1.2,
    powderFloat: 1.3,
    description: 'Camber between bindings for grip with rocker tips for high-speed powder drive.'
  }
};

export const WAX_COMPOUNDS = {
  COLD_POLAR: {
    name: 'Cold Polar Hard Paraffin',
    tempRangeC: [-25, -10],
    dryFrictionCoeff: 0.015,
    optimalSnowType: 'Dry Packed / Dendritic Crystals'
  },
  ALL_MOUNTAIN: {
    name: 'Universal All-Temp Wax',
    tempRangeC: [-10, -2],
    dryFrictionCoeff: 0.02,
    optimalSnowType: 'Packed Powder'
  },
  WARM_SPRING: {
    name: 'Hydrophobic Spring Fluor-Free',
    tempRangeC: [-2, 8],
    dryFrictionCoeff: 0.028,
    optimalSnowType: 'Wet Granular / Slush'
  }
};

export class SnowboardDynamicsCalculator {
  constructor(specs = {}) {
    this.sidecutRadiusM = specs.sidecutRadiusM || 8.2; // meters
    this.effectiveEdgeMm = specs.effectiveEdgeMm || 1210; // millimeters
    this.longitudinalFlex = specs.longitudinalFlex || 7; // 1 (soft) - 10 (stiff)
    this.torsionalFlex = specs.torsionalFlex || 8; // 1 - 10
    this.profile = specs.profile || BOARD_PROFILES.HYBRID_CAMROCK;
    this.activeWax = specs.activeWax || WAX_COMPOUNDS.ALL_MOUNTAIN;
  }

  /**
   * Calculates clean carve turn radius based on board edge tilt angle
   * @param {number} edgeTiltAngleDeg - Lean angle into snow (0 to 75 deg)
   * @returns {number} Effective turning radius in meters
   */
  calculateCarveTurnRadius(edgeTiltAngleDeg) {
    const clampedAngle = Math.max(5, Math.min(edgeTiltAngleDeg, 75));
    const rad = (clampedAngle * Math.PI) / 180;
    // R_carve = R_sidecut * cos(tilt)
    return this.sidecutRadiusM * Math.cos(rad);
  }

  /**
   * Calculates centripetal acceleration during an edge-engaged turn
   * a = v^2 / R
   * @param {number} speedMs - Speed in m/s
   * @param {number} edgeTiltAngleDeg - Roll angle
   * @returns {number} Lateral G-Force
   */
  calculateLateralGForce(speedMs, edgeTiltAngleDeg) {
    const turnRadius = this.calculateCarveTurnRadius(edgeTiltAngleDeg);
    const accel = (speedMs * speedMs) / Math.max(turnRadius, 1.5);
    return accel / 9.81; // Convert to G's
  }

  /**
   * Calculates dynamic friction coefficient based on snow temperature and active wax
   * @param {number} currentSnowTempC 
   * @returns {number} Dynamic friction multiplier
   */
  calculateFriction(currentSnowTempC) {
    const [minT, maxT] = this.activeWax.tempRangeC;
    let baseFriction = this.activeWax.dryFrictionCoeff;

    // Penalty if riding mismatched wax in sub-optimal temperature
    if (currentSnowTempC < minT) {
      baseFriction += Math.abs(currentSnowTempC - minT) * 0.002;
    } else if (currentSnowTempC > maxT) {
      baseFriction += Math.abs(currentSnowTempC - maxT) * 0.004; // Slush suction penalty
    }

    return baseFriction;
  }

  /**
   * Computes board ollie pop launch impulse based on flex rating and camber preload
   * @param {number} riderCompressionMs - Ollie preload duration
   * @returns {number} Vertical pop impulse multiplier
   */
  calculateOlliePopImpulse(riderCompressionMs) {
    const loadFactor = Math.min(riderCompressionMs / 600, 1.0);
    const flexPop = (this.longitudinalFlex / 10) * 1.5;
    return 1.0 + (loadFactor * flexPop * this.profile.popEnergy);
  }
}
