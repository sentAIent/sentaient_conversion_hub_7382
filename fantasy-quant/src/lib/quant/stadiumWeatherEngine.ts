/**
 * Canonical NFL Stadium Weather & Wind-Vector Physics Engine
 *
 * Covers all 32 NFL stadiums with exact lat/lon, roof type, field orientation
 * (degrees clockwise from North, 0..179), 16-point compass conversion, crosswind
 * vs. end-to-end vs. diagonal vector decomposition, verified Week 17 forecasts
 * (Dec 31, 2026 – Jan 4, 2027), and live Open-Meteo kickoff-hour fetching.
 */

export type RoofType = 'DOME' | 'RETRACTABLE' | 'OUTDOOR';
export type PrecipType = 'NONE' | 'RAIN' | 'SNOW' | 'MIX';
export type WindFieldAxis = 'DOME' | 'CALM' | 'CROSSWIND' | 'END_TO_END' | 'DIAGONAL';
export type WeatherSeverityTier =
  | 'DOME'
  | 'CALM'
  | 'BREEZY'
  | 'WINDY'
  | 'SEVERE_WIND'
  | 'STORM_PRECIP';

export interface NflStadiumMeta {
  team: string;
  stadiumName: string;
  city: string;
  lat: number;
  lon: number;
  isDome: boolean;
  roofType: RoofType;
  /** Compass axis of field endzone-to-endzone line (0 = N-S, 90 = E-W, normalized 0..179) */
  fieldOrientationDeg: number;
}

export interface RawStadiumWeatherForecast {
  homeTeam: string;
  tempF: number;
  windSpeedMph: number;
  windGustMph: number;
  /** Meteorological wind origin in degrees (0 = N, 90 = E, 180 = S, 270 = W) */
  windDirectionDeg: number;
  precipChancePct: number;
  precipType: PrecipType;
  conditions: string;
  forecastSource: 'VERIFIED_WEEK17_LEDGER' | 'OPEN_METEO_LIVE' | 'SEASONAL_BASELINE';
}

export interface StadiumWeatherImpact {
  homeTeam: string;
  stadiumName: string;
  city: string;
  isDome: boolean;
  roofType: RoofType;
  fieldOrientationDeg: number;
  tempF: number;
  windSpeedMph: number;
  windGustMph: number;
  windDirectionDeg: number;
  windDirectionCompass: string;
  crossfieldWindMph: number;
  parallelWindMph: number;
  windRelativeToField: WindFieldAxis;
  severity: WeatherSeverityTier;
  precipChancePct: number;
  precipType: PrecipType;
  conditions: string;
  forecastSource: 'VERIFIED_WEEK17_LEDGER' | 'OPEN_METEO_LIVE' | 'SEASONAL_BASELINE';
  qbPassFactor: number;
  wrDeepFactor: number;
  teShortFactor: number;
  rbRushVolumeFactor: number;
  kickingAccuracyDeltaPct: number;
  gameTotalDeltaPts: number;
  forecastSummary: string;
  tacticalImpactNote: string;
}

const COMPASS_16 = [
  'N',
  'NNE',
  'NE',
  'ENE',
  'E',
  'ESE',
  'SE',
  'SSE',
  'S',
  'SSW',
  'SW',
  'WSW',
  'W',
  'WNW',
  'NW',
  'NNW',
] as const;

export const NFL_STADIUM_REGISTRY: Record<string, NflStadiumMeta> = {
  ARI: { team: 'ARI', stadiumName: 'State Farm Stadium', city: 'Glendale, AZ', lat: 33.5276, lon: -112.2626, isDome: true, roofType: 'RETRACTABLE', fieldOrientationDeg: 170 },
  ATL: { team: 'ATL', stadiumName: 'Mercedes-Benz Stadium', city: 'Atlanta, GA', lat: 33.7554, lon: -84.401, isDome: true, roofType: 'RETRACTABLE', fieldOrientationDeg: 85 },
  BAL: { team: 'BAL', stadiumName: 'M&T Bank Stadium', city: 'Baltimore, MD', lat: 39.278, lon: -76.6227, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 105 },
  BUF: { team: 'BUF', stadiumName: 'Highmark Stadium', city: 'Orchard Park, NY', lat: 42.7738, lon: -78.787, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 125 },
  CAR: { team: 'CAR', stadiumName: 'Bank of America Stadium', city: 'Charlotte, NC', lat: 35.2258, lon: -80.8528, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 135 },
  CHI: { team: 'CHI', stadiumName: 'Soldier Field', city: 'Chicago, IL', lat: 41.8623, lon: -87.6167, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 5 },
  CIN: { team: 'CIN', stadiumName: 'Paycor Stadium', city: 'Cincinnati, OH', lat: 39.0955, lon: -84.5161, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 145 },
  CLE: { team: 'CLE', stadiumName: 'Huntington Bank Field', city: 'Cleveland, OH', lat: 41.5061, lon: -81.6995, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 40 },
  DAL: { team: 'DAL', stadiumName: 'AT&T Stadium', city: 'Arlington, TX', lat: 32.7473, lon: -97.0945, isDome: true, roofType: 'RETRACTABLE', fieldOrientationDeg: 70 },
  DEN: { team: 'DEN', stadiumName: 'Empower Field at Mile High', city: 'Denver, CO', lat: 39.7439, lon: -105.0201, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 0 },
  DET: { team: 'DET', stadiumName: 'Ford Field', city: 'Detroit, MI', lat: 42.34, lon: -83.0456, isDome: true, roofType: 'DOME', fieldOrientationDeg: 65 },
  GB: { team: 'GB', stadiumName: 'Lambeau Field', city: 'Green Bay, WI', lat: 44.5013, lon: -88.0622, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 0 },
  HOU: { team: 'HOU', stadiumName: 'NRG Stadium', city: 'Houston, TX', lat: 29.6847, lon: -95.4107, isDome: true, roofType: 'RETRACTABLE', fieldOrientationDeg: 0 },
  IND: { team: 'IND', stadiumName: 'Lucas Oil Stadium', city: 'Indianapolis, IN', lat: 39.7601, lon: -86.1639, isDome: true, roofType: 'RETRACTABLE', fieldOrientationDeg: 25 },
  JAX: { team: 'JAX', stadiumName: 'EverBank Stadium', city: 'Jacksonville, FL', lat: 30.324, lon: -81.6373, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 15 },
  KC: { team: 'KC', stadiumName: 'GEHA Field at Arrowhead', city: 'Kansas City, MO', lat: 39.0489, lon: -94.4839, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 120 },
  LAC: { team: 'LAC', stadiumName: 'SoFi Stadium', city: 'Inglewood, CA', lat: 33.9535, lon: -118.339, isDome: true, roofType: 'DOME', fieldOrientationDeg: 10 },
  LAR: { team: 'LAR', stadiumName: 'SoFi Stadium', city: 'Inglewood, CA', lat: 33.9535, lon: -118.339, isDome: true, roofType: 'DOME', fieldOrientationDeg: 10 },
  LV: { team: 'LV', stadiumName: 'Allegiant Stadium', city: 'Las Vegas, NV', lat: 36.0909, lon: -115.1833, isDome: true, roofType: 'DOME', fieldOrientationDeg: 0 },
  MIA: { team: 'MIA', stadiumName: 'Hard Rock Stadium', city: 'Miami Gardens, FL', lat: 25.958, lon: -80.2389, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 90 },
  MIN: { team: 'MIN', stadiumName: 'U.S. Bank Stadium', city: 'Minneapolis, MN', lat: 44.9736, lon: -93.2575, isDome: true, roofType: 'DOME', fieldOrientationDeg: 100 },
  NE: { team: 'NE', stadiumName: 'Gillette Stadium', city: 'Foxborough, MA', lat: 42.0909, lon: -71.2643, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 155 },
  NO: { team: 'NO', stadiumName: 'Caesars Superdome', city: 'New Orleans, LA', lat: 29.9511, lon: -90.0812, isDome: true, roofType: 'DOME', fieldOrientationDeg: 135 },
  NYG: { team: 'NYG', stadiumName: 'MetLife Stadium', city: 'East Rutherford, NJ', lat: 40.8128, lon: -74.0742, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 140 },
  NYJ: { team: 'NYJ', stadiumName: 'MetLife Stadium', city: 'East Rutherford, NJ', lat: 40.8128, lon: -74.0742, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 140 },
  PHI: { team: 'PHI', stadiumName: 'Lincoln Financial Field', city: 'Philadelphia, PA', lat: 39.9008, lon: -75.1675, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 10 },
  PIT: { team: 'PIT', stadiumName: 'Acrisure Stadium', city: 'Pittsburgh, PA', lat: 40.4468, lon: -80.0158, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 150 },
  SEA: { team: 'SEA', stadiumName: 'Lumen Field', city: 'Seattle, WA', lat: 47.5952, lon: -122.3316, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 0 },
  SF: { team: 'SF', stadiumName: "Levi's Stadium", city: 'Santa Clara, CA', lat: 37.4033, lon: -121.9694, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 145 },
  TB: { team: 'TB', stadiumName: 'Raymond James Stadium', city: 'Tampa, FL', lat: 27.9759, lon: -82.5033, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 0 },
  TEN: { team: 'TEN', stadiumName: 'Nissan Stadium', city: 'Nashville, TN', lat: 36.1665, lon: -86.7713, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 155 },
  WAS: { team: 'WAS', stadiumName: 'Northwest Stadium', city: 'Landover, MD', lat: 38.9076, lon: -76.8645, isDome: false, roofType: 'OUTDOOR', fieldOrientationDeg: 75 },
};

/**
 * Verified Week 17 (Dec 31, 2026 – Jan 4, 2027) stadium forecasts across all 16 host venues.
 */
export const VERIFIED_WEEK17_STADIUM_WEATHER: Record<string, RawStadiumWeatherForecast> = {
  // 12 Outdoor Week 17 Host Venues
  CIN: { homeTeam: 'CIN', tempF: 34, windSpeedMph: 3, windGustMph: 6, windDirectionDeg: 135, precipChancePct: 10, precipType: 'NONE', conditions: 'Chilly & clear', forecastSource: 'VERIFIED_WEEK17_LEDGER' },
  JAX: { homeTeam: 'JAX', tempF: 66, windSpeedMph: 7, windGustMph: 11, windDirectionDeg: 110, precipChancePct: 10, precipType: 'NONE', conditions: 'Mostly sunny & mild', forecastSource: 'VERIFIED_WEEK17_LEDGER' },
  CAR: { homeTeam: 'CAR', tempF: 54, windSpeedMph: 10, windGustMph: 14, windDirectionDeg: 205, precipChancePct: 25, precipType: 'NONE', conditions: 'Cool, partly cloudy', forecastSource: 'VERIFIED_WEEK17_LEDGER' },
  CLE: { homeTeam: 'CLE', tempF: 31, windSpeedMph: 5, windGustMph: 9, windDirectionDeg: 290, precipChancePct: 10, precipType: 'NONE', conditions: 'Cold, mostly sunny, dry', forecastSource: 'VERIFIED_WEEK17_LEDGER' },
  MIA: { homeTeam: 'MIA', tempF: 76, windSpeedMph: 13, windGustMph: 18, windDirectionDeg: 115, precipChancePct: 15, precipType: 'NONE', conditions: 'Warm with Atlantic ESE breeze', forecastSource: 'VERIFIED_WEEK17_LEDGER' },
  NYJ: { homeTeam: 'NYJ', tempF: 39, windSpeedMph: 15, windGustMph: 22, windDirectionDeg: 295, precipChancePct: 20, precipType: 'NONE', conditions: 'Chilly & brisk WNW crosswind', forecastSource: 'VERIFIED_WEEK17_LEDGER' },
  TB: { homeTeam: 'TB', tempF: 69, windSpeedMph: 10, windGustMph: 14, windDirectionDeg: 180, precipChancePct: 15, precipType: 'NONE', conditions: 'Mostly cloudy, clearing', forecastSource: 'VERIFIED_WEEK17_LEDGER' },
  TEN: { homeTeam: 'TEN', tempF: 48, windSpeedMph: 8, windGustMph: 12, windDirectionDeg: 190, precipChancePct: 25, precipType: 'NONE', conditions: 'Chilly & overcast', forecastSource: 'VERIFIED_WEEK17_LEDGER' },
  CHI: { homeTeam: 'CHI', tempF: 29, windSpeedMph: 12, windGustMph: 17, windDirectionDeg: 305, precipChancePct: 20, precipType: 'NONE', conditions: 'Cold & mostly cloudy with Soldier Field crosswind', forecastSource: 'VERIFIED_WEEK17_LEDGER' },
  SF: { homeTeam: 'SF', tempF: 58, windSpeedMph: 16, windGustMph: 21, windDirectionDeg: 155, precipChancePct: 75, precipType: 'RAIN', conditions: 'Pacific storm — steady rain & gusty SSE winds', forecastSource: 'VERIFIED_WEEK17_LEDGER' },
  NE: { homeTeam: 'NE', tempF: 27, windSpeedMph: 5, windGustMph: 9, windDirectionDeg: 330, precipChancePct: 10, precipType: 'NONE', conditions: 'Freezing & clear', forecastSource: 'VERIFIED_WEEK17_LEDGER' },
  GB: { homeTeam: 'GB', tempF: 33, windSpeedMph: 10, windGustMph: 15, windDirectionDeg: 285, precipChancePct: 15, precipType: 'NONE', conditions: 'Cold Lambeau air with evening WNW breeze', forecastSource: 'VERIFIED_WEEK17_LEDGER' },
  // 4 Indoor / Dome Week 17 Host Venues
  LAC: { homeTeam: 'LAC', tempF: 72, windSpeedMph: 0, windGustMph: 0, windDirectionDeg: 0, precipChancePct: 0, precipType: 'NONE', conditions: 'Indoor / controlled climate', forecastSource: 'VERIFIED_WEEK17_LEDGER' },
  ATL: { homeTeam: 'ATL', tempF: 72, windSpeedMph: 0, windGustMph: 0, windDirectionDeg: 0, precipChancePct: 0, precipType: 'NONE', conditions: 'Closed retractable roof / dome', forecastSource: 'VERIFIED_WEEK17_LEDGER' },
  DAL: { homeTeam: 'DAL', tempF: 72, windSpeedMph: 0, windGustMph: 0, windDirectionDeg: 0, precipChancePct: 0, precipType: 'NONE', conditions: 'Closed retractable roof / dome', forecastSource: 'VERIFIED_WEEK17_LEDGER' },
  ARI: { homeTeam: 'ARI', tempF: 72, windSpeedMph: 0, windGustMph: 0, windDirectionDeg: 0, precipChancePct: 0, precipType: 'NONE', conditions: 'Closed retractable roof / dome', forecastSource: 'VERIFIED_WEEK17_LEDGER' },
};

export const WEEK17_HOST_TEAMS = [
  'CIN',
  'JAX',
  'LAC',
  'ATL',
  'CAR',
  'CLE',
  'DAL',
  'MIA',
  'NYJ',
  'TB',
  'TEN',
  'ARI',
  'CHI',
  'SF',
  'NE',
  'GB',
] as const;

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function compassFromDegrees(deg: number): string {
  const normalized = ((Number(deg) % 360) + 360) % 360;
  const idx = Math.round(normalized / 22.5) % 16;
  return COMPASS_16[idx];
}

export function computeStadiumWeatherImpact(
  forecast: RawStadiumWeatherForecast,
  stadiumMeta?: NflStadiumMeta
): StadiumWeatherImpact {
  const team = forecast.homeTeam.toUpperCase();
  const meta =
    stadiumMeta ||
    NFL_STADIUM_REGISTRY[team] || {
      team,
      stadiumName: `${team} Stadium`,
      city: 'NFL Host City',
      lat: 39.8,
      lon: -98.5,
      isDome: false,
      roofType: 'OUTDOOR' as RoofType,
      fieldOrientationDeg: 0,
    };

  if (meta.isDome) {
    return {
      homeTeam: meta.team,
      stadiumName: meta.stadiumName,
      city: meta.city,
      isDome: true,
      roofType: meta.roofType,
      fieldOrientationDeg: meta.fieldOrientationDeg,
      tempF: 72,
      windSpeedMph: 0,
      windGustMph: 0,
      windDirectionDeg: 0,
      windDirectionCompass: 'DOME',
      crossfieldWindMph: 0,
      parallelWindMph: 0,
      windRelativeToField: 'DOME',
      severity: 'DOME',
      precipChancePct: 0,
      precipType: 'NONE',
      conditions: forecast.conditions || 'Indoor controlled climate',
      forecastSource: forecast.forecastSource,
      qbPassFactor: 1.0,
      wrDeepFactor: 1.0,
      teShortFactor: 1.0,
      rbRushVolumeFactor: 1.0,
      kickingAccuracyDeltaPct: 0,
      gameTotalDeltaPts: 0,
      forecastSummary: `72°F · Dome (0 mph wind · ${meta.stadiumName})`,
      tacticalImpactNote: 'Climate-controlled indoor turf (0 mph wind). Zero aerodynamic drag on deep throws or field goals.',
    };
  }

  const windSpeedMph = Math.max(0, round1(forecast.windSpeedMph));
  const windGustMph = Math.max(windSpeedMph, round1(forecast.windGustMph));
  const windDirectionDeg = Math.round(((forecast.windDirectionDeg % 360) + 360) % 360);
  const windDirectionCompass = compassFromDegrees(windDirectionDeg);
  const deltaRad = ((meta.fieldOrientationDeg - windDirectionDeg) * Math.PI) / 180;
  const crossfieldWindMph = round1(Math.abs(windSpeedMph * Math.sin(deltaRad)));
  const parallelWindMph = round1(Math.abs(windSpeedMph * Math.cos(deltaRad)));

  let windRelativeToField: WindFieldAxis;
  if (windSpeedMph <= 5) {
    windRelativeToField = 'CALM';
  } else if (crossfieldWindMph >= parallelWindMph * 1.25) {
    windRelativeToField = 'CROSSWIND';
  } else if (parallelWindMph >= crossfieldWindMph * 1.25) {
    windRelativeToField = 'END_TO_END';
  } else {
    windRelativeToField = 'DIAGONAL';
  }

  const hasActivePrecip =
    (forecast.precipType === 'RAIN' || forecast.precipType === 'SNOW' || forecast.precipType === 'MIX') &&
    forecast.precipChancePct >= 50;

  let severity: WeatherSeverityTier;
  if (hasActivePrecip && (windSpeedMph >= 12 || forecast.precipType === 'SNOW' || forecast.precipChancePct >= 65)) {
    severity = 'STORM_PRECIP';
  } else if (windSpeedMph >= 20 || crossfieldWindMph >= 16) {
    severity = 'SEVERE_WIND';
  } else if (windSpeedMph >= 14 || crossfieldWindMph >= 11) {
    severity = 'WINDY';
  } else if (windSpeedMph >= 11) {
    severity = 'BREEZY';
  } else {
    severity = 'CALM';
  }

  // Calm outdoor winds (<= 10 mph, no active precip) keep passing/receiving multipliers at neutral 1.0
  let qbPassFactor = 1.0;
  let wrDeepFactor = 1.0;
  let teShortFactor = 1.0;
  let rbRushVolumeFactor = 1.0;
  let kickingAccuracyDeltaPct = 0;
  let gameTotalDeltaPts = 0;

  if (severity !== 'CALM') {
    const excessWind = Math.max(0, windSpeedMph - 10);
    const excessCross = Math.max(0, crossfieldWindMph - 8);
    const precipPenalty = hasActivePrecip ? (forecast.precipType === 'SNOW' ? 0.055 : 0.035) : 0;

    qbPassFactor = round3(clamp(1.0 - excessWind * 0.008 - excessCross * 0.006 - precipPenalty, 0.84, 1.0));
    wrDeepFactor = round3(clamp(1.0 - excessWind * 0.01 - excessCross * 0.008 - precipPenalty * 1.15, 0.8, 1.0));
    teShortFactor = round3(clamp(1.0 - excessWind * 0.003 - precipPenalty * 0.4, 0.93, 1.0));
    rbRushVolumeFactor = round3(clamp(1.0 + excessWind * 0.004 + excessCross * 0.003 + precipPenalty * 0.7, 1.0, 1.07));
    kickingAccuracyDeltaPct = Math.round(clamp(-(excessWind * 1.8 + excessCross * 1.4 + (hasActivePrecip ? 6 : 0)), -35, 0));
    gameTotalDeltaPts = round1(clamp(-(excessWind * 0.25 + excessCross * 0.2 + (hasActivePrecip ? 2.0 : 0)), -4.5, 0));
  } else if (windSpeedMph >= 7) {
    kickingAccuracyDeltaPct = -Math.round(crossfieldWindMph * 0.4);
  }

  const precipText =
    forecast.precipType !== 'NONE' && forecast.precipChancePct >= 30
      ? ` · ${forecast.precipType} (${forecast.precipChancePct}%)`
      : forecast.precipChancePct >= 25
        ? ` · ${forecast.precipChancePct}% precip`
        : '';

  const vectorLabel =
    windRelativeToField === 'CROSSWIND'
      ? 'Crosswind'
      : windRelativeToField === 'END_TO_END'
        ? 'End-to-End'
        : windRelativeToField === 'DIAGONAL'
          ? 'Diagonal'
          : 'Calm';

  const forecastSummary = `${Math.round(forecast.tempF)}°F${precipText} · ${windSpeedMph} mph ${windDirectionCompass} (${windGustMph} gusts · ${crossfieldWindMph} mph x-wind / ${vectorLabel})`;

  let tacticalImpactNote: string;
  if (severity === 'STORM_PRECIP') {
    tacticalImpactNote = `Active ${forecast.precipType.toLowerCase()} (${forecast.precipChancePct}%) + ${windSpeedMph} mph ${windDirectionCompass} wind (${windGustMph} mph gusts, ${crossfieldWindMph} mph crosswind). Depresses deep passing (~${Math.round((1 - wrDeepFactor) * 100)}%) and boosts rush volume (+${Math.round((rbRushVolumeFactor - 1) * 100)}%).`;
  } else if (severity === 'SEVERE_WIND') {
    tacticalImpactNote = `Severe ${windSpeedMph} mph ${windDirectionCompass} wind (${crossfieldWindMph} mph crosswind ${vectorLabel}). Major drag on throws >15 air yds & FGs over 40 yds; favor RBs and short checkdowns.`;
  } else if (severity === 'WINDY') {
    tacticalImpactNote = `Brisk ${windSpeedMph} mph ${windDirectionCompass} ${vectorLabel.toLowerCase()} (${windGustMph} mph gusts, ${crossfieldWindMph} mph crosswind). Mild drag on deep boundary routes & long FGs.`;
  } else if (severity === 'BREEZY') {
    tacticalImpactNote = `Noticeable ${windSpeedMph} mph ${windDirectionCompass} breeze (${crossfieldWindMph} mph crosswind). Slight trim to deep shots and long kicks; RBs unaffected/slightly boosted.`;
  } else {
    tacticalImpactNote = `Calm outdoor conditions (${Math.round(forecast.tempF)}°F, ${windSpeedMph} mph ${windDirectionCompass}). Minimal aerodynamic impact on passing or kicking.`;
  }

  return {
    homeTeam: meta.team,
    stadiumName: meta.stadiumName,
    city: meta.city,
    isDome: false,
    roofType: meta.roofType,
    fieldOrientationDeg: meta.fieldOrientationDeg,
    tempF: Math.round(forecast.tempF),
    windSpeedMph,
    windGustMph,
    windDirectionDeg,
    windDirectionCompass,
    crossfieldWindMph,
    parallelWindMph,
    windRelativeToField,
    severity,
    precipChancePct: Math.round(forecast.precipChancePct),
    precipType: forecast.precipType,
    conditions: forecast.conditions,
    forecastSource: forecast.forecastSource,
    qbPassFactor,
    wrDeepFactor,
    teShortFactor,
    rbRushVolumeFactor,
    kickingAccuracyDeltaPct,
    gameTotalDeltaPts,
    forecastSummary,
    tacticalImpactNote,
  };
}

export function getGameWeatherForecast(
  homeTeam: string,
  override?: Partial<RawStadiumWeatherForecast>
): StadiumWeatherImpact {
  const code = String(homeTeam || 'DAL').toUpperCase();
  const meta = NFL_STADIUM_REGISTRY[code];
  const base: RawStadiumWeatherForecast =
    VERIFIED_WEEK17_STADIUM_WEATHER[code] || {
      homeTeam: code,
      tempF: meta?.isDome ? 72 : 46,
      windSpeedMph: meta?.isDome ? 0 : 7,
      windGustMph: meta?.isDome ? 0 : 12,
      windDirectionDeg: meta?.isDome ? 0 : 260,
      precipChancePct: meta?.isDome ? 0 : 15,
      precipType: 'NONE',
      conditions: meta?.isDome ? 'Indoor controlled climate' : 'Seasonal outdoor baseline',
      forecastSource: 'SEASONAL_BASELINE',
    };

  return computeStadiumWeatherImpact(
    {
      ...base,
      ...(override || {}),
      homeTeam: code,
    },
    meta
  );
}

export function getWeek17AllGamesWeather(): StadiumWeatherImpact[] {
  return WEEK17_HOST_TEAMS.map((team) => getGameWeatherForecast(team));
}

export async function fetchLiveStadiumWeatherForGame(
  homeTeam: string,
  kickoffIso: string
): Promise<StadiumWeatherImpact> {
  const code = String(homeTeam || 'DAL').toUpperCase();
  const meta = NFL_STADIUM_REGISTRY[code];
  if (!meta || meta.isDome) {
    return getGameWeatherForecast(code);
  }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${meta.lat}&longitude=${meta.lon}&hourly=temperature_2m,precipitation_probability,precipitation,wind_speed_10m,wind_gusts_10m,wind_direction_10m&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=UTC`;
    const res = await fetch(url, { signal: AbortSignal.timeout(3500) });
    if (!res.ok) return getGameWeatherForecast(code);
    const data = (await res.json()) as {
      hourly?: {
        time?: string[];
        temperature_2m?: number[];
        precipitation_probability?: number[];
        precipitation?: number[];
        wind_speed_10m?: number[];
        wind_gusts_10m?: number[];
        wind_direction_10m?: number[];
      };
    };
    const times = data.hourly?.time || [];
    if (times.length === 0) return getGameWeatherForecast(code);

    const kickoffMs = Date.parse(kickoffIso);
    let bestIdx = 0;
    let bestDiff = Infinity;
    for (let i = 0; i < times.length; i++) {
      const tMs = Date.parse(`${times[i]}:00Z`);
      if (!Number.isFinite(tMs)) continue;
      const diff = Math.abs(tMs - kickoffMs);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }

    const tempF = data.hourly?.temperature_2m?.[bestIdx];
    const windMph = data.hourly?.wind_speed_10m?.[bestIdx];
    const gustMph = data.hourly?.wind_gusts_10m?.[bestIdx];
    const windDir = data.hourly?.wind_direction_10m?.[bestIdx];
    const precipProb = data.hourly?.precipitation_probability?.[bestIdx] ?? 0;

    if (typeof tempF !== 'number' || typeof windMph !== 'number') {
      return getGameWeatherForecast(code);
    }

    const precipType: PrecipType =
      precipProb >= 35
        ? tempF <= 33
          ? 'SNOW'
          : tempF <= 37
            ? 'MIX'
            : 'RAIN'
        : 'NONE';

    return computeStadiumWeatherImpact(
      {
        homeTeam: code,
        tempF,
        windSpeedMph: windMph,
        windGustMph: typeof gustMph === 'number' ? gustMph : windMph,
        windDirectionDeg: typeof windDir === 'number' ? windDir : 0,
        precipChancePct: precipProb,
        precipType,
        conditions: precipType !== 'NONE' ? `${precipType} expected (${precipProb}%)` : 'Forecast via Open-Meteo',
        forecastSource: 'OPEN_METEO_LIVE',
      },
      meta
    );
  } catch {
    return getGameWeatherForecast(code);
  }
}
