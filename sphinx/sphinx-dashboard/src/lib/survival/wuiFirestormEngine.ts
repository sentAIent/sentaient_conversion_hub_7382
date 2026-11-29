// Wildland-Urban Interface (WUI) Firestorm Evacuation & Pyrocumulonimbus Dynamics Engine
// Models Rothermel fire spread, Albini ember spotting distance, radiant heat flux standoff (SSD),
// and Pyrocumulonimbus (PyroCb) atmospheric convective plume injection.

export type WuiFuelClass =
  | 'TIMBER_CROWN'
  | 'CHAPARRAL_SHRUB'
  | 'DRY_GRASSLAND'
  | 'LOGGING_SLASH';

export interface FuelModelSpecs {
  type: WuiFuelClass;
  name: string;
  fuelLoadingTonsAcre: number;
  heatContentBtuLb: number;
  baseSpreadRateChPerHour: number; // Chains per hour (1 ch = 66 ft)
  emberPotential: 'EXTREME' | 'HIGH' | 'MODERATE';
}

export interface WuiFirestormSolution {
  fuel: FuelModelSpecs;
  windSpeedKts: number;
  windHeadingDeg: number;
  flameLengthFt: number;
  relativeHumidityPct: number;
  emberSpottingDistanceKm: number;
  radiantHeatSafeDistanceMeters: number; // SSD = 4 * H_flame
  fireSpreadRateMph: number;
  byramFirelineIntensityKwM: number;
  pyroCbPlumeTopFt: number;
  dryLightningRisk: 'HIGH_LIGHTNING_STRIKE' | 'MODERATE' | 'NONE';
  evacuationStatus: 'IMMEDIATE_LIFE_SAFETY_EVAC' | 'PREPARE_TO_DEPLOY_SHELTER' | 'MONITOR_HOLD';
  recommendedShelterAction: string;
}

export const FUEL_MODELS: Record<WuiFuelClass, FuelModelSpecs> = {
  TIMBER_CROWN: {
    type: 'TIMBER_CROWN',
    name: 'Timber Crown & Heavy Conifer Duff (Fuel Model 10)',
    fuelLoadingTonsAcre: 12.0,
    heatContentBtuLb: 8000,
    baseSpreadRateChPerHour: 35,
    emberPotential: 'EXTREME'
  },
  CHAPARRAL_SHRUB: {
    type: 'CHAPARRAL_SHRUB',
    name: 'Dense Mature Chamise / Manzanita Chaparral (Fuel Model 4)',
    fuelLoadingTonsAcre: 14.5,
    heatContentBtuLb: 8500,
    baseSpreadRateChPerHour: 75,
    emberPotential: 'EXTREME'
  },
  DRY_GRASSLAND: {
    type: 'DRY_GRASSLAND',
    name: 'Continuous Cured Grass & Savanna (Fuel Model 3)',
    fuelLoadingTonsAcre: 3.0,
    heatContentBtuLb: 7800,
    baseSpreadRateChPerHour: 110,
    emberPotential: 'MODERATE'
  },
  LOGGING_SLASH: {
    type: 'LOGGING_SLASH',
    name: 'Heavy Blowdown / Clearcut Logging Slash (Fuel Model 12)',
    fuelLoadingTonsAcre: 28.0,
    heatContentBtuLb: 8200,
    baseSpreadRateChPerHour: 45,
    emberPotential: 'HIGH'
  }
};

export class WuiFirestormEngine {
  /**
   * Albini Long-Distance Ember Spotting Model (km)
   * D_spot = 0.54 * (U_wind^0.5) * (H_flame^0.5)
   */
  public static calculateSpottingDistance(windSpeedKts: number, flameLengthFt: number): number {
    const flameMeters = flameLengthFt * 0.3048;
    const windMs = windSpeedKts * 0.514444;
    const dKm = 0.54 * Math.sqrt(Math.max(1, windMs)) * Math.sqrt(Math.max(1, flameMeters));
    return Math.round(dKm * 10) / 10;
  }

  /**
   * Safe Separation Distance (SSD) for Radiant Heat
   * Butler & Cohen model: r_safe = 4.0 * H_flame (meters)
   * Prevents second-degree burns without fire shelter
   */
  public static calculateSafeDistance(flameLengthFt: number): number {
    const flameMeters = flameLengthFt * 0.3048;
    return Math.round(4.0 * flameMeters);
  }

  /**
   * Compute Complete WUI Firestorm Simulation
   */
  public static calculateFirestorm(
    fuel: FuelModelSpecs,
    windSpeedKts: number = 35,
    windHeadingDeg: number = 225,
    flameLengthFt: number = 60,
    relativeHumidityPct: number = 10
  ): WuiFirestormSolution {
    const emberSpottingDistanceKm = this.calculateSpottingDistance(windSpeedKts, flameLengthFt);
    const radiantHeatSafeDistanceMeters = this.calculateSafeDistance(flameLengthFt);

    // Byram Fireline Intensity (kW/m): I = 259.83 * (H_flame / 3.28084)^2.174
    const flameMeters = flameLengthFt * 0.3048;
    const byramFirelineIntensityKwM = Math.round(259.83 * Math.pow(flameMeters, 2.174));

    // Rothermel forward rate of spread (mph)
    const rhFactor = Math.max(0.4, (100 - relativeHumidityPct) / 80);
    const windMultiplier = Math.pow(Math.max(1, windSpeedKts) / 10, 1.4);
    const fireSpreadRateMph = Math.round((fuel.baseSpreadRateChPerHour * 0.0125 * windMultiplier * rhFactor) * 10) / 10;

    // PyroCb Plume Top Altitude (ft): H_plume = 3280.84 * (1.2 * (I / 1000)^0.25)
    const pyroCbPlumeTopFt = Math.round(
      Math.min(50000, 3280.84 * 1.8 * Math.pow(byramFirelineIntensityKwM / 1000, 0.35))
    );

    let dryLightningRisk: WuiFirestormSolution['dryLightningRisk'] = 'NONE';
    if (pyroCbPlumeTopFt >= 30000 && byramFirelineIntensityKwM >= 10000) {
      dryLightningRisk = 'HIGH_LIGHTNING_STRIKE';
    } else if (pyroCbPlumeTopFt >= 20000) {
      dryLightningRisk = 'MODERATE';
    }

    let evacuationStatus: WuiFirestormSolution['evacuationStatus'] = 'MONITOR_HOLD';
    let recommendedShelterAction = 'Maintain watch. Keep vehicles fueled with air conditioning on recirculate.';

    if (emberSpottingDistanceKm >= 3.0 || radiantHeatSafeDistanceMeters >= 50 || windSpeedKts >= 30) {
      evacuationStatus = 'IMMEDIATE_LIFE_SAFETY_EVAC';
      recommendedShelterAction = `MANDATORY RAPID EVACUATION: Long-range firebrand embers are spotting ${emberSpottingDistanceKm} km ahead of main fireline! Avoid road bridge choke points.`;
    } else if (emberSpottingDistanceKm >= 1.5) {
      evacuationStatus = 'PREPARE_TO_DEPLOY_SHELTER';
      recommendedShelterAction = 'Clear 4x flame length mineral soil safety zone. Have NFPA fire shelters pre-staged for immediate deployment.';
    }

    return {
      fuel,
      windSpeedKts,
      windHeadingDeg,
      flameLengthFt,
      relativeHumidityPct,
      emberSpottingDistanceKm,
      radiantHeatSafeDistanceMeters,
      fireSpreadRateMph,
      byramFirelineIntensityKwM,
      pyroCbPlumeTopFt,
      dryLightningRisk,
      evacuationStatus,
      recommendedShelterAction
    };
  }

  /**
   * Generate MapLibre GeoJSON for Firestorm Overlays
   * 1. Active Fireline Polygon
   * 2. Downwind Ember Shower Spotting Arc
   * 3. Radiant Heat Separation Standoff Perimeter
   * 4. Safe Evacuation Egress Vector
   */
  public static generateGeoJson(
    solution: WuiFirestormSolution,
    fireCoords: [number, number]
  ): GeoJSON.FeatureCollection {
    const features: GeoJSON.Feature[] = [];

    // 1. Active Fire Origin Marker
    features.push({
      type: 'Feature',
      id: 'fire-origin-point',
      properties: {
        type: 'fire_origin',
        name: `Active Fire Front (${solution.fuel.name})`,
        intensity: `${solution.byramFirelineIntensityKwM} kW/m`,
        color: '#ef4444'
      },
      geometry: {
        type: 'Point',
        coordinates: fireCoords
      }
    });

    // 2. Radiant Heat Exclusion Buffer Circle (r_safe)
    const radiantRing = this.createCirclePolygon(
      fireCoords[0],
      fireCoords[1],
      Math.max(80, solution.radiantHeatSafeDistanceMeters * 3),
      32
    );

    features.push({
      type: 'Feature',
      id: 'fire-radiant-buffer',
      properties: {
        type: 'radiant_heat_buffer',
        name: `Radiant Heat Exclusion Zone (${solution.radiantHeatSafeDistanceMeters}m SSD)`,
        color: '#dc2626'
      },
      geometry: {
        type: 'Polygon',
        coordinates: [radiantRing]
      }
    });

    // 3. Downwind Ember Spotting Cone/Arc
    const downwindBearingRad = (solution.windHeadingDeg * Math.PI) / 180;
    const spotDistMeters = solution.emberSpottingDistanceKm * 1000;
    const earthRadius = 6378137;

    const latRad = (fireCoords[1] * Math.PI) / 180;
    const mToLat = 180 / (Math.PI * earthRadius);
    const mToLon = mToLat / Math.cos(latRad);

    const tipCoords: [number, number] = [
      fireCoords[0] + spotDistMeters * Math.sin(downwindBearingRad) * mToLon,
      fireCoords[1] + spotDistMeters * Math.cos(downwindBearingRad) * mToLat
    ];

    const leftAngle = downwindBearingRad - 0.45;
    const rightAngle = downwindBearingRad + 0.45;

    const leftCoords: [number, number] = [
      fireCoords[0] + (spotDistMeters * 0.8) * Math.sin(leftAngle) * mToLon,
      fireCoords[1] + (spotDistMeters * 0.8) * Math.cos(leftAngle) * mToLat
    ];
    const rightCoords: [number, number] = [
      fireCoords[0] + (spotDistMeters * 0.8) * Math.sin(rightAngle) * mToLon,
      fireCoords[1] + (spotDistMeters * 0.8) * Math.cos(rightAngle) * mToLat
    ];

    features.push({
      type: 'Feature',
      id: 'fire-ember-cone',
      properties: {
        type: 'ember_spotting_cone',
        name: `Albini Long-Distance Ember Shower (~${solution.emberSpottingDistanceKm} km Downwind)`,
        color: '#f97316'
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[fireCoords, leftCoords, tipCoords, rightCoords, fireCoords]]
      }
    });

    // 4. Crosswind Escape Evacuation Vector (90 degrees to wind heading)
    const evacAngle = ((solution.windHeadingDeg + 90) % 360) * (Math.PI / 180);
    const evacDistMeters = 8000;
    const evacEnd: [number, number] = [
      fireCoords[0] + evacDistMeters * Math.sin(evacAngle) * mToLon,
      fireCoords[1] + evacDistMeters * Math.cos(evacAngle) * mToLat
    ];

    features.push({
      type: 'Feature',
      id: 'fire-evac-corridor',
      properties: {
        type: 'escape_evacuation_corridor',
        name: `Crosswind Escape Vector (${((solution.windHeadingDeg + 90) % 360)}°)`,
        color: '#10b981'
      },
      geometry: {
        type: 'LineString',
        coordinates: [fireCoords, evacEnd]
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
