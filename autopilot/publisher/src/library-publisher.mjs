import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { PUBLISHER_ROOT, REPO_ROOT, loadPublisherEnv } from './env.mjs';
import { loadBrandCatalog } from './rotation.mjs';
import { MAYA_AVATAR_ROSTER } from './maya-avatars.mjs';
import { directCreativePackage, completeSentenceTrim } from './creative-director.mjs';
import {
  EDITORIAL_ARCHETYPES,
  loadBrandCreativeDna,
  renderAvatarLedReel,
  renderEditorialCarousel,
  renderEditorialCover,
  renderEditorialMotionReel,
  renderEditorialStory,
  renderProductDemoReel,
  selectVisualDirection,
} from './editorial-studio.mjs';
import {
  FOCUS_8_BRANDS,
  castAvatarForFormat,
  isAvatarLedReelFormat,
  isReelVideoFormat,
} from './content-format-matrix.mjs';
import { generatePostVisualArt } from './visual-art-generator.mjs';
import { runVisualQualityGate } from './visual-qa.mjs';
import { runAudioQualityGate } from './audio-qa.mjs';
import { publishCampaign } from './upload-post-client.mjs';
import { extractLiveUrlsFromResults } from './direct-publishers.mjs';
import { buildTrackingUrl } from './utm.mjs';
import {
  stripLinksForPlatform,
  buildFirstCommentText,
} from './platform-growth-rules.mjs';
import { requestApprovalWebhook, notifyPublishWebhook, notifyLowestTierReached } from './approval-gate.mjs';
import { persistRunReport } from './persistence.mjs';
import { generatePlannerSnapshot, writePlannerSnapshot } from './proactive-planner.mjs';
import { evaluateContentRules, loadRulesConfig } from './rules-engine.mjs';
import { loadBrandAccountsConfig, resolveBrandPlatformTargets } from './account-routing.mjs';
import { filterTargetsBySafeCeilings } from './platform-rate-limits.mjs';
import { validateBrandContentIntegrity } from './brand-integrity.mjs';
import {
  evaluateScheduleGate,
  loadScheduleConfigSynced,
  normalizeInstagramPlacements,
  saveScheduleConfigSynced,
} from './schedule-config.mjs';
import {
  generateFreshBrandCandidate,
  pickNextFreshBrand,
  shouldGenerateFreshPost,
} from './fresh-content-generator.mjs';

export const DEFAULT_LEDGER_PATH = path.join(PUBLISHER_ROOT, 'data', 'library-publish-ledger.json');
export const DEFAULT_MANIFEST_PATH = path.join(
  REPO_ROOT,
  'autopilot',
  'repos',
  'autopilot-video-engine',
  'public',
  'generated_manifest.json'
);

const LIBRARY_BRAND_PROFILES = {
  fantasyquant: {
    id: 'fantasyquant',
    name: 'Fantasy Quant',
    webUrl: 'https://sentaient.com/fantasyquant',
    heroAsset: 'public/fantasyquant_tunnel_lights_keyart.jpg',
    heroGallery: [
      'public/fantasyquant_tunnel_lights_keyart.jpg',
      'public/autopilot-bg/fantasyquant/golden_turf_macro.jpg',
      'public/autopilot-bg/fantasyquant/twilight_arena_towers.jpg',
    ],
    logoAsset: 'public/fantasyquant_logo_final.png',
    accentHex: '#22C55E',
    bgHex: '#060D16',
    category: 'Quantitative Sports Analytics',
    tagline: 'Game-theory & Monte Carlo leverage modeling in your browser.',
    ctaLabel: 'EXPLORE FANTASY QUANT • SENTAIENT.COM',
    hashtags: ['#FantasyQuant', '#SportsAnalytics', '#DFS', '#SentAIent'],
  },
  lightspeed: {
    id: 'lightspeed',
    name: 'LightSpeed',
    webUrl: 'https://sentaient.com/lightspeed',
    heroAsset: 'public/lightspeed_quantum_amber_keyart.jpg',
    heroGallery: [
      'public/lightspeed_quantum_amber_keyart.jpg',
      'public/autopilot-bg/lightspeed/titanium_aerospace_wing.jpg',
      'public/autopilot-bg/lightspeed/amber_horizon_beam.jpg',
    ],
    logoAsset: 'public/lightspeed_logo_final.png',
    accentHex: '#F59E0B',
    bgHex: '#070B14',
    category: 'Autonomous Security & Runtime',
    tagline: 'Autonomous AI CTO defense against zero-day exploits.',
    ctaLabel: 'EXPLORE LIGHTSPEED • SENTAIENT.COM',
    hashtags: ['#LightSpeed', '#CyberSecurity', '#AICloud', '#SentAIent'],
  },
  elevate: {
    id: 'elevate',
    name: 'Elevate',
    webUrl: 'https://sentaient.com/elevate',
    heroAsset: 'public/elevate_action_hero.jpg',
    heroGallery: [
      'public/elevate_action_hero.jpg',
      'public/elevate_survival_storm.jpg',
      'public/elevate_cliff_drop.jpg',
      'public/autopilot-bg/elevate/bluebird_powder_crest.jpg',
    ],
    logoAsset: 'public/elevate_logo_final.png',
    accentHex: '#38BDF8',
    bgHex: '#050914',
    category: 'Backcountry Snowboarding Survival Game',
    tagline: 'Carve Alaskan spines, drop 400ft granite cliffs & survive alpine whiteouts.',
    ctaLabel: 'DROP IN LIVE • SENTAIENT.COM',
    hashtags: ['#ElevateGame', '#BackcountrySnowboarding', '#SurvivalGame', '#SentAIent'],
  },
  interstellar: {
    id: 'interstellar',
    name: 'Interstellar',
    webUrl: 'https://sentaient.com/interstellar',
    heroAsset: 'public/autopilot-bg/interstellar/orbital_horizon.jpg',
    heroGallery: [
      'public/autopilot-bg/interstellar/orbital_horizon.jpg',
      'public/autopilot-bg/interstellar/solar_sail_glint.jpg',
      'public/autopilot-bg/interstellar/emerald_nebula_void.jpg',
      'public/deep_space_bg.png',
    ],
    logoAsset: 'public/interstellar_logo_final.png',
    accentHex: '#00D4FF',
    bgHex: '#050712',
    category: 'Browser 3D Space Strategy',
    tagline: 'Real-time orbital command & resource simulation on the web.',
    ctaLabel: 'PLAY IN BROWSER • SENTAIENT.COM',
    hashtags: ['#Interstellar', '#Web3D', '#SpaceSim', '#SentAIent'],
  },
  sphinx: {
    id: 'sphinx',
    name: 'Sphinx',
    webUrl: 'https://sentaient.com/sphinx',
    heroAsset: 'public/sphinx_storm_radar_keyart.jpg',
    heroGallery: [
      'public/sphinx_storm_radar_keyart.jpg',
      'public/sphinx_perimeter_night_keyart.jpg',
      'public/autopilot-bg/sphinx/ridge_overlook_dusk.jpg',
    ],
    logoAsset: 'public/sphinx_logo_final.png',
    accentHex: '#10B981',
    bgHex: '#040B0E',
    category: 'Real-Time Risk & Threat Intelligence',
    tagline: 'Proactive telemetry & sub-second anomaly containment.',
    ctaLabel: 'EXPLORE SPHINX • SENTAIENT.COM',
    hashtags: ['#Sphinx', '#ThreatIntel', '#SentAIent'],
  },
  mindwave: {
    id: 'mindwave',
    name: 'MindWave',
    webUrl: 'https://sentaient.com/mindwave',
    heroAsset: 'public/mindwave_focus_keyart.jpg',
    heroGallery: [
      'public/mindwave_focus_keyart.jpg',
      'public/mindwave_calm_sanctuary.jpg',
      'public/mindwave_sleep_waves.jpg',
    ],
    logoAsset: 'public/mindwave-lotus-clean.png',
    accentHex: '#A78BFA',
    bgHex: '#070614',
    category: 'Acoustic Brainwave Entrainment',
    tagline: 'Science-backed binaural acoustics for focus, calm & recovery.',
    ctaLabel: 'EXPERIENCE MINDWAVE • SENTAIENT.COM',
    hashtags: ['#MindWave', '#NeuroWellness', '#BinauralBeats', '#SentAIent'],
  },
  legaleagle: {
    id: 'legaleagle',
    name: 'Legal Eagle',
    webUrl: 'https://sentaient.com/legaleagle',
    heroAsset: 'public/autopilot-bg/legaleagle/sunlit_marble_colonnade.jpg',
    heroGallery: [
      'public/autopilot-bg/legaleagle/sunlit_marble_colonnade.jpg',
      'public/autopilot-bg/legaleagle/mahogany_brass_study.jpg',
      'public/autopilot-bg/legaleagle/obsidian_glass_scales.jpg',
    ],
    logoAsset: 'public/legal_eagle_logo.png',
    accentHex: '#FBBF24',
    bgHex: '#080A12',
    category: 'Contract Clause Intelligence',
    tagline: 'Clause-by-clause commercial risk review in seconds.',
    ctaLabel: 'EXPLORE LEGAL EAGLE • SENTAIENT.COM',
    hashtags: ['#LegalEagle', '#LegalTech', '#ContractReview', '#SentAIent'],
  },
  pyramid: {
    id: 'pyramid',
    name: 'PyRAmid',
    webUrl: 'https://sentaient.com/pyramid',
    heroAsset: 'public/pyramid_venture_glass_keyart.jpg',
    heroGallery: [
      'public/pyramid_venture_glass_keyart.jpg',
      'public/pyramid_copper_studio_keyart.jpg',
      'public/autopilot-bg/pyramid/travertine_steps_sunlight.jpg',
    ],
    logoAsset: 'public/pyramid_logo_final.png',
    accentHex: '#F97316',
    bgHex: '#09070F',
    category: 'Autonomous Venture Studio',
    tagline: 'Autonomous opportunity discovery, validation & venture execution.',
    ctaLabel: 'EXPLORE PYRAMID • SENTAIENT.COM',
    hashtags: ['#PyRAmid', '#VentureAI', '#SentAIent'],
  },
  liquid: {
    id: 'liquid',
    name: 'Liquid',
    webUrl: 'https://sentaient.com/liquid',
    heroAsset: 'public/liquid_treasury_ocean.jpg',
    heroGallery: [
      'public/liquid_treasury_ocean.jpg',
      'public/autopilot-bg/liquid/daylight_water_caustics.jpg',
      'public/autopilot-bg/liquid/frosted_glass_horizon.jpg',
    ],
    logoAsset: 'public/liquid_logo_final.png',
    accentHex: '#38BDF8',
    bgHex: '#040914',
    category: 'Adaptive Liquidity Intelligence',
    tagline: 'Real-time multi-market liquidity & execution telemetry.',
    ctaLabel: 'EXPLORE LIQUID • SENTAIENT.COM',
    hashtags: ['#Liquid', '#Quant', '#SentAIent'],
  },
  autopilot: {
    id: 'autopilot',
    name: 'AutoPilot',
    webUrl: 'https://sentaient.com/autopilot',
    heroAsset: 'public/autopilot_editorial_studio_keyart.jpg',
    heroGallery: [
      'public/autopilot_editorial_studio_keyart.jpg',
      'public/autopilot_kinetic_light_keyart.jpg',
      'public/autopilot-bg/autopilot/daylight_editorial_studio.jpg',
    ],
    logoAsset: 'public/autopilot_logo.png',
    accentHex: '#38BDF8',
    bgHex: '#050814',
    category: 'Autonomous Marketing Engine',
    tagline: 'Orchestrate verified brand content, avatars & telemetry across channels.',
    ctaLabel: 'EXPLORE AUTOPILOT • SENTAIENT.COM',
    hashtags: ['#AutoPilot', '#AgenticMarketing', '#SentAIent'],
  },
  maya: {
    id: 'maya',
    name: 'Maya',
    webUrl: 'https://sentaient.com/maya',
    heroAsset: 'public/autopilot-bg/maya/studio_prism.jpg',
    heroGallery: [
      'public/autopilot-bg/maya/studio_prism.jpg',
      'public/autopilot-bg/maya/silk_light_ribbon.jpg',
      'public/autopilot-bg/maya/warm_atelier_glow.jpg',
    ],
    logoAsset: 'public/maya_logo_final.png',
    accentHex: '#E879F9',
    bgHex: '#0A0614',
    category: '3D Expressive AI Concierge',
    tagline: 'Real-time 3D AI concierge and content director in your browser.',
    ctaLabel: 'TALK TO MAYA LIVE • SENTAIENT.COM',
    hashtags: ['#MayaAI', '#3DAvatar', '#SentAIent'],
  },
  icebreaker: {
    id: 'icebreaker',
    name: 'Icebreaker',
    webUrl: 'https://sentaient.com/icebreaker',
    heroAsset: 'public/autopilot-bg/icebreaker/sunlit_cafe_table.jpg',
    heroGallery: [
      'public/autopilot-bg/icebreaker/sunlit_cafe_table.jpg',
      'public/autopilot-bg/icebreaker/twilight_rooftop_bokeh.jpg',
      'public/autopilot-bg/icebreaker/morning_park_walkway.jpg',
    ],
    logoAsset: 'public/icebreaker_logo.png',
    accentHex: '#FF6B35',
    bgHex: '#0B0D18',
    category: 'Social Discovery & Real-World Connection',
    tagline: 'Turn real-world moments into authentic connections.',
    ctaLabel: 'OPEN ICEBREAKER • SENTAIENT.COM',
    hashtags: ['#Icebreaker', '#RealWorldSocial', '#SentAIent'],
  },
  matrix: {
    id: 'matrix',
    name: 'Matrix',
    webUrl: 'https://sentaient.com/matrix',
    heroAsset: 'public/autopilot-bg/matrix/emerald_glass_atrium.jpg',
    heroGallery: [
      'public/autopilot-bg/matrix/emerald_glass_atrium.jpg',
      'public/autopilot-bg/matrix/carbon_light_channels.jpg',
      'public/autopilot-bg/matrix/concrete_studio_loft.jpg',
    ],
    logoAsset: 'public/matrix_logo_final.png',
    accentHex: '#10B981',
    bgHex: '#040B08',
    category: 'Multi-Agent AI Studio',
    tagline: 'Visual multi-agent workflows powered by local & cloud intelligence.',
    ctaLabel: 'OPEN MATRIX • SENTAIENT.COM',
    hashtags: ['#MatrixAI', '#MultiAgent', '#SentAIent'],
  },
  contangoquant: {
    id: 'contangoquant',
    name: 'Contango Quant',
    webUrl: 'https://sentaient.com/contango',
    heroAsset: 'public/autopilot-bg/contangoquant/brushed_gold_waves.jpg',
    heroGallery: [
      'public/autopilot-bg/contangoquant/brushed_gold_waves.jpg',
      'public/autopilot-bg/contangoquant/twilight_maritime_horizon.jpg',
      'public/autopilot-bg/contangoquant/amber_prism_refraction.jpg',
    ],
    logoAsset: 'public/assets/images/contango_quant_logo_new.png',
    accentHex: '#FBBF24',
    bgHex: '#09080E',
    category: 'Quantitative Commodity & Term Analytics',
    tagline: 'Structured futures curve & volatility regime intelligence.',
    ctaLabel: 'EXPLORE CONTANGO QUANT • SENTAIENT.COM',
    hashtags: ['#ContangoQuant', '#QuantAnalytics', '#SentAIent'],
  },
  sentaient: {
    id: 'sentaient',
    name: 'SentAIent',
    webUrl: 'https://sentaient.com',
    heroAsset: 'public/sentaient_cobalt_prism_keyart.jpg',
    heroGallery: [
      'public/sentaient_cobalt_prism_keyart.jpg',
      'public/autopilot-bg/sentaient/sunlit_glass_pavilion.jpg',
      'public/autopilot-bg/sentaient/alabaster_iridescent_spheres.jpg',
    ],
    logoAsset: 'public/sentaient_logo_final.png',
    accentHex: '#00D4FF',
    bgHex: '#05070E',
    category: 'Human-Centered AI Ecosystem',
    tagline: 'Specialized AI web apps engineered for real-world leverage.',
    ctaLabel: 'EXPLORE ECOSYSTEM • SENTAIENT.COM',
    hashtags: ['#SentAIent', '#AIApps', '#AgenticAI'],
  },
};

export function normalizeBrandKey(rawBrand) {
  const token = String(rawBrand || 'sentaient')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  if (token.includes('fantasy')) return 'fantasyquant';
  if (token.includes('lightspeed')) return 'lightspeed';
  if (token.includes('elevate')) return 'elevate';
  if (token.includes('interstellar')) return 'interstellar';
  if (token.includes('sphinx')) return 'sphinx';
  if (token.includes('mindwave')) return 'mindwave';
  if (token.includes('legal')) return 'legaleagle';
  if (token.includes('pyramid')) return 'pyramid';
  if (token.includes('liquid')) return 'liquid';
  if (token.includes('autopilot')) return 'autopilot';
  if (token.includes('maya')) return 'maya';
  if (token.includes('icebreaker')) return 'icebreaker';
  if (token.includes('matrix')) return 'matrix';
  if (token.includes('contango')) return 'contangoquant';
  return 'sentaient';
}

export function resolveLibraryBrandMeta(rawBrand, catalog = null) {
  const id = normalizeBrandKey(rawBrand);
  const base = LIBRARY_BRAND_PROFILES[id] || LIBRARY_BRAND_PROFILES.sentaient;
  const catalogBrand = catalog?.brands?.find((b) => b.id === id) || null;
  const heroAsset = fs.existsSync(path.join(REPO_ROOT, base.heroAsset))
    ? base.heroAsset
    : catalogBrand?.heroAssets?.[0] || 'public/sentaient_cobalt_prism_keyart.jpg';
  const logoAsset = fs.existsSync(path.join(REPO_ROOT, base.logoAsset))
    ? base.logoAsset
    : catalogBrand?.logoAsset || 'public/sentaient_logo_final.png';

  return {
    ...base,
    heroAsset,
    logoAsset,
    signupUrl: catalogBrand?.signupUrl || 'https://sentaient.com',
    audience: catalogBrand?.audience || 'Builders, strategists & operators',
    valueProps: catalogBrand?.valueProps || [base.tagline],
  };
}

/**
 * Strips unverified generic promo promises (e.g. "sign up free", "free account")
 * unless explicitly authorized for that brand, keeping copy accurate to real product offers.
 */
export function sanitizeLibraryCopy(text, { allowFreeClaim = false } = {}) {
  let clean = String(text || '').trim();
  if (!allowFreeClaim) {
    clean = clean
      .replace(/\b(sign\s*up\s*free|free\s*sign\s*up|free\s*account|for\s*free)\b/gi, 'get started')
      .replace(/\btry\s+free\b/gi, 'explore live')
      .replace(/\bfree\s+in\s+seconds\b/gi, 'in seconds')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }
  return clean;
}

export function makeDedupeKey(brandName, title) {
  const b = normalizeBrandKey(brandName);
  const t = String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return `${b}::${t}`;
}

export function loadPublishLedger(ledgerPath = DEFAULT_LEDGER_PATH) {
  if (!fs.existsSync(ledgerPath)) {
    return { entries: [] };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(ledgerPath, 'utf-8'));
    return { entries: Array.isArray(parsed?.entries) ? parsed.entries : [] };
  } catch {
    return { entries: [] };
  }
}

export function savePublishLedger(ledger, ledgerPath = DEFAULT_LEDGER_PATH) {
  fs.mkdirSync(path.dirname(ledgerPath), { recursive: true });
  fs.writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2), 'utf-8');
}

const REMOTE_STATE_BUCKET = 'autopilot-secrets';
const REMOTE_LEDGER_OBJECT = 'library-publish-ledger.json';
const DEFAULT_SUPABASE_PROJECT_URL = 'https://iutmwkcfbxtdxbsfnnio.supabase.co';

function getRemoteStateClientConfig(env = process.env) {
  const supabaseUrl =
    env.AUTOPILOT_LIBRARY_SUPABASE_URL ||
    env.NEXT_PUBLIC_SUPABASE_URL ||
    env.SUPABASE_URL ||
    env.VITE_SUPABASE_URL ||
    DEFAULT_SUPABASE_PROJECT_URL;
  const supabaseKey =
    env.SUPABASE_SECRET_KEY ||
    env.SUPABASE_SERVICE_ROLE_KEY ||
    env.SUPABASE_SERVICE_KEY ||
    env.SUPABASE_KEY ||
    env.AUTOPILOT_LIBRARY_SUPABASE_KEY ||
    null;
  if (!supabaseUrl || !supabaseKey || supabaseUrl.includes('dummy.supabase.co')) return null;
  return { supabaseUrl, supabaseKey };
}

/**
 * Pure merge helper: unions ledger entries by runId, keeping the richer/newer entry
 * (more liveUrls, or newer evaluatedAt / publishedAt) in chronological order.
 */
export function mergeLedgerEntries(localEntries = [], remoteEntries = []) {
  const byId = new Map();
  for (const entry of [...(remoteEntries || []), ...(localEntries || [])]) {
    if (!entry?.runId) continue;
    const prev = byId.get(entry.runId);
    if (!prev) {
      byId.set(entry.runId, entry);
      continue;
    }
    const prevUrls = Array.isArray(prev.liveUrls) ? prev.liveUrls.length : 0;
    const nextUrls = Array.isArray(entry.liveUrls) ? entry.liveUrls.length : 0;
    if (nextUrls > prevUrls) {
      byId.set(entry.runId, entry);
      continue;
    }
    if (nextUrls < prevUrls) continue;
    const prevTs = new Date(prev.evaluatedAt || prev.publishedAt || 0).getTime();
    const nextTs = new Date(entry.evaluatedAt || entry.publishedAt || 0).getTime();
    if (nextTs >= prevTs) {
      byId.set(entry.runId, entry);
    }
  }
  return Array.from(byId.values()).sort(
    (a, b) => new Date(a.publishedAt || 0).getTime() - new Date(b.publishedAt || 0).getTime()
  );
}

/**
 * Saves arbitrary JSON state to the private Supabase Storage bucket (`autopilot-secrets`)
 * so scheduled GitHub Actions never need to `git push` back to `main` (0 Netlify deploy credits).
 */
export async function saveRemoteJsonState(objectPath, data, env = process.env) {
  const cfg = getRemoteStateClientConfig(env);
  if (!cfg) return false;
  try {
    const supabase = createClient(cfg.supabaseUrl, cfg.supabaseKey);
    const payload = Buffer.from(JSON.stringify(data, null, 2), 'utf-8');
    const { error } = await supabase.storage
      .from(REMOTE_STATE_BUCKET)
      .upload(objectPath, payload, { contentType: 'application/json', upsert: true });
    if (error && /bucket.*not.*found/i.test(error.message || '')) {
      await supabase.storage.createBucket(REMOTE_STATE_BUCKET, { public: false }).catch(() => {});
      const retry = await supabase.storage
        .from(REMOTE_STATE_BUCKET)
        .upload(objectPath, payload, { contentType: 'application/json', upsert: true });
      return !retry.error;
    }
    return !error;
  } catch {
    return false;
  }
}

export async function loadRemoteJsonState(objectPath, env = process.env) {
  const cfg = getRemoteStateClientConfig(env);
  if (!cfg) return null;
  try {
    const supabase = createClient(cfg.supabaseUrl, cfg.supabaseKey);
    const { data, error } = await supabase.storage
      .from(REMOTE_STATE_BUCKET)
      .download(objectPath);
    if (!error && data) {
      return JSON.parse(await data.text());
    }
  } catch {
    // Graceful fallback to local disk
  }
  return null;
}

export async function loadPublishLedgerSynced(ledgerPath = DEFAULT_LEDGER_PATH, env = process.env) {
  const local = loadPublishLedger(ledgerPath);
  const cfg = getRemoteStateClientConfig(env);
  if (!cfg) return local;
  try {
    const supabase = createClient(cfg.supabaseUrl, cfg.supabaseKey);
    const { data, error } = await supabase.storage
      .from(REMOTE_STATE_BUCKET)
      .download(REMOTE_LEDGER_OBJECT);
    if (!error && data) {
      const remote = JSON.parse(await data.text());
      const merged = { entries: mergeLedgerEntries(local.entries, remote?.entries || []) };
      return merged;
    }
  } catch {
    // Graceful fallback to local disk
  }
  return local;
}

export async function savePublishLedgerSynced(ledger, ledgerPath = DEFAULT_LEDGER_PATH, env = process.env) {
  savePublishLedger(ledger, ledgerPath);
  return saveRemoteJsonState(REMOTE_LEDGER_OBJECT, ledger, env);
}

/**
 * Writes published/posted status, platforms, live URLs, and render metadata
 * directly back onto the Supabase `autopilot_content` row (updating existing
 * library rows or upserting tracking rows for fresh generated posts).
 */
export async function markLibraryItemPublishedInSupabase({
  libraryId = null,
  runId = null,
  status = 'published',
  platforms = [],
  liveUrls = [],
  publishedAt = new Date().toISOString(),
  visualArchetype = null,
  postFormat = null,
  qaScore = 90,
  coverHeadline = '',
  brandName = 'SentAIent',
  title = '',
  content = '',
  contentOrigin = 'library_archive',
  env = process.env,
  fetchImpl = fetch,
} = {}) {
  const sbUrl = String(
    env.AUTOPILOT_LIBRARY_SUPABASE_URL ||
      env.NEXT_PUBLIC_SUPABASE_URL ||
      env.SUPABASE_URL ||
      env.VITE_SUPABASE_URL ||
      DEFAULT_SUPABASE_PROJECT_URL
  )
    .trim()
    .replace(/\/+$/, '');
  const sbKey = String(
    env.AUTOPILOT_LIBRARY_SUPABASE_KEY ||
      env.SUPABASE_SECRET_KEY ||
      env.SUPABASE_SERVICE_ROLE_KEY ||
      env.SUPABASE_SERVICE_KEY ||
      ''
  ).trim();

  if (!sbUrl || !sbKey || /dummy\.supabase\.co/i.test(sbUrl)) {
    return { ok: false, skipped: true, error: 'Missing Supabase service credentials.' };
  }

  const normalizedStatus = status === 'partial' ? 'partial' : 'published';
  const isFreshId = !libraryId || String(libraryId).startsWith('fresh_') || contentOrigin === 'fresh_generated';
  const targetId = isFreshId ? String(runId || libraryId || `post_${Date.now()}`) : String(libraryId);
  const headers = {
    apikey: sbKey,
    Authorization: `Bearer ${sbKey}`,
    'Content-Type': 'application/json',
  };

  try {
    let existingRow = null;
    if (!isFreshId) {
      const getRes = await fetchImpl(
        `${sbUrl}/rest/v1/autopilot_content?id=eq.${encodeURIComponent(targetId)}&select=id,status,details&limit=1`,
        { headers }
      );
      if (getRes.ok) {
        const arr = await getRes.json().catch(() => []);
        existingRow = Array.isArray(arr) ? arr[0] || null : null;
      }
    }

    const baseDetails = existingRow?.details && typeof existingRow.details === 'object' ? existingRow.details : {};
    const mergedDetails = {
      ...baseDetails,
      status: normalizedStatus,
      publishCategory: 'posted',
      publishedAt,
      postedRunId: runId || baseDetails.postedRunId || null,
      postedPlatforms: Array.isArray(platforms) && platforms.length ? platforms : baseDetails.postedPlatforms || [],
      liveUrls: Array.isArray(liveUrls) && liveUrls.length ? liveUrls : baseDetails.liveUrls || [],
      visualArchetype: visualArchetype || baseDetails.visualArchetype || null,
      postFormat: postFormat || baseDetails.postFormat || null,
      qaScore: qaScore ?? baseDetails.qaScore ?? null,
      coverHeadline: coverHeadline || baseDetails.coverHeadline || '',
      contentOrigin,
    };

    if (existingRow) {
      const patchRes = await fetchImpl(
        `${sbUrl}/rest/v1/autopilot_content?id=eq.${encodeURIComponent(targetId)}`,
        {
          method: 'PATCH',
          headers: { ...headers, Prefer: 'return=minimal' },
          body: JSON.stringify({
            status: normalizedStatus,
            details: mergedDetails,
          }),
        }
      );
      if (!patchRes.ok) {
        const txt = await patchRes.text().catch(() => '');
        return { ok: false, id: targetId, mode: 'updated', error: `PATCH HTTP ${patchRes.status}: ${txt.slice(0, 160)}` };
      }
      return { ok: true, id: targetId, mode: 'updated', status: normalizedStatus };
    }

    // Insert tracking row for freshly generated posts or unmatched IDs
    let nextContentNumber = Math.floor(Date.now() / 1000) % 2_000_000_000;
    const maxRes = await fetchImpl(
      `${sbUrl}/rest/v1/autopilot_content?select=content_number&order=content_number.desc&limit=1`,
      { headers }
    );
    if (maxRes.ok) {
      const maxArr = await maxRes.json().catch(() => []);
      const topNum = Number(Array.isArray(maxArr) && maxArr[0]?.content_number);
      if (Number.isFinite(topNum) && topNum >= 0) nextContentNumber = Math.trunc(topNum) + 1;
    }

    const scoreVal = Math.max(0, Math.min(100, Math.round(Number(qaScore) || 90)));
    const upsertRow = {
      content_number: nextContentNumber,
      id: targetId,
      piece_id: targetId,
      timestamp: publishedAt,
      type: 'social',
      title: String(title || coverHeadline || targetId).slice(0, 280),
      app_name: brandName,
      brand_name: brandName,
      content: String(content || coverHeadline || title || '').slice(0, 4000),
      platform: Array.isArray(platforms) && platforms[0] ? String(platforms[0]) : 'multi',
      status: normalizedStatus,
      overall_score: scoreVal,
      score_grade: scoreVal >= 90 ? 'S' : scoreVal >= 80 ? 'A' : 'B',
      category: isFreshId ? 'fresh_generated' : 'library_archive',
      details: mergedDetails,
    };

    const upRes = await fetchImpl(`${sbUrl}/rest/v1/autopilot_content?on_conflict=id`, {
      method: 'POST',
      headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(upsertRow),
    });
    if (!upRes.ok) {
      const txt = await upRes.text().catch(() => '');
      return { ok: false, id: targetId, mode: 'inserted', error: `UPSERT HTTP ${upRes.status}: ${txt.slice(0, 160)}` };
    }
    return { ok: true, id: targetId, mode: 'inserted', status: normalizedStatus };
  } catch (err) {
    return { ok: false, id: targetId, error: err?.message || String(err) };
  }
}

/**
 * Anti-ban & server-protection guard: checks 24h publish cap, minimum cooldown
 * between live posts, and last-published brand spacing before allowing any upload.
 */
export function checkRateLimitSafety({
  ledgerEntries = [],
  now = new Date(),
  maxPer24h = 6,
  minCooldownMinutes = 90,
  forceCooldown = false,
} = {}) {
  const liveEntries = (ledgerEntries || []).filter(
    (e) => !e.dryRun && (e.status === 'published' || e.status === 'partial')
  );
  const cutoff24h = now.getTime() - 24 * 3600 * 1000;
  const last24h = liveEntries.filter((e) => new Date(e.publishedAt).getTime() >= cutoff24h);

  if (last24h.length >= maxPer24h) {
    return {
      allowed: false,
      reason: `24h safety cap reached (${last24h.length}/${maxPer24h} live library posts in last 24h).`,
      liveIn24h: last24h.length,
    };
  }

  const latest = [...liveEntries].sort((a, b) =>
    String(b.publishedAt || '').localeCompare(String(a.publishedAt || ''))
  )[0];

  if (latest && !forceCooldown) {
    const elapsedMin = (now.getTime() - new Date(latest.publishedAt).getTime()) / 60000;
    if (elapsedMin < minCooldownMinutes) {
      return {
        allowed: false,
        reason: `Cooldown active (${Math.round(elapsedMin)}m elapsed < ${minCooldownMinutes}m min gap between live library posts).`,
        liveIn24h: last24h.length,
        waitMinutes: Math.ceil(minCooldownMinutes - elapsedMin),
      };
    }
  }

  return {
    allowed: true,
    liveIn24h: last24h.length,
    lastBrandId: latest?.brandId || null,
  };
}

/**
 * Deduplicates and ranks accumulated library candidates strictly by overall_score (desc),
 * skipping items already published in the ledger and separating repeated brands.
 */
const FOCUS_8_SET = new Set(FOCUS_8_BRANDS);

/**
 * Ranks library candidates so open Focus-8 accounts—especially starved brands
 * like Icebreaker (>=18h since last live post)—never get buried behind high-score
 * items from recently posted brands or non-Focus-8 apps.
 */
export function rankLibraryCandidatesByFairness({
  candidates = [],
  ledgerEntries = [],
  nowMs = Date.now(),
  starvationHours = 18,
  appOpenMap = null,
} = {}) {
  const enriched = (candidates || []).map((c, idx) => {
    const brandId = normalizeBrandKey(c.brandId || c.brandName);
    const isFocus8 = FOCUS_8_SET.has(brandId);
    const lastBrandTs = (ledgerEntries || [])
      .filter((e) => !e.dryRun && normalizeBrandKey(e.brandId || e.brandName) === brandId)
      .reduce((mx, e) => Math.max(mx, new Date(e.publishedAt || 0).getTime() || 0), 0);
    const hoursSinceBrandPost = lastBrandTs > 0 ? (nowMs - lastBrandTs) / 3600000 : Infinity;
    const brandStarved = isFocus8 && hoursSinceBrandPost >= starvationHours;
    const appOpen = appOpenMap ? Boolean(appOpenMap.get(c.libraryId ?? idx)) : true;
    const scoreBand = Number(c.score || 0) >= 90 ? 1 : 0;
    return { c, idx, brandId, isFocus8, lastBrandTs, brandStarved, appOpen, scoreBand };
  });

  enriched.sort((a, b) => {
    if (a.appOpen !== b.appOpen) return a.appOpen ? -1 : 1;
    if (a.isFocus8 !== b.isFocus8) return a.isFocus8 ? -1 : 1;
    if (a.brandStarved !== b.brandStarved) return a.brandStarved ? -1 : 1;
    if (a.lastBrandTs !== b.lastBrandTs) return a.lastBrandTs - b.lastBrandTs;
    if (a.scoreBand !== b.scoreBand) return b.scoreBand - a.scoreBand;
    if (Number(b.c.score || 0) !== Number(a.c.score || 0)) return Number(b.c.score || 0) - Number(a.c.score || 0);
    return a.idx - b.idx;
  });

  return enriched.map((x) => x.c);
}

export function selectTopLibraryCandidates({
  rawItems = [],
  ledgerEntries = [],
  minScore = 88,
  brandFilter = null,
  avoidBrandId = null,
  limit = 1,
  enforceBrandIntegrity = true,
  brandBlacklist = [],
} = {}) {
  const completedEntries = (ledgerEntries || []).filter(
    (e) => !e.dryRun && (e.status === 'published' || e.status === 'partial' || e.status === 'awaiting_approval')
  );
  const publishedIds = new Set(completedEntries.map((e) => e.libraryId));
  const publishedKeys = new Set();
  for (const e of completedEntries) {
    if (e.dedupeKey) publishedKeys.add(e.dedupeKey);
    if (e.coverHeadline) {
      publishedKeys.add(makeDedupeKey(e.brandId || e.brandName, e.coverHeadline));
    }
  }
  const blacklisted = new Set((brandBlacklist || []).map((b) => normalizeBrandKey(b)));
  const candidates = [];

  for (const item of rawItems) {
    const title = item?.title || item?.details?.title || '';
    const brandName = item?.brand_name || item?.details?.brandName || item?.app_name || 'SentAIent';
    const brandId = normalizeBrandKey(brandName);
    const score = Number(item?.overall_score ?? item?.details?.scores?.overall ?? 0);
    const itemStatus = String(item?.status || '').trim().toLowerCase();
    if (!title || score < minScore) continue;
    if (itemStatus === 'published' || itemStatus === 'partial') continue;
    if (brandFilter && brandId !== normalizeBrandKey(brandFilter)) continue;
    if (blacklisted.has(brandId)) continue;

    const dedupeKey = makeDedupeKey(brandName, title);
    if (
      publishedIds.has(item.id) ||
      publishedKeys.has(dedupeKey) ||
      item?.details?.publishCategory === 'posted' ||
      Boolean(item?.details?.postedRunId)
    ) {
      continue;
    }

    const bodyText = sanitizeLibraryCopy(
      item?.content || item?.details?.content || item?.details?.script || item?.details?.description || ''
    );
    if (!bodyText || bodyText.length < 40) continue;

    if (enforceBrandIntegrity) {
      const integrity = validateBrandContentIntegrity({ brandId, title, bodyText });
      if (!integrity.valid) {
        continue;
      }
    }

    candidates.push({
      libraryId: item.id,
      dedupeKey,
      brandId,
      brandName,
      title: sanitizeLibraryCopy(title),
      type: item?.type || 'social',
      status: item?.status || 'ready',
      grade: item?.score_grade || item?.details?.scores?.grade || 'S',
      score,
      platform: String(item?.platform || item?.details?.platform || '').trim().toLowerCase(),
      bodyText,
      projectedPerformance: item?.details?.performance || null,
      projectedScores: item?.details?.scores || null,
      websiteUrl: item?.website_url || item?.details?.websiteUrl || null,
      timestamp: item?.timestamp || item?.created_at || null,
    });
  }

  candidates.sort((a, b) => {
    const scoreDiff = b.score - a.score;
    if (scoreDiff !== 0) return scoreDiff;
    const aUnpub = a.status === 'published' ? 1 : 0;
    const bUnpub = b.status === 'published' ? 1 : 0;
    if (aUnpub !== bUnpub) return aUnpub - bUnpub;
    if (avoidBrandId) {
      const aAvoid = a.brandId === avoidBrandId ? 1 : 0;
      const bAvoid = b.brandId === avoidBrandId ? 1 : 0;
      if (aAvoid !== bAvoid) return aAvoid - bAvoid;
    }
    return String(b.timestamp || '').localeCompare(String(a.timestamp || ''));
  });

  const seenKeys = new Set();
  const deduped = [];
  for (const c of candidates) {
    if (seenKeys.has(c.dedupeKey)) continue;
    seenKeys.add(c.dedupeKey);
    deduped.push(c);
    if (deduped.length >= Math.max(1, limit)) break;
  }

  return deduped;
}

/**
 * Partitions all unpublished, deduplicated, integrity-verified library candidates
 * strictly highest-score first into S-tier (90-100%), A-tier (threshold-89%), and
 * lowest tier (floor..threshold-1, default 70-79% held behind approval gate).
 */
export function partitionLibraryCandidatesByTier({
  rawItems = [],
  ledgerEntries = [],
  brandFilter = null,
  avoidBrandId = null,
  enforceBrandIntegrity = true,
  brandBlacklist = [],
  lowestTierThreshold = 80,
  lowestTierFloor = 70,
} = {}) {
  const all = selectTopLibraryCandidates({
    rawItems,
    ledgerEntries,
    minScore: lowestTierFloor,
    brandFilter,
    avoidBrandId,
    limit: 500,
    enforceBrandIntegrity,
    brandBlacklist,
  });

  const tierS = all.filter((c) => c.score >= 90);
  const tierA = all.filter((c) => c.score >= lowestTierThreshold && c.score < 90);
  const tierLowest = all.filter((c) => c.score >= lowestTierFloor && c.score < lowestTierThreshold);
  const autoEligible = [...tierS, ...tierA];

  return {
    tierS,
    tierA,
    tierLowest,
    autoEligible,
    counts: {
      tier90Plus: tierS.length,
      tier80To89: tierA.length,
      tier70To79: tierLowest.length,
    },
  };
}

const LINKEDIN_ONLY_BOILERPLATE_RE =
  /\b(sec\s+filing|board\s+resolution|rfp\s+compliance|procurement\s+policy|soc\s*2\s+audit\s+memo|quarterly\s+earnings\s+call|investor\s+relations\s+notice|merger\s+agreement)\b/i;

/**
 * Determines whether a LinkedIn-tagged library item is also suitable for Instagram & Facebook.
 * Because every SentAIent app has its own dedicated Instagram Business account, product,
 * educational, strategic, and visual stories are cross-posted unless flagged as dry
 * corporate-only compliance/legal/investor memos.
 */
export function isSuitableForVisualSocial({ candidate, brandMeta } = {}) {
  const blob = `${candidate?.title || ''} ${candidate?.bodyText || ''}`;
  if (LINKEDIN_ONLY_BOILERPLATE_RE.test(blob)) return false;

  const brandAccounts = loadBrandAccountsConfig()?.brands || {};
  const brandId = String(brandMeta?.id || candidate?.brandId || '').toLowerCase();
  const hasBrandIg = Boolean(
    brandAccounts[brandId]?.instagramAccountIds?.length > 0 ||
    brandMeta?.socialAccounts?.instagramAccountIds?.length > 0
  );
  const type = String(candidate?.type || '').toLowerCase();
  const score = Number(candidate?.score ?? 0);
  if (hasBrandIg && (score >= 75 || type === 'social' || type === 'video' || type === 'blog')) {
    return true;
  }
  return score >= 85;
}

/**
 * Smart platform-affinity routing:
 * - Anything designed for facebook OR instagram (or tiktok / blog / untagged) posts to BOTH instagram AND facebook.
 * - LinkedIn-only content always posts to linkedin, and ALSO posts to instagram + facebook when suitable for visual social.
 * - TikTok/Instagram-native content pairs instagram + facebook without forcing onto linkedin.
 */
export function resolveCandidatePlatforms({
  candidate,
  requestedPlatforms = [],
  brandMeta = null,
  platformRules = {},
} = {}) {
  const pairFbIg = platformRules?.pairFacebookAndInstagram !== false;
  const gateLiVisual = platformRules?.linkedinOnlyUnlessVisualSuitable !== false;
  const reqList = Array.from(
    new Set((requestedPlatforms || []).map((p) => String(p || '').trim().toLowerCase()).filter(Boolean))
  );
  if (reqList.length === 0) return [];
  const req = new Set(reqList);

  const rawTokens = String(candidate?.platform || '')
    .toLowerCase()
    .split(/[,;/\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const tags = new Set(rawTokens);

  const hasIg = tags.has('instagram') || tags.has('ig') || tags.has('reels');
  const hasFb = tags.has('facebook') || tags.has('fb');
  const hasLi = tags.has('linkedin') || tags.has('li');
  const hasTt = tags.has('tiktok') || tags.has('tt');
  const isBlog = tags.has('blog') || String(candidate?.type || '').toLowerCase() === 'blog';
  const untagged = tags.size === 0;

  const out = new Set();
  const addIfReq = (p) => {
    if (req.has(p)) out.add(p);
  };

  if (hasIg || hasFb || hasTt || isBlog || untagged) {
    if (pairFbIg || isBlog || untagged) {
      addIfReq('instagram');
      addIfReq('facebook');
    } else {
      if (hasIg || hasTt) addIfReq('instagram');
      if (hasFb) addIfReq('facebook');
    }
    if (hasLi || isBlog || untagged) {
      addIfReq('linkedin');
    }
    if (hasTt) addIfReq('tiktok');
  } else if (hasLi) {
    addIfReq('linkedin');
    if (gateLiVisual && isSuitableForVisualSocial({ candidate, brandMeta })) {
      addIfReq('instagram');
      addIfReq('facebook');
    }
  } else {
    for (const p of reqList) out.add(p);
  }

  // Always pass through auxiliary requested channels when enabled
  for (const aux of ['telegram', 'tiktok', 'x', 'bluesky', 'youtube']) {
    if (aux === 'tiktok' && !hasTt && !hasIg && !untagged) continue;
    addIfReq(aux);
  }

  return out.size > 0 ? Array.from(out) : reqList;
}

export async function fetchAccumulatedLibraryItems({ minScore = 85 } = {}) {
  loadPublisherEnv();
  const byId = new Map();

  const libUrl =
    process.env.AUTOPILOT_LIBRARY_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    DEFAULT_SUPABASE_PROJECT_URL;
  const libKey =
    process.env.AUTOPILOT_LIBRARY_SUPABASE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SERVICE_KEY ||
    process.env.SUPABASE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!libUrl || !libKey) {
    console.warn(
      `[LibraryPublisher] Supabase library credentials missing (url=${Boolean(libUrl)}, key=${Boolean(libKey)}); using local manifest fallback only.`
    );
  } else {
    try {
      const sb = createClient(libUrl, libKey);
      const pageSize = 1000;
      let supabaseRows = 0;
      for (let from = 0; from < 10000; from += pageSize) {
        const { data, error } = await sb
          .from('autopilot_content')
          .select('id,title,brand_name,app_name,type,status,overall_score,score_grade,timestamp,platform,website_url,content,details')
          .gte('overall_score', minScore)
          .order('overall_score', { ascending: false })
          .order('id', { ascending: true })
          .range(from, from + pageSize - 1);

        if (error) {
          console.error(`[LibraryPublisher] Supabase library query error (offset=${from}): ${error.message}`);
          break;
        }
        if (!Array.isArray(data) || data.length === 0) break;
        for (const row of data) {
          byId.set(row.id, row);
        }
        supabaseRows += data.length;
        if (data.length < pageSize) break;
      }
      console.log(`[LibraryPublisher] Fetched ${supabaseRows} library rows from Supabase (minScore>=${minScore}).`);
    } catch (err) {
      console.error(`[LibraryPublisher] Supabase library fetch exception: ${err?.message || err}`);
      // Fallback cleanly to local manifest
    }
  }

  if (fs.existsSync(DEFAULT_MANIFEST_PATH)) {
    try {
      const items = JSON.parse(fs.readFileSync(DEFAULT_MANIFEST_PATH, 'utf-8'));
      for (const it of items) {
        if (!it?.id || byId.has(it.id)) continue;
        const score = Number(it?.details?.scores?.overall ?? 0);
        if (score >= minScore) {
          byId.set(it.id, {
            id: it.id,
            title: it.title,
            brand_name: it.details?.brandName || it.details?.appName || 'SentAIent',
            app_name: it.details?.appName || it.details?.brandName || 'SentAIent',
            type: it.type || 'social',
            status: it.details?.status || 'ready_to_publish',
            overall_score: score,
            score_grade: it.details?.scores?.grade || 'S',
            timestamp: it.timestamp,
            website_url: it.details?.websiteUrl || 'https://sentaient.com',
            content: it.details?.content || '',
            details: it.details || {},
          });
        }
      }
    } catch {
      // Ignore malformed fallback manifest
    }
  }

  return Array.from(byId.values());
}

function trimCopy(text, maxLen, { requirePeriod = true, fallback = '' } = {}) {
  return completeSentenceTrim(text, maxLen, { requirePeriod, fallback });
}

function buildLibraryCopyBundle(candidate, brandMeta) {
  const trackingWeb = buildTrackingUrl(brandMeta.webUrl, {
    platform: 'social',
    brandId: brandMeta.id,
    angle: 'library_top_rated',
  });
  const facebookUrl = buildTrackingUrl(brandMeta.webUrl, {
    platform: 'facebook',
    brandId: brandMeta.id,
    angle: 'library_top_rated',
  });
  const linkedinUrl = buildTrackingUrl(brandMeta.webUrl, {
    platform: 'linkedin',
    brandId: brandMeta.id,
    angle: 'library_top_rated',
  });

  const cleanBody = sanitizeLibraryCopy(candidate.bodyText).replace(/^\s*#{1,6}\s+/gm, '').trim();
  const paragraphs = cleanBody
    .split(/\n+/)
    .map((p) => p.replace(/^[-*>\s]+/, '').trim())
    .filter(Boolean);
  const titleKey = makeDedupeKey(brandMeta.name, candidate.title);
  const bodyLead = paragraphs.find((p) => makeDedupeKey(brandMeta.name, p) !== titleKey) || brandMeta.tagline;
  const firstSentence = String(bodyLead).split(/(?<=[.!?])\s+/)[0]?.trim() || brandMeta.tagline;
  const excerpt = trimCopy(paragraphs.slice(0, 3).join('\n\n'), 620);
  const hook = trimCopy(candidate.title, 78, { requirePeriod: false });
  const subline = firstSentence.length <= 105 ? firstSentence : brandMeta.tagline;
  const tags = (brandMeta.hashtags || ['#SentAIent']).slice(0, 4).join(' ');

  return {
    source: `library:${candidate.libraryId}:score_${candidate.score}`,
    hook,
    subline,
    voiceoverScript: trimCopy(cleanBody, 280),
    shortPost: stripLinksForPlatform(`${hook}\n\n${trimCopy(paragraphs[0] || brandMeta.tagline, 180)}\n\n${tags}`, {
      platform: 'instagram',
      brandName: brandMeta.name,
      brandId: brandMeta.id,
    }),
    videoCaption: stripLinksForPlatform(`${hook}\n\n${excerpt}\n\n${tags}`, {
      platform: 'instagram',
      brandName: brandMeta.name,
      brandId: brandMeta.id,
    }),
    facebookPost: stripLinksForPlatform(`${hook}\n\n${excerpt}\n\n${tags}`, {
      platform: 'facebook',
      brandName: brandMeta.name,
      brandId: brandMeta.id,
    }),
    linkedinPost: stripLinksForPlatform(`${hook}\n\n${excerpt}\n\n${tags}`, {
      platform: 'linkedin',
      brandName: brandMeta.name,
      brandId: brandMeta.id,
    }),
    xPost: trimCopy(`${hook} — ${brandMeta.tagline}`, 225) + ` ${buildTrackingUrl(brandMeta.webUrl, { platform: 'x', brandId: brandMeta.id, angle: 'library_top_rated' })}`,
    youtubeTitle: trimCopy(`${hook} | ${brandMeta.name}`, 96, { requirePeriod: false }),
    primaryWebUrl: trackingWeb,
    primarySignupUrl: trackingWeb,
    trackingUrls: {
      instagram: trackingWeb,
      facebook: facebookUrl,
      linkedin: linkedinUrl,
      telegram: trackingWeb,
    },
    firstComments: {
      facebook: buildFirstCommentText({ brandName: brandMeta.name, trackingUrl: facebookUrl, platform: 'facebook' }),
      linkedin: buildFirstCommentText({ brandName: brandMeta.name, trackingUrl: linkedinUrl, platform: 'linkedin' }),
    },
    mayaHandoffUrl: `https://sentaient.com/embed/maya?app=${encodeURIComponent(brandMeta.id)}&topic=${encodeURIComponent(hook)}`,
  };
}

function parseCliArgs(argv) {
  const getVal = (flag, fallback) => {
    const idx = argv.indexOf(flag);
    return idx !== -1 && argv[idx + 1] && !argv[idx + 1].startsWith('--') ? argv[idx + 1] : fallback;
  };
  const hasMinScoreArg = argv.includes('--min-score');
  const hasPlatformsArg = argv.includes('--platforms');
  return {
    dryRun: argv.includes('--dry-run'),
    ignoreSchedule: argv.includes('--ignore-schedule'),
    hasMinScoreArg,
    hasPlatformsArg,
    limit: Math.max(1, Math.min(3, Number(getVal('--limit', '1')) || 1)),
    minScore: Math.max(70, Math.min(99, Number(getVal('--min-score', '80')) || 80)),
    brand: getVal('--brand', null),
    format: getVal('--format', 'auto'),
    archetype: getVal('--archetype', 'auto'),
    source: String(getVal('--source', 'auto')).trim().toLowerCase(),
    allowLowestTier: argv.includes('--allow-lowest-tier'),
    igPlacements: getVal('--ig-placements', 'auto'),
    platforms: getVal('--platforms', 'instagram,facebook,linkedin,telegram')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
    requireApproval: argv.includes('--require-approval') || process.env.AUTOPILOT_REQUIRE_APPROVAL === 'true',
    approved: argv.includes('--approved') || process.env.AUTOPILOT_APPROVED === 'true',
    forceCooldown: argv.includes('--force-cooldown'),
    skipLlm: argv.includes('--skip-llm'),
    safeFallback: argv.includes('--safe-fallback'),
  };
}

async function main() {
  const args = parseCliArgs(process.argv.slice(2));
  loadPublisherEnv();
  const remoteCfgCheck = getRemoteStateClientConfig();
  console.log(
    `[EnvCheck] supabaseRemote=${Boolean(remoteCfgCheck)} meta=${Boolean(process.env.META_PAGE_ACCESS_TOKEN || process.env.FACEBOOK_PAGE_ACCESS_TOKEN || process.env.META_ACCESS_TOKEN)} linkedin=${Boolean(process.env.LINKEDIN_ACCESS_TOKEN)} telegram=${Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID)}`
  );
  const scheduleCfg = await loadScheduleConfigSynced();

  if (!args.dryRun && !args.ignoreSchedule) {
    const gate = evaluateScheduleGate({ config: scheduleCfg, now: new Date() });
    if (!gate.allowed) {
      console.log(`[LibraryPublisher] Schedule gate skip: ${gate.reason}`);
      return;
    }
    console.log(`[LibraryPublisher] Schedule gate OK: ${gate.reason}`);
  }

  const contentMix = scheduleCfg.contentMix || {
    mode: 'hybrid',
    newContentEveryNPosts: 3,
    tierOrder: 'highest_first',
    lowestTierThreshold: 80,
    lowestTierFloor: 70,
    allowLowestTier: false,
    notifyBeforeLowestTier: true,
    lowestTierNotifiedAt: null,
  };
  const lowestTierThreshold = Number(contentMix.lowestTierThreshold) || 80;
  const lowestTierFloor = Number(contentMix.lowestTierFloor) || 70;
  const allowLowestTier = args.allowLowestTier || contentMix.allowLowestTier === true;
  const effectiveMinScore = args.hasMinScoreArg
    ? args.minScore
    : Math.min(scheduleCfg.minQualityScore, lowestTierThreshold);
  const effectivePlatforms = args.hasPlatformsArg ? args.platforms : scheduleCfg.platforms;
  const enforceBrandIntegrity = scheduleCfg.platformRules?.enforceBrandIntegrityGate !== false;
  const activeIgPlacements =
    args.igPlacements && String(args.igPlacements).toLowerCase() !== 'auto'
      ? normalizeInstagramPlacements(args.igPlacements, ['post', 'story'])
      : normalizeInstagramPlacements(scheduleCfg.platformRules?.instagramPlacements, ['post', 'story']);
  const igStoryFormat =
    String(scheduleCfg.platformRules?.instagramStoryFormat || 'image').toLowerCase() === 'video' ? 'video' : 'image';
  const creativeControls = scheduleCfg.creativeControls || {};
  const publishingControls = scheduleCfg.publishingControls || {};
  const effectiveDryRun = args.dryRun || publishingControls.approvalMode === 'dry_run_only';
  console.log(`[LibraryPublisher] Active Instagram placements: ${activeIgPlacements.join(' + ')} (storyFormat=${igStoryFormat}, approvalMode=${publishingControls.approvalMode || 'auto_publish'}, transport=${publishingControls.publisherTransport || 'direct_first'})`);

  const catalog = loadBrandCatalog();
  const ledger = await loadPublishLedgerSynced();

  const safety = args.dryRun
    ? { allowed: true, liveIn24h: 0, lastBrandId: null }
    : checkRateLimitSafety({
        ledgerEntries: ledger.entries,
        maxPer24h: scheduleCfg.maxPostsPer24h,
        minCooldownMinutes: scheduleCfg.minCooldownMinutes,
        forceCooldown: args.forceCooldown,
      });

  if (!safety.allowed) {
    console.log(`[LibraryPublisher] Paced safety stop: ${safety.reason}`);
    return;
  }

  let selected = [];
  let tierInventory = null;
  const wantFresh = shouldGenerateFreshPost({
    ledgerEntries: ledger.entries,
    contentMix,
    sourceOverride: args.source,
  });
  const shouldFetchLibrary = args.source !== 'new' && contentMix.mode !== 'new_only';

  if (shouldFetchLibrary) {
    const fetchFloor = Math.min(effectiveMinScore, lowestTierFloor);
    const rawItems = await fetchAccumulatedLibraryItems({ minScore: fetchFloor });
    tierInventory = partitionLibraryCandidatesByTier({
      rawItems,
      ledgerEntries: ledger.entries,
      brandFilter: args.brand,
      avoidBrandId: safety.lastBrandId,
      enforceBrandIntegrity,
      brandBlacklist: args.brand ? [] : scheduleCfg.brandBlacklist,
      lowestTierThreshold: effectiveMinScore,
      lowestTierFloor,
    });
    console.log(
      `[LibraryPublisher] Tier inventory: 90–100%=${tierInventory.counts.tier90Plus} | ${effectiveMinScore}–89%=${tierInventory.counts.tier80To89} | ${lowestTierFloor}–${effectiveMinScore - 1}%=${tierInventory.counts.tier70To79} (allowLowestTier=${allowLowestTier}, mode=${contentMix.mode})`
    );
  }

  const pickFreshCandidates = async (count) => {
    const picked = [];
    let lastBrand = safety.lastBrandId;
    const tempLedger = [...ledger.entries];
    for (let i = 0; i < count; i += 1) {
      const freshBrandId = pickNextFreshBrand({
        ledgerEntries: tempLedger,
        brandFilter: args.brand,
        avoidBrandId: lastBrand,
        brandBlacklist: args.brand ? [] : scheduleCfg.brandBlacklist,
        brandIds: Object.keys(LIBRARY_BRAND_PROFILES),
      });
      const freshBrandMeta = resolveLibraryBrandMeta(freshBrandId, catalog);
      const freshCandidate = await generateFreshBrandCandidate({
        brandId: freshBrandId,
        brandMeta: freshBrandMeta,
        ledgerEntries: tempLedger,
        skipLlm: args.skipLlm,
      });
      picked.push(freshCandidate);
      lastBrand = freshBrandId;
      tempLedger.push({
        brandId: freshBrandId,
        brandName: freshBrandMeta.name,
        title: freshCandidate.title,
        dedupeKey: freshCandidate.dedupeKey,
        contentOrigin: 'fresh_generated',
        status: 'published',
        publishedAt: new Date().toISOString(),
      });
    }
    return picked;
  };

  const maxCandidateAttempts = Math.min(5, Math.max(args.limit + 3, args.limit));
  if (wantFresh) {
    selected = await pickFreshCandidates(args.limit);
    console.log(
      `[LibraryPublisher] Content mix selected FRESH generated post (${selected.map((c) => `${c.brandName}: "${c.title}"`).join('; ')}).`
    );
  } else if (tierInventory && tierInventory.autoEligible.length > 0) {
    if (!args.brand) {
      // Smart Focus-8 Fairness + Open-Account Rotation: starved Focus-8 brands (like Icebreaker)
      // jump ahead of recently posted apps and non-Focus-8 backlog items.
      const envForProbe = { ...process.env, AUTOPILOT_USE_CONFIG_DEFAULTS: 'true' };
      const appOpenMap = new Map();
      tierInventory.autoEligible.forEach((c, idx) => {
        const bMeta = resolveLibraryBrandMeta(c.brandName || c.brandId, catalog);
        const igProbe = resolveBrandPlatformTargets({
          platform: 'instagram',
          brand: bMeta,
          env: envForProbe,
          contentScore: c.score,
        });
        const check = filterTargetsBySafeCeilings({
          platforms: ['instagram'],
          brandId: bMeta.id,
          instagramTargets: igProbe.targets,
          instagramPlacements: activeIgPlacements,
          ledgerEntries: ledger.entries,
          limits: scheduleCfg.platformSafeLimits || {},
        });
        const appOnlyIds = igProbe.targets.filter(
          (id) => id !== '17841467094169108' && id !== '17841466889608731'
        );
        const appOpen =
          appOnlyIds.length > 0
            ? appOnlyIds.some((id) => (check.allowedInstagramAccountPlacements[id] || []).length > 0)
            : check.allowedPlatforms.includes('instagram');
        appOpenMap.set(c.libraryId ?? idx, appOpen);
      });
      const fairRanked = rankLibraryCandidatesByFairness({
        candidates: tierInventory.autoEligible,
        ledgerEntries: ledger.entries,
        appOpenMap,
      });
      selected = fairRanked.slice(0, maxCandidateAttempts).map((c) => ({
        ...c,
        contentOrigin: 'library_archive',
      }));
    } else {
      selected = tierInventory.autoEligible.slice(0, maxCandidateAttempts).map((c) => ({
        ...c,
        contentOrigin: 'library_archive',
      }));
    }
    console.log(
      `[LibraryPublisher] Content mix selected TOP-TIER library post (${selected.slice(0, args.limit).map((c) => `[${c.score}%] ${c.brandName}: "${c.title}"`).join('; ')}).`
    );
  } else if (tierInventory && tierInventory.tierLowest.length > 0) {
    if (allowLowestTier) {
      selected = tierInventory.tierLowest.slice(0, maxCandidateAttempts).map((c) => ({
        ...c,
        contentOrigin: 'library_archive',
      }));
      console.log(
        `[LibraryPublisher] Lowest tier (${lowestTierFloor}–${effectiveMinScore - 1}%) APPROVED — selected ${Math.min(args.limit, selected.length)} item(s).`
      );
    } else {
      console.log(
        `[LibraryPublisher] HOLD: All >= ${effectiveMinScore}% library posts are drained! ${tierInventory.tierLowest.length} lowest-tier (${lowestTierFloor}–${effectiveMinScore - 1}%) posts are awaiting user approval in Settings.`
      );
      if (contentMix.notifyBeforeLowestTier !== false && !contentMix.lowestTierNotifiedAt && !args.dryRun) {
        const alertRes = await notifyLowestTierReached({
          lowestTierCount: tierInventory.tierLowest.length,
          topSamples: tierInventory.tierLowest.slice(0, 3),
          threshold: effectiveMinScore,
          floor: lowestTierFloor,
        });
        console.log(
          `[LibraryPublisher] Lowest-tier approval alert sent via: ${alertRes.notifiedChannels.join(', ') || 'none configured'}`
        );
        const updatedCfg = {
          ...scheduleCfg,
          contentMix: {
            ...contentMix,
            lowestTierNotifiedAt: new Date().toISOString(),
          },
        };
        await saveScheduleConfigSynced(updatedCfg);
      }
      if (contentMix.mode === 'hybrid' && args.source !== 'library') {
        selected = await pickFreshCandidates(args.limit);
        console.log(
          `[LibraryPublisher] Hybrid mode failover: publishing FRESH generated post while lowest tier awaits approval.`
        );
      } else {
        return;
      }
    }
  } else if (contentMix.mode === 'hybrid' && args.source !== 'library') {
    selected = await pickFreshCandidates(args.limit);
    console.log('[LibraryPublisher] Library drained; publishing FRESH generated post in hybrid mode.');
  }

  if (selected.length === 0) {
    console.log('[LibraryPublisher] No unpublished integrity-verified library items match current threshold/filter.');
    return;
  }

  const resultsSummary = [];
  const qaBlockedErrors = [];

  const rulesConfig = loadRulesConfig();

  for (const candidate of selected) {
    if (resultsSummary.length >= args.limit) break;
    const brandMeta = resolveLibraryBrandMeta(candidate.brandName, catalog);
    const targetPlatforms = resolveCandidatePlatforms({
      candidate,
      requestedPlatforms: effectivePlatforms,
      brandMeta,
      platformRules: scheduleCfg.platformRules,
    });
    const baseCopy = buildLibraryCopyBundle(candidate, brandMeta);
    let optimizationPolicy = null;
    try {
      const remoteEval = await loadRemoteJsonState('autopilot-eval-report.json');
      if (remoteEval?.autonomousOptimizationPolicy) {
        optimizationPolicy = remoteEval.autonomousOptimizationPolicy;
      }
    } catch {
      optimizationPolicy = null;
    }
    if (!optimizationPolicy) {
      const evalCalPath = path.join(PUBLISHER_ROOT, 'data', 'eval-calibration.json');
      if (fs.existsSync(evalCalPath)) {
        try {
          const evalCalData = JSON.parse(fs.readFileSync(evalCalPath, 'utf-8'));
          optimizationPolicy = evalCalData?.autonomousOptimizationPolicy || null;
        } catch {
          optimizationPolicy = null;
        }
      }
    }

    let direction = selectVisualDirection({
      ledgerEntries: ledger.entries,
      brandId: brandMeta.id,
      formatOverride: args.format !== 'auto' ? args.format : (creativeControls.defaultPostFormat || 'auto'),
      archetypeOverride: args.archetype,
      enabledArchetypes: creativeControls.enabledArchetypes,
      antiRepeatWindow: creativeControls.antiRepeatWindow,
      alternateLightDarkPolarity: creativeControls.alternateLightDarkPolarity !== false,
      optimizationPolicy,
    });
    const wantIgPost = activeIgPlacements.includes('post');
    const wantIgReel = activeIgPlacements.includes('reel');
    const wantIgStory = activeIgPlacements.includes('story');
    if (args.safeFallback) {
      direction = { ...direction, postFormat: 'editorial_carousel' };
      console.log(`[SelfHeal] --safe-fallback active: forcing editorial_carousel with verified zero-text gallery backdrops for ${brandMeta.name}.`);
    } else if (wantIgPost && !wantIgReel && isReelVideoFormat(direction.postFormat)) {
      direction = { ...direction, postFormat: 'editorial_carousel' };
    } else if (wantIgReel && !wantIgPost && args.format === 'auto' && !isReelVideoFormat(direction.postFormat)) {
      direction = { ...direction, postFormat: 'editorial_motion_reel' };
    }

    const avatarCast = isAvatarLedReelFormat(direction.postFormat)
      ? castAvatarForFormat({
          brandId: brandMeta.id,
          postFormat: direction.postFormat,
          seed: (ledger.entries || []).length,
        })
      : null;

    const ruleEvalPre = evaluateContentRules({
      config: rulesConfig,
      context: {
        brand: brandMeta.id,
        platform: targetPlatforms[0] || args.platforms[0] || 'instagram',
        format: direction.postFormat,
        content_source: candidate.contentOrigin || 'library_archive',
      },
      draft: baseCopy,
    });
    const brandProfile = ruleEvalPre.brandProfile || null;

    const runId = `lib_${brandMeta.id}_${Date.now()}`;
    const creative = await directCreativePackage({
      candidate,
      brandMeta,
      brandProfile,
      creativeControls,
      optimizationPolicy,
      postFormat: direction.postFormat,
      archetypeId: direction.archetypeId,
      avatarCast,
      runId,
      skipLlm: args.skipLlm,
    });

    const directedBaseCopy = {
      ...baseCopy,
      source: `editorial:${candidate.libraryId}:${creative.source}`,
      hook: creative.coverHeadline,
      subline: creative.subheadline,
      voiceoverScript: creative.voiceoverScript,
      shortPost: creative.captions.instagram,
      videoCaption: creative.captions.instagram,
      linkedinPost: creative.captions.linkedin,
      facebookPost: creative.captions.facebook,
      telegramPost: creative.captions.telegram,
      xPost: creative.captions.x,
      trackingUrls: creative.trackingUrls || baseCopy.trackingUrls || null,
      firstComments: creative.firstComments || baseCopy.firstComments || null,
    };

    const ruleEval = evaluateContentRules({
      config: rulesConfig,
      context: {
        brand: brandMeta.id,
        platform: args.platforms[0] || 'instagram',
        format: direction.postFormat,
        content_source: candidate.contentOrigin || 'library_archive',
      },
      draft: directedBaseCopy,
    });

    const copy = {
      ...(ruleEval.sanitizedDraft || directedBaseCopy),
      hook: creative.coverHeadline,
      subline: creative.subheadline,
      ruleEvaluation: {
        matchedRulesCount: ruleEval.matchedRules.length,
        autoFixesCount: ruleEval.autoFixes.length,
        violationsCount: ruleEval.violations.length,
        requiresApproval: ruleEval.requiresApproval,
        approvalReasons: ruleEval.approvalReasons,
      },
    };

    const avatar = MAYA_AVATAR_ROSTER.find((a) => a.brandIds.includes(brandMeta.id)) || MAYA_AVATAR_ROSTER[0];
    const outDir = path.join(PUBLISHER_ROOT, 'output', runId);
    fs.mkdirSync(outDir, { recursive: true });
    const issueNumber = String((ledger.entries.filter((e) => !e.dryRun && e.status === 'published').length || 0) + 1).padStart(2, '0');
    const recentBackgroundPaths = new Set(
      (ledger.entries || [])
        .filter((e) => !e.dryRun && e.backgroundAsset)
        .slice(-12)
        .map((e) => e.backgroundAsset)
    );

    const brandDna = loadBrandCreativeDna(brandMeta.id);
    const artResult = await generatePostVisualArt({
      brandMeta,
      brandDna,
      creative,
      postFormat: direction.postFormat,
      archetypeId: direction.archetypeId,
      outDir,
      runId,
      creativeControls,
      brandProfile,
      env: process.env,
      skipGeneration: args.skipLlm || args.safeFallback,
    });
    if (artResult.paths.length > 0) {
      console.log(`[VisualArt] Generated ${artResult.paths.length} bespoke backdrop(s) via ${artResult.modelsUsed.join(', ')}`);
    } else {
      console.log(
        `[VisualArt] Using rotated gallery backdrop (${artResult.reason || 'fallback'}).${
          artResult.errors?.length ? ` Errors: ${artResult.errors.slice(0, 2).join(' | ')}` : ''
        }`
      );
    }
    const dynamicHeroPaths = artResult.paths || [];

    const renderWithDirection = async (dir, { preferredTtsModel = null } = {}) => {
      let baseMedia;
      let storyBeatPngPath = null;
      if (dir.postFormat === 'editorial_carousel') {
        const res = await renderEditorialCarousel({
          archetypeId: dir.archetypeId,
          creative,
          brandMeta,
          brandProfile,
          issueNumber,
          dynamicHeroPaths,
          recentBackgroundPaths,
          outDir,
          slideCount: creativeControls.carouselSlideCount || 5,
        });
        baseMedia = {
          formatId: 'editorial_carousel',
          cardPath: res.coverPath,
          videoPath: null,
          landscapeVideoPath: null,
          squareVideoPath: null,
          carouselPaths: res.slidePaths,
          durationSec: 0,
          avatarRenderMode: `editorial:${dir.archetypeId}`,
          backgroundSource: artResult.source,
          backgroundAsset: res.backgroundAsset || null,
          captionsBurned: false,
          musicDucked: false,
          usedFallbackAudio: false,
        };
      } else if (isAvatarLedReelFormat(dir.postFormat)) {
        const res = await renderAvatarLedReel({
          postFormat: dir.postFormat,
          archetypeId: dir.archetypeId,
          creative,
          brandMeta,
          brandProfile,
          issueNumber,
          dynamicHeroPaths,
          recentBackgroundPaths,
          outDir,
          cast: avatarCast,
          includeVoiceover: creativeControls.includeReelVoiceover !== false,
          preferredTtsModel,
          burnCaptions: true,
        });
        storyBeatPngPath = res.storyBeatPngPath || null;
        baseMedia = {
          formatId: dir.postFormat,
          cardPath: res.coverPath,
          videoPath: res.videoPath,
          landscapeVideoPath: null,
          squareVideoPath: null,
          carouselPaths: [],
          durationSec: res.durationSec,
          voiceoverDurationSec: res.voiceoverDurationSec || 0,
          avatarRenderMode: `${dir.postFormat}:${res.castMeta?.primaryAvatarId || 'auto'}`,
          backgroundSource: artResult.source,
          backgroundAsset: res.backgroundAsset || null,
          captionsBurned: res.captionsBurned === true,
          musicDucked: false,
          usedFallbackAudio: !res.hasVoiceover,
          castMeta: res.castMeta || null,
        };
      } else if (dir.postFormat === 'product_demo_reel') {
        const res = await renderProductDemoReel({
          archetypeId: dir.archetypeId,
          creative,
          brandMeta,
          brandProfile,
          issueNumber,
          dynamicHeroPaths,
          recentBackgroundPaths,
          outDir,
          includeVoiceover: creativeControls.includeReelVoiceover !== false,
          voiceName: creativeControls.voicePersona || 'Aoede',
          preferredTtsModel,
          burnCaptions: true,
        });
        storyBeatPngPath = res.storyBeatPngPath || null;
        baseMedia = {
          formatId: 'product_demo_reel',
          cardPath: res.coverPath,
          videoPath: res.videoPath,
          landscapeVideoPath: null,
          squareVideoPath: null,
          carouselPaths: [],
          durationSec: res.durationSec,
          voiceoverDurationSec: res.voiceoverDurationSec || 0,
          avatarRenderMode: `product_demo_reel:${dir.archetypeId}`,
          backgroundSource: artResult.source,
          backgroundAsset: res.backgroundAsset || null,
          captionsBurned: res.captionsBurned === true,
          musicDucked: false,
          usedFallbackAudio: !res.hasVoiceover,
        };
      } else if (dir.postFormat === 'editorial_motion_reel') {
        const res = await renderEditorialMotionReel({
          archetypeId: dir.archetypeId,
          creative,
          brandMeta,
          brandProfile,
          issueNumber,
          dynamicHeroPaths,
          recentBackgroundPaths,
          outDir,
          includeVoiceover: creativeControls.includeReelVoiceover !== false,
          voiceName: creativeControls.voicePersona || 'Aoede',
          preferredTtsModel,
          burnCaptions: true,
        });
        storyBeatPngPath = res.storyBeatPngPath || null;
        baseMedia = {
          formatId: 'editorial_motion_reel',
          cardPath: res.coverPath,
          videoPath: res.videoPath,
          landscapeVideoPath: null,
          squareVideoPath: null,
          carouselPaths: [],
          durationSec: res.durationSec,
          voiceoverDurationSec: res.voiceoverDurationSec || 0,
          avatarRenderMode: `editorial_reel:${dir.archetypeId}`,
          backgroundSource: artResult.source,
          backgroundAsset: res.backgroundAsset || null,
          captionsBurned: res.captionsBurned === true,
          musicDucked: false,
          usedFallbackAudio: !res.hasVoiceover,
        };
      } else {
        const cardPath = path.join(outDir, `${brandMeta.id}_${dir.postFormat}.png`);
        const coverRes = await renderEditorialCover({
          width: 1080,
          height: 1350,
          archetypeId: dir.archetypeId,
          creative,
          brandMeta,
          brandProfile,
          isCarouselCover: false,
          issueNumber,
          dynamicHeroPaths,
          recentBackgroundPaths,
          outPath: cardPath,
        });
        baseMedia = {
          formatId: dir.postFormat,
          cardPath,
          videoPath: null,
          landscapeVideoPath: null,
          squareVideoPath: null,
          carouselPaths: [],
          durationSec: 0,
          avatarRenderMode: `editorial:${dir.archetypeId}`,
          backgroundSource: artResult.source,
          backgroundAsset: coverRes?.backgroundAsset || null,
          captionsBurned: false,
          musicDucked: false,
          usedFallbackAudio: false,
        };
      }

      // If BOTH Feed Post AND Reel are requested for a non-reel format, also render the 9:16 Motion Reel
      if (wantIgReel && !baseMedia.videoPath) {
        const reelRes = await renderEditorialMotionReel({
          archetypeId: dir.archetypeId,
          creative,
          brandMeta,
          brandProfile,
          issueNumber,
          dynamicHeroPaths,
          recentBackgroundPaths,
          outDir,
          includeVoiceover: creativeControls.includeReelVoiceover !== false,
          voiceName: creativeControls.voicePersona || 'Aoede',
          preferredTtsModel,
          burnCaptions: true,
        });
        storyBeatPngPath = reelRes.storyBeatPngPath || storyBeatPngPath;
        baseMedia.videoPath = reelRes.videoPath;
        baseMedia.durationSec = reelRes.durationSec;
        baseMedia.voiceoverDurationSec = reelRes.voiceoverDurationSec || 0;
        baseMedia.captionsBurned = reelRes.captionsBurned === true;
        baseMedia.usedFallbackAudio = !reelRes.hasVoiceover;
      }

      // If Story is requested, generate crisp 9:16 JPEG Story (reusing Reel 9:16 frame when available!)
      let storyPath = null;
      let storyLayout = null;
      if (wantIgStory && !(igStoryFormat === 'video' && baseMedia.videoPath)) {
        const storyRes = await renderEditorialStory({
          archetypeId: dir.archetypeId,
          creative,
          brandMeta,
          brandProfile,
          issueNumber,
          dynamicHeroPaths,
          recentBackgroundPaths,
          outDir,
        });
        storyPath = storyRes.storyPath;
        storyLayout = storyRes.storyLayout || null;
      }

      return {
        ...baseMedia,
        storyPath,
        storyLayout,
        instagramPlacements: activeIgPlacements,
        instagramStoryFormat: igStoryFormat,
        reelShareToFeedMode: publishingControls.reelShareToFeedMode || 'auto_clean_grid',
      };
    };

    const qaRetryHistory = [];
    let media;
    try {
      media = await renderWithDirection(direction);
    } catch (renderErr) {
      const prevFmt = direction.postFormat;
      const fallbackFormat = prevFmt === 'editorial_carousel' ? 'editorial_poster' : 'editorial_carousel';
      qaRetryHistory.push({
        stage: 'render_self_heal',
        fromFormat: prevFmt,
        toFormat: fallbackFormat,
        reason: String(renderErr?.message || renderErr).slice(0, 140),
      });
      console.warn(
        `[SelfHeal] Render error in ${prevFmt} (${renderErr?.message || renderErr}) — auto-falling back to ${fallbackFormat}.`
      );
      direction = { ...direction, postFormat: fallbackFormat };
      try {
        media = await renderWithDirection(direction);
      } catch (retryErr) {
        const reason = `[RenderSelfHeal] BLOCKED candidate ${candidate.libraryId} (${brandMeta.name}): ${retryErr?.message || retryErr}`;
        console.warn(`${reason} — failing over to next candidate in queue.`);
        qaBlockedErrors.push(reason);
        continue;
      }
    }
    const qaMinScore = Number.isFinite(Number(creativeControls.visualQaMinScore))
      ? Number(creativeControls.visualQaMinScore)
      : 88;
    let qaReport = await runVisualQualityGate({
      videoPath: media.videoPath,
      imagePaths: media.carouselPaths?.length ? [media.cardPath, ...media.carouselPaths.slice(1, 4)] : [media.cardPath],
      durationSec: media.durationSec || 14,
      brand: brandMeta,
      copy,
      creative,
      archetypeId: direction.archetypeId,
      outDir,
      minScore: qaMinScore,
      geminiApiKey: args.skipLlm || creativeControls.aiCreativeDirector === false ? null : process.env.GEMINI_API_KEY,
    });

    if (!qaReport.passed && creativeControls.autoRetryOnQaFail !== false) {
      const altArch = EDITORIAL_ARCHETYPES.find(
        (a) => a.id !== direction.archetypeId && a.fullBleedPhoto
      );
      if (altArch || direction.postFormat === 'product_demo_reel') {
        qaRetryHistory.push({
          stage: 'qa_retry',
          fromFormat: direction.postFormat,
          fromArchetype: direction.archetypeId,
          fromScore: qaReport.score,
          reason: (qaReport.blockingIssues || []).slice(0, 2).join(' | ').slice(0, 160),
        });
        direction = {
          ...direction,
          postFormat: direction.postFormat === 'product_demo_reel' ? 'editorial_carousel' : direction.postFormat,
          archetypeId: altArch ? altArch.id : direction.archetypeId,
          archetypeLabel: altArch ? altArch.label : direction.archetypeLabel,
          colorPolarity: altArch ? altArch.polarity : direction.colorPolarity,
        };
        media = await renderWithDirection(direction);
        qaReport = await runVisualQualityGate({
          videoPath: media.videoPath,
          imagePaths: media.carouselPaths?.length ? [media.cardPath, ...media.carouselPaths.slice(1, 4)] : [media.cardPath],
          durationSec: media.durationSec || 14,
          brand: brandMeta,
          copy,
          creative,
          archetypeId: direction.archetypeId,
          outDir,
          minScore: qaMinScore,
          geminiApiKey: args.skipLlm || creativeControls.aiCreativeDirector === false ? null : process.env.GEMINI_API_KEY,
        });
      }
    }
    if (!qaReport.passed) {
      const reason = `[VisualQAGate] BLOCKED candidate ${candidate.libraryId} (${brandMeta.name}, score ${qaReport.score}/${qaMinScore}): ${(qaReport.blockingIssues || []).join(' | ') || 'Failed visual/copy QA standards'}`;
      console.warn(`${reason} — failing over to next candidate in queue.`);
      qaBlockedErrors.push(reason);
      continue;
    }

    // Hard-blocking Pre-Publish Audio & Transcript QA Gate for every voiced Reel
    if (media.videoPath && fs.existsSync(media.videoPath) && !media.usedFallbackAudio) {
      let audioQa = await runAudioQualityGate({
        videoPath: media.videoPath,
        expectedScript: creative.voiceoverScript,
        expectedAudioDurationSec: media.voiceoverDurationSec || 0,
        brandName: brandMeta.name,
        geminiApiKey: args.skipLlm ? null : process.env.GEMINI_API_KEY,
        skipLlm: args.skipLlm,
        seamlessLoop: true,
      });
      if (!audioQa.passed) {
        console.warn(`[AudioQA] FAILED on first pass (${audioQa.blockingIssues.join(' | ')}); retrying Reel with gemini-2.5-flash-preview-tts...`);
        qaRetryHistory.push({
          stage: 'audio_qa_retry',
          fromScore: audioQa.score,
          reason: audioQa.blockingIssues.slice(0, 2).join(' | ').slice(0, 160),
        });
        try {
          media = await renderWithDirection(direction, { preferredTtsModel: 'gemini-2.5-flash-preview-tts' });
          audioQa = await runAudioQualityGate({
            videoPath: media.videoPath,
            expectedScript: creative.voiceoverScript,
            expectedAudioDurationSec: media.voiceoverDurationSec || 0,
            brandName: brandMeta.name,
            geminiApiKey: args.skipLlm ? null : process.env.GEMINI_API_KEY,
            skipLlm: args.skipLlm,
            seamlessLoop: true,
          });
        } catch (retryErr) {
          audioQa = {
            passed: false,
            score: 0,
            mp4DurationSec: 0,
            transcript: '',
            blockingIssues: [`Audio QA retry render failed: ${retryErr?.message || retryErr}`],
          };
        }
        if (!audioQa.passed) {
          console.warn(`[AudioQA] HARD-BLOCKED broken Reel; downgraded to verified visual post so zero broken audio ships live. (${audioQa.blockingIssues.join(' | ')})`);
          qaRetryHistory.push({
            stage: 'audio_qa_downgrade',
            reason: audioQa.blockingIssues.slice(0, 2).join(' | ').slice(0, 160),
          });
          media.videoPath = null;
          media.instagramPlacements = Array.from(
            new Set([
              ...(Array.isArray(media.instagramPlacements) ? media.instagramPlacements.filter((p) => p !== 'reel') : []),
              'post',
            ])
          );
        }
      }
    }

    const cardPath = media.cardPath;

    // Double safety belt: verify brand-content integrity on final directed copy before any publish
    if (enforceBrandIntegrity) {
      const preflightIntegrity = validateBrandContentIntegrity({
        brandId: brandMeta.id,
        title: `${candidate.title} ${copy.hook}`,
        bodyText: `${candidate.bodyText} ${copy.subline}`,
      });
      if (!preflightIntegrity.valid) {
        const reason = `[BrandIntegrityGate] BLOCKED candidate ${candidate.libraryId} (${brandMeta.name}): ${preflightIntegrity.reason}`;
        console.warn(`${reason} — failing over to next candidate in queue.`);
        qaBlockedErrors.push(reason);
        continue;
      }
    }

    const needPolicyApproval =
      args.requireApproval ||
      publishingControls.approvalMode === 'require_approval_all' ||
      (publishingControls.approvalMode === 'require_approval_new_only' && candidate.contentOrigin === 'fresh_generated');
    const effectiveEnv = {
      ...process.env,
      AUTOPILOT_USE_CONFIG_DEFAULTS: 'true',
      AUTOPILOT_PUBLISHER_MODE: publishingControls.publisherTransport || process.env.AUTOPILOT_PUBLISHER_MODE || 'direct_first',
      AUTOPILOT_INSTAGRAM_ALWAYS_CROSSPOST_DEFAULTS:
        publishingControls.crosspostDefaultIgAccounts === false ? 'false' : 'true',
    };

    let publishResult;
    const igRouting = resolveBrandPlatformTargets({
      platform: 'instagram',
      brand: brandMeta,
      env: effectiveEnv,
      contentScore: candidate.score,
      qaScore: qaReport?.score ?? null,
    });
    console.log(
      `[InstagramHubRouting] ${brandMeta.id} (score=${candidate.score}, qa=${qaReport?.score ?? 'n/a'}) -> targets=${JSON.stringify(igRouting.targets)} curatedHubs=${JSON.stringify(igRouting.curatedHubIds || [])}`
    );
    const safeCeilingCheck = filterTargetsBySafeCeilings({
      platforms: targetPlatforms,
      brandId: brandMeta.id,
      instagramTargets: igRouting.targets,
      instagramPlacements: activeIgPlacements,
      ledgerEntries: ledger.entries,
      limits: scheduleCfg.platformSafeLimits || {},
    });
    if (safeCeilingCheck.blockedPlatforms.length > 0 || safeCeilingCheck.blockedInstagramAccounts.length > 0) {
      console.log(
        '[SafeCeiling] Enforced hard anti-ban limits:',
        JSON.stringify({
          allowedPlatforms: safeCeilingCheck.allowedPlatforms,
          blockedPlatforms: safeCeilingCheck.blockedPlatforms,
          blockedInstagramAccounts: safeCeilingCheck.blockedInstagramAccounts,
        })
      );
    }
    const finalPlatforms = safeCeilingCheck.allowedPlatforms;
    const trialCfg = scheduleCfg.platformRules?.instagramTrialReels || {};
    const trialRatio = Number.isFinite(Number(optimizationPolicy?.recommendedTrialReelRatio))
      ? Number(optimizationPolicy.recommendedTrialReelRatio)
      : Number.isFinite(Number(trialCfg.trialRatioPercent))
      ? Number(trialCfg.trialRatioPercent)
      : 60;
    const publishedCountForTrial = (ledger.entries || []).filter((e) => !e.dryRun && (e.status === 'published' || e.status === 'partial')).length;
    const useTrialReel = Boolean(
      wantIgReel &&
        media.videoPath &&
        trialCfg.enabled !== false &&
        trialRatio > 0 &&
        ((publishedCountForTrial * 37) % 100) < trialRatio
    );
    const trialGraduationStrategy =
      String(trialCfg.graduationStrategy || 'SS_PERFORMANCE').toUpperCase() === 'MANUAL'
        ? 'MANUAL'
        : 'SS_PERFORMANCE';

    const mediaWithCeilings = {
      ...media,
      contentScore: candidate.score,
      qaScore: qaReport?.score ?? null,
      useTrialReel,
      trialGraduationStrategy,
      crosspostStaggerMs: effectiveDryRun ? 0 : 30000,
      allowedInstagramAccountPlacements: safeCeilingCheck.allowedInstagramAccountPlacements,
    };

    if (!effectiveDryRun && finalPlatforms.length === 0) {
      console.log('[SafeCeiling] All target platforms/accounts reached safe 24h ceiling — skipping publish cleanly.');
      publishResult = {
        overallStatus: 'skipped_safe_ceilings',
        platformsAttempted: [],
        results: [],
      };
    } else if (needPolicyApproval && !args.approved && !effectiveDryRun) {
      publishResult = await requestApprovalWebhook({
        runId,
        brand: brandMeta,
        angle: { id: 'library_top_rated' },
        format: { id: 'library_editorial_card', label: 'Library Editorial Card' },
        avatar,
        copy,
        media: mediaWithCeilings,
      });
    } else {
      publishResult = await publishCampaign({
        brand: brandMeta,
        format: { id: direction.postFormat, label: `${direction.archetypeLabel} (${direction.postFormat})` },
        copy,
        media: mediaWithCeilings,
        dryRun: effectiveDryRun,
        platformsOverride: effectiveDryRun ? targetPlatforms : finalPlatforms,
        runId,
        env: effectiveEnv,
      });
      if (!effectiveDryRun && publishResult.overallStatus === 'published') {
        await notifyPublishWebhook({ runId, brand: brandMeta, format: { id: direction.postFormat }, publishResult });
      }
    }

    const requestIds = (publishResult?.results || [])
      .map((r) => r?.response?.request_id)
      .filter(Boolean);

    const persisted = await persistRunReport({
      brand: brandMeta,
      angle: { id: 'editorial_studio' },
      format: { id: direction.postFormat, label: direction.archetypeLabel },
      avatar,
      lang: 'en',
      copy,
      media,
      publishResult,
      dryRun: args.dryRun,
    });

    if (!args.dryRun) {
      const publishedNow = new Date();
      let publishHourPT = null;
      try {
        const hourStr = new Intl.DateTimeFormat('en-US', {
          timeZone: 'America/Los_Angeles',
          hour: '2-digit',
          hour12: false,
        }).format(publishedNow);
        const parsedHour = parseInt(hourStr, 10);
        if (Number.isFinite(parsedHour)) publishHourPT = parsedHour % 24;
      } catch {
        publishHourPT = publishedNow.getUTCHours();
      }
      ledger.entries.push({
        runId,
        libraryId: candidate.libraryId,
        dedupeKey: candidate.dedupeKey,
        contentOrigin: candidate.contentOrigin || 'library_archive',
        ratingTier:
          candidate.contentOrigin === 'fresh_generated'
            ? 'new'
            : candidate.score >= 90
            ? '90-100'
            : candidate.score >= 80
            ? '80-89'
            : '70-79',
        brandId: brandMeta.id,
        brandName: brandMeta.name,
        title: candidate.title,
        coverHeadline: creative.coverHeadline,
        visualArchetype: direction.archetypeId,
        colorPolarity: direction.colorPolarity,
        postFormat: direction.postFormat,
        hookStyle: creative.hookStyle || null,
        carouselStyle: creative.carouselStyle || null,
        storyLayout: media.storyLayout || null,
        isTrialReel: useTrialReel,
        trialGraduationStrategy: useTrialReel ? trialGraduationStrategy : null,
        publishHourPT,
        attributionAngle: creative.attributionAngle || null,
        backgroundAsset: media.backgroundAsset || null,
        instagramPlacements: activeIgPlacements,
        storyPath: media.storyPath || null,
        slideCount: media.carouselPaths?.length || 1,
        qaScore: qaReport.score,
        libraryScore: candidate.score,
        libraryGrade: candidate.grade,
        projectedPerformance: candidate.projectedPerformance,
        contentAnatomy: creative.productionTrace
          ? {
              ...creative.productionTrace,
              visuals: {
                postFormat: direction.postFormat,
                archetypeId: direction.archetypeId,
                colorPolarity: direction.colorPolarity,
                storyLayout: media.storyLayout || null,
                backgroundSource: media.backgroundSource || null,
                backgroundAsset: media.backgroundAsset || null,
                slideCount: media.carouselPaths?.length || 1,
                isTrialReel: useTrialReel,
                qaScore: qaReport.score,
                qaRetried: qaRetryHistory.length > 0,
              },
            }
          : null,
        alternativesConsidered: {
          titles: creative.productionTrace?.title?.alternativesConsidered || [],
          subtitles: creative.productionTrace?.subtitle?.alternativesConsidered || [],
          hashtags: creative.productionTrace?.hashtags?.alternativesConsidered || [],
          visuals: direction.alternativesConsidered || null,
          queueRunnerUps: selected
            .filter((s) => s.libraryId !== candidate.libraryId)
            .slice(0, 4)
            .map((s) => ({
              libraryId: s.libraryId,
              brandName: s.brandName,
              title: s.title,
              score: s.score,
              reason: 'Ranked behind selected candidate or held as failover',
            })),
          qaRetries: qaRetryHistory,
          backgroundAlternatives: (brandMeta.heroGallery || [])
            .filter((p) => p !== media.backgroundAsset)
            .slice(0, 3),
        },
        status: publishResult.overallStatus,
        platforms: publishResult.platformsAttempted || targetPlatforms,
        sourcePlatformTag: candidate.platform || null,
        requestIds,
        liveUrls: extractLiveUrlsFromResults(publishResult?.results),
        publishedAt: publishedNow.toISOString(),
        logFile: persisted.logFile,
        evaluatedAt: null,
        actualMetrics: null,
      });
      const syncedOk = await savePublishLedgerSynced(ledger);
      if (!syncedOk) {
        console.error('[LibraryPublisher] ERROR: Failed to persist publish ledger to Supabase Storage — subsequent CI runs may repeat posts until SUPABASE_SECRET_KEY is configured!');
      }
      if (publishResult.overallStatus === 'published' || publishResult.overallStatus === 'partial') {
        const dbSync = await markLibraryItemPublishedInSupabase({
          libraryId: candidate.libraryId,
          runId,
          status: publishResult.overallStatus,
          platforms: publishResult.platformsAttempted || targetPlatforms,
          liveUrls: extractLiveUrlsFromResults(publishResult?.results),
          publishedAt: new Date().toISOString(),
          visualArchetype: direction.archetypeId,
          postFormat: direction.postFormat,
          qaScore: qaReport.score,
          coverHeadline: creative.coverHeadline,
          brandName: brandMeta.name,
          title: candidate.title,
          content: copy.caption || candidate.bodyText || creative.coverHeadline,
          contentOrigin: candidate.contentOrigin || 'library_archive',
          env: effectiveEnv,
        });
        if (!dbSync.ok && !dbSync.skipped) {
          console.warn(`[LibraryPublisher] Supabase autopilot_content write-back warning: ${dbSync.error}`);
        } else if (dbSync.ok) {
          console.log(`[LibraryPublisher] Marked ${dbSync.id} as '${dbSync.status}' in Supabase autopilot_content (${dbSync.mode}).`);
        }
      }
      const igFailed = (publishResult?.results || []).filter((r) => r.platforms?.includes('instagram') && !r.success);
      if (igFailed.length > 0) {
        console.error('[LibraryPublisher] INSTAGRAM PUBLISH ERROR:', igFailed.map((r) => r.error || r.method).join(' | '));
      }
    }

    resultsSummary.push({
      runId,
      libraryId: candidate.libraryId,
      contentOrigin: candidate.contentOrigin || 'library_archive',
      brand: brandMeta.name,
      grade: `${candidate.grade} (${candidate.score}/100)`,
      title: candidate.title,
      coverHeadline: creative.coverHeadline,
      visualArchetype: direction.archetypeId,
      colorPolarity: direction.colorPolarity,
      postFormat: direction.postFormat,
      instagramPlacements: activeIgPlacements,
      storyPath: media.storyPath || null,
      slideCount: media.carouselPaths?.length || 1,
      qaScore: qaReport.score,
      qaPassed: qaReport.passed,
      cardPath,
      videoPath: media.videoPath || null,
      status: publishResult.overallStatus,
      platformsAttempted: publishResult.platformsAttempted,
      requestIds,
      results: publishResult.results || publishResult.plannedCalls?.map((c) => ({ method: c.method, platforms: c.platforms })),
    });
  }

  if (resultsSummary.length === 0 && qaBlockedErrors.length > 0 && !wantFresh && args.source !== 'library') {
    console.warn(`[SelfHeal] All ${qaBlockedErrors.length} library candidate(s) blocked — failing over to freshly generated brand candidate.`);
    try {
      const freshFallback = await pickFreshCandidates(1);
      for (const candidate of freshFallback) {
        const brandMeta = resolveLibraryBrandMeta(candidate.brandName, catalog);
        const targetPlatforms = resolveCandidatePlatforms({
          candidate,
          requestedPlatforms: effectivePlatforms,
          brandMeta,
          platformRules: scheduleCfg.platformRules,
        });
        const baseCopy = buildLibraryCopyBundle(candidate, brandMeta);
        const direction = {
          ...selectVisualDirection({
            ledgerEntries: ledger.entries,
            brandId: brandMeta.id,
            formatOverride: 'editorial_carousel',
            enabledArchetypes: creativeControls.enabledArchetypes,
            antiRepeatWindow: creativeControls.antiRepeatWindow,
            alternateLightDarkPolarity: creativeControls.alternateLightDarkPolarity !== false,
          }),
          postFormat: 'editorial_carousel',
        };
        const runId = `heal_${brandMeta.id}_${Date.now()}`;
        const outDir = path.join(PUBLISHER_ROOT, 'output', runId);
        fs.mkdirSync(outDir, { recursive: true });
        const creative = await directCreativePackage({
          candidate,
          brandMeta,
          creativeControls,
          postFormat: 'editorial_carousel',
          archetypeId: direction.archetypeId,
          runId,
          skipLlm: args.skipLlm || args.safeFallback,
        });
        const copy = {
          ...baseCopy,
          hook: creative.coverHeadline,
          subline: creative.subheadline,
          shortPost: creative.captions.instagram,
          videoCaption: creative.captions.instagram,
          linkedinPost: creative.captions.linkedin,
          facebookPost: creative.captions.facebook,
          telegramPost: creative.captions.telegram,
          xPost: creative.captions.x,
        };
        const res = await renderEditorialCarousel({
          archetypeId: direction.archetypeId,
          creative,
          brandMeta,
          issueNumber: String((ledger.entries.filter((e) => !e.dryRun && e.status === 'published').length || 0) + 1).padStart(2, '0'),
          dynamicHeroPaths: [],
          outDir,
          slideCount: creativeControls.carouselSlideCount || 5,
        });
        const media = {
          formatId: 'editorial_carousel',
          cardPath: res.coverPath,
          carouselPaths: res.slidePaths,
          videoPath: null,
          storyPath: null,
          instagramPlacements: ['post'],
        };
        const qaMinScore = Number.isFinite(Number(creativeControls.visualQaMinScore))
          ? Number(creativeControls.visualQaMinScore)
          : 88;
        const qaReport = await runVisualQualityGate({
          imagePaths: media.carouselPaths.slice(0, 4),
          brand: brandMeta,
          copy,
          creative,
          archetypeId: direction.archetypeId,
          outDir,
          minScore: qaMinScore,
          geminiApiKey: args.skipLlm ? null : process.env.GEMINI_API_KEY,
        });
        if (!qaReport.passed) {
          qaBlockedErrors.push(`[SelfHealFresh] QA blocked (${qaReport.score}/${qaMinScore}): ${(qaReport.blockingIssues || []).join(' | ')}`);
          continue;
        }
        const effectiveEnv = {
          ...process.env,
          AUTOPILOT_USE_CONFIG_DEFAULTS: 'true',
          AUTOPILOT_PUBLISHER_MODE: publishingControls.publisherTransport || 'direct_first',
        };
        const publishResult = await publishCampaign({
          brand: brandMeta,
          format: { id: 'editorial_carousel', label: `${direction.archetypeLabel} (editorial_carousel)` },
          copy,
          media,
          dryRun: effectiveDryRun,
          platformsOverride: targetPlatforms,
          runId,
          env: effectiveEnv,
        });
        if (!args.dryRun) {
          ledger.entries.push({
            runId,
            libraryId: candidate.libraryId,
            dedupeKey: candidate.dedupeKey,
            contentOrigin: 'fresh_self_heal',
            ratingTier: 'new',
            brandId: brandMeta.id,
            brandName: brandMeta.name,
            title: candidate.title,
            coverHeadline: creative.coverHeadline,
            visualArchetype: direction.archetypeId,
            postFormat: 'editorial_carousel',
            qaScore: qaReport.score,
            libraryScore: candidate.score,
            status: publishResult.overallStatus,
            platforms: publishResult.platformsAttempted || targetPlatforms,
            liveUrls: extractLiveUrlsFromResults(publishResult?.results),
            publishedAt: new Date().toISOString(),
          });
          await savePublishLedgerSynced(ledger);
        }
        resultsSummary.push({
          runId,
          libraryId: candidate.libraryId,
          contentOrigin: 'fresh_self_heal',
          brand: brandMeta.name,
          title: candidate.title,
          coverHeadline: creative.coverHeadline,
          postFormat: 'editorial_carousel',
          qaScore: qaReport.score,
          qaPassed: true,
          status: publishResult.overallStatus,
          platformsAttempted: publishResult.platformsAttempted,
          results: publishResult.results,
        });
      }
    } catch (freshErr) {
      qaBlockedErrors.push(`[SelfHealFresh] Failed: ${freshErr?.message || freshErr}`);
    }
  }

  if (resultsSummary.length === 0 && qaBlockedErrors.length > 0) {
    throw new Error(
      `[VisualQAGate] HARD BLOCK before publish — all ${qaBlockedErrors.length} candidate(s) failed QA: ${qaBlockedErrors.join(' || ')}`
    );
  }

  try {
    const snap = await generatePlannerSnapshot({ includeSupabase: false });
    writePlannerSnapshot(snap);
  } catch {
    // Non-fatal
  }

  console.log('\n=== AUTOPILOT LIBRARY PUBLISH SUMMARY ===');
  console.log(JSON.stringify({ dryRun: args.dryRun, count: resultsSummary.length, items: resultsSummary }, null, 2));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    const msg = err?.message || String(err);
    if (process.env.GITHUB_ACTIONS === 'true') {
      console.error(`::error::${msg.replace(/\r?\n/g, ' ')}`);
    }
    console.error('[LibraryPublisher] Fatal error:', err?.stack || msg);
    process.exit(1);
  });
}
