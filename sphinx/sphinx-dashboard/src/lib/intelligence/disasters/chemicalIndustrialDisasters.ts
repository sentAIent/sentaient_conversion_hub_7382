// disasters/chemicalIndustrialDisasters.ts
// SPHINX Tactical OS - Catastrophic Chemical, Toxic Gas & Industrial Processing Disasters

import { DetonationEvent, SiteHazardProfile } from '../toxicDetonationEngine';

export const BHOPAL_SITE_PROFILE: SiteHazardProfile = {
  facilityName: 'Union Carbide India Limited (UCIL) Pesticide Plant',
  superfundNplStatus: 'Deadliest Industrial Chemical Disaster in History / Unremediated Site',
  epaId: 'UN-IND-BHOPAL-84',
  historicalOperationsPeriod: '1969 - 1984 (Sevin / Carbaryl Pesticide Synthesis & MIC Bulk Storage)',
  totalAcreage: 84,
  primaryMission: 'Production of carbamate pesticides via reaction of methyl isocyanate (MIC) with 1-naphthol.',
  knownContaminatedOperableUnits: [
    'Tank 610 Rupture Site & Methyl Isocyanate Storage Shed',
    'Solar Evaporation Ponds (SEP) Acidic Waste Sludge',
    'Chhola & Kali Grounds Downwind Dense Inhalation Zone',
    'Contaminated Groundwater Aquifers of Old Bhopal Community'
  ],
  coContaminants: [
    {
      toxinId: 'METHYL_ISOCYANATE',
      name: 'Methyl Isocyanate Vapor (MIC)',
      casNumber: '624-83-9',
      historicalBaselineSoil: '0.01 mg/kg',
      historicalBaselineWater: '0.0001 mg/L',
      superfundOperableUnit: 'OU-1 (Tank 610 Blast)',
      mobilizationMechanism: 'Water ingress into Tank 610 triggered runaway exothermic reaction, venting 42 metric tons of MIC vapor.',
      estimatedMobilizedKg: 42000,
      plumeSpreadRadiusKm: 15,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Respiratory alveoli (pulmonary edema), Ocular corneas (blindness), Fetus (stillbirths)',
      epaActionThreshold: '50 mg/kg soil / 0.001 mg/L water'
    },
    {
      toxinId: 'BENZENE',
      name: 'Chlorobenzenes & Organic Solvents',
      casNumber: '71-43-2',
      historicalBaselineSoil: '350 mg/kg in SEP sludge',
      historicalBaselineWater: '820 ug/L in neighborhood tube wells',
      superfundOperableUnit: 'OU-2 (Solar Evaporation Ponds)',
      mobilizationMechanism: 'Decades of unlined pond seepage leaching persistent halogenated organics into drinking aquifers.',
      estimatedMobilizedKg: 65000,
      plumeSpreadRadiusKm: 6,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Bone marrow, Hepatic parenchyma, Peripheral nervous system',
      epaActionThreshold: '1.2 mg/kg soil / 0.005 mg/L water'
    }
  ]
};

export const SEVESO_SITE_PROFILE: SiteHazardProfile = {
  facilityName: 'ICMESA Chemical Plant (Givaudan / Hoffmann-La Roche)',
  superfundNplStatus: 'European Major Chemical Accident Catastrophe / Genesis of EU Seveso Directive',
  epaId: 'EU-ITA-SEVESO-76',
  historicalOperationsPeriod: '1947 - 1976 (2,4,5-Trichlorophenol Synthesis for Hexachlorophene)',
  totalAcreage: 180,
  primaryMission: 'Industrial synthesis of sodium trichlorophenate used in cosmetics and disinfectants.',
  knownContaminatedOperableUnits: [
    'Zone A (Immediately evacuated and entombed under Bosco delle Querce park)',
    'Zone B (Agricultural quarantine and strict animal sacrifice sector)',
    'Zone R (Residual monitoring and remediation perimeter)'
  ],
  coContaminants: [
    {
      toxinId: 'DIOXIN_TCDD',
      name: '2,3,7,8-Tetrachlorodibenzodioxin (2,3,7,8-TCDD)',
      casNumber: '1746-01-6',
      historicalBaselineSoil: '0.000001 mg/kg / up to 50 ug/m2 in Zone A',
      historicalBaselineWater: '0.00000001 mg/L',
      superfundOperableUnit: 'OU-Zone-A (Reactor Vent Rupture)',
      mobilizationMechanism: 'Exothermic thermal runaway in Reactor B reached 230°C; safety disk burst, lofting 30 kg of pure TCDD.',
      estimatedMobilizedKg: 30,
      plumeSpreadRadiusKm: 6,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Skin (chloracne in hundreds of children), Liver, Endocrine system, Reproductive genetics',
      epaActionThreshold: '0.00005 mg/kg soil / 0.00000003 mg/L water'
    }
  ]
};

export const LOVE_CANAL_SITE_PROFILE: SiteHazardProfile = {
  facilityName: 'Love Canal Chemical Landfill (Hooker Electrochemical)',
  superfundNplStatus: 'First EPA Superfund Emergency Declaration (1978) / CERCLA Origin Site',
  epaId: 'NYD000606947',
  historicalOperationsPeriod: '1942 - 1953 (21,000 tons toxic waste dumped in abandoned canal)',
  totalAcreage: 36,
  primaryMission: 'Municipal and industrial chemical dumpsite for chlorinated benzenes, dioxins, and pesticides.',
  knownContaminatedOperableUnits: [
    'OU-1: Canal Landfill Cap and Leachate Collection System',
    'OU-2: 99th Street Elementary School and Residential Basement Inundation',
    'OU-3: Bergholtz Creek and Black Creek Sediments',
    'OU-4: Niagara River Storm Sewer Outfalls'
  ],
  coContaminants: [
    {
      toxinId: 'DIOXIN_TCDD',
      name: '2,3,7,8-TCDD and Chlorinated Dioxins',
      casNumber: '1746-01-6',
      historicalBaselineSoil: '120 ug/kg in residential yards',
      historicalBaselineWater: '0.002 ug/L in basement sump pumps',
      superfundOperableUnit: 'OU-1 & OU-2 (Canal Core)',
      mobilizationMechanism: 'High water table and heavy precipitation forced liquid chemical sludges to surface through yards and basements.',
      estimatedMobilizedKg: 180,
      plumeSpreadRadiusKm: 3,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Chromosome aberrations, Immune suppression, Childhood leukemia',
      epaActionThreshold: '0.00005 mg/kg soil / 0.00000003 mg/L water'
    },
    {
      toxinId: 'BENZENE',
      name: 'Benzene & Chlorobenzenes',
      casNumber: '71-43-2',
      historicalBaselineSoil: '480 mg/kg in landfill core',
      historicalBaselineWater: '1,200 ug/L in sewer lines',
      superfundOperableUnit: 'OU-1 (Chemical Pit)',
      mobilizationMechanism: 'Volatilization into residential indoor air and lateral migration along sewer bedding gravel.',
      estimatedMobilizedKg: 14000,
      plumeSpreadRadiusKm: 2,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Bone marrow stem cells, Hematopoietic system',
      epaActionThreshold: '1.2 mg/kg soil / 0.005 mg/L water'
    }
  ]
};

export const MINAMATA_SITE_PROFILE: SiteHazardProfile = {
  facilityName: 'Chisso Corporation Chemical Factory',
  superfundNplStatus: 'Global Environmental Neurological Disaster / UNEP Minamata Convention Site',
  epaId: 'UN-JPN-MINAMATA-56',
  historicalOperationsPeriod: '1932 - 1968 (Acetaldehyde production using mercuric sulfate catalyst)',
  totalAcreage: 320,
  primaryMission: 'Synthesis of acetaldehyde and vinyl chloride discharging toxic methylmercury into Minamata Bay.',
  knownContaminatedOperableUnits: [
    'Hyakken Harbor Industrial Effluent Outfall',
    'Minamata Bay Marine Benthic Sludge Zone (Dredged and reclaimed 1977-1990)',
    'Shiranui Sea Coastal Fishing Grounds'
  ],
  coContaminants: [
    {
      toxinId: 'METHYLMERCURY',
      name: 'Monomethylmercury Effluent (CH3Hg+)',
      casNumber: '22967-92-6',
      historicalBaselineSoil: '0.02 mg/kg / up to 2,000 mg/kg in bay sludge',
      historicalBaselineWater: '0.0001 mg/L / 50 mg/kg in fish muscle',
      superfundOperableUnit: 'OU-1 (Bay Sludge)',
      mobilizationMechanism: 'Direct wastewater discharge bioaccumulating 10,000,000x up marine food chain into shellfish and finfish.',
      estimatedMobilizedKg: 27000,
      plumeSpreadRadiusKm: 45,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Cerebellum (ataxia), Sensory cortex (constriction of visual field), Fetal cerebral palsy',
      epaActionThreshold: '0.40 mg/kg soil / 0.0005 mg/L water'
    }
  ]
};

export const TIMES_BEACH_SITE_PROFILE: SiteHazardProfile = {
  facilityName: 'Times Beach Town Dioxin Superfund Site',
  superfundNplStatus: 'EPA Superfund NPL Site (1983) / Entire City Condemned and Evacuated',
  epaId: 'MOD980685226',
  historicalOperationsPeriod: '1972 - 1983 (Northeastern Pharmaceutical waste oil sprayed for dust control)',
  totalAcreage: 800,
  primaryMission: 'Residential community whose 16 miles of dirt roads were sprayed with dioxin-laden chemical waste.',
  knownContaminatedOperableUnits: [
    'OU-1: Roadway Dust Suppression Footprint (16 miles of roads)',
    'OU-2: Meramec River Floodplain Sediments (Submerged December 1982 flood)',
    'OU-3: On-Site Mobile Incinerator Facility'
  ],
  coContaminants: [
    {
      toxinId: 'DIOXIN_TCDD',
      name: '2,3,7,8-Tetrachlorodibenzodioxin (2,3,7,8-TCDD)',
      casNumber: '1746-01-6',
      historicalBaselineSoil: 'Up to 1,166 ug/kg on roadway shoulders',
      historicalBaselineWater: '0.0005 ug/L in flood waters',
      superfundOperableUnit: 'OU-1 (Roadways)',
      mobilizationMechanism: 'Russell Bliss waste hauler sprayed 160,000 gallons of chemical still bottoms; 1982 flood dispersed dioxin across town.',
      estimatedMobilizedKg: 120,
      plumeSpreadRadiusKm: 5,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Skin, Immune system, Liver',
      epaActionThreshold: '0.00005 mg/kg soil / 0.00000003 mg/L water'
    }
  ]
};

export const TOULOUSE_AZF_SITE_PROFILE: SiteHazardProfile = {
  facilityName: 'Grande Paroisse AZF Fertilizer Factory',
  superfundNplStatus: 'French Major Industrial Catastrophe / SEVESO-II High-Threshold Facility',
  epaId: 'EU-FRA-AZF-01',
  historicalOperationsPeriod: '1924 - 2001 (Chemical fertilizer and nitrogen synthesis plant)',
  totalAcreage: 175,
  primaryMission: 'Manufacturing of agricultural ammonium nitrate fertilizer granules and explosive-grade prills.',
  knownContaminatedOperableUnits: [
    'Building 221 Detonation Crater (70m wide, 10m deep)',
    'Industrial Chemical Storage Corridor along Garonne River',
    'Empalot and Bagatelle Urban Inhalation Sectors'
  ],
  coContaminants: [
    {
      toxinId: 'AMMONIUM_NITRATE_BLAST',
      name: 'Ammonium Nitrate Blast & Nitrogen Dioxide (NO2 / NOx)',
      casNumber: '6484-52-2',
      historicalBaselineSoil: '25 mg/kg background',
      historicalBaselineWater: '5.0 mg/L nitrate',
      superfundOperableUnit: 'OU-1 (Shed 221 Blast Epicenter)',
      mobilizationMechanism: 'Incompatible mixing of chlorinated compound with 300 tons of off-spec ammonium nitrate triggered 3.4 magnitude blast.',
      estimatedMobilizedKg: 300000,
      plumeSpreadRadiusKm: 12,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Pulmonary alveoli (chemical pneumonitis), Tympanic membrane, Blast overpressure trauma',
      epaActionThreshold: '2000 mg/kg soil / 10.0 mg/L water'
    }
  ]
};

export const BEIRUT_PORT_SITE_PROFILE: SiteHazardProfile = {
  facilityName: 'Port of Beirut Hangar 12 Storage Facility',
  superfundNplStatus: 'One of the Largest Non-Nuclear Detonations in Human History',
  epaId: 'UN-LBN-BEIRUT-20',
  historicalOperationsPeriod: '2014 - 2020 (Confiscated MV Rhosus ammonium nitrate stockpile)',
  totalAcreage: 300,
  primaryMission: 'Commercial maritime seaport grain silos and bulk cargo transit warehouse.',
  knownContaminatedOperableUnits: [
    'Hangar 12 Detonation Crater (120m wide crater, 43m deep water intrusion)',
    'Destroyed 120,000-Ton National Grain Silos Structure',
    'Urban Beirut Blast and Toxic Nitrogen Dioxide Fallout Zone'
  ],
  coContaminants: [
    {
      toxinId: 'AMMONIUM_NITRATE_BLAST',
      name: 'Ammonium Nitrate & Dense Nitrogen Dioxide Plume (NO2)',
      casNumber: '6484-52-2',
      historicalBaselineSoil: '50 mg/kg',
      historicalBaselineWater: '1.0 mg/L',
      superfundOperableUnit: 'OU-1 (Hangar 12 Epicenter)',
      mobilizationMechanism: 'Firework warehouse fire detonated 2,750 tons of high-density ammonium nitrate, sending supersonic blast and reddish-brown NO2 mushroom cloud over city.',
      estimatedMobilizedKg: 2750000,
      plumeSpreadRadiusKm: 25,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Pulmonary parenchyma (delayed pulmonary edema), Ocular corneas, Blast barotrauma',
      epaActionThreshold: '2000 mg/kg soil / 10.0 mg/L water'
    }
  ]
};

export const LIBBY_ASBESTOS_SITE_PROFILE: SiteHazardProfile = {
  facilityName: 'W.R. Grace & Co. Zonolite Mountain Vermiculite Mine',
  superfundNplStatus: 'First EPA Public Health Emergency Declaration (2009) / Superfund NPL',
  epaId: 'MT0009083840',
  historicalOperationsPeriod: '1920 - 1990 (Vermiculite strip mining contaminated with amphibole asbestos)',
  totalAcreage: 7200,
  primaryMission: 'Mining of vermiculite ore for home insulation (Zonolite) and agricultural potting soil.',
  knownContaminatedOperableUnits: [
    'OU-1: Downtown Libby Commercial / Former Export Plant',
    'OU-2: Former Screening Plant / Flyway Golf Course',
    'OU-3: Zonolite Mine Site (Rainy Creek Drainage & Tailings)',
    'OU-4: Residential Properties in Libby (Over 7,000 properties)',
    'OU-5: Kootenai River Watershed and Railroad Corridors'
  ],
  coContaminants: [
    {
      toxinId: 'ASBESTOS_TREMOLITE',
      name: 'Libby Amphibole Asbestos (Tremolite / Actinolite / Winchite)',
      casNumber: '14567-73-8',
      historicalBaselineSoil: 'Non-detect background / up to 5% asbestos in mine tailings',
      historicalBaselineWater: '0.001 MFL',
      superfundOperableUnit: 'OU-3 (Zonolite Mountain)',
      mobilizationMechanism: 'Uncontrolled mining, dry processing, and distribution of contaminated vermiculite lofted respirable amphibole needles throughout valley.',
      estimatedMobilizedKg: 85000,
      plumeSpreadRadiusKm: 30,
      severity: 'CRITICAL_HAZARD',
      primaryTargetOrgans: 'Pleural mesothelium (malignant mesothelioma), Lung parenchyma (asbestosis), Systemic autoimmunity',
      epaActionThreshold: '10.0 mg/kg soil / 0.07 mg/L water'
    }
  ]
};

export const CHEMICAL_DISASTER_EVENTS: DetonationEvent[] = [
  {
    id: 'evt-bhopal-mic-1984',
    title: 'Bhopal Union Carbide Methyl Isocyanate Toxic Gas Catastrophe',
    locationName: 'Bhopal, Madhya Pradesh, India',
    countryOrState: 'India',
    coordinates: [77.4085, 23.2805],
    detonationTimestamp: '1984-12-03T00:30:00Z',
    toxinId: 'METHYL_ISOCYANATE',
    payloadKg: 42000,
    windSpeedKts: 4,
    windDirectionDeg: 340, // light northwest wind pushing heavy gas cloud south over densely populated old city
    stabilityClass: 'F', // strong nocturnal thermal inversion trapping toxic vapor near ground
    sourceContext: 'Catastrophic runaway reaction in Tank 610 vented 42 metric tons of methyl isocyanate, creating the deadliest industrial disaster in human history.',
    verifiedAgency: 'Indian Council of Medical Research (ICMR) / UNEP',
    isRealEvent: true,
    scenarioCategory: 'INDUSTRIAL_CHEMICAL',
    siteHazardProfile: BHOPAL_SITE_PROFILE,
    monitoringStations: [
      {
        id: 'stn-bhp-01',
        code: 'STN-UCIL-SOUTH-GATE',
        name: 'UCIL Plant South Perimeter Post',
        locationDescription: 'Primary boundary air station facing Chhola Colony.',
        coordinates: [77.4080, 23.2770],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-bhp-01',
        epoch: 'T_PLUS_1H',
        epochLabel: 'T+1h (Gas Plume Inundation)',
        timestamp: '1984-12-03T01:30:00Z',
        stationId: 'stn-bhp-01',
        stationCode: 'STN-UCIL-SOUTH-GATE',
        toxinId: 'METHYL_ISOCYANATE',
        toxinName: 'Methyl Isocyanate (MIC)',
        sampleMedium: 'AIR_PM2_5',
        sampleMediumLabel: 'Dense Ground-Hugging Vapor Cloud',
        measuredValue: 120.0,
        unit: 'ug/m³',
        baselineValue: 0.001,
        regulatoryLimit: 0.06,
        exceedanceRatio: 2000.0,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'High-Performance Liquid Chromatography (HPLC-UV)',
        labAgency: 'ICMR Environmental Toxicology Division',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-seveso-dioxin-1976',
    title: 'Seveso ICMESA Chemical Reactor Explosion & Dioxin Plume',
    locationName: 'Meda / Seveso, Lombardy, Italy',
    countryOrState: 'Italy',
    coordinates: [9.1481, 45.6536],
    detonationTimestamp: '1976-07-10T12:37:00Z',
    toxinId: 'DIOXIN_TCDD',
    payloadKg: 30,
    windSpeedKts: 6,
    windDirectionDeg: 350,
    stabilityClass: 'B',
    sourceContext: 'Overheated TCP reactor burst safety rupture disc, lofting high-concentration 2,3,7,8-TCDD dioxin cloud over residential communities.',
    verifiedAgency: 'Lombardy Regional Health Authority / European Commission',
    isRealEvent: true,
    scenarioCategory: 'INDUSTRIAL_CHEMICAL',
    siteHazardProfile: SEVESO_SITE_PROFILE,
    monitoringStations: [
      {
        id: 'stn-sev-01',
        code: 'STN-ZONE-A-EPICENTER',
        name: 'Zone A Ground Zero Station (Via Polo)',
        locationDescription: 'Epicenter of highest dioxin soil deposition.',
        coordinates: [9.1490, 45.6510],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-sev-01',
        epoch: 'T_PLUS_24H',
        epochLabel: 'T+24h (Immediate Fallout)',
        timestamp: '1976-07-11T13:00:00Z',
        stationId: 'stn-sev-01',
        stationCode: 'STN-ZONE-A-EPICENTER',
        toxinId: 'DIOXIN_TCDD',
        toxinName: '2,3,7,8-TCDD (Dioxin)',
        sampleMedium: 'TOPSOIL',
        sampleMediumLabel: 'Surface Garden Soil (0-5cm)',
        measuredValue: 0.052,
        unit: 'mg/kg',
        baselineValue: 0.00000001,
        regulatoryLimit: 0.00005,
        exceedanceRatio: 1040.0,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'HRGC-HRMS (High Resolution Gas Chromatography / Mass Spectrometry)',
        labAgency: 'Italian National Institute of Health (ISS)',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-love-canal-1978',
    title: 'Love Canal Chemical Waste Dumpsite Emergency',
    locationName: 'Niagara Falls, New York, USA',
    countryOrState: 'New York, USA',
    coordinates: [-78.9486, 43.0805],
    detonationTimestamp: '1978-08-02T10:00:00Z',
    toxinId: 'DIOXIN_TCDD',
    payloadKg: 180,
    windSpeedKts: 8,
    windDirectionDeg: 220,
    stabilityClass: 'D',
    sourceContext: '21,000 tons of toxic industrial halogenated waste breached subsurface clay barriers and surfaced into schoolyards and residential basements.',
    verifiedAgency: 'EPA Region 2 / New York State Dept of Health',
    isRealEvent: true,
    scenarioCategory: 'INDUSTRIAL_CHEMICAL',
    siteHazardProfile: LOVE_CANAL_SITE_PROFILE,
    monitoringStations: [
      {
        id: 'stn-lc-01',
        code: 'STN-99TH-ST-SCHOOL',
        name: '99th Street School Foundation Station',
        locationDescription: 'Directly atop the canal landfill containment cap.',
        coordinates: [-78.9490, 43.0810],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-lc-01',
        epoch: 'T_PLUS_24H',
        epochLabel: 'T+24h (Emergency Audit)',
        timestamp: '1978-08-03T11:00:00Z',
        stationId: 'stn-lc-01',
        stationCode: 'STN-99TH-ST-SCHOOL',
        toxinId: 'DIOXIN_TCDD',
        toxinName: '2,3,7,8-TCDD',
        sampleMedium: 'TOPSOIL',
        sampleMediumLabel: 'Playground Topsoil Core',
        measuredValue: 0.0085,
        unit: 'mg/kg',
        baselineValue: 0.00000001,
        regulatoryLimit: 0.00005,
        exceedanceRatio: 170.0,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'EPA Method 1613B (Isotope Dilution HRMS)',
        labAgency: 'EPA National Enforcement Investigations Center',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-minamata-mercury-1956',
    title: 'Minamata Bay Industrial Methylmercury Outfall Catastrophe',
    locationName: 'Minamata, Kumamoto Prefecture, Japan',
    countryOrState: 'Japan',
    coordinates: [130.3985, 32.2155],
    detonationTimestamp: '1956-05-01T08:00:00Z',
    toxinId: 'METHYLMERCURY',
    payloadKg: 27000,
    windSpeedKts: 5,
    windDirectionDeg: 270,
    stabilityClass: 'D',
    sourceContext: 'Decades of untreated industrial chemical effluent discharged methylmercury into Minamata Bay, causing catastrophic neurological destruction across the coastal population.',
    verifiedAgency: 'Kumamoto University Medical School / Ministry of the Environment Japan',
    isRealEvent: true,
    scenarioCategory: 'INDUSTRIAL_CHEMICAL',
    siteHazardProfile: MINAMATA_SITE_PROFILE,
    monitoringStations: [
      {
        id: 'stn-min-01',
        code: 'STN-HYAKKEN-OUTLET',
        name: 'Hyakken Harbor Factory Effluent Outlet',
        locationDescription: 'Primary point source industrial wastewater pipe.',
        coordinates: [130.3995, 32.2140],
        stationType: 'SURFACE_WATERSHED'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-min-01',
        epoch: 'T_PLUS_24H',
        epochLabel: 'T+24h (Outfall Assay)',
        timestamp: '1956-05-02T09:00:00Z',
        stationId: 'stn-min-01',
        stationCode: 'STN-HYAKKEN-OUTLET',
        toxinId: 'METHYLMERCURY',
        toxinName: 'Monomethylmercury',
        sampleMedium: 'SURFACE_WATER',
        sampleMediumLabel: 'Coastal Harbor Benthic Water',
        measuredValue: 12.0,
        unit: 'ug/L',
        baselineValue: 0.001,
        regulatoryLimit: 0.5,
        exceedanceRatio: 24.0,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'EPA Method 1630 (GC-CVAFS)',
        labAgency: 'Kumamoto University Medical Research Center',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-times-beach-1983',
    title: 'Times Beach Dioxin Chemical Waste Inundation & Buyout',
    locationName: 'Times Beach, St. Louis County, Missouri, USA',
    countryOrState: 'Missouri, USA',
    coordinates: [-90.6125, 38.4950],
    detonationTimestamp: '1983-01-10T09:00:00Z',
    toxinId: 'DIOXIN_TCDD',
    payloadKg: 120,
    windSpeedKts: 7,
    windDirectionDeg: 180,
    stabilityClass: 'D',
    sourceContext: '160,000 gallons of dioxin-contaminated still bottoms sprayed on town roads, subsequently inundated by historic Meramec River flood, forcing total evacuation.',
    verifiedAgency: 'EPA Region 7 / CDC Agency for Toxic Substances (ATSDR)',
    isRealEvent: true,
    scenarioCategory: 'INDUSTRIAL_CHEMICAL',
    siteHazardProfile: TIMES_BEACH_SITE_PROFILE,
    monitoringStations: [
      {
        id: 'stn-tb-01',
        code: 'STN-TIMES-BEACH-CORE',
        name: 'Town Center Floodplain Observation Array',
        locationDescription: 'Main intersection of contaminated sprayed roads.',
        coordinates: [-90.6110, 38.4940],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-tb-01',
        epoch: 'T_PLUS_24H',
        epochLabel: 'T+24h (Post-Flood Test)',
        timestamp: '1983-01-11T10:00:00Z',
        stationId: 'stn-tb-01',
        stationCode: 'STN-TIMES-BEACH-CORE',
        toxinId: 'DIOXIN_TCDD',
        toxinName: '2,3,7,8-TCDD',
        sampleMedium: 'TOPSOIL',
        sampleMediumLabel: 'Roadway Silt Deposit',
        measuredValue: 0.125,
        unit: 'mg/kg',
        baselineValue: 0.00000001,
        regulatoryLimit: 0.00005,
        exceedanceRatio: 2500.0,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'HRGC-HRMS Method 8290A',
        labAgency: 'EPA Environmental Monitoring Systems Laboratory',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-toulouse-azf-2001',
    title: 'Toulouse AZF Chemical Plant Ammonium Nitrate Detonation',
    locationName: 'Toulouse, Haute-Garonne, France',
    countryOrState: 'France',
    coordinates: [1.4285, 43.5685],
    detonationTimestamp: '2001-09-21T10:17:00Z',
    toxinId: 'AMMONIUM_NITRATE_BLAST',
    payloadKg: 300000,
    windSpeedKts: 12,
    windDirectionDeg: 300,
    stabilityClass: 'C',
    sourceContext: 'Detonation of 300 tons of ammonium nitrate fertilizer storage shed, generating an artificial earthquake and massive toxic nitrogen oxide plume over Toulouse.',
    verifiedAgency: 'French Ministry of Ecology and Sustainable Development (DRIRE)',
    isRealEvent: true,
    scenarioCategory: 'INDUSTRIAL_CHEMICAL',
    siteHazardProfile: TOULOUSE_AZF_SITE_PROFILE,
    monitoringStations: [
      {
        id: 'stn-azf-01',
        code: 'STN-AZF-CRATER',
        name: 'Shed 221 Blast Crater Rim Array',
        locationDescription: 'Ground zero detonation crater perimeter.',
        coordinates: [1.4270, 43.5690],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-azf-01',
        epoch: 'T_PLUS_1H',
        epochLabel: 'T+1h (Shock Plume Peak)',
        timestamp: '2001-09-21T11:15:00Z',
        stationId: 'stn-azf-01',
        stationCode: 'STN-AZF-CRATER',
        toxinId: 'AMMONIUM_NITRATE_BLAST',
        toxinName: 'Nitrogen Oxides (NO2 / NOx)',
        sampleMedium: 'AIR_PM2_5',
        sampleMediumLabel: 'Dense Brown Combustion Cloud',
        measuredValue: 1450.0,
        unit: 'ug/m³',
        baselineValue: 20.0,
        regulatoryLimit: 200.0,
        exceedanceRatio: 7.25,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'Chemiluminescence Spectrometry (EN 14211)',
        labAgency: 'ORAMIP Air Quality Surveillance Network',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-beirut-port-2020',
    title: 'Beirut Port Warehouse 12 Massive Ammonium Nitrate Detonation',
    locationName: 'Port of Beirut, Beirut, Lebanon',
    countryOrState: 'Lebanon',
    coordinates: [35.5190, 33.9015],
    detonationTimestamp: '2020-08-04T18:08:18Z',
    toxinId: 'AMMONIUM_NITRATE_BLAST',
    payloadKg: 2750000,
    windSpeedKts: 10,
    windDirectionDeg: 250,
    stabilityClass: 'C',
    sourceContext: 'Detonation of 2,750 tons of unmaintained ammonium nitrate in Hangar 12 produced a supersonic spherical condensation cloud and dense red nitrogen dioxide plume.',
    verifiedAgency: 'Lebanese Red Cross / UN OCHA Emergency Response',
    isRealEvent: true,
    scenarioCategory: 'INDUSTRIAL_CHEMICAL',
    siteHazardProfile: BEIRUT_PORT_SITE_PROFILE,
    monitoringStations: [
      {
        id: 'stn-bei-01',
        code: 'STN-BEIRUT-SILO',
        name: 'Grain Silo Base Observation Array',
        locationDescription: 'Epicenter adjacent to Hangar 12 crater.',
        coordinates: [35.5180, 33.9020],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-bei-01',
        epoch: 'T_PLUS_1H',
        epochLabel: 'T+1h (Post-Blast Air)',
        timestamp: '2020-08-04T19:00:00Z',
        stationId: 'stn-bei-01',
        stationCode: 'STN-BEIRUT-SILO',
        toxinId: 'AMMONIUM_NITRATE_BLAST',
        toxinName: 'Nitrogen Dioxide (NO2)',
        sampleMedium: 'AIR_PM2_5',
        sampleMediumLabel: 'Toxic Shock Cloud Residue',
        measuredValue: 3800.0,
        unit: 'ug/m³',
        baselineValue: 25.0,
        regulatoryLimit: 200.0,
        exceedanceRatio: 19.0,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'Chemiluminescent Gas Analysis',
        labAgency: 'American University of Beirut Atmospheric Lab',
        qaValidated: true
      }
    ]
  },
  {
    id: 'evt-libby-asbestos-1990',
    title: 'Libby Amphibole Asbestos Public Health Emergency & Mine Waste',
    locationName: 'Libby, Lincoln County, Montana, USA',
    countryOrState: 'Montana, USA',
    coordinates: [-115.5565, 48.3930],
    detonationTimestamp: '1990-06-15T12:00:00Z',
    toxinId: 'ASBESTOS_TREMOLITE',
    payloadKg: 85000,
    windSpeedKts: 11,
    windDirectionDeg: 210,
    stabilityClass: 'D',
    sourceContext: 'Strip mining of vermiculite contaminated with toxic amphibole asbestos spread fibers throughout the valley, leading to catastrophic rates of asbestosis and mesothelioma.',
    verifiedAgency: 'EPA Region 8 / Agency for Toxic Substances and Disease Registry (ATSDR)',
    isRealEvent: true,
    scenarioCategory: 'MINING_SUPERFUND',
    siteHazardProfile: LIBBY_ASBESTOS_SITE_PROFILE,
    monitoringStations: [
      {
        id: 'stn-lib-01',
        code: 'STN-ZONOLITE-MINE',
        name: 'Zonolite Mountain Tailings Station',
        locationDescription: 'Mine crest and Rainy Creek tailing impoundment array.',
        coordinates: [-115.4850, 48.4720],
        stationType: 'GROUND_ZERO_BERM'
      }
    ],
    ongoingTestingData: [
      {
        id: 'read-lib-01',
        epoch: 'T_PLUS_24H',
        epochLabel: 'T+24h (Valley Dust Audit)',
        timestamp: '1990-06-16T12:00:00Z',
        stationId: 'stn-lib-01',
        stationCode: 'STN-ZONOLITE-MINE',
        toxinId: 'ASBESTOS_TREMOLITE',
        toxinName: 'Libby Amphibole Asbestos',
        sampleMedium: 'AIR_PM2_5',
        sampleMediumLabel: 'Suspended Mineral Dust Filter',
        measuredValue: 1.85,
        unit: 'ug/m³',
        baselineValue: 0.00001,
        regulatoryLimit: 0.01,
        exceedanceRatio: 185.0,
        status: 'EXCEEDS_LETHAL',
        analyticalMethod: 'Transmission Electron Microscopy (TEM / ISO 10312)',
        labAgency: 'EPA National Asbestos Technical Center',
        qaValidated: true
      }
    ]
  }
];
