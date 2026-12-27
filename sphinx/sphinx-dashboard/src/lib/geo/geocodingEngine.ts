import { getGeocodeApiUrl } from '../apiConfig';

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
  source?: 'curated' | 'zippopotam' | 'arcgis' | 'nominatim' | 'photon' | 'open_meteo';
  population?: number;
  metadata?: any;
}

export interface PostalQueryInfo {
  isPostal: boolean;
  isPostalPrefix?: boolean;
  code: string;
  zippopotamCountries: string[];
  nominatimCountry: string | null;
}

export interface ComprehensiveSearchOptions {
  inferredCountry?: string | null;
  biasLat?: number;
  biasLon?: number;
  limit?: number;
  signal?: AbortSignal;
  fetchFn?: typeof fetch;
  proxyUrl?: string | null;
  curatedMatches?: GeocodingSuggestion[];
}

const COUNTRY_NAME_TO_ISO: Record<string, string> = {
  'united states': 'US',
  'united states of america': 'US',
  usa: 'US',
  'u.s.': 'US',
  'u.s.a.': 'US',
  canada: 'CA',
  mexico: 'MX',
  brazil: 'BR',
  brasil: 'BR',
  argentina: 'AR',
  chile: 'CL',
  colombia: 'CO',
  peru: 'PE',
  venezuela: 'VE',
  ecuador: 'EC',
  uruguay: 'UY',
  paraguay: 'PY',
  bolivia: 'BO',
  'costa rica': 'CR',
  panama: 'PA',
  'dominican republic': 'DO',
  'puerto rico': 'PR',
  jamaica: 'JM',
  'united kingdom': 'GB',
  uk: 'GB',
  'great britain': 'GB',
  england: 'GB',
  scotland: 'GB',
  wales: 'GB',
  'northern ireland': 'GB',
  ireland: 'IE',
  france: 'FR',
  germany: 'DE',
  deutschland: 'DE',
  spain: 'ES',
  'españa': 'ES',
  italy: 'IT',
  italia: 'IT',
  netherlands: 'NL',
  holland: 'NL',
  belgium: 'BE',
  switzerland: 'CH',
  austria: 'AT',
  sweden: 'SE',
  norway: 'NO',
  denmark: 'DK',
  finland: 'FI',
  portugal: 'PT',
  poland: 'PL',
  czechia: 'CZ',
  'czech republic': 'CZ',
  slovakia: 'SK',
  hungary: 'HU',
  romania: 'RO',
  bulgaria: 'BG',
  greece: 'GR',
  croatia: 'HR',
  serbia: 'RS',
  ukraine: 'UA',
  turkey: 'TR',
  'türkiye': 'TR',
  russia: 'RU',
  iceland: 'IS',
  lithuania: 'LT',
  latvia: 'LV',
  estonia: 'EE',
  luxembourg: 'LU',
  slovenia: 'SI',
  japan: 'JP',
  'south korea': 'KR',
  korea: 'KR',
  china: 'CN',
  taiwan: 'TW',
  'hong kong': 'HK',
  singapore: 'SG',
  malaysia: 'MY',
  thailand: 'TH',
  vietnam: 'VN',
  indonesia: 'ID',
  philippines: 'PH',
  india: 'IN',
  pakistan: 'PK',
  bangladesh: 'BD',
  'sri lanka': 'LK',
  nepal: 'NP',
  'united arab emirates': 'AE',
  uae: 'AE',
  'saudi arabia': 'SA',
  israel: 'IL',
  qatar: 'QA',
  kuwait: 'KW',
  jordan: 'JO',
  lebanon: 'LB',
  australia: 'AU',
  'new zealand': 'NZ',
  fiji: 'FJ',
  'south africa': 'ZA',
  egypt: 'EG',
  nigeria: 'NG',
  kenya: 'KE',
  morocco: 'MA',
  ghana: 'GH',
  ethiopia: 'ET',
  tanzania: 'TZ',
  algeria: 'DZ',
  tunisia: 'TN',
};

const TIMEZONE_TO_ISO: Record<string, string> = {
  // North America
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
  'America/Whitehorse': 'CA',
  'America/Yellowknife': 'CA',
  'America/Iqaluit': 'CA',
  'America/Moncton': 'CA',
  'America/Mexico_City': 'MX',
  'America/Cancun': 'MX',
  'America/Monterrey': 'MX',
  'America/Tijuana': 'MX',
  'America/Chihuahua': 'MX',
  'America/Hermosillo': 'MX',
  'America/Mazatlan': 'MX',
  'America/Merida': 'MX',
  // South & Central America / Caribbean
  'America/Sao_Paulo': 'BR',
  'America/Fortaleza': 'BR',
  'America/Recife': 'BR',
  'America/Manaus': 'BR',
  'America/Belem': 'BR',
  'America/Bahia': 'BR',
  'America/Cuiaba': 'BR',
  'America/Campo_Grande': 'BR',
  'America/Porto_Velho': 'BR',
  'America/Argentina/Buenos_Aires': 'AR',
  'America/Buenos_Aires': 'AR',
  'America/Argentina/Cordoba': 'AR',
  'America/Argentina/Mendoza': 'AR',
  'America/Santiago': 'CL',
  'America/Bogota': 'CO',
  'America/Lima': 'PE',
  'America/Caracas': 'VE',
  'America/Guayaquil': 'EC',
  'America/Montevideo': 'UY',
  'America/Asuncion': 'PY',
  'America/La_Paz': 'BO',
  'America/Costa_Rica': 'CR',
  'America/Panama': 'PA',
  'America/Santo_Domingo': 'DO',
  'America/Puerto_Rico': 'PR',
  'America/Jamaica': 'JM',
  // Europe
  'Europe/London': 'GB',
  'Europe/Belfast': 'GB',
  'Europe/Dublin': 'IE',
  'Europe/Paris': 'FR',
  'Europe/Berlin': 'DE',
  'Europe/Busingen': 'DE',
  'Europe/Madrid': 'ES',
  'Atlantic/Canary': 'ES',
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
  'Atlantic/Azores': 'PT',
  'Atlantic/Madeira': 'PT',
  'Europe/Warsaw': 'PL',
  'Europe/Prague': 'CZ',
  'Europe/Bratislava': 'SK',
  'Europe/Budapest': 'HU',
  'Europe/Bucharest': 'RO',
  'Europe/Sofia': 'BG',
  'Europe/Athens': 'GR',
  'Europe/Zagreb': 'HR',
  'Europe/Belgrade': 'RS',
  'Europe/Ljubljana': 'SI',
  'Europe/Luxembourg': 'LU',
  'Europe/Kyiv': 'UA',
  'Europe/Kiev': 'UA',
  'Europe/Istanbul': 'TR',
  'Asia/Istanbul': 'TR',
  'Europe/Moscow': 'RU',
  'Europe/Samara': 'RU',
  'Asia/Yekaterinburg': 'RU',
  'Asia/Novosibirsk': 'RU',
  'Asia/Vladivostok': 'RU',
  'Atlantic/Reykjavik': 'IS',
  'Europe/Vilnius': 'LT',
  'Europe/Riga': 'LV',
  'Europe/Tallinn': 'EE',
  // Asia & Middle East
  'Asia/Tokyo': 'JP',
  'Asia/Seoul': 'KR',
  'Asia/Shanghai': 'CN',
  'Asia/Chongqing': 'CN',
  'Asia/Urumqi': 'CN',
  'Asia/Taipei': 'TW',
  'Asia/Hong_Kong': 'HK',
  'Asia/Singapore': 'SG',
  'Asia/Kuala_Lumpur': 'MY',
  'Asia/Kuching': 'MY',
  'Asia/Bangkok': 'TH',
  'Asia/Ho_Chi_Minh': 'VN',
  'Asia/Saigon': 'VN',
  'Asia/Jakarta': 'ID',
  'Asia/Makassar': 'ID',
  'Asia/Jayapura': 'ID',
  'Asia/Manila': 'PH',
  'Asia/Kolkata': 'IN',
  'Asia/Calcutta': 'IN',
  'Asia/Karachi': 'PK',
  'Asia/Dhaka': 'BD',
  'Asia/Colombo': 'LK',
  'Asia/Kathmandu': 'NP',
  'Asia/Dubai': 'AE',
  'Asia/Riyadh': 'SA',
  'Asia/Jerusalem': 'IL',
  'Asia/Tel_Aviv': 'IL',
  'Asia/Qatar': 'QA',
  'Asia/Kuwait': 'KW',
  'Asia/Amman': 'JO',
  'Asia/Beirut': 'LB',
  // Oceania
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Australia/Brisbane': 'AU',
  'Australia/Perth': 'AU',
  'Australia/Adelaide': 'AU',
  'Australia/Hobart': 'AU',
  'Australia/Darwin': 'AU',
  'Australia/Canberra': 'AU',
  'Pacific/Auckland': 'NZ',
  'Pacific/Chatham': 'NZ',
  'Pacific/Fiji': 'FJ',
  // Africa
  'Africa/Johannesburg': 'ZA',
  'Africa/Cairo': 'EG',
  'Africa/Lagos': 'NG',
  'Africa/Nairobi': 'KE',
  'Africa/Casablanca': 'MA',
  'Africa/Accra': 'GH',
  'Africa/Addis_Ababa': 'ET',
  'Africa/Dar_es_Salaam': 'TZ',
  'Africa/Algiers': 'DZ',
  'Africa/Tunis': 'TN',
};

const ISO_TO_COUNTRY_NAME: Record<string, string> = {
  US: 'United States',
  CA: 'Canada',
  MX: 'Mexico',
  BR: 'Brazil',
  AR: 'Argentina',
  CL: 'Chile',
  CO: 'Colombia',
  PE: 'Peru',
  VE: 'Venezuela',
  EC: 'Ecuador',
  UY: 'Uruguay',
  PY: 'Paraguay',
  BO: 'Bolivia',
  CR: 'Costa Rica',
  PA: 'Panama',
  DO: 'Dominican Republic',
  PR: 'Puerto Rico',
  JM: 'Jamaica',
  GB: 'United Kingdom',
  IE: 'Ireland',
  FR: 'France',
  DE: 'Germany',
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
  CZ: 'Czechia',
  SK: 'Slovakia',
  HU: 'Hungary',
  RO: 'Romania',
  BG: 'Bulgaria',
  GR: 'Greece',
  HR: 'Croatia',
  RS: 'Serbia',
  SI: 'Slovenia',
  LU: 'Luxembourg',
  UA: 'Ukraine',
  TR: 'Turkey',
  RU: 'Russia',
  IS: 'Iceland',
  LT: 'Lithuania',
  LV: 'Latvia',
  EE: 'Estonia',
  JP: 'Japan',
  KR: 'South Korea',
  CN: 'China',
  TW: 'Taiwan',
  HK: 'Hong Kong',
  SG: 'Singapore',
  MY: 'Malaysia',
  TH: 'Thailand',
  VN: 'Vietnam',
  ID: 'Indonesia',
  PH: 'Philippines',
  IN: 'India',
  PK: 'Pakistan',
  BD: 'Bangladesh',
  LK: 'Sri Lanka',
  NP: 'Nepal',
  AE: 'United Arab Emirates',
  SA: 'Saudi Arabia',
  IL: 'Israel',
  QA: 'Qatar',
  KW: 'Kuwait',
  JO: 'Jordan',
  LB: 'Lebanon',
  AU: 'Australia',
  NZ: 'New Zealand',
  FJ: 'Fiji',
  ZA: 'South Africa',
  EG: 'Egypt',
  NG: 'Nigeria',
  KE: 'Kenya',
  MA: 'Morocco',
  GH: 'Ghana',
  ET: 'Ethiopia',
  TZ: 'Tanzania',
  DZ: 'Algeria',
  TN: 'Tunisia',
};

const ZIPPOPOTAM_SUPPORTED = new Set([
  'US', 'CA', 'GB', 'DE', 'FR', 'ES', 'IT', 'NL', 'BE', 'CH', 'AT',
  'SE', 'NO', 'DK', 'FI', 'PT', 'PL', 'CZ', 'SK', 'HU', 'HR', 'SI',
  'LU', 'TR', 'RU', 'IS', 'LT', 'LV', 'MX', 'BR', 'AR', 'PR', 'DO',
  'AU', 'NZ', 'JP', 'IN', 'PK', 'BD', 'LK', 'MY', 'PH', 'TH', 'ZA',
  'IE',
]);

export function normalizeCountryCode(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = String(raw).trim();
  if (!trimmed) return undefined;
  const upper = trimmed.toUpperCase();
  if (upper === 'UK') return 'GB';
  if (/^[A-Z]{2}$/.test(upper)) return upper;
  return COUNTRY_NAME_TO_ISO[trimmed.toLowerCase()];
}

function inferCountryFromTimeZone(tz?: string): string | null {
  if (!tz) return null;
  const clean = tz.trim();
  if (
    !clean ||
    clean === 'UTC' ||
    clean === 'GMT' ||
    clean === 'Etc/UTC' ||
    clean === 'Etc/GMT' ||
    clean.startsWith('Etc/GMT')
  ) {
    return null;
  }
  if (TIMEZONE_TO_ISO[clean]) return TIMEZONE_TO_ISO[clean];
  if (
    clean.startsWith('US/') ||
    clean.startsWith('America/Indiana/') ||
    clean.startsWith('America/Kentucky/') ||
    clean.startsWith('America/North_Dakota/')
  ) {
    return 'US';
  }
  if (clean.startsWith('Canada/')) return 'CA';
  if (clean.startsWith('Australia/')) return 'AU';
  if (clean.startsWith('Brazil/')) return 'BR';
  if (clean.startsWith('Mexico/')) return 'MX';
  return null;
}

/**
 * Infers the user's likely ISO-2 country code without assuming any default country.
 * Priority:
 *  1. Explicit `preferredCountry`
 *  2. IANA timezone (physical location beats `en-US` browser UI language!)
 *  3. BCP-47 locale region subtag (`navigator.languages` / `navigator.language`)
 *  4. `null` (neutral global search — NEVER defaults to US)
 */
export function inferUserCountry(opts?: {
  preferredCountry?: string | null;
  languages?: readonly string[];
  timeZone?: string;
  biasLat?: number;
  biasLon?: number;
}): string | null {
  // 1. Explicit override
  if (opts?.preferredCountry) {
    const explicit = normalizeCountryCode(opts.preferredCountry);
    if (explicit) return explicit;
  }

  // 2. IANA timezone (beats en-US browser language for international users)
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

  // 3. BCP-47 region subtag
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

  // 4. Neutral global mode — never assume US
  return null;
}

/**
 * Detects international postal/ZIP formats.
 * Unambiguous country-specific formats automatically resolve their country;
 * ambiguous numeric codes respect `inferredCountry` (which may be `null` for global mode).
 */
export function detectPostalQuery(
  query: string,
  inferredCountry: string | null = null
): PostalQueryInfo {
  const clean = query.trim();
  const cc = normalizeCountryCode(inferredCountry) || null;

  // Unambiguous format-specific postcodes
  const caMatch = clean.match(/^([A-Za-z]\d[A-Za-z])\s?(\d[A-Za-z]\d)$/);
  if (caMatch) {
    return { isPostal: true, code: caMatch[1].toUpperCase(), zippopotamCountries: ['CA'], nominatimCountry: 'CA' };
  }
  const ukMatch = clean.match(/^([A-Za-z]{1,2}\d[A-Za-z\d]?)\s?\d[A-Za-z]{2}$/);
  if (ukMatch) {
    return { isPostal: true, code: ukMatch[1].toUpperCase(), zippopotamCountries: ['GB'], nominatimCountry: 'GB' };
  }
  const nlMatch = clean.match(/^(\d{4})\s?[A-Za-z]{2}$/);
  if (nlMatch) {
    return { isPostal: true, code: nlMatch[1], zippopotamCountries: ['NL'], nominatimCountry: 'NL' };
  }
  if (/^[A-Za-z]\d{2}\s?[A-Za-z0-9]{4}$/.test(clean)) {
    return { isPostal: true, code: clean.toUpperCase(), zippopotamCountries: [], nominatimCountry: 'IE' };
  }
  if (/^\d{5}-\d{3}$/.test(clean)) {
    return { isPostal: true, code: clean, zippopotamCountries: ['BR'], nominatimCountry: 'BR' };
  }
  if (/^\d{3}-\d{4}$/.test(clean)) {
    return { isPostal: true, code: clean, zippopotamCountries: ['JP'], nominatimCountry: 'JP' };
  }
  if (/^\d{2}-\d{3}$/.test(clean)) {
    return { isPostal: true, code: clean, zippopotamCountries: ['PL'], nominatimCountry: 'PL' };
  }
  if (/^\d{4}-\d{3}$/.test(clean)) {
    return { isPostal: true, code: clean, zippopotamCountries: ['PT'], nominatimCountry: 'PT' };
  }
  const usZipPlus4 = clean.match(/^(\d{5})-\d{4}$/);
  if (usZipPlus4) {
    return { isPostal: true, code: usZipPlus4[1], zippopotamCountries: ['US'], nominatimCountry: 'US' };
  }

  // Ambiguous numeric postal codes (4–6 digits or "NNN NN" used in CZ/SK/SE/GR)
  if (/^\d{4,6}$/.test(clean) || /^\d{3}\s\d{2}$/.test(clean)) {
    return {
      isPostal: true,
      code: clean,
      zippopotamCountries: cc && ZIPPOPOTAM_SUPPORTED.has(cc) ? [cc] : [],
      nominatimCountry: cc,
    };
  }

  // Partial / prefix postal codes (3-digit numeric, UK outward code, CA FSA)
  if (/^\d{3}$/.test(clean)) {
    return {
      isPostal: true,
      isPostalPrefix: true,
      code: clean,
      zippopotamCountries: [],
      nominatimCountry: cc,
    };
  }
  if (/^[A-Za-z]\d[A-Za-z]$/.test(clean)) {
    return {
      isPostal: true,
      isPostalPrefix: true,
      code: clean.toUpperCase(),
      zippopotamCountries: ['CA'],
      nominatimCountry: 'CA',
    };
  }
  if (/^[A-Za-z]{1,2}\d[A-Za-z\d]?$/.test(clean) && !/^\d/.test(clean)) {
    return {
      isPostal: true,
      isPostalPrefix: true,
      code: clean.toUpperCase(),
      zippopotamCountries: ['GB'],
      nominatimCountry: 'GB',
    };
  }

  return {
    isPostal: false,
    code: clean,
    zippopotamCountries: [],
    nominatimCountry: cc,
  };
}

function isPostalLikeName(name: string): boolean {
  const s = name.trim();
  return (
    /^\d{4,6}$/.test(s) ||
    /^\d{2,5}[-\s]\d{2,4}$/.test(s) ||
    /^[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}$/i.test(s) ||
    /^[A-Z]\d[A-Z]\s?\d[A-Z]\d$/i.test(s)
  );
}

function classifyPhotonCategory(props: any, name: string): {
  category: GeocodingCategory;
  icon: string;
  zoom: number;
} {
  const nameLower = name.toLowerCase();
  const osmKey = String(props?.osm_key || '').toLowerCase();
  const osmVal = String(props?.osm_value || '').toLowerCase();

  if (
    (osmKey === 'boundary' && osmVal === 'postal_code') ||
    osmVal === 'postcode' ||
    isPostalLikeName(name)
  ) {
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

function normText(v?: string): string {
  return String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function richnessScore(s: GeocodingSuggestion): number {
  let score = 0;
  if (s.source === 'zippopotam') score += 5;
  if (s.source === 'arcgis') score += 5;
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
    inferredCountry?: string | null;
    biasLat?: number;
    biasLon?: number;
    limit?: number;
  }
): GeocodingSuggestion[] {
  const cleanQuery = query.trim().toLowerCase();
  const inferred = normalizeCountryCode(options?.inferredCountry) || null;
  const postalInfo = detectPostalQuery(query, inferred);
  const codeNorm = normText(postalInfo.code);
  const limit = options?.limit ?? 20;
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
    const postNorm = normText(s.postcode);
    const nameNorm = normText(s.name);
    const codeLower = postalInfo.code.toLowerCase();

    const matchesInferred = Boolean(inferred && itemCc && itemCc === inferred);
    const isExactPostalMatch =
      postalInfo.isPostal &&
      codeNorm.length > 0 &&
      (postNorm === codeNorm || postLower.startsWith(`${codeLower}-`));
    const isPrefixPostalMatch =
      postalInfo.isPostal &&
      codeNorm.length > 0 &&
      !isExactPostalMatch &&
      (postNorm.startsWith(codeNorm) || nameNorm.includes(codeNorm));

    if (inferred) {
      if (isExactPostalMatch && matchesInferred) score += 600;
      else if (isPrefixPostalMatch && matchesInferred) score += 420;
      else if (isExactPostalMatch) score += 260;
      else if (isPrefixPostalMatch) score += 190;
      else if (matchesInferred) score += 140;
    } else {
      // Neutral global mode: exact/prefix postal matches across any country rank equally high
      if (isExactPostalMatch) score += 260;
      else if (isPrefixPostalMatch) score += 190;
    }

    if (s.source === 'curated') score += 140;
    if (s.source === 'zippopotam' && (!inferred || matchesInferred)) score += 60;
    if (s.source === 'arcgis') score += 35;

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

  // Entity-aware deduplication: NEVER collapse distinct ZIPs, neighborhoods, streets, or POIs
  // just because they are within a few kilometers of each other.
  const kept: GeocodingSuggestion[] = [];
  for (const item of suggestions) {
    if (!Number.isFinite(item.lat) || !Number.isFinite(item.lon)) continue;
    const itemCc = normalizeCountryCode(item.countryCode) || normalizeCountryCode(item.country);
    const normalizedItem: GeocodingSuggestion = {
      ...item,
      countryCode: itemCc,
    };
    const nName = normText(normalizedItem.name);
    const nPost = normText(normalizedItem.postcode);
    const nState = normText(normalizedItem.state);

    const dupIdx = kept.findIndex((existing) => {
      const sameCountry =
        existing.countryCode && normalizedItem.countryCode
          ? existing.countryCode === normalizedItem.countryCode
          : !existing.countryCode && !normalizedItem.countryCode;
      if (!sameCountry) return false;

      const distDeg = haversineApproxDeg(existing.lat, existing.lon, normalizedItem.lat, normalizedItem.lon);
      const eName = normText(existing.name);
      const ePost = normText(existing.postcode);
      const eState = normText(existing.state);

      // 1. Same postal code in the same area across multiple providers
      if (
        existing.category === 'postal' &&
        normalizedItem.category === 'postal' &&
        ePost &&
        nPost &&
        ePost === nPost &&
        distDeg < 0.03
      ) {
        return true;
      }

      // 2. Same normalized name within ~1.5 km
      if (eName && nName && eName === nName && distDeg < 0.015) {
        return true;
      }

      // 3. Effectively identical coordinate & category (~120 m)
      if (distDeg < 0.0012 && existing.category === normalizedItem.category) {
        return true;
      }

      // 4. Same normalized name, same state, and same category
      if (
        eName &&
        nName &&
        eName === nName &&
        eState &&
        nState &&
        eState === nState &&
        existing.category === normalizedItem.category
      ) {
        return true;
      }

      return false;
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

  const hasExplicitCountry = Object.prototype.hasOwnProperty.call(options, 'inferredCountry');
  const inferredCountry = hasExplicitCountry
    ? normalizeCountryCode(options.inferredCountry) || null
    : inferUserCountry({ biasLat: options.biasLat, biasLon: options.biasLon });

  const limit = options.limit ?? 20;
  const fetchFn = options.fetchFn || (typeof fetch === 'function' ? fetch : undefined);
  const curated = options.curatedMatches || [];

  if (!fetchFn) {
    return rankAndDeduplicateSuggestions(curated, cleanQuery, {
      inferredCountry,
      biasLat: options.biasLat,
      biasLon: options.biasLon,
      limit,
    });
  }

  const postalInfo = detectPostalQuery(cleanQuery, inferredCountry);
  const collected: GeocodingSuggestion[] = [...curated];
  const signal = options.signal;

  const hasBias =
    typeof options.biasLat === 'number' &&
    typeof options.biasLon === 'number' &&
    Number.isFinite(options.biasLat) &&
    Number.isFinite(options.biasLon);

  const biasParams = hasBias
    ? `&lat=${options.biasLat!.toFixed(4)}&lon=${options.biasLon!.toFixed(4)}`
    : '';

  // Determine server-side proxy URL:
  // - explicit proxyUrl wins (including null to disable)
  // - custom injected fetchFn (unit tests) defaults to null unless proxyUrl is explicitly provided
  // - runtime browser / Capacitor defaults to getGeocodeApiUrl()
  const effectiveProxyUrl =
    options.proxyUrl !== undefined
      ? options.proxyUrl
      : options.fetchFn
        ? null
        : getGeocodeApiUrl();

  if (effectiveProxyUrl) {
    const proxyParams = new URLSearchParams();
    proxyParams.set('q', cleanQuery);
    proxyParams.set('limit', String(Math.max(limit, 20)));
    if (inferredCountry) proxyParams.set('country', inferredCountry);
    if (hasBias) {
      proxyParams.set('lat', options.biasLat!.toFixed(4));
      proxyParams.set('lon', options.biasLon!.toFixed(4));
    }
    const proxyData = await fetchJsonSafe(
      fetchFn,
      `${effectiveProxyUrl}?${proxyParams.toString()}`,
      5500,
      signal
    );
    const proxyResults: any[] = Array.isArray(proxyData?.results) ? proxyData.results : [];
    for (const r of proxyResults) {
      const lat = Number(r?.lat);
      const lon = Number(r?.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      collected.push({
        id: String(r.id || `proxy-${lat.toFixed(4)}-${lon.toFixed(4)}`),
        name: String(r.name || cleanQuery),
        context: String(r.context || ''),
        lat,
        lon,
        city: r.city || undefined,
        state: r.state || undefined,
        country: r.country || undefined,
        countryCode: normalizeCountryCode(r.countryCode) || normalizeCountryCode(r.country),
        postcode: r.postcode || undefined,
        category: r.category || (postalInfo.isPostal ? 'postal' : 'location'),
        icon: r.icon || (postalInfo.isPostal ? '📮' : '📍'),
        zoom: Number(r.zoom) || 12,
        source: r.source || 'arcgis',
        population: Number(r.population) || undefined,
      });
    }
    if (proxyResults.length >= 4) {
      return rankAndDeduplicateSuggestions(collected, cleanQuery, {
        inferredCountry: inferredCountry || postalInfo.nominatimCountry,
        biasLat: options.biasLat,
        biasLon: options.biasLon,
        limit,
      });
    }
  }

  // Direct CORS fallback (used when proxy is unavailable or returned fewer than 4 hits)
  const tasks: Promise<void>[] = [];

  const pushPhotonTask = (limitCount: number) => {
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(cleanQuery)}&limit=${limitCount}&lang=en${biasParams}`;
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
          const postcode = props.postcode || (cls.category === 'postal' && isPostalLikeName(name) ? name : undefined);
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
            postcode,
            category: cls.category,
            icon: cls.icon,
            zoom: cls.zoom,
            source: 'photon',
          });
        });
      })
    );
  };

  const pushOpenMeteoTask = (searchTerm: string) => {
    const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(searchTerm)}&count=20&language=en&format=json`;
    tasks.push(
      fetchJsonSafe(fetchFn, omUrl, 5000, signal).then((data) => {
        if (!data || !Array.isArray(data.results)) return;
        for (const r of data.results) {
          const lat = Number(r.latitude);
          const lon = Number(r.longitude);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
          const cc = normalizeCountryCode(r.country_code);
          const country = r.country || (cc ? ISO_TO_COUNTRY_NAME[cc] : undefined);
          const postcode = Array.isArray(r.postcodes) && r.postcodes[0] ? String(r.postcodes[0]) : undefined;
          collected.push({
            id: `om-${r.id || `${lat}-${lon}`}`,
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
  };

  const pushNominatimSingleTask = (searchTerm: string, isPostal: boolean) => {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(searchTerm)}&format=jsonv2&addressdetails=1&limit=15`;
    tasks.push(
      fetchJsonSafe(fetchFn, url, 6000, signal).then((data) => {
        if (!Array.isArray(data)) return;
        for (const item of data) {
          const lat = Number(item.lat);
          const lon = Number(item.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
          const addr = item.address || {};
          const cc = normalizeCountryCode(addr.country_code);
          const country = addr.country || (cc ? ISO_TO_COUNTRY_NAME[cc] : undefined);
          const city = addr.city || addr.town || addr.village || addr.hamlet || addr.suburb || addr.county || '';
          const state = addr.state || '';
          const postcode = addr.postcode ? String(addr.postcode) : isPostal ? postalInfo.code : undefined;
          const rawName = String(
            item.name ||
              city ||
              String(item.display_name || '').split(',')[0] ||
              cleanQuery
          );
          const display = [city, state].filter(Boolean).join(', ');
          const isPostalHit = isPostal || item.type === 'postcode';
          const name = isPostalHit
            ? (display ? `${display} ${postcode || postalInfo.code}` : `${postcode || postalInfo.code}${country ? ` (${country})` : ''}`)
            : rawName;
          const cls = classifyNominatimCategory(item, isPostalHit);
          collected.push({
            id: `nom-${item.place_id || `${lat}-${lon}`}`,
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
  };

  if (postalInfo.isPostal) {
    // 1. Zippopotam (inferred country or format-specific countries ONLY — never forced to US)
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

    // 2. SINGLE Nominatim request (avoids 1 req/s rate limiting)
    pushNominatimSingleTask(postalInfo.code, true);
    // 3. Open-Meteo global index
    pushOpenMeteoTask(postalInfo.code);
    // 4. Photon global index (limit=25)
    pushPhotonTask(25);
  } else {
    pushPhotonTask(25);
    pushOpenMeteoTask(cleanQuery);
    pushNominatimSingleTask(cleanQuery, false);
  }

  await Promise.allSettled(tasks);

  return rankAndDeduplicateSuggestions(collected, cleanQuery, {
    inferredCountry: inferredCountry || postalInfo.nominatimCountry,
    biasLat: options.biasLat,
    biasLon: options.biasLon,
    limit,
  });
}
