const { dispatchToServerChannels } = require('../alert-dispatch');
const fs = require('node:fs');
const path = require('node:path');

let _cachedWeatherModRecords = null;
function loadWeatherModRecordsSafe() {
  if (_cachedWeatherModRecords) return _cachedWeatherModRecords;
  const candidates = [
    path.resolve(__dirname, '../data/noaa-weather-modification.json'),
    path.resolve(process.cwd(), 'netlify/functions/data/noaa-weather-modification.json'),
    path.resolve(process.cwd(), 'sphinx/sphinx-dashboard/public/data/noaa-weather-modification.json'),
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
        _cachedWeatherModRecords = Array.isArray(parsed?.records) ? parsed.records : [];
        return _cachedWeatherModRecords;
      }
    } catch {}
  }
  _cachedWeatherModRecords = [];
  return _cachedWeatherModRecords;
}

const SEVERITY_RANK = { low: 1, medium: 2, high: 3, critical: 4 };

const FITZPATRICK_BASE_MINUTES = {
  I: 8,
  II: 12,
  III: 18,
  IV: 25,
  V: 38,
  VI: 55,
};

const SERVER_CHANNEL_KEYS = [
  'email',
  'sms',
  'web_push',
  'ntfy',
  'pushover',
  'telegram',
  'discord',
  'slack',
  'webhook',
];

function describeWmoWeatherCodeServer(code) {
  const c = Number(code);
  if (c === 0) return { label: 'Clear skies', isPrecip: false, isSnow: false, isStorm: false };
  if (c === 1) return { label: 'Mainly clear', isPrecip: false, isSnow: false, isStorm: false };
  if (c === 2) return { label: 'Partly cloudy', isPrecip: false, isSnow: false, isStorm: false };
  if (c === 3) return { label: 'Overcast', isPrecip: false, isSnow: false, isStorm: false };
  if (c === 45 || c === 48) return { label: 'Foggy', isPrecip: false, isSnow: false, isStorm: false };
  if (c >= 51 && c <= 57) return { label: 'Drizzle', isPrecip: true, isSnow: false, isStorm: false };
  if (c >= 61 && c <= 67) return { label: 'Rain', isPrecip: true, isSnow: false, isStorm: false };
  if (c >= 71 && c <= 77) return { label: 'Snow', isPrecip: true, isSnow: true, isStorm: false };
  if (c >= 80 && c <= 82) return { label: 'Rain showers', isPrecip: true, isSnow: false, isStorm: false };
  if (c === 85 || c === 86) return { label: 'Snow showers', isPrecip: true, isSnow: true, isStorm: false };
  if (c >= 95) return { label: 'Thunderstorm', isPrecip: true, isSnow: false, isStorm: true };
  return { label: 'Variable conditions', isPrecip: false, isSnow: false, isStorm: false };
}

function formatTempServer(tempC, unit = 'F') {
  if (!Number.isFinite(tempC)) return '--';
  return unit === 'C' ? `${Math.round(tempC)}°C` : `${Math.round((tempC * 9) / 5 + 32)}°F`;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function getLocalDateIsoForTimezone(timezone = 'UTC', date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone || 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {}
  return date.toISOString().slice(0, 10);
}

function pruneMonitorState(monitorState = {}, timezone = 'UTC', now = Date.now()) {
  const prevCooldown = monitorState?.cooldownMap && typeof monitorState.cooldownMap === 'object' ? monitorState.cooldownMap : {};
  const nextCooldown = {};
  for (const [k, ts] of Object.entries(prevCooldown)) {
    const n = Number(ts);
    if (Number.isFinite(n) && now - n <= 24 * 60 * 60 * 1000) {
      nextCooldown[k] = n;
    }
  }

  const todayIso = getLocalDateIsoForTimezone(timezone, new Date(now));
  const prevSun = monitorState?.sunMilestonesSent && typeof monitorState.sunMilestonesSent === 'object' ? monitorState.sunMilestonesSent : {};
  const nextSun = {};
  for (const [k, ts] of Object.entries(prevSun)) {
    if (k.startsWith(todayIso)) {
      nextSun[k] = ts;
    }
  }

  const recent = Array.isArray(monitorState?.recentBackgroundAlerts)
    ? monitorState.recentBackgroundAlerts.slice(0, 50)
    : [];

  const prevBaselines =
    monitorState?.gaugeBaselines && typeof monitorState.gaugeBaselines === 'object'
      ? monitorState.gaugeBaselines
      : {};
  const nextBaselines = {};
  for (const [k, v] of Object.entries(prevBaselines).slice(0, 40)) {
    if (v && typeof v === 'object') nextBaselines[k] = v;
  }

  const seenWeatherModIds = Array.isArray(monitorState?.seenWeatherModIds)
    ? monitorState.seenWeatherModIds.filter((x) => typeof x === 'string' && x).slice(-200)
    : [];

  const lastTapWaterCheckedAt =
    Number.isFinite(Number(monitorState?.lastTapWaterCheckedAt)) && Number(monitorState.lastTapWaterCheckedAt) > 0
      ? Number(monitorState.lastTapWaterCheckedAt)
      : null;

  return {
    cooldownMap: nextCooldown,
    sunMilestonesSent: nextSun,
    gaugeBaselines: nextBaselines,
    seenWeatherModIds,
    lastTapWaterCheckedAt,
    lastEvaluatedAt: monitorState?.lastEvaluatedAt || null,
    lastSummary: monitorState?.lastSummary || null,
    recentBackgroundAlerts: recent,
  };
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

function getLocalTimeParts(timezone = 'UTC', date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone || 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const map = {};
    for (const p of parts) {
      if (p.type !== 'literal') map[p.type] = Number(p.value);
    }
    const hour = map.hour === 24 ? 0 : Number(map.hour || 0);
    return {
      year: Number(map.year || date.getUTCFullYear()),
      month: Number(map.month || date.getUTCMonth() + 1),
      day: Number(map.day || date.getUTCDate()),
      hour,
      minute: Number(map.minute || 0),
    };
  } catch {
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
      hour: date.getUTCHours(),
      minute: date.getUTCMinutes(),
    };
  }
}

function isQuietHoursActive(quietHours, timezone = 'UTC', now = new Date()) {
  if (!quietHours?.enabled) return false;
  const { hour } = getLocalTimeParts(timezone, now);
  const start = Number(quietHours.startHour ?? 22);
  const end = Number(quietHours.endHour ?? 7);
  if (start === end) return false;
  if (start < end) return hour >= start && hour < end;
  return hour >= start || hour < end;
}

function calculateSolarPosition(latitude, longitude, date = new Date(), cloudCoverPct = 0) {
  const rad = Math.PI / 180;
  const deg = 180 / Math.PI;
  const startOfYear = new Date(Date.UTC(date.getUTCFullYear(), 0, 0));
  const dayOfYear = Math.floor((date.getTime() - startOfYear.getTime()) / 86_400_000);

  const declination = 23.45 * Math.sin(rad * ((360 / 365) * (284 + dayOfYear)));
  const B = (360 / 365) * (dayOfYear - 81) * rad;
  const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);

  const utcHours =
    date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const solarTimeHours = (utcHours + longitude / 15 + eot / 60 + 24) % 24;
  const hourAngle = (solarTimeHours - 12) * 15;

  const cosZenith = clamp(
    Math.sin(latitude * rad) * Math.sin(declination * rad) +
      Math.cos(latitude * rad) * Math.cos(declination * rad) * Math.cos(hourAngle * rad),
    -1,
    1
  );
  const elevation = 90 - Math.acos(cosZenith) * deg;
  const clearSkyUVI = elevation > 5 ? Math.max(0, Math.sin(elevation * rad) * 11 - 0.5) : 0;
  const cloudFrac = clamp(cloudCoverPct, 0, 100) / 100;
  const effectiveUVI = clearSkyUVI * (1 - 0.65 * Math.pow(cloudFrac, 1.5));

  return {
    elevation,
    clearSkyUVI: Number(clearSkyUVI.toFixed(1)),
    effectiveUVI: Number(effectiveUVI.toFixed(1)),
  };
}

function getTimezoneOffsetMs(timezone = 'UTC', refDate = new Date()) {
  const lp = getLocalTimeParts(timezone, refDate);
  const asUtc = Date.UTC(lp.year, lp.month - 1, lp.day, lp.hour, lp.minute, 0);
  const refMinuteUtc = Date.UTC(
    refDate.getUTCFullYear(),
    refDate.getUTCMonth(),
    refDate.getUTCDate(),
    refDate.getUTCHours(),
    refDate.getUTCMinutes(),
    0
  );
  return asUtc - refMinuteUtc;
}

function formatTimeForZone(date, timezone = 'UTC') {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone || 'UTC',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(11, 16) + ' UTC';
  }
}

function computeOptimalSunWindowServer({
  lat,
  lon,
  timezone = 'UTC',
  skinType = 'III',
  cloudCoverPct = 0,
  liveUvIndex = null,
  preWindowLeadMinutes = 30,
  closingWarningMinutes = 15,
  targetMinutesOverride = null,
  now = new Date(),
}) {
  const safeCloud = clamp(Number(cloudCoverPct) || 0, 0, 100);
  const preLeadMin = Math.max(0, Number(preWindowLeadMinutes ?? 30));
  const closingLeadMin = Math.max(0, Number(closingWarningMinutes ?? 15));
  const baseMinutes = FITZPATRICK_BASE_MINUTES[skinType] || 18;

  const lp = getLocalTimeParts(timezone, now);
  const tzOffsetMs = getTimezoneOffsetMs(timezone, now);
  const localMidnightUtcMs = Date.UTC(lp.year, lp.month - 1, lp.day, 0, 0, 0) - tzOffsetMs;

  let sunrise = null;
  let blueStart = null;
  let uvaStart = null;
  let uvbStart = null;
  let solarZenith = null;
  let uvbEnd = null;
  let uvaEnd = null;
  let blueEnd = null;
  let sunset = null;
  let peakElevation = -90;

  for (let m = 0; m < 1440; m += 3) {
    const sample = new Date(localMidnightUtcMs + m * 60_000);
    const pos = calculateSolarPosition(lat, lon, sample, 0);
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

  let mode = 'polar_night';
  let windowStart = null;
  let windowEnd = null;
  if (uvbStart && uvbEnd && peakElevation >= 35) {
    mode = 'uvb_vitamin_d';
    windowStart = uvbStart;
    windowEnd = uvbEnd;
  } else if (peakElevation >= 10 && solarZenith) {
    mode = 'uva_peak_midday';
    const halfSpanMs = 45 * 60_000;
    const rawStart = new Date(solarZenith.getTime() - halfSpanMs);
    const rawEnd = new Date(solarZenith.getTime() + halfSpanMs);
    windowStart = blueStart && rawStart < blueStart ? blueStart : rawStart;
    windowEnd = blueEnd && rawEnd > blueEnd ? blueEnd : rawEnd;
  }

  let status = 'unavailable';
  let minutesUntilOpen = null;
  let minutesUntilClose = null;
  if (windowStart && windowEnd) {
    const nowMs = now.getTime();
    if (nowMs < windowStart.getTime()) {
      minutesUntilOpen = Math.max(0, Math.round((windowStart.getTime() - nowMs) / 60_000));
      status = minutesUntilOpen <= preLeadMin && preLeadMin > 0 ? 'pre_window' : 'before_window';
    } else if (nowMs <= windowEnd.getTime()) {
      minutesUntilClose = Math.max(0, Math.round((windowEnd.getTime() - nowMs) / 60_000));
      status = minutesUntilClose <= closingLeadMin && closingLeadMin > 0 ? 'closing_soon' : 'open';
    } else {
      status = 'passed';
    }
  }

  const currentPos = calculateSolarPosition(lat, lon, now, safeCloud);
  const peakPos = solarZenith
    ? calculateSolarPosition(lat, lon, solarZenith, safeCloud)
    : currentPos;
  const referenceUVI =
    typeof liveUvIndex === 'number' && liveUvIndex > 0 && status === 'open'
      ? liveUvIndex
      : currentPos.effectiveUVI > 0.5
        ? currentPos.effectiveUVI
        : peakPos.effectiveUVI;

  const computedMinutes =
    referenceUVI > 0.5
      ? clamp(Math.round((baseMinutes * 6) / Math.max(1, referenceUVI)), 5, 90)
      : Math.min(60, baseMinutes * 2);

  const recommendedMinutes =
    typeof targetMinutesOverride === 'number' && targetMinutesOverride > 0
      ? targetMinutesOverride
      : computedMinutes;
  const effectiveUVI =
    typeof liveUvIndex === 'number' && liveUvIndex >= 0
      ? Number(liveUvIndex.toFixed(1))
      : currentPos.effectiveUVI;

  const windowRangeLabel =
    windowStart && windowEnd
      ? `${formatTimeForZone(windowStart, timezone)} – ${formatTimeForZone(windowEnd, timezone)}`
      : 'No direct sun window today';

  return {
    dateIso: getLocalDateIsoForTimezone(timezone, now),
    mode,
    windowStart,
    windowEnd,
    status,
    minutesUntilOpen,
    minutesUntilClose,
    effectiveUVI,
    recommendedMinutes,
    windowRangeLabel,
    bandWindows: {
      nir: { shortLabel: 'NIR Mitochondrial', name: 'NIR-A / NIR-B (700 - 1400 nm)', start: sunrise, end: sunset, minElev: 0 },
      blue: { shortLabel: 'Circadian Blue', name: 'Circadian Blue (460 - 490 nm)', start: blueStart, end: blueEnd, minElev: 10 },
      uva: { shortLabel: 'UVA Nitric Oxide', name: 'UVA (315 - 400 nm)', start: uvaStart, end: uvaEnd, minElev: 15 },
      uvb: { shortLabel: 'UVB Vitamin D3', name: 'UVB (290 - 315 nm) — Vitamin D3', start: peakElevation >= 35 ? uvbStart : null, end: peakElevation >= 35 ? uvbEnd : null, minElev: 35 },
    },
  };
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 8000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function hasEnabledServerChannels(channels = {}) {
  return SERVER_CHANNEL_KEYS.some((key) => Boolean(channels?.[key]?.enabled));
}

function filterChannelsForSeverity(channels = {}, severity = 'medium') {
  const alertRank = SEVERITY_RANK[severity] || 2;
  const filtered = {};
  for (const key of SERVER_CHANNEL_KEYS) {
    const cfg = channels?.[key];
    if (!cfg || !cfg.enabled) continue;
    const minRank = SEVERITY_RANK[cfg.minSeverity || 'low'] || 1;
    if (alertRank >= minRank) {
      filtered[key] = cfg;
    }
  }
  return filtered;
}

async function evaluateProfileInBackground(
  profile,
  { dispatchFn = dispatchToServerChannels, env = process.env, mockFeeds = null, now = new Date() } = {}
) {
  const nowMs = now.getTime();
  const timezone = profile?.timezone || 'UTC';
  const prefs = profile?.prefs || {};
  const home = profile?.homeLocation || {};
  const lat = Number(home.lat);
  const lon = Number(home.lon ?? home.lng);

  const monitorState = pruneMonitorState(profile?.monitorState, timezone, nowMs);

  if (!prefs.enabled || !profile?.backgroundMonitoringEnabled) {
    return {
      skipped: true,
      reason: 'disabled',
      evaluatedAt: new Date(nowMs).toISOString(),
      feedsChecked: 0,
      alertsTriggered: 0,
      dispatchedRecords: [],
      nextMonitorState: monitorState,
    };
  }

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return {
      skipped: true,
      reason: 'invalid_coordinates',
      evaluatedAt: new Date(nowMs).toISOString(),
      feedsChecked: 0,
      alertsTriggered: 0,
      dispatchedRecords: [],
      nextMonitorState: monitorState,
    };
  }

  if (!hasEnabledServerChannels(prefs.channels)) {
    return {
      skipped: true,
      reason: 'no_server_channels_enabled',
      evaluatedAt: new Date(nowMs).toISOString(),
      feedsChecked: 0,
      alertsTriggered: 0,
      dispatchedRecords: [],
      nextMonitorState: monitorState,
    };
  }

  const rules = prefs.rules || {};
  const thresholds = prefs.thresholds || {};
  const eqMinMag = Number(thresholds.earthquakeMinMagnitude ?? prefs.earthquakeMinMagnitude ?? 4.5);
  const windAlertKnots = Number(thresholds.windGustAlertKnots ?? prefs.windGustAlertKnots ?? 35);
  const uvBurnIndex = Number(thresholds.uvBurnAlertIndex ?? 8);
  const aqiThreshold = Number(thresholds.aqiAlertThreshold ?? 101);
  const tempHighC = Number(thresholds.extremeTempHighC ?? 38);
  const tempLowC = Number(thresholds.extremeTempLowC ?? -10);
  const aircraftMaxAltFt = Number(thresholds.aircraftMaxAltitudeFt ?? 18000);
  const cooldownMs = Math.max(60, Number(prefs.cooldownSeconds || 300)) * 1000;

  const isInUS = lat >= 18 && lat <= 72 && lon >= -180 && lon <= -65;

  const nowSec = Math.floor(nowMs / 1000);
  const [
    weatherData,
    nwsData,
    usgsData,
    eonetData,
    aircraftData,
    spaceWeatherData,
    airQualityData,
    safecastData,
    usgsHydroData,
    cisaKevData,
    odinOutagesData,
    iodaOutagesData,
  ] = mockFeeds
    ? [
        mockFeeds.weather ?? null,
        mockFeeds.nws ?? null,
        mockFeeds.usgs ?? null,
        mockFeeds.eonet ?? null,
        mockFeeds.aircraft ?? null,
        mockFeeds.spaceWeather ?? null,
        mockFeeds.airQuality ?? null,
        mockFeeds.safecast ?? null,
        mockFeeds.usgsHydro ?? null,
        mockFeeds.cisaKev ?? null,
        mockFeeds.odinOutages ?? null,
        mockFeeds.iodaOutages ?? null,
      ]
    : await Promise.all([
        fetchJsonWithTimeout(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,wind_speed_10m,wind_gusts_10m,cloud_cover,uv_index,weather_code&hourly=precipitation_probability,precipitation&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=1&wind_speed_unit=kn&timezone=auto`
        ),
        isInUS
          ? fetchJsonWithTimeout(
              `https://api.weather.gov/alerts/active?point=${lat.toFixed(4)},${lon.toFixed(4)}`,
              { headers: { 'User-Agent': 'SPHINX-Tactical-Alerts/1.0 (alerts@sentaient.com)' } }
            )
          : Promise.resolve(null),
        rules.earthquake_seismic?.enabled !== false
          ? fetchJsonWithTimeout('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_hour.geojson')
          : Promise.resolve(null),
        rules.wildfire_vector?.enabled !== false || rules.natural_disaster?.enabled !== false
          ? fetchJsonWithTimeout('https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=3')
          : Promise.resolve(null),
        rules.aircraft_proximity?.enabled === true
          ? (() => {
              const rKm = Math.max(5, Math.min(250, Number(rules.aircraft_proximity?.radiusKm || 50)));
              const dLat = rKm / 111;
              const dLon = rKm / (111 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
              const headers = {};
              if (env.OPENSKY_USERNAME && env.OPENSKY_PASSWORD) {
                headers.Authorization = `Basic ${Buffer.from(`${env.OPENSKY_USERNAME}:${env.OPENSKY_PASSWORD}`).toString('base64')}`;
              }
              return fetchJsonWithTimeout(
                `https://opensky-network.org/api/states/all?lamin=${(lat - dLat).toFixed(3)}&lomin=${(lon - dLon).toFixed(3)}&lamax=${(lat + dLat).toFixed(3)}&lomax=${(lon + dLon).toFixed(3)}`,
                { headers },
                6000
              );
            })()
          : Promise.resolve(null),
        rules.space_weather?.enabled !== false
          ? fetchJsonWithTimeout('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json')
          : Promise.resolve(null),
        rules.air_quality?.enabled !== false || rules.weather_update?.enabled !== false
          ? fetchJsonWithTimeout(
              `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,dust&timezone=auto`
            )
          : Promise.resolve(null),
        rules.cbrn_hazard?.enabled === true
          ? fetchJsonWithTimeout(
              `https://api.safecast.org/measurements.json?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&distance=250000&order=captured_at+desc&per_page=25`
            )
          : Promise.resolve(null),
        isInUS && rules.flood_dam_risk?.enabled !== false
          ? fetchJsonWithTimeout(
              `https://waterservices.usgs.gov/nwis/iv/?format=json&bBox=${(lon - 0.5).toFixed(3)},${Math.max(-89, lat - 0.5).toFixed(3)},${(lon + 0.5).toFixed(3)},${Math.min(89, lat + 0.5).toFixed(3)}&parameterCd=00065,00060&siteStatus=active`
            )
          : Promise.resolve(null),
        rules.cyber_attack?.enabled === true
          ? fetchJsonWithTimeout(
              'https://raw.githubusercontent.com/cisagov/kev-data/main/known_exploited_vulnerabilities.json'
            )
          : Promise.resolve(null),
        isInUS && rules.grid_outage?.enabled === true
          ? fetchJsonWithTimeout(
              'https://ornl.opendatasoft.com/api/explore/v2.1/catalog/datasets/odin-real-time-outages-county/records?limit=50'
            )
          : Promise.resolve(null),
        rules.grid_outage?.enabled === true
          ? fetchJsonWithTimeout(
              `https://api.ioda.inetintel.cc.gatech.edu/v2/outages/alerts?entityType=country&from=${nowSec - 7200}&until=${nowSec}`
            )
          : Promise.resolve(null),
      ]);

  let feedsChecked = [
    weatherData,
    nwsData,
    usgsData,
    eonetData,
    aircraftData,
    spaceWeatherData,
    airQualityData,
    safecastData,
    usgsHydroData,
    cisaKevData,
    odinOutagesData,
    iodaOutagesData,
  ].filter(Boolean).length;
  const currentAq = airQualityData?.current || null;
  const liveUsAqi = currentAq && Number.isFinite(Number(currentAq.us_aqi)) ? Number(currentAq.us_aqi) : null;
  const rawPm25 = currentAq ? (currentAq.pm2_5 ?? currentAq.pm_2_5) : null;
  const livePm25 = rawPm25 !== null && rawPm25 !== undefined && Number.isFinite(Number(rawPm25)) ? Number(rawPm25) : 0;
  const livePm10 = currentAq && Number.isFinite(Number(currentAq.pm10)) ? Number(currentAq.pm10) : 0;
  const liveOzone = currentAq && Number.isFinite(Number(currentAq.ozone)) ? Number(currentAq.ozone) : 0;
  const liveDust = currentAq && Number.isFinite(Number(currentAq.dust)) ? Number(currentAq.dust) : 0;
  const aqBriefingText =
    liveUsAqi !== null
      ? ` US AQI ${Math.round(liveUsAqi)} (PM2.5 ${livePm25.toFixed(1)} µg/m³).`
      : '';
  const candidates = [];

  const currentWeather = weatherData?.current || weatherData || null;
  const cloudCoverPct = Number(currentWeather?.cloud_cover ?? currentWeather?.cloudCoverPct ?? 0);
  const liveUvIndex =
    typeof currentWeather?.uv_index === 'number'
      ? currentWeather.uv_index
      : typeof currentWeather?.uvIndex === 'number'
        ? currentWeather.uvIndex
        : null;

  const sunRule = rules.optimal_sun_window;
  const solarPrefs = prefs.solar || {};
  const todayIso = getLocalDateIsoForTimezone(timezone, now);
  if (sunRule?.enabled !== false && solarPrefs.completedDateIso !== todayIso) {
    const sunSummary = computeOptimalSunWindowServer({
      lat,
      lon,
      timezone,
      skinType: solarPrefs.skinType || 'III',
      cloudCoverPct,
      liveUvIndex,
      preWindowLeadMinutes: solarPrefs.preWindowLeadMinutes ?? 30,
      closingWarningMinutes: solarPrefs.closingWarningMinutes ?? 15,
      targetMinutesOverride: solarPrefs.targetMinutesOverride ?? null,
      now,
    });

    const milestones = monitorState.sunMilestonesSent || {};
    if (sunSummary.status === 'pre_window' && !milestones[`${todayIso}:pre_window`]) {
      milestones[`${todayIso}:pre_window`] = nowMs;
      candidates.push({
        dedupeKey: `sun:pre_window:${todayIso}`,
        type: 'optimal_sun_window',
        title: `Sun Window Opens in ${sunSummary.minutesUntilOpen}m`,
        description: `Optimal ${sunSummary.mode === 'uvb_vitamin_d' ? 'UVB Vitamin-D' : 'Circadian Peak'} window (${sunSummary.windowRangeLabel}) opens soon. Target: ~${sunSummary.recommendedMinutes}m.`,
        severity: 'medium',
        distanceMeters: 0,
        targetCoords: { lat, lng: lon },
        actionText: `Prepare for ${sunSummary.recommendedMinutes}m outdoor sun exposure`,
      });
    } else if (sunSummary.status === 'closing_soon' && !milestones[`${todayIso}:closing_soon`]) {
      milestones[`${todayIso}:closing_soon`] = nowMs;
      candidates.push({
        dedupeKey: `sun:closing_soon:${todayIso}`,
        type: 'optimal_sun_window',
        title: `Sun Window Closing in ${sunSummary.minutesUntilClose}m`,
        description: `Today's optimal window (${sunSummary.windowRangeLabel}) closes in ${sunSummary.minutesUntilClose}m. Step outside now for ~${sunSummary.recommendedMinutes}m.`,
        severity: 'high',
        distanceMeters: 0,
        targetCoords: { lat, lng: lon },
        actionText: 'Step outside before the optimal sun angle passes',
      });
    } else if (sunSummary.status === 'open') {
      const reminderCfg = sunRule?.reminder || {};
      const openKey = `${todayIso}:open`;
      const reminderIntervalMs = Math.max(5, Number(reminderCfg.intervalMinutes || 15)) * 60_000;
      const reminderCount = Number(milestones[`${todayIso}:open_count`] || 0);
      const maxRepeats = Number(reminderCfg.maxRepeats ?? 4);
      const lastOpenTs = Number(milestones[openKey] || 0);

      if (!lastOpenTs) {
        milestones[openKey] = nowMs;
        milestones[`${todayIso}:open_count`] = 1;
        candidates.push({
          dedupeKey: `sun:open:${todayIso}:0`,
          type: 'optimal_sun_window',
          title: 'Optimal Sun Window OPEN Now',
          description: `Live UV ${sunSummary.effectiveUVI} • Window ${sunSummary.windowRangeLabel}. Recommended exposure: ~${sunSummary.recommendedMinutes}m for Skin Type ${solarPrefs.skinType || 'III'}.`,
          severity: 'high',
          distanceMeters: 0,
          targetCoords: { lat, lng: lon },
          actionText: `Get ~${sunSummary.recommendedMinutes}m sunlight and tap Got My Sun in SPHINX`,
        });
      } else if (
        reminderCfg.enabled !== false &&
        (maxRepeats === 0 || reminderCount < maxRepeats) &&
        nowMs - lastOpenTs >= reminderIntervalMs
      ) {
        milestones[openKey] = nowMs;
        milestones[`${todayIso}:open_count`] = reminderCount + 1;
        candidates.push({
          dedupeKey: `sun:open:${todayIso}:${reminderCount}`,
          type: 'optimal_sun_window',
          title: `Sun Window Reminder (#${reminderCount}) — ${sunSummary.minutesUntilClose}m Left`,
          description: `Optimal window (${sunSummary.windowRangeLabel}) is still active • UV ${sunSummary.effectiveUVI} • Target ${sunSummary.recommendedMinutes}m.`,
          severity: 'medium',
          distanceMeters: 0,
          targetCoords: { lat, lng: lon },
          actionText: 'Step outside to capture your daily sunlight target',
          isReminder: true,
        });
      }
    }
    monitorState.sunMilestonesSent = milestones;
  }

  // Evaluate Individual / All-Bands Spectral Band Recurring Alerts in 24/7 Cloud Watch
  const bandCfgs = solarPrefs.spectralBands;
  if (bandCfgs && typeof bandCfgs === 'object') {
    const bandSummary = computeOptimalSunWindowServer({
      lat,
      lon,
      timezone,
      skinType: solarPrefs.skinType || 'III',
      cloudCoverPct,
      liveUvIndex,
      preWindowLeadMinutes: 15,
      closingWarningMinutes: 15,
      now,
    });
    const milestones = monitorState.sunMilestonesSent || {};
    const bands = bandSummary.bandWindows || {};
    for (const bandId of ['nir', 'blue', 'uva', 'uvb']) {
      const cfg = bandCfgs[bandId];
      if (!cfg || !cfg.enabled) continue;
      if (solarPrefs.completedBandDatesIso?.[bandId] === todayIso) continue;
      const b = bands[bandId];
      if (!b || !b.start || !b.end) continue;

      const startMs = b.start.getTime();
      const endMs = b.end.getTime();
      const rangeLabel = `${formatTimeForZone(b.start, timezone)} – ${formatTimeForZone(b.end, timezone)}`;
      const preKey = `${todayIso}:band_${bandId}_pre`;
      const openKey = `${todayIso}:band_${bandId}_open`;
      const closeKey = `${todayIso}:band_${bandId}_close`;
      const countKey = `${todayIso}:band_${bandId}_count`;

      if (nowMs < startMs) {
        const minsUntil = Math.max(0, Math.round((startMs - nowMs) / 60_000));
        const lead = Number(cfg.preWindowLeadMinutes ?? 15);
        if (lead > 0 && minsUntil <= lead && !milestones[preKey]) {
          milestones[preKey] = nowMs;
          candidates.push({
            dedupeKey: `band:${bandId}:pre:${todayIso}`,
            type: 'optimal_sun_window',
            title: `${b.shortLabel} Band Opens in ${minsUntil}m`,
            description: `${b.name} window (${rangeLabel}) opens soon in your home sector.`,
            severity: 'medium',
            distanceMeters: 0,
            targetCoords: { lat, lng: lon },
            actionText: `Prepare for ${b.shortLabel} exposure`,
          });
        }
      } else if (nowMs <= endMs) {
        const minsLeft = Math.max(0, Math.round((endMs - nowMs) / 60_000));
        const reminderIntervalMs = Math.max(5, Number(cfg.intervalMinutes || 30)) * 60_000;
        const maxRepeats = Number(cfg.maxRepeats ?? 4);
        const remCount = Number(milestones[countKey] || 0);
        const lastOpenTs = Number(milestones[openKey] || 0);

        if (minsLeft <= 15 && !milestones[closeKey]) {
          milestones[closeKey] = nowMs;
          candidates.push({
            dedupeKey: `band:${bandId}:close:${todayIso}`,
            type: 'optimal_sun_window',
            title: `${b.shortLabel} Band Closing in ${minsLeft}m`,
            description: `${b.name} (${rangeLabel}) ends in ${minsLeft}m.`,
            severity: 'high',
            distanceMeters: 0,
            targetCoords: { lat, lng: lon },
          });
        } else if (!lastOpenTs) {
          milestones[openKey] = nowMs;
          milestones[countKey] = 1;
          candidates.push({
            dedupeKey: `band:${bandId}:open:${todayIso}:0`,
            type: 'optimal_sun_window',
            title: `${b.shortLabel} Band OPEN (${rangeLabel})`,
            description: `${b.name} is active now for the next ${minsLeft}m.`,
            severity: 'medium',
            distanceMeters: 0,
            targetCoords: { lat, lng: lon },
          });
        } else if (
          cfg.reminderEnabled !== false &&
          Number(cfg.intervalMinutes ?? 30) > 0 &&
          (maxRepeats === 0 || remCount < maxRepeats) &&
          nowMs - lastOpenTs >= reminderIntervalMs
        ) {
          milestones[openKey] = nowMs;
          milestones[countKey] = remCount + 1;
          candidates.push({
            dedupeKey: `band:${bandId}:open:${todayIso}:${remCount}`,
            type: 'optimal_sun_window',
            title: `[REMINDER #${remCount}] ${b.shortLabel} Active (${minsLeft}m Left)`,
            description: `${b.name} (${rangeLabel}) is open now.`,
            severity: 'medium',
            distanceMeters: 0,
            targetCoords: { lat, lng: lon },
            isReminder: true,
          });
        }
      }
    }
    monitorState.sunMilestonesSent = milestones;
  }

  if (currentWeather) {
    const gusts = Number(currentWeather.wind_gusts_10m ?? currentWeather.windGustKnots ?? 0);
    const tempC = Number(currentWeather.temperature_2m ?? currentWeather.tempC);
    const wmoCode = Number(currentWeather.weather_code ?? 0);
    const uvi = typeof liveUvIndex === 'number' ? liveUvIndex : Number(currentWeather.uv_index ?? 0);

    if (rules.severe_weather?.enabled !== false) {
      if (gusts >= windAlertKnots) {
        candidates.push({
          dedupeKey: `wx:gust:${Math.floor(gusts / 10)}`,
          type: 'severe_weather',
          title: `High Wind Gusts: ${Math.round(gusts)} kt`,
          description: `Surface gusts reached ${Math.round(gusts)} kt (threshold ${windAlertKnots} kt) in your home sector.`,
          severity: gusts >= windAlertKnots + 20 ? 'critical' : 'high',
          distanceMeters: 0,
          targetCoords: { lat, lng: lon },
          actionText: 'Secure outdoor gear and avoid exposed ridges',
        });
      }
      if (wmoCode >= 95) {
        candidates.push({
          dedupeKey: `wx:storm:${wmoCode}`,
          type: 'severe_weather',
          title: 'Active Thunderstorm Cell Detected',
          description: `WMO severe convective code ${wmoCode} reported in home sector telemetry.`,
          severity: 'high',
          distanceMeters: 0,
          targetCoords: { lat, lng: lon },
          actionText: 'Seek enclosed shelter and monitor radar',
        });
      }
      if (Number.isFinite(tempC) && (tempC >= tempHighC || tempC <= tempLowC)) {
        candidates.push({
          dedupeKey: `wx:temp:${tempC >= tempHighC ? 'hot' : 'cold'}`,
          type: 'severe_weather',
          title: tempC >= tempHighC ? `Extreme Heat Advisory (${Math.round(tempC)}°C)` : `Extreme Freeze Advisory (${Math.round(tempC)}°C)`,
          description: `Ambient temperature ${tempC.toFixed(1)}°C crossed configured thermal threshold.`,
          severity: 'high',
          distanceMeters: 0,
          targetCoords: { lat, lng: lon },
          actionText: tempC >= tempHighC ? 'Hydrate and limit strenuous midday exertion' : 'Protect exposed pipes and batteries',
        });
      }
    }

    const uvRuleEnabled =
      rules.uv_burn_risk !== undefined
        ? rules.uv_burn_risk?.enabled !== false
        : rules.uv_radiation?.enabled !== false;
    if (uvRuleEnabled && uvi >= uvBurnIndex) {
      candidates.push({
        dedupeKey: `uv:burn:${Math.floor(uvi)}`,
        type: 'uv_burn_risk',
        title: `High UV Radiation Index (${uvi.toFixed(1)})`,
        description: `Measured UV index ${uvi.toFixed(1)} exceeds alert threshold ${uvBurnIndex}.`,
        severity: uvi >= 11 ? 'critical' : 'high',
        distanceMeters: 0,
        targetCoords: { lat, lng: lon },
        actionText: 'Limit unprotected direct skin exposure',
      });
    }

    const wb = prefs.weatherBriefing || {};
    if (rules.weather_update?.enabled !== false && wb.enabled !== false && Number.isFinite(tempC)) {
      const unit = wb.tempUnit === 'C' ? 'C' : 'F';
      const cond = describeWmoWeatherCodeServer(wmoCode);
      const speedKt = Math.round(Number(currentWeather.wind_speed_10m ?? 0));
      const feelsC = Number(currentWeather.apparent_temperature ?? tempC);
      const precipMm = Number(currentWeather.precipitation ?? 0);
      const dailyHighC = Number(weatherData?.daily?.temperature_2m_max?.[0]);
      const dailyLowC = Number(weatherData?.daily?.temperature_2m_min?.[0]);
      const dailyRainProb = Number(weatherData?.daily?.precipitation_probability_max?.[0] ?? 0);
      const localHour = getLocalTimeParts(timezone, now).hour;
      const scheduleMode = wb.scheduleMode || 'morning_evening';
      const milestones = monitorState.sunMilestonesSent || {};

      let slotKey = null;
      let slotTitle = 'Weather Briefing';
      if (scheduleMode === 'daily_morning' && localHour === Number(wb.morningHour ?? 8)) {
        slotKey = `${todayIso}:wx_morning`;
        slotTitle = 'Morning Weather Briefing';
      } else if (scheduleMode === 'morning_evening') {
        if (localHour === Number(wb.morningHour ?? 8)) {
          slotKey = `${todayIso}:wx_morning`;
          slotTitle = 'Morning Weather Briefing';
        } else if (localHour === Number(wb.eveningHour ?? 18)) {
          slotKey = `${todayIso}:wx_evening`;
          slotTitle = 'Evening Weather Briefing';
        }
      } else if (scheduleMode === 'every_3h' && localHour % 3 === 0) {
        slotKey = `${todayIso}:wx_3h_${localHour}`;
        slotTitle = '3-Hour Weather Update';
      } else if (scheduleMode === 'every_6h' && localHour % 6 === 0) {
        slotKey = `${todayIso}:wx_6h_${localHour}`;
        slotTitle = '6-Hour Weather Update';
      }

      if (slotKey && !milestones[slotKey]) {
        milestones[slotKey] = nowMs;
        monitorState.sunMilestonesSent = milestones;
        const hiLo =
          Number.isFinite(dailyHighC) && Number.isFinite(dailyLowC)
            ? ` High ${formatTempServer(dailyHighC, unit)}, low ${formatTempServer(dailyLowC, unit)}.`
            : '';
        candidates.push({
          dedupeKey: `wx:brief:${slotKey}`,
          type: 'weather_update',
          title: slotTitle,
          description: `${cond.label}, ${formatTempServer(tempC, unit)} (feels like ${formatTempServer(feelsC, unit)}).${hiLo} Winds ${speedKt} kt.${dailyRainProb > 0 ? ` Rain chance ${Math.round(dailyRainProb)}%.` : ''}${aqBriefingText}`,
          severity: 'low',
          distanceMeters: 0,
          targetCoords: { lat, lng: lon },
          actionText: 'Open SPHINX Weather Panel for hourly outlook',
        });
      }

      const precipSlotKey = `${todayIso}:wx_precip_${Math.floor(localHour / 3)}`;
      if (wb.notifyOnPrecipitation !== false && !milestones[precipSlotKey] && (precipMm > 0.2 || cond.isPrecip)) {
        milestones[precipSlotKey] = nowMs;
        monitorState.sunMilestonesSent = milestones;
        candidates.push({
          dedupeKey: `wx:precip:${precipSlotKey}`,
          type: 'weather_update',
          title: cond.isSnow ? 'Snow Starting in Home Sector' : 'Rain / Precipitation Active',
          description: `${cond.label}, ${formatTempServer(tempC, unit)}. Measured precipitation ${precipMm.toFixed(1)} mm/h, winds ${speedKt} kt.`,
          severity: cond.isStorm ? 'high' : 'medium',
          distanceMeters: 0,
          targetCoords: { lat, lng: lon },
          actionText: 'Inspect live precipitation radar in SPHINX',
        });
      }
    }
  }

  if (Array.isArray(nwsData?.features)) {
    for (const f of nwsData.features.slice(0, 8)) {
      const p = f?.properties || {};
      const sevRaw = String(p.severity || '').toLowerCase();
      if (sevRaw !== 'extreme' && sevRaw !== 'severe' && sevRaw !== 'moderate') continue;
      const evStr = String(p.event || '');
      let alertType = 'severe_weather';
      if (/flood|flash flood|dam/i.test(evStr)) alertType = 'flood_dam_risk';
      else if (/red flag|fire/i.test(evStr)) alertType = 'fire_spread_risk';
      else if (/tornado|hurricane|tsunami|volcano|earthquake/i.test(evStr)) alertType = 'natural_disaster';
      if (rules[alertType]?.enabled === false) continue;
      candidates.push({
        dedupeKey: `nws:${f.id || p.id || p.event}`,
        type: alertType,
        title: `NWS ${p.event || 'Weather Alert'}`,
        description: String(p.headline || p.description || 'Active National Weather Service advisory in your home sector.').slice(0, 260),
        severity: sevRaw === 'extreme' ? 'critical' : sevRaw === 'severe' ? 'high' : 'medium',
        distanceMeters: 0,
        targetCoords: { lat, lng: lon },
        actionText: String(p.instruction || 'Follow local emergency management directives').slice(0, 160),
      });
    }
  }

  if (rules.space_weather?.enabled !== false && Array.isArray(spaceWeatherData) && spaceWeatherData.length > 1) {
    let latestKp = 0;
    let latestTime = '';
    for (let i = spaceWeatherData.length - 1; i >= 1; i--) {
      const row = spaceWeatherData[i];
      const kp = Array.isArray(row) ? Number(row[1]) : Number(row?.kp_index ?? row?.Kp);
      if (Number.isFinite(kp)) {
        latestKp = kp;
        latestTime = Array.isArray(row) ? String(row[0] || '') : String(row?.time_tag || '');
        break;
      }
    }
    if (latestKp >= 5) {
      const gScale = latestKp >= 9 ? 5 : latestKp >= 8 ? 4 : latestKp >= 7 ? 3 : latestKp >= 6 ? 2 : 1;
      candidates.push({
        dedupeKey: `swpc:${latestTime.slice(0, 13) || todayIso}:g${gScale}`,
        type: 'space_weather',
        title: `NOAA Space Weather Alert: G${gScale} Geomagnetic Storm (Kp ${latestKp.toFixed(1)})`,
        description: `NOAA SWPC observed Kp ${latestKp.toFixed(1)} (G${gScale} storm). HF radio, GPS precision, and grid fluctuations possible.`,
        severity: latestKp >= 8 ? 'critical' : latestKp >= 6 ? 'high' : 'medium',
        distanceMeters: 0,
        targetCoords: { lat, lng: lon },
        actionText: 'Inspect NOAA SWPC Solar & Space Weather telemetry in SPHINX',
      });
    }
  }

  // Air Quality (US AQI / PM2.5 / PM10 / Ozone / Dust)
  if (rules.air_quality?.enabled !== false && liveUsAqi !== null && liveUsAqi >= aqiThreshold) {
    const aqLabel =
      liveUsAqi <= 50 ? 'Good'
        : liveUsAqi <= 100 ? 'Moderate'
          : liveUsAqi <= 150 ? 'Unhealthy for Sensitive Groups'
            : liveUsAqi <= 200 ? 'Unhealthy'
              : liveUsAqi <= 300 ? 'Very Unhealthy'
                : 'Hazardous';
    candidates.push({
      dedupeKey: `aq:${todayIso}:${Math.floor(liveUsAqi / 25) * 25}`,
      type: 'air_quality',
      title: `Air Quality Alert: US AQI ${Math.round(liveUsAqi)}`,
      description: `${aqLabel} air quality (threshold ${aqiThreshold}) • PM2.5 ${livePm25.toFixed(1)} µg/m³ • PM10 ${livePm10.toFixed(1)} µg/m³ • O₃ ${liveOzone.toFixed(1)} µg/m³ • Dust ${liveDust.toFixed(1)} µg/m³.`,
      severity: liveUsAqi >= 201 ? 'critical' : liveUsAqi >= 151 ? 'high' : 'medium',
      distanceMeters: 0,
      targetCoords: { lat, lng: lon },
      actionText: 'Open SPHINX Air Quality HUD for pollutant breakdown & 5-day outlook',
    });
  }

  // NOAA Weather Modification & Cloud Seeding Proximity / New-Filing Alerts
  const wmRule = rules.weather_modification;
  if (wmRule?.enabled !== false) {
    const wmRecords = Array.isArray(mockFeeds?.weatherModRecords)
      ? mockFeeds.weatherModRecords
      : loadWeatherModRecordsSafe();
    const wmRadiusKm = Number(wmRule?.radiusKm || 160);
    const prevSeenSet = new Set(Array.isArray(monitorState.seenWeatherModIds) ? monitorState.seenWeatherModIds : []);
    const activeNearby = [];
    const newlySeenNearby = [];
    for (const r of wmRecords) {
      if (!r || r.documentType === 'Map' || r.documentType === 'Attachment') continue;
      if (!Number.isFinite(Number(r.lat)) || !Number.isFinite(Number(r.lon))) continue;
      const distKm = haversineKm(lat, lon, Number(r.lat), Number(r.lon));
      if (distKm > wmRadiusKm) continue;
      const isActive = Boolean(r.startDateIso && r.endDateIso && r.startDateIso <= todayIso && r.endDateIso >= todayIso);
      if (isActive) {
        activeNearby.push({ ...r, distKm });
        if (r.id && !prevSeenSet.has(r.id)) newlySeenNearby.push({ ...r, distKm });
      }
    }
    if (activeNearby.length > 0) {
      activeNearby.sort((a, b) => a.distKm - b.distKm);
      const nearest = activeNearby[0];
      const agentsStr = Array.isArray(nearest.agents) && nearest.agents.length > 0 ? ` • Agents: ${nearest.agents.slice(0, 2).join(', ')}` : '';
      const isNew = newlySeenNearby.length > 0 && prevSeenSet.size > 0;
      candidates.push({
        dedupeKey: isNew
          ? `wxmod_new:${newlySeenNearby[0].id}`
          : `wxmod_digest:${todayIso}:${nearest.stateCode || 'US'}`,
        type: 'weather_modification',
        title: isNew
          ? `New NOAA Cloud Seeding Filing: ${newlySeenNearby[0].title}`
          : `${activeNearby.length} Active NOAA Cloud Seeding Program(s) Nearby`,
        description: `${nearest.title} (${nearest.noaaNumber}) active within ${Math.round(nearest.distKm)} km (${nearest.rawDateRange || `${nearest.startDateIso}–${nearest.endDateIso}`})${agentsStr}.`,
        severity: 'low',
        distanceMeters: Math.round(nearest.distKm * 1000),
        targetCoords: { lat: Number(nearest.lat), lng: Number(nearest.lon) },
        actionText: 'Open SPHINX Weather Mod (NOAA) Registry to view target area & PDF',
      });
      monitorState.seenWeatherModIds = [...new Set([...prevSeenSet, ...activeNearby.map((x) => x.id).filter(Boolean)])].slice(-200);
    }
  }

  // Municipal Tap Water & PFAS Alerts (EPA SDWIS / UCMR 5) — 24h autonomous live sweep
  const waterRule = rules.tap_water_quality;
  if (waterRule?.enabled !== false) {
    let tapWaterPayload = mockFeeds?.tapWaterIntel || null;
    const WATER_SWEEP_INTERVAL_MS = 24 * 60 * 60 * 1000;
    const lastChecked = Number(monitorState.lastTapWaterCheckedAt || 0);
    if (!tapWaterPayload && !mockFeeds && (!lastChecked || nowMs - lastChecked >= WATER_SWEEP_INTERVAL_MS)) {
      try {
        const waterIntel = require('../water-intel');
        if (typeof waterIntel?.handler === 'function') {
          const waterRes = await waterIntel.handler({
            httpMethod: 'GET',
            queryStringParameters: {
              lat: String(lat),
              lon: String(lon),
              radiusKm: String(waterRule?.radiusKm || 40),
            },
          });
          monitorState.lastTapWaterCheckedAt = nowMs;
          if (waterRes?.statusCode === 200 && waterRes.body) {
            tapWaterPayload = JSON.parse(waterRes.body);
            feedsChecked += 1;
          }
        }
      } catch {}
    }
    const wa = tapWaterPayload?.assessment;
    if (wa && ((wa.healthViolationCount || 0) > 0 || (wa.pfasExceedanceCount || 0) > 0 || (wa.lcrExceedanceCount || 0) > 0)) {
      const topSys = Array.isArray(tapWaterPayload.systems) ? tapWaterPayload.systems[0] : null;
      candidates.push({
        dedupeKey: `water:${todayIso}:${topSys?.pwsid || 'local'}`,
        type: 'tap_water_quality',
        title: `EPA Tap Water Alert: Grade ${wa.grade || 'D'}`,
        description: wa.summary || 'Health-based drinking water violation or PFAS MCL exceedance detected nearby.',
        severity: (wa.healthViolationCount || 0) > 0 ? 'high' : 'medium',
        distanceMeters: 0,
        targetCoords: { lat, lng: lon },
        actionText: 'Open SPHINX Tap Water & PFAS Intelligence for utility & filter guidance',
      });
    }
  }

  const eqRule = rules.earthquake_seismic;
  if (eqRule?.enabled !== false && Array.isArray(usgsData?.features)) {
    const maxKm = Number(eqRule?.radiusKm || 250);
    for (const f of usgsData.features) {
      const coords = f?.geometry?.coordinates;
      if (!Array.isArray(coords) || coords.length < 2) continue;
      const eqLon = Number(coords[0]);
      const eqLat = Number(coords[1]);
      const mag = Number(f?.properties?.mag || 0);
      if (!Number.isFinite(eqLat) || !Number.isFinite(eqLon) || mag < eqMinMag) continue;
      const distKm = haversineKm(lat, lon, eqLat, eqLon);
      if (distKm > maxKm) continue;
      candidates.push({
        dedupeKey: `usgs:${f.id || `${eqLat.toFixed(2)},${eqLon.toFixed(2)}`}`,
        type: 'earthquake_seismic',
        title: `M${mag.toFixed(1)} Earthquake (${Math.round(distKm)} km)`,
        description: f?.properties?.place || `Seismic event detected ${distKm.toFixed(1)} km from home sector.`,
        severity: mag >= 6.0 || (mag >= 5.0 && distKm <= 50) ? 'critical' : 'high',
        distanceMeters: Math.round(distKm * 1000),
        targetCoords: { lat: eqLat, lng: eqLon },
        actionText: 'Drop, Cover, and Hold On if shaking is felt; check gas/water lines',
      });
    }
  }

  if (Array.isArray(eonetData?.events)) {
    for (const ev of eonetData.events) {
      const geom = Array.isArray(ev.geometry) ? ev.geometry[ev.geometry.length - 1] : null;
      const coords = geom?.coordinates;
      if (!Array.isArray(coords) || coords.length < 2) continue;
      const evLon = Number(coords[0]);
      const evLat = Number(coords[1]);
      if (!Number.isFinite(evLat) || !Number.isFinite(evLon)) continue;
      const cats = (ev.categories || []).map((c) => String(c.id || '').toLowerCase());
      const type = cats.includes('wildfires') ? 'wildfire_vector' : 'natural_disaster';
      const rule = rules[type];
      if (rule?.enabled === false) continue;
      const maxKm = Number(rule?.radiusKm || 100);
      const distKm = haversineKm(lat, lon, evLat, evLon);
      if (distKm > maxKm) continue;
      candidates.push({
        dedupeKey: `eonet:${ev.id}`,
        type,
        title: `${type === 'wildfire_vector' ? 'Active Wildfire' : 'Disaster Event'}: ${ev.title || 'EONET'}`,
        description: `Detected ${distKm.toFixed(1)} km from home sector via NASA EONET.`,
        severity: distKm <= 25 ? 'critical' : 'high',
        distanceMeters: Math.round(distKm * 1000),
        targetCoords: { lat: evLat, lng: evLon },
        actionText: 'Review wind vectors and bug-out evacuation routes in SPHINX',
      });
    }
  }

  const airRule = rules.aircraft_proximity;
  if (airRule?.enabled === true && Array.isArray(aircraftData?.states)) {
    const maxKm = Number(airRule?.radiusKm || 25);
    for (const st of aircraftData.states.slice(0, 40)) {
      const aLon = Number(st[5]);
      const aLat = Number(st[6]);
      const baroAltMeters = Number(st[7] ?? st[13]);
      const onGround = Boolean(st[8]);
      if (onGround || !Number.isFinite(aLat) || !Number.isFinite(aLon)) continue;
      const altFt = Number.isFinite(baroAltMeters) ? baroAltMeters * 3.28084 : 99999;
      if (altFt > aircraftMaxAltFt) continue;
      const distKm = haversineKm(lat, lon, aLat, aLon);
      if (distKm > maxKm) continue;
      const callsign = String(st[1] || st[0] || 'AIRCRAFT').trim();
      candidates.push({
        dedupeKey: `air:${st[0] || callsign}`,
        type: 'aircraft_proximity',
        title: `Aircraft ${callsign} (${Math.round(distKm)} km • ${Math.round(altFt)} ft)`,
        description: `Transponder ${st[0] || 'N/A'} tracked at ${Math.round(altFt)} ft MSL within ${maxKm} km sector radius.`,
        severity: distKm <= 5 && altFt <= 3000 ? 'high' : 'medium',
        distanceMeters: Math.round(distKm * 1000),
        targetCoords: { lat: aLat, lng: aLon },
        actionText: 'Open SPHINX Airspace layer to inspect heading and squawk',
      });
    }
  }

  // Safecast Background Gamma Radiation (cbrn_hazard)
  if (rules.cbrn_hazard?.enabled === true && Array.isArray(safecastData)) {
    let maxUSvHr = null;
    let peakLat = lat;
    let peakLon = lon;
    for (const row of safecastData) {
      if (!row || typeof row !== 'object') continue;
      const val = Number(row.value);
      const unit = String(row.unit || '').trim().toLowerCase();
      if (!Number.isFinite(val) || val < 0) continue;
      let uSvHr = null;
      if (unit === 'cpm') uSvHr = val / 334;
      else if (unit === 'usv' || unit === 'usv/h' || unit === 'usv/hr' || unit === 'µsv/h' || unit === 'µsv/hr') uSvHr = val;
      else if (unit === 'nsv/h' || unit === 'nsv/hr') uSvHr = val / 1000;
      else if (unit === 'msv/h' || unit === 'msv/hr') uSvHr = val * 1000;
      if (uSvHr === null || uSvHr > 1000) continue;
      if (maxUSvHr === null || uSvHr > maxUSvHr) {
        maxUSvHr = uSvHr;
        if (Number.isFinite(Number(row.latitude))) peakLat = Number(row.latitude);
        if (Number.isFinite(Number(row.longitude))) peakLon = Number(row.longitude);
      }
    }
    if (maxUSvHr !== null && maxUSvHr >= 0.5) {
      const distKm = haversineKm(lat, lon, peakLat, peakLon);
      candidates.push({
        dedupeKey: `cbrn:rad:${todayIso}:${Math.floor(maxUSvHr * 2)}`,
        type: 'cbrn_hazard',
        title: `Elevated Gamma Radiation (${maxUSvHr.toFixed(3)} µSv/h)`,
        description: `Safecast sensor ${distKm.toFixed(1)} km away detected ${maxUSvHr.toFixed(3)} µSv/h (normal background ~0.05–0.20 µSv/h). Verify with official EPA RadNet monitors.`,
        severity: maxUSvHr >= 1.5 ? 'critical' : 'high',
        distanceMeters: Math.round(distKm * 1000),
        targetCoords: { lat: peakLat, lng: peakLon },
        actionText: 'Open Atmospheric Radar → RADIATION tab & EPA RadNet links',
      });
    }
  }

  // USGS Water Services River/Stream Flood Gauge Spikes (flood_dam_risk)
  if (rules.flood_dam_risk?.enabled !== false && Array.isArray(usgsHydroData?.value?.timeSeries)) {
    const bySite = new Map();
    for (const ts of usgsHydroData.value.timeSeries) {
      const siteInfo = ts?.sourceInfo;
      const siteCode = String(siteInfo?.siteCode?.[0]?.value || '').trim();
      const siteName = String(siteInfo?.siteName || siteCode).trim();
      const geo = siteInfo?.geoLocation?.geogLocation;
      const gLat = Number(geo?.latitude);
      const gLon = Number(geo?.longitude);
      if (!siteCode || !Number.isFinite(gLat) || !Number.isFinite(gLon)) continue;
      const paramCode = String(ts?.variable?.variableCode?.[0]?.value || '').trim();
      const vals = Array.isArray(ts?.values?.[0]?.value) ? ts.values[0].value : [];
      const latest = vals.length > 0 ? vals[vals.length - 1] : null;
      const numVal = Number(latest?.value);
      if (!Number.isFinite(numVal) || numVal <= -999000) continue;
      let entry = bySite.get(siteCode);
      if (!entry) {
        entry = { siteCode, siteName, lat: gLat, lon: gLon, gageHeightFt: null, dischargeCfs: null };
        bySite.set(siteCode, entry);
      }
      if (paramCode === '00065') entry.gageHeightFt = Number(numVal.toFixed(2));
      else if (paramCode === '00060') entry.dischargeCfs = Number(numVal.toFixed(1));
    }

    const baselines = monitorState.gaugeBaselines && typeof monitorState.gaugeBaselines === 'object'
      ? { ...monitorState.gaugeBaselines }
      : {};
    for (const g of bySite.values()) {
      const prev = baselines[g.siteCode];
      const absSurge =
        (g.gageHeightFt !== null && g.gageHeightFt >= 20) ||
        (g.dischargeCfs !== null && g.dischargeCfs >= 15000);
      const rapidRise =
        (g.gageHeightFt !== null && prev && typeof prev.gageHeightFt === 'number' && g.gageHeightFt >= 6 && g.gageHeightFt - prev.gageHeightFt >= 3.0) ||
        (g.dischargeCfs !== null && prev && typeof prev.dischargeCfs === 'number' && prev.dischargeCfs > 0 && g.dischargeCfs >= 500 && g.dischargeCfs >= prev.dischargeCfs * 2.5);

      if (absSurge || rapidRise) {
        const distKm = haversineKm(lat, lon, g.lat, g.lon);
        const isCritical =
          (g.gageHeightFt !== null && g.gageHeightFt >= 30) ||
          (g.dischargeCfs !== null && g.dischargeCfs >= 50000);
        const parts = [];
        if (g.gageHeightFt !== null) parts.push(`${g.gageHeightFt} ft`);
        if (g.dischargeCfs !== null) parts.push(`${Math.round(g.dischargeCfs).toLocaleString()} cfs`);
        candidates.push({
          dedupeKey: `usgs_hydro:${g.siteCode}:${todayIso}`,
          type: 'flood_dam_risk',
          title: rapidRise ? `Rapid Stream Rise: ${g.siteName}` : `Flood Surge Gauge: ${g.siteName}`,
          description: `USGS gauge ${g.siteCode} (${distKm.toFixed(1)} km away) reports ${parts.join(' • ')}${rapidRise ? ' (rapid rise from prior baseline)' : ''}.`,
          severity: isCritical ? 'critical' : 'high',
          distanceMeters: Math.round(distKm * 1000),
          targetCoords: { lat: g.lat, lng: g.lon },
          actionText: 'Avoid low-water crossings and inspect USGS gauges in Atmospheric Radar',
        });
      }

      baselines[g.siteCode] = {
        gageHeightFt: g.gageHeightFt,
        dischargeCfs: g.dischargeCfs,
        updatedAtMs: nowMs,
      };
    }
    const entries = Object.entries(baselines).slice(-40);
    monitorState.gaugeBaselines = Object.fromEntries(entries);
  }

  // CISA Known Exploited Vulnerabilities (cyber_attack)
  if (rules.cyber_attack?.enabled === true && Array.isArray(cisaKevData?.vulnerabilities)) {
    const recentKevs = [];
    for (const v of cisaKevData.vulnerabilities) {
      if (!v || !v.cveID || !v.dateAdded) continue;
      const addedMs = Date.parse(`${String(v.dateAdded).slice(0, 10)}T00:00:00Z`);
      if (!Number.isFinite(addedMs)) continue;
      const ageMs = nowMs - addedMs;
      if (ageMs <= 72 * 3600 * 1000 && ageMs >= -24 * 3600 * 1000) {
        recentKevs.push(v);
      }
    }
    recentKevs.sort((a, b) => String(b.dateAdded).localeCompare(String(a.dateAdded)));
    for (const v of recentKevs.slice(0, 3)) {
      const ransomware = String(v.knownRansomwareCampaignUse || '').toLowerCase() === 'known';
      candidates.push({
        dedupeKey: `kev:${v.cveID}`,
        type: 'cyber_attack',
        title: `CISA KEV Active Exploit: ${v.cveID}`,
        description: `${v.vendorProject || 'Vendor'} ${v.product || ''} — ${v.vulnerabilityName || v.cveID}.${ransomware ? ' Known ransomware campaign use.' : ''}`,
        severity: ransomware ? 'critical' : 'high',
        distanceMeters: 0,
        targetCoords: { lat, lng: lon },
        actionText: String(v.requiredAction || 'Apply vendor patches immediately.').slice(0, 160),
      });
    }
  }

  // ORNL ODIN Power Outages & Georgia Tech IODA Internet Outages (grid_outage)
  if (rules.grid_outage?.enabled === true) {
    const maxKm = Math.max(50, Number(rules.grid_outage?.radiusKm || 250));
    const odinRows = Array.isArray(odinOutagesData?.results)
      ? odinOutagesData.results
      : Array.isArray(odinOutagesData?.records)
        ? odinOutagesData.records.map((r) => r?.fields || r)
        : [];
    for (const row of odinRows) {
      if (!row || typeof row !== 'object') continue;
      const outCount = Number(row.metersaffected ?? row.metersAffected ?? row.customers_out ?? row.total_customers_out ?? 0);
      if (!Number.isFinite(outCount) || outCount < 1000) continue;
      const gLat = Number(row.geo_point_2d?.lat ?? row.latitude);
      const gLon = Number(row.geo_point_2d?.lon ?? row.geo_point_2d?.lng ?? row.longitude);
      const hasCoords = Number.isFinite(gLat) && Number.isFinite(gLon);
      const distKm = hasCoords ? haversineKm(lat, lon, gLat, gLon) : null;
      if (distKm !== null && distKm > maxKm) continue;
      const region = [row.county ?? row.county_name ?? row.community_name, row.state ?? row.state_name].filter(Boolean).join(', ') || 'U.S. County';
      candidates.push({
        dedupeKey: `odin:${String(row.fips ?? row.county_fips ?? region).replace(/\s+/g, '_')}:${todayIso}`,
        type: 'grid_outage',
        title: `Power Outage: ${region} (${Math.round(outCount).toLocaleString()} out)`,
        description: `${row.utility || row.utility_name ? `${row.utility || row.utility_name} • ` : ''}${Math.round(outCount).toLocaleString()} meters affected${distKm !== null ? ` (${distKm.toFixed(1)} km away)` : ''}.`,
        severity: outCount >= 10000 || (distKm !== null && distKm <= 40 && outCount >= 2500) ? 'critical' : 'high',
        distanceMeters: distKm !== null ? Math.round(distKm * 1000) : 0,
        targetCoords: { lat: hasCoords ? gLat : lat, lng: hasCoords ? gLon : lon },
        actionText: 'Confirm backup power, charge comms gear, and monitor utility ETA.',
      });
    }

    const iodaRows = Array.isArray(iodaOutagesData?.data) ? iodaOutagesData.data : Array.isArray(iodaOutagesData) ? iodaOutagesData : [];
    for (const row of iodaRows) {
      if (!row || typeof row !== 'object') continue;
      if (String(row.level || '').toLowerCase() !== 'critical') continue;
      const code = String(row.entity?.code || row.entityCode || '').trim().toUpperCase();
      if (isInUS && code && code !== 'US') continue;
      const name = String(row.entity?.name || code || 'Region').trim();
      const ds = String(row.datasource || 'IODA').toUpperCase();
      candidates.push({
        dedupeKey: `ioda:${code || name}:${ds}:${todayIso}`,
        type: 'grid_outage',
        title: `Internet Outage (${code || name}): ${ds} CRITICAL`,
        description: `Georgia Tech IODA detected a critical internet connectivity anomaly in ${name} (${code || 'N/A'}).`,
        severity: 'high',
        distanceMeters: 0,
        targetCoords: { lat, lng: lon },
        actionText: 'Verify offline maps and backup mesh/radio communications.',
      });
    }
  }

  const quietActive = isQuietHoursActive(prefs.quietHours, timezone, now);
  const criticalOverride = prefs.quietHours?.criticalOverridesQuietHours !== false;
  const dispatchedRecords = [];

  for (const cand of candidates) {
    const rule = rules[cand.type];
    if (rule && rule.enabled === false) continue;
    const ruleMinRank = SEVERITY_RANK[rule?.minSeverity || 'medium'] || 2;
    const candRank = SEVERITY_RANK[cand.severity] || 2;
    if (candRank < ruleMinRank) continue;

    if (quietActive && !(cand.severity === 'critical' && criticalOverride)) {
      continue;
    }

    const lastSent = Number(monitorState.cooldownMap[cand.dedupeKey] || 0);
    if (nowMs - lastSent < cooldownMs) {
      continue;
    }

    const eligibleChannels = filterChannelsForSeverity(prefs.channels, cand.severity);
    if (Object.keys(eligibleChannels).length === 0) {
      continue;
    }

    const alertId = `bg_${cand.type}_${nowMs}_${Math.random().toString(36).slice(2, 6)}`;
    const payload = {
      id: alertId,
      type: cand.type,
      title: cand.title,
      description: cand.description,
      severity: cand.severity,
      distanceMeters: cand.distanceMeters,
      targetCoords: cand.targetCoords,
      actionText: cand.actionText,
      timestamp: nowMs,
      mapUrl: `https://sentaient.com/sphinx/?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`,
    };

    const rawResults = await dispatchFn(payload, eligibleChannels, env);
    monitorState.cooldownMap[cand.dedupeKey] = nowMs;

    const receipts = Object.entries(rawResults || {}).map(([ch, res]) => ({
      channel: ch,
      status: res?.status || 'failed',
      provider: res?.provider,
      message: res?.detail || res?.message,
      quotaRemaining: typeof res?.quotaRemaining === 'number' ? res.quotaRemaining : null,
      timestamp: nowMs,
    }));

    const record = {
      id: alertId,
      category: cand.type,
      title: cand.title,
      description: cand.description,
      severity: cand.severity,
      distanceMeters: cand.distanceMeters,
      targetCoords: cand.targetCoords,
      actionText: cand.actionText,
      timestamp: nowMs,
      acknowledged: false,
      isReminder: Boolean(cand.isReminder),
      source: 'background_24x7',
      receipts,
    };

    dispatchedRecords.push(record);
    monitorState.recentBackgroundAlerts = [
      record,
      ...(monitorState.recentBackgroundAlerts || []),
    ].slice(0, 50);
  }

  const evaluatedAt = new Date(nowMs).toISOString();
  monitorState.lastEvaluatedAt = evaluatedAt;
  monitorState.lastSummary = {
    evaluatedAt,
    feedsChecked,
    candidatesFound: candidates.length,
    alertsTriggered: dispatchedRecords.length,
  };

  return {
    skipped: false,
    evaluatedAt,
    feedsChecked,
    candidatesFound: candidates.length,
    alertsTriggered: dispatchedRecords.length,
    dispatchedRecords,
    nextMonitorState: monitorState,
  };
}

module.exports = {
  haversineKm,
  isQuietHoursActive,
  calculateSolarPosition,
  computeOptimalSunWindowServer,
  hasEnabledServerChannels,
  pruneMonitorState,
  evaluateProfileInBackground,
};
