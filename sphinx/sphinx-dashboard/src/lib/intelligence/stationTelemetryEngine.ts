// stationTelemetryEngine.ts
// Live official measurement feeds for:
//  1. Standard Surface Weather Stations (NOAA NWS ASOS / AWOS + METAR)
//  2. NEXRAD WSR-88D Doppler Weather Radars (NOAA NWS Radar API)
//  3. Ionospheric Research Arrays & Global Ionosondes (GIRO / KC2G + NOAA SWPC)

export interface SurfaceWeatherStationObservation {
  stationId: string;
  stationName: string;
  lat: number;
  lon: number;
  distanceKm: number;
  elevationM: number | null;
  observedAtIso: string;
  tempC: number | null;
  dewpointC: number | null;
  relativeHumidityPct: number | null;
  windSpeedKt: number | null;
  windGustKt: number | null;
  windDirectionDeg: number | null;
  barometricPressureHpa: number | null;
  seaLevelPressureHpa: number | null;
  visibilityKm: number | null;
  textDescription: string;
  cloudLayers: Array<{ amount: string; baseMeters: number | null }>;
  rawMetar: string | null;
}

export interface NwsWeatherStationsResult {
  stations: SurfaceWeatherStationObservation[];
  nearestRadarId: string | null;
  gridOffice: string | null;
  note?: string;
}

export interface NexradLiveTelemetry {
  stationId: string;
  name: string;
  stationType: string;
  elevationM: number | null;
  lat: number | null;
  lon: number | null;
  rdaStatus: string;
  mode: string;
  vcp: string | null;
  operabilityStatus: string;
  superResolution: string | null;
  lastReceivedIso: string | null;
  latencySec: number | null;
  level2LatencySec: number | null;
  nwsRadarUrl: string;
  iemCompositeUrl: string;
}

export interface IonosondeLiveReading {
  stationCode: string;
  name: string;
  lat: number;
  lon: number;
  distanceKm: number;
  measuredAtIso: string;
  foF2Mhz: number | null;
  mufdMhz: number | null;
  hmF2Km: number | null;
  mdFactor: number | null;
  confidence: number | null;
}

export interface IonosphericNetworkTelemetry {
  fetchedAtIso: string;
  sounders: IonosondeLiveReading[];
  noaaScales: {
    rScale: number;
    sScale: number;
    gScale: number;
    rText: string;
    sText: string;
    gText: string;
  } | null;
  goesXrayFluxWm2: number | null;
  goesXrayClass: string | null;
}

export interface StationBarometricTrend {
  stationId: string;
  latestHpa: number | null;
  latestIso: string | null;
  delta3hHpa: number | null;
  delta24hHpa: number | null;
  trend3h: 'rising_rapidly' | 'rising' | 'steady' | 'falling' | 'falling_rapidly' | 'unknown';
  trendLabel: string;
  sampleCount: number;
}

const NWS_HEADERS = {
  Accept: 'application/geo+json',
};

const CACHE_5M_MS = 5 * 60 * 1000;
const CACHE_3M_MS = 3 * 60 * 1000;

let cachedStations: { lat: number; lon: number; ts: number; data: NwsWeatherStationsResult } | null = null;
const cachedBarometricTrends = new Map<string, { ts: number; data: StationBarometricTrend }>();
const cachedNexrad = new Map<string, { ts: number; data: NexradLiveTelemetry }>();
let cachedIonosphere: { lat: number; lon: number; ts: number; data: IonosphericNetworkTelemetry } | null = null;

function toNum(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestNexradStationId(
  lat: number,
  lon: number,
  stations: Array<{ id: string; lat: number; lon: number }>
): string | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !Array.isArray(stations) || stations.length === 0) {
    return null;
  }
  let bestId: string | null = null;
  let bestDist = Infinity;
  for (const st of stations) {
    if (!Number.isFinite(st.lat) || !Number.isFinite(st.lon)) continue;
    const d = haversineKm(lat, lon, st.lat, st.lon);
    if (d < bestDist) {
      bestDist = d;
      bestId = st.id;
    }
  }
  return bestId;
}

function convertTempToC(q: any): number | null {
  const v = toNum(q?.value);
  if (v === null) return null;
  const u = String(q?.unitCode || '');
  if (u.includes('degF')) return Number((((v - 32) * 5) / 9).toFixed(1));
  return Number(v.toFixed(1));
}

function convertWindToKnots(q: any): number | null {
  const v = toNum(q?.value);
  if (v === null) return null;
  const u = String(q?.unitCode || '');
  if (u.includes('km_h-1')) return Number((v * 0.539957).toFixed(1));
  if (u.includes('m_s-1')) return Number((v * 1.94384).toFixed(1));
  if (u.includes('mi_h-1') || u.includes('mph')) return Number((v * 0.868976).toFixed(1));
  return Number(v.toFixed(1));
}

function convertPressureToHpa(q: any): number | null {
  const v = toNum(q?.value);
  if (v === null) return null;
  const u = String(q?.unitCode || '');
  if (u.includes(':Pa') || u === 'wmoUnit:Pa') return Number((v / 100).toFixed(1));
  return Number(v.toFixed(1));
}

function convertMetersToKm(q: any): number | null {
  const v = toNum(q?.value);
  if (v === null) return null;
  const u = String(q?.unitCode || '');
  if (u.includes(':km')) return Number(v.toFixed(1));
  return Number((v / 1000).toFixed(1));
}

export function parseNwsObservationPayload(
  stationFeature: any,
  obsRaw: any,
  refLat: number,
  refLon: number
): SurfaceWeatherStationObservation | null {
  const stProps = stationFeature?.properties || {};
  const obsProps = obsRaw?.properties || {};
  const coords = stationFeature?.geometry?.coordinates || obsRaw?.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const lon = toNum(coords[0]);
  const lat = toNum(coords[1]);
  if (lat === null || lon === null) return null;

  const stationId = String(stProps.stationIdentifier || obsProps.station?.split('/').pop() || '').trim();
  if (!stationId) return null;

  const cloudLayers = Array.isArray(obsProps.cloudLayers)
    ? obsProps.cloudLayers
        .filter((l: any) => l && l.amount)
        .map((l: any) => ({
          amount: String(l.amount),
          baseMeters: toNum(l.base?.value),
        }))
    : [];

  const elevVal = toNum(obsProps.elevation?.value ?? stProps.elevation?.value);
  const rhVal = toNum(obsProps.relativeHumidity?.value);
  const windDir = toNum(obsProps.windDirection?.value);

  return {
    stationId,
    stationName: String(stProps.name || stationId),
    lat,
    lon,
    distanceKm: Number(haversineKm(refLat, refLon, lat, lon).toFixed(1)),
    elevationM: elevVal !== null ? Math.round(elevVal) : null,
    observedAtIso: String(obsProps.timestamp || ''),
    tempC: convertTempToC(obsProps.temperature),
    dewpointC: convertTempToC(obsProps.dewpoint),
    relativeHumidityPct: rhVal !== null ? Math.round(rhVal) : null,
    windSpeedKt: convertWindToKnots(obsProps.windSpeed),
    windGustKt: convertWindToKnots(obsProps.windGust),
    windDirectionDeg: windDir !== null ? Math.round(windDir) : null,
    barometricPressureHpa: convertPressureToHpa(obsProps.barometricPressure),
    seaLevelPressureHpa: convertPressureToHpa(obsProps.seaLevelPressure),
    visibilityKm: convertMetersToKm(obsProps.visibility),
    textDescription: String(obsProps.textDescription || '').trim() || 'Reported',
    cloudLayers,
    rawMetar: typeof obsProps.rawMessage === 'string' && obsProps.rawMessage.trim()
      ? obsProps.rawMessage.trim()
      : null,
  };
}

export async function fetchNearestNwsWeatherStations(
  lat: number,
  lon: number,
  forceRefresh = false
): Promise<NwsWeatherStationsResult> {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return { stations: [], nearestRadarId: null, gridOffice: null, note: 'Invalid coordinates.' };
  }

  const now = Date.now();
  if (
    !forceRefresh &&
    cachedStations &&
    now - cachedStations.ts < CACHE_5M_MS &&
    Math.abs(cachedStations.lat - lat) < 0.05 &&
    Math.abs(cachedStations.lon - lon) < 0.05
  ) {
    return cachedStations.data;
  }

  try {
    const ptRes = await fetch(`https://api.weather.gov/points/${lat.toFixed(4)},${lon.toFixed(4)}`, {
      headers: NWS_HEADERS,
      signal: AbortSignal.timeout(8000),
    });
    if (ptRes.status === 404) {
      return {
        stations: [],
        nearestRadarId: null,
        gridOffice: null,
        note: 'NOAA NWS ASOS/AWOS stations cover U.S. territories only.',
      };
    }
    if (!ptRes.ok) {
      return {
        stations: [],
        nearestRadarId: null,
        gridOffice: null,
        note: `NOAA NWS points lookup returned HTTP ${ptRes.status}.`,
      };
    }
    const ptJson = await ptRes.json();
    const stationsUrl = ptJson?.properties?.observationStations;
    const nearestRadarId = ptJson?.properties?.radarStation ? String(ptJson.properties.radarStation) : null;
    const gridOffice = ptJson?.properties?.gridId ? String(ptJson.properties.gridId) : null;

    if (!stationsUrl || typeof stationsUrl !== 'string') {
      return {
        stations: [],
        nearestRadarId,
        gridOffice,
        note: 'No observation station list returned for this sector.',
      };
    }

    const listRes = await fetch(stationsUrl, {
      headers: NWS_HEADERS,
      signal: AbortSignal.timeout(8000),
    });
    if (!listRes.ok) {
      return {
        stations: [],
        nearestRadarId,
        gridOffice,
        note: `Station list lookup returned HTTP ${listRes.status}.`,
      };
    }
    const listJson = await listRes.json();
    const features = Array.isArray(listJson?.features) ? listJson.features : [];
    const sortedFeatures = features
      .map((f: any) => {
        const c = f?.geometry?.coordinates;
        if (!Array.isArray(c) || c.length < 2) return null;
        return { f, dist: haversineKm(lat, lon, Number(c[1]), Number(c[0])) };
      })
      .filter((x: any): x is { f: any; dist: number } => Boolean(x && Number.isFinite(x.dist)))
      .sort((a: { dist: number }, b: { dist: number }) => a.dist - b.dist)
      .slice(0, 4);

    const settled = await Promise.all(
      sortedFeatures.map(async ({ f }: { f: any }) => {
        const stId = f?.properties?.stationIdentifier;
        if (!stId) return null;
        try {
          const obsRes = await fetch(
            `https://api.weather.gov/stations/${encodeURIComponent(stId)}/observations/latest`,
            { headers: NWS_HEADERS, signal: AbortSignal.timeout(7000) }
          );
          if (!obsRes.ok) return null;
          const obsJson = await obsRes.json();
          return parseNwsObservationPayload(f, obsJson, lat, lon);
        } catch {
          return null;
        }
      })
    );

    const stations = settled
      .filter((s): s is SurfaceWeatherStationObservation => Boolean(s))
      .sort((a, b) => a.distanceKm - b.distanceKm);

    const result: NwsWeatherStationsResult = {
      stations,
      nearestRadarId,
      gridOffice,
      note: stations.length === 0 ? 'No recent ASOS/METAR observations reported for nearest stations.' : undefined,
    };
    cachedStations = { lat, lon, ts: now, data: result };
    return result;
  } catch (err: any) {
    return {
      stations: [],
      nearestRadarId: null,
      gridOffice: null,
      note: err?.name === 'AbortError' ? 'NOAA NWS station request timed out.' : 'Unable to reach NOAA NWS stations API.',
    };
  }
}

export function parseNwsNexradStationPayload(raw: any): NexradLiveTelemetry | null {
  const p = raw?.properties;
  if (!p || typeof p !== 'object') return null;
  const stationId = String(p.id || '').trim().toUpperCase();
  if (!stationId) return null;

  const rda = p.rda?.properties || {};
  const latency = p.latency || {};
  const coords = raw?.geometry?.coordinates;
  const lon = Array.isArray(coords) ? toNum(coords[0]) : null;
  const lat = Array.isArray(coords) ? toNum(coords[1]) : null;
  const elevVal = toNum(p.elevation?.value);

  return {
    stationId,
    name: String(p.name || stationId),
    stationType: String(p.stationType || 'WSR-88D'),
    elevationM: elevVal !== null ? Math.round(elevVal) : null,
    lat,
    lon,
    rdaStatus: String(rda.status || 'UNKNOWN'),
    mode: String(rda.mode || 'UNKNOWN'),
    vcp: rda.volumeCoveragePattern ? String(rda.volumeCoveragePattern) : null,
    operabilityStatus: String(rda.operabilityStatus || 'Unknown'),
    superResolution: rda.superResolutionStatus ? String(rda.superResolutionStatus) : null,
    lastReceivedIso: latency.levelTwoLastReceivedTime || rda.timestamp || null,
    latencySec: toNum(latency.current?.value),
    level2LatencySec: toNum(latency.average?.value),
    nwsRadarUrl: `https://radar.weather.gov/station/${encodeURIComponent(stationId)}/standard`,
    iemCompositeUrl: `https://mesonet.agron.iastate.edu/data/gis/images/4326/USCOMP/n0q_0.png`,
  };
}

export async function fetchLiveNexradTelemetry(
  stationId: string,
  forceRefresh = false
): Promise<NexradLiveTelemetry | null> {
  const cleanId = String(stationId || '').trim().toUpperCase();
  if (!cleanId) return null;

  const now = Date.now();
  const cached = cachedNexrad.get(cleanId);
  if (!forceRefresh && cached && now - cached.ts < CACHE_3M_MS) {
    return cached.data;
  }

  try {
    const res = await fetch(`https://api.weather.gov/radar/stations/${encodeURIComponent(cleanId)}`, {
      headers: NWS_HEADERS,
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const parsed = parseNwsNexradStationPayload(json);
    if (!parsed) return null;
    cachedNexrad.set(cleanId, { ts: now, data: parsed });
    return parsed;
  } catch {
    return null;
  }
}

export function classifyXrayFlux(fluxWm2: number | null): string | null {
  if (fluxWm2 === null || !Number.isFinite(fluxWm2) || fluxWm2 <= 0) return null;
  if (fluxWm2 >= 1e-4) return `X${(fluxWm2 / 1e-4).toFixed(1)}`;
  if (fluxWm2 >= 1e-5) return `M${(fluxWm2 / 1e-5).toFixed(1)}`;
  if (fluxWm2 >= 1e-6) return `C${(fluxWm2 / 1e-6).toFixed(1)}`;
  if (fluxWm2 >= 1e-7) return `B${(fluxWm2 / 1e-7).toFixed(1)}`;
  return `A${(fluxWm2 / 1e-8).toFixed(1)}`;
}

export function parseKc2gIonosondePayload(
  rows: any,
  refLat: number,
  refLon: number
): IonosondeLiveReading[] {
  if (!Array.isArray(rows)) return [];
  const parsed: IonosondeLiveReading[] = [];
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const st = row.station || {};
    const lat = toNum(st.latitude);
    const lon = toNum(st.longitude);
    const code = String(st.code || '').trim();
    if (!code || lat === null || lon === null) continue;
    const foF2Mhz = toNum(row.fof2);
    const mufdMhz = toNum(row.mufd);
    if (foF2Mhz === null && mufdMhz === null) continue;
    const hmF2Km = toNum(row.hmf2);
    const mdFactor = toNum(row.md);
    const confidence = toNum(row.cs);

    parsed.push({
      stationCode: code,
      name: String(st.name || code),
      lat,
      lon: lon > 180 ? lon - 360 : lon,
      distanceKm: Number(haversineKm(refLat, refLon, lat, lon > 180 ? lon - 360 : lon).toFixed(0)),
      measuredAtIso: String(row.time || ''),
      foF2Mhz: foF2Mhz !== null ? Number(foF2Mhz.toFixed(2)) : null,
      mufdMhz: mufdMhz !== null ? Number(mufdMhz.toFixed(2)) : null,
      hmF2Km: hmF2Km !== null ? Math.round(hmF2Km) : null,
      mdFactor: mdFactor !== null ? Number(mdFactor.toFixed(2)) : null,
      confidence: confidence !== null ? Math.round(confidence) : null,
    });
  }
  return parsed.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 40);
}

export async function fetchLiveIonosphericTelemetry(
  refLat: number,
  refLon: number,
  forceRefresh = false
): Promise<IonosphericNetworkTelemetry> {
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedIonosphere &&
    now - cachedIonosphere.ts < CACHE_5M_MS &&
    Math.abs(cachedIonosphere.lat - refLat) < 1 &&
    Math.abs(cachedIonosphere.lon - refLon) < 1
  ) {
    return cachedIonosphere.data;
  }

  const [sounderRes, scalesRes, xrayRes] = await Promise.all([
    fetch('https://prop.kc2g.com/api/stations.json', { signal: AbortSignal.timeout(9000) }).catch(() => null),
    fetch('https://services.swpc.noaa.gov/products/noaa-scales.json', { signal: AbortSignal.timeout(8000) }).catch(() => null),
    fetch('https://services.swpc.noaa.gov/json/goes/primary/xrays-6-hour.json', { signal: AbortSignal.timeout(8000) }).catch(() => null),
  ]);

  let sounders: IonosondeLiveReading[] = [];
  if (sounderRes && sounderRes.ok) {
    const raw = await sounderRes.json().catch(() => null);
    sounders = parseKc2gIonosondePayload(raw, refLat, refLon);
  }

  let noaaScales: IonosphericNetworkTelemetry['noaaScales'] = null;
  if (scalesRes && scalesRes.ok) {
    const scJson = await scalesRes.json().catch(() => null);
    const cur = scJson?.['0'] || scJson?.[0];
    if (cur) {
      noaaScales = {
        rScale: Number(cur?.R?.Scale ?? 0) || 0,
        sScale: Number(cur?.S?.Scale ?? 0) || 0,
        gScale: Number(cur?.G?.Scale ?? 0) || 0,
        rText: String(cur?.R?.Text || 'none'),
        sText: String(cur?.S?.Text || 'none'),
        gText: String(cur?.G?.Text || 'none'),
      };
    }
  }

  let goesXrayFluxWm2: number | null = null;
  if (xrayRes && xrayRes.ok) {
    const xrJson = await xrayRes.json().catch(() => null);
    if (Array.isArray(xrJson) && xrJson.length > 0) {
      for (let i = xrJson.length - 1; i >= 0; i -= 1) {
        const row = xrJson[i];
        if (row?.energy === '0.1-0.8nm' && Number.isFinite(Number(row.flux))) {
          goesXrayFluxWm2 = Number(row.flux);
          break;
        }
      }
      if (goesXrayFluxWm2 === null) {
        const last = xrJson[xrJson.length - 1];
        goesXrayFluxWm2 = toNum(last?.flux);
      }
    }
  }

  const data: IonosphericNetworkTelemetry = {
    fetchedAtIso: new Date().toISOString(),
    sounders,
    noaaScales,
    goesXrayFluxWm2,
    goesXrayClass: classifyXrayFlux(goesXrayFluxWm2),
  };
  cachedIonosphere = { lat: refLat, lon: refLon, ts: now, data };
  return data;
}

export function computeNwsBarometricTrend(
  stationId: string,
  obsGeoJson: any
): StationBarometricTrend {
  const features = Array.isArray(obsGeoJson?.features) ? obsGeoJson.features : [];
  const points: Array<{ tsMs: number; iso: string; hpa: number }> = [];

  for (const f of features) {
    const p = f?.properties;
    if (!p) continue;
    const iso = String(p.timestamp || '');
    const tsMs = Date.parse(iso);
    if (!Number.isFinite(tsMs)) continue;
    const hpa = convertPressureToHpa(p.seaLevelPressure) ?? convertPressureToHpa(p.barometricPressure);
    if (hpa === null || hpa < 850 || hpa > 1100) continue;
    points.push({ tsMs, iso, hpa });
  }

  points.sort((a, b) => b.tsMs - a.tsMs);
  if (points.length === 0) {
    return {
      stationId,
      latestHpa: null,
      latestIso: null,
      delta3hHpa: null,
      delta24hHpa: null,
      trend3h: 'unknown',
      trendLabel: 'No Pressure History',
      sampleCount: 0,
    };
  }

  const latest = points[0];
  const findClosest = (targetMs: number, maxDiffMs: number) => {
    let best: { tsMs: number; iso: string; hpa: number } | null = null;
    let bestDiff = Infinity;
    for (const pt of points) {
      const diff = Math.abs(pt.tsMs - targetMs);
      if (diff < bestDiff && diff <= maxDiffMs) {
        bestDiff = diff;
        best = pt;
      }
    }
    return best;
  };

  const p3h = findClosest(latest.tsMs - 3 * 3600 * 1000, 90 * 60 * 1000);
  const p24h = findClosest(latest.tsMs - 24 * 3600 * 1000, 4 * 3600 * 1000);

  const delta3hHpa = p3h ? Number((latest.hpa - p3h.hpa).toFixed(1)) : null;
  const delta24hHpa = p24h ? Number((latest.hpa - p24h.hpa).toFixed(1)) : null;

  let trend3h: StationBarometricTrend['trend3h'] = 'unknown';
  let trendLabel = 'Insufficient 3h Data';
  if (delta3hHpa !== null) {
    if (delta3hHpa <= -2.0) {
      trend3h = 'falling_rapidly';
      trendLabel = 'Falling Rapidly (Storm Approach)';
    } else if (delta3hHpa <= -0.7) {
      trend3h = 'falling';
      trendLabel = 'Falling';
    } else if (delta3hHpa >= 2.0) {
      trend3h = 'rising_rapidly';
      trendLabel = 'Rising Rapidly';
    } else if (delta3hHpa >= 0.7) {
      trend3h = 'rising';
      trendLabel = 'Rising';
    } else {
      trend3h = 'steady';
      trendLabel = 'Steady';
    }
  }

  return {
    stationId,
    latestHpa: latest.hpa,
    latestIso: latest.iso,
    delta3hHpa,
    delta24hHpa,
    trend3h,
    trendLabel,
    sampleCount: points.length,
  };
}

export async function fetchNwsStationBarometricTrend(
  stationId: string,
  forceRefresh = false
): Promise<StationBarometricTrend | null> {
  const cleanId = String(stationId || '').trim().toUpperCase();
  if (!cleanId) return null;

  const now = Date.now();
  const cached = cachedBarometricTrends.get(cleanId);
  if (!forceRefresh && cached && now - cached.ts < CACHE_5M_MS) {
    return cached.data;
  }

  try {
    const res = await fetch(
      `https://api.weather.gov/stations/${encodeURIComponent(cleanId)}/observations?limit=24`,
      { headers: NWS_HEADERS, signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) return null;
    const json = await res.json();
    const trend = computeNwsBarometricTrend(cleanId, json);
    cachedBarometricTrends.set(cleanId, { ts: now, data: trend });
    return trend;
  } catch {
    return null;
  }
}

export function clearStationTelemetryCachesForTests(): void {
  cachedStations = null;
  cachedBarometricTrends.clear();
  cachedNexrad.clear();
  cachedIonosphere = null;
}
