// solarRadiationEngine.ts
// SPHINX Solar Radiation Budget, Aerosol Attenuation & SRM Research Telemetry Engine
// Backed by live Open-Meteo Weather (shortwave/direct/diffuse/DNI/TOA, cloud layers, 250 hPa)
// and Copernicus CAMS Air Quality (Aerosol Optical Depth, Dust, PM2.5, Ozone).
// Tracks measurable atmospheric radiation & contrail-favorable meteorology—not chemical spraying claims.

import { classifyXrayFlux, haversineKm } from './stationTelemetryEngine';

export interface SolarReferenceObservatory {
  id: string;
  name: string;
  network: 'NOAA SURFRAD' | 'NOAA SOLRAD' | 'BSRN';
  region: string;
  lat: number;
  lon: number;
  url: string;
  distanceKm?: number;
}

export const SOLAR_REFERENCE_OBSERVATORIES: SolarReferenceObservatory[] = [
  // All 7 NOAA SURFRAD sites
  { id: 'BON', name: 'Bondville, IL', network: 'NOAA SURFRAD', region: 'US-Midwest', lat: 40.0519, lon: -88.3731, url: 'https://gml.noaa.gov/grad/surfrad/bondville.html' },
  { id: 'TBL', name: 'Table Mountain (Boulder), CO', network: 'NOAA SURFRAD', region: 'US-West', lat: 40.125, lon: -105.237, url: 'https://gml.noaa.gov/grad/surfrad/tablemt.html' },
  { id: 'DRA', name: 'Desert Rock, NV', network: 'NOAA SURFRAD', region: 'US-Southwest', lat: 36.6237, lon: -116.0195, url: 'https://gml.noaa.gov/grad/surfrad/desertrock.html' },
  { id: 'FPK', name: 'Fort Peck, MT', network: 'NOAA SURFRAD', region: 'US-Plains', lat: 48.3078, lon: -105.1017, url: 'https://gml.noaa.gov/grad/surfrad/fortpeck.html' },
  { id: 'GWN', name: 'Goodwin Creek, MS', network: 'NOAA SURFRAD', region: 'US-South', lat: 34.2547, lon: -89.8729, url: 'https://gml.noaa.gov/grad/surfrad/goodwin.html' },
  { id: 'PSU', name: 'Penn State Univ., PA', network: 'NOAA SURFRAD', region: 'US-East', lat: 40.7201, lon: -77.9309, url: 'https://gml.noaa.gov/grad/surfrad/pennstate.html' },
  { id: 'SXF', name: 'Sioux Falls, SD', network: 'NOAA SURFRAD', region: 'US-Plains', lat: 43.734, lon: -96.6233, url: 'https://gml.noaa.gov/grad/surfrad/siouxfalls.html' },
  // Key NOAA SOLRAD sites
  { id: 'ABQ', name: 'Albuquerque, NM', network: 'NOAA SOLRAD', region: 'US-Southwest', lat: 35.038, lon: -106.622, url: 'https://gml.noaa.gov/grad/solrad/' },
  { id: 'BIS', name: 'Bismarck, ND', network: 'NOAA SOLRAD', region: 'US-Plains', lat: 46.772, lon: -100.76, url: 'https://gml.noaa.gov/grad/solrad/' },
  { id: 'HNX', name: 'Hanford, CA', network: 'NOAA SOLRAD', region: 'US-West', lat: 36.314, lon: -119.632, url: 'https://gml.noaa.gov/grad/solrad/' },
  { id: 'MSN', name: 'Madison, WI', network: 'NOAA SOLRAD', region: 'US-Midwest', lat: 43.073, lon: -89.411, url: 'https://gml.noaa.gov/grad/solrad/' },
  { id: 'SEA', name: 'Seattle, WA', network: 'NOAA SOLRAD', region: 'US-NW', lat: 47.687, lon: -122.257, url: 'https://gml.noaa.gov/grad/solrad/' },
  { id: 'SLC', name: 'Salt Lake City, UT', network: 'NOAA SOLRAD', region: 'US-West', lat: 40.772, lon: -111.955, url: 'https://gml.noaa.gov/grad/solrad/' },
  { id: 'STE', name: 'Sterling, VA', network: 'NOAA SOLRAD', region: 'US-East', lat: 38.972, lon: -77.487, url: 'https://gml.noaa.gov/grad/solrad/' },
  // Major BSRN Global Reference Observatories
  { id: 'PAY', name: 'Payerne, Switzerland', network: 'BSRN', region: 'Europe', lat: 46.815, lon: 6.944, url: 'https://bsrn.awi.de/' },
  { id: 'LIN', name: 'Lindenberg, Germany', network: 'BSRN', region: 'Europe', lat: 52.21, lon: 14.122, url: 'https://bsrn.awi.de/' },
  { id: 'CAB', name: 'Cabauw, Netherlands', network: 'BSRN', region: 'Europe', lat: 51.971, lon: 4.927, url: 'https://bsrn.awi.de/' },
  { id: 'TAT', name: 'Tateno (Tsukuba), Japan', network: 'BSRN', region: 'Asia', lat: 36.058, lon: 140.126, url: 'https://bsrn.awi.de/' },
  { id: 'ASP', name: 'Alice Springs, Australia', network: 'BSRN', region: 'Oceania', lat: -23.798, lon: 133.888, url: 'https://bsrn.awi.de/' },
  { id: 'BRB', name: 'Brasilia, Brazil', network: 'BSRN', region: 'South America', lat: -15.601, lon: -47.713, url: 'https://bsrn.awi.de/' },
  { id: 'DAA', name: 'De Aar, South Africa', network: 'BSRN', region: 'Africa', lat: -30.667, lon: 23.993, url: 'https://bsrn.awi.de/' },
  { id: 'NYA', name: 'Ny-Ålesund, Svalbard', network: 'BSRN', region: 'Arctic', lat: 78.925, lon: 11.93, url: 'https://bsrn.awi.de/' },
];

export function findNearestSolarObservatories(
  lat: number,
  lon: number,
  limit = 3
): SolarReferenceObservatory[] {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return [];
  return SOLAR_REFERENCE_OBSERVATORIES.map((obs) => ({
    ...obs,
    distanceKm: Number(haversineKm(lat, lon, obs.lat, obs.lon).toFixed(1)),
  }))
    .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0))
    .slice(0, Math.max(1, limit));
}

export interface SolarClimatologySummary {
  sourceLabel: string;
  periodLabel: string;
  currentMonthKey: string;
  normalDailyKwhM2: number | null;
  clearSkyNormalKwhM2: number | null;
  annualAvgKwhM2: number | null;
  todayAnomalyPct: number | null;
  anomalyLabel: string;
  monthlyKwhM2: Record<string, number>;
  isLive: boolean;
}

export interface SolarPvYieldEstimate {
  optimalTiltDeg: number;
  arrayWatts: number;
  systemEfficiency: number;
  todayWh: number;
  fiveDayAvgWh: number;
  days: Array<{
    dateIso: string;
    dayLabel: string;
    estimatedWh: number;
    battery12vAh: number;
    daysToFill1kWh: number | null;
  }>;
}

const MONTH_KEYS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const CACHE_24H_MS = 24 * 60 * 60 * 1000;
let cachedClimatology: { lat: number; lon: number; ts: number; data: SolarClimatologySummary } | null = null;

export interface SrmReferencePortal {
  id: string;
  label: string;
  org: string;
  url: string;
  summary: string;
}

export const OFFICIAL_SRM_PORTALS: SrmReferencePortal[] = [
  {
    id: 'epa-geoengineering',
    label: 'EPA Geoengineering',
    org: 'U.S. EPA',
    url: 'https://www.epa.gov/geoengineering',
    summary: 'Federal oversight, Clean Air Act inquiries, and regulatory background on solar geoengineering.',
  },
  {
    id: 'epa-contrails',
    label: 'EPA Contrails',
    org: 'U.S. EPA',
    url: 'https://www.epa.gov/contrails',
    summary: 'Official science explaining aircraft condensation trails (water vapor and ice crystals).',
  },
  {
    id: 'noaa-erb',
    label: 'Earth’s Radiation Budget',
    org: 'NOAA CSL',
    url: 'https://csl.noaa.gov/research/erb/',
    summary: 'Stratospheric aerosol and marine cloud brightening research and atmospheric monitoring.',
  },
  {
    id: 'noaa-gml-rad',
    label: 'Solar Radiation & Aerosols',
    org: 'NOAA GML',
    url: 'https://gml.noaa.gov/grad/',
    summary: 'Surface downwelling solar irradiance, upwelling fluxes, and baseline aerosol optical depth.',
  },
  {
    id: 'ncar-arise',
    label: 'ARISE-SAI-1.5 Datasets',
    org: 'NSF NCAR GDEX',
    url: 'https://gdex.ucar.edu/',
    summary: 'Public stratospheric aerosol injection climate-model ensembles (research simulations).',
  },
];

export type AodLevel = 'clear' | 'moderate' | 'elevated' | 'high';
export type ContrailPersistenceLevel = 'unlikely' | 'possible' | 'favorable';

export interface SolarRadiationCurrent {
  observedAtIso: string;
  shortwaveWm2: number;          // Total incoming GHI at surface
  directWm2: number;             // Direct horizontal beam radiation
  diffuseWm2: number;            // Scattered diffuse radiation
  dniWm2: number;                // Direct normal irradiance
  terrestrialToaWm2: number;     // Top-of-atmosphere solar irradiance (no atmosphere)
  expectedClearSkyWm2: number;   // Clear-sky baseline (~0.75 * TOA)
  attenuationWm2: number;        // Estimated atmospheric reduction vs clear-sky baseline
  attenuationPct: number | null; // % attenuation vs clear-sky baseline when daylight
  clearnessIndexKt: number | null; // GHI / TOA when daylight (TOA >= 50 W/m²)
  diffuseFractionPct: number | null; // Diffuse / GHI % when GHI >= 25 W/m²
  uvIndex: number | null;
  uvClearSky: number | null;
  solarFlux107Sfu: number | null; // NOAA SWPC 10.7 cm solar radio flux (sfu)
  goesXrayClass: string | null;   // NOAA SWPC GOES primary X-ray class
  aerosolOpticalDepth: number | null;
  aodLevel: AodLevel;
  aodLabel: string;
  dustUgM3: number | null;
  cloudLowPct: number;
  cloudMidPct: number;
  cloudHighPct: number;
  precipitableWaterMm: number | null;
  cloudAttenuationPct: number | null;
  aerosolAttenuationPct: number | null;
  solarDimmingAlert: boolean;
  temp250hPaC: number | null;
  rh250hPaPct: number | null;
  contrailLevel: ContrailPersistenceLevel;
  contrailLabel: string;
  contrailSummary: string;
}

export interface SolarRadiationDailyForecast {
  dateIso: string;
  dayLabel: string;
  peakShortwaveWm2: number;
  dailyInsolationKwhM2: number;
  avgAttenuationPct: number | null;
  peakUv: number | null;
  peakUvClearSky: number | null;
  avgAod: number | null;
  maxCloudHighPct: number;
}

export interface SolarRadiationHourlyPoint {
  time: string;
  hourLabel: string;
  shortwaveWm2: number;
  diffuseWm2: number;
  terrestrialToaWm2: number;
  clearnessIndexKt: number | null;
  cloudHighPct: number;
  aerosolOpticalDepth: number | null;
}

export interface DailySrmLogEntry {
  dateIso: string;
  locationName: string;
  peakShortwaveWm2: number;
  peakDiffusePct: number | null;
  avgAod: number | null;
  maxCloudHighPct: number;
  contrailLevel: ContrailPersistenceLevel;
  recordedAtIso: string;
}

export interface SolarRadiationTelemetry {
  locationName: string;
  lat: number;
  lon: number;
  isLive: boolean;
  sourceLabel: string;
  current: SolarRadiationCurrent;
  next12Hours: SolarRadiationHourlyPoint[];
  dailyForecast: SolarRadiationDailyForecast[];
}

const SRM_LOG_STORAGE_KEY = 'sphinx_srm_daily_log_v1';
const CACHE_TTL_MS = 5 * 60 * 1000;

let cachedSrm: { lat: number; lon: number; ts: number; data: SolarRadiationTelemetry } | null = null;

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
  if (!match) return String(isoTime || '').slice(-5);
  const h = Number(match[1]);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${period}`;
}

export function classifyAod(aod: number | null): {
  level: AodLevel;
  label: string;
  badgeClass: string;
} {
  if (aod === null || !Number.isFinite(aod)) {
    return {
      level: 'clear',
      label: 'No AOD Reading',
      badgeClass: 'bg-slate-800/70 text-slate-300 border-slate-600/50',
    };
  }
  if (aod < 0.15) {
    return {
      level: 'clear',
      label: 'Clear Column',
      badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50',
    };
  }
  if (aod < 0.35) {
    return {
      level: 'moderate',
      label: 'Moderate Haze',
      badgeClass: 'bg-yellow-500/20 text-yellow-300 border-yellow-400/50',
    };
  }
  if (aod < 0.7) {
    return {
      level: 'elevated',
      label: 'Elevated Aerosols',
      badgeClass: 'bg-orange-500/20 text-orange-300 border-orange-400/50',
    };
  }
  return {
    level: 'high',
    label: 'Heavy Smoke / Dust',
    badgeClass: 'bg-red-500/20 text-red-300 border-red-400/50',
  };
}

/**
 * Simplified Schmidt-Appleman-inspired upper-tropospheric screening at 250 hPa (~34,000 ft):
 * Estimates whether routine jet exhaust water-vapor condensation trails are likely to persist
 * as cirrus-like ice clouds under natural cold, humid atmospheric conditions.
 */
export function assessContrailPersistence(
  temp250hPaC: number | null,
  rh250hPaPct: number | null
): {
  level: ContrailPersistenceLevel;
  label: string;
  summary: string;
  badgeClass: string;
} {
  if (temp250hPaC === null || rh250hPaPct === null) {
    return {
      level: 'unlikely',
      label: 'Unavailable',
      summary: 'Upper-air 250 hPa temperature/humidity data not returned for this grid point.',
      badgeClass: 'bg-slate-800/70 text-slate-300 border-slate-600/50',
    };
  }
  if (temp250hPaC <= -40 && rh250hPaPct >= 65) {
    return {
      level: 'favorable',
      label: 'Favorable (Ice-Persistent)',
      summary: `Cold (${temp250hPaC.toFixed(1)}°C) & humid (${Math.round(rh250hPaPct)}% RH) at ~34k ft: ordinary jet condensation trails may persist and spread into cirrus.`,
      badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/50',
    };
  }
  if (temp250hPaC <= -38 && rh250hPaPct >= 45) {
    return {
      level: 'possible',
      label: 'Short-Lived Possible',
      summary: `Moderately cold/moist (${temp250hPaC.toFixed(1)}°C, ${Math.round(rh250hPaPct)}% RH) at 250 hPa: condensation trails may form briefly then evaporate.`,
      badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
    };
  }
  return {
    level: 'unlikely',
    label: 'Unlikely',
    summary: `Dry or warmer (${temp250hPaC.toFixed(1)}°C, ${Math.round(rh250hPaPct)}% RH) at 250 hPa: persistent water-ice condensation trails are unlikely.`,
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50',
  };
}

function formatDayLabel(dateIso: string, idx: number): string {
  if (idx === 0) return 'Today';
  if (idx === 1) return 'Tomorrow';
  const d = new Date(`${dateIso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return dateIso;
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function parseOpenMeteoRadiationPayload(
  weatherRaw: any,
  airQualityRaw: any,
  lat: number,
  lon: number,
  locationName: string = 'Local Sector',
  spaceRaw?: { f107Json?: any; xrayJson?: any } | null
): SolarRadiationTelemetry | null {
  const hourly = weatherRaw?.hourly;
  if (!hourly || !Array.isArray(hourly.time) || hourly.time.length === 0) {
    return null;
  }

  const times: string[] = hourly.time;
  const curIso = typeof weatherRaw?.current?.time === 'string' ? weatherRaw.current.time.slice(0, 13) : '';
  let idx = curIso ? times.findIndex((t) => String(t).slice(0, 13) >= curIso) : 0;
  if (idx < 0) idx = 0;

  const shortwaveWm2 = Math.max(0, Math.round(toNum(hourly.shortwave_radiation?.[idx])));
  const directWm2 = Math.max(0, Math.round(toNum(hourly.direct_radiation?.[idx])));
  const diffuseWm2 = Math.max(0, Math.round(toNum(hourly.diffuse_radiation?.[idx])));
  const dniWm2 = Math.max(0, Math.round(toNum(hourly.direct_normal_irradiance?.[idx])));
  const terrestrialToaWm2 = Math.max(0, Math.round(toNum(hourly.terrestrial_radiation?.[idx])));
  const expectedClearSkyWm2 = terrestrialToaWm2 >= 25 ? Math.round(terrestrialToaWm2 * 0.75) : 0;
  const attenuationWm2 = expectedClearSkyWm2 >= 25 ? Math.max(0, expectedClearSkyWm2 - shortwaveWm2) : 0;
  const attenuationPct =
    expectedClearSkyWm2 >= 25
      ? Math.min(100, Math.round((attenuationWm2 / expectedClearSkyWm2) * 100))
      : null;

  const clearnessIndexKt =
    terrestrialToaWm2 >= 50
      ? Number(Math.min(1.15, shortwaveWm2 / terrestrialToaWm2).toFixed(2))
      : null;
  const diffuseFractionPct =
    shortwaveWm2 >= 25
      ? Math.round(Math.min(100, (diffuseWm2 / shortwaveWm2) * 100))
      : null;

  const uvIdxRaw = toNullableNum(hourly.uv_index?.[idx]);
  const uvClearRaw = toNullableNum(hourly.uv_index_clear_sky?.[idx]);
  const uvIndex = uvIdxRaw !== null ? Number(Math.max(0, uvIdxRaw).toFixed(1)) : null;
  const uvClearSky = uvClearRaw !== null ? Number(Math.max(0, uvClearRaw).toFixed(1)) : null;

  let solarFlux107Sfu: number | null = null;
  const f107 = spaceRaw?.f107Json;
  if (Array.isArray(f107) && f107.length > 0) {
    const latest = f107[0]?.flux !== undefined ? f107[0] : f107[f107.length - 1];
    const fv = toNullableNum(latest?.flux);
    if (fv !== null && fv > 0) solarFlux107Sfu = Number(fv.toFixed(1));
  } else if (f107 && typeof f107 === 'object') {
    const fv = toNullableNum(f107.Flux ?? f107.flux);
    if (fv !== null && fv > 0) solarFlux107Sfu = Number(fv.toFixed(1));
  }

  let goesXrayFluxWm2: number | null = null;
  const xray = spaceRaw?.xrayJson;
  if (Array.isArray(xray) && xray.length > 0) {
    for (let i = xray.length - 1; i >= 0; i -= 1) {
      const row = xray[i];
      if (row?.energy === '0.1-0.8nm' && Number.isFinite(Number(row.flux))) {
        goesXrayFluxWm2 = Number(row.flux);
        break;
      }
    }
    if (goesXrayFluxWm2 === null) {
      goesXrayFluxWm2 = toNullableNum(xray[xray.length - 1]?.flux);
    }
  }
  const goesXrayClass = classifyXrayFlux(goesXrayFluxWm2);

  const cloudLowPct = Math.round(Math.max(0, Math.min(100, toNum(hourly.cloud_cover_low?.[idx]))));
  const cloudMidPct = Math.round(Math.max(0, Math.min(100, toNum(hourly.cloud_cover_mid?.[idx]))));
  const cloudHighPct = Math.round(Math.max(0, Math.min(100, toNum(hourly.cloud_cover_high?.[idx]))));

  const temp250hPaC = toNullableNum(hourly.temperature_250hPa?.[idx]);
  const rh250hPaPct = toNullableNum(hourly.relative_humidity_250hPa?.[idx]);

  const aqCur = airQualityRaw?.current;
  const aqHourly = airQualityRaw?.hourly;
  const rawAod = toNullableNum(aqCur?.aerosol_optical_depth);
  const aerosolOpticalDepth = rawAod !== null ? Number(rawAod.toFixed(2)) : null;
  const dustRaw = toNullableNum(aqCur?.dust);
  const dustUgM3 = dustRaw !== null ? Number(dustRaw.toFixed(1)) : null;

  const precipitableWaterRaw = toNullableNum(hourly.total_column_integrated_water_vapour?.[idx]);
  const precipitableWaterMm = precipitableWaterRaw !== null ? Number(Math.max(0, precipitableWaterRaw).toFixed(1)) : null;

  const aerosolAttenuationPct =
    aerosolOpticalDepth !== null
      ? Math.min(95, Math.max(0, Math.round((1 - Math.exp(-aerosolOpticalDepth * 0.65)) * 100)))
      : null;
  const cloudAttenuationPct =
    attenuationPct !== null
      ? Math.max(0, attenuationPct - (aerosolAttenuationPct ?? 0))
      : null;
  const totalCloudPct = Math.min(100, cloudLowPct + cloudMidPct + cloudHighPct);
  const solarDimmingAlert = Boolean(
    terrestrialToaWm2 >= 250 &&
      totalCloudPct < 35 &&
      ((aerosolOpticalDepth !== null && aerosolOpticalDepth >= 0.55) ||
        (attenuationPct !== null && attenuationPct >= 30))
  );

  const aodCls = classifyAod(aerosolOpticalDepth);
  const contrail = assessContrailPersistence(temp250hPaC, rh250hPaPct);

  const aqTimeMap = new Map<string, number | null>();
  if (aqHourly && Array.isArray(aqHourly.time)) {
    aqHourly.time.forEach((t: string, i: number) => {
      const v = toNullableNum(aqHourly.aerosol_optical_depth?.[i]);
      aqTimeMap.set(String(t).slice(0, 13), v !== null ? Number(v.toFixed(2)) : null);
    });
  }

  const next12Hours: SolarRadiationHourlyPoint[] = [];
  for (let i = idx; i < times.length && next12Hours.length < 12; i += 1) {
    const sw = Math.max(0, Math.round(toNum(hourly.shortwave_radiation?.[i])));
    const df = Math.max(0, Math.round(toNum(hourly.diffuse_radiation?.[i])));
    const toa = Math.max(0, Math.round(toNum(hourly.terrestrial_radiation?.[i])));
    next12Hours.push({
      time: times[i],
      hourLabel: formatHourLabel(times[i]),
      shortwaveWm2: sw,
      diffuseWm2: df,
      terrestrialToaWm2: toa,
      clearnessIndexKt: toa >= 50 ? Number(Math.min(1.15, sw / toa).toFixed(2)) : null,
      cloudHighPct: Math.round(Math.max(0, Math.min(100, toNum(hourly.cloud_cover_high?.[i])))),
      aerosolOpticalDepth: aqTimeMap.get(String(times[i]).slice(0, 13)) ?? null,
    });
  }

  // Group hourly series into up to 5 daily outlook buckets
  const byDay = new Map<
    string,
    {
      swSum: number;
      peakSw: number;
      attVals: number[];
      uvVals: number[];
      uvClearVals: number[];
      aodVals: number[];
      maxHiCloud: number;
    }
  >();
  for (let i = 0; i < times.length; i += 1) {
    const dateIso = String(times[i] || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) continue;
    let bucket = byDay.get(dateIso);
    if (!bucket) {
      bucket = { swSum: 0, peakSw: 0, attVals: [], uvVals: [], uvClearVals: [], aodVals: [], maxHiCloud: 0 };
      byDay.set(dateIso, bucket);
    }
    const sw = Math.max(0, toNum(hourly.shortwave_radiation?.[i]));
    const toa = Math.max(0, toNum(hourly.terrestrial_radiation?.[i]));
    bucket.swSum += sw;
    if (sw > bucket.peakSw) bucket.peakSw = sw;
    const cs = toa * 0.75;
    if (cs >= 100) {
      bucket.attVals.push(Math.max(0, Math.min(100, ((cs - sw) / cs) * 100)));
    }
    const uvi = toNullableNum(hourly.uv_index?.[i]);
    if (uvi !== null) bucket.uvVals.push(Math.max(0, uvi));
    const uvc = toNullableNum(hourly.uv_index_clear_sky?.[i]);
    if (uvc !== null) bucket.uvClearVals.push(Math.max(0, uvc));
    const aod = aqTimeMap.get(String(times[i]).slice(0, 13));
    if (aod !== null && aod !== undefined) bucket.aodVals.push(aod);
    const hc = Math.round(Math.max(0, Math.min(100, toNum(hourly.cloud_cover_high?.[i]))));
    if (hc > bucket.maxHiCloud) bucket.maxHiCloud = hc;
  }

  const dailyForecast: SolarRadiationDailyForecast[] = Array.from(byDay.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(0, 5)
    .map(([dateIso, b], dayIdx) => ({
      dateIso,
      dayLabel: formatDayLabel(dateIso, dayIdx),
      peakShortwaveWm2: Math.round(b.peakSw),
      dailyInsolationKwhM2: Number((b.swSum / 1000).toFixed(2)),
      avgAttenuationPct:
        b.attVals.length > 0
          ? Math.round(b.attVals.reduce((s, n) => s + n, 0) / b.attVals.length)
          : null,
      peakUv: b.uvVals.length > 0 ? Number(Math.max(...b.uvVals).toFixed(1)) : null,
      peakUvClearSky: b.uvClearVals.length > 0 ? Number(Math.max(...b.uvClearVals).toFixed(1)) : null,
      avgAod:
        b.aodVals.length > 0
          ? Number((b.aodVals.reduce((s, n) => s + n, 0) / b.aodVals.length).toFixed(2))
          : null,
      maxCloudHighPct: b.maxHiCloud,
    }));

  return {
    locationName,
    lat,
    lon,
    isLive: true,
    sourceLabel: 'Open-Meteo / Copernicus CAMS / NOAA SWPC',
    current: {
      observedAtIso: times[idx] || new Date().toISOString(),
      shortwaveWm2,
      directWm2,
      diffuseWm2,
      dniWm2,
      terrestrialToaWm2,
      expectedClearSkyWm2,
      attenuationWm2,
      attenuationPct,
      clearnessIndexKt,
      diffuseFractionPct,
      uvIndex,
      uvClearSky,
      solarFlux107Sfu,
      goesXrayClass,
      aerosolOpticalDepth,
      aodLevel: aodCls.level,
      aodLabel: aodCls.label,
      dustUgM3,
      cloudLowPct,
      cloudMidPct,
      cloudHighPct,
      precipitableWaterMm,
      cloudAttenuationPct,
      aerosolAttenuationPct,
      solarDimmingAlert,
      temp250hPaC: temp250hPaC !== null ? Number(temp250hPaC.toFixed(1)) : null,
      rh250hPaPct: rh250hPaPct !== null ? Math.round(rh250hPaPct) : null,
      contrailLevel: contrail.level,
      contrailLabel: contrail.label,
      contrailSummary: contrail.summary,
    },
    next12Hours,
    dailyForecast,
  };
}

export function getDailySrmLog(): DailySrmLogEntry[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(SRM_LOG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((e) => e && typeof e.dateIso === 'string' && Number.isFinite(Number(e.peakShortwaveWm2)))
      .sort((a, b) => b.dateIso.localeCompare(a.dateIso))
      .slice(0, 30);
  } catch {
    return [];
  }
}

export function recordDailySrmSnapshot(telemetry: SolarRadiationTelemetry): DailySrmLogEntry[] {
  if (!telemetry || !telemetry.current) return getDailySrmLog();
  const rawDate = String(telemetry.current.observedAtIso || '').slice(0, 10);
  const dateIso = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : new Date().toISOString().slice(0, 10);

  const peaks = telemetry.next12Hours.length > 0 ? telemetry.next12Hours : [];
  const peakShortwaveWm2 = Math.max(
    telemetry.current.shortwaveWm2,
    ...peaks.map((h) => h.shortwaveWm2)
  );
  const maxCloudHighPct = Math.max(
    telemetry.current.cloudHighPct,
    ...peaks.map((h) => h.cloudHighPct)
  );
  const aodVals = [
    telemetry.current.aerosolOpticalDepth,
    ...peaks.map((h) => h.aerosolOpticalDepth),
  ].filter((v): v is number => v !== null && Number.isFinite(v));
  const avgAod =
    aodVals.length > 0
      ? Number((aodVals.reduce((s, n) => s + n, 0) / aodVals.length).toFixed(2))
      : null;

  const entry: DailySrmLogEntry = {
    dateIso,
    locationName: telemetry.locationName || 'Local Sector',
    peakShortwaveWm2,
    peakDiffusePct: telemetry.current.diffuseFractionPct,
    avgAod,
    maxCloudHighPct,
    contrailLevel: telemetry.current.contrailLevel,
    recordedAtIso: new Date().toISOString(),
  };

  const existing = getDailySrmLog().filter((e) => e.dateIso !== dateIso);
  const next = [entry, ...existing]
    .sort((a, b) => b.dateIso.localeCompare(a.dateIso))
    .slice(0, 30);

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(SRM_LOG_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

export async function fetchSolarRadiationTelemetry(
  lat: number,
  lon: number,
  locationName: string = 'Local Sector',
  forceRefresh: boolean = false
): Promise<SolarRadiationTelemetry | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  const now = Date.now();
  if (
    !forceRefresh &&
    cachedSrm &&
    now - cachedSrm.ts < CACHE_TTL_MS &&
    Math.abs(cachedSrm.lat - lat) < 0.05 &&
    Math.abs(cachedSrm.lon - lon) < 0.05
  ) {
    return { ...cachedSrm.data, locationName };
  }

  const wxUrl =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
    `&current=temperature_2m` +
    `&hourly=shortwave_radiation,direct_radiation,diffuse_radiation,direct_normal_irradiance,terrestrial_radiation,uv_index,uv_index_clear_sky,cloud_cover_low,cloud_cover_mid,cloud_cover_high,temperature_250hPa,relative_humidity_250hPa,total_column_integrated_water_vapour` +
    `&forecast_days=5&timezone=auto`;

  const aqUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality` +
    `?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
    `&current=aerosol_optical_depth,dust` +
    `&hourly=aerosol_optical_depth,dust` +
    `&forecast_days=5&timezone=auto`;

  try {
    const [wxRes, aqRes, f107Res, xrayRes] = await Promise.all([
      fetch(wxUrl, { signal: AbortSignal.timeout(9000) }),
      fetch(aqUrl, { signal: AbortSignal.timeout(9000) }).catch(() => null),
      fetch('https://services.swpc.noaa.gov/json/f107_cm_flux.json', { signal: AbortSignal.timeout(7000) }).catch(() => null),
      fetch('https://services.swpc.noaa.gov/json/goes/primary/xrays-6-hour.json', { signal: AbortSignal.timeout(7000) }).catch(() => null),
    ]);
    if (!wxRes.ok) return null;
    const wxJson = await wxRes.json();
    const aqJson = aqRes && aqRes.ok ? await aqRes.json().catch(() => null) : null;
    const f107Json = f107Res && f107Res.ok ? await f107Res.json().catch(() => null) : null;
    const xrayJson = xrayRes && xrayRes.ok ? await xrayRes.json().catch(() => null) : null;
    const parsed = parseOpenMeteoRadiationPayload(wxJson, aqJson, lat, lon, locationName, { f107Json, xrayJson });
    if (!parsed) return null;
    cachedSrm = { lat, lon, ts: now, data: parsed };
    recordDailySrmSnapshot(parsed);
    return parsed;
  } catch {
    return null;
  }
}

export function parseNasaPowerClimatologyPayload(
  raw: any,
  todayKwhM2: number | null,
  refDate: Date = new Date()
): SolarClimatologySummary | null {
  const allSky = raw?.properties?.parameter?.ALLSKY_SFC_SW_DWN;
  if (!allSky || typeof allSky !== 'object') return null;
  const clearSky = raw?.properties?.parameter?.CLRSKY_SFC_SW_DWN || {};
  const monthKey = MONTH_KEYS[refDate.getUTCMonth()] || 'JAN';

  const cleanVal = (v: unknown): number | null => {
    const n = toNullableNum(v);
    if (n === null || n <= -900) return null;
    return Number(n.toFixed(2));
  };

  const monthlyKwhM2: Record<string, number> = {};
  for (const mk of MONTH_KEYS) {
    const v = cleanVal(allSky[mk]);
    if (v !== null) monthlyKwhM2[mk] = v;
  }

  const normalDailyKwhM2 = cleanVal(allSky[monthKey]);
  const clearSkyNormalKwhM2 = cleanVal(clearSky[monthKey]);
  const annualAvgKwhM2 = cleanVal(allSky.ANN);

  const todayAnomalyPct =
    normalDailyKwhM2 !== null && normalDailyKwhM2 > 0 && todayKwhM2 !== null && Number.isFinite(todayKwhM2)
      ? Math.round(((todayKwhM2 - normalDailyKwhM2) / normalDailyKwhM2) * 100)
      : null;

  let anomalyLabel = 'Normal Unavailable';
  if (todayAnomalyPct !== null) {
    if (todayAnomalyPct <= -30) anomalyLabel = 'Severe Dimming (< -30%)';
    else if (todayAnomalyPct <= -12) anomalyLabel = 'Below Normal';
    else if (todayAnomalyPct < 12) anomalyLabel = 'Near 30-Yr Normal';
    else anomalyLabel = 'Above Normal (+Clear)';
  }

  const headerStart = raw?.properties?.header?.start;
  const headerEnd = raw?.properties?.header?.end;
  const periodLabel =
    headerStart && headerEnd ? `${headerStart}–${headerEnd} Climatology` : 'NASA POWER 30-Yr Climatology';

  return {
    sourceLabel: 'NASA POWER (CERES / MERRA-2)',
    periodLabel,
    currentMonthKey: monthKey,
    normalDailyKwhM2,
    clearSkyNormalKwhM2,
    annualAvgKwhM2,
    todayAnomalyPct,
    anomalyLabel,
    monthlyKwhM2,
    isLive: Object.keys(monthlyKwhM2).length > 0,
  };
}

export async function fetchSolarClimatology(
  lat: number,
  lon: number,
  todayKwhM2: number | null,
  forceRefresh = false
): Promise<SolarClimatologySummary | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedClimatology &&
    now - cachedClimatology.ts < CACHE_24H_MS &&
    Math.abs(cachedClimatology.lat - lat) < 0.25 &&
    Math.abs(cachedClimatology.lon - lon) < 0.25
  ) {
    const cached = cachedClimatology.data;
    const todayAnomalyPct =
      cached.normalDailyKwhM2 !== null && cached.normalDailyKwhM2 > 0 && todayKwhM2 !== null
        ? Math.round(((todayKwhM2 - cached.normalDailyKwhM2) / cached.normalDailyKwhM2) * 100)
        : cached.todayAnomalyPct;
    return { ...cached, todayAnomalyPct };
  }

  const url =
    `https://power.larc.nasa.gov/api/temporal/climatology/point` +
    `?parameters=ALLSKY_SFC_SW_DWN,CLRSKY_SFC_SW_DWN&community=RE` +
    `&longitude=${lon.toFixed(3)}&latitude=${lat.toFixed(3)}&format=JSON`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(9000) });
    if (!res.ok) return null;
    const json = await res.json();
    const parsed = parseNasaPowerClimatologyPayload(json, todayKwhM2);
    if (!parsed) return null;
    cachedClimatology = { lat, lon, ts: now, data: parsed };
    return parsed;
  } catch {
    return null;
  }
}

export function estimateSolarPvYield({
  arrayWatts,
  lat,
  dailyForecast,
  systemEfficiency = 0.78,
}: {
  arrayWatts: number;
  lat: number;
  dailyForecast: SolarRadiationDailyForecast[];
  systemEfficiency?: number;
}): SolarPvYieldEstimate {
  const safeWatts = Math.max(10, Number(arrayWatts) || 400);
  const safeEff = Math.max(0.3, Math.min(0.95, Number(systemEfficiency) || 0.78));
  const optimalTiltDeg = Math.round(Math.min(60, Math.max(10, Math.abs(lat) * 0.87)));
  const days = (dailyForecast || []).map((d) => {
    const estimatedWh = Math.round(Math.max(0, d.dailyInsolationKwhM2) * safeWatts * safeEff);
    return {
      dateIso: d.dateIso,
      dayLabel: d.dayLabel,
      estimatedWh,
      battery12vAh: Number((estimatedWh / 12.8).toFixed(1)),
      daysToFill1kWh: estimatedWh > 0 ? Number((1000 / estimatedWh).toFixed(2)) : null,
    };
  });
  const todayWh = days[0]?.estimatedWh ?? 0;
  const fiveDayAvgWh =
    days.length > 0 ? Math.round(days.reduce((s, d) => s + d.estimatedWh, 0) / days.length) : 0;

  return {
    optimalTiltDeg,
    arrayWatts: safeWatts,
    systemEfficiency: safeEff,
    todayWh,
    fiveDayAvgWh,
    days,
  };
}

export function clearSrmCacheForTests(): void {
  cachedSrm = null;
  cachedClimatology = null;
}
