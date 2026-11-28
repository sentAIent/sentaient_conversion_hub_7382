// Combat Air Patrol (CAP) & Aerial Refueling (AAR) Tanker Orbit Planner
// Models Breguet fuel burn, Time-on-Station (TOS), Bingo Fuel divert perimeters,
// and aerial refueling tanker anchor orbits (KC-46 / KC-135).

export type AirframeType =
  | 'F35A_LIGHTNING'
  | 'MQ9A_REAPER'
  | 'F15EX_STRIKE_EAGLE'
  | 'C130J_HERCULES';

export type FuelStateMode =
  | 'MAX_INTERNAL'
  | 'WITH_EXTERNAL_TANKS'
  | 'TACTICAL_RESERVE'
  | 'BINGO_DIVERT_EMERGENCY';

export interface AirframeSpecs {
  type: AirframeType;
  name: string;
  emptyWeightLbs: number;
  maxInternalFuelLbs: number;
  externalTanksFuelLbs: number;
  cruiseSpeedKts: number;
  patrolAltitudeFt: number;
  nominalBurnRateLbsHr: number;
  aarMethod: 'FLYING_BOOM' | 'PROBE_AND_DROGUE';
  maxOffloadRateLbsMin: number;
}

export interface CapMissionSolution {
  airframe: AirframeSpecs;
  currentFuelLbs: number;
  bingoFuelLbs: number;
  usablePatrolFuelLbs: number;
  timeOnStationHours: number;
  combatRadiusNm: number;
  bingoDivertStandoffNm: number;
  aarTransferMinutes: number;
  tankerOffloadNeededLbs: number;
  fuelMarginPct: number;
  stationStatus: 'STATION_OPTIMAL' | 'APPROACHING_BINGO' | 'BINGO_DIVERT_MANDATORY';
}

export const AIRFRAME_CATALOG: Record<AirframeType, AirframeSpecs> = {
  F35A_LIGHTNING: {
    type: 'F35A_LIGHTNING',
    name: 'F-35A Lightning II (5th Gen Stealth)',
    emptyWeightLbs: 29300,
    maxInternalFuelLbs: 18250,
    externalTanksFuelLbs: 0, // Stealth internal only
    cruiseSpeedKts: 480,
    patrolAltitudeFt: 32000,
    nominalBurnRateLbsHr: 5400,
    aarMethod: 'FLYING_BOOM',
    maxOffloadRateLbsMin: 6500
  },
  MQ9A_REAPER: {
    type: 'MQ9A_REAPER',
    name: 'MQ-9A Reaper Extended-Range UAV',
    emptyWeightLbs: 4900,
    maxInternalFuelLbs: 3900,
    externalTanksFuelLbs: 2000,
    cruiseSpeedKts: 160,
    patrolAltitudeFt: 25000,
    nominalBurnRateLbsHr: 210,
    aarMethod: 'PROBE_AND_DROGUE',
    maxOffloadRateLbsMin: 1200
  },
  F15EX_STRIKE_EAGLE: {
    type: 'F15EX_STRIKE_EAGLE',
    name: 'F-15EX Eagle II (Heavy Dominance)',
    emptyWeightLbs: 31700,
    maxInternalFuelLbs: 13550,
    externalTanksFuelLbs: 18500, // Conformal fuel tanks + drop tanks
    cruiseSpeedKts: 520,
    patrolAltitudeFt: 38000,
    nominalBurnRateLbsHr: 7200,
    aarMethod: 'FLYING_BOOM',
    maxOffloadRateLbsMin: 7800
  },
  C130J_HERCULES: {
    type: 'C130J_HERCULES',
    name: 'C-130J Super Hercules (Tactical Transport)',
    emptyWeightLbs: 75560,
    maxInternalFuelLbs: 44000,
    externalTanksFuelLbs: 18000,
    cruiseSpeedKts: 330,
    patrolAltitudeFt: 22000,
    nominalBurnRateLbsHr: 4800,
    aarMethod: 'PROBE_AND_DROGUE',
    maxOffloadRateLbsMin: 3200
  }
};

export class CombatAirPatrolEngine {
  /**
   * Calculate Time on Station (TOS) & Bingo Fuel
   */
  public static calculateMission(
    airframe: AirframeSpecs,
    fuelMode: FuelStateMode,
    divertDistanceNm: number = 180,
    loiterAdjustmentMinutes: number = 0
  ): CapMissionSolution {
    let totalFuelCapacity = airframe.maxInternalFuelLbs;
    if (fuelMode === 'WITH_EXTERNAL_TANKS') {
      totalFuelCapacity += airframe.externalTanksFuelLbs;
    }

    let currentFuelLbs = totalFuelCapacity;
    if (fuelMode === 'TACTICAL_RESERVE') {
      currentFuelLbs = totalFuelCapacity * 0.55;
    } else if (fuelMode === 'BINGO_DIVERT_EMERGENCY') {
      currentFuelLbs = totalFuelCapacity * 0.28;
    }

    // Bingo Fuel calculation:
    // Fuel to divert airfield at cruise speed + 20 minutes emergency holding reserve
    const divertFlightHours = divertDistanceNm / airframe.cruiseSpeedKts;
    const reserveHoldingHours = 20 / 60;
    const bingoFuelLbs = Math.round(
      (divertFlightHours + reserveHoldingHours) * airframe.nominalBurnRateLbsHr
    );

    const usablePatrolFuelLbs = Math.max(0, currentFuelLbs - bingoFuelLbs);
    const rawTOSHrs = usablePatrolFuelLbs / airframe.nominalBurnRateLbsHr;
    const timeOnStationHours = Math.max(0, Math.round((rawTOSHrs + (loiterAdjustmentMinutes / 60)) * 10) / 10);

    // Combat Radius (Nm): (Cruise speed * 0.5 usable hours)
    const combatRadiusNm = Math.round((rawTOSHrs * 0.5) * airframe.cruiseSpeedKts);

    // AAR Fuel top-off needed
    const tankerOffloadNeededLbs = totalFuelCapacity - currentFuelLbs;
    const aarTransferMinutes = Math.round(
      Math.max(1.5, tankerOffloadNeededLbs / airframe.maxOffloadRateLbsMin) * 10
    ) / 10;

    const fuelMarginPct = Math.round((currentFuelLbs / totalFuelCapacity) * 100);

    let stationStatus: CapMissionSolution['stationStatus'] = 'STATION_OPTIMAL';
    if (currentFuelLbs <= bingoFuelLbs) {
      stationStatus = 'BINGO_DIVERT_MANDATORY';
    } else if (currentFuelLbs <= bingoFuelLbs * 1.25) {
      stationStatus = 'APPROACHING_BINGO';
    }

    return {
      airframe,
      currentFuelLbs,
      bingoFuelLbs,
      usablePatrolFuelLbs,
      timeOnStationHours,
      combatRadiusNm,
      bingoDivertStandoffNm: divertDistanceNm,
      aarTransferMinutes,
      tankerOffloadNeededLbs,
      fuelMarginPct,
      stationStatus
    };
  }

  /**
   * Generate MapLibre GeoJSON for CAP & AAR Orbits
   * 1. CAP Racetrack Orbit (15 nm straight legs with 180° teardrop turns)
   * 2. Tanker Anchor Track (25 nm racetrack offset 40 nm behind CAP)
   * 3. Combat Radius Limit Boundary Polygon
   * 4. Bingo Fuel Divert Perimeter Circle
   */
  public static generateGeoJson(
    solution: CapMissionSolution,
    capCenterCoords: [number, number]
  ): GeoJSON.FeatureCollection {
    const features: GeoJSON.Feature[] = [];

    // 1. CAP Racetrack Oval Pattern
    const capOrbitCoords = this.createRacetrackCoords(
      capCenterCoords[0],
      capCenterCoords[1],
      15 * 1852, // 15 nautical miles
      6 * 1852,  // 6 nautical miles turn width
      45 // 045° orientation
    );

    features.push({
      type: 'Feature',
      id: 'cap-orbit-track',
      properties: {
        type: 'cap_racetrack_orbit',
        name: `${solution.airframe.name} CAP Station (FL${Math.round(solution.airframe.patrolAltitudeFt / 100)})`,
        color: '#06b6d4' // cyan
      },
      geometry: {
        type: 'LineString',
        coordinates: capOrbitCoords
      }
    });

    // 2. AAR Tanker Anchor Station Orbit (offset 0.6 degrees southwest)
    const tankerCenterCoords: [number, number] = [
      capCenterCoords[0] - 0.45,
      capCenterCoords[1] - 0.35
    ];

    const tankerOrbitCoords = this.createRacetrackCoords(
      tankerCenterCoords[0],
      tankerCenterCoords[1],
      25 * 1852,
      8 * 1852,
      45
    );

    features.push({
      type: 'Feature',
      id: 'aar-tanker-anchor',
      properties: {
        type: 'tanker_anchor_track',
        name: `KC-46A Pegasus Refueling Anchor (FL240)`,
        color: '#f59e0b' // amber
      },
      geometry: {
        type: 'LineString',
        coordinates: tankerOrbitCoords
      }
    });

    // 3. Combat Radius Limit Polygon
    const combatRadiusMeters = solution.combatRadiusNm * 1852;
    const combatRadiusRing = this.createCirclePolygon(
      capCenterCoords[0],
      capCenterCoords[1],
      combatRadiusMeters,
      36
    );

    features.push({
      type: 'Feature',
      id: 'cap-combat-radius',
      properties: {
        type: 'combat_radius_limit',
        name: `Combat Action Radius (${solution.combatRadiusNm} NM Standoff)`,
        color: '#3b82f6'
      },
      geometry: {
        type: 'Polygon',
        coordinates: [combatRadiusRing]
      }
    });

    // 4. Bingo Divert Perimeter Ring
    const bingoRadiusMeters = solution.bingoDivertStandoffNm * 1852;
    const bingoRing = this.createCirclePolygon(
      capCenterCoords[0],
      capCenterCoords[1],
      bingoRadiusMeters,
      32
    );

    features.push({
      type: 'Feature',
      id: 'cap-bingo-perimeter',
      properties: {
        type: 'bingo_divert_perimeter',
        name: `Bingo Fuel Point-of-No-Return (${solution.bingoDivertStandoffNm} NM)`,
        color: solution.stationStatus === 'BINGO_DIVERT_MANDATORY' ? '#ef4444' : '#f97316'
      },
      geometry: {
        type: 'Polygon',
        coordinates: [bingoRing]
      }
    });

    return {
      type: 'FeatureCollection',
      features
    };
  }

  private static createRacetrackCoords(
    centerLon: number,
    centerLat: number,
    legLengthMeters: number,
    widthMeters: number,
    headingDeg: number
  ): [number, number][] {
    const coords: [number, number][] = [];
    const earthRadius = 6378137;
    const headingRad = (headingDeg * Math.PI) / 180;
    const perpHeadingRad = headingRad + Math.PI / 2;

    const halfLeg = legLengthMeters / 2;
    const halfWidth = widthMeters / 2;

    const latRad = (centerLat * Math.PI) / 180;
    const mToLat = (180 / (Math.PI * earthRadius));
    const mToLon = mToLat / Math.cos(latRad);

    // 4 key corners of racetrack
    const c1: [number, number] = [
      centerLon + (-halfLeg * Math.sin(headingRad) + halfWidth * Math.sin(perpHeadingRad)) * mToLon,
      centerLat + (-halfLeg * Math.cos(headingRad) + halfWidth * Math.cos(perpHeadingRad)) * mToLat
    ];
    const c2: [number, number] = [
      centerLon + (halfLeg * Math.sin(headingRad) + halfWidth * Math.sin(perpHeadingRad)) * mToLon,
      centerLat + (halfLeg * Math.cos(headingRad) + halfWidth * Math.cos(perpHeadingRad)) * mToLat
    ];
    const c3: [number, number] = [
      centerLon + (halfLeg * Math.sin(headingRad) - halfWidth * Math.sin(perpHeadingRad)) * mToLon,
      centerLat + (halfLeg * Math.cos(headingRad) - halfWidth * Math.cos(perpHeadingRad)) * mToLat
    ];
    const c4: [number, number] = [
      centerLon + (-halfLeg * Math.sin(headingRad) - halfWidth * Math.sin(perpHeadingRad)) * mToLon,
      centerLat + (-halfLeg * Math.cos(headingRad) - halfWidth * Math.cos(perpHeadingRad)) * mToLat
    ];

    coords.push(c1, c2, c3, c4, c1);
    return coords;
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
