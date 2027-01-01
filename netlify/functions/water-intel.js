// netlify/functions/water-intel.js
// Server-side CORS-friendly proxy & scorer for real U.S. EPA drinking water feeds:
//  1. EPA PFAS Analytic Tools — Layer 1: PAT_Unregulated_Contaminant_Monitoring (UCMR 5 / UCMR 3)
//  2. EPA PFAS Analytic Tools — Layer 2: PAT_Superfund_Sites_w_PFAS_Detections
//  3. EPA Envirofacts SDWIS: WATER_SYSTEM, VIOLATION, LCR_SAMPLE_RESULT (Lead & Copper 90th pct)
//
// Evaluates detections against EPA 2024 National Primary Drinking Water Regulation MCLs
// and Lead/Copper Rule Action Levels. Zero mock or fabricated records.

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=600',
};

const FETCH_TIMEOUT_MS = 8500;
const CACHE_TTL_MS = 10 * 60 * 1000;
const responseCache = new Map();

const EPA_PFAS_BASE =
  'https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/PFAS_Analytic_Tools_Layers/FeatureServer';
const EPA_SDWIS_BASE = 'https://data.epa.gov/efservice';

// EPA 2024 Final National Primary Drinking Water Regulation (ng/L = ppt) & LCR Action Levels (mg/L)
const EPA_DRINKING_WATER_MCLS = {
  PFOA: { mclPpt: 4.0, label: 'PFOA (EPA 2024 MCL: 4.0 ppt)' },
  PFOS: { mclPpt: 4.0, label: 'PFOS (EPA 2024 MCL: 4.0 ppt)' },
  PFHXS: { mclPpt: 10.0, label: 'PFHxS (EPA 2024 MCL: 10 ppt)' },
  PFNA: { mclPpt: 10.0, label: 'PFNA (EPA 2024 MCL: 10 ppt)' },
  'HFPO-DA': { mclPpt: 10.0, label: 'GenX / HFPO-DA (EPA 2024 MCL: 10 ppt)' },
  GENX: { mclPpt: 10.0, label: 'GenX / HFPO-DA (EPA 2024 MCL: 10 ppt)' },
  PFBS: { hbwcPpt: 2000.0, label: 'PFBS (EPA Hazard Index HBWC: 2,000 ppt)' },
  LITHIUM: { hbwcPpt: 10000.0, label: 'Lithium (EPA HRL: 10 µg/L / 10,000 ppt)' },
};

const LCR_ACTION_LEVELS_MG_L = {
  PB90: { actionLevel: 0.015, label: 'Lead (90th Percentile)' },
  CU90: { actionLevel: 1.3, label: 'Copper (90th Percentile)' },
};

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

async function fetchJsonWithTimeout(url, timeoutMs = FETCH_TIMEOUT_MS) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'SPHINX-Water-Intel/1.0', Accept: 'application/json' },
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function matchEpaMcl(contaminantName) {
  const key = String(contaminantName || '').trim().toUpperCase();
  if (EPA_DRINKING_WATER_MCLS[key]) return EPA_DRINKING_WATER_MCLS[key];
  if (key.includes('HFPO-DA') || key.includes('GENX')) return EPA_DRINKING_WATER_MCLS['HFPO-DA'];
  if (key === 'PFOA' || key.startsWith('PFOA ')) return EPA_DRINKING_WATER_MCLS.PFOA;
  if (key === 'PFOS' || key.startsWith('PFOS ')) return EPA_DRINKING_WATER_MCLS.PFOS;
  if (key.includes('PFHXS')) return EPA_DRINKING_WATER_MCLS.PFHXS;
  if (key.includes('PFNA')) return EPA_DRINKING_WATER_MCLS.PFNA;
  if (key.includes('PFBS')) return EPA_DRINKING_WATER_MCLS.PFBS;
  if (key.includes('LITHIUM')) return EPA_DRINKING_WATER_MCLS.LITHIUM;
  return null;
}

function parseUcmr5Features(features, refLat, refLon) {
  if (!Array.isArray(features)) return [];
  const out = [];
  for (const f of features) {
    const a = f?.attributes || {};
    const lat = toNum(a.Latitude);
    const lon = toNum(a.Longitude);
    const valPpt = toNum(a.Analytical_Result_Value__ng_L_);
    const mrlPpt = toNum(a.Minimum_Reporting_Level__ng_L_);
    const contaminant = String(a.Contaminant || '').trim();
    if (!contaminant || valPpt === null) continue;
    const mclInfo = matchEpaMcl(contaminant);
    const mclPpt = mclInfo?.mclPpt ?? null;
    const hbwcPpt = mclInfo?.hbwcPpt ?? null;
    const exceedsMcl = mclPpt !== null && valPpt > mclPpt;
    const exceedsHbwc = hbwcPpt !== null && valPpt > hbwcPpt;
    const distKm =
      lat !== null && lon !== null && Number.isFinite(refLat) && Number.isFinite(refLon)
        ? Number(haversineKm(refLat, refLon, lat, lon).toFixed(1))
        : null;
    out.push({
      pwsid: String(a.F_PWS_ID || '').trim(),
      pwsName: String(a.PWS_Name || 'Public Water System').trim(),
      state: String(a.State || '').trim(),
      zipServed: String(a.ZIP_Codes_Served || '').trim(),
      populationServed: toNum(a.Population_Served),
      facilityName: String(a.Facility_Name || '').trim(),
      waterType: String(a.Facility_Water_Type || '').trim(),
      collectionDate: String(a.Collection_Date || '').trim(),
      contaminant,
      casNumber: String(a.CAS_Number || '').trim(),
      resultPpt: Number(valPpt.toFixed(2)),
      mrlPpt,
      mclPpt,
      hbwcPpt,
      exceedsMcl,
      exceedsHbwc,
      methodId: String(a.Method_ID || '').trim(),
      ucmrCycle: String(a.UCMR_Cycle || '').trim(),
      lat,
      lon,
      distanceKm: distKm,
    });
  }
  out.sort((x, y) => {
    if (x.exceedsMcl !== y.exceedsMcl) return x.exceedsMcl ? -1 : 1;
    if (y.resultPpt !== x.resultPpt) return y.resultPpt - x.resultPpt;
    return (x.distanceKm ?? 9999) - (y.distanceKm ?? 9999);
  });
  return out;
}

function parsePfasSuperfundFeatures(features, refLat, refLon) {
  if (!Array.isArray(features)) return [];
  const out = [];
  for (const f of features) {
    const a = f?.attributes || {};
    const lat = toNum(a.Latitude);
    const lon = toNum(a.Longitude);
    const distKm =
      lat !== null && lon !== null && Number.isFinite(refLat) && Number.isFinite(refLon)
        ? Number(haversineKm(refLat, refLon, lat, lon).toFixed(1))
        : null;
    out.push({
      id: String(a.Identifier || a.OBJECTID || '').trim(),
      name: String(a.F_Site_Name || 'Superfund Site').trim(),
      city: String(a.City || '').trim(),
      state: String(a.State || '').trim(),
      nplStatus: String(a.NPL_Status || '').trim(),
      url: String(a.Link || '').trim(),
      lat,
      lon,
      distanceKm: distKm,
    });
  }
  out.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
  return out;
}

function parseSdwisViolations(rows, pwsid) {
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((r) => r && typeof r === 'object')
    .map((r) => ({
      pwsid: String(r.pwsid || pwsid || '').trim(),
      violationId: String(r.violation_id || '').trim(),
      violationCode: String(r.violation_code || '').trim(),
      categoryCode: String(r.violation_category_code || '').trim(),
      contaminantCode: String(r.contaminant_code || '').trim(),
      isHealthBased: String(r.is_health_based_ind || '').toUpperCase() === 'Y',
      complianceStatus: String(r.compliance_status_code || '').trim(),
      beginDate: String(r.compl_per_begin_date || '').slice(0, 10),
      endDate: String(r.compl_per_end_date || '').slice(0, 10),
      measure: toNum(r.viol_measure),
      unit: String(r.unit_of_measure || '').trim(),
      federalMcl: String(r.federal_mcl || '').trim(),
      populationServed: toNum(r.population_served_count),
    }));
}

function parseSdwisLcrSamples(rows, pwsid) {
  if (!Array.isArray(rows)) return [];
  const out = [];
  for (const r of rows) {
    if (!r || typeof r !== 'object') continue;
    const code = String(r.contaminant_code || '').trim().toUpperCase();
    const val = toNum(r.sample_measure);
    if (!code || val === null) continue;
    const meta = LCR_ACTION_LEVELS_MG_L[code] || null;
    const actionLevel = meta?.actionLevel ?? null;
    const exceedsActionLevel = actionLevel !== null && val > actionLevel;
    out.push({
      pwsid: String(r.pwsid || pwsid || '').trim(),
      sampleId: String(r.sample_id || r.sar_id || '').trim(),
      contaminantCode: code,
      label: meta?.label || code,
      valueMgL: Number(val.toFixed(5)),
      unit: String(r.unit_of_measure || 'mg/L').trim(),
      actionLevelMgL: actionLevel,
      exceedsActionLevel,
      samplingEndDate: String(r.sampling_end_date || '').slice(0, 10),
    });
  }
  return out;
}

function evaluateTapWaterSafety({ systems = [], pfasDetections = [], violations = [], lcrSamples = [], superfundSites = [] }) {
  const hasAnyData =
    systems.length > 0 || pfasDetections.length > 0 || violations.length > 0 || lcrSamples.length > 0 || superfundSites.length > 0;
  if (!hasAnyData) {
    return {
      score: null,
      grade: 'N/A',
      status: 'no_data',
      summary: 'No EPA SDWIS or UCMR 5 records found within the search radius.',
      healthViolationCount: 0,
      pfasExceedanceCount: 0,
      lcrExceedanceCount: 0,
    };
  }

  let score = 96;
  const openHealthViolations = violations.filter(
    (v) => v.isHealthBased && !['R', 'C'].includes(String(v.complianceStatus || '').toUpperCase())
  );
  const pastHealthViolations = violations.filter(
    (v) => v.isHealthBased && ['R', 'C'].includes(String(v.complianceStatus || '').toUpperCase())
  );
  const pfasExceedances = pfasDetections.filter((d) => d.exceedsMcl);
  const pfasHbwcExceedances = pfasDetections.filter((d) => d.exceedsHbwc && !d.exceedsMcl);
  const lcrExceedances = lcrSamples.filter((s) => s.exceedsActionLevel);

  score -= Math.min(45, openHealthViolations.length * 20);
  score -= Math.min(18, pastHealthViolations.length * 6);
  score -= Math.min(35, pfasExceedances.length * 15);
  score -= Math.min(12, pfasHbwcExceedances.length * 5);
  score -= Math.min(20, lcrExceedances.length * 12);
  score -= Math.min(10, superfundSites.length * 3);
  if (pfasDetections.length > 0 && pfasExceedances.length === 0) {
    score -= Math.min(6, pfasDetections.length);
  }
  score = Math.max(0, Math.min(100, Math.round(score)));

  const grade =
    score >= 93 ? 'A' : score >= 87 ? 'A-' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 55 ? 'D' : 'F';

  let status = 'clean';
  if (openHealthViolations.length > 0) status = 'violation';
  else if (pfasExceedances.length > 0 || lcrExceedances.length > 0) status = 'exceedance';
  else if (pastHealthViolations.length > 0 || pfasDetections.length > 0 || superfundSites.length > 0) status = 'advisory';

  const parts = [];
  if (openHealthViolations.length > 0) parts.push(`${openHealthViolations.length} active health-based SDWIS violation(s)`);
  if (pfasExceedances.length > 0) parts.push(`${pfasExceedances.length} PFAS result(s) above EPA 2024 MCL`);
  if (lcrExceedances.length > 0) parts.push(`${lcrExceedances.length} Lead/Copper action-level exceedance(s)`);
  if (parts.length === 0 && pfasDetections.length > 0) {
    parts.push(`${pfasDetections.length} UCMR detection(s) below federal MCL`);
  }
  if (parts.length === 0 && pastHealthViolations.length > 0) {
    parts.push(`${pastHealthViolations.length} resolved historical health violation(s)`);
  }
  if (parts.length === 0) {
    parts.push('No active EPA health-based violations or PFAS MCL exceedances detected');
  }

  return {
    score,
    grade,
    status,
    summary: parts.join(' • '),
    healthViolationCount: openHealthViolations.length,
    historicalHealthViolationCount: pastHealthViolations.length,
    pfasExceedanceCount: pfasExceedances.length,
    lcrExceedanceCount: lcrExceedances.length,
  };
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
  const radiusKm = Math.max(5, Math.min(120, toNum(params.radiusKm) || 40));
  const zip = String(params.zip || '').replace(/[^0-9]/g, '').slice(0, 5);
  const state = String(params.state || '').replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 2);
  const city = String(params.city || '').replace(/[^a-zA-Z0-9 .-]/g, '').trim().slice(0, 40);

  if (lat === null || lon === null || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Valid lat and lon parameters required.' }) };
  }

  const cacheKey = `${lat.toFixed(2)}:${lon.toFixed(2)}:${Math.round(radiusKm)}:${zip}:${state}:${city.toLowerCase()}`;
  const cached = responseCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify(cached.payload) };
  }

  const geomParams =
    `geometry=${encodeURIComponent(`${lon},${lat}`)}&geometryType=esriGeometryPoint&inSR=4326` +
    `&spatialRel=esriSpatialRelIntersects&distance=${Math.round(radiusKm)}&units=esriSRUnit_Kilometer`;

  const ucmrDetectsUrl =
    `${EPA_PFAS_BASE}/1/query?where=${encodeURIComponent("Result_At_or_Above_UCMR_MRL = 'Yes'")}` +
    `&${geomParams}&outFields=*&resultRecordCount=150&f=json`;
  const ucmrSystemsUrl =
    `${EPA_PFAS_BASE}/1/query?where=1%3D1&${geomParams}` +
    `&outFields=${encodeURIComponent('F_PWS_ID,PWS_Name,State,ZIP_Codes_Served,Population_Served,Facility_Water_Type,Latitude,Longitude,UCMR_Cycle')}` +
    `&resultRecordCount=100&f=json`;
  const pfasSuperfundUrl =
    `${EPA_PFAS_BASE}/2/query?where=1%3D1&${geomParams}&outFields=*&resultRecordCount=40&f=json`;

  const sdwisFallbackUrl = zip
    ? `${EPA_SDWIS_BASE}/WATER_SYSTEM/ZIP_CODE/BEGINNING/${encodeURIComponent(zip)}/ROWS/0:8/JSON`
    : state && city
      ? `${EPA_SDWIS_BASE}/WATER_SYSTEM/STATE_CODE/${encodeURIComponent(state)}/CITY_NAME/CONTAINING/${encodeURIComponent(city.toUpperCase())}/PWS_TYPE_CODE/CWS/PWS_ACTIVITY_CODE/A/ROWS/0:8/JSON`
      : null;

  const [ucmrDetectsRes, ucmrSystemsRes, superfundRes, fallbackSysRes] = await Promise.all([
    fetchJsonWithTimeout(ucmrDetectsUrl),
    fetchJsonWithTimeout(ucmrSystemsUrl),
    fetchJsonWithTimeout(pfasSuperfundUrl),
    sdwisFallbackUrl ? fetchJsonWithTimeout(sdwisFallbackUrl) : Promise.resolve(null),
  ]);

  const pfasDetections = parseUcmr5Features(ucmrDetectsRes?.features || [], lat, lon);
  const superfundSites = parsePfasSuperfundFeatures(superfundRes?.features || [], lat, lon);

  // Deduplicate public water systems by PWSID, prioritizing closest + highest population
  const systemMap = new Map();
  const addSys = (s) => {
    if (!s.pwsid) return;
    const prev = systemMap.get(s.pwsid);
    if (!prev || (s.populationServed || 0) > (prev.populationServed || 0)) {
      systemMap.set(s.pwsid, { ...prev, ...s });
    }
  };
  for (const f of ucmrSystemsRes?.features || []) {
    const a = f?.attributes || {};
    const sLat = toNum(a.Latitude);
    const sLon = toNum(a.Longitude);
    addSys({
      pwsid: String(a.F_PWS_ID || '').trim(),
      pwsName: String(a.PWS_Name || 'Public Water System').trim(),
      state: String(a.State || '').trim(),
      zipServed: String(a.ZIP_Codes_Served || '').trim(),
      populationServed: toNum(a.Population_Served),
      waterType: String(a.Facility_Water_Type || '').trim(),
      ucmrCycle: String(a.UCMR_Cycle || '').trim(),
      lat: sLat,
      lon: sLon,
      distanceKm: sLat !== null && sLon !== null ? Number(haversineKm(lat, lon, sLat, sLon).toFixed(1)) : null,
      source: 'EPA UCMR 5',
    });
  }
  for (const d of pfasDetections) {
    addSys({
      pwsid: d.pwsid,
      pwsName: d.pwsName,
      state: d.state,
      zipServed: d.zipServed,
      populationServed: d.populationServed,
      waterType: d.waterType,
      ucmrCycle: d.ucmrCycle,
      lat: d.lat,
      lon: d.lon,
      distanceKm: d.distanceKm,
      source: 'EPA UCMR 5',
    });
  }
  if (Array.isArray(fallbackSysRes)) {
    for (const r of fallbackSysRes) {
      addSys({
        pwsid: String(r.pwsid || '').trim(),
        pwsName: String(r.pws_name || 'Public Water System').trim(),
        state: String(r.state_code || r.primacy_agency_code || '').trim(),
        zipServed: String(r.zip_code || '').trim(),
        populationServed: toNum(r.population_served_count),
        waterType: String(r.gw_sw_code || '').trim(),
        ucmrCycle: '',
        lat,
        lon,
        distanceKm: null,
        source: 'EPA SDWIS',
      });
    }
  }

  const systems = [...systemMap.values()]
    .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999) || (b.populationServed || 0) - (a.populationServed || 0))
    .slice(0, 6);

  // Fetch SDWIS violations & Lead/Copper 90th-percentile samples for top 4 utilities
  const topPwsids = systems.slice(0, 4).map((s) => s.pwsid).filter(Boolean);
  const sdwisResults = await Promise.all(
    topPwsids.map(async (pwsid) => {
      const [violJson, lcrJson] = await Promise.all([
        fetchJsonWithTimeout(`${EPA_SDWIS_BASE}/VIOLATION/PWSID/${encodeURIComponent(pwsid)}/ROWS/0:25/JSON`, 6500),
        fetchJsonWithTimeout(`${EPA_SDWIS_BASE}/LCR_SAMPLE_RESULT/PWSID/${encodeURIComponent(pwsid)}/ROWS/0:12/JSON`, 6500),
      ]);
      return {
        pwsid,
        violations: parseSdwisViolations(violJson, pwsid),
        lcrSamples: parseSdwisLcrSamples(lcrJson, pwsid),
      };
    })
  );

  const violations = sdwisResults.flatMap((r) => r.violations);
  const lcrSamples = sdwisResults.flatMap((r) => r.lcrSamples);
  const assessment = evaluateTapWaterSafety({ systems, pfasDetections, violations, lcrSamples, superfundSites });

  const enrichedSystems = systems.map((s) => {
    const sysViol = violations.filter((v) => v.pwsid === s.pwsid);
    const sysPfas = pfasDetections.filter((d) => d.pwsid === s.pwsid);
    const sysLcr = lcrSamples.filter((l) => l.pwsid === s.pwsid);
    return {
      ...s,
      violationCount: sysViol.length,
      healthViolationCount: sysViol.filter((v) => v.isHealthBased).length,
      pfasDetectionCount: sysPfas.length,
      pfasExceedanceCount: sysPfas.filter((d) => d.exceedsMcl).length,
      latestLeadMgL: sysLcr.find((l) => l.contaminantCode === 'PB90')?.valueMgL ?? null,
      latestCopperMgL: sysLcr.find((l) => l.contaminantCode === 'CU90')?.valueMgL ?? null,
      echoUrl: `https://echo.epa.gov/detailed-facility-report?fid=${encodeURIComponent(s.pwsid)}`,
    };
  });

  const payload = {
    isLive: Boolean(ucmrDetectsRes || ucmrSystemsRes || superfundRes || fallbackSysRes),
    sourceLabel: 'U.S. EPA SDWIS Envirofacts + EPA PFAS Analytic Tools (UCMR 5)',
    observedAtIso: new Date().toISOString(),
    lat,
    lon,
    radiusKm,
    assessment,
    systems: enrichedSystems,
    pfasDetections: pfasDetections.slice(0, 60),
    violations: violations.slice(0, 60),
    lcrSamples: lcrSamples.slice(0, 30),
    superfundSites: superfundSites.slice(0, 20),
    mclStandards: EPA_DRINKING_WATER_MCLS,
  };

  if (payload.isLive) {
    if (responseCache.size > 150) {
      const firstKey = responseCache.keys().next().value;
      if (firstKey) responseCache.delete(firstKey);
    }
    responseCache.set(cacheKey, { ts: Date.now(), payload });
  }

  return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify(payload) };
};

exports.parseUcmr5Features = parseUcmr5Features;
exports.parsePfasSuperfundFeatures = parsePfasSuperfundFeatures;
exports.parseSdwisViolations = parseSdwisViolations;
exports.parseSdwisLcrSamples = parseSdwisLcrSamples;
exports.evaluateTapWaterSafety = evaluateTapWaterSafety;
exports.EPA_DRINKING_WATER_MCLS = EPA_DRINKING_WATER_MCLS;
