// environmentalTelemetryEngine.ts
// Live official & citizen-science environmental measurement feeds for SPHINX:
//  1. Background Gamma Radiation (Safecast CC0 API + U.S. EPA RadNet official portals)
//  2. Upper-Air Vertical Sounding & Live 250 hPa Jet Stream (Open-Meteo Pressure Levels)
//  3. Space Weather Aurora Oval & HF Absorption (NOAA SWPC OVATION & D-RAP)
//  4. Physical Ground Air Monitors (Sensor.Community) & Wildfire Smoke Plumes (NOAA HMS GeoJSON)
//  5. Hydrology & Stream Gauges (USGS Water Services NWIS IV)

import { haversineKm } from './stationTelemetryEngine';
import { getRadiationIntelApiUrl } from '../apiConfig';

export interface EnvironmentalReferencePortal {
  id: string;
  label: string;
  org: string;
  url: string;
  summary: string;
}

export const EPA_RADNET_PORTALS: EnvironmentalReferencePortal[] = [
  {
    id: 'epa-radnet-home',
    label: 'EPA RadNet Monitor Map',
    org: 'U.S. EPA',
    url: 'https://www.epa.gov/radnet/near-real-time-and-laboratory-data-state',
    summary: 'Official federal near-real-time ambient radiation monitors across U.S. air, precipitation, and drinking water.',
  },
  {
    id: 'epa-envirofacts-radnet',
    label: 'EPA Envirofacts RadNet',
    org: 'U.S. EPA',
    url: 'https://www.epa.gov/enviro/radnet-search',
    summary: 'Downloadable historical laboratory gamma/beta/alpha measurement archives.',
  },
  {
    id: 'safecast-map',
    label: 'Safecast Global Map',
    org: 'Safecast (CC0)',
    url: 'https://map.safecast.org/',
    summary: 'Open CC0 citizen-science Geiger-Müller radiation measurements (CPM & µSv/h).',
  },
  {
    id: 'noaa-hms-smoke',
    label: 'NOAA HMS Smoke & Fire',
    org: 'NOAA NESDIS',
    url: 'https://www.ospo.noaa.gov/products/land/hms.html',
    summary: 'Satellite-analyzed wildfire smoke plume density polygons (light, medium, heavy).',
  },
  {
    id: 'usgs-water-watch',
    label: 'USGS WaterWatch',
    org: 'USGS NWIS',
    url: 'https://waterwatch.usgs.gov/',
    summary: 'Real-time U.S. river stage, streamflow discharge, and flood conditions.',
  },
];

// -------------------------------------------------------------
// 1. Background Gamma Radiation (EPA RadNet + Safecast CC0 API)
// -------------------------------------------------------------
export type RadiationSeverityLevel = 'background' | 'elevated' | 'high' | 'critical';

export interface RadNetHistorySample {
  observedAt: string;
  doseRateNSvHr: number | null;
  microSvPerHr: number;
  cpmTotal: number | null;
  status: string;
}

export interface RadNetStationSummary {
  name: string;
  state: string;
  city: string;
  lat: number;
  lon: number;
  distanceKm: number;
  observedAt: string;
  doseRateNSvHr: number | null;
  microSvPerHr: number;
  cpmTotal: number | null;
  status: string;
  history: RadNetHistorySample[];
}

export interface RadiationSensorReading {
  id: string;
  lat: number;
  lon: number;
  distanceKm: number;
  capturedAtIso: string;
  rawValue: number;
  rawUnit: string;
  microSvPerHr: number;
  cpm: number | null;
  deviceId: string | null;
  severity: RadiationSeverityLevel;
  source: 'Safecast' | 'EPA RadNet';
}

export interface SafecastRadiationTelemetry {
  fetchedAtIso: string;
  isLive: boolean;
  readings: RadiationSensorReading[];
  maxUSvHr: number | null;
  avgUSvHr: number | null;
  statusLevel: RadiationSeverityLevel;
  radnetStation?: RadNetStationSummary | null;
  sourceLabel?: string;
  note?: string;
}

// -------------------------------------------------------------
// 2. Vertical Atmospheric Sounding & Live 250 hPa Jet Stream
// -------------------------------------------------------------
export interface VerticalPressureLevel {
  pressureHpa: number;
  approxAltFt: number;
  tempC: number | null;
  rhPct: number | null;
  windSpeedKt: number | null;
  windDirDeg: number | null;
  geopotentialHeightM: number | null;
  isInversion?: boolean;
}

export interface VerticalAtmosphericProfile {
  fetchedAtIso: string;
  lat: number;
  lon: number;
  isLive: boolean;
  observedAtIso: string;
  freezingLevelM: number | null;
  capeJkg: number | null;
  liftedIndex: number | null;
  hasLowLevelInversion: boolean;
  levels: VerticalPressureLevel[];
  note?: string;
}

export interface LiveJetStreamSectorReading {
  sectorId: string;
  sectorName: string;
  lat: number;
  lon: number;
  flightLevel: string;
  catalogAverageKt: number;
  liveWind250Kt: number | null;
  liveWindDirDeg: number | null;
  liveTemp250C: number | null;
  liveRh250Pct: number | null;
  isLive: boolean;
  observedAtIso: string | null;
  atmosphericImpact: string;
}

// -------------------------------------------------------------
// 3. NOAA SWPC OVATION Aurora Oval & D-RAP HF Absorption
// -------------------------------------------------------------
export const NOAA_SWPC_LIVE_IMAGERY = {
  ovationNorthUrl: 'https://services.swpc.noaa.gov/images/animations/ovation/north/latest.jpg',
  ovationSouthUrl: 'https://services.swpc.noaa.gov/images/animations/ovation/south/latest.jpg',
  drapGlobalUrl: 'https://services.swpc.noaa.gov/images/animations/d-rap/global/d-rap/latest.png',
  swpcAuroraDashboardUrl: 'https://www.swpc.noaa.gov/products/aurora-30-minute-forecast',
  swpcDrapDashboardUrl: 'https://www.swpc.noaa.gov/products/d-region-absorption-predictions-d-rap',
};

export interface AuroraOvationTelemetry {
  observationTimeIso: string | null;
  forecastTimeIso: string | null;
  localAuroraProbPct: number | null;
  nearestGridLat: number | null;
  nearestGridLon: number | null;
  maxGlobalProbPct: number;
  northPeakLat: number | null;
  isLive: boolean;
  ovationNorthUrl: string;
  ovationSouthUrl: string;
  drapGlobalUrl: string;
}

// -------------------------------------------------------------
// 4. Sensor.Community Ground PM Monitors & NOAA HMS Smoke
// -------------------------------------------------------------
export interface GroundAirMonitorReading {
  sensorId: string;
  locationId: string | null;
  lat: number;
  lon: number;
  distanceKm: number;
  timestampIso: string;
  pm25UgM3: number | null;
  pm10UgM3: number | null;
  indoor: boolean;
  source: 'Sensor.Community';
}

export interface GroundAirMonitorsResult {
  fetchedAtIso: string;
  isLive: boolean;
  monitors: GroundAirMonitorReading[];
  note?: string;
}

// -------------------------------------------------------------
// 5. USGS Water Services Stream & River Gauges
// -------------------------------------------------------------
export interface UsgsStreamGaugeReading {
  siteCode: string;
  siteName: string;
  lat: number;
  lon: number;
  distanceKm: number;
  observedAtIso: string | null;
  gageHeightFt: number | null;
  dischargeCfs: number | null;
  waterTempC: number | null;
  usgsUrl: string;
}

export interface UsgsHydrologyResult {
  fetchedAtIso: string;
  isLive: boolean;
  gauges: UsgsStreamGaugeReading[];
  note?: string;
}

const CACHE_5M_MS = 5 * 60 * 1000;
const SAFECAST_CPM_TO_USVHR = 1 / 334; // bGeigie Nano standard calibration (~334 CPM per µSv/h)

const PRESSURE_LEVELS_HPA = [
  { hpa: 1000, altFt: 360 },
  { hpa: 850, altFt: 4800 },
  { hpa: 700, altFt: 9900 },
  { hpa: 500, altFt: 18300 },
  { hpa: 300, altFt: 30100 },
  { hpa: 250, altFt: 34000 },
  { hpa: 100, altFt: 53000 },
] as const;

let cachedRadiation: { lat: number; lon: number; ts: number; data: SafecastRadiationTelemetry } | null = null;
let cachedProfile: { lat: number; lon: number; ts: number; data: VerticalAtmosphericProfile } | null = null;
let cachedJetStream: { key: string; ts: number; data: LiveJetStreamSectorReading[] } | null = null;
let cachedAurora: { lat: number; lon: number; ts: number; data: AuroraOvationTelemetry } | null = null;
let cachedGroundAir: { lat: number; lon: number; ts: number; data: GroundAirMonitorsResult } | null = null;
let cachedHmsSmoke: { ts: number; data: GeoJSON.FeatureCollection | null } | null = null;
let cachedUsgs: { lat: number; lon: number; ts: number; data: UsgsHydrologyResult } | null = null;

function toNum(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function classifyRadiationUSvHr(uSvHr: number): RadiationSeverityLevel {
  if (uSvHr >= 1.5) return 'critical';
  if (uSvHr >= 0.5) return 'high';
  if (uSvHr >= 0.3) return 'elevated';
  return 'background';
}

export function normalizeRadiationToUSvHr(value: number, unit: string): number | null {
  if (!Number.isFinite(value) || value < 0) return null;
  const u = String(unit || '').trim().toLowerCase();
  if (u === 'cpm') return Number((value * SAFECAST_CPM_TO_USVHR).toFixed(3));
  if (u === 'usv' || u === 'usv/h' || u === 'usv/hr' || u === 'µsv/h' || u === 'µsv/hr') {
    return Number(value.toFixed(3));
  }
  if (u === 'nsv/h' || u === 'nsv/hr') return Number((value / 1000).toFixed(3));
  if (u === 'msv/h' || u === 'msv/hr') return Number((value * 1000).toFixed(3));
  return null;
}

export function parseSafecastMeasurementsPayload(
  raw: any,
  refLat: number,
  refLon: number
): SafecastRadiationTelemetry {
  const rows = Array.isArray(raw) ? raw : [];
  const readings: RadiationSensorReading[] = [];

  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const lat = toNum(row.latitude);
    const lon = toNum(row.longitude);
    const value = toNum(row.value);
    const unit = String(row.unit || '').trim();
    if (lat === null || lon === null || value === null || !unit) continue;
    const uSvHr = normalizeRadiationToUSvHr(value, unit);
    if (uSvHr === null || uSvHr > 1000) continue; // Guard against corrupt spikes

    readings.push({
      id: String(row.id ?? `${lat.toFixed(3)}_${lon.toFixed(3)}_${row.captured_at || ''}`),
      lat,
      lon,
      distanceKm: Number(haversineKm(refLat, refLon, lat, lon).toFixed(1)),
      capturedAtIso: String(row.captured_at || ''),
      rawValue: Number(value.toFixed(2)),
      rawUnit: unit,
      microSvPerHr: uSvHr,
      cpm: unit.toLowerCase() === 'cpm' ? Math.round(value) : null,
      deviceId: row.device_id !== undefined && row.device_id !== null ? String(row.device_id) : null,
      severity: classifyRadiationUSvHr(uSvHr),
      source: 'Safecast',
    });
  }

  readings.sort((a, b) => a.distanceKm - b.distanceKm);
  const sliced = readings.slice(0, 30);
  const maxUSvHr = sliced.length > 0 ? Math.max(...sliced.map((r) => r.microSvPerHr)) : null;
  const avgUSvHr =
    sliced.length > 0
      ? Number((sliced.reduce((acc, r) => acc + r.microSvPerHr, 0) / sliced.length).toFixed(3))
      : null;

  return {
    fetchedAtIso: new Date().toISOString(),
    isLive: sliced.length > 0,
    readings: sliced,
    maxUSvHr,
    avgUSvHr,
    statusLevel: maxUSvHr !== null ? classifyRadiationUSvHr(maxUSvHr) : 'background',
    note: sliced.length === 0 ? 'No recent Safecast measurements found within the search radius.' : undefined,
  };
}

export async function fetchLiveSafecastRadiation(
  lat: number,
  lon: number,
  distanceKm = 250,
  forceRefresh = false
): Promise<SafecastRadiationTelemetry> {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return {
      fetchedAtIso: new Date().toISOString(),
      isLive: false,
      readings: [],
      maxUSvHr: null,
      avgUSvHr: null,
      statusLevel: 'background',
      note: 'Invalid coordinates.',
    };
  }
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedRadiation &&
    now - cachedRadiation.ts < CACHE_5M_MS &&
    Math.abs(cachedRadiation.lat - lat) < 0.1 &&
    Math.abs(cachedRadiation.lon - lon) < 0.1
  ) {
    return cachedRadiation.data;
  }

  const clampedKm = Math.round(Math.max(10, Math.min(500, distanceKm)));
  const url = `${getRadiationIntelApiUrl()}?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}&distanceKm=${clampedKm}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) {
      return {
        fetchedAtIso: new Date().toISOString(),
        isLive: false,
        readings: [],
        maxUSvHr: null,
        avgUSvHr: null,
        statusLevel: 'background',
        radnetStation: null,
        sourceLabel: 'Radiation proxy unavailable',
        note: `Radiation intel API returned HTTP ${res.status}.`,
      };
    }
    const json = await res.json();
    const rawReadings = Array.isArray(json?.readings) ? json.readings : [];
    const readings: RadiationSensorReading[] = rawReadings
      .map((r: any) => {
        const uSvHr = toNum(r?.microSvPerHr);
        const rLat = toNum(r?.lat);
        const rLon = toNum(r?.lon);
        if (uSvHr === null || rLat === null || rLon === null) return null;
        const unit = String(r?.unitRaw || r?.rawUnit || 'µSv/h');
        const rawVal = toNum(r?.valueRaw ?? r?.rawValue) ?? uSvHr;
        return {
          id: String(r?.id || `${rLat.toFixed(3)}_${rLon.toFixed(3)}`),
          lat: rLat,
          lon: rLon,
          distanceKm: toNum(r?.distanceKm) ?? Number(haversineKm(lat, lon, rLat, rLon).toFixed(1)),
          capturedAtIso: String(r?.capturedAt || r?.capturedAtIso || ''),
          rawValue: Number(rawVal.toFixed(2)),
          rawUnit: unit,
          microSvPerHr: uSvHr,
          cpm: unit.toLowerCase() === 'cpm' ? Math.round(rawVal) : null,
          deviceId: r?.deviceId != null ? String(r.deviceId) : null,
          severity: classifyRadiationUSvHr(uSvHr),
          source: r?.source === 'EPA RadNet' ? 'EPA RadNet' : 'Safecast',
        } as RadiationSensorReading;
      })
      .filter((x: RadiationSensorReading | null): x is RadiationSensorReading => x !== null);

    readings.sort((a, b) => {
      if (a.source === 'EPA RadNet' && b.source !== 'EPA RadNet') return -1;
      if (b.source === 'EPA RadNet' && a.source !== 'EPA RadNet') return 1;
      return a.distanceKm - b.distanceKm;
    });
    const sliced = readings.slice(0, 35);
    const maxUSvHr =
      toNum(json?.maxUSvHr) ??
      (sliced.length > 0 ? Math.max(...sliced.map((r) => r.microSvPerHr)) : null);
    const avgUSvHr =
      toNum(json?.avgUSvHr) ??
      (sliced.length > 0
        ? Number((sliced.reduce((acc, r) => acc + r.microSvPerHr, 0) / sliced.length).toFixed(4))
        : null);
    const radnetStation: RadNetStationSummary | null = json?.radnetStation && typeof json.radnetStation === 'object'
      ? json.radnetStation
      : null;

    const parsed: SafecastRadiationTelemetry = {
      fetchedAtIso: String(json?.fetchedAtIso || new Date().toISOString()),
      isLive: Boolean(json?.isLive ?? sliced.length > 0),
      readings: sliced,
      maxUSvHr,
      avgUSvHr,
      statusLevel: maxUSvHr !== null ? classifyRadiationUSvHr(maxUSvHr) : 'background',
      radnetStation,
      sourceLabel: typeof json?.sourceLabel === 'string' ? json.sourceLabel : (radnetStation ? 'U.S. EPA RadNet + Safecast' : 'Safecast'),
      note: typeof json?.note === 'string' ? json.note : undefined,
    };
    if (parsed.isLive) {
      cachedRadiation = { lat, lon, ts: now, data: parsed };
    }
    return parsed;
  } catch (err: any) {
    return {
      fetchedAtIso: new Date().toISOString(),
      isLive: false,
      readings: [],
      maxUSvHr: null,
      avgUSvHr: null,
      statusLevel: 'background',
      radnetStation: null,
      sourceLabel: 'Radiation proxy unreachable',
      note: err?.name === 'AbortError' ? 'Radiation intel request timed out.' : 'Unable to reach radiation intel proxy.',
    };
  }
}

export function parseVerticalAtmosphericPayload(
  raw: any,
  lat: number,
  lon: number
): VerticalAtmosphericProfile | null {
  const hourly = raw?.hourly;
  if (!hourly || !Array.isArray(hourly.time) || hourly.time.length === 0) return null;

  const times: string[] = hourly.time;
  const curIso = typeof raw?.current?.time === 'string' ? raw.current.time.slice(0, 13) : '';
  let idx = curIso ? times.findIndex((t) => String(t).slice(0, 13) >= curIso) : 0;
  if (idx < 0) idx = 0;

  const levels: VerticalPressureLevel[] = PRESSURE_LEVELS_HPA.map(({ hpa, altFt }) => {
    const t = toNum(hourly[`temperature_${hpa}hPa`]?.[idx]);
    const rh = toNum(hourly[`relative_humidity_${hpa}hPa`]?.[idx]);
    const ws = toNum(hourly[`wind_speed_${hpa}hPa`]?.[idx]);
    const wd = toNum(hourly[`wind_direction_${hpa}hPa`]?.[idx]);
    const gh = toNum(hourly[`geopotential_height_${hpa}hPa`]?.[idx]);
    return {
      pressureHpa: hpa,
      approxAltFt: altFt,
      tempC: t !== null ? Number(t.toFixed(1)) : null,
      rhPct: rh !== null ? Math.round(rh) : null,
      windSpeedKt: ws !== null ? Math.round(ws) : null,
      windDirDeg: wd !== null ? Math.round(wd) : null,
      geopotentialHeightM: gh !== null ? Math.round(gh) : null,
      isInversion: false,
    };
  });

  // Detect thermal inversions (temperature increasing with altitude / lower pressure)
  let hasLowLevelInversion = false;
  for (let i = 1; i < levels.length; i += 1) {
    const lower = levels[i - 1];
    const upper = levels[i];
    if (lower.tempC !== null && upper.tempC !== null && upper.tempC > lower.tempC) {
      upper.isInversion = true;
      if (upper.pressureHpa >= 700) {
        hasLowLevelInversion = true;
      }
    }
  }

  const freezingLevelM = toNum(hourly.freezing_level_height?.[idx]);
  const capeJkg = toNum(hourly.cape?.[idx]);
  const liftedIndex = toNum(hourly.lifted_index?.[idx]);

  return {
    fetchedAtIso: new Date().toISOString(),
    lat,
    lon,
    isLive: true,
    observedAtIso: String(times[idx] || ''),
    freezingLevelM: freezingLevelM !== null ? Math.round(freezingLevelM) : null,
    capeJkg: capeJkg !== null ? Math.round(capeJkg) : null,
    liftedIndex: liftedIndex !== null ? Number(liftedIndex.toFixed(1)) : null,
    hasLowLevelInversion,
    levels,
  };
}

export async function fetchVerticalAtmosphericProfile(
  lat: number,
  lon: number,
  forceRefresh = false
): Promise<VerticalAtmosphericProfile | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedProfile &&
    now - cachedProfile.ts < CACHE_5M_MS &&
    Math.abs(cachedProfile.lat - lat) < 0.1 &&
    Math.abs(cachedProfile.lon - lon) < 0.1
  ) {
    return cachedProfile.data;
  }

  const levelVars = PRESSURE_LEVELS_HPA.flatMap(({ hpa }) => [
    `temperature_${hpa}hPa`,
    `relative_humidity_${hpa}hPa`,
    `wind_speed_${hpa}hPa`,
    `wind_direction_${hpa}hPa`,
    `geopotential_height_${hpa}hPa`,
  ]).join(',');

  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
    `&current=temperature_2m` +
    `&hourly=${levelVars},cape,lifted_index,freezing_level_height` +
    `&wind_speed_unit=kn&forecast_days=1&timezone=auto`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(9000) });
    if (!res.ok) return null;
    const json = await res.json();
    const parsed = parseVerticalAtmosphericPayload(json, lat, lon);
    if (!parsed) return null;
    cachedProfile = { lat, lon, ts: now, data: parsed };
    return parsed;
  } catch {
    return null;
  }
}

export function parseJetStreamBatchPayload(
  raw: any,
  sectors: Array<{
    sectorId: string;
    sectorName: string;
    boundingLatLon: [number, number];
    flightLevel: string;
    averageCoreKnots: number;
    atmosphericImpact: string;
  }>
): LiveJetStreamSectorReading[] {
  const arr = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? [raw] : [];
  return sectors.map((sector, idx) => {
    const item = arr[idx];
    const hourly = item?.hourly;
    const times: string[] = Array.isArray(hourly?.time) ? hourly.time : [];
    const curIso = typeof item?.current?.time === 'string' ? item.current.time.slice(0, 13) : '';
    let tIdx = curIso ? times.findIndex((t) => String(t).slice(0, 13) >= curIso) : 0;
    if (tIdx < 0) tIdx = 0;

    const ws = toNum(hourly?.wind_speed_250hPa?.[tIdx]);
    const wd = toNum(hourly?.wind_direction_250hPa?.[tIdx]);
    const temp = toNum(hourly?.temperature_250hPa?.[tIdx]);
    const rh = toNum(hourly?.relative_humidity_250hPa?.[tIdx]);

    return {
      sectorId: sector.sectorId,
      sectorName: sector.sectorName,
      lat: sector.boundingLatLon[0],
      lon: sector.boundingLatLon[1],
      flightLevel: sector.flightLevel,
      catalogAverageKt: sector.averageCoreKnots,
      liveWind250Kt: ws !== null ? Math.round(ws) : null,
      liveWindDirDeg: wd !== null ? Math.round(wd) : null,
      liveTemp250C: temp !== null ? Number(temp.toFixed(1)) : null,
      liveRh250Pct: rh !== null ? Math.round(rh) : null,
      isLive: ws !== null,
      observedAtIso: times[tIdx] ? String(times[tIdx]) : null,
      atmosphericImpact: sector.atmosphericImpact,
    };
  });
}

export async function fetchLiveJetStreamSectors(
  sectors: Array<{
    sectorId: string;
    sectorName: string;
    boundingLatLon: [number, number];
    flightLevel: string;
    averageCoreKnots: number;
    atmosphericImpact: string;
  }>,
  forceRefresh = false
): Promise<LiveJetStreamSectorReading[]> {
  if (!Array.isArray(sectors) || sectors.length === 0) return [];
  const key = sectors.map((s) => s.sectorId).join(',');
  const now = Date.now();
  if (!forceRefresh && cachedJetStream && cachedJetStream.key === key && now - cachedJetStream.ts < CACHE_5M_MS) {
    return cachedJetStream.data;
  }

  const lats = sectors.map((s) => s.boundingLatLon[0].toFixed(3)).join(',');
  const lons = sectors.map((s) => s.boundingLatLon[1].toFixed(3)).join(',');
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lats}&longitude=${lons}` +
    `&current=temperature_2m` +
    `&hourly=wind_speed_250hPa,wind_direction_250hPa,temperature_250hPa,relative_humidity_250hPa` +
    `&wind_speed_unit=kn&forecast_days=1&timezone=GMT`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(9000) });
    if (!res.ok) return parseJetStreamBatchPayload(null, sectors);
    const json = await res.json();
    const parsed = parseJetStreamBatchPayload(json, sectors);
    cachedJetStream = { key, ts: now, data: parsed };
    return parsed;
  } catch {
    return parseJetStreamBatchPayload(null, sectors);
  }
}

export function parseNoaaOvationAuroraPayload(
  raw: any,
  refLat: number,
  refLon: number
): AuroraOvationTelemetry {
  const coords = Array.isArray(raw?.coordinates) ? raw.coordinates : [];
  let maxGlobalProbPct = 0;
  let northPeakLat: number | null = null;
  let bestDist = Infinity;
  let localAuroraProbPct: number | null = null;
  let nearestGridLat: number | null = null;
  let nearestGridLon: number | null = null;

  for (const pt of coords) {
    if (!Array.isArray(pt) || pt.length < 3) continue;
    const rawLon = toNum(pt[0]);
    const lat = toNum(pt[1]);
    const prob = toNum(pt[2]);
    if (rawLon === null || lat === null || prob === null) continue;
    const lon = rawLon > 180 ? rawLon - 360 : rawLon;

    if (prob > maxGlobalProbPct) {
      maxGlobalProbPct = prob;
    }
    if (lat >= 40 && prob >= 20 && (northPeakLat === null || lat < northPeakLat)) {
      northPeakLat = lat;
    }

    const d = Math.abs(lat - refLat) + Math.min(Math.abs(lon - refLon), 360 - Math.abs(lon - refLon));
    if (d < bestDist) {
      bestDist = d;
      localAuroraProbPct = Math.round(Math.max(0, Math.min(100, prob)));
      nearestGridLat = lat;
      nearestGridLon = lon;
    }
  }

  return {
    observationTimeIso: raw?.['Observation Time'] ? String(raw['Observation Time']) : null,
    forecastTimeIso: raw?.['Forecast Time'] ? String(raw['Forecast Time']) : null,
    localAuroraProbPct,
    nearestGridLat,
    nearestGridLon,
    maxGlobalProbPct: Math.round(maxGlobalProbPct),
    northPeakLat,
    isLive: coords.length > 0,
    ovationNorthUrl: NOAA_SWPC_LIVE_IMAGERY.ovationNorthUrl,
    ovationSouthUrl: NOAA_SWPC_LIVE_IMAGERY.ovationSouthUrl,
    drapGlobalUrl: NOAA_SWPC_LIVE_IMAGERY.drapGlobalUrl,
  };
}

export async function fetchNoaaAuroraOvation(
  refLat: number,
  refLon: number,
  forceRefresh = false
): Promise<AuroraOvationTelemetry> {
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedAurora &&
    now - cachedAurora.ts < CACHE_5M_MS &&
    Math.abs(cachedAurora.lat - refLat) < 1 &&
    Math.abs(cachedAurora.lon - refLon) < 1
  ) {
    return cachedAurora.data;
  }

  try {
    const res = await fetch('https://services.swpc.noaa.gov/json/ovation_aurora_latest.json', {
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) {
      return parseNoaaOvationAuroraPayload(null, refLat, refLon);
    }
    const json = await res.json();
    const parsed = parseNoaaOvationAuroraPayload(json, refLat, refLon);
    cachedAurora = { lat: refLat, lon: refLon, ts: now, data: parsed };
    return parsed;
  } catch {
    return parseNoaaOvationAuroraPayload(null, refLat, refLon);
  }
}

export function parseSensorCommunityPayload(
  raw: any,
  refLat: number,
  refLon: number
): GroundAirMonitorsResult {
  const rows = Array.isArray(raw) ? raw : [];
  const bySensor = new Map<string, GroundAirMonitorReading>();

  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const sensorId = String(row.sensor?.id ?? row.id ?? '').trim();
    const lat = toNum(row.location?.latitude);
    const lon = toNum(row.location?.longitude);
    if (!sensorId || lat === null || lon === null) continue;

    const values = Array.isArray(row.sensordatavalues) ? row.sensordatavalues : [];
    let pm25: number | null = null;
    let pm10: number | null = null;
    for (const v of values) {
      const vt = String(v?.value_type || '').toUpperCase();
      const num = toNum(v?.value);
      if (num === null || num < 0 || num > 2000) continue;
      if (vt === 'P2') pm25 = Number(num.toFixed(1));
      if (vt === 'P1') pm10 = Number(num.toFixed(1));
    }
    if (pm25 === null && pm10 === null) continue;

    const indoor = Number(row.location?.indoor) === 1;
    const ts = String(row.timestamp || '');
    const existing = bySensor.get(sensorId);
    if (existing && existing.timestampIso >= ts) continue;

    bySensor.set(sensorId, {
      sensorId,
      locationId: row.location?.id !== undefined ? String(row.location.id) : null,
      lat,
      lon,
      distanceKm: Number(haversineKm(refLat, refLon, lat, lon).toFixed(1)),
      timestampIso: ts,
      pm25UgM3: pm25,
      pm10UgM3: pm10,
      indoor,
      source: 'Sensor.Community',
    });
  }

  const monitors = Array.from(bySensor.values())
    .sort((a, b) => Number(a.indoor) - Number(b.indoor) || a.distanceKm - b.distanceKm)
    .slice(0, 20);

  return {
    fetchedAtIso: new Date().toISOString(),
    isLive: monitors.length > 0,
    monitors,
    note: monitors.length === 0 ? 'No active Sensor.Community PM monitors reported within radius.' : undefined,
  };
}

export async function fetchGroundAirMonitors(
  lat: number,
  lon: number,
  radiusKm = 50,
  forceRefresh = false
): Promise<GroundAirMonitorsResult> {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return { fetchedAtIso: new Date().toISOString(), isLive: false, monitors: [], note: 'Invalid coordinates.' };
  }
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedGroundAir &&
    now - cachedGroundAir.ts < CACHE_5M_MS &&
    Math.abs(cachedGroundAir.lat - lat) < 0.05 &&
    Math.abs(cachedGroundAir.lon - lon) < 0.05
  ) {
    return cachedGroundAir.data;
  }

  const safeRadius = Math.round(Math.max(5, Math.min(150, radiusKm)));
  const url = `https://data.sensor.community/airrohr/v1/filter/area=${lat.toFixed(3)},${lon.toFixed(3)},${safeRadius}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(9000) });
    if (!res.ok) {
      return {
        fetchedAtIso: new Date().toISOString(),
        isLive: false,
        monitors: [],
        note: `Sensor.Community returned HTTP ${res.status}.`,
      };
    }
    const json = await res.json();
    const parsed = parseSensorCommunityPayload(json, lat, lon);
    cachedGroundAir = { lat, lon, ts: now, data: parsed };
    return parsed;
  } catch (err: any) {
    return {
      fetchedAtIso: new Date().toISOString(),
      isLive: false,
      monitors: [],
      note: err?.name === 'AbortError' ? 'Sensor.Community timed out.' : 'Unable to reach Sensor.Community.',
    };
  }
}

export async function fetchNoaaHmsSmokeGeoJson(
  forceRefresh = false
): Promise<GeoJSON.FeatureCollection | null> {
  const now = Date.now();
  if (!forceRefresh && cachedHmsSmoke && now - cachedHmsSmoke.ts < CACHE_5M_MS) {
    return cachedHmsSmoke.data;
  }

  const url =
    'https://services2.arcgis.com/C8EMgrsFcRFL6LrL/arcgis/rest/services/' +
    'NOAA_Satellite_Smoke_Detection_(v1)/FeatureServer/0/query' +
    '?where=1%3D1&outFields=*&f=geojson&returnGeometry=true';
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return null;
    const json = await res.json();
    if (!json || json.type !== 'FeatureCollection' || !Array.isArray(json.features)) {
      return null;
    }
    cachedHmsSmoke = { ts: now, data: json as GeoJSON.FeatureCollection };
    return json as GeoJSON.FeatureCollection;
  } catch {
    return null;
  }
}

export function parseUsgsWaterServicesPayload(
  raw: any,
  refLat: number,
  refLon: number
): UsgsHydrologyResult {
  const timeSeries = Array.isArray(raw?.value?.timeSeries) ? raw.value.timeSeries : [];
  const bySite = new Map<string, UsgsStreamGaugeReading>();

  for (const ts of timeSeries) {
    const siteInfo = ts?.sourceInfo;
    const siteCode = String(siteInfo?.siteCode?.[0]?.value || '').trim();
    const siteName = String(siteInfo?.siteName || siteCode).trim();
    const geo = siteInfo?.geoLocation?.geogLocation;
    const lat = toNum(geo?.latitude);
    const lon = toNum(geo?.longitude);
    if (!siteCode || lat === null || lon === null) continue;

    const paramCode = String(ts?.variable?.variableCode?.[0]?.value || '').trim();
    const values = Array.isArray(ts?.values?.[0]?.value) ? ts.values[0].value : [];
    const latest = values.length > 0 ? values[values.length - 1] : null;
    const val = toNum(latest?.value);
    if (val === null || val <= -999000) continue; // Ignore USGS sentinel -999999

    const obsIso = latest?.dateTime ? String(latest.dateTime) : null;
    let entry = bySite.get(siteCode);
    if (!entry) {
      entry = {
        siteCode,
        siteName,
        lat,
        lon,
        distanceKm: Number(haversineKm(refLat, refLon, lat, lon).toFixed(1)),
        observedAtIso: obsIso,
        gageHeightFt: null,
        dischargeCfs: null,
        waterTempC: null,
        usgsUrl: `https://waterdata.usgs.gov/monitoring-location/${encodeURIComponent(siteCode)}/`,
      };
      bySite.set(siteCode, entry);
    }

    if (paramCode === '00065') entry.gageHeightFt = Number(val.toFixed(2));
    else if (paramCode === '00060') entry.dischargeCfs = Number(val.toFixed(1));
    else if (paramCode === '00010') entry.waterTempC = Number(val.toFixed(1));
    if (obsIso && (!entry.observedAtIso || obsIso > entry.observedAtIso)) {
      entry.observedAtIso = obsIso;
    }
  }

  const gauges = Array.from(bySite.values())
    .filter((g) => g.gageHeightFt !== null || g.dischargeCfs !== null || g.waterTempC !== null)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 20);

  return {
    fetchedAtIso: new Date().toISOString(),
    isLive: gauges.length > 0,
    gauges,
    note: gauges.length === 0 ? 'No active USGS river/stream gauges reported in this bounding box.' : undefined,
  };
}

export async function fetchNearestUsgsStreamGauges(
  lat: number,
  lon: number,
  halfBoxDeg = 0.65,
  forceRefresh = false
): Promise<UsgsHydrologyResult> {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return { fetchedAtIso: new Date().toISOString(), isLive: false, gauges: [], note: 'Invalid coordinates.' };
  }
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedUsgs &&
    now - cachedUsgs.ts < CACHE_5M_MS &&
    Math.abs(cachedUsgs.lat - lat) < 0.08 &&
    Math.abs(cachedUsgs.lon - lon) < 0.08
  ) {
    return cachedUsgs.data;
  }

  const minLon = (lon - halfBoxDeg).toFixed(3);
  const minLat = Math.max(-89, lat - halfBoxDeg).toFixed(3);
  const maxLon = (lon + halfBoxDeg).toFixed(3);
  const maxLat = Math.min(89, lat + halfBoxDeg).toFixed(3);
  const url =
    `https://waterservices.usgs.gov/nwis/iv/` +
    `?format=json&bBox=${minLon},${minLat},${maxLon},${maxLat}` +
    `&parameterCd=00065,00060,00010&siteStatus=active`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(9000) });
    if (!res.ok) {
      return {
        fetchedAtIso: new Date().toISOString(),
        isLive: false,
        gauges: [],
        note: `USGS Water Services returned HTTP ${res.status}.`,
      };
    }
    const json = await res.json();
    const parsed = parseUsgsWaterServicesPayload(json, lat, lon);
    cachedUsgs = { lat, lon, ts: now, data: parsed };
    return parsed;
  } catch (err: any) {
    return {
      fetchedAtIso: new Date().toISOString(),
      isLive: false,
      gauges: [],
      note: err?.name === 'AbortError' ? 'USGS request timed out.' : 'Unable to reach USGS Water Services.',
    };
  }
}

export function clearEnvironmentalCachesForTests(): void {
  cachedRadiation = null;
  cachedProfile = null;
  cachedJetStream = null;
  cachedAurora = null;
  cachedGroundAir = null;
  cachedHmsSmoke = null;
  cachedUsgs = null;
}
