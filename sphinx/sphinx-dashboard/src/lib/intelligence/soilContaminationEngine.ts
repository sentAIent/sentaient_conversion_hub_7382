// soilContaminationEngine.ts
// SPHINX Global Historical & Real-Time Soil Contamination Engine
// Combines:
//  1. Expanded Global Historical Soil Contamination Registry (every continent)
//  2. Live U.S. EPA FRS / Envirofacts (SEMS Superfund, TRIS, RCRAINFO, ACRES Brownfields)
//  3. Live USGS / EPA Water Quality Portal (lab-tested Soil & Sediment heavy metals & PFAS)
//  4. ISRIC SoilGrids v2.0 global 250m chemistry (pH, texture, SOC, CEC, bdod, N)
//  5. Open-Meteo real-time + 30-day ERA5 historical soil physics (4-depth moisture & temp)
//  6. Geochemical contaminant retention / leaching & runoff mobilization analyzer

import { haversineKm } from './stationTelemetryEngine';
import { GLOBAL_TOXIC_SITES } from './toxicSitesData';
import { getSoilIntelUrl } from '../apiConfig';

export type SoilRegion =
  | 'NORTH_AMERICA'
  | 'EUROPE'
  | 'ASIA'
  | 'AFRICA'
  | 'SOUTH_AMERICA'
  | 'OCEANIA'
  | 'ARCTIC_EURASIA';

export type SoilContaminantCategory =
  | 'HEAVY_METALS'
  | 'PFAS'
  | 'RADIOLOGICAL'
  | 'DIOXINS_PCBS'
  | 'SOLVENTS_PESTICIDES'
  | 'MINING_TAILINGS'
  | 'PETROLEUM_PAH';

export interface HistoricalSoilSite {
  id: string;
  name: string;
  country: string;
  region: SoilRegion;
  lat: number;
  lon: number;
  category: SoilContaminantCategory;
  era: string;
  status: string;
  primaryContaminants: string[];
  media: string[];
  summary: string;
  referenceUrl: string;
  distanceKm?: number;
}

export interface SoilReferencePortal {
  id: string;
  label: string;
  org: string;
  url: string;
  summary: string;
}

export const OFFICIAL_SOIL_PORTALS: SoilReferencePortal[] = [
  {
    id: 'epa-superfund',
    label: 'EPA Superfund & Envirofacts',
    org: 'U.S. EPA',
    url: 'https://www.epa.gov/superfund',
    summary: 'CERCLA NPL contaminated sites, SEMS records, TRI releases to land, and cleanup status.',
  },
  {
    id: 'wqp-portal',
    label: 'USGS / EPA Water Quality Portal',
    org: 'USGS / EPA',
    url: 'https://www.waterqualitydata.us/',
    summary: 'Direct federal & state lab results for soil, sediment, heavy metals, PCBs, and PFAS.',
  },
  {
    id: 'isric-soilgrids',
    label: 'ISRIC SoilGrids v2.0',
    org: 'ISRIC World Soil',
    url: 'https://soilgrids.org/',
    summary: 'Global 250m soil chemistry maps: pH, clay/sand/silt, organic carbon, CEC, and nitrogen.',
  },
  {
    id: 'esdac-lucas',
    label: 'ESDAC LUCAS Heavy Metals',
    org: 'EU JRC',
    url: 'https://esdac.jrc.ec.europa.eu/themes/heavy-metals',
    summary: 'European topsoil trace element surveys (As, Cd, Co, Cr, Cu, Ni, Pb, Sb, V, Zn, Hg).',
  },
  {
    id: 'eea-ie-portal',
    label: 'European Industrial Emissions Portal',
    org: 'EEA (ex E-PRTR)',
    url: 'https://industry.eea.europa.eu/',
    summary: 'Facility-level industrial pollutant releases to land, soil, air, and water across Europe.',
  },
  {
    id: 'forever-pollution',
    label: 'Forever Pollution Project (PFAS)',
    org: 'Investigative Map',
    url: 'https://foreverpollution.eu/',
    summary: 'Documented PFAS contamination and presumptive industrial/military hotspots across Europe.',
  },
  {
    id: 'fao-glosis',
    label: 'FAO GloSIS / HWSD v2.0',
    org: 'UN FAO',
    url: 'https://www.fao.org/global-soil-partnership/',
    summary: 'Global Soil Information System ontology, harmonized soil databases, and soil pollution reports.',
  },
  {
    id: 'us-nrc-spills',
    label: 'U.S. Coast Guard NRC Spill Reports',
    org: 'USCG / EPA',
    url: 'https://nrc.uscg.mil/',
    summary: 'National Response Center acute oil, chemical, and radiological release notifications.',
  },
  {
    id: 'gdacs-hazards',
    label: 'GDACS Disaster & Tech Alerts',
    org: 'UN / EC',
    url: 'https://www.gdacs.org/',
    summary: 'Global disaster coordination alerts including acute environmental/technological emergencies.',
  },
];

const INTERNATIONAL_AND_HISTORICAL_SITES: HistoricalSoilSite[] = [
  // Europe
  {
    id: 'soil-eu-seveso',
    name: 'Seveso Dioxin Contamination Zone',
    country: 'Italy',
    region: 'EUROPE',
    lat: 45.643,
    lon: 9.137,
    category: 'DIOXINS_PCBS',
    era: '1976 – Remediated Park',
    status: 'Capped / Monitored',
    primaryContaminants: ['TCDD (2,3,7,8-Dioxin)'],
    media: ['Topsoil', 'Subsoil'],
    summary: '1976 ICMESA chemical plant explosion contaminated ~18 km² with TCDD dioxin; topsoil excavated and entombed under Bosco delle Querce.',
    referenceUrl: 'https://esdac.jrc.ec.europa.eu/',
  },
  {
    id: 'soil-eu-chernobyl',
    name: 'Chernobyl Exclusion Zone',
    country: 'Ukraine',
    region: 'EUROPE',
    lat: 51.389,
    lon: 30.099,
    category: 'RADIOLOGICAL',
    era: '1986 – Active Restriction',
    status: 'Restricted Exclusion Zone',
    primaryContaminants: ['Cesium-137', 'Strontium-90', 'Plutonium-239', 'Americium-241'],
    media: ['Topsoil', 'Forest Litter', 'Groundwater'],
    summary: 'Persistent long-lived radionuclide deposition across 2,600 km² exclusion zone; elevated Cs-137 remains concentrated in upper forest soils.',
    referenceUrl: 'https://www.iaea.org/topics/chernobyl',
  },
  {
    id: 'soil-eu-copsa-mica',
    name: 'Copșa Mică Smelter Basin',
    country: 'Romania',
    region: 'EUROPE',
    lat: 46.115,
    lon: 24.228,
    category: 'HEAVY_METALS',
    era: '1939 – 2009 Legacy',
    status: 'Severe Legacy Topsoil',
    primaryContaminants: ['Lead (Pb)', 'Cadmium (Cd)', 'Zinc (Zn)', 'Copper (Cu)'],
    media: ['Topsoil', 'Agricultural Soil', 'River Sediment'],
    summary: 'Decades of carbon-black and non-ferrous smelting deposited heavy metals and soot across surrounding valleys.',
    referenceUrl: 'https://esdac.jrc.ec.europa.eu/themes/heavy-metals',
  },
  {
    id: 'soil-eu-zwijndrecht',
    name: 'Zwijndrecht / Antwerp PFOS Zone',
    country: 'Belgium',
    region: 'EUROPE',
    lat: 51.221,
    lon: 4.326,
    category: 'PFAS',
    era: '1970s – Active Remediation',
    status: 'Active Remediation & Advisories',
    primaryContaminants: ['PFOS', 'PFOA', 'PFAS'],
    media: ['Topsoil', 'Groundwater', 'Surface Runoff'],
    summary: 'Major industrial PFAS/PFOS soil contamination hotspot surrounding fluorochemical manufacturing near Antwerp.',
    referenceUrl: 'https://foreverpollution.eu/',
  },
  {
    id: 'soil-eu-veneto',
    name: 'Veneto Region (Miteni) PFAS Zone',
    country: 'Italy',
    region: 'EUROPE',
    lat: 45.502,
    lon: 11.404,
    category: 'PFAS',
    era: '1960s – 2018 Legacy',
    status: 'Active Monitoring',
    primaryContaminants: ['PFOA', 'PFOS', 'PFBA', 'C6O4'],
    media: ['Soil', 'Groundwater Aquifer', 'Irrigation Water'],
    summary: 'One of Europe’s largest fluorochemical soil and aquifer contamination zones affecting Vicenza, Verona, and Padua provinces.',
    referenceUrl: 'https://foreverpollution.eu/',
  },
  {
    id: 'soil-eu-avonmouth',
    name: 'Avonmouth / Severn Industrial Corridor',
    country: 'United Kingdom',
    region: 'EUROPE',
    lat: 51.503,
    lon: -2.697,
    category: 'HEAVY_METALS',
    era: '1920s – Present',
    status: 'Regulated / Monitored',
    primaryContaminants: ['Lead (Pb)', 'Zinc (Zn)', 'Cadmium (Cd)', 'Arsenic (As)'],
    media: ['Industrial Soil', 'Estuary Sediment'],
    summary: 'Historic non-ferrous smelter and heavy industrial port corridor along the Bristol Channel.',
    referenceUrl: 'https://industry.eea.europa.eu/',
  },

  // Asia
  {
    id: 'soil-as-minamata',
    name: 'Minamata Bay Legacy Mercury Site',
    country: 'Japan',
    region: 'ASIA',
    lat: 32.214,
    lon: 130.402,
    category: 'HEAVY_METALS',
    era: '1932 – 1968 (Capped 1990)',
    status: 'Dredged & Reclaimed Containment',
    primaryContaminants: ['Methylmercury (MeHg)', 'Inorganic Mercury'],
    media: ['Marine Sediment', 'Reclaimed Soil'],
    summary: 'Historic Chisso chemical discharge caused severe mercury sediment contamination; heavily contaminated mud was dredged and encapsulated.',
    referenceUrl: 'https://www.env.go.jp/en/chemi/hs/minamata2002/',
  },
  {
    id: 'soil-as-fukushima',
    name: 'Fukushima Difficult-to-Return Zone',
    country: 'Japan',
    region: 'ASIA',
    lat: 37.421,
    lon: 141.033,
    category: 'RADIOLOGICAL',
    era: '2011 – Ongoing Decontamination',
    status: 'Restricted / Decontamination',
    primaryContaminants: ['Cesium-137', 'Cesium-134'],
    media: ['Topsoil', 'Forest Floor'],
    summary: '2011 Daiichi accident deposited radiocesium across parts of Fukushima Prefecture requiring extensive topsoil stripping and storage.',
    referenceUrl: 'https://www.env.go.jp/en/chemi/rhm/basic-info/',
  },
  {
    id: 'soil-as-bhopal',
    name: 'Bhopal Legacy Union Carbide Site',
    country: 'India',
    region: 'ASIA',
    lat: 23.281,
    lon: 77.411,
    category: 'SOLVENTS_PESTICIDES',
    era: '1969 – 1984 Legacy',
    status: 'Unremediated / Monitored',
    primaryContaminants: ['Organochlorines', 'Lindane (HCH)', 'Mercury', 'Chlorobenzenes'],
    media: ['Topsoil', 'Subsoil', 'Groundwater'],
    summary: 'Legacy pesticide manufacturing wastes and solar evaporation ponds contaminated soil and shallow aquifers near the former plant.',
    referenceUrl: 'https://www.who.int/',
  },
  {
    id: 'soil-as-guiyu',
    name: 'Guiyu E-Waste Legacy District',
    country: 'China',
    region: 'ASIA',
    lat: 23.326,
    lon: 116.345,
    category: 'DIOXINS_PCBS',
    era: '1990s – Present Remediation',
    status: 'Legacy Contamination / Monitored',
    primaryContaminants: ['Lead (Pb)', 'Cadmium (Cd)', 'PBDEs', 'Dioxins', 'PCBs'],
    media: ['Topsoil', 'River Sediment', 'Agricultural Soil'],
    summary: 'Decades of informal electronics recycling and open burning left elevated heavy metals and persistent organic pollutants in soil and sediments.',
    referenceUrl: 'https://www.fao.org/global-soil-partnership/',
  },
  {
    id: 'soil-as-mailuu-suu',
    name: 'Mailuu-Suu Uranium Tailings',
    country: 'Kyrgyzstan',
    region: 'ASIA',
    lat: 41.267,
    lon: 72.463,
    category: 'MINING_TAILINGS',
    era: '1946 – 1968 Legacy',
    status: 'Active Stabilization',
    primaryContaminants: ['Uranium', 'Radium-226', 'Heavy Metals'],
    media: ['Mine Tailings', 'Soil', 'River Sediment'],
    summary: '23 legacy Soviet-era uranium tailings ponds and 13 waste rock dumps located in a high-seismic, landslide-prone valley.',
    referenceUrl: 'https://www.iaea.org/',
  },

  // Russia / Arctic Eurasia
  {
    id: 'soil-ru-norilsk',
    name: 'Norilsk Smelter & Tailings Complex',
    country: 'Russia',
    region: 'ARCTIC_EURASIA',
    lat: 69.349,
    lon: 88.201,
    category: 'HEAVY_METALS',
    era: '1935 – Active',
    status: 'Active Industrial Impact',
    primaryContaminants: ['Nickel (Ni)', 'Copper (Cu)', 'Cobalt (Co)', 'SO₂ Acid Fallout', 'Diesel PAH'],
    media: ['Tundra Topsoil', 'Permafrost', 'Watershed Sediment'],
    summary: 'World’s largest nickel-palladium smelting complex and site of the 2020 Ambarnaya diesel spill; extreme regional heavy metal deposition.',
    referenceUrl: 'https://www.arctic-council.org/',
  },
  {
    id: 'soil-ru-dzerzhinsk',
    name: 'Dzerzhinsk Chemical Industrial Basin',
    country: 'Russia',
    region: 'ARCTIC_EURASIA',
    lat: 56.243,
    lon: 43.455,
    category: 'SOLVENTS_PESTICIDES',
    era: '1930s – Legacy',
    status: 'Legacy Industrial Waste',
    primaryContaminants: ['Dioxins', 'Phenol', 'Lead', 'Chlorinated Organics'],
    media: ['Industrial Soil', 'Waste Lagoons', 'Groundwater'],
    summary: 'Historic center for chemical production and legacy waste landfills including the Black Hole and White Sea sludge basins.',
    referenceUrl: 'https://www.fao.org/global-soil-partnership/',
  },

  // Africa
  {
    id: 'soil-af-kabwe',
    name: 'Kabwe Lead & Zinc Smelter Zone',
    country: 'Zambia',
    region: 'AFRICA',
    lat: -14.447,
    lon: 28.446,
    category: 'HEAVY_METALS',
    era: '1904 – 1994 Legacy',
    status: 'Severe Legacy Topsoil',
    primaryContaminants: ['Lead (Pb)', 'Zinc (Zn)', 'Cadmium (Cd)'],
    media: ['Residential Topsoil', 'Tailings Dust'],
    summary: 'Nearly a century of lead/zinc mining and smelting left extreme lead concentrations in residential soils surrounding the Black Mountain dump.',
    referenceUrl: 'https://www.worldbank.org/',
  },
  {
    id: 'soil-af-agbogbloshie',
    name: 'Agbogbloshie Former E-Waste Site',
    country: 'Ghana',
    region: 'AFRICA',
    lat: 5.552,
    lon: -0.224,
    category: 'HEAVY_METALS',
    era: '2000s – Cleared 2021',
    status: 'Residual Soil Contamination',
    primaryContaminants: ['Lead (Pb)', 'Copper (Cu)', 'Cadmium (Cd)', 'PCBs', 'Dioxins'],
    media: ['Topsoil', 'Lagoon Sediment'],
    summary: 'Former major informal e-waste cable burning ground in Accra with elevated heavy metals and persistent organic pollutants.',
    referenceUrl: 'https://www.unep.org/',
  },
  {
    id: 'soil-af-ogoniland',
    name: 'Niger Delta / Ogoniland Oil Impact Zone',
    country: 'Nigeria',
    region: 'AFRICA',
    lat: 4.651,
    lon: 7.213,
    category: 'PETROLEUM_PAH',
    era: '1958 – Ongoing Remediation',
    status: 'Active Hydrocarbon Cleanup',
    primaryContaminants: ['Total Petroleum Hydrocarbons (TPH)', 'Benzene', 'PAHs'],
    media: ['Topsoil', 'Subsoil', 'Mangrove Sediment', 'Groundwater'],
    summary: 'UNEP-documented multi-decade petroleum hydrocarbon contamination across soils, mangroves, and shallow groundwater.',
    referenceUrl: 'https://www.unep.org/topics/fresh-water/pollution-and-health/ogoniland-assessment',
  },

  // South America
  {
    id: 'soil-sa-la-oroya',
    name: 'La Oroya Polymetallic Smelter',
    country: 'Peru',
    region: 'SOUTH_AMERICA',
    lat: -11.519,
    lon: -75.899,
    category: 'HEAVY_METALS',
    era: '1922 – Legacy / Intermittent',
    status: 'Severe Legacy Topsoil',
    primaryContaminants: ['Lead (Pb)', 'Arsenic (As)', 'Cadmium (Cd)', 'Sulfur Dioxide'],
    media: ['Andean Topsoil', 'Surface Dust'],
    summary: 'High-altitude smelter emissions contaminated valley soils across La Oroya with lead, arsenic, and cadmium.',
    referenceUrl: 'https://www.who.int/',
  },
  {
    id: 'soil-sa-matanza',
    name: 'Matanza-Riachuelo Industrial Basin',
    country: 'Argentina',
    region: 'SOUTH_AMERICA',
    lat: -34.656,
    lon: -58.397,
    category: 'HEAVY_METALS',
    era: '19th C. – Ongoing Cleanup',
    status: 'Active Remediation',
    primaryContaminants: ['Chromium (Cr)', 'Lead (Pb)', 'Toluene', 'Industrial Solvents'],
    media: ['River Sediment', 'Bank Soil', 'Groundwater'],
    summary: 'Heavily industrialized urban watershed in Buenos Aires affected by tannery chromium, petrochemicals, and legacy waste dumps.',
    referenceUrl: 'https://www.acumar.gob.ar/',
  },
  {
    id: 'soil-sa-brumadinho',
    name: 'Brumadinho / Mariana Tailings Corridors',
    country: 'Brazil',
    region: 'SOUTH_AMERICA',
    lat: -20.123,
    lon: -44.122,
    category: 'MINING_TAILINGS',
    era: '2015 / 2019 Failures',
    status: 'Active Monitoring & Restoration',
    primaryContaminants: ['Iron Oxide Slurry', 'Manganese', 'Arsenic', 'Lead'],
    media: ['Floodplain Soil', 'River Sediment'],
    summary: 'Major iron-ore tailings dam collapses deposited millions of cubic meters of fine metalliferous sediment along Minas Gerais river valleys.',
    referenceUrl: 'https://www.fao.org/global-soil-partnership/',
  },

  // Oceania
  {
    id: 'soil-oc-wittenoom',
    name: 'Wittenoom Asbestos Contamination Area',
    country: 'Australia',
    region: 'OCEANIA',
    lat: -22.24,
    lon: 118.334,
    category: 'MINING_TAILINGS',
    era: '1937 – 1966 Legacy',
    status: 'Gazetted Restricted Area',
    primaryContaminants: ['Crocidolite (Blue Asbestos)'],
    media: ['Mine Tailings', 'Topsoil', 'Gorge Dust'],
    summary: 'Former blue asbestos mining town in Western Australia; extensive tailings remain across soil and gorge sediments.',
    referenceUrl: 'https://www.wa.gov.au/',
  },
  {
    id: 'soil-oc-maralinga',
    name: 'Maralinga Nuclear Test Range',
    country: 'Australia',
    region: 'OCEANIA',
    lat: -30.16,
    lon: 131.58,
    category: 'RADIOLOGICAL',
    era: '1956 – 1963 Legacy',
    status: 'Remediated / Restricted',
    primaryContaminants: ['Plutonium-239', 'Americium-241', 'Uranium-235'],
    media: ['Desert Topsoil', 'Burial Pits'],
    summary: 'Site of historic nuclear weapons trials; plutonium-contaminated soil treated and quarantined in burial trenches.',
    referenceUrl: 'https://www.arpansa.gov.au/',
  },

  // Notable North America Additions
  {
    id: 'soil-na-love-canal',
    name: 'Love Canal Superfund Site',
    country: 'USA',
    region: 'NORTH_AMERICA',
    lat: 43.081,
    lon: -78.948,
    category: 'DIOXINS_PCBS',
    era: '1942 – 1953 (Capped)',
    status: 'Containment & Leachate Treatment',
    primaryContaminants: ['Dioxins (TCDD)', 'Benzene', 'Lindane', 'Chlorinated Hydrocarbons'],
    media: ['Subsoil', 'Groundwater', 'Vapor'],
    summary: 'Landmark U.S. toxic waste site holding ~21,000 tons of buried chemical waste that catalyzed the CERCLA Superfund law.',
    referenceUrl: 'https://www.epa.gov/superfund',
  },
  {
    id: 'soil-na-hanford',
    name: 'Hanford Nuclear Reservation',
    country: 'USA',
    region: 'NORTH_AMERICA',
    lat: 46.551,
    lon: -119.489,
    category: 'RADIOLOGICAL',
    era: '1943 – Active Cleanup',
    status: 'Active Federal Remediation',
    primaryContaminants: ['Plutonium', 'Uranium', 'Hexavalent Chromium', 'Strontium-90', 'CCl4'],
    media: ['Vadose Soil', 'Groundwater Aquifer', 'Columbia River Shore'],
    summary: 'Former plutonium production complex with major tank-waste cleanup and multi-square-mile groundwater/vadose plumes.',
    referenceUrl: 'https://www.hanford.gov/',
  },
  {
    id: 'soil-na-tar-creek',
    name: 'Tar Creek Mining Superfund Site',
    country: 'USA',
    region: 'NORTH_AMERICA',
    lat: 36.989,
    lon: -94.832,
    category: 'MINING_TAILINGS',
    era: '1900s – 1970s Legacy',
    status: 'Active Remediation',
    primaryContaminants: ['Lead (Pb)', 'Zinc (Zn)', 'Cadmium (Cd)'],
    media: ['Chat Tailings', 'Topsoil', 'Surface Water'],
    summary: 'Legacy Tri-State lead/zinc mining district in northeastern Oklahoma with massive surface chat piles and acid mine drainage.',
    referenceUrl: 'https://www.epa.gov/superfund',
  },
  {
    id: 'soil-na-libby',
    name: 'Libby Asbestos Superfund Site',
    country: 'USA',
    region: 'NORTH_AMERICA',
    lat: 48.388,
    lon: -115.556,
    category: 'MINING_TAILINGS',
    era: '1920s – 1990 Legacy',
    status: 'Long-Term Institutional Control',
    primaryContaminants: ['Libby Amphibole Asbestos'],
    media: ['Residential Soil', 'Vermiculite Mine Waste'],
    summary: 'Widespread amphibole asbestos contamination associated with historic vermiculite mining and processing.',
    referenceUrl: 'https://www.epa.gov/superfund',
  },
  {
    id: 'soil-na-camp-lejeune',
    name: 'Camp Lejeune / Hadnot Point Plume',
    country: 'USA',
    region: 'NORTH_AMERICA',
    lat: 34.676,
    lon: -77.345,
    category: 'PFAS',
    era: '1953 – Active Remediation',
    status: 'Active Monitoring & Pump/Treat',
    primaryContaminants: ['TCE', 'PCE', 'Benzene', 'Vinyl Chloride', 'PFAS'],
    media: ['Soil', 'Groundwater Aquifer'],
    summary: 'Historic military installation groundwater and soil contamination from dry-cleaning solvents, fuel tanks, and AFFF firefighting foam.',
    referenceUrl: 'https://www.atsdr.cdc.gov/sites/lejeune/',
  },
];

function mapToxicSiteTypeToCategory(siteType: string): SoilContaminantCategory {
  const s = siteType.toLowerCase();
  if (s.includes('pfas')) return 'PFAS';
  if (s.includes('nuclear') || s.includes('radio')) return 'RADIOLOGICAL';
  if (s.includes('smelter') || s.includes('mine')) return 'HEAVY_METALS';
  if (s.includes('refinery') || s.includes('petro')) return 'PETROLEUM_PAH';
  if (s.includes('dry cleaner') || s.includes('solvent')) return 'SOLVENTS_PESTICIDES';
  return 'DIOXINS_PCBS';
}

export const GLOBAL_HISTORICAL_SOIL_SITES: HistoricalSoilSite[] = [
  ...GLOBAL_TOXIC_SITES.map((s) => ({
    id: s.site_id,
    name: s.name,
    country: s.country || 'USA',
    region: 'NORTH_AMERICA' as SoilRegion,
    lat: s.coordinates[1],
    lon: s.coordinates[0],
    category: mapToxicSiteTypeToCategory(s.site_type),
    era: s.epa_id || 'EPA Regulated',
    status: s.status,
    primaryContaminants: s.primary_contaminants,
    media: s.affected_media,
    summary: s.homebuyer_advisory,
    referenceUrl: 'https://www.epa.gov/superfund',
  })),
  ...INTERNATIONAL_AND_HISTORICAL_SITES,
];

export interface SoilDepthProfile {
  depth: string;
  phH2O: number | null;
  clayPct: number | null;
  sandPct: number | null;
  siltPct: number | null;
  socGkg: number | null;
  cecCmolKg: number | null;
  bulkDensityGcm3: number | null;
  nitrogenGkg: number | null;
}

export interface EpaFacilityRecord {
  id: string;
  registryId: string;
  program: string;
  name: string;
  city: string;
  state: string;
  address: string;
  zip: string;
  lat: number;
  lon: number;
  distanceKm: number;
  epaUrl: string;
}

export interface WqpSoilSampleRecord {
  id: string;
  date: string;
  media: string;
  locationId: string;
  characteristic: string;
  value: number;
  unit: string;
  organization: string;
  lat: number | null;
  lon: number | null;
  distanceKm: number | null;
}

export interface SoilPhysicsTelemetry {
  observedAtIso: string;
  isLive: boolean;
  temp0cmC: number | null;
  temp6cmC: number | null;
  temp18cmC: number | null;
  temp54cmC: number | null;
  moisture0to1cm: number | null;
  moisture1to3cm: number | null;
  moisture3to9cm: number | null;
  moisture9to27cm: number | null;
  moisture27to81cm: number | null;
  precip24hMm: number;
  archive30d: {
    days: number;
    avgMoisture0to7cm: number | null;
    minMoisture0to7cm: number | null;
    maxMoisture0to7cm: number | null;
    avgTemp0to7cmC: number | null;
    totalPrecipMm: number;
  } | null;
}

export type MobilityRiskLevel = 'low' | 'moderate' | 'high' | 'severe';

export interface SoilContaminantMobilityAssessment {
  soilTextureClass: string;
  heavyMetalMobility: MobilityRiskLevel;
  pfasSolventLeachingRisk: MobilityRiskLevel;
  activeRunoffMobilization: boolean;
  geochemicalSummary: string;
}

export interface GlobalSoilIntelligence {
  fetchedAtIso: string;
  lat: number;
  lon: number;
  isInUS: boolean;
  chemistry: SoilDepthProfile[] | null;
  physics: SoilPhysicsTelemetry | null;
  mobility: SoilContaminantMobilityAssessment;
  epaFacilities: EpaFacilityRecord[];
  wqpSamples: WqpSoilSampleRecord[];
  nearestHistoricalSites: HistoricalSoilSite[];
  proxyReachable: boolean;
  note?: string;
}

const CACHE_10M_MS = 10 * 60 * 1000;
let cachedSoil: { lat: number; lon: number; ts: number; data: GlobalSoilIntelligence } | null = null;

function toNum(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function parseSoilGridsResponse(raw: any): SoilDepthProfile[] | null {
  if (Array.isArray(raw)) return raw as SoilDepthProfile[];
  const layers = raw?.properties?.layers;
  if (!Array.isArray(layers) || layers.length === 0) return null;

  const depthsOrder = ['0-5cm', '5-15cm', '15-30cm', '30-60cm'];
  const byDepth = new Map<string, SoilDepthProfile>();
  for (const label of depthsOrder) {
    byDepth.set(label, {
      depth: label,
      phH2O: null,
      clayPct: null,
      sandPct: null,
      siltPct: null,
      socGkg: null,
      cecCmolKg: null,
      bulkDensityGcm3: null,
      nitrogenGkg: null,
    });
  }

  for (const layer of layers) {
    const name = String(layer?.name || '').toLowerCase();
    const dRows = Array.isArray(layer?.depths) ? layer.depths : [];
    for (const d of dRows) {
      const entry = byDepth.get(String(d?.label || ''));
      if (!entry) continue;
      const mean = toNum(d?.values?.mean);
      if (mean === null) continue;
      if (name === 'phh2o') entry.phH2O = Number((mean / 10).toFixed(2));
      else if (name === 'clay') entry.clayPct = Number((mean / 10).toFixed(1));
      else if (name === 'sand') entry.sandPct = Number((mean / 10).toFixed(1));
      else if (name === 'silt') entry.siltPct = Number((mean / 10).toFixed(1));
      else if (name === 'soc') entry.socGkg = Number((mean / 10).toFixed(1));
      else if (name === 'cec') entry.cecCmolKg = Number((mean / 10).toFixed(1));
      else if (name === 'bdod') entry.bulkDensityGcm3 = Number((mean / 100).toFixed(2));
      else if (name === 'nitrogen') entry.nitrogenGkg = Number((mean / 100).toFixed(2));
    }
  }
  return Array.from(byDepth.values());
}

export function parseOpenMeteoSoilPhysicsPayload(
  forecastRaw: any,
  archiveRaw: any
): SoilPhysicsTelemetry | null {
  const hourly = forecastRaw?.hourly;
  if (!hourly || !Array.isArray(hourly.time) || hourly.time.length === 0) return null;

  const times: string[] = hourly.time;
  const curIso = typeof forecastRaw?.current?.time === 'string' ? forecastRaw.current.time.slice(0, 13) : '';
  let idx = curIso ? times.findIndex((t) => String(t).slice(0, 13) >= curIso) : 0;
  if (idx < 0) idx = 0;

  let precip24hMm = 0;
  if (Array.isArray(hourly.precipitation)) {
    const start = Math.max(0, idx - 23);
    for (let i = start; i <= idx; i += 1) {
      const p = toNum(hourly.precipitation[i]);
      if (p !== null && p > 0) precip24hMm += p;
    }
  }

  let archive30d: SoilPhysicsTelemetry['archive30d'] = null;
  const aHourly = archiveRaw?.hourly;
  const aDaily = archiveRaw?.daily;
  if (aHourly && Array.isArray(aHourly.soil_moisture_0_to_7cm)) {
    const moistVals = aHourly.soil_moisture_0_to_7cm.map(toNum).filter((v: number | null): v is number => v !== null);
    const tempVals = Array.isArray(aHourly.soil_temperature_0_to_7cm)
      ? aHourly.soil_temperature_0_to_7cm.map(toNum).filter((v: number | null): v is number => v !== null)
      : [];
    const precipVals = Array.isArray(aDaily?.precipitation_sum)
      ? aDaily.precipitation_sum.map(toNum).filter((v: number | null): v is number => v !== null && v > 0)
      : [];
    if (moistVals.length > 0) {
      archive30d = {
        days: Array.isArray(aDaily?.time) ? aDaily.time.length : Math.round(moistVals.length / 24),
        avgMoisture0to7cm: Number((moistVals.reduce((a: number, b: number) => a + b, 0) / moistVals.length).toFixed(3)),
        minMoisture0to7cm: Number(Math.min(...moistVals).toFixed(3)),
        maxMoisture0to7cm: Number(Math.max(...moistVals).toFixed(3)),
        avgTemp0to7cmC: tempVals.length > 0
          ? Number((tempVals.reduce((a: number, b: number) => a + b, 0) / tempVals.length).toFixed(1))
          : null,
        totalPrecipMm: Number(precipVals.reduce((a: number, b: number) => a + b, 0).toFixed(1)),
      };
    }
  }

  return {
    observedAtIso: String(times[idx] || ''),
    isLive: true,
    temp0cmC: toNum(hourly.soil_temperature_0cm?.[idx]),
    temp6cmC: toNum(hourly.soil_temperature_6cm?.[idx]),
    temp18cmC: toNum(hourly.soil_temperature_18cm?.[idx]),
    temp54cmC: toNum(hourly.soil_temperature_54cm?.[idx]),
    moisture0to1cm: toNum(hourly.soil_moisture_0_to_1cm?.[idx]),
    moisture1to3cm: toNum(hourly.soil_moisture_1_to_3cm?.[idx]),
    moisture3to9cm: toNum(hourly.soil_moisture_3_to_9cm?.[idx]),
    moisture9to27cm: toNum(hourly.soil_moisture_9_to_27cm?.[idx]),
    moisture27to81cm: toNum(hourly.soil_moisture_27_to_81cm?.[idx]),
    precip24hMm: Number(precip24hMm.toFixed(1)),
    archive30d,
  };
}

export function computeSoilContaminantMobility({
  chemistry,
  physics,
  nearestSiteKm,
}: {
  chemistry: SoilDepthProfile[] | null;
  physics: SoilPhysicsTelemetry | null;
  nearestSiteKm: number | null;
}): SoilContaminantMobilityAssessment {
  const top = chemistry?.[0] || null;
  const clay = top?.clayPct ?? null;
  const sand = top?.sandPct ?? null;
  const silt = top?.siltPct ?? null;
  const ph = top?.phH2O ?? null;
  const soc = top?.socGkg ?? null;
  const cec = top?.cecCmolKg ?? null;

  let soilTextureClass = 'Unknown Texture';
  if (sand !== null && clay !== null && silt !== null) {
    if (sand >= 60) soilTextureClass = 'Sandy (High Permeability)';
    else if (clay >= 35) soilTextureClass = 'Clay-Rich (High Retention)';
    else if (silt >= 50) soilTextureClass = 'Silty';
    else soilTextureClass = 'Loamy (Balanced)';
  }

  let metalScore = 1;
  if (ph !== null) {
    if (ph < 5.5) metalScore += 2;
    else if (ph < 6.5) metalScore += 1;
    else if (ph >= 7.5) metalScore -= 1;
  }
  if (cec !== null) {
    if (cec < 10) metalScore += 1;
    else if (cec >= 25) metalScore -= 1;
  }
  if (sand !== null && sand >= 65) metalScore += 1;
  if (clay !== null && clay >= 35) metalScore -= 1;

  const heavyMetalMobility: MobilityRiskLevel =
    metalScore >= 4 ? 'severe' : metalScore === 3 ? 'high' : metalScore === 2 ? 'moderate' : 'low';

  let pfasScore = 1;
  if (sand !== null && sand >= 55) pfasScore += 2;
  else if (clay !== null && clay >= 35) pfasScore -= 1;
  if (soc !== null) {
    if (soc < 10) pfasScore += 1;
    else if (soc >= 30) pfasScore -= 1;
  }
  const moist = physics?.moisture0to1cm ?? physics?.moisture3to9cm ?? null;
  if (moist !== null && moist >= 0.34) pfasScore += 1;

  const pfasSolventLeachingRisk: MobilityRiskLevel =
    pfasScore >= 4 ? 'severe' : pfasScore === 3 ? 'high' : pfasScore === 2 ? 'moderate' : 'low';

  const activeRunoffMobilization = Boolean(
    physics &&
      ((moist !== null && moist >= 0.34 && physics.precip24hMm >= 15) ||
        (moist !== null && moist >= 0.42))
  );

  const notes: string[] = [];
  if (ph !== null && ph < 5.8) notes.push(`acidic topsoil (pH ${ph}) increases heavy metal solubility`);
  else if (ph !== null && ph >= 7.5) notes.push(`alkaline topsoil (pH ${ph}) helps immobilize most metals`);
  if (sand !== null && sand >= 60) notes.push(`high sand content (${sand}%) speeds PFAS/solvent leaching`);
  if (clay !== null && clay >= 35) notes.push(`high clay (${clay}%) retains cations longer in topsoil`);
  if (activeRunoffMobilization) notes.push('saturated topsoil + precipitation elevates active runoff risk');
  if (nearestSiteKm !== null && nearestSiteKm <= 25) notes.push(`documented legacy site within ${nearestSiteKm.toFixed(1)} km`);

  return {
    soilTextureClass,
    heavyMetalMobility,
    pfasSolventLeachingRisk,
    activeRunoffMobilization,
    geochemicalSummary:
      notes.length > 0
        ? notes.join('; ').replace(/^./, (c) => c.toUpperCase()) + '.'
        : 'Baseline geochemical parameters within nominal retention range.',
  };
}

export async function fetchGlobalSoilIntelligence(
  lat: number,
  lon: number,
  forceRefresh = false
): Promise<GlobalSoilIntelligence> {
  const isInUS = Number.isFinite(lat) && Number.isFinite(lon) && lat >= 18 && lat <= 72 && lon >= -180 && lon <= -65;
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedSoil &&
    now - cachedSoil.ts < CACHE_10M_MS &&
    Math.abs(cachedSoil.lat - lat) < 0.05 &&
    Math.abs(cachedSoil.lon - lon) < 0.05
  ) {
    return cachedSoil.data;
  }

  const endDate = new Date(now - 2 * 86400 * 1000);
  const startDate = new Date(endDate.getTime() - 29 * 86400 * 1000);
  const fmtDate = (d: Date) => d.toISOString().slice(0, 10);

  const livePhysicsUrl =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
    `&current=temperature_2m` +
    `&hourly=soil_temperature_0cm,soil_temperature_6cm,soil_temperature_18cm,soil_temperature_54cm,soil_moisture_0_to_1cm,soil_moisture_1_to_3cm,soil_moisture_3_to_9cm,soil_moisture_9_to_27cm,soil_moisture_27_to_81cm,precipitation` +
    `&past_days=1&forecast_days=1&timezone=auto`;

  const archiveUrl =
    `https://archive-api.open-meteo.com/v1/archive` +
    `?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
    `&start_date=${fmtDate(startDate)}&end_date=${fmtDate(endDate)}` +
    `&daily=precipitation_sum&hourly=soil_moisture_0_to_7cm,soil_moisture_7_to_28cm,soil_temperature_0_to_7cm&timezone=GMT`;

  const proxyUrl = `${getSoilIntelUrl()}?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}&radiusMiles=15`;

  const [liveRes, archiveRes, proxyRes] = await Promise.all([
    fetch(livePhysicsUrl, { signal: AbortSignal.timeout(9000) }).catch(() => null),
    fetch(archiveUrl, { signal: AbortSignal.timeout(9000) }).catch(() => null),
    fetch(proxyUrl, { signal: AbortSignal.timeout(12000) }).catch(() => null),
  ]);

  const liveJson = liveRes && liveRes.ok ? await liveRes.json().catch(() => null) : null;
  const archiveJson = archiveRes && archiveRes.ok ? await archiveRes.json().catch(() => null) : null;
  const physics = parseOpenMeteoSoilPhysicsPayload(liveJson, archiveJson);

  let chemistry: SoilDepthProfile[] | null = null;
  let epaFacilities: EpaFacilityRecord[] = [];
  let wqpSamples: WqpSoilSampleRecord[] = [];
  let proxyReachable = false;

  if (proxyRes && proxyRes.ok) {
    const pJson = await proxyRes.json().catch(() => null);
    if (pJson?.ok) {
      proxyReachable = true;
      chemistry = parseSoilGridsResponse(pJson.soilGrids);
      if (Array.isArray(pJson.epaFacilities)) {
        epaFacilities = pJson.epaFacilities
          .map((f: any) => ({
            ...f,
            distanceKm: Number(haversineKm(lat, lon, Number(f.lat), Number(f.lon)).toFixed(1)),
          }))
          .sort((a: EpaFacilityRecord, b: EpaFacilityRecord) => a.distanceKm - b.distanceKm);
      }
      if (Array.isArray(pJson.wqpSamples)) {
        wqpSamples = pJson.wqpSamples.map((s: any) => ({
          ...s,
          distanceKm:
            s.lat !== null && s.lon !== null
              ? Number(haversineKm(lat, lon, Number(s.lat), Number(s.lon)).toFixed(1))
              : null,
        }));
      }
    }
  }

  // Direct SoilGrids fallback if proxy unavailable (best effort)
  if (!chemistry) {
    try {
      const directSg = await fetch(
        `https://rest.isric.org/soilgrids/v2.0/properties/query?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}&property=phh2o&property=clay&property=sand&property=silt&property=soc&property=cec&property=bdod&property=nitrogen&depth=0-5cm&depth=5-15cm&depth=15-30cm&depth=30-60cm&value=mean`,
        { signal: AbortSignal.timeout(7000) }
      );
      if (directSg.ok) {
        chemistry = parseSoilGridsResponse(await directSg.json());
      }
    } catch {}
  }

  const nearestHistoricalSites = GLOBAL_HISTORICAL_SOIL_SITES.map((site) => ({
    ...site,
    distanceKm: Number(haversineKm(lat, lon, site.lat, site.lon).toFixed(1)),
  })).sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));

  const nearestDist = Math.min(
    nearestHistoricalSites[0]?.distanceKm ?? Number.POSITIVE_INFINITY,
    epaFacilities[0]?.distanceKm ?? Number.POSITIVE_INFINITY
  );
  const nearestSiteKm = Number.isFinite(nearestDist) ? nearestDist : null;

  const mobility = computeSoilContaminantMobility({ chemistry, physics, nearestSiteKm });

  const result: GlobalSoilIntelligence = {
    fetchedAtIso: new Date(now).toISOString(),
    lat,
    lon,
    isInUS,
    chemistry,
    physics,
    mobility,
    epaFacilities,
    wqpSamples,
    nearestHistoricalSites,
    proxyReachable,
    note: !proxyReachable
      ? 'Server proxy (/api/soil/intel) unavailable in this environment — showing global registry & live Open-Meteo soil physics.'
      : undefined,
  };
  cachedSoil = { lat, lon, ts: now, data: result };
  return result;
}

export function clearSoilCachesForTests(): void {
  cachedSoil = null;
}
