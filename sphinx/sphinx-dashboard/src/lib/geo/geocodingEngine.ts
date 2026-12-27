export type GeocodingCategory =
  | 'postal'
  | 'ski_resort'
  | 'lake'
  | 'mountain'
  | 'city'
  | 'location';

export interface GeocodingSuggestion {
  id: string;
  name: string;
  context: string;
  lat: number;
  lon: number;
  city?: string;
  state?: string;
  country?: string;
  countryCode?: string;
  postcode?: string;
  category: GeocodingCategory;
  icon: string;
  zoom?: number;
  source?: 'curated' | 'zippopotam' | 'nominatim' | 'photon' | 'open_meteo';
  population?: number;
  metadata?: any;
}

export interface PostalQueryInfo {
  isPostal: boolean;
  code: string;
  zippopotamCountries: string[];
  nominatimCountry: string;
}

export interface ComprehensiveSearchOptions {
  inferredCountry?: string;
  biasLat?: number;
  biasLon?: number;
  limit?: number;
  signal?: AbortSignal;
  fetchFn?: typeof fetch;
  curatedMatches?: GeocodingSuggestion[];
}

const COUNTRY_NAME_TO_ISO: Record<string, string> = {
  'united states': 'US',
  'united states of america': 'US',
  usa: 'US',
  'u.s.': 'US',
  'u.s.a.': 'US',
  canada: 'CA',
  'united kingdom': 'GB',
  uk: 'GB',
  'great britain': 'GB',
  england: 'GB',
  scotland: 'GB',
  wales: 'GB',
  ireland: 'IE',
  australia: 'AU',
  'new zealand': 'NZ',
  mexico: 'MX',
  germany: 'DE',
  deutschland: 'DE',
  france: 'FR',
  spain: 'ES',
  'españa': 'ES',
  italy: 'IT',
  italia: 'IT',
  netherlands: 'NL',
  belgium: 'BE',
  switzerland: 'CH',
  austria: 'AT',
  sweden: 'SE',
  norway: 'NO',
  denmark: 'DK',
  finland: 'FI',
  portugal: 'PT',
  poland: 'PL',
  japan: 'JP',
  'south korea': 'KR',
  korea: 'KR',
  india: 'IN',
  brazil: 'BR',
  brasil: 'BR',
  argentina: 'AR',
  chile: 'CL',
  colombia: 'CO',
  singapore: 'SG',
  'south africa': 'ZA',
  china: 'CN',
  taiwan: 'TW',
  israel: 'IL',
  turkey: 'TR',
  'türkiye': 'TR',
};

const TIMEZONE_TO_ISO: Record<string, string> = {
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
  'America/Phoenix': 'US',
  'America/Anchorage': 'US',
  'America/Juneau': 'US',
  'America/Sitka': 'US',
  'America/Yakutat': 'US',
  'America/Nome': 'US',
  'America/Adak': 'US',
  'America/Detroit': 'US',
  'America/Boise': 'US',
  'America/Menominee': 'US',
  'Pacific/Honolulu': 'US',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'America/Edmonton': 'CA',
  'America/Winnipeg': 'CA',
  'America/Halifax': 'CA',
  'America/St_Johns': 'CA',
  'America/Regina': 'CA',
  'America/Montreal': 'CA',
  'Europe/London': 'GB',
  'Europe/Dublin': 'IE',
  'Europe/Paris': 'FR',
  'Europe/Berlin': 'DE',
  'Europe/Madrid': 'ES',
  'Europe/Rome': 'IT',
  'Europe/Amsterdam': 'NL',
  'Europe/Brussels': 'BE',
  'Europe/Zurich': 'CH',
  'Europe/Vienna': 'AT',
  'Europe/Stockholm': 'SE',
  'Europe/Oslo': 'NO',
  'Europe/Copenhagen': 'DK',
  'Europe/Helsinki': 'FI',
  'Europe/Lisbon': 'PT',
  'Europe/Warsaw': 'PL',
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Australia/Brisbane': 'AU',
  'Australia/Perth': 'AU',
  'Australia/Adelaide': 'AU',
  'Pacific/Auckland': 'NZ',
  'America/Mexico_City': 'MX',
  'America/Cancun': 'MX',
  'America/Monterrey': 'MX',
  'America/Tijuana': 'MX',
  'America/Sao_Paulo': 'BR',
  'America/Argentina/Buenos_Aires': 'AR',
  'Asia/Tokyo': 'JP',
  'Asia/Seoul': 'KR',
  'Asia/Kolkata': 'IN',
  'Asia/Singapore': 'SG',
  'Africa/Johannesburg': 'ZA',
};

const ISO_TO_COUNTRY_NAME: Record<string, string> = {
  US: 'United States',
  CA: 'Canada',
  GB: 'United Kingdom',
  IE: 'Ireland',
  AU: 'Australia',
  NZ: 'New Zealand',
  MX: 'Mexico',
  DE: 'Germany',
  FR: 'France',
  ES: 'Spain',
  IT: 'Italy',
  NL: 'Netherlands',
  BE: 'Belgium',
  CH: 'Switzerland',
  AT: 'Austria',
  SE: 'Sweden',
  NO: 'Norway',
  DK: 'Denmark',
  FI: 'Finland',
  PT: 'Portugal',
  PL: 'Poland',
  JP: 'Japan',
  KR: 'South Korea',
  IN: 'India',
  BR: 'Brazil',
  AR: 'Argentina',
  SG: 'Singapore',
  ZA: 'South Africa',
};

const ZIPPOPOTAM_SUPPORTED = new Set([
  'US', 'CA', 'GB', 'DE', 'FR', 'ES', 'IT', 'NL', 'BE', 'CH', 'AT',
  'SE', 'NO', 'DK', 'FI', 'PT', 'PL', 'MX', 'BR', 'AR', 'AU', 'NZ',
  'JP', 'IN', 'ZA', 'IE',
]);

export function normalizeCountryCode(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = String(raw).trim();
  if (!trimmed) return undefined;
  const upper = trimmed.toUpperCase();
  if (upper === 'UK') return 'GB';
  if (/^[A-Z]{2}$/.test(upper)) return upper;
  const mapped = COUNTRY_NAME_TO_ISO[trimmed.toLowerCase()];
  if (mapped) return mapped;
  return undefined;
}

function inferCountryFromTimeZone(tz?: string): string | undefined {
  if (!tz) return undefined;
  if (TIMEZONE_TO_ISO[tz]) return TIMEZONE_TO_ISO[tz];
  if (
    tz.startsWith('US/') ||
    tz.startsWith('America/Indiana/') ||
    tz.startsWith('America/Kentucky/') ||
    tz.startsWith('America/North_Dakota/')
  ) {
    return 'US';
  }
  if (tz.startsWith('Australia/')) return 'AU';
  if (tz.startsWith('Canada/')) return 'CA';
  return undefined;
}

function inferCountryFromCoords(lat?: number, lon?: number): string | undefined {
  if (typeof lat !== 'number' || typeof lon !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lon)) {
    return undefined;
  }
  // Rough CONUS, Alaska, Hawaii bounding boxes
  const inConus = lat >= 24.4 && lat <= 49.4 && lon >= -125.0 && lon <= -66.9;
  const inAlaska = lat >= 51.2 && lat <= 71.5 && lon >= -179.9 && lon <= -129.9;
  const inHawaii = lat >= 18.8 && lat <= 22.3 && lon >= -160.5 && lon <= -154.7;
  if (inConus || inAlaska || inHawaii) return 'US';
  if (lat >= 49.4 && lat <= 72 && lon >= -141 && lon <= -52) return 'CA';
  if (lat >= 49.8 && lat <= 60.9 && lon >= -8.7 && lon <= 1.8) return 'GB';
  return undefined;
}

export function inferUserCountry(opts?: {
  languages?: readonly string[];
  timeZone?: string;
  biasLat?: number;
  biasLon?: number;
}): string {
  // Priority 1: Explicit region subtag in locale/languages (e.g. en-US, en-GB)
  const langs: readonly string[] =
    opts?.languages ??
    (typeof navigator !== 'undefined'
      ? navigator.languages && navigator.languages.length > 0
        ? navigator.languages
        : navigator.language
          ? [navigator.language]
          : []
      : []);

  for (const tag of langs) {
    if (!tag) continue;
    const match = String(tag).match(/^[a-z]{2,3}[-_]([A-Za-z]{2})(?:[-_]|$)/);
    if (match) {
      const code = normalizeCountryCode(match[1]);
      if (code) return code;
    }
  }

  // Priority 2: IANA timezone
  let tz = opts?.timeZone;
  if (!tz && typeof Intl !== 'undefined') {
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      tz = undefined;
    }
  }
  const fromTz = inferCountryFromTimeZone(tz);
  if (fromTz) return fromTz;

  // Priority 3: Rough bounding-box from map/home bias coordinates
  const fromCoords = inferCountryFromCoords(opts?.biasLat, opts?.biasLon);
  if (fromCoords) return fromCoords;

  return 'US';
}

export function detectPostalQuery(query: string, inferredCountry = 'US'): PostalQueryInfo {
  const clean = query.trim();
  const cc = normalizeCountryCode(inferredCountry) || 'US';

  // US 5-digit or ZIP+4
  const usZipMatch = clean.match(/^(\d{5})(?:-\d{4})?$/);
  if (usZipMatch) {
    const code = usZipMatch[1];
    const countries = new Set<string>();
    if (ZIPPOPOTAM_SUPPORTED.has(cc)) countries.add(cc);
    countries.add('US');
    return {
      isPostal: true,
      code,
      zippopotamCountries: Array.from(countries),
      nominatimCountry: cc,
    };
  }

  // Canadian postal code (e.g. M5V 3L9 or M5V3L9)
  const caMatch = clean.match(/^([A-Za-z]\d[A-Za-z])\s?(\d[A-Za-z]\d)$/);
  if (caMatch) {
    return {
      isPostal: true,
      code: caMatch[1].toUpperCase(),
      zippopotamCountries: ['CA'],
      nominatimCountry: 'CA',
    };
  }

  // UK postcode (e.g. SW1A 1AA)
  const ukMatch = clean.match(/^([A-Za-z]{1,2}\d[A-Za-z\d]?)\s?\d[A-Za-z]{2}$/);
  if (ukMatch) {
    return {
      isPostal: true,
      code: clean.toUpperCase(),
      zippopotamCountries: ['GB'],
      nominatimCountry: 'GB',
    };
  }

  // Generic 4 or 6 digit numeric postal code
  if (/^\d{4}$/.test(clean) || /^\d{6}$/.test(clean)) {
    const countries = ZIPPOPOTAM_SUPPORTED.has(cc) ? [cc] : [];
    return {
      isPostal: true,
      code: clean,
      zippopotamCountries: countries,
      nominatimCountry: cc,
    };
  }

  return {
    isPostal: false,
    code: clean,
    zippopotamCountries: [],
    nominatimCountry: cc,
  };
}

function classifyPhotonCategory(props: any, name: string): {
  category: GeocodingCategory;
  icon: string;
  zoom: number;
} {
  const nameLower = name.toLowerCase();
  const osmKey = String(props?.osm_key || '').toLowerCase();
  const osmVal = String(props?.osm_value || '').toLowerCase();

  if (osmKey === 'boundary' && osmVal === 'postal_code') {
    return { category: 'postal', icon: '📮', zoom: 12 };
  }
  if (
    osmKey === 'water' ||
    osmVal === 'lake' ||
    osmVal === 'reservoir' ||
    nameLower.includes('lake') ||
    nameLower.includes('reservoir')
  ) {
    return { category: 'lake', icon: '🌊', zoom: 12 };
  }
  if (
    osmVal === 'winter_sports' ||
    osmKey === 'aerialway' ||
    nameLower.includes('ski') ||
    nameLower.includes('resort')
  ) {
    return { category: 'ski_resort', icon: '⛷️', zoom: 13.5 };
  }
  if (osmKey === 'natural' && osmVal === 'peak') {
    return { category: 'mountain', icon: '🏔️', zoom: 13 };
  }
  if (osmKey === 'place') {
    return { category: 'city', icon: '🏙️', zoom: 12 };
  }
  return { category: 'location', icon: '📍', zoom: 14 };
}

function classifyNominatimCategory(item: any, isPostalQuery: boolean): {
  category: GeocodingCategory;
  icon: string;
  zoom: number;
} {
  const type = String(item?.type || '').toLowerCase();
  const cls = String(item?.class || '').toLowerCase();
  if (isPostalQuery || type === 'postcode' || cls === 'boundary') {
    return { category: 'postal', icon: '📮', zoom: 12 };
  }
  if (cls === 'natural' && type === 'peak') {
    return { category: 'mountain', icon: '🏔️', zoom: 13 };
  }
  if (cls === 'natural' && type === 'water') {
    return { category: 'lake', icon: '🌊', zoom: 12 };
  }
  if (cls === 'place') {
    return { category: 'city', icon: '🏙️', zoom: 12 };
  }
  return { category: 'location', icon: '📍', zoom: 14 };
}

async function fetchJsonSafe(
  fetchFn: typeof fetch,
  url: string,
  timeoutMs: number,
  outerSignal?: AbortSignal
): Promise<any | null> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const onOuterAbort = () => controller?.abort();

  if (outerSignal?.aborted) return null;
  if (outerSignal && controller) {
    outerSignal.addEventListener('abort', onOuterAbort, { once: true });
  }
  if (controller) {
    timer = setTimeout(() => controller.abort(), timeoutMs);
  }

  try {
    const res = await fetchFn(url, {
      signal: controller?.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const ct = res.headers?.get?.('content-type') || '';
    if (ct && !ct.includes('json')) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
    if (outerSignal && controller) {
      outerSignal.removeEventListener('abort', onOuterAbort);
    }
  }
}

function richnessScore(s: GeocodingSuggestion): number {
  let score = 0;
  if (s.source === 'zippopotam') score += 5;
  if (s.source === 'curated') score += 6;
  if (s.city) score += 2;
  if (s.state) score += 2;
  if (s.postcode) score += 2;
  if (s.countryCode) score += 1;
  if (s.context && s.context.length > 6) score += 1;
  return score;
}

function haversineApproxDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = lat1 - lat2;
  const dLon = lon1 - lon2;
  return Math.sqrt(dLat * dLat + dLon * dLon);
}

export function rankAndDeduplicateSuggestions(
  suggestions: GeocodingSuggestion[],
  query: string,
  options?: {
    inferredCountry?: string;
    biasLat?: number;
    biasLon?: number;
    limit?: number;
  }
): GeocodingSuggestion[] {
  const cleanQuery = query.trim().toLowerCase();
  const inferred = normalizeCountryCode(options?.inferredCountry) || 'US';
  const postalInfo = detectPostalQuery(query, inferred);
  const limit = options?.limit ?? 12;
  const hasBias =
    typeof options?.biasLat === 'number' &&
    typeof options?.biasLon === 'number' &&
    Number.isFinite(options.biasLat) &&
    Number.isFinite(options.biasLon);

  const scoreItem = (s: GeocodingSuggestion): number => {
    let score = 0;
    const itemCc = normalizeCountryCode(s.countryCode) || normalizeCountryCode(s.country);
    const nameLower = (s.name || '').toLowerCase();
    const postLower = (s.postcode || '').toLowerCase();
    const codeLower = postalInfo.code.toLowerCase();

    const matchesInferred = Boolean(itemCc && itemCc === inferred);
    const isExactPostalMatch =
      postalInfo.isPostal &&
      (postLower === codeLower ||
        postLower.startsWith(`${codeLower}-`) ||
        nameLower.includes(codeLower));

    if (isExactPostalMatch && matchesInferred) score += 600;
    else if (matchesInferred) score += 160;

    if (s.source === 'curated') score += 140;
    if (s.source === 'zippopotam' && matchesInferred) score += 60;

    if (nameLower === cleanQuery || (postLower && postLower === cleanQuery)) {
      score += 120;
    } else if (nameLower.startsWith(cleanQuery) || (postLower && postLower.startsWith(cleanQuery))) {
      score += 60;
    } else if (nameLower.includes(cleanQuery)) {
      score += 25;
    }

    if (hasBias && Number.isFinite(s.lat) && Number.isFinite(s.lon)) {
      const distDeg = haversineApproxDeg(s.lat, s.lon, options!.biasLat!, options!.biasLon!);
      if (distDeg < 15) {
        score += Math.round(80 * (1 - distDeg / 15));
      }
    }

    if (s.population && s.population > 0) {
      score += Math.min(50, Math.round(Math.log10(s.population) * 8));
    }

    return score;
  };

  // Geographic + country-aware deduplication (never collapse by bare name alone)
  const kept: GeocodingSuggestion[] = [];
  for (const item of suggestions) {
    if (!Number.isFinite(item.lat) || !Number.isFinite(item.lon)) continue;
    const itemCc = normalizeCountryCode(item.countryCode) || normalizeCountryCode(item.country);
    const normalizedItem: GeocodingSuggestion = {
      ...item,
      countryCode: itemCc,
    };

    const dupIdx = kept.findIndex((existing) => {
      const sameCountry =
        existing.countryCode && normalizedItem.countryCode
          ? existing.countryCode === normalizedItem.countryCode
          : !existing.countryCode && !normalizedItem.countryCode;
      if (!sameCountry) return false;

      const distDeg = haversineApproxDeg(existing.lat, existing.lon, normalizedItem.lat, normalizedItem.lon);
      if (distDeg < 0.04) return true;

      const sameName = existing.name.toLowerCase() === normalizedItem.name.toLowerCase();
      const sameState = (existing.state || '').toLowerCase() === (normalizedItem.state || '').toLowerCase();
      return sameName && sameState && Boolean(existing.state);
    });

    if (dupIdx === -1) {
      kept.push(normalizedItem);
    } else if (richnessScore(normalizedItem) > richnessScore(kept[dupIdx])) {
      kept[dupIdx] = normalizedItem;
    }
  }

  return kept
    .map((item) => ({ item, score: scoreItem(item) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.item);
}

export async function searchLocationsComprehensive(
  query: string,
  options: ComprehensiveSearchOptions = {}
): Promise<GeocodingSuggestion[]> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return [];

  const inferredCountry =
    normalizeCountryCode(options.inferredCountry) ||
    inferUserCountry({ biasLat: options.biasLat, biasLon: options.biasLon });
  const fetchFn = options.fetchFn || (typeof fetch === 'function' ? fetch : undefined);
  const curated = options.curatedMatches || [];

  if (!fetchFn) {
    return rankAndDeduplicateSuggestions(curated, cleanQuery, {
      inferredCountry,
      biasLat: options.biasLat,
      biasLon: options.biasLon,
      limit: options.limit ?? 12,
    });
  }

  const postalInfo = detectPostalQuery(cleanQuery, inferredCountry);
  const collected: GeocodingSuggestion[] = [...curated];
  const tasks: Promise<void>[] = [];
  const signal = options.signal;

  if (postalInfo.isPostal) {
    // 1. Exact postal lookup via Zippopotam (inferred country first + US always checked)
    for (const cc of postalInfo.zippopotamCountries) {
      const zipUrl = `https://api.zippopotam.us/${cc.toLowerCase()}/${encodeURIComponent(postalInfo.code)}`;
      tasks.push(
        fetchJsonSafe(fetchFn, zipUrl, 5000, signal).then((data) => {
          if (!data || !Array.isArray(data.places)) return;
          const countryName = data.country || ISO_TO_COUNTRY_NAME[cc] || cc;
          const postcode = String(data['post code'] || postalInfo.code);
          data.places.forEach((place: any, idx: number) => {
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

    // 2. Nominatim structured postal search scoped to inferred country
    const nomLocalUrl = `https://nominatim.openstreetmap.org/search?postalcode=${encodeURIComponent(postalInfo.code)}&countrycodes=${postalInfo.nominatimCountry.toLowerCase()}&format=jsonv2&addressdetails=1&limit=6`;
    tasks.push(
      fetchJsonSafe(fetchFn, nomLocalUrl, 6000, signal).then((data) => {
        if (!Array.isArray(data)) return;
        for (const item of data) {
          const lat = Number(item.lat);
          const lon = Number(item.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
          const addr = item.address || {};
          const city = addr.city || addr.town || addr.village || addr.hamlet || addr.county || '';
          const state = addr.state || '';
          const cc = normalizeCountryCode(addr.country_code) || postalInfo.nominatimCountry;
          const country = addr.country || ISO_TO_COUNTRY_NAME[cc] || cc;
          const postcode = String(addr.postcode || postalInfo.code);
          const name = [city, addr['ISO3166-2-lvl4']?.split?.('-')?.[1] || state].filter(Boolean).join(', ');
          const cls = classifyNominatimCategory(item, true);
          collected.push({
            id: `nom-local-${item.place_id || `${lat}-${lon}`}`,
            name: name ? `${name} ${postcode}` : `${postcode} (${country})`,
            context: [addr.county, state, country].filter(Boolean).join(', ') || String(item.display_name || ''),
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

    // 3. Nominatim global postal search so foreign matches are also comprehensively listed
    const nomGlobalUrl = `https://nominatim.openstreetmap.org/search?postalcode=${encodeURIComponent(postalInfo.code)}&format=jsonv2&addressdetails=1&limit=8`;
    tasks.push(
      fetchJsonSafe(fetchFn, nomGlobalUrl, 6000, signal).then((data) => {
        if (!Array.isArray(data)) return;
        for (const item of data) {
          const lat = Number(item.lat);
          const lon = Number(item.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
          const addr = item.address || {};
          const city = addr.city || addr.town || addr.village || addr.hamlet || addr.county || '';
          const state = addr.state || '';
          const cc = normalizeCountryCode(addr.country_code);
          const country = addr.country || (cc ? ISO_TO_COUNTRY_NAME[cc] : '') || '';
          const postcode = String(addr.postcode || postalInfo.code);
          const display = [city, state].filter(Boolean).join(', ');
          const cls = classifyNominatimCategory(item, true);
          collected.push({
            id: `nom-global-${item.place_id || `${lat}-${lon}`}`,
            name: display ? `${display} ${postcode}` : `${postcode}${country ? ` (${country})` : ''}`,
            context: [addr.county, state, country].filter(Boolean).join(', ') || String(item.display_name || ''),
            lat,
            lon,
            city: city || undefined,
            state: state || undefined,
            country: country || undefined,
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

    // 4. Open-Meteo geocoding index (also indexes postal codes globally)
    const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(postalInfo.code)}&count=10&language=en&format=json`;
    tasks.push(
      fetchJsonSafe(fetchFn, omUrl, 5000, signal).then((data) => {
        if (!data || !Array.isArray(data.results)) return;
        for (const r of data.results) {
          const lat = Number(r.latitude);
          const lon = Number(r.longitude);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
          const cc = normalizeCountryCode(r.country_code);
          const country = r.country || (cc ? ISO_TO_COUNTRY_NAME[cc] : '') || '';
          const postcode = Array.isArray(r.postcodes) && r.postcodes[0] ? String(r.postcodes[0]) : undefined;
          collected.push({
            id: `om-${r.id || `${lat}-${lon}`}`,
            name: postcode ? `${r.name}${r.admin1 ? `, ${r.admin1}` : ''} ${postcode}` : String(r.name || ''),
            context: [r.admin2, r.admin1, country].filter(Boolean).join(', '),
            lat,
            lon,
            city: r.name || undefined,
            state: r.admin1 || undefined,
            country: country || undefined,
            countryCode: cc,
            postcode,
            category: postcode ? 'postal' : 'city',
            icon: postcode ? '📮' : '🏙️',
            zoom: 12,
            source: 'open_meteo',
            population: Number(r.population) || undefined,
          });
        }
      })
    );
  } else {
    // Non-postal: comprehensive fan-out across Photon, Open-Meteo, and Nominatim (local + global)
    const biasParams =
      typeof options.biasLat === 'number' &&
      typeof options.biasLon === 'number' &&
      Number.isFinite(options.biasLat) &&
      Number.isFinite(options.biasLon)
        ? `&lat=${options.biasLat.toFixed(4)}&lon=${options.biasLon.toFixed(4)}`
        : '';

    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(cleanQuery)}&limit=12&lang=en${biasParams}`;
    tasks.push(
      fetchJsonSafe(fetchFn, photonUrl, 5000, signal).then((data) => {
        if (!data || !Array.isArray(data.features)) return;
        data.features.forEach((f: any, idx: number) => {
          const props = f.properties || {};
          const coords = f.geometry?.coordinates || [];
          const lon = Number(coords[0]);
          const lat = Number(coords[1]);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
          const name = String(props.name || props.street || props.city || props.postcode || 'Unknown');
          const cls = classifyPhotonCategory(props, name);
          const cc = normalizeCountryCode(props.countrycode) || normalizeCountryCode(props.country);
          const context = [props.city, props.state, props.country, props.postcode].filter(Boolean).join(', ');
          collected.push({
            id: `photon-${idx}-${props.osm_id || `${lat}-${lon}`}`,
            name,
            context,
            lat,
            lon,
            city: props.city || props.town || props.village || undefined,
            state: props.state || undefined,
            country: props.country || (cc ? ISO_TO_COUNTRY_NAME[cc] : undefined),
            countryCode: cc,
            postcode: props.postcode || undefined,
            category: cls.category,
            icon: cls.icon,
            zoom: cls.zoom,
            source: 'photon',
          });
        });
      })
    );

    const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanQuery)}&count=10&language=en&format=json`;
    tasks.push(
      fetchJsonSafe(fetchFn, omUrl, 5000, signal).then((data) => {
        if (!data || !Array.isArray(data.results)) return;
        for (const r of data.results) {
          const lat = Number(r.latitude);
          const lon = Number(r.longitude);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
          const cc = normalizeCountryCode(r.country_code);
          const country = r.country || (cc ? ISO_TO_COUNTRY_NAME[cc] : undefined);
          collected.push({
            id: `om-${r.id || `${lat}-${lon}`}`,
            name: String(r.name || ''),
            context: [r.admin2, r.admin1, country].filter(Boolean).join(', '),
            lat,
            lon,
            city: r.name || undefined,
            state: r.admin1 || undefined,
            country,
            countryCode: cc,
            postcode: Array.isArray(r.postcodes) && r.postcodes[0] ? String(r.postcodes[0]) : undefined,
            category: 'city',
            icon: '🏙️',
            zoom: 12,
            source: 'open_meteo',
            population: Number(r.population) || undefined,
          });
        }
      })
    );

    const nomLocalUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(cleanQuery)}&countrycodes=${inferredCountry.toLowerCase()}&format=jsonv2&addressdetails=1&limit=6`;
    tasks.push(
      fetchJsonSafe(fetchFn, nomLocalUrl, 6000, signal).then((data) => {
        if (!Array.isArray(data)) return;
        for (const item of data) {
          const lat = Number(item.lat);
          const lon = Number(item.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
          const addr = item.address || {};
          const cc = normalizeCountryCode(addr.country_code) || inferredCountry;
          const name = String(
            item.name ||
              addr.city ||
              addr.town ||
              addr.village ||
              String(item.display_name || '').split(',')[0] ||
              cleanQuery
          );
          const cls = classifyNominatimCategory(item, false);
          collected.push({
            id: `nom-local-${item.place_id || `${lat}-${lon}`}`,
            name,
            context: [addr.city || addr.town || addr.village, addr.state, addr.country, addr.postcode]
              .filter(Boolean)
              .join(', ') || String(item.display_name || ''),
            lat,
            lon,
            city: addr.city || addr.town || addr.village || undefined,
            state: addr.state || undefined,
            country: addr.country || ISO_TO_COUNTRY_NAME[cc],
            countryCode: cc,
            postcode: addr.postcode || undefined,
            category: cls.category,
            icon: cls.icon,
            zoom: cls.zoom,
            source: 'nominatim',
          });
        }
      })
    );

    const nomGlobalUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(cleanQuery)}&format=jsonv2&addressdetails=1&limit=6`;
    tasks.push(
      fetchJsonSafe(fetchFn, nomGlobalUrl, 6000, signal).then((data) => {
        if (!Array.isArray(data)) return;
        for (const item of data) {
          const lat = Number(item.lat);
          const lon = Number(item.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
          const addr = item.address || {};
          const cc = normalizeCountryCode(addr.country_code);
          const name = String(
            item.name ||
              addr.city ||
              addr.town ||
              addr.village ||
              String(item.display_name || '').split(',')[0] ||
              cleanQuery
          );
          const cls = classifyNominatimCategory(item, false);
          collected.push({
            id: `nom-global-${item.place_id || `${lat}-${lon}`}`,
            name,
            context: [addr.city || addr.town || addr.village, addr.state, addr.country, addr.postcode]
              .filter(Boolean)
              .join(', ') || String(item.display_name || ''),
            lat,
            lon,
            city: addr.city || addr.town || addr.village || undefined,
            state: addr.state || undefined,
            country: addr.country || (cc ? ISO_TO_COUNTRY_NAME[cc] : undefined),
            countryCode: cc,
            postcode: addr.postcode || undefined,
            category: cls.category,
            icon: cls.icon,
            zoom: cls.zoom,
            source: 'nominatim',
          });
        }
      })
    );
  }

  await Promise.allSettled(tasks);

  return rankAndDeduplicateSuggestions(collected, cleanQuery, {
    inferredCountry,
    biasLat: options.biasLat,
    biasLon: options.biasLon,
    limit: options.limit ?? 12,
  });
}
