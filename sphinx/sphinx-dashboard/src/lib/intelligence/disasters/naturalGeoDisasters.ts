// disasters/naturalGeoDisasters.ts
// SPHINX Tactical OS - Catastrophic Natural Geo-Hazards, Volcanism & Limnic Eruptions

import { DetonationEvent, SiteHazardProfile } from '../toxicDetonationEngine';

export const MT_ST_HELENS_SITE_PROFILE: SiteHazardProfile = {
  facilityName: 'Mount St. Helens Volcano Stratovolcano Complex',
  superfundNplStatus: 'USGS Volcanic Disaster / Presidential Major Disaster Declaration',
  epaId: 'USGS-WA-STHELENS-80',
  historicalOperationsPeriod: 'Geological Active Volcano / Explosive Eruption May 18, 1980',
  totalAcreage: 110000,
  primaryMission: 'Cascade Volcanic Arc subduction stratovolcano.',
  knownContaminatedOperableUnits: [
    'North Flank Debris Avalanche & Blast Crater (0.67 cubic miles rock displaced)',
    'Toutle River Valley Mudflow & Lahar Sediment Choke',
    'Inland Pacific Northwest Agricultural Ash Fallout Footprint (540M tons ash)'
  ],
  coContaminants: [
    {
      toxinId: 'VOLCANIC_SILICA_ASH',
      name: 'Respirable Crystalline Silica & Volcanic Tephra',
      casNumber: '14464-46-1',
      historicalBaselineSoil: '200 mg/kg background',
      historicalBaselineWater: '1.0 mg/L turbidity',
      superfundOperableUnit: 'OU-1 (Pyroclastic Surge Footprint)',
      mobilizationMechanism: 'Lateral hydrothermal blast and Plinian eruption column pulverized 540 million tons of dacite rock into microfine silica glass.',
      estimatedMobilizedKg: 540000000000,
      plumeSpreadRadiusKm: 1500,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Pulmonary alveoli (acute silicosis), Cattle dentition (dental abrasion), Livestock fluorosis',
      epaActionThreshold: '10000 mg/kg soil / 5.0 mg/L water'
    },
    {
      toxinId: 'SULFUR_DIOXIDE_SMOG',
      name: 'Volcanic Sulfur Dioxide & Hydrogen Sulfide (SO2 / H2S)',
      casNumber: '7446-09-5',
      historicalBaselineSoil: '50 mg/kg',
      historicalBaselineWater: '0.05 mg/L',
      superfundOperableUnit: 'OU-2 (Stratospheric Plume)',
      mobilizationMechanism: 'Degassing of magma chamber injected 1.5 million metric tons of SO2 into the upper troposphere and stratosphere.',
      estimatedMobilizedKg: 1500000000,
      plumeSpreadRadiusKm: 2500,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Respiratory tract mucous membranes, acid rain pasture damage',
      epaActionThreshold: '500 mg/kg soil / 1.0 mg/L water'
    }
  ]
};

export const LAKE_NYOS_SITE_PROFILE: SiteHazardProfile = {
  facilityName: 'Lake Nyos Volcanic Maar Crater Lake',
  superfundNplStatus: 'Deadliest Limnic Eruption in Recorded History (August 21, 1986)',
  epaId: 'UN-CMR-NYOS-86',
  historicalOperationsPeriod: 'Quaternary Volcanic Field / Controlled Degassing Array Active',
  totalAcreage: 390,
  primaryMission: 'Hydrothermally active volcanic crater lake holding 300 million cubic meters of gas-saturated bottom water.',
  knownContaminatedOperableUnits: [
    'Deep Monimolimnion Lake Reservoir (Saturated CO2 bed at 200m depth)',
    'Nyos Valley Low-Elevation Inundation Corridor (25 km suffocating gas flood)',
    'Cha and Subum Villages Agricultural Valleys'
  ],
  coContaminants: [
    {
      toxinId: 'CARBON_DIOXIDE_LIMNIC',
      name: 'Super-Saturated Carbon Dioxide Gas Blanket (CO2)',
      casNumber: '124-38-9',
      historicalBaselineSoil: '400 ppm atmospheric background',
      historicalBaselineWater: '15 mg/L dissolved',
      superfundOperableUnit: 'OU-1 (Valley Gas Flood)',
      mobilizationMechanism: 'Sudden limnic overturn released 1.2 million tons of dissolved cold CO2 gas, forming a 50m thick gas blanket traveling at 50 km/h.',
      estimatedMobilizedKg: 1200000000,
      plumeSpreadRadiusKm: 25,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Central nervous system (sudden hypercapnic unconsciousness), cellular respiration, total livestock asphyxiation',
      epaActionThreshold: '100000 mg/kg soil / 1000.0 mg/L water'
    }
  ]
};

export const LONDON_SMOG_SITE_PROFILE: SiteHazardProfile = {
  facilityName: 'Greater London Metropolitan Basin',
  superfundNplStatus: 'Deadliest Air Pollution Episode / Catalyst for UK Clean Air Act 1956',
  epaId: 'HIST-UK-SMOG-1952',
  historicalOperationsPeriod: 'December 5-9, 1952 (Dense Industrial Coal Combustion & Anticyclonic Inversion)',
  totalAcreage: 380000,
  primaryMission: 'Industrial manufacturing, coal-fired power stations (Battersea, Bankside), and domestic coal heating.',
  knownContaminatedOperableUnits: [
    'Thames River Basin Low-Level Thermal Inversion Zone',
    'Smithfield Livestock Market (Prizewinning cattle suffocated on-site)',
    'Central London Urban Smog Sector'
  ],
  coContaminants: [
    {
      toxinId: 'SULFUR_DIOXIDE_SMOG',
      name: 'Sulfur Dioxide & Sulfuric Acid Droplets (SO2 / H2SO4)',
      casNumber: '7446-09-5',
      historicalBaselineSoil: '100 mg/kg',
      historicalBaselineWater: '1.0 mg/L',
      superfundOperableUnit: 'OU-1 (Inversion Smog Layer)',
      mobilizationMechanism: '1,000 tons of smoke particles and 2,000 tons of SO2 trapped beneath an impenetrable anticyclonic temperature inversion ceiling.',
      estimatedMobilizedKg: 10000000,
      plumeSpreadRadiusKm: 45,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Respiratory tracheobronchial tree, Cardiopulmonary failure, Ocular conjunctiva',
      epaActionThreshold: '500 mg/kg soil / 1.0 mg/L water'
    }
  ]
};

export const CENTRALIA_MINE_FIRE_SITE_PROFILE: SiteHazardProfile = {
  facilityName: 'Centralia Underground Anthracite Mine Seam Fire',
  superfundNplStatus: 'Continuous Subterranean Mine Disaster / Entire Borough Relocated',
  epaId: 'PAD980691885',
  historicalOperationsPeriod: '1962 - Present (Subterranean Anthracite Seam Combustion)',
  totalAcreage: 1500,
  primaryMission: 'Anthracite coal mining complex interconnected by abandoned underground workings.',
  knownContaminatedOperableUnits: [
    'Buck Mountain Anthracite Coal Seam Combustion Front',
    'Town Surface Fissures and Subsidence Sinkholes along Route 61',
    'Contaminated Subsurface Aquifers of Shamokin Creek Watershed'
  ],
  coContaminants: [
    {
      toxinId: 'SULFUR_DIOXIDE_SMOG',
      name: 'Subterranean Combustion Gases (CO / SO2 / Benzene)',
      casNumber: '7446-09-5',
      historicalBaselineSoil: '80 mg/kg',
      historicalBaselineWater: '5.0 mg/L sulfate',
      superfundOperableUnit: 'OU-1 (Underground Fire Bed)',
      mobilizationMechanism: 'Landfill fire ignited exposed coal outcrop; fire spread across 400 acres of underground coal veins, venting gases through ground cracks.',
      estimatedMobilizedKg: 50000,
      plumeSpreadRadiusKm: 6,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Central nervous system (carbon monoxide binding), respiratory bronchioles',
      epaActionThreshold: '500 mg/kg soil / 1.0 mg/L water'
    }
  ]
};

export const WILDFIRE_MINE_TAILINGS_SITE_HAZARD_PROFILE: SiteHazardProfile = {
  facilityName: 'Empire Mine State Historic Park & Mine Tailings Complex',
  superfundNplStatus: 'California EPA Priority Tailings Site / CERCLA Removal Action',
  epaId: 'CAD980498762',
  historicalOperationsPeriod: '1850 - 1956 (Hardrock Gold Mining & Mercury Amalgamation)',
  totalAcreage: 853,
  primaryMission: 'Historic gold extraction processing millions of tons of quartz ore using liquid mercury amalgamation tables and cyanide leaching circuits.',
  knownContaminatedOperableUnits: [
    'OU-1: Stamp Mill Tailings & Cyanide Leach Impoundments',
    'OU-2: Red Dirt Disposal Trench and Arsenopyrite Tailings Pile',
    'OU-3: Little Wolf Creek & South Yuba River Watershed Outfall'
  ],
  coContaminants: [
    {
      toxinId: 'MERCURY_FULMINATE',
      name: 'Elemental & Vaporized Mercury (Hg0)',
      casNumber: '628-86-4',
      historicalBaselineSoil: '240 - 1,800 mg/kg in stamp mill concentrates',
      historicalBaselineWater: '12 ug/L in mine adit drainage',
      superfundOperableUnit: 'OU-1 (Amalgamation Tailings)',
      mobilizationMechanism: 'Wildfire canopy firestorm temperatures (>950°C) vaporized liquid mercury droplets bound to surface soils.',
      estimatedMobilizedKg: 1850,
      plumeSpreadRadiusKm: 65,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Central nervous system, renal cortex, aquatic food web biomagnification',
      epaActionThreshold: '0.40 mg/kg soil / 0.0005 mg/L water'
    },
    {
      toxinId: 'ARSENIC_INORGANIC',
      name: 'Arsenopyrite Dust Aerosol (As)',
      casNumber: '7440-38-2',
      historicalBaselineSoil: '1,200 mg/kg in roasted ore concentrates',
      historicalBaselineWater: '180 ug/L in watershed runoff',
      superfundOperableUnit: 'OU-2 (Roasting Tailings)',
      mobilizationMechanism: 'Wildfire pyroconvective lofting resuspended fine arsenopyrite dust.',
      estimatedMobilizedKg: 3100,
      plumeSpreadRadiusKm: 45,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Inhalation carcinogen, cardiovascular system, pasture bioaccumulation',
      epaActionThreshold: '20 mg/kg soil / 0.010 mg/L water'
    }
  ]
};

export const NATURAL_GEO_EVENTS: DetonationEvent[] = [
  {
    id: 'evt-mt-st-helens-1980',
    title: 'Mount St. Helens Catastrophic Explosive Eruption & Ash Plume',
    locationName: 'Skamania County, Washington, USA',
    countryOrState: 'Washington, USA',
    coordinates: [-122.1955, 46.1914],
    detonationTimestamp: '1980-05-18T08:32:00Z',
    toxinId: 'VOLCANIC_SILICA_ASH',
    payloadKg: 540000000000,
    windSpeedKts: 35,
    windDirectionDeg: 260,
    stabilityClass: 'C',
    sourceContext: 'Magnitude 5.1 earthquake triggered massive lateral sector collapse, hydrothermal blast, and 15-mile high Plinian ash column dispersing 540 million tons of ash across 11 states.',
    verifiedAgency: 'USGS Cascades Volcano Observatory (CVO)',
    isRealEvent: true,
    scenarioCategory: 'NATURAL_COMPOUND_DISASTER',
    siteHazardProfile: MT_ST_HELENS_SITE_PROFILE,
    monitoringStations: [
      {
        id: 'stn-msh-01',
        code: 'STN-SPIRIT-LAKE',
        name: 'Spirit Lake North Observation Array',
        locationDescription: 'Direct blast zone pyroclastic flow transect.',
        coordinates: [-122.1550, 46.2650],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-msh-01',
        epoch: 'T_PLUS_1H',
        epochLabel: 'T+1h (Plinian Column Peak)',
        timestamp: '1980-05-18T09:30:00Z',
        stationId: 'stn-msh-01',
        stationCode: 'STN-SPIRIT-LAKE',
        toxinId: 'VOLCANIC_SILICA_ASH',
        toxinName: 'Volcanic Tephra & Cristobalite',
        sampleMedium: 'AIR_PM2_5',
        sampleMediumLabel: 'Dense Pyroclastic Ash Cloud',
        measuredValue: 185000.0,
        unit: 'ug/m³',
        baselineValue: 15.0,
        regulatoryLimit: 150.0,
        exceedanceRatio: 1233.0,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'X-Ray Diffraction & Optical Microscopy',
        labAgency: 'USGS Cascades Volcano Observatory',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-lake-nyos-1986',
    title: 'Lake Nyos Limnic Eruption & Catastrophic CO2 Gas Cloud',
    locationName: 'Menchum Division, Northwest Region, Cameroon',
    countryOrState: 'Cameroon',
    coordinates: [10.2985, 6.4385],
    detonationTimestamp: '1986-08-21T21:00:00Z',
    toxinId: 'CARBON_DIOXIDE_LIMNIC',
    payloadKg: 1200000000,
    windSpeedKts: 3,
    windDirectionDeg: 0,
    stabilityClass: 'F',
    sourceContext: 'Limnic overturn released 1.2 million tons of pressurized carbon dioxide from deep lake sediments, suffocating 1,746 people and 3,500 livestock across downwind valleys.',
    verifiedAgency: 'USGS / Ministry of Mines, Water and Energy Cameroon',
    isRealEvent: true,
    scenarioCategory: 'NATURAL_COMPOUND_DISASTER',
    siteHazardProfile: LAKE_NYOS_SITE_PROFILE,
    monitoringStations: [
      {
        id: 'stn-nyo-01',
        code: 'STN-NYOS-CRATER-RIM',
        name: 'Lake Nyos Crater Rim Degassing Array',
        locationDescription: 'Crater rim degassing rig and shoreline station.',
        coordinates: [10.2970, 6.4390],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-nyo-01',
        epoch: 'T_PLUS_1H',
        epochLabel: 'T+1h (Limnic Outgassing)',
        timestamp: '1986-08-21T22:00:00Z',
        stationId: 'stn-nyo-01',
        stationCode: 'STN-NYOS-CRATER-RIM',
        toxinId: 'CARBON_DIOXIDE_LIMNIC',
        toxinName: 'Carbon Dioxide Gas (CO2)',
        sampleMedium: 'AIR_PM2_5',
        sampleMediumLabel: 'Cold Ground-Hugging Gas Layer',
        measuredValue: 150000.0,
        unit: 'ug/m³',
        baselineValue: 400.0,
        regulatoryLimit: 90000.0,
        exceedanceRatio: 1.67,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'Non-Dispersive Infrared Spectrometry (NDIR)',
        labAgency: 'USGS Disaster Assistance Program',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-london-great-smog-1952',
    title: 'Great Smog of London Severe Anticyclonic Acid Inversion',
    locationName: 'London, England, United Kingdom',
    countryOrState: 'United Kingdom',
    coordinates: [-0.1278, 51.5074],
    detonationTimestamp: '1952-12-05T06:00:00Z',
    toxinId: 'SULFUR_DIOXIDE_SMOG',
    payloadKg: 10000000,
    windSpeedKts: 2,
    windDirectionDeg: 45,
    stabilityClass: 'F',
    sourceContext: 'Severe anticyclonic temperature inversion trapped high-sulfur coal smoke and acid mist directly over London, causing 12,000 deaths and prompting the 1956 Clean Air Act.',
    verifiedAgency: 'UK Met Office / Ministry of Health',
    isRealEvent: true,
    scenarioCategory: 'NATURAL_COMPOUND_DISASTER',
    siteHazardProfile: LONDON_SMOG_SITE_PROFILE,
    monitoringStations: [
      {
        id: 'stn-ldn-01',
        code: 'STN-GREENWICH',
        name: 'Greenwich Observatory Air Monitoring Array',
        locationDescription: 'Thames basin urban air pollution station.',
        coordinates: [-0.0005, 51.4769],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-ldn-01',
        epoch: 'T_PLUS_24H',
        epochLabel: 'T+24h (Smog Inversion Peak)',
        timestamp: '1952-12-06T06:00:00Z',
        stationId: 'stn-ldn-01',
        stationCode: 'STN-GREENWICH',
        toxinId: 'SULFUR_DIOXIDE_SMOG',
        toxinName: 'Sulfur Dioxide & Acid Mist',
        sampleMedium: 'AIR_PM2_5',
        sampleMediumLabel: 'Dense Sulfurous Fog Filter',
        measuredValue: 3800.0,
        unit: 'ug/m³',
        baselineValue: 150.0,
        regulatoryLimit: 500.0,
        exceedanceRatio: 7.6,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'Hydrogen Peroxide Bubbler / Acidimetric Titration',
        labAgency: 'UK Fuel Research Station',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-centralia-mine-fire-1962',
    title: 'Centralia Underground Anthracite Seam Combustion',
    locationName: 'Centralia, Columbia County, Pennsylvania, USA',
    countryOrState: 'Pennsylvania, USA',
    coordinates: [-76.3400, 40.8035],
    detonationTimestamp: '1962-05-27T08:00:00Z',
    toxinId: 'SULFUR_DIOXIDE_SMOG',
    payloadKg: 50000,
    windSpeedKts: 6,
    windDirectionDeg: 270,
    stabilityClass: 'D',
    sourceContext: 'Subterranean fire in the Buck Mountain anthracite coal seam burning continuously beneath borough streets, venting deadly carbon monoxide and sulfur gases.',
    verifiedAgency: 'US Bureau of Mines / Pennsylvania Dept of Environmental Protection',
    isRealEvent: true,
    scenarioCategory: 'MINING_SUPERFUND',
    siteHazardProfile: CENTRALIA_MINE_FIRE_SITE_PROFILE,
    monitoringStations: [
      {
        id: 'stn-cen-01',
        code: 'STN-BUCK-MTN-VENT',
        name: 'Borehole Vent 04 Surface Array',
        locationDescription: 'Active steam and sulfur fissure station along Route 61.',
        coordinates: [-76.3410, 40.8040],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-cen-01',
        epoch: 'T_PLUS_24H',
        epochLabel: 'T+24h (Borehole Telemetry)',
        timestamp: '1962-05-28T09:00:00Z',
        stationId: 'stn-cen-01',
        stationCode: 'STN-BUCK-MTN-VENT',
        toxinId: 'SULFUR_DIOXIDE_SMOG',
        toxinName: 'Combustion Gas Cloud',
        sampleMedium: 'AIR_PM2_5',
        sampleMediumLabel: 'Subsurface Ground Fissure Gas',
        measuredValue: 850.0,
        unit: 'ug/m³',
        baselineValue: 10.0,
        regulatoryLimit: 500.0,
        exceedanceRatio: 1.7,
        status: 'EXCEEDS_ACTION',
        analyticalMethod: 'Colorimetric Tube & Gas Chromatography',
        labAgency: 'US Bureau of Mines Mining Safety Center',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-california-wildfire-tailings-2026',
    title: 'Wildfire Gold Mine Tailings Toxic Aerosolization',
    locationName: 'Empire Mine, Nevada County, California, USA',
    countryOrState: 'California, USA',
    coordinates: [-121.0610, 39.2190],
    detonationTimestamp: '2026-08-18T14:30:00-07:00',
    toxinId: 'MERCURY_FULMINATE',
    payloadKg: 1850,
    windSpeedKts: 22,
    windDirectionDeg: 0,
    stabilityClass: 'C',
    sourceContext: 'Crown firestorm consumed historic gold mine tailings, vaporizing elemental mercury pools and lofting arsenic-laden mineral dust across agricultural foothills.',
    verifiedAgency: 'CAL FIRE / California Air Resources Board (CARB)',
    isRealEvent: false,
    scenarioCategory: 'NATURAL_COMPOUND_DISASTER',
    siteHazardProfile: WILDFIRE_MINE_TAILINGS_SITE_HAZARD_PROFILE,
    monitoringStations: [
      {
        id: 'stn-fire-01',
        code: 'STN-FIRE-TAILINGS',
        name: 'Empire Mine Tailings Crest Station',
        locationDescription: 'Mine tailings rim air filtration array.',
        coordinates: [-121.0425, 39.2085],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-fire-01',
        epoch: 'T_PLUS_1H',
        epochLabel: 'T+1h (Fire Peak)',
        timestamp: '2026-08-18T15:30:00-07:00',
        stationId: 'stn-fire-01',
        stationCode: 'STN-FIRE-TAILINGS',
        toxinId: 'MERCURY_FULMINATE',
        toxinName: 'Vaporized Mercury (Hg0)',
        sampleMedium: 'AIR_PM2_5',
        sampleMediumLabel: 'Smoke Plume Air Sample',
        measuredValue: 48.0,
        unit: 'ug/m³',
        baselineValue: 0.002,
        regulatoryLimit: 0.30,
        exceedanceRatio: 160.0,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'EPA Method 1631 (Cold Vapor Atomic Fluorescence)',
        labAgency: 'USGS California Water Science Center',
        qaValidated: true
      }
    ]
  }
];
