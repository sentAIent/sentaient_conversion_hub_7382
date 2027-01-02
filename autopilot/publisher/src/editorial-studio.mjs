import fs from 'fs';
import http from 'http';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import sharp from 'sharp';
import ffmpegStatic from 'ffmpeg-static';
import { REPO_ROOT } from './env.mjs';
import { findChromeExecutable } from './avatar-3d-renderer.mjs';
import { synthesizeSpeechSegment } from './maya-voice.mjs';
import { getBrandDemoVideoPath, selectBestBackgroundForSlide } from './app-media-selector.mjs';
import {
  buildAiProvenanceXmp,
  AI_PROVENANCE_DIGITAL_SOURCE_TYPE,
} from './platform-growth-rules.mjs';
import {
  castAvatarForFormat,
  isAvatarLedReelFormat,
  isReelVideoFormat,
} from './content-format-matrix.mjs';

export const AUTOPILOT_LOGO_PUBLIC_URL = '/public/autopilot_logo.png';

export const PLATFORM_SAFE_ZONES = {
  // Strict safe intersection covering IG Reels, FB Reels top account bar,
  // TikTok tabs + right action rail, and YouTube Shorts bottom chrome.
  universal_reel: {
    top: 296,
    bottom: 610,
    left: 72,
    right: 204,
    captionMarginL: 72,
    captionMarginR: 204,
    captionMarginV: 492,
    creditBottom: 452,
    creditLeft: 72,
  },
  instagram_reel: {
    top: 250,
    bottom: 580,
    left: 64,
    right: 168,
    captionMarginL: 64,
    captionMarginR: 168,
    captionMarginV: 465,
    creditBottom: 424,
    creditLeft: 64,
  },
  facebook_reel: {
    top: 270,
    bottom: 590,
    left: 68,
    right: 176,
    captionMarginL: 68,
    captionMarginR: 176,
    captionMarginV: 475,
    creditBottom: 434,
    creditLeft: 68,
  },
  tiktok: {
    top: 250,
    bottom: 600,
    left: 64,
    right: 180,
    captionMarginL: 64,
    captionMarginR: 180,
    captionMarginV: 485,
    creditBottom: 444,
    creditLeft: 64,
  },
  youtube_shorts: {
    top: 240,
    bottom: 580,
    left: 64,
    right: 168,
    captionMarginL: 64,
    captionMarginR: 168,
    captionMarginV: 465,
    creditBottom: 424,
    creditLeft: 64,
  },
  instagram_story: {
    top: 260,
    bottom: 285,
    left: 68,
    right: 68,
    creditBottom: 224,
    creditLeft: null,
  },
  feed_4x5: {
    top: 62,
    bottom: 86,
    left: 66,
    right: 66,
  },
};

export function getVerticalSafeZone(platform = 'universal_reel') {
  return PLATFORM_SAFE_ZONES[platform] || PLATFORM_SAFE_ZONES.universal_reel;
}

/**
 * Compact, low-visual-weight peripheral colophon pill placed strictly away from
 * BOTH the top-left featured brand logo and the main headline/CTA content.
 */
export function renderAutopilotCreditStamp({
  isLightBg = false,
  isVerticalReel = false,
  isStory = false,
  brandId = '',
  platformProfile = 'universal_reel',
} = {}) {
  const isAutopilotBrand = String(brandId || '').trim().toLowerCase() === 'autopilot';
  const sz = getVerticalSafeZone(platformProfile);
  const storySz = PLATFORM_SAFE_ZONES.instagram_story;
  const posStyle = isStory
    ? `position:absolute;bottom:${storySz.creditBottom}px;left:50%;transform:translateX(-50%);z-index:30;height:34px;`
    : isVerticalReel
    ? `position:absolute;bottom:${sz.creditBottom}px;left:${sz.creditLeft}px;z-index:30;height:32px;`
    : 'position:absolute;bottom:18px;right:66px;z-index:30;height:32px;';
  const themeStyle = isLightBg
    ? 'background:rgba(11,14,20,0.08);border:1px solid rgba(11,14,20,0.18);color:rgba(15,23,42,0.78);'
    : 'background:rgba(4,9,20,0.82);border:1px solid rgba(255,255,255,0.22);color:rgba(241,245,249,0.88);';
  const iconHtml = isAutopilotBrand
    ? ''
    : `<img src="${AUTOPILOT_LOGO_PUBLIC_URL}" style="height:18px;width:auto;object-fit:contain;display:block;flex-shrink:0;" alt="" />`;
  const label = isAutopilotBrand
    ? 'AI-ASSISTED • PRODUCED BY AUTOPILOT'
    : 'PRODUCED BY AUTOPILOT • AI';
  return `<div data-autopilot-credit="true" style="${posStyle}${themeStyle}display:inline-flex;align-items:center;gap:8px;padding:0 12px;border-radius:999px;pointer-events:none;white-space:nowrap;">${iconHtml}<span class="mono" style="font-size:11px;line-height:1;font-weight:700;letter-spacing:0.11em;text-transform:uppercase;">${label}</span></div>`;
}

/**
 * Embeds IPTC XMP DigitalSourceType (compositeWithTrainedAlgorithmicMedia) and
 * CreatorTool/EXIF provenance metadata into a rendered PNG or JPEG file.
 * Non-fatal fallback ensures media rendering never breaks if metadata writing fails.
 */
export async function embedAiProvenanceImageMetadata(filePath, { brandName = 'SentAIent' } = {}) {
  if (!filePath || !fs.existsSync(filePath)) return false;
  try {
    const ext = path.extname(filePath).toLowerCase();
    const inputBuf = fs.readFileSync(filePath);
    const xmpStr = buildAiProvenanceXmp({ brandName });
    let pipe = sharp(inputBuf)
      .withXmp(xmpStr)
      .withExif({
        IFD0: {
          Software: 'SentAIent AutoPilot AI',
          Artist: 'SentAIent AutoPilot',
          ImageDescription: `AI-assisted creative for ${brandName} produced by SentAIent AutoPilot`,
        },
      });
    if (ext === '.jpg' || ext === '.jpeg') {
      pipe = pipe.jpeg({ quality: 92, mozjpeg: true });
    } else if (ext === '.png') {
      pipe = pipe.png();
    } else {
      return false;
    }
    const outBuf = await pipe.toBuffer();
    fs.writeFileSync(filePath, outBuf);
    return true;
  } catch (err) {
    console.warn(`[AiProvenance] Metadata embed skipped for ${filePath}:`, err?.message || err);
    return false;
  }
}

/**
 * Detects Chromium headless compositor wrap artifacts where rows from the top
 * of the viewport (y=0..47) repeat near the bottom edge (e.g. y=1263..1349).
 */
export async function detectCompositorWrapArtifact(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return { corrupted: false };
  const { data: raw, info } = await sharp(filePath).raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  if (!width || !height || height < 600 || channels < 3) {
    return { corrupted: false };
  }

  const stride = width * channels;
  const bandHeight = 48;
  const dySamples = [0, 8, 16, 28, 40];
  const xMin = Math.min(40, Math.floor(width * 0.05));
  const xMax = Math.max(width - 40, Math.ceil(width * 0.95));
  const xCount = 24;
  const xs = Array.from({ length: xCount }, (_, i) =>
    Math.round(xMin + ((xMax - xMin) * i) / (xCount - 1))
  );

  let minR = 255;
  let maxR = 0;
  let minG = 255;
  let maxG = 0;
  let minB = 255;
  let maxB = 0;
  for (const dy of dySamples) {
    for (const x of xs) {
      const idx = dy * stride + x * channels;
      const r = raw[idx];
      const g = raw[idx + 1];
      const b = raw[idx + 2];
      if (r < minR) minR = r;
      if (r > maxR) maxR = r;
      if (g < minG) minG = g;
      if (g > maxG) maxG = g;
      if (b < minB) minB = b;
      if (b > maxB) maxB = b;
    }
  }
  const span = (maxR - minR) + (maxG - minG) + (maxB - minB);
  if (span < 120) {
    return { corrupted: false };
  }

  const coarseXs = [0, 4, 9, 14, 19, 23].map((idx) => xs[idx]);
  const yStart = Math.max(height - 240, 200);
  const yEnd = height - bandHeight;
  for (let y0 = yStart; y0 <= yEnd; y0 += 1) {
    let coarseDiff = 0;
    for (const x of coarseXs) {
      const iT = x * channels;
      const iB = y0 * stride + x * channels;
      coarseDiff +=
        Math.abs(raw[iT] - raw[iB]) +
        Math.abs(raw[iT + 1] - raw[iB + 1]) +
        Math.abs(raw[iT + 2] - raw[iB + 2]);
    }
    if (coarseDiff / coarseXs.length >= 3.0) continue;

    let fullDiff = 0;
    let sampleCount = 0;
    for (const dy of dySamples) {
      for (const x of xs) {
        const iT = dy * stride + x * channels;
        const iB = (y0 + dy) * stride + x * channels;
        fullDiff +=
          Math.abs(raw[iT] - raw[iB]) +
          Math.abs(raw[iT + 1] - raw[iB + 1]) +
          Math.abs(raw[iT + 2] - raw[iB + 2]);
        sampleCount += 1;
      }
    }
    const avgDiff = fullDiff / sampleCount;
    if (avgDiff < 1.8) {
      return { corrupted: true, seamY: y0, avgDiff: Number(avgDiff.toFixed(3)) };
    }
  }

  return { corrupted: false };
}

const execFileAsync = promisify(execFile);

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

export const POST_FORMATS = [
  'ugc_avatar_reel',
  'editorial_carousel',
  'founder_dispatch_reel',
  'product_demo_reel',
  'bts_team_reel',
  'editorial_motion_reel',
  'dual_avatar_skit_reel',
  'data_stat_card',
  'council_debate_reel',
  'visual_bento_showcase',
  'editorial_poster',
];

export const EDITORIAL_ARCHETYPES = [
  {
    id: 'cinematic_action_poster',
    label: 'Cinematic Action Poster',
    polarity: 'cinema',
    fullBleedPhoto: true,
    description: '100% full-bleed key-art poster with atmospheric scrim, monumental display headline, and minimalist hairline footer.',
  },
  {
    id: 'game_hud_keyart',
    label: 'Game HUD Key Art',
    polarity: 'dark',
    fullBleedPhoto: true,
    description: 'Full-bleed AAA game box-art composition with crisp corner reticles, top stat HUD chips, and visceral tagline.',
  },
  {
    id: 'editorial_magazine_cover',
    label: 'Editorial Magazine Cover',
    polarity: 'cinema',
    fullBleedPhoto: true,
    description: 'Glossy feature-magazine cover (Wired / Wallpaper*) with giant serif masthead layered over clean full-bleed photography.',
  },
  {
    id: 'editorial_ivory_magazine',
    label: 'Editorial Ivory Magazine',
    polarity: 'light',
    fullBleedPhoto: false,
    description: 'Warm fine-art paper stock, oversized serif headline, asymmetric 2-column photo & typographic stat spread.',
  },
  {
    id: 'swiss_color_flood',
    label: 'Swiss Color Flood',
    polarity: 'color',
    fullBleedPhoto: false,
    description: 'Full-bleed saturated brand pigment canvas, architectural Swiss grid, monumental headline, sharp colophon.',
  },
  {
    id: 'sculptural_data_poster',
    label: 'Sculptural Data Poster',
    polarity: 'dark',
    fullBleedPhoto: false,
    description: 'Obsidian studio backdrop with monumental 168px hero stat anchor over subtle procedural vector art.',
  },
  {
    id: 'split_editorial_diptych',
    label: 'Split Editorial Diptych',
    polarity: 'hybrid',
    fullBleedPhoto: true,
    description: 'Vivid full-bleed key art above, razor-clean solid alabaster editorial spread below.',
  },
  {
    id: 'monolith_hardware_frame',
    label: 'Monolith Hardware Frame',
    polarity: 'dark',
    fullBleedPhoto: true,
    description: 'Architectural midnight studio with sleek floating browser bezel framing real inside-app demo UI.',
  },
  {
    id: 'bold_manifesto_quote',
    label: 'Bold Manifesto Quote',
    polarity: 'light',
    fullBleedPhoto: false,
    description: 'Warm chalk pull-quote poster with oversized serif quotation mark, highlighter ribbon, and generous whitespace.',
  },
  {
    id: 'comparison_vs_card',
    label: 'Comparison VS Card',
    polarity: 'light',
    fullBleedPhoto: false,
    description: 'High-contrast two-panel comparison contrasting the painful old way against the clean new outcome.',
  },
  {
    id: 'bento_feature_grid',
    label: 'Bento Feature Grid',
    polarity: 'hybrid',
    fullBleedPhoto: false,
    description: 'Apple/Linear-style 4-tile bento layout pairing hero photo, brand tile, giant metric, and crisp takeaway.',
  },
];

const FULL_BLEED_SLIDE_ARCHETYPES = new Set([
  'cinematic_action_poster',
  'game_hud_keyart',
  'editorial_magazine_cover',
]);

let cachedBrandCreativeDna = null;
export function loadBrandCreativeDna(brandId = null) {
  if (!cachedBrandCreativeDna) {
    try {
      const dnaPath = path.join(REPO_ROOT, 'autopilot', 'publisher', 'config', 'brand-creative-dna.json');
      if (fs.existsSync(dnaPath)) {
        cachedBrandCreativeDna = JSON.parse(fs.readFileSync(dnaPath, 'utf-8'));
      } else {
        cachedBrandCreativeDna = { defaults: {}, brands: {} };
      }
    } catch {
      cachedBrandCreativeDna = { defaults: {}, brands: {} };
    }
  }
  if (!brandId) return cachedBrandCreativeDna;
  const key = String(brandId || 'sentaient').toLowerCase().replace(/[^a-z0-9]/g, '');
  const defaults = cachedBrandCreativeDna?.defaults || {};
  const specific = cachedBrandCreativeDna?.brands?.[key] || {};
  return {
    ...defaults,
    ...specific,
    id: key,
    bannedArchetypes: Array.isArray(specific.bannedArchetypes) ? specific.bannedArchetypes : (defaults.bannedArchetypes || []),
    allowedArchetypes: Array.isArray(specific.allowedArchetypes) && specific.allowedArchetypes.length > 0
      ? specific.allowedArchetypes
      : (defaults.allowedArchetypes || EDITORIAL_ARCHETYPES.map((a) => a.id)),
  };
}

// Permanent blocklist of legacy hero images that contain baked-in text, Lorem Ipsum, UI bezels, or AI gibberish
export const BANNED_POLLUTED_HERO_ASSETS = new Set([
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

function isPollutedHeroAsset(relPath) {
  const base = path.basename(String(relPath || '')).toLowerCase();
  return !base || BANNED_POLLUTED_HERO_ASSETS.has(base);
}

// Curated high-fashion pigment palettes per brand for rich, unmistakable profile grid diversity
// All darkAccent values are calibrated for >= 7.0:1 WCAG contrast on #050A14 / #0B1222
export const BRAND_EDITORIAL_PALETTES = {
  fantasyquant: { floodBg: '#047857', floodInk: '#FFFFFF', floodAccent: '#D9F99D', paperAccent: '#047857', darkAccent: '#6EE7B7' },
  lightspeed: { floodBg: '#D97706', floodInk: '#0A0D14', floodAccent: '#FEF3C7', paperAccent: '#92400E', darkAccent: '#FCD34D' },
  mindwave: { floodBg: '#5B21B6', floodInk: '#FFFFFF', floodAccent: '#EDE9FE', paperAccent: '#5B21B6', darkAccent: '#D8B4FE' },
  interstellar: { floodBg: '#0369A1', floodInk: '#FFFFFF', floodAccent: '#E0F2FE', paperAccent: '#0369A1', darkAccent: '#7DD3FC' },
  legaleagle: { floodBg: '#92400E', floodInk: '#FFFFFF', floodAccent: '#FEF3C7', paperAccent: '#92400E', darkAccent: '#FCD34D' },
  icebreaker: { floodBg: '#BE123C', floodInk: '#FFFFFF', floodAccent: '#FFE4E6', paperAccent: '#9F1239', darkAccent: '#FDA4AF' },
  sphinx: { floodBg: '#0F766E', floodInk: '#FFFFFF', floodAccent: '#CCFBF1', paperAccent: '#0F766E', darkAccent: '#5EEAD4' },
  elevate: { floodBg: '#1D4ED8', floodInk: '#FFFFFF', floodAccent: '#DBEAFE', paperAccent: '#1D4ED8', darkAccent: '#7DD3FC' },
  maya: { floodBg: '#A21CAF', floodInk: '#FFFFFF', floodAccent: '#FAE8FF', paperAccent: '#86198F', darkAccent: '#F0ABFC' },
  autopilot: { floodBg: '#047857', floodInk: '#FFFFFF', floodAccent: '#D1FAE5', paperAccent: '#047857', darkAccent: '#6EE7B7' },
  liquid: { floodBg: '#0E7490', floodInk: '#FFFFFF', floodAccent: '#CFFAFE', paperAccent: '#0E7490', darkAccent: '#67E8F9' },
  contangoquant: { floodBg: '#B45309', floodInk: '#FFFFFF', floodAccent: '#FEF08A', paperAccent: '#92400E', darkAccent: '#FCD34D' },
  matrix: { floodBg: '#065F46', floodInk: '#FFFFFF', floodAccent: '#A7F3D0', paperAccent: '#065F46', darkAccent: '#34D399' },
  pyramid: { floodBg: '#C2410C', floodInk: '#FFFFFF', floodAccent: '#FFEDD5', paperAccent: '#9A3412', darkAccent: '#FDBA74' },
  sentaient: { floodBg: '#1E40AF', floodInk: '#FFFFFF', floodAccent: '#DBEAFE', paperAccent: '#1E40AF', darkAccent: '#7DD3FC' },
};

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

function relativeLuminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0.5;
  const toLinear = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

export function computeContrastRatio(hex1, hex2) {
  const l1 = relativeLuminance(hex1);
  const l2 = relativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

export function pickAccessibleTextColor(bgHex, darkHex = '#050A14', lightHex = '#FFFFFF') {
  return computeContrastRatio(bgHex, darkHex) >= computeContrastRatio(bgHex, lightHex) ? darkHex : lightHex;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getBrandPalette(brandId, fallbackHex = '#0284C7') {
  return (
    BRAND_EDITORIAL_PALETTES[String(brandId || 'sentaient').toLowerCase()] || {
      floodBg: fallbackHex,
      floodInk: '#FFFFFF',
      floodAccent: '#E0F2FE',
      paperAccent: fallbackHex,
      darkAccent: fallbackHex,
    }
  );
}

/**
 * Grid-Aware Anti-Repeat Rhythm selector:
 * - Never repeats any visualArchetype from the last 3 published posts.
 * - Never places 2 dark-polarity posts back-to-back on the Instagram grid.
 * - Cycles formats evenly: editorial_carousel -> editorial_poster -> editorial_motion_reel.
 */
export function selectVisualDirection({
  ledgerEntries = [],
  brandId = 'sentaient',
  formatOverride = 'auto',
  archetypeOverride = 'auto',
  enabledArchetypes = null,
  antiRepeatWindow = 5,
  alternateLightDarkPolarity = true,
  optimizationPolicy = null,
} = {}) {
  const published = (ledgerEntries || [])
    .filter((e) => !e.dryRun && (e.status === 'published' || e.status === 'partial'))
    .sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')));

  const windowSize = Math.max(1, Math.min(6, Math.round(Number(antiRepeatWindow) || 5)));
  const recent = published.slice(0, windowSize);
  const recentArchetypes = new Set(recent.map((e) => e.visualArchetype).filter(Boolean));
  const lastArchetype = published[0]?.visualArchetype || null;
  const recentFormats = new Set(published.slice(0, 4).map((e) => e.postFormat).filter(Boolean));
  const lastPolarity = published[0]?.colorPolarity || 'dark';
  const lastFormat = published[0]?.postFormat || null;
  const lastWasDarkish = lastPolarity === 'dark' || lastPolarity === 'cinema';
  const isExploreSlot = published.length % 4 === 3;

  const pickWithUcb = (candidates, scoreMap, keyFn, fallbackIdx) => {
    if (!candidates || candidates.length === 0) return null;
    if (isExploreSlot || !scoreMap || typeof scoreMap !== 'object') {
      return candidates[fallbackIdx % candidates.length];
    }
    let best = null;
    let bestScore = -Infinity;
    for (const item of candidates) {
      const entry = scoreMap[keyFn(item)];
      const rawUcb = entry?.ucbScore ?? entry?.ucb;
      if (entry && Number.isFinite(Number(rawUcb))) {
        const s = Number(rawUcb);
        if (s > bestScore) {
          bestScore = s;
          best = item;
        }
      }
    }
    return best || candidates[fallbackIdx % candidates.length];
  };

  const dna = loadBrandCreativeDna(brandId);
  const bannedSet = new Set((dna.bannedArchetypes || []).map((x) => String(x).toLowerCase()));
  const dnaAllowedSet = new Set((dna.allowedArchetypes || []).map((x) => String(x).toLowerCase()));

  const allowedSet =
    Array.isArray(enabledArchetypes) && enabledArchetypes.length > 0
      ? new Set(enabledArchetypes.map((x) => String(x).toLowerCase()))
      : null;

  let archetypePool = EDITORIAL_ARCHETYPES.filter((a) => !bannedSet.has(a.id) && dnaAllowedSet.has(a.id));
  if (archetypePool.length === 0) {
    archetypePool = EDITORIAL_ARCHETYPES.filter((a) => !bannedSet.has(a.id));
  }
  if (allowedSet) {
    const intersected = archetypePool.filter((a) => allowedSet.has(a.id));
    if (intersected.length > 0) archetypePool = intersected;
  }
  const activeArchetypes = archetypePool.length > 0 ? archetypePool : EDITORIAL_ARCHETYPES;

  // Format selection across all 6 diverse formats
  const normalizedFormatOverride = String(formatOverride || 'auto').toLowerCase();
  const formatAliases = {
    carousel: 'editorial_carousel',
    editorial_carousel: 'editorial_carousel',
    poster: 'editorial_poster',
    card: 'editorial_poster',
    editorial_poster: 'editorial_poster',
    reel: 'editorial_motion_reel',
    video: 'editorial_motion_reel',
    editorial_motion_reel: 'editorial_motion_reel',
    demo_reel: 'product_demo_reel',
    product_demo_reel: 'product_demo_reel',
    stat: 'data_stat_card',
    data_stat_card: 'data_stat_card',
    comparison: 'data_stat_card',
    bento: 'visual_bento_showcase',
    visual_bento_showcase: 'visual_bento_showcase',
    ugc: 'ugc_avatar_reel',
    ugc_avatar_reel: 'ugc_avatar_reel',
    founder: 'founder_dispatch_reel',
    founder_dispatch_reel: 'founder_dispatch_reel',
    bts: 'bts_team_reel',
    bts_team_reel: 'bts_team_reel',
    council: 'council_debate_reel',
    council_debate_reel: 'council_debate_reel',
    skit: 'dual_avatar_skit_reel',
    dual_avatar_skit_reel: 'dual_avatar_skit_reel',
  };

  let postFormat = formatAliases[normalizedFormatOverride] || null;
  if (!postFormat) {
    // Rotate cleanly across all 11 formats without letting any brand hijack repetition
    const eligibleFormats = POST_FORMATS.filter((f) => {
      if (f === 'data_stat_card' && dna.requireFullBleedVisual && !dnaAllowedSet.has('comparison_vs_card') && !dnaAllowedSet.has('sculptural_data_poster')) {
        return false;
      }
      if (f === 'visual_bento_showcase' && !dnaAllowedSet.has('bento_feature_grid')) {
        return false;
      }
      return f !== lastFormat && !recentFormats.has(f);
    });
    const fallbackFormats = POST_FORMATS.filter((f) => f !== lastFormat);
    const fmtPool = eligibleFormats.length > 0 ? eligibleFormats : fallbackFormats;
    // Discovery-first weighting on cold start: Avatar Reels, Demo Reels & Carousels lead discovery
    const hasStrongUcbWinner = fmtPool.some((f) => {
      const entry = optimizationPolicy?.formats?.[f];
      const ucb = Number(entry?.ucbScore ?? entry?.ucb);
      return Number.isFinite(ucb) && ucb >= 1.5;
    });
    const discoveryPreferred = hasStrongUcbWinner
      ? []
      : fmtPool.filter((f) => isReelVideoFormat(f) || f === 'editorial_carousel');
    const finalFmtPool = discoveryPreferred.length > 0 ? discoveryPreferred : fmtPool;
    const idx = lastFormat ? POST_FORMATS.indexOf(lastFormat) : -1;
    postFormat = pickWithUcb(finalFmtPool, optimizationPolicy?.formats, (f) => f, Math.max(0, idx + 1) + published.length);
  }

  // Explicit archetype override (only if not banned by Brand Creative DNA)
  const explicitArch = EDITORIAL_ARCHETYPES.find((a) => a.id === archetypeOverride);
  if (explicitArch && !bannedSet.has(explicitArch.id)) {
    return {
      postFormat,
      archetypeId: explicitArch.id,
      archetypeLabel: explicitArch.label,
      colorPolarity: explicitArch.polarity,
      palette: getBrandPalette(brandId),
      fullBleedRequired: Boolean(dna.requireFullBleedVisual),
    };
  }

  // Pair dedicated card formats with their signature archetypes
  let formatArchetypeHint = null;
  if (postFormat === 'data_stat_card') {
    formatArchetypeHint = ['comparison_vs_card', 'sculptural_data_poster'];
  } else if (postFormat === 'visual_bento_showcase') {
    formatArchetypeHint = ['bento_feature_grid'];
  }

  const brandHash = [...String(brandId || 'sentaient')].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  if (formatArchetypeHint) {
    const hinted = activeArchetypes.filter((a) => formatArchetypeHint.includes(a.id));
    if (hinted.length > 0) {
      const freshHint = hinted.filter((a) => a.id !== lastArchetype && !recentArchetypes.has(a.id));
      const poolHint = freshHint.length > 0 ? freshHint : hinted;
      const chosen = poolHint[(published.length + brandHash) % poolHint.length];
      return {
        postFormat,
        archetypeId: chosen.id,
        archetypeLabel: chosen.label,
        colorPolarity: chosen.polarity,
        palette: getBrandPalette(brandId),
        fullBleedRequired: Boolean(dna.requireFullBleedVisual),
      };
    }
  }

  const nonRepeat = activeArchetypes.filter((a) => a.id !== lastArchetype && !recentArchetypes.has(a.id));
  const baseEligible =
    nonRepeat.length > 0
      ? nonRepeat
      : activeArchetypes.filter((a) => a.id !== lastArchetype).length > 0
      ? activeArchetypes.filter((a) => a.id !== lastArchetype)
      : activeArchetypes;

  const polarityMatched = alternateLightDarkPolarity
    ? lastWasDarkish
      ? baseEligible.filter((a) => a.polarity === 'light' || a.polarity === 'color' || a.polarity === 'hybrid')
      : baseEligible.filter((a) => a.polarity === 'dark' || a.polarity === 'cinema' || a.polarity === 'color')
    : baseEligible;

  const pool = polarityMatched.length > 0 ? polarityMatched : baseEligible;
  const chosen = pickWithUcb(pool, optimizationPolicy?.archetypes, (a) => a.id, published.length + brandHash);
  const alternativesConsidered = {
    candidateFormats: POST_FORMATS.filter((f) => f !== postFormat).slice(0, 4).map((f) => ({
      format: f,
      reason: recentFormats.has(f) ? 'Skipped: used recently' : 'Alternative format considered',
    })),
    candidateArchetypes: pool.filter((a) => a.id !== chosen.id).slice(0, 4).map((a) => ({
      archetypeId: a.id,
      polarity: a.polarity,
      reason: 'Ranked below winner by UCB1 / rotation',
    })),
    rejectedRecentArchetypes: Array.from(recentArchetypes).slice(0, 4),
    bannedArchetypes: Array.from(bannedSet).slice(0, 4),
  };

  return {
    postFormat,
    archetypeId: chosen.id,
    archetypeLabel: chosen.label,
    colorPolarity: chosen.polarity,
    palette: getBrandPalette(brandId),
    fullBleedRequired: Boolean(dna.requireFullBleedVisual),
    alternativesConsidered,
  };
}

/**
 * Formats a cover headline while highlighting the exact accentPhrase with italic/marker/color HTML.
 */
function renderAccentedHeadline(headline, accentPhrase, mode = 'italic', accentColor = '#0284C7', highlightBg = null) {
  const safeH = String(headline || '');
  const safeA = String(accentPhrase || '').trim();
  if (!safeA) return escapeHtml(safeH);

  const lowerH = safeH.toLowerCase();
  const idx = lowerH.indexOf(safeA.toLowerCase());
  if (idx === -1) return escapeHtml(safeH);

  const before = escapeHtml(safeH.slice(0, idx));
  const match = escapeHtml(safeH.slice(idx, idx + safeA.length));
  const after = escapeHtml(safeH.slice(idx + safeA.length));

  if (mode === 'highlight') {
    const bg = highlightBg || `${accentColor}26`;
    return `${before}<span style="background:${bg};color:${accentColor};padding:0 12px;border-radius:10px;display:inline;box-decoration-break:clone;-webkit-box-decoration-break:clone;">${match}</span>${after}`;
  }
  if (mode === 'underline') {
    return `${before}<span style="border-bottom:7px solid ${accentColor};padding-bottom:3px;">${match}</span>${after}`;
  }
  return `${before}<em style="font-family:'Instrument Serif','Iowan Old Style','Georgia',serif;font-style:italic;font-weight:400;color:${accentColor};letter-spacing:-0.01em;font-size:1.12em;">${match}</em>${after}`;
}

/**
 * Domain-specific procedural geometric vector artwork for sculptural data posters.
 */
function buildProceduralBrandArtSvg(brandId, accentColor) {
  const id = String(brandId || 'sentaient').toLowerCase();
  if (id === 'interstellar' || id === 'maya' || id === 'sentaient') {
    return `<svg viewBox="0 0 800 500" width="800" height="500" xmlns="http://www.w3.org/2000/svg" style="opacity:0.55">
      <circle cx="400" cy="250" r="210" fill="none" stroke="${accentColor}" stroke-width="1.2" stroke-opacity="0.35"/>
      <ellipse cx="400" cy="250" rx="310" ry="110" transform="rotate(-18 400 250)" fill="none" stroke="${accentColor}" stroke-width="1.6" stroke-opacity="0.65"/>
      <ellipse cx="400" cy="250" rx="260" ry="84" transform="rotate(24 400 250)" fill="none" stroke="#FFFFFF" stroke-width="1" stroke-opacity="0.28"/>
      <circle cx="678" cy="186" r="10" fill="${accentColor}"/>
      <circle cx="195" cy="162" r="6" fill="#FFFFFF" fill-opacity="0.85"/>
      <circle cx="400" cy="250" r="68" fill="none" stroke="${accentColor}" stroke-width="1" stroke-dasharray="5 7" stroke-opacity="0.5"/>
    </svg>`;
  }
  if (id === 'lightspeed' || id === 'sphinx') {
    return `<svg viewBox="0 0 800 500" width="800" height="500" xmlns="http://www.w3.org/2000/svg" style="opacity:0.55">
      <circle cx="400" cy="250" r="200" fill="none" stroke="${accentColor}" stroke-width="1.2" stroke-opacity="0.32"/>
      <circle cx="400" cy="250" r="135" fill="none" stroke="${accentColor}" stroke-width="1.2" stroke-opacity="0.45"/>
      <circle cx="400" cy="250" r="70" fill="none" stroke="#FFFFFF" stroke-width="1" stroke-opacity="0.35"/>
      <line x1="150" y1="250" x2="650" y2="250" stroke="${accentColor}" stroke-width="1" stroke-opacity="0.3"/>
      <line x1="400" y1="30" x2="400" y2="470" stroke="${accentColor}" stroke-width="1" stroke-opacity="0.3"/>
      <path d="M400 250 L570 140 A205 205 0 0 1 605 250 Z" fill="${accentColor}" fill-opacity="0.14"/>
      <circle cx="515" cy="192" r="7" fill="${accentColor}"/>
    </svg>`;
  }
  if (id === 'elevate') {
    return `<svg viewBox="0 0 800 500" width="800" height="500" xmlns="http://www.w3.org/2000/svg" style="opacity:0.6">
      <polygon points="80,410 260,150 385,295 510,115 720,410" fill="${accentColor}" fill-opacity="0.14" stroke="${accentColor}" stroke-width="2.4" stroke-linejoin="round"/>
      <polyline points="180,266 260,150 340,245" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-opacity="0.6"/>
      <polyline points="435,220 510,115 595,235" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-opacity="0.65"/>
      <path d="M120 385 Q240 315 360 350 T620 295 T760 270" fill="none" stroke="${accentColor}" stroke-width="1.4" stroke-dasharray="6 8" stroke-opacity="0.55"/>
    </svg>`;
  }
  if (id === 'mindwave') {
    return `<svg viewBox="0 0 800 500" width="800" height="500" xmlns="http://www.w3.org/2000/svg" style="opacity:0.6">
      <path d="M0 250 Q100 110 200 250 T400 250 T600 250 T800 250" fill="none" stroke="${accentColor}" stroke-width="2.4" stroke-opacity="0.72"/>
      <path d="M0 250 Q100 165 200 250 T400 250 T600 250 T800 250" fill="none" stroke="#FFFFFF" stroke-width="1.2" stroke-opacity="0.4"/>
      <path d="M0 250 Q100 355 200 250 T400 250 T600 250 T800 250" fill="none" stroke="${accentColor}" stroke-width="1.5" stroke-opacity="0.42"/>
      <path d="M0 250 Q100 60 200 250 T400 250 T600 250 T800 250" fill="none" stroke="${accentColor}" stroke-width="0.9" stroke-opacity="0.25"/>
    </svg>`;
  }
  // Quantitative / legal / matrix structural curve
  return `<svg viewBox="0 0 800 500" width="800" height="500" xmlns="http://www.w3.org/2000/svg" style="opacity:0.55">
    <line x1="80" y1="380" x2="720" y2="380" stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="1"/>
    <line x1="80" y1="290" x2="720" y2="290" stroke="#FFFFFF" stroke-opacity="0.10" stroke-width="1" stroke-dasharray="4 8"/>
    <line x1="80" y1="200" x2="720" y2="200" stroke="#FFFFFF" stroke-opacity="0.10" stroke-width="1" stroke-dasharray="4 8"/>
    <line x1="80" y1="110" x2="720" y2="110" stroke="#FFFFFF" stroke-opacity="0.10" stroke-width="1" stroke-dasharray="4 8"/>
    <path d="M80 365 C200 350 260 250 380 235 C490 220 560 135 720 100" fill="none" stroke="${accentColor}" stroke-width="3" stroke-linecap="round"/>
    <path d="M80 365 C200 350 260 250 380 235 C490 220 560 135 720 100 L720 380 L80 380 Z" fill="${accentColor}" fill-opacity="0.12"/>
    <circle cx="380" cy="235" r="7" fill="#FFFFFF"/>
    <circle cx="720" cy="100" r="9" fill="${accentColor}"/>
  </svg>`;
}

function getBaseFontHead() {
  return `<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet" />`;
}

function getSharedStyles(width, height) {
  return `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${width}px;
    height: ${height}px;
    overflow: hidden;
    -webkit-font-smoothing: antialiased;
    text-rendering: geometricPrecision;
    font-family: 'Plus Jakarta Sans', 'Avenir Next', 'SF Pro Display', 'Helvetica Neue', sans-serif;
  }
  .serif { font-family: 'Instrument Serif', 'Iowan Old Style', 'Georgia', serif; }
  .grotesk { font-family: 'Space Grotesk', 'Avenir Next', 'Helvetica Neue', sans-serif; text-wrap: balance; }
  .mono { font-family: 'JetBrains Mono', 'Menlo', 'SF Mono', monospace; }
  .grain {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: 0.045;
    background-image: radial-gradient(rgba(0,0,0,0.45) 0.7px, transparent 0.7px);
    background-size: 4px 4px;
  }
  .swipe-pill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 9px 18px;
    border-radius: 999px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }
  .logo-chip-light {
    width: 66px;
    height: 66px;
    border-radius: 18px;
    background: #0D111A;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 10px;
    box-shadow: 0 12px 30px rgba(10, 14, 24, 0.14);
  }
  .logo-chip-dark {
    width: 66px;
    height: 66px;
    border-radius: 18px;
    background: rgba(255,255,255,0.08);
    border: 1px solid rgba(255,255,255,0.16);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 10px;
  }
  .logo-chip img, .logo-chip-light img, .logo-chip-dark img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    display: block;
  }
`;
}

function computeRotationSeed(issueNumber = '01', headline = '') {
  const num = parseInt(String(issueNumber || '0'), 10);
  const base = Number.isFinite(num) ? num : 0;
  let h = 2166136261;
  const str = String(headline || '');
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs((base + (h >>> 0)) % 997);
}

function resolveHeroSelection(
  brandMeta,
  brandProfile,
  slideIndex = 0,
  {
    dynamicHeroPaths = [],
    rotationSeed = 0,
    archetypeId = 'cinematic_action_poster',
    slideKind = 'cover',
    headline = '',
    subheadline = '',
    topicText = '',
    usedPaths = null,
    recentBackgroundPaths = null,
  } = {}
) {
  const validDynamic = Array.isArray(dynamicHeroPaths)
    ? dynamicHeroPaths.filter((p) => p && fs.existsSync(p))
    : [];
  const isInteriorProofBeat = slideIndex >= 1 && (slideKind === 'shift' || slideKind === 'contrast' || slideKind === 'edge');
  if (validDynamic.length > 0 && !isInteriorProofBeat) {
    const dIdx = Math.abs(Math.round(Number(slideIndex) || 0)) % validDynamic.length;
    return { publicUrl: `/dynamic/${dIdx}`, path: validDynamic[dIdx] };
  }

  const dna = loadBrandCreativeDna(brandMeta?.id);
  const picked = selectBestBackgroundForSlide({
    brandId: brandMeta?.id,
    brandMeta,
    brandDna: dna,
    brandProfile,
    archetypeId,
    slideIndex,
    slideKind,
    headline,
    subheadline,
    topicText,
    rotationSeed,
    usedPaths: usedPaths || new Set(),
    recentBackgroundPaths: recentBackgroundPaths || new Set(),
  });
  return { publicUrl: picked.publicUrl, path: picked.path };
}

function getHeroUrl(brandMeta, brandProfile, slideIndex = 0, opts = {}) {
  return resolveHeroSelection(brandMeta, brandProfile, slideIndex, opts).publicUrl;
}

const LEGACY_TEXT_LOGO_REMAP = {
  'contango_quant_logo.png': 'assets/images/contango_quant_logo_new.png',
  'contango_logo.png': 'assets/images/contango_quant_logo_new.png',
};

function getLogoUrl(brandMeta, brandProfile) {
  const rel = brandProfile?.assets?.logoAsset || brandMeta?.logoAsset || 'public/sentaient_logo_final.png';
  let cleanRel = String(rel).replace(/^public\//, '').replace(/^\/+/, '');
  const baseName = path.basename(cleanRel).toLowerCase();
  if (LEGACY_TEXT_LOGO_REMAP[baseName]) {
    cleanRel = LEGACY_TEXT_LOGO_REMAP[baseName];
  }
  return `/public/${cleanRel}`;
}

function getHeadlineFontSize(headline, basePx, compactPx, widePx = null) {
  const len = String(headline || '').length;
  if (len <= 20 && widePx) return widePx;
  if (len <= 26) return basePx;
  if (len <= 34) return Math.round((basePx + compactPx) / 2);
  return compactPx;
}

/**
 * Builds crisp HTML for any of the 6 radically distinct editorial cover archetypes.
 * Primary headline & visual centerpiece always stay squarely inside the IG 1:1 & 3:4 grid safe zones.
 */
function renderBrandHeroLockup({
  logoUrl,
  brandName,
  appDescriptor,
  accentColor,
  textColor = '#FFFFFF',
  chipBg = 'rgba(6,11,24,0.92)',
  chipBorder = null,
  logoSize = 114,
  nameSize = 58,
  compact = false,
}) {
  const safeBorder = chipBorder || `2.5px solid ${accentColor}`;
  const safeDesc = escapeHtml(String(appDescriptor || '').toUpperCase().slice(0, compact ? 36 : 44));
  const gap = compact ? 15 : 20;
  const descSize = compact ? 16 : 20;
  const radius = compact ? 20 : 26;
  return `
    <div style="display:flex;align-items:center;gap:${gap}px;min-width:0;">
      <div style="width:${logoSize}px;height:${logoSize}px;border-radius:${radius}px;background:${chipBg};border:${safeBorder};display:flex;align-items:center;justify-content:center;padding:${compact ? 6 : 8}px;flex-shrink:0;box-shadow:0 18px 38px rgba(0,0,0,0.38);">
        <img src="${logoUrl}" style="max-width:100%;max-height:100%;object-fit:contain;display:block;" alt="" />
      </div>
      <div style="display:flex;flex-direction:column;gap:${compact ? 4 : 6}px;min-width:0;">
        <div class="grotesk" style="font-size:${nameSize}px;line-height:0.94;font-weight:700;letter-spacing:-0.03em;color:${textColor};text-shadow:0 4px 18px rgba(0,0,0,0.36);">${brandName}</div>
        ${safeDesc ? `<div class="mono" style="font-size:${descSize}px;line-height:1.18;font-weight:700;letter-spacing:0.08em;color:${accentColor};">${safeDesc}</div>` : ''}
      </div>
    </div>`;
}

function renderBillboardFooter({ shortDomain, ctaVerb, domainColor, accentColor, ctaTextColor = null, borderColor = 'rgba(255,255,255,0.28)', ctaBg = null, compact = false }) {
  const btnBg = ctaBg || accentColor;
  const safeCtaText = ctaTextColor || pickAccessibleTextColor(btnBg);
  const isLightDomain = domainColor && /^#f|^#e|#fff/i.test(String(domainColor).trim());
  const domainShadow = isLightDomain ? 'text-shadow:0 2px 12px rgba(0,0,0,0.55);' : '';
  const domSize = compact ? 23 : 28;
  const pillSize = compact ? 17 : 20;
  const pillPad = compact ? '13px 24px' : '16px 32px';
  const topPad = compact ? 14 : 18;
  return `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:${compact ? 14 : 18}px;border-top:2px solid ${borderColor};padding-top:${topPad}px;">
      <div class="mono" style="font-size:${domSize}px;font-weight:700;letter-spacing:-0.01em;color:${domainColor};${domainShadow}">${shortDomain}</div>
      <div class="mono" style="font-size:${pillSize}px;font-weight:800;letter-spacing:0.12em;color:${safeCtaText};background:${btnBg};padding:${pillPad};border-radius:999px;flex-shrink:0;box-shadow:0 14px 32px rgba(0,0,0,0.34);">
        ${ctaVerb}
      </div>
    </div>`;
}

function renderTopStatChip({ label, value, accentColor, chipBg = 'rgba(4,9,20,0.88)' }) {
  return `
    <div style="padding:12px 20px;border-radius:14px;background:${chipBg};border:2px solid ${accentColor}AA;text-align:right;flex-shrink:0;">
      <div class="mono" style="font-size:14px;line-height:1.1;letter-spacing:0.14em;color:${accentColor};font-weight:700;">${escapeHtml(label)}</div>
      <div class="grotesk" style="font-size:26px;line-height:1.15;font-weight:700;color:#FFFFFF;margin-top:2px;">${escapeHtml(value)}</div>
    </div>`;
}

function renderFeatureBenefitsBlock({
  benefits = [],
  accentColor = '#38BDF8',
  variant = 'glass', // 'glass' | 'light' | 'color'
  textColor = '#F8FAFC',
  isVerticalReel = false,
  compact = false,
}) {
  const items = (Array.isArray(benefits) ? benefits : []).filter(Boolean).slice(0, compact ? 2 : 3);
  if (items.length === 0) return '';
  const fSize = compact ? (isVerticalReel ? 25 : 23) : (isVerticalReel ? 26 : 24);
  const pad = compact ? '13px 20px' : '14px 20px';
  const gap = compact ? '10px' : '12px';

  const rowsHtml = items
    .map((line) => {
      const boxStyle =
        variant === 'light'
          ? `background:#FFFFFF;border:1.5px solid rgba(11,14,20,0.14);border-left:5px solid ${accentColor};color:#0B0E14;`
          : variant === 'color'
          ? `background:rgba(255,255,255,0.16);border:1.5px solid rgba(255,255,255,0.32);border-left:5px solid ${accentColor};color:${textColor};`
          : `background:rgba(4,9,20,0.92);border:1.5px solid rgba(255,255,255,0.28);border-left:5px solid ${accentColor};color:#FFFFFF;`;
      const checkBg = variant === 'light' ? `${accentColor}1E` : `${accentColor}30`;
      const checkFg = variant === 'light' ? accentColor : '#FFFFFF';
      return `
        <div style="${boxStyle}border-radius:16px;padding:${pad};display:flex;align-items:center;gap:14px;box-shadow:0 10px 24px rgba(0,0,0,0.18);">
          <span style="width:28px;height:28px;border-radius:999px;background:${checkBg};border:1.5px solid ${accentColor};color:${checkFg};display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:800;flex-shrink:0;">✓</span>
          <span style="font-size:${fSize}px;line-height:1.22;font-weight:600;letter-spacing:-0.01em;">${escapeHtml(line)}</span>
        </div>`;
    })
    .join('');

  return `<div style="display:flex;flex-direction:column;gap:${gap};">${rowsHtml}</div>`;
}

export function buildEditorialCoverHtml({
  width = 1080,
  height = 1350,
  archetypeId = 'editorial_ivory_magazine',
  creative,
  brandMeta,
  brandProfile = null,
  isCarouselCover = false,
  totalSlides = 5,
  issueNumber = '01',
  dynamicHeroPaths = [],
  usedPaths = null,
  recentBackgroundPaths = null,
  onSelectHero = null,
  platformProfile = 'universal_reel',
}) {
  const palette = getBrandPalette(brandMeta?.id, brandMeta?.accentHex);
  const dna = loadBrandCreativeDna(brandMeta?.id);
  const headline = String(creative?.coverHeadline || dna?.plainEnglishHooks?.[0] || brandMeta?.name || 'Built for Real Results');
  const rotationSeed = computeRotationSeed(issueNumber, headline);
  const heroCtx = {
    dynamicHeroPaths,
    rotationSeed,
    archetypeId,
    slideKind: 'cover',
    headline,
    subheadline: creative?.subheadline || '',
    topicText: creative?.eyebrow || creative?.topic || '',
    usedPaths,
    recentBackgroundPaths,
  };
  const heroSelection = resolveHeroSelection(brandMeta, brandProfile, 0, heroCtx);
  const heroUrl = heroSelection.publicUrl;
  if (typeof onSelectHero === 'function' && heroSelection.path) {
    onSelectHero(heroSelection.path);
  }
  const logoUrl = getLogoUrl(brandMeta, brandProfile);
  const eyebrow = escapeHtml(creative?.eyebrow || 'SENTAIENT EDITION');
  const accentPhrase = String(creative?.accentPhrase || '');
  const subline = escapeHtml(creative?.subheadline || dna?.featureBenefits?.[0] || brandMeta?.tagline || '');
  const brandName = escapeHtml(brandMeta?.name || dna?.name || 'SentAIent');
  const appDescriptor = String(creative?.appDescriptor || dna?.appDescriptor || brandMeta?.category || 'AI Web App');
  const featureBenefits =
    Array.isArray(creative?.featureBenefits) && creative.featureBenefits.length >= 2
      ? creative.featureBenefits
      : Array.isArray(dna?.featureBenefits)
      ? dna.featureBenefits
      : [];
  const shortDomain = escapeHtml(creative?.shortDomain || 'sentaient.com');
  const ctaVerb = escapeHtml(dna?.ctaVerbs?.[0] || creative?.closingCta || 'EXPLORE LIVE');
  const heroStat = creative?.heroStat || { value: '24/7 LIVE', label: 'READY NOW' };
  const contrastPair = creative?.slides?.[1] || {};
  const oldWayText = escapeHtml(contrastPair.oldWay || 'Slow manual workarounds and fragmented tools holding back momentum.');
  const newWayText = escapeHtml(contrastPair.newWay || featureBenefits[0] || subline);
  const isVerticalReel = height / width >= 1.5;
  const sz = isVerticalReel ? getVerticalSafeZone(platformProfile) : PLATFORM_SAFE_ZONES.feed_4x5;
  const padLeft = sz.left;
  const padRight = sz.right;
  const padX = isVerticalReel ? sz.left : 66;
  const safeTop = sz.top;
  const safeBottom = sz.bottom;
  const coverPad = `${safeTop}px ${padRight}px ${safeBottom}px ${padLeft}px`;
  const isLightCoverBg =
    archetypeId === 'editorial_ivory_magazine' ||
    archetypeId === 'split_editorial_diptych' ||
    archetypeId === 'bold_manifesto_quote' ||
    archetypeId === 'comparison_vs_card';

  let bodyHtml = '';

  if (archetypeId === 'cinematic_action_poster') {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 74 : 92, isVerticalReel ? 56 : 66, isVerticalReel ? 82 : 102);
    const primaryMetric = Array.isArray(dna?.hudMetrics) && dna.hudMetrics[0]
      ? dna.hudMetrics[0]
      : { label: heroStat.label || 'LIVE NOW', value: heroStat.value || '24/7' };
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#030712;color:#FFFFFF;overflow:hidden;">
        <img src="${heroUrl}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 30%;filter:contrast(1.08) saturate(1.16);" alt="" />
        <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(2,6,18,0.78) 0%, rgba(2,6,18,0.16) 28%, rgba(2,6,18,0.12) 48%, rgba(2,6,18,0.88) 70%, rgba(2,6,18,0.97) 100%);"></div>
        <div style="position:relative;width:100%;height:100%;padding:${coverPad};display:flex;flex-direction:column;justify-content:space-between;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;">
            ${renderBrandHeroLockup({
              logoUrl,
              brandName,
              appDescriptor,
              accentColor: palette.darkAccent,
              logoSize: isVerticalReel ? 82 : 100,
              nameSize: isVerticalReel ? 44 : 52,
              compact: isVerticalReel,
            })}
            ${isCarouselCover
              ? `<div class="swipe-pill" style="background:#FFFFFF;color:#060B16;flex-shrink:0;">01/0${totalSlides} →</div>`
              : renderTopStatChip({ label: primaryMetric.label, value: primaryMetric.value, accentColor: palette.darkAccent })}
          </div>
          <div style="display:flex;flex-direction:column;gap:${isVerticalReel ? 16 : 18}px;">
            <div class="grotesk" style="font-size:${hSize}px;line-height:0.94;font-weight:700;letter-spacing:-0.04em;color:#FFFFFF;text-shadow:0 16px 46px rgba(0,0,0,0.82);">
              ${renderAccentedHeadline(headline, accentPhrase, 'italic', palette.darkAccent)}
            </div>
            <p style="font-size:${isVerticalReel ? 26 : 28}px;line-height:1.34;color:#F1F5F9;font-weight:500;max-width:96%;text-shadow:0 4px 16px rgba(0,0,0,0.8);">
              ${subline}
            </p>
            <div style="display:flex;align-items:center;justify-content:space-between;border-top:1.5px solid rgba(255,255,255,0.34);padding-top:${isVerticalReel ? 14 : 18}px;">
              <span class="mono" style="font-size:${isVerticalReel ? 21 : 24}px;font-weight:700;color:#FFFFFF;text-shadow:0 2px 10px rgba(0,0,0,0.6);">${shortDomain}</span>
              <span class="mono" style="font-size:${isVerticalReel ? 17 : 19}px;font-weight:800;letter-spacing:0.14em;color:${palette.darkAccent};">${ctaVerb} →</span>
            </div>
          </div>
        </div>
      </div>`;
  } else if (archetypeId === 'game_hud_keyart') {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 68 : 86, isVerticalReel ? 52 : 62, isVerticalReel ? 76 : 94);
    const metrics = Array.isArray(dna?.hudMetrics) && dna.hudMetrics.length >= 1
      ? dna.hudMetrics.slice(0, 1)
      : [{ label: heroStat.label || 'LIVE NOW', value: heroStat.value || '24/7' }];
    const metricsHtml = metrics
      .map((m) => renderTopStatChip({ label: m.label, value: m.value, accentColor: palette.darkAccent, chipBg: 'rgba(3,8,18,0.86)' }))
      .join('');
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#020611;color:#FFFFFF;overflow:hidden;">
        <img src="${heroUrl}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 28%;filter:contrast(1.1) saturate(1.12);" alt="" />
        <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(2,6,18,0.78) 0%, rgba(2,6,18,0.16) 28%, rgba(2,6,18,0.12) 48%, rgba(2,6,18,0.88) 70%, rgba(2,6,18,0.97) 100%);"></div>
        <div style="position:absolute;top:${safeTop - 14}px;left:${padLeft - 14}px;width:40px;height:40px;border-top:3px solid ${palette.darkAccent};border-left:3px solid ${palette.darkAccent};opacity:0.9;"></div>
        <div style="position:absolute;top:${safeTop - 14}px;right:${padRight - 14}px;width:40px;height:40px;border-top:3px solid ${palette.darkAccent};border-right:3px solid ${palette.darkAccent};opacity:0.9;"></div>
        <div style="position:absolute;bottom:${safeBottom - 14}px;left:${padLeft - 14}px;width:40px;height:40px;border-bottom:3px solid ${palette.darkAccent};border-left:3px solid ${palette.darkAccent};opacity:0.9;"></div>
        <div style="position:absolute;bottom:${safeBottom - 14}px;right:${padRight - 14}px;width:40px;height:40px;border-bottom:3px solid ${palette.darkAccent};border-right:3px solid ${palette.darkAccent};opacity:0.9;"></div>
        <div style="position:relative;width:100%;height:100%;padding:${coverPad};display:flex;flex-direction:column;justify-content:space-between;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;">
            ${renderBrandHeroLockup({
              logoUrl,
              brandName,
              appDescriptor,
              accentColor: palette.darkAccent,
              logoSize: isVerticalReel ? 82 : 100,
              nameSize: isVerticalReel ? 44 : 52,
              compact: isVerticalReel,
            })}
            <div style="display:flex;gap:10px;flex-shrink:0;">
              ${isCarouselCover
                ? `<div class="swipe-pill" style="background:${palette.darkAccent};color:#030812;font-size:16px;">01/0${totalSlides} →</div>`
                : metricsHtml}
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:${isVerticalReel ? 15 : 18}px;">
            <div style="display:flex;align-items:center;gap:14px;">
              <div style="width:56px;height:4px;background:${palette.darkAccent};border-radius:99px;"></div>
              <span class="mono" style="font-size:${isVerticalReel ? 14 : 16}px;font-weight:700;letter-spacing:0.18em;color:${palette.darkAccent};">${eyebrow}</span>
            </div>
            <div class="grotesk" style="font-size:${hSize}px;line-height:0.94;font-weight:700;letter-spacing:-0.03em;text-transform:uppercase;color:#FFFFFF;text-shadow:0 12px 42px rgba(0,0,0,0.85);">
              ${renderAccentedHeadline(headline, accentPhrase, 'underline', palette.darkAccent)}
            </div>
            <p style="font-size:${isVerticalReel ? 25 : 27}px;line-height:1.34;color:#E2E8F0;font-weight:500;max-width:96%;text-shadow:0 4px 16px rgba(0,0,0,0.85);">
              ${subline}
            </p>
            ${renderBillboardFooter({ shortDomain, ctaVerb, domainColor: '#FFFFFF', accentColor: palette.darkAccent, compact: isVerticalReel })}
          </div>
        </div>
      </div>`;
  } else if (archetypeId === 'editorial_magazine_cover') {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 64 : 78, isVerticalReel ? 50 : 58, isVerticalReel ? 72 : 86);
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#050811;color:#FFFFFF;overflow:hidden;">
        <img src="${heroUrl}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 32%;filter:contrast(1.06) saturate(1.14);" alt="" />
        <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(4,7,15,0.82) 0%, rgba(4,7,15,0.14) 30%, rgba(4,7,15,0.12) 48%, rgba(4,7,15,0.88) 70%, rgba(4,7,15,0.97) 100%);"></div>
        <div style="position:relative;width:100%;height:100%;padding:${coverPad};display:flex;flex-direction:column;justify-content:space-between;">
          <div style="display:flex;flex-direction:column;gap:${isVerticalReel ? 12 : 14}px;">
            <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1.5px solid rgba(255,255,255,0.5);padding-bottom:10px;">
              <span class="mono" style="font-size:${isVerticalReel ? 15 : 17}px;font-weight:700;letter-spacing:0.14em;color:${palette.darkAccent};">${escapeHtml(appDescriptor.toUpperCase())}</span>
              <span class="mono" style="font-size:14px;font-weight:700;letter-spacing:0.14em;color:#FFFFFF;">ISSUE № ${issueNumber}</span>
            </div>
            <div style="display:flex;align-items:center;justify-content:${isVerticalReel ? 'flex-start' : 'center'};gap:${isVerticalReel ? 16 : 22}px;">
              <div style="width:${isVerticalReel ? 82 : 104}px;height:${isVerticalReel ? 82 : 104}px;border-radius:${isVerticalReel ? 20 : 24}px;background:rgba(4,9,20,0.9);border:2px solid ${palette.darkAccent};display:flex;align-items:center;justify-content:center;padding:8px;flex-shrink:0;">
                <img src="${logoUrl}" style="max-width:100%;max-height:100%;object-fit:contain;" alt="" />
              </div>
              <div class="serif" style="font-size:${isVerticalReel ? 86 : 128}px;line-height:0.86;font-weight:400;letter-spacing:-0.025em;color:#FFFFFF;text-shadow:0 12px 38px rgba(0,0,0,0.55);">
                ${brandName}
              </div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:${isVerticalReel ? 14 : 16}px;border-left:6px solid ${palette.darkAccent};padding-left:${isVerticalReel ? 22 : 26}px;">
            <div class="grotesk" style="font-size:${hSize}px;line-height:0.96;font-weight:700;letter-spacing:-0.035em;color:#FFFFFF;text-shadow:0 12px 34px rgba(0,0,0,0.8);">
              ${renderAccentedHeadline(headline, accentPhrase, 'italic', palette.darkAccent)}
            </div>
            <p style="font-size:${isVerticalReel ? 25 : 26}px;line-height:1.34;color:#F1F5F9;font-weight:500;max-width:96%;text-shadow:0 4px 16px rgba(0,0,0,0.82);">${subline}</p>
            <div style="display:flex;align-items:center;justify-content:space-between;padding-top:6px;">
              <span class="mono" style="font-size:${isVerticalReel ? 21 : 24}px;font-weight:700;color:${palette.darkAccent};">${shortDomain}</span>
              ${isCarouselCover
                ? `<span class="swipe-pill" style="background:#FFFFFF;color:#050811;font-size:15px;">SWIPE 01/0${totalSlides} →</span>`
                : `<span class="mono" style="font-size:${isVerticalReel ? 16 : 18}px;font-weight:800;letter-spacing:0.12em;color:#FFFFFF;">${ctaVerb} →</span>`}
            </div>
          </div>
        </div>
      </div>`;
  } else if (archetypeId === 'swiss_color_flood') {
    const fg = palette.floodInk;
    const isDarkFg = fg.toLowerCase().startsWith('#0');
    const ruleColor = isDarkFg ? 'rgba(10,13,20,0.2)' : 'rgba(255,255,255,0.26)';
    const accentLine = isDarkFg ? '#0A0D14' : palette.floodAccent;
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 74 : 96, isVerticalReel ? 56 : 68, isVerticalReel ? 82 : 106);
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:${palette.floodBg};color:${fg};padding:${coverPad};display:flex;flex-direction:column;justify-content:space-between;">
        <div style="position:absolute;inset:0;background-image:linear-gradient(to right, ${ruleColor} 1px, transparent 1px),linear-gradient(to bottom, ${ruleColor} 1px, transparent 1px);background-size:${width / 4}px ${height / 5}px;opacity:0.42;pointer-events:none;"></div>
        <div style="position:relative;display:flex;align-items:center;justify-content:space-between;border-bottom:2.5px solid ${fg};padding-bottom:${isVerticalReel ? 14 : 20}px;gap:14px;">
          ${renderBrandHeroLockup({
            logoUrl,
            brandName,
            appDescriptor,
            accentColor: accentLine,
            textColor: fg,
            chipBg: '#0B0E14',
            chipBorder: `2px solid ${isDarkFg ? 'rgba(11,14,20,0.45)' : 'rgba(255,255,255,0.5)'}`,
            logoSize: isVerticalReel ? 80 : 96,
            nameSize: isVerticalReel ? 42 : 50,
            compact: isVerticalReel,
          })}
          <span class="mono" style="font-size:${isVerticalReel ? 14 : 16}px;font-weight:700;letter-spacing:0.14em;color:${fg};flex-shrink:0;">${isCarouselCover ? `01/0${totalSlides} →` : `№ ${issueNumber}`}</span>
        </div>
        <div style="position:relative;display:flex;flex-direction:column;gap:${isVerticalReel ? 20 : 28}px;margin:auto 0;">
          <div class="mono" style="font-size:${isVerticalReel ? 16 : 18}px;font-weight:700;letter-spacing:0.2em;color:${accentLine};">${eyebrow}</div>
          <div class="grotesk" style="font-size:${hSize}px;line-height:0.95;font-weight:700;letter-spacing:-0.042em;">
            ${renderAccentedHeadline(headline, accentPhrase, 'underline', accentLine)}
          </div>
          <div style="width:${isVerticalReel ? 96 : 120}px;height:6px;background:${accentLine};"></div>
          <p style="font-size:${isVerticalReel ? 26 : 30}px;line-height:1.36;font-weight:500;max-width:96%;opacity:0.95;">${subline}</p>
        </div>
        ${renderBillboardFooter({
          shortDomain,
          ctaVerb,
          domainColor: fg,
          accentColor: isDarkFg ? '#0B0E14' : '#FFFFFF',
          ctaTextColor: isDarkFg ? '#FFFFFF' : '#0B0E14',
          borderColor: fg,
          compact: isVerticalReel,
        })}
      </div>`;
  } else if (archetypeId === 'sculptural_data_poster') {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 50 : 62, isVerticalReel ? 40 : 48, isVerticalReel ? 56 : 70);
    const metricVal = escapeHtml(heroStat.value || '24/7');
    const metricLen = String(heroStat.value || '24/7').length;
    const statPx = metricLen <= 5 ? (isVerticalReel ? 146 : 182) : metricLen <= 8 ? (isVerticalReel ? 116 : 140) : (isVerticalReel ? 90 : 104);
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#050A14;color:#F8FAFC;overflow:hidden;">
        <img src="${heroUrl}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;filter:saturate(0.95) brightness(0.45);" alt="" />
        <div style="position:absolute;inset:0;background:radial-gradient(ellipse 85% 65% at 50% 44%, ${palette.darkAccent}28 0%, rgba(4,9,20,0.88) 72%, rgba(4,9,20,0.97) 100%);"></div>
        <div style="position:absolute;top:18%;right:-60px;opacity:0.35;pointer-events:none;">
          ${buildProceduralBrandArtSvg(brandMeta?.id, palette.darkAccent)}
        </div>
        <div style="position:relative;width:100%;height:100%;padding:${coverPad};display:flex;flex-direction:column;justify-content:space-between;">
          <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1.5px solid rgba(255,255,255,0.22);padding-bottom:${isVerticalReel ? 14 : 20}px;gap:14px;">
            ${renderBrandHeroLockup({
              logoUrl,
              brandName,
              appDescriptor,
              accentColor: palette.darkAccent,
              logoSize: isVerticalReel ? 82 : 114,
              nameSize: isVerticalReel ? 44 : 58,
              compact: isVerticalReel,
            })}
            <span class="mono" style="font-size:${isVerticalReel ? 14 : 15}px;font-weight:700;letter-spacing:0.16em;color:${palette.darkAccent};">${isCarouselCover ? `01/0${totalSlides} →` : eyebrow}</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:${isVerticalReel ? 16 : 22}px;margin:auto 0;">
            <div class="mono" style="font-size:${isVerticalReel ? 17 : 20}px;font-weight:700;letter-spacing:0.22em;color:${palette.darkAccent};">${escapeHtml(heroStat.label || 'LIVE METRIC')}</div>
            <div class="grotesk" style="font-size:${statPx}px;line-height:0.86;font-weight:700;letter-spacing:-0.05em;color:#FFFFFF;text-shadow:0 18px 60px ${palette.darkAccent}44;">
              ${metricVal}
            </div>
            <div style="width:${isVerticalReel ? 88 : 110}px;height:5px;background:${palette.darkAccent};border-radius:99px;"></div>
            <div class="grotesk" style="font-size:${hSize}px;line-height:1.02;font-weight:700;letter-spacing:-0.03em;color:#F8FAFC;max-width:98%;">
              ${escapeHtml(headline)}
            </div>
            <p style="font-size:${isVerticalReel ? 24 : 26}px;line-height:1.36;color:#CBD5E1;max-width:96%;">${subline}</p>
            ${featureBenefits[0] ? `<div style="display:flex;align-items:center;gap:12px;border-left:4px solid ${palette.darkAccent};padding:6px 0 6px 16px;font-size:${isVerticalReel ? 21 : 22}px;line-height:1.25;font-weight:600;color:#F8FAFC;max-width:96%;">${escapeHtml(featureBenefits[0])}</div>` : ''}
          </div>
          ${renderBillboardFooter({ shortDomain, ctaVerb, domainColor: '#FFFFFF', accentColor: palette.darkAccent, compact: isVerticalReel })}
        </div>
      </div>`;
  } else if (archetypeId === 'split_editorial_diptych') {
    const imgH = isVerticalReel ? Math.round(height * 0.43) : Math.round(height * 0.52);
    const panelH = height - imgH;
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 56 : 70, isVerticalReel ? 44 : 54, isVerticalReel ? 62 : 78);
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#FAF8F3;color:#0E121B;display:flex;flex-direction:column;">
        <div style="position:relative;width:100%;height:${imgH}px;overflow:hidden;">
          <img src="${heroUrl}" style="width:100%;height:100%;object-fit:cover;filter:saturate(1.14) contrast(1.05);" alt="" />
          <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(8,10,16,0.42) 0%, transparent 48%, rgba(8,10,16,0.28) 100%);"></div>
          <div style="position:absolute;top:${isVerticalReel ? safeTop : 42}px;left:${padLeft}px;right:${padRight}px;display:flex;justify-content:space-between;align-items:center;">
            <span class="swipe-pill" style="background:rgba(10,14,22,0.86);color:#FFFFFF;border:1px solid rgba(255,255,255,0.28);font-size:14px;">${escapeHtml(appDescriptor.toUpperCase())}</span>
            ${isCarouselCover ? `<span class="swipe-pill" style="background:#FFFFFF;color:#0E121B;">01/0${totalSlides} →</span>` : ''}
          </div>
          <div style="position:absolute;bottom:0;left:0;right:0;height:10px;background:${palette.floodBg};"></div>
        </div>
        <div style="position:relative;height:${panelH}px;padding:${isVerticalReel ? 24 : 30}px ${padRight}px ${safeBottom}px ${padLeft}px;display:flex;flex-direction:column;justify-content:space-between;">
          ${renderBrandHeroLockup({
            logoUrl,
            brandName,
            appDescriptor,
            accentColor: palette.paperAccent,
            textColor: '#0B0E14',
            chipBg: '#0B0E14',
            chipBorder: '2px solid #0B0E14',
            logoSize: isVerticalReel ? 74 : 88,
            nameSize: isVerticalReel ? 40 : 46,
            compact: isVerticalReel,
          })}
          <div style="display:flex;flex-direction:column;gap:${isVerticalReel ? 12 : 16}px;">
            <div class="grotesk" style="font-size:${hSize}px;line-height:0.97;font-weight:700;letter-spacing:-0.035em;color:#0B0E14;">
              ${renderAccentedHeadline(headline, accentPhrase, 'italic', palette.paperAccent)}
            </div>
            <p style="font-size:${isVerticalReel ? 24 : 25}px;line-height:1.34;color:#334155;font-weight:500;max-width:98%;">${subline}</p>
          </div>
          ${renderBillboardFooter({
            shortDomain,
            ctaVerb,
            domainColor: '#0B0E14',
            accentColor: palette.paperAccent,
            ctaTextColor: '#FFFFFF',
            borderColor: '#D5CEC0',
            compact: isVerticalReel,
          })}
        </div>
      </div>`;
  } else if (archetypeId === 'monolith_hardware_frame') {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 52 : 66, isVerticalReel ? 42 : 50, isVerticalReel ? 58 : 74);
    const frameH = isVerticalReel ? 370 : 460;
    const pills = featureBenefits.slice(0, 2).map((b) =>
      `<span style="padding:${isVerticalReel ? '8px 14px' : '10px 18px'};border-radius:999px;background:rgba(255,255,255,0.08);border:1px solid ${palette.darkAccent}66;color:#E2E8F0;font-size:${isVerticalReel ? 15 : 18}px;font-weight:600;">${escapeHtml(b)}</span>`
    ).join('');
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#090F1D;color:#F8FAFC;padding:${coverPad};display:flex;flex-direction:column;justify-content:space-between;">
        <div style="position:absolute;top:0;left:0;right:0;height:620px;background:radial-gradient(ellipse 80% 70% at 50% -10%, ${palette.darkAccent}32 0%, transparent 72%);pointer-events:none;"></div>
        <div style="position:relative;display:flex;align-items:center;justify-content:space-between;gap:14px;">
          ${renderBrandHeroLockup({
            logoUrl,
            brandName,
            appDescriptor,
            accentColor: palette.darkAccent,
            logoSize: isVerticalReel ? 80 : 96,
            nameSize: isVerticalReel ? 42 : 50,
            compact: isVerticalReel,
          })}
          <span class="mono" style="font-size:${isVerticalReel ? 13 : 15}px;font-weight:700;letter-spacing:0.16em;color:${palette.darkAccent};">${isCarouselCover ? `01/0${totalSlides} →` : 'LIVE APP'}</span>
        </div>
        <div style="position:relative;display:flex;flex-direction:column;gap:${isVerticalReel ? 16 : 20}px;">
          <div class="grotesk" style="font-size:${hSize}px;line-height:0.98;font-weight:700;letter-spacing:-0.03em;">
            ${renderAccentedHeadline(headline, accentPhrase, 'underline', palette.darkAccent)}
          </div>
          <div style="padding:10px;border-radius:26px;background:rgba(255,255,255,0.07);border:1.5px solid rgba(255,255,255,0.18);box-shadow:0 32px 72px rgba(0,0,0,0.5);">
            <div style="display:flex;align-items:center;gap:8px;padding:6px 14px 10px;">
              <span style="width:10px;height:10px;border-radius:99px;background:#EF4444;"></span>
              <span style="width:10px;height:10px;border-radius:99px;background:#F59E0B;"></span>
              <span style="width:10px;height:10px;border-radius:99px;background:#10B981;"></span>
              <span class="mono" style="margin-left:10px;font-size:13px;color:#94A3B8;">${shortDomain}</span>
            </div>
            <div style="width:100%;height:${frameH}px;border-radius:18px;overflow:hidden;background:#05070E;">
              <img src="${heroUrl}" style="width:100%;height:100%;object-fit:cover;object-position:center 16%;transform:scale(1.14);transform-origin:center 16%;" alt="" />
            </div>
          </div>
          ${pills ? `<div style="display:flex;flex-wrap:wrap;gap:8px;">${pills}</div>` : ''}
        </div>
        ${renderBillboardFooter({ shortDomain, ctaVerb, domainColor: '#FFFFFF', accentColor: palette.darkAccent, compact: isVerticalReel })}
      </div>`;
  } else if (archetypeId === 'bold_manifesto_quote') {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 64 : 86, isVerticalReel ? 50 : 62, isVerticalReel ? 72 : 94);
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#EFECE4;color:#111318;padding:${coverPad};display:flex;flex-direction:column;justify-content:space-between;">
        <div class="grain"></div>
        <div style="position:absolute;top:0;left:0;right:0;height:16px;background:${palette.floodBg};"></div>
        <div style="position:relative;display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #111318;padding-bottom:${isVerticalReel ? 14 : 20}px;gap:14px;">
          ${renderBrandHeroLockup({
            logoUrl,
            brandName,
            appDescriptor,
            accentColor: palette.paperAccent,
            textColor: '#111318',
            chipBg: '#0B0E14',
            chipBorder: '2px solid #111318',
            logoSize: isVerticalReel ? 80 : 96,
            nameSize: isVerticalReel ? 42 : 50,
            compact: isVerticalReel,
          })}
          <span class="mono" style="font-size:${isVerticalReel ? 13 : 15}px;font-weight:700;letter-spacing:0.16em;color:#334155;">${isCarouselCover ? `01/0${totalSlides} →` : `ISSUE ${issueNumber}`}</span>
        </div>
        <div style="position:relative;margin:auto 0;display:flex;flex-direction:column;gap:${isVerticalReel ? 16 : 22}px;padding:8px 0;">
          <div class="serif" style="font-size:${isVerticalReel ? 136 : 210}px;line-height:0.6;color:${palette.paperAccent};opacity:0.9;margin-left:-8px;">“</div>
          <div class="grotesk" style="font-size:${hSize}px;line-height:0.96;font-weight:700;letter-spacing:-0.038em;color:#111318;">
            ${renderAccentedHeadline(headline, accentPhrase, 'highlight', palette.paperAccent, `${palette.paperAccent}26`)}
          </div>
          <div style="width:${isVerticalReel ? 90 : 110}px;height:5px;background:#111318;margin-top:4px;"></div>
          <p class="serif" style="font-size:${isVerticalReel ? 29 : 36}px;line-height:1.26;font-style:italic;color:#1E293B;max-width:96%;">${subline}</p>
        </div>
        ${renderBillboardFooter({
          shortDomain,
          ctaVerb,
          domainColor: '#111318',
          accentColor: palette.paperAccent,
          ctaTextColor: '#FFFFFF',
          borderColor: '#111318',
          compact: isVerticalReel,
        })}
      </div>`;
  } else if (archetypeId === 'comparison_vs_card') {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 50 : 62, isVerticalReel ? 40 : 48, isVerticalReel ? 56 : 70);
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#F4F1EA;color:#0B0E14;padding:${coverPad};display:flex;flex-direction:column;justify-content:space-between;">
        <div class="grain"></div>
        <div style="position:relative;display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #0B0E14;padding-bottom:${isVerticalReel ? 14 : 18}px;gap:14px;">
          ${renderBrandHeroLockup({
            logoUrl,
            brandName,
            appDescriptor,
            accentColor: palette.paperAccent,
            textColor: '#0B0E14',
            chipBg: '#0B0E14',
            chipBorder: '2px solid #0B0E14',
            logoSize: isVerticalReel ? 76 : 92,
            nameSize: isVerticalReel ? 40 : 48,
            compact: isVerticalReel,
          })}
          <span class="mono" style="font-size:${isVerticalReel ? 13 : 15}px;font-weight:800;letter-spacing:0.14em;color:${palette.paperAccent};">VS COMPARISON</span>
        </div>
        <div style="position:relative;display:flex;flex-direction:column;gap:${isVerticalReel ? 16 : 22}px;margin:auto 0;">
          <div class="grotesk" style="font-size:${hSize}px;line-height:0.98;font-weight:700;letter-spacing:-0.032em;color:#0B0E14;">
            ${escapeHtml(headline)}
          </div>
          <div style="display:flex;flex-direction:column;gap:${isVerticalReel ? 14 : 18}px;">
            <div style="border-radius:22px;background:#EAE5DA;border:2px solid #C8BFB0;border-left:10px solid #DC2626;padding:${isVerticalReel ? '26px 28px' : '34px 32px'};display:flex;flex-direction:column;gap:${isVerticalReel ? 12 : 18}px;">
              <div style="display:inline-flex;align-self:flex-start;align-items:center;gap:10px;background:#DC2626;color:#FFFFFF;padding:${isVerticalReel ? '9px 20px' : '12px 24px'};border-radius:12px;font-family:'JetBrains Mono',monospace;font-size:${isVerticalReel ? 24 : 28}px;font-weight:800;letter-spacing:0.06em;box-shadow:0 8px 20px rgba(220,38,38,0.28);">✕  THE OLD WAY</div>
              <div class="grotesk" style="font-size:${isVerticalReel ? 30 : 36}px;line-height:1.2;font-weight:600;color:#111827;">${oldWayText}</div>
            </div>
            <div style="display:flex;align-items:center;justify-content:center;margin:${isVerticalReel ? '-22px 0' : '-28px 0'};z-index:2;">
              <span class="mono" style="background:#0B0E14;color:#FFFFFF;font-size:${isVerticalReel ? 18 : 22}px;font-weight:800;padding:${isVerticalReel ? '8px 22px' : '12px 28px'};border-radius:999px;border:5px solid #F4F1EA;letter-spacing:0.16em;">VS</span>
            </div>
            <div style="border-radius:22px;background:${palette.floodBg};color:${palette.floodInk};padding:${isVerticalReel ? '26px 28px' : '38px 32px'};display:flex;flex-direction:column;gap:${isVerticalReel ? 12 : 18}px;box-shadow:0 26px 54px ${palette.floodBg}44;">
              <div style="display:inline-flex;align-self:flex-start;align-items:center;gap:10px;background:#FFFFFF;color:${palette.floodBg};padding:${isVerticalReel ? '9px 20px' : '12px 24px'};border-radius:12px;font-family:'JetBrains Mono',monospace;font-size:${isVerticalReel ? 24 : 30}px;font-weight:800;letter-spacing:0.06em;box-shadow:0 8px 20px rgba(0,0,0,0.22);">✓  WITH ${brandName.toUpperCase()}</div>
              <div class="grotesk" style="font-size:${isVerticalReel ? 32 : 39}px;line-height:1.18;font-weight:700;">${newWayText}</div>
            </div>
          </div>
        </div>
        ${renderBillboardFooter({
          shortDomain,
          ctaVerb,
          domainColor: '#0B0E14',
          accentColor: palette.paperAccent,
          ctaTextColor: '#FFFFFF',
          borderColor: '#0B0E14',
          compact: isVerticalReel,
        })}
      </div>`;
  } else if (archetypeId === 'bento_feature_grid') {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 44 : 56, isVerticalReel ? 36 : 44, isVerticalReel ? 50 : 62);
    const topRowH = isVerticalReel ? 390 : 490;
    const midRowH = isVerticalReel ? 235 : 290;
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#0C111C;color:#F8FAFC;padding:${coverPad};display:flex;flex-direction:column;justify-content:space-between;gap:${isVerticalReel ? 14 : 18}px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;">
          ${renderBrandHeroLockup({
            logoUrl,
            brandName,
            appDescriptor,
            accentColor: palette.darkAccent,
            logoSize: isVerticalReel ? 76 : 88,
            nameSize: isVerticalReel ? 40 : 48,
            compact: isVerticalReel,
          })}
          <span class="mono" style="font-size:${isVerticalReel ? 13 : 15}px;font-weight:700;letter-spacing:0.16em;color:${palette.darkAccent};">${isCarouselCover ? `01/0${totalSlides} →` : eyebrow}</span>
        </div>

        <div style="display:grid;grid-template-columns:1.35fr 1fr;gap:${isVerticalReel ? 14 : 18}px;height:${topRowH}px;">
          <div style="border-radius:26px;overflow:hidden;position:relative;border:1.5px solid rgba(255,255,255,0.16);">
            <img src="${heroUrl}" style="width:100%;height:100%;object-fit:cover;filter:saturate(1.14) contrast(1.06);" alt="" />
          </div>
          <div style="display:flex;flex-direction:column;gap:${isVerticalReel ? 14 : 18}px;">
            <div style="flex:1;border-radius:26px;background:${palette.floodBg};color:${palette.floodInk};padding:${isVerticalReel ? 22 : 30}px;display:flex;flex-direction:column;justify-content:space-between;">
              <span class="mono" style="font-size:${isVerticalReel ? 13 : 15}px;font-weight:700;letter-spacing:0.16em;color:${palette.floodAccent};">${escapeHtml(heroStat.label || 'LIVE NOW')}</span>
              <div class="grotesk" style="font-size:${String(heroStat.value || '').length <= 6 ? (isVerticalReel ? 58 : 78) : (isVerticalReel ? 42 : 54)}px;line-height:0.9;font-weight:700;letter-spacing:-0.04em;">${escapeHtml(heroStat.value || '24/7')}</div>
            </div>
            <div style="flex:1;border-radius:26px;background:#F6F2E9;color:#0B0E14;padding:${isVerticalReel ? 20 : 28}px;display:flex;flex-direction:column;justify-content:center;gap:8px;">
              <span class="mono" style="font-size:${isVerticalReel ? 12 : 14}px;font-weight:800;letter-spacing:0.16em;color:${palette.paperAccent};">BUILT FOR</span>
              <div class="grotesk" style="font-size:${isVerticalReel ? 22 : 28}px;line-height:1.18;font-weight:700;">${escapeHtml(appDescriptor)}</div>
            </div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1.25fr 1fr;gap:${isVerticalReel ? 14 : 18}px;height:${midRowH}px;">
          <div style="border-radius:26px;background:#151C2C;border:1.5px solid rgba(255,255,255,0.14);padding:${isVerticalReel ? 24 : 34}px;display:flex;flex-direction:column;justify-content:center;gap:12px;">
            <div class="grotesk" style="font-size:${hSize}px;line-height:0.98;font-weight:700;letter-spacing:-0.03em;color:#FFFFFF;">
              ${renderAccentedHeadline(headline, accentPhrase, 'italic', palette.darkAccent)}
            </div>
          </div>
          <div style="border-radius:26px;background:rgba(255,255,255,0.06);border:1.5px solid ${palette.darkAccent}55;padding:${isVerticalReel ? 22 : 30}px;display:flex;flex-direction:column;justify-content:center;gap:8px;">
            <span class="mono" style="font-size:${isVerticalReel ? 12 : 14}px;font-weight:700;letter-spacing:0.16em;color:${palette.darkAccent};">WHY IT MATTERS</span>
            <p style="font-size:${isVerticalReel ? 20 : 22}px;line-height:1.32;color:#E2E8F0;font-weight:500;">${subline}</p>
          </div>
        </div>

        ${renderBillboardFooter({ shortDomain, ctaVerb, domainColor: '#FFFFFF', accentColor: palette.darkAccent, compact: isVerticalReel })}
      </div>`;
  } else {
    // Editorial Ivory Magazine — Asymmetric 2-column magazine spread (NO checkmark boxes!)
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 58 : 78, isVerticalReel ? 46 : 58, isVerticalReel ? 66 : 86);
    const imgH = isVerticalReel ? 390 : 510;
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#F6F2E9;color:#0B0E14;padding:${coverPad};display:flex;flex-direction:column;justify-content:space-between;">
        <div class="grain"></div>
        <div style="position:relative;display:flex;align-items:center;justify-content:space-between;border-bottom:1.5px solid #C8C0B0;padding-bottom:${isVerticalReel ? 14 : 18}px;gap:14px;">
          ${renderBrandHeroLockup({
            logoUrl,
            brandName,
            appDescriptor,
            accentColor: palette.paperAccent,
            textColor: '#0B0E14',
            chipBg: '#0B0E14',
            chipBorder: '2px solid #0B0E14',
            logoSize: isVerticalReel ? 78 : 94,
            nameSize: isVerticalReel ? 40 : 48,
            compact: isVerticalReel,
          })}
          <span class="mono" style="font-size:${isVerticalReel ? 13 : 15}px;font-weight:700;letter-spacing:0.14em;color:#475569;">${isCarouselCover ? `01/0${totalSlides} →` : `ISSUE № ${issueNumber}`}</span>
        </div>
        <div style="position:relative;display:flex;flex-direction:column;gap:${isVerticalReel ? 18 : 24}px;margin:auto 0;">
          <div class="serif" style="font-size:${hSize}px;line-height:0.97;font-weight:400;letter-spacing:-0.025em;color:#0B0E14;">
            ${renderAccentedHeadline(headline, accentPhrase, 'italic', palette.paperAccent)}
          </div>
          <div style="display:grid;grid-template-columns:1.28fr 1fr;gap:${isVerticalReel ? 20 : 28}px;align-items:stretch;">
            <div style="height:${imgH}px;border-radius:22px;overflow:hidden;border:1px solid #D5CEC0;">
              <img src="${heroUrl}" style="width:100%;height:100%;object-fit:cover;filter:saturate(1.08) contrast(1.04);" alt="" />
            </div>
            <div style="display:flex;flex-direction:column;justify-content:space-between;border-left:2px solid #D5CEC0;padding-left:${isVerticalReel ? 18 : 24}px;">
              <div>
                <div class="mono" style="font-size:${isVerticalReel ? 13 : 15}px;font-weight:800;letter-spacing:0.16em;color:${palette.paperAccent};margin-bottom:6px;">${escapeHtml(heroStat.label || 'HIGHLIGHT')}</div>
                <div class="grotesk" style="font-size:${String(heroStat.value || '').length <= 6 ? (isVerticalReel ? 52 : 68) : (isVerticalReel ? 36 : 46)}px;line-height:0.94;font-weight:700;color:#0B0E14;letter-spacing:-0.04em;">${escapeHtml(heroStat.value || 'LIVE')}</div>
              </div>
              <p style="font-size:${isVerticalReel ? 23 : 25}px;line-height:1.36;color:#1E293B;font-weight:500;">${subline}</p>
              <div class="mono" style="font-size:${isVerticalReel ? 13 : 14}px;font-weight:700;letter-spacing:0.14em;color:${palette.paperAccent};">${eyebrow}</div>
            </div>
          </div>
        </div>
        ${renderBillboardFooter({
          shortDomain,
          ctaVerb,
          domainColor: '#0B0E14',
          accentColor: palette.paperAccent,
          ctaTextColor: '#FFFFFF',
          borderColor: '#C8C0B0',
          compact: isVerticalReel,
        })}
      </div>`;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
${getBaseFontHead()}
<style>${getSharedStyles(width, height)}</style>
</head>
<body>
<div style="position:relative;width:${width}px;height:${height}px;overflow:hidden;">
${bodyHtml}
${renderAutopilotCreditStamp({ isLightBg: isLightCoverBg, isVerticalReel, brandId: brandMeta?.id, platformProfile })}
</div>
</body>
</html>`;
}

/**
 * Builds HTML for carousel interior slides (2, 3, 4) and brand end-card (5)
 * matching the cover archetype's exact color polarity and design DNA.
 */
export function buildCarouselSlideHtml({
  width = 1080,
  height = 1350,
  archetypeId,
  slideKind, // 'shift' | 'contrast' | 'edge' | 'endcard'
  slideData = {},
  slideNumber = 2,
  totalSlides = 5,
  creative,
  brandMeta,
  brandProfile = null,
  issueNumber = '01',
  dynamicHeroPaths = [],
  usedPaths = null,
  platformProfile = 'universal_reel',
}) {
  const palette = getBrandPalette(brandMeta?.id, brandMeta?.accentHex);
  const logoUrl = getLogoUrl(brandMeta, brandProfile);
  const dna = loadBrandCreativeDna(brandMeta?.id);
  const isFullBleedPhotoSlide =
    FULL_BLEED_SLIDE_ARCHETYPES.has(archetypeId) ||
    Boolean(dna?.requireFullBleedVisual) ||
    (slideKind === 'endcard' &&
      archetypeId !== 'editorial_ivory_magazine' &&
      archetypeId !== 'bold_manifesto_quote' &&
      archetypeId !== 'swiss_color_flood');
  const rotationSeed = computeRotationSeed(issueNumber, creative?.coverHeadline || '');
  const slideHeroUrl = getHeroUrl(brandMeta, brandProfile, slideKind === 'endcard' ? 4 : slideNumber - 1, {
    dynamicHeroPaths,
    rotationSeed,
    archetypeId,
    slideKind,
    headline: slideData?.headline || creative?.coverHeadline || '',
    subheadline: slideData?.body || creative?.subheadline || '',
    topicText: slideData?.kicker || '',
    usedPaths,
  });
  const isLightTheme =
    !isFullBleedPhotoSlide &&
    (archetypeId === 'editorial_ivory_magazine' ||
      archetypeId === 'bold_manifesto_quote' ||
      archetypeId === 'split_editorial_diptych');
  const isColorTheme = !isFullBleedPhotoSlide && archetypeId === 'swiss_color_flood';
  const isVerticalReel = height / width >= 1.5;

  const bg = isFullBleedPhotoSlide
    ? '#030712'
    : isColorTheme
    ? (slideKind === 'endcard' ? palette.floodBg : '#F8F6F1')
    : isLightTheme
    ? (archetypeId === 'bold_manifesto_quote' ? '#EFECE4' : '#F5F1E8')
    : '#070B14';
  const ink = isFullBleedPhotoSlide
    ? '#FFFFFF'
    : isColorTheme
    ? (slideKind === 'endcard' ? palette.floodInk : '#0B0E14')
    : isLightTheme
    ? '#0B0E14'
    : '#F8FAFC';
  const muted = isFullBleedPhotoSlide
    ? '#E2E8F0'
    : isColorTheme
    ? (slideKind === 'endcard' ? '#F8FAFC' : '#334155')
    : isLightTheme
    ? '#334155'
    : '#E2E8F0';
  const contrastOldWayText = isFullBleedPhotoSlide
    ? '#F1F5F9'
    : isColorTheme
    ? '#1E293B'
    : isLightTheme
    ? '#1E293B'
    : '#F1F5F9';
  const contrastOldWayLabel = isFullBleedPhotoSlide
    ? '#CBD5E1'
    : isColorTheme || isLightTheme
    ? '#334155'
    : '#CBD5E1';
  const endcardSubColor = isFullBleedPhotoSlide
    ? '#F8FAFC'
    : isColorTheme
    ? '#F8FAFC'
    : isLightTheme
    ? '#1E293B'
    : '#F8FAFC';
  const photoTextShadow = isFullBleedPhotoSlide ? 'text-shadow:0 3px 16px rgba(0,0,0,0.72);' : '';
  const accent = isFullBleedPhotoSlide
    ? palette.darkAccent
    : isColorTheme
    ? (slideKind === 'endcard' ? palette.floodAccent : palette.paperAccent)
    : isLightTheme
    ? palette.paperAccent
    : palette.darkAccent;
  const surface = isFullBleedPhotoSlide
    ? 'rgba(5,10,22,0.88)'
    : isLightTheme || isColorTheme
    ? '#FFFFFF'
    : 'rgba(15,23,42,0.90)';
  const border = isFullBleedPhotoSlide
    ? 'rgba(255,255,255,0.28)'
    : isLightTheme || isColorTheme
    ? 'rgba(11,14,20,0.16)'
    : 'rgba(255,255,255,0.22)';
  const sz = isVerticalReel ? getVerticalSafeZone(platformProfile) : PLATFORM_SAFE_ZONES.feed_4x5;
  const padX = isVerticalReel ? sz.left : 78;
  const padRight = isVerticalReel ? sz.right : 78;
  const safeTop = isVerticalReel ? sz.top : 78;
  const safeBottom = isVerticalReel ? sz.bottom : 82;
  const slidePad = `${safeTop}px ${padRight}px ${safeBottom}px ${padX}px`;
  const brandName = escapeHtml(brandMeta?.name || 'SentAIent');
  const shortDomain = escapeHtml(creative?.shortDomain || 'sentaient.com');

  const headerHtml = `
    <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1.5px solid ${border};padding-bottom:${isVerticalReel ? 14 : 22}px;">
      <span class="mono" style="font-size:${isVerticalReel ? 15 : 17}px;font-weight:700;letter-spacing:0.16em;color:${accent};">${escapeHtml(slideData.kicker || creative?.eyebrow || 'INSIGHT')}</span>
      <span class="mono" style="font-size:${isVerticalReel ? 15 : 17}px;font-weight:700;letter-spacing:0.12em;color:${muted};">0${slideNumber} / 0${totalSlides}</span>
    </div>`;

  const footerHtml = `
    <div style="display:flex;align-items:center;justify-content:space-between;border-top:1.5px solid ${border};padding-top:${isVerticalReel ? 14 : 22}px;">
      <div style="display:flex;align-items:center;gap:12px;">
        <div class="logo-chip-light" style="width:${isVerticalReel ? 40 : 48}px;height:${isVerticalReel ? 40 : 48}px;border-radius:10px;background:#0B0E14;"><img src="${logoUrl}" alt="" /></div>
        <span class="grotesk" style="font-size:${isVerticalReel ? 20 : 22}px;font-weight:700;color:${ink};">${brandName}</span>
      </div>
      <span class="mono" style="font-size:${isVerticalReel ? 15 : 16}px;font-weight:700;color:${muted};">${shortDomain}</span>
    </div>`;

  let inner = '';
  if (slideKind === 'shift') {
    inner = `
      ${headerHtml}
      <div style="margin:auto 0;display:flex;flex-direction:column;gap:${isVerticalReel ? 20 : 28}px;">
        <div class="grotesk" style="font-size:${isVerticalReel ? 108 : 140}px;line-height:0.86;font-weight:700;color:${accent};letter-spacing:-0.05em;">01</div>
        <div class="grotesk" style="font-size:${isVerticalReel ? 56 : 68}px;line-height:1.03;font-weight:700;letter-spacing:-0.03em;color:${ink};">
          ${escapeHtml(slideData.headline || 'Why the old playbook breaks')}
        </div>
        <div style="width:${isVerticalReel ? 80 : 96}px;height:5px;background:${accent};border-radius:99px;"></div>
        <p style="font-size:${isVerticalReel ? 31 : 35}px;line-height:1.42;color:${ink};font-weight:500;max-width:98%;${photoTextShadow}">
          ${escapeHtml(slideData.body || '')}
        </p>
      </div>
      ${footerHtml}`;
  } else if (slideKind === 'contrast') {
    inner = `
      ${headerHtml}
      <div style="margin:auto 0;display:flex;flex-direction:column;gap:${isVerticalReel ? 18 : 28}px;">
        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:14px;">
          <div class="grotesk" style="font-size:${isVerticalReel ? 48 : 58}px;line-height:1.04;font-weight:700;letter-spacing:-0.03em;color:${ink};">
            ${escapeHtml(slideData.headline || `The ${brandName} difference`)}
          </div>
          <span class="grotesk" style="font-size:${isVerticalReel ? 48 : 64}px;font-weight:700;color:${accent};opacity:0.9;">02</span>
        </div>

        <!-- High-contrast Old Way card -->
        <div style="padding:${isVerticalReel ? 6 : 8}px;border-radius:${isVerticalReel ? 22 : 28}px;background:rgba(220,38,38,0.22);">
          <div style="background:${surface};border-left:10px solid #DC2626;border-radius:${isVerticalReel ? 16 : 20}px;padding:${isVerticalReel ? '24px 28px' : '34px 36px'};display:flex;flex-direction:column;gap:${isVerticalReel ? 12 : 18}px;">
            <div style="display:inline-flex;align-self:flex-start;align-items:center;gap:10px;background:#DC2626;color:#FFFFFF;padding:${isVerticalReel ? '9px 20px' : '12px 24px'};border-radius:12px;font-family:'JetBrains Mono',monospace;font-size:${isVerticalReel ? 24 : 28}px;font-weight:800;letter-spacing:0.06em;box-shadow:0 8px 20px rgba(220,38,38,0.32);">✕  THE OLD WAY</div>
            <p class="grotesk" style="font-size:${isVerticalReel ? 30 : 35}px;line-height:1.24;color:${contrastOldWayText};font-weight:600;">${escapeHtml(slideData.oldWay || '')}</p>
          </div>
        </div>

        <!-- High-contrast New Way card -->
        <div style="padding:${isVerticalReel ? 6 : 8}px;border-radius:${isVerticalReel ? 22 : 28}px;background:${accent}44;">
          <div style="background:${palette.floodBg};color:${palette.floodInk};border-radius:${isVerticalReel ? 16 : 20}px;padding:${isVerticalReel ? '24px 28px' : '38px 36px'};display:flex;flex-direction:column;gap:${isVerticalReel ? 12 : 18}px;box-shadow:0 24px 48px ${palette.floodBg}44;">
            <div style="display:inline-flex;align-self:flex-start;align-items:center;gap:10px;background:#FFFFFF;color:${palette.floodBg};padding:${isVerticalReel ? '9px 20px' : '12px 24px'};border-radius:12px;font-family:'JetBrains Mono',monospace;font-size:${isVerticalReel ? 24 : 30}px;font-weight:800;letter-spacing:0.06em;box-shadow:0 8px 20px rgba(0,0,0,0.25);">✓  WITH ${brandName.toUpperCase()}</div>
            <p class="grotesk" style="font-size:${isVerticalReel ? 32 : 37}px;line-height:1.2;font-weight:700;">${escapeHtml(slideData.newWay || '')}</p>
          </div>
        </div>
      </div>
      ${footerHtml}`;
  } else if (slideKind === 'edge') {
    inner = `
      ${headerHtml}
      <div style="margin:auto 0;display:flex;flex-direction:column;gap:${isVerticalReel ? 20 : 30}px;">
        <div class="grotesk" style="font-size:${isVerticalReel ? 108 : 140}px;line-height:0.86;font-weight:700;color:${accent};letter-spacing:-0.05em;">03</div>
        <div class="grotesk" style="font-size:${isVerticalReel ? 52 : 64}px;line-height:1.04;font-weight:700;letter-spacing:-0.03em;color:${ink};">
          ${escapeHtml(slideData.headline || 'What compounds from here')}
        </div>
        <p style="font-size:${isVerticalReel ? 29 : 33}px;line-height:1.42;color:${ink};font-weight:500;${photoTextShadow}">
          ${escapeHtml(slideData.body || '')}
        </p>
        <div style="border-left:7px solid ${accent};padding:${isVerticalReel ? '18px 22px' : '22px 28px'};background:${surface};border-radius:0 18px 18px 0;border-top:1px solid ${border};border-right:1px solid ${border};border-bottom:1px solid ${border};">
          <div class="mono" style="font-size:13px;font-weight:700;letter-spacing:0.18em;color:${accent};margin-bottom:6px;">KEY TAKEAWAY</div>
          <p class="grotesk" style="font-size:${isVerticalReel ? 26 : 29}px;line-height:1.3;font-weight:700;color:${ink};">
            ${escapeHtml(slideData.takeaway || '')}
          </p>
        </div>
      </div>
      ${footerHtml}`;
  } else {
    // Luxury Brand End-Card
    inner = `
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span class="mono" style="font-size:${isVerticalReel ? 15 : 17}px;font-weight:700;letter-spacing:0.18em;color:${accent};">SAVE FOR LATER</span>
        <span class="mono" style="font-size:${isVerticalReel ? 15 : 17}px;font-weight:700;color:${muted};">0${slideNumber} / 0${totalSlides}</span>
      </div>
      <div style="margin:auto 0;display:flex;flex-direction:column;align-items:center;text-align:center;gap:${isVerticalReel ? 20 : 28}px;">
        <div style="width:${isVerticalReel ? 112 : 146}px;height:${isVerticalReel ? 112 : 146}px;border-radius:${isVerticalReel ? 28 : 36}px;background:#0B0E14;border:1px solid rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center;padding:${isVerticalReel ? 16 : 22}px;box-shadow:0 32px 64px rgba(0,0,0,0.28);">
          <img src="${logoUrl}" style="max-width:100%;max-height:100%;object-fit:contain;" alt="" />
        </div>
        <div class="grotesk" style="font-size:${isVerticalReel ? 62 : 76}px;line-height:1.0;font-weight:700;letter-spacing:-0.03em;color:${ink};${photoTextShadow}">
          ${brandName}
        </div>
        <p style="font-size:${isVerticalReel ? 26 : 30}px;line-height:1.38;color:${endcardSubColor};font-weight:500;max-width:92%;${photoTextShadow}">
          ${escapeHtml(brandMeta?.tagline || creative?.subheadline || '')}
        </p>
        <div style="width:${isVerticalReel ? 80 : 96}px;height:4px;background:${accent};border-radius:99px;"></div>
        <div class="mono" style="font-size:${isVerticalReel ? 22 : 26}px;font-weight:700;letter-spacing:0.04em;color:${isFullBleedPhotoSlide ? '#FFFFFF' : ink};padding:${isVerticalReel ? '14px 28px' : '18px 34px'};border-radius:999px;border:2.5px solid ${isColorTheme ? palette.floodAccent : accent};background:${isFullBleedPhotoSlide ? 'rgba(5,10,22,0.92)' : (isColorTheme ? 'rgba(0,0,0,0.28)' : surface)};box-shadow:0 16px 36px rgba(0,0,0,0.38);">
          ${shortDomain}
        </div>
      </div>
      <div style="text-align:center;">
        <span class="mono" style="font-size:${isVerticalReel ? 13 : 15}px;font-weight:700;letter-spacing:0.2em;color:${muted};${photoTextShadow}">PART OF THE SENTAIENT AI ECOSYSTEM</span>
      </div>`;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
${getBaseFontHead()}
<style>${getSharedStyles(width, height)}</style>
</head>
<body>
  <div style="position:relative;width:${width}px;height:${height}px;background:${bg};color:${ink};overflow:hidden;">
    ${isFullBleedPhotoSlide
      ? `<img src="${slideHeroUrl}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 30%;filter:contrast(1.06) saturate(1.12);" alt="" />
         <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(3,7,18,0.86) 0%, rgba(3,7,18,0.70) 46%, rgba(3,7,18,0.96) 100%);"></div>`
      : ''}
    <div style="position:relative;width:${width}px;height:${height}px;padding:${slidePad};display:flex;flex-direction:column;justify-content:space-between;">
      ${(isLightTheme || isColorTheme) && slideKind !== 'endcard' ? '<div class="grain"></div>' : ''}
      ${inner}
    </div>
    ${renderAutopilotCreditStamp({
      isLightBg: isLightTheme && !isFullBleedPhotoSlide && slideKind !== 'endcard',
      isVerticalReel,
      brandId: brandMeta?.id,
      platformProfile,
    })}
  </div>
</body>
</html>`;
}

/**
 * Starts a temporary static HTTP server exposing REPO_ROOT/public and an in-memory map of HTML routes.
 */
async function startLocalRenderServer(htmlRoutes = {}, dynamicHeroPaths = []) {
  const validDynamic = Array.isArray(dynamicHeroPaths) ? dynamicHeroPaths : [];
  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(reqUrl.pathname);

    if (htmlRoutes[pathname]) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(htmlRoutes[pathname]);
      return;
    }

    if (pathname.startsWith('/dynamic/')) {
      const idx = parseInt(pathname.slice('/dynamic/'.length), 10);
      const dynPath = Number.isInteger(idx) && idx >= 0 && idx < validDynamic.length ? validDynamic[idx] : null;
      if (dynPath && fs.existsSync(dynPath)) {
        const ext = path.extname(dynPath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_MAP[ext] || 'image/jpeg' });
        fs.createReadStream(dynPath).pipe(res);
        return;
      }
    }

    if (pathname.startsWith('/public/')) {
      const safeRel = path.normalize(pathname.slice('/public/'.length)).replace(/^(\.\.(\/|\\|$))+/, '');
      const fullPath = path.join(REPO_ROOT, 'public', safeRel);
      if (fullPath.startsWith(path.join(REPO_ROOT, 'public')) && fs.existsSync(fullPath)) {
        const ext = path.extname(fullPath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_MAP[ext] || 'application/octet-stream' });
        fs.createReadStream(fullPath).pipe(res);
        return;
      }
    }

    res.writeHead(404);
    res.end('Not found');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  return { server, port: addr.port };
}

async function launchEditorialBrowser() {
  const args = [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--hide-scrollbars',
    '--mute-audio',
    '--window-size=1440,2400',
    '--force-device-scale-factor=1',
  ];

  // Prefer playwright-core with system Chrome (fast & reliable on macOS and Linux CI)
  try {
    const { chromium } = await import('playwright-core');
    const sysChrome = findChromeExecutable();
    if (sysChrome) {
      return {
        kind: 'playwright',
        browser: await chromium.launch({ headless: true, executablePath: sysChrome, args, timeout: 30000 }),
      };
    }
  } catch {
    // Fall through to Puppeteer
  }

  // Secondary fallback: repo's Puppeteer launcher
  try {
    const pup = (await import('puppeteer')).default;
    try {
      return {
        kind: 'puppeteer',
        browser: await pup.launch({ headless: 'shell', args, timeout: 45000, protocolTimeout: 60000 }),
      };
    } catch {
      const execPath = findChromeExecutable();
      if (execPath) {
        return {
          kind: 'puppeteer',
          browser: await pup.launch({ headless: 'new', executablePath: execPath, args, timeout: 45000, protocolTimeout: 60000 }),
        };
      }
    }
  } catch {
    // Fall through to playwright-core cached shell
  }

  // Tertiary fallback: playwright-core using cached headless shell or default binary
  const { chromium } = await import('playwright-core');
  const home = process.env.HOME || '';
  const candidates = [
    path.join(home, 'Library/Caches/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-mac-x64/chrome-headless-shell'),
    findChromeExecutable(),
  ].filter((p) => p && fs.existsSync(p));

  const launchOpts = { headless: true, args };
  if (candidates[0]) launchOpts.executablePath = candidates[0];
  return {
    kind: 'playwright',
    browser: await chromium.launch(launchOpts),
  };
}

async function renderHtmlPagesWithChrome(jobs = [], dynamicHeroPaths = []) {
  const routes = {};
  jobs.forEach((job, i) => {
    routes[`/page_${i}.html`] = job.html;
  });

  const { server, port } = await startLocalRenderServer(routes, dynamicHeroPaths);
  let browser = null;
  try {
    const launched = await launchEditorialBrowser();
    browser = launched.browser;

    for (let i = 0; i < jobs.length; i += 1) {
      const job = jobs[i];
      fs.mkdirSync(path.dirname(job.outPath), { recursive: true });
      const url = `http://127.0.0.1:${port}/page_${i}.html`;
      const captureJob = async ({ useFullPageCrop = false } = {}) => {
        let context = null;
        let page = null;
        try {
          if (launched.kind === 'playwright') {
            context = await browser.newContext({
              viewport: { width: job.width, height: job.height },
              deviceScaleFactor: 1,
            });
            page = await context.newPage();
          } else {
            page = await browser.newPage();
            await page.setViewport({ width: job.width, height: job.height, deviceScaleFactor: 1 });
          }
          await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
          // Give Google Fonts / images up to 2s to settle, then commit two animation frames
          await page.evaluate(async () => {
            const waitFonts = Promise.race([
              document.fonts ? document.fonts.ready : Promise.resolve(),
              new Promise((r) => setTimeout(r, 2000)),
            ]);
            const waitImgs = Promise.all(
              Array.from(document.images || []).map((img) =>
                img.complete
                  ? Promise.resolve()
                  : new Promise((r) => {
                      img.addEventListener('load', r, { once: true });
                      img.addEventListener('error', r, { once: true });
                      setTimeout(r, 3000);
                    })
              )
            );
            await Promise.all([waitFonts, waitImgs]);
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          });

          if (useFullPageCrop) {
            const rawBuf = await page.screenshot({ type: 'png', fullPage: true });
            await sharp(rawBuf)
              .extract({ left: 0, top: 0, width: job.width, height: job.height })
              .png()
              .toFile(job.outPath);
          } else {
            await page.screenshot({
              path: job.outPath,
              type: 'png',
              clip: { x: 0, y: 0, width: job.width, height: job.height },
            });
          }
        } finally {
          if (page) await page.close().catch(() => {});
          if (context) await context.close().catch(() => {});
        }
      };

      await captureJob({ useFullPageCrop: false });

      if (!fs.existsSync(job.outPath) || fs.statSync(job.outPath).size < 10000) {
        throw new Error(`Headless browser failed to produce valid PNG: ${job.outPath}`);
      }

      let wrapCheck = await detectCompositorWrapArtifact(job.outPath);
      if (wrapCheck.corrupted) {
        console.warn(
          `[EditorialStudio] Compositor wrap artifact detected at y=${wrapCheck.seamY} (avgDiff=${wrapCheck.avgDiff}) for ${job.outPath}; retrying cleanly with fullPage crop.`
        );
        await captureJob({ useFullPageCrop: true });
        if (!fs.existsSync(job.outPath) || fs.statSync(job.outPath).size < 10000) {
          throw new Error(`Headless browser retry failed to produce valid PNG: ${job.outPath}`);
        }
        wrapCheck = await detectCompositorWrapArtifact(job.outPath);
        if (wrapCheck.corrupted) {
          throw new Error(
            `Compositor wrap artifact persisted after retry at y=${wrapCheck.seamY} (avgDiff=${wrapCheck.avgDiff}) for ${job.outPath}`
          );
        }
      }
      await embedAiProvenanceImageMetadata(job.outPath, { brandName: job.brandName || 'SentAIent' });
    }
  } finally {
    if (browser) await browser.close().catch(() => {});
    await new Promise((resolve) => server.close(resolve));
  }
}

/**
 * Renders a single 1080x1350 editorial cover poster via Headless Chromium.
 */
export async function renderEditorialCover({
  width = 1080,
  height = 1350,
  archetypeId = 'editorial_ivory_magazine',
  creative,
  brandMeta,
  brandProfile = null,
  isCarouselCover = false,
  totalSlides = 5,
  issueNumber = '01',
  dynamicHeroPaths = [],
  recentBackgroundPaths = null,
  outPath,
}) {
  let backgroundAsset = null;
  const html = buildEditorialCoverHtml({
    width,
    height,
    archetypeId,
    creative,
    brandMeta,
    brandProfile,
    isCarouselCover,
    totalSlides,
    issueNumber,
    dynamicHeroPaths,
    recentBackgroundPaths,
    onSelectHero: (p) => { backgroundAsset = p; },
  });
  await renderHtmlPagesWithChrome([{ html, width, height, outPath, brandName: brandMeta?.name || 'SentAIent' }], dynamicHeroPaths);
  return { outPath, backgroundAsset };
}

/**
 * Renders a complete 3-5 slide cohesive editorial Instagram/LinkedIn carousel.
 */
export async function renderEditorialCarousel({
  archetypeId = 'editorial_ivory_magazine',
  creative,
  brandMeta,
  brandProfile = null,
  issueNumber = '01',
  dynamicHeroPaths = [],
  recentBackgroundPaths = null,
  outDir,
  slideCount = 5,
}) {
  fs.mkdirSync(outDir, { recursive: true });
  const width = 1080;
  const height = 1350;
  const slides = creative?.slides || [];
  const dna = loadBrandCreativeDna(brandMeta?.id);
  const rawTarget = Math.max(3, Math.min(5, Math.round(Number(slideCount) || 5)));
  const maxForBrand = Number.isFinite(Number(dna?.maxCarouselSlides))
    ? Math.max(3, Math.min(5, Math.round(Number(dna.maxCarouselSlides))))
    : 5;
  const targetCount = Math.min(rawTarget, maxForBrand);

  const slidePaths = [
    path.join(outDir, 'slide_01_cover.png'),
    path.join(outDir, 'slide_02_shift.png'),
    path.join(outDir, 'slide_03_contrast.png'),
    path.join(outDir, 'slide_04_edge.png'),
    path.join(outDir, 'slide_05_endcard.png'),
  ];

  const usedPaths = new Set();
  let backgroundAsset = null;
  const jobs = [
    {
      width,
      height,
      outPath: slidePaths[0],
      html: buildEditorialCoverHtml({
        width,
        height,
        archetypeId,
        creative,
        brandMeta,
        brandProfile,
        isCarouselCover: true,
        totalSlides: targetCount,
        issueNumber,
        dynamicHeroPaths,
        usedPaths,
        recentBackgroundPaths,
        onSelectHero: (p) => { backgroundAsset = p; },
      }),
    },
    {
      width,
      height,
      outPath: slidePaths[1],
      html: buildCarouselSlideHtml({
        width,
        height,
        archetypeId,
        slideKind: 'shift',
        slideData: slides[0] || {},
        slideNumber: 2,
        totalSlides: targetCount,
        creative,
        brandMeta,
        brandProfile,
        issueNumber,
        dynamicHeroPaths,
        usedPaths,
      }),
    },
    {
      width,
      height,
      outPath: slidePaths[2],
      html: buildCarouselSlideHtml({
        width,
        height,
        archetypeId,
        slideKind: 'contrast',
        slideData: slides[1] || {},
        slideNumber: targetCount === 4 ? 3 : 3,
        totalSlides: targetCount,
        creative,
        brandMeta,
        brandProfile,
        issueNumber,
        dynamicHeroPaths,
        usedPaths,
      }),
    },
    {
      width,
      height,
      outPath: slidePaths[3],
      html: buildCarouselSlideHtml({
        width,
        height,
        archetypeId,
        slideKind: 'edge',
        slideData: slides[2] || {},
        slideNumber: 4,
        totalSlides: targetCount,
        creative,
        brandMeta,
        brandProfile,
        issueNumber,
        dynamicHeroPaths,
        usedPaths,
      }),
    },
    {
      width,
      height,
      outPath: slidePaths[4],
      html: buildCarouselSlideHtml({
        width,
        height,
        archetypeId,
        slideKind: 'endcard',
        slideData: {},
        slideNumber: targetCount,
        totalSlides: targetCount,
        creative,
        brandMeta,
        brandProfile,
        issueNumber,
        dynamicHeroPaths,
        usedPaths,
      }),
    },
  ];

  const selectedJobs = (
    targetCount === 3
      ? [jobs[0], jobs[1], jobs[4]]
      : targetCount === 4
      ? [jobs[0], jobs[1], jobs[2], jobs[4]]
      : jobs
  ).map((j) => ({ ...j, brandName: brandMeta?.name || 'SentAIent' }));
  const selectedSlidePaths = selectedJobs.map((j) => j.outPath);

  await renderHtmlPagesWithChrome(selectedJobs, dynamicHeroPaths);
  return { coverPath: selectedSlidePaths[0], slidePaths: selectedSlidePaths, backgroundAsset };
}

/**
 * Computes safe Reel clip durations.
 * - `seamlessLoop: false` (default): visual duration is strictly >= audioDurationSec + 1.5s.
 * - `seamlessLoop: true`: tightly frame-aligns visual duration to `audioDurationSec + 0.08s`
 *   so infinite replays transition smoothly with zero dead-air stall and zero clipped syllables.
 */
export function computeReelTiming({
  audioDurationSec = 0,
  mode = 'editorial',
  fade = mode === 'product_demo' ? 0.25 : 0.28,
  seamlessLoop = false,
} = {}) {
  const safeVo = Number.isFinite(audioDurationSec) && audioDurationSec > 0 ? audioDurationSec : 0;
  const loopDissolve = seamlessLoop ? 0.24 : 0;
  if (mode === 'product_demo') {
    if (seamlessLoop && safeVo > 0) {
      const hookDur = 2.2;
      const endDur = 2.6;
      const totalDur = Math.max(6.0, Math.min(35, Math.ceil((safeVo + 0.08) * 24) / 24));
      const demoDur = Math.max(3.5, Math.ceil((totalDur + fade * 2 - hookDur - endDur) * 100) / 100);
      const actualTotal = Math.round((hookDur + demoDur + endDur - fade * 2) * 100) / 100;
      const offset1 = Math.round((hookDur - fade) * 100) / 100;
      const offset2 = Math.round((hookDur + demoDur - fade * 2) * 100) / 100;
      return { hookDur, demoDur, endDur, fade, totalDur: actualTotal, offset1, offset2, loopDissolve };
    }
    const hookDur = 2.5;
    const endDur = 3.5;
    const targetEffectiveDur = safeVo > 0
      ? Math.max(11.5, Math.min(35, Math.ceil((safeVo + 1.5) * 10) / 10))
      : 11.5;
    const demoDur = Math.max(6.0, Math.ceil((targetEffectiveDur + fade * 2 - hookDur - endDur) * 100) / 100);
    const totalDur = Math.round((hookDur + demoDur + endDur - fade * 2) * 100) / 100;
    const offset1 = Math.round((hookDur - fade) * 100) / 100;
    const offset2 = Math.round((hookDur + demoDur - fade * 2) * 100) / 100;
    return { hookDur, demoDur, endDur, fade, totalDur, offset1, offset2, loopDissolve };
  }
  if (seamlessLoop && safeVo > 0) {
    const targetDur = Math.max(6.0, Math.min(35, Math.ceil((safeVo + 0.08) * 24) / 24));
    const clipDur = Math.ceil(((targetDur + fade * 3) / 4) * 100) / 100;
    const totalDur = Math.round((clipDur * 4 - fade * 3) * 100) / 100;
    const offset1 = Math.round((clipDur - fade) * 100) / 100;
    const offset2 = Math.round((clipDur * 2 - fade * 2) * 100) / 100;
    const offset3 = Math.round((clipDur * 3 - fade * 3) * 100) / 100;
    return { totalDur, clipDur, fade, offset1, offset2, offset3, loopDissolve };
  }
  const targetDur = safeVo > 0
    ? Math.max(11, Math.min(35, Math.ceil((safeVo + 1.5) * 10) / 10))
    : 14.0;
  const clipDur = Math.ceil(((targetDur + fade * 3) / 4) * 100) / 100;
  const totalDur = Math.round((clipDur * 4 - fade * 3) * 100) / 100;
  const offset1 = Math.round((clipDur - fade) * 100) / 100;
  const offset2 = Math.round((clipDur * 2 - fade * 2) * 100) / 100;
  const offset3 = Math.round((clipDur * 3 - fade * 3) * 100) / 100;
  return { totalDur, clipDur, fade, offset1, offset2, offset3, loopDissolve };
}

function formatAssTimestamp(sec) {
  const clamped = Math.max(0, Number(sec) || 0);
  const hours = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const wholeSecs = Math.floor(clamped % 60);
  const centis = Math.min(99, Math.round((clamped - Math.floor(clamped)) * 100));
  return `${hours}:${String(mins).padStart(2, '0')}:${String(wholeSecs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

function escapeAssText(str) {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/\r?\n/g, ' ')
    .trim();
}

function escapeFfmpegFilterPath(filePath) {
  return String(filePath || '')
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\'");
}

/**
 * Generates crisp 9:16 burned-in kinetic ASS captions chunked into punchy
 * 3-5 word phrases aligned proportionally across the spoken voiceover duration.
 */
export function buildReelCaptionsAss({
  script,
  durationSec = 12,
  width = 1080,
  height = 1920,
  platformProfile = 'universal_reel',
} = {}) {
  const cleanScript = String(script || '').replace(/\s+/g, ' ').trim();
  const safeDur = Math.max(2.0, Number(durationSec) || 12);
  const startWindow = 0.06;
  const endWindow = Math.max(startWindow + 0.8, safeDur - 0.06);
  const totalSpan = endWindow - startWindow;
  const sz = getVerticalSafeZone(platformProfile);

  const words = cleanScript.split(/\s+/).filter(Boolean);
  const maxChunkChars = 24;
  const chunks = [];
  let cur = [];
  for (let i = 0; i < words.length; i += 1) {
    const w = words[i];
    if (cur.length > 0 && cur.join(' ').length + 1 + w.length > maxChunkChars) {
      chunks.push(cur);
      cur = [];
    }
    cur.push(w);
    const hasPunctBreak = /[.!?;:—–,]$/.test(w);
    const remaining = words.length - i - 1;
    if ((cur.length >= 3 && hasPunctBreak) || cur.length >= 5 || (cur.length >= 4 && remaining !== 1)) {
      chunks.push(cur);
      cur = [];
    }
  }
  if (cur.length > 0) {
    if (cur.length === 1 && chunks.length > 0 && chunks[chunks.length - 1].length <= 4 && chunks[chunks.length - 1].join(' ').length + 1 + cur[0].length <= 26) {
      chunks[chunks.length - 1].push(cur[0]);
    } else {
      chunks.push(cur);
    }
  }
  // Prevent trailing 1-word orphans only when merged line still fits safely inside horizontal gutter
  for (let i = chunks.length - 1; i > 0; i -= 1) {
    if (chunks[i].length === 1 && chunks[i - 1].join(' ').length + 1 + chunks[i][0].length <= 26) {
      chunks[i - 1].push(chunks[i][0]);
      chunks.splice(i, 1);
    }
  }

  const weights = chunks.map((c) => {
    const text = c.join(' ');
    const punctBonus = /[.!?]$/.test(text) ? 4 : /[,;:]$/.test(text) ? 2 : 0;
    return Math.max(4, text.length + punctBonus);
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;

  let cursor = startWindow;
  const dialogueLines = chunks.map((c, idx) => {
    const span = idx === chunks.length - 1
      ? Math.max(0.25, endWindow - cursor)
      : Math.max(0.25, (weights[idx] / totalWeight) * totalSpan);
    const startSec = cursor;
    const endSec = idx === chunks.length - 1 ? endWindow : Math.min(endWindow, cursor + span);
    cursor = endSec;
    const displayText = escapeAssText(c.join(' ').toUpperCase());
    return `Dialogue: 0,${formatAssTimestamp(startSec)},${formatAssTimestamp(endSec)},Default,,0,0,0,,{\\fad(80,60)}${displayText}`;
  });

  return [
    '[Script Info]',
    'Title: SentAIent AutoPilot Reel Captions',
    'ScriptType: v4.00+',
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    'ScaledBorderAndShadow: yes',
    'WrapStyle: 0',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: Default,DejaVu Sans,40,&H00FFFFFF,&H0000D4FF,&H000A0E17,&H900A0E17,1,0,0,0,100,100,1,0,1,4,2,2,${sz.captionMarginL},${sz.captionMarginR},${sz.captionMarginV},1`,
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
    ...dialogueLines,
    '',
  ].join('\n');
}

/**
 * Renders a 9:16 kinetic editorial motion Reel (12-16s H.264/AAC MP4 with subtle Ken Burns
 * motion + smooth xfade transitions + optional neural voiceover + burned-in kinetic captions) AND a bespoke 4:5 grid cover.
 */
export async function renderEditorialMotionReel({
  archetypeId = 'swiss_color_flood',
  creative,
  brandMeta,
  brandProfile = null,
  issueNumber = '01',
  dynamicHeroPaths = [],
  recentBackgroundPaths = null,
  outDir,
  includeVoiceover = true,
  voiceName = 'Aoede',
  preferredTtsModel = null,
  burnCaptions = true,
  platformProfile = 'universal_reel',
  seamlessLoop = true,
}) {
  fs.mkdirSync(outDir, { recursive: true });
  const slides = creative?.slides || [];

  const coverPath = path.join(outDir, `${brandMeta?.id || 'sentaient'}_reel_cover.png`);
  const framePaths = [
    path.join(outDir, 'reel_beat1_hook.png'),
    path.join(outDir, 'reel_beat2_shift.png'),
    path.join(outDir, 'reel_beat3_contrast.png'),
    path.join(outDir, 'reel_beat4_endcard.png'),
  ];

  const usedPaths = new Set();
  let backgroundAsset = null;
  const jobs = [
    {
      width: 1080,
      height: 1350,
      outPath: coverPath,
      html: buildEditorialCoverHtml({
        width: 1080,
        height: 1350,
        archetypeId,
        creative,
        brandMeta,
        brandProfile,
        isCarouselCover: false,
        issueNumber,
        dynamicHeroPaths,
        usedPaths: new Set(),
        recentBackgroundPaths,
        onSelectHero: (p) => { backgroundAsset = p; },
      }),
    },
    {
      width: 1080,
      height: 1920,
      outPath: framePaths[0],
      html: buildEditorialCoverHtml({
        width: 1080,
        height: 1920,
        archetypeId,
        creative,
        brandMeta,
        brandProfile,
        isCarouselCover: false,
        issueNumber,
        dynamicHeroPaths,
        usedPaths,
        platformProfile,
      }),
    },
    {
      width: 1080,
      height: 1920,
      outPath: framePaths[1],
      html: buildCarouselSlideHtml({
        width: 1080,
        height: 1920,
        archetypeId,
        slideKind: 'shift',
        slideData: slides[0] || {},
        slideNumber: 2,
        totalSlides: 4,
        creative,
        brandMeta,
        brandProfile,
        issueNumber,
        dynamicHeroPaths,
        usedPaths,
        platformProfile,
      }),
    },
    {
      width: 1080,
      height: 1920,
      outPath: framePaths[2],
      html: buildCarouselSlideHtml({
        width: 1080,
        height: 1920,
        archetypeId,
        slideKind: 'contrast',
        slideData: slides[1] || {},
        slideNumber: 3,
        totalSlides: 4,
        creative,
        brandMeta,
        brandProfile,
        issueNumber,
        dynamicHeroPaths,
        usedPaths,
        platformProfile,
      }),
    },
    {
      width: 1080,
      height: 1920,
      outPath: framePaths[3],
      html: buildCarouselSlideHtml({
        width: 1080,
        height: 1920,
        archetypeId,
        slideKind: 'endcard',
        slideData: {},
        slideNumber: 4,
        totalSlides: 4,
        creative,
        brandMeta,
        brandProfile,
        issueNumber,
        dynamicHeroPaths,
        usedPaths,
        platformProfile,
      }),
    },
  ];

  await renderHtmlPagesWithChrome(
    jobs.map((j) => ({ ...j, brandName: brandMeta?.name || 'SentAIent' })),
    dynamicHeroPaths
  );

  let audioPath = null;
  let voiceProvider = null;
  let voDurationSec = 0;
  if (includeVoiceover && creative?.voiceoverScript) {
    try {
      const vo = await synthesizeSpeechSegment({
        text: creative.voiceoverScript,
        voiceName: String(voiceName || 'Aoede'),
        outBasePath: path.join(outDir, 'reel_voiceover'),
        lang: 'en',
        preferredModel: preferredTtsModel,
        seamlessLoop,
      });
      voiceProvider = vo?.provider || null;
      if (
        vo?.audioPath &&
        fs.existsSync(vo.audioPath) &&
        vo.durationSec >= 4 &&
        !vo.usedFallbackAudio &&
        !vo.isRoboticFallback &&
        vo.provider !== 'google_tts'
      ) {
        audioPath = vo.audioPath;
        voDurationSec = vo.durationSec;
      }
    } catch {
      audioPath = null;
    }
  }

  const { totalDur, clipDur, fade, offset1, offset2, offset3, loopDissolve } = computeReelTiming({
    audioDurationSec: audioPath ? voDurationSec : 0,
    mode: 'editorial',
    fade: 0.28,
    seamlessLoop: Boolean(seamlessLoop && audioPath),
  });
  const fps = 24;
  const framesPerClip = Math.round(clipDur * fps);

  const videoPath = path.join(outDir, `${brandMeta?.id || 'sentaient'}_editorial_reel.mp4`);
  const demoVideoPath = getBrandDemoVideoPath(brandMeta?.id);
  const hasDemoVideo = Boolean(demoVideoPath && fs.existsSync(demoVideoPath) && fs.statSync(demoVideoPath).size > 30000);
  const audioPadFilter = audioPath ? `;[4:a:0]apad=whole_dur=${totalDur}[aout]` : '';
  const audioMapTarget = audioPath ? '[aout]' : '4:a:0';
  let captionsAssPath = null;
  let captionsBurned = false;
  if (burnCaptions && audioPath && creative?.voiceoverScript && voDurationSec > 1) {
    try {
      captionsAssPath = path.join(outDir, 'reel_captions.ass');
      fs.writeFileSync(
        captionsAssPath,
        buildReelCaptionsAss({ script: creative.voiceoverScript, durationSec: voDurationSec, width: 1080, height: 1920, platformProfile }),
        'utf-8'
      );
    } catch {
      captionsAssPath = null;
    }
  }
  const buildAssSuffix = (useAss) => (useAss && captionsAssPath ? `,ass='${escapeFfmpegFilterPath(captionsAssPath)}'` : '');
  const loopFade = loopDissolve > 0 ? Math.min(loopDissolve, 0.3) : 0;
  const buildLoopDissolveChain = (useAss) => (loopFade > 0
    ? [
        `[0:v]${streamPrep},trim=duration=${clipDur},setpts=PTS-STARTPTS,split=2[v0main][v0loopraw]`,
        `[v0loopraw]trim=duration=${loopFade},setpts=PTS-STARTPTS[v0loop]`,
        `[1:v]${streamPrep},trim=duration=${clipDur},setpts=PTS-STARTPTS[v1]`,
        `[2:v]${streamPrep},trim=duration=${clipDur},setpts=PTS-STARTPTS[v2]`,
        `[3:v]${streamPrep},trim=duration=${Math.round((clipDur + loopFade) * 100) / 100},setpts=PTS-STARTPTS[v3]`,
        `[v0main][v1]xfade=transition=smoothleft:duration=${fade}:offset=${offset1}[x1]`,
        `[x1][v2]xfade=transition=fade:duration=${fade}:offset=${offset2}[x2]`,
        `[x2][v3]xfade=transition=smoothup:duration=${fade}:offset=${offset3}[x3]`,
        `[x3][v0loop]xfade=transition=fade:duration=${loopFade}:offset=${Math.round(Math.max(1, totalDur - loopFade) * 100) / 100},trim=duration=${totalDur},format=yuv420p${buildAssSuffix(useAss)}[vout]`,
      ]
    : [
        `[0:v]${streamPrep},trim=duration=${clipDur},setpts=PTS-STARTPTS[v0]`,
        `[1:v]${streamPrep},trim=duration=${clipDur},setpts=PTS-STARTPTS[v1]`,
        `[2:v]${streamPrep},trim=duration=${clipDur},setpts=PTS-STARTPTS[v2]`,
        `[3:v]${streamPrep},trim=duration=${clipDur},setpts=PTS-STARTPTS[v3]`,
        `[v0][v1]xfade=transition=smoothleft:duration=${fade}:offset=${offset1}[x1]`,
        `[x1][v2]xfade=transition=fade:duration=${fade}:offset=${offset2}[x2]`,
        `[x2][v3]xfade=transition=smoothup:duration=${fade}:offset=${offset3},format=yuv420p${buildAssSuffix(useAss)}[vout]`,
      ]);
  const streamPrep = `scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=${fps},format=yuv420p,settb=1/${fps}`;

  const encodeWithDemo = async (useAss = Boolean(captionsAssPath)) => {
    const filterParts = buildLoopDissolveChain(useAss).join(';') + audioPadFilter;

    const baseInputs = [
      '-y',
      '-loop', '1', '-t', String(clipDur), '-i', framePaths[0],
      '-stream_loop', '-1', '-t', String(clipDur), '-i', demoVideoPath,
      '-loop', '1', '-t', String(clipDur), '-i', framePaths[2],
      '-loop', '1', '-t', String(Math.round((clipDur + loopFade) * 100) / 100), '-i', framePaths[3],
      ...(audioPath
        ? ['-i', audioPath]
        : ['-f', 'lavfi', '-t', String(totalDur), '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100']),
    ];
    const commonOut = [
      '-map', '[vout]',
      '-map', audioMapTarget,
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-crf', '22',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-movflags', '+faststart',
      '-shortest',
      '-metadata', 'software=SentAIent AutoPilot AI',
      '-metadata', 'artist=SentAIent AutoPilot',
      '-metadata', `comment=AI-assisted synthetic media produced by SentAIent AutoPilot (${AI_PROVENANCE_DIGITAL_SOURCE_TYPE})`,
      videoPath,
    ];
    try {
      await execFileAsync(ffmpegStatic, [...baseInputs, '-filter_complex', filterParts, ...commonOut], { timeout: 180000 });
      if (useAss && captionsAssPath) captionsBurned = true;
    } catch (xfadeErr) {
      if (useAss && captionsAssPath) {
        console.warn(`[EditorialReel] ASS captions failed in demo xfade for ${brandMeta?.id}; retrying without captions.`);
        return encodeWithDemo(false);
      }
      console.warn(`[EditorialReel] Demo xfade failed for ${brandMeta?.id}; retrying with concat fallback:`, xfadeErr?.message || xfadeErr);
      const concatFilter = [
        `[0:v]${streamPrep},trim=duration=${clipDur},setpts=PTS-STARTPTS[v0]`,
        `[1:v]${streamPrep},trim=duration=${clipDur},setpts=PTS-STARTPTS[v1]`,
        `[2:v]${streamPrep},trim=duration=${clipDur},setpts=PTS-STARTPTS[v2]`,
        `[3:v]${streamPrep},trim=duration=${clipDur},setpts=PTS-STARTPTS[v3]`,
        `[v0][v1][v2][v3]concat=n=4:v=1:a=0,format=yuv420p[vout]`,
      ].join(';') + audioPadFilter;
      await execFileAsync(ffmpegStatic, [...baseInputs, '-filter_complex', concatFilter, ...commonOut], { timeout: 180000 });
    }
  };

  const encodeStaticKenBurns = async (useAss = Boolean(captionsAssPath)) => {
    const filterParts = buildLoopDissolveChain(useAss).join(';') + audioPadFilter;

    const baseInputs = [
      '-y',
      '-loop', '1', '-t', String(clipDur), '-i', framePaths[0],
      '-loop', '1', '-t', String(clipDur), '-i', framePaths[1],
      '-loop', '1', '-t', String(clipDur), '-i', framePaths[2],
      '-loop', '1', '-t', String(Math.round((clipDur + loopFade) * 100) / 100), '-i', framePaths[3],
      ...(audioPath
        ? ['-i', audioPath]
        : ['-f', 'lavfi', '-t', String(totalDur), '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100']),
    ];
    const commonOut = [
      '-map', '[vout]',
      '-map', audioMapTarget,
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-crf', '21',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-movflags', '+faststart',
      '-shortest',
      '-metadata', 'software=SentAIent AutoPilot AI',
      '-metadata', 'artist=SentAIent AutoPilot',
      '-metadata', `comment=AI-assisted synthetic media produced by SentAIent AutoPilot (${AI_PROVENANCE_DIGITAL_SOURCE_TYPE})`,
      videoPath,
    ];
    try {
      await execFileAsync(ffmpegStatic, [...baseInputs, '-filter_complex', filterParts, ...commonOut], { timeout: 180000 });
      if (useAss && captionsAssPath) captionsBurned = true;
    } catch (xfadeErr) {
      if (useAss && captionsAssPath) {
        console.warn(`[EditorialReel] ASS captions failed in static xfade for ${brandMeta?.id}; retrying without captions.`);
        return encodeStaticKenBurns(false);
      }
      console.warn(`[EditorialReel] Static xfade failed for ${brandMeta?.id}; retrying with concat fallback:`, xfadeErr?.message || xfadeErr);
      const concatFilter = [
        `[0:v]${streamPrep},trim=duration=${clipDur},setpts=PTS-STARTPTS[v0]`,
        `[1:v]${streamPrep},trim=duration=${clipDur},setpts=PTS-STARTPTS[v1]`,
        `[2:v]${streamPrep},trim=duration=${clipDur},setpts=PTS-STARTPTS[v2]`,
        `[3:v]${streamPrep},trim=duration=${clipDur},setpts=PTS-STARTPTS[v3]`,
        `[v0][v1][v2][v3]concat=n=4:v=1:a=0,format=yuv420p[vout]`,
      ].join(';') + audioPadFilter;
      await execFileAsync(ffmpegStatic, [...baseInputs, '-filter_complex', concatFilter, ...commonOut], { timeout: 180000 });
    }
  };

  let usedAppDemoVideo = false;
  if (hasDemoVideo) {
    try {
      await encodeWithDemo();
      usedAppDemoVideo = true;
    } catch (err) {
      console.warn(`[EditorialReel] Demo video splice failed for ${brandMeta?.id}; falling back to Ken Burns:`, err?.message || err);
      await encodeStaticKenBurns();
    }
  } else {
    await encodeStaticKenBurns();
  }

  return {
    videoPath,
    coverPath,
    framePaths,
    storyBeatPngPath: framePaths[0],
    durationSec: totalDur,
    voiceoverDurationSec: voDurationSec,
    hasVoiceover: Boolean(audioPath),
    captionsBurned,
    voiceProvider,
    usedAppDemoVideo,
    backgroundAsset,
  };
}

/**
 * Renders a fast-paced 9:16 Product Demo Reel (2.5s hook cover -> 6s live inside-app demo.mp4 -> 3s CTA endcard).
 * Gracefully falls back to `renderEditorialMotionReel` when the brand has no `demo.mp4` on disk.
 */
export async function renderProductDemoReel({
  archetypeId = 'cinematic_action_poster',
  creative,
  brandMeta,
  brandProfile = null,
  issueNumber = '01',
  dynamicHeroPaths = [],
  recentBackgroundPaths = null,
  outDir,
  includeVoiceover = true,
  voiceName = 'Aoede',
  preferredTtsModel = null,
  burnCaptions = true,
  platformProfile = 'universal_reel',
  seamlessLoop = true,
}) {
  const demoVideoPath = getBrandDemoVideoPath(brandMeta?.id);
  const hasDemoVideo = Boolean(demoVideoPath && fs.existsSync(demoVideoPath) && fs.statSync(demoVideoPath).size > 30000);
  if (!hasDemoVideo) {
    return renderEditorialMotionReel({
      archetypeId,
      creative,
      brandMeta,
      brandProfile,
      issueNumber,
      dynamicHeroPaths,
      recentBackgroundPaths,
      outDir,
      includeVoiceover,
      voiceName,
      preferredTtsModel,
      burnCaptions,
      platformProfile,
      seamlessLoop,
    });
  }

  fs.mkdirSync(outDir, { recursive: true });
  const coverPath = path.join(outDir, `${brandMeta?.id || 'sentaient'}_demo_cover.png`);
  const hookPngPath = path.join(outDir, 'demo_reel_hook_9x16.png');
  const endcardPngPath = path.join(outDir, 'demo_reel_endcard_9x16.png');
  let backgroundAsset = null;

  const jobs = [
    {
      width: 1080,
      height: 1350,
      outPath: coverPath,
      html: buildEditorialCoverHtml({
        width: 1080,
        height: 1350,
        archetypeId,
        creative,
        brandMeta,
        brandProfile,
        isCarouselCover: false,
        issueNumber,
        dynamicHeroPaths,
        recentBackgroundPaths,
        onSelectHero: (p) => { backgroundAsset = p; },
      }),
    },
    {
      width: 1080,
      height: 1920,
      outPath: hookPngPath,
      html: buildEditorialCoverHtml({
        width: 1080,
        height: 1920,
        archetypeId,
        creative,
        brandMeta,
        brandProfile,
        isCarouselCover: false,
        issueNumber,
        dynamicHeroPaths,
        recentBackgroundPaths,
        platformProfile,
      }),
    },
    {
      width: 1080,
      height: 1920,
      outPath: endcardPngPath,
      html: buildCarouselSlideHtml({
        width: 1080,
        height: 1920,
        archetypeId,
        slideKind: 'endcard',
        slideData: {},
        slideNumber: 3,
        totalSlides: 3,
        creative,
        brandMeta,
        brandProfile,
        issueNumber,
        dynamicHeroPaths,
        platformProfile,
      }),
    },
  ];
  await renderHtmlPagesWithChrome(
    jobs.map((j) => ({ ...j, brandName: brandMeta?.name || 'SentAIent' })),
    dynamicHeroPaths
  );

  let audioPath = null;
  let voiceProvider = null;
  let voDurationSec = 0;
  if (includeVoiceover && creative?.voiceoverScript) {
    try {
      const vo = await synthesizeSpeechSegment({
        text: creative.voiceoverScript,
        voiceName: String(voiceName || 'Aoede'),
        outBasePath: path.join(outDir, 'demo_reel_voiceover'),
        lang: 'en',
        preferredModel: preferredTtsModel,
        seamlessLoop,
      });
      voiceProvider = vo?.provider || null;
      if (
        vo?.audioPath &&
        fs.existsSync(vo.audioPath) &&
        vo.durationSec >= 4 &&
        !vo.usedFallbackAudio &&
        !vo.isRoboticFallback &&
        vo.provider !== 'google_tts'
      ) {
        audioPath = vo.audioPath;
        voDurationSec = vo.durationSec;
      }
    } catch {
      audioPath = null;
    }
  }

  const { hookDur, demoDur, endDur, fade, totalDur, offset1, offset2, loopDissolve } = computeReelTiming({
    audioDurationSec: audioPath ? voDurationSec : 0,
    mode: 'product_demo',
    fade: 0.25,
    seamlessLoop: Boolean(seamlessLoop && audioPath),
  });
  const fps = 24;
  const hookFrames = Math.round(hookDur * fps);
  const endFrames = Math.round(endDur * fps);
  const loopFade = loopDissolve > 0 ? Math.min(loopDissolve, 0.3) : 0;
  const audioPadFilter = audioPath ? `;[3:a:0]apad=whole_dur=${totalDur}[aout]` : '';
  const audioMapTarget = audioPath ? '[aout]' : '3:a:0';
  let captionsAssPath = null;
  let captionsBurned = false;
  if (burnCaptions && audioPath && creative?.voiceoverScript && voDurationSec > 1) {
    try {
      captionsAssPath = path.join(outDir, 'demo_reel_captions.ass');
      fs.writeFileSync(
        captionsAssPath,
        buildReelCaptionsAss({ script: creative.voiceoverScript, durationSec: voDurationSec, width: 1080, height: 1920, platformProfile }),
        'utf-8'
      );
    } catch {
      captionsAssPath = null;
    }
  }
  const buildAssSuffix = (useAss) => (useAss && captionsAssPath ? `,ass='${escapeFfmpegFilterPath(captionsAssPath)}'` : '');

  const videoPath = path.join(outDir, `${brandMeta?.id || 'sentaient'}_product_demo_reel.mp4`);
  const streamPrep = `scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=${fps},format=yuv420p,settb=1/${fps}`;
  const baseInputs = [
    '-y',
    '-loop', '1', '-t', String(hookDur), '-i', hookPngPath,
    '-stream_loop', '-1', '-t', String(demoDur), '-i', demoVideoPath,
    '-loop', '1', '-t', String(Math.round((endDur + loopFade) * 100) / 100), '-i', endcardPngPath,
    ...(audioPath
      ? ['-i', audioPath]
      : ['-f', 'lavfi', '-t', String(totalDur), '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100']),
  ];
  const commonOut = [
    '-map', '[vout]',
    '-map', audioMapTarget,
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-crf', '22',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-movflags', '+faststart',
    '-shortest',
    '-metadata', 'software=SentAIent AutoPilot AI',
    '-metadata', 'artist=SentAIent AutoPilot',
    '-metadata', `comment=AI-assisted synthetic media produced by SentAIent AutoPilot (${AI_PROVENANCE_DIGITAL_SOURCE_TYPE})`,
    videoPath,
  ];
  const encodeDemo = async (useAss = Boolean(captionsAssPath)) => {
    const filterParts = (loopFade > 0
      ? [
          `[0:v]${streamPrep},trim=duration=${hookDur},setpts=PTS-STARTPTS,split=2[v0main][v0loopraw]`,
          `[v0loopraw]trim=duration=${loopFade},setpts=PTS-STARTPTS[v0loop]`,
          `[1:v]${streamPrep},trim=duration=${demoDur},setpts=PTS-STARTPTS[v1]`,
          `[2:v]${streamPrep},trim=duration=${Math.round((endDur + loopFade) * 100) / 100},setpts=PTS-STARTPTS[v2]`,
          `[v0main][v1]xfade=transition=smoothleft:duration=${fade}:offset=${offset1}[x1]`,
          `[x1][v2]xfade=transition=fade:duration=${fade}:offset=${offset2}[x2]`,
          `[x2][v0loop]xfade=transition=fade:duration=${loopFade}:offset=${Math.round(Math.max(1, totalDur - loopFade) * 100) / 100},trim=duration=${totalDur},format=yuv420p${buildAssSuffix(useAss)}[vout]`,
        ]
      : [
          `[0:v]${streamPrep},trim=duration=${hookDur},setpts=PTS-STARTPTS[v0]`,
          `[1:v]${streamPrep},trim=duration=${demoDur},setpts=PTS-STARTPTS[v1]`,
          `[2:v]${streamPrep},trim=duration=${endDur},setpts=PTS-STARTPTS[v2]`,
          `[v0][v1]xfade=transition=smoothleft:duration=${fade}:offset=${offset1}[x1]`,
          `[x1][v2]xfade=transition=fade:duration=${fade}:offset=${offset2},format=yuv420p${buildAssSuffix(useAss)}[vout]`,
        ]).join(';') + audioPadFilter;
    try {
      await execFileAsync(ffmpegStatic, [...baseInputs, '-filter_complex', filterParts, ...commonOut], { timeout: 180000 });
      if (useAss && captionsAssPath) captionsBurned = true;
    } catch (xfadeErr) {
      if (useAss && captionsAssPath) {
        console.warn(`[ProductDemoReel] ASS captions failed for ${brandMeta?.id}; retrying without captions.`);
        return encodeDemo(false);
      }
      console.warn(`[ProductDemoReel] xfade failed for ${brandMeta?.id}; retrying with concat fallback:`, xfadeErr?.message || xfadeErr);
      const concatFilter = [
        `[0:v]${streamPrep},trim=duration=${hookDur},setpts=PTS-STARTPTS[v0]`,
        `[1:v]${streamPrep},trim=duration=${demoDur},setpts=PTS-STARTPTS[v1]`,
        `[2:v]${streamPrep},trim=duration=${endDur},setpts=PTS-STARTPTS[v2]`,
        `[v0][v1][v2]concat=n=3:v=1:a=0,format=yuv420p[vout]`,
      ].join(';') + audioPadFilter;
      await execFileAsync(ffmpegStatic, [...baseInputs, '-filter_complex', concatFilter, ...commonOut], { timeout: 180000 });
    }
  };
  try {
    await encodeDemo();
  } catch (err) {
    console.warn(`[ProductDemoReel] Demo splice failed for ${brandMeta?.id}, falling back to editorial motion reel:`, err?.message || err);
    return renderEditorialMotionReel({
      archetypeId,
      creative,
      brandMeta,
      brandProfile,
      issueNumber,
      dynamicHeroPaths,
      recentBackgroundPaths,
      outDir,
      includeVoiceover,
      voiceName,
      preferredTtsModel,
      burnCaptions,
      platformProfile,
      seamlessLoop,
    });
  }

  return {
    videoPath,
    coverPath,
    framePaths: [hookPngPath, endcardPngPath],
    storyBeatPngPath: hookPngPath,
    durationSec: totalDur,
    voiceoverDurationSec: voDurationSec,
    hasVoiceover: Boolean(audioPath),
    captionsBurned,
    voiceProvider,
    usedAppDemoVideo: true,
    backgroundAsset,
  };
}

/**
 * Dedicated full-height 1080x1920 native Instagram Story layout engine.
 * Maximizes the 1475px safe vertical canvas with giant mobile-legible type (96–122px headlines,
 * 40–46px proof cards, 34px interactive CTAs) across 4 distinct rotating layouts.
 */
export const STORY_LAYOUTS = [
  'story_bold_hook_card',
  'story_vs_split',
  'story_giant_stat',
  'story_question_poll',
];

export function buildNativeStoryHtml({
  creative,
  brandMeta,
  brandProfile = null,
  issueNumber = '01',
  storyLayout = 'auto',
  dynamicHeroPaths = [],
  recentBackgroundPaths = null,
}) {
  const width = 1080;
  const height = 1920;
  const palette = getBrandPalette(brandMeta?.id, brandMeta?.accentHex);
  const dna = loadBrandCreativeDna(brandMeta?.id);
  const headline = String(creative?.coverHeadline || dna?.plainEnglishHooks?.[0] || brandMeta?.name || 'Built for Real Results');
  const rotationSeed = computeRotationSeed(issueNumber, `${headline}:story`);
  const chosenLayout = STORY_LAYOUTS.includes(storyLayout)
    ? storyLayout
    : STORY_LAYOUTS[rotationSeed % STORY_LAYOUTS.length];

  const heroSelection = resolveHeroSelection(brandMeta, brandProfile, 0, {
    dynamicHeroPaths,
    rotationSeed,
    archetypeId: 'cinematic_action_poster',
    slideKind: 'cover',
    headline,
    subheadline: creative?.subheadline || '',
    topicText: creative?.eyebrow || '',
    recentBackgroundPaths,
  });
  const heroUrl = heroSelection.publicUrl;
  const logoUrl = getLogoUrl(brandMeta, brandProfile);
  const brandName = escapeHtml(brandMeta?.name || dna?.name || 'SentAIent');
  const appDescriptor = String(creative?.appDescriptor || dna?.appDescriptor || brandMeta?.category || 'AI Web App');
  const subline = escapeHtml(creative?.subheadline || dna?.featureBenefits?.[0] || brandMeta?.tagline || '');
  const shortDomain = escapeHtml(creative?.shortDomain || 'sentaient.com');
  const ctaVerb = escapeHtml(dna?.ctaVerbs?.[0] || creative?.closingCta || 'TAP TO EXPLORE');
  const heroStat = creative?.heroStat || { value: '24/7 LIVE', label: 'READY NOW' };
  const benefits = (Array.isArray(creative?.featureBenefits) && creative.featureBenefits.length >= 2
    ? creative.featureBenefits
    : Array.isArray(dna?.featureBenefits)
    ? dna.featureBenefits
    : []
  ).slice(0, 2);
  const oldWayText = escapeHtml(creative?.slides?.[1]?.oldWay || 'Slow manual guesswork holding back every decision.');
  const newWayText = escapeHtml(creative?.slides?.[1]?.newWay || benefits[0] || subline);
  const hSize = getHeadlineFontSize(headline, 114, 88, 122);

  const safeHeader = (textColor = '#FFFFFF', accentColor = palette.darkAccent, chipBg = 'rgba(4,9,20,0.92)') => `
    <div style="display:flex;align-items:center;gap:22px;">
      <div style="width:108px;height:108px;border-radius:28px;background:${chipBg};border:3px solid ${accentColor};display:flex;align-items:center;justify-content:center;padding:10px;flex-shrink:0;box-shadow:0 18px 36px rgba(0,0,0,0.34);">
        <img src="${logoUrl}" style="max-width:100%;max-height:100%;object-fit:contain;" alt="" />
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;min-width:0;">
        <div class="grotesk" style="font-size:58px;line-height:0.94;font-weight:700;letter-spacing:-0.03em;color:${textColor};">${brandName}</div>
        <div class="mono" style="font-size:22px;font-weight:700;letter-spacing:0.08em;color:${accentColor};">${escapeHtml(appDescriptor.toUpperCase().slice(0, 34))}</div>
      </div>
    </div>`;

  const ctaBar = (bg, fg, domainColor = '#FFFFFF') => `
    <div style="display:flex;flex-direction:column;gap:18px;align-items:center;text-align:center;">
      <div class="mono" style="width:100%;background:${bg};color:${fg};font-size:34px;font-weight:800;letter-spacing:0.08em;padding:28px 36px;border-radius:999px;box-shadow:0 20px 44px rgba(0,0,0,0.36);">${ctaVerb} →</div>
      <div class="mono" style="font-size:30px;font-weight:700;color:${domainColor};letter-spacing:0.02em;">${shortDomain}</div>
    </div>`;

  const storySz = PLATFORM_SAFE_ZONES.instagram_story;
  const storyPad = `${storySz.top}px ${storySz.right}px ${storySz.bottom}px ${storySz.left}px`;
  let bodyHtml = '';
  if (chosenLayout === 'story_vs_split') {
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#F4F1EA;color:#0B0E14;padding:${storyPad};display:flex;flex-direction:column;justify-content:space-between;">
        <div class="grain"></div>
        ${safeHeader('#0B0E14', palette.paperAccent, '#0B0E14')}
        <div style="display:flex;flex-direction:column;gap:28px;margin:auto 0;">
          <div class="grotesk" style="font-size:${getHeadlineFontSize(headline, 86, 68, 94)}px;line-height:0.96;font-weight:700;letter-spacing:-0.035em;color:#0B0E14;">${escapeHtml(headline)}</div>
          <div style="border-radius:30px;background:#EAE5DA;border:2.5px solid #C8BFB0;border-left:12px solid #DC2626;padding:42px 38px;display:flex;flex-direction:column;gap:20px;">
            <div style="display:inline-flex;align-self:flex-start;background:#DC2626;color:#FFFFFF;padding:12px 26px;border-radius:14px;font-family:'JetBrains Mono',monospace;font-size:34px;font-weight:800;letter-spacing:0.06em;">✕  THE OLD WAY</div>
            <div class="grotesk" style="font-size:44px;line-height:1.2;font-weight:600;color:#111827;">${oldWayText}</div>
          </div>
          <div style="border-radius:30px;background:${palette.floodBg};color:${palette.floodInk};padding:46px 38px;display:flex;flex-direction:column;gap:20px;box-shadow:0 28px 58px ${palette.floodBg}44;">
            <div style="display:inline-flex;align-self:flex-start;background:#FFFFFF;color:${palette.floodBg};padding:12px 26px;border-radius:14px;font-family:'JetBrains Mono',monospace;font-size:36px;font-weight:800;letter-spacing:0.06em;">✓  WITH ${brandName.toUpperCase()}</div>
            <div class="grotesk" style="font-size:46px;line-height:1.16;font-weight:700;">${newWayText}</div>
          </div>
        </div>
        ${ctaBar(palette.floodBg, palette.floodInk, '#0B0E14')}
      </div>`;
  } else if (chosenLayout === 'story_giant_stat') {
    const metricVal = escapeHtml(heroStat.value || '24/7');
    const statSize = String(heroStat.value || '').length <= 6 ? 210 : 148;
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#050A14;color:#FFFFFF;overflow:hidden;">
        <img src="${heroUrl}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:saturate(1.05) brightness(0.42);" alt="" />
        <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(4,9,20,0.82) 0%, rgba(4,9,20,0.45) 48%, rgba(4,9,20,0.94) 100%);"></div>
        <div style="position:relative;width:100%;height:100%;padding:${storyPad};display:flex;flex-direction:column;justify-content:space-between;">
          ${safeHeader('#FFFFFF', palette.darkAccent)}
          <div style="display:flex;flex-direction:column;gap:28px;margin:auto 0;">
            <div class="mono" style="font-size:28px;font-weight:800;letter-spacing:0.18em;color:${palette.darkAccent};">${escapeHtml(heroStat.label || 'LIVE PROOF')}</div>
            <div class="grotesk" style="font-size:${statSize}px;line-height:0.86;font-weight:700;letter-spacing:-0.05em;color:#FFFFFF;text-shadow:0 20px 60px ${palette.darkAccent}55;">${metricVal}</div>
            <div style="width:140px;height:7px;background:${palette.darkAccent};border-radius:99px;"></div>
            <div class="grotesk" style="font-size:${getHeadlineFontSize(headline, 88, 70, 96)}px;line-height:0.96;font-weight:700;color:#FFFFFF;">${escapeHtml(headline)}</div>
            <p style="font-size:40px;line-height:1.34;color:#E2E8F0;font-weight:500;">${subline}</p>
          </div>
          ${ctaBar(palette.darkAccent, pickAccessibleTextColor(palette.darkAccent), '#FFFFFF')}
        </div>
      </div>`;
  } else if (chosenLayout === 'story_question_poll') {
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:${palette.floodBg};color:${palette.floodInk};padding:${storyPad};display:flex;flex-direction:column;justify-content:space-between;">
        <div style="position:absolute;inset:0;background-image:linear-gradient(to right, rgba(255,255,255,0.14) 1px, transparent 1px),linear-gradient(to bottom, rgba(255,255,255,0.14) 1px, transparent 1px);background-size:180px 180px;opacity:0.42;pointer-events:none;"></div>
        <div style="position:relative;">${safeHeader(palette.floodInk, palette.floodAccent, '#0B0E14')}</div>
        <div style="position:relative;display:flex;flex-direction:column;gap:34px;margin:auto 0;">
          <div class="mono" style="display:inline-flex;align-self:flex-start;background:rgba(0,0,0,0.28);padding:12px 24px;border-radius:999px;font-size:24px;font-weight:800;letter-spacing:0.14em;color:${palette.floodAccent};">QUICK QUESTION</div>
          <div class="grotesk" style="font-size:${hSize}px;line-height:0.95;font-weight:700;letter-spacing:-0.038em;">${escapeHtml(headline)}</div>
          <div style="display:flex;flex-direction:column;gap:20px;">
            <div style="background:rgba(255,255,255,0.16);border:2px solid rgba(255,255,255,0.42);border-radius:26px;padding:34px 36px;font-size:38px;line-height:1.26;font-weight:700;">A) Keep using slow manual tools</div>
            <div style="background:#FFFFFF;color:#0B0E14;border-radius:26px;padding:34px 36px;font-size:40px;line-height:1.26;font-weight:800;box-shadow:0 20px 44px rgba(0,0,0,0.24);">B) Switch to ${brandName} →</div>
          </div>
          <p style="font-size:36px;line-height:1.34;font-weight:500;opacity:0.95;">${subline}</p>
        </div>
        <div style="position:relative;">${ctaBar('#FFFFFF', '#0B0E14', palette.floodInk)}</div>
      </div>`;
  } else {
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#030712;color:#FFFFFF;overflow:hidden;">
        <img src="${heroUrl}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 30%;filter:contrast(1.08) saturate(1.16);" alt="" />
        <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(2,6,18,0.82) 0%, rgba(2,6,18,0.14) 26%, rgba(2,6,18,0.20) 48%, rgba(2,6,18,0.88) 72%, rgba(2,6,18,0.97) 100%);"></div>
        <div style="position:relative;width:100%;height:100%;padding:${storyPad};display:flex;flex-direction:column;justify-content:space-between;">
          ${safeHeader('#FFFFFF', palette.darkAccent)}
          <div style="display:flex;flex-direction:column;gap:28px;">
            <div class="grotesk" style="font-size:${hSize}px;line-height:0.92;font-weight:700;letter-spacing:-0.04em;color:#FFFFFF;text-shadow:0 16px 46px rgba(0,0,0,0.85);">
              ${renderAccentedHeadline(headline, String(creative?.accentPhrase || ''), 'italic', palette.darkAccent)}
            </div>
            <div style="background:rgba(6,12,24,0.88);border:2px solid ${palette.darkAccent}88;border-radius:28px;padding:34px 36px;display:flex;flex-direction:column;gap:18px;box-shadow:0 24px 52px rgba(0,0,0,0.45);">
              <div style="font-size:40px;line-height:1.28;font-weight:600;color:#F8FAFC;">${subline}</div>
              ${benefits[0] ? `<div style="border-top:1.5px solid rgba(255,255,255,0.22);padding-top:18px;font-size:36px;line-height:1.28;font-weight:700;color:${palette.darkAccent};">✓ ${escapeHtml(benefits[0])}</div>` : ''}
            </div>
            ${ctaBar(palette.darkAccent, pickAccessibleTextColor(palette.darkAccent), '#FFFFFF')}
          </div>
        </div>
      </div>`;
  }

  return {
    layout: chosenLayout,
    backgroundAsset: heroSelection.path,
    html: `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
${getBaseFontHead()}
<style>${getSharedStyles(width, height)}</style>
</head>
<body>
<div style="position:relative;width:${width}px;height:${height}px;overflow:hidden;">
${bodyHtml}
${renderAutopilotCreditStamp({ isLightBg: chosenLayout === 'story_vs_split', isStory: true, brandId: brandMeta?.id })}
</div>
</body>
</html>`,
  };
}

/**
 * Renders a crisp 1080x1920 (9:16) JPEG Instagram Story asset.
 * Uses the dedicated full-height native Story engine (`buildNativeStoryHtml`) by default
 * so text is massive and effortlessly readable across the entire mobile screen.
 */
export async function renderEditorialStory({
  archetypeId = 'editorial_ivory_magazine',
  creative,
  brandMeta,
  brandProfile = null,
  issueNumber = '01',
  storyLayout = 'auto',
  dynamicHeroPaths = [],
  recentBackgroundPaths = null,
  outDir,
  source9x16PngPath = null,
  reuseReelFrame = false,
}) {
  fs.mkdirSync(outDir, { recursive: true });
  const storyPath = path.join(outDir, `${brandMeta?.id || 'sentaient'}_story_9x16.jpg`);

  if (reuseReelFrame && source9x16PngPath && fs.existsSync(source9x16PngPath)) {
    await sharp(source9x16PngPath)
      .resize(1080, 1920, { fit: 'cover', position: 'center' })
      .jpeg({ quality: 92, mozjpeg: true })
      .toFile(storyPath);
    return { storyPath, reusedFrame: true, storyLayout: 'reel_frame' };
  }

  const tmpPngPath = path.join(outDir, `${brandMeta?.id || 'sentaient'}_story_9x16.tmp.png`);
  let renderedLayout = storyLayout;
  let backgroundAsset = null;
  try {
    const built = buildNativeStoryHtml({
      creative,
      brandMeta,
      brandProfile,
      issueNumber,
      storyLayout,
      dynamicHeroPaths,
      recentBackgroundPaths,
    });
    renderedLayout = built.layout;
    backgroundAsset = built.backgroundAsset;
    await renderHtmlPagesWithChrome([{ html: built.html, width: 1080, height: 1920, outPath: tmpPngPath }], dynamicHeroPaths);
    await sharp(tmpPngPath)
      .resize(1080, 1920, { fit: 'cover', position: 'center' })
      .jpeg({ quality: 92, mozjpeg: true })
      .toFile(storyPath);
    await embedAiProvenanceImageMetadata(storyPath, { brandName: brandMeta?.name || 'SentAIent' });
  } finally {
    try {
      if (fs.existsSync(tmpPngPath)) fs.unlinkSync(tmpPngPath);
    } catch {
      // Non-fatal temp cleanup
    }
  }

  return { storyPath, reusedFrame: false, storyLayout: renderedLayout, backgroundAsset };
}

/**
 * Composes an Instagram-style multi-column contact sheet so grid aesthetics
 * can be visually verified in a single glance.
 */
export async function renderGridContactSheet({
  imagePaths = [],
  cols = 3,
  tileWidth = 360,
  tileHeight = 450,
  gutter = 8,
  bgColor = '#FFFFFF',
  outPath,
}) {
  const valid = imagePaths.filter((p) => p && fs.existsSync(p));
  if (valid.length === 0) throw new Error('No valid images for contact sheet.');
  const rows = Math.ceil(valid.length / cols);
  const canvasW = cols * tileWidth + (cols + 1) * gutter;
  const canvasH = rows * tileHeight + (rows + 1) * gutter;

  const composites = [];
  for (let i = 0; i < valid.length; i += 1) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const buf = await sharp(valid[i])
      .resize(tileWidth, tileHeight, { fit: 'cover', position: 'center' })
      .png()
      .toBuffer();
    composites.push({
      input: buf,
      left: gutter + col * (tileWidth + gutter),
      top: gutter + row * (tileHeight + gutter),
    });
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await sharp({
    create: { width: canvasW, height: canvasH, channels: 4, background: bgColor },
  })
    .composite(composites)
    .png()
    .toFile(outPath);
  return outPath;
}

/**
 * Renders a crisp, safe-zone-compliant 9:16 (or 4:5 cover) beat frame featuring an
 * audience-matched Avatar (Everyday UGC, Founder, BTS Team Employee, Dual Skit, or 4-Voice Council).
 */
export function buildAvatarReelBeatHtml({
  width = 1080,
  height = 1920,
  beatKind = 'hook',
  postFormat = 'ugc_avatar_reel',
  cast = null,
  creative = {},
  brandMeta = {},
  brandProfile = null,
  platformProfile = 'universal_reel',
  seatIndex = 0,
  dynamicHeroPaths = [],
  recentBackgroundPaths = null,
} = {}) {
  const palette = getBrandPalette(brandMeta?.id, brandMeta?.accentHex);
  const dna = loadBrandCreativeDna(brandMeta?.id);
  const activeCast = cast || castAvatarForFormat({ brandId: brandMeta?.id, postFormat });
  const isCouncil = postFormat === 'council_debate_reel' && Array.isArray(activeCast.seats) && activeCast.seats.length > 0;
  const activeSeat = isCouncil ? activeCast.seats[seatIndex % activeCast.seats.length] : null;
  const isSecondarySpeaker = beatKind === 'skit_reply' && activeCast.secondary;
  const speaker = activeSeat?.avatar || (isSecondarySpeaker ? activeCast.secondary : activeCast.primary);
  const accentHex = activeSeat?.accentHex || palette.darkAccent || '#22D3EE';
  const isTall = height >= 1600;
  const sz = PLATFORM_SAFE_ZONES[platformProfile] || PLATFORM_SAFE_ZONES.universal_reel;
  const pad = isTall
    ? `${sz.top}px ${sz.right}px ${sz.bottom}px ${sz.left}px`
    : '76px 68px 80px 68px';

  const heroSel = resolveHeroSelection(brandMeta, brandProfile, seatIndex, {
    dynamicHeroPaths,
    rotationSeed: seatIndex + 3,
    archetypeId: 'cinematic_action_poster',
    slideKind: 'cover',
    headline: creative?.coverHeadline || brandMeta?.name || '',
    recentBackgroundPaths,
  });
  const bgUrl = heroSel?.publicUrl || '';
  const logoUrl = getLogoUrl(
    { ...brandMeta, logoAsset: brandMeta?.logoAsset || dna?.logoAsset || 'public/sentaient_logo_final.png' },
    brandProfile
  );
  const avatarPublicUrl = speaker?.thumbAsset ? `/${speaker.thumbAsset.replace(/^\/+/, '')}` : '';

  const badgeText = isCouncil
    ? `4-VOICE COUNCIL • SEAT ${seatIndex + 1}/4 • ${String(activeSeat?.role || '').toUpperCase()}`
    : postFormat === 'dual_avatar_skit_reel'
      ? (isSecondarySpeaker ? 'LIVE PROOF • RESPONSE' : 'SKEPTIC QUESTION')
      : activeCast.badgeLabel || 'REAL USE CASE';

  const defaultHeadline = String(creative?.coverHeadline || brandMeta?.name || '').trim();
  const slides = Array.isArray(creative?.slides) ? creative.slides : [];
  let beatHeadline = defaultHeadline;
  let beatBody = String(creative?.subheadline || dna?.featureBenefits?.[0] || brandMeta?.tagline || '').trim();
  if (beatKind === 'proof') {
    beatHeadline = String(slides[0]?.headline || 'How It Actually Works').trim();
    beatBody = String(slides[0]?.body || beatBody).trim();
  } else if (beatKind === 'cta') {
    beatHeadline = String(slides[2]?.headline || `Try ${brandMeta?.name || 'It'} Live Today`).trim();
    beatBody = String(slides[2]?.takeaway || creative?.closingCta || dna?.ctaVerbs?.[0] || 'Explore live in your browser').trim();
  } else if (beatKind === 'skit_reply') {
    beatHeadline = String(slides[1]?.newWay || slides[0]?.headline || 'Zero download—open it right now').trim();
    beatBody = String(slides[1]?.body || beatBody).trim();
  } else if (beatKind === 'council_seat') {
    const seatCopy = [
      { h: defaultHeadline, b: beatBody },
      { h: String(slides[0]?.headline || 'What Matters Right Now'), b: String(slides[0]?.body || beatBody) },
      { h: String(slides[1]?.oldWay || 'Where Old Playbooks Fail'), b: String(slides[1]?.newWay || beatBody) },
      { h: String(slides[2]?.headline || 'Who Wins This Shift?'), b: String(slides[2]?.takeaway || 'Drop 1, 2, 3, or 4 in comments.') },
    ][seatIndex % 4];
    beatHeadline = seatCopy.h;
    beatBody = seatCopy.b;
  }

  const brandName = escapeHtml(brandMeta?.name || dna?.name || 'SentAIent');
  const speakerName = escapeHtml(speaker?.shortName || speaker?.name || 'Presenter');
  const speakerRole = escapeHtml(speaker?.roleTitle || (activeSeat?.role ? `${activeSeat.role} Seat` : ''));
  const shortDomain = escapeHtml(creative?.shortDomain || 'sentaient.com');
  const avatarSize = isTall ? 390 : 320;
  const hSize = isTall ? getHeadlineFontSize(beatHeadline, 54, 38, 60) : getHeadlineFontSize(beatHeadline, 56, 40, 62);

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: ${width}px; height: ${height}px; overflow: hidden; background: #050811; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Helvetica, Arial, sans-serif; color: #f8fafc; }
  .bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.28; filter: blur(6px) saturate(1.2); transform: scale(1.06); }
  .scrim { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(5,8,17,0.88) 0%, rgba(5,8,17,0.72) 45%, rgba(5,8,17,0.94) 100%); }
  .glow { position: absolute; width: 680px; height: 680px; border-radius: 50%; top: ${isTall ? 300 : 120}px; left: 50%; transform: translateX(-50%); background: radial-gradient(circle, ${accentHex}44 0%, transparent 68%); }
  .safe { position: relative; z-index: 2; width: 100%; height: 100%; padding: ${pad}; display: flex; flex-direction: column; justify-content: space-between; gap: 20px; }
  .top { display: flex; align-items: center; justify-content: space-between; gap: 14px; }
  .brand { display: flex; align-items: center; gap: 12px; }
  .logo-box { width: 54px; height: 54px; border-radius: 14px; background: rgba(6,11,24,0.92); border: 2px solid ${accentHex}; display: flex; align-items: center; justify-content: center; padding: 7px; }
  .logo-box img { max-width: 100%; max-height: 100%; object-fit: contain; }
  .brand-name { font-size: 26px; font-weight: 800; letter-spacing: -0.02em; }
  .pill { display: inline-flex; align-items: center; padding: 9px 16px; border-radius: 999px; font-size: 14px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; background: ${accentHex}22; border: 2px solid ${accentHex}; color: ${accentHex}; white-space: nowrap; }
  .stage { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 18px; margin: auto 0; }
  .portrait-ring { width: ${avatarSize}px; height: ${avatarSize}px; border-radius: 44px; padding: 7px; background: linear-gradient(145deg, ${accentHex}, rgba(255,255,255,0.22)); box-shadow: 0 28px 64px rgba(0,0,0,0.58); }
  .portrait-inner { width: 100%; height: 100%; border-radius: 36px; overflow: hidden; background: #0f172a; }
  .portrait-inner img { width: 100%; height: 100%; object-fit: cover; object-position: center 12%; transform: scale(1.16); }
  .lower-third { display: inline-flex; align-items: center; gap: 9px; padding: 9px 20px; border-radius: 999px; background: rgba(15,23,42,0.92); border: 1.5px solid rgba(255,255,255,0.18); font-size: 20px; }
  .lt-name { font-weight: 800; color: #ffffff; }
  .lt-dot { color: ${accentHex}; font-weight: 900; }
  .lt-role { font-weight: 600; color: #cbd5e1; }
  .headline { font-size: ${hSize}px; line-height: 1.05; font-weight: 900; letter-spacing: -0.03em; color: #ffffff; max-width: 100%; text-wrap: balance; }
  .body { font-size: ${isTall ? 26 : 24}px; line-height: 1.32; font-weight: 500; color: #e2e8f0; max-width: 96%; }
  .footer { display: flex; align-items: center; justify-content: space-between; border-top: 1px solid rgba(255,255,255,0.16); padding-top: 14px; }
  .cta { font-size: 20px; font-weight: 800; color: ${accentHex}; letter-spacing: 0.04em; text-transform: uppercase; }
  .stamp { font-size: 15px; font-weight: 700; color: rgba(203,213,225,0.68); letter-spacing: 0.1em; text-transform: uppercase; }
</style>
</head>
<body>
  ${bgUrl ? `<img class="bg" src="${bgUrl}" alt="" />` : ''}
  <div class="scrim"></div>
  <div class="glow"></div>
  <div class="safe">
    <div class="top">
      <div class="brand">
        <div class="logo-box"><img src="${logoUrl}" alt="" /></div>
        <div class="brand-name">${brandName}</div>
      </div>
      <div class="pill">${escapeHtml(badgeText)}</div>
    </div>
    <div class="stage">
      <div class="portrait-ring">
        <div class="portrait-inner">
          ${avatarPublicUrl ? `<img src="${avatarPublicUrl}" alt="${speakerName}" />` : ''}
        </div>
      </div>
      <div class="lower-third">
        <span class="lt-name">${speakerName}</span>
        <span class="lt-dot">•</span>
        <span class="lt-role">${speakerRole}</span>
      </div>
      <div class="headline">${escapeHtml(beatHeadline)}</div>
      <div class="body">${escapeHtml(beatBody)}</div>
    </div>
    <div class="footer">
      <div class="cta">${beatKind === 'cta' ? `VISIT ${shortDomain} →` : shortDomain}</div>
      <div class="stamp">BY AUTOPILOT</div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Renders an Avatar-Led 9:16 Reel (UGC Problem->Relief, Founder Dispatch,
 * Behind-the-Scenes Team, Dual-Avatar Skit, or 4-Voice AI Council Debate).
 * Automatically cuts to the brand's live 16s in-app demo.mp4 when available.
 */
export async function renderAvatarLedReel({
  postFormat = 'ugc_avatar_reel',
  archetypeId = 'cinematic_action_poster',
  creative = {},
  brandMeta = {},
  brandProfile = null,
  issueNumber = '01',
  dynamicHeroPaths = [],
  recentBackgroundPaths = null,
  outDir,
  cast = null,
  includeVoiceover = true,
  preferredTtsModel = null,
  burnCaptions = true,
  platformProfile = 'universal_reel',
  seamlessLoop = true,
} = {}) {
  const activeCast = cast || castAvatarForFormat({ brandId: brandMeta?.id, postFormat });
  fs.mkdirSync(outDir, { recursive: true });
  const coverPath = path.join(outDir, `${brandMeta?.id || 'sentaient'}_${postFormat}_cover.png`);
  const isCouncil = postFormat === 'council_debate_reel';
  const isSkit = postFormat === 'dual_avatar_skit_reel';
  const demoVideoPath = !isCouncil ? getBrandDemoVideoPath(brandMeta?.id) : null;
  const hasDemoVideo = Boolean(demoVideoPath && fs.existsSync(demoVideoPath) && fs.statSync(demoVideoPath).size > 30000);

  const jobs = [
    {
      width: 1080,
      height: 1350,
      outPath: coverPath,
      brandName: brandMeta?.name || 'SentAIent',
      html: buildAvatarReelBeatHtml({
        width: 1080,
        height: 1350,
        beatKind: isCouncil ? 'council_seat' : 'hook',
        postFormat,
        cast: activeCast,
        creative,
        brandMeta,
        brandProfile,
        platformProfile,
        seatIndex: 0,
        dynamicHeroPaths,
        recentBackgroundPaths,
      }),
    },
  ];

  const beatPaths = [];
  if (isCouncil) {
    for (let s = 0; s < 4; s += 1) {
      const bp = path.join(outDir, `avatar_beat_${s + 1}.png`);
      beatPaths.push(bp);
      jobs.push({
        width: 1080,
        height: 1920,
        outPath: bp,
        brandName: brandMeta?.name || 'SentAIent',
        html: buildAvatarReelBeatHtml({
          width: 1080,
          height: 1920,
          beatKind: 'council_seat',
          postFormat,
          cast: activeCast,
          creative,
          brandMeta,
          brandProfile,
          platformProfile,
          seatIndex: s,
          dynamicHeroPaths,
          recentBackgroundPaths,
        }),
      });
    }
  } else {
    const kinds = hasDemoVideo
      ? ['hook', 'cta']
      : isSkit
        ? ['hook', 'skit_reply', 'cta']
        : ['hook', 'proof', 'cta'];
    for (let i = 0; i < kinds.length; i += 1) {
      const bp = path.join(outDir, `avatar_beat_${i + 1}.png`);
      beatPaths.push(bp);
      jobs.push({
        width: 1080,
        height: 1920,
        outPath: bp,
        brandName: brandMeta?.name || 'SentAIent',
        html: buildAvatarReelBeatHtml({
          width: 1080,
          height: 1920,
          beatKind: kinds[i],
          postFormat,
          cast: activeCast,
          creative,
          brandMeta,
          brandProfile,
          platformProfile,
          seatIndex: i,
          dynamicHeroPaths,
          recentBackgroundPaths,
        }),
      });
    }
  }

  await renderHtmlPagesWithChrome(jobs, dynamicHeroPaths);

  let audioPath = null;
  let voiceProvider = null;
  let voDurationSec = 0;
  const chosenVoice = activeCast?.primary?.voiceName || 'Aoede';
  if (includeVoiceover && creative?.voiceoverScript) {
    try {
      const vo = await synthesizeSpeechSegment({
        text: creative.voiceoverScript,
        voiceName: String(chosenVoice),
        outBasePath: path.join(outDir, `${postFormat}_voiceover`),
        lang: 'en',
        preferredModel: preferredTtsModel,
        seamlessLoop,
      });
      voiceProvider = vo?.provider || null;
      if (
        vo?.audioPath &&
        fs.existsSync(vo.audioPath) &&
        vo.durationSec >= 4 &&
        !vo.usedFallbackAudio &&
        !vo.isRoboticFallback &&
        vo.provider !== 'google_tts'
      ) {
        audioPath = vo.audioPath;
        voDurationSec = vo.durationSec;
      }
    } catch {
      audioPath = null;
    }
  }

  const fps = 24;
  const fade = 0.25;
  const videoPath = path.join(outDir, `${brandMeta?.id || 'sentaient'}_${postFormat}.mp4`);
  const streamPrep = `scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=${fps},format=yuv420p,settb=1/${fps}`;
  let totalDur = 14.0;
  let inputs = [];
  let filterComplex = '';
  let audioInputIdx = 0;

  if (hasDemoVideo && beatPaths.length === 2) {
    const timing = computeReelTiming({
      audioDurationSec: audioPath ? voDurationSec : 0,
      mode: 'product_demo',
      fade,
      seamlessLoop: Boolean(seamlessLoop && audioPath),
    });
    const hookDur = Math.max(3.0, timing.hookDur);
    const demoDur = Math.max(7.0, timing.demoDur);
    const endDur = Math.max(3.0, timing.endDur);
    totalDur = Math.round((hookDur + demoDur + endDur - fade * 2) * 100) / 100;
    const o1 = Math.round((hookDur - fade) * 100) / 100;
    const o2 = Math.round((hookDur + demoDur - fade * 2) * 100) / 100;
    audioInputIdx = 3;
    inputs = [
      '-y',
      '-loop', '1', '-t', String(hookDur), '-i', beatPaths[0],
      '-stream_loop', '-1', '-t', String(demoDur), '-i', demoVideoPath,
      '-loop', '1', '-t', String(endDur), '-i', beatPaths[1],
      ...(audioPath
        ? ['-i', audioPath]
        : ['-f', 'lavfi', '-t', String(totalDur), '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100']),
    ];
    filterComplex = [
      `[0:v]${streamPrep},trim=duration=${hookDur},setpts=PTS-STARTPTS[v0]`,
      `[1:v]${streamPrep},trim=duration=${demoDur},setpts=PTS-STARTPTS[v1]`,
      `[2:v]${streamPrep},trim=duration=${endDur},setpts=PTS-STARTPTS[v2]`,
      `[v0][v1]xfade=transition=smoothleft:duration=${fade}:offset=${o1}[x1]`,
      `[x1][v2]xfade=transition=fade:duration=${fade}:offset=${o2},format=yuv420p[vout]`,
    ].join(';');
  } else {
    const n = beatPaths.length;
    const targetDur = audioPath ? Math.max(11.0, Math.min(35.0, voDurationSec + 0.6)) : n * 3.6;
    const segDur = Math.round(((targetDur + fade * (n - 1)) / n) * 100) / 100;
    totalDur = Math.round((segDur * n - fade * (n - 1)) * 100) / 100;
    audioInputIdx = n;
    inputs = ['-y'];
    const parts = [];
    for (let i = 0; i < n; i += 1) {
      inputs.push('-loop', '1', '-t', String(segDur), '-i', beatPaths[i]);
      parts.push(`[${i}:v]${streamPrep},trim=duration=${segDur},setpts=PTS-STARTPTS[v${i}]`);
    }
    inputs.push(
      ...(audioPath
        ? ['-i', audioPath]
        : ['-f', 'lavfi', '-t', String(totalDur), '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100'])
    );
    let last = 'v0';
    for (let i = 1; i < n; i += 1) {
      const out = i === n - 1 ? 'vout' : `x${i}`;
      const off = Math.round((segDur * i - fade * i) * 100) / 100;
      parts.push(`[${last}][v${i}]xfade=transition=${i % 2 === 1 ? 'smoothleft' : 'fade'}:duration=${fade}:offset=${off}${i === n - 1 ? ',format=yuv420p' : ''}[${out}]`);
      last = out;
    }
    filterComplex = parts.join(';');
  }

  let captionsAssPath = null;
  let captionsBurned = false;
  if (burnCaptions && audioPath && creative?.voiceoverScript && voDurationSec > 1) {
    try {
      captionsAssPath = path.join(outDir, `${postFormat}_captions.ass`);
      fs.writeFileSync(
        captionsAssPath,
        buildReelCaptionsAss({ script: creative.voiceoverScript, durationSec: voDurationSec, width: 1080, height: 1920, platformProfile }),
        'utf-8'
      );
      filterComplex = filterComplex.replace(/\[vout\]$/, `,ass='${escapeFfmpegFilterPath(captionsAssPath)}'[vout]`);
      captionsBurned = true;
    } catch {
      captionsBurned = false;
    }
  }

  const audioMap = audioPath ? `[aout]` : `${audioInputIdx}:a:0`;
  const audioPad = audioPath ? `;[${audioInputIdx}:a:0]apad=whole_dur=${totalDur}[aout]` : '';
  await execFileAsync(
    ffmpegStatic,
    [
      ...inputs,
      '-filter_complex', `${filterComplex}${audioPad}`,
      '-map', '[vout]',
      '-map', audioMap,
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-crf', '22',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-movflags', '+faststart',
      '-shortest',
      '-metadata', 'software=SentAIent AutoPilot AI',
      '-metadata', 'artist=SentAIent AutoPilot',
      '-metadata', `comment=AI-assisted avatar reel produced by SentAIent AutoPilot (${AI_PROVENANCE_DIGITAL_SOURCE_TYPE})`,
      videoPath,
    ],
    { timeout: 150000 }
  );

  return {
    coverPath,
    videoPath,
    storyBeatPngPath: beatPaths[0] || coverPath,
    durationSec: totalDur,
    voiceoverDurationSec: voDurationSec,
    hasVoiceover: Boolean(audioPath),
    voiceProvider,
    captionsBurned,
    usedAppDemoVideo: hasDemoVideo,
    backgroundAsset: null,
    castMeta: {
      castType: activeCast.castType,
      primaryAvatarId: activeCast.primary?.id || null,
      primaryAvatarName: activeCast.primary?.shortName || activeCast.primary?.name || null,
      voiceName: chosenVoice,
      secondaryAvatarId: activeCast.secondary?.id || null,
      seatCount: activeCast.seats?.length || 0,
    },
  };
}
