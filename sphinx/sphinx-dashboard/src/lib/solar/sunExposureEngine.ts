"use client";

export type FitzpatrickType = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI';

export interface FitzpatrickProfile {
  type: FitzpatrickType;
  numericType: number;
  name: string;
  desc: string;
  baseMinutes: number;
}

export const FITZPATRICK_PROFILES: FitzpatrickProfile[] = [
  { type: 'I', numericType: 1, name: 'Type I (Very Fair)', desc: 'Always burns, never tans', baseMinutes: 8 },
  { type: 'II', numericType: 2, name: 'Type II (Fair)', desc: 'Burns easily, tans minimally', baseMinutes: 12 },
  { type: 'III', numericType: 3, name: 'Type III (Medium / Olive)', desc: 'Burns moderately, tans gradually', baseMinutes: 18 },
  { type: 'IV', numericType: 4, name: 'Type IV (Olive / Brown)', desc: 'Burns rarely, tans easily', baseMinutes: 25 },
  { type: 'V', numericType: 5, name: 'Type V (Dark Brown)', desc: 'Very rarely burns, deeply pigmented', baseMinutes: 38 },
  { type: 'VI', numericType: 6, name: 'Type VI (Deeply Pigmented)', desc: 'Never burns, deeply pigmented', baseMinutes: 55 },
];

export interface SolarPositionResult {
  elevation: number;
  zenith: number;
  airMass: number;
  clearSkyUVI: number;
  effectiveUVI: number;
}

export interface DailySolarSchedule {
  sunrise: Date | null;
  blueStart: Date | null;
  uvaStart: Date | null;
  uvbStart: Date | null;
  solarZenith: Date | null;
  peakElevation: number;
  uvbEnd: Date | null;
  uvaEnd: Date | null;
  blueEnd: Date | null;
  sunset: Date | null;
}

export type SunWindowMode = 'uvb_vitamin_d' | 'uva_peak_midday' | 'polar_night';
export type SunWindowStatus =
  | 'before_window'
  | 'pre_window'
  | 'open'
  | 'closing_soon'
  | 'passed'
  | 'unavailable';

export interface OptimalSunWindowSummary {
  dateIso: string;
  mode: SunWindowMode;
  windowStart: Date | null;
  windowEnd: Date | null;
  solarPeak: Date | null;
  status: SunWindowStatus;
  minutesUntilOpen: number | null;
  minutesUntilClose: number | null;
  currentElevationDeg: number;
  peakElevationDeg: number;
  clearSkyUVI: number;
  effectiveUVI: number;
  cloudCoverPct: number;
  recommendedMinutes: number;
  burnWarningMinutes: number;
  windowRangeLabel: string;
}

export function getFitzpatrickProfile(type?: FitzpatrickType | number): FitzpatrickProfile {
  if (typeof type === 'number') {
    return FITZPATRICK_PROFILES.find((p) => p.numericType === type) || FITZPATRICK_PROFILES[2];
  }
  return FITZPATRICK_PROFILES.find((p) => p.type === type) || FITZPATRICK_PROFILES[2];
}

export function getLocalDateIso(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Spencer/Cooper solar position + Kasten-Young air mass & cloud-adjusted UVI.
 */
export function calculateSolarPosition(
  latitude: number,
  longitude: number,
  date: Date = new Date(),
  cloudCoverPct: number = 0
): SolarPositionResult {
  const rad = Math.PI / 180;
  const deg = 180 / Math.PI;

  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - startOfYear.getTime();
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));

  // 1. Solar Declination (Spencer/Cooper model)
  const declination = 23.45 * Math.sin(rad * ((360 / 365) * (284 + dayOfYear)));

  // 2. Equation of Time (EoT) in minutes
  const B = (360 / 365) * (dayOfYear - 81) * rad;
  const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);

  // 3. Solar Time & Hour Angle
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const solarTimeHours = (utcHours + longitude / 15 + eot / 60 + 24) % 24;
  const hourAngle = (solarTimeHours - 12) * 15;

  // 4. Solar Zenith & Elevation Angle
  const sinLat = Math.sin(latitude * rad);
  const cosLat = Math.cos(latitude * rad);
  const sinDec = Math.sin(declination * rad);
  const cosDec = Math.cos(declination * rad);
  const cosOmega = Math.cos(hourAngle * rad);

  const cosZenith = clamp(sinLat * sinDec + cosLat * cosDec * cosOmega, -1, 1);
  const zenithDeg = Math.acos(cosZenith) * deg;
  const elevationDeg = 90 - zenithDeg;

  // 5. Optical Air Mass (Kasten-Young model)
  const airMass =
    elevationDeg > 0
      ? 1 / (Math.sin(elevationDeg * rad) + 0.50572 * Math.pow(elevationDeg + 6.07995, -1.6364))
      : 0;

  // 6. Clear-sky & cloud-attenuated UV Index
  const clearSkyUVI =
    elevationDeg > 5 ? Math.max(0, Math.sin(elevationDeg * rad) * 11 - 0.5) : 0;
  const cloudFrac = clamp(cloudCoverPct, 0, 100) / 100;
  const cloudFactor = 1 - 0.65 * Math.pow(cloudFrac, 1.5);
  const effectiveUVI = clearSkyUVI * cloudFactor;

  return {
    elevation: elevationDeg,
    zenith: zenithDeg,
    airMass: parseFloat(airMass.toFixed(2)),
    clearSkyUVI: parseFloat(clearSkyUVI.toFixed(1)),
    effectiveUVI: parseFloat(effectiveUVI.toFixed(1)),
  };
}

/**
 * 3-minute diurnal scan matching SolarPanel physics to find crossing windows.
 */
export function computeDailySolarSchedule(
  latitude: number,
  longitude: number,
  date: Date = new Date()
): DailySolarSchedule {
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();

  let sunrise: Date | null = null;
  let blueStart: Date | null = null;
  let uvaStart: Date | null = null;
  let uvbStart: Date | null = null;
  let solarZenith: Date | null = null;
  let uvbEnd: Date | null = null;
  let uvaEnd: Date | null = null;
  let blueEnd: Date | null = null;
  let sunset: Date | null = null;
  let peakElevation = -90;

  for (let m = 0; m < 1440; m += 3) {
    const sample = new Date(year, month, day, Math.floor(m / 60), m % 60);
    const pos = calculateSolarPosition(latitude, longitude, sample, 0);

    if (pos.elevation > peakElevation) {
      peakElevation = pos.elevation;
      solarZenith = sample;
    }

    if (pos.elevation >= 0 && !sunrise) sunrise = sample;
    if (pos.elevation >= 10 && !blueStart) blueStart = sample;
    if (pos.elevation >= 15 && !uvaStart) uvaStart = sample;
    if (pos.elevation >= 35 && !uvbStart) uvbStart = sample;

    if (solarZenith && pos.elevation < 35 && uvbStart && !uvbEnd) uvbEnd = sample;
    if (solarZenith && pos.elevation < 15 && uvaStart && !uvaEnd) uvaEnd = sample;
    if (solarZenith && pos.elevation < 10 && blueStart && !blueEnd) blueEnd = sample;
    if (solarZenith && pos.elevation < 0 && sunrise && !sunset) sunset = sample;
  }

  return {
    sunrise,
    blueStart,
    uvaStart,
    uvbStart,
    solarZenith,
    peakElevation,
    uvbEnd,
    uvaEnd,
    blueEnd,
    sunset,
  };
}

function formatClock(d: Date): string {
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function computeOptimalSunWindow(params: {
  lat: number;
  lon: number;
  skinType?: FitzpatrickType;
  cloudCoverPct?: number;
  liveUvIndex?: number | null;
  preWindowLeadMinutes?: number;
  closingWarningMinutes?: number;
  targetMinutesOverride?: number | null;
  now?: Date;
}): OptimalSunWindowSummary {
  const now = params.now || new Date();
  const cloudCoverPct = clamp(params.cloudCoverPct ?? 0, 0, 100);
  const preLeadMin = Math.max(0, params.preWindowLeadMinutes ?? 30);
  const closingLeadMin = Math.max(0, params.closingWarningMinutes ?? 15);
  const profile = getFitzpatrickProfile(params.skinType || 'III');

  const currentPos = calculateSolarPosition(params.lat, params.lon, now, cloudCoverPct);
  const schedule = computeDailySolarSchedule(params.lat, params.lon, now);

  let mode: SunWindowMode = 'polar_night';
  let windowStart: Date | null = null;
  let windowEnd: Date | null = null;

  if (schedule.uvbStart && schedule.uvbEnd && schedule.peakElevation >= 35) {
    mode = 'uvb_vitamin_d';
    windowStart = schedule.uvbStart;
    windowEnd = schedule.uvbEnd;
  } else if (schedule.peakElevation >= 10 && schedule.solarZenith) {
    // Winter or high-latitude fallback: 90-minute midday UVA + circadian peak centered on solar zenith
    mode = 'uva_peak_midday';
    const halfSpanMs = 45 * 60_000;
    const rawStart = new Date(schedule.solarZenith.getTime() - halfSpanMs);
    const rawEnd = new Date(schedule.solarZenith.getTime() + halfSpanMs);
    windowStart =
      schedule.blueStart && rawStart < schedule.blueStart ? schedule.blueStart : rawStart;
    windowEnd =
      schedule.blueEnd && rawEnd > schedule.blueEnd ? schedule.blueEnd : rawEnd;
  }

  let status: SunWindowStatus = 'unavailable';
  let minutesUntilOpen: number | null = null;
  let minutesUntilClose: number | null = null;

  if (windowStart && windowEnd) {
    const nowMs = now.getTime();
    const startMs = windowStart.getTime();
    const endMs = windowEnd.getTime();

    if (nowMs < startMs) {
      minutesUntilOpen = Math.max(0, Math.round((startMs - nowMs) / 60_000));
      status = minutesUntilOpen <= preLeadMin && preLeadMin > 0 ? 'pre_window' : 'before_window';
    } else if (nowMs <= endMs) {
      minutesUntilClose = Math.max(0, Math.round((endMs - nowMs) / 60_000));
      status = minutesUntilClose <= closingLeadMin && closingLeadMin > 0 ? 'closing_soon' : 'open';
    } else {
      status = 'passed';
    }
  }

  // Use peak-window UVI if window hasn't started yet so duration guidance is meaningful ahead of time
  const peakPos = schedule.solarZenith
    ? calculateSolarPosition(params.lat, params.lon, schedule.solarZenith, cloudCoverPct)
    : currentPos;
  const referenceUVI =
    typeof params.liveUvIndex === 'number' && params.liveUvIndex > 0 && status === 'open'
      ? params.liveUvIndex
      : currentPos.effectiveUVI > 0.5
        ? currentPos.effectiveUVI
        : peakPos.effectiveUVI;

  const computedMinutes =
    referenceUVI > 0.5
      ? clamp(Math.round((profile.baseMinutes * 6) / Math.max(1, referenceUVI)), 5, 90)
      : Math.min(60, profile.baseMinutes * 2);

  const recommendedMinutes =
    typeof params.targetMinutesOverride === 'number' && params.targetMinutesOverride > 0
      ? params.targetMinutesOverride
      : computedMinutes;

  const burnWarningMinutes = Math.max(recommendedMinutes + 5, Math.round(recommendedMinutes * 1.8));
  const effectiveUVI =
    typeof params.liveUvIndex === 'number' && params.liveUvIndex >= 0
      ? parseFloat(params.liveUvIndex.toFixed(1))
      : currentPos.effectiveUVI;

  const windowRangeLabel =
    windowStart && windowEnd
      ? `${formatClock(windowStart)} – ${formatClock(windowEnd)}`
      : 'No direct sun window today';

  return {
    dateIso: getLocalDateIso(now),
    mode,
    windowStart,
    windowEnd,
    solarPeak: schedule.solarZenith,
    status,
    minutesUntilOpen,
    minutesUntilClose,
    currentElevationDeg: parseFloat(currentPos.elevation.toFixed(1)),
    peakElevationDeg: parseFloat(schedule.peakElevation.toFixed(1)),
    clearSkyUVI: currentPos.clearSkyUVI,
    effectiveUVI,
    cloudCoverPct,
    recommendedMinutes,
    burnWarningMinutes,
    windowRangeLabel,
  };
}

export type SpectralBandId = 'nir' | 'blue' | 'uva' | 'uvb';

export const SPECTRAL_BAND_ORDER: SpectralBandId[] = ['nir', 'blue', 'uva', 'uvb'];

export interface SpectralBandWindow {
  id: SpectralBandId;
  name: string;
  shortLabel: string;
  wavelengths: string;
  benefit: string;
  minElevationDeg: number;
  start: Date | null;
  end: Date | null;
  rangeLabel: string;
  durationMinutes: number;
  status: SunWindowStatus;
  minutesUntilOpen: number | null;
  minutesUntilClose: number | null;
}

const SPECTRAL_BAND_DEFS: Array<{
  id: SpectralBandId;
  name: string;
  shortLabel: string;
  wavelengths: string;
  benefit: string;
  minElevationDeg: number;
}> = [
  {
    id: 'nir',
    name: 'NIR-A / NIR-B (700 - 1400 nm)',
    shortLabel: 'NIR Mitochondrial',
    wavelengths: '700 - 1400 nm',
    benefit: 'Mitochondrial Melatonin via Cytochrome c Oxidase',
    minElevationDeg: 0,
  },
  {
    id: 'blue',
    name: 'Circadian Blue (460 - 490 nm)',
    shortLabel: 'Circadian Blue',
    wavelengths: '460 - 490 nm',
    benefit: 'ipRGC Melanopsin SCN Cortisol Entrainment',
    minElevationDeg: 10,
  },
  {
    id: 'uva',
    name: 'UVA (315 - 400 nm)',
    shortLabel: 'UVA Nitric Oxide',
    wavelengths: '315 - 400 nm',
    benefit: 'Nitric Oxide (NO) Mobilization & Vasodilation',
    minElevationDeg: 15,
  },
  {
    id: 'uvb',
    name: 'UVB (290 - 315 nm) — Vitamin D3',
    shortLabel: 'UVB Vitamin D3',
    wavelengths: '290 - 315 nm',
    benefit: '7-DHC Pre-Vitamin D3 Photoisomerization (Elevation > 35°)',
    minElevationDeg: 35,
  },
];

/**
 * Computes exact local open/close windows, duration, and live status for all 4 solar photobiology bands.
 */
export function computeSpectralBandWindows(params: {
  lat: number;
  lon: number;
  preWindowLeadMinutes?: number;
  closingWarningMinutes?: number;
  now?: Date;
}): Record<SpectralBandId, SpectralBandWindow> {
  const now = params.now || new Date();
  const nowMs = now.getTime();
  const preLeadMin = Math.max(0, params.preWindowLeadMinutes ?? 15);
  const closingLeadMin = Math.max(0, params.closingWarningMinutes ?? 15);
  const schedule = computeDailySolarSchedule(params.lat, params.lon, now);
  const peakDeg = parseFloat(schedule.peakElevation.toFixed(1));

  const pairs: Record<SpectralBandId, { start: Date | null; end: Date | null }> = {
    nir: { start: schedule.sunrise, end: schedule.sunset },
    blue: { start: schedule.blueStart, end: schedule.blueEnd },
    uva: { start: schedule.uvaStart, end: schedule.uvaEnd },
    uvb: { start: schedule.uvbStart, end: schedule.uvbEnd },
  };

  const out = {} as Record<SpectralBandId, SpectralBandWindow>;

  for (const def of SPECTRAL_BAND_DEFS) {
    const pair = pairs[def.id];
    const valid = Boolean(pair.start && pair.end && schedule.peakElevation >= def.minElevationDeg);
    const start = valid ? pair.start : null;
    const end = valid ? pair.end : null;
    const durationMinutes =
      start && end ? Math.max(0, Math.round((end.getTime() - start.getTime()) / 60_000)) : 0;

    let status: SunWindowStatus = 'unavailable';
    let minutesUntilOpen: number | null = null;
    let minutesUntilClose: number | null = null;

    if (start && end) {
      const startMs = start.getTime();
      const endMs = end.getTime();
      if (nowMs < startMs) {
        minutesUntilOpen = Math.max(0, Math.round((startMs - nowMs) / 60_000));
        status = minutesUntilOpen <= preLeadMin && preLeadMin > 0 ? 'pre_window' : 'before_window';
      } else if (nowMs <= endMs) {
        minutesUntilClose = Math.max(0, Math.round((endMs - nowMs) / 60_000));
        status = minutesUntilClose <= closingLeadMin && closingLeadMin > 0 ? 'closing_soon' : 'open';
      } else {
        status = 'passed';
      }
    }

    const rangeLabel =
      start && end
        ? `${formatClock(start)} – ${formatClock(end)}`
        : `None today (Peak ${peakDeg}° < ${def.minElevationDeg}°)`;

    out[def.id] = {
      id: def.id,
      name: def.name,
      shortLabel: def.shortLabel,
      wavelengths: def.wavelengths,
      benefit: def.benefit,
      minElevationDeg: def.minElevationDeg,
      start,
      end,
      rangeLabel,
      durationMinutes,
      status,
      minutesUntilOpen,
      minutesUntilClose,
    };
  }

  return out;
}
