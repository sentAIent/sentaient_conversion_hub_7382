// Undersea Acoustic Warfare & Submarine Sonar Standoff Engine
// Models Mackenzie sound speed profiles (SSP), SOFAR channel ducting,
// passive/active sonar link budgets, convergence zones (CZ), and sonobuoy barrier geometry.

export type SubmarineClass =
  | 'VIRGINIA_SSN'
  | 'TYPE_094_SSBN'
  | 'YASEN_M_SSGN'
  | 'KILO_AIP_DIESEL';

export type SonobuoyPattern =
  | 'LINEAR_BARRIER_DIFAR'
  | 'PENTAGON_HEX_DICASS'
  | 'DEEP_VLAD_ARRAY';

export interface SubmarineTarget {
  id: string;
  name: string;
  class: SubmarineClass;
  country: 'USA' | 'CHN' | 'RUS';
  displacementTons: number;
  testDepthMeters: number;
  silentSpeedKts: number;
  radiatedNoiseSourceLevelDb: number; // Source Level (SL) at 1kHz
  targetStrengthDb: number; // Target Strength (TS) for active sonar
  primaryAcousticSignature: string;
  threatLevel: 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW';
}

export interface SonarLinkBudget {
  target: SubmarineTarget;
  waterDepthMeters: number;
  waterTempCelsius: number;
  salinityPsu: number;
  soundSpeedMs: number;
  transmissionLossDb: number;
  passiveSignalExcessDb: number;
  activeSignalExcessDb: number;
  convergenceZoneNm: number;
  surfaceDuctThicknessMeters: number;
  detectionStatus: 'SOLID_TRACK' | 'INTERMITTENT_CONTACT' | 'ACOUSTIC_SHADOW_LOSS';
  recommendedBuoy: string;
}

export const SUBMARINE_CATALOG: Record<SubmarineClass, SubmarineTarget> = {
  VIRGINIA_SSN: {
    id: 'sub-virginia',
    name: 'USS Virginia (SSN-774 Fast Attack)',
    class: 'VIRGINIA_SSN',
    country: 'USA',
    displacementTons: 7900,
    testDepthMeters: 240,
    silentSpeedKts: 20,
    radiatedNoiseSourceLevelDb: 95, // Ultra-quiet anechoic & pump-jet
    targetStrengthDb: 18,
    primaryAcousticSignature: 'Broadband pump-jet flow noise; zero discrete shaft line harmonics',
    threatLevel: 'LOW' // Friendly
  },
  TYPE_094_SSBN: {
    id: 'sub-type094',
    name: 'Type 094 Jin-Class Ballistic Missile Sub',
    class: 'TYPE_094_SSBN',
    country: 'CHN',
    displacementTons: 11000,
    testDepthMeters: 300,
    silentSpeedKts: 12,
    radiatedNoiseSourceLevelDb: 120, // Noticeable reactor cooling pump 50Hz harmonics
    targetStrengthDb: 25,
    primaryAcousticSignature: 'Reactor coolant pump 50Hz blade-rate lines; missile compartment flow turbulence',
    threatLevel: 'CRITICAL'
  },
  YASEN_M_SSGN: {
    id: 'sub-yasen',
    name: 'Yasen-M (Project 885M Guided Missile Sub)',
    class: 'YASEN_M_SSGN',
    country: 'RUS',
    displacementTons: 13800,
    testDepthMeters: 450,
    silentSpeedKts: 18,
    radiatedNoiseSourceLevelDb: 102, // Spherical bow sonar array, quiet 4th-gen reactor
    targetStrengthDb: 22,
    primaryAcousticSignature: 'Very low low-frequency cavitation; subdued auxiliary machinery hum',
    threatLevel: 'CRITICAL'
  },
  KILO_AIP_DIESEL: {
    id: 'sub-kilo',
    name: 'Improved Kilo (Project 636.3 Black Hole)',
    class: 'KILO_AIP_DIESEL',
    country: 'RUS',
    displacementTons: 3100,
    testDepthMeters: 300,
    silentSpeedKts: 5,
    radiatedNoiseSourceLevelDb: 98, // Rubber tiles, battery electric silent glide
    targetStrengthDb: 14,
    primaryAcousticSignature: 'Extremely silent on battery drive; intermittent diesel snorkel charging rumble',
    threatLevel: 'HIGH'
  }
};

export class UnderseaSonarEngine {
  /**
   * Mackenzie Empirical Sound Speed Formula (m/s)
   * c = 1448.96 + 4.591*T - 0.05304*T^2 + 1.340*(S - 35) + 0.0163*z
   */
  public static calculateSoundSpeed(
    tempCelsius: number,
    salinityPsu: number,
    depthMeters: number
  ): number {
    const c =
      1448.96 +
      4.591 * tempCelsius -
      0.05304 * Math.pow(tempCelsius, 2) +
      1.340 * (salinityPsu - 35) +
      0.0163 * depthMeters;
    return Math.round(c * 10) / 10;
  }

  /**
   * Calculate Sonar Equation & Convergence Zone Standoff
   * Passive SE = SL - TL - NL + DI - DT
   * Active SE = SL - 2TL + TS - NL + DI - DT
   */
  public static calculateSonarBudget(
    target: SubmarineTarget,
    depthMeters: number = 250,
    tempCelsius: number = 12,
    salinityPsu: number = 35,
    rangeNm: number = 18
  ): SonarLinkBudget {
    const soundSpeedMs = this.calculateSoundSpeed(tempCelsius, salinityPsu, depthMeters);

    // Range in meters
    const rangeM = rangeNm * 1852;

    // Transmission Loss (Spherical spreading + absorption: TL = 20*log10(R) + alpha*R*1e-3)
    const alphaDbKm = 0.08; // 1kHz absorption
    const transmissionLossDb = Math.round(
      (20 * Math.log10(Math.max(100, rangeM)) + alphaDbKm * (rangeM / 1000)) * 10
    ) / 10;

    // Environmental Ambient Noise (Sea State 3 ~ 65 dB)
    const ambientNoiseNl = 65.0;
    const directivityIndexDi = 22.0; // Towed array aperture gain
    const detectionThresholdDt = 6.0;

    // Passive Signal Excess
    const passiveSignalExcessDb = Math.round(
      (target.radiatedNoiseSourceLevelDb - transmissionLossDb - ambientNoiseNl + directivityIndexDi - detectionThresholdDt) * 10
    ) / 10;

    // Active Ping Source Level (DICASS pinger ~ 215 dB)
    const activePingSl = 215.0;
    const activeSignalExcessDb = Math.round(
      (activePingSl - 2 * transmissionLossDb + target.targetStrengthDb - ambientNoiseNl + directivityIndexDi - detectionThresholdDt) * 10
    ) / 10;

    // Convergence Zone (CZ) calculation based on sound channel depth
    // Typically ~28 to 33 NM in deep ocean (>3,000m)
    const convergenceZoneNm = Math.round((28.5 + (depthMeters / 1000) * 1.5) * 10) / 10;
    const surfaceDuctThicknessMeters = Math.round(Math.max(25, 120 - tempCelsius * 4));

    let detectionStatus: SonarLinkBudget['detectionStatus'] = 'ACOUSTIC_SHADOW_LOSS';
    if (passiveSignalExcessDb > 10 || activeSignalExcessDb > 12) {
      detectionStatus = 'SOLID_TRACK';
    } else if (passiveSignalExcessDb > 0 || activeSignalExcessDb > 0) {
      detectionStatus = 'INTERMITTENT_CONTACT';
    }

    let recommendedBuoy = 'AN/SSQ-53F DIFAR (Passive Directional Listening)';
    if (target.radiatedNoiseSourceLevelDb < 100) {
      recommendedBuoy = 'AN/SSQ-62E DICASS (Active Command Ping Standoff)';
    }

    return {
      target,
      waterDepthMeters: depthMeters,
      waterTempCelsius: tempCelsius,
      salinityPsu,
      soundSpeedMs,
      transmissionLossDb,
      passiveSignalExcessDb,
      activeSignalExcessDb,
      convergenceZoneNm,
      surfaceDuctThicknessMeters,
      detectionStatus,
      recommendedBuoy
    };
  }

  /**
   * Generate MapLibre GeoJSON for Undersea Sonar Overlays
   * 1. Submarine Contact Track
   * 2. Sonobuoy Field Drops
   * 3. Convergence Zone (CZ) Detection Rings
   * 4. Acoustic Shadow Gap Zones
   */
  public static generateGeoJson(
    solution: SonarLinkBudget,
    subCoords: [number, number]
  ): GeoJSON.FeatureCollection {
    const features: GeoJSON.Feature[] = [];

    // 1. Submarine Contact Marker
    features.push({
      type: 'Feature',
      id: 'sub-contact-marker',
      properties: {
        type: 'submarine_contact',
        name: solution.target.name,
        country: solution.target.country,
        depth: `-${solution.waterDepthMeters}m`,
        color: solution.target.threatLevel === 'CRITICAL' ? '#ef4444' : '#38bdf8'
      },
      geometry: {
        type: 'Point',
        coordinates: subCoords
      }
    });

    // 2. Convergence Zone (CZ) Outer Acoustic Ring (e.g. ~30 NM)
    const czRadiusMeters = solution.convergenceZoneNm * 1852;
    const czRing = this.createCirclePolygon(subCoords[0], subCoords[1], czRadiusMeters, 40);

    features.push({
      type: 'Feature',
      id: 'sonar-cz-ring',
      properties: {
        type: 'convergence_zone_ring',
        name: `1st Convergence Zone (CZ) Ring (~${solution.convergenceZoneNm} NM)`,
        color: '#06b6d4'
      },
      geometry: {
        type: 'Polygon',
        coordinates: [czRing]
      }
    });

    // 3. Sonobuoy Barrier Field (5 buoys in line offset north of submarine)
    for (let i = -2; i <= 2; i++) {
      const buoyLon = subCoords[0] + i * 0.08;
      const buoyLat = subCoords[1] + 0.12;

      features.push({
        type: 'Feature',
        id: `sonobuoy-node-${i + 2}`,
        properties: {
          type: 'sonobuoy_node',
          name: `DIFAR Buoy #${i + 3} (Ch ${12 + i})`,
          freq: 'VHF 162.25 MHz',
          color: '#10b981'
        },
        geometry: {
          type: 'Point',
          coordinates: [buoyLon, buoyLat]
        }
      });
    }

    return {
      type: 'FeatureCollection',
      features
    };
  }

  private static createCirclePolygon(centerLon: number, centerLat: number, radiusMeters: number, points: number = 32): [number, number][] {
    const coords: [number, number][] = [];
    const earthRadius = 6378137;
    const latRad = (centerLat * Math.PI) / 180;
    const dLat = (radiusMeters / earthRadius) * (180 / Math.PI);
    const dLon = dLat / Math.cos(latRad);

    for (let i = 0; i < points; i++) {
      const angle = (i * 2 * Math.PI) / points;
      const lon = centerLon + dLon * Math.cos(angle);
      const lat = centerLat + dLat * Math.sin(angle);
      coords.push([lon, lat]);
    }
    coords.push(coords[0]);
    return coords;
  }
}
