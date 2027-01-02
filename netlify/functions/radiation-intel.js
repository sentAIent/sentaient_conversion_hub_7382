// netlify/functions/radiation-intel.js
// Server-side CORS-free proxy fusing two live ambient radiation networks:
//  1. Safecast Global Gamma Network (https://api.safecast.org/measurements.json)
//  2. U.S. EPA RadNet Near-Real-Time Fixed Gamma Air Monitors (CDX REST CSV API)
// Eliminates browser CORS failures from Safecast while adding official federal gamma data.

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=600',
};

const FETCH_TIMEOUT_MS = 8500;
const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map();

// Official U.S. EPA RadNet fixed air monitor locations across major U.S. states/metros
const EPA_RADNET_STATIONS = [
  { state: 'UT', city: 'SALT LAKE CITY', lat: 40.7608, lon: -111.891 },
  { state: 'CO', city: 'DENVER', lat: 39.7392, lon: -104.9903 },
  { state: 'NV', city: 'LAS VEGAS', lat: 36.1699, lon: -115.1398 },
  { state: 'NV', city: 'RENO', lat: 39.5296, lon: -119.8138 },
  { state: 'AZ', city: 'PHOENIX', lat: 33.4484, lon: -112.074 },
  { state: 'AZ', city: 'TUCSON', lat: 32.2226, lon: -110.9747 },
  { state: 'NM', city: 'ALBUQUERQUE', lat: 35.0844, lon: -106.6504 },
  { state: 'CA', city: 'LOS ANGELES', lat: 34.0522, lon: -118.2437 },
  { state: 'CA', city: 'SAN FRANCISCO', lat: 37.7749, lon: -122.4194 },
  { state: 'CA', city: 'SACRAMENTO', lat: 38.5816, lon: -121.4944 },
  { state: 'CA', city: 'SAN DIEGO', lat: 32.7157, lon: -117.1611 },
  { state: 'CA', city: 'FRESNO', lat: 36.7378, lon: -119.7871 },
  { state: 'OR', city: 'PORTLAND', lat: 45.5152, lon: -122.6784 },
  { state: 'WA', city: 'SEATTLE', lat: 47.6062, lon: -122.3321 },
  { state: 'WA', city: 'SPOKANE', lat: 47.6588, lon: -117.426 },
  { state: 'ID', city: 'BOISE', lat: 43.615, lon: -116.2023 },
  { state: 'MT', city: 'BILLINGS', lat: 45.7833, lon: -108.5007 },
  { state: 'WY', city: 'CASPER', lat: 42.8501, lon: -106.3252 },
  { state: 'ND', city: 'BISMARCK', lat: 46.8083, lon: -100.7837 },
  { state: 'SD', city: 'RAPID CITY', lat: 44.0805, lon: -103.231 },
  { state: 'NE', city: 'OMAHA', lat: 41.2565, lon: -95.9345 },
  { state: 'KS', city: 'WICHITA', lat: 37.6872, lon: -97.3301 },
  { state: 'OK', city: 'OKLAHOMA CITY', lat: 35.4676, lon: -97.5164 },
  { state: 'TX', city: 'DALLAS', lat: 32.7767, lon: -96.797 },
  { state: 'TX', city: 'HOUSTON', lat: 29.7604, lon: -95.3698 },
  { state: 'TX', city: 'AUSTIN', lat: 30.2672, lon: -97.7431 },
  { state: 'TX', city: 'SAN ANTONIO', lat: 29.4241, lon: -98.4936 },
  { state: 'TX', city: 'EL PASO', lat: 31.7619, lon: -106.485 },
  { state: 'MN', city: 'MINNEAPOLIS', lat: 44.9778, lon: -93.265 },
  { state: 'IA', city: 'DES MOINES', lat: 41.5868, lon: -93.625 },
  { state: 'MO', city: 'KANSAS CITY', lat: 39.0997, lon: -94.5786 },
  { state: 'MO', city: 'ST. LOUIS', lat: 38.627, lon: -90.1994 },
  { state: 'IL', city: 'CHICAGO', lat: 41.8781, lon: -87.6298 },
  { state: 'WI', city: 'MILWAUKEE', lat: 43.0389, lon: -87.9065 },
  { state: 'MI', city: 'DETROIT', lat: 42.3314, lon: -83.0458 },
  { state: 'IN', city: 'INDIANAPOLIS', lat: 39.7684, lon: -86.1581 },
  { state: 'OH', city: 'COLUMBUS', lat: 39.9612, lon: -82.9988 },
  { state: 'KY', city: 'LOUISVILLE', lat: 38.2527, lon: -85.7585 },
  { state: 'TN', city: 'NASHVILLE', lat: 36.1627, lon: -86.7816 },
  { state: 'TN', city: 'OAK RIDGE', lat: 36.0104, lon: -84.2696 },
  { state: 'GA', city: 'ATLANTA', lat: 33.749, lon: -84.388 },
  { state: 'FL', city: 'MIAMI', lat: 25.7617, lon: -80.1918 },
  { state: 'FL', city: 'TAMPA', lat: 27.9506, lon: -82.4572 },
  { state: 'FL', city: 'JACKSONVILLE', lat: 30.3322, lon: -81.6557 },
  { state: 'NC', city: 'CHARLOTTE', lat: 35.2271, lon: -80.8431 },
  { state: 'SC', city: 'COLUMBIA', lat: 34.0007, lon: -81.0348 },
  { state: 'VA', city: 'RICHMOND', lat: 37.5407, lon: -77.436 },
  { state: 'DC', city: 'WASHINGTON', lat: 38.9072, lon: -77.0369 },
  { state: 'PA', city: 'PHILADELPHIA', lat: 39.9526, lon: -75.1652 },
  { state: 'PA', city: 'PITTSBURGH', lat: 40.4406, lon: -79.9959 },
  { state: 'NY', city: 'NEW YORK CITY', lat: 40.7128, lon: -74.006 },
  { state: 'MA', city: 'BOSTON', lat: 42.3601, lon: -71.0589 },
  { state: 'LA', city: 'BATON ROUGE', lat: 30.4515, lon: -91.1871 },
  { state: 'AK', city: 'ANCHORAGE', lat: 61.2181, lon: -149.9003 },
  { state: 'HI', city: 'HONOLULU', lat: 21.3069, lon: -157.8583 },
];

function toNum(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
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

function findNearestRadNetStation(lat, lon, maxDistKm = 400) {
  let best = null;
  let bestDist = Infinity;
  for (const s of EPA_RADNET_STATIONS) {
    const d = haversineKm(lat, lon, s.lat, s.lon);
    if (d < bestDist && d <= maxDistKm) {
      bestDist = d;
      best = { ...s, distanceKm: Number(d.toFixed(1)) };
    }
  }
  return best;
}

function normalizeSafecastRow(row, refLat, refLon) {
  if (!row || typeof row !== 'object') return null;
  const lat = toNum(row.latitude);
  const lon = toNum(row.longitude);
  const val = toNum(row.value);
  if (lat === null || lon === null || val === null || val < 0) return null;
  const unit = String(row.unit || '').trim().toLowerCase();
  let uSvHr = null;
  if (unit === 'cpm') uSvHr = val / 334;
  else if (unit === 'usv' || unit === 'usv/h' || unit === 'usv/hr' || unit === 'µsv/h' || unit === 'µsv/hr') uSvHr = val;
  else if (unit === 'nsv/h' || unit === 'nsv/hr') uSvHr = val / 1000;
  else if (unit === 'msv/h' || unit === 'msv/hr') uSvHr = val * 1000;
  if (uSvHr === null || uSvHr > 1000) return null;
  return {
    id: `sf-${row.id || `${lat.toFixed(3)}-${lon.toFixed(3)}`}`,
    lat,
    lon,
    valueRaw: val,
    unitRaw: String(row.unit || 'cpm'),
    microSvPerHr: Number(uSvHr.toFixed(4)),
    capturedAt: String(row.captured_at || ''),
    deviceId: row.device_id != null ? String(row.device_id) : 'Safecast Sensor',
    source: 'Safecast',
    distanceKm: Number(haversineKm(refLat, refLon, lat, lon).toFixed(1)),
  };
}

function parseRadNetCsvTail(csvText, station, limit = 24) {
  if (!csvText || typeof csvText !== 'string') return null;
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return null;
  const header = lines[0].split(',').map((h) => h.trim().toUpperCase());
  const timeIdx = header.findIndex((h) => h.includes('SAMPLE COLLECTION TIME'));
  const doseIdx = header.findIndex((h) => h.includes('DOSE EQUIVALENT RATE'));
  const statusIdx = header.findIndex((h) => h === 'STATUS');
  const cpmIdxs = header
    .map((h, i) => (h.includes('GAMMA COUNT RATE') ? i : -1))
    .filter((i) => i >= 0);

  if (timeIdx < 0) return null;
  const tailLines = lines.slice(Math.max(1, lines.length - Math.max(limit * 2, 60)));
  const history = [];
  for (let i = tailLines.length - 1; i >= 0; i--) {
    const cols = tailLines[i].split(',').map((c) => c.trim());
    if (cols.length < 3) continue;
    const doseNSv = doseIdx >= 0 ? toNum(cols[doseIdx]) : null;
    const cpmVals = cpmIdxs.map((idx) => toNum(cols[idx])).filter((n) => n !== null);
    const cpmTotal = cpmVals.length > 0 ? Math.round(cpmVals.reduce((a, b) => a + b, 0)) : null;
    const microSvPerHr =
      doseNSv !== null && doseNSv >= 0
        ? Number((doseNSv / 1000).toFixed(4))
        : cpmTotal !== null && cpmTotal > 0
          ? Number((cpmTotal / 3340).toFixed(4))
          : null;
    if (microSvPerHr === null) continue;
    history.push({
      observedAt: cols[timeIdx] || '',
      doseRateNSvHr: doseNSv,
      microSvPerHr,
      cpmTotal,
      status: statusIdx >= 0 ? cols[statusIdx] || 'RECORDED' : 'RECORDED',
    });
    if (history.length >= limit) break;
  }
  if (history.length === 0) return null;
  const latest = history[0];
  return {
    name: `EPA RadNet — ${station.city}, ${station.state}`,
    state: station.state,
    city: station.city,
    lat: station.lat,
    lon: station.lon,
    distanceKm: station.distanceKm,
    observedAt: latest.observedAt,
    doseRateNSvHr: latest.doseRateNSvHr,
    microSvPerHr: latest.microSvPerHr,
    cpmTotal: latest.cpmTotal,
    status: latest.status,
    history: history.reverse(),
  };
}

function classifyStatusLevel(maxUSvHr) {
  if (maxUSvHr === null || !Number.isFinite(maxUSvHr)) return 'background';
  if (maxUSvHr >= 1.0) return 'high';
  if (maxUSvHr >= 0.4) return 'elevated';
  if (maxUSvHr >= 0.25) return 'moderate';
  return 'background';
}

function buildUnifiedRadiationPayload({ safecastReadings = [], radnetStation = null, fetchedAtIso }) {
  const combined = [...safecastReadings];
  if (radnetStation && Number.isFinite(radnetStation.microSvPerHr)) {
    combined.unshift({
      id: `radnet-${radnetStation.state}-${radnetStation.city.toLowerCase().replace(/\s+/g, '-')}`,
      lat: radnetStation.lat,
      lon: radnetStation.lon,
      valueRaw: radnetStation.doseRateNSvHr ?? radnetStation.cpmTotal ?? radnetStation.microSvPerHr,
      unitRaw: radnetStation.doseRateNSvHr !== null ? 'nSv/h' : 'µSv/h',
      microSvPerHr: radnetStation.microSvPerHr,
      capturedAt: radnetStation.observedAt,
      deviceId: radnetStation.name,
      source: 'EPA RadNet',
      distanceKm: radnetStation.distanceKm,
    });
  }

  const values = combined.map((r) => r.microSvPerHr).filter((n) => Number.isFinite(n));
  const maxUSvHr = values.length > 0 ? Number(Math.max(...values).toFixed(4)) : null;
  const avgUSvHr = values.length > 0 ? Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(4)) : null;
  const statusLevel = classifyStatusLevel(maxUSvHr);
  const sources = [];
  if (radnetStation) sources.push('U.S. EPA RadNet');
  if (safecastReadings.length > 0) sources.push('Safecast');
  const sourceLabel = sources.length > 0 ? sources.join(' + ') : 'No live ambient gamma sensors';

  return {
    fetchedAtIso: fetchedAtIso || new Date().toISOString(),
    isLive: combined.length > 0,
    sourceLabel,
    radnetStation,
    safecastCount: safecastReadings.length,
    readings: combined,
    maxUSvHr,
    avgUSvHr,
    statusLevel,
    note:
      combined.length > 0
        ? `Live readings from ${sourceLabel} (${combined.length} sample(s)).`
        : 'No EPA RadNet or Safecast gamma readings found within radius.',
  };
}

async function fetchWithTimeout(url, timeoutMs = FETCH_TIMEOUT_MS, headers = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, {
      headers: { 'User-Agent': 'SPHINX-Radiation-Intel/1.0', ...headers },
      signal: ctrl.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchRadNetForStation(station) {
  if (!station) return null;
  const yr = new Date().getUTCFullYear();
  for (const year of [yr, yr - 1]) {
    const url = `https://radnet.epa.gov/cdx-radnet-rest/api/rest/csv/${year}/fixed/${encodeURIComponent(station.state)}/${encodeURIComponent(station.city)}`;
    try {
      const res = await fetchWithTimeout(url, 8000);
      if (!res.ok) continue;
      const text = await res.text();
      const parsed = parseRadNetCsvTail(text, station, 24);
      if (parsed) return parsed;
    } catch {
      // Try prior year
    }
  }
  return null;
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: CORS_HEADERS, body: '' };
  }
  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  const params = event.queryStringParameters || {};
  const lat = toNum(params.lat);
  const lon = toNum(params.lon ?? params.lng);
  const distanceKm = Math.max(10, Math.min(500, toNum(params.distanceKm) || 250));

  if (lat === null || lon === null || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Valid lat and lon required.' }) };
  }

  const cacheKey = `${lat.toFixed(2)}:${lon.toFixed(2)}:${Math.round(distanceKm)}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify(cached.payload) };
  }

  const nearestStation = findNearestRadNetStation(lat, lon, 450);
  const sfUrl =
    `https://api.safecast.org/measurements.json` +
    `?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&distance=${Math.round(distanceKm * 1000)}` +
    `&order=captured_at+desc&per_page=35`;

  const [safecastRaw, radnetStation] = await Promise.all([
    fetchWithTimeout(sfUrl, 7500, { Accept: 'application/json' })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetchRadNetForStation(nearestStation),
  ]);

  const safecastReadings = Array.isArray(safecastRaw)
    ? safecastRaw.map((row) => normalizeSafecastRow(row, lat, lon)).filter(Boolean)
    : [];

  const payload = buildUnifiedRadiationPayload({ safecastReadings, radnetStation });
  if (payload.isLive) {
    if (cache.size > 150) {
      const firstKey = cache.keys().next().value;
      if (firstKey) cache.delete(firstKey);
    }
    cache.set(cacheKey, { ts: Date.now(), payload });
  }
  return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify(payload) };
};

exports.EPA_RADNET_STATIONS = EPA_RADNET_STATIONS;
exports.findNearestRadNetStation = findNearestRadNetStation;
exports.normalizeSafecastRow = normalizeSafecastRow;
exports.parseRadNetCsvTail = parseRadNetCsvTail;
exports.buildUnifiedRadiationPayload = buildUnifiedRadiationPayload;
