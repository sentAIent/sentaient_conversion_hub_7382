/**
 * Expeditionary Water Security & CBRN Purification Triage System
 * SPHINX Tactical OS - Survival & Resource Management Subsystem
 *
 * Implements stream volumetric flow rate hydrology (Q = A * v),
 * multi-barrier water purification triage, and physiological hydration logistics.
 */

export type WaterSourceType = 'ALPINE_STREAM' | 'STAGNANT_POND' | 'BRACKISH_ESTUARY' | 'AGRI_RUNOFF' | 'CBRN_CONTAMINATED';
export type ExertionLevel = 'REST_SHELTER' | 'PATROL_TACTICAL' | 'COMBAT_LOAD_HEAT';

export interface WaterSourceProfile {
  id: WaterSourceType;
  name: string;
  tdsPpm: number;
  turbidityNtu: number;
  primaryHazard: string;
  recommendedTreatment: string;
}

export const WATER_SOURCE_PROFILES: Record<WaterSourceType, WaterSourceProfile> = {
  ALPINE_STREAM: {
    id: 'ALPINE_STREAM',
    name: 'Alpine Glacial Stream',
    tdsPpm: 45,
    turbidityNtu: 1.5,
    primaryHazard: 'Giardia & Cryptosporidium Cysts',
    recommendedTreatment: '0.1μm Micro-Filtration + UV-C'
  },
  STAGNANT_POND: {
    id: 'STAGNANT_POND',
    name: 'Stagnant Basin / Wetland',
    tdsPpm: 240,
    turbidityNtu: 22.0,
    primaryHazard: 'Cyanobacteria Biofilm, E. Coli, Viruses',
    recommendedTreatment: 'Flocculation + Hollow Fiber + Chlorine Dioxide'
  },
  BRACKISH_ESTUARY: {
    id: 'BRACKISH_ESTUARY',
    name: 'Brackish Tidal Drainage',
    tdsPpm: 4800,
    turbidityNtu: 8.0,
    primaryHazard: 'Hyper-Salinity & Marine Vibrio Bacteria',
    recommendedTreatment: 'Reverse Osmosis Desalination or Dilution'
  },
  AGRI_RUNOFF: {
    id: 'AGRI_RUNOFF',
    name: 'Agricultural Canal / Runoff',
    tdsPpm: 680,
    turbidityNtu: 35.0,
    primaryHazard: 'Nitrates, Heavy Organophosphates, Pesticides',
    recommendedTreatment: 'Flocculation + Activated Carbon + UV-C'
  },
  CBRN_CONTAMINATED: {
    id: 'CBRN_CONTAMINATED',
    name: 'Suspected CBRN / Industrial Spill',
    tdsPpm: 1250,
    turbidityNtu: 45.0,
    primaryHazard: 'Toxic Industrial Chemicals & Radionuclides',
    recommendedTreatment: 'Full 4-Stage Multi-Barrier Purge + Ion Exchange'
  }
};

export interface WaterSecurityResult {
  source: WaterSourceProfile;
  teamSize: number;
  exertion: ExertionLevel;
  streamYieldLpm: number;
  streamYieldGpm: number;
  dailyNeedLiters: number;
  treatmentRateLph: number;
  treatmentHoursRequired: number;
  purificationStagesActive: {
    flocculation: boolean;
    hollowFiber: boolean;
    activatedCarbon: boolean;
    uvOrHalogen: boolean;
  };
  potabilityStatus: 'POTABLE_SAFE' | 'TREATED_USABLE' | 'UNSAFE_HIGH_CONTAMINATION';
}

export class WaterSecurityEngineClass {
  public calculateWaterLogistics(params: {
    sourceId: WaterSourceType;
    teamSize: number;
    exertion: ExertionLevel;
    stages: {
      flocculation: boolean;
      hollowFiber: boolean;
      activatedCarbon: boolean;
      uvOrHalogen: boolean;
    };
  }): WaterSecurityResult {
    const source = WATER_SOURCE_PROFILES[params.sourceId];

    // Metabolic daily hydration requirement per operator (L/day)
    const perPersonLiters = {
      REST_SHELTER: 2.8,
      PATROL_TACTICAL: 5.2,
      COMBAT_LOAD_HEAT: 8.5
    }[params.exertion];

    const totalDailyNeedLiters = Math.round(params.teamSize * perPersonLiters * 10) / 10;

    // Nominal stream hydrology flow rate: Q = A * v (assuming typical 1.2m stream, 0.25m depth, 0.4 m/s velocity)
    const crossSectionM2 = 0.3;
    const velocityMs = 0.4;
    const flowM3s = crossSectionM2 * velocityMs * 0.85;
    const yieldLpm = Math.round(flowM3s * 60000); // 1 m^3/s = 60,000 L/min
    const yieldGpm = Math.round(yieldLpm * 0.264172);

    // Filtration throughput rate of expeditionary gravity / pump filter (L/hr)
    let pumpRateLph = 60; // Base pump rate
    if (params.stages.activatedCarbon) pumpRateLph *= 0.85; // Media resistance
    if (params.stages.hollowFiber) pumpRateLph *= 0.9;
    pumpRateLph = Math.round(pumpRateLph);

    const hoursRequired = Math.round((totalDailyNeedLiters / Math.max(10, pumpRateLph)) * 10) / 10;

    // Evaluate potability status
    let potabilityStatus: WaterSecurityResult['potabilityStatus'] = 'POTABLE_SAFE';
    const activeStageCount = Object.values(params.stages).filter(Boolean).length;

    if (params.sourceId === 'BRACKISH_ESTUARY') {
      potabilityStatus = 'UNSAFE_HIGH_CONTAMINATION'; // Salinity requires RO
    } else if (params.sourceId === 'CBRN_CONTAMINATED') {
      potabilityStatus = activeStageCount >= 4 ? 'TREATED_USABLE' : 'UNSAFE_HIGH_CONTAMINATION';
    } else if (params.sourceId === 'AGRI_RUNOFF') {
      potabilityStatus = params.stages.activatedCarbon && params.stages.uvOrHalogen ? 'TREATED_USABLE' : 'UNSAFE_HIGH_CONTAMINATION';
    } else if (!params.stages.hollowFiber && !params.stages.uvOrHalogen) {
      potabilityStatus = 'UNSAFE_HIGH_CONTAMINATION';
    } else if (activeStageCount >= 2) {
      potabilityStatus = 'POTABLE_SAFE';
    } else {
      potabilityStatus = 'TREATED_USABLE';
    }

    return {
      source,
      teamSize: params.teamSize,
      exertion: params.exertion,
      streamYieldLpm: yieldLpm,
      streamYieldGpm: yieldGpm,
      dailyNeedLiters: totalDailyNeedLiters,
      treatmentRateLph: pumpRateLph,
      treatmentHoursRequired: hoursRequired,
      purificationStagesActive: params.stages,
      potabilityStatus
    };
  }

  public getWaterSecurityGeoJSON(origin: [number, number], result: WaterSecurityResult): GeoJSON.FeatureCollection {
    const [lon, lat] = origin;
    const kmToDegLat = 1 / 111.0;
    const kmToDegLon = 1 / (111.0 * Math.cos((lat * Math.PI) / 180));

    const features: GeoJSON.Feature[] = [];

    // Upstream Exclusion Buffer Zone (Circle 500m)
    const bufferRadiusKm = 0.5;
    const bufferCoords: [number, number][] = [];
    for (let i = 0; i <= 32; i++) {
      const rad = (i * 2 * Math.PI) / 32;
      bufferCoords.push([
        lon + bufferRadiusKm * Math.sin(rad) * kmToDegLon,
        lat + bufferRadiusKm * Math.cos(rad) * kmToDegLat
      ]);
    }

    features.push({
      type: 'Feature',
      properties: {
        type: 'WATER_EXCLUSION_ZONE',
        color: '#06b6d4',
        label: `Water Protection Buffer (500m Upstream Standoff)`
      },
      geometry: {
        type: 'Polygon',
        coordinates: [bufferCoords]
      }
    });

    // Primary Water Point Marker
    features.push({
      type: 'Feature',
      properties: {
        type: 'WATER_INTAKE_POINT',
        color: result.potabilityStatus === 'POTABLE_SAFE' ? '#10b981' : result.potabilityStatus === 'TREATED_USABLE' ? '#f59e0b' : '#ef4444',
        label: `${result.source.name} [${result.potabilityStatus}] - Yield: ${result.streamYieldLpm} L/min`
      },
      geometry: {
        type: 'Point',
        coordinates: [lon, lat]
      }
    });

    // Downstream Treated Storage Cache (300m offset)
    features.push({
      type: 'Feature',
      properties: {
        type: 'TREATED_WATER_CACHE',
        color: '#10b981',
        label: `TREATED WATER CACHE: ${result.dailyNeedLiters}L Required for ${result.teamSize} Operators`
      },
      geometry: {
        type: 'Point',
        coordinates: [lon + 0.003, lat - 0.002]
      }
    });

    return {
      type: 'FeatureCollection',
      features
    };
  }
}

export const waterSecurityEngine = new WaterSecurityEngineClass();
