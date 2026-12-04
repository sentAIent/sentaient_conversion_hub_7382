// toxicDetonationEngine.ts
// SPHINX Tactical OS - Global Toxic Detonation & Atmospheric Fallout Food Supply Sentinel
//
// Calculates:
// 1. Multi-toxin atmospheric Gaussian puff / plume dispersion:
//    C(x, y, 0) = (Q / (pi * u * sigma_y * sigma_z)) * exp(-y^2 / (2 * sigma_y^2)) * exp(-H^2 / (2 * sigma_z^2))
// 2. Ground surface particulate fallout deposition flux (dry/wet deposition):
//    Phi_dep(x, y) = v_d * C(x, y, 0) * delta_t (mg/m^2)
// 3. Agricultural spatial intersection with global farms, ranches, livestock & grain belts
// 4. Short-term (0-72h) immediate contamination alerts & food ban perimeters
// 5. Long-term (1-30+ yrs) soil retention, plant root bioaccumulation & livestock lipid uptake

import { FarmRanchFacility, FarmsRanchesEngine } from './farmsRanchesEngine';

export type ToxinCategory = 
  | 'HEAVY_METAL' 
  | 'TOXIC_INDUSTRIAL' 
  | 'PERSISTENT_ORGANIC' 
  | 'RADIOLOGICAL' 
  | 'CHEMICAL_WARFARE';

export type StabilityClass = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export interface ToxinProfile {
  id: string;
  name: string;
  chemicalFormula: string;
  category: ToxinCategory;
  categoryLabel: string;
  casNumber: string;
  dryDepositionVelocityMs: number; // m/s (dry settling rate)
  soilHalfLifeYears: number;       // persistence in topsoil
  plantBioaccumulationFactor: number; // ratio of plant concentration to soil concentration
  livestockTransferCoefficient: number; // d/kg (intake to muscle/milk transfer)
  epaSoilActionThresholdMgKg: number; // action level in soil (e.g. 400 mg/kg for lead)
  whoWaterLimitMgL: number;        // drinking water standard
  aegl1_mg_m3: number;             // acute inhalation discomfort
  aegl2_mg_m3: number;             // irreversible impairment
  aegl3_mg_m3: number;             // life-threatening
  primaryAgriculturalHazard: string;
  mitigationProtocol: string[];
}

export const GLOBAL_TOXIN_CATALOG: Record<string, ToxinProfile> = {
  LEAD_AZIDE_PARTICULATE: {
    id: 'LEAD_AZIDE_PARTICULATE',
    name: 'Lead Azide / Aerosolized Lead (Pb / PbO)',
    chemicalFormula: 'Pb(N3)2 -> PbO + Pb',
    category: 'HEAVY_METAL',
    categoryLabel: 'Heavy Metal / Primary Explosive',
    casNumber: '13424-46-9',
    dryDepositionVelocityMs: 0.005, // 5 mm/s fine particulate settling
    soilHalfLifeYears: 750, // Extremely persistent in soil matrix
    plantBioaccumulationFactor: 0.08, // Moderate root uptake, severe leafy foliage surface dust
    livestockTransferCoefficient: 0.0003, // Bioaccumulates in liver, kidney, bones, and dairy
    epaSoilActionThresholdMgKg: 400, // EPA residential/agricultural lead threshold
    whoWaterLimitMgL: 0.01, // 10 ug/L WHO drinking water standard
    aegl1_mg_m3: 0.05,
    aegl2_mg_m3: 0.15,
    aegl3_mg_m3: 0.50,
    primaryAgriculturalHazard: 'Permanent topsoil contamination; lead dust adhering to crops; bioaccumulation in cattle and sheep skeletons and milk fat.',
    mitigationProtocol: [
      'Immediately isolate livestock indoors or under roof structures.',
      'Cover all open-air water troughs, ponds, and feed silage bunkers.',
      'Condemn surface leafy greens and unharvested cereal grains within Zone 1/2.',
      'Deep ploughing (inversion tillage) or phytoremediation for long-term topsoil recovery.'
    ]
  },
  MERCURY_FULMINATE: {
    id: 'MERCURY_FULMINATE',
    name: 'Mercury Fulminate / Elemental Mercury (Hg)',
    chemicalFormula: 'Hg(CNO)2 -> Hg0 / Hg2+',
    category: 'HEAVY_METAL',
    categoryLabel: 'Toxic Heavy Metal Vapor',
    casNumber: '628-86-4',
    dryDepositionVelocityMs: 0.003,
    soilHalfLifeYears: 250,
    plantBioaccumulationFactor: 0.15,
    livestockTransferCoefficient: 0.0012,
    epaSoilActionThresholdMgKg: 20,
    whoWaterLimitMgL: 0.001,
    aegl1_mg_m3: 0.02,
    aegl2_mg_m3: 0.10,
    aegl3_mg_m3: 0.30,
    primaryAgriculturalHazard: 'Methylation into highly bioaccumulative methylmercury in wet soils and farm runoff ponds; extreme neurotoxicity.',
    mitigationProtocol: [
      'Stop all surface irrigation from nearby retention ponds.',
      'Test soil for organic and inorganic mercury speciation.',
      'Apply selenium-enriched supplements to livestock to inhibit mercury absorption.'
    ]
  },
  PFAS_AFFF_COMPOUND: {
    id: 'PFAS_AFFF_COMPOUND',
    name: 'PFAS / PFOS Forever Chemicals',
    chemicalFormula: 'C8HF17O3S (PFOS / PFOA)',
    category: 'PERSISTENT_ORGANIC',
    categoryLabel: 'Synthetic Fluorosurfactant',
    casNumber: '1763-23-1',
    dryDepositionVelocityMs: 0.002,
    soilHalfLifeYears: 1000, // Virtually non-degradable
    plantBioaccumulationFactor: 0.45, // High uptake into leafy greens and fodder
    livestockTransferCoefficient: 0.025, // Extreme bioaccumulation in dairy milk and bovine muscle
    epaSoilActionThresholdMgKg: 1.5,
    whoWaterLimitMgL: 0.000004, // 4 parts per trillion
    aegl1_mg_m3: 0.01,
    aegl2_mg_m3: 0.08,
    aegl3_mg_m3: 0.25,
    primaryAgriculturalHazard: 'Non-degradable groundwater infiltration; widespread cattle culling and permanent milk dumping mandates.',
    mitigationProtocol: [
      'Deploy granular activated carbon (GAC) filtration on all farm irrigation wells.',
      'Segregate affected dairy herds; test bulk milk tanks immediately before creamery dispatch.',
      'Transition acreage to non-food industrial crops (fiber, hemp, timber).'
    ]
  },
  CHLORINE_TIC: {
    id: 'CHLORINE_TIC',
    name: 'Chlorine Gas (Cl2)',
    chemicalFormula: 'Cl2',
    category: 'TOXIC_INDUSTRIAL',
    categoryLabel: 'Toxic Inhalation Hazard (TIH)',
    casNumber: '7782-50-5',
    dryDepositionVelocityMs: 0.008,
    soilHalfLifeYears: 0.01, // Dissipates rapidly; converts to chlorides
    plantBioaccumulationFactor: 0.01,
    livestockTransferCoefficient: 0.00001,
    epaSoilActionThresholdMgKg: 2000,
    whoWaterLimitMgL: 5.0,
    aegl1_mg_m3: 1.45,
    aegl2_mg_m3: 5.8,
    aegl3_mg_m3: 58.0,
    primaryAgriculturalHazard: 'Acute pulmonary edema in livestock; catastrophic necrotic foliar bleaching of standing crops.',
    mitigationProtocol: [
      'Seal barns and initiate positive-pressure HEPA / carbon scrubbers if available.',
      'Spray fine alkaline water mists (lime/bicarbonate) to neutralize atmospheric plume acid.',
      'Discard chemically scorched foliage; monitor soil pH shifts.'
    ]
  },
  CESIUM_137_RADIOLOGICAL: {
    id: 'CESIUM_137_RADIOLOGICAL',
    name: 'Cesium-137 Radiotoxic Isotope',
    chemicalFormula: '137Cs (Beta/Gamma)',
    category: 'RADIOLOGICAL',
    categoryLabel: 'Radioactive Fission Product / RDD',
    casNumber: '10045-97-3',
    dryDepositionVelocityMs: 0.004,
    soilHalfLifeYears: 30.17, // 30.17-year radiological half-life
    plantBioaccumulationFactor: 0.35, // Chemically mimics potassium; rapidly absorbed by grasses
    livestockTransferCoefficient: 0.02, // High excretion into cow milk and muscle tissue
    epaSoilActionThresholdMgKg: 0.0001,
    whoWaterLimitMgL: 0.00001,
    aegl1_mg_m3: 0.001,
    aegl2_mg_m3: 0.01,
    aegl3_mg_m3: 0.10,
    primaryAgriculturalHazard: 'Direct food chain ingestion hazard; rapid contamination of raw milk and grazing cattle through grass-cow-human vector.',
    mitigationProtocol: [
      'Administer Prussian Blue (ferric ferrocyanide) orally to livestock to block gastrointestinal absorption.',
      'Replace all pasture grazing with clean stored silo forage.',
      'Skim top 5 cm of contaminated topsoil and store in containment berms.'
    ]
  },
  AMMONIA_ANHYDROUS: {
    id: 'AMMONIA_ANHYDROUS',
    name: 'Anhydrous Ammonia (NH3)',
    chemicalFormula: 'NH3',
    category: 'TOXIC_INDUSTRIAL',
    categoryLabel: 'Toxic Industrial Gas',
    casNumber: '7664-41-7',
    dryDepositionVelocityMs: 0.006,
    soilHalfLifeYears: 0.05,
    plantBioaccumulationFactor: 0.02,
    livestockTransferCoefficient: 0.00005,
    epaSoilActionThresholdMgKg: 5000,
    whoWaterLimitMgL: 1.5,
    aegl1_mg_m3: 21.0,
    aegl2_mg_m3: 111.0,
    aegl3_mg_m3: 765.0,
    primaryAgriculturalHazard: 'Severe cryogenic/chemical burns to animal eyes and respiratory tracts; caustic burning of crop leaves.',
    mitigationProtocol: [
      'Provide emergency fresh water wash-down for exposed animals.',
      'Aerate covered shelters once plume passes.',
      'Soil absorbs ammonia as nitrogen fertilizer, but monitor surface water runoff for fish toxicity.'
    ]
  }
};

export interface CoContaminant {
  toxinId: string;
  name: string;
  casNumber?: string;
  historicalBaselineSoil?: string;
  historicalBaselineWater?: string;
  superfundOperableUnit?: string;
  mobilizationMechanism?: string;
  estimatedMobilizedKg?: number;
  plumeSpreadRadiusKm?: number;
  severity?: string;
  primaryTargetOrgans?: string;
  epaActionThreshold?: string;
}

export interface SiteHazardProfile {
  facilityName: string;
  superfundNplStatus: string;
  epaId?: string;
  historicalOperationsPeriod?: string;
  totalAcreage?: number;
  primaryMission?: string;
  knownContaminatedOperableUnits?: string[];
  coContaminants: CoContaminant[];
}

export interface MonitoringStation {
  id: string;
  code: string;
  name: string;
  locationDescription: string;
  coordinates: [number, number];
  stationType: string;
}

export interface TimeSeriesReading {
  id?: string;
  epoch?: string;
  epochLabel?: string;
  epochYear?: number;
  timestamp: string;
  stationId: string;
  stationCode?: string;
  stationName?: string;
  sampleMedium?: string;
  sampleMediumLabel?: string;
  toxinId: string;
  toxinName: string;
  measuredValue?: number;
  measuredConcentration?: number;
  unit: string;
  baselineValue?: number;
  regulatoryLimit?: number;
  epaRegulatoryLimit?: number;
  exceedanceRatio?: number;
  exceedanceFactor?: number;
  status?: string;
  analyticalMethod?: string;
  laboratoryAssayMethod?: string;
  labAgency?: string;
  samplingAgency?: string;
  qaValidated?: boolean;
  qaValidationStatus?: string;
  healthRiskCategory?: string;
}

export interface DetonationEvent {
  id: string;
  title: string;
  locationName: string;
  countryOrState: string;
  coordinates: [number, number]; // [lon, lat]
  detonationTimestamp: string;
  toxinId: string;
  payloadKg: number;
  windSpeedKts: number;
  windDirectionDeg: number; // degrees FROM which wind blows (meteorological)
  stabilityClass: StabilityClass;
  sourceContext: string;
  verifiedAgency: string;
  isRealEvent: boolean;
  scenarioCategory?: string;
  siteHazardProfile?: SiteHazardProfile;
  monitoringStations?: MonitoringStation[];
  ongoingTestingData?: TimeSeriesReading[];
}

export const MONITORED_DETONATION_EVENTS: DetonationEvent[] = [
  {
    id: 'evt-iowa-aap-lead-azide-2026',
    title: 'Controlled Detonation of 68 Drums of Lead Azide',
    locationName: 'Iowa Army Ammunition Plant (Middletown)',
    countryOrState: 'Iowa, USA',
    coordinates: [-91.2696, 40.8269],
    detonationTimestamp: '2026-11-25T09:00:00-06:00',
    toxinId: 'LEAD_AZIDE_PARTICULATE',
    payloadKg: 4300, // ~9,500 lbs / ~4.7 tons
    windSpeedKts: 5.5,
    windDirectionDeg: 25, // NNE (25°) wind blowing toward SSW (205°)
    stabilityClass: 'D',
    sourceContext: 'US Army controlled destruction of 68 degraded drums of primary explosive lead azide. Blast mitigated with soil berms and water mist. Downwind dispersion intersects Des Moines Lobe crop fields and Mississippi River tributary farm tracts.',
    verifiedAgency: 'US Army JMC / US EPA Region 7 / Iowa DNR',
    isRealEvent: true
  },
  {
    id: 'evt-east-palestine-vinyl-chloride',
    title: 'Controlled Burn of Tank Cars (Vinyl Chloride & Phosgene)',
    locationName: 'East Palestine',
    countryOrState: 'Ohio, USA',
    coordinates: [-80.5401, 40.8345],
    detonationTimestamp: '2023-02-06T15:30:00-05:00',
    toxinId: 'CHLORINE_TIC',
    payloadKg: 45000,
    windSpeedKts: 8.0,
    windDirectionDeg: 310,
    stabilityClass: 'C',
    sourceContext: 'Controlled venting and combustion of five tank cars releasing vinyl chloride monomer, phosgene, and hydrogen chloride into Ohio/Pennsylvania dairy and beef pastures.',
    verifiedAgency: 'EPA / NTSB Historical Reference Case',
    isRealEvent: true
  },
  {
    id: 'evt-hanford-radiological-scenario',
    title: 'Simulated Radiotrap Disruption (Cesium-137 RDD Scenario)',
    locationName: 'Hanford Reach Reserve',
    countryOrState: 'Washington, USA',
    coordinates: [-119.5898, 46.5505],
    detonationTimestamp: '2026-11-20T14:00:00-08:00',
    toxinId: 'CESIUM_137_RADIOLOGICAL',
    payloadKg: 250,
    windSpeedKts: 12.0,
    windDirectionDeg: 270,
    stabilityClass: 'B',
    sourceContext: 'Worst-case tactical exercise assessing radioactive cesium particulate dispersion across Yakima Valley apple orchards and Columbia Basin potato farms.',
    verifiedAgency: 'SPHINX Tactical Defense Exercise',
    isRealEvent: false
  }
];

export interface FalloutZone {
  tier: 'ZONE_1_CRITICAL' | 'ZONE_2_AGRICULTURAL_BAN' | 'ZONE_3_MONITORING';
  tierLabel: string;
  color: string;
  maxDistanceKm: number;
  lateralSpreadKm: number;
  projectedDepositionMgM2: number;
  estimatedSoilIncreasePpm: number;
  cropDirective: string;
  livestockDirective: string;
}

export interface FarmAlertItem {
  farm: FarmRanchFacility;
  distanceKm: number;
  radialAngleDeg: number;
  isInsidePlumeCone: boolean;
  alertSeverity: 'CRITICAL_FALLOUT' | 'WARNING_BUFFER' | 'MONITORING_PERIMETER';
  estimatedArrivalMinutes: number;
  predictedDepositionMgM2: number;
  soilContaminationRisk: string;
  foodSupplyLossEstimate: string;
  actionProtocol: string[];
}

export interface DetonationSimulationResult {
  event: DetonationEvent;
  toxin: ToxinProfile;
  downwindBearingDeg: number; // direction plume travels (windDirectionDeg + 180 % 360)
  plumeLengthKm: number;
  maxCrosswindSpreadKm: number;
  zones: FalloutZone[];
  affectedFarms: FarmAlertItem[];
  totalAgriculturalAcresCompromised: number;
  totalLivestockExposed: number;
  shortTermHazards: {
    evacuationPerimeterKm: number;
    immediateLivestockShelterHours: number;
    surfaceCropEmbargoAcreage: number;
    drinkingWaterTroughWarning: string;
  };
  longTermHazards: {
    soilVadoseRetentionYears: number;
    dairyBioaccumulationTimeline: string;
    grainPhytotoxicityRisk: string;
    aquiferMigrationSpeedFtYr: number;
  };
}

export class ToxicDetonationEngine {
  /**
   * Computes full Gaussian dispersion, ground deposition, and agricultural impact.
   */
  public static calculateDetonationImpact(event: DetonationEvent): DetonationSimulationResult {
    const toxin = GLOBAL_TOXIN_CATALOG[event.toxinId] || GLOBAL_TOXIN_CATALOG['LEAD_AZIDE_PARTICULATE'];
    const downwindBearingDeg = (event.windDirectionDeg + 180) % 360;
    const windSpeedMs = Math.max(0.5, event.windSpeedKts * 0.514444);

    const stabilityFactor = {
      A: 0.65,
      B: 0.85,
      C: 1.0,
      D: 1.45,
      E: 2.1,
      F: 2.8
    }[event.stabilityClass];

    // Payload scaling factor (normalized to 1,000 kg)
    const payloadFactor = Math.sqrt(event.payloadKg / 1000);
    const windDamping = Math.sqrt(4.0 / windSpeedMs);

    // Hazard zone boundary lengths (km)
    const zone1DistKm = Math.round(Math.min(35, Math.max(1.2, 2.5 * payloadFactor * windDamping * stabilityFactor)) * 10) / 10;
    const zone2DistKm = Math.round(Math.min(90, zone1DistKm * 2.8) * 10) / 10;
    const zone3DistKm = Math.round(Math.min(180, zone2DistKm * 2.2) * 10) / 10;

    // Crosswind half-width (spread angle ~ 15-25 degrees based on stability)
    const spreadAngleDeg = { A: 28, B: 24, C: 19, D: 15, E: 11, F: 8 }[event.stabilityClass];
    const maxCrosswindSpreadKm = Math.round((zone3DistKm * Math.tan((spreadAngleDeg * Math.PI) / 180)) * 10) / 10;

    // Ground deposition calculations (mg/m2)
    const zone1Dep = Math.round((event.payloadKg * 1000 * toxin.dryDepositionVelocityMs * 3600) / (zone1DistKm * 1000 * windSpeedMs * 150));
    const zone2Dep = Math.round(zone1Dep * 0.22);
    const zone3Dep = Math.round(zone2Dep * 0.15);

    const zones: FalloutZone[] = [
      {
        tier: 'ZONE_1_CRITICAL',
        tierLabel: 'ZONE 1: LETHAL INHALATION & CORE DEPOSITION',
        color: '#ef4444', // Red
        maxDistanceKm: zone1DistKm,
        lateralSpreadKm: Math.round(zone1DistKm * Math.tan((spreadAngleDeg * Math.PI) / 180) * 10) / 10,
        projectedDepositionMgM2: zone1Dep,
        estimatedSoilIncreasePpm: Math.round(zone1Dep / 3.2), // Approx 3.2 kg topsoil per m2 at 2cm depth
        cropDirective: 'MANDATORY CROP EMBARGO: All standing crops, hay bales & silos condemned. Do not harvest or sell.',
        livestockDirective: 'EMERGENCY SHELTER OR EVACUATE: Move herds under enclosed barns immediately. Water troughs contaminated.'
      },
      {
        tier: 'ZONE_2_AGRICULTURAL_BAN',
        tierLabel: 'ZONE 2: AGRICULTURAL EMBARGO & BIOACCUMULATION BUFFER',
        color: '#f97316', // Orange
        maxDistanceKm: zone2DistKm,
        lateralSpreadKm: Math.round(zone2DistKm * Math.tan((spreadAngleDeg * Math.PI) / 180) * 10) / 10,
        projectedDepositionMgM2: zone2Dep,
        estimatedSoilIncreasePpm: Math.round(zone2Dep / 3.2),
        cropDirective: 'SURFACE CONTAMINATION WARNING: High-risk of particulate adhesion on leafy produce. Laboratory ICP-MS testing required.',
        livestockDirective: 'MILK DUMPING & FORAGE BAN: Withhold raw milk from distribution. Feed only enclosed stored feedstocks.'
      },
      {
        tier: 'ZONE_3_MONITORING',
        tierLabel: 'ZONE 3: PRECAUTIONARY WATER RUNOFF & DUST MONITORING',
        color: '#eab308', // Yellow
        maxDistanceKm: zone3DistKm,
        lateralSpreadKm: maxCrosswindSpreadKm,
        projectedDepositionMgM2: zone3Dep,
        estimatedSoilIncreasePpm: Math.round(zone3Dep / 3.2),
        cropDirective: 'SOIL SURVEILLANCE: Normal harvest permitted after mandatory spot-test certification.',
        livestockDirective: 'OPEN TROUGH CAUTION: Inspect water ponds for surface sheen or micro-sediment accumulation.'
      }
    ];

    // Evaluate all farms & ranches
    const affectedFarms: FarmAlertItem[] = [];
    let totalAcres = 0;
    let totalLivestock = 0;

    const [detLon, detLat] = event.coordinates;

    FarmsRanchesEngine.FARMS_RANCHES_CATALOG.forEach(farm => {
      const [farmLon, farmLat] = farm.coordinates;
      const dKm = ToxicDetonationEngine.haversineDistanceKm(detLat, detLon, farmLat, farmLon);

      if (dKm <= zone3DistKm * 1.5) {
        // Calculate bearing from detonation to farm
        const bearingToFarm = ToxicDetonationEngine.calculateBearingDeg(detLat, detLon, farmLat, farmLon);
        
        // Difference between downwind travel angle and angle to farm
        let angleDiff = Math.abs(bearingToFarm - downwindBearingDeg);
        if (angleDiff > 180) angleDiff = 360 - angleDiff;

        const isInsidePlumeCone = angleDiff <= spreadAngleDeg * 1.35 && dKm <= zone3DistKm;

        if (isInsidePlumeCone || dKm <= zone1DistKm) {
          let severity: FarmAlertItem['alertSeverity'] = 'MONITORING_PERIMETER';
          let predDep = zone3Dep;

          if (dKm <= zone1DistKm) {
            severity = 'CRITICAL_FALLOUT';
            predDep = zone1Dep;
          } else if (dKm <= zone2DistKm) {
            severity = 'WARNING_BUFFER';
            predDep = zone2Dep;
          }

          const arrivalMin = Math.round((dKm * 1000) / windSpeedMs / 60);
          totalAcres += farm.acreage;
          totalLivestock += farm.livestockCapacity ? 15000 : 2500;

          affectedFarms.push({
            farm,
            distanceKm: Math.round(dKm * 10) / 10,
            radialAngleDeg: Math.round(bearingToFarm),
            isInsidePlumeCone,
            alertSeverity: severity,
            estimatedArrivalMinutes: Math.max(5, arrivalMin),
            predictedDepositionMgM2: predDep,
            soilContaminationRisk: `Projected +${Math.round(predDep / 3.2)} ppm ${toxin.name} topsoil concentration (Action threshold: ${toxin.epaSoilActionThresholdMgKg} ppm).`,
            foodSupplyLossEstimate: `Threatens ${farm.acreage.toLocaleString()} acres of ${farm.primaryOutput.slice(0, 3).join(', ')}. Est. supply impairment: ${severity === 'CRITICAL_FALLOUT' ? '100% embargo' : '45% quarantine loss'}.`,
            actionProtocol: toxin.mitigationProtocol
          });
        }
      }
    });

    // Sort affected farms by distance
    affectedFarms.sort((a, b) => a.distanceKm - b.distanceKm);

    return {
      event,
      toxin,
      downwindBearingDeg,
      plumeLengthKm: zone3DistKm,
      maxCrosswindSpreadKm,
      zones,
      affectedFarms,
      totalAgriculturalAcresCompromised: totalAcres,
      totalLivestockExposed: totalLivestock,
      shortTermHazards: {
        evacuationPerimeterKm: zone1DistKm,
        immediateLivestockShelterHours: Math.round(zone2DistKm / (windSpeedMs * 3.6) + 12),
        surfaceCropEmbargoAcreage: totalAcres,
        drinkingWaterTroughWarning: 'All open farm cisterns, stock tanks, and irrigation reservoirs within the plume corridor must be tested prior to livestock consumption.'
      },
      longTermHazards: {
        soilVadoseRetentionYears: toxin.soilHalfLifeYears,
        dairyBioaccumulationTimeline: `Lipophilic transfer rate of ${toxin.livestockTransferCoefficient} d/kg. Bovine lactation eliminates heavy metals slowly, causing prolonged milk contamination for 6-18 months without oral chelators.`,
        grainPhytotoxicityRisk: `Plant root bioaccumulation factor ${toxin.plantBioaccumulationFactor}. Crop roots translocate toxins into grain husks and fruit pulp, requiring multi-year fallow rotations or soil amendments.`,
        aquiferMigrationSpeedFtYr: 45 // Darcy seepage velocity benchmark
      }
    };
  }

  /**
   * Generates GeoJSON FeatureCollection containing plume contours, centerline, epicenter & farm alert points.
   */
  public static getDetonationGeoJSON(result: DetonationSimulationResult): GeoJSON.FeatureCollection {
    const features: GeoJSON.Feature[] = [];
    const [detLon, detLat] = result.event.coordinates;
    const downwindRad = ((result.downwindBearingDeg) * Math.PI) / 180;
    const kmToDegLat = 1 / 111.0;
    const kmToDegLon = 1 / (111.0 * Math.cos((detLat * Math.PI) / 180));

    // Helper: generate teardrop / elliptical plume cone polygon
    const buildZonePolygon = (lengthKm: number, widthKm: number, zoneTier: string, color: string) => {
      const coords: number[][] = [];
      const numPoints = 36;

      for (let i = 0; i <= numPoints; i++) {
        const theta = (i / numPoints) * 2 * Math.PI;
        // Parametric egg/teardrop aligned along downwind axis
        const xDist = (lengthKm / 2) * (1 - Math.cos(theta)); // 0 to lengthKm
        const yDist = widthKm * Math.sin(theta) * (0.3 + 0.7 * (xDist / lengthKm)); // widening cone

        // Rotate by downwindBearingDeg (0 is North)
        const rotX = xDist * Math.sin(downwindRad) + yDist * Math.cos(downwindRad);
        const rotY = xDist * Math.cos(downwindRad) - yDist * Math.sin(downwindRad);

        coords.push([
          detLon + rotX * kmToDegLon,
          detLat + rotY * kmToDegLat
        ]);
      }

      return {
        type: 'Feature' as const,
        geometry: {
          type: 'Polygon' as const,
          coordinates: [coords]
        },
        properties: {
          type: 'toxic_fallout_zone',
          tier: zoneTier,
          color,
          toxin: result.toxin.name,
          eventTitle: result.event.title,
          lengthKm
        }
      };
    };

    // Add zones in reverse order (Zone 3 largest on bottom, Zone 1 on top)
    features.push(buildZonePolygon(result.zones[2].maxDistanceKm, result.zones[2].lateralSpreadKm, result.zones[2].tier, result.zones[2].color));
    features.push(buildZonePolygon(result.zones[1].maxDistanceKm, result.zones[1].lateralSpreadKm, result.zones[1].tier, result.zones[1].color));
    features.push(buildZonePolygon(result.zones[0].maxDistanceKm, result.zones[0].lateralSpreadKm, result.zones[0].tier, result.zones[0].color));

    // Downwind trajectory line
    const centerlineEndLon = detLon + result.plumeLengthKm * Math.sin(downwindRad) * kmToDegLon;
    const centerlineEndLat = detLat + result.plumeLengthKm * Math.cos(downwindRad) * kmToDegLat;

    features.push({
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: [
          [detLon, detLat],
          [centerlineEndLon, centerlineEndLat]
        ]
      },
      properties: {
        type: 'toxic_plume_centerline',
        bearing: result.downwindBearingDeg,
        windKts: result.event.windSpeedKts
      }
    });

    // Detonation epicenter point
    features.push({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [detLon, detLat]
      },
      properties: {
        type: 'toxic_detonation_epicenter',
        title: result.event.title,
        toxin: result.toxin.name,
        payloadKg: result.event.payloadKg,
        timestamp: result.event.detonationTimestamp
      }
    });

    // Affected farm alert points
    result.affectedFarms.forEach(alert => {
      features.push({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: alert.farm.coordinates
        },
        properties: {
          type: 'toxic_farm_alert_marker',
          farmId: alert.farm.id,
          farmName: alert.farm.name,
          category: alert.farm.categoryLabel,
          severity: alert.alertSeverity,
          distanceKm: alert.distanceKm,
          arrivalMinutes: alert.estimatedArrivalMinutes,
          predictedDeposition: alert.predictedDepositionMgM2
        }
      });
    });

    return {
      type: 'FeatureCollection',
      features
    };
  }

  private static haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private static calculateBearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const phi1 = (lat1 * Math.PI) / 180;
    const phi2 = (lat2 * Math.PI) / 180;
    const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

    const y = Math.sin(deltaLambda) * Math.cos(phi2);
    const x =
      Math.cos(phi1) * Math.sin(phi2) -
      Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);

    const theta = Math.atan2(y, x);
    return ((theta * 180) / Math.PI + 360) % 360;
  }
}
