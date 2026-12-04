// disasters/militaryPetrochemicalDisasters.ts
// SPHINX Tactical OS - Military Munitions, Petrochemical Corridors & Marine Oil Spills

import { DetonationEvent, SiteHazardProfile } from '../toxicDetonationEngine';

export const IAAAP_SITE_HAZARD_PROFILE: SiteHazardProfile = {
  facilityName: 'Iowa Army Ammunition Plant (IAAAP)',
  superfundNplStatus: 'Active Superfund NPL Site (Listed 1990) / DoD DERP',
  epaId: 'IA7213820445',
  historicalOperationsPeriod: '1941 - Present (DoD Munitions & AEC Nuclear Assembly)',
  totalAcreage: 19011,
  primaryMission: 'Heavy artillery munitions manufacturing, missile warhead loading, primary explosive detonation testing, and Atomic Energy Commission (AEC) Line 1 nuclear weapons assembly.',
  knownContaminatedOperableUnits: [
    'OU-1: Soils & Inert Disposal Area (Burn cages, demolition pits)',
    'OU-2: Line 1 AEC Plant / Nuclear Weapons Assembly Facility',
    'OU-3: Off-Site Groundwater Contamination & Brush Creek Watershed',
    'OU-4: Firing Site FS-12 Depleted Uranium (DU) Penetrator Testing Ground',
    'OU-5: Military Munitions Response Program (MMRP) Active Demolition Grounds'
  ],
  coContaminants: [
    {
      toxinId: 'LEAD_AZIDE_PARTICULATE',
      name: 'Lead Azide / Elemental Lead (Pb / PbO)',
      casNumber: '13424-46-9',
      historicalBaselineSoil: '650 - 2,400 mg/kg in Demolition Area soil',
      historicalBaselineWater: '45 ug/L in shallow alluvium',
      superfundOperableUnit: 'OU-1 & OU-5 (Demolition Pit & Burn Cages)',
      mobilizationMechanism: 'Controlled detonation blast pulverized 68 drums; fine lead oxide (PbO) microaerosol lofted into thermal column.',
      estimatedMobilizedKg: 4300,
      plumeSpreadRadiusKm: 65,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Central nervous system, renal tubular epithelium, hematopoietic heme synthesis',
      epaActionThreshold: '400 mg/kg soil / 0.010 mg/L water'
    },
    {
      toxinId: 'DEPLETED_URANIUM',
      name: 'Depleted Uranium Aerosol (DU / U-238)',
      casNumber: '7440-61-1',
      historicalBaselineSoil: '142 mg/kg at Firing Site FS-12 crater rim',
      historicalBaselineWater: '18 ug/L in Brush Creek upper aquifer',
      superfundOperableUnit: 'OU-4 (Firing Site FS-12 & Line 1)',
      mobilizationMechanism: 'Blast shockwave ground-scour entrained legacy ceramic UO2/U3O8 penetrator fragments from historical firing pad into downwind plume.',
      estimatedMobilizedKg: 85,
      plumeSpreadRadiusKm: 28,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Proximal renal tubules (chemical nephrotoxicity), deep pulmonary alveoli, bone matrix',
      epaActionThreshold: '35 mg/kg soil / 0.030 mg/L water'
    },
    {
      toxinId: 'BARIUM_NITRATE',
      name: 'Barium Nitrate Pyrotechnic Salts (Ba(NO3)2)',
      casNumber: '10022-31-8',
      historicalBaselineSoil: '320 mg/kg in burn cages and tracer line disposal',
      historicalBaselineWater: '2,400 ug/L in unconfined outwash aquifer',
      superfundOperableUnit: 'OU-1 & OU-3 (Tracer Munitions Facility & Creek Outfall)',
      mobilizationMechanism: 'Thermal blast combustion of ordnance primer residues lofted fine barium aerosol; rapid surface water dissolution.',
      estimatedMobilizedKg: 640,
      plumeSpreadRadiusKm: 42,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Cardiovascular myocardium (hypokalemia, fatal ventricular arrhythmias), neuromuscular junctions',
      epaActionThreshold: '1500 mg/kg soil / 0.70 mg/L water'
    },
    {
      toxinId: 'RDX_HMX_ENERGETICS',
      name: 'RDX & HMX High Explosive Residues (Cyclonite / Octogen)',
      casNumber: '121-82-4',
      historicalBaselineSoil: '180 mg/kg in Line 2 and Line 3 washwater ditches',
      historicalBaselineWater: '310 ug/L in shallow off-post monitoring wells',
      superfundOperableUnit: 'OU-1 & OU-3 (Melt-Pour Loading Facilities)',
      mobilizationMechanism: 'Blast overpressure fragmented unburned secondary explosives into microparticulates adhering to soil.',
      estimatedMobilizedKg: 280,
      plumeSpreadRadiusKm: 25,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Central nervous system (violent epileptiform convulsions in livestock), liver parenchymal necrosis',
      epaActionThreshold: '5.8 mg/kg soil / 0.002 mg/L water'
    }
  ]
};

export const KUWAIT_OIL_FIRES_SITE_PROFILE: SiteHazardProfile = {
  facilityName: 'Greater Burgan & Al-Ahmadi Oilfields',
  superfundNplStatus: 'UN Compensation Commission War-Zone Environmental Catastrophe',
  epaId: 'UN-KWT-BURGAN-91',
  historicalOperationsPeriod: '1938 - Present (Operation Desert Storm Wellhead Sabotage)',
  totalAcreage: 1800000,
  primaryMission: 'Crude petroleum extraction and refining complex containing 605 burning wellheads.',
  knownContaminatedOperableUnits: [
    'Burgan Oil Field 605 Wellhead Fire Corridors',
    '300+ Artificial Oil Lakes (Over 20 million barrels pooled on desert sand)',
    'Persian Gulf Coastal Marine Tar and Asphalt Deposits'
  ],
  coContaminants: [
    {
      toxinId: 'CRUDE_OIL_BTEX_PAH',
      name: 'Petroleum Soot & Polycyclic Aromatic Hydrocarbons',
      casNumber: '8002-05-9',
      historicalBaselineSoil: 'Up to 150,000 mg/kg in oil lake sediment',
      historicalBaselineWater: '85 mg/L in coastal lagoons',
      superfundOperableUnit: 'OU-1 (Wellhead Plume Footprint)',
      mobilizationMechanism: 'Thermal convective updrafts lofted 5,000 tons of soot per day up to 22,000 feet, causing black rain across 5 nations.',
      estimatedMobilizedKg: 150000000,
      plumeSpreadRadiusKm: 800,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Pulmonary alveoli, Cardiovascular system, Marine coral ecosystems',
      epaActionThreshold: '100 mg/kg soil / 0.010 mg/L water'
    },
    {
      toxinId: 'SULFUR_DIOXIDE_SMOG',
      name: 'Sulfur Dioxide Combustion Gas (SO2)',
      casNumber: '7446-09-5',
      historicalBaselineSoil: '50 mg/kg',
      historicalBaselineWater: '0.1 mg/L',
      superfundOperableUnit: 'OU-2 (Atmospheric Plume)',
      mobilizationMechanism: 'Combustion of sour high-sulfur crude emitted 24,000 metric tons of SO2 daily.',
      estimatedMobilizedKg: 45000000,
      plumeSpreadRadiusKm: 600,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Upper airway mucous membranes, Bronchial spasm',
      epaActionThreshold: '500 mg/kg soil / 1.0 mg/L water'
    }
  ]
};

export const CAMP_LEJEUNE_SITE_PROFILE: SiteHazardProfile = {
  facilityName: 'Marine Corps Base Camp Lejeune',
  superfundNplStatus: 'EPA Superfund NPL Site (Listed 1989) / Camp Lejeune Justice Act 2022',
  epaId: 'NC6170022580',
  historicalOperationsPeriod: '1941 - Present (Base Water Treatment Plants Contaminated 1953-1987)',
  totalAcreage: 156000,
  primaryMission: 'US Marine Corps amphibious training base with extensive motor pools and maintenance facilities.',
  knownContaminatedOperableUnits: [
    'OU-1: Hadnot Point Fuel Farm and Industrial Maintenance Area (Well HP-602)',
    'OU-2: Tarawa Terrace ABC One-Hour Cleaners Plume (Well TT-26)',
    'OU-5: Holcomb Boulevard Water System Interconnection'
  ],
  coContaminants: [
    {
      toxinId: 'TRICHLOROETHYLENE_TCE',
      name: 'Trichloroethylene (TCE)',
      casNumber: '79-01-6',
      historicalBaselineSoil: '140 mg/kg in Hadnot Point soil',
      historicalBaselineWater: '1,400 ug/L in drinking water (280x EPA standard)',
      superfundOperableUnit: 'OU-1 (Hadnot Point Wellfield)',
      mobilizationMechanism: 'Discharge of degreasing solvents into unlined dumps and leaking underground storage tanks.',
      estimatedMobilizedKg: 45000,
      plumeSpreadRadiusKm: 12,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Kidneys (renal cell carcinoma), Liver, Immune system, Cardiac birth defects',
      epaActionThreshold: '0.90 mg/kg soil / 0.005 mg/L water'
    },
    {
      toxinId: 'VINYL_CHLORIDE',
      name: 'Vinyl Chloride Degradation Product',
      casNumber: '75-01-4',
      historicalBaselineSoil: '25 mg/kg',
      historicalBaselineWater: '85 ug/L in base drinking tap lines',
      superfundOperableUnit: 'OU-1 (Degraded Aquifer Core)',
      mobilizationMechanism: 'Anaerobic reductive dechlorination of TCE and PCE within Castle Hayne aquifer.',
      estimatedMobilizedKg: 6200,
      plumeSpreadRadiusKm: 10,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Liver (hepatic angiosarcoma), Central nervous system',
      epaActionThreshold: '0.06 mg/kg soil / 0.002 mg/L water'
    }
  ]
};

export const DEEPWATER_HORIZON_SITE_PROFILE: SiteHazardProfile = {
  facilityName: 'Macondo Prospect (Mississippi Canyon Block 252)',
  superfundNplStatus: 'National Contingency Plan Spills of National Significance (SONS)',
  epaId: 'EPA-GOM-BP-2010',
  historicalOperationsPeriod: '2010 (Ultra-deepwater exploration well blowout and rig sinking)',
  totalAcreage: 4350000,
  primaryMission: 'Offshore oil and gas exploratory drilling in 5,000 feet of water.',
  knownContaminatedOperableUnits: [
    'Macondo Wellhead Benthic Seabed Outflow (1,500m depth)',
    'Surface Offshore Slick & Corexit Dispersant Application Footprint',
    'Barataria Bay and Chandeleur Islands Coastal Wetland Marshes'
  ],
  coContaminants: [
    {
      toxinId: 'CRUDE_OIL_BTEX_PAH',
      name: 'Light Sweet Crude Oil & Corexit 9500 Complex',
      casNumber: '8002-05-9',
      historicalBaselineSoil: '0.1 mg/kg in baseline marsh peat',
      historicalBaselineWater: '0.001 mg/L / up to 500 ug/L in deep plume',
      superfundOperableUnit: 'OU-1 (Benthic Plume & Surface Slick)',
      mobilizationMechanism: 'Uncontrolled well blowout discharged 4.9 million barrels of crude oil over 87 days; 1.84M gallons dispersants applied.',
      estimatedMobilizedKg: 780000000,
      plumeSpreadRadiusKm: 350,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Marine mammals (adrenal cortical hypoplasia), finfish larvae, coastal wetland grasses',
      epaActionThreshold: '100 mg/kg soil / 0.010 mg/L water'
    }
  ]
};

export const TEXAS_CITY_SITE_PROFILE: SiteHazardProfile = {
  facilityName: 'Port of Texas City Pier O & Monsanto Chemical',
  superfundNplStatus: 'Deadliest Industrial Accident in US History (April 16, 1947)',
  epaId: 'HIST-TX-TEXASCITY-47',
  historicalOperationsPeriod: '1940 - 1947 (Port terminal and styrene synthetic rubber manufacturing)',
  totalAcreage: 450,
  primaryMission: 'Deepwater maritime shipping terminal and wartime synthetic styrene chemical complex.',
  knownContaminatedOperableUnits: [
    'Slip 1 Cargo Pier (SS Grandcamp and SS High Flyer blasts)',
    'Monsanto Styrene Monomer Chemical Plant (Chain reaction explosion)',
    'Humble Oil and Stone Oil Refining Storage Tank Farms'
  ],
  coContaminants: [
    {
      toxinId: 'AMMONIUM_NITRATE_BLAST',
      name: 'Ammonium Nitrate Blast & Nitrogen Oxides',
      casNumber: '6484-52-2',
      historicalBaselineSoil: '10 mg/kg',
      historicalBaselineWater: '1.0 mg/L',
      superfundOperableUnit: 'OU-1 (SS Grandcamp Hold)',
      mobilizationMechanism: 'Cargo fire detonated 2,200 metric tons of ammonium nitrate; 15-foot storm surge wave inundated coastline.',
      estimatedMobilizedKg: 2080000,
      plumeSpreadRadiusKm: 20,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Blast overpressure barotrauma, acute pulmonary acid gas inhalation',
      epaActionThreshold: '2000 mg/kg soil / 10.0 mg/L water'
    },
    {
      toxinId: 'BENZENE',
      name: 'Styrene & Benzene Feedstock Vapors',
      casNumber: '71-43-2',
      historicalBaselineSoil: '220 mg/kg in harbor fill',
      historicalBaselineWater: '150 ug/L',
      superfundOperableUnit: 'OU-2 (Monsanto Complex)',
      mobilizationMechanism: 'Direct blast destruction of pressurized styrene storage spheres, releasing volatile aromatic fire cloud.',
      estimatedMobilizedKg: 350000,
      plumeSpreadRadiusKm: 10,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Central nervous system, Hematopoietic marrow',
      epaActionThreshold: '1.2 mg/kg soil / 0.005 mg/L water'
    }
  ]
};

export const EAST_PALESTINE_SITE_HAZARD_PROFILE: SiteHazardProfile = {
  facilityName: 'Norfolk Southern Milepost 49 Derailment Site',
  superfundNplStatus: 'EPA CERCLA Removal Action / Region 5 Emergency Response',
  epaId: 'OHD980568992',
  historicalOperationsPeriod: '2023 - Present (Active Rail Corridor & Soil Remediation)',
  totalAcreage: 120,
  primaryMission: 'East-west rail freight corridor transporting Class 2.1 flammable gases and petrochemical monomers.',
  knownContaminatedOperableUnits: [
    'Derailment Centerline & Trench Burn Pit',
    'Sulphur Run & Leslie Run Creek Watersheds',
    'Alluvial Groundwater Infiltration Zone'
  ],
  coContaminants: [
    {
      toxinId: 'VINYL_CHLORIDE',
      name: 'Vinyl Chloride Monomer (VCM)',
      casNumber: '75-01-4',
      historicalBaselineSoil: '0.005 mg/kg background',
      historicalBaselineWater: '0.5 ug/L in baseline municipal wells',
      superfundOperableUnit: 'OU-1 (Burn Trench Pit)',
      mobilizationMechanism: 'Manual breach and vent-and-burn of 5 pressurized tank cars released 115,000 gallons into open-air burn trenches.',
      estimatedMobilizedKg: 450000,
      plumeSpreadRadiusKm: 32,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Liver (hepatic angiosarcoma), central nervous system depression',
      epaActionThreshold: '0.06 mg/kg soil / 0.002 mg/L water'
    },
    {
      toxinId: 'DIOXIN_TCDD',
      name: 'Combustion Byproduct Dioxins & Furans (PCDD/PCDF)',
      casNumber: '1746-01-6',
      historicalBaselineSoil: '0.000002 mg/kg',
      historicalBaselineWater: '0.00000001 mg/L',
      superfundOperableUnit: 'OU-1 & Downwind Agricultural Zone',
      mobilizationMechanism: 'Incomplete open-air chlorinated hydrocarbon combustion generated high-molecular-weight chlorinated dioxins.',
      estimatedMobilizedKg: 1.8,
      plumeSpreadRadiusKm: 25,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Immune system, hepatic parenchymal cells, dairy bioaccumulation',
      epaActionThreshold: '0.00005 mg/kg soil / 0.00000003 mg/L water'
    }
  ]
};

export const GULF_REFINERY_SITE_HAZARD_PROFILE: SiteHazardProfile = {
  facilityName: 'Sabine Neches Petrochemical Complex',
  superfundNplStatus: 'EPA Major Industrial Marine Corridor / Clean Water Act Response',
  epaId: 'TXD000821092',
  historicalOperationsPeriod: '1902 - Present (Refining, Olefins, Aromatic Extraction)',
  totalAcreage: 4800,
  primaryMission: 'Petroleum refining (600,000 bpd), catalytic reforming, benzene/toluene extraction, and chemical maritime transport.',
  knownContaminatedOperableUnits: [
    'Terminal Tank Farm 400 (Storage tanks & unlined containment dykes)',
    'Wastewater Effluent Outfall & Sabine-Neches Waterway',
    'Coastal Estuary Saltmarsh & Shallow Alluvial Wellfield'
  ],
  coContaminants: [
    {
      toxinId: 'BENZENE',
      name: 'Benzene Liquid & Flashed Vapor',
      casNumber: '71-43-2',
      historicalBaselineSoil: '45 mg/kg in tank farm soils',
      historicalBaselineWater: '120 ug/L in perimeter ditches',
      superfundOperableUnit: 'OU-Tank-Farm-400',
      mobilizationMechanism: 'Storm surge inundation lifted unanchored floating-roof storage tanks; sheared piping discharged 850,000 gallons into floodwaters.',
      estimatedMobilizedKg: 28000,
      plumeSpreadRadiusKm: 18,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Bone marrow stem cells, central nervous system, respiratory tract',
      epaActionThreshold: '1.2 mg/kg soil / 0.005 mg/L water'
    }
  ]
};

export const MILITARY_PETROCHEM_EVENTS: DetonationEvent[] = [
  {
    id: 'evt-iowa-aap-lead-azide-2026',
    title: 'Controlled Open Detonation of Lead Stockpile (68 Drums)',
    locationName: 'Middletown, Des Moines County, Iowa, USA',
    countryOrState: 'Iowa, USA',
    coordinates: [-91.2655, 40.8035],
    detonationTimestamp: '2026-11-20T14:15:00-06:00',
    toxinId: 'LEAD_AZIDE_PARTICULATE',
    payloadKg: 4300,
    windSpeedKts: 12,
    windDirectionDeg: 315,
    stabilityClass: 'D',
    sourceContext: 'Emergency demolition pit disposal of deteriorated lead azide initiating drums, generating an aerosolized lead oxide thermal puff and mobilizing legacy Superfund co-contaminants.',
    verifiedAgency: 'US Army JMC / Iowa DNR Emergency Response',
    isRealEvent: true,
    scenarioCategory: 'MILITARY_DETONATION',
    siteHazardProfile: IAAAP_SITE_HAZARD_PROFILE,
    monitoringStations: [
      {
        id: 'stn-ia-01',
        code: 'STN-DEMO-BERM',
        name: 'Demolition Ground Zero Crater Station',
        locationDescription: 'Direct rim of Demolition Area 1.',
        coordinates: [-91.2640, 40.8040],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-ia-01',
        epoch: 'T_PLUS_1H',
        epochLabel: 'T+1h (Peak Plume)',
        timestamp: '2026-11-20T15:15:00-06:00',
        stationId: 'stn-ia-01',
        stationCode: 'STN-DEMO-BERM',
        toxinId: 'LEAD_AZIDE_PARTICULATE',
        toxinName: 'Lead Oxide Aerosol',
        sampleMedium: 'AIR_PM2_5',
        sampleMediumLabel: 'Blast Plume Air Filter',
        measuredValue: 14.8,
        unit: 'ug/m³',
        baselineValue: 0.05,
        regulatoryLimit: 0.15,
        exceedanceRatio: 98.7,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'EPA Method IO-3.5 (ICP-MS)',
        labAgency: 'US Army Public Health Center (APHC)',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-kuwait-oil-fires-1991',
    title: 'Kuwait Oil Wellfield Explosions & Atmospheric Black Rain',
    locationName: 'Al-Ahmadi / Greater Burgan Oilfield, Kuwait',
    countryOrState: 'Kuwait',
    coordinates: [48.0670, 29.0830],
    detonationTimestamp: '1991-02-28T06:00:00Z',
    toxinId: 'CRUDE_OIL_BTEX_PAH',
    payloadKg: 150000000,
    windSpeedKts: 16,
    windDirectionDeg: 330,
    stabilityClass: 'C',
    sourceContext: 'Retreating military forces detonated dynamite charges on 605 oil wellheads, producing massive smoke columns that reduced solar radiation by 85% across the Gulf.',
    verifiedAgency: 'UNEP / Kuwait Environmental Protection Authority (KEPA)',
    isRealEvent: true,
    scenarioCategory: 'MILITARY_DETONATION',
    siteHazardProfile: KUWAIT_OIL_FIRES_SITE_PROFILE,
    monitoringStations: [
      {
        id: 'stn-kwt-01',
        code: 'STN-BURGAN-CORE',
        name: 'Burgan Sector Wellhead Array',
        locationDescription: 'Epicenter of high-pressure burning wellheads.',
        coordinates: [48.0550, 29.0750],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-kwt-01',
        epoch: 'T_PLUS_24H',
        epochLabel: 'T+24h (Smoke Inundation)',
        timestamp: '1991-03-01T06:00:00Z',
        stationId: 'stn-kwt-01',
        stationCode: 'STN-BURGAN-CORE',
        toxinId: 'CRUDE_OIL_BTEX_PAH',
        toxinName: 'Petroleum Hydrocarbons & Soot',
        sampleMedium: 'AIR_PM2_5',
        sampleMediumLabel: 'Dense Hydrocarbon Soot Cloud',
        measuredValue: 12500.0,
        unit: 'ug/m³',
        baselineValue: 35.0,
        regulatoryLimit: 35.0,
        exceedanceRatio: 357.0,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'EPA Method TO-13A (PUF / GC-MS)',
        labAgency: 'US Interagency Air Quality Assessment Team',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-camp-lejeune-1982',
    title: 'Camp Lejeune Base Drinking Water Wellfield Contamination',
    locationName: 'Jacksonville, Onslow County, North Carolina, USA',
    countryOrState: 'North Carolina, USA',
    coordinates: [-77.3485, 34.6930],
    detonationTimestamp: '1982-08-10T09:00:00Z',
    toxinId: 'TRICHLOROETHYLENE_TCE',
    payloadKg: 45000,
    windSpeedKts: 5,
    windDirectionDeg: 190,
    stabilityClass: 'D',
    sourceContext: 'Massive chlorinated solvent plumes in Hadnot Point and Tarawa Terrace wellfields exposed over 1 million Marines and dependents to toxic VOCs.',
    verifiedAgency: 'ATSDR / US Navy Bureau of Medicine and Surgery (BUMED)',
    isRealEvent: true,
    scenarioCategory: 'MILITARY_DETONATION',
    siteHazardProfile: CAMP_LEJEUNE_SITE_PROFILE,
    monitoringStations: [
      {
        id: 'stn-cl-01',
        code: 'STN-HP-602',
        name: 'Hadnot Point Well HP-602 Array',
        locationDescription: 'Primary contaminated drinking water production well.',
        coordinates: [-77.3450, 34.6980],
        stationType: 'MUNICIPAL_WELL'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-cl-01',
        epoch: 'T_PLUS_24H',
        epochLabel: 'T+24h (Wellfield Sampling)',
        timestamp: '1982-08-11T10:00:00Z',
        stationId: 'stn-cl-01',
        stationCode: 'STN-HP-602',
        toxinId: 'TRICHLOROETHYLENE_TCE',
        toxinName: 'Trichloroethylene (TCE)',
        sampleMedium: 'GROUNDWATER_AQUIFER',
        sampleMediumLabel: 'Municipal Base Tap Line',
        measuredValue: 1400.0,
        unit: 'ug/L',
        baselineValue: 0.1,
        regulatoryLimit: 5.0,
        exceedanceRatio: 280.0,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'EPA Method 624 (Purge-and-Trap GC-MS)',
        labAgency: 'US Army Environmental Hygiene Agency (AEHA)',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-deepwater-horizon-2010',
    title: 'Deepwater Horizon Macondo Well Blowout & Dispersant Slick',
    locationName: 'Mississippi Canyon Block 252, Gulf of Mexico',
    countryOrState: 'Gulf of Mexico, USA',
    coordinates: [-88.3659, 28.7366],
    detonationTimestamp: '2010-04-20T21:45:00Z',
    toxinId: 'CRUDE_OIL_BTEX_PAH',
    payloadKg: 780000000,
    windSpeedKts: 14,
    windDirectionDeg: 160,
    stabilityClass: 'C',
    sourceContext: 'Catastrophic blowout of ultra-deepwater exploration well, causing explosion, sinking of rig, and 87-day discharge of 4.9 million barrels of crude oil.',
    verifiedAgency: 'NOAA / US Coast Guard National Incident Command',
    isRealEvent: true,
    scenarioCategory: 'MARITIME_OIL_SPILL',
    siteHazardProfile: DEEPWATER_HORIZON_SITE_PROFILE,
    monitoringStations: [
      {
        id: 'stn-dwh-01',
        code: 'STN-MACONDO-BUOY',
        name: 'Macondo Wellhead Acoustic Sonar Array',
        locationDescription: 'Subsea acoustic telemetry buoy above seafloor wellhead.',
        coordinates: [-88.3650, 28.7370],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-dwh-01',
        epoch: 'T_PLUS_24H',
        epochLabel: 'T+24h (Deep Sea Plume)',
        timestamp: '2010-04-21T22:00:00Z',
        stationId: 'stn-dwh-01',
        stationCode: 'STN-MACONDO-BUOY',
        toxinId: 'CRUDE_OIL_BTEX_PAH',
        toxinName: 'Crude Oil Hydrocarbons',
        sampleMedium: 'SURFACE_WATER',
        sampleMediumLabel: 'Deep Gulf Water Column (1,100m)',
        measuredValue: 480.0,
        unit: 'ug/L',
        baselineValue: 0.5,
        regulatoryLimit: 10.0,
        exceedanceRatio: 48.0,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'UV Fluorescence & GC-MS',
        labAgency: 'NOAA Ocean Chemistry and Ecosystems Division',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-texas-city-1947',
    title: 'Texas City Grandcamp Detonation & Chemical Chain Explosion',
    locationName: 'Texas City Port, Galveston County, Texas, USA',
    countryOrState: 'Texas, USA',
    coordinates: [-94.8985, 29.3750],
    detonationTimestamp: '1947-04-16T09:12:00Z',
    toxinId: 'AMMONIUM_NITRATE_BLAST',
    payloadKg: 2080000,
    windSpeedKts: 10,
    windDirectionDeg: 140,
    stabilityClass: 'C',
    sourceContext: 'Detonation of 2,200 metric tons of ammonium nitrate aboard French ship SS Grandcamp triggered blast wave and secondary detonation of Monsanto chemical plant.',
    verifiedAgency: 'US Coast Guard / National Board of Fire Underwriters',
    isRealEvent: true,
    scenarioCategory: 'MARITIME_OIL_SPILL',
    siteHazardProfile: TEXAS_CITY_SITE_PROFILE,
    monitoringStations: [
      {
        id: 'stn-tc-01',
        code: 'STN-SLIP-1-DOCK',
        name: 'Slip 1 Cargo Pier Observation Post',
        locationDescription: 'Direct epicenter of Grandcamp ship berth.',
        coordinates: [-94.8980, 29.3760],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-tc-01',
        epoch: 'T_PLUS_1H',
        epochLabel: 'T+1h (Blast Wave Smoke)',
        timestamp: '1947-04-16T10:15:00Z',
        stationId: 'stn-tc-01',
        stationCode: 'STN-SLIP-1-DOCK',
        toxinId: 'AMMONIUM_NITRATE_BLAST',
        toxinName: 'Nitrogen Dioxide Cloud',
        sampleMedium: 'AIR_PM2_5',
        sampleMediumLabel: 'Dense Orange Acid Smoke',
        measuredValue: 2400.0,
        unit: 'ug/m³',
        baselineValue: 15.0,
        regulatoryLimit: 200.0,
        exceedanceRatio: 12.0,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'Colorimetric Chemical Detector Tube',
        labAgency: 'Texas Department of Health Emergency Unit',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-east-palestine-derailment-2023',
    title: 'Freight Train Derailment & Vinyl Chloride Vent/Burn',
    locationName: 'East Palestine, Columbiana County, Ohio, USA',
    countryOrState: 'Ohio, USA',
    coordinates: [-80.5228, 40.8364],
    detonationTimestamp: '2023-02-06T16:30:00-05:00',
    toxinId: 'VINYL_CHLORIDE',
    payloadKg: 450000,
    windSpeedKts: 10,
    windDirectionDeg: 270,
    stabilityClass: 'D',
    sourceContext: 'Controlled release and open-pit combustion of 5 pressurized rail cars of vinyl chloride monomer, generating dense phosgene and dioxin clouds.',
    verifiedAgency: 'EPA Region 5 / NTSB Final Report',
    isRealEvent: true,
    scenarioCategory: 'INDUSTRIAL_CHEMICAL',
    siteHazardProfile: EAST_PALESTINE_SITE_HAZARD_PROFILE,
    monitoringStations: [
      {
        id: 'stn-ep-01',
        code: 'STN-DERAIL-CENTER',
        name: 'Rail Centerline Burn Trench Array',
        locationDescription: 'Track 1 derailment trench.',
        coordinates: [-80.5220, 40.8360],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-ep-01',
        epoch: 'T_PLUS_1H',
        epochLabel: 'T+1h (Vent & Burn Peak)',
        timestamp: '2023-02-06T17:30:00-05:00',
        stationId: 'stn-ep-01',
        stationCode: 'STN-DERAIL-CENTER',
        toxinId: 'VINYL_CHLORIDE',
        toxinName: 'Vinyl Chloride Monomer',
        sampleMedium: 'AIR_PM2_5',
        sampleMediumLabel: 'Thermal Column Air Monitor',
        measuredValue: 3800.0,
        unit: 'ug/m³',
        baselineValue: 0.2,
        regulatoryLimit: 1200.0,
        exceedanceRatio: 3.16,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'EPA Method TO-15 (Summa Canister / GC-MS)',
        labAgency: 'EPA Trace Atmospheric Gas Analyzer (TAGA) Mobile Unit',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-gulf-petrochem-surge-2026',
    title: 'Category 5 Hurricane Storm Surge Industrial Chemical Release',
    locationName: 'Port Arthur / Beaumont, Jefferson County, Texas, USA',
    countryOrState: 'Texas, USA',
    coordinates: [-93.9399, 29.8850],
    detonationTimestamp: '2026-09-14T02:00:00-05:00',
    toxinId: 'BENZENE',
    payloadKg: 28000,
    windSpeedKts: 45,
    windDirectionDeg: 160,
    stabilityClass: 'D',
    sourceContext: 'Severe storm surge inundation breached refinery containment bunds, releasing volatile aromatics, hexavalent chromium passivators, and sour crude into residential floodwaters.',
    verifiedAgency: 'Texas Commission on Environmental Quality (TCEQ) / EPA Region 6',
    isRealEvent: false,
    scenarioCategory: 'INDUSTRIAL_CHEMICAL',
    siteHazardProfile: GULF_REFINERY_SITE_HAZARD_PROFILE,
    monitoringStations: [
      {
        id: 'stn-gulf-01',
        code: 'STN-REFINERY-DOCK',
        name: 'Sabine River Canal Inundation Station',
        locationDescription: 'Industrial canal water and air monitor.',
        coordinates: [-93.9350, 29.8880],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-gulf-01',
        epoch: 'T_PLUS_1H',
        epochLabel: 'T+1h (Surge Inundation)',
        timestamp: '2026-09-14T03:00:00-05:00',
        stationId: 'stn-gulf-01',
        stationCode: 'STN-REFINERY-DOCK',
        toxinId: 'BENZENE',
        toxinName: 'Benzene Vapor',
        sampleMedium: 'AIR_PM2_5',
        sampleMediumLabel: 'Floodwaters Headspace Vapor',
        measuredValue: 420.0,
        unit: 'ug/m³',
        baselineValue: 1.5,
        regulatoryLimit: 170.0,
        exceedanceRatio: 2.47,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'EPA Method TO-15 (GC-MS)',
        labAgency: 'TCEQ Region 10 Mobile Emergency Response',
        qaValidated: true
      }
    ]
  }
];
