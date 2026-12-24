import fs from 'fs';
import path from 'path';
import { REPO_ROOT } from './env.mjs';

const REGISTRY_PATH = path.join(REPO_ROOT, 'autopilot', 'publisher', 'config', 'app-media-registry.json');

export const BANNED_BASENAMES = new Set([
  'mirror_lake_hero.jpg',
  'ocean_hero.jpg',
  'ocean_hero_backup.jpg',
  'hero_slide_mindwave.jpg',
  'hero_slide_legaleagle.jpg',
  'hero_slide_autopilot.jpg',
  'hero_apps_montage.jpg',
  'fantasy_quant_scoreboard.jpg',
  'connect_elevate_hero.jpg',
  'autopilot_bg.jpg',
  'matrix_katakana_atlas.png',
  'matrix_katakana_atlas_v2.png',
  'hologram_child.jpg',
  'hologram_f35.jpg',
  'emotional_ai_hero.jpg',
  'hero_slide_icebreaker.jpg',
  'hero_slide_interstellar.jpg',
  'legal_eagle_courtroom_bg.jpg',
  'human_centered_apps_hero.jpg',
  'fantasy_quant_stadium.jpg',
  'contango_quantum_core.jpg',
  'autopilot_command_center.jpg',
  'icebreaker_feed_mockup.jpg',
  'icebreaker_map_mockup.jpg',
  'icebreaker_merchant_mockup.jpg',
]);

let cachedRegistry = null;
let cachedMtime = 0;

function isCleanAsset(relPath) {
  const base = path.basename(String(relPath || '')).toLowerCase();
  if (!base || BANNED_BASENAMES.has(base)) return false;
  return fs.existsSync(path.join(REPO_ROOT, String(relPath).replace(/^\/+/, '')));
}

function toPublicUrl(relPath) {
  const cleanRel = String(relPath || '').replace(/^public\//, '').replace(/^\/+/, '');
  return `/public/${cleanRel}`;
}

export function normalizeBrandKey(raw) {
  const k = String(raw || 'sentaient').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (k === 'contango') return 'contangoquant';
  if (k === 'fantasy') return 'fantasyquant';
  if (k === 'legal') return 'legaleagle';
  return k;
}

export function loadAppMediaRegistry({ forceReload = false } = {}) {
  try {
    if (!fs.existsSync(REGISTRY_PATH)) {
      return { version: '1.0.0', brands: {} };
    }
    const stat = fs.statSync(REGISTRY_PATH);
    if (!forceReload && cachedRegistry && stat.mtimeMs === cachedMtime) {
      return cachedRegistry;
    }
    const parsed = JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf-8'));
    cachedRegistry = parsed && typeof parsed === 'object' ? parsed : { version: '1.0.0', brands: {} };
    cachedMtime = stat.mtimeMs;
    return cachedRegistry;
  } catch {
    return { version: '1.0.0', brands: {} };
  }
}

export function getBrandMediaPool(brandId, { brandMeta = null, brandDna = null, brandProfile = null } = {}) {
  const key = normalizeBrandKey(brandId || brandMeta?.id || brandDna?.id);
  const registry = loadAppMediaRegistry();
  const entry = registry?.brands?.[key] || null;

  const world3d = [];
  const appDemoUi = [];
  const editorialKeyart = [];
  let appDemoVideo = null;

  const addUnique = (arr, item) => {
    if (item?.path && !arr.some((x) => x.path === item.path)) {
      arr.push(item);
    }
  };

  // 1. Registry assets (authoritative source of world_3d, app_demo_ui, app_demo_video)
  for (const a of entry?.assets || []) {
    if (!a?.path || !isCleanAsset(a.path)) continue;
    if (a.type === 'world_3d') {
      addUnique(world3d, { path: a.path, type: 'world_3d', tags: a.tags || [], label: a.label || '3D World' });
    } else if (a.type === 'app_demo_ui') {
      addUnique(appDemoUi, { path: a.path, type: 'app_demo_ui', tags: a.tags || [], label: a.label || 'App Demo' });
    } else if (a.type === 'editorial_keyart') {
      addUnique(editorialKeyart, { path: a.path, type: 'editorial_keyart', tags: a.tags || [], label: a.label || 'Key Art' });
    } else if (a.type === 'app_demo_video' && !appDemoVideo) {
      appDemoVideo = a.path;
    }
  }

  // 2. Direct DNA / disk fallbacks for world/demo/video if registry is partial
  const directWorld = brandDna?.worldAsset || `public/app-media/${key}/world.jpg`;
  if (isCleanAsset(directWorld)) {
    addUnique(world3d, { path: directWorld, type: 'world_3d', tags: ['world_3d'], label: '3D World' });
  }
  const directDemos = Array.isArray(brandDna?.demoAssets)
    ? brandDna.demoAssets
    : [`public/app-media/${key}/demo_01.jpg`, `public/app-media/${key}/demo_02.jpg`];
  for (const d of directDemos) {
    if (isCleanAsset(d)) {
      addUnique(appDemoUi, { path: d, type: 'app_demo_ui', tags: ['app_demo_ui'], label: 'App Demo' });
    }
  }
  const directVideo = brandDna?.demoVideoAsset || `public/app-media/${key}/demo.mp4`;
  if (!appDemoVideo && isCleanAsset(directVideo)) {
    appDemoVideo = directVideo;
  }

  // 3. Curated editorial key art from brandMeta / brandDna / brandProfile
  const rawEditorial = [
    ...(Array.isArray(brandMeta?.heroGallery) ? brandMeta.heroGallery : []),
    ...(Array.isArray(brandMeta?.heroAssets) ? brandMeta.heroAssets : []),
    ...(Array.isArray(brandDna?.heroGallery) ? brandDna.heroGallery : []),
    ...(Array.isArray(brandProfile?.assets?.approvedGallery) ? brandProfile.assets.approvedGallery : []),
    brandProfile?.assets?.heroAsset,
    brandMeta?.heroAsset,
  ].filter(Boolean);

  for (const rel of rawEditorial) {
    if (!isCleanAsset(rel)) continue;
    if (rel.includes('/world.jpg')) {
      addUnique(world3d, { path: rel, type: 'world_3d', tags: ['world_3d'], label: '3D World' });
    } else if (/\/demo_\d+\.jpg$/i.test(rel)) {
      addUnique(appDemoUi, { path: rel, type: 'app_demo_ui', tags: ['app_demo_ui'], label: 'App Demo' });
    } else {
      addUnique(editorialKeyart, { path: rel, type: 'editorial_keyart', tags: ['editorial'], label: path.basename(rel) });
    }
  }

  return {
    brandId: key,
    world3d,
    appDemoUi,
    editorialKeyart,
    appDemoVideo,
    allImages: [...editorialKeyart, ...world3d, ...appDemoUi],
  };
}

export function getBrandDemoVideoPath(brandId) {
  const key = normalizeBrandKey(brandId);
  const registry = loadAppMediaRegistry();
  const entry = registry?.brands?.[key];
  const vidAsset = (entry?.assets || []).find((a) => a.type === 'app_demo_video' && isCleanAsset(a.path));
  if (vidAsset?.path) {
    return path.join(REPO_ROOT, vidAsset.path);
  }
  const fallbackRel = `public/app-media/${key}/demo.mp4`;
  if (isCleanAsset(fallbackRel)) {
    return path.join(REPO_ROOT, fallbackRel);
  }
  return null;
}

const DEMO_TOPIC_RE = /\b(demo|app|ui|interface|dashboard|walkthrough|inside|features?|live|browser|tool|screen|workflow|how[- ]to|studio|planner|calendar|player|map|chart|audit|contracts?)\b/i;
const WORLD_TOPIC_RE = /\b(world|3d|universe|ecosystem|portal|explore|immersi(?:ve|on)|alpine|space|orbit|metaverse|station|wormhole|tour|realm|journey)\b/i;
const DEVICE_ARCHETYPES = new Set(['monolith_hardware_frame']);
const EDITORIAL_BG_ONLY_ARCHETYPES = new Set([
  'cinematic_action_poster',
  'game_hud_keyart',
  'editorial_magazine_cover',
  'split_editorial_diptych',
  'sculptural_data_poster',
  'editorial_ivory_magazine',
  'bento_feature_grid',
]);

/**
 * Picks the single best background image for a specific app, slide, archetype, and topic.
 * - Full-bleed photographic & editorial archetypes STRICTLY select from clean zero-text `editorialKeyart`
 *   (never raw `world.jpg` or `demo_01.jpg` UI screenshots).
 * - Device/UI showcase archetypes (`monolith_hardware_frame`) explicitly select `app_demo_ui`.
 * - Never repeats any path in `usedPaths` (same carousel/reel) or `recentBackgroundPaths` (recent posts).
 */
export function selectBestBackgroundForSlide({
  brandId = 'sentaient',
  brandMeta = null,
  brandDna = null,
  brandProfile = null,
  archetypeId = 'cinematic_action_poster',
  slideIndex = 0,
  slideKind = 'cover',
  headline = '',
  subheadline = '',
  topicText = '',
  rotationSeed = 0,
  usedPaths = new Set(),
  recentBackgroundPaths = new Set(),
} = {}) {
  const pool = getBrandMediaPool(brandId, { brandMeta, brandDna, brandProfile });
  const usedSet = usedPaths instanceof Set ? usedPaths : new Set(Array.isArray(usedPaths) ? usedPaths : []);
  const recentSet =
    recentBackgroundPaths instanceof Set
      ? recentBackgroundPaths
      : new Set(Array.isArray(recentBackgroundPaths) ? recentBackgroundPaths : []);

  if (pool.allImages.length === 0) {
    const fallback = 'public/sentaient_cobalt_prism_keyart.jpg';
    return { path: fallback, publicUrl: toPublicUrl(fallback), type: 'editorial_keyart', reason: 'default_fallback' };
  }

  const combinedText = `${headline} ${subheadline} ${topicText}`.trim();
  const wantsDemo = DEMO_TOPIC_RE.test(combinedText);
  const seed = Math.abs(Math.round(Number(rotationSeed) || 0) + Math.round(Number(slideIndex) || 0));
  const kind = String(slideKind || (slideIndex === 0 ? 'cover' : 'feature')).toLowerCase();
  const isDeviceFrame = DEVICE_ARCHETYPES.has(archetypeId) && (kind === 'cover' || slideIndex === 0);
  const requireCleanEditorial = EDITORIAL_BG_ONLY_ARCHETYPES.has(archetypeId) || !isDeviceFrame;

  // Hard separation: never stretch raw screenshots behind full-bleed text!
  let candidatePool = pool.allImages;
  if (isDeviceFrame && pool.appDemoUi.length > 0) {
    candidatePool = pool.appDemoUi;
  } else if (requireCleanEditorial && pool.editorialKeyart.length > 0) {
    candidatePool = pool.editorialKeyart;
  }

  const scored = candidatePool.map((item, idx) => {
    let score = 10;
    let reason = 'clean_editorial_rotation';

    if (isDeviceFrame && item.type === 'app_demo_ui') {
      score += 60;
      reason = 'device_archetype_framed_app_demo';
    } else if (item.type === 'editorial_keyart') {
      score += 40;
      if (wantsDemo && kind !== 'cover') reason = 'editorial_backdrop_for_demo_slide';
    }

    // Strongly penalize reusing an already-shown asset inside the same carousel/reel
    if (usedSet.has(item.path)) {
      score -= 120;
    }

    // Strongly penalize reusing any background used in recent published posts across days
    if (recentSet.has(item.path)) {
      score -= 180;
    }

    // Zero-bias deterministic rotation among items with identical score
    return { item, score, reason, idx };
  });

  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
  const topScore = scored[0].score;
  const topGroup = scored.filter((s) => s.score === topScore);
  const pick = topGroup[seed % topGroup.length];
  usedSet.add(pick.item.path);

  return {
    path: pick.item.path,
    publicUrl: toPublicUrl(pick.item.path),
    type: pick.item.type,
    reason: pick.reason,
  };
}
