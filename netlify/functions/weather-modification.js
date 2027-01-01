// netlify/functions/weather-modification.js
// Queryable API & CSV export endpoint for SPHINX's NOAA Weather Modification Registry
// Loads netlify/functions/data/noaa-weather-modification.json (15 U.S.C. § 330 + Form 17-4 CSV).

const fs = require('node:fs');
const path = require('node:path');

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

let cachedDataset = null;

function loadDataset() {
  if (cachedDataset) return cachedDataset;
  const candidates = [
    path.resolve(__dirname, 'data/noaa-weather-modification.json'),
    path.resolve(process.cwd(), 'netlify/functions/data/noaa-weather-modification.json'),
    path.resolve(process.cwd(), 'sphinx/sphinx-dashboard/public/data/noaa-weather-modification.json'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      cachedDataset = JSON.parse(fs.readFileSync(p, 'utf8'));
      return cachedDataset;
    }
  }
  return {
    schemaVersion: '1.0',
    updatedAt: new Date().toISOString(),
    sources: [],
    stats: {
      totalRecords: 0,
      reportsOnlyCount: 0,
      mapsAndAttachmentsCount: 0,
      form174Matches: 0,
      agentPopulatedCount: 0,
      basinGeocodedCount: 0,
      activeNowCount: 0,
      minYear: 1999,
      maxYear: 2026,
    },
    records: [],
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

function isRecordActiveOnDate(rec, now = new Date()) {
  if (!rec || rec.documentType === 'Map' || rec.documentType === 'Attachment') return false;
  if (!rec.startDateIso || !rec.endDateIso) return false;
  const todayIso = now.toISOString().slice(0, 10);
  return rec.startDateIso <= todayIso && rec.endDateIso >= todayIso;
}

const STATE_LEGISLATION_SUMMARY = {
  TN: { code: 'TN', name: 'Tennessee', status: 'ban_enacted', summary: 'Tennessee enacted the first U.S. state ban on intentional atmospheric release affecting weather/temperature/sunlight (eff. Jul 2024).', bills: ['SB 2691 / HB 2063 (2024)'] },
  FL: { code: 'FL', name: 'Florida', status: 'ban_enacted', summary: 'Florida SB 56 (eff. Jul 2025) makes unauthorized geoengineering/weather modification a felony with mandatory airport reporting.', bills: ['SB 56 (2025)'] },
  LA: { code: 'LA', name: 'Louisiana', status: 'ban_enacted', summary: 'Louisiana enacted state restrictions prohibiting unauthorized intentional geoengineering and weather modification releases.', bills: ['2025 Enacted Restriction'] },
  MT: { code: 'MT', name: 'Montana', status: 'srm_ban_carveout', summary: 'Montana restricted SRM/SAI with an exemption for permitted water-management cloud seeding.', bills: ['2025 SRM Prohibition'] },
  ME: { code: 'ME', name: 'Maine', status: 'bills_failed', summary: 'No NOAA filings on record. 2025 restriction bills LD 499 and LD 825 failed to enact.', bills: ['LD 499 (2025)', 'LD 825 (2025)'] },
};

function queryWeatherModDataset(dataset, params = {}, now = new Date()) {
  const records = Array.isArray(dataset?.records) ? dataset.records : [];
  const qLower = String(params.q || '').trim().toLowerCase();
  const states = new Set(String(params.state || '').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean));
  const clients = new Set(String(params.client || '').split('|').map((s) => s.trim()).filter(Boolean));
  const contractors = new Set(String(params.contractor || '').split('|').map((s) => s.trim()).filter(Boolean));
  const funding = new Set(String(params.funding || '').split(',').map((s) => s.trim()).filter(Boolean));
  const types = new Set(String(params.type || '').split('|').map((s) => s.trim()).filter(Boolean));
  const agents = new Set(String(params.agent || '').split('|').map((s) => s.trim()).filter(Boolean));
  const apparatus = new Set(String(params.apparatus || '').split('|').map((s) => s.trim()).filter(Boolean));
  const docs = new Set(String(params.doc || '').split('|').map((s) => s.trim()).filter(Boolean));
  const yearFrom = params.from ? Number(params.from) : null;
  const yearTo = params.to ? Number(params.to) : null;
  const includeAttachments = params.includeAttachments === '1' || params.includeAttachments === 'true';
  const activeOnly = params.activeOnly === '1' || params.activeOnly === 'true';
  const lat = params.lat !== undefined && params.lat !== '' ? Number(params.lat) : null;
  const lon = params.lon !== undefined && params.lon !== '' ? Number(params.lon) : null;
  const hasOrigin = Number.isFinite(lat) && Number.isFinite(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
  const radiusKm = params.radiusKm !== undefined && params.radiusKm !== '' ? Number(params.radiusKm) : null;

  const filtered = [];
  for (const r of records) {
    if (!includeAttachments && docs.size === 0 && (r.documentType === 'Map' || r.documentType === 'Attachment')) continue;
    if (docs.size > 0 && !docs.has(r.documentType)) continue;
    if (states.size > 0 && !states.has(String(r.stateCode || '').toUpperCase())) continue;
    if (Number.isFinite(yearFrom) && r.startYear !== null && r.startYear < yearFrom) continue;
    if (Number.isFinite(yearTo) && r.startYear !== null && r.startYear > yearTo) continue;
    if (clients.size > 0 && !clients.has(r.client)) continue;
    if (contractors.size > 0 && !contractors.has(r.contractor) && !(r.parentEntity && contractors.has(r.parentEntity))) continue;
    if (funding.size > 0 && !funding.has(r.funding)) continue;
    if (types.size > 0 && !(r.types || []).some((t) => types.has(t))) continue;
    if (agents.size > 0 && !(r.agents || []).some((a) => agents.has(a))) continue;
    if (apparatus.size > 0 && !(r.apparatus || []).some((ap) => apparatus.has(ap))) continue;
    const isActiveNow = isRecordActiveOnDate(r, now);
    if (activeOnly && !isActiveNow) continue;
    if (qLower) {
      const hay = [
        r.title, r.noaaNumber, r.stateCode, r.stateName, r.targetArea, r.controlArea || '',
        r.contractor, r.parentEntity || '', r.client, r.rawActivity,
        (r.types || []).join(' '), (r.agents || []).join(' '), (r.apparatus || []).join(' '), r.filename,
      ].join(' ').toLowerCase();
      if (!qLower.split(/\s+/).filter(Boolean).every((tok) => hay.includes(tok))) continue;
    }
    let distanceKm;
    if (hasOrigin) {
      distanceKm = Number(haversineKm(lat, lon, r.lat, r.lon).toFixed(1));
      if (params.mode !== 'nearby' && Number.isFinite(radiusKm) && radiusKm > 0 && distanceKm > radiusKm) continue;
    }
    filtered.push({ ...r, isActiveNow, ...(distanceKm !== undefined ? { distanceKm } : {}) });
  }

  const sort = params.sort || (params.mode === 'nearby' ? 'nearest' : 'newest');
  filtered.sort((a, b) => {
    if (sort === 'oldest') return (a.startDateIso || '').localeCompare(b.startDateIso || '');
    if (sort === 'active_first' && Boolean(a.isActiveNow) !== Boolean(b.isActiveNow)) return a.isActiveNow ? -1 : 1;
    if (sort === 'nearest' && hasOrigin) return (a.distanceKm ?? 999999) - (b.distanceKm ?? 999999);
    if (sort === 'state') return String(a.stateName).localeCompare(String(b.stateName));
    if (sort === 'client') return String(a.client).localeCompare(String(b.client));
    if (sort === 'contractor') return String(a.contractor).localeCompare(String(b.contractor));
    return (b.startDateIso || '').localeCompare(a.startDateIso || '') || String(a.noaaNumber).localeCompare(String(b.noaaNumber));
  });

  if (params.mode === 'nearby' && hasOrigin) {
    const rKm = Number.isFinite(radiusKm) && radiusKm > 0 ? radiusKm : 160;
    const closest = filtered[0] || null;
    const stateCode = closest && (closest.distanceKm ?? 9999) <= 260 ? closest.stateCode : null;
    const stateName = stateCode ? closest.stateName : null;
    const nearby = filtered.filter((r) => (r.distanceKm ?? 99999) <= rKm);
    const activeNearby = nearby.filter((r) => r.isActiveNow);
    const inState = stateCode ? filtered.filter((r) => r.stateCode === stateCode) : [];
    const activeInState = inState.filter((r) => r.isActiveNow);
    return {
      lat,
      lon,
      radiusKm: rKm,
      totalNearby: nearby.length,
      activeNearbyCount: activeNearby.length,
      stateCode,
      stateName,
      activeInStateCount: activeInState.length,
      totalInStateCount: inState.length,
      nearestActive: activeNearby[0] || activeInState[0] || null,
      nearbyRecords: [...activeNearby, ...nearby.filter((r) => !r.isActiveNow)].slice(0, 25),
      stateLegislation: stateCode ? STATE_LEGISLATION_SUMMARY[stateCode] || {
        code: stateCode,
        name: stateName,
        status: activeInState.length > 0 || inState.length > 0 ? 'active_programs' : 'no_recent_bills',
        summary: inState.length > 0
          ? `${inState.length} public NOAA filing(s) on record for ${stateName} (${activeInState.length} active today).`
          : `No non-federal NOAA filings on record for ${stateName}.`,
      } : null,
      updatedAt: dataset.updatedAt || now.toISOString(),
    };
  }

  const offset = Math.max(0, Number(params.offset || 0) || 0);
  const limit = Math.min(2000, Math.max(1, Number(params.limit || 2000) || 2000));
  return {
    schemaVersion: dataset.schemaVersion || '1.0',
    updatedAt: dataset.updatedAt || now.toISOString(),
    sources: dataset.sources || [],
    stats: dataset.stats || {},
    totalMatched: filtered.length,
    records: filtered.slice(offset, offset + limit),
  };
}

function escapeCsvCell(v) {
  const s = String(v ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(records) {
  const headers = [
    'NOAA Number', 'Project Title', 'State', 'Target Area', 'Start Date', 'End Date', 'Active Now',
    'Document Type', 'Types', 'Seeding Agents', 'Apparatus', 'Client', 'Contractor', 'Funding', 'Activity', 'NOAA URL', 'Lat', 'Lon',
  ];
  const lines = [headers.join(',')];
  for (const r of records) {
    lines.push([
      r.noaaNumber, r.title, r.stateCode, r.targetArea, r.startDateIso || '', r.endDateIso || '',
      r.isActiveNow ? 'Yes' : 'No', r.documentType, (r.types || []).join('; '), (r.agents || []).join('; '),
      (r.apparatus || []).join('; '), r.client, r.contractor, r.funding, r.rawActivity, r.noaaUrl, r.lat, r.lon,
    ].map(escapeCsvCell).join(','));
  }
  return lines.join('\n');
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: CORS_HEADERS, body: '' };
  }
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  try {
    const dataset = loadDataset();
    const params = event.queryStringParameters || {};
    const result = queryWeatherModDataset(dataset, params);

    if (params.format === 'csv' && Array.isArray(result.records)) {
      return {
        statusCode: 200,
        headers: {
          ...CORS_HEADERS,
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="noaa-weather-modification-reports.csv"',
          'Cache-Control': 'public, max-age=1800',
        },
        body: toCsv(result.records),
      };
    }

    return {
      statusCode: 200,
      headers: {
        ...CORS_HEADERS,
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=1800',
      },
      body: JSON.stringify(result),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: err?.message || 'Internal error loading NOAA dataset' }),
    };
  }
};

exports.loadDataset = loadDataset;
exports.queryWeatherModDataset = queryWeatherModDataset;
exports.toCsv = toCsv;
exports.isRecordActiveOnDate = isRecordActiveOnDate;
exports.haversineKm = haversineKm;
