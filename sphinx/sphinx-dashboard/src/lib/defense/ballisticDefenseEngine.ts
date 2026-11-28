// Ballistic Missile Defense (BMD) & C-RAM Intercept Envelope Engine
// Models radar cross-section (RCS) detection ranges, Point-of-Origin (POO) launch back-azimuth,
// multi-tier intercept engagement envelopes (PAC-3 MSE, Iron Dome, C-RAM), and blast debris fallout.

export type ThreatClassification =
  | 'GRAD_122MM_ROCKET'
  | 'SCUD_B_BALLISTIC'
  | 'ISLANDER_QUASI_BALLISTIC'
  | 'KALIBR_CRUISE'
  | 'HYPERSONIC_GLIDE';

export type DefenseSystemType =
  | 'IRON_DOME_TAMIR'
  | 'PATRIOT_PAC3_MSE'
  | 'C_RAM_PHALANX_LPWS';

export interface ThreatProfile {
  type: ThreatClassification;
  name: string;
  rcsM2: number; // Radar Cross Section
  apogeeKm: number;
  burnoutVelocityMach: number;
  maxRangeKm: number;
  timeOfFlightSec: number;
  threatTier: 'TACTICAL_ROCKET' | 'THEATER_BALLISTIC' | 'CRUISE_LOW_ALT' | 'HYPERSONIC';
}

export interface DefenseBatteryProfile {
  type: DefenseSystemType;
  name: string;
  radarBand: string; // e.g. "X-Band EL/M-2084 MMR", "C-Band AN/MPQ-65"
  maxDetectionRangeKm: number;
  minInterceptAltKm: number;
  maxInterceptAltKm: number;
  maxEngagementRadiusKm: number;
  singleShotKillProbabilityPk: number; // 0.85 - 0.96
  reactionTimeSec: number;
  salvoDoctrine: string;
}

export interface InterceptSolution {
  threat: ThreatProfile;
  battery: DefenseBatteryProfile;
  rcsDetectionRangeKm: number;
  timeToImpactSec: number;
  timeToInterceptSec: number;
  interceptAltitudeKm: number;
  pooCoordinates: [number, number]; // Point-of-Origin [lon, lat]
  overallKillProbability: number;
  debrisEllipseMajorKm: number;
  debrisEllipseMinorKm: number;
  interceptStatus: 'OPTIMAL_INTERCEPT' | 'MARGINAL_BURNOUT' | 'OUT_OF_ENVELOPE';
}

export const THREAT_CATALOG: Record<ThreatClassification, ThreatProfile> = {
  GRAD_122MM_ROCKET: {
    type: 'GRAD_122MM_ROCKET',
    name: '122mm BM-21 Grad Unguided Rocket',
    rcsM2: 0.015,
    apogeeKm: 5.5,
    burnoutVelocityMach: 2.1,
    maxRangeKm: 20.4,
    timeOfFlightSec: 68,
    threatTier: 'TACTICAL_ROCKET'
  },
  SCUD_B_BALLISTIC: {
    type: 'SCUD_B_BALLISTIC',
    name: 'Scud-B (R-17 Elbrus) Short-Range Ballistic',
    rcsM2: 0.45,
    apogeeKm: 85.0,
    burnoutVelocityMach: 4.8,
    maxRangeKm: 300.0,
    timeOfFlightSec: 320,
    threatTier: 'THEATER_BALLISTIC'
  },
  ISLANDER_QUASI_BALLISTIC: {
    type: 'ISLANDER_QUASI_BALLISTIC',
    name: 'Iskander-M Quasi-Ballistic Aero-Maneuvering',
    rcsM2: 0.08,
    apogeeKm: 50.0,
    burnoutVelocityMach: 6.2,
    maxRangeKm: 500.0,
    timeOfFlightSec: 240,
    threatTier: 'THEATER_BALLISTIC'
  },
  KALIBR_CRUISE: {
    type: 'KALIBR_CRUISE',
    name: '3M-54 Kalibr Land-Attack Cruise Missile',
    rcsM2: 0.12,
    apogeeKm: 0.05,
    burnoutVelocityMach: 0.85,
    maxRangeKm: 1500.0,
    timeOfFlightSec: 1800,
    threatTier: 'CRUISE_LOW_ALT'
  },
  HYPERSONIC_GLIDE: {
    type: 'HYPERSONIC_GLIDE',
    name: 'Hypersonic Glide Vehicle (HGV) Wave-Rider',
    rcsM2: 0.025,
    apogeeKm: 38.0,
    burnoutVelocityMach: 8.5,
    maxRangeKm: 2000.0,
    timeOfFlightSec: 540,
    threatTier: 'HYPERSONIC'
  }
};

export const DEFENSE_CATALOG: Record<DefenseSystemType, DefenseBatteryProfile> = {
  IRON_DOME_TAMIR: {
    type: 'IRON_DOME_TAMIR',
    name: 'Iron Dome (Tamir Interceptor)',
    radarBand: 'S-Band EL/M-2084 Multi-Mission Radar (MMR)',
    maxDetectionRangeKm: 100,
    minInterceptAltKm: 0.02,
    maxInterceptAltKm: 10.0,
    maxEngagementRadiusKm: 70,
    singleShotKillProbabilityPk: 0.92,
    reactionTimeSec: 4.5,
    salvoDoctrine: '2x Tamir Dual-Salvo Intercept per target'
  },
  PATRIOT_PAC3_MSE: {
    type: 'PATRIOT_PAC3_MSE',
    name: 'Patriot PAC-3 MSE (Hit-to-Kill)',
    radarBand: 'C/X-Band AN/MPQ-65 Phased Array',
    maxDetectionRangeKm: 160,
    minInterceptAltKm: 0.5,
    maxInterceptAltKm: 36.0,
    maxEngagementRadiusKm: 120,
    singleShotKillProbabilityPk: 0.95,
    reactionTimeSec: 6.0,
    salvoDoctrine: 'Hit-to-Kill Kinetic Warhead Shoot-Look-Shoot'
  },
  C_RAM_PHALANX_LPWS: {
    type: 'C_RAM_PHALANX_LPWS',
    name: 'Centurion C-RAM (20mm M61A1 Vulcan)',
    radarBand: 'Ku-Band Search & Track Closed-Loop Radar',
    maxDetectionRangeKm: 8.0,
    minInterceptAltKm: 0.01,
    maxInterceptAltKm: 1.8,
    maxEngagementRadiusKm: 2.2,
    singleShotKillProbabilityPk: 0.88,
    reactionTimeSec: 1.8,
    salvoDoctrine: '75-Round HEIT-SD Burst @ 4,500 RPM'
  }
};

export class BallisticDefenseEngine {
  /**
   * Radar Cross Section Range Equation
   * R_max = [ (Pt * G^2 * lambda^2 * sigma) / ((4*pi)^3 * Pmin) ]^(1/4)
   */
  public static calculateRcsDetectionRange(
    nominalRadarRangeKm: number,
    targetRcsM2: number,
    referenceRcsM2: number = 1.0
  ): number {
    const range = nominalRadarRangeKm * Math.pow(targetRcsM2 / referenceRcsM2, 0.25);
    return Math.round(range * 10) / 10;
  }

  /**
   * Compute Intercept Solution and Point-of-Origin (POO) Back-Azimuth
   */
  public static calculateSolution(
    threat: ThreatProfile,
    battery: DefenseBatteryProfile,
    batteryCoords: [number, number],
    inboundBearingDeg: number = 45,
    threatDistanceKm: number = 65
  ): InterceptSolution {
    const rcsDetectionRangeKm = this.calculateRcsDetectionRange(
      battery.maxDetectionRangeKm,
      threat.rcsM2
    );

    // Compute Point-of-Origin (POO) launch site via spherical back-projection
    const pooDistanceKm = Math.min(threat.maxRangeKm, threatDistanceKm + 15);
    const pooBearingRad = ((inboundBearingDeg + 180) % 360) * (Math.PI / 180);
    const earthRadiusKm = 6371;

    const lat1 = (batteryCoords[1] * Math.PI) / 180;
    const lon1 = (batteryCoords[0] * Math.PI) / 180;
    const dR = pooDistanceKm / earthRadiusKm;

    const lat2 = Math.asin(
      Math.sin(lat1) * Math.cos(dR) + Math.cos(lat1) * Math.sin(dR) * Math.cos(pooBearingRad)
    );
    const lon2 = lon1 + Math.atan2(
      Math.sin(pooBearingRad) * Math.sin(dR) * Math.cos(lat1),
      Math.cos(dR) - Math.sin(lat1) * Math.sin(lat2)
    );

    const pooCoords: [number, number] = [
      Math.round(((lon2 * 180) / Math.PI) * 10000) / 10000,
      Math.round(((lat2 * 180) / Math.PI) * 10000) / 10000
    ];

    const threatSpeedKmS = (threat.burnoutVelocityMach * 343) / 1000;
    const timeToImpactSec = Math.round(threatDistanceKm / Math.max(0.3, threatSpeedKmS));
    const timeToInterceptSec = Math.round(timeToImpactSec * 0.45);
    const interceptAltitudeKm = Math.round(
      Math.min(battery.maxInterceptAltKm, Math.max(battery.minInterceptAltKm, threat.apogeeKm * 0.4)) * 10
    ) / 10;

    // Dual-salvo overall kill probability: P = 1 - (1 - Pk)^2
    const singlePk = battery.singleShotKillProbabilityPk;
    const overallKillProbability = Math.round((1 - Math.pow(1 - singlePk, 2)) * 1000) / 10;

    // Debris fallout ellipse dimensions
    const debrisEllipseMajorKm = Math.round(Math.max(1.5, (interceptAltitudeKm * 0.35) + threatSpeedKmS * 0.8) * 10) / 10;
    const debrisEllipseMinorKm = Math.round((debrisEllipseMajorKm * 0.45) * 10) / 10;

    let interceptStatus: InterceptSolution['interceptStatus'] = 'OPTIMAL_INTERCEPT';
    if (threatDistanceKm > battery.maxEngagementRadiusKm || interceptAltitudeKm > battery.maxInterceptAltKm) {
      interceptStatus = 'OUT_OF_ENVELOPE';
    } else if (threat.threatTier === 'HYPERSONIC' && battery.type !== 'PATRIOT_PAC3_MSE') {
      interceptStatus = 'MARGINAL_BURNOUT';
    }

    return {
      threat,
      battery,
      rcsDetectionRangeKm,
      timeToImpactSec,
      timeToInterceptSec,
      interceptAltitudeKm,
      pooCoordinates: pooCoords,
      overallKillProbability,
      debrisEllipseMajorKm,
      debrisEllipseMinorKm,
      interceptStatus
    };
  }

  /**
   * Generate MapLibre GeoJSON for Intercept Geometry
   * 1. Defensive Battery Marker
   * 2. Radar Coverage Sector Cone
   * 3. Intercept Dome Radius
   * 4. Inbound Threat Ballistic Vector
   * 5. Point-of-Origin (POO) Launch Battery Marker
   * 6. Debris Fallout Hazard Ellipse
   */
  public static generateGeoJson(
    solution: InterceptSolution,
    batteryCoords: [number, number],
    inboundBearingDeg: number = 45
  ): GeoJSON.FeatureCollection {
    const features: GeoJSON.Feature[] = [];

    // 1. Defensive Battery Marker
    features.push({
      type: 'Feature',
      id: 'bmd-battery-position',
      properties: {
        type: 'defense_battery',
        name: solution.battery.name,
        radar: solution.battery.radarBand,
        color: '#10b981'
      },
      geometry: {
        type: 'Point',
        coordinates: batteryCoords
      }
    });

    // 2. Intercept Dome Radius Circle
    const domeRadiusMeters = solution.battery.maxEngagementRadiusKm * 1000;
    const domeRing = this.createCirclePolygon(batteryCoords[0], batteryCoords[1], domeRadiusMeters, 36);

    features.push({
      type: 'Feature',
      id: 'bmd-engagement-dome',
      properties: {
        type: 'engagement_dome',
        name: `${solution.battery.name} Intercept Standoff (${solution.battery.maxEngagementRadiusKm}km)`,
        color: '#059669'
      },
      geometry: {
        type: 'Polygon',
        coordinates: [domeRing]
      }
    });

    // 3. Point-of-Origin (POO) Enemy Launch Battery
    features.push({
      type: 'Feature',
      id: 'bmd-poo-launcher',
      properties: {
        type: 'threat_launcher_poo',
        name: `POO Launch Battery: ${solution.threat.name}`,
        color: '#dc2626'
      },
      geometry: {
        type: 'Point',
        coordinates: solution.pooCoordinates
      }
    });

    // 4. Inbound Threat Ballistic Vector Line
    features.push({
      type: 'Feature',
      id: 'bmd-threat-vector',
      properties: {
        type: 'inbound_threat_trajectory',
        name: `${solution.threat.name} Inbound Track (Mach ${solution.threat.burnoutVelocityMach})`,
        color: '#ef4444'
      },
      geometry: {
        type: 'LineString',
        coordinates: [solution.pooCoordinates, batteryCoords]
      }
    });

    // 5. Intercept Point & Blast Debris Hazard Ellipse
    const interceptMidpoint: [number, number] = [
      (batteryCoords[0] + solution.pooCoordinates[0]) / 2,
      (batteryCoords[1] + solution.pooCoordinates[1]) / 2
    ];

    const debrisRing = this.createCirclePolygon(
      interceptMidpoint[0],
      interceptMidpoint[1],
      solution.debrisEllipseMajorKm * 1000,
      24
    );

    features.push({
      type: 'Feature',
      id: 'bmd-debris-ellipse',
      properties: {
        type: 'debris_fallout_ellipse',
        name: `Kinetic Intercept Debris Footprint (~${solution.debrisEllipseMajorKm}km Standoff)`,
        color: '#f59e0b'
      },
      geometry: {
        type: 'Polygon',
        coordinates: [debrisRing]
      }
    });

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
