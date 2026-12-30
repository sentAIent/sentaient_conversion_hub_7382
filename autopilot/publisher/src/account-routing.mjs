import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLISHER_ROOT = path.resolve(__dirname, '..');
const PLACEHOLDER_RE = /^(your[_-]|placeholder|dummy|xxx|test[_-]|replace[_-]|changeme|null$|undefined$)/i;
const DEFAULT_FACEBOOK_PAGE_ID = '215095011697482';

function isValidValue(val) {
  const s = String(val ?? '').trim();
  if (!s) return false;
  if (PLACEHOLDER_RE.test(s)) return false;
  return true;
}

/**
 * Normalizes a brand identifier to uppercase SNAKE_CASE for env var lookups
 * (e.g. "icebreaker" -> "ICEBREAKER", "legal-eagle" -> "LEGAL_EAGLE").
 */
export function normalizeBrandKey(brandId) {
  return String(brandId || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Parses an array or comma-separated string of account IDs, trimming,
 * deduplicating, and removing blank or placeholder values.
 */
export function parseIdList(raw) {
  const items = Array.isArray(raw) ? raw : String(raw ?? '').split(',');
  const out = [];
  const seen = new Set();
  for (const item of items) {
    const clean = String(item ?? '').trim();
    if (!isValidValue(clean) || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return out;
}

/**
 * Safely parses AUTOPILOT_BRAND_ACCOUNTS_JSON into a normalized lookup map.
 */
export function parseBrandAccountsJson(rawJson) {
  if (!rawJson) return {};
  if (typeof rawJson === 'object' && !Array.isArray(rawJson)) return rawJson;
  try {
    const parsed = JSON.parse(String(rawJson));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * Loads brandProfiles from content-rules.json (and optional socialAccounts from brands.json)
 * without throwing if config files are absent.
 */
export function loadConfiguredBrandProfiles() {
  const merged = {};
  try {
    const rulesPath = path.join(PUBLISHER_ROOT, 'config', 'content-rules.json');
    if (fs.existsSync(rulesPath)) {
      const parsed = JSON.parse(fs.readFileSync(rulesPath, 'utf-8'));
      const profiles = parsed?.brandProfiles;
      if (profiles && typeof profiles === 'object') {
        for (const [k, v] of Object.entries(profiles)) {
          merged[String(k).toLowerCase()] = v;
        }
      }
    }
  } catch {
    // Non-fatal config load error
  }

  try {
    const brandsPath = path.join(PUBLISHER_ROOT, 'config', 'brands.json');
    if (fs.existsSync(brandsPath)) {
      const parsed = JSON.parse(fs.readFileSync(brandsPath, 'utf-8'));
      for (const b of parsed?.brands || []) {
        const key = String(b?.id || '').toLowerCase();
        if (!key || !b?.socialAccounts) continue;
        if (!merged[key]) merged[key] = b;
        else if (!merged[key].socialAccounts) {
          merged[key] = { ...merged[key], socialAccounts: b.socialAccounts };
        }
      }
    }
  } catch {
    // Non-fatal config load error
  }

  return merged;
}

/**
 * Loads the tracked public account routing map from config/brand-accounts.json
 * (no secrets — safe to commit and share with GitHub Actions).
 */
export function loadBrandAccountsConfig() {
  try {
    const cfgPath = path.join(PUBLISHER_ROOT, 'config', 'brand-accounts.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // Non-fatal config load error
  }
  return { globalDefaults: {}, brands: {} };
}

function getJsonEntryForBrand(map, brandId) {
  if (!map || !brandId) return null;
  const raw = String(brandId).trim();
  const lower = raw.toLowerCase();
  const upper = normalizeBrandKey(raw);
  if (map[raw]) return map[raw];
  if (map[lower]) return map[lower];
  if (map[upper]) return map[upper];
  for (const [k, v] of Object.entries(map)) {
    if (normalizeBrandKey(k) === upper) return v;
  }
  return null;
}

function getPlatformConfigFields(platform) {
  switch (platform) {
    case 'facebook':
      return {
        envPrefix: 'FACEBOOK_PAGE_ID_',
        tokenPrefix: 'META_PAGE_ACCESS_TOKEN_',
        altTokenPrefix: 'FACEBOOK_PAGE_ACCESS_TOKEN_',
        jsonKeys: ['facebookPageIds', 'facebookPageId'],
      };
    case 'instagram':
      return {
        envPrefix: 'INSTAGRAM_ACCOUNT_ID_',
        tokenPrefix: 'INSTAGRAM_ACCESS_TOKEN_',
        altTokenPrefix: 'META_PAGE_ACCESS_TOKEN_',
        jsonKeys: ['instagramAccountIds', 'instagramAccountId'],
      };
    case 'linkedin':
      return {
        envPrefix: 'LINKEDIN_AUTHOR_URN_',
        tokenPrefix: 'LINKEDIN_ACCESS_TOKEN_',
        altTokenPrefix: null,
        jsonKeys: ['linkedinAuthorUrns', 'linkedinAuthorUrn'],
      };
    case 'telegram':
      return {
        envPrefix: 'TELEGRAM_CHAT_ID_',
        tokenPrefix: 'TELEGRAM_BOT_TOKEN_',
        altTokenPrefix: null,
        jsonKeys: ['telegramChatIds', 'telegramChatId'],
      };
    default:
      return null;
  }
}

function isLinkedinPersonalTarget(raw) {
  const s = String(raw || '').trim();
  return /^(personal|me|self)$/i.test(s) || /^urn:li:person:/i.test(s);
}

function isLinkedinPersonalPaused(env = process.env, accountsConfig = null) {
  const raw = String(env.LINKEDIN_PAUSE_PERSONAL || '').trim().toLowerCase();
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  return Boolean(accountsConfig?.globalDefaults?.linkedinPersonalPaused === true);
}

function getGlobalDefaults(platform, env = process.env, accountsConfig = null) {
  switch (platform) {
    case 'facebook': {
      const envIds = parseIdList(env.FACEBOOK_PAGE_ID || env.UPLOAD_POST_FACEBOOK_PAGE_ID || '');
      const cfgIds = parseIdList(accountsConfig?.globalDefaults?.facebookPageIds || []);
      const combined = envIds.length > 0 ? envIds : cfgIds.length > 0 ? cfgIds : [DEFAULT_FACEBOOK_PAGE_ID];
      return combined;
    }
    case 'instagram': {
      const alwaysIds = parseIdList(env.INSTAGRAM_ALWAYS_PUBLISH_IDS || env.AUTOPILOT_INSTAGRAM_GLOBAL_IDS || '');
      const primaryIds = parseIdList(env.INSTAGRAM_ACCOUNT_ID || env.IG_USER_ID || '');
      const cfgAlwaysIds = parseIdList(accountsConfig?.globalDefaults?.instagramAlwaysPublishIds || []);
      return Array.from(new Set([...alwaysIds, ...cfgAlwaysIds, ...primaryIds]));
    }
    case 'linkedin': {
      const envUrns = parseIdList(env.LINKEDIN_AUTHOR_URN || env.LINKEDIN_ORG_ID || '');
      const cfgUrns = parseIdList(accountsConfig?.globalDefaults?.linkedinAuthorUrns || []);
      const personalPaused = isLinkedinPersonalPaused(env, accountsConfig);
      const postBoth =
        !personalPaused &&
        (String(env.LINKEDIN_POST_BOTH || '').toLowerCase() === 'true' ||
          Boolean(accountsConfig?.globalDefaults?.linkedinPostBoth) ||
          (String(env.LINKEDIN_USE_PERSONAL || '').toLowerCase() === 'true' && envUrns.length > 0));
      const base = envUrns.length > 0 ? envUrns : cfgUrns;
      if (postBoth) {
        const hasOrg = base.some((u) => /^urn:li:organization:/i.test(u) || /^\d+$/.test(u));
        const orgDefaults = hasOrg ? [] : ['urn:li:organization:103042291'];
        return Array.from(new Set([...orgDefaults, ...base, 'personal']));
      }
      const filtered = personalPaused ? base.filter((u) => !isLinkedinPersonalTarget(u)) : base;
      if (personalPaused && filtered.length === 0) {
        const orgFallback = String(env.LINKEDIN_ORG_ID || '').trim();
        return [
          orgFallback && /^\d+$/.test(orgFallback)
            ? `urn:li:organization:${orgFallback}`
            : orgFallback.startsWith('urn:li:organization:')
              ? orgFallback
              : 'urn:li:organization:103042291',
        ];
      }
      return Array.from(new Set(filtered));
    }
    case 'telegram':
      return parseIdList(env.TELEGRAM_CHAT_ID || '');
    default:
      return [];
  }
}

function extractTargetsFromObject(obj, jsonKeys = []) {
  if (!obj || typeof obj !== 'object') return [];
  const collected = [];
  for (const key of jsonKeys) {
    if (obj[key] !== undefined && obj[key] !== null) {
      collected.push(...parseIdList(obj[key]));
    }
  }
  return Array.from(new Set(collected));
}

/**
 * Resolves target account IDs (supporting multi-account cross-posting) and optional
 * per-brand token overrides with deterministic priority:
 *   1. Per-brand env var (e.g. FACEBOOK_PAGE_ID_ICEBREAKER)
 *   2. AUTOPILOT_BRAND_ACCOUNTS_JSON[brand.id]
 *   3. brand.socialAccounts / content-rules.json brandProfiles[brand.id].socialAccounts
 *   4. Global default env var (e.g. FACEBOOK_PAGE_ID)
 */
/**
 * Resolves curated Instagram main hub account(s) for a brand under split-hub routing:
 * - @sentaient.ai (17841467094169108): autopilot, legaleagle, sentaient, icebreaker
 * - @sentaient.sai (17841466889608731): mindwave, maya, sphinx, interstellar
 * Only returns a hub when contentScore >= minScoreForHub (default 90) and
 * qaScore >= minQaScoreForHub (default 92, when provided).
 */
export function resolveCuratedInstagramHubs({
  brandId,
  contentScore = null,
  qaScore = null,
  accountsConfig = null,
} = {}) {
  const cfg = accountsConfig || loadBrandAccountsConfig();
  const hubRouting = cfg?.globalDefaults?.instagramHubRouting;
  if (!hubRouting || hubRouting.enabled !== true || !hubRouting.hubs) {
    return [];
  }

  const norm = normalizeBrandKey(brandId).toLowerCase().replace(/_/g, '');
  if (!norm) return [];

  const minScore = Number.isFinite(Number(hubRouting.minScoreForHub)) ? Number(hubRouting.minScoreForHub) : 90;
  const minQa = Number.isFinite(Number(hubRouting.minQaScoreForHub)) ? Number(hubRouting.minQaScoreForHub) : 92;

  if (contentScore !== null && contentScore !== undefined && Number.isFinite(Number(contentScore))) {
    if (Number(contentScore) < minScore) return [];
  }
  if (qaScore !== null && qaScore !== undefined && Number.isFinite(Number(qaScore))) {
    if (Number(qaScore) < minQa) return [];
  }

  const matchedHubs = [];
  for (const [hubId, meta] of Object.entries(hubRouting.hubs)) {
    const brands = Array.isArray(meta?.brands)
      ? meta.brands.map((b) => normalizeBrandKey(b).toLowerCase().replace(/_/g, ''))
      : [];
    if (brands.includes(norm)) {
      matchedHubs.push(String(hubId).trim());
    }
  }
  return Array.from(new Set(matchedHubs));
}

export function resolveBrandPlatformTargets({
  platform,
  brand,
  env = process.env,
  brandProfiles = null,
  useConfigDefaults = env === process.env || env?.AUTOPILOT_USE_CONFIG_DEFAULTS === 'true',
  contentScore = null,
  qaScore = null,
} = {}) {
  const p = String(platform || '').trim().toLowerCase();
  const cfg = getPlatformConfigFields(p);
  if (!cfg) {
    return { targets: [], tokenOverride: null, source: 'unsupported', alsoPostToDefault: false, curatedHubIds: [] };
  }

  const brandId = String(brand?.id || '').trim();
  const brandKey = normalizeBrandKey(brandId);
  const accountsConfig = useConfigDefaults ? loadBrandAccountsConfig() : null;
  const globalDefaults = getGlobalDefaults(p, env, accountsConfig);

  const tokenOverrideRaw =
    (brandKey && isValidValue(env[`${cfg.tokenPrefix}${brandKey}`]) && env[`${cfg.tokenPrefix}${brandKey}`].trim()) ||
    (brandKey && cfg.altTokenPrefix && isValidValue(env[`${cfg.altTokenPrefix}${brandKey}`]) && env[`${cfg.altTokenPrefix}${brandKey}`].trim()) ||
    null;

  const jsonMap = parseBrandAccountsJson(env.AUTOPILOT_BRAND_ACCOUNTS_JSON);
  const jsonEntry = getJsonEntryForBrand(jsonMap, brandId);

  const loadedProfiles = brandProfiles || (useConfigDefaults ? loadConfiguredBrandProfiles() : {});
  const profileEntry = getJsonEntryForBrand(loadedProfiles, brandId);
  const profileSocial = brand?.socialAccounts || profileEntry?.socialAccounts || null;
  const configBrandEntry = accountsConfig ? getJsonEntryForBrand(accountsConfig.brands, brandId) : null;

  const envCrossPostRaw = brandKey ? String(env[`AUTOPILOT_CROSSPOST_DEFAULT_${brandKey}`] || '').trim().toLowerCase() : '';
  const envCrossPost = envCrossPostRaw === 'true';
  const igGlobalCrosspostRaw = String(env.AUTOPILOT_INSTAGRAM_ALWAYS_CROSSPOST_DEFAULTS || '').trim().toLowerCase();
  const explicitlyDisabled =
    envCrossPostRaw === 'false' ||
    jsonEntry?.alsoPostToDefault === false ||
    profileSocial?.alsoPostToDefault === false ||
    configBrandEntry?.alsoPostToDefault === false;
  const igAlwaysCrosspost =
    p === 'instagram' &&
    igGlobalCrosspostRaw !== 'false' &&
    (parseIdList(env.INSTAGRAM_ALWAYS_PUBLISH_IDS || env.AUTOPILOT_INSTAGRAM_GLOBAL_IDS || '').length > 0 ||
      igGlobalCrosspostRaw === 'true' ||
      Boolean(accountsConfig?.globalDefaults?.instagramAlwaysCrosspost === true));
  const alsoPostToDefault =
    !explicitlyDisabled &&
    Boolean(
      envCrossPost ||
      jsonEntry?.alsoPostToDefault === true ||
      profileSocial?.alsoPostToDefault === true ||
      configBrandEntry?.alsoPostToDefault === true ||
      igAlwaysCrosspost
    );

  let targets = [];
  let source = 'global_default';

  const brandEnvTargets = brandKey ? parseIdList(env[`${cfg.envPrefix}${brandKey}`]) : [];
  if (brandEnvTargets.length > 0) {
    targets = brandEnvTargets;
    source = `env:${cfg.envPrefix}${brandKey}`;
  } else {
    const jsonTargets = extractTargetsFromObject(jsonEntry, cfg.jsonKeys);
    if (jsonTargets.length > 0) {
      targets = jsonTargets;
      source = `env:AUTOPILOT_BRAND_ACCOUNTS_JSON[${brandId}]`;
    } else {
      const profileTargets = extractTargetsFromObject(profileSocial, cfg.jsonKeys);
      if (profileTargets.length > 0) {
        targets = profileTargets;
        source = `profile:${brandId}.socialAccounts`;
      } else {
        const configTargets = extractTargetsFromObject(configBrandEntry, cfg.jsonKeys);
        if (configTargets.length > 0) {
          targets = configTargets;
          source = `config:brand-accounts.json[${brandId}]`;
        } else {
          targets = globalDefaults;
          source = 'global_default';
        }
      }
    }
  }

  const hubRoutingEnabled = Boolean(
    p === 'instagram' &&
      useConfigDefaults &&
      accountsConfig?.globalDefaults?.instagramHubRouting?.enabled === true
  );
  const curatedHubIds =
    hubRoutingEnabled && !explicitlyDisabled && igGlobalCrosspostRaw !== 'false'
      ? resolveCuratedInstagramHubs({ brandId, contentScore, qaScore, accountsConfig })
      : [];

  const personalPaused = p === 'linkedin' ? isLinkedinPersonalPaused(env, accountsConfig) : false;
  const linkedinAlsoCrosspost =
    p === 'linkedin' &&
    !explicitlyDisabled &&
    (Boolean(accountsConfig?.globalDefaults?.linkedinAlsoPostToMainOrg === true) ||
      String(env.AUTOPILOT_LINKEDIN_ALSO_POST_MAIN_ORG || '').trim().toLowerCase() === 'true');

  if (hubRoutingEnabled && !explicitlyDisabled) {
    if (curatedHubIds.length > 0 && igGlobalCrosspostRaw !== 'false') {
      const merged = new Set([...targets, ...curatedHubIds]);
      targets = Array.from(merged);
    }
  } else if (p === 'linkedin' && linkedinAlsoCrosspost && source !== 'global_default' && globalDefaults.length > 0) {
    const mainOrgTargets = personalPaused
      ? globalDefaults.filter((t) => !isLinkedinPersonalTarget(t))
      : globalDefaults;
    targets = Array.from(new Set([...targets, ...mainOrgTargets]));
  } else if (alsoPostToDefault && source !== 'global_default' && globalDefaults.length > 0) {
    const merged = igAlwaysCrosspost
      ? new Set([...globalDefaults, ...targets])
      : new Set([...targets, ...globalDefaults]);
    targets = Array.from(merged);
  }

  if (p === 'linkedin' && personalPaused) {
    targets = targets.filter((t) => !isLinkedinPersonalTarget(t));
    if (targets.length === 0) {
      const orgDefaults = globalDefaults.filter((t) => !isLinkedinPersonalTarget(t));
      targets = orgDefaults.length > 0 ? orgDefaults : ['urn:li:organization:103042291'];
    }
  }

  return {
    targets,
    tokenOverride: tokenOverrideRaw,
    source,
    alsoPostToDefault: hubRoutingEnabled
      ? curatedHubIds.length > 0
      : p === 'linkedin' && linkedinAlsoCrosspost
        ? true
        : alsoPostToDefault,
    curatedHubIds,
  };
}
