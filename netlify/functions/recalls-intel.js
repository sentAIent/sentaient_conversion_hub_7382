// netlify/functions/recalls-intel.js
// Server-side proxy for U.S. FDA openFDA Food, Water & Drug Enforcement Recalls.
// Returns ongoing recalls filtered by user state + nationwide distribution with hazard tagging.

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=900',
};

const CACHE_TTL_MS = 15 * 60 * 1000;
const cache = new Map();

const STATE_NAMES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado',
  CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas',
  KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts',
  MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
  NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico',
  NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma',
  OR: 'Oregon', PA: 'Pennsylvania', PR: 'Puerto Rico', RI: 'Rhode Island', SC: 'South Carolina',
  SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia',
  WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
};

function classifyHazardTags(reason) {
  const txt = String(reason || '').toLowerCase();
  const tags = [];
  if (/lead|arsenic|mercury|cadmium|heavy metal/.test(txt)) tags.push('Heavy Metals');
  if (/listeria|e\.?\s*coli|salmonella|botul|cronobacter|hepatitis|pathogen|bacteria/.test(txt)) tags.push('Pathogen');
  if (/undeclared|allergen|milk|peanut|tree nut|soy|wheat|egg|shellfish|sesame|sulfite/.test(txt)) tags.push('Allergen');
  if (/foreign|plastic|glass|metal fragment|rubber|wood|stone/.test(txt)) tags.push('Foreign Material');
  if (/contaminat|pfas|benzene|ethylene|nitrosamine|chemical|solvent|mold|yeast/.test(txt)) tags.push('Contamination');
  if (/water|bottled/.test(txt)) tags.push('Water');
  if (/potency|label|mislabel|dosage|subpotent|superpotent|sterility/.test(txt)) tags.push('Potency / Labeling');
  if (tags.length === 0) tags.push('Safety Recall');
  return tags;
}

function formatFdaDate(raw) {
  const s = String(raw || '').replace(/[^0-9]/g, '');
  if (s.length === 8) return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
  return String(raw || '');
}

function parseOpenFdaRecalls(raw, category = 'food') {
  const results = Array.isArray(raw?.results) ? raw.results : [];
  return results.map((r, idx) => {
    const reason = String(r.reason_for_recall || '').trim();
    const cls = String(r.classification || 'Class II').trim();
    return {
      id: String(r.recall_number || `${category}-${idx}`),
      recallNumber: String(r.recall_number || '').trim(),
      category,
      classification: cls,
      status: String(r.status || 'Ongoing').trim(),
      firm: String(r.recalling_firm || 'Unknown Firm').trim(),
      productDescription: String(r.product_description || '').trim().slice(0, 280),
      reasonForRecall: reason.slice(0, 320),
      hazardTags: classifyHazardTags(reason),
      distributionPattern: String(r.distribution_pattern || 'Unspecified').trim().slice(0, 180),
      state: String(r.state || '').trim(),
      reportDate: formatFdaDate(r.report_date),
      initiationDate: formatFdaDate(r.recall_initiation_date),
      isNationwide: /nationwide|all states|us\s*wide|throughout the u\.?s/i.test(String(r.distribution_pattern || '')),
    };
  });
}

async function fetchJsonWithTimeout(url, timeoutMs = 8000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'SPHINX-Recalls-Intel/1.0', Accept: 'application/json' },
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

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: CORS_HEADERS, body: '' };
  }
  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  const params = event.queryStringParameters || {};
  const state = String(params.state || '').replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 2);
  const stateName = STATE_NAMES[state] || '';
  const query = String(params.q || '').trim().toLowerCase();
  const limit = Math.max(5, Math.min(40, Number(params.limit || 25) || 25));

  const cacheKey = `${state || 'ALL'}:${limit}`;
  let recalls = null;
  let lastUpdated = '';
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    recalls = cached.recalls;
    lastUpdated = cached.lastUpdated;
  } else {
    const distQuery = state
      ? `status:"Ongoing"+AND+(distribution_pattern:"${state}"${stateName ? `+OR+distribution_pattern:"${encodeURIComponent(stateName)}"` : ''}+OR+distribution_pattern:"Nationwide")`
      : `status:"Ongoing"`;
    const foodUrl = `https://api.fda.gov/food/enforcement.json?search=${distQuery}&sort=report_date:desc&limit=25`;
    const drugUrl = `https://api.fda.gov/drug/enforcement.json?search=status:%22Ongoing%22&sort=report_date:desc&limit=10`;

    const [foodJson, drugJson] = await Promise.all([
      fetchJsonWithTimeout(foodUrl),
      fetchJsonWithTimeout(drugUrl),
    ]);

    const foodRecalls = parseOpenFdaRecalls(foodJson, 'food');
    const drugRecalls = parseOpenFdaRecalls(drugJson, 'drug');
    recalls = [...foodRecalls, ...drugRecalls].sort((a, b) => b.reportDate.localeCompare(a.reportDate));
    lastUpdated = String(foodJson?.meta?.last_updated || drugJson?.meta?.last_updated || new Date().toISOString().slice(0, 10));

    if (recalls.length > 0) {
      if (cache.size > 100) {
        const firstKey = cache.keys().next().value;
        if (firstKey) cache.delete(firstKey);
      }
      cache.set(cacheKey, { ts: Date.now(), recalls, lastUpdated });
    }
  }

  let filtered = recalls || [];
  if (query) {
    filtered = filtered.filter((r) =>
      `${r.firm} ${r.productDescription} ${r.reasonForRecall} ${r.hazardTags.join(' ')} ${r.distributionPattern}`
        .toLowerCase()
        .includes(query)
    );
  }
  const classICount = filtered.filter((r) => r.classification === 'Class I').length;
  const heavyMetalCount = filtered.filter((r) => r.hazardTags.includes('Heavy Metals')).length;

  return {
    statusCode: 200,
    headers: CORS_HEADERS,
    body: JSON.stringify({
      isLive: (recalls || []).length > 0,
      sourceLabel: 'U.S. FDA openFDA Enforcement API',
      stateCode: state || 'US',
      lastUpdated: lastUpdated || new Date().toISOString().slice(0, 10),
      totalCount: filtered.length,
      classICount,
      heavyMetalCount,
      recalls: filtered.slice(0, limit),
    }),
  };
};

exports.parseOpenFdaRecalls = parseOpenFdaRecalls;
exports.classifyHazardTags = classifyHazardTags;
