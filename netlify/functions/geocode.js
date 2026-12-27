// netlify/functions/geocode.js
// Server-side CORS-friendly multi-provider geocoding & global postal/ZIP search proxy.
// Zero API keys required. Never defaults indeterminate users to any single country.
// Upstream providers fanned out in parallel:
//   1. ArcGIS World GeocodeServer findAddressCandidates (global + country-scoped when known)
//   2. ArcGIS World GeocodeServer suggest + selective magicKey resolution (for partial ZIPs/prefixes)
//   3. Photon (Komoot) limit=25
//   4. Open-Meteo Geocoding count=20
//   5. Zippopotam.us multi-country exact postal lookup (matching postal digit length/format)
//   6. Nominatim (SINGLE clean request — never concurrent double requests)

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Content-Type': 'application/json',
  'Cache-Control': 'public, max-age=300',
};

const USER_AGENT = 'SPHINX-Geocoder/1.0 (+https://sentaient.com)';
const FETCH_TIMEOUT_MS = 4200;
const RESOLVE_TIMEOUT_MS = 2800;
const CACHE_MAX_ENTRIES = 300;
const CACHE_TTL_MS = 5 * 60 * 1000;

const cache = new Map();

const ISO2_TO_ISO3 = {
  US: 'USA', CA: 'CAN', GB: 'GBR', DE: 'DEU', FR: 'FRA', IT: 'ITA', ES: 'ESP',
  MX: 'MEX', BR: 'BRA', AU: 'AUS', NZ: 'NZL', JP: 'JPN', IN: 'IND', SG: 'SGP',
  NL: 'NLD', BE: 'BEL', CH: 'CHE', AT: 'AUT', SE: 'SWE', NO: 'NOR', DK: 'DNK',
  FI: 'FIN', PT: 'PRT', PL: 'POL', CZ: 'CZE', SK: 'SVK', HU: 'HUN', IE: 'IRL',
  TR: 'TUR', RU: 'RUS', ZA: 'ZAF', AR: 'ARG', PH: 'PHL', TH: 'THA', MY: 'MYS',
  PK: 'PAK', KR: 'KOR', CN: 'CHN', TW: 'TWN', HK: 'HKG', ID: 'IDN', VN: 'VNM',
  AE: 'ARE', SA: 'SAU', IL: 'ISR', EC: 'ECU', CO: 'COL', CL: 'CHL', PE: 'PER',
  GR: 'GRC', RO: 'ROU', BG: 'BGR', HR: 'HRV', SI: 'SVN', UA: 'UKR', NG: 'NGA',
  KE: 'KEN', EG: 'EGY', MA: 'MAR', PR: 'PRI', DO: 'DOM', LU: 'LUX', IS: 'ISL',
  LT: 'LTU', LV: 'LVA', EE: 'EST', BD: 'BGD', LK: 'LKA', NP: 'NPL', QA: 'QAT',
  KW: 'KWT', JO: 'JOR', LB: 'LBN', UY: 'URY', PY: 'PRY', BO: 'BOL', CR: 'CRI',
  PA: 'PAN', GT: 'GTM', VE: 'VEN', FJ: 'FJI', GH: 'GHA', ET: 'ETH', TZ: 'TZA',
  DZ: 'DZA', TN: 'TUN', RS: 'SRB', BA: 'BIH', MK: 'MKD', AL: 'ALB', MD: 'MDA',
  BY: 'BLR', KZ: 'KAZ', GE: 'GEO', AM: 'ARM', AZ: 'AZE', UZ: 'UZB', CY: 'CYP',
  MT: 'MLT', MC: 'MCO', LI: 'LIE', AD: 'AND', SM: 'SMR', MO: 'MAC',
};

const ISO3_TO_ISO2 = Object.entries(ISO2_TO_ISO3).reduce((acc, [iso2, iso3]) => {
  acc[iso3] = iso2;
  return acc;
}, {});

const ISO_TO_COUNTRY_NAME = {
  US: 'United States', CA: 'Canada', GB: 'United Kingdom', DE: 'Germany', FR: 'France',
  IT: 'Italy', ES: 'Spain', MX: 'Mexico', BR: 'Brazil', AU: 'Australia', NZ: 'New Zealand',
  JP: 'Japan', IN: 'India', SG: 'Singapore', NL: 'Netherlands', BE: 'Belgium',
  CH: 'Switzerland', AT: 'Austria', SE: 'Sweden', NO: 'Norway', DK: 'Denmark',
  FI: 'Finland', PT: 'Portugal', PL: 'Poland', CZ: 'Czechia', SK: 'Slovakia',
  HU: 'Hungary', IE: 'Ireland', TR: 'Turkey', RU: 'Russia', ZA: 'South Africa',
  AR: 'Argentina', PH: 'Philippines', TH: 'Thailand', MY: 'Malaysia', PK: 'Pakistan',
  KR: 'South Korea', CN: 'China', TW: 'Taiwan', HK: 'Hong Kong', ID: 'Indonesia',
  VN: 'Vietnam', AE: 'United Arab Emirates', SA: 'Saudi Arabia', IL: 'Israel',
  EC: 'Ecuador', CO: 'Colombia', CL: 'Chile', PE: 'Peru', GR: 'Greece', RO: 'Romania',
  BG: 'Bulgaria', HR: 'Croatia', SI: 'Slovenia', UA: 'Ukraine', NG: 'Nigeria',
  KE: 'Kenya', EG: 'Egypt', MA: 'Morocco', PR: 'Puerto Rico', DO: 'Dominican Republic',
  LU: 'Luxembourg', IS: 'Iceland', LT: 'Lithuania', LV: 'Latvia', EE: 'Estonia',
  BD: 'Bangladesh', LK: 'Sri Lanka', NP: 'Nepal', QA: 'Qatar', KW: 'Kuwait',
  JO: 'Jordan', LB: 'Lebanon', UY: 'Uruguay', PY: 'Paraguay', BO: 'Bolivia',
  CR: 'Costa Rica', PA: 'Panama', GT: 'Guatemala', VE: 'Venezuela', FJ: 'Fiji',
};

const COUNTRY_NAME_TO_ISO2 = Object.entries(ISO_TO_COUNTRY_NAME).reduce((acc, [iso2, name]) => {
  acc[name.toLowerCase()] = iso2;
  return acc;
}, {
  'united states of america': 'US',
  usa: 'US',
  'u.s.': 'US',
  'u.s.a.': 'US',
  uk: 'GB',
  england: 'GB',
  scotland: 'GB',
  wales: 'GB',
  'northern ireland': 'GB',
  'czech republic': 'CZ',
  brasil: 'BR',
  deutschland: 'DE',
  holland: 'NL',
});

const ZIPPOPOTAM_SUPPORTED = new Set([
  'US', 'CA', 'GB', 'DE', 'FR', 'ES', 'IT', 'NL', 'BE', 'CH', 'AT',
  'SE', 'NO', 'DK', 'FI', 'PT', 'PL', 'CZ', 'SK', 'HU', 'HR', 'SI',
  'LU', 'TR', 'RU', 'IS', 'LT', 'LV', 'MX', 'BR', 'AR', 'PR', 'DO',
  'AU', 'NZ', 'JP', 'IN', 'PK', 'BD', 'LK', 'MY', 'PH', 'TH', 'ZA',
  'IE',
]);

const FIVE_DIGIT_ZIPPO_COUNTRIES = ['US', 'DE', 'FR', 'IT', 'ES', 'MX', 'FI', 'TR', 'TH', 'MY', 'PK'];
const FOUR_DIGIT_ZIPPO_COUNTRIES = ['AU', 'AT', 'BE', 'CH', 'DK', 'HU', 'NO', 'NZ', 'ZA', 'AR', 'PH'];
const SIX_DIGIT_ZIPPO_COUNTRIES = ['IN', 'RU'];

function iso2ToIso3(raw) {
  if (!raw) return null;
  const clean = String(raw).trim().toUpperCase();
  if (/^[A-Z]{3}$/.test(clean) && ISO3_TO_ISO2[clean]) return clean;
  if (clean === 'UK') return 'GBR';
  return ISO2_TO_ISO3[clean] || null;
}

function iso3ToIso2(raw) {
  if (!raw) return undefined;
  const clean = String(raw).trim();
  if (!clean) return undefined;
  const upper = clean.toUpperCase();
  if (upper === 'UK') return 'GB';
  if (/^[A-Z]{2}$/.test(upper)) return upper;
  if (/^[A-Z]{3}$/.test(upper) && ISO3_TO_ISO2[upper]) return ISO3_TO_ISO2[upper];
  return COUNTRY_NAME_TO_ISO2[clean.toLowerCase()];
}

function normalizeCountryParam(raw) {
  const iso2 = iso3ToIso2(raw);
  return iso2 && /^[A-Z]{2}$/.test(iso2) ? iso2 : null;
}

function normText(v) {
  return String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function haversineApproxDeg(lat1, lon1, lat2, lon2) {
  const dLat = lat1 - lat2;
  const dLon = lon1 - lon2;
  return Math.sqrt(dLat * dLat + dLon * dLon);
}

function detectPostalInfo(query, countryIso2) {
  const clean = String(query || '').trim();
  const cc = normalizeCountryParam(countryIso2);

  const caFull = clean.match(/^([A-Za-z]\d[A-Za-z])\s?(\d[A-Za-z]\d)$/);
  if (caFull) return { isPostal: true, isPrefix: false, code: caFull[1].toUpperCase(), country: 'CA' };

  const ukFull = clean.match(/^([A-Za-z]{1,2}\d[A-Za-z\d]?)\s?\d[A-Za-z]{2}$/);
  if (ukFull) return { isPostal: true, isPrefix: false, code: ukFull[1].toUpperCase(), country: 'GB' };

  const nlFull = clean.match(/^(\d{4})\s?[A-Za-z]{2}$/);
  if (nlFull) return { isPostal: true, isPrefix: false, code: nlFull[1], country: 'NL' };

  if (/^[A-Za-z]\d{2}\s?[A-Za-z0-9]{4}$/.test(clean)) {
    return { isPostal: true, isPrefix: false, code: clean.toUpperCase(), country: 'IE' };
  }
  if (/^\d{5}-\d{3}$/.test(clean)) return { isPostal: true, isPrefix: false, code: clean, country: 'BR' };
  if (/^\d{3}-\d{4}$/.test(clean)) return { isPostal: true, isPrefix: false, code: clean, country: 'JP' };
  if (/^\d{2}-\d{3}$/.test(clean)) return { isPostal: true, isPrefix: false, code: clean, country: 'PL' };
  if (/^\d{4}-\d{3}$/.test(clean)) return { isPostal: true, isPrefix: false, code: clean, country: 'PT' };

  const usPlus4 = clean.match(/^(\d{5})-\d{4}$/);
  if (usPlus4) return { isPostal: true, isPrefix: false, code: usPlus4[1], country: 'US' };

  if (/^\d{4,6}$/.test(clean) || /^\d{3}\s\d{2}$/.test(clean)) {
    return { isPostal: true, isPrefix: false, code: clean, country: cc };
  }
  if (/^\d{3}$/.test(clean)) {
    return { isPostal: true, isPrefix: true, code: clean, country: cc };
  }
  if (/^[A-Za-z]{1,2}\d[A-Za-z\d]?$/.test(clean) && !/^\d/.test(clean)) {
    return { isPostal: true, isPrefix: true, code: clean.toUpperCase(), country: 'GB' };
  }
  if (/^[A-Za-z]\d[A-Za-z]$/.test(clean)) {
    return { isPostal: true, isPrefix: true, code: clean.toUpperCase(), country: 'CA' };
  }
  return { isPostal: false, isPrefix: false, code: clean, country: cc };
}

function selectZippopotamCountries(query, countryIso2) {
  const clean = String(query || '').trim();
  const cc = normalizeCountryParam(countryIso2);
  const info = detectPostalInfo(clean, cc);
  if (!info.isPostal) return { code: clean, countries: [] };

  const addUnique = (arr, code) => {
    if (code && ZIPPOPOTAM_SUPPORTED.has(code) && !arr.includes(code)) {
      arr.push(code);
    }
  };

  // Format-specific codes
  if (
    /^([A-Za-z]\d[A-Za-z])\s?(\d[A-Za-z]\d)$/.test(clean) ||
    /^[A-Za-z]\d[A-Za-z]$/.test(clean)
  ) {
    return { code: info.code, countries: ['CA'] };
  }
  if (
    /^([A-Za-z]{1,2}\d[A-Za-z\d]?)\s?\d[A-Za-z]{2}$/.test(clean) ||
    (/^[A-Za-z]{1,2}\d[A-Za-z\d]?$/.test(clean) && !/^\d/.test(clean))
  ) {
    return { code: info.code, countries: ['GB'] };
  }
  if (/^(\d{4})\s?[A-Za-z]{2}$/.test(clean)) return { code: info.code, countries: ['NL'] };
  if (/^\d{5}-\d{3}$/.test(clean)) return { code: info.code, countries: ['BR'] };
  if (/^\d{3}-\d{4}$/.test(clean)) return { code: info.code, countries: ['JP'] };
  if (/^\d{2}-\d{3}$/.test(clean)) return { code: info.code, countries: ['PL'] };
  if (/^\d{4}-\d{3}$/.test(clean)) return { code: info.code, countries: ['PT'] };
  if (/^(\d{5})-\d{4}$/.test(clean)) return { code: info.code, countries: ['US'] };
  if (/^[A-Za-z]\d{2}\s?[A-Za-z0-9]{4}$/.test(clean)) return { code: info.code, countries: [] };

  const countries = [];
  if (/^\d{5}$/.test(clean)) {
    addUnique(countries, cc);
    for (const c of FIVE_DIGIT_ZIPPO_COUNTRIES) addUnique(countries, c);
    return { code: clean, countries };
  }
  if (/^\d{4}$/.test(clean)) {
    addUnique(countries, cc);
    for (const c of FOUR_DIGIT_ZIPPO_COUNTRIES) addUnique(countries, c);
    return { code: clean, countries };
  }
  if (/^\d{6}$/.test(clean)) {
    addUnique(countries, cc);
    for (const c of SIX_DIGIT_ZIPPO_COUNTRIES) addUnique(countries, c);
    return { code: clean, countries };
  }
  if (/^\d{3}\s\d{2}$/.test(clean)) {
    addUnique(countries, cc);
    for (const c of ['CZ', 'SK', 'SE']) addUnique(countries, c);
    return { code: clean, countries };
  }
  return { code: info.code, countries: [] };
}

function parseArcGisCandidate(candidate, idx, postalInfo, tag = 'global') {
  if (!candidate || typeof candidate !== 'object') return null;
  const lat = Number(candidate.location?.y);
  const lon = Number(candidate.location?.x);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  const attrs = candidate.attributes || {};
  const countryCode = iso3ToIso2(attrs.Country);
  const country = (countryCode && ISO_TO_COUNTRY_NAME[countryCode]) || attrs.Country || undefined;
  const city = String(attrs.City || '').trim() || undefined;
  const state = String(attrs.Region || attrs.RegionAbbr || '').trim() || undefined;
  const stateAbbr = String(attrs.RegionAbbr || attrs.Region || '').trim() || undefined;
  const postcode = String(attrs.Postal || '').trim() || undefined;
  const addrType = String(attrs.Addr_type || '').toLowerCase();
  const matchAddr = String(candidate.address || attrs.Match_addr || '').trim();
  const placeName = String(attrs.PlaceName || '').trim();

  const isPostalType =
    addrType === 'postal' ||
    addrType === 'postalext' ||
    addrType === 'postalloc' ||
    Boolean(postalInfo?.isPostal && postcode && normText(postcode).startsWith(normText(postalInfo.code)));

  let name = matchAddr || placeName || postcode || 'Unknown';
  if (isPostalType && postcode) {
    const cityState = [city, stateAbbr && stateAbbr.length <= 3 ? stateAbbr : state].filter(Boolean).join(', ');
    if (cityState) {
      name = `${cityState} ${postcode}`;
    } else if (matchAddr) {
      name = matchAddr;
    } else {
      name = `${postcode}${country ? ` (${country})` : ''}`;
    }
  } else if (placeName) {
    name = placeName;
  }

  const contextParts = [];
  if (city && !name.toLowerCase().includes(city.toLowerCase())) contextParts.push(city);
  if (state && !contextParts.includes(state)) contextParts.push(state);
  if (country && !contextParts.includes(country)) contextParts.push(country);
  if (postcode && !name.includes(postcode)) contextParts.push(postcode);
  const context = contextParts.join(', ') || String(attrs.Place_addr || matchAddr || '');

  let category = 'location';
  let icon = '📍';
  let zoom = 14;
  if (isPostalType) {
    category = 'postal';
    icon = '📮';
    zoom = 12;
  } else if (addrType === 'locality' || addrType === 'subregion' || addrType === 'region') {
    category = 'city';
    icon = '🏙️';
    zoom = 12;
  }

  return {
    id: `arcgis-${tag}-${idx}-${postcode || normText(matchAddr).slice(0, 16) || `${lat.toFixed(4)}_${lon.toFixed(4)}`}`,
    name,
    context,
    lat,
    lon,
    city,
    state,
    country,
    countryCode,
    postcode,
    category,
    icon,
    zoom,
    source: 'arcgis',
  };
}

function isPostalLikeName(name) {
  const s = String(name || '').trim();
  return (
    /^\d{4,6}$/.test(s) ||
    /^\d{2,5}[-\s]\d{2,4}$/.test(s) ||
    /^[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}$/i.test(s) ||
    /^[A-Z]\d[A-Z]\s?\d[A-Z]\d$/i.test(s)
  );
}

function classifyPhotonCategory(props, name) {
  const nameLower = String(name || '').toLowerCase();
  const osmKey = String(props?.osm_key || '').toLowerCase();
  const osmVal = String(props?.osm_value || '').toLowerCase();
  if (
    (osmKey === 'boundary' && osmVal === 'postal_code') ||
    osmVal === 'postcode' ||
    isPostalLikeName(name)
  ) {
    return { category: 'postal', icon: '📮', zoom: 12 };
  }
  if (osmKey === 'water' || osmVal === 'lake' || osmVal === 'reservoir' || nameLower.includes('lake') || nameLower.includes('reservoir')) {
    return { category: 'lake', icon: '🌊', zoom: 12 };
  }
  if (osmVal === 'winter_sports' || osmKey === 'aerialway' || nameLower.includes('ski') || nameLower.includes('resort')) {
    return { category: 'ski_resort', icon: '⛷️', zoom: 13.5 };
  }
  if (osmKey === 'natural' && osmVal === 'peak') return { category: 'mountain', icon: '🏔️', zoom: 13 };
  if (osmKey === 'place') return { category: 'city', icon: '🏙️', zoom: 12 };
  return { category: 'location', icon: '📍', zoom: 14 };
}

function classifyNominatimCategory(item, isPostalQuery) {
  const type = String(item?.type || '').toLowerCase();
  const cls = String(item?.class || '').toLowerCase();
  if (isPostalQuery || type === 'postcode' || cls === 'boundary') return { category: 'postal', icon: '📮', zoom: 12 };
  if (cls === 'natural' && type === 'peak') return { category: 'mountain', icon: '🏔️', zoom: 13 };
  if (cls === 'natural' && type === 'water') return { category: 'lake', icon: '🌊', zoom: 12 };
  if (cls === 'place') return { category: 'city', icon: '🏙️', zoom: 12 };
  return { category: 'location', icon: '📍', zoom: 14 };
}

async function fetchJsonSafe(url, timeoutMs = FETCH_TIMEOUT_MS, headers = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': USER_AGENT,
        ...headers,
      },
    });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (ct && !ct.includes('json')) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function richnessScore(s) {
  let score = 0;
  if (s.source === 'zippopotam') score += 5;
  if (s.source === 'arcgis') score += 5;
  if (s.city) score += 2;
  if (s.state) score += 2;
  if (s.postcode) score += 2;
  if (s.countryCode) score += 1;
  if (s.context && s.context.length > 6) score += 1;
  return score;
}

function rankAndDeduplicate(suggestions, query, inferredCountry, biasLat, biasLon, limit) {
  const cleanQuery = String(query || '').trim().toLowerCase();
  const inferred = normalizeCountryParam(inferredCountry);
  const postalInfo = detectPostalInfo(query, inferred);
  const codeNorm = normText(postalInfo.code);
  const hasBias = Number.isFinite(biasLat) && Number.isFinite(biasLon);

  const scoreItem = (s) => {
    let score = 0;
    const itemCc = iso3ToIso2(s.countryCode) || iso3ToIso2(s.country);
    const nameLower = String(s.name || '').toLowerCase();
    const postNorm = normText(s.postcode);
    const nameNorm = normText(s.name);
    const matchesInferred = Boolean(inferred && itemCc && itemCc === inferred);

    const isExactPostal =
      postalInfo.isPostal &&
      codeNorm.length > 0 &&
      (postNorm === codeNorm ||
        (s.postcode && String(s.postcode).toLowerCase().startsWith(`${postalInfo.code.toLowerCase()}-`)));
    const isPrefixPostal =
      postalInfo.isPostal &&
      codeNorm.length > 0 &&
      !isExactPostal &&
      (postNorm.startsWith(codeNorm) || nameNorm.includes(codeNorm));

    if (inferred) {
      if (isExactPostal && matchesInferred) score += 600;
      else if (isPrefixPostal && matchesInferred) score += 420;
      else if (isExactPostal) score += 260;
      else if (isPrefixPostal) score += 190;
      else if (matchesInferred) score += 140;
    } else {
      if (isExactPostal) score += 260;
      else if (isPrefixPostal) score += 190;
    }

    if (s.source === 'zippopotam' && (!inferred || matchesInferred)) score += 50;
    if (s.source === 'arcgis') score += 35;

    if (nameLower === cleanQuery || (s.postcode && String(s.postcode).toLowerCase() === cleanQuery)) {
      score += 120;
    } else if (nameLower.startsWith(cleanQuery) || (s.postcode && String(s.postcode).toLowerCase().startsWith(cleanQuery))) {
      score += 60;
    } else if (nameLower.includes(cleanQuery)) {
      score += 25;
    }

    if (hasBias && Number.isFinite(s.lat) && Number.isFinite(s.lon)) {
      const distDeg = haversineApproxDeg(s.lat, s.lon, biasLat, biasLon);
      if (distDeg < 15) {
        score += Math.round(80 * (1 - distDeg / 15));
      }
    }

    if (s.population && s.population > 0) {
      score += Math.min(50, Math.round(Math.log10(s.population) * 8));
    }

    return score;
  };

  const kept = [];
  for (const item of suggestions) {
    if (!item || !Number.isFinite(item.lat) || !Number.isFinite(item.lon)) continue;
    const itemCc = iso3ToIso2(item.countryCode) || iso3ToIso2(item.country);
    const normalized = { ...item, countryCode: itemCc };
    const nName = normText(normalized.name);
    const nPost = normText(normalized.postcode);
    const nState = normText(normalized.state);

    const dupIdx = kept.findIndex((existing) => {
      const sameCountry =
        existing.countryCode && normalized.countryCode
          ? existing.countryCode === normalized.countryCode
          : !existing.countryCode && !normalized.countryCode;
      if (!sameCountry) return false;

      const distDeg = haversineApproxDeg(existing.lat, existing.lon, normalized.lat, normalized.lon);
      const eName = normText(existing.name);
      const ePost = normText(existing.postcode);
      const eState = normText(existing.state);

      if (
        existing.category === 'postal' &&
        normalized.category === 'postal' &&
        ePost &&
        nPost &&
        ePost === nPost &&
        distDeg < 0.03
      ) {
        return true;
      }
      if (eName && nName && eName === nName && distDeg < 0.015) return true;
      if (distDeg < 0.0012 && existing.category === normalized.category) return true;
      if (eName && nName && eName === nName && eState && nState && eState === nState && existing.category === normalized.category) {
        return true;
      }
      return false;
    });

    if (dupIdx === -1) {
      kept.push(normalized);
    } else if (richnessScore(normalized) > richnessScore(kept[dupIdx])) {
      kept[dupIdx] = normalized;
    }
  }

  return kept
    .map((item) => ({ item, score: scoreItem(item) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.item);
}

function getCache(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  cache.delete(key);
  cache.set(key, entry);
  return entry.data;
}

function setCache(key, data) {
  if (cache.size >= CACHE_MAX_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, { ts: Date.now(), data });
}

exports.iso2ToIso3 = iso2ToIso3;
exports.iso3ToIso2 = iso3ToIso2;
exports.parseArcGisCandidate = parseArcGisCandidate;
exports.selectZippopotamCountries = selectZippopotamCountries;
exports.detectPostalInfo = detectPostalInfo;

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: CORS_HEADERS, body: '' };
  }

  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      headers: CORS_HEADERS,
      body: JSON.stringify({ ok: false, error: 'Method not allowed' }),
    };
  }

  const params = event.queryStringParameters || {};
  const q = String(params.q || '').trim().slice(0, 160);
  if (!q) {
    return {
      statusCode: 400,
      headers: CORS_HEADERS,
      body: JSON.stringify({ ok: false, error: 'Missing required query parameter: q', results: [] }),
    };
  }

  const countryParam = normalizeCountryParam(params.country);
  const rawLat = params.lat !== undefined && params.lat !== '' ? Number(params.lat) : NaN;
  const rawLon = params.lon !== undefined && params.lon !== '' ? Number(params.lon) : NaN;
  const hasBias = Number.isFinite(rawLat) && Number.isFinite(rawLon);
  const biasLat = hasBias ? rawLat : undefined;
  const biasLon = hasBias ? rawLon : undefined;

  const rawLimit = params.limit !== undefined ? Number(params.limit) : 20;
  const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(30, Math.round(rawLimit))) : 20;

  const latBucket = hasBias ? biasLat.toFixed(2) : '';
  const lonBucket = hasBias ? biasLon.toFixed(2) : '';
  const cacheKey = `${q.toLowerCase()}|${countryParam || ''}|${latBucket}|${lonBucket}|${limit}`;

  const cached = getCache(cacheKey);
  if (cached) {
    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify({ ...cached, cached: true }),
    };
  }

  const postalInfo = detectPostalInfo(q, countryParam);
  const effectiveCountry = countryParam || postalInfo.country || null;
  const effectiveIso3 = iso2ToIso3(effectiveCountry);
  const collected = [];
  const arcGisTextsSeen = new Set();
  const suggestScoped = [];
  const suggestGlobal = [];
  const tasks = [];

  const arcLocParam = hasBias ? `&location=${biasLon.toFixed(4)},${biasLat.toFixed(4)}` : '';
  const arcOutFields = 'Match_addr,Place_addr,City,Region,RegionAbbr,Country,Postal,Addr_type,PlaceName';

  // 1. ArcGIS findAddressCandidates (global)
  const arcGlobalUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?SingleLine=${encodeURIComponent(q)}&maxLocations=20&outFields=${arcOutFields}${arcLocParam}&f=json`;
  tasks.push(
    fetchJsonSafe(arcGlobalUrl, FETCH_TIMEOUT_MS).then((data) => {
      if (!data || !Array.isArray(data.candidates)) return;
      data.candidates.forEach((c, idx) => {
        const parsed = parseArcGisCandidate(c, idx, postalInfo, 'global');
        if (!parsed) return;
        collected.push(parsed);
        arcGisTextsSeen.add(normText(c.address));
        arcGisTextsSeen.add(normText(parsed.name));
      });
    })
  );

  // 2. ArcGIS findAddressCandidates (country-scoped when inferred/format country known)
  if (effectiveIso3) {
    const arcLocalUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?SingleLine=${encodeURIComponent(q)}&countryCode=${effectiveIso3}&maxLocations=15&outFields=${arcOutFields}${arcLocParam}&f=json`;
    tasks.push(
      fetchJsonSafe(arcLocalUrl, FETCH_TIMEOUT_MS).then((data) => {
        if (!data || !Array.isArray(data.candidates)) return;
        data.candidates.forEach((c, idx) => {
          const parsed = parseArcGisCandidate(c, idx, postalInfo, 'local');
          if (!parsed) return;
          collected.push(parsed);
          arcGisTextsSeen.add(normText(c.address));
          arcGisTextsSeen.add(normText(parsed.name));
        });
      })
    );
  }

  // 3. ArcGIS suggest (global + country-scoped for prefix/partial ZIP expansion)
  const arcSuggestGlobalUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/suggest?text=${encodeURIComponent(q)}&maxSuggestions=15${arcLocParam}&f=json`;
  tasks.push(
    fetchJsonSafe(arcSuggestGlobalUrl, FETCH_TIMEOUT_MS).then((data) => {
      if (data && Array.isArray(data.suggestions)) {
        for (const s of data.suggestions) {
          if (s && s.text && s.magicKey) suggestGlobal.push(s);
        }
      }
    })
  );
  if (effectiveIso3) {
    const arcSuggestLocalUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/suggest?text=${encodeURIComponent(q)}&countryCode=${effectiveIso3}&maxSuggestions=15${arcLocParam}&f=json`;
    tasks.push(
      fetchJsonSafe(arcSuggestLocalUrl, FETCH_TIMEOUT_MS).then((data) => {
        if (data && Array.isArray(data.suggestions)) {
          for (const s of data.suggestions) {
            if (s && s.text && s.magicKey) suggestScoped.push(s);
          }
        }
      })
    );
  }

  // 4. Photon (Komoot) limit=25
  const photonBias = hasBias ? `&lat=${biasLat.toFixed(4)}&lon=${biasLon.toFixed(4)}` : '';
  const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=25&lang=en${photonBias}`;
  tasks.push(
    fetchJsonSafe(photonUrl, FETCH_TIMEOUT_MS).then((data) => {
      if (!data || !Array.isArray(data.features)) return;
      data.features.forEach((f, idx) => {
        const props = f.properties || {};
        const coords = f.geometry?.coordinates || [];
        const lon = Number(coords[0]);
        const lat = Number(coords[1]);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
        const name = String(props.name || props.street || props.city || props.postcode || 'Unknown');
        const cls = classifyPhotonCategory(props, name);
        const cc = iso3ToIso2(props.countrycode) || iso3ToIso2(props.country);
        const context = [props.city, props.state, props.country, props.postcode].filter(Boolean).join(', ');
        const postcode = props.postcode || (cls.category === 'postal' && isPostalLikeName(name) ? name : undefined);
        collected.push({
          id: `photon-${idx}-${props.osm_id || `${lat.toFixed(4)}_${lon.toFixed(4)}`}`,
          name,
          context,
          lat,
          lon,
          city: props.city || props.town || props.village || undefined,
          state: props.state || undefined,
          country: props.country || (cc ? ISO_TO_COUNTRY_NAME[cc] : undefined),
          countryCode: cc,
          postcode,
          category: cls.category,
          icon: cls.icon,
          zoom: cls.zoom,
          source: 'photon',
        });
      });
    })
  );

  // 5. Open-Meteo Geocoding count=20
  const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=20&language=en&format=json`;
  tasks.push(
    fetchJsonSafe(omUrl, FETCH_TIMEOUT_MS).then((data) => {
      if (!data || !Array.isArray(data.results)) return;
      for (const r of data.results) {
        const lat = Number(r.latitude);
        const lon = Number(r.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
        const cc = iso3ToIso2(r.country_code);
        const country = r.country || (cc ? ISO_TO_COUNTRY_NAME[cc] : undefined);
        const postcode = Array.isArray(r.postcodes) && r.postcodes[0] ? String(r.postcodes[0]) : undefined;
        collected.push({
          id: `om-${r.id || `${lat.toFixed(4)}_${lon.toFixed(4)}`}`,
          name: postcode && postalInfo.isPostal ? `${r.name}${r.admin1 ? `, ${r.admin1}` : ''} ${postcode}` : String(r.name || ''),
          context: [r.admin2, r.admin1, country].filter(Boolean).join(', '),
          lat,
          lon,
          city: r.name || undefined,
          state: r.admin1 || undefined,
          country,
          countryCode: cc,
          postcode,
          category: postcode && postalInfo.isPostal ? 'postal' : 'city',
          icon: postcode && postalInfo.isPostal ? '📮' : '🏙️',
          zoom: 12,
          source: 'open_meteo',
          population: Number(r.population) || undefined,
        });
      }
    })
  );

  // 6. Multi-country Zippopotam.us (exact postal lookup, zero browser 404 console spam)
  const zippoPlan = selectZippopotamCountries(q, effectiveCountry);
  for (const cc of zippoPlan.countries) {
    const zipUrl = `https://api.zippopotam.us/${cc.toLowerCase()}/${encodeURIComponent(zippoPlan.code)}`;
    tasks.push(
      fetchJsonSafe(zipUrl, FETCH_TIMEOUT_MS).then((data) => {
        if (!data || !Array.isArray(data.places)) return;
        const countryName = data.country || ISO_TO_COUNTRY_NAME[cc] || cc;
        const postcode = String(data['post code'] || zippoPlan.code);
        data.places.forEach((place, idx) => {
          const lat = Number(place.latitude);
          const lon = Number(place.longitude);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
          const city = String(place['place name'] || '').trim();
          const stateAbbr = String(place['state abbreviation'] || '').trim();
          const stateFull = String(place.state || stateAbbr || '').trim();
          const titleParts = [city, stateAbbr].filter(Boolean).join(', ');
          const displayName = titleParts ? `${titleParts} ${postcode}` : `${postcode} (${countryName})`;
          const context = [city, stateFull, countryName].filter(Boolean).join(', ');
          collected.push({
            id: `zippo-${cc}-${postcode}-${idx}`,
            name: displayName,
            context,
            lat,
            lon,
            city: city || undefined,
            state: stateFull || undefined,
            country: countryName,
            countryCode: cc,
            postcode,
            category: 'postal',
            icon: '📮',
            zoom: 12,
            source: 'zippopotam',
          });
        });
      })
    );
  }

  // 7. Nominatim (SINGLE clean request — never 2 concurrent requests)
  const nomUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=jsonv2&addressdetails=1&limit=15`;
  tasks.push(
    fetchJsonSafe(nomUrl, FETCH_TIMEOUT_MS).then((data) => {
      if (!Array.isArray(data)) return;
      for (const item of data) {
        const lat = Number(item.lat);
        const lon = Number(item.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
        const addr = item.address || {};
        const cc = iso3ToIso2(addr.country_code);
        const country = addr.country || (cc ? ISO_TO_COUNTRY_NAME[cc] : undefined);
        const city = addr.city || addr.town || addr.village || addr.hamlet || addr.suburb || addr.county || '';
        const state = addr.state || '';
        const postcode = addr.postcode ? String(addr.postcode) : postalInfo.isPostal ? postalInfo.code : undefined;
        const rawName = String(item.name || city || String(item.display_name || '').split(',')[0] || q);
        const display = [city, state].filter(Boolean).join(', ');
        const isPostalHit = postalInfo.isPostal || item.type === 'postcode';
        const name = isPostalHit
          ? (display ? `${display} ${postcode || postalInfo.code}` : `${postcode || postalInfo.code}${country ? ` (${country})` : ''}`)
          : rawName;
        const cls = classifyNominatimCategory(item, isPostalHit);
        collected.push({
          id: `nom-${item.place_id || `${lat.toFixed(4)}_${lon.toFixed(4)}`}`,
          name,
          context: [addr.county, state, country, !isPostalHit ? postcode : ''].filter(Boolean).join(', ') || String(item.display_name || ''),
          lat,
          lon,
          city: city || undefined,
          state: state || undefined,
          country,
          countryCode: cc,
          postcode,
          category: cls.category,
          icon: cls.icon,
          zoom: cls.zoom,
          source: 'nominatim',
        });
      }
    })
  );

  await Promise.allSettled(tasks);

  // Resolve up to 10 distinct ArcGIS suggest entries (up to 6 country-scoped + up to 6 global)
  const toResolve = [];
  const chosenTexts = new Set();
  const addSuggestCandidate = (s, tag, maxForPool, poolAdded) => {
    if (poolAdded >= maxForPool || toResolve.length >= 10) return poolAdded;
    const key = normText(s.text);
    if (!key || arcGisTextsSeen.has(key) || chosenTexts.has(key)) return poolAdded;
    chosenTexts.add(key);
    toResolve.push({ ...s, tag });
    return poolAdded + 1;
  };
  let scopedCount = 0;
  for (const s of suggestScoped) {
    scopedCount = addSuggestCandidate(s, 'sug-local', 6, scopedCount);
  }
  let globalCount = 0;
  for (const s of suggestGlobal) {
    globalCount = addSuggestCandidate(s, 'sug-global', 6, globalCount);
  }

  if (toResolve.length > 0) {
    const resolveTasks = toResolve.map((s, idx) => {
      const resolveUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?SingleLine=${encodeURIComponent(s.text)}&magicKey=${encodeURIComponent(s.magicKey)}&maxLocations=1&outFields=${arcOutFields}&f=json`;
      return fetchJsonSafe(resolveUrl, RESOLVE_TIMEOUT_MS).then((data) => {
        const cand = data && Array.isArray(data.candidates) ? data.candidates[0] : null;
        if (!cand) return;
        const parsed = parseArcGisCandidate(cand, idx, postalInfo, s.tag);
        if (parsed) collected.push(parsed);
      });
    });
    await Promise.allSettled(resolveTasks);
  }

  const results = rankAndDeduplicate(collected, q, effectiveCountry, biasLat, biasLon, limit);
  const payload = {
    ok: true,
    query: q,
    country: effectiveCountry,
    count: results.length,
    cached: false,
    results,
  };
  if (results.length > 0) {
    setCache(cacheKey, payload);
  }

  return {
    statusCode: 200,
    headers: CORS_HEADERS,
    body: JSON.stringify(payload),
  };
};
