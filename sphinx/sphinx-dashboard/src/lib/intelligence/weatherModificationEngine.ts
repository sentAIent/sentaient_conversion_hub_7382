// weatherModificationEngine.ts
// Structured NOAA Weather Modification Project Reports Engine (15 U.S.C. § 330)
// Combines official NOAA Central Library filings (1999–present) with MIT-licensed Form 17-4
// extraction (Donohue & Lamb 2025, DOI 10.5281/zenodo.14925811), state legislation context,
// chemical agent cross-links, proximity queries, GeoJSON overlays, and CSV/URL exports.

import { getWeatherModApiUrl } from '../apiConfig';
import { haversineKm } from './stationTelemetryEngine';

export type WeatherModFunding = 'fully_taxpayer' | 'partially_taxpayer' | 'private' | 'unclear';
export type WeatherModDocumentType =
  | 'Initial or interim report'
  | 'Final report'
  | 'Map'
  | 'Attachment';
export type WeatherModGeoPrecision = 'basin' | 'region' | 'state_centroid';
export type WeatherModSort =
  | 'newest'
  | 'oldest'
  | 'active_first'
  | 'nearest'
  | 'state'
  | 'client'
  | 'contractor';

export type WeatherModLegislationStatus =
  | 'ban_enacted'
  | 'srm_ban_carveout'
  | 'bills_active'
  | 'bills_failed'
  | 'active_programs'
  | 'no_recent_bills';

export interface WeatherModRecord {
  id: string;
  noaaNumber: string;
  noaaUrl: string;
  filename: string;
  title: string;
  stateCode: string;
  stateName: string;
  targetArea: string;
  controlArea: string | null;
  lat: number;
  lon: number;
  radiusKm: number;
  geoPrecision: WeatherModGeoPrecision;
  rawDateRange: string;
  startDateIso: string | null;
  endDateIso: string | null;
  startYear: number | null;
  endYear: number | null;
  season: string | null;
  rawActivity: string;
  documentType: WeatherModDocumentType;
  types: string[];
  agents: string[];
  apparatus: string[];
  contractor: string;
  parentEntity: string | null;
  acquisitionNote: string | null;
  client: string;
  funding: WeatherModFunding;
  hasForm174Enrichment: boolean;
  sourceRef: string;
  distanceKm?: number;
  isActiveNow?: boolean;
}

export interface WeatherModSourceMeta {
  name: string;
  url: string;
  feedUrl?: string;
  doi?: string;
  license?: string;
  authority?: string;
  note?: string;
}

export interface WeatherModDataset {
  schemaVersion: string;
  updatedAt: string;
  sources: WeatherModSourceMeta[];
  stats: {
    totalRecords: number;
    reportsOnlyCount: number;
    mapsAndAttachmentsCount: number;
    form174Matches: number;
    agentPopulatedCount: number;
    basinGeocodedCount: number;
    activeNowCount: number;
    minYear: number;
    maxYear: number;
  };
  records: WeatherModRecord[];
}

export interface WeatherModFilters {
  q?: string;
  states?: string[];
  yearFrom?: number | null;
  yearTo?: number | null;
  clients?: string[];
  contractors?: string[];
  funding?: WeatherModFunding[];
  types?: string[];
  agents?: string[];
  apparatus?: string[];
  documentTypes?: WeatherModDocumentType[];
  includeAttachments?: boolean;
  activeOnly?: boolean;
  nearLat?: number | null;
  nearLon?: number | null;
  radiusKm?: number | null;
  sort?: WeatherModSort;
}

export interface WeatherModStateTile {
  code: string;
  name: string;
  row: number;
  col: number;
}

export interface WeatherModStateLegislation {
  code: string;
  name: string;
  status: WeatherModLegislationStatus;
  summary: string;
  bills?: string[];
  sourceUrl?: string;
}

export interface WeatherModLeaderboardEntry {
  name: string;
  count: number;
}

export interface WeatherModEntityLeaderboards {
  topClients: WeatherModLeaderboardEntry[];
  topContractors: WeatherModLeaderboardEntry[];
  topStates: WeatherModLeaderboardEntry[];
  topAgents: WeatherModLeaderboardEntry[];
  hasNawcRainmakerOverlap: boolean;
}

export interface WeatherModFacets {
  stateCounts: Record<string, number>;
  yearCounts: Record<number, number>;
  clientCounts: Record<string, number>;
  contractorCounts: Record<string, number>;
  fundingCounts: Record<WeatherModFunding, number>;
  typeCounts: Record<string, number>;
  agentCounts: Record<string, number>;
  apparatusCounts: Record<string, number>;
  documentTypeCounts: Record<string, number>;
}

export interface WeatherModProximitySummary {
  lat: number;
  lon: number;
  radiusKm: number;
  totalNearby: number;
  activeNearbyCount: number;
  stateCode: string | null;
  stateName: string | null;
  activeInStateCount: number;
  totalInStateCount: number;
  nearestActive: WeatherModRecord | null;
  nearbyRecords: WeatherModRecord[];
  stateLegislation: WeatherModStateLegislation | null;
  updatedAt: string;
}

export const FUNDING_LABELS: Record<WeatherModFunding, string> = {
  fully_taxpayer: 'Fully taxpayer funded',
  partially_taxpayer: 'Partially taxpayer funded',
  private: 'Privately funded',
  unclear: 'Unclear',
};

export const WEATHER_MOD_TYPES: string[] = [
  'Snowpack Augmentation',
  'Rain Augmentation',
  'Ground Generator',
  'Hail Mitigation',
  'Fog Dissipation',
  'Cloud Brightening / Sun Dimming',
  'Lightning Prevention',
  'Research',
  'Other',
];

export const WEATHER_MOD_FEDERAL_CONTEXT = {
  reportingStatute: {
    label: '15 U.S.C. § 330 (Public Law 92-205)',
    url: 'https://www.law.cornell.edu/uscode/text/15/330',
    note: 'Mandates public reporting of non-federal weather modification activities to NOAA.',
  },
  federalExemption: {
    label: '15 C.F.R. § 908.1',
    url: 'https://www.law.cornell.edu/cfr/text/15/908.1',
    note: 'Federal agencies and military programs are exempt from this public filing mandate.',
  },
  gaoReport: {
    label: 'GAO-26-108013 (2026)',
    url: 'https://www.gao.gov/products/gao-26-108013',
    note: 'Identified weather modification projects missing from NOAA’s public listing due to non-reporting.',
  },
  geoLawWatch: {
    label: 'GeoLawWatch Tracked Bills',
    url: 'https://geolawwatch.com/tracked-bills',
    note: 'Independent tracker of U.S. state and federal bills addressing geoengineering and cloud seeding.',
  },
  noaaArchive: {
    label: 'NOAA Library Weather Modification Reports',
    url: 'https://library.noaa.gov/weather-climate/weather-modification-project-reports',
    note: 'Official quarterly-updated index of scanned Form 17-4 filings, final reports, and maps.',
  },
  federalBills: [
    'H.R. 4403 — Clear Skies Act (2025–2026 Congress, introduced in committee)',
  ],
  preemptionNote:
    'State bans cannot unilaterally override federal airspace jurisdiction (49 U.S.C. § 40103) or federal/military exemptions under 15 C.F.R. § 908.1.',
};

// Standard 8x12 US tile-grid cartogram including DC and PR
export const US_STATE_TILE_GRID: WeatherModStateTile[] = [
  { code: 'AK', name: 'Alaska', row: 0, col: 0 },
  { code: 'ME', name: 'Maine', row: 0, col: 11 },
  { code: 'VT', name: 'Vermont', row: 1, col: 10 },
  { code: 'NH', name: 'New Hampshire', row: 1, col: 11 },
  { code: 'WA', name: 'Washington', row: 2, col: 1 },
  { code: 'ID', name: 'Idaho', row: 2, col: 2 },
  { code: 'MT', name: 'Montana', row: 2, col: 3 },
  { code: 'ND', name: 'North Dakota', row: 2, col: 4 },
  { code: 'MN', name: 'Minnesota', row: 2, col: 5 },
  { code: 'IL', name: 'Illinois', row: 2, col: 6 },
  { code: 'WI', name: 'Wisconsin', row: 2, col: 7 },
  { code: 'MI', name: 'Michigan', row: 2, col: 8 },
  { code: 'NY', name: 'New York', row: 2, col: 9 },
  { code: 'MA', name: 'Massachusetts', row: 2, col: 10 },
  { code: 'RI', name: 'Rhode Island', row: 2, col: 11 },
  { code: 'OR', name: 'Oregon', row: 3, col: 1 },
  { code: 'NV', name: 'Nevada', row: 3, col: 2 },
  { code: 'WY', name: 'Wyoming', row: 3, col: 3 },
  { code: 'SD', name: 'South Dakota', row: 3, col: 4 },
  { code: 'IA', name: 'Iowa', row: 3, col: 5 },
  { code: 'IN', name: 'Indiana', row: 3, col: 6 },
  { code: 'OH', name: 'Ohio', row: 3, col: 7 },
  { code: 'PA', name: 'Pennsylvania', row: 3, col: 8 },
  { code: 'NJ', name: 'New Jersey', row: 3, col: 9 },
  { code: 'CT', name: 'Connecticut', row: 3, col: 10 },
  { code: 'CA', name: 'California', row: 4, col: 1 },
  { code: 'UT', name: 'Utah', row: 4, col: 2 },
  { code: 'CO', name: 'Colorado', row: 4, col: 3 },
  { code: 'NE', name: 'Nebraska', row: 4, col: 4 },
  { code: 'MO', name: 'Missouri', row: 4, col: 5 },
  { code: 'KY', name: 'Kentucky', row: 4, col: 6 },
  { code: 'WV', name: 'West Virginia', row: 4, col: 7 },
  { code: 'VA', name: 'Virginia', row: 4, col: 8 },
  { code: 'MD', name: 'Maryland', row: 4, col: 9 },
  { code: 'DE', name: 'Delaware', row: 4, col: 10 },
  { code: 'AZ', name: 'Arizona', row: 5, col: 2 },
  { code: 'NM', name: 'New Mexico', row: 5, col: 3 },
  { code: 'KS', name: 'Kansas', row: 5, col: 4 },
  { code: 'AR', name: 'Arkansas', row: 5, col: 5 },
  { code: 'TN', name: 'Tennessee', row: 5, col: 6 },
  { code: 'NC', name: 'North Carolina', row: 5, col: 7 },
  { code: 'SC', name: 'South Carolina', row: 5, col: 8 },
  { code: 'DC', name: 'District of Columbia', row: 5, col: 9 },
  { code: 'OK', name: 'Oklahoma', row: 6, col: 4 },
  { code: 'LA', name: 'Louisiana', row: 6, col: 5 },
  { code: 'MS', name: 'Mississippi', row: 6, col: 6 },
  { code: 'AL', name: 'Alabama', row: 6, col: 7 },
  { code: 'GA', name: 'Georgia', row: 6, col: 8 },
  { code: 'HI', name: 'Hawaii', row: 7, col: 0 },
  { code: 'TX', name: 'Texas', row: 7, col: 4 },
  { code: 'FL', name: 'Florida', row: 7, col: 9 },
  { code: 'PR', name: 'Puerto Rico', row: 7, col: 11 },
];

const SPECIAL_LEGISLATION: Record<string, Omit<WeatherModStateLegislation, 'code' | 'name'>> = {
  TN: {
    status: 'ban_enacted',
    summary: 'Tennessee enacted the first state ban on intentional atmospheric release affecting temperature, weather, or sunlight intensity (effective July 2024). Federal airspace and military exemptions remain outside state enforcement.',
    bills: ['SB 2691 / HB 2063 (Enacted Apr 2024)'],
    sourceUrl: 'https://geolawwatch.com/tracked-bills',
  },
  FL: {
    status: 'ban_enacted',
    summary: 'Florida enacted SB 56 (effective July 2025), establishing felony penalties for unauthorized weather modification and geoengineering along with mandatory airport reporting.',
    bills: ['SB 56 (Enacted 2025, effective Jul 2025)'],
    sourceUrl: 'https://www.flsenate.gov/',
  },
  LA: {
    status: 'ban_enacted',
    summary: 'Louisiana enacted state restrictions prohibiting unauthorized intentional geoengineering and weather modification releases.',
    bills: ['2025 Enacted Geoengineering Restriction'],
    sourceUrl: 'https://geolawwatch.com/tracked-bills',
  },
  MT: {
    status: 'srm_ban_carveout',
    summary: 'Montana restricted stratospheric aerosol injection / SRM while carving out exemptions for permitted water-management cloud seeding.',
    bills: ['2025 SRM Prohibition w/ Cloud-Seeding Carveout'],
    sourceUrl: 'https://geolawwatch.com/tracked-bills',
  },
  ME: {
    status: 'bills_failed',
    summary: 'No NOAA filings on record. Maine considered weather-modification restriction bills in 2025 (LD 499, LD 825) that did not enact.',
    bills: ['LD 499 (2025, failed)', 'LD 825 (2025, failed)'],
    sourceUrl: 'https://geolawwatch.com/tracked-bills',
  },
  AZ: {
    status: 'bills_active',
    summary: 'Arizona has pursued both SRM prohibition bills (e.g., HB 2042) and modernized permitting discussions alongside historical test filings.',
    bills: ['SB 1098 (stalled)', 'SB 1278 (stalled)', 'HB 2042 (SRM proposal)'],
    sourceUrl: 'https://geolawwatch.com/tracked-bills',
  },
  MO: {
    status: 'bills_active',
    summary: 'No NOAA filings on record. Multiple Missouri Clean Skies Act proposals seek penalties, airport tracking, and public reporting portals.',
    bills: ['HB 41 / HB 141 / SB 98 (Clean Skies proposals)'],
    sourceUrl: 'https://geolawwatch.com/tracked-bills',
  },
  IL: {
    status: 'bills_failed',
    summary: 'No NOAA filings on record. Restriction bills introduced during 2024–2026 did not clear committee review.',
    bills: ['2024–2026 Committee Proposals'],
    sourceUrl: 'https://geolawwatch.com/tracked-bills',
  },
  NH: {
    status: 'bills_failed',
    summary: 'No NOAA filings on record. Proposed atmospheric-release bans failed to advance following committee review.',
    bills: ['2024–2025 Bills (failed)'],
    sourceUrl: 'https://geolawwatch.com/tracked-bills',
  },
  CA: {
    status: 'active_programs',
    summary: 'Highest historical volume of NOAA filings in the U.S., dominated by utility and county winter snowpack and watershed rain-augmentation programs.',
    sourceUrl: 'https://library.noaa.gov/weather-climate/weather-modification-project-reports',
  },
  UT: {
    status: 'active_programs',
    summary: 'State-managed winter cloud-seeding programs across Wasatch, Uintas, and southern ranges regulated through the Utah Division of Water Resources.',
    sourceUrl: 'https://library.noaa.gov/weather-climate/weather-modification-project-reports',
  },
  CO: {
    status: 'active_programs',
    summary: 'Long-running winter orographic snowpack programs permitted under Colorado Water Conservation Board oversight across major mountain basins.',
    sourceUrl: 'https://library.noaa.gov/weather-climate/weather-modification-project-reports',
  },
  TX: {
    status: 'active_programs',
    summary: 'Permitted regional rain-enhancement and hail-mitigation districts licensed by Texas Dept. of Licensing and Regulation (TDLR).',
    sourceUrl: 'https://library.noaa.gov/weather-climate/weather-modification-project-reports',
  },
  ID: {
    status: 'active_programs',
    summary: 'Extensive Snake, Boise, Payette, and Wood River basin snowpack seeding led by Idaho Power and Idaho Water Resource Board.',
    sourceUrl: 'https://library.noaa.gov/weather-climate/weather-modification-project-reports',
  },
  NV: {
    status: 'active_programs',
    summary: 'Routine state and Desert Research Institute (DRI) snowpack augmentation programs spanning the Ruby Mountains, Sierra, and central ranges.',
    sourceUrl: 'https://library.noaa.gov/weather-climate/weather-modification-project-reports',
  },
  WY: {
    status: 'active_programs',
    summary: 'State-funded Wyoming Water Development Commission winter snowpack seeding in Wind River, Medicine Bow, Sierra Madre, and Bighorn ranges.',
    sourceUrl: 'https://library.noaa.gov/weather-climate/weather-modification-project-reports',
  },
  ND: {
    status: 'active_programs',
    summary: 'North Dakota Cloud Modification Project (NDCMP) conducts summer hail mitigation and rain enhancement across western counties.',
    sourceUrl: 'https://library.noaa.gov/weather-climate/weather-modification-project-reports',
  },
  KS: {
    status: 'active_programs',
    summary: 'Western Kansas hail-mitigation and precipitation filings historically operated via Groundwater Management District #1.',
    sourceUrl: 'https://library.noaa.gov/weather-climate/weather-modification-project-reports',
  },
};

export const US_STATE_WEATHER_MOD_LEGISLATION: Record<string, WeatherModStateLegislation> = Object.fromEntries(
  US_STATE_TILE_GRID.map((tile) => {
    const special = SPECIAL_LEGISLATION[tile.code];
    if (special) {
      return [tile.code, { code: tile.code, name: tile.name, ...special }];
    }
    return [
      tile.code,
      {
        code: tile.code,
        name: tile.name,
        status: 'no_recent_bills' as WeatherModLegislationStatus,
        summary: `No public non-federal weather modification reports currently on file for ${tile.name} in NOAA’s archive. Absence of a filing does not guarantee zero activity due to federal/military exemptions (15 C.F.R. § 908.1) and documented non-reporting gaps (GAO-26-108013).`,
        sourceUrl: 'https://geolawwatch.com/tracked-bills',
      },
    ];
  })
);

export const AGENT_CHEMICAL_INFO: Record<
  string,
  { chemicalProfileId?: string; casNumber?: string; role: string; summary: string }
> = {
  'Silver Iodide': {
    chemicalProfileId: 'silver_iodide',
    casNumber: '7783-96-2',
    role: 'Glaciogenic ice-nucleating agent',
    summary:
      'Crystalline structure mimics ice to trigger supercooled droplet freezing (~-5°C to -10°C). Very low water solubility; trace soil/aquatic silver monitoring is standard in permitted programs.',
  },
  'Dry Ice (CO2)': {
    casNumber: '124-38-9',
    role: 'Homogeneous cooling nucleator',
    summary:
      'Solid carbon dioxide pellets dropped into supercooled clouds cause rapid local cooling below -39°C, creating ice crystals without introducing heavy metals.',
  },
  'Liquid Propane': {
    casNumber: '74-98-6',
    role: 'Evaporative cooling nucleator',
    summary:
      'Released via ground-based dispensers to cool supercooled fog or low orographic clouds into ice crystals; evaporates completely as hydrocarbon gas.',
  },
  'Hygroscopic Salts': {
    role: 'Warm-cloud condensation nuclei (CCN)',
    summary:
      'Water-absorbing salts (commonly NaCl, CaCl₂, or KCl blends) accelerate droplet coalescence in warm convective clouds for rain enhancement.',
  },
  'Calcium Chloride': {
    casNumber: '10043-52-4',
    role: 'Hygroscopic seeding salt',
    summary: 'Water-soluble salt used in warm-cloud rain enhancement flares and sprays; rapidly dissolves and disperses in precipitation.',
  },
  'Sodium Chloride': {
    casNumber: '7647-14-5',
    role: 'Hygroscopic seeding salt',
    summary: 'Table salt aerosol used for warm-cloud droplet growth and marine cloud studies; naturally abundant in marine air.',
  },
  'Potassium Chloride': {
    casNumber: '7447-40-7',
    role: 'Hygroscopic seeding salt',
    summary: 'Potassium-based hygroscopic compound used in pyrotechnic flares for warm-cloud seeding.',
  },
  'Sea Salt Aerosol': {
    role: 'Marine Cloud Brightening (MCB) CCN',
    summary: 'Atomized seawater droplets studied for increasing marine stratocumulus reflectivity (shortwave albedo).',
  },
  'Acetone / AgI Solution': {
    casNumber: '67-64-1',
    role: 'Generator carrier solvent',
    summary: 'Volatile flammable carrier used to vaporize silver iodide in ground-based or airborne ice-nuclei burners; combusts cleanly in flame.',
  },
  Urea: {
    casNumber: '57-13-6',
    role: 'Fog dissipation / nucleating agent',
    summary: 'Organic hygroscopic compound historically used in airport fog-clearing operations.',
  },
};

export function linkAgentToChemicalInfo(agentName: string) {
  return AGENT_CHEMICAL_INFO[agentName] || null;
}

export function isRecordActiveOnDate(record: WeatherModRecord, now: Date = new Date()): boolean {
  if (record.documentType === 'Map' || record.documentType === 'Attachment') return false;
  if (!record.startDateIso || !record.endDateIso) return false;
  const todayIso = now.toISOString().slice(0, 10);
  return record.startDateIso <= todayIso && record.endDateIso >= todayIso;
}

function matchesContractor(record: WeatherModRecord, selectedContractors: Set<string>): boolean {
  if (selectedContractors.size === 0) return true;
  if (selectedContractors.has(record.contractor)) return true;
  if (record.parentEntity && selectedContractors.has(record.parentEntity)) return true;
  return false;
}

function matchesSearch(record: WeatherModRecord, qLower: string): boolean {
  if (!qLower) return true;
  const hay = [
    record.title,
    record.noaaNumber,
    record.stateCode,
    record.stateName,
    record.targetArea,
    record.controlArea || '',
    record.contractor,
    record.parentEntity || '',
    record.client,
    record.rawActivity,
    record.types.join(' '),
    record.agents.join(' '),
    record.apparatus.join(' '),
    record.filename,
  ]
    .join(' ')
    .toLowerCase();
  return qLower.split(/\s+/).filter(Boolean).every((tok) => hay.includes(tok));
}

export function filterWeatherModRecords(
  records: WeatherModRecord[],
  filters: WeatherModFilters = {},
  now: Date = new Date()
): WeatherModRecord[] {
  const qLower = String(filters.q || '').trim().toLowerCase();
  const stateSet = new Set((filters.states || []).map((s) => s.toUpperCase()).filter(Boolean));
  const clientSet = new Set(filters.clients || []);
  const contractorSet = new Set(filters.contractors || []);
  const fundingSet = new Set(filters.funding || []);
  const typeSet = new Set(filters.types || []);
  const agentSet = new Set(filters.agents || []);
  const apparatusSet = new Set(filters.apparatus || []);
  const docSet = new Set(filters.documentTypes || []);
  const includeAttachments = Boolean(filters.includeAttachments);
  const activeOnly = Boolean(filters.activeOnly);
  const hasOrigin =
    typeof filters.nearLat === 'number' &&
    typeof filters.nearLon === 'number' &&
    Number.isFinite(filters.nearLat) &&
    Number.isFinite(filters.nearLon);
  const maxRadiusKm =
    typeof filters.radiusKm === 'number' && Number.isFinite(filters.radiusKm) && filters.radiusKm > 0
      ? filters.radiusKm
      : null;

  const out: WeatherModRecord[] = [];
  for (const rec of records) {
    if (!includeAttachments && docSet.size === 0 && (rec.documentType === 'Map' || rec.documentType === 'Attachment')) {
      continue;
    }
    if (docSet.size > 0 && !docSet.has(rec.documentType)) continue;
    if (stateSet.size > 0 && !stateSet.has(rec.stateCode.toUpperCase())) continue;
    if (filters.yearFrom && rec.startYear !== null && rec.startYear < filters.yearFrom) continue;
    if (filters.yearTo && rec.startYear !== null && rec.startYear > filters.yearTo) continue;
    if (clientSet.size > 0 && !clientSet.has(rec.client)) continue;
    if (!matchesContractor(rec, contractorSet)) continue;
    if (fundingSet.size > 0 && !fundingSet.has(rec.funding)) continue;
    if (typeSet.size > 0 && !rec.types.some((t) => typeSet.has(t))) continue;
    if (agentSet.size > 0 && !rec.agents.some((a) => agentSet.has(a))) continue;
    if (apparatusSet.size > 0 && !rec.apparatus.some((ap) => apparatusSet.has(ap))) continue;

    const isActiveNow = isRecordActiveOnDate(rec, now);
    if (activeOnly && !isActiveNow) continue;
    if (!matchesSearch(rec, qLower)) continue;

    let distanceKm: number | undefined;
    if (hasOrigin) {
      distanceKm = Number(haversineKm(filters.nearLat!, filters.nearLon!, rec.lat, rec.lon).toFixed(1));
      if (maxRadiusKm !== null && distanceKm > maxRadiusKm) continue;
    }

    out.push({ ...rec, isActiveNow, ...(distanceKm !== undefined ? { distanceKm } : {}) });
  }

  const sort = filters.sort || 'newest';
  out.sort((a, b) => {
    if (sort === 'oldest') {
      return (a.startDateIso || '').localeCompare(b.startDateIso || '') || a.noaaNumber.localeCompare(b.noaaNumber);
    }
    if (sort === 'active_first') {
      if (Boolean(a.isActiveNow) !== Boolean(b.isActiveNow)) return a.isActiveNow ? -1 : 1;
    }
    if (sort === 'nearest' && hasOrigin) {
      return (a.distanceKm ?? 999999) - (b.distanceKm ?? 999999);
    }
    if (sort === 'state') {
      return a.stateName.localeCompare(b.stateName) || (b.startDateIso || '').localeCompare(a.startDateIso || '');
    }
    if (sort === 'client') {
      return a.client.localeCompare(b.client) || (b.startDateIso || '').localeCompare(a.startDateIso || '');
    }
    if (sort === 'contractor') {
      return a.contractor.localeCompare(b.contractor) || (b.startDateIso || '').localeCompare(a.startDateIso || '');
    }
    return (b.startDateIso || '').localeCompare(a.startDateIso || '') || a.noaaNumber.localeCompare(b.noaaNumber);
  });

  return out;
}

export function computeCrossFilteredFacets(
  records: WeatherModRecord[],
  filters: WeatherModFilters = {},
  now: Date = new Date()
): WeatherModFacets {
  const withoutState = filterWeatherModRecords(records, { ...filters, states: [] }, now);
  const stateCounts: Record<string, number> = {};
  for (const r of withoutState) {
    stateCounts[r.stateCode] = (stateCounts[r.stateCode] || 0) + 1;
  }

  const withoutYear = filterWeatherModRecords(records, { ...filters, yearFrom: null, yearTo: null }, now);
  const yearCounts: Record<number, number> = {};
  for (const r of withoutYear) {
    if (r.startYear !== null) yearCounts[r.startYear] = (yearCounts[r.startYear] || 0) + 1;
  }

  const filtered = filterWeatherModRecords(records, filters, now);
  const clientCounts: Record<string, number> = {};
  const contractorCounts: Record<string, number> = {};
  const fundingCounts: Record<WeatherModFunding, number> = {
    fully_taxpayer: 0,
    partially_taxpayer: 0,
    private: 0,
    unclear: 0,
  };
  const typeCounts: Record<string, number> = {};
  const agentCounts: Record<string, number> = {};
  const apparatusCounts: Record<string, number> = {};
  const documentTypeCounts: Record<string, number> = {};

  for (const r of filtered) {
    clientCounts[r.client] = (clientCounts[r.client] || 0) + 1;
    contractorCounts[r.contractor] = (contractorCounts[r.contractor] || 0) + 1;
    if (r.parentEntity && r.parentEntity !== r.contractor) {
      contractorCounts[r.parentEntity] = (contractorCounts[r.parentEntity] || 0) + 1;
    }
    fundingCounts[r.funding] = (fundingCounts[r.funding] || 0) + 1;
    for (const t of r.types) typeCounts[t] = (typeCounts[t] || 0) + 1;
    for (const a of r.agents) agentCounts[a] = (agentCounts[a] || 0) + 1;
    for (const ap of r.apparatus) apparatusCounts[ap] = (apparatusCounts[ap] || 0) + 1;
    documentTypeCounts[r.documentType] = (documentTypeCounts[r.documentType] || 0) + 1;
  }

  return {
    stateCounts,
    yearCounts,
    clientCounts,
    contractorCounts,
    fundingCounts,
    typeCounts,
    agentCounts,
    apparatusCounts,
    documentTypeCounts,
  };
}

function topEntries(counts: Record<string, number>, limit = 6): WeatherModLeaderboardEntry[] {
  return Object.entries(counts)
    .filter(([name]) => name && name !== 'Not recorded')
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([name, count]) => ({ name, count }));
}

export function computeEntityLeaderboards(records: WeatherModRecord[]): WeatherModEntityLeaderboards {
  const clientCounts: Record<string, number> = {};
  const contractorCounts: Record<string, number> = {};
  const stateCounts: Record<string, number> = {};
  const agentCounts: Record<string, number> = {};
  let hasNawcRainmakerOverlap = false;

  for (const r of records) {
    clientCounts[r.client] = (clientCounts[r.client] || 0) + 1;
    contractorCounts[r.contractor] = (contractorCounts[r.contractor] || 0) + 1;
    if (r.parentEntity) {
      hasNawcRainmakerOverlap = true;
      contractorCounts[r.parentEntity] = (contractorCounts[r.parentEntity] || 0) + 1;
    }
    stateCounts[r.stateName] = (stateCounts[r.stateName] || 0) + 1;
    for (const a of r.agents) agentCounts[a] = (agentCounts[a] || 0) + 1;
  }

  return {
    topClients: topEntries(clientCounts, 6),
    topContractors: topEntries(contractorCounts, 6),
    topStates: topEntries(stateCounts, 6),
    topAgents: topEntries(agentCounts, 6),
    hasNawcRainmakerOverlap,
  };
}

export function buildPlainEnglishSummary(record: WeatherModRecord): string {
  const who =
    record.client !== 'Not recorded' && record.contractor !== 'Not recorded'
      ? record.client === record.contractor
        ? `${record.contractor} operated a self-reported project`
        : `${record.client} hired ${record.contractor}`
      : record.contractor !== 'Not recorded'
        ? `${record.contractor} filed a project`
        : record.client !== 'Not recorded'
          ? `${record.client} sponsored a project`
          : 'A weather modification filing was submitted to NOAA';

  const goal = record.rawActivity
    ? record.rawActivity.toLowerCase()
    : record.types.length > 0 && record.types[0] !== 'Other'
      ? record.types.slice(0, 2).join(' and ').toLowerCase()
      : 'weather modification';

  const agentClause = record.agents.length > 0 ? ` using ${record.agents.slice(0, 2).join(' + ')}` : '';
  return `${who} for ${goal} in ${record.stateName}${agentClause}.`;
}

export function summarizeNearbyWeatherMod(
  records: WeatherModRecord[],
  lat: number,
  lon: number,
  radiusKm = 160,
  now: Date = new Date()
): WeatherModProximitySummary {
  const withDist = filterWeatherModRecords(
    records,
    { nearLat: lat, nearLon: lon, includeAttachments: false, sort: 'nearest' },
    now
  );

  // Infer user's nearest state from closest record OR tile grid? Better: nearest record within 260km
  const closest = withDist[0] || null;
  const inferredStateCode = closest && (closest.distanceKm ?? 9999) <= 260 ? closest.stateCode : null;
  const inferredStateName = inferredStateCode ? closest?.stateName || inferredStateCode : null;

  const nearbyRecords = withDist.filter((r) => (r.distanceKm ?? 99999) <= radiusKm);
  const activeNearby = nearbyRecords.filter((r) => r.isActiveNow);
  const inState = inferredStateCode ? withDist.filter((r) => r.stateCode === inferredStateCode) : [];
  const activeInState = inState.filter((r) => r.isActiveNow);

  return {
    lat,
    lon,
    radiusKm,
    totalNearby: nearbyRecords.length,
    activeNearbyCount: activeNearby.length,
    stateCode: inferredStateCode,
    stateName: inferredStateName,
    activeInStateCount: activeInState.length,
    totalInStateCount: inState.length,
    nearestActive: activeNearby[0] || activeInState[0] || null,
    nearbyRecords: [...activeNearby, ...nearbyRecords.filter((r) => !r.isActiveNow)].slice(0, 25),
    stateLegislation: inferredStateCode ? US_STATE_WEATHER_MOD_LEGISLATION[inferredStateCode] || null : null,
    updatedAt: now.toISOString(),
  };
}

export function buildWeatherModGeoJson(
  records: WeatherModRecord[],
  now: Date = new Date()
): GeoJSON.FeatureCollection {
  // Cluster by basin coordinates so overlapping annual renewals show latest + count cleanly
  const bySpot = new Map<string, { primary: WeatherModRecord; totalCount: number; activeCount: number; agents: Set<string> }>();
  for (const r of records) {
    if (!Number.isFinite(r.lat) || !Number.isFinite(r.lon)) continue;
    if (r.documentType === 'Map' || r.documentType === 'Attachment') continue;
    const key = `${r.lat.toFixed(2)},${r.lon.toFixed(2)}`;
    const active = isRecordActiveOnDate(r, now);
    const existing = bySpot.get(key);
    if (!existing) {
      bySpot.set(key, {
        primary: { ...r, isActiveNow: active },
        totalCount: 1,
        activeCount: active ? 1 : 0,
        agents: new Set(r.agents),
      });
    } else {
      existing.totalCount += 1;
      if (active) existing.activeCount += 1;
      for (const a of r.agents) existing.agents.add(a);
      if ((active && !existing.primary.isActiveNow) || ((r.startDateIso || '') > (existing.primary.startDateIso || '') && active === existing.primary.isActiveNow)) {
        existing.primary = { ...r, isActiveNow: active };
      }
    }
  }

  const features: GeoJSON.Feature[] = [];
  for (const entry of bySpot.values()) {
    const r = entry.primary;
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [r.lon, r.lat] },
      properties: {
        id: r.id,
        noaaNumber: r.noaaNumber,
        noaaUrl: r.noaaUrl,
        title: r.title,
        stateCode: r.stateCode,
        stateName: r.stateName,
        targetArea: r.targetArea,
        contractor: r.contractor,
        client: r.client,
        funding: r.funding,
        startDateIso: r.startDateIso || '',
        endDateIso: r.endDateIso || '',
        rawDateRange: r.rawDateRange,
        agents: [...entry.agents].join(', '),
        types: r.types.join(', '),
        radiusKm: r.radiusKm,
        isActiveNow: entry.activeCount > 0,
        activeCount: entry.activeCount,
        totalCount: entry.totalCount,
        geoPrecision: r.geoPrecision,
      },
    });
  }

  return { type: 'FeatureCollection', features };
}

function escapeCsvCell(val: unknown): string {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function exportWeatherModCsv(records: WeatherModRecord[]): string {
  const headers = [
    'NOAA Number',
    'Project Title',
    'State',
    'Target Area',
    'Start Date',
    'End Date',
    'Active Now',
    'Document Type',
    'Modification Types',
    'Seeding Agents',
    'Apparatus',
    'Client',
    'Contractor',
    'Parent Entity',
    'Funding (Editorial)',
    'Activity',
    'NOAA URL',
    'Latitude',
    'Longitude',
    'Geo Precision',
  ];
  const lines = [headers.join(',')];
  for (const r of records) {
    lines.push(
      [
        r.noaaNumber,
        r.title,
        r.stateCode,
        r.targetArea,
        r.startDateIso || '',
        r.endDateIso || '',
        r.isActiveNow ? 'Yes' : 'No',
        r.documentType,
        r.types.join('; '),
        r.agents.join('; '),
        r.apparatus.join('; '),
        r.client,
        r.contractor,
        r.parentEntity || '',
        FUNDING_LABELS[r.funding],
        r.rawActivity,
        r.noaaUrl,
        r.lat,
        r.lon,
        r.geoPrecision,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return lines.join('\n');
}

export function encodeWeatherModUrlParams(filters: WeatherModFilters): string {
  const p = new URLSearchParams();
  if (filters.q) p.set('wm_q', filters.q.trim());
  if (filters.states?.length) p.set('wm_st', filters.states.join(','));
  if (filters.yearFrom) p.set('wm_from', String(filters.yearFrom));
  if (filters.yearTo) p.set('wm_to', String(filters.yearTo));
  if (filters.clients?.length) p.set('wm_cl', filters.clients.join('|'));
  if (filters.contractors?.length) p.set('wm_ct', filters.contractors.join('|'));
  if (filters.funding?.length) p.set('wm_fn', filters.funding.join(','));
  if (filters.types?.length) p.set('wm_ty', filters.types.join('|'));
  if (filters.agents?.length) p.set('wm_ag', filters.agents.join('|'));
  if (filters.apparatus?.length) p.set('wm_ap', filters.apparatus.join('|'));
  if (filters.includeAttachments) p.set('wm_att', '1');
  if (filters.activeOnly) p.set('wm_act', '1');
  if (filters.sort && filters.sort !== 'newest') p.set('wm_sort', filters.sort);
  return p.toString();
}

export function decodeWeatherModUrlParams(search: string): WeatherModFilters {
  const p = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  const num = (v: string | null) => {
    if (!v) return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  const validFunding = new Set<WeatherModFunding>(['fully_taxpayer', 'partially_taxpayer', 'private', 'unclear']);
  const funding = (p.get('wm_fn') || '')
    .split(',')
    .map((s) => s.trim() as WeatherModFunding)
    .filter((f) => validFunding.has(f));
  const validSorts = new Set<WeatherModSort>(['newest', 'oldest', 'active_first', 'nearest', 'state', 'client', 'contractor']);
  const rawSort = (p.get('wm_sort') || 'newest') as WeatherModSort;
  return {
    q: p.get('wm_q') || '',
    states: (p.get('wm_st') || '').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean),
    yearFrom: num(p.get('wm_from')),
    yearTo: num(p.get('wm_to')),
    clients: (p.get('wm_cl') || '').split('|').map((s) => s.trim()).filter(Boolean),
    contractors: (p.get('wm_ct') || '').split('|').map((s) => s.trim()).filter(Boolean),
    funding,
    types: (p.get('wm_ty') || '').split('|').map((s) => s.trim()).filter(Boolean),
    agents: (p.get('wm_ag') || '').split('|').map((s) => s.trim()).filter(Boolean),
    apparatus: (p.get('wm_ap') || '').split('|').map((s) => s.trim()).filter(Boolean),
    includeAttachments: p.get('wm_att') === '1',
    activeOnly: p.get('wm_act') === '1',
    sort: validSorts.has(rawSort) ? rawSort : 'newest',
  };
}

let cachedDataset: { ts: number; data: WeatherModDataset } | null = null;
const CACHE_TTL_MS = 15 * 60 * 1000;

export async function fetchWeatherModificationDataset(forceRefresh = false): Promise<WeatherModDataset> {
  if (!forceRefresh && cachedDataset && Date.now() - cachedDataset.ts < CACHE_TTL_MS) {
    return cachedDataset.data;
  }

  const staticPaths = [
    '/sphinx/data/noaa-weather-modification.json',
    '/data/noaa-weather-modification.json',
  ];

  // Try API first (always returns fresh structured data + supports Netlify CDN caching)
  const apiUrl = `${getWeatherModApiUrl()}?limit=2000&includeAttachments=1`;
  try {
    const res = await fetch(apiUrl);
    if (res.ok) {
      const json = await res.json();
      if (json && Array.isArray(json.records) && json.records.length > 0) {
        cachedDataset = { ts: Date.now(), data: json as WeatherModDataset };
        return json as WeatherModDataset;
      }
    }
  } catch {
    // Fall through to static JSON bundle
  }

  for (const url of staticPaths) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.records) && json.records.length > 0) {
          cachedDataset = { ts: Date.now(), data: json as WeatherModDataset };
          return json as WeatherModDataset;
        }
      }
    } catch {
      // Try next fallback
    }
  }

  throw new Error('Unable to load NOAA Weather Modification dataset.');
}

export async function fetchNearbyWeatherModification(
  lat: number,
  lon: number,
  radiusKm = 160
): Promise<WeatherModProximitySummary | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  try {
    const url = `${getWeatherModApiUrl()}?mode=nearby&lat=${encodeURIComponent(lat.toFixed(4))}&lon=${encodeURIComponent(lon.toFixed(4))}&radiusKm=${Math.round(radiusKm)}`;
    const res = await fetch(url);
    if (res.ok) {
      const json = await res.json();
      if (json && typeof json.totalNearby === 'number') {
        return json as WeatherModProximitySummary;
      }
    }
  } catch {
    // Fall through to local static dataset calculation
  }

  try {
    const dataset = await fetchWeatherModificationDataset();
    return summarizeNearbyWeatherMod(dataset.records, lat, lon, radiusKm);
  } catch {
    return null;
  }
}
