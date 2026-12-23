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
  'editorial_carousel',
  'editorial_poster',
  'editorial_motion_reel',
];

export const EDITORIAL_ARCHETYPES = [
  {
    id: 'cinematic_action_poster',
    label: 'Cinematic Action Poster',
    polarity: 'cinema',
    fullBleedPhoto: true,
    description: '100% full-bleed key-art poster with atmospheric scrim, bottom-anchored display type, and movie-poster impact.',
  },
  {
    id: 'game_hud_keyart',
    label: 'Game HUD Key Art',
    polarity: 'dark',
    fullBleedPhoto: true,
    description: 'Full-bleed AAA game box-art composition with subtle corner reticles and crisp live telemetry chips.',
  },
  {
    id: 'editorial_magazine_cover',
    label: 'Editorial Magazine Cover',
    polarity: 'cinema',
    fullBleedPhoto: true,
    description: 'Glossy feature-magazine cover (Outside / Wired energy) layered over full-bleed photography.',
  },
  {
    id: 'editorial_ivory_magazine',
    label: 'Editorial Ivory Magazine',
    polarity: 'light',
    fullBleedPhoto: false,
    description: 'Warm fine-art paper stock, oversized editorial serif headline, machined photo inset.',
  },
  {
    id: 'swiss_color_flood',
    label: 'Swiss Color Flood',
    polarity: 'color',
    fullBleedPhoto: false,
    description: 'Full-bleed saturated pigment canvas, architectural Swiss grid, monumental center type.',
  },
  {
    id: 'sculptural_data_poster',
    label: 'Sculptural Data Poster',
    polarity: 'dark',
    fullBleedPhoto: false,
    description: 'Obsidian studio backdrop, massive metallic hero stat, domain-specific procedural vector art.',
  },
  {
    id: 'split_editorial_diptych',
    label: 'Split Editorial Diptych',
    polarity: 'hybrid',
    fullBleedPhoto: true,
    description: 'Full-bleed vivid artwork above, razor-sharp solid alabaster editorial spread below.',
  },
  {
    id: 'monolith_hardware_frame',
    label: 'Monolith Hardware Frame',
    polarity: 'dark',
    fullBleedPhoto: true,
    description: 'Architectural midnight studio with overhead softbox & double-bezel floating hero display.',
  },
  {
    id: 'bold_manifesto_quote',
    label: 'Bold Manifesto Quote',
    polarity: 'light',
    fullBleedPhoto: false,
    description: 'Warm chalk poster with contrarian headline, brand highlighter ribbon, minimalist colophon.',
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
  antiRepeatWindow = 3,
  alternateLightDarkPolarity = true,
} = {}) {
  const published = (ledgerEntries || [])
    .filter((e) => !e.dryRun && (e.status === 'published' || e.status === 'partial'))
    .sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')));

  const windowSize = Math.max(1, Math.min(5, Math.round(Number(antiRepeatWindow) || 3)));
  const recent = published.slice(0, windowSize);
  const recentArchetypes = new Set(recent.map((e) => e.visualArchetype).filter(Boolean));
  const lastPolarity = recent[0]?.colorPolarity || 'dark'; // Prior legacy posts were all dark!
  const lastFormat = recent[0]?.postFormat || null;

  const dna = loadBrandCreativeDna(brandId);
  const bannedSet = new Set((dna.bannedArchetypes || []).map((x) => String(x).toLowerCase()));
  const dnaAllowedSet = new Set((dna.allowedArchetypes || []).map((x) => String(x).toLowerCase()));

  const allowedSet =
    Array.isArray(enabledArchetypes) && enabledArchetypes.length > 0
      ? new Set(enabledArchetypes.map((x) => String(x).toLowerCase()))
      : null;

  // Enforce Brand Creative DNA first (blocks PDF/text-only slides for gaming/visual/survival brands!)
  let archetypePool = EDITORIAL_ARCHETYPES.filter((a) => !bannedSet.has(a.id) && dnaAllowedSet.has(a.id));
  if (archetypePool.length === 0) {
    archetypePool = EDITORIAL_ARCHETYPES.filter((a) => !bannedSet.has(a.id));
  }
  if (allowedSet) {
    const intersected = archetypePool.filter((a) => allowedSet.has(a.id));
    if (intersected.length > 0) archetypePool = intersected;
  }
  const activeArchetypes = archetypePool.length > 0 ? archetypePool : EDITORIAL_ARCHETYPES;

  // Format selection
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
  };

  let postFormat = formatAliases[normalizedFormatOverride] || null;
  if (!postFormat) {
    if (dna?.defaultFormat && POST_FORMATS.includes(dna.defaultFormat)) {
      postFormat = dna.defaultFormat;
    } else {
      const idx = lastFormat ? POST_FORMATS.indexOf(lastFormat) : -1;
      postFormat = POST_FORMATS[(idx + 1) % POST_FORMATS.length];
    }
  }

  // Archetype selection — honor explicit override only if not banned by Brand Creative DNA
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

  const avoidDark = alternateLightDarkPolarity && lastPolarity === 'dark' && !dna.requireFullBleedVisual;
  const eligible = activeArchetypes.filter((a) => !recentArchetypes.has(a.id));
  const baseEligible = eligible.length > 0 ? eligible : activeArchetypes;
  const polarityMatched = alternateLightDarkPolarity
    ? avoidDark
      ? baseEligible.filter((a) => a.polarity !== 'dark')
      : baseEligible.filter((a) => a.polarity === 'dark' || a.polarity === 'color' || a.polarity === 'cinema')
    : baseEligible;

  const pool = polarityMatched.length > 0 ? polarityMatched : baseEligible;

  // Deterministic spread using published count + brand hash so consecutive brands feel distinct
  const brandHash = [...String(brandId || 'sentaient')].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const chosen = pool[(published.length + brandHash) % pool.length];

  return {
    postFormat,
    archetypeId: chosen.id,
    archetypeLabel: chosen.label,
    colorPolarity: chosen.polarity,
    palette: getBrandPalette(brandId),
    fullBleedRequired: Boolean(dna.requireFullBleedVisual),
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

function getHeroUrl(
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
  } = {}
) {
  const validDynamic = Array.isArray(dynamicHeroPaths)
    ? dynamicHeroPaths.filter((p) => p && fs.existsSync(p))
    : [];
  // Keep dynamic AI art on cover slides; let interior feature/proof beats showcase real app demos & 3D worlds
  const isInteriorProofBeat = slideIndex >= 1 && (slideKind === 'shift' || slideKind === 'contrast' || slideKind === 'edge');
  if (validDynamic.length > 0 && !isInteriorProofBeat) {
    const dIdx = Math.abs(Math.round(Number(slideIndex) || 0)) % validDynamic.length;
    return `/dynamic/${dIdx}`;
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
  });
  return picked.publicUrl;
}

function getLogoUrl(brandMeta, brandProfile) {
  const rel = brandProfile?.assets?.logoAsset || brandMeta?.logoAsset || 'public/sentaient_logo_final.png';
  const cleanRel = String(rel).replace(/^public\//, '').replace(/^\/+/, '');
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
}) {
  const safeBorder = chipBorder || `2.5px solid ${accentColor}`;
  const safeDesc = escapeHtml(String(appDescriptor || '').toUpperCase().slice(0, 44));
  return `
    <div style="display:flex;align-items:center;gap:20px;min-width:0;">
      <div style="width:${logoSize}px;height:${logoSize}px;border-radius:26px;background:${chipBg};border:${safeBorder};display:flex;align-items:center;justify-content:center;padding:8px;flex-shrink:0;box-shadow:0 18px 38px rgba(0,0,0,0.38);">
        <img src="${logoUrl}" style="max-width:100%;max-height:100%;object-fit:contain;display:block;" alt="" />
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;min-width:0;">
        <div class="grotesk" style="font-size:${nameSize}px;line-height:0.94;font-weight:700;letter-spacing:-0.03em;color:${textColor};text-shadow:0 4px 18px rgba(0,0,0,0.36);">${brandName}</div>
        ${safeDesc ? `<div class="mono" style="font-size:20px;line-height:1.18;font-weight:700;letter-spacing:0.08em;color:${accentColor};">${safeDesc}</div>` : ''}
      </div>
    </div>`;
}

function renderBillboardFooter({ shortDomain, ctaVerb, domainColor, accentColor, ctaTextColor = null, borderColor = 'rgba(255,255,255,0.28)', ctaBg = null }) {
  const btnBg = ctaBg || accentColor;
  const safeCtaText = ctaTextColor || pickAccessibleTextColor(btnBg);
  const isLightDomain = domainColor && /^#f|^#e|#fff/i.test(String(domainColor).trim());
  const domainShadow = isLightDomain ? 'text-shadow:0 2px 12px rgba(0,0,0,0.55);' : '';
  return `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:18px;border-top:2px solid ${borderColor};padding-top:18px;">
      <div class="mono" style="font-size:28px;font-weight:700;letter-spacing:-0.01em;color:${domainColor};${domainShadow}">${shortDomain}</div>
      <div class="mono" style="font-size:20px;font-weight:800;letter-spacing:0.12em;color:${safeCtaText};background:${btnBg};padding:16px 32px;border-radius:999px;flex-shrink:0;box-shadow:0 14px 32px rgba(0,0,0,0.34);">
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
  };
  const heroUrl = getHeroUrl(brandMeta, brandProfile, 0, heroCtx);
  const logoUrl = getLogoUrl(brandMeta, brandProfile);
  const eyebrow = escapeHtml(creative?.eyebrow || 'SENTAIENT EDITION');
  const accentPhrase = String(creative?.accentPhrase || '');
  const subline = escapeHtml(creative?.subheadline || brandMeta?.tagline || '');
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
  const isVerticalReel = height / width >= 1.5;
  const padX = isVerticalReel ? 70 : 66;
  const safeTop = isVerticalReel ? 150 : 62;
  const safeBottom = isVerticalReel ? 168 : 60;

  let bodyHtml = '';

  if (archetypeId === 'cinematic_action_poster') {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 88 : 78, isVerticalReel ? 64 : 58, isVerticalReel ? 96 : 86);
    const coverHeroUrl = heroUrl;
    const primaryMetric = Array.isArray(dna?.hudMetrics) && dna.hudMetrics[0]
      ? dna.hudMetrics[0]
      : { label: heroStat.label || 'LIVE NOW', value: heroStat.value || '24/7' };
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#030712;color:#FFFFFF;overflow:hidden;">
        <img src="${coverHeroUrl}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 28%;filter:contrast(1.08) saturate(1.16);" alt="" />
        <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(2,6,18,0.82) 0%, rgba(2,6,18,0.16) 24%, rgba(2,6,18,0.06) 44%, rgba(2,6,18,0.80) 68%, rgba(2,6,18,0.97) 100%);"></div>

        <div style="position:relative;width:100%;height:100%;padding:${safeTop}px ${padX}px ${safeBottom}px;display:flex;flex-direction:column;justify-content:space-between;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;">
            ${renderBrandHeroLockup({
              logoUrl,
              brandName,
              appDescriptor,
              accentColor: palette.darkAccent,
              logoSize: 114,
              nameSize: isVerticalReel ? 62 : 58,
            })}
            ${isCarouselCover
              ? `<div class="swipe-pill" style="background:#FFFFFF;color:#060B16;flex-shrink:0;">01/0${totalSlides} →</div>`
              : renderTopStatChip({ label: primaryMetric.label, value: primaryMetric.value, accentColor: palette.darkAccent })}
          </div>

          <div style="display:flex;flex-direction:column;gap:${isVerticalReel ? 20 : 16}px;">
            <div class="grotesk" style="font-size:${hSize}px;line-height:0.94;font-weight:700;letter-spacing:-0.036em;color:#FFFFFF;text-shadow:0 12px 38px rgba(0,0,0,0.78);">
              ${renderAccentedHeadline(headline, accentPhrase, 'italic', palette.darkAccent)}
            </div>
            ${renderFeatureBenefitsBlock({
              benefits: featureBenefits,
              accentColor: palette.darkAccent,
              variant: 'glass',
              isVerticalReel,
              compact: !isVerticalReel,
            })}
            ${renderBillboardFooter({
              shortDomain,
              ctaVerb,
              domainColor: '#FFFFFF',
              accentColor: palette.darkAccent,
            })}
          </div>
        </div>
      </div>`;
  } else if (archetypeId === 'game_hud_keyart') {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 84 : 74, isVerticalReel ? 62 : 56, isVerticalReel ? 90 : 82);
    const coverHeroUrl = heroUrl;
    const metrics = Array.isArray(dna?.hudMetrics) && dna.hudMetrics.length >= 1
      ? dna.hudMetrics.slice(0, isVerticalReel ? 2 : 1)
      : [{ label: heroStat.label || 'LIVE NOW', value: heroStat.value || '24/7' }];
    const metricsHtml = metrics
      .map((m) => renderTopStatChip({ label: m.label, value: m.value, accentColor: palette.darkAccent, chipBg: 'rgba(3,8,18,0.88)' }))
      .join('');
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#020611;color:#FFFFFF;overflow:hidden;">
        <img src="${coverHeroUrl}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 26%;filter:contrast(1.1) saturate(1.12);" alt="" />
        <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(2,6,18,0.82) 0%, rgba(2,6,18,0.16) 25%, rgba(2,6,18,0.08) 45%, rgba(2,6,18,0.84) 69%, rgba(2,6,18,0.97) 100%);"></div>

        <div style="position:absolute;top:${safeTop - 18}px;left:${padX - 20}px;width:42px;height:42px;border-top:2.5px solid ${palette.darkAccent};border-left:2.5px solid ${palette.darkAccent};opacity:0.85;"></div>
        <div style="position:absolute;top:${safeTop - 18}px;right:${padX - 20}px;width:42px;height:42px;border-top:2.5px solid ${palette.darkAccent};border-right:2.5px solid ${palette.darkAccent};opacity:0.85;"></div>
        <div style="position:absolute;bottom:${safeBottom - 18}px;left:${padX - 20}px;width:42px;height:42px;border-bottom:2.5px solid ${palette.darkAccent};border-left:2.5px solid ${palette.darkAccent};opacity:0.85;"></div>
        <div style="position:absolute;bottom:${safeBottom - 18}px;right:${padX - 20}px;width:42px;height:42px;border-bottom:2.5px solid ${palette.darkAccent};border-right:2.5px solid ${palette.darkAccent};opacity:0.85;"></div>

        <div style="position:relative;width:100%;height:100%;padding:${safeTop}px ${padX}px ${safeBottom}px;display:flex;flex-direction:column;justify-content:space-between;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;">
            ${renderBrandHeroLockup({
              logoUrl,
              brandName,
              appDescriptor,
              accentColor: palette.darkAccent,
              logoSize: 114,
              nameSize: isVerticalReel ? 62 : 58,
            })}
            <div style="display:flex;gap:10px;flex-shrink:0;">
              ${isCarouselCover
                ? `<div class="swipe-pill" style="background:${palette.darkAccent};color:#030812;font-size:16px;">01/0${totalSlides} →</div>`
                : metricsHtml}
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:${isVerticalReel ? 20 : 16}px;">
            <div style="width:92px;height:4px;background:${palette.darkAccent};border-radius:99px;"></div>
            <div class="grotesk" style="font-size:${hSize}px;line-height:0.95;font-weight:700;letter-spacing:-0.03em;text-transform:uppercase;color:#FFFFFF;text-shadow:0 10px 36px rgba(0,0,0,0.82);">
              ${renderAccentedHeadline(headline, accentPhrase, 'underline', palette.darkAccent)}
            </div>
            ${renderFeatureBenefitsBlock({
              benefits: featureBenefits,
              accentColor: palette.darkAccent,
              variant: 'glass',
              isVerticalReel,
              compact: !isVerticalReel,
            })}
            ${renderBillboardFooter({
              shortDomain,
              ctaVerb,
              domainColor: '#FFFFFF',
              accentColor: palette.darkAccent,
            })}
          </div>
        </div>
      </div>`;
  } else if (archetypeId === 'editorial_magazine_cover') {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 82 : 74, isVerticalReel ? 60 : 56, isVerticalReel ? 90 : 82);
    const coverHeroUrl = heroUrl;
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#050811;color:#FFFFFF;overflow:hidden;">
        <img src="${coverHeroUrl}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 30%;filter:contrast(1.06) saturate(1.14);" alt="" />
        <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(4,7,15,0.82) 0%, rgba(4,7,15,0.12) 28%, rgba(4,7,15,0.10) 48%, rgba(4,7,15,0.86) 70%, rgba(4,7,15,0.97) 100%);"></div>

        <div style="position:relative;width:100%;height:100%;padding:${safeTop}px ${padX}px ${safeBottom}px;display:flex;flex-direction:column;justify-content:space-between;">
          <div style="display:flex;flex-direction:column;gap:14px;">
            <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1.5px solid rgba(255,255,255,0.45);padding-bottom:10px;">
              <span class="mono" style="font-size:19px;font-weight:700;letter-spacing:0.12em;color:${palette.darkAccent};">${escapeHtml(appDescriptor.toUpperCase())}</span>
              <span class="mono" style="font-size:15px;font-weight:700;letter-spacing:0.14em;color:#FFFFFF;">ISSUE № ${issueNumber}</span>
            </div>
            <div style="display:flex;align-items:center;justify-content:center;gap:22px;">
              <div style="width:114px;height:114px;border-radius:26px;background:rgba(4,9,20,0.92);border:2.5px solid ${palette.darkAccent};display:flex;align-items:center;justify-content:center;padding:8px;flex-shrink:0;box-shadow:0 16px 34px rgba(0,0,0,0.45);">
                <img src="${logoUrl}" style="max-width:100%;max-height:100%;object-fit:contain;" alt="" />
              </div>
              <div class="serif" style="font-size:${isVerticalReel ? 132 : 122}px;line-height:0.86;font-weight:400;letter-spacing:-0.025em;color:#FFFFFF;text-shadow:0 12px 38px rgba(0,0,0,0.48);">
                ${brandName}
              </div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:${isVerticalReel ? 20 : 16}px;border-left:6px solid ${palette.darkAccent};padding-left:24px;">
            <div class="grotesk" style="font-size:${hSize}px;line-height:0.96;font-weight:700;letter-spacing:-0.03em;color:#FFFFFF;text-shadow:0 10px 30px rgba(0,0,0,0.75);">
              ${renderAccentedHeadline(headline, accentPhrase, 'italic', palette.darkAccent)}
            </div>
            ${renderFeatureBenefitsBlock({
              benefits: featureBenefits,
              accentColor: palette.darkAccent,
              variant: 'glass',
              isVerticalReel,
              compact: !isVerticalReel,
            })}
            ${isCarouselCover
              ? `<div style="display:flex;align-items:center;justify-content:space-between;padding-top:6px;"><span class="mono" style="font-size:28px;font-weight:700;color:${palette.darkAccent};">${shortDomain}</span><span class="swipe-pill" style="background:#FFFFFF;color:#050811;font-size:16px;">SWIPE 01/0${totalSlides} →</span></div>`
              : renderBillboardFooter({ shortDomain, ctaVerb, domainColor: '#FFFFFF', accentColor: palette.darkAccent })}
          </div>
        </div>
      </div>`;
  } else if (archetypeId === 'swiss_color_flood') {
    const fg = palette.floodInk;
    const isDarkFg = fg.toLowerCase().startsWith('#0');
    const ruleColor = isDarkFg ? 'rgba(10,13,20,0.18)' : 'rgba(255,255,255,0.24)';
    const accentLine = isDarkFg ? '#0A0D14' : palette.floodAccent;
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 88 : 78, isVerticalReel ? 64 : 58, isVerticalReel ? 96 : 86);
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:${palette.floodBg};color:${fg};padding:${safeTop}px ${padX}px ${safeBottom}px;display:flex;flex-direction:column;justify-content:space-between;">
        <div style="position:absolute;inset:0;background-image:linear-gradient(to right, ${ruleColor} 1px, transparent 1px),linear-gradient(to bottom, ${ruleColor} 1px, transparent 1px);background-size:${width / 4}px ${height / 5}px;opacity:0.42;pointer-events:none;"></div>

        <div style="position:relative;display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid ${fg};padding-bottom:22px;gap:14px;">
          ${renderBrandHeroLockup({
            logoUrl,
            brandName,
            appDescriptor,
            accentColor: accentLine,
            textColor: fg,
            chipBg: '#0B0E14',
            chipBorder: `2.5px solid ${isDarkFg ? 'rgba(11,14,20,0.45)' : 'rgba(255,255,255,0.55)'}`,
            logoSize: 114,
            nameSize: isVerticalReel ? 62 : 58,
          })}
          ${isCarouselCover ? `<div class="swipe-pill" style="background:rgba(0,0,0,0.2);color:${fg};border:1.5px solid ${ruleColor};flex-shrink:0;">01/0${totalSlides} →</div>` : ''}
        </div>

        <div style="position:relative;display:flex;flex-direction:column;gap:24px;margin:auto 0;padding:16px 0;">
          <div class="grotesk" style="font-size:${hSize}px;line-height:0.97;font-weight:700;letter-spacing:-0.035em;">
            ${renderAccentedHeadline(headline, accentPhrase, 'underline', accentLine)}
          </div>
          ${renderFeatureBenefitsBlock({
            benefits: featureBenefits,
            accentColor: accentLine,
            variant: 'color',
            textColor: fg,
            isVerticalReel,
          })}
        </div>

        ${renderBillboardFooter({
          shortDomain,
          ctaVerb,
          domainColor: fg,
          accentColor: isDarkFg ? '#0B0E14' : '#FFFFFF',
          ctaTextColor: isDarkFg ? '#FFFFFF' : '#0B0E14',
          borderColor: fg,
        })}
      </div>`;
  } else if (archetypeId === 'sculptural_data_poster') {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 82 : 74, isVerticalReel ? 62 : 58, isVerticalReel ? 90 : 82);
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#050A14;color:#F8FAFC;overflow:hidden;">
        <img src="${heroUrl}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;filter:saturate(1.1) contrast(1.06);" alt="" />
        <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(4,9,20,0.88) 0%, rgba(4,9,20,0.74) 42%, rgba(4,9,20,0.92) 78%, rgba(4,9,20,0.98) 100%);"></div>
        <div style="position:absolute;top:0;right:-80px;opacity:0.24;pointer-events:none;">
          ${buildProceduralBrandArtSvg(brandMeta?.id, palette.darkAccent)}
        </div>

        <div style="position:relative;width:100%;height:100%;padding:${safeTop}px ${padX}px ${safeBottom}px;display:flex;flex-direction:column;justify-content:space-between;">
          <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1.5px solid rgba(255,255,255,0.22);padding-bottom:22px;gap:16px;">
            ${renderBrandHeroLockup({
              logoUrl,
              brandName,
              appDescriptor,
              accentColor: palette.darkAccent,
              logoSize: 114,
              nameSize: isVerticalReel ? 62 : 58,
            })}
            ${isCarouselCover
              ? `<div class="swipe-pill" style="background:rgba(255,255,255,0.12);color:#F8FAFC;border:1px solid rgba(255,255,255,0.28);flex-shrink:0;">01/0${totalSlides} →</div>`
              : renderTopStatChip({ label: heroStat.label, value: heroStat.value, accentColor: palette.darkAccent, chipBg: 'rgba(6,13,26,0.90)' })}
          </div>

          <div style="display:flex;flex-direction:column;gap:${isVerticalReel ? 26 : 22}px;margin:auto 0;padding:12px 0;">
            <div class="grotesk" style="font-size:${hSize}px;line-height:0.97;font-weight:700;letter-spacing:-0.032em;color:#FFFFFF;text-shadow:0 10px 30px rgba(0,0,0,0.5);">
              ${renderAccentedHeadline(headline, accentPhrase, 'italic', palette.darkAccent)}
            </div>
            <p style="font-size:${isVerticalReel ? 28 : 25}px;line-height:1.36;color:#E2E8F0;max-width:94%;">
              ${subline}
            </p>
            ${renderFeatureBenefitsBlock({
              benefits: featureBenefits,
              accentColor: palette.darkAccent,
              variant: 'glass',
              isVerticalReel,
            })}
          </div>

          ${renderBillboardFooter({
            shortDomain,
            ctaVerb,
            domainColor: '#FFFFFF',
            accentColor: palette.darkAccent,
          })}
        </div>
      </div>`;
  } else if (archetypeId === 'split_editorial_diptych') {
    const imgH = isVerticalReel ? Math.round(height * 0.40) : Math.round(height * 0.41);
    const panelH = height - imgH;
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 66 : 60, isVerticalReel ? 50 : 48, isVerticalReel ? 72 : 66);
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#FAF9F5;color:#0E121B;display:flex;flex-direction:column;">
        <div style="position:relative;width:100%;height:${imgH}px;overflow:hidden;">
          <img src="${heroUrl}" style="width:100%;height:100%;object-fit:cover;filter:saturate(1.16) contrast(1.06);" alt="" />
          <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(8,10,16,0.45) 0%, transparent 50%, rgba(8,10,16,0.42) 100%);"></div>
          <div style="position:absolute;top:${isVerticalReel ? 120 : 42}px;left:${padX}px;right:${padX}px;display:flex;justify-content:space-between;align-items:center;">
            <span class="swipe-pill" style="background:rgba(10,14,22,0.86);color:#FFFFFF;border:1.5px solid rgba(255,255,255,0.3);font-size:17px;">${escapeHtml(appDescriptor.toUpperCase())}</span>
            ${isCarouselCover ? `<span class="swipe-pill" style="background:#FFFFFF;color:#0E121B;">01/0${totalSlides} →</span>` : ''}
          </div>
          <div style="position:absolute;bottom:0;left:0;right:0;height:8px;background:${palette.floodBg};"></div>
        </div>

        <div style="position:relative;height:${panelH}px;padding:28px ${padX}px ${isVerticalReel ? 120 : 40}px;display:flex;flex-direction:column;justify-content:space-between;">
          ${renderBrandHeroLockup({
            logoUrl,
            brandName,
            appDescriptor,
            accentColor: palette.paperAccent,
            textColor: '#0B0E14',
            chipBg: '#0B0E14',
            chipBorder: '2.5px solid #0B0E14',
            logoSize: 100,
            nameSize: 50,
          })}
          <div style="display:flex;flex-direction:column;gap:14px;">
            <div class="grotesk" style="font-size:${hSize}px;line-height:0.99;font-weight:700;letter-spacing:-0.03em;color:#0B0E14;">
              ${renderAccentedHeadline(headline, accentPhrase, 'italic', palette.paperAccent)}
            </div>
            ${renderFeatureBenefitsBlock({
              benefits: featureBenefits,
              accentColor: palette.paperAccent,
              variant: 'light',
              isVerticalReel,
              compact: !isVerticalReel,
            })}
          </div>
          ${renderBillboardFooter({
            shortDomain,
            ctaVerb,
            domainColor: '#0B0E14',
            accentColor: palette.paperAccent,
            ctaTextColor: '#FFFFFF',
            borderColor: '#D5CEC0',
          })}
        </div>
      </div>`;
  } else if (archetypeId === 'monolith_hardware_frame') {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 72 : 64, isVerticalReel ? 54 : 50, isVerticalReel ? 80 : 72);
    const frameH = isVerticalReel ? 500 : 340;
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#0B1222;color:#F8FAFC;padding:${safeTop}px ${padX}px ${safeBottom}px;display:flex;flex-direction:column;justify-content:space-between;">
        <div style="position:absolute;top:0;left:0;right:0;height:640px;background:radial-gradient(ellipse 80% 70% at 50% -10%, ${palette.darkAccent}36 0%, transparent 72%);pointer-events:none;"></div>

        <div style="position:relative;display:flex;align-items:center;justify-content:space-between;gap:14px;">
          ${renderBrandHeroLockup({
            logoUrl,
            brandName,
            appDescriptor,
            accentColor: palette.darkAccent,
            logoSize: 110,
            nameSize: 56,
          })}
          ${isCarouselCover ? `<div class="swipe-pill" style="background:rgba(255,255,255,0.12);color:#FFFFFF;border:1px solid rgba(255,255,255,0.2);">01/0${totalSlides} →</div>` : ''}
        </div>

        <div style="position:relative;display:flex;flex-direction:column;gap:14px;">
          <div class="grotesk" style="font-size:${hSize}px;line-height:0.99;font-weight:700;letter-spacing:-0.03em;">
            ${renderAccentedHeadline(headline, accentPhrase, 'underline', palette.darkAccent)}
          </div>
          <div style="padding:8px;border-radius:28px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.16);">
            <div style="width:100%;height:${frameH}px;border-radius:20px;overflow:hidden;background:#05070E;">
              <img src="${heroUrl}" style="width:100%;height:100%;object-fit:cover;filter:saturate(1.14) contrast(1.06);" alt="" />
            </div>
          </div>
          ${renderFeatureBenefitsBlock({
            benefits: featureBenefits,
            accentColor: palette.darkAccent,
            variant: 'glass',
            isVerticalReel,
            compact: !isVerticalReel,
          })}
        </div>

        ${renderBillboardFooter({
          shortDomain,
          ctaVerb,
          domainColor: '#FFFFFF',
          accentColor: palette.darkAccent,
        })}
      </div>`;
  } else if (archetypeId === 'bold_manifesto_quote') {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 84 : 76, isVerticalReel ? 64 : 58, isVerticalReel ? 92 : 82);
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#EFECE4;color:#111318;padding:${safeTop}px ${padX}px ${safeBottom}px;display:flex;flex-direction:column;justify-content:space-between;">
        <div class="grain"></div>
        <div style="position:absolute;top:0;left:0;right:0;height:14px;background:${palette.floodBg};"></div>

        <div style="position:relative;display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #111318;padding-bottom:22px;gap:14px;">
          ${renderBrandHeroLockup({
            logoUrl,
            brandName,
            appDescriptor,
            accentColor: palette.paperAccent,
            textColor: '#111318',
            chipBg: '#0B0E14',
            chipBorder: '2.5px solid #111318',
            logoSize: 114,
            nameSize: 56,
          })}
          ${isCarouselCover ? `<div class="swipe-pill" style="background:#111318;color:#EFECE4;">01/0${totalSlides} →</div>` : ''}
        </div>

        <div style="position:relative;margin:auto 0;display:flex;flex-direction:column;gap:24px;padding:16px 0;">
          <div class="grotesk" style="font-size:${hSize}px;line-height:0.97;font-weight:700;letter-spacing:-0.035em;color:#111318;">
            ${renderAccentedHeadline(headline, accentPhrase, 'highlight', palette.paperAccent, `${palette.paperAccent}24`)}
          </div>
          <div style="width:110px;height:4px;background:#111318;"></div>
          ${renderFeatureBenefitsBlock({
            benefits: featureBenefits,
            accentColor: palette.paperAccent,
            variant: 'light',
            isVerticalReel,
          })}
        </div>

        ${renderBillboardFooter({
          shortDomain,
          ctaVerb,
          domainColor: '#111318',
          accentColor: palette.paperAccent,
          ctaTextColor: '#FFFFFF',
          borderColor: '#111318',
        })}
      </div>`;
  } else {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 74 : 66, isVerticalReel ? 56 : 52, isVerticalReel ? 82 : 74);
    const imgH = isVerticalReel ? 400 : 250;
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#F5F1E8;color:#0B0E14;padding:${safeTop}px ${padX}px ${safeBottom}px;display:flex;flex-direction:column;justify-content:space-between;">
        <div class="grain"></div>

        <div style="position:relative;display:flex;align-items:center;justify-content:space-between;border-bottom:1.5px solid #D5CEC0;padding-bottom:18px;gap:14px;">
          ${renderBrandHeroLockup({
            logoUrl,
            brandName,
            appDescriptor,
            accentColor: palette.paperAccent,
            textColor: '#0B0E14',
            chipBg: '#0B0E14',
            chipBorder: '2.5px solid #0B0E14',
            logoSize: 108,
            nameSize: 54,
          })}
          ${isCarouselCover ? `<div class="swipe-pill" style="background:${palette.floodBg};color:${palette.floodInk};">01/0${totalSlides} →</div>` : ''}
        </div>

        <div style="position:relative;display:flex;flex-direction:column;gap:16px;margin:12px 0;">
          <div class="grotesk" style="font-size:${hSize}px;line-height:0.98;font-weight:700;letter-spacing:-0.03em;color:#0B0E14;">
            ${renderAccentedHeadline(headline, accentPhrase, 'italic', palette.paperAccent)}
          </div>
          <div style="padding:8px;border-radius:26px;background:#EAE4D7;border:1px solid #D5CEC0;">
            <div style="width:100%;height:${imgH}px;border-radius:20px;overflow:hidden;">
              <img src="${heroUrl}" style="width:100%;height:100%;object-fit:cover;filter:saturate(1.12) contrast(1.04);" alt="" />
            </div>
          </div>
          ${renderFeatureBenefitsBlock({
            benefits: featureBenefits,
            accentColor: palette.paperAccent,
            variant: 'light',
            isVerticalReel,
            compact: !isVerticalReel,
          })}
        </div>

        ${renderBillboardFooter({
          shortDomain,
          ctaVerb,
          domainColor: '#0B0E14',
          accentColor: palette.paperAccent,
          ctaTextColor: '#FFFFFF',
          borderColor: '#D5CEC0',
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
${bodyHtml}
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
}) {
  const palette = getBrandPalette(brandMeta?.id, brandMeta?.accentHex);
  const logoUrl = getLogoUrl(brandMeta, brandProfile);
  const dna = loadBrandCreativeDna(brandMeta?.id);
  const isFullBleedPhotoSlide =
    FULL_BLEED_SLIDE_ARCHETYPES.has(archetypeId) || Boolean(dna?.requireFullBleedVisual);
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
  const padX = isVerticalReel ? 76 : 78;
  const safeTop = isVerticalReel ? 168 : 78;
  const safeBottom = isVerticalReel ? 186 : 74;
  const brandName = escapeHtml(brandMeta?.name || 'SentAIent');
  const shortDomain = escapeHtml(creative?.shortDomain || 'sentaient.com');

  const headerHtml = `
    <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1.5px solid ${border};padding-bottom:22px;">
      <span class="mono" style="font-size:17px;font-weight:700;letter-spacing:0.16em;color:${accent};">${escapeHtml(slideData.kicker || creative?.eyebrow || 'INSIGHT')}</span>
      <span class="mono" style="font-size:17px;font-weight:700;letter-spacing:0.12em;color:${muted};">0${slideNumber} / 0${totalSlides}</span>
    </div>`;

  const footerHtml = `
    <div style="display:flex;align-items:center;justify-content:space-between;border-top:1.5px solid ${border};padding-top:22px;">
      <div style="display:flex;align-items:center;gap:14px;">
        <div class="logo-chip-light" style="width:48px;height:48px;border-radius:12px;background:#0B0E14;"><img src="${logoUrl}" alt="" /></div>
        <span class="grotesk" style="font-size:22px;font-weight:700;color:${ink};">${brandName}</span>
      </div>
      <span class="mono" style="font-size:16px;font-weight:700;color:${muted};">${shortDomain}</span>
    </div>`;

  let inner = '';
  if (slideKind === 'shift') {
    inner = `
      ${headerHtml}
      <div style="margin:auto 0;display:flex;flex-direction:column;gap:28px;">
        <div class="grotesk" style="font-size:${isVerticalReel ? 156 : 140}px;line-height:0.85;font-weight:700;color:${accent};letter-spacing:-0.05em;">01</div>
        <div class="grotesk" style="font-size:${isVerticalReel ? 74 : 68}px;line-height:1.03;font-weight:700;letter-spacing:-0.03em;color:${ink};">
          ${escapeHtml(slideData.headline || 'Why the old playbook breaks')}
        </div>
        <div style="width:96px;height:5px;background:${accent};border-radius:99px;"></div>
        <p style="font-size:${isVerticalReel ? 37 : 35}px;line-height:1.45;color:${ink};font-weight:500;max-width:94%;${photoTextShadow}">
          ${escapeHtml(slideData.body || '')}
        </p>
      </div>
      ${footerHtml}`;
  } else if (slideKind === 'contrast') {
    inner = `
      ${headerHtml}
      <div style="margin:auto 0;display:flex;flex-direction:column;gap:28px;">
        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:16px;">
          <div class="grotesk" style="font-size:${isVerticalReel ? 64 : 58}px;line-height:1.04;font-weight:700;letter-spacing:-0.03em;color:${ink};">
            ${escapeHtml(slideData.headline || `The ${brandName} difference`)}
          </div>
          <span class="grotesk" style="font-size:64px;font-weight:700;color:${accent};opacity:0.9;">02</span>
        </div>

        <!-- Double-bezel Old Way card -->
        <div style="padding:10px;border-radius:28px;background:${border};">
          <div style="background:${surface};border-radius:20px;padding:34px 36px;display:flex;flex-direction:column;gap:12px;">
            <span class="mono" style="font-size:16px;font-weight:700;letter-spacing:0.16em;color:${contrastOldWayLabel};">✕  THE OLD WAY</span>
            <p style="font-size:${isVerticalReel ? 31 : 29}px;line-height:1.36;color:${contrastOldWayText};font-weight:600;">${escapeHtml(slideData.oldWay || '')}</p>
          </div>
        </div>

        <!-- Double-bezel New Way card -->
        <div style="padding:10px;border-radius:28px;background:${accent}33;">
          <div style="background:${palette.floodBg};color:${palette.floodInk};border-radius:20px;padding:38px 36px;display:flex;flex-direction:column;gap:12px;box-shadow:0 24px 48px ${palette.floodBg}33;">
            <span class="mono" style="font-size:16px;font-weight:700;letter-spacing:0.16em;color:${palette.floodAccent};">✓  WITH ${brandName.toUpperCase()}</span>
            <p style="font-size:${isVerticalReel ? 33 : 31}px;line-height:1.34;font-weight:700;">${escapeHtml(slideData.newWay || '')}</p>
          </div>
        </div>
      </div>
      ${footerHtml}`;
  } else if (slideKind === 'edge') {
    inner = `
      ${headerHtml}
      <div style="margin:auto 0;display:flex;flex-direction:column;gap:30px;">
        <div class="grotesk" style="font-size:${isVerticalReel ? 156 : 140}px;line-height:0.85;font-weight:700;color:${accent};letter-spacing:-0.05em;">03</div>
        <div class="grotesk" style="font-size:${isVerticalReel ? 70 : 64}px;line-height:1.04;font-weight:700;letter-spacing:-0.03em;color:${ink};">
          ${escapeHtml(slideData.headline || 'What compounds from here')}
        </div>
        <p style="font-size:${isVerticalReel ? 35 : 33}px;line-height:1.45;color:${ink};font-weight:500;${photoTextShadow}">
          ${escapeHtml(slideData.body || '')}
        </p>
        <div style="border-left:7px solid ${accent};padding:22px 28px;background:${surface};border-radius:0 18px 18px 0;border-top:1px solid ${border};border-right:1px solid ${border};border-bottom:1px solid ${border};">
          <div class="mono" style="font-size:14px;font-weight:700;letter-spacing:0.18em;color:${accent};margin-bottom:8px;">KEY TAKEAWAY</div>
          <p class="grotesk" style="font-size:${isVerticalReel ? 32 : 29}px;line-height:1.32;font-weight:700;color:${ink};">
            ${escapeHtml(slideData.takeaway || '')}
          </p>
        </div>
      </div>
      ${footerHtml}`;
  } else {
    // Luxury Brand End-Card
    inner = `
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span class="mono" style="font-size:17px;font-weight:700;letter-spacing:0.18em;color:${accent};">SAVE FOR LATER</span>
        <span class="mono" style="font-size:17px;font-weight:700;color:${muted};">0${slideNumber} / 0${totalSlides}</span>
      </div>
      <div style="margin:auto 0;display:flex;flex-direction:column;align-items:center;text-align:center;gap:28px;">
        <div style="width:146px;height:146px;border-radius:36px;background:#0B0E14;border:1px solid rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center;padding:22px;box-shadow:0 32px 64px rgba(0,0,0,0.28);">
          <img src="${logoUrl}" style="max-width:100%;max-height:100%;object-fit:contain;" alt="" />
        </div>
        <div class="grotesk" style="font-size:${isVerticalReel ? 82 : 76}px;line-height:1.0;font-weight:700;letter-spacing:-0.03em;color:${ink};${photoTextShadow}">
          ${brandName}
        </div>
        <p style="font-size:${isVerticalReel ? 32 : 30}px;line-height:1.42;color:${endcardSubColor};font-weight:500;max-width:84%;${photoTextShadow}">
          ${escapeHtml(brandMeta?.tagline || creative?.subheadline || '')}
        </p>
        <div style="width:96px;height:4px;background:${accent};border-radius:99px;"></div>
        <div class="mono" style="font-size:26px;font-weight:700;letter-spacing:0.04em;color:${isFullBleedPhotoSlide ? '#FFFFFF' : ink};padding:18px 34px;border-radius:999px;border:2.5px solid ${isColorTheme ? palette.floodAccent : accent};background:${isFullBleedPhotoSlide ? 'rgba(5,10,22,0.92)' : (isColorTheme ? 'rgba(0,0,0,0.28)' : surface)};box-shadow:0 16px 36px rgba(0,0,0,0.38);">
          ${shortDomain}
        </div>
      </div>
      <div style="text-align:center;">
        <span class="mono" style="font-size:15px;font-weight:700;letter-spacing:0.2em;color:${muted};${photoTextShadow}">PART OF THE SENTAIENT AI ECOSYSTEM</span>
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
         <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(3,7,18,0.84) 0%, rgba(3,7,18,0.68) 46%, rgba(3,7,18,0.94) 100%);"></div>`
      : ''}
    <div style="position:relative;width:${width}px;height:${height}px;padding:${safeTop}px ${padX}px ${safeBottom}px;display:flex;flex-direction:column;justify-content:space-between;">
      ${(isLightTheme || isColorTheme) && slideKind !== 'endcard' ? '<div class="grain"></div>' : ''}
      ${inner}
    </div>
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
      const page = await browser.newPage();
      try {
        if (launched.kind === 'playwright') {
          await page.setViewportSize({ width: job.width, height: job.height });
        } else {
          await page.setViewport({ width: job.width, height: job.height, deviceScaleFactor: 1 });
        }
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
        // Give Google Fonts / images up to 2s to settle, never hang if offline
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
        });
        await page.screenshot({ path: job.outPath, type: 'png' });
      } finally {
        await page.close().catch(() => {});
      }

      if (!fs.existsSync(job.outPath) || fs.statSync(job.outPath).size < 10000) {
        throw new Error(`Headless browser failed to produce valid PNG: ${job.outPath}`);
      }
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
  outPath,
}) {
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
  });
  await renderHtmlPagesWithChrome([{ html, width, height, outPath }], dynamicHeroPaths);
  return outPath;
}

/**
 * Renders a complete 5-slide cohesive editorial Instagram/LinkedIn carousel.
 */
export async function renderEditorialCarousel({
  archetypeId = 'editorial_ivory_magazine',
  creative,
  brandMeta,
  brandProfile = null,
  issueNumber = '01',
  dynamicHeroPaths = [],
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

  const selectedJobs =
    targetCount === 3
      ? [jobs[0], jobs[1], jobs[4]]
      : targetCount === 4
      ? [jobs[0], jobs[1], jobs[2], jobs[4]]
      : jobs;
  const selectedSlidePaths = selectedJobs.map((j) => j.outPath);

  await renderHtmlPagesWithChrome(selectedJobs, dynamicHeroPaths);
  return { coverPath: selectedSlidePaths[0], slidePaths: selectedSlidePaths };
}

/**
 * Renders a 9:16 kinetic editorial motion Reel (12-16s H.264/AAC MP4 with subtle Ken Burns
 * motion + smooth xfade transitions + optional neural voiceover) AND a bespoke 4:5 grid cover.
 */
export async function renderEditorialMotionReel({
  archetypeId = 'swiss_color_flood',
  creative,
  brandMeta,
  brandProfile = null,
  issueNumber = '01',
  dynamicHeroPaths = [],
  outDir,
  includeVoiceover = true,
  voiceName = 'Aoede',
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
      }),
    },
  ];

  await renderHtmlPagesWithChrome(jobs, dynamicHeroPaths);

  let audioPath = null;
  let totalDur = 14.0;
  if (includeVoiceover && creative?.voiceoverScript) {
    try {
      const voOut = path.join(outDir, 'reel_voiceover.wav');
      const vo = await synthesizeSpeechSegment({
        text: creative.voiceoverScript,
        voiceName: String(voiceName || 'Aoede'),
        outWavPath: voOut,
        langCode: 'en',
        allowFallback: false,
      });
      if (vo?.audioPath && fs.existsSync(vo.audioPath) && vo.durationSec >= 4) {
        audioPath = vo.audioPath;
        totalDur = Math.max(11, Math.min(20, vo.durationSec + 1.2));
      }
    } catch {
      audioPath = null;
    }
  }

  const fade = 0.28;
  const clipDur = Math.round(((totalDur + fade * 3) / 4) * 100) / 100;
  const fps = 24;
  const framesPerClip = Math.round(clipDur * fps);
  const offset1 = Math.round((clipDur - fade) * 100) / 100;
  const offset2 = Math.round((clipDur * 2 - fade * 2) * 100) / 100;
  const offset3 = Math.round((clipDur * 3 - fade * 3) * 100) / 100;

  const videoPath = path.join(outDir, `${brandMeta?.id || 'sentaient'}_editorial_reel.mp4`);
  const demoVideoPath = getBrandDemoVideoPath(brandMeta?.id);
  const hasDemoVideo = Boolean(demoVideoPath && fs.existsSync(demoVideoPath) && fs.statSync(demoVideoPath).size > 30000);

  const encodeWithDemo = async () => {
    const filterParts = [
      `[0:v]scale=1166:2074,zoompan=z='min(zoom+0.0009,1.06)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${framesPerClip}:s=1080x1920:fps=${fps},setpts=PTS-STARTPTS[v0]`,
      `[1:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=${fps},trim=duration=${clipDur},setpts=PTS-STARTPTS[v1]`,
      `[2:v]scale=1166:2074,zoompan=z='min(zoom+0.0007,1.05)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${framesPerClip}:s=1080x1920:fps=${fps},setpts=PTS-STARTPTS[v2]`,
      `[3:v]scale=1166:2074,zoompan=z='if(lte(zoom,1.0),1.04,max(1.001,zoom-0.0006))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${framesPerClip}:s=1080x1920:fps=${fps},setpts=PTS-STARTPTS[v3]`,
      `[v0][v1]xfade=transition=smoothleft:duration=${fade}:offset=${offset1}[x1]`,
      `[x1][v2]xfade=transition=fade:duration=${fade}:offset=${offset2}[x2]`,
      `[x2][v3]xfade=transition=smoothup:duration=${fade}:offset=${offset3},format=yuv420p[vout]`,
    ].join(';');

    const args = [
      '-y',
      '-loop', '1', '-t', String(clipDur), '-i', framePaths[0],
      '-stream_loop', '-1', '-t', String(clipDur), '-i', demoVideoPath,
      '-loop', '1', '-t', String(clipDur), '-i', framePaths[2],
      '-loop', '1', '-t', String(clipDur), '-i', framePaths[3],
    ];
    if (audioPath) {
      args.push('-i', audioPath);
    } else {
      args.push('-f', 'lavfi', '-t', String(totalDur), '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100');
    }
    args.push(
      '-filter_complex', filterParts,
      '-map', '[vout]',
      '-map', '4:a:0',
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-crf', '22',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-movflags', '+faststart',
      '-shortest',
      videoPath
    );
    await execFileAsync(ffmpegStatic, args, { timeout: 120000 });
  };

  const encodeStaticKenBurns = async () => {
    const filterParts = [
      `[0:v]scale=1166:2074,zoompan=z='min(zoom+0.0009,1.06)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${framesPerClip}:s=1080x1920:fps=${fps},setpts=PTS-STARTPTS[v0]`,
      `[1:v]scale=1166:2074,zoompan=z='if(lte(zoom,1.0),1.05,max(1.001,zoom-0.0007))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${framesPerClip}:s=1080x1920:fps=${fps},setpts=PTS-STARTPTS[v1]`,
      `[2:v]scale=1166:2074,zoompan=z='min(zoom+0.0007,1.05)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${framesPerClip}:s=1080x1920:fps=${fps},setpts=PTS-STARTPTS[v2]`,
      `[3:v]scale=1166:2074,zoompan=z='if(lte(zoom,1.0),1.04,max(1.001,zoom-0.0006))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${framesPerClip}:s=1080x1920:fps=${fps},setpts=PTS-STARTPTS[v3]`,
      `[v0][v1]xfade=transition=smoothleft:duration=${fade}:offset=${offset1}[x1]`,
      `[x1][v2]xfade=transition=fade:duration=${fade}:offset=${offset2}[x2]`,
      `[x2][v3]xfade=transition=smoothup:duration=${fade}:offset=${offset3},format=yuv420p[vout]`,
    ].join(';');

    const ffmpegArgs = [
      '-y',
      '-loop', '1', '-t', String(clipDur), '-i', framePaths[0],
      '-loop', '1', '-t', String(clipDur), '-i', framePaths[1],
      '-loop', '1', '-t', String(clipDur), '-i', framePaths[2],
      '-loop', '1', '-t', String(clipDur), '-i', framePaths[3],
    ];
    if (audioPath) {
      ffmpegArgs.push('-i', audioPath);
    } else {
      ffmpegArgs.push('-f', 'lavfi', '-t', String(totalDur), '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100');
    }
    ffmpegArgs.push(
      '-filter_complex', filterParts,
      '-map', '[vout]',
      '-map', '4:a:0',
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-crf', '21',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-movflags', '+faststart',
      '-shortest',
      videoPath
    );
    await execFileAsync(ffmpegStatic, ffmpegArgs, { timeout: 120000 });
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
    hasVoiceover: Boolean(audioPath),
    usedAppDemoVideo,
  };
}

/**
 * Renders a crisp 1080x1920 (9:16) JPEG Instagram Story asset.
 * Reuses an already-rendered 9:16 PNG frame (zero extra Chromium launch) when provided.
 */
export async function renderEditorialStory({
  archetypeId = 'editorial_ivory_magazine',
  creative,
  brandMeta,
  brandProfile = null,
  issueNumber = '01',
  dynamicHeroPaths = [],
  outDir,
  source9x16PngPath = null,
}) {
  fs.mkdirSync(outDir, { recursive: true });
  const storyPath = path.join(outDir, `${brandMeta?.id || 'sentaient'}_story_9x16.jpg`);

  if (source9x16PngPath && fs.existsSync(source9x16PngPath)) {
    await sharp(source9x16PngPath)
      .resize(1080, 1920, { fit: 'cover', position: 'center' })
      .jpeg({ quality: 92, mozjpeg: true })
      .toFile(storyPath);
    return { storyPath, reusedFrame: true };
  }

  const tmpPngPath = path.join(outDir, `${brandMeta?.id || 'sentaient'}_story_9x16.tmp.png`);
  try {
    const html = buildEditorialCoverHtml({
      width: 1080,
      height: 1920,
      archetypeId,
      creative,
      brandMeta,
      brandProfile,
      isCarouselCover: false,
      issueNumber,
      dynamicHeroPaths,
    });
    await renderHtmlPagesWithChrome([{ html, width: 1080, height: 1920, outPath: tmpPngPath }], dynamicHeroPaths);
    await sharp(tmpPngPath)
      .resize(1080, 1920, { fit: 'cover', position: 'center' })
      .jpeg({ quality: 92, mozjpeg: true })
      .toFile(storyPath);
  } finally {
    try {
      if (fs.existsSync(tmpPngPath)) fs.unlinkSync(tmpPngPath);
    } catch {
      // Non-fatal temp cleanup
    }
  }

  return { storyPath, reusedFrame: false };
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
