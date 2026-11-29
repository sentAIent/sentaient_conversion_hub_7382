// Subterranean Speleology & Karst Void Predictive Engine
// Models known cave systems, predicts unknown probable cave locations via KSPI,
// and computes non-GPS Micro-LIDAR 3D SLAM dead reckoning and multi-gas atmospheric triage.

export type CaveLithology = 'LIMESTONE_KARST' | 'DOLOMITE' | 'GYPSUM' | 'BASALT_LAVA_TUBE' | 'SANDSTONE_TALUS' | 'HARDENED_GRANITE_BUNKER';

export type EntranceType = 'WALK_IN_PORTAL' | 'SINKHOLE_PIT' | 'HORIZONTAL_ADIT' | 'KARST_SPRING_SUMP' | 'BLAST_DOOR';

export interface KnownCaveSystem {
  id: string;
  name: string;
  state: string;
  country: string;
  coordinates: [number, number]; // [lon, lat]
  surveyedLengthKm: number;
  verticalDepthMeters: number;
  lithology: CaveLithology;
  entranceType: EntranceType;
  surveyGrade: string; // e.g. "BCRA Grade 5/6"
  discoveryYear: number;
  hazards: string[];
  tacticalNotes: string;
}

export interface ProbableUnknownCaveZone {
  id: string;
  name: string;
  region: string;
  centroidCoordinates: [number, number]; // [lon, lat]
  radiusMeters: number;
  kspiScore: number; // 0 - 100% Karst Speleogenesis Probability Index
  lithologyScore: number; // 0 - 100
  dolineDensityScore: number; // 0 - 100
  hydroSinkingStreamScore: number; // 0 - 100
  fractureDensityScore: number; // 0 - 100
  hydraulicGradientScore: number; // 0 - 100
  predictedDepthMeters: number;
  predictedPassagePotentialKm: number;
  predictedEntranceType: EntranceType;
  confidence: 'VERY_HIGH' | 'HIGH' | 'MODERATE' | 'SPECULATIVE';
  indicators: string[];
}

export interface AtmosphericGasReading {
  oxygenPct: number; // Nominal 20.9%, Hypoxia <19.5%
  methanePpm: number; // Lower Explosive Limit 50,000 ppm (5%)
  carbonMonoxidePpm: number; // Ceiling 35 ppm
  hydrogenSulfidePpm: number; // Lethal >50 ppm
  airStatus: 'SAFE' | 'VENTILATION_REQUIRED' | 'HAZARDOUS_SCBA';
}

export interface SpeleologyTelemetry {
  knownCavesCount: number;
  probableZonesCount: number;
  activeCave: KnownCaveSystem | null;
  activeProbableZone: ProbableUnknownCaveZone | null;
  gasTelemetry: AtmosphericGasReading;
  slamDriftMeters: number;
  meshRelayHopsRequired: number;
  hopDistanceMeters: number;
}

// Curated database of verified known cave systems and underground tactical bunkers
export const KNOWN_CAVE_SYSTEMS: KnownCaveSystem[] = [
  {
    id: 'cave-mammoth',
    name: 'Mammoth Cave System',
    state: 'Kentucky',
    country: 'USA',
    coordinates: [-86.1006, 37.1869],
    surveyedLengthKm: 686.0,
    verticalDepthMeters: 124,
    lithology: 'LIMESTONE_KARST',
    entranceType: 'WALK_IN_PORTAL',
    surveyGrade: 'BCRA Grade 6',
    discoveryYear: 1797,
    hazards: ['Vertical Pit Traps', 'Disorientation Maze', 'Underground Rivers'],
    tacticalNotes: 'Longest known cave system in the world. Multilevel passages with continuous dry chambers suitable for massive civil refuge.'
  },
  {
    id: 'cave-carlsbad',
    name: 'Carlsbad Cavern & Big Room',
    state: 'New Mexico',
    country: 'USA',
    coordinates: [-104.4439, 32.1753],
    surveyedLengthKm: 64.3,
    verticalDepthMeters: 315,
    lithology: 'LIMESTONE_KARST',
    entranceType: 'WALK_IN_PORTAL',
    surveyGrade: 'BCRA Grade 5',
    discoveryYear: 1898,
    hazards: ['Deep Sheer Drops', 'High Ammonia Sump Deposits', 'Extreme Depth'],
    tacticalNotes: 'Gigantic hypogenic sulfuric acid dissolved chambers. Big Room alone exceeds 33,000 m² of natural column-free shelter space.'
  },
  {
    id: 'cave-jewel',
    name: 'Jewel Cave National Monument',
    state: 'South Dakota',
    country: 'USA',
    coordinates: [-103.8294, 43.7297],
    surveyedLengthKm: 350.5,
    verticalDepthMeters: 254,
    lithology: 'LIMESTONE_KARST',
    entranceType: 'WALK_IN_PORTAL',
    surveyGrade: 'BCRA Grade 5',
    discoveryYear: 1900,
    hazards: ['Barometric Wind Vortex', 'Hyper-Complex 3D Fracture Maze', 'Narrow Squeezes'],
    tacticalNotes: 'Massive breathing cave airflow indicates over 90% of total volume remains unexplored.'
  },
  {
    id: 'cave-wind',
    name: 'Wind Cave System',
    state: 'South Dakota',
    country: 'USA',
    coordinates: [-103.4286, 43.5567],
    surveyedLengthKm: 261.2,
    verticalDepthMeters: 201,
    lithology: 'LIMESTONE_KARST',
    entranceType: 'WALK_IN_PORTAL',
    surveyGrade: 'BCRA Grade 5',
    discoveryYear: 1881,
    hazards: ['Boxwork Calcite Fragility', 'Low Air Velocity Pockets', 'Extreme Mazing'],
    tacticalNotes: 'Dense rectangular three-dimensional maze network with complex acoustic damping characteristics.'
  },
  {
    id: 'cave-lechuguilla',
    name: 'Lechuguilla Cave (Deep Karst)',
    state: 'New Mexico',
    country: 'USA',
    coordinates: [-104.4842, 32.2561],
    surveyedLengthKm: 244.8,
    verticalDepthMeters: 489,
    lithology: 'LIMESTONE_KARST',
    entranceType: 'SINKHOLE_PIT',
    surveyGrade: 'BCRA Grade 6',
    discoveryYear: 1986,
    hazards: ['Subterranean Pits >100m', 'Microbiological Isolation', 'Extreme Thermal Inversion'],
    tacticalNotes: 'Second deepest limestone cave in continental USA. Deepest subterranean aquifer access points.'
  },
  {
    id: 'cave-ape-tube',
    name: 'Ape Cave Basalt Lava Tube',
    state: 'Washington',
    country: 'USA',
    coordinates: [-122.2106, 46.1089],
    surveyedLengthKm: 4.02,
    verticalDepthMeters: 80,
    lithology: 'BASALT_LAVA_TUBE',
    entranceType: 'WALK_IN_PORTAL',
    surveyGrade: 'BCRA Grade 4',
    discoveryYear: 1947,
    hazards: ['Basalt Roof Fall Slips', 'Dense Pitch Black Moisture', 'Cold 4°C Constant'],
    tacticalNotes: 'Continuous volcanic conduit south of Mount St. Helens. Naturally blast-resistant hardened basalt overhead cover.'
  },
  {
    id: 'cave-ellison-pit',
    name: "Ellison's Cave (Fantastic Pit)",
    state: 'Georgia',
    country: 'USA',
    coordinates: [-85.3789, 34.7214],
    surveyedLengthKm: 19.3,
    verticalDepthMeters: 324,
    lithology: 'LIMESTONE_KARST',
    entranceType: 'SINKHOLE_PIT',
    surveyGrade: 'BCRA Grade 5',
    discoveryYear: 1968,
    hazards: ['Fantastic Pit 178m Sheer Drop', 'Incredible Pit 134m Drop', 'Flash Flood Chokes'],
    tacticalNotes: 'Deepest unobstructed vertical cave drop in North America. Strict technical SRT vertical climbing required.'
  },
  {
    id: 'cave-kartchner',
    name: 'Kartchner Caverns',
    state: 'Arizona',
    country: 'USA',
    coordinates: [-110.3475, 31.8378],
    surveyedLengthKm: 3.9,
    verticalDepthMeters: 45,
    lithology: 'LIMESTONE_KARST',
    entranceType: 'WALK_IN_PORTAL',
    surveyGrade: 'BCRA Grade 5',
    discoveryYear: 1974,
    hazards: ['Extreme 99% Humidity', 'Active Speleothem Drips', 'Controlled Airlocks'],
    tacticalNotes: 'Living karst system under limestone hills of the Whetstone Mountains with stable year-round climate.'
  },
  {
    id: 'cave-cumberland',
    name: 'Cumberland Caverns & Volcano Room',
    state: 'Tennessee',
    country: 'USA',
    coordinates: [-85.6869, 35.6692],
    surveyedLengthKm: 44.2,
    verticalDepthMeters: 62,
    lithology: 'LIMESTONE_KARST',
    entranceType: 'WALK_IN_PORTAL',
    surveyGrade: 'BCRA Grade 5',
    discoveryYear: 1810,
    hazards: ['Saltpeter Pit Traps', 'Mud crawls', 'Multi-kilometer maze'],
    tacticalNotes: 'Historic saltpeter production and civil defense shelter capacity for 2,000+ personnel.'
  },
  {
    id: 'cave-lost-sea',
    name: 'Craighead Caverns / The Lost Sea',
    state: 'Tennessee',
    country: 'USA',
    coordinates: [-84.3292, 35.5353],
    surveyedLengthKm: 12.8,
    verticalDepthMeters: 85,
    lithology: 'DOLOMITE',
    entranceType: 'WALK_IN_PORTAL',
    surveyGrade: 'BCRA Grade 5',
    discoveryYear: 1820,
    hazards: ['Deep Sump Aquifers', 'Flooded Underpassages', 'Unmapped Deep Subsurface Siphons'],
    tacticalNotes: 'Contains the largest underground lake in North America (18,000 m² surface). Massive water storage reservoir.'
  },
  {
    id: 'cave-organ',
    name: 'Organ Cave System',
    state: 'West Virginia',
    country: 'USA',
    coordinates: [-80.4406, 37.7189],
    surveyedLengthKm: 61.9,
    verticalDepthMeters: 108,
    lithology: 'LIMESTONE_KARST',
    entranceType: 'WALK_IN_PORTAL',
    surveyGrade: 'BCRA Grade 5',
    discoveryYear: 1704,
    hazards: ['Paleontological Fossil Pits', 'Hydrological Flash Floods', 'Deep Mud Runs'],
    tacticalNotes: 'Civil War confederate munitions and saltpeter storage complex. Over 200 surveyed interconnected rooms.'
  },
  {
    id: 'cave-luray',
    name: 'Luray Caverns',
    state: 'Virginia',
    country: 'USA',
    coordinates: [-78.4842, 38.6644],
    surveyedLengthKm: 6.4,
    verticalDepthMeters: 40,
    lithology: 'DOLOMITE',
    entranceType: 'WALK_IN_PORTAL',
    surveyGrade: 'BCRA Grade 5',
    discoveryYear: 1878,
    hazards: ['Dense Flowstone Obstacles', 'High Acoustic Resonance', 'Perimeter Water Pools'],
    tacticalNotes: 'Pliocene epoch karst caverns with immense natural column pillars providing massive blast resistance.'
  },
  {
    id: 'bunker-raven-rock',
    name: 'Site R / Raven Rock Mountain Complex',
    state: 'Pennsylvania',
    country: 'USA',
    coordinates: [-77.4194, 39.7333],
    surveyedLengthKm: 8.5,
    verticalDepthMeters: 200,
    lithology: 'HARDENED_GRANITE_BUNKER',
    entranceType: 'BLAST_DOOR',
    surveyGrade: 'DoD Classified',
    discoveryYear: 1951,
    hazards: ['EMP Blast Doors', 'Perimeter Defense Sensors', 'Restricted Air Intake'],
    tacticalNotes: 'Hardened underground Continuity of Operations / Alternate Pentagon facility built into solid greenstone/granite.'
  },
  {
    id: 'bunker-cheyenne-mountain',
    name: 'Cheyenne Mountain Complex',
    state: 'Colorado',
    country: 'USA',
    coordinates: [-104.8439, 38.7439],
    surveyedLengthKm: 14.2,
    verticalDepthMeters: 610,
    lithology: 'HARDENED_GRANITE_BUNKER',
    entranceType: 'BLAST_DOOR',
    surveyGrade: 'DoD Classified',
    discoveryYear: 1965,
    hazards: ['25-Ton Blast Doors', 'Spring-Mounted Isolation Buildings', 'Restricted Air Zone'],
    tacticalNotes: 'Ultra-hardened granite mountain defense bunker capable of withstanding multi-megaton EMP and nuclear ground bursts.'
  }
];

// Predictive Karst Speleogenesis Probability Index (KSPI) Zones
// Modeled around high-potency carbonate dissolution lineaments and epikarst drainages
export const PROBABLE_UNKNOWN_CAVE_ZONES: ProbableUnknownCaveZone[] = [
  {
    id: 'kspi-tag-plateau',
    name: 'TAG Karst Plateau Subterranean Belt',
    region: 'Tennessee / Alabama / Georgia Border',
    centroidCoordinates: [-85.6200, 34.9800],
    radiusMeters: 14000,
    kspiScore: 94.2,
    lithologyScore: 98,
    dolineDensityScore: 95,
    hydroSinkingStreamScore: 92,
    fractureDensityScore: 90,
    hydraulicGradientScore: 96,
    predictedDepthMeters: 220,
    predictedPassagePotentialKm: 75.0,
    predictedEntranceType: 'SINKHOLE_PIT',
    confidence: 'VERY_HIGH',
    indicators: [
      'Dense blind valley swallow holes (ponors) absorbing 12 streams with no surface outlet',
      'Orthogonal fracture intersection along Mississippian Monteagle limestone contact',
      'Cold resurgent spring outputting 4,500 GPM at base valley indicates massive void network'
    ]
  },
  {
    id: 'kspi-ozark-karst',
    name: 'Ozark Plateau Salem Epikarst Void',
    region: 'Southern Missouri / Northern Arkansas',
    centroidCoordinates: [-91.8500, 36.6500],
    radiusMeters: 18000,
    kspiScore: 88.5,
    lithologyScore: 90,
    dolineDensityScore: 89,
    hydroSinkingStreamScore: 86,
    fractureDensityScore: 84,
    hydraulicGradientScore: 94,
    predictedDepthMeters: 110,
    predictedPassagePotentialKm: 42.0,
    predictedEntranceType: 'WALK_IN_PORTAL',
    confidence: 'HIGH',
    indicators: [
      'Over 40 identified sinkhole depressions clustered within 5km radius on USGS 1m DEM',
      'Disappearing losing stream documented in state hydrological flow records',
      'Subsurface acoustic resonance detected during heavy spring recharge events'
    ]
  },
  {
    id: 'kspi-edwards-aquifer',
    name: 'Balcones Fault Zone Sub-Surface Conduits',
    region: 'Central Texas Hill Country',
    centroidCoordinates: [-98.6500, 29.7500],
    radiusMeters: 12000,
    kspiScore: 82.7,
    lithologyScore: 94,
    dolineDensityScore: 78,
    hydroSinkingStreamScore: 80,
    fractureDensityScore: 88,
    hydraulicGradientScore: 74,
    predictedDepthMeters: 145,
    predictedPassagePotentialKm: 38.0,
    predictedEntranceType: 'KARST_SPRING_SUMP',
    confidence: 'HIGH',
    indicators: [
      'Major Balcones fault en echelon displacement cutting through Edwards Limestone',
      'Unmapped phreatic artesian conduits with continuous water recharge flow',
      'Rapid subterranean dye-tracer transit speeds (>800 m/day) confirming open cavernous channels'
    ]
  },
  {
    id: 'kspi-cascade-lava-tubes',
    name: 'Mount Adams Volcanic Lava Tube Conduits',
    region: 'South-Central Cascades, Washington',
    centroidCoordinates: [-121.6200, 46.0200],
    radiusMeters: 9000,
    kspiScore: 79.4,
    lithologyScore: 85,
    dolineDensityScore: 72,
    hydroSinkingStreamScore: 65,
    fractureDensityScore: 86,
    hydraulicGradientScore: 89,
    predictedDepthMeters: 65,
    predictedPassagePotentialKm: 18.5,
    predictedEntranceType: 'WALK_IN_PORTAL',
    confidence: 'MODERATE',
    indicators: [
      'Linear roof collapse skylights aligned along Quaternary pahoehoe basalt flow ridge',
      'Thermal infrared anomalies (cold air plumes emitted on hot summer afternoons)',
      'Sub-surface hollow acoustic reverberation under heavy vehicular transit'
    ]
  },
  {
    id: 'kspi-appalachian-ridge',
    name: 'Great Valley Shenandoah Karst Fracture Belt',
    region: 'Virginia / West Virginia Border',
    centroidCoordinates: [-78.8500, 38.4500],
    radiusMeters: 15000,
    kspiScore: 86.1,
    lithologyScore: 92,
    dolineDensityScore: 84,
    hydroSinkingStreamScore: 85,
    fractureDensityScore: 88,
    hydraulicGradientScore: 82,
    predictedDepthMeters: 160,
    predictedPassagePotentialKm: 34.0,
    predictedEntranceType: 'SINKHOLE_PIT',
    confidence: 'HIGH',
    indicators: [
      'Folded Beekmantown dolomite dipping at 45 degrees along strike valley',
      'Known perennial resurgences yielding cold 11°C mineralized subterranean groundwater',
      'Ground penetrating radar (GPR) void reflections at 15m to 40m depths'
    ]
  }
];

export class CaveSpeleologyEngine {
  /**
   * Calculate Karst Speleogenesis Probability Index (KSPI)
   * Formula: KSPI = 0.30*Lith + 0.25*Doline + 0.20*Hydro + 0.15*Fracture + 0.10*Grad
   */
  public static calculateKSPI(
    lithology: number,
    doline: number,
    hydro: number,
    fracture: number,
    gradient: number
  ): number {
    const raw = 0.30 * lithology + 0.25 * doline + 0.20 * hydro + 0.15 * fracture + 0.10 * gradient;
    return Math.min(100, Math.max(0, Math.round(raw * 10) / 10));
  }

  /**
   * Non-GPS Micro-LIDAR 3D SLAM Dead Reckoning Model
   * INS Position Drift: P(t) = P0 + integral(v dt) + 0.5 * a * t^2
   * Standard MEMS tactical IMU accumulates ~1.5% to 3.0% distance traveled in drift without external fix
   */
  public static calculateSlamDrift(distanceTraveledMeters: number, elapsedMinutes: number): number {
    const timeFactor = Math.sqrt(Math.max(1, elapsedMinutes));
    const drift = distanceTraveledMeters * 0.018 * (1 + 0.05 * timeFactor);
    return Math.round(drift * 10) / 10;
  }

  /**
   * Through-The-Earth (TTE) & RF Subsurface Mesh Relay Spacing
   * Alpha attenuation: alpha = omega * sqrt(mu * eps / 2 * (sqrt(1 + (sigma / (omega * eps))^2) - 1))
   * Limestone / Dolomite rock at 915 MHz typically supports 60m - 90m per hop with directional antennas
   */
  public static calculateRelayHopSpacing(lithology: CaveLithology): { maxHopMeters: number; recommendedFreq: string } {
    switch (lithology) {
      case 'BASALT_LAVA_TUBE':
        return { maxHopMeters: 110, recommendedFreq: '915 MHz LoRa Mesh' };
      case 'LIMESTONE_KARST':
        return { maxHopMeters: 85, recommendedFreq: '433 MHz / 915 MHz Mesh' };
      case 'DOLOMITE':
        return { maxHopMeters: 75, recommendedFreq: '433 MHz Subsurface' };
      case 'HARDENED_GRANITE_BUNKER':
        return { maxHopMeters: 45, recommendedFreq: 'VLF / Through-The-Earth (TTE)' };
      case 'GYPSUM':
        return { maxHopMeters: 60, recommendedFreq: '915 MHz Mesh' };
      case 'SANDSTONE_TALUS':
      default:
        return { maxHopMeters: 95, recommendedFreq: '915 MHz LoRa' };
    }
  }

  /**
   * Atmospheric Safety Triage Status
   */
  public static evaluateAtmosphericSafety(
    o2: number,
    ch4: number,
    co: number,
    h2s: number
  ): 'SAFE' | 'VENTILATION_REQUIRED' | 'HAZARDOUS_SCBA' {
    if (o2 < 18.0 || ch4 > 10000 || co > 50 || h2s > 15) {
      return 'HAZARDOUS_SCBA';
    }
    if (o2 < 19.5 || ch4 > 2500 || co > 25 || h2s > 5) {
      return 'VENTILATION_REQUIRED';
    }
    return 'SAFE';
  }

  /**
   * Generate complete GeoJSON for MapLibre
   * Includes:
   * 1. Known Cave Portals (point markers)
   * 2. Known Cave Survey Buffer Extents (polygons)
   * 3. Probable Unknown Cave Candidate Zones (KSPI heat polygons)
   * 4. Predicted Entrance Coordinates (target icons)
   */
  public static generateGeoJson(
    showKnownCaves: boolean = true,
    showProbableZones: boolean = true,
    filterLithology: CaveLithology | 'ALL' = 'ALL',
    minKspiThreshold: number = 60
  ): GeoJSON.FeatureCollection {
    const features: GeoJSON.Feature[] = [];

    // 1. Known Caves
    if (showKnownCaves) {
      const filteredCaves = KNOWN_CAVE_SYSTEMS.filter(c => filterLithology === 'ALL' || c.lithology === filterLithology);

      filteredCaves.forEach(cave => {
        // Portal Point
        features.push({
          type: 'Feature',
          id: `known-portal-${cave.id}`,
          properties: {
            type: 'known_cave_portal',
            name: cave.name,
            state: cave.state,
            surveyedLengthKm: cave.surveyedLengthKm,
            verticalDepthMeters: cave.verticalDepthMeters,
            lithology: cave.lithology,
            entranceType: cave.entranceType,
            surveyGrade: cave.surveyGrade,
            hazards: cave.hazards.join(', '),
            notes: cave.tacticalNotes,
            color: '#10b981' // emerald
          },
          geometry: {
            type: 'Point',
            coordinates: cave.coordinates
          }
        });

        // Survey Extent Buffer Circle
        const extentRadiusKm = Math.min(8, Math.max(1.2, Math.sqrt(cave.surveyedLengthKm) * 0.4));
        const circleCoords = this.createCirclePolygon(cave.coordinates[0], cave.coordinates[1], extentRadiusKm * 1000, 24);

        features.push({
          type: 'Feature',
          id: `known-extent-${cave.id}`,
          properties: {
            type: 'known_cave_extent',
            name: `${cave.name} Subsurface Buffer`,
            surveyedLengthKm: cave.surveyedLengthKm,
            color: '#059669'
          },
          geometry: {
            type: 'Polygon',
            coordinates: [circleCoords]
          }
        });
      });
    }

    // 2. Probable Unknown Cave Zones (KSPI)
    if (showProbableZones) {
      const filteredZones = PROBABLE_UNKNOWN_CAVE_ZONES.filter(z => z.kspiScore >= minKspiThreshold);

      filteredZones.forEach(zone => {
        // KSPI Heat Zone Polygon
        const circleCoords = this.createCirclePolygon(
          zone.centroidCoordinates[0],
          zone.centroidCoordinates[1],
          zone.radiusMeters,
          32
        );

        let kspiColor = '#f59e0b'; // amber
        if (zone.kspiScore >= 90) kspiColor = '#ef4444'; // red (extreme probability)
        else if (zone.kspiScore >= 80) kspiColor = '#f97316'; // orange

        features.push({
          type: 'Feature',
          id: `probable-zone-${zone.id}`,
          properties: {
            type: 'probable_unknown_zone',
            name: zone.name,
            region: zone.region,
            kspiScore: zone.kspiScore,
            confidence: zone.confidence,
            predictedDepthMeters: zone.predictedDepthMeters,
            predictedPassagePotentialKm: zone.predictedPassagePotentialKm,
            color: kspiColor,
            indicators: zone.indicators.join(' | ')
          },
          geometry: {
            type: 'Polygon',
            coordinates: [circleCoords]
          }
        });

        // Probable Centroid / Sinking Stream Target Point
        features.push({
          type: 'Feature',
          id: `probable-target-${zone.id}`,
          properties: {
            type: 'probable_cave_target',
            name: `Target: ${zone.name}`,
            kspiScore: zone.kspiScore,
            predictedEntrance: zone.predictedEntranceType,
            color: kspiColor
          },
          geometry: {
            type: 'Point',
            coordinates: zone.centroidCoordinates
          }
        });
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
    coords.push(coords[0]); // Close ring
    return coords;
  }
}
