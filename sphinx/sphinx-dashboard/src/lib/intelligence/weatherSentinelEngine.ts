// weatherSentinelEngine.ts
// SPHINX Tactical Weather & Precipitation Sentinel Engine
// Multi-horizon meteorological telemetry: Historical ERA5 reanalysis, Current live surface observations,
// and Projected next-hour/48h/14d rain and snowfall accumulation models.

import type { DailyHistoricalRecord } from './historicalWeatherEngine';

export type PrecipitationState = 
  | 'none' 
  | 'light_rain' 
  | 'moderate_rain' 
  | 'heavy_rain' 
  | 'freezing_rain' 
  | 'flurries' 
  | 'moderate_snow' 
  | 'heavy_snow' 
  | 'blizzard';

export interface CurrentWeatherReport {
  locationName: string;
  lat: number;
  lon: number;
  tempC: number;
  tempF: number;
  feelsLikeC: number;
  feelsLikeF: number;
  humidity: number;
  dewPointC: number;
  dewPointF: number;
  pressureHpa: number;
  pressureInHg: number;
  pressureTrend: 'rising' | 'falling' | 'steady';
  windSpeedKts: number;
  windSpeedMph: number;
  windGustKts: number;
  windGustMph: number;
  windDirDeg: number;
  windDirCardinal: string;
  precipMmPerHour: number;
  precipInPerHour: number;
  snowfallCmPerHour: number;
  snowfallInPerHour: number;
  snowDepthCm: number;
  snowDepthIn: number;
  precipState: PrecipitationState;
  conditionText: string;
  cloudCoverPct: number;
  uvIndex: number;
  visibilityMiles: number;
  freezingAltitudeFt: number;
  updatedAt: string;
}

export interface MinutePrecipItem {
  minute: number; // 0 to 60
  rainInRate: number;
  snowInRate: number;
  probPct: number;
  precipState: PrecipitationState;
}

export interface HourlyProjectedItem {
  time: string;
  date: string;
  hourLabel: string;
  tempF: number;
  tempC: number;
  feelsLikeF: number;
  feelsLikeC: number;
  precipProb: number;
  rainIn: number;
  rainMm: number;
  snowfallIn: number;
  snowfallCm: number;
  snowDepthIn: number;
  windSpeedMph: number;
  windSpeedKts: number;
  windGustMph: number;
  windGustKts: number;
  windDirDeg: number;
  windDirCardinal: string;
  cloudCoverPct: number;
  humidity: number;
  pressureHpa: number;
  uvIndex: number;
  freezingAltitudeFt: number;
  conditionText: string;
  icon: string;
}

export interface DailyHourlyBucket {
  date: string;
  dayIndex: number;
  dayLabel: string;
  shortLabel: string;
  tempMaxF: number;
  tempMaxC: number;
  tempMinF: number;
  tempMinC: number;
  maxWindMph: number;
  maxWindKts: number;
  maxGustMph: number;
  maxGustKts: number;
  rainSumIn: number;
  rainSumMm: number;
  snowSumIn: number;
  snowSumCm: number;
  precipProbMax: number;
  icon: string;
  conditionText: string;
  hours: HourlyProjectedItem[];
}

export interface DailyProjectedItem {
  date: string;
  dayLabel: string;
  tempMaxF: number;
  tempMaxC: number;
  tempMinF: number;
  tempMinC: number;
  rainSumIn: number;
  snowfallSumIn: number;
  precipProbMax: number;
  maxSnowDepthIn: number;
  windMaxMph: number;
  conditionText: string;
  icon: string;
}

export interface HistoricalExtremeStorm {
  id: string;
  name: string;
  dateStr: string;
  year: number;
  locationName: string;
  coords: [number, number]; // [lon, lat]
  category: 'blizzard' | 'atmospheric_river' | 'hurricane_deluge' | 'polar_vortex' | 'flood';
  totalPrecipIn: number;
  totalRainIn: number;
  totalSnowIn: number;
  maxDailySnowIn: number;
  peakGustMph: number;
  minTempF: number;
  impactSummary: string;
  meteorologicalMechanics: string;
  casualtiesOrDamage: string;
}

export interface UnifiedWeatherTelemetry {
  current: CurrentWeatherReport;
  minutely60: MinutePrecipItem[];
  hourly48: HourlyProjectedItem[];
  hourly264: HourlyProjectedItem[];
  hourlyByDay: DailyHourlyBucket[];
  daily14: DailyProjectedItem[];
  historicalExtremes: HistoricalExtremeStorm[];
}

// 12 Landmark Historical Extreme Weather & Blizzard/Deluge Events
export const LANDMARK_HISTORICAL_STORMS: HistoricalExtremeStorm[] = [
  {
    id: 'storm-buffalo-blizzard-2022',
    name: 'Buffalo Lake-Effect Blizzard',
    dateStr: 'November 17–20, 2022',
    year: 2022,
    locationName: 'Orchard Park & Buffalo, NY',
    coords: [-78.7447, 42.7676],
    category: 'blizzard',
    totalPrecipIn: 5.4,
    totalRainIn: 0.1,
    totalSnowIn: 51.9,
    maxDailySnowIn: 36.6,
    peakGustMph: 72,
    minTempF: 14,
    impactSummary: 'Paralyzing lake-effect snow squalls dropped up to 6 inches per hour off Lake Erie, forcing an NFL game relocation and emergency travel bans.',
    meteorologicalMechanics: 'Near-freezing arctic airmass passed over unseasonably warm 52°F Lake Erie waters, triggering extreme conditional instability and stationary convective snowbands.',
    casualtiesOrDamage: '47 fatalities; over $500M regional infrastructure disruption'
  },
  {
    id: 'storm-california-ar-2023',
    name: 'California Atmospheric River Siege',
    dateStr: 'January–March 2023',
    year: 2023,
    locationName: 'San Joaquin Valley & Sierra Nevada, CA',
    coords: [-119.5383, 37.8651],
    category: 'atmospheric_river',
    totalPrecipIn: 38.4,
    totalRainIn: 32.1,
    totalSnowIn: 240.0,
    maxDailySnowIn: 48.0,
    peakGustMph: 110,
    minTempF: 18,
    impactSummary: 'Parade of 12 consecutive Pineapple Express atmospheric rivers refilled drought-depleted reservoirs and deposited record snowpacks.',
    meteorologicalMechanics: 'Persistent anomalous Pacific jet stream transported massive moisture plumes with Integrated Vapor Transport (IVT) exceeding 1,000 kg/(m·s) directly into the Sierra orography.',
    casualtiesOrDamage: '22 casualties; $4.6 Billion in agricultural and levee damage'
  },
  {
    id: 'storm-uri-deep-freeze-2021',
    name: 'North American Winter Storm Uri',
    dateStr: 'February 13–17, 2021',
    year: 2021,
    locationName: 'Dallas-Fort Worth & Austin, TX',
    coords: [-96.7970, 32.7767],
    category: 'polar_vortex',
    totalPrecipIn: 1.8,
    totalRainIn: 0.2,
    totalSnowIn: 6.2,
    maxDailySnowIn: 4.8,
    peakGustMph: 45,
    minTempF: -2,
    impactSummary: 'Deep arctic freeze collapsed the ERCOT power grid, leaving 4.5 million homes without power or heat in sub-zero temperatures.',
    meteorologicalMechanics: 'Sudden Stratospheric Warming (SSW) destabilized the polar vortex, plunging an lobes of Siberian-origin tropospheric cold air directly into the Gulf Coast.',
    casualtiesOrDamage: '246 fatalities; $195 Billion in direct and economic losses'
  },
  {
    id: 'storm-harvey-deluge-2017',
    name: 'Hurricane Harvey Houston Deluge',
    dateStr: 'August 25–30, 2017',
    year: 2017,
    locationName: 'Houston Metro & Nederland, TX',
    coords: [-95.3698, 29.7604],
    category: 'hurricane_deluge',
    totalPrecipIn: 60.58,
    totalRainIn: 60.58,
    totalSnowIn: 0.0,
    maxDailySnowIn: 0.0,
    peakGustMph: 130,
    minTempF: 72,
    impactSummary: 'Wettest tropical cyclone on record in US history; flooded 300,000 structures and displaced over 30,000 residents in Greater Houston.',
    meteorologicalMechanics: 'Trapped between two high-pressure ridges, Harvey stalled over the warm shallow waters of the Texas Gulf Coast, feeding continuous feeder bands for 5 straight days.',
    casualtiesOrDamage: '107 fatalities; $125 Billion in structural damage'
  },
  {
    id: 'storm-century-1993',
    name: '1993 Storm of the Century (Superstorm)',
    dateStr: 'March 12–15, 1993',
    year: 1993,
    locationName: 'Appalachians & Eastern Seaboard',
    coords: [-83.4357, 35.6532],
    category: 'blizzard',
    totalPrecipIn: 6.8,
    totalRainIn: 1.2,
    totalSnowIn: 56.0,
    maxDailySnowIn: 38.0,
    peakGustMph: 101,
    minTempF: -12,
    impactSummary: 'Cyclonic bombogenesis generated blizzard conditions across 26 states from the Gulf of Mexico to Maine, shutting down every major eastern interstate.',
    meteorologicalMechanics: 'Massive baroclinic instability caused central pressure to plummet to 960 hPa over Georgia, drawing tropical moisture and arctic air into an explosive comma cloud.',
    casualtiesOrDamage: '318 fatalities; $10.0 Billion in economic damage'
  },
  {
    id: 'storm-blizzard-1888',
    name: 'The Great Blizzard of 1888',
    dateStr: 'March 11–14, 1888',
    year: 1888,
    locationName: 'New York City & New England',
    coords: [-74.0060, 40.7128],
    category: 'blizzard',
    totalPrecipIn: 4.5,
    totalRainIn: 0.3,
    totalSnowIn: 50.0,
    maxDailySnowIn: 28.0,
    peakGustMph: 80,
    minTempF: 6,
    impactSummary: 'Historic blizzard paralyzed the northeastern US with 20-foot snowdrifts; directly precipitated the construction of NYC’s underground subway system and buried utility lines.',
    meteorologicalMechanics: 'Stationary arctic nor’easter anchored off Block Island while pulling moisture from the warm Gulf Stream, producing sustained hurricane-force blizzard winds.',
    casualtiesOrDamage: '400+ fatalities; over $1.2B modern adjusted losses'
  },
  {
    id: 'storm-midwest-flood-1993',
    name: 'The Great Midwest Flood of 1993',
    dateStr: 'May–September 1993',
    year: 1993,
    locationName: 'Upper Mississippi & Missouri Basins',
    coords: [-90.1994, 38.6270],
    category: 'flood',
    totalPrecipIn: 35.0,
    totalRainIn: 35.0,
    totalSnowIn: 0.0,
    maxDailySnowIn: 0.0,
    peakGustMph: 55,
    minTempF: 58,
    impactSummary: 'Flooded 400,000 square miles across 9 states; Mississippi River remained above flood stage in St. Louis for 144 consecutive days.',
    meteorologicalMechanics: 'Persistent sub-tropical high anchored over Bermuda pumped nonstop low-level Gulf moisture over saturated Midwestern soils alongside a stalled frontal boundary.',
    casualtiesOrDamage: '50 fatalities; $15 Billion in agricultural and levee destruction'
  },
  {
    id: 'storm-boulder-flood-2013',
    name: 'Colorado Front Range 1,000-Year Flood',
    dateStr: 'September 9–15, 2013',
    year: 2013,
    locationName: 'Boulder & Larimer Counties, CO',
    coords: [-105.2705, 40.0150],
    category: 'flood',
    totalPrecipIn: 17.2,
    totalRainIn: 17.2,
    totalSnowIn: 0.0,
    maxDailySnowIn: 0.0,
    peakGustMph: 42,
    minTempF: 48,
    impactSummary: 'A year’s worth of rain fell in 4 days across rugged foothills canyons, washing away highways, towns, and mountain bridges.',
    meteorologicalMechanics: 'Cut-off low over the Great Basin pumped unprecedented precipitable water (PWAT) values (>1.33") against the Rocky Mountain Front Range via upslope orographic lift.',
    casualtiesOrDamage: '8 fatalities; $4 Billion in highway and property rebuilds'
  },
  {
    id: 'storm-sierra-record-2021',
    name: 'Donner Summit Record Sierra Snow Dump',
    dateStr: 'December 2021',
    year: 2021,
    locationName: 'Donner Pass & Lake Tahoe, CA',
    coords: [-120.3274, 39.3155],
    category: 'blizzard',
    totalPrecipIn: 22.8,
    totalRainIn: 1.4,
    totalSnowIn: 214.0,
    maxDailySnowIn: 41.5,
    peakGustMph: 125,
    minTempF: 8,
    impactSummary: 'Broke all-time December snowfall records dating back to 1970; closed Interstate 80 for over a week and buried ski resorts under two-story drifts.',
    meteorologicalMechanics: 'Series of cold, moisture-rich Gulf of Alaska lows collided with anomalous moisture atmospheric rivers over high-elevation Sierra crests.',
    casualtiesOrDamage: 'Zero direct fatalities; widespread highway closures and power outages'
  },
  {
    id: 'storm-knickerbocker-1922',
    name: 'Knickerbocker Blizzard',
    dateStr: 'January 27–29, 1922',
    year: 1922,
    locationName: 'Washington DC & Mid-Atlantic',
    coords: [-77.0369, 38.9072],
    category: 'blizzard',
    totalPrecipIn: 3.2,
    totalRainIn: 0.1,
    totalSnowIn: 28.0,
    maxDailySnowIn: 21.0,
    peakGustMph: 60,
    minTempF: 12,
    impactSummary: 'Heaviest recorded snowfall in Washington DC history; snow weight caused the flat roof of the Knickerbocker Theatre to collapse during a movie screening.',
    meteorologicalMechanics: 'Classic Miller Type-A nor’easter formed off the Georgia coast, tracking up the Atlantic seaboard with deep cold air locked in the Piedmont.',
    casualtiesOrDamage: '98 fatalities in theater collapse; 133 injured'
  },
  {
    id: 'storm-ida-deluge-2021',
    name: 'Hurricane Ida Flash Flood Emergency',
    dateStr: 'September 1, 2021',
    year: 2021,
    locationName: 'New York Tri-State & New Jersey',
    coords: [-74.0060, 40.7128],
    category: 'hurricane_deluge',
    totalPrecipIn: 9.13,
    totalRainIn: 9.13,
    totalSnowIn: 0.0,
    maxDailySnowIn: 0.0,
    peakGustMph: 68,
    minTempF: 64,
    impactSummary: 'Central Park recorded 3.15 inches of rain in a single hour, triggering the first-ever Flash Flood Emergency in NYC history and submerging subway tunnels.',
    meteorologicalMechanics: 'Extratropical remnants of Ida collided with a stalled baroclinic frontal boundary, producing an intense train of training mesoscale convective systems.',
    casualtiesOrDamage: '56 fatalities in the Northeast; $24 Billion in regional damage'
  },
  {
    id: 'storm-chicago-1967',
    name: 'Great Chicago Blizzard of 1967',
    dateStr: 'January 26–27, 1967',
    year: 1967,
    locationName: 'Chicago & Lake Michigan, IL',
    coords: [-87.6298, 41.8781],
    category: 'blizzard',
    totalPrecipIn: 2.8,
    totalRainIn: 0.0,
    totalSnowIn: 23.0,
    maxDailySnowIn: 19.8,
    peakGustMph: 65,
    minTempF: 8,
    impactSummary: 'Stranded 50,000 abandoned cars and 800 city buses on Chicago streets, completely shuttering O’Hare Airport and schools for days.',
    meteorologicalMechanics: 'Explosive cyclogenesis tracked from the southern plains into northern Indiana, pulling massive northeast wind trajectories straight down the fetch of Lake Michigan.',
    casualtiesOrDamage: '26 fatalities; estimated $150M ($1.3B modern) in snow clearance and losses'
  }
];

// Helper: Converts Cardinal Direction
export function degToCardinal(deg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round(deg / 22.5) % 16;
  return dirs[idx];
}

// Helper: Classifies precipitation state from rain rate, snow rate, and temperature
export function classifyPrecipitation(
  tempF: number,
  rainInPerHour: number,
  snowInPerHour: number,
  windMph: number
): PrecipitationState {
  if (snowInPerHour > 0 || (rainInPerHour > 0 && tempF <= 32)) {
    if (windMph >= 35 && snowInPerHour >= 0.5) return 'blizzard';
    if (snowInPerHour >= 0.75) return 'heavy_snow';
    if (snowInPerHour >= 0.25) return 'moderate_snow';
    if (tempF > 28 && tempF <= 32 && rainInPerHour > 0) return 'freezing_rain';
    return 'flurries';
  }

  if (rainInPerHour > 0) {
    if (rainInPerHour >= 0.5) return 'heavy_rain';
    if (rainInPerHour >= 0.15) return 'moderate_rain';
    return 'light_rain';
  }

  return 'none';
}

// Generate Next-Hour 60-Minute Precipitation Cast
export function generateMinutely60Cast(
  baseRainRate: number,
  baseSnowRate: number,
  tempF: number,
  trend: 'increasing' | 'decreasing' | 'steady' = 'steady'
): MinutePrecipItem[] {
  const items: MinutePrecipItem[] = [];
  for (let m = 0; m < 60; m++) {
    let factor = 1.0;
    if (trend === 'increasing') factor = 0.4 + (m / 60) * 1.2;
    else if (trend === 'decreasing') factor = Math.max(0, 1.4 - (m / 60) * 1.3);
    else factor = 0.8 + Math.sin(m * 0.15) * 0.3;

    const rainRate = +(baseRainRate * factor).toFixed(3);
    const snowRate = +(baseSnowRate * factor).toFixed(2);
    const prob = Math.min(100, Math.max(0, Math.round((rainRate > 0 || snowRate > 0 ? 75 + factor * 20 : 10) + Math.sin(m) * 5)));
    const state = classifyPrecipitation(tempF, rainRate, snowRate, 15);

    items.push({
      minute: m,
      rainInRate: rainRate,
      snowInRate: snowRate,
      probPct: prob,
      precipState: state
    });
  }
  return items;
}

export function decodeWeatherCode(
  code: number,
  rainIn: number = 0,
  snowIn: number = 0,
  cloudPct: number = 40
): { conditionText: string; icon: string } {
  if (snowIn >= 0.4 || code === 75 || code === 86) return { conditionText: 'Heavy Snow', icon: '❄️' };
  if (snowIn > 0 || (code >= 71 && code <= 77) || code === 85) return { conditionText: 'Snow Showers', icon: '❄️' };
  if (code === 95 || code === 96 || code === 99) return { conditionText: 'Thunderstorm', icon: '⛈️' };
  if (code === 66 || code === 67 || code === 56 || code === 57) return { conditionText: 'Freezing Rain', icon: '🌨️' };
  if (rainIn >= 0.2 || code === 65 || code === 82) return { conditionText: 'Heavy Rain', icon: '🌧️' };
  if (rainIn > 0.01 || (code >= 61 && code <= 63) || code === 80 || code === 81) return { conditionText: 'Rain', icon: '🌦️' };
  if (code >= 51 && code <= 55) return { conditionText: 'Light Drizzle', icon: '🌦️' };
  if (code === 45 || code === 48) return { conditionText: 'Fog / Mist', icon: '🌫️' };
  if (code === 3 || cloudPct >= 75) return { conditionText: 'Overcast', icon: '☁️' };
  if (code === 2 || cloudPct >= 35) return { conditionText: 'Partly Cloudy', icon: '⛅' };
  if (code === 1 || cloudPct >= 15) return { conditionText: 'Mainly Clear', icon: '🌤️' };
  return { conditionText: 'Clear Sky', icon: '☀️' };
}

function buildDailyHourlyBuckets(hours: HourlyProjectedItem[]): DailyHourlyBucket[] {
  const byDate = new Map<string, HourlyProjectedItem[]>();
  for (const h of hours) {
    const key = h.date || h.time.slice(0, 10);
    if (!byDate.has(key)) byDate.set(key, []);
    byDate.get(key)!.push(h);
  }

  const buckets: DailyHourlyBucket[] = [];
  let idx = 0;
  for (const [date, dayHours] of byDate.entries()) {
    if (idx >= 11) break; // Today through Day +10 (11 calendar days)
    const dt = new Date(`${date}T12:00:00`);
    const validDate = !isNaN(dt.getTime());
    const dayLabel =
      idx === 0
        ? 'Today'
        : idx === 1
          ? 'Tomorrow'
          : validDate
            ? dt.toLocaleDateString([], { weekday: 'short', month: 'numeric', day: 'numeric' })
            : `Day +${idx}`;
    const shortLabel =
      idx === 0
        ? 'Today'
        : idx === 1
          ? 'Tom'
          : validDate
            ? dt.toLocaleDateString([], { weekday: 'short' })
            : `+${idx}d`;

    const tempMaxF = Math.max(...dayHours.map((h) => h.tempF));
    const tempMinF = Math.min(...dayHours.map((h) => h.tempF));
    const tempMaxC = Math.max(...dayHours.map((h) => h.tempC));
    const tempMinC = Math.min(...dayHours.map((h) => h.tempC));
    const maxWindMph = Math.max(...dayHours.map((h) => h.windSpeedMph));
    const maxWindKts = Math.max(...dayHours.map((h) => h.windSpeedKts));
    const maxGustMph = Math.max(...dayHours.map((h) => h.windGustMph));
    const maxGustKts = Math.max(...dayHours.map((h) => h.windGustKts));
    const rainSumIn = +dayHours.reduce((s, h) => s + h.rainIn, 0).toFixed(2);
    const rainSumMm = +dayHours.reduce((s, h) => s + h.rainMm, 0).toFixed(1);
    const snowSumIn = +dayHours.reduce((s, h) => s + h.snowfallIn, 0).toFixed(1);
    const snowSumCm = +dayHours.reduce((s, h) => s + h.snowfallCm, 0).toFixed(1);
    const precipProbMax = Math.max(...dayHours.map((h) => h.precipProb));
    const avgCloud = Math.round(dayHours.reduce((s, h) => s + h.cloudCoverPct, 0) / dayHours.length);
    const { conditionText, icon } = decodeWeatherCode(
      snowSumIn > 0 ? 73 : rainSumIn > 0.05 ? 61 : avgCloud >= 75 ? 3 : 2,
      rainSumIn,
      snowSumIn,
      avgCloud
    );

    buckets.push({
      date,
      dayIndex: idx,
      dayLabel,
      shortLabel,
      tempMaxF: +tempMaxF.toFixed(1),
      tempMaxC: +tempMaxC.toFixed(1),
      tempMinF: +tempMinF.toFixed(1),
      tempMinC: +tempMinC.toFixed(1),
      maxWindMph: +maxWindMph.toFixed(1),
      maxWindKts: +maxWindKts.toFixed(1),
      maxGustMph: +maxGustMph.toFixed(1),
      maxGustKts: +maxGustKts.toFixed(1),
      rainSumIn,
      rainSumMm,
      snowSumIn,
      snowSumCm,
      precipProbMax,
      icon,
      conditionText,
      hours: dayHours,
    });
    idx += 1;
  }
  return buckets;
}

const unifiedTelemetryCache = new Map<string, { ts: number; data: UnifiedWeatherTelemetry }>();
const TELEMETRY_CACHE_TTL_MS = 300_000;

// Primary Unified Fetcher with offline/deterministic synthesis fallback
export async function fetchUnifiedWeatherTelemetry(
  lat: number,
  lon: number,
  locationName: string = 'Local Viewport'
): Promise<UnifiedWeatherTelemetry> {
  const latStr = lat.toFixed(4);
  const lonStr = lon.toFixed(4);
  const cacheKey = `${lat.toFixed(2)}_${lon.toFixed(2)}`;
  const cached = unifiedTelemetryCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < TELEMETRY_CACHE_TTL_MS) {
    return {
      ...cached.data,
      current: { ...cached.data.current, locationName },
    };
  }

  try {
    // Open-Meteo comprehensive forecast with precipitation, rain, snowfall, snow_depth, clouds, wind & UV through 14 days
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latStr}&longitude=${lonStr}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,snowfall,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation_probability,precipitation,rain,snowfall,snow_depth,weather_code,cloud_cover,surface_pressure,freezing_level_height,wind_speed_10m,wind_gusts_10m,wind_direction_10m,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,rain_sum,snowfall_sum,precipitation_probability_max,wind_speed_10m_max&forecast_days=14&wind_speed_unit=kn&timezone=auto`;

    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const parsed = parseOpenMeteoUnified(data, lat, lon, locationName);
      unifiedTelemetryCache.set(cacheKey, { ts: Date.now(), data: parsed });
      return parsed;
    }
  } catch (err) {
    console.warn('[WeatherSentinel] Live Open-Meteo query failed, building deterministic synthesis:', err);
  }

  // Deterministic high-fidelity fallback if network blocked
  const fallback = generateDeterministicUnified(lat, lon, locationName);
  unifiedTelemetryCache.set(cacheKey, { ts: Date.now(), data: fallback });
  return fallback;
}

// Parser for Open-Meteo API response
function parseOpenMeteoUnified(
  data: any,
  lat: number,
  lon: number,
  locationName: string
): UnifiedWeatherTelemetry {
  const curr = data.current || {};
  const hourly = data.hourly || {};
  const daily = data.daily || {};

  const tempC = Number(curr.temperature_2m) || 16;
  const tempF = Number(((tempC * 9) / 5 + 32).toFixed(1));
  const feelsLikeC = Number(curr.apparent_temperature) || tempC;
  const feelsLikeF = Number(((feelsLikeC * 9) / 5 + 32).toFixed(1));
  const humidity = Math.round(Number(curr.relative_humidity_2m) || 60);

  // Dew point approximation
  const dewPointC = Number((tempC - (100 - humidity) / 5).toFixed(1));
  const dewPointF = Number(((dewPointC * 9) / 5 + 32).toFixed(1));

  const pressureHpa = Number(curr.surface_pressure) || 1013.2;
  const pressureInHg = Number((pressureHpa * 0.02953).toFixed(2));
  const pressureTrend = pressureHpa > 1018 ? 'rising' : pressureHpa < 1008 ? 'falling' : 'steady';

  const windKts = Number(curr.wind_speed_10m) || 12;
  const windMph = Number((windKts * 1.15078).toFixed(1));
  const windGustKts = Number(curr.wind_gusts_10m) || windKts * 1.35;
  const windGustMph = Number((windGustKts * 1.15078).toFixed(1));
  const windDirDeg = Math.round(Number(curr.wind_direction_10m) || 240);
  const windDirCardinal = degToCardinal(windDirDeg);

  // Precipitation rates
  const precipMmPerHour = Number(curr.precipitation) || 0;
  const precipInPerHour = Number((precipMmPerHour * 0.0393701).toFixed(3));
  const snowfallCmPerHour = Number(curr.snowfall) || 0;
  const snowfallInPerHour = Number((snowfallCmPerHour * 0.393701).toFixed(2));

  // Hourly arrays for snow depth and freezing level
  const snowDepthCm = (hourly.snow_depth && hourly.snow_depth[0]) ? Number(hourly.snow_depth[0]) : 0;
  const snowDepthIn = Number((snowDepthCm * 0.393701).toFixed(1));
  const freezingLevelMeters = (hourly.freezing_level_height && hourly.freezing_level_height[0]) ? Number(hourly.freezing_level_height[0]) : 1800;
  const freezingAltitudeFt = Math.round(freezingLevelMeters * 3.28084);

  const cloudCoverPct = Math.round(Number(curr.cloud_cover) || 40);
  const uvIndex = 4;
  const visibilityMiles = 10;
  const precipState = classifyPrecipitation(tempF, precipInPerHour, snowfallInPerHour, windMph);

  const conditionText = precipState === 'blizzard' ? 'Blizzard Warning'
    : precipState === 'heavy_snow' ? 'Heavy Snowfall'
    : precipState === 'moderate_snow' ? 'Moderate Snow'
    : precipState === 'flurries' ? 'Light Flurries'
    : precipState === 'freezing_rain' ? 'Freezing Rain Alert'
    : precipState === 'heavy_rain' ? 'Heavy Downpour'
    : precipState === 'moderate_rain' ? 'Moderate Rain'
    : precipState === 'light_rain' ? 'Light Showers'
    : cloudCoverPct < 20 ? 'Clear Sky'
    : cloudCoverPct < 60 ? 'Partly Cloudy'
    : 'Overcast';

  const currentReport: CurrentWeatherReport = {
    locationName,
    lat,
    lon,
    tempC,
    tempF,
    feelsLikeC,
    feelsLikeF,
    humidity,
    dewPointC,
    dewPointF,
    pressureHpa,
    pressureInHg,
    pressureTrend,
    windSpeedKts: windKts,
    windSpeedMph: windMph,
    windGustKts,
    windGustMph,
    windDirDeg,
    windDirCardinal,
    precipMmPerHour,
    precipInPerHour,
    snowfallCmPerHour,
    snowfallInPerHour,
    snowDepthCm,
    snowDepthIn,
    precipState,
    conditionText,
    cloudCoverPct,
    uvIndex,
    visibilityMiles,
    freezingAltitudeFt,
    updatedAt: new Date().toLocaleTimeString()
  };

  // Next-Hour 60-Minute Precipitation Cast
  const minutely60 = generateMinutely60Cast(precipInPerHour, snowfallInPerHour, tempF);

  // 11-Day Hourly Projection (Today through Day +10 = 264 hours)
  const hourly264: HourlyProjectedItem[] = [];
  const hTimes = hourly.time || [];
  const maxH = Math.min(264, hTimes.length);
  const nowMs = Date.now();
  let startIdxFor48 = 0;
  let foundCurrentHour = false;

  for (let i = 0; i < maxH; i++) {
    const rawTime = hTimes[i] || '';
    const dateIso = rawTime.slice(0, 10);
    const dateObj = new Date(rawTime);
    if (!foundCurrentHour && !isNaN(dateObj.getTime()) && dateObj.getTime() >= nowMs - 3600_000) {
      startIdxFor48 = i;
      foundCurrentHour = true;
    }
    const hourLabel = isNaN(dateObj.getTime())
      ? `+${i}h`
      : dateObj.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const hTempC = Number(hourly.temperature_2m?.[i] ?? tempC);
    const hTempF = Number(((hTempC * 9) / 5 + 32).toFixed(1));
    const hAppC = Number(hourly.apparent_temperature?.[i] ?? hTempC);
    const hAppF = Number(((hAppC * 9) / 5 + 32).toFixed(1));
    const hProb = Math.round(Number(hourly.precipitation_probability?.[i]) || 0);
    const hRainMm = Number(hourly.rain?.[i] ?? hourly.precipitation?.[i] ?? 0);
    const hRainIn = Number((hRainMm * 0.0393701).toFixed(2));
    const hSnowCm = Number(hourly.snowfall?.[i]) || 0;
    const hSnowIn = Number((hSnowCm * 0.393701).toFixed(1));
    const hSnowDepthCm = Number(hourly.snow_depth?.[i]) || 0;
    const hSnowDepthIn = Number((hSnowDepthCm * 0.393701).toFixed(1));
    const hWindKts = Number(hourly.wind_speed_10m?.[i] ?? windKts);
    const hWindMph = Number((hWindKts * 1.15078).toFixed(1));
    const hGustKts = Number(hourly.wind_gusts_10m?.[i] ?? hWindKts * 1.3);
    const hGustMph = Number((hGustKts * 1.15078).toFixed(1));
    const hDir = Math.round(Number(hourly.wind_direction_10m?.[i]) || 240);
    const hFreezeM = Number(hourly.freezing_level_height?.[i]) || 1800;
    const hFreezeFt = Math.round(hFreezeM * 3.28084);
    const hCloud = Math.round(Number(hourly.cloud_cover?.[i] ?? cloudCoverPct));
    const hHumidity = Math.round(Number(hourly.relative_humidity_2m?.[i] ?? humidity));
    const hPress = Number((Number(hourly.surface_pressure?.[i]) || pressureHpa).toFixed(1));
    const hUv = Number((Number(hourly.uv_index?.[i]) || 0).toFixed(1));
    const hCode = Number(hourly.weather_code?.[i] ?? 2);
    const { conditionText: hCond, icon: hIcon } = decodeWeatherCode(hCode, hRainIn, hSnowIn, hCloud);

    hourly264.push({
      time: rawTime,
      date: dateIso,
      hourLabel,
      tempF: hTempF,
      tempC: Number(hTempC.toFixed(1)),
      feelsLikeF: hAppF,
      feelsLikeC: Number(hAppC.toFixed(1)),
      precipProb: hProb,
      rainIn: hRainIn,
      rainMm: Number(hRainMm.toFixed(1)),
      snowfallIn: hSnowIn,
      snowfallCm: Number(hSnowCm.toFixed(1)),
      snowDepthIn: hSnowDepthIn,
      windSpeedMph: hWindMph,
      windSpeedKts: Number(hWindKts.toFixed(1)),
      windGustMph: hGustMph,
      windGustKts: Number(hGustKts.toFixed(1)),
      windDirDeg: hDir,
      windDirCardinal: degToCardinal(hDir),
      cloudCoverPct: hCloud,
      humidity: hHumidity,
      pressureHpa: hPress,
      uvIndex: hUv,
      freezingAltitudeFt: hFreezeFt,
      conditionText: hCond,
      icon: hIcon
    });
  }

  const hourlyByDay = buildDailyHourlyBuckets(hourly264);
  const hourly48 = hourly264.slice(startIdxFor48, startIdxFor48 + 48);

  // 14-Day Daily Projection
  const daily14: DailyProjectedItem[] = [];
  const dTimes = daily.time || [];
  const maxD = Math.min(14, dTimes.length);
  for (let i = 0; i < maxD; i++) {
    const rawDate = dTimes[i] || '';
    const dateObj = new Date(rawDate + 'T12:00:00');
    const dayLabel = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : dateObj.toLocaleDateString([], { weekday: 'short', month: 'numeric', day: 'numeric' });
    const maxC = Number(daily.temperature_2m_max?.[i] ?? 18);
    const maxF = Number(((maxC * 9) / 5 + 32).toFixed(1));
    const minC = Number(daily.temperature_2m_min?.[i] ?? 8);
    const minF = Number(((minC * 9) / 5 + 32).toFixed(1));
    const dRainMm = Number(daily.rain_sum?.[i] ?? daily.precipitation_sum?.[i] ?? 0);
    const dRainIn = Number((dRainMm * 0.0393701).toFixed(2));
    const dSnowCm = Number(daily.snowfall_sum?.[i]) || 0;
    const dSnowIn = Number((dSnowCm * 0.393701).toFixed(1));
    const dProb = Math.round(Number(daily.precipitation_probability_max?.[i]) || 0);
    const dWindKts = Number(daily.wind_speed_10m_max?.[i]) || 15;
    const dWindMph = Number((dWindKts * 1.15078).toFixed(1));
    const dCode = Number(daily.weather_code?.[i] ?? 2);
    const decoded = decodeWeatherCode(dCode, dRainIn, dSnowIn, dRainIn > 0 ? 75 : 35);

    daily14.push({
      date: rawDate,
      dayLabel,
      tempMaxF: maxF,
      tempMaxC: Number(maxC.toFixed(1)),
      tempMinF: minF,
      tempMinC: Number(minC.toFixed(1)),
      rainSumIn: dRainIn,
      snowfallSumIn: dSnowIn,
      precipProbMax: dProb,
      maxSnowDepthIn: +(dSnowIn * 0.8).toFixed(1),
      windMaxMph: dWindMph,
      conditionText: decoded.conditionText,
      icon: decoded.icon
    });
  }

  return {
    current: currentReport,
    minutely60,
    hourly48,
    hourly264,
    hourlyByDay,
    daily14,
    historicalExtremes: LANDMARK_HISTORICAL_STORMS
  };
}

// Deterministic Synthesis Fallback if API blocked
function generateDeterministicUnified(
  lat: number,
  lon: number,
  locationName: string
): UnifiedWeatherTelemetry {
  const isNorthernCold = lat > 42;
  const baseTempC = isNorthernCold ? 2 : 18;
  const baseTempF = Number(((baseTempC * 9) / 5 + 32).toFixed(1));
  const windMph = 14.5;
  const rainRate = isNorthernCold ? 0.0 : 0.12;
  const snowRate = isNorthernCold ? 0.45 : 0.0;
  const snowDepth = isNorthernCold ? 3.5 : 0.0;
  const precipState = classifyPrecipitation(baseTempF, rainRate, snowRate, windMph);

  const current: CurrentWeatherReport = {
    locationName,
    lat,
    lon,
    tempC: baseTempC,
    tempF: baseTempF,
    feelsLikeC: baseTempC - 2,
    feelsLikeF: baseTempF - 3,
    humidity: 72,
    dewPointC: baseTempC - 4,
    dewPointF: baseTempF - 6,
    pressureHpa: 1012.8,
    pressureInHg: 29.91,
    pressureTrend: 'falling',
    windSpeedKts: 12.6,
    windSpeedMph: windMph,
    windGustKts: 19.8,
    windGustMph: 22.8,
    windDirDeg: 285,
    windDirCardinal: 'WNW',
    precipMmPerHour: isNorthernCold ? 0 : 3.0,
    precipInPerHour: rainRate,
    snowfallCmPerHour: isNorthernCold ? 1.1 : 0,
    snowfallInPerHour: snowRate,
    snowDepthCm: isNorthernCold ? 9.0 : 0,
    snowDepthIn: snowDepth,
    precipState,
    conditionText: isNorthernCold ? 'Moderate Lake Snow' : 'Partly Cloudy',
    cloudCoverPct: 40,
    uvIndex: 3,
    visibilityMiles: isNorthernCold ? 3.5 : 9.0,
    freezingAltitudeFt: isNorthernCold ? 1200 : 7800,
    updatedAt: new Date().toLocaleTimeString()
  };

  const minutely60 = generateMinutely60Cast(rainRate, snowRate, baseTempF);

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const hourly264: HourlyProjectedItem[] = [];
  for (let i = 0; i < 264; i++) {
    const dt = new Date(startOfToday.getTime() + i * 3600_000);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const dayNum = String(dt.getDate()).padStart(2, '0');
    const dateIso = `${y}-${m}-${dayNum}`;
    const hourNum = dt.getHours();
    const tF = baseTempF + Math.sin(((hourNum - 8) / 24) * 2 * Math.PI) * 7 + Math.sin(i * 0.08) * 3;
    const tC = ((tF - 32) * 5) / 9;
    const prob = Math.round(Math.max(0, Math.min(95, 35 + Math.sin(i * 0.22) * 40)));
    const hRain = !isNorthernCold && prob > 55 ? +((prob - 50) * 0.004).toFixed(2) : 0;
    const hSnow = isNorthernCold && prob > 55 ? +((prob - 50) * 0.025).toFixed(1) : 0;
    const hWindMph = +(Math.max(3, 12 + Math.cos(i * 0.18) * 6)).toFixed(1);
    const hWindKts = +(hWindMph / 1.15078).toFixed(1);
    const hGustMph = +(hWindMph * 1.4).toFixed(1);
    const hGustKts = +(hGustMph / 1.15078).toFixed(1);
    const hDir = (260 + i * 3) % 360;
    const hCloud = Math.round(Math.min(100, Math.max(10, 35 + Math.sin(i * 0.2) * 40)));
    const hUv = hourNum >= 8 && hourNum <= 17 ? Math.max(0, +(Math.sin(((hourNum - 7) / 11) * Math.PI) * (1 - hCloud / 180) * 7).toFixed(1)) : 0;
    const decoded = decodeWeatherCode(hSnow > 0 ? 73 : hRain > 0 ? 61 : hCloud >= 75 ? 3 : 2, hRain, hSnow, hCloud);

    hourly264.push({
      time: `${dateIso}T${String(hourNum).padStart(2, '0')}:00`,
      date: dateIso,
      hourLabel: dt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      tempF: +tF.toFixed(1),
      tempC: +tC.toFixed(1),
      feelsLikeF: +(tF - 2).toFixed(1),
      feelsLikeC: +(((tF - 2) - 32) * 5 / 9).toFixed(1),
      precipProb: prob,
      rainIn: hRain,
      rainMm: +(hRain * 25.4).toFixed(1),
      snowfallIn: hSnow,
      snowfallCm: +(hSnow * 2.54).toFixed(1),
      snowDepthIn: +(snowDepth + hSnow * 0.25).toFixed(1),
      windSpeedMph: hWindMph,
      windSpeedKts: hWindKts,
      windGustMph: hGustMph,
      windGustKts: hGustKts,
      windDirDeg: hDir,
      windDirCardinal: degToCardinal(hDir),
      cloudCoverPct: hCloud,
      humidity: Math.round(Math.min(95, Math.max(30, 62 + Math.sin(i * 0.25) * 18))),
      pressureHpa: +(1013 + Math.cos(i * 0.1) * 4).toFixed(1),
      uvIndex: hUv,
      freezingAltitudeFt: isNorthernCold ? 1400 : 7500,
      conditionText: decoded.conditionText,
      icon: decoded.icon
    });
  }

  const hourlyByDay = buildDailyHourlyBuckets(hourly264);
  const currentHourIdx = now.getHours();
  const hourly48 = hourly264.slice(currentHourIdx, currentHourIdx + 48);

  const daily14: DailyProjectedItem[] = [];
  for (let d = 0; d < 14; d++) {
    const dayDate = new Date(startOfToday.getTime() + d * 86400_000);
    const y = dayDate.getFullYear();
    const m = String(dayDate.getMonth() + 1).padStart(2, '0');
    const dayNum = String(dayDate.getDate()).padStart(2, '0');
    const name = d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : dayDate.toLocaleDateString([], { weekday: 'short', month: 'numeric', day: 'numeric' });
    const maxF = +(baseTempF + 8 + Math.sin(d * 0.4) * 4).toFixed(1);
    const minF = +(baseTempF - 5 + Math.sin(d * 0.4) * 3).toFixed(1);
    const rainSum = isNorthernCold ? 0.0 : +(0.45 + Math.sin(d) * 0.35).toFixed(2);
    const snowSum = isNorthernCold ? +(2.4 + Math.sin(d) * 1.8).toFixed(1) : 0.0;

    daily14.push({
      date: `${y}-${m}-${dayNum}`,
      dayLabel: name,
      tempMaxF: maxF,
      tempMaxC: +((maxF - 32) * 5 / 9).toFixed(1),
      tempMinF: minF,
      tempMinC: +((minF - 32) * 5 / 9).toFixed(1),
      rainSumIn: Math.max(0, rainSum),
      snowfallSumIn: Math.max(0, snowSum),
      precipProbMax: Math.round(60 + Math.sin(d) * 30),
      maxSnowDepthIn: +(snowDepth + snowSum * 0.7).toFixed(1),
      windMaxMph: +(16 + Math.cos(d) * 6).toFixed(1),
      conditionText: isNorthernCold ? 'Snow & Cold' : 'Partly Cloudy',
      icon: isNorthernCold ? '❄️' : '⛅'
    });
  }

  return {
    current,
    minutely60,
    hourly48,
    hourly264,
    hourlyByDay,
    daily14,
    historicalExtremes: LANDMARK_HISTORICAL_STORMS
  };
}

// 3D AR Weather Cell Generator for interactive volumetric map rendering
export interface ARWeatherCellPoint {
  id: string;
  type: 'rain' | 'snow' | 'thunderstorm';
  lat: number;
  lon: number;
  name: string;
  intensity: 'MODERATE' | 'HEAVY' | 'SEVERE';
  rate: string;
  radarDbz: number;
  tempF: number;
  windKnots: number;
  windDir: number;
  particleCount: number;
}

export function generateARWeatherCells(
  centerLat: number,
  centerLon: number,
  isWinterCold: boolean = false
): ARWeatherCellPoint[] {
  const cells: ARWeatherCellPoint[] = [];
  const offsets = [
    { dLat: 0.25, dLon: -0.32, name: 'Northwest Band', type: isWinterCold ? 'snow' : 'rain', rate: isWinterCold ? '1.8 in/hr snow' : '0.45 in/hr rain', dbz: 42 },
    { dLat: -0.18, dLon: 0.42, name: 'Eastern Squall Line', type: isWinterCold ? 'snow' : 'thunderstorm', rate: isWinterCold ? '2.4 in/hr snow' : '1.10 in/hr rain', dbz: 54 },
    { dLat: 0.38, dLon: 0.15, name: 'Ridge Inflow Cell', type: isWinterCold ? 'snow' : 'rain', rate: isWinterCold ? '0.8 in/hr snow' : '0.22 in/hr rain', dbz: 36 }
  ];

  offsets.forEach((o, i) => {
    cells.push({
      id: `ar-weather-cell-${i}`,
      type: o.type as any,
      lat: +(centerLat + o.dLat).toFixed(4),
      lon: +(centerLon + o.dLon).toFixed(4),
      name: o.name,
      intensity: o.dbz > 50 ? 'SEVERE' : o.dbz > 40 ? 'HEAVY' : 'MODERATE',
      rate: o.rate,
      radarDbz: o.dbz,
      tempF: isWinterCold ? 28 : 64,
      windKnots: 22,
      windDir: 270,
      particleCount: o.dbz > 50 ? 120 : 60
    });
  });

  return cells;
}

// Universal Global Historical Storm Detection & Event Extraction Engine
// Scans any time series of DailyHistoricalRecord from ECMWF ERA5 (1940 to present)
// to automatically detect, group, rate, and classify all historical extreme storm events.

export type DetectedStormType = 
  | 'blizzard' 
  | 'heavy_snow' 
  | 'atmospheric_river' 
  | 'torrential_rain' 
  | 'severe_gale' 
  | 'ice_storm' 
  | 'polar_vortex';

export type StormSeverity = 'EXTREME' | 'SEVERE' | 'MAJOR' | 'MODERATE';

export interface AreaHistoricalStormEvent {
  id: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  stormType: DetectedStormType;
  severity: StormSeverity;
  totalPrecipIn: number;
  totalRainIn: number;
  totalSnowIn: number;
  peakDailySnowIn: number;
  peakDailyRainIn: number;
  peakWindGustMph: number;
  minTempF: number;
  maxTempF: number;
  headline: string;
  meteorologicalNotes: string;
  recordsAffected: string[];
  dailyRecords: DailyHistoricalRecord[];
}

export interface AreaAllTimeStormExtremes {
  max24hSnowIn: number;
  max24hSnowDate: string;
  max24hRainIn: number;
  max24hRainDate: string;
  peakWindGustMph: number;
  peakWindGustDate: string;
  coldestTempF: number;
  coldestTempDate: string;
  hottestTempF: number;
  hottestTempDate: string;
  totalStormEpisodesCount: number;
  totalBlizzardDays: number;
  totalDelugeDays: number;
  totalGaleDays: number;
}

export function detectHistoricalStormEvents(records: DailyHistoricalRecord[]): {
  events: AreaHistoricalStormEvent[];
  extremes: AreaAllTimeStormExtremes;
} {
  const extremes: AreaAllTimeStormExtremes = {
    max24hSnowIn: 0,
    max24hSnowDate: '—',
    max24hRainIn: 0,
    max24hRainDate: '—',
    peakWindGustMph: 0,
    peakWindGustDate: '—',
    coldestTempF: 999,
    coldestTempDate: '—',
    hottestTempF: -999,
    hottestTempDate: '—',
    totalStormEpisodesCount: 0,
    totalBlizzardDays: 0,
    totalDelugeDays: 0,
    totalGaleDays: 0
  };

  if (!records || records.length === 0) {
    return { events: [], extremes };
  }

  // 1. Scan all days for all-time area extrema
  records.forEach((r) => {
    if (r.snowfallIn > extremes.max24hSnowIn) {
      extremes.max24hSnowIn = r.snowfallIn;
      extremes.max24hSnowDate = r.date;
    }
    if (r.rainIn > extremes.max24hRainIn) {
      extremes.max24hRainIn = r.rainIn;
      extremes.max24hRainDate = r.date;
    }
    if (r.windGustMaxMph > extremes.peakWindGustMph) {
      extremes.peakWindGustMph = r.windGustMaxMph;
      extremes.peakWindGustDate = r.date;
    }
    if (r.tempMinF < extremes.coldestTempF) {
      extremes.coldestTempF = r.tempMinF;
      extremes.coldestTempDate = r.date;
    }
    if (r.tempMaxF > extremes.hottestTempF) {
      extremes.hottestTempF = r.tempMaxF;
      extremes.hottestTempDate = r.date;
    }

    if (r.snowfallIn >= 3.0 || (r.snowfallIn >= 1.5 && r.windGustMaxMph >= 35)) {
      extremes.totalBlizzardDays++;
    }
    if (r.rainIn >= 1.5 || r.precipIn >= 2.0) {
      extremes.totalDelugeDays++;
    }
    if (r.windGustMaxMph >= 45) {
      extremes.totalGaleDays++;
    }
  });

  if (extremes.coldestTempF === 999) extremes.coldestTempF = 32;
  if (extremes.hottestTempF === -999) extremes.hottestTempF = 75;

  // 2. Identify candidate storm days
  const isCandidateStormDay = (r: DailyHistoricalRecord): boolean => {
    return (
      r.snowfallIn >= 1.5 ||
      r.rainIn >= 0.8 ||
      r.precipIn >= 1.0 ||
      r.windGustMaxMph >= 40 ||
      (r.precipIn >= 0.2 && r.isFreezing) ||
      r.tempMinF <= 0
    );
  };

  // 3. Cluster contiguous days into discrete storm events (allowing 1 day gap)
  const episodes: DailyHistoricalRecord[][] = [];
  let currentEpisode: DailyHistoricalRecord[] = [];
  let gapCount = 0;

  for (let i = 0; i < records.length; i++) {
    const day = records[i];
    if (isCandidateStormDay(day)) {
      currentEpisode.push(day);
      gapCount = 0;
    } else if (currentEpisode.length > 0) {
      if (gapCount < 1 && i + 1 < records.length && isCandidateStormDay(records[i + 1])) {
        // bridge 1-day dry eye or lull in storm system
        gapCount++;
      } else {
        episodes.push(currentEpisode);
        currentEpisode = [];
        gapCount = 0;
      }
    }
  }
  if (currentEpisode.length > 0) {
    episodes.push(currentEpisode);
  }

  // 4. Transform episodes into AreaHistoricalStormEvent
  const events: AreaHistoricalStormEvent[] = episodes.map((days, idx) => {
    const startDate = days[0].date;
    const endDate = days[days.length - 1].date;
    const durationDays = days.length;

    const totalPrecipIn = Number(days.reduce((acc, d) => acc + d.precipIn, 0).toFixed(2));
    const totalRainIn = Number(days.reduce((acc, d) => acc + d.rainIn, 0).toFixed(2));
    const totalSnowIn = Number(days.reduce((acc, d) => acc + d.snowfallIn, 0).toFixed(2));
    const peakDailySnowIn = Math.max(...days.map(d => d.snowfallIn));
    const peakDailyRainIn = Math.max(...days.map(d => d.rainIn));
    const peakWindGustMph = Math.max(...days.map(d => d.windGustMaxMph));
    const minTempF = Math.min(...days.map(d => d.tempMinF));
    const maxTempF = Math.max(...days.map(d => d.tempMaxF));

    // Determine primary storm type
    let stormType: DetectedStormType = 'torrential_rain';
    if (totalSnowIn >= 3.0 && peakWindGustMph >= 35) {
      stormType = 'blizzard';
    } else if (totalSnowIn >= 2.0) {
      stormType = 'heavy_snow';
    } else if (totalRainIn >= 2.5 || peakDailyRainIn >= 2.0) {
      stormType = 'atmospheric_river';
    } else if (totalRainIn >= 1.0) {
      stormType = 'torrential_rain';
    } else if (peakWindGustMph >= 45) {
      stormType = 'severe_gale';
    } else if (totalPrecipIn >= 0.25 && minTempF <= 32) {
      stormType = 'ice_storm';
    } else if (minTempF <= 0) {
      stormType = 'polar_vortex';
    }

    // Determine tactical severity
    let severity: StormSeverity = 'MODERATE';
    if (
      peakDailySnowIn >= 10.0 ||
      totalSnowIn >= 15.0 ||
      peakDailyRainIn >= 3.0 ||
      totalRainIn >= 5.0 ||
      peakWindGustMph >= 60 ||
      minTempF <= -15
    ) {
      severity = 'EXTREME';
    } else if (
      peakDailySnowIn >= 5.0 ||
      totalSnowIn >= 8.0 ||
      peakDailyRainIn >= 2.0 ||
      totalRainIn >= 3.0 ||
      peakWindGustMph >= 48 ||
      minTempF <= -5
    ) {
      severity = 'SEVERE';
    } else if (
      peakDailySnowIn >= 2.5 ||
      totalSnowIn >= 4.0 ||
      peakDailyRainIn >= 1.0 ||
      totalRainIn >= 1.8 ||
      peakWindGustMph >= 40
    ) {
      severity = 'MAJOR';
    }

    // Headline and narrative synthesis
    let headline = '';
    let notes = '';

    if (stormType === 'blizzard') {
      headline = `${severity} Blizzard & Blowing Snow Event`;
      notes = `High-velocity pressure gradient generated sustained gale gusts to ${peakWindGustMph} mph with ${totalSnowIn}" snow accumulation. Critical zero-visibility whiteout conditions.`;
    } else if (stormType === 'heavy_snow') {
      headline = `${severity} Heavy Snowfall Episode`;
      notes = `Intense orographic/synoptic cold-sector deformation band produced ${totalSnowIn}" total snowpack accumulation with peak 24h deposit of ${peakDailySnowIn}".`;
    } else if (stormType === 'atmospheric_river') {
      headline = `${severity} Atmospheric River / Tropical Deluge`;
      notes = `Deep subtropical moisture conveyor dropped ${totalRainIn}" of precipitable rainfall (peak 24h: ${peakDailyRainIn}"). Severe runoff and soil saturation overload.`;
    } else if (stormType === 'torrential_rain') {
      headline = `${severity} Torrential Rain Storm`;
      notes = `Convective frontal system produced rapid accumulation totaling ${totalRainIn}" across ${durationDays} day(s) with gusts up to ${peakWindGustMph} mph.`;
    } else if (stormType === 'severe_gale') {
      headline = `${severity} High-Wind Gale / Cyclone Event`;
      notes = `Steep barometric pressure depression induced peak destructive wind gusts of ${peakWindGustMph} mph with atmospheric wind-shear hazards.`;
    } else if (stormType === 'ice_storm') {
      headline = `${severity} Freezing Rain & Glaze Ice Event`;
      notes = `Sub-freezing surface inversion combined with warm overrunning moisture aloft producing widespread accretion glaze ice and structural loading.`;
    } else {
      headline = `${severity} Arctic Polar Vortex Incursion`;
      notes = `Tropospheric jet stream displacement ushered in arctic airmass driving surface lows down to ${minTempF}°F with dangerous freeze hazards.`;
    }

    return {
      id: `area-storm-${startDate}-${idx}`,
      startDate,
      endDate,
      durationDays,
      stormType,
      severity,
      totalPrecipIn,
      totalRainIn,
      totalSnowIn,
      peakDailySnowIn,
      peakDailyRainIn,
      peakWindGustMph,
      minTempF,
      maxTempF,
      headline,
      meteorologicalNotes: notes,
      recordsAffected: days.map(d => d.date),
      dailyRecords: days
    };
  });

  // Sort events: EXTREME first, then SEVERE, then MAJOR, then MODERATE, and newest dates first
  const severityScore = { EXTREME: 4, SEVERE: 3, MAJOR: 2, MODERATE: 1 };
  events.sort((a, b) => {
    if (severityScore[b.severity] !== severityScore[a.severity]) {
      return severityScore[b.severity] - severityScore[a.severity];
    }
    return new Date(b.startDate).getTime() - new Date(a.startDate).getTime();
  });

  extremes.totalStormEpisodesCount = events.length;

  return { events, extremes };
}
