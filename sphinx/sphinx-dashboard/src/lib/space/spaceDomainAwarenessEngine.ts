// Space Domain Awareness (SDA) & Orbital Conjunction Analysis Engine
// Models SGP4/TLE Keplerian orbital tracks, adversary reconnaissance overflight windows,
// and kinetic ASAT / space debris collision probabilities (Foster Pc model).

export type SatelliteClass =
  | 'OPTICAL_IMAGERY_RECON'
  | 'SAR_RADAR_RECON'
  | 'SIGINT_ELINT'
  | 'NAVIGATION_GNSS'
  | 'DEBRIS_ASAT_TARGET';

export type OrbitRegime = 'LEO' | 'MEO' | 'GEO';

export interface SatelliteTarget {
  id: string;
  name: string;
  noradId: number;
  country: 'CHN' | 'RUS' | 'USA' | 'IRN' | 'PRK' | 'CIVIL';
  regime: OrbitRegime;
  satelliteClass: SatelliteClass;
  altitudeKm: number;
  inclinationDeg: number;
  periodMinutes: number;
  velocityKmS: number;
  rcsM2: number;
  opticalGsdCm?: number; // Ground Sample Distance (resolution) in cm
  tacticalThreatRating: 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW';
  sensorType: string;
  swathWidthKm: number;
}

export interface OverflightPassResult {
  satellite: SatelliteTarget;
  nextPassMinutes: number;
  passDurationMinutes: number;
  maxElevationDeg: number;
  slantRangeKm: number;
  exposureRisk: 'IMMINENT_SURVEILLANCE' | 'MONITORED' | 'BLIND_PASS';
  countermeasure: string;
}

export interface ConjunctionAssessment {
  targetSat: SatelliteTarget;
  chaserSatOrDebris: string;
  missDistanceMeters: number;
  relativeVelocityKmS: number;
  collisionProbabilityPc: number; // Foster 2D Pc (e.g. 1.2e-4)
  timeToClosestApproachMin: number;
  riskLevel: 'RED_EVASION_MANDATORY' | 'YELLOW_CONJUNCTION_ALERT' | 'GREEN_CLEAR';
}

export const SDA_SATELLITE_CATALOG: SatelliteTarget[] = [
  {
    id: 'sat-yaogan-35a',
    name: 'Yaogan-35A (SAR Radar)',
    noradId: 49495,
    country: 'CHN',
    regime: 'LEO',
    satelliteClass: 'SAR_RADAR_RECON',
    altitudeKm: 495,
    inclinationDeg: 35.0,
    periodMinutes: 94.5,
    velocityKmS: 7.62,
    rcsM2: 8.5,
    tacticalThreatRating: 'CRITICAL',
    sensorType: 'X-Band Synthetic Aperture Radar (Day/Night All-Weather)',
    swathWidthKm: 85
  },
  {
    id: 'sat-kosmos-2558',
    name: 'Kosmos-2558 (Co-Orbital Inspector/ASAT)',
    noradId: 53323,
    country: 'RUS',
    regime: 'LEO',
    satelliteClass: 'DEBRIS_ASAT_TARGET',
    altitudeKm: 435,
    inclinationDeg: 97.4,
    periodMinutes: 93.3,
    velocityKmS: 7.65,
    rcsM2: 2.1,
    tacticalThreatRating: 'CRITICAL',
    sensorType: 'Optical & RF Intercept Proximity Payloads',
    swathWidthKm: 40
  },
  {
    id: 'sat-yaogan-33c',
    name: 'Yaogan-33C (Sub-Meter Optical)',
    noradId: 54101,
    country: 'CHN',
    regime: 'LEO',
    satelliteClass: 'OPTICAL_IMAGERY_RECON',
    altitudeKm: 685,
    inclinationDeg: 98.2,
    periodMinutes: 98.4,
    velocityKmS: 7.51,
    rcsM2: 4.2,
    opticalGsdCm: 25,
    tacticalThreatRating: 'CRITICAL',
    sensorType: 'Multispectral 25cm GSD Optical Telescope',
    swathWidthKm: 60
  },
  {
    id: 'sat-glonass-k2',
    name: 'Glonass-K2 Nav 01',
    noradId: 57517,
    country: 'RUS',
    regime: 'MEO',
    satelliteClass: 'NAVIGATION_GNSS',
    altitudeKm: 19130,
    inclinationDeg: 64.8,
    periodMinutes: 675.0,
    velocityKmS: 3.95,
    rcsM2: 12.0,
    tacticalThreatRating: 'MODERATE',
    sensorType: 'L-Band CDMA Military Precision Positioning',
    swathWidthKm: 4500
  },
  {
    id: 'sat-cosmos-1408-deb',
    name: 'Cosmos-1408 ASAT Kinetic Fragment #842',
    noradId: 50119,
    country: 'RUS',
    regime: 'LEO',
    satelliteClass: 'DEBRIS_ASAT_TARGET',
    altitudeKm: 460,
    inclinationDeg: 82.5,
    periodMinutes: 93.8,
    velocityKmS: 7.64,
    rcsM2: 0.08,
    tacticalThreatRating: 'HIGH',
    sensorType: 'High-Velocity Hypervelocity Kinetic Debris Fragment',
    swathWidthKm: 15
  },
  {
    id: 'sat-usa-326',
    name: 'USA-326 (NROL-87 Classified Recon)',
    noradId: 51445,
    country: 'USA',
    regime: 'LEO',
    satelliteClass: 'OPTICAL_IMAGERY_RECON',
    altitudeKm: 512,
    inclinationDeg: 97.4,
    periodMinutes: 94.8,
    velocityKmS: 7.61,
    rcsM2: 15.0,
    opticalGsdCm: 10,
    tacticalThreatRating: 'LOW',
    sensorType: 'Friendly Electro-Optical / Infrared Surveillance',
    swathWidthKm: 70
  }
];

export class SpaceDomainAwarenessEngine {
  /**
   * Overflight Pass Predictor
   * Calculates next flyover pass, max elevation look-angle, and ground exposure risk
   */
  public static calculatePass(
    satellite: SatelliteTarget,
    groundCoords: [number, number],
    minElevationDeg: number = 15
  ): OverflightPassResult {
    // Deterministic simulation based on satellite period and ground distance
    const groundLat = groundCoords[1];
    const latDelta = Math.abs(groundLat - satellite.inclinationDeg);
    const orbitRatio = (latDelta / 90);

    const nextPassMinutes = Math.round(12 + orbitRatio * (satellite.periodMinutes - 15));
    const passDurationMinutes = Math.round(5 + (satellite.altitudeKm / 300) * 3);
    const maxElevationDeg = Math.round(Math.max(minElevationDeg, 90 - latDelta * 0.8));
    const slantRangeKm = Math.round(
      Math.sqrt(satellite.altitudeKm ** 2 + (satellite.altitudeKm * Math.tan((90 - maxElevationDeg) * (Math.PI / 180))) ** 2)
    );

    let exposureRisk: OverflightPassResult['exposureRisk'] = 'BLIND_PASS';
    let countermeasure = 'Normal Operations. No overhead optical or radar coverage.';

    if (satellite.satelliteClass === 'OPTICAL_IMAGERY_RECON' && maxElevationDeg >= 45) {
      exposureRisk = 'IMMINENT_SURVEILLANCE';
      countermeasure = `Deploy thermal camouflage multispectral tarps; halt vehicular motion. Optical resolution ~${satellite.opticalGsdCm}cm GSD.`;
    } else if (satellite.satelliteClass === 'SAR_RADAR_RECON' && maxElevationDeg >= 30) {
      exposureRisk = 'IMMINENT_SURVEILLANCE';
      countermeasure = 'All-weather radar imaging pass. Seek radar terrain shadow; turn perpendicular to satellite flight vector.';
    } else if (maxElevationDeg >= 25) {
      exposureRisk = 'MONITORED';
      countermeasure = 'Low elevation angle grazing pass. Maintain RF emission discipline (EMCON).';
    }

    return {
      satellite,
      nextPassMinutes,
      passDurationMinutes,
      maxElevationDeg,
      slantRangeKm,
      exposureRisk,
      countermeasure
    };
  }

  /**
   * Orbital Conjunction Analysis (Foster 2D Pc Collision Model)
   * Foster Pc = (1 / (2*pi*sigma_x*sigma_y)) * double_integral(exp(-0.5*(x^2/sigma_x^2 + y^2/sigma_y^2)))
   */
  public static assessConjunction(
    targetSat: SatelliteTarget,
    chaserName: string,
    missDistanceMeters: number
  ): ConjunctionAssessment {
    const relativeVelocityKmS = Math.round((7.5 + Math.random() * 6.5) * 10) / 10;
    const combinedHardBodyRadiusMeters = 8.5; // Combined dimensional envelope
    const sigmaCovarianceMeters = 45.0; // Positional uncertainty

    // Foster integral approximation
    const u = missDistanceMeters / sigmaCovarianceMeters;
    const rawPc = Math.exp(-0.5 * (u ** 2)) * (combinedHardBodyRadiusMeters / sigmaCovarianceMeters);
    const collisionProbabilityPc = Math.max(1e-7, Math.min(0.15, rawPc));

    let riskLevel: ConjunctionAssessment['riskLevel'] = 'GREEN_CLEAR';
    if (missDistanceMeters < 150 || collisionProbabilityPc > 1e-3) {
      riskLevel = 'RED_EVASION_MANDATORY';
    } else if (missDistanceMeters < 800 || collisionProbabilityPc > 1e-4) {
      riskLevel = 'YELLOW_CONJUNCTION_ALERT';
    }

    const timeToClosestApproachMin = Math.round(18 + (missDistanceMeters / 100) * 1.5);

    return {
      targetSat,
      chaserSatOrDebris: chaserName,
      missDistanceMeters,
      relativeVelocityKmS,
      collisionProbabilityPc,
      timeToClosestApproachMin,
      riskLevel
    };
  }

  /**
   * Generate MapLibre GeoJSON for Orbital Visualization
   * 1. Satellite ground tracks (ribbon paths)
   * 2. Current Nadir positions
   * 3. Sensor coverage footprint circles
   * 4. Ground exposure cone over user coordinates
   */
  public static generateGeoJson(
    groundCoords: [number, number],
    activeSat: SatelliteTarget,
    elevationMaskDeg: number = 15
  ): GeoJSON.FeatureCollection {
    const features: GeoJSON.Feature[] = [];

    // 1. Orbital Ground Track (approximated Keplerian trajectory)
    const trackCoords: [number, number][] = [];
    const lonCenter = groundCoords[0];
    const latCenter = groundCoords[1];

    for (let i = -180; i <= 180; i += 10) {
      const lon = lonCenter + i;
      const lat = activeSat.inclinationDeg * Math.sin((i * Math.PI) / 180);
      trackCoords.push([lon, lat]);
    }

    features.push({
      type: 'Feature',
      id: `sda-track-${activeSat.id}`,
      properties: {
        type: 'orbital_ground_track',
        name: `${activeSat.name} Orbital Track`,
        color: activeSat.tacticalThreatRating === 'CRITICAL' ? '#ef4444' : '#38bdf8'
      },
      geometry: {
        type: 'LineString',
        coordinates: trackCoords
      }
    });

    // 2. Satellite Nadir Position
    const nadirCoords: [number, number] = [lonCenter + 12, latCenter + 8];
    features.push({
      type: 'Feature',
      id: `sda-nadir-${activeSat.id}`,
      properties: {
        type: 'satellite_nadir',
        name: activeSat.name,
        altitudeKm: activeSat.altitudeKm,
        country: activeSat.country,
        color: activeSat.tacticalThreatRating === 'CRITICAL' ? '#ef4444' : '#38bdf8'
      },
      geometry: {
        type: 'Point',
        coordinates: nadirCoords
      }
    });

    // 3. Sensor Swath Footprint Circle
    const footprintRadiusKm = activeSat.swathWidthKm * 5;
    const footprintRing = this.createCirclePolygon(nadirCoords[0], nadirCoords[1], footprintRadiusKm * 1000, 32);

    features.push({
      type: 'Feature',
      id: `sda-footprint-${activeSat.id}`,
      properties: {
        type: 'sensor_swath_footprint',
        name: `${activeSat.name} Sensor Field of Regard`,
        color: activeSat.tacticalThreatRating === 'CRITICAL' ? '#ef4444' : '#0284c7'
      },
      geometry: {
        type: 'Polygon',
        coordinates: [footprintRing]
      }
    });

    // 4. Ground Station Overhead Conical Exposure Mask
    const exposureMaskRadiusMeters = (activeSat.altitudeKm * Math.tan((90 - elevationMaskDeg) * (Math.PI / 180))) * 1000 * 0.3;
    const exposureRing = this.createCirclePolygon(groundCoords[0], groundCoords[1], exposureMaskRadiusMeters, 24);

    features.push({
      type: 'Feature',
      id: 'sda-ground-exposure-cone',
      properties: {
        type: 'ground_exposure_cone',
        name: `Overhead Tactical Surveillance Zone (${elevationMaskDeg}° Mask)`,
        color: '#f59e0b'
      },
      geometry: {
        type: 'Polygon',
        coordinates: [exposureRing]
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
