// netlify/functions/soil-intel.js
// Server-side CORS-friendly proxy for global & U.S. soil intelligence feeds:
//  1. ISRIC SoilGrids v2.0 (global 250m soil chemistry: pH, clay/sand/silt, SOC, CEC, bdod, N)
//  2. U.S. EPA FRS / Envirofacts (Superfund SEMS, TRI TRIS, RCRAINFO, Brownfields ACRES)
//  3. USGS / EPA Water Quality Portal (lab-tested Soil & Sediment heavy metals & PFAS)

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Content-Type': 'application/json',
  'Cache-Control': 'public, max-age=600',
};

const FETCH_TIMEOUT_MS = 9000;

function toNum(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = FETCH_TIMEOUT_MS) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

function parseSoilGridsJson(raw) {
  const layers = raw?.properties?.layers;
  if (!Array.isArray(layers) || layers.length === 0) return null;

  const depthsOrder = ['0-5cm', '5-15cm', '15-30cm', '30-60cm'];
  const byDepth = new Map();
  for (const label of depthsOrder) {
    byDepth.set(label, {
      depth: label,
      phH2O: null,
      clayPct: null,
      sandPct: null,
      siltPct: null,
      socGkg: null,
      cecCmolKg: null,
      bulkDensityGcm3: null,
      nitrogenGkg: null,
    });
  }

  for (const layer of layers) {
    const name = String(layer?.name || '').toLowerCase();
    const dRows = Array.isArray(layer?.depths) ? layer.depths : [];
    for (const d of dRows) {
      const label = String(d?.label || '');
      const entry = byDepth.get(label);
      if (!entry) continue;
      const mean = toNum(d?.values?.mean);
      if (mean === null) continue;
      if (name === 'phh2o') entry.phH2O = Number((mean / 10).toFixed(2));
      else if (name === 'clay') entry.clayPct = Number((mean / 10).toFixed(1));
      else if (name === 'sand') entry.sandPct = Number((mean / 10).toFixed(1));
      else if (name === 'silt') entry.siltPct = Number((mean / 10).toFixed(1));
      else if (name === 'soc') entry.socGkg = Number((mean / 10).toFixed(1));
      else if (name === 'cec') entry.cecCmolKg = Number((mean / 10).toFixed(1));
      else if (name === 'bdod') entry.bulkDensityGcm3 = Number((mean / 100).toFixed(2));
      else if (name === 'nitrogen') entry.nitrogenGkg = Number((mean / 100).toFixed(2));
    }
  }

  return Array.from(byDepth.values());
}

function parseEpaFrsFacilities(raw, program) {
  const list = raw?.Results?.FRSFacility;
  const rows = Array.isArray(list) ? list : list && typeof list === 'object' ? [list] : [];
  const out = [];
  for (const f of rows) {
    if (!f || typeof f !== 'object') continue;
    const registryId = String(f.RegistryId || f.REGISTRY_ID || '').trim();
    const name = String(f.FacilityName || f.PRIMARY_NAME || 'EPA Regulated Facility').trim();
    const lat = toNum(f.Latitude83 ?? f.LATITUDE83);
    const lon = toNum(f.Longitude83 ?? f.LONGITUDE83);
    if (!registryId || lat === null || lon === null) continue;
    out.push({
      id: `${program}_${registryId}`,
      registryId,
      program,
      name,
      city: String(f.CityName || f.CITY_NAME || '').trim(),
      state: String(f.StateAbbr || f.STATE_CODE || '').trim(),
      address: String(f.LocationAddress || f.LOCATION_ADDRESS || '').trim(),
      zip: String(f.PostalCode || f.POSTAL_CODE || '').trim(),
      lat,
      lon,
      epaUrl: `https://enviro.epa.gov/envirofacts/multisystem/search?registry_id=${encodeURIComponent(registryId)}`,
    });
  }
  return out;
}

function splitCsvLine(line) {
  const cols = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cols.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  cols.push(cur);
  return cols;
}

function parseWqpCsvSamples(csvText, limit = 40) {
  if (typeof csvText !== 'string' || !csvText.trim()) return [];
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const header = splitCsvLine(lines[0]).map((h) => h.trim());
  const idxOf = (name) => header.indexOf(name);

  const iDate = idxOf('ActivityStartDate');
  const iMedia = idxOf('ActivityMediaName');
  const iLoc = idxOf('MonitoringLocationIdentifier');
  const iChar = idxOf('CharacteristicName');
  const iVal = idxOf('ResultMeasureValue');
  const iUnit = idxOf('ResultMeasure/MeasureUnitCode');
  const iOrg = idxOf('OrganizationFormalName');
  const iLat = idxOf('ActivityLocation/LatitudeMeasure') >= 0
    ? idxOf('ActivityLocation/LatitudeMeasure')
    : idxOf('MonitoringLocationLatitude');
  const iLon = idxOf('ActivityLocation/LongitudeMeasure') >= 0
    ? idxOf('ActivityLocation/LongitudeMeasure')
    : idxOf('MonitoringLocationLongitude');

  const samples = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i]);
    const val = iVal >= 0 ? toNum(cols[iVal]) : null;
    if (val === null || val < 0) continue;
    const characteristic = iChar >= 0 ? String(cols[iChar] || '').trim() : '';
    if (!characteristic) continue;
    const date = iDate >= 0 ? String(cols[iDate] || '').trim() : '';
    const unit = iUnit >= 0 ? String(cols[iUnit] || '').trim() : '';
    const media = iMedia >= 0 ? String(cols[iMedia] || '').trim() : 'Soil/Sediment';
    const locationId = iLoc >= 0 ? String(cols[iLoc] || '').trim() : '';
    const org = iOrg >= 0 ? String(cols[iOrg] || '').trim() : '';
    const lat = iLat >= 0 ? toNum(cols[iLat]) : null;
    const lon = iLon >= 0 ? toNum(cols[iLon]) : null;

    samples.push({
      id: `${locationId || i}_${characteristic}_${date}`.replace(/\s+/g, '_'),
      date,
      media,
      locationId,
      characteristic,
      value: Number(val.toFixed(4)),
      unit,
      organization: org,
      lat,
      lon,
    });
  }

  samples.sort((a, b) => b.date.localeCompare(a.date));
  return samples.slice(0, limit);
}

async function handler(event) {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: CORS_HEADERS, body: '' };
  }
  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, headers: CORS_HEADERS, body: JSON.stringify({ ok: false, error: 'Method not allowed' }) };
  }

  const q = event.queryStringParameters || {};
  const lat = toNum(q.lat);
  const lon = toNum(q.lon);
  const rawRadius = toNum(q.radiusMiles);
  const radiusMiles = Math.max(1, Math.min(25, rawRadius !== null ? rawRadius : 15));

  if (lat === null || lon === null || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return {
      statusCode: 400,
      headers: CORS_HEADERS,
      body: JSON.stringify({ ok: false, error: 'Valid lat [-90,90] and lon [-180,180] are required.' }),
    };
  }

  const isInUS = lat >= 18 && lat <= 72 && lon >= -180 && lon <= -65;

  const soilGridsUrl =
    `https://rest.isric.org/soilgrids/v2.0/properties/query` +
    `?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}` +
    `&property=phh2o&property=clay&property=sand&property=silt&property=soc&property=cec&property=bdod&property=nitrogen` +
    `&depth=0-5cm&depth=5-15cm&depth=15-30cm&depth=30-60cm&value=mean`;

  const epaPrograms = ['SEMS', 'TRIS', 'RCRAINFO', 'ACRES'];
  const epaPromises = isInUS
    ? epaPrograms.map(async (prog) => {
        const url =
          `https://ofmpub.epa.gov/frs_public2/frs_rest_services.get_facilities` +
          `?latitude83=${lat.toFixed(4)}&longitude83=${lon.toFixed(4)}` +
          `&search_radius=${radiusMiles}&pgm_sys_acrnm=${prog}&output=JSON`;
        try {
          const res = await fetchWithTimeout(url);
          if (!res.ok) return [];
          const json = await res.json();
          return parseEpaFrsFacilities(json, prog).slice(0, 20);
        } catch {
          return [];
        }
      })
    : [];

  const west = (lon - 0.25).toFixed(3);
  const south = Math.max(-89, lat - 0.25).toFixed(3);
  const east = (lon + 0.25).toFixed(3);
  const north = Math.min(89, lat + 0.25).toFixed(3);
  const wqpUrl =
    `https://waterqualitydata.us/data/Result/search` +
    `?bBox=${west},${south},${east},${north}` +
    `&sampleMedia=Soil&sampleMedia=Sediment` +
    `&characteristicName=Lead&characteristicName=Arsenic&characteristicName=Cadmium` +
    `&characteristicName=Mercury&characteristicName=Chromium` +
    `&characteristicName=Perfluorooctanesulfonate&characteristicName=Perfluorooctanoic%20acid` +
    `&mimeType=csv&sorted=no&dataProfile=narrowResult`;

  const soilGridsPromise = fetchWithTimeout(soilGridsUrl)
    .then(async (r) => (r.ok ? parseSoilGridsJson(await r.json()) : null))
    .catch(() => null);

  const wqpPromise = isInUS
    ? fetchWithTimeout(wqpUrl, {}, 8000)
        .then(async (r) => (r.ok ? parseWqpCsvSamples(await r.text(), 40) : []))
        .catch(() => [])
    : Promise.resolve([]);

  const [soilGrids, wqpSamples, ...epaResults] = await Promise.all([
    soilGridsPromise,
    wqpPromise,
    ...epaPromises,
  ]);

  // Deduplicate EPA facilities by registryId+program
  const seen = new Set();
  const epaFacilities = [];
  for (const batch of epaResults) {
    for (const f of batch) {
      const k = `${f.program}:${f.registryId}`;
      if (seen.has(k)) continue;
      seen.add(k);
      epaFacilities.push(f);
    }
  }

  return {
    statusCode: 200,
    headers: CORS_HEADERS,
    body: JSON.stringify({
      ok: true,
      lat,
      lon,
      radiusMiles,
      isInUS,
      fetchedAtIso: new Date().toISOString(),
      soilGrids,
      epaFacilities: epaFacilities.slice(0, 60),
      wqpSamples,
    }),
  };
}

module.exports = {
  parseSoilGridsJson,
  parseEpaFrsFacilities,
  parseWqpCsvSamples,
  handler,
};
