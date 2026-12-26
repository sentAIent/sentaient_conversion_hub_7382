// cyberGridTelemetryEngine.ts
// Live official public telemetry feeds for:
//  1. CISA Known Exploited Vulnerabilities (KEV) Catalog (official cisagov CC0 GitHub mirror)
//  2. U.S. DOE / ORNL ODIN County-Level Power Outages (OpenEnergy Hub OpenDataSoft v2.1 API)
//  3. Georgia Tech IODA v2 Global Internet Outage Alerts

import { haversineKm } from './stationTelemetryEngine';

export const CISA_KEV_MIRROR_URL =
  'https://raw.githubusercontent.com/cisagov/kev-data/main/known_exploited_vulnerabilities.json';
export const CISA_KEV_PORTAL_URL = 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog';
export const ORNL_ODIN_PORTAL_URL =
  'https://ornl.opendatasoft.com/explore/dataset/odin-real-time-outages-county/';
export const IODA_PORTAL_URL = 'https://ioda.inetintel.cc.gatech.edu/';

export interface CisaKevAdvisory {
  cveID: string;
  vendorProject: string;
  product: string;
  vulnerabilityName: string;
  dateAdded: string;
  shortDescription: string;
  requiredAction: string;
  dueDate: string;
  ransomwareKnown: boolean;
  isRecent72h: boolean;
  url: string;
}

export interface CisaKevTelemetry {
  fetchedAtIso: string;
  catalogVersion: string | null;
  dateReleased: string | null;
  totalCount: number;
  advisories: CisaKevAdvisory[];
  recent72hCount: number;
  isLive: boolean;
  note?: string;
}

export interface GridOutageEvent {
  id: string;
  source: 'ODIN' | 'IODA';
  label: string;
  region: string;
  utility: string | null;
  customersOut: number | null;
  percentOut: number | null;
  level: 'warning' | 'high' | 'critical';
  distanceKm: number | null;
  lat: number | null;
  lon: number | null;
  updatedAtIso: string | null;
  url: string;
}

export interface GridOutageTelemetry {
  fetchedAtIso: string;
  isLive: boolean;
  outages: GridOutageEvent[];
  powerOutageCount: number;
  internetOutageCount: number;
  note?: string;
}

const CACHE_15M_MS = 15 * 60 * 1000;
const CACHE_5M_MS = 5 * 60 * 1000;

let cachedKev: { ts: number; data: CisaKevTelemetry } | null = null;
let cachedGrid: { lat: number; lon: number; ts: number; data: GridOutageTelemetry } | null = null;

function toNum(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function parseCisaKevPayload(raw: any, nowMs: number = Date.now()): CisaKevTelemetry {
  const vulns = Array.isArray(raw?.vulnerabilities) ? raw.vulnerabilities : [];
  if (vulns.length === 0) {
    return {
      fetchedAtIso: new Date(nowMs).toISOString(),
      catalogVersion: raw?.catalogVersion ? String(raw.catalogVersion) : null,
      dateReleased: raw?.dateReleased ? String(raw.dateReleased) : null,
      totalCount: 0,
      advisories: [],
      recent72hCount: 0,
      isLive: false,
      note: 'No vulnerabilities returned in CISA KEV payload.',
    };
  }

  const parsed: CisaKevAdvisory[] = [];
  for (const v of vulns) {
    if (!v || typeof v !== 'object') continue;
    const cveID = String(v.cveID || '').trim();
    const dateAdded = String(v.dateAdded || '').trim();
    if (!cveID || !dateAdded) continue;
    const addedMs = Date.parse(`${dateAdded.slice(0, 10)}T00:00:00Z`);
    const ageMs = Number.isFinite(addedMs) ? nowMs - addedMs : Number.POSITIVE_INFINITY;
    const isRecent72h = ageMs <= 72 * 3600 * 1000 && ageMs >= -24 * 3600 * 1000;
    const ransomwareKnown = String(v.knownRansomwareCampaignUse || '').toLowerCase() === 'known';

    parsed.push({
      cveID,
      vendorProject: String(v.vendorProject || 'Unknown Vendor'),
      product: String(v.product || 'Unknown Product'),
      vulnerabilityName: String(v.vulnerabilityName || cveID),
      dateAdded,
      shortDescription: String(v.shortDescription || '').slice(0, 280),
      requiredAction: String(v.requiredAction || 'Apply vendor mitigation immediately.').slice(0, 220),
      dueDate: String(v.dueDate || ''),
      ransomwareKnown,
      isRecent72h,
      url: `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(cveID)}`,
    });
  }

  parsed.sort((a, b) => b.dateAdded.localeCompare(a.dateAdded) || b.cveID.localeCompare(a.cveID));
  const recent72hCount = parsed.filter((a) => a.isRecent72h).length;

  return {
    fetchedAtIso: new Date(nowMs).toISOString(),
    catalogVersion: raw?.catalogVersion ? String(raw.catalogVersion) : null,
    dateReleased: raw?.dateReleased ? String(raw.dateReleased) : null,
    totalCount: parsed.length,
    advisories: parsed.slice(0, 25),
    recent72hCount,
    isLive: parsed.length > 0,
  };
}

export async function fetchLiveCisaKevAdvisories(forceRefresh = false): Promise<CisaKevTelemetry> {
  const now = Date.now();
  if (!forceRefresh && cachedKev && now - cachedKev.ts < CACHE_15M_MS) {
    return cachedKev.data;
  }

  try {
    const res = await fetch(CISA_KEV_MIRROR_URL, { signal: AbortSignal.timeout(9000) });
    if (!res.ok) {
      return {
        fetchedAtIso: new Date(now).toISOString(),
        catalogVersion: null,
        dateReleased: null,
        totalCount: 0,
        advisories: [],
        recent72hCount: 0,
        isLive: false,
        note: `CISA KEV mirror returned HTTP ${res.status}.`,
      };
    }
    const json = await res.json();
    const parsed = parseCisaKevPayload(json, now);
    cachedKev = { ts: now, data: parsed };
    return parsed;
  } catch (err: any) {
    return {
      fetchedAtIso: new Date(now).toISOString(),
      catalogVersion: null,
      dateReleased: null,
      totalCount: 0,
      advisories: [],
      recent72hCount: 0,
      isLive: false,
      note: err?.name === 'AbortError' ? 'CISA KEV request timed out.' : 'Unable to reach CISA KEV mirror.',
    };
  }
}

export function parseOrnlOdinOutagesPayload(
  raw: any,
  refLat: number,
  refLon: number
): GridOutageEvent[] {
  const rows = Array.isArray(raw?.results)
    ? raw.results
    : Array.isArray(raw?.records)
      ? raw.records.map((r: any) => r?.fields || r)
      : [];

  const events: GridOutageEvent[] = [];
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const customersOut = toNum(
      row.metersaffected ?? row.metersAffected ?? row.customers_out ?? row.total_customers_out
    );
    if (customersOut === null || customersOut < 500) continue;

    const county = String(row.county ?? row.county_name ?? row.community_name ?? '').trim();
    const state = String(row.state ?? row.state_name ?? '').trim();
    const utility = row.utility ?? row.utility_name ? String(row.utility ?? row.utility_name).trim() : null;
    const percentOut = toNum(row.percent_without_power ?? row.percentOut);

    const geo = row.geo_point_2d;
    const lat = toNum(geo?.lat ?? row.latitude);
    const lon = toNum(geo?.lon ?? geo?.lng ?? row.longitude);
    const distanceKm =
      lat !== null && lon !== null && Number.isFinite(refLat) && Number.isFinite(refLon)
        ? Number(haversineKm(refLat, refLon, lat, lon).toFixed(1))
        : null;

    const level: GridOutageEvent['level'] =
      customersOut >= 10000 ? 'critical' : customersOut >= 2500 ? 'high' : 'warning';

    const region = [county, state].filter(Boolean).join(', ') || 'U.S. County';
    const updatedAtIso = row.reportedstarttime || row.timestamp || row.date_stamp
      ? String(row.reportedstarttime || row.timestamp || row.date_stamp)
      : null;

    events.push({
      id: `odin_${String(row.fips ?? row.county_fips ?? region).replace(/\s+/g, '_')}`,
      source: 'ODIN',
      label: `Power Outage: ${region} (${Math.round(customersOut).toLocaleString()} out)`,
      region,
      utility,
      customersOut: Math.round(customersOut),
      percentOut: percentOut !== null ? Number(percentOut.toFixed(1)) : null,
      level,
      distanceKm,
      lat,
      lon,
      updatedAtIso,
      url: ORNL_ODIN_PORTAL_URL,
    });
  }

  events.sort((a, b) => {
    if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm;
    if (a.distanceKm !== null) return -1;
    if (b.distanceKm !== null) return 1;
    return (b.customersOut ?? 0) - (a.customersOut ?? 0);
  });

  return events.slice(0, 25);
}

export function parseIodaOutageAlertsPayload(raw: any): GridOutageEvent[] {
  const rows = Array.isArray(raw?.data) ? raw.data : Array.isArray(raw) ? raw : [];
  const events: GridOutageEvent[] = [];

  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const rawLevel = String(row.level || '').toLowerCase();
    const condition = String(row.condition || '').toLowerCase();
    const isCritical = rawLevel === 'critical';
    const isWarning = rawLevel === 'warning' || (condition && condition !== 'normal');
    if (!isCritical && !isWarning) continue;

    const entity = row.entity || {};
    const code = String(entity.code || row.entityCode || '').trim().toUpperCase();
    const name = String(entity.name || code || 'Network Region').trim();
    const datasource = String(row.datasource || 'IODA').toUpperCase();
    const rawTime = toNum(row.time);
    const updatedAtIso =
      rawTime !== null ? new Date(rawTime > 1e12 ? rawTime : rawTime * 1000).toISOString() : null;

    events.push({
      id: `ioda_${code || name.replace(/\s+/g, '_')}_${datasource}`,
      source: 'IODA',
      label: `Internet Outage (${code || name}): ${datasource} ${isCritical ? 'CRITICAL' : 'WARNING'}`,
      region: code ? `${name} (${code})` : name,
      utility: datasource,
      customersOut: null,
      percentOut: null,
      level: isCritical ? 'critical' : 'warning',
      distanceKm: null,
      lat: null,
      lon: null,
      updatedAtIso,
      url: IODA_PORTAL_URL,
    });
  }

  events.sort((a, b) => {
    const rank = { critical: 3, high: 2, warning: 1 };
    return (rank[b.level] || 0) - (rank[a.level] || 0);
  });

  return events.slice(0, 20);
}

export async function fetchLiveGridOutageTelemetry(
  lat: number,
  lon: number,
  forceRefresh = false
): Promise<GridOutageTelemetry> {
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedGrid &&
    now - cachedGrid.ts < CACHE_5M_MS &&
    Math.abs(cachedGrid.lat - lat) < 0.25 &&
    Math.abs(cachedGrid.lon - lon) < 0.25
  ) {
    return cachedGrid.data;
  }

  const isInUS = Number.isFinite(lat) && Number.isFinite(lon) && lat >= 18 && lat <= 72 && lon >= -180 && lon <= -65;
  const nowSec = Math.floor(now / 1000);
  const odinUrl =
    'https://ornl.opendatasoft.com/api/explore/v2.1/catalog/datasets/odin-real-time-outages-county/records?limit=50';
  const iodaUrl =
    `https://api.ioda.inetintel.cc.gatech.edu/v2/outages/alerts?entityType=country&from=${nowSec - 7200}&until=${nowSec}`;

  const [odinRes, iodaRes] = await Promise.all([
    isInUS ? fetch(odinUrl, { signal: AbortSignal.timeout(8000) }).catch(() => null) : Promise.resolve(null),
    fetch(iodaUrl, { signal: AbortSignal.timeout(8000) }).catch(() => null),
  ]);

  let powerOutages: GridOutageEvent[] = [];
  let internetOutages: GridOutageEvent[] = [];
  let anyOk = false;

  if (odinRes && odinRes.ok) {
    anyOk = true;
    const odinJson = await odinRes.json().catch(() => null);
    if (odinJson) powerOutages = parseOrnlOdinOutagesPayload(odinJson, lat, lon);
  }
  if (iodaRes && iodaRes.ok) {
    anyOk = true;
    const iodaJson = await iodaRes.json().catch(() => null);
    if (iodaJson) internetOutages = parseIodaOutageAlertsPayload(iodaJson);
  }

  const outages = [...powerOutages, ...internetOutages];
  const result: GridOutageTelemetry = {
    fetchedAtIso: new Date(now).toISOString(),
    isLive: anyOk,
    outages,
    powerOutageCount: powerOutages.length,
    internetOutageCount: internetOutages.length,
    note: !anyOk ? 'Power/internet outage feeds temporarily unreachable.' : undefined,
  };
  cachedGrid = { lat, lon, ts: now, data: result };
  return result;
}

export function clearCyberGridCachesForTests(): void {
  cachedKev = null;
  cachedGrid = null;
}
