// disasters/nuclearDisasters.ts
// SPHINX Tactical OS - High-Consequence Nuclear & Radiological Catastrophes

import { DetonationEvent, SiteHazardProfile } from '../toxicDetonationEngine';

export const CHERNOBYL_SITE_PROFILE: SiteHazardProfile = {
  facilityName: 'Chernobyl Nuclear Power Plant Unit 4 (V.I. Lenin Station)',
  superfundNplStatus: 'IAEA Level 7 Major Accident / 30-km Chernobyl Exclusion Zone (ChEZ)',
  epaId: 'IAEA-UKR-CHRN-04',
  historicalOperationsPeriod: '1970 - 1986 (Active RBMK-1000 Core Detonation / Sarcophagus Containment)',
  totalAcreage: 642400,
  primaryMission: 'Soviet dual-purpose electric power generation and weapons-grade plutonium production (RBMK design).',
  knownContaminatedOperableUnits: [
    'Unit 4 Reactor Sarcophagus & New Safe Confinement (Corium fuel mass)',
    'Red Forest (Prypiat Pine Stand) High-Dose Radionuclide Trenching Grounds',
    'Pripyat Urban & Municipal Infrastructure Zone',
    'Cooling Pond Sediment & Pripyat River Floodplain',
    'Buryakovka Radioactive Waste Storage Site'
  ],
  coContaminants: [
    {
      toxinId: 'RADIOACTIVE_CESIUM_137',
      name: 'Cesium-137 Aerosol & Particulate (Cs-137)',
      casNumber: '10045-97-3',
      historicalBaselineSoil: '0.002 mg/kg pre-event / 1,480 kBq/m2 post-event',
      historicalBaselineWater: '0.05 Bq/L',
      superfundOperableUnit: 'ChEZ-OU1 (Core Fallout Footprint)',
      mobilizationMechanism: 'Core explosion and 10-day graphite fire lofted 85 PBq of Cs-137 into high troposphere.',
      estimatedMobilizedKg: 28,
      plumeSpreadRadiusKm: 1200,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Whole-body soft tissue, skeletal muscle, cardiac tissue (radiocesium cardiotoxicity)',
      epaActionThreshold: '0.0001 mg/kg soil / 0.00001 mg/L water'
    },
    {
      toxinId: 'PLUTONIUM_239',
      name: 'Plutonium-239 & Transuranics (Pu-239 / Pu-240 / Am-241)',
      casNumber: '15117-48-3',
      historicalBaselineSoil: '0.0000001 mg/kg background',
      historicalBaselineWater: '0.00000001 mg/L',
      superfundOperableUnit: 'ChEZ-OU2 (Red Forest & Proximal 10km Zone)',
      mobilizationMechanism: 'Mechanical fragmentation and aerosolization of irradiated uranium dioxide fuel pellets.',
      estimatedMobilizedKg: 125,
      plumeSpreadRadiusKm: 30,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Pulmonary alveoli, endosteal bone surfaces, liver parenchyma',
      epaActionThreshold: '0.000002 mg/kg soil / 0.0000001 mg/L water'
    },
    {
      toxinId: 'DEPLETED_URANIUM',
      name: 'Uranium Fuel Matrix (U-235 / U-238 Fuel Aerosol)',
      casNumber: '7440-61-1',
      historicalBaselineSoil: '2.5 mg/kg background',
      historicalBaselineWater: '0.001 mg/L',
      superfundOperableUnit: 'ChEZ-OU3 (Core Ruins)',
      mobilizationMechanism: 'Thermal disintegration of 190 metric tons of enriched UO2 ceramic fuel.',
      estimatedMobilizedKg: 6500,
      plumeSpreadRadiusKm: 60,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Renal proximal tubules, bronchial epithelium',
      epaActionThreshold: '35 mg/kg soil / 0.030 mg/L water'
    }
  ]
};

export const FUKUSHIMA_SITE_PROFILE: SiteHazardProfile = {
  facilityName: 'Fukushima Daiichi Nuclear Power Station (TEPCO Units 1-4)',
  superfundNplStatus: 'IAEA Level 7 Major Accident / METI Japan Nuclear Evacuation Zone',
  epaId: 'IAEA-JPN-FKSM-01',
  historicalOperationsPeriod: '1971 - 2011 (BWR-3/4 Units Melted Post-Tsunami Station Blackout)',
  totalAcreage: 86480,
  primaryMission: 'Commercial boiling water nuclear reactor power generation (4.7 GW capacity).',
  knownContaminatedOperableUnits: [
    'Units 1-3 Reactor Containment Drywells & Corium Debris',
    'Unit 4 Spent Fuel Pool Building Structure',
    'Contaminated ALPS Water Storage Tank Farms (1.3M cubic meters)',
    'Pacific Ocean Coastal Harbor & Abukuma Mountain Range Forest Soils'
  ],
  coContaminants: [
    {
      toxinId: 'RADIOACTIVE_CESIUM_137',
      name: 'Radiocesium Isotopes (Cs-134 / Cs-137)',
      casNumber: '10045-97-3',
      historicalBaselineSoil: '0.001 mg/kg',
      historicalBaselineWater: '0.01 Bq/L',
      superfundOperableUnit: 'OU-1 (Northwest Fallout Corridor - Namie/Iitate)',
      mobilizationMechanism: 'Hydrogen overpressure containment venting and Reactor Buildings 1, 3, and 4 explosions.',
      estimatedMobilizedKg: 18,
      plumeSpreadRadiusKm: 80,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Systemic muscle distribution, food-chain bioaccumulation in wild boar, mushrooms, and coastal fish',
      epaActionThreshold: '0.0001 mg/kg soil / 0.00001 mg/L water'
    }
  ]
};

export const ROCKY_FLATS_SITE_PROFILE: SiteHazardProfile = {
  facilityName: 'Rocky Flats Nuclear Weapons Plant',
  superfundNplStatus: 'EPA Superfund NPL Site (Listed 1989) / DOE Legacy Management',
  epaId: 'CO7890010526',
  historicalOperationsPeriod: '1952 - 1992 (DoE Weapons-Grade Plutonium Pit Manufacturing & Chemical Processing)',
  totalAcreage: 6240,
  primaryMission: 'Precision manufacturing of plutonium-239 fission triggers ("pits") for the US thermonuclear arsenal.',
  knownContaminatedOperableUnits: [
    'OU-1: 881 Hillside (High-density solvent and radionuclide plume)',
    'OU-2: 903 Pad & Mound Area (5,000 leaking drums of Pu-contaminated lathe oil)',
    'OU-3: Off-Site Reservoirs (Standley Lake & Great Western Reservoir)',
    'OU-4: Solar Evaporation Ponds (Nitrate and uranium liquid waste)',
    'OU-5: Woman Creek & Walnut Creek Priority Watersheds'
  ],
  coContaminants: [
    {
      toxinId: 'PLUTONIUM_239',
      name: 'Weapons-Grade Plutonium Oxide (Pu-239 / Am-241)',
      casNumber: '15117-48-3',
      historicalBaselineSoil: '0.04 pCi/g background / up to 2,000 pCi/g at 903 Pad',
      historicalBaselineWater: '0.00001 ug/L',
      superfundOperableUnit: 'OU-2 (903 Pad Barrel Storage Field)',
      mobilizationMechanism: 'Glovebox fires and outdoor barrel storage corroded, allowing windstorms to aerosolize submicron PuO2.',
      estimatedMobilizedKg: 250,
      plumeSpreadRadiusKm: 32,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Deep pulmonary lymphatics, endosteal bone surfaces, hepatic parenchyma',
      epaActionThreshold: '0.000002 mg/kg soil / 0.0000001 mg/L water'
    },
    {
      toxinId: 'TRICHLOROETHYLENE_TCE',
      name: 'Trichloroethylene Degreasing Solvent (TCE)',
      casNumber: '79-01-6',
      historicalBaselineSoil: '120 mg/kg in 881 Hillside vadose zone',
      historicalBaselineWater: '4,500 ug/L in shallow alluvial aquifer',
      superfundOperableUnit: 'OU-1 (Building 881 Hillside)',
      mobilizationMechanism: 'Unlined floor drain discharge and solvent dumping creating continuous migrating groundwater plume.',
      estimatedMobilizedKg: 18000,
      plumeSpreadRadiusKm: 8,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Kidneys, Liver, Cardiac fetal development',
      epaActionThreshold: '0.90 mg/kg soil / 0.005 mg/L water'
    }
  ]
};

export const THREE_MILE_ISLAND_SITE_PROFILE: SiteHazardProfile = {
  facilityName: 'Three Mile Island Nuclear Generating Station Unit 2 (TMI-2)',
  superfundNplStatus: 'NRC Major Accident Status / Long-Term Decommissioning Custody',
  epaId: 'NRC-US-TMI-02',
  historicalOperationsPeriod: '1974 - 1979 (Active PWR Generation / Meltdown March 28, 1979)',
  totalAcreage: 440,
  primaryMission: 'Commercial pressurized water reactor (PWR) electric power generation.',
  knownContaminatedOperableUnits: [
    'Unit 2 Reactor Containment Building & Damaged Reactor Pressure Vessel',
    'Auxiliary Building Radioiodine and Noble Gas Filter Train',
    'Industrial Wastewater Settling Basins & Susquehanna Outfall'
  ],
  coContaminants: [
    {
      toxinId: 'RADIOACTIVE_CESIUM_137',
      name: 'Radioiodine & Fission Gases (I-131 / Xe-133 / Kr-85)',
      casNumber: '10045-97-3',
      historicalBaselineSoil: '0.0005 mg/kg',
      historicalBaselineWater: '0.001 Bq/L',
      superfundOperableUnit: 'OU-1 (Auxiliary Building Vent Stack Plume)',
      mobilizationMechanism: 'Pilot-operated relief valve stuck open; loss of coolant triggered core dry-out and radioactive noble gas venting.',
      estimatedMobilizedKg: 150,
      plumeSpreadRadiusKm: 35,
      severity: 'HIGH_ELEVATION',
      primaryTargetOrgans: 'Thyroid follicular cells (via I-131 milk pathway), whole-body immersion gamma dose',
      epaActionThreshold: '0.0001 mg/kg soil / 0.00001 mg/L water'
    }
  ]
};

export const HANFORD_SITE_HAZARD_PROFILE: SiteHazardProfile = {
  facilityName: 'Hanford Nuclear Reservation (DoE Richland Operations)',
  superfundNplStatus: 'Active Superfund NPL Site (Listed 1989) / Tri-Party Remediation Agreement',
  epaId: 'WA1890090078',
  historicalOperationsPeriod: '1943 - Present (Manhattan Project Plutonium Production & PUREX Separation)',
  totalAcreage: 375040,
  primaryMission: 'Plutonium-239 production for the Trinity test and Fat Man bomb; 9 production reactors and PUREX chemical processing generating 56 million gallons of high-level radioactive waste.',
  knownContaminatedOperableUnits: [
    '200-East Area Tank Farms (A, AX, B, BX, BY, C single-shell tanks)',
    '200-West Area Tank Farms (S, SX, T, TX, TY, U single-shell tanks)',
    '100-Area Reactor Corridors (B, D, F, H, DR, C, KW, KE, N Reactors)',
    '300-Area Fuel Fabrication Complex & Groundwater Outfall',
    'Columbia River Shoreline Vadose Zone'
  ],
  coContaminants: [
    {
      toxinId: 'RADIOACTIVE_CESIUM_137',
      name: 'High-Level Waste Supernate (Cs-137 / Sr-90)',
      casNumber: '10045-97-3',
      historicalBaselineSoil: '180,000 pCi/g in 200-Area tank farm cribs',
      historicalBaselineWater: '12,000 pCi/L in deep vadose groundwater',
      superfundOperableUnit: 'OU-200-East (C-Farm Waste Tanks)',
      mobilizationMechanism: 'Underground single-shell tank shell breach, thermal boiling, and deep vadose migration.',
      estimatedMobilizedKg: 3200,
      plumeSpreadRadiusKm: 18,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Bone marrow, skeletal bone matrix, hepatic parenchymal cells',
      epaActionThreshold: '0.0001 mg/kg soil / 0.00001 mg/L water'
    },
    {
      toxinId: 'CHROMIUM_HEXAVALENT',
      name: 'Hexavalent Chromium Reactor Water Additive (Cr(VI))',
      casNumber: '18540-29-9',
      historicalBaselineSoil: '450 mg/kg near 100-D reactor retention basins',
      historicalBaselineWater: '850 ug/L entering Columbia River hyporheic zone',
      superfundOperableUnit: 'OU-100-D (Reactor Cooling Water Ponds)',
      mobilizationMechanism: 'Cooling water corrosion inhibitor discharge migrated into alluvial aquifer.',
      estimatedMobilizedKg: 14000,
      plumeSpreadRadiusKm: 12,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Respiratory bronchial epithelium, aquatic salmon spawning redds',
      epaActionThreshold: '0.30 mg/kg soil / 0.010 mg/L water'
    }
  ]
};

export const NUCLEAR_DISASTER_EVENTS: DetonationEvent[] = [
  {
    id: 'evt-chernobyl-meltdown-1986',
    title: 'Chernobyl Nuclear Power Plant Unit 4 Core Explosion',
    locationName: 'Pripyat, Kyiv Oblast, Ukraine (USSR)',
    countryOrState: 'Ukraine',
    coordinates: [30.0931, 51.3892],
    detonationTimestamp: '1986-04-26T01:23:40Z',
    toxinId: 'RADIOACTIVE_CESIUM_137',
    payloadKg: 12000,
    windSpeedKts: 14,
    windDirectionDeg: 135,
    stabilityClass: 'D',
    sourceContext: 'Thermal explosion and core graphite fire in RBMK-1000 reactor dispersing 5,200 PBq of radionuclides across Europe.',
    verifiedAgency: 'IAEA / State Emergency Service of Ukraine',
    isRealEvent: true,
    scenarioCategory: 'RADIOLOGICAL_NUCLEAR',
    siteHazardProfile: CHERNOBYL_SITE_PROFILE,
    monitoringStations: [
      {
        id: 'stn-chn-01',
        code: 'STN-RED-FOREST',
        name: 'Red Forest Exclusion Zone Array',
        locationDescription: 'Direct downwind western plume transect station.',
        coordinates: [30.0540, 51.3820],
        stationType: 'GROUND_ZERO_BERM'
      },
      {
        id: 'stn-chn-02',
        code: 'STN-PRIPYAT-CITY',
        name: 'Pripyat City Center Station',
        locationDescription: 'Urban ambient air and gamma telemetry post.',
        coordinates: [30.0556, 51.4045],
        stationType: 'PERIMETER_DOWNWIND'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-chn-01',
        epoch: 'T_PLUS_24H',
        epochLabel: 'T+24h (Plume Transit)',
        timestamp: '1986-04-27T01:30:00Z',
        stationId: 'stn-chn-01',
        stationCode: 'STN-RED-FOREST',
        toxinId: 'RADIOACTIVE_CESIUM_137',
        toxinName: 'Cesium-137 (Cs-137)',
        sampleMedium: 'AIR_PM2_5',
        sampleMediumLabel: 'Suspended Radioactive Aerosol',
        measuredValue: 12500.0,
        unit: 'ug/m³',
        baselineValue: 0.0001,
        regulatoryLimit: 0.001,
        exceedanceRatio: 12500000.0,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'Gamma Spectrometry (HPGe Coaxial Detector)',
        labAgency: 'IAEA Rapid Radiation Monitoring Network',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-fukushima-daiichi-2011',
    title: 'Fukushima Daiichi Multi-Reactor Hydrogen Detonations & Meltdown',
    locationName: 'Okuma, Futaba District, Fukushima, Japan',
    countryOrState: 'Japan',
    coordinates: [141.0325, 37.4214],
    detonationTimestamp: '2011-03-12T15:36:00Z',
    toxinId: 'RADIOACTIVE_CESIUM_137',
    payloadKg: 8500,
    windSpeedKts: 18,
    windDirectionDeg: 120,
    stabilityClass: 'C',
    sourceContext: 'Great East Japan Earthquake and tsunami caused total station blackout, fuel meltdowns, and hydrogen explosions in Units 1, 3, and 4.',
    verifiedAgency: 'TEPCO / Nuclear Regulation Authority (NRA Japan)',
    isRealEvent: true,
    scenarioCategory: 'RADIOLOGICAL_NUCLEAR',
    siteHazardProfile: FUKUSHIMA_SITE_PROFILE,
    monitoringStations: [
      {
        id: 'stn-fuk-01',
        code: 'STN-FUK-GATE-NORTH',
        name: 'Main Boundary North Observation Post',
        locationDescription: 'Perimeter fence gamma and air particulate monitor.',
        coordinates: [141.0280, 37.4320],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-fuk-01',
        epoch: 'T_PLUS_24H',
        epochLabel: 'T+24h (Post-Unit 1 Explosion)',
        timestamp: '2011-03-13T16:00:00Z',
        stationId: 'stn-fuk-01',
        stationCode: 'STN-FUK-GATE-NORTH',
        toxinId: 'RADIOACTIVE_CESIUM_137',
        toxinName: 'Cesium-137 (Cs-137)',
        sampleMedium: 'AIR_PM2_5',
        sampleMediumLabel: 'Air Filter Aerosol Assay',
        measuredValue: 340.0,
        unit: 'ug/m³',
        baselineValue: 0.0001,
        regulatoryLimit: 0.001,
        exceedanceRatio: 340000.0,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'Gamma-Ray Spectrometry with High-Purity Germanium',
        labAgency: 'Japan Atomic Energy Agency (JAEA)',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-rocky-flats-fire-1969',
    title: 'Rocky Flats Nuclear Weapons Complex Glovebox Fire & Drum Leak',
    locationName: 'Golden / Jefferson County, Colorado, USA',
    countryOrState: 'Colorado, USA',
    coordinates: [-105.2005, 39.8895],
    detonationTimestamp: '1969-05-11T14:30:00Z',
    toxinId: 'PLUTONIUM_239',
    payloadKg: 250,
    windSpeedKts: 22,
    windDirectionDeg: 285,
    stabilityClass: 'C',
    sourceContext: 'Massive plutonium metal glovebox fire in Building 776/777 breached roof filters, coupled with 5,000 leaking cutting oil drums on 903 Pad.',
    verifiedAgency: 'EPA Region 8 / Colorado Department of Public Health (CDPHE)',
    isRealEvent: true,
    scenarioCategory: 'RADIOLOGICAL_NUCLEAR',
    siteHazardProfile: ROCKY_FLATS_SITE_PROFILE,
    monitoringStations: [
      {
        id: 'stn-rf-01',
        code: 'STN-903-PAD',
        name: '903 Pad East Rim Air Array',
        locationDescription: 'Primary plutonium contaminated drum field perimeter.',
        coordinates: [-105.1880, 39.8850],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-rf-01',
        epoch: 'T_PLUS_24H',
        epochLabel: 'T+24h (Fire Fallout Peak)',
        timestamp: '1969-05-12T15:00:00Z',
        stationId: 'stn-rf-01',
        stationCode: 'STN-903-PAD',
        toxinId: 'PLUTONIUM_239',
        toxinName: 'Plutonium-239 (Pu-239)',
        sampleMedium: 'TOPSOIL',
        sampleMediumLabel: 'Surface Soil (0-5cm)',
        measuredValue: 1450.0,
        unit: 'mg/kg',
        baselineValue: 0.0000001,
        regulatoryLimit: 0.000002,
        exceedanceRatio: 725000000.0,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'Alpha Spectrometry (DOE HASL-300 Method Pu-02)',
        labAgency: 'US Atomic Energy Commission Health and Safety Lab',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-three-mile-island-1979',
    title: 'Three Mile Island Unit 2 Meltdown & Noble Gas Venting',
    locationName: 'Dauphin County, Pennsylvania, USA',
    countryOrState: 'Pennsylvania, USA',
    coordinates: [-76.7250, 40.1531],
    detonationTimestamp: '1979-03-28T04:00:00Z',
    toxinId: 'RADIOACTIVE_CESIUM_137',
    payloadKg: 150,
    windSpeedKts: 9,
    windDirectionDeg: 150,
    stabilityClass: 'E',
    sourceContext: 'Loss of coolant through stuck open relief valve caused severe core degradation and controlled venting of radioactive gases into the Susquehanna River valley.',
    verifiedAgency: 'US Nuclear Regulatory Commission (NRC)',
    isRealEvent: true,
    scenarioCategory: 'RADIOLOGICAL_NUCLEAR',
    siteHazardProfile: THREE_MILE_ISLAND_SITE_PROFILE,
    monitoringStations: [
      {
        id: 'stn-tmi-01',
        code: 'STN-TMI-NORTH-GATE',
        name: 'TMI Island North Gate Array',
        locationDescription: 'Primary observation station facing Unit 2 cooling towers.',
        coordinates: [-76.7230, 40.1580],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-tmi-01',
        epoch: 'T_PLUS_24H',
        epochLabel: 'T+24h (Noble Gas Vent)',
        timestamp: '1979-03-29T06:00:00Z',
        stationId: 'stn-tmi-01',
        stationCode: 'STN-TMI-NORTH-GATE',
        toxinId: 'RADIOACTIVE_CESIUM_137',
        toxinName: 'Radioactive Fission Gases',
        sampleMedium: 'AIR_PM2_5',
        sampleMediumLabel: 'Suspended Noble Gas Plume',
        measuredValue: 12.0,
        unit: 'ug/m³',
        baselineValue: 0.0001,
        regulatoryLimit: 0.001,
        exceedanceRatio: 12000.0,
        status: 'EXCEEDS_ACTION',
        analyticalMethod: 'NRC Mobile Gamma Spectrometry & Thermoluminescent Dosimetry',
        labAgency: 'US Nuclear Regulatory Commission Incident Response',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-hanford-tank-leak-2026',
    title: 'Hanford Nuclear Reservation High-Level Waste Tank Breach',
    locationName: 'Benton County, Washington, USA',
    countryOrState: 'Washington, USA',
    coordinates: [-119.5500, 46.5500],
    detonationTimestamp: '2026-06-12T03:30:00-07:00',
    toxinId: 'RADIOACTIVE_CESIUM_137',
    payloadKg: 3200,
    windSpeedKts: 11,
    windDirectionDeg: 240,
    stabilityClass: 'D',
    sourceContext: 'Structural breach of single-shell high-level radioactive waste storage tank in the 200-East Area, mobilizing Cs-137 supernate and hexavalent chromium toward the Columbia River corridor.',
    verifiedAgency: 'US Department of Energy (DOE) / Washington Dept of Ecology',
    isRealEvent: false,
    scenarioCategory: 'RADIOLOGICAL_NUCLEAR',
    siteHazardProfile: HANFORD_SITE_HAZARD_PROFILE,
    monitoringStations: [
      {
        id: 'stn-han-01',
        code: 'STN-HAN-200-EAST',
        name: '200-East Tank Farm Perimeter Station',
        locationDescription: 'Perimeter fence deep vadose extraction monitoring array.',
        coordinates: [-119.5350, 46.5520],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-han-01',
        epoch: 'T_PLUS_1H',
        epochLabel: 'T+1h (Venting Alarm)',
        timestamp: '2026-06-12T04:30:00-07:00',
        stationId: 'stn-han-01',
        stationCode: 'STN-HAN-200-EAST',
        toxinId: 'RADIOACTIVE_CESIUM_137',
        toxinName: 'Cesium-137 (Cs-137)',
        sampleMedium: 'AIR_PM2_5',
        sampleMediumLabel: 'Tank Farm Exhaust Air Filter',
        measuredValue: 12.5,
        unit: 'ug/m³',
        baselineValue: 0.0001,
        regulatoryLimit: 0.001,
        exceedanceRatio: 12500.0,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'Gamma Spectrometry (HPGe Detector)',
        labAgency: 'Pacific Northwest National Laboratory (PNNL)',
        qaValidated: true
      }
    ]
  }
];
