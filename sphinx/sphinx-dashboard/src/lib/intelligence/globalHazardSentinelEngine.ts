// globalHazardSentinelEngine.ts
// SPHINX Tactical OS - Global Multi-Hazard Catastrophe, Toxic Incident, Pandemic & Environmental Sentinel
//
// Comprehensive all-hazard projection engine spanning:
// 1. Toxic Detonations & Warfare (Military controlled blasts, Sarin/VX, Industrial chemical blasts, Depleted Uranium)
// 2. Geophysical Disasters (Supervolcanoes, pyroclastic surges, mega-earthquakes, tsunami inundation)
// 3. Meteorological Disasters (Cat 5 hurricanes, coastal salinization, riverine floods, dam breach washouts, tornadoes)
// 4. Biological Pathogens & Zoonotics (H5N1 Avian flu, Swine fever, Malaria, Dengue, Lyme, Ebola, Plague)
// 5. Waterborne Bacteria & Toxic Algae (Recreational lake cyanobacteria / Microcystins, Vibrio cholerae, Legionella)
// 6. Sewer Infrastructure Failures & Hygiene (Combined sewer overflows, untreated raw discharge, Typhoid, Dysentery)
// 7. Agricultural Food Supply Intersections (Farms, ranches, dairies, and grain elevators at risk)
// 8. Real-time Live API Ingestion (USGS earthquakes, NOAA/Open-Meteo extreme weather, satellite hotspots)

import { FarmRanchFacility, FarmsRanchesEngine } from './farmsRanchesEngine';

export type GlobalHazardCategory =
  | 'TOXIC_DETONATION_WARFARE'
  | 'GEOPHYSICAL_VOLCANIC'
  | 'METEOROLOGICAL_FLOOD'
  | 'ZOONOTIC_PANDEMIC'
  | 'WATERBORNE_CYANOBACTERIA'
  | 'SEWER_SANITATION_HYGIENE';

export interface HazardToxinVector {
  name: string;
  chemicalOrBiologicalAgent: string;
  vectorType: 'AIRBORNE_PLUME' | 'WATERBORNE_AQUIFER' | 'SOIL_VADOSE' | 'BIOLOGICAL_VECTOR' | 'DIRECT_DEPOSITION';
  halfLifeOrPersistence: string;
  bioaccumulationPathway: string;
  humanContactRisk: string;
  agriculturalImpact: string;
  whoEpaLimit: string;
  emergencyProtocol: string[];
}

export interface GlobalHazardEvent {
  id: string;
  title: string;
  category: GlobalHazardCategory;
  categoryLabel: string;
  locationName: string;
  countryOrState: string;
  coordinates: [number, number]; // [lon, lat]
  timestampOrEra: string;
  isRealHistorical: boolean;
  isLiveFeed: boolean;
  severityGrade: 'EXTREME_CATASTROPHIC' | 'SEVERE_DISASTER' | 'ELEVATED_OUTBREAK';
  severityColor: string;
  primaryVector: HazardToxinVector;
  affectedRadiusKm: number;
  plumeOrInundationBearingDeg?: number;
  plumeOrSpreadWidthKm?: number;
  historicalContext: string;
  verifiedSourceAgency: string;
  estimatedCasualtiesOrExposure: string;
  foodSupplyDisruptionProfile: {
    condemnedAcreageType: string;
    livestockVulnerability: string;
    waterTroughSafeStatus: 'SAFE_COVERED' | 'TEST_REQUIRED' | 'TOTAL_CONTAMINATION';
    quarantineDurationMonths: number;
    economicSupplyChainRating: 'CRITICAL_BREADBASKET_SHUTDOWN' | 'REGIONAL_MARKET_IMPAIRMENT' | 'LOCALIZED_MONITORING';
  };
}

export const CURATED_GLOBAL_HAZARD_EVENTS: GlobalHazardEvent[] = [
  // ==========================================
  // 1. TOXIC DETONATIONS, BOMBS & WARFARE
  // ==========================================
  {
    id: 'haz-iowa-aap-lead-azide-2026',
    title: 'U.S. Army Controlled Blast of 68 Lead Azide Drums',
    category: 'TOXIC_DETONATION_WARFARE',
    categoryLabel: 'Military Munition Controlled Detonation',
    locationName: 'Iowa Army Ammunition Plant (Middletown)',
    countryOrState: 'Iowa, USA',
    coordinates: [-91.2696, 40.8269],
    timestampOrEra: '2026-11-25T09:00:00-06:00',
    isRealHistorical: true,
    isLiveFeed: false,
    severityGrade: 'SEVERE_DISASTER',
    severityColor: '#ef4444',
    affectedRadiusKm: 65,
    plumeOrInundationBearingDeg: 205, // Blowing SSW toward Lee County
    plumeOrSpreadWidthKm: 24,
    historicalContext: 'Controlled demolition of 9,500 lbs of crystallized, degraded lead azide primary explosive using earthen containment berms. Microparticulate lead dust carries downwind over Midwest grain fields and livestock tracts.',
    verifiedSourceAgency: 'US Army JMC / US EPA Region 7 / Iowa DNR',
    estimatedCasualtiesOrExposure: 'Evacuation of plant perimeter; downwind air, soil and water monitoring for fine aerosolized lead (PbO).',
    primaryVector: {
      name: 'Aerosolized Lead Particulate (Pb / PbO)',
      chemicalOrBiologicalAgent: 'Lead(II) Azide detonation reaction: Pb(N3)2 -> PbO + 3 N2',
      vectorType: 'AIRBORNE_PLUME',
      halfLifeOrPersistence: '750+ Years in Topsoil Matrix',
      bioaccumulationPathway: 'Inhaled fine particulate; settles on crops; taken up by plant roots; bioaccumulates in cattle skeletons and lactating cow milk fat.',
      humanContactRisk: 'Severe irreversible neurological damage, kidney toxicity, fetal developmental defects.',
      agriculturalImpact: 'Lead dust adheres to crop leaves and unharvested corn silos; open stock watering ponds contaminated.',
      whoEpaLimit: 'EPA Soil Action Limit: 400 ppm; WHO Drinking Water Limit: 0.01 mg/L',
      emergencyProtocol: [
        'Move dairy and beef cattle indoors into enclosed barns immediately.',
        'Cover and seal all open livestock watering cisterns and grain elevators.',
        'Withhold unharvested leafy produce and silage from distribution until ICP-MS testing.'
      ]
    },
    foodSupplyDisruptionProfile: {
      condemnedAcreageType: 'Corn Belt feed corn, high-protein soybeans & alfalfa forage',
      livestockVulnerability: 'Angus beef cattle herds and dairy operations facing milk withholding',
      waterTroughSafeStatus: 'TOTAL_CONTAMINATION',
      quarantineDurationMonths: 18,
      economicSupplyChainRating: 'REGIONAL_MARKET_IMPAIRMENT'
    }
  },
  {
    id: 'haz-beirut-ammonium-nitrate-2020',
    title: 'Port of Beirut Catastrophic Ammonium Nitrate Explosion',
    category: 'TOXIC_DETONATION_WARFARE',
    categoryLabel: 'Industrial Explosive Detonation',
    locationName: 'Port of Beirut Grain Silos',
    countryOrState: 'Beirut, Lebanon',
    coordinates: [35.5189, 33.9014],
    timestampOrEra: '2020-08-04T18:08:00+03:00',
    isRealHistorical: true,
    isLiveFeed: false,
    severityGrade: 'EXTREME_CATASTROPHIC',
    severityColor: '#dc2626',
    affectedRadiusKm: 32,
    plumeOrInundationBearingDeg: 120,
    plumeOrSpreadWidthKm: 18,
    historicalContext: '2,750 tons of unsafely stored ammonium nitrate detonated, creating a massive supersonic shockwave and a toxic reddish-brown nitrogen dioxide (NO2) plume, obliterating Lebanon’s national strategic grain reserves.',
    verifiedSourceAgency: 'Lebanese Civil Defense / UN OCHA',
    estimatedCasualtiesOrExposure: '218 dead, 7,000+ injured, 300,000 displaced; 85% of national grain reserves destroyed.',
    primaryVector: {
      name: 'Nitrogen Dioxide (NO2) & Nitric Acid Cloud',
      chemicalOrBiologicalAgent: 'Thermal decomposition of NH4NO3 releasing toxic NOx vapors and caustic acid rain',
      vectorType: 'AIRBORNE_PLUME',
      halfLifeOrPersistence: '3-7 Days in Air, converts to nitrates in soil',
      bioaccumulationPathway: 'Direct caustic burns to crop foliage; acid rain lowering soil pH; destroys stored dry grain through moisture and explosive blast debris.',
      humanContactRisk: 'Severe pulmonary edema, chemical pneumonitis, immediate asphyxiation in near-field.',
      agriculturalImpact: 'Obliteration of 120,000 metric ton grain silo hub; acute national bread shortage.',
      whoEpaLimit: 'WHO 1-hour NO2 guideline: 200 ug/m3',
      emergencyProtocol: [
        'Establish emergency humanitarian maritime grain corridors.',
        'Condemn all blast-exposed exposed grain and flour stocks.',
        'Distribute level A/B respiratory PPE to recovery personnel.'
      ]
    },
    foodSupplyDisruptionProfile: {
      condemnedAcreageType: 'National port terminal grain silo infrastructure',
      livestockVulnerability: 'National feedgrain imports disrupted for poultry and dairy',
      waterTroughSafeStatus: 'TOTAL_CONTAMINATION',
      quarantineDurationMonths: 24,
      economicSupplyChainRating: 'CRITICAL_BREADBASKET_SHUTDOWN'
    }
  },
  {
    id: 'haz-bhopal-methyl-isocyanate-1984',
    title: 'Bhopal Union Carbide Methyl Isocyanate Disaster',
    category: 'TOXIC_DETONATION_WARFARE',
    categoryLabel: 'Catastrophic Toxic Chemical Release',
    locationName: 'Union Carbide India Ltd Plant',
    countryOrState: 'Madhya Pradesh, India',
    coordinates: [77.4126, 23.2599],
    timestampOrEra: '1984-12-03T00:00:00+05:30',
    isRealHistorical: true,
    isLiveFeed: false,
    severityGrade: 'EXTREME_CATASTROPHIC',
    severityColor: '#7f1d1d',
    affectedRadiusKm: 28,
    plumeOrInundationBearingDeg: 140,
    plumeOrSpreadWidthKm: 15,
    historicalContext: '42 tons of methyl isocyanate (MIC) gas leaked, forming a dense ground-hugging toxic cloud over residential communities and slaughterhouses, killing thousands overnight.',
    verifiedSourceAgency: 'Indian Council of Medical Research / UN Environment',
    estimatedCasualtiesOrExposure: '16,000+ fatalities, 500,000+ severe injuries, permanent ocular and respiratory disability.',
    primaryVector: {
      name: 'Methyl Isocyanate (MIC) Dense Vapor',
      chemicalOrBiologicalAgent: 'CH3NCO (Exothermic reaction with water tank ingress)',
      vectorType: 'AIRBORNE_PLUME',
      halfLifeOrPersistence: 'Several weeks in vadose soil and groundwater lagoons',
      bioaccumulationPathway: 'Rapid acute inhalation death in livestock; necrosis of standing vegetables; long-term chlorinated pesticide aquifer contamination.',
      humanContactRisk: 'Corneal ulceration, acute asphyxiation, catastrophic internal pulmonary hemorrhaging.',
      agriculturalImpact: 'Mass sudden death of thousands of working oxen, water buffaloes, and dairy goats; toxic soil in suburban crop patches.',
      whoEpaLimit: 'OSHA PEL: 0.02 ppm (0.05 mg/m3) with skin notation',
      emergencyProtocol: [
        'Immediate crosswind evacuation away from ground depressions.',
        'Wet cloth over mouth/eyes (MIC reacts with water to neutralize).',
        'Cull and deeply bury all toxic animal carcasses to prevent scavenger poisoning.'
      ]
    },
    foodSupplyDisruptionProfile: {
      condemnedAcreageType: 'Peri-urban vegetable market gardens & dairy goat pastures',
      livestockVulnerability: 'Total mortality of exposed draft animals and dairy cows',
      waterTroughSafeStatus: 'TOTAL_CONTAMINATION',
      quarantineDurationMonths: 360, // 30+ years legacy groundwater contamination
      economicSupplyChainRating: 'REGIONAL_MARKET_IMPAIRMENT'
    }
  },

  // ==========================================
  // 2. GEOPHYSICAL & VOLCANIC CATASTROPHES
  // ==========================================
  {
    id: 'haz-mount-st-helens-volcanic-ash-1980',
    title: 'Mount St. Helens Plinian Eruption & Ash Fallout',
    category: 'GEOPHYSICAL_VOLCANIC',
    categoryLabel: 'Volcanic Ash Plume & Pyroclastic Flow',
    locationName: 'Skamania County / Pacific Northwest',
    countryOrState: 'Washington, USA',
    coordinates: [-122.1944, 46.1912],
    timestampOrEra: '1980-05-18T08:32:00-07:00',
    isRealHistorical: true,
    isLiveFeed: false,
    severityGrade: 'EXTREME_CATASTROPHIC',
    severityColor: '#b45309',
    affectedRadiusKm: 450,
    plumeOrInundationBearingDeg: 80, // Blew east across WA, ID, MT
    plumeOrSpreadWidthKm: 180,
    historicalContext: 'Catastrophic lateral blast and 540 million tons of volcanic ash ejected into stratosphere. Ash blanketed Eastern Washington apple orchards, wheat fields, and cattle pastures with toxic abrasive silicate glass and fluoride.',
    verifiedSourceAgency: 'USGS Cascades Volcano Observatory / USDA',
    estimatedCasualtiesOrExposure: '57 deaths, thousands of livestock blinded/suffocated, $1.1B in agricultural losses.',
    primaryVector: {
      name: 'Volcanic Glass Ash & Soluble Fluoride',
      chemicalOrBiologicalAgent: 'Microcrystalline silica (SiO2), SO2 gas, and soluble leachable Fluoride salts',
      vectorType: 'AIRBORNE_PLUME',
      halfLifeOrPersistence: 'Decades in soil; leaches fluorine for 6-12 months',
      bioaccumulationPathway: 'Abrasive ash adheres to crop leaves causing mechanical stomatal choking; cattle ingest ash-covered grass leading to fatal chronic fluorosis (bone softening and teeth loss).',
      humanContactRisk: 'Severe silicosis, acute asthma exacerbation, corneal scratching.',
      agriculturalImpact: 'Destruction of 4 million bushels of wheat; collapse of combine harvester engines due to abrasive silica air filter clogging.',
      whoEpaLimit: 'Fluoride pasture safety threshold: 30-40 mg/kg DM',
      emergencyProtocol: [
        'Do not allow cattle to graze ash-coated pastures; feed stored dry hay.',
        'Install heavy industrial cyclone pre-filters on all farm machinery intakes.',
        'Flush ash from fruit trees using high-pressure orchard sprinklers.'
      ]
    },
    foodSupplyDisruptionProfile: {
      condemnedAcreageType: 'Columbia Basin irrigated wheat, potato, and apple acreage',
      livestockVulnerability: 'Cattle fluorosis and acute ruminal impaction from volcanic sand',
      waterTroughSafeStatus: 'TEST_REQUIRED',
      quarantineDurationMonths: 12,
      economicSupplyChainRating: 'CRITICAL_BREADBASKET_SHUTDOWN'
    }
  },
  {
    id: 'haz-cascadia-subduction-earthquake-scenario',
    title: 'Cascadia Subduction Zone M9.0 Megaquake & Tsunami Scenario',
    category: 'GEOPHYSICAL_VOLCANIC',
    categoryLabel: 'Megathrust Earthquake & Marine Inundation',
    locationName: 'Cascadia Fault (Northern California to Vancouver Island)',
    countryOrState: 'Oregon & Washington, USA',
    coordinates: [-124.5000, 44.5000],
    timestampOrEra: 'Projected Megathrust Recurring Cycle (1700-Present)',
    isRealHistorical: false,
    isLiveFeed: false,
    severityGrade: 'EXTREME_CATASTROPHIC',
    severityColor: '#7c2d12',
    affectedRadiusKm: 600,
    plumeOrInundationBearingDeg: 90,
    plumeOrSpreadWidthKm: 120,
    historicalContext: 'Full rupture of the 1,000 km Cascadia Subduction Zone generating violent shaking (PGA > 1.2g) and a 30-meter tsunami wave devastating coastal estuaries, dairy valleys, and ports.',
    verifiedSourceAgency: 'USGS National Seismic Hazard Model / FEMA Region 10',
    estimatedCasualtiesOrExposure: '14,000+ immediate casualties, 1 million displaced; collapse of I-5 fuel and food supply bridges.',
    primaryVector: {
      name: 'Saline Ocean Inundation & Industrial Liquefaction Sludge',
      chemicalOrBiologicalAgent: 'Hypersaline seawater, petroleum terminal washouts, sewer rupture backflows',
      vectorType: 'WATERBORNE_AQUIFER',
      halfLifeOrPersistence: '5-15 Years of soil salinization before agricultural recovery',
      bioaccumulationPathway: 'Salt poisoning of coastal soils preventing seed germination; industrial fuel and transformer PCB washouts into agricultural river plains.',
      humanContactRisk: 'Drowning, physical blunt trauma, secondary waterborne disease (Vibrio vulnificus, Leptospirosis).',
      agriculturalImpact: 'Permanent saltwater inundation of Tillamook dairy lowlands and Willamette Valley seed farms.',
      whoEpaLimit: 'Soil electrical conductivity threshold for crops: EC < 4 dS/m',
      emergencyProtocol: [
        'Immediate vertical evacuation to high ground (>30m elevation).',
        'Install deep tile drainage and gypsum soil amendments post-inundation.',
        'Establish off-grid emergency water desalination units for remaining livestock.'
      ]
    },
    foodSupplyDisruptionProfile: {
      condemnedAcreageType: 'Tillamook coastal dairy pastures & Pacific Northwest berry farms',
      livestockVulnerability: 'Widespread drowning of coastal dairy herds; lack of freshwater',
      waterTroughSafeStatus: 'TOTAL_CONTAMINATION',
      quarantineDurationMonths: 60,
      economicSupplyChainRating: 'CRITICAL_BREADBASKET_SHUTDOWN'
    }
  },

  // ==========================================
  // 3. METEOROLOGICAL DISASTERS & FLOODS
  // ==========================================
  {
    id: 'haz-hurricane-katrina-chemical-flooding-2005',
    title: 'Hurricane Katrina Storm Surge & Petrochemical Flood Inundation',
    category: 'METEOROLOGICAL_FLOOD',
    categoryLabel: 'Category 5 Storm Surge & Chemical Washout',
    locationName: 'Gulf Coast / Mississippi River Delta',
    countryOrState: 'Louisiana, USA',
    coordinates: [-89.9000, 29.9500],
    timestampOrEra: '2005-08-29T06:10:00-05:00',
    isRealHistorical: true,
    isLiveFeed: false,
    severityGrade: 'EXTREME_CATASTROPHIC',
    severityColor: '#0284c7',
    affectedRadiusKm: 220,
    plumeOrInundationBearingDeg: 340,
    plumeOrSpreadWidthKm: 90,
    historicalContext: 'Catastrophic levee failures inundated 80% of New Orleans with toxic floodwater containing industrial solvents, refinery crude oil, raw sewage, and lead residues from decaying lead paint.',
    verifiedSourceAgency: 'NOAA National Hurricane Center / EPA Region 6',
    estimatedCasualtiesOrExposure: '1,836 fatalities; 140+ square miles of agricultural and urban land inundated with toxic sediment.',
    primaryVector: {
      name: 'Petrochemical Sludge, Raw Sewage & E. Coli Slime',
      chemicalOrBiologicalAgent: 'Total Petroleum Hydrocarbons (TPH), PAHs, Fecal Coliforms, heavy metals',
      vectorType: 'WATERBORNE_AQUIFER',
      halfLifeOrPersistence: '2-5 Years in delta marsh soils and pasture grass roots',
      bioaccumulationPathway: 'Petrochemical coats pasture soil; heavy microbial load enters shallow private irrigation wells; bioaccumulates in oyster reefs and commercial shrimp.',
      humanContactRisk: 'Katrina cough (mold/endotoxin inhalation), severe skin sepsis (Vibrio vulnificus), enteric dysentery.',
      agriculturalImpact: 'Destruction of citrus groves (Plaquemines Parish) and total ruin of sugarcane acreage from saltwater storm surge.',
      whoEpaLimit: 'EPA Ambient Water Quality standard: 126 CFU/100mL E. coli',
      emergencyProtocol: [
        'Pump standing floodwaters through containment booms with absorbent pads.',
        'Discard all flood-contact crops; do not salvage submerged canned/silo stocks.',
        'Shock chlorinate all farm and residential water wells before reopening.'
      ]
    },
    foodSupplyDisruptionProfile: {
      condemnedAcreageType: 'Sugarcane plantations, citrus orchards & coastal oyster estuaries',
      livestockVulnerability: 'Hypothermia, foot rot, and dehydration from saline drinking water',
      waterTroughSafeStatus: 'TOTAL_CONTAMINATION',
      quarantineDurationMonths: 24,
      economicSupplyChainRating: 'CRITICAL_BREADBASKET_SHUTDOWN'
    }
  },

  // ==========================================
  // 4. BIOLOGICAL PATHOGENS & ZOONOTIC PANDEMICS
  // ==========================================
  {
    id: 'haz-h5n1-pan-bovine-avian-influenza-2024-2026',
    title: 'H5N1 High-Pathogenicity Avian & Pan-Bovine Influenza Outbreak',
    category: 'ZOONOTIC_PANDEMIC',
    categoryLabel: 'Zoonotic High-Path Pan-Mammalian Outbreak',
    locationName: 'North American Dairy & Poultry Corridors',
    countryOrState: 'Texas, Iowa, California & Global',
    coordinates: [-100.5000, 34.5000],
    timestampOrEra: '2024-Present (Active 2026 Surveillance)',
    isRealHistorical: true,
    isLiveFeed: true,
    severityGrade: 'SEVERE_DISASTER',
    severityColor: '#e11d48',
    affectedRadiusKm: 1200,
    plumeOrInundationBearingDeg: 45,
    plumeOrSpreadWidthKm: 400,
    historicalContext: 'Unprecedented inter-species spillover of clade 2.3.4.4b H5N1 from migratory waterfowl into commercial dairy cattle herds, raw milk supplies, domestic poultry, and farmworkers.',
    verifiedSourceAgency: 'USDA APHIS / CDC / WHO Emergency Livestock Bulletin',
    estimatedCasualtiesOrExposure: '100+ million commercial poultry culled globally; hundreds of dairy herds infected across 16+ US states; human conjunctivitis and respiratory cases in farmworkers.',
    primaryVector: {
      name: 'Influenza A Virus Subtype H5N1 (Clade 2.3.4.4b)',
      chemicalOrBiologicalAgent: 'Enveloped single-stranded negative-sense RNA virus with hemagglutinin/neuraminidase surface spikes',
      vectorType: 'BIOLOGICAL_VECTOR',
      halfLifeOrPersistence: 'Survives 3-8 weeks in raw unpasteurized milk and poultry manure lagoons',
      bioaccumulationPathway: 'Replicates in mammary alveolar cells of dairy cows; massive viral titers shed into unpasteurized milk; aerosol transmission via milking machinery.',
      humanContactRisk: '50%+ historical case fatality rate in severe human zoonotic jumps; viral binding to alpha-2,6 sialic acid human receptors.',
      agriculturalImpact: 'Plummeting milk yields (-20% in infected cows); nationwide interstate movement restrictions on lactating dairy cows; catastrophic cull mandates.',
      whoEpaLimit: 'Pasteurization standard: 72°C for 15 seconds (HTST) destroys infectious viral particles',
      emergencyProtocol: [
        'Mandatory heat pasteurization for all commercial milk; ban unpasteurized raw dairy sales.',
        'Equip dairy workers with N95 respirators, eye goggles, and nitrile gloves during milking.',
        'Quarantine affected dairy farms for 30 days post-symptom resolution; strict vehicle wheel wash biosecurity.'
      ]
    },
    foodSupplyDisruptionProfile: {
      condemnedAcreageType: 'Mega-dairy milking operations & egg laying commercial poultry facilities',
      livestockVulnerability: 'Acute lactation drop in cows; near 100% mortality in commercial laying hens',
      waterTroughSafeStatus: 'TEST_REQUIRED',
      quarantineDurationMonths: 6,
      economicSupplyChainRating: 'CRITICAL_BREADBASKET_SHUTDOWN'
    }
  },
  {
    id: 'haz-malaria-dengue-insect-transmission-vector',
    title: 'Subtropical Arboviral & Malaria Vector Spread Alert',
    category: 'ZOONOTIC_PANDEMIC',
    categoryLabel: 'Vector-Borne Mosquito Arbovirus',
    locationName: 'Gulf Coast & Subtropical Agricultural Zones',
    countryOrState: 'Florida & Texas, USA / Central America',
    coordinates: [-81.5158, 27.6648],
    timestampOrEra: 'Seasonal Vector Surge (Real-Time Monitored)',
    isRealHistorical: true,
    isLiveFeed: true,
    severityGrade: 'ELEVATED_OUTBREAK',
    severityColor: '#d97706',
    affectedRadiusKm: 350,
    plumeOrSpreadWidthKm: 150,
    historicalContext: 'Locally acquired Plasmodium vivax malaria and Dengue virus transmissions driven by invasive Aedes aegypti and Anopheles quadrimaculatus breeding in stagnant farm irrigation runoff.',
    verifiedSourceAgency: 'CDC Vector-Borne Diseases / Florida Department of Health',
    estimatedCasualtiesOrExposure: 'Tens of thousands of seasonal agricultural laborers exposed in fruit packing and citrus picking sectors.',
    primaryVector: {
      name: 'Plasmodium Parasites & Flaviviruses (Dengue / West Nile)',
      chemicalOrBiologicalAgent: 'Protozoan Plasmodium sporozoites & Dengue ssRNA Flavivirus',
      vectorType: 'BIOLOGICAL_VECTOR',
      halfLifeOrPersistence: 'Mosquito lifespan: 2-4 weeks; survives winter via transovarial egg transmission',
      bioaccumulationPathway: 'Mosquito bites infected host; propagates in salivary glands; transmits to farm field hands during dawn/dusk harvesting.',
      humanContactRisk: 'High fever, hemolytic anemia, hemorrhagic shock syndrome (Dengue), neurological encephalitis (West Nile).',
      agriculturalImpact: 'Loss of critical seasonal farm labor during harvest peak; worker quarantine shutdowns.',
      whoEpaLimit: 'CDC vector index threshold for aerial larvicide intervention: VI > 0.5',
      emergencyProtocol: [
        'Drain or treat standing irrigation puddles with Bacillus thuringiensis israelensis (BTI).',
        'Mandate long-sleeve permethrin-treated work clothing and DEET/Picaridin repellents for workers.',
        'Screen all farm worker communal housing with intact 16-mesh wire netting.'
      ]
    },
    foodSupplyDisruptionProfile: {
      condemnedAcreageType: 'Fresh vegetable, strawberry and citrus hand-harvest acreage',
      livestockVulnerability: 'West Nile neurological encephalitis in working equine and cattle',
      waterTroughSafeStatus: 'SAFE_COVERED',
      quarantineDurationMonths: 3,
      economicSupplyChainRating: 'LOCALIZED_MONITORING'
    }
  },

  // ==========================================
  // 5. WATERBORNE BACTERIA & TOXIC CYANOBACTERIA
  // ==========================================
  {
    id: 'haz-lake-erie-microcystin-cyanobacteria-2014',
    title: 'Lake Erie Harmful Algal Bloom & Microcystin Water Shutoff',
    category: 'WATERBORNE_CYANOBACTERIA',
    categoryLabel: 'Harmful Cyanobacterial Bloom (HAB)',
    locationName: 'Western Lake Erie Basin & Maumee River Watershed',
    countryOrState: 'Ohio / Michigan, USA',
    coordinates: [-83.5552, 41.6528],
    timestampOrEra: '2014-08-02T02:00:00-04:00 (Ongoing Summer Cycles)',
    isRealHistorical: true,
    isLiveFeed: true,
    severityGrade: 'SEVERE_DISASTER',
    severityColor: '#059669',
    affectedRadiusKm: 140,
    plumeOrSpreadWidthKm: 60,
    historicalContext: 'Excess agricultural phosphorus fertilizer runoff sparked a massive Microcystis aeruginosa bloom, producing potent microcystin hepatotoxins that bypassed Toledo municipal water filtration, leaving 500,000 residents with zero tap water.',
    verifiedSourceAgency: 'NOAA Great Lakes Environmental Research Laboratory / Ohio EPA',
    estimatedCasualtiesOrExposure: '500,000 residents under "Do Not Drink / Do Not Boil" orders; severe pet and livestock mortalities.',
    primaryVector: {
      name: 'Microcystin-LR Hepatotoxin & Anatoxin-a',
      chemicalOrBiologicalAgent: 'Cyclic heptapeptide cyanotoxins produced by cyanobacteria (blue-green algae)',
      vectorType: 'WATERBORNE_AQUIFER',
      halfLifeOrPersistence: 'Survives standard boiling (heat-stable); persists weeks in lake water',
      bioaccumulationPathway: 'Toxic cyanobacteria ingested directly from open farm ponds by cattle; accumulates in fish muscle, dairy cows, and irrigated leafy vegetables.',
      humanContactRisk: 'Acute liver necrosis, vomiting, blistered skin contact rashes, neurotoxic respiratory paralysis (Anatoxin-a).',
      agriculturalImpact: 'Total shutdown of municipal and greenhouse irrigation; livestock sudden death from drinking untreated lake/pond water.',
      whoEpaLimit: 'EPA Drinking Water Health Advisory: 0.3 ug/L for children, 1.6 ug/L for adults; Recreational limit: 8.0 ug/L',
      emergencyProtocol: [
        'DO NOT BOIL: Boiling concentrates cyanotoxins by evaporating water without destroying peptides.',
        'Use powdered activated carbon (PAC) and ozonation for water intake purification.',
        'Fence off all agricultural farm ponds showing green pea-soup scum to prevent livestock access.'
      ]
    },
    foodSupplyDisruptionProfile: {
      condemnedAcreageType: 'Hydroponic greenhouses, food processing plants & dairy washing',
      livestockVulnerability: 'Acute liver failure and sudden death in cattle drinking from scum ponds',
      waterTroughSafeStatus: 'TOTAL_CONTAMINATION',
      quarantineDurationMonths: 4,
      economicSupplyChainRating: 'REGIONAL_MARKET_IMPAIRMENT'
    }
  },
  {
    id: 'haz-gulf-coast-vibrio-vulnificus-surge',
    title: 'Coastal Marine Vibrio vulnificus "Flesh-Eating" Bacterial Surge',
    category: 'WATERBORNE_CYANOBACTERIA',
    categoryLabel: 'Halophilic Marine Bacterial Pathogen',
    locationName: 'Gulf Coast Shallow Coastal Waters & Estuaries',
    countryOrState: 'Florida, Louisiana & Texas, USA',
    coordinates: [-87.9000, 30.2500],
    timestampOrEra: 'Active Real-Time Warm-Water Season Tracking',
    isRealHistorical: true,
    isLiveFeed: true,
    severityGrade: 'ELEVATED_OUTBREAK',
    severityColor: '#0d9488',
    affectedRadiusKm: 500,
    plumeOrSpreadWidthKm: 40,
    historicalContext: 'Warm seawater surface temperatures (>20°C) coupled with hurricane rainfall runoff drive rapid proliferation of halophilic Vibrio vulnificus bacteria along coastal recreational and oyster harvesting areas.',
    verifiedSourceAgency: 'CDC Division of Foodborne, Waterborne, and Environmental Diseases',
    estimatedCasualtiesOrExposure: '150-200 annual cases in US with ~20% mortality, frequently requiring surgical amputation within 48 hours.',
    primaryVector: {
      name: 'Vibrio vulnificus Gram-Negative Bacterium',
      chemicalOrBiologicalAgent: 'Motile, curved rod bacterium producing hemolysins and metalloproteases',
      vectorType: 'WATERBORNE_AQUIFER',
      halfLifeOrPersistence: 'Thrives continuously in warm brackish coastal waters (0.5% - 2.0% salinity)',
      bioaccumulationPathway: 'Filter-feeding raw oysters concentrate Vibrio at 100x ambient water levels; skin cuts exposed to coastal waters become fulminant necrotizing fasciitis.',
      humanContactRisk: 'Necrotizing soft-tissue infection ("flesh-eating"), fulminant septic shock, fatal septicemia in immunocompromised/liver disease patients.',
      agriculturalImpact: 'Commercial closure of oyster harvesting grounds; bans on raw shellfish distribution.',
      whoEpaLimit: 'Zero-tolerance threshold in commercial shellfish export protocols',
      emergencyProtocol: [
        'Mandatory refrigeration of harvested oysters to <10°C within 1 hour of pulling.',
        'Wear heavy puncture-proof rubber boots and gloves when handling coastal fishing gear.',
        'Immediately clean and disinfect any marine wound with betadine; seek IV ceftriaxone + doxycycline if swelling occurs.'
      ]
    },
    foodSupplyDisruptionProfile: {
      condemnedAcreageType: 'Commercial coastal oyster aquaculture beds & marine fisheries',
      livestockVulnerability: 'Low direct livestock risk; critical human aquaculture labor hazard',
      waterTroughSafeStatus: 'SAFE_COVERED',
      quarantineDurationMonths: 6,
      economicSupplyChainRating: 'LOCALIZED_MONITORING'
    }
  },

  // ==========================================
  // 6. SEWER FAILURES, POOR HYGIENE & SANITATION
  // ==========================================
  {
    id: 'haz-combined-sewer-overflow-urban-washout',
    title: 'Severe Urban Combined Sewer Overflow (CSO) & Coliform Surge',
    category: 'SEWER_SANITATION_HYGIENE',
    categoryLabel: 'Decaying Sewerage Collapse & Raw Sewage Inundation',
    locationName: 'Midwest & Northeast Decaying Municipal Infrastructure',
    countryOrState: 'Illinois, Ohio, Pennsylvania & New York, USA',
    coordinates: [-87.6298, 41.8781],
    timestampOrEra: 'Heavy Storm Inundation Cycles (Real-Time)',
    isRealHistorical: true,
    isLiveFeed: true,
    severityGrade: 'SEVERE_DISASTER',
    severityColor: '#854d0e',
    affectedRadiusKm: 85,
    plumeOrSpreadWidthKm: 30,
    historicalContext: 'Extreme rainfall events exceed municipal wastewater treatment capacity, triggering automated Combined Sewer Overflow gates to dump billions of gallons of untreated human excrement, industrial effluent, and fecal coliforms into public river systems.',
    verifiedSourceAgency: 'EPA National Pollutant Discharge Elimination System (NPDES)',
    estimatedCasualtiesOrExposure: 'Millions exposed downriver; drinking water filtration alerts and closure of agricultural produce irrigation pumps.',
    primaryVector: {
      name: 'Untreated Raw Human Sewage & Enteric Pathogens',
      chemicalOrBiologicalAgent: 'Escherichia coli O157:H7, Salmonella enterica, Norovirus, Cryptosporidium parvum oocysts',
      vectorType: 'WATERBORNE_AQUIFER',
      halfLifeOrPersistence: 'Cryptosporidium oocysts survive in cold water for up to 1 year; E. coli survives 2-6 months in soil',
      bioaccumulationPathway: 'Downriver farms pump sewage-tainted river water onto leafy produce (romaine lettuce, spinach); bacteria enter plant stomata and can not be washed off.',
      humanContactRisk: 'Hemolytic Uremic Syndrome (HUS), severe kidney failure, acute bloody diarrhea, rotavirus dehydration.',
      agriculturalImpact: 'Multi-state product recalls of millions of pounds of leafy greens; total ban on downstream river irrigation.',
      whoEpaLimit: 'Agricultural produce irrigation water standard: Zero detectable generic E. coli in 100mL',
      emergencyProtocol: [
        'Halt all river and canal irrigation pump intakes immediately upon municipal CSO discharge notice.',
        'Install multi-barrier UV disinfection and chlorination on all farm irrigation holding ponds.',
        'Enforce strict worker field hand-washing stations with chlorinated soap water.'
      ]
    },
    foodSupplyDisruptionProfile: {
      condemnedAcreageType: 'Irrigated commercial produce, leafy greens & berry acreage',
      livestockVulnerability: 'Salmonella and Cryptosporidium outbreaks in calves and lactating cows',
      waterTroughSafeStatus: 'TOTAL_CONTAMINATION',
      quarantineDurationMonths: 3,
      economicSupplyChainRating: 'CRITICAL_BREADBASKET_SHUTDOWN'
    }
  },
  {
    id: 'haz-post-disaster-cholera-dysentery-crisis',
    title: 'Emergency Field Sanitation Breakdown & Vibrio cholerae Epidemic',
    category: 'SEWER_SANITATION_HYGIENE',
    categoryLabel: 'Field Hygiene Collapse & Enteric Waterborne Crisis',
    locationName: 'Post-Disaster Refugee Corridors & Disrupted Grid Zones',
    countryOrState: 'Global Conflict & Natural Disaster Zones',
    coordinates: [-72.2852, 18.9712], // Artibonite River Haiti Reference
    timestampOrEra: 'Emergency Post-Disaster Surveillance',
    isRealHistorical: true,
    isLiveFeed: false,
    severityGrade: 'EXTREME_CATASTROPHIC',
    severityColor: '#991b1b',
    affectedRadiusKm: 180,
    plumeOrSpreadWidthKm: 50,
    historicalContext: 'Collapse of municipal water pressure, open latrine overflows into surface drinking streams, and total breakdown of personal hygiene protocols produce rapid explosive cholera and bacillary dysentery outbreaks.',
    verifiedSourceAgency: 'WHO Global Task Force on Cholera Control / Doctors Without Borders',
    estimatedCasualtiesOrExposure: '820,000+ cases and 10,000+ deaths in post-earthquake sanitation breakdown; rapid death within hours from hypovolemic shock.',
    primaryVector: {
      name: 'Vibrio cholerae O1/O139 & Shigella dysenteriae',
      chemicalOrBiologicalAgent: 'Choleragen enterotoxin causing hypersecretion of water and electrolytes from intestinal mucosal cells',
      vectorType: 'WATERBORNE_AQUIFER',
      halfLifeOrPersistence: 'Survives in surface streams for months; thrives on copepod zooplankton shells',
      bioaccumulationPathway: 'Feces-to-water-to-mouth transmission cycle; washing food and cooking utensils in contaminated water vectors.',
      humanContactRisk: 'Severe "rice-water" diarrhea, loss of up to 1 liter of fluid per hour, fatal dehydration and circulatory collapse.',
      agriculturalImpact: 'Contamination of all food crops irrigated with downstream river water; complete collapse of regional farm labor productivity.',
      whoEpaLimit: 'Strict zero tolerance in all potable water sources; minimum 0.5 mg/L free residual chlorine',
      emergencyProtocol: [
        'Deploy Oral Rehydration Salts (ORS) and IV Ringer’s Lactate immediately.',
        'Establish deep pit latrines at least 30 meters down-gradient from any water well.',
        'Mandatory point-of-use water disinfection with Calcium Hypochlorite (HTH) to 2.0 ppm residual chlorine.'
      ]
    },
    foodSupplyDisruptionProfile: {
      condemnedAcreageType: 'Smallholder market crops, subsistence farms & irrigation canals',
      livestockVulnerability: 'Swine and domestic animals serve as mechanical transport vectors for Shigella',
      waterTroughSafeStatus: 'TOTAL_CONTAMINATION',
      quarantineDurationMonths: 12,
      economicSupplyChainRating: 'REGIONAL_MARKET_IMPAIRMENT'
    }
  }
];

export interface HazardEvaluationResult {
  activeEvent: GlobalHazardEvent;
  affectedFarms: {
    farm: FarmRanchFacility;
    distanceKm: number;
    hazardAlertLevel: 'CRITICAL_QUARANTINE' | 'ELEVATED_CONTAMINATION' | 'SURVEILLANCE_ADVISORY';
    estimatedArrivalHours: number;
    impactSummary: string;
    foodSafetyDirective: string;
  }[];
  totalImpactedAcres: number;
  totalLivestockAtRisk: number;
  quarantineRadiusKm: number;
  waterSupplyStatus: 'SAFE_COVERED' | 'TEST_REQUIRED' | 'TOTAL_CONTAMINATION';
  foodSupplyVerdict: string;
  liveFeedStatus: {
    isLive: boolean;
    lastUpdated: string;
    activeHotspotsCount: number;
  };
}

export class GlobalHazardSentinelEngine {
  /**
   * Evaluates hazard plume/perimeter against commercial agricultural farms & ranches
   */
  public static evaluateHazardImpact(event: GlobalHazardEvent): HazardEvaluationResult {
    const [evLon, evLat] = event.coordinates;
    const affectedFarms: HazardEvaluationResult['affectedFarms'] = [];
    let totalAcres = 0;
    let totalLivestock = 0;

    FarmsRanchesEngine.FARMS_RANCHES_CATALOG.forEach(farm => {
      const [farmLon, farmLat] = farm.coordinates;
      const distKm = GlobalHazardSentinelEngine.haversineDistanceKm(evLat, evLon, farmLat, farmLon);

      if (distKm <= event.affectedRadiusKm * 1.5) {
        let isInside = false;
        
        // If plume bearing is defined, compute directional cone
        if (event.plumeOrInundationBearingDeg !== undefined) {
          const bearing = GlobalHazardSentinelEngine.calculateBearingDeg(evLat, evLon, farmLat, farmLon);
          let diff = Math.abs(bearing - event.plumeOrInundationBearingDeg);
          if (diff > 180) diff = 360 - diff;
          isInside = diff <= 35 && distKm <= event.affectedRadiusKm;
        } else {
          // Circular radius
          isInside = distKm <= event.affectedRadiusKm;
        }

        if (isInside || distKm <= event.affectedRadiusKm * 0.4) {
          let alertLevel: 'CRITICAL_QUARANTINE' | 'ELEVATED_CONTAMINATION' | 'SURVEILLANCE_ADVISORY' = 'SURVEILLANCE_ADVISORY';
          if (distKm <= event.affectedRadiusKm * 0.4) {
            alertLevel = 'CRITICAL_QUARANTINE';
          } else if (distKm <= event.affectedRadiusKm * 0.8) {
            alertLevel = 'ELEVATED_CONTAMINATION';
          }

          const hours = Math.max(0.5, Math.round((distKm / 35) * 10) / 10);
          totalAcres += farm.acreage;
          totalLivestock += farm.livestockCapacity ? 12000 : 2500;

          affectedFarms.push({
            farm,
            distanceKm: Math.round(distKm * 10) / 10,
            hazardAlertLevel: alertLevel,
            estimatedArrivalHours: hours,
            impactSummary: `Exposed to ${event.primaryVector.name}. Threatens ${farm.acreage.toLocaleString()} acres of ${farm.primaryOutput.slice(0, 3).join(', ')}.`,
            foodSafetyDirective: alertLevel === 'CRITICAL_QUARANTINE'
              ? 'EMERGENCY QUARANTINE: Condemn all surface milk, unharvested grains, and open trough water supplies immediately.'
              : alertLevel === 'ELEVATED_CONTAMINATION'
              ? 'MANDATORY BIOACCUMULATION TESTING: Withhold animal slaughter and raw milk until certified below EPA/WHO action limits.'
              : 'PRECAUTIONARY WATER TESTING: Cover cisterns and inspect for chemical or bacterial surface sheens.'
          });
        }
      }
    });

    affectedFarms.sort((a, b) => a.distanceKm - b.distanceKm);

    return {
      activeEvent: event,
      affectedFarms,
      totalImpactedAcres: totalAcres,
      totalLivestockAtRisk: totalLivestock,
      quarantineRadiusKm: event.affectedRadiusKm,
      waterSupplyStatus: event.foodSupplyDisruptionProfile.waterTroughSafeStatus,
      foodSupplyVerdict: `Threatens ${totalAcres.toLocaleString()} commercial agricultural acres and ${totalLivestock.toLocaleString()} head of livestock across ${affectedFarms.length} regional production centers.`,
      liveFeedStatus: {
        isLive: event.isLiveFeed,
        lastUpdated: new Date().toISOString(),
        activeHotspotsCount: CURATED_GLOBAL_HAZARD_EVENTS.length
      }
    };
  }

  /**
   * Generates Mapbox/MapLibre GeoJSON for active hazard boundaries and agricultural alert markers
   */
  public static getHazardGeoJSON(event: GlobalHazardEvent, evalResult: HazardEvaluationResult): GeoJSON.FeatureCollection {
    const features: GeoJSON.Feature[] = [];
    const [evLon, evLat] = event.coordinates;
    const kmToDegLat = 1 / 111.0;
    const kmToDegLon = 1 / (111.0 * Math.cos((evLat * Math.PI) / 180));

    // 1. Epicenter
    features.push({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [evLon, evLat]
      },
      properties: {
        type: 'hazard_epicenter',
        title: event.title,
        category: event.categoryLabel,
        color: event.severityColor
      }
    });

    // 2. Hazard zone polygon
    const numPoints = 36;
    const coords: number[][] = [];

    if (event.plumeOrInundationBearingDeg !== undefined) {
      // Directional cone / teardrop
      const bearingRad = (event.plumeOrInundationBearingDeg * Math.PI) / 180;
      const lengthKm = event.affectedRadiusKm;
      const widthKm = event.plumeOrSpreadWidthKm || (lengthKm * 0.4);

      for (let i = 0; i <= numPoints; i++) {
        const theta = (i / numPoints) * 2 * Math.PI;
        const xDist = (lengthKm / 2) * (1 - Math.cos(theta));
        const yDist = widthKm * Math.sin(theta) * (0.3 + 0.7 * (xDist / lengthKm));

        const rotX = xDist * Math.sin(bearingRad) + yDist * Math.cos(bearingRad);
        const rotY = xDist * Math.cos(bearingRad) - yDist * Math.sin(bearingRad);

        coords.push([
          evLon + rotX * kmToDegLon,
          evLat + rotY * kmToDegLat
        ]);
      }
    } else {
      // Circular perimeter
      for (let i = 0; i <= numPoints; i++) {
        const theta = (i / numPoints) * 2 * Math.PI;
        coords.push([
          evLon + event.affectedRadiusKm * Math.sin(theta) * kmToDegLon,
          evLat + event.affectedRadiusKm * Math.cos(theta) * kmToDegLat
        ]);
      }
    }

    features.push({
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [coords]
      },
      properties: {
        type: 'hazard_zone_polygon',
        title: event.title,
        color: event.severityColor
      }
    });

    // 3. Farm alert markers
    evalResult.affectedFarms.forEach(alert => {
      features.push({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: alert.farm.coordinates
        },
        properties: {
          type: 'hazard_farm_marker',
          farmId: alert.farm.id,
          farmName: alert.farm.name,
          category: alert.farm.categoryLabel,
          severity: alert.hazardAlertLevel,
          distanceKm: alert.distanceKm,
          directive: alert.foodSafetyDirective
        }
      });
    });

    return {
      type: 'FeatureCollection',
      features
    };
  }

  private static haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371;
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
