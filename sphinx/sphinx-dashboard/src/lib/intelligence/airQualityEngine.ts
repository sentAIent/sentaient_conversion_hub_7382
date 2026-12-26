// airQualityEngine.ts
// SPHINX Verified Environmental Air Quality Telemetry Engine
// Backed by Open-Meteo Air Quality API (Copernicus CAMS / NOAA models):
// US AQI, European AQI, PM2.5, PM10, Ozone (O₃), NO₂, SO₂, CO, Dust, AOD, and Seasonal Pollen.

export type EpaAqiCategory =
  | 'good'
  | 'moderate'
  | 'unhealthy_sensitive'
  | 'unhealthy'
  | 'very_unhealthy'
  | 'hazardous';

export interface AirQualityPollen {
  grass: number | null;
  birch: number | null;
  ragweed: number | null;
  alder: number | null;
  mugwort: number | null;
  olive: number | null;
}

export interface AirQualityCurrent {
  usAqi: number;
  europeanAqi: number | null;
  pm25: number;
  pm10: number;
  ozone: number;
  nitrogenDioxide: number;
  sulphurDioxide: number;
  carbonMonoxide: number;
  dust: number;
  aerosolOpticalDepth: number | null;
  pollen: AirQualityPollen;
  category: EpaAqiCategory;
  categoryLabel: string;
  healthAdvice: string;
  dominantPollutant: string;
  observedAtIso: string;
}

export interface AirQualityHourlyPoint {
  time: string;
  hourLabel: string;
  usAqi: number;
  pm25: number;
  pm10: number;
  ozone: number;
  dust: number;
}

export interface AirQualityDailyForecast {
  date: string;
  dayLabel: string;
  peakUsAqi: number;
  avgUsAqi: number;
  peakPm25: number;
  peakOzone: number;
  peakDust: number;
  category: EpaAqiCategory;
  categoryLabel: string;
}

export interface DailyAirQualityLogEntry {
  dateIso: string;
  locationName: string;
  usAqi: number;
  pm25: number;
  pm10: number;
  ozone: number;
  nitrogenDioxide: number;
  dust: number;
  categoryLabel: string;
  dominantPollutant: string;
  recordedAtIso: string;
}

export interface AirQualityTelemetry {
  locationName: string;
  lat: number;
  lon: number;
  isLive: boolean;
  sourceLabel: string;
  current: AirQualityCurrent;
  next24Hours: AirQualityHourlyPoint[];
  dailyForecast: AirQualityDailyForecast[];
}

export interface AqiClassification {
  category: EpaAqiCategory;
  label: string;
  advice: string;
  badgeClass: string;
  accentClass: string;
}

const AQ_LOG_STORAGE_KEY = 'sphinx_air_quality_daily_log_v1';
const CACHE_TTL_MS = 5 * 60 * 1000;

let cachedTelemetry: { lat: number; lon: number; ts: number; data: AirQualityTelemetry } | null = null;

function toNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function toNullableNum(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function formatHourLabel(isoTime: string): string {
  const match = String(isoTime || '').match(/T(\d{2}):(\d{2})/);
  if (!match) return isoTime.slice(-5);
  const h = Number(match[1]);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${period}`;
}

function formatDayLabel(dateIso: string, index: number): string {
  if (index === 0) return 'Today';
  if (index === 1) return 'Tomorrow';
  try {
    const [y, m, d] = dateIso.split('-').map(Number);
    const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));
    return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
  } catch {
    return dateIso;
  }
}

export function classifyUsAqi(usAqi: number): AqiClassification {
  const v = Math.max(0, Math.round(toNum(usAqi, 0)));
  if (v <= 50) {
    return {
      category: 'good',
      label: 'Good',
      advice: 'Air quality is satisfactory with little or no health risk for outdoor activity.',
      badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50',
      accentClass: 'text-emerald-300',
    };
  }
  if (v <= 100) {
    return {
      category: 'moderate',
      label: 'Moderate',
      advice: 'Acceptable air quality. Unusually sensitive individuals may notice mild irritation.',
      badgeClass: 'bg-yellow-500/20 text-yellow-300 border-yellow-400/50',
      accentClass: 'text-yellow-300',
    };
  }
  if (v <= 150) {
    return {
      category: 'unhealthy_sensitive',
      label: 'Unhealthy for Sensitive Groups',
      advice: 'Sensitive groups (asthma, heart/lung conditions, children, older adults) should reduce prolonged outdoor exertion.',
      badgeClass: 'bg-orange-500/20 text-orange-300 border-orange-400/50',
      accentClass: 'text-orange-300',
    };
  }
  if (v <= 200) {
    return {
      category: 'unhealthy',
      label: 'Unhealthy',
      advice: 'Everyone may experience health effects. Limit prolonged outdoor exertion and keep windows closed.',
      badgeClass: 'bg-red-500/20 text-red-300 border-red-400/50',
      accentClass: 'text-red-300',
    };
  }
  if (v <= 300) {
    return {
      category: 'very_unhealthy',
      label: 'Very Unhealthy',
      advice: 'Health alert: avoid prolonged outdoor activity, run indoor HEPA filtration, and wear an N95 mask outdoors.',
      badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-400/50',
      accentClass: 'text-purple-300',
    };
  }
  return {
    category: 'hazardous',
    label: 'Hazardous',
    advice: 'Emergency air conditions. Stay indoors with filtered air and avoid all outdoor exertion.',
    badgeClass: 'bg-rose-900/60 text-rose-200 border-rose-400/70',
    accentClass: 'text-rose-300',
  };
}

export function identifyDominantPollutant(c: {
  pm25: number;
  pm10: number;
  ozone: number;
  nitrogenDioxide: number;
  sulphurDioxide: number;
  carbonMonoxide: number;
}): string {
  const scores: Array<{ label: string; ratio: number }> = [
    { label: 'PM2.5', ratio: toNum(c.pm25) / 35.4 },
    { label: 'PM10', ratio: toNum(c.pm10) / 154 },
    { label: 'Ozone (O₃)', ratio: toNum(c.ozone) / 140 },
    { label: 'NO₂', ratio: toNum(c.nitrogenDioxide) / 100 },
    { label: 'SO₂', ratio: toNum(c.sulphurDioxide) / 90 },
    { label: 'CO', ratio: toNum(c.carbonMonoxide) / 10000 },
  ];
  scores.sort((a, b) => b.ratio - a.ratio);
  return scores[0]?.label || 'PM2.5';
}

export function parseOpenMeteoAirQualityPayload(
  raw: any,
  lat: number,
  lon: number,
  locationName: string = 'Local Sector'
): AirQualityTelemetry | null {
  if (!raw || typeof raw !== 'object' || !raw.current || typeof raw.current !== 'object') {
    return null;
  }
  const cur = raw.current;
  const rawUsAqi = toNullableNum(cur.us_aqi);
  if (rawUsAqi === null) return null;

  const pm25 = Number(toNum(cur.pm2_5).toFixed(1));
  const pm10 = Number(toNum(cur.pm10).toFixed(1));
  const ozone = Number(toNum(cur.ozone).toFixed(1));
  const nitrogenDioxide = Number(toNum(cur.nitrogen_dioxide).toFixed(1));
  const sulphurDioxide = Number(toNum(cur.sulphur_dioxide).toFixed(1));
  const carbonMonoxide = Number(toNum(cur.carbon_monoxide).toFixed(0));
  const dust = Number(toNum(cur.dust).toFixed(1));
  const aod = toNullableNum(cur.aerosol_optical_depth);

  const cls = classifyUsAqi(rawUsAqi);
  const dominantPollutant = identifyDominantPollutant({
    pm25,
    pm10,
    ozone,
    nitrogenDioxide,
    sulphurDioxide,
    carbonMonoxide,
  });

  const observedAtIso =
    typeof cur.time === 'string' && cur.time ? cur.time : new Date().toISOString();

  const current: AirQualityCurrent = {
    usAqi: Math.round(rawUsAqi),
    europeanAqi: toNullableNum(cur.european_aqi) !== null ? Math.round(Number(cur.european_aqi)) : null,
    pm25,
    pm10,
    ozone,
    nitrogenDioxide,
    sulphurDioxide,
    carbonMonoxide,
    dust,
    aerosolOpticalDepth: aod !== null ? Number(aod.toFixed(2)) : null,
    pollen: {
      grass: toNullableNum(cur.grass_pollen),
      birch: toNullableNum(cur.birch_pollen),
      ragweed: toNullableNum(cur.ragweed_pollen),
      alder: toNullableNum(cur.alder_pollen),
      mugwort: toNullableNum(cur.mugwort_pollen),
      olive: toNullableNum(cur.olive_pollen),
    },
    category: cls.category,
    categoryLabel: cls.label,
    healthAdvice: cls.advice,
    dominantPollutant,
    observedAtIso,
  };

  const hourly = raw.hourly && Array.isArray(raw.hourly.time) ? raw.hourly : null;
  const next24Hours: AirQualityHourlyPoint[] = [];
  const dailyBuckets = new Map<string, { aqis: number[]; pm25s: number[]; ozones: number[]; dusts: number[] }>();

  if (hourly) {
    const times: string[] = hourly.time;
    const curHourPrefix = typeof cur.time === 'string' ? cur.time.slice(0, 13) : '';
    let startIdx = curHourPrefix ? times.findIndex((t) => String(t).slice(0, 13) >= curHourPrefix) : 0;
    if (startIdx < 0) startIdx = 0;

    for (let i = startIdx; i < times.length && next24Hours.length < 24; i += 1) {
      const aqiVal = toNullableNum(hourly.us_aqi?.[i]);
      if (aqiVal === null) continue;
      next24Hours.push({
        time: times[i],
        hourLabel: formatHourLabel(times[i]),
        usAqi: Math.round(aqiVal),
        pm25: Number(toNum(hourly.pm_2_5?.[i] ?? hourly.pm2_5?.[i]).toFixed(1)),
        pm10: Number(toNum(hourly.pm10?.[i]).toFixed(1)),
        ozone: Number(toNum(hourly.ozone?.[i]).toFixed(1)),
        dust: Number(toNum(hourly.dust?.[i]).toFixed(1)),
      });
    }

    for (let i = 0; i < times.length; i += 1) {
      const dateIso = String(times[i] || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) continue;
      const aqiVal = toNullableNum(hourly.us_aqi?.[i]);
      if (aqiVal === null) continue;
      let b = dailyBuckets.get(dateIso);
      if (!b) {
        b = { aqis: [], pm25s: [], ozones: [], dusts: [] };
        dailyBuckets.set(dateIso, b);
      }
      b.aqis.push(aqiVal);
      b.pm25s.push(toNum(hourly.pm2_5?.[i]));
      b.ozones.push(toNum(hourly.ozone?.[i]));
      b.dusts.push(toNum(hourly.dust?.[i]));
    }
  }

  const dailyForecast: AirQualityDailyForecast[] = [];
  const sortedDates = Array.from(dailyBuckets.keys()).sort().slice(0, 5);
  sortedDates.forEach((dateIso, idx) => {
    const b = dailyBuckets.get(dateIso)!;
    const peakUsAqi = Math.round(Math.max(...b.aqis));
    const avgUsAqi = Math.round(b.aqis.reduce((s, n) => s + n, 0) / b.aqis.length);
    const peakPm25 = Number(Math.max(...b.pm25s).toFixed(1));
    const peakOzone = Number(Math.max(...b.ozones).toFixed(1));
    const peakDust = Number(Math.max(...b.dusts).toFixed(1));
    const dayCls = classifyUsAqi(peakUsAqi);
    dailyForecast.push({
      date: dateIso,
      dayLabel: formatDayLabel(dateIso, idx),
      peakUsAqi,
      avgUsAqi,
      peakPm25,
      peakOzone,
      peakDust,
      category: dayCls.category,
      categoryLabel: dayCls.label,
    });
  });

  return {
    locationName,
    lat,
    lon,
    isLive: true,
    sourceLabel: 'Open-Meteo / Copernicus CAMS',
    current,
    next24Hours,
    dailyForecast,
  };
}

export function getDailyAirQualityLog(): DailyAirQualityLogEntry[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(AQ_LOG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((e) => e && typeof e.dateIso === 'string' && Number.isFinite(Number(e.usAqi)))
      .sort((a, b) => b.dateIso.localeCompare(a.dateIso))
      .slice(0, 30);
  } catch {
    return [];
  }
}

export function recordDailyAirQualitySnapshot(
  telemetry: AirQualityTelemetry
): DailyAirQualityLogEntry[] {
  if (!telemetry || !telemetry.current) return getDailyAirQualityLog();
  const dateIso = String(telemetry.current.observedAtIso || '').slice(0, 10).match(/^\d{4}-\d{2}-\d{2}$/)
    ? String(telemetry.current.observedAtIso).slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  const entry: DailyAirQualityLogEntry = {
    dateIso,
    locationName: telemetry.locationName || 'Local Sector',
    usAqi: telemetry.current.usAqi,
    pm25: telemetry.current.pm25,
    pm10: telemetry.current.pm10,
    ozone: telemetry.current.ozone,
    nitrogenDioxide: telemetry.current.nitrogenDioxide,
    dust: telemetry.current.dust,
    categoryLabel: telemetry.current.categoryLabel,
    dominantPollutant: telemetry.current.dominantPollutant,
    recordedAtIso: new Date().toISOString(),
  };

  const existing = getDailyAirQualityLog().filter((e) => e.dateIso !== dateIso);
  const next = [entry, ...existing]
    .sort((a, b) => b.dateIso.localeCompare(a.dateIso))
    .slice(0, 30);

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(AQ_LOG_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

export async function fetchAirQualityTelemetry(
  lat: number,
  lon: number,
  locationName: string = 'Local Sector',
  forceRefresh: boolean = false
): Promise<AirQualityTelemetry | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  const now = Date.now();
  if (
    !forceRefresh &&
    cachedTelemetry &&
    now - cachedTelemetry.ts < CACHE_TTL_MS &&
    Math.abs(cachedTelemetry.lat - lat) < 0.05 &&
    Math.abs(cachedTelemetry.lon - lon) < 0.05
  ) {
    return { ...cachedTelemetry.data, locationName };
  }

  const url =
    `https://air-quality-api.open-meteo.com/v1/air-quality` +
    `?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
    `&current=us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,dust,aerosol_optical_depth,alder_pollen,birch_pollen,grass_pollen,mugwort_pollen,olive_pollen,ragweed_pollen` +
    `&hourly=us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,dust` +
    `&forecast_days=5&timezone=auto`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = await res.json();
    const parsed = parseOpenMeteoAirQualityPayload(json, lat, lon, locationName);
    if (!parsed) return null;
    cachedTelemetry = { lat, lon, ts: now, data: parsed };
    recordDailyAirQualitySnapshot(parsed);
    return parsed;
  } catch {
    return null;
  }
}

export function clearAirQualityCacheForTests(): void {
  cachedTelemetry = null;
}
