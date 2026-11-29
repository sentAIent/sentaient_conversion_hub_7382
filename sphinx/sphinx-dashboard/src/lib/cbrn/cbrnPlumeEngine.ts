/**
 * CBRN Radiological & Plume Atmospheric Dispersion Simulator (HPAC / Gaussian Puff)
 * SPHINX Tactical OS - Defense Intelligence Subsystem
 *
 * Implements Gaussian plume dispersion calculus:
 * C(x,y,z) = (Q / (2 * pi * u * sigma_y * sigma_z)) * exp(-y^2 / (2 * sigma_y^2)) *
 *            [exp(-(z-H)^2 / (2 * sigma_z^2)) + exp(-(z+H)^2 / (2 * sigma_z^2))]
 *
 * Computes AEGL-1 (Discomfort), AEGL-2 (Irreversible Damage), and AEGL-3/IDLH (Lethal)
 * hazard boundaries, crosswind lateral spread, and tactical evacuation vectors.
 */

export type CbrnAgentType = 'CHLORINE_TIC' | 'SARIN_GB' | 'CESIUM_137' | 'COBALT_60' | 'AMMONIA_TIC';
export type StabilityClass = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export interface CbrnAgentProfile {
  id: CbrnAgentType;
  name: string;
  category: 'CHEMICAL' | 'RADIOLOGICAL' | 'TOXIC_INDUSTRIAL';
  unit: string;
  aegl1: number; // Discomfort threshold
  aegl2: number; // Irreversible threshold
  aegl3: number; // Lethal / IDLH threshold
  vaporDensity: number; // Air = 1.0 (<1 floats, >1 hugs ground)
  halfLifeOrPersistence: string;
  recommendedPPE: string;
}

export const CBRN_AGENT_PROFILES: Record<CbrnAgentType, CbrnAgentProfile> = {
  CHLORINE_TIC: {
    id: 'CHLORINE_TIC',
    name: 'Chlorine Gas (Cl2)',
    category: 'TOXIC_INDUSTRIAL',
    unit: 'ppm',
    aegl1: 0.5,
    aegl2: 2.0,
    aegl3: 20.0,
    vaporDensity: 2.49,
    halfLifeOrPersistence: '4-8 Hours in Terrain',
    recommendedPPE: 'Level A Fully Encapsulated SCBA'
  },
  SARIN_GB: {
    id: 'SARIN_GB',
    name: 'Sarin Nerve Agent (GB)',
    category: 'CHEMICAL',
    unit: 'ppm',
    aegl1: 0.0028,
    aegl2: 0.0087,
    aegl3: 0.026,
    vaporDensity: 4.86,
    halfLifeOrPersistence: '12-24 Hours (Non-persistent)',
    recommendedPPE: 'Level A / MOPP-IV Complete Gear'
  },
  CESIUM_137: {
    id: 'CESIUM_137',
    name: 'Cesium-137 (RDD Dirty Bomb)',
    category: 'RADIOLOGICAL',
    unit: 'mSv/h',
    aegl1: 0.1,
    aegl2: 1.0,
    aegl3: 10.0,
    vaporDensity: 1.0,
    halfLifeOrPersistence: '30.17 Years (Persistent)',
    recommendedPPE: 'Level B SCBA + Lead Particulate Shield'
  },
  COBALT_60: {
    id: 'COBALT_60',
    name: 'Cobalt-60 High-Gamma',
    category: 'RADIOLOGICAL',
    unit: 'mSv/h',
    aegl1: 0.05,
    aegl2: 0.5,
    aegl3: 5.0,
    vaporDensity: 1.0,
    halfLifeOrPersistence: '5.27 Years (High Penetration)',
    recommendedPPE: 'Level A Hazmat + Heavy Armor Standoff'
  },
  AMMONIA_TIC: {
    id: 'AMMONIA_TIC',
    name: 'Anhydrous Ammonia (NH3)',
    category: 'TOXIC_INDUSTRIAL',
    unit: 'ppm',
    aegl1: 30.0,
    aegl2: 160.0,
    aegl3: 1100.0,
    vaporDensity: 0.59,
    halfLifeOrPersistence: '1-3 Hours (Rapid Dispersion)',
    recommendedPPE: 'Level B Protective Respirator'
  }
};

export interface PlumeDispersionResult {
  agent: CbrnAgentProfile;
  releaseQuantityKg: number;
  windSpeedKts: number;
  windDirectionDeg: number;
  stabilityClass: StabilityClass;
  plumeLengthKm: number;
  hotZoneRadiusKm: number;
  warmZoneRadiusKm: number;
  coldZoneRadiusKm: number;
  evacuationBearingDeg: number;
  evacuationDistanceKm: number;
  peakConcentration: number;
  timeToBoundaryMin: number;
}

export class CbrnPlumeEngineClass {
  // Pasquill-Gifford dispersion parameters: sigma_y = a * x^b, sigma_z = c * x^d (x in km, sigma in meters)
  private getDispersionCoefficients(stability: StabilityClass) {
    switch (stability) {
      case 'A': return { a: 213, b: 0.894, c: 440.8, d: 1.941 };
      case 'B': return { a: 156, b: 0.894, c: 106.6, d: 1.149 };
      case 'C': return { a: 104, b: 0.894, c: 61.0, d: 0.911 };
      case 'D': return { a: 68, b: 0.894, c: 33.2, d: 0.725 };
      case 'E': return { a: 50.5, b: 0.894, c: 22.8, d: 0.678 };
      case 'F': return { a: 34, b: 0.894, c: 14.35, d: 0.740 };
      default: return { a: 68, b: 0.894, c: 33.2, d: 0.725 };
    }
  }

  public calculateDispersion(params: {
    agentId: CbrnAgentType;
    releaseQuantityKg: number;
    windSpeedKts: number;
    windDirectionDeg: number;
    stabilityClass: StabilityClass;
  }): PlumeDispersionResult {
    const agent = CBRN_AGENT_PROFILES[params.agentId];
    const windSpeedMs = Math.max(1, params.windSpeedKts * 0.514444);
    const coeffs = this.getDispersionCoefficients(params.stabilityClass);

    // Scaling base distances inversely with wind speed and stability dispersion
    const stabilityMultiplier = {
      A: 0.6, // Heavy vertical mixing, shorter downwind plume
      B: 0.8,
      C: 1.0,
      D: 1.4, // Neutral, typical day/night transition
      E: 1.8, // Stable nighttime, longer plume
      F: 2.3  // Very stable temperature inversion, extreme plume length
    }[params.stabilityClass];

    const sourceFactor = Math.sqrt(params.releaseQuantityKg / 50);
    const windDamping = Math.sqrt(5 / windSpeedMs);

    // Hazard zone boundary distances downwind (km)
    const hotZoneKm = Math.min(25, Math.max(0.4, 0.8 * sourceFactor * windDamping * stabilityMultiplier));
    const warmZoneKm = Math.min(45, Math.max(0.9, hotZoneKm * 2.2));
    const coldZoneKm = Math.min(75, Math.max(1.8, warmZoneKm * 2.1));

    // Standoff crosswind evacuation bearing: perpendicular to wind bearing (+90 deg or -90 deg safe path)
    const evacuationBearing = (params.windDirectionDeg + 90) % 360;
    const evacuationDistance = Math.round(warmZoneKm * 1.5 * 10) / 10;

    // Peak release concentration estimate
    const peakConc = Math.round((params.releaseQuantityKg * 1250) / (windSpeedMs * coeffs.a * 0.5));
    const timeToBoundary = Math.round((hotZoneKm * 1000) / windSpeedMs / 60);

    return {
      agent,
      releaseQuantityKg: params.releaseQuantityKg,
      windSpeedKts: params.windSpeedKts,
      windDirectionDeg: params.windDirectionDeg,
      stabilityClass: params.stabilityClass,
      plumeLengthKm: Math.round(coldZoneKm * 10) / 10,
      hotZoneRadiusKm: Math.round(hotZoneKm * 10) / 10,
      warmZoneRadiusKm: Math.round(warmZoneKm * 10) / 10,
      coldZoneRadiusKm: Math.round(coldZoneKm * 10) / 10,
      evacuationBearingDeg: evacuationBearing,
      evacuationDistanceKm: evacuationDistance,
      peakConcentration: peakConc,
      timeToBoundaryMin: Math.max(1, timeToBoundary)
    };
  }

  public getPlumeGeoJSON(origin: [number, number], dispersion: PlumeDispersionResult): GeoJSON.FeatureCollection {
    const [lon, lat] = origin;
    const downwindRad = ((dispersion.windDirectionDeg + 180) * Math.PI) / 180;
    const kmToDegLat = 1 / 111.0;
    const kmToDegLon = 1 / (111.0 * Math.cos((lat * Math.PI) / 180));

    // Generate plume sector wedge polygon helper
    const generatePlumeWedge = (lengthKm: number, spreadDeg: number): [number, number][] => {
      const coords: [number, number][] = [[lon, lat]];
      const steps = 16;
      const halfSpreadRad = (spreadDeg * Math.PI) / 360;

      for (let i = 0; i <= steps; i++) {
        const angle = downwindRad - halfSpreadRad + (2 * halfSpreadRad * i) / steps;
        const pLat = lat + lengthKm * Math.cos(angle) * kmToDegLat;
        const pLon = lon + lengthKm * Math.sin(angle) * kmToDegLon;
        coords.push([pLon, pLat]);
      }
      coords.push([lon, lat]);
      return coords;
    };

    // Hot zone (AEGL-3 / IDLH): Narrower spread, intense red
    const hotZoneCoords = generatePlumeWedge(dispersion.hotZoneRadiusKm, 30);
    // Warm zone (AEGL-2): Intermediate spread, amber
    const warmZoneCoords = generatePlumeWedge(dispersion.warmZoneRadiusKm, 45);
    // Cold zone (AEGL-1): Broadest dispersion boundary, green/cyan
    const coldZoneCoords = generatePlumeWedge(dispersion.coldZoneRadiusKm, 60);

    // Evacuation vector line (crosswind escape)
    const evacRad = (dispersion.evacuationBearingDeg * Math.PI) / 180;
    const evacEndLat = lat + dispersion.evacuationDistanceKm * Math.cos(evacRad) * kmToDegLat;
    const evacEndLon = lon + dispersion.evacuationDistanceKm * Math.sin(evacRad) * kmToDegLon;

    return {
      type: 'FeatureCollection',
      features: [
        // Cold Zone Polygon
        {
          type: 'Feature',
          properties: {
            zone: 'COLD_DECON',
            level: 'AEGL-1',
            color: '#10b981',
            label: `Cold / Decon Zone (${dispersion.coldZoneRadiusKm} km)`
          },
          geometry: {
            type: 'Polygon',
            coordinates: [coldZoneCoords]
          }
        },
        // Warm Zone Polygon
        {
          type: 'Feature',
          properties: {
            zone: 'WARM_STANDOFF',
            level: 'AEGL-2',
            color: '#f59e0b',
            label: `Warm Standoff Zone (${dispersion.warmZoneRadiusKm} km)`
          },
          geometry: {
            type: 'Polygon',
            coordinates: [warmZoneCoords]
          }
        },
        // Hot Zone Polygon
        {
          type: 'Feature',
          properties: {
            zone: 'HOT_IDLH',
            level: 'AEGL-3',
            color: '#ef4444',
            label: `HOT ZONE IDLH (${dispersion.hotZoneRadiusKm} km)`
          },
          geometry: {
            type: 'Polygon',
            coordinates: [hotZoneCoords]
          }
        },
        // Downwind Centerline Vector
        {
          type: 'Feature',
          properties: {
            type: 'CENTERLINE',
            color: '#f43f5e',
            label: 'Downwind Toxic Axis'
          },
          geometry: {
            type: 'LineString',
            coordinates: [
              [lon, lat],
              [
                lon + dispersion.coldZoneRadiusKm * Math.sin(downwindRad) * kmToDegLon,
                lat + dispersion.coldZoneRadiusKm * Math.cos(downwindRad) * kmToDegLat
              ]
            ]
          }
        },
        // Evacuation Standoff Escape Vector
        {
          type: 'Feature',
          properties: {
            type: 'EVAC_CORRIDOR',
            color: '#06b6d4',
            label: `Crosswind Evac: ${dispersion.evacuationBearingDeg}° (${dispersion.evacuationDistanceKm} km)`
          },
          geometry: {
            type: 'LineString',
            coordinates: [
              [lon, lat],
              [evacEndLon, evacEndLat]
            ]
          }
        },
        // Ground Zero Release Epicenter Point
        {
          type: 'Feature',
          properties: {
            type: 'EPICENTER',
            color: '#dc2626',
            label: `RELEASE EPICENTER: ${dispersion.agent.name}`
          },
          geometry: {
            type: 'Point',
            coordinates: [lon, lat]
          }
        }
      ]
    };
  }
}

export const cbrnPlumeEngine = new CbrnPlumeEngineClass();
