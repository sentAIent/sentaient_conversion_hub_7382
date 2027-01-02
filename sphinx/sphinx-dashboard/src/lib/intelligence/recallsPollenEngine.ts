// recallsPollenEngine.ts
// Live U.S. FDA openFDA Food, Water & Drug Recalls (via CORS-free server proxy)
// + Global Open-Meteo Copernicus CAMS Pollen / Allergen 3-day Forecast.

import { getRecallsIntelApiUrl } from '../apiConfig';

export interface FdaRecallItem {
  id: string;
  recallNumber: string;
  category: 'food' | 'drug' | string;
  classification: string;
  status: string;
  firm: string;
  productDescription: string;
  reasonForRecall: string;
  hazardTags: string[];
  distributionPattern: string;
  state: string;
  reportDate: string;
  initiationDate: string;
  isNationwide: boolean;
}

export interface FdaRecallsPayload {
  isLive: boolean;
  sourceLabel: string;
  stateCode: string;
  lastUpdated: string;
  totalCount: number;
  classICount: number;
  heavyMetalCount: number;
  recalls: FdaRecallItem[];
  note?: string;
}

export type PollenLevel = 'none' | 'low' | 'moderate' | 'high' | 'very_high';

export interface PollenSpeciesReading {
  key: 'grass' | 'birch' | 'ragweed' | 'alder' | 'mugwort' | 'olive';
  label: string;
  current: number | null;
  peakToday: number | null;
  level: PollenLevel;
  advice: string;
}

export interface PollenDailyPeak {
  dateIso: string;
  dayLabel: string;
  maxGrainsM3: number;
  dominantSpecies: string;
  level: PollenLevel;
}

export interface PollenForecastTelemetry {
  fetchedAtIso: string;
  lat: number;
  lon: number;
  isLive: boolean;
  sourceLabel: string;
  dominantSpecies: string;
  overallPeak: number;
  overallLevel: PollenLevel;
  species: PollenSpeciesReading[];
  dailyPeaks: PollenDailyPeak[];
  note?: string;
}

const SPECIES_META: Array<{ key: PollenSpeciesReading['key']; label: string; apiField: string }> = [
  { key: 'grass', label: 'Grass', apiField: 'grass_pollen' },
  { key: 'birch', label: 'Birch', apiField: 'birch_pollen' },
  { key: 'ragweed', label: 'Ragweed', apiField: 'ragweed_pollen' },
  { key: 'alder', label: 'Alder', apiField: 'alder_pollen' },
  { key: 'mugwort', label: 'Mugwort', apiField: 'mugwort_pollen' },
  { key: 'olive', label: 'Olive', apiField: 'olive_pollen' },
];

function toNullableNum(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function classifyPollenLevel(grainsM3: number | null): { level: PollenLevel; label: string; advice: string } {
  if (grainsM3 === null || !Number.isFinite(grainsM3) || grainsM3 <= 0) {
    return { level: 'none', label: 'None / Nil', advice: 'Minimal airborne allergen load detected.' };
  }
  if (grainsM3 < 10) {
    return { level: 'low', label: 'Low', advice: 'Comfortable for most people; sensitive individuals may notice mild symptoms.' };
  }
  if (grainsM3 < 50) {
    return { level: 'moderate', label: 'Moderate', advice: 'Keep bedroom windows shut during breezy afternoons.' };
  }
  if (grainsM3 < 150) {
    return { level: 'high', label: 'High', advice: 'Consider HEPA filtration indoors, sunglasses outdoors, and showering after exposure.' };
  }
  return { level: 'very_high', label: 'Very High', advice: 'Severe allergen load — limit outdoor exertion and follow allergy action plans.' };
}

export function parseOpenMeteoPollenPayload(raw: any, lat: number, lon: number): PollenForecastTelemetry | null {
  if (!raw || typeof raw !== 'object') return null;
  const current = raw.current && typeof raw.current === 'object' ? raw.current : {};
  const hourly = raw.hourly && typeof raw.hourly === 'object' ? raw.hourly : {};
  const times: string[] = Array.isArray(hourly.time) ? hourly.time : [];

  const todayIso = times.length > 0 ? String(times[0]).slice(0, 10) : '';
  const species: PollenSpeciesReading[] = SPECIES_META.map(({ key, label, apiField }) => {
    const cur = toNullableNum(current[apiField]);
    const hArr: unknown[] = Array.isArray(hourly[apiField]) ? hourly[apiField] : [];
    const todayVals: number[] = [];
    for (let i = 0; i < Math.min(24, hArr.length); i++) {
      if (todayIso && times[i] && !String(times[i]).startsWith(todayIso)) continue;
      const n = toNullableNum(hArr[i]);
      if (n !== null) todayVals.push(n);
    }
    const peakToday = todayVals.length > 0 ? Number(Math.max(...todayVals).toFixed(1)) : cur;
    const refVal = peakToday ?? cur;
    const info = classifyPollenLevel(refVal);
    return {
      key,
      label,
      current: cur !== null ? Number(cur.toFixed(1)) : null,
      peakToday: peakToday !== null ? Number(peakToday.toFixed(1)) : null,
      level: info.level,
      advice: info.advice,
    };
  });

  const dayMap = new Map<string, { maxVal: number; species: string }>();
  for (let i = 0; i < times.length; i++) {
    const dateIso = String(times[i] || '').slice(0, 10);
    if (!dateIso) continue;
    const entry = dayMap.get(dateIso) || { maxVal: 0, species: 'None' };
    for (const meta of SPECIES_META) {
      const val = toNullableNum(hourly[meta.apiField]?.[i]);
      if (val !== null && val > entry.maxVal) {
        entry.maxVal = val;
        entry.species = meta.label;
      }
    }
    dayMap.set(dateIso, entry);
  }

  const dailyPeaks: PollenDailyPeak[] = Array.from(dayMap.entries())
    .slice(0, 3)
    .map(([dateIso, info], idx) => {
      const d = new Date(`${dateIso}T12:00:00Z`);
      const dayLabel =
        idx === 0
          ? 'Today'
          : Number.isNaN(d.getTime())
            ? dateIso
            : d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
      return {
        dateIso,
        dayLabel,
        maxGrainsM3: Number(info.maxVal.toFixed(1)),
        dominantSpecies: info.maxVal > 0 ? info.species : 'None',
        level: classifyPollenLevel(info.maxVal).level,
      };
    });

  let dominantSpecies = 'None';
  let overallPeak = 0;
  for (const s of species) {
    const v = s.peakToday ?? s.current ?? 0;
    if (v > overallPeak) {
      overallPeak = v;
      dominantSpecies = s.label;
    }
  }
  const hasAnyNumeric = species.some((s) => s.current !== null || s.peakToday !== null);

  return {
    fetchedAtIso: new Date().toISOString(),
    lat,
    lon,
    isLive: hasAnyNumeric,
    sourceLabel: 'Open-Meteo / Copernicus CAMS Pollen',
    dominantSpecies: overallPeak > 0 ? dominantSpecies : 'None',
    overallPeak: Number(overallPeak.toFixed(1)),
    overallLevel: classifyPollenLevel(overallPeak).level,
    species,
    dailyPeaks,
    note: hasAnyNumeric ? undefined : 'Pollen forecast unavailable or off-season for this region.',
  };
}

let cachedRecalls: { key: string; ts: number; data: FdaRecallsPayload } | null = null;
let cachedPollen: { key: string; ts: number; data: PollenForecastTelemetry } | null = null;
const CACHE_TTL_MS = 10 * 60 * 1000;

export async function fetchLiveFdaRecalls(opts: { state?: string; q?: string; limit?: number } = {}): Promise<FdaRecallsPayload> {
  const state = (opts.state || '').replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 2);
  const q = (opts.q || '').trim();
  const limit = Math.max(5, Math.min(40, opts.limit || 25));
  const key = `${state}|${q}|${limit}`;
  if (cachedRecalls && cachedRecalls.key === key && Date.now() - cachedRecalls.ts < CACHE_TTL_MS) {
    return cachedRecalls.data;
  }

  const qs = new URLSearchParams();
  if (state) qs.set('state', state);
  if (q) qs.set('q', q);
  qs.set('limit', String(limit));

  try {
    const res = await fetch(`${getRecallsIntelApiUrl()}?${qs.toString()}`, {
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      return {
        isLive: false,
        sourceLabel: 'U.S. FDA openFDA Enforcement API',
        stateCode: state || 'US',
        lastUpdated: new Date().toISOString().slice(0, 10),
        totalCount: 0,
        classICount: 0,
        heavyMetalCount: 0,
        recalls: [],
        note: `Recalls proxy returned HTTP ${res.status}.`,
      };
    }
    const json = await res.json();
    const payload: FdaRecallsPayload = {
      isLive: Boolean(json?.isLive),
      sourceLabel: String(json?.sourceLabel || 'U.S. FDA openFDA Enforcement API'),
      stateCode: String(json?.stateCode || state || 'US'),
      lastUpdated: String(json?.lastUpdated || new Date().toISOString().slice(0, 10)),
      totalCount: Number(json?.totalCount || 0),
      classICount: Number(json?.classICount || 0),
      heavyMetalCount: Number(json?.heavyMetalCount || 0),
      recalls: Array.isArray(json?.recalls) ? json.recalls : [],
    };
    if (payload.isLive) cachedRecalls = { key, ts: Date.now(), data: payload };
    return payload;
  } catch (err: any) {
    return {
      isLive: false,
      sourceLabel: 'U.S. FDA openFDA Enforcement API',
      stateCode: state || 'US',
      lastUpdated: new Date().toISOString().slice(0, 10),
      totalCount: 0,
      classICount: 0,
      heavyMetalCount: 0,
      recalls: [],
      note: err?.name === 'AbortError' ? 'openFDA request timed out.' : 'Unable to reach recalls proxy.',
    };
  }
}

export async function fetchLivePollenForecast(lat: number, lon: number, forceRefresh = false): Promise<PollenForecastTelemetry> {
  const key = `${lat.toFixed(2)}:${lon.toFixed(2)}`;
  if (!forceRefresh && cachedPollen && cachedPollen.key === key && Date.now() - cachedPollen.ts < CACHE_TTL_MS) {
    return cachedPollen.data;
  }
  const fields = SPECIES_META.map((m) => m.apiField).join(',');
  const url =
    `https://air-quality-api.open-meteo.com/v1/air-quality` +
    `?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
    `&current=${fields}&hourly=${fields}&forecast_days=3&timezone=auto`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(9000) });
    if (!res.ok) {
      return {
        fetchedAtIso: new Date().toISOString(),
        lat,
        lon,
        isLive: false,
        sourceLabel: 'Open-Meteo / Copernicus CAMS Pollen',
        dominantSpecies: 'None',
        overallPeak: 0,
        overallLevel: 'none',
        species: [],
        dailyPeaks: [],
        note: `Pollen API returned HTTP ${res.status}.`,
      };
    }
    const json = await res.json();
    const parsed = parseOpenMeteoPollenPayload(json, lat, lon);
    if (!parsed) {
      return {
        fetchedAtIso: new Date().toISOString(),
        lat,
        lon,
        isLive: false,
        sourceLabel: 'Open-Meteo / Copernicus CAMS Pollen',
        dominantSpecies: 'None',
        overallPeak: 0,
        overallLevel: 'none',
        species: [],
        dailyPeaks: [],
        note: 'Pollen payload could not be parsed.',
      };
    }
    if (parsed.isLive) cachedPollen = { key, ts: Date.now(), data: parsed };
    return parsed;
  } catch (err: any) {
    return {
      fetchedAtIso: new Date().toISOString(),
      lat,
      lon,
      isLive: false,
      sourceLabel: 'Open-Meteo / Copernicus CAMS Pollen',
      dominantSpecies: 'None',
      overallPeak: 0,
      overallLevel: 'none',
      species: [],
      dailyPeaks: [],
      note: err?.name === 'AbortError' ? 'Pollen request timed out.' : 'Unable to reach Open-Meteo pollen API.',
    };
  }
}
