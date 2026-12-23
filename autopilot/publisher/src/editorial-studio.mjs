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

// Curated high-fashion pigment palettes per brand for rich, unmistakable profile grid diversity
const BRAND_EDITORIAL_PALETTES = {
  fantasyquant: { floodBg: '#047857', floodInk: '#FFFFFF', floodAccent: '#D9F99D', paperAccent: '#047857', darkAccent: '#34D399' },
  lightspeed: { floodBg: '#D97706', floodInk: '#0A0D14', floodAccent: '#FEF3C7', paperAccent: '#B45309', darkAccent: '#FBBF24' },
  mindwave: { floodBg: '#5B21B6', floodInk: '#FFFFFF', floodAccent: '#DDD6FE', paperAccent: '#6D28D9', darkAccent: '#C084FC' },
  interstellar: { floodBg: '#0369A1', floodInk: '#FFFFFF', floodAccent: '#BAE6FD', paperAccent: '#0284C7', darkAccent: '#38BDF8' },
  legaleagle: { floodBg: '#92400E', floodInk: '#FFFFFF', floodAccent: '#FDE68A', paperAccent: '#B45309', darkAccent: '#FBBF24' },
  icebreaker: { floodBg: '#E11D48', floodInk: '#FFFFFF', floodAccent: '#FFE4E6', paperAccent: '#BE123C', darkAccent: '#FB7185' },
  sphinx: { floodBg: '#0F766E', floodInk: '#FFFFFF', floodAccent: '#99F6E4', paperAccent: '#0F766E', darkAccent: '#2DD4BF' },
  elevate: { floodBg: '#1D4ED8', floodInk: '#FFFFFF', floodAccent: '#DBEAFE', paperAccent: '#1D4ED8', darkAccent: '#60A5FA' },
  maya: { floodBg: '#A21CAF', floodInk: '#FFFFFF', floodAccent: '#F5D0FE', paperAccent: '#A21CAF', darkAccent: '#E879F9' },
  autopilot: { floodBg: '#059669', floodInk: '#FFFFFF', floodAccent: '#A7F3D0', paperAccent: '#047857', darkAccent: '#34D399' },
  liquid: { floodBg: '#0E7490', floodInk: '#FFFFFF', floodAccent: '#CFFAFE', paperAccent: '#0E7490', darkAccent: '#22D3EE' },
  contangoquant: { floodBg: '#B45309', floodInk: '#FFFFFF', floodAccent: '#FEF08A', paperAccent: '#92400E', darkAccent: '#FBBF24' },
  matrix: { floodBg: '#065F46', floodInk: '#FFFFFF', floodAccent: '#6EE7B7', paperAccent: '#047857', darkAccent: '#10B981' },
  pyramid: { floodBg: '#C2410C', floodInk: '#FFFFFF', floodAccent: '#FED7AA', paperAccent: '#C2410C', darkAccent: '#FB923C' },
  sentaient: { floodBg: '#1E40AF', floodInk: '#FFFFFF', floodAccent: '#93C5FD', paperAccent: '#1D4ED8', darkAccent: '#38BDF8' },
};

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
    const idx = lastFormat ? POST_FORMATS.indexOf(lastFormat) : -1;
    postFormat = POST_FORMATS[(idx + 1) % POST_FORMATS.length];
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

function getHeroUrl(brandMeta, brandProfile, slideIndex = 0) {
  const dna = loadBrandCreativeDna(brandMeta?.id);
  const gallery =
    Array.isArray(brandMeta?.heroGallery) && brandMeta.heroGallery.length > 0
      ? brandMeta.heroGallery
      : Array.isArray(brandProfile?.assets?.approvedGallery) && brandProfile.assets.approvedGallery.length > 0
      ? brandProfile.assets.approvedGallery
      : Array.isArray(dna?.heroGallery) && dna.heroGallery.length > 0
      ? dna.heroGallery
      : [];
  const chosen =
    gallery.length > 0
      ? gallery[Math.abs(Math.round(Number(slideIndex) || 0)) % gallery.length]
      : (brandProfile?.assets?.heroAsset || brandMeta?.heroAsset || 'public/human_centered_apps_hero.jpg');
  const cleanRel = String(chosen).replace(/^public\//, '').replace(/^\/+/, '');
  return `/public/${cleanRel}`;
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
}) {
  const palette = getBrandPalette(brandMeta?.id, brandMeta?.accentHex);
  const heroUrl = getHeroUrl(brandMeta, brandProfile);
  const logoUrl = getLogoUrl(brandMeta, brandProfile);
  const eyebrow = escapeHtml(creative?.eyebrow || 'SENTAIENT EDITION');
  const headline = String(creative?.coverHeadline || brandMeta?.name || 'Built for Leverage');
  const accentPhrase = String(creative?.accentPhrase || '');
  const subline = escapeHtml(creative?.subheadline || brandMeta?.tagline || '');
  const brandName = escapeHtml(brandMeta?.name || 'SentAIent');
  const shortDomain = escapeHtml(creative?.shortDomain || 'sentaient.com');
  const heroStat = creative?.heroStat || { value: 'LIVE', label: 'BROWSER NATIVE' };
  const isVerticalReel = height / width >= 1.5;
  const padX = isVerticalReel ? 76 : 74;
  const safeTop = isVerticalReel ? 168 : 74;
  const safeBottom = isVerticalReel ? 186 : 72;

  let bodyHtml = '';

  if (archetypeId === 'cinematic_action_poster') {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 98 : 90, isVerticalReel ? 74 : 68, isVerticalReel ? 110 : 102);
    const dna = loadBrandCreativeDna(brandMeta?.id);
    const ctaVerb = escapeHtml(dna?.ctaVerbs?.[0] || creative?.closingCta || 'EXPLORE LIVE');
    const coverHeroUrl = getHeroUrl(brandMeta, brandProfile, Number(issueNumber) || 0);
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#030712;color:#FFFFFF;overflow:hidden;">
        <!-- 100% Full-Bleed AAA Action Key Art -->
        <img src="${coverHeroUrl}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 28%;filter:contrast(1.08) saturate(1.16);" alt="" />
        <!-- Atmospheric top + bottom cinema scrims leaving center action razor sharp -->
        <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(2,6,18,0.62) 0%, rgba(2,6,18,0.10) 26%, rgba(2,6,18,0.06) 48%, rgba(2,6,18,0.72) 74%, rgba(2,6,18,0.95) 100%);"></div>
        <div style="position:absolute;inset:0;background:radial-gradient(ellipse 90% 60% at 50% 42%, transparent 35%, rgba(2,6,18,0.42) 100%);"></div>

        <!-- Content Layer -->
        <div style="position:relative;width:100%;height:100%;padding:${safeTop}px ${padX}px ${safeBottom}px;display:flex;flex-direction:column;justify-content:space-between;">
          <!-- Top Cinema Eyebrow -->
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <div style="display:inline-flex;align-items:center;gap:12px;padding:10px 20px;border-radius:999px;background:rgba(4,9,20,0.62);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,0.20);">
              <span style="width:9px;height:9px;border-radius:99px;background:${palette.darkAccent};box-shadow:0 0 14px ${palette.darkAccent};"></span>
              <span class="mono" style="font-size:16px;font-weight:700;letter-spacing:0.18em;color:#F8FAFC;">${eyebrow}</span>
            </div>
            ${isCarouselCover
              ? `<div class="swipe-pill" style="background:rgba(255,255,255,0.94);color:#060B16;box-shadow:0 10px 26px rgba(0,0,0,0.35);">SWIPE 01/0${totalSlides} →</div>`
              : `<div class="mono" style="font-size:15px;font-weight:700;letter-spacing:0.18em;color:rgba(255,255,255,0.82);text-shadow:0 2px 12px rgba(0,0,0,0.8);">${escapeHtml(heroStat.value)} • ${escapeHtml(heroStat.label)}</div>`}
          </div>

          <!-- Monumental Bottom-Anchored Poster Title -->
          <div style="display:flex;flex-direction:column;gap:22px;">
            <div class="grotesk" style="font-size:${hSize}px;line-height:0.94;font-weight:700;letter-spacing:-0.038em;color:#FFFFFF;text-shadow:0 12px 38px rgba(0,0,0,0.72);">
              ${renderAccentedHeadline(headline, accentPhrase, 'italic', palette.darkAccent)}
            </div>
            <p style="font-size:${isVerticalReel ? 31 : 27}px;line-height:1.34;color:#E2E8F0;font-weight:500;max-width:90%;text-shadow:0 4px 18px rgba(0,0,0,0.85);">
              ${subline}
            </p>
            <div style="display:flex;align-items:center;justify-content:space-between;border-top:1px solid rgba(255,255,255,0.24);padding-top:22px;margin-top:4px;">
              <div style="display:flex;align-items:center;gap:14px;">
                <div class="logo-chip-dark" style="width:56px;height:56px;border-radius:14px;background:rgba(4,9,20,0.78);backdrop-filter:blur(10px);"><img src="${logoUrl}" alt="" /></div>
                <div>
                  <div class="grotesk" style="font-size:26px;font-weight:700;color:#FFFFFF;letter-spacing:-0.01em;">${brandName}</div>
                  <div class="mono" style="font-size:15px;color:${palette.darkAccent};font-weight:700;">${shortDomain}</div>
                </div>
              </div>
              <div class="mono" style="font-size:14px;font-weight:700;letter-spacing:0.16em;color:#FFFFFF;padding:10px 18px;border-radius:999px;border:1.5px solid ${palette.darkAccent};background:rgba(4,9,20,0.68);">
                ${ctaVerb}
              </div>
            </div>
          </div>
        </div>
      </div>`;
  } else if (archetypeId === 'game_hud_keyart') {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 92 : 84, isVerticalReel ? 68 : 64, isVerticalReel ? 104 : 96);
    const dna = loadBrandCreativeDna(brandMeta?.id);
    const coverHeroUrl = getHeroUrl(brandMeta, brandProfile, (Number(issueNumber) || 0) + 1);
    const metrics = Array.isArray(dna?.hudMetrics) && dna.hudMetrics.length >= 2
      ? dna.hudMetrics.slice(0, 3)
      : [
          { label: heroStat.label || 'LIVE', value: heroStat.value || '60FPS' },
          { label: 'ACCESS', value: 'BROWSER' },
        ];
    const metricsHtml = metrics
      .map(
        (m) => `
        <div style="padding:10px 16px;border-radius:10px;background:rgba(3,8,18,0.68);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,0.2);display:flex;flex-direction:column;gap:2px;">
          <span class="mono" style="font-size:11px;letter-spacing:0.18em;color:${palette.darkAccent};font-weight:700;">${escapeHtml(m.label)}</span>
          <span class="grotesk" style="font-size:21px;font-weight:700;color:#FFFFFF;letter-spacing:0.02em;">${escapeHtml(m.value)}</span>
        </div>`
      )
      .join('');
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#020611;color:#FFFFFF;overflow:hidden;">
        <img src="${coverHeroUrl}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 26%;filter:contrast(1.1) saturate(1.12);" alt="" />
        <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(2,6,18,0.70) 0%, rgba(2,6,18,0.12) 28%, rgba(2,6,18,0.08) 50%, rgba(2,6,18,0.82) 76%, rgba(2,6,18,0.96) 100%);"></div>

        <!-- Subtle precision HUD corner brackets -->
        <div style="position:absolute;top:${safeTop - 22}px;left:${padX - 24}px;width:44px;height:44px;border-top:2.5px solid ${palette.darkAccent};border-left:2.5px solid ${palette.darkAccent};opacity:0.85;"></div>
        <div style="position:absolute;top:${safeTop - 22}px;right:${padX - 24}px;width:44px;height:44px;border-top:2.5px solid ${palette.darkAccent};border-right:2.5px solid ${palette.darkAccent};opacity:0.85;"></div>
        <div style="position:absolute;bottom:${safeBottom - 22}px;left:${padX - 24}px;width:44px;height:44px;border-bottom:2.5px solid ${palette.darkAccent};border-left:2.5px solid ${palette.darkAccent};opacity:0.85;"></div>
        <div style="position:absolute;bottom:${safeBottom - 22}px;right:${padX - 24}px;width:44px;height:44px;border-bottom:2.5px solid ${palette.darkAccent};border-right:2.5px solid ${palette.darkAccent};opacity:0.85;"></div>

        <div style="position:relative;width:100%;height:100%;padding:${safeTop}px ${padX}px ${safeBottom}px;display:flex;flex-direction:column;justify-content:space-between;">
          <!-- Top HUD Header -->
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px;">
            <div style="display:flex;align-items:center;gap:14px;">
              <div class="logo-chip-dark" style="width:58px;height:58px;border-radius:14px;background:rgba(3,8,18,0.78);"><img src="${logoUrl}" alt="" /></div>
              <div>
                <div class="grotesk" style="font-size:26px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#FFFFFF;">${brandName}</div>
                <div class="mono" style="font-size:13px;letter-spacing:0.2em;color:${palette.darkAccent};font-weight:700;">${eyebrow}</div>
              </div>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end;">
              ${isCarouselCover
                ? `<div class="swipe-pill" style="background:${palette.darkAccent};color:#030812;font-size:14px;">01/0${totalSlides} →</div>`
                : metricsHtml}
            </div>
          </div>

          <!-- Bottom Game Key-Art Title Stack -->
          <div style="display:flex;flex-direction:column;gap:20px;">
            ${isCarouselCover ? `<div style="display:flex;gap:10px;flex-wrap:wrap;">${metricsHtml}</div>` : ''}
            <div style="width:92px;height:4px;background:${palette.darkAccent};border-radius:99px;box-shadow:0 0 18px ${palette.darkAccent};"></div>
            <div class="grotesk" style="font-size:${hSize}px;line-height:0.95;font-weight:700;letter-spacing:-0.03em;text-transform:uppercase;color:#FFFFFF;text-shadow:0 10px 36px rgba(0,0,0,0.82);">
              ${renderAccentedHeadline(headline, accentPhrase, 'underline', palette.darkAccent)}
            </div>
            <p style="font-size:${isVerticalReel ? 29 : 26}px;line-height:1.36;color:#E2E8F0;font-weight:500;max-width:90%;text-shadow:0 4px 16px rgba(0,0,0,0.9);">
              ${subline}
            </p>
            <div style="display:flex;align-items:center;justify-content:space-between;padding-top:12px;">
              <span class="mono" style="font-size:16px;font-weight:700;letter-spacing:0.14em;color:${palette.darkAccent};">${shortDomain}</span>
              <span class="mono" style="font-size:13px;letter-spacing:0.2em;color:rgba(255,255,255,0.72);">SENTAIENT STUDIOS</span>
            </div>
          </div>
        </div>
      </div>`;
  } else if (archetypeId === 'editorial_magazine_cover') {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 88 : 80, isVerticalReel ? 66 : 62, isVerticalReel ? 98 : 90);
    const coverHeroUrl = getHeroUrl(brandMeta, brandProfile, (Number(issueNumber) || 0) + 2);
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#050811;color:#FFFFFF;overflow:hidden;">
        <img src="${coverHeroUrl}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 30%;filter:contrast(1.06) saturate(1.14);" alt="" />
        <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(4,7,15,0.68) 0%, rgba(4,7,15,0.08) 32%, rgba(4,7,15,0.12) 54%, rgba(4,7,15,0.84) 79%, rgba(4,7,15,0.96) 100%);"></div>

        <div style="position:relative;width:100%;height:100%;padding:${safeTop - 10}px ${padX}px ${safeBottom}px;display:flex;flex-direction:column;justify-content:space-between;">
          <!-- Giant Magazine Masthead -->
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1.5px solid rgba(255,255,255,0.45);padding-bottom:10px;margin-bottom:8px;">
              <span class="mono" style="font-size:14px;font-weight:700;letter-spacing:0.22em;color:rgba(255,255,255,0.9);">${eyebrow}</span>
              <span class="mono" style="font-size:14px;font-weight:700;letter-spacing:0.18em;color:${palette.darkAccent};">ISSUE № ${issueNumber}</span>
            </div>
            <div class="serif" style="font-size:${isVerticalReel ? 168 : 156}px;line-height:0.82;font-weight:400;letter-spacing:-0.025em;color:#FFFFFF;text-align:center;text-shadow:0 12px 38px rgba(0,0,0,0.48);">
              ${brandName}
            </div>
          </div>

          <!-- Bottom Editorial Cover Story -->
          <div style="display:flex;flex-direction:column;gap:20px;border-left:6px solid ${palette.darkAccent};padding-left:26px;">
            <div class="grotesk" style="font-size:${hSize}px;line-height:0.97;font-weight:700;letter-spacing:-0.03em;color:#FFFFFF;text-shadow:0 10px 30px rgba(0,0,0,0.75);">
              ${renderAccentedHeadline(headline, accentPhrase, 'italic', palette.darkAccent)}
            </div>
            <p style="font-size:${isVerticalReel ? 29 : 26}px;line-height:1.38;color:#E2E8F0;max-width:92%;text-shadow:0 4px 16px rgba(0,0,0,0.85);">
              ${subline}
            </p>
            <div style="display:flex;align-items:center;justify-content:space-between;padding-top:10px;">
              <div style="display:flex;align-items:center;gap:12px;">
                <div class="logo-chip-dark" style="width:46px;height:46px;border-radius:12px;"><img src="${logoUrl}" alt="" /></div>
                <span class="mono" style="font-size:16px;font-weight:700;color:${palette.darkAccent};">${shortDomain}</span>
              </div>
              ${isCarouselCover
                ? `<span class="swipe-pill" style="background:#FFFFFF;color:#050811;font-size:14px;">SWIPE 01/0${totalSlides} →</span>`
                : `<span class="mono" style="font-size:14px;font-weight:700;letter-spacing:0.16em;color:rgba(255,255,255,0.78);">SENTAIENT EDITION</span>`}
            </div>
          </div>
        </div>
      </div>`;
  } else if (archetypeId === 'swiss_color_flood') {
    const fg = palette.floodInk;
    const isDarkFg = fg.toLowerCase().startsWith('#0');
    const ruleColor = isDarkFg ? 'rgba(10,13,20,0.18)' : 'rgba(255,255,255,0.24)';
    const pillBg = isDarkFg ? 'rgba(10,13,20,0.10)' : 'rgba(255,255,255,0.16)';
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 104 : 96, isVerticalReel ? 78 : 72, isVerticalReel ? 116 : 108);
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:${palette.floodBg};color:${fg};padding:${safeTop}px ${padX}px ${safeBottom}px;display:flex;flex-direction:column;justify-content:space-between;">
        <!-- Swiss architectural hairlines -->
        <div style="position:absolute;inset:0;background-image:linear-gradient(to right, ${ruleColor} 1px, transparent 1px),linear-gradient(to bottom, ${ruleColor} 1px, transparent 1px);background-size:${width / 4}px ${height / 5}px;opacity:0.42;pointer-events:none;"></div>
        <div style="position:absolute;top:${safeTop - 20}px;left:${padX}px;right:${padX}px;height:2px;background:${fg};opacity:0.85;"></div>

        <!-- Header -->
        <div style="position:relative;display:flex;align-items:center;justify-content:space-between;padding-top:16px;">
          <div style="display:flex;align-items:center;gap:16px;">
            <span class="mono" style="font-size:18px;font-weight:700;letter-spacing:0.14em;">№ ${issueNumber}</span>
            <span style="width:28px;height:2px;background:${fg};opacity:0.7;"></span>
            <span class="mono" style="font-size:18px;font-weight:700;letter-spacing:0.12em;">${eyebrow}</span>
          </div>
          ${isCarouselCover
            ? `<div class="swipe-pill" style="background:${pillBg};color:${fg};border:1.5px solid ${ruleColor};">SWIPE 01/0${totalSlides} →</div>`
            : `<div class="logo-chip-light" style="background:${isDarkFg ? '#0B0E14' : '#0B0E14'};"><img src="${logoUrl}" alt="" /></div>`}
        </div>

        <!-- Monumental Center Headline (Safe inside 1:1 crop!) -->
        <div style="position:relative;display:flex;flex-direction:column;gap:30px;margin:auto 0;padding:40px 0;">
          <div class="grotesk" style="font-size:${hSize}px;line-height:0.98;font-weight:700;letter-spacing:-0.035em;">
            ${renderAccentedHeadline(headline, accentPhrase, 'underline', isDarkFg ? '#0A0D14' : palette.floodAccent)}
          </div>
          <p style="font-size:${isVerticalReel ? 32 : 29}px;line-height:1.38;font-weight:500;max-width:86%;opacity:0.92;">
            ${subline}
          </p>
        </div>

        <!-- Colophon Footer -->
        <div style="position:relative;display:flex;align-items:center;justify-content:space-between;border-top:2px solid ${fg};padding-top:26px;">
          <div style="display:flex;align-items:center;gap:18px;">
            <div class="logo-chip-light" style="width:58px;height:58px;border-radius:14px;background:#0B0E14;"><img src="${logoUrl}" alt="" /></div>
            <div>
              <div class="grotesk" style="font-size:26px;font-weight:700;letter-spacing:-0.01em;">${brandName}</div>
              <div class="mono" style="font-size:16px;font-weight:500;opacity:0.82;">${shortDomain}</div>
            </div>
          </div>
          <div class="mono" style="font-size:18px;font-weight:700;letter-spacing:0.12em;">SENTAIENT</div>
        </div>
      </div>`;
  } else if (archetypeId === 'sculptural_data_poster') {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 74 : 68, isVerticalReel ? 58 : 54, isVerticalReel ? 82 : 76);
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#070B14;color:#F8FAFC;padding:${safeTop}px ${padX}px ${safeBottom}px;display:flex;flex-direction:column;justify-content:space-between;">
        <!-- Studio ambient keylight -->
        <div style="position:absolute;top:12%;left:50%;transform:translateX(-50%);width:860px;height:860px;background:radial-gradient(circle, ${palette.darkAccent}38 0%, ${palette.darkAccent}10 42%, transparent 72%);pointer-events:none;"></div>
        <div style="position:absolute;top:${isVerticalReel ? 280 : 190}px;left:50%;transform:translateX(-50%);pointer-events:none;">
          ${buildProceduralBrandArtSvg(brandMeta?.id, palette.darkAccent)}
        </div>

        <!-- Top Bar -->
        <div style="position:relative;display:flex;align-items:center;justify-content:space-between;">
          <div style="display:flex;align-items:center;gap:14px;">
            <span style="width:10px;height:10px;border-radius:99px;background:${palette.darkAccent};box-shadow:0 0 18px ${palette.darkAccent};"></span>
            <span class="mono" style="font-size:18px;font-weight:700;letter-spacing:0.16em;color:${palette.darkAccent};">${eyebrow}</span>
          </div>
          ${isCarouselCover
            ? `<div class="swipe-pill" style="background:rgba(255,255,255,0.08);color:#F8FAFC;border:1px solid rgba(255,255,255,0.2);">01 / 0${totalSlides} →</div>`
            : `<div class="logo-chip-dark"><img src="${logoUrl}" alt="" /></div>`}
        </div>

        <!-- Sculptural Metric + Headline centered in IG Safe Zone -->
        <div style="position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;margin:auto 0;gap:24px;">
          <div class="mono" style="font-size:18px;letter-spacing:0.28em;color:rgba(248,250,252,0.72);font-weight:700;">
            ${escapeHtml(heroStat.label)}
          </div>
          <div class="grotesk" style="font-size:${isVerticalReel ? 210 : 196}px;line-height:0.88;font-weight:700;letter-spacing:-0.05em;background:linear-gradient(180deg, #FFFFFF 0%, ${palette.darkAccent} 100%);-webkit-background-clip:text;color:transparent;padding:8px 0;">
            ${escapeHtml(heroStat.value)}
          </div>
          <div style="width:92px;height:3px;background:${palette.darkAccent};border-radius:99px;margin:4px 0;"></div>
          <div class="grotesk" style="font-size:${hSize}px;line-height:1.05;font-weight:700;letter-spacing:-0.03em;max-width:92%;">
            ${renderAccentedHeadline(headline, accentPhrase, 'italic', palette.darkAccent)}
          </div>
          <p style="font-size:${isVerticalReel ? 28 : 26}px;line-height:1.42;color:#CBD5E1;max-width:82%;font-weight:400;">
            ${subline}
          </p>
        </div>

        <!-- Colophon -->
        <div style="position:relative;display:flex;align-items:center;justify-content:space-between;border-top:1px solid rgba(255,255,255,0.14);padding-top:24px;">
          <div style="display:flex;align-items:center;gap:16px;">
            <div class="logo-chip-dark" style="width:54px;height:54px;border-radius:14px;"><img src="${logoUrl}" alt="" /></div>
            <div>
              <div class="grotesk" style="font-size:24px;font-weight:700;color:#FFFFFF;">${brandName}</div>
              <div class="mono" style="font-size:15px;color:#94A3B8;">${shortDomain}</div>
            </div>
          </div>
          <div class="mono" style="font-size:15px;letter-spacing:0.16em;color:rgba(255,255,255,0.58);">SENTAIENT EDITION</div>
        </div>
      </div>`;
  } else if (archetypeId === 'split_editorial_diptych') {
    const imgH = isVerticalReel ? Math.round(height * 0.50) : Math.round(height * 0.52);
    const panelH = height - imgH;
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 74 : 72, isVerticalReel ? 56 : 56, isVerticalReel ? 82 : 78);
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#FAF9F5;color:#0E121B;display:flex;flex-direction:column;">
        <!-- Top vivid full-bleed image — ZERO text clutter over artwork -->
        <div style="position:relative;width:100%;height:${imgH}px;overflow:hidden;">
          <img src="${heroUrl}" style="width:100%;height:100%;object-fit:cover;filter:saturate(1.18) contrast(1.06);" alt="" />
          <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(8,10,16,0.22) 0%, transparent 45%, rgba(8,10,16,0.32) 100%);"></div>
          <div style="position:absolute;top:${isVerticalReel ? 120 : 48}px;left:${padX}px;right:${padX}px;display:flex;justify-content:space-between;align-items:center;">
            <span class="swipe-pill" style="background:rgba(10,14,22,0.72);backdrop-filter:blur(10px);color:#FFFFFF;border:1px solid rgba(255,255,255,0.25);">${eyebrow}</span>
            ${isCarouselCover
              ? `<span class="swipe-pill" style="background:#FFFFFF;color:#0E121B;">SWIPE 01/0${totalSlides} →</span>`
              : ''}
          </div>
          <!-- Accent seam bar -->
          <div style="position:absolute;bottom:0;left:0;right:0;height:8px;background:${palette.floodBg};"></div>
        </div>

        <!-- Floating logo chip straddling the split seam -->
        <div style="position:absolute;top:${imgH - 44}px;left:${padX}px;width:88px;height:88px;border-radius:22px;background:#0B0E14;border:5px solid #FAF9F5;display:flex;align-items:center;justify-content:center;padding:12px;box-shadow:0 18px 36px rgba(10,14,24,0.22);">
          <img src="${logoUrl}" style="max-width:100%;max-height:100%;object-fit:contain;" alt="" />
        </div>

        <!-- Bottom pure alabaster magazine spread -->
        <div style="position:relative;height:${panelH}px;padding:74px ${padX}px ${isVerticalReel ? 140 : 54}px;display:flex;flex-direction:column;justify-content:space-between;">
          <div style="display:flex;flex-direction:column;gap:22px;">
            <div class="grotesk" style="font-size:${hSize}px;line-height:1.01;font-weight:700;letter-spacing:-0.03em;color:#0B0E14;">
              ${renderAccentedHeadline(headline, accentPhrase, 'italic', palette.paperAccent)}
            </div>
            <p style="font-size:${isVerticalReel ? 30 : 27}px;line-height:1.42;color:#334155;font-weight:400;max-width:92%;">
              ${subline}
            </p>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;border-top:1.5px solid #E2DED5;padding-top:22px;">
            <div style="display:flex;align-items:center;gap:14px;">
              <span class="grotesk" style="font-size:24px;font-weight:700;color:#0B0E14;">${brandName}</span>
              <span style="width:6px;height:6px;border-radius:99px;background:${palette.paperAccent};"></span>
              <span class="mono" style="font-size:17px;font-weight:500;color:#475569;">${shortDomain}</span>
            </div>
            <span class="mono" style="font-size:15px;font-weight:700;letter-spacing:0.14em;color:${palette.paperAccent};">№ ${issueNumber}</span>
          </div>
        </div>
      </div>`;
  } else if (archetypeId === 'monolith_hardware_frame') {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 82 : 76, isVerticalReel ? 62 : 60, isVerticalReel ? 90 : 84);
    const frameH = isVerticalReel ? 760 : 540;
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#0B1222;color:#F8FAFC;padding:${safeTop}px ${padX}px ${safeBottom}px;display:flex;flex-direction:column;justify-content:space-between;">
        <!-- Overhead softbox studio gradient + architectural dots -->
        <div style="position:absolute;top:0;left:0;right:0;height:640px;background:radial-gradient(ellipse 80% 70% at 50% -10%, ${palette.darkAccent}36 0%, transparent 72%);pointer-events:none;"></div>
        <div style="position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px);background-size:34px 34px;pointer-events:none;"></div>

        <!-- Top Header -->
        <div style="position:relative;display:flex;align-items:center;justify-content:space-between;">
          <div style="display:flex;align-items:center;gap:14px;">
            <div class="logo-chip-dark" style="width:52px;height:52px;border-radius:14px;"><img src="${logoUrl}" alt="" /></div>
            <div>
              <div class="grotesk" style="font-size:22px;font-weight:700;color:#FFFFFF;">${brandName}</div>
              <div class="mono" style="font-size:14px;color:${palette.darkAccent};letter-spacing:0.14em;">${eyebrow}</div>
            </div>
          </div>
          ${isCarouselCover
            ? `<div class="swipe-pill" style="background:rgba(255,255,255,0.10);color:#FFFFFF;border:1px solid rgba(255,255,255,0.2);">SWIPE 01/0${totalSlides} →</div>`
            : `<span class="mono" style="font-size:16px;font-weight:700;color:rgba(255,255,255,0.55);letter-spacing:0.14em;">EDITION № ${issueNumber}</span>`}
        </div>

        <!-- Centered Headline above hardware bezel -->
        <div style="position:relative;text-align:center;display:flex;flex-direction:column;align-items:center;gap:18px;margin-top:20px;">
          <div class="grotesk" style="font-size:${hSize}px;line-height:1.0;font-weight:700;letter-spacing:-0.032em;max-width:96%;">
            ${renderAccentedHeadline(headline, accentPhrase, 'underline', palette.darkAccent)}
          </div>
          <p style="font-size:${isVerticalReel ? 28 : 25}px;line-height:1.38;color:#CBD5E1;max-width:86%;">
            ${subline}
          </p>
        </div>

        <!-- Double-Bezel Machined Hardware Display Frame -->
        <div style="position:relative;padding:12px;border-radius:36px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.16);box-shadow:0 36px 80px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.25);">
          <div style="width:100%;height:${frameH}px;border-radius:26px;overflow:hidden;position:relative;background:#05070E;">
            <img src="${heroUrl}" style="width:100%;height:100%;object-fit:cover;filter:saturate(1.15) contrast(1.06);" alt="" />
            <div style="position:absolute;inset:0;box-shadow:inset 0 0 0 1px rgba(255,255,255,0.12);border-radius:26px;"></div>
          </div>
        </div>

        <!-- Minimal Domain Colophon -->
        <div style="position:relative;display:flex;align-items:center;justify-content:space-between;padding-top:6px;">
          <span class="mono" style="font-size:17px;color:${palette.darkAccent};font-weight:700;">${shortDomain}</span>
          <span class="mono" style="font-size:15px;letter-spacing:0.16em;color:rgba(255,255,255,0.55);">SENTAIENT ECOSYSTEM</span>
        </div>
      </div>`;
  } else if (archetypeId === 'bold_manifesto_quote') {
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 98 : 92, isVerticalReel ? 74 : 70, isVerticalReel ? 112 : 104);
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#EFECE4;color:#111318;padding:${safeTop}px ${padX}px ${safeBottom}px;display:flex;flex-direction:column;justify-content:space-between;">
        <div class="grain"></div>
        <!-- Architectural top accent strip -->
        <div style="position:absolute;top:0;left:0;right:0;height:14px;background:${palette.floodBg};"></div>

        <!-- Top Masthead -->
        <div style="position:relative;display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #111318;padding-bottom:22px;">
          <div style="display:flex;align-items:center;gap:14px;">
            <span class="mono" style="font-size:17px;font-weight:700;letter-spacing:0.16em;color:${palette.paperAccent};">${eyebrow}</span>
          </div>
          ${isCarouselCover
            ? `<div class="swipe-pill" style="background:#111318;color:#EFECE4;">SWIPE 01/0${totalSlides} →</div>`
            : `<span class="mono" style="font-size:17px;font-weight:700;letter-spacing:0.14em;">ISSUE № ${issueNumber}</span>`}
        </div>

        <!-- Oversized Manifesto Centerpiece -->
        <div style="position:relative;margin:auto 0;display:flex;flex-direction:column;gap:34px;padding:24px 0;">
          <div class="serif" style="font-size:150px;line-height:0.5;color:${palette.paperAccent};margin-bottom:-24px;user-select:none;">“</div>
          <div class="grotesk" style="font-size:${hSize}px;line-height:0.99;font-weight:700;letter-spacing:-0.035em;color:#111318;">
            ${renderAccentedHeadline(headline, accentPhrase, 'highlight', palette.paperAccent, `${palette.paperAccent}24`)}
          </div>
          <div style="width:120px;height:4px;background:#111318;"></div>
          <p style="font-size:${isVerticalReel ? 32 : 29}px;line-height:1.42;color:#333741;font-weight:500;max-width:88%;">
            ${subline}
          </p>
        </div>

        <!-- Bottom Brand Colophon -->
        <div style="position:relative;display:flex;align-items:center;justify-content:space-between;border-top:2px solid #111318;padding-top:24px;">
          <div style="display:flex;align-items:center;gap:16px;">
            <div class="logo-chip-light" style="width:60px;height:60px;border-radius:14px;"><img src="${logoUrl}" alt="" /></div>
            <div>
              <div class="grotesk" style="font-size:26px;font-weight:700;color:#111318;">${brandName}</div>
              <div class="mono" style="font-size:16px;color:#475569;">${shortDomain}</div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;">
            <span class="mono" style="font-size:14px;letter-spacing:0.16em;color:#64748B;">PUBLISHED BY</span>
            <span class="grotesk" style="font-size:20px;font-weight:700;color:#111318;">SentAIent</span>
          </div>
        </div>
      </div>`;
  } else {
    // Default: editorial_ivory_magazine (Light fine-art paper stock + serif/grotesk contrast + double-bezel hero)
    const hSize = getHeadlineFontSize(headline, isVerticalReel ? 88 : 82, isVerticalReel ? 68 : 64, isVerticalReel ? 98 : 92);
    const imgH = isVerticalReel ? 620 : 410;
    bodyHtml = `
      <div style="position:relative;width:${width}px;height:${height}px;background:#F5F1E8;color:#0B0E14;padding:${safeTop}px ${padX}px ${safeBottom}px;display:flex;flex-direction:column;justify-content:space-between;">
        <div class="grain"></div>

        <!-- Magazine Masthead -->
        <div style="position:relative;display:flex;align-items:center;justify-content:space-between;border-bottom:1.5px solid #D5CEC0;padding-bottom:20px;">
          <div style="display:flex;align-items:center;gap:14px;">
            <span class="serif" style="font-size:30px;font-style:italic;color:#0B0E14;">SentAIent</span>
            <span style="color:${palette.paperAccent};font-weight:700;">/</span>
            <span class="mono" style="font-size:16px;font-weight:700;letter-spacing:0.14em;color:${palette.paperAccent};">${eyebrow}</span>
          </div>
          ${isCarouselCover
            ? `<div class="swipe-pill" style="background:${palette.floodBg};color:${palette.floodInk};">01/0${totalSlides} →</div>`
            : `<span class="mono" style="font-size:16px;font-weight:700;letter-spacing:0.14em;color:#475569;">№ ${issueNumber}</span>`}
        </div>

        <!-- Headline Focal Block (IG Safe Zone!) -->
        <div style="position:relative;display:flex;flex-direction:column;gap:20px;margin:24px 0 20px;">
          <div class="grotesk" style="font-size:${hSize}px;line-height:0.99;font-weight:700;letter-spacing:-0.03em;color:#0B0E14;">
            ${renderAccentedHeadline(headline, accentPhrase, 'italic', palette.paperAccent)}
          </div>
          <p style="font-size:${isVerticalReel ? 30 : 26}px;line-height:1.38;color:#334155;font-weight:400;max-width:92%;">
            ${subline}
          </p>
        </div>

        <!-- Machined Double-Bezel Framed Photo -->
        <div style="position:relative;padding:10px;border-radius:30px;background:#EAE4D7;border:1px solid #D5CEC0;box-shadow:0 28px 58px rgba(15,20,32,0.14);">
          <div style="width:100%;height:${imgH}px;border-radius:22px;overflow:hidden;">
            <img src="${heroUrl}" style="width:100%;height:100%;object-fit:cover;filter:saturate(1.12) contrast(1.04);" alt="" />
          </div>
        </div>

        <!-- Minimal Editorial Footer -->
        <div style="position:relative;display:flex;align-items:center;justify-content:space-between;padding-top:24px;">
          <div style="display:flex;align-items:center;gap:14px;">
            <div class="logo-chip-light" style="width:54px;height:54px;border-radius:14px;"><img src="${logoUrl}" alt="" /></div>
            <div>
              <div class="grotesk" style="font-size:24px;font-weight:700;color:#0B0E14;">${brandName}</div>
              <div class="mono" style="font-size:15px;color:#475569;">${shortDomain}</div>
            </div>
          </div>
          <span class="mono" style="font-size:15px;font-weight:700;letter-spacing:0.12em;color:${palette.paperAccent};">${escapeHtml(creative?.heroStat?.value || '')} ${escapeHtml(creative?.heroStat?.label || '')}</span>
        </div>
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
function buildCarouselSlideHtml({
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
}) {
  const palette = getBrandPalette(brandMeta?.id, brandMeta?.accentHex);
  const logoUrl = getLogoUrl(brandMeta, brandProfile);
  const dna = loadBrandCreativeDna(brandMeta?.id);
  const isFullBleedPhotoSlide =
    FULL_BLEED_SLIDE_ARCHETYPES.has(archetypeId) || Boolean(dna?.requireFullBleedVisual);
  const slideHeroUrl = getHeroUrl(brandMeta, brandProfile, slideKind === 'endcard' ? 2 : slideNumber - 1);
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
    ? 'rgba(226,232,240,0.86)'
    : isColorTheme
    ? (slideKind === 'endcard' ? 'rgba(255,255,255,0.86)' : '#475569')
    : isLightTheme
    ? '#475569'
    : '#94A3B8';
  const accent = isFullBleedPhotoSlide
    ? palette.darkAccent
    : isColorTheme
    ? (slideKind === 'endcard' ? palette.floodAccent : palette.paperAccent)
    : isLightTheme
    ? palette.paperAccent
    : palette.darkAccent;
  const surface = isFullBleedPhotoSlide
    ? 'rgba(6,11,24,0.68)'
    : isLightTheme || isColorTheme
    ? '#FFFFFF'
    : 'rgba(255,255,255,0.05)';
  const border = isFullBleedPhotoSlide
    ? 'rgba(255,255,255,0.22)'
    : isLightTheme || isColorTheme
    ? 'rgba(11,14,20,0.12)'
    : 'rgba(255,255,255,0.14)';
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
        <p style="font-size:${isVerticalReel ? 37 : 35}px;line-height:1.45;color:${ink};font-weight:500;max-width:94%;">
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
            <span class="mono" style="font-size:16px;font-weight:700;letter-spacing:0.16em;color:${muted};">✕  THE OLD WAY</span>
            <p style="font-size:${isVerticalReel ? 31 : 29}px;line-height:1.36;color:${muted};font-weight:500;">${escapeHtml(slideData.oldWay || '')}</p>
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
        <p style="font-size:${isVerticalReel ? 35 : 33}px;line-height:1.45;color:${ink};font-weight:500;">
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
        <div class="grotesk" style="font-size:${isVerticalReel ? 82 : 76}px;line-height:1.0;font-weight:700;letter-spacing:-0.03em;color:${ink};">
          ${brandName}
        </div>
        <p style="font-size:${isVerticalReel ? 31 : 28}px;line-height:1.42;color:${muted};max-width:82%;">
          ${escapeHtml(brandMeta?.tagline || creative?.subheadline || '')}
        </p>
        <div style="width:96px;height:4px;background:${accent};border-radius:99px;"></div>
        <div class="mono" style="font-size:26px;font-weight:700;letter-spacing:0.04em;color:${ink};padding:18px 34px;border-radius:999px;border:2px solid ${isColorTheme ? palette.floodAccent : accent};background:${isColorTheme ? 'rgba(0,0,0,0.16)' : surface};">
          ${shortDomain}
        </div>
      </div>
      <div style="text-align:center;">
        <span class="mono" style="font-size:15px;letter-spacing:0.2em;color:${muted};">PART OF THE SENTAIENT AI ECOSYSTEM</span>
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
         <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(3,7,18,0.74) 0%, rgba(3,7,18,0.52) 45%, rgba(3,7,18,0.88) 100%);"></div>`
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
async function startLocalRenderServer(htmlRoutes = {}) {
  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(reqUrl.pathname);

    if (htmlRoutes[pathname]) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(htmlRoutes[pathname]);
      return;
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

async function renderHtmlPagesWithChrome(jobs = []) {
  const routes = {};
  jobs.forEach((job, i) => {
    routes[`/page_${i}.html`] = job.html;
  });

  const { server, port } = await startLocalRenderServer(routes);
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
  });
  await renderHtmlPagesWithChrome([{ html, width, height, outPath }]);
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
  outDir,
  slideCount = 5,
}) {
  fs.mkdirSync(outDir, { recursive: true });
  const width = 1080;
  const height = 1350;
  const slides = creative?.slides || [];
  const targetCount = Math.max(3, Math.min(5, Math.round(Number(slideCount) || 5)));

  const slidePaths = [
    path.join(outDir, 'slide_01_cover.png'),
    path.join(outDir, 'slide_02_shift.png'),
    path.join(outDir, 'slide_03_contrast.png'),
    path.join(outDir, 'slide_04_edge.png'),
    path.join(outDir, 'slide_05_endcard.png'),
  ];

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

  await renderHtmlPagesWithChrome(selectedJobs);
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
      }),
    },
  ];

  await renderHtmlPagesWithChrome(jobs);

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
  return {
    videoPath,
    coverPath,
    framePaths,
    storyBeatPngPath: framePaths[0],
    durationSec: totalDur,
    hasVoiceover: Boolean(audioPath),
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
    });
    await renderHtmlPagesWithChrome([{ html, width: 1080, height: 1920, outPath: tmpPngPath }]);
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
