import fs from 'fs';
import http from 'http';
import path from 'path';
import { spawn } from 'child_process';
import ffmpegStatic from 'ffmpeg-static';
import { REPO_ROOT } from './env.mjs';
import { findChromeExecutable } from './avatar-3d-renderer.mjs';
import { generateLipSyncTrackForAudio } from './lipsync-engine.mjs';

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeStudioCategoryLabel(rawBadge, brandCategory) {
  const candidate = String(rawBadge || '').trim();
  if (!candidate || /\b(9:16|16:9|1:1|AVATAR REEL|CAROUSEL KIT)\b/i.test(candidate)) {
    return String(brandCategory || 'SENTAIENT ECOSYSTEM').toUpperCase().slice(0, 38);
  }
  return candidate.toUpperCase().slice(0, 42);
}

function selectStudioLightingPreset(brandId) {
  const id = String(brandId || '').toLowerCase();
  if (id === 'legaleagle' || id === 'sentaient' || id === 'sphinx') return 'boardroom';
  if (id === 'icebreaker' || id === 'elevate') return 'daylight';
  if (id === 'maya' || id === 'mindwave' || id === 'interstellar') return 'hologram';
  return 'studio';
}

function selectBaseEmotionForBrand(brandId) {
  const id = String(brandId || '').toLowerCase();
  if (id === 'legaleagle' || id === 'sphinx') return 'neutral';
  return 'happy';
}

function stripForbiddenFreePromoText(text, webUrl) {
  const clean = String(text || '')
    .replace(/\b(sign\s*up\s*(for\s*)?free|free\s+sign\s*up|free\s+account|always\s+free)\b/gi, '')
    .replace(/\s*[•|·-]\s*$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  const domain = String(webUrl || 'sentaient.com').replace(/^https?:\/\//, '');
  if (!clean || clean.length < 8) {
    return `Explore Live in Browser • ${domain}`;
  }
  return clean;
}

/**
 * Builds the full-frame 4-beat HTML5 + Three.js PBR WebGL studio stage.
 * Zero square opaque cutouts, zero AI-gibberish phone mockups, zero debug tags, zero fake buttons.
 */
export function buildBroadcastStageHtml({
  width = 1080,
  height = 1920,
  mode = 'maya_studio_pbr',
  lightingPresetId = 'studio',
  brand = {},
  avatar = {},
  copy = {},
  liveProductFrameUrls = [],
  logoAssetUrl = null,
  editorialBadge = '',
  editorialCtaText = '',
  subtitles = [],
  durationSec = 15,
  fps = 24,
} = {}) {
  const isLandscape = width > height;
  const accentHex = brand?.accentHex || '#00D4FF';
  const brandName = escapeHtml(brand?.name || 'SentAIent');
  const brandTagline = escapeHtml(brand?.tagline || 'Specialized AI web apps live in your browser.');
  const shortDomain = escapeHtml(String(brand?.webUrl || 'https://sentaient.com').replace(/^https?:\/\//, ''));
  const badgeLabel = escapeHtml(
    sanitizeStudioCategoryLabel(editorialBadge || brand?.category, brand?.category || 'SENTAIENT')
  );
  const safeCta = escapeHtml(stripForbiddenFreePromoText(editorialCtaText, brand?.webUrl));
  const hookWords = String(copy?.hook || brand?.name || 'Built for Real-World Leverage')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const proofItems = (Array.isArray(brand?.valueProps) && brand.valueProps.length > 0
    ? brand.valueProps
    : [brand?.tagline || 'Instant access right from any modern browser.'])
    .slice(0, 3);

  const stagePayload = {
    width,
    height,
    isLandscape,
    mode,
    lightingPresetId,
    baseEmotion: selectBaseEmotionForBrand(brand?.id),
    accentHex,
    brandId: brand?.id || 'sentaient',
    brandName: brand?.name || 'SentAIent',
    durationSec: Math.max(4, Number(durationSec) || 15),
    fps: Math.max(15, Number(fps) || 24),
    liveProductFrameUrls: Array.isArray(liveProductFrameUrls) ? liveProductFrameUrls : [],
    subtitles: Array.isArray(subtitles) ? subtitles : [],
    hookWordCount: hookWords.length,
    proofCount: proofItems.length,
  };

  const hookWordsHtml = hookWords
    .map(
      (word, idx) =>
        `<span class="hook-word" data-idx="${idx}" style="display:inline-block;margin-right:0.26em;will-change:transform,opacity;">${escapeHtml(
          word
        )}</span>`
    )
    .join('');

  const productScreensHtml = (liveProductFrameUrls || []).length > 0
    ? liveProductFrameUrls
        .map(
          (url, i) =>
            `<img class="device-screen-img" data-screen="${i}" src="${escapeHtml(
              url
            )}" alt="Live product capture" style="opacity:${i === 0 ? 1 : 0};" />`
        )
        .join('')
    : `<div class="native-product-ui">
        <div class="native-ui-browserbar">
          <span class="ui-dot ui-dot-r"></span>
          <span class="ui-dot ui-dot-y"></span>
          <span class="ui-dot ui-dot-g"></span>
          <span class="ui-url">${shortDomain}</span>
        </div>
        <div class="native-ui-hero">
          <div class="native-ui-pill">LIVE IN BROWSER</div>
          <div class="native-ui-title">${brandName}</div>
          <div class="native-ui-sub">${brandTagline}</div>
        </div>
        <div class="native-ui-cards">
          ${proofItems
            .map(
              (item, idx) => `
          <div class="native-ui-card">
            <span class="native-ui-num">0${idx + 1}</span>
            <span class="native-ui-text">${escapeHtml(item)}</span>
          </div>`
            )
            .join('')}
        </div>
      </div>`;

  const proofCardsHtml = proofItems
    .slice(0, isLandscape ? 2 : 2)
    .map(
      (item, idx) => `
      <div class="proof-card" data-proof="${idx}">
        <div class="proof-accent"></div>
        <div class="proof-body">
          <div class="proof-kicker">CAPABILITY 0${idx + 1}</div>
          <div class="proof-copy">${escapeHtml(item)}</div>
        </div>
      </div>`
    )
    .join('');

  const presenterName = escapeHtml(avatar?.shortName || 'Maya AI');
  const presenterRole = escapeHtml(avatar?.roleTitle || 'Studio Host');
  const headerTop = isLandscape ? 34 : 296;
  const sidePadLeft = isLandscape ? 60 : 72;
  const sidePadRight = isLandscape ? 60 : 204;
  const heroHookFont = isLandscape ? 58 : 60;
  const endLogoSize = isLandscape ? 92 : 108;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: ${width}px;
    height: ${height}px;
    overflow: hidden;
    background: #04070f;
    color: #f8fafc;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", "Segoe UI", Roboto, sans-serif;
    -webkit-font-smoothing: antialiased;
  }

  #stage-root {
    position: relative;
    width: ${width}px;
    height: ${height}px;
    overflow: hidden;
    background: radial-gradient(circle at 50% 24%, #0d172e 0%, #050812 58%, #03050c 100%);
  }

  /* Volumetric animated obsidian studio layers (pure radial gradients avoid slow software blur passes) */
  .aurora-orb {
    position: absolute;
    border-radius: 9999px;
    pointer-events: none;
    will-change: transform, opacity;
  }
  #orb-a {
    width: ${isLandscape ? 1100 : 980}px;
    height: ${isLandscape ? 1100 : 980}px;
    background: radial-gradient(circle, ${accentHex}2a 0%, ${accentHex}0e 40%, transparent 70%);
    top: -320px;
    left: -260px;
  }
  #orb-b {
    width: ${isLandscape ? 960 : 860}px;
    height: ${isLandscape ? 960 : 860}px;
    background: radial-gradient(circle, #3b82f624 0%, #3b82f60a 42%, transparent 70%);
    bottom: -300px;
    right: -240px;
  }
  #rim-halo {
    position: absolute;
    left: 50%;
    top: ${isLandscape ? 42 : 34}%;
    width: ${isLandscape ? 820 : 760}px;
    height: ${isLandscape ? 820 : 760}px;
    transform: translate(-50%, -50%);
    border-radius: 9999px;
    background: radial-gradient(circle, ${accentHex}34 0%, ${accentHex}10 44%, transparent 72%);
    pointer-events: none;
  }
  .studio-grid {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(148, 163, 184, 0.045) 1px, transparent 1px),
      linear-gradient(90deg, rgba(148, 163, 184, 0.045) 1px, transparent 1px);
    background-size: 72px 72px;
    mask-image: radial-gradient(ellipse at 50% 62%, rgba(0,0,0,0.8) 0%, transparent 76%);
    -webkit-mask-image: radial-gradient(ellipse at 50% 62%, rgba(0,0,0,0.8) 0%, transparent 76%);
    pointer-events: none;
  }
  #bokeh-canvas {
    position: absolute;
    inset: 0;
    width: ${width}px;
    height: ${height}px;
    pointer-events: none;
    z-index: 2;
  }

  /* Safe top broadcast header */
  #top-header {
    position: absolute;
    top: ${headerTop}px;
    left: ${sidePadLeft}px;
    right: ${sidePadRight}px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    z-index: 40;
    pointer-events: none;
  }
  .category-pill {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 10px 20px;
    border-radius: 9999px;
    background: rgba(7, 13, 27, 0.72);
    border: 1px solid ${accentHex}66;
    box-shadow: 0 8px 28px rgba(0, 0, 0, 0.35);
    font-size: ${isLandscape ? 16 : 18}px;
    font-weight: 700;
    letter-spacing: 0.12em;
    color: ${accentHex};
  }
  .category-dot {
    width: 8px;
    height: 8px;
    border-radius: 9999px;
    background: ${accentHex};
    box-shadow: 0 0 12px ${accentHex};
  }
  .brand-logo-chip {
    width: ${isLandscape ? 66 : 74}px;
    height: ${isLandscape ? 66 : 74}px;
    padding: 10px;
    border-radius: 18px;
    background: rgba(7, 13, 27, 0.78);
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.4);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .brand-logo-chip img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  /* Single continuous alpha-transparent Maya 3D presenter viewport (morphs cleanly from full hero to cameo) */
  #maya-stage-layer {
    position: absolute;
    left: 0;
    top: 0;
    width: ${width}px;
    height: ${height}px;
    z-index: 15;
    pointer-events: none;
    overflow: hidden;
    will-change: transform, opacity, clip-path;
  }
  #maya-stage-layer canvas {
    width: 100% !important;
    height: 100% !important;
    display: block;
  }
  #maya-stage-layer.hero-feather {
    mask-image: linear-gradient(to bottom, #000 0%, #000 66%, transparent 94%);
    -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 66%, transparent 94%);
  }
  #maya-cameo-ring {
    position: absolute;
    right: ${isLandscape ? 58 : 216}px;
    bottom: ${isLandscape ? 62 : 600}px;
    width: ${isLandscape ? 256 : 268}px;
    height: ${isLandscape ? 256 : 268}px;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, ${accentHex}2a, rgba(7, 13, 27, 0.84) 72%);
    border: 2.5px solid ${accentHex}aa;
    box-shadow: 0 18px 50px rgba(0, 0, 0, 0.65), 0 0 36px ${accentHex}33;
    z-index: 14;
    opacity: 0;
    pointer-events: none;
  }

  /* Option 1 Reactive Voice Orb (active when mode === motion_product_demo) */
  #motion-orb-wrap {
    position: absolute;
    left: 50%;
    top: ${isLandscape ? 43 : 33}%;
    transform: translate(-50%, -50%);
    width: ${isLandscape ? 440 : 520}px;
    height: ${isLandscape ? 440 : 520}px;
    z-index: 12;
    pointer-events: none;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  #motion-orb-canvas {
    width: 100%;
    height: 100%;
  }

  /* Beat 1 Hero Lower-Third & Kinetic Headline */
  #beat1-copy {
    position: absolute;
    left: ${sidePadLeft}px;
    right: ${sidePadRight}px;
    bottom: ${isLandscape ? 120 : 610}px;
    z-index: 25;
    pointer-events: none;
  }
  .presenter-bar {
    display: inline-flex;
    align-items: center;
    gap: 14px;
    padding: 12px 20px;
    border-radius: 16px;
    background: rgba(7, 13, 27, 0.82);
    border: 1px solid ${accentHex}55;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
    margin-bottom: 22px;
  }
  .presenter-accent {
    width: 4px;
    height: 36px;
    border-radius: 4px;
    background: ${accentHex};
    box-shadow: 0 0 14px ${accentHex};
  }
  .presenter-name {
    font-size: ${isLandscape ? 20 : 22}px;
    font-weight: 800;
    color: #ffffff;
    line-height: 1.15;
  }
  .presenter-role {
    font-size: ${isLandscape ? 14 : 16}px;
    font-weight: 600;
    color: ${accentHex};
    margin-top: 2px;
  }
  .hero-brand-kicker {
    font-size: ${isLandscape ? 18 : 20}px;
    font-weight: 800;
    letter-spacing: 0.24em;
    color: ${accentHex};
    margin-bottom: 12px;
  }
  .hero-headline {
    font-size: ${heroHookFont}px;
    font-weight: 850;
    line-height: 1.09;
    letter-spacing: -0.02em;
    color: #ffffff;
    text-shadow: 0 10px 30px rgba(0, 0, 0, 0.65);
    max-width: ${isLandscape ? 920 : 960}px;
  }

  /* Beat 2 Real Product Showcase Device */
  #beat2-demo {
    position: absolute;
    inset: 0;
    z-index: 12;
    pointer-events: none;
    display: flex;
    flex-direction: ${isLandscape ? 'row' : 'column'};
    align-items: center;
    justify-content: ${isLandscape ? 'space-between' : 'flex-start'};
    padding: ${isLandscape ? '128px 340px 130px 72px' : '168px 60px 370px 60px'};
    gap: 28px;
    opacity: 0;
  }
  .demo-header-strip {
    width: ${isLandscape ? '44%' : '100%'};
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .demo-eyebrow {
    font-size: ${isLandscape ? 16 : 18}px;
    font-weight: 800;
    letter-spacing: 0.18em;
    color: ${accentHex};
  }
  .demo-title {
    font-size: ${isLandscape ? 42 : 44}px;
    font-weight: 800;
    line-height: 1.12;
    color: #ffffff;
  }
  .demo-sub {
    font-size: ${isLandscape ? 21 : 24}px;
    line-height: 1.4;
    color: #cbd5e1;
  }
  .device-frame-wrap {
    position: relative;
    width: ${isLandscape ? 380 : 620}px;
    height: ${isLandscape ? 680 : 980}px;
    border-radius: 38px;
    padding: 12px;
    background: linear-gradient(145deg, rgba(255,255,255,0.22), rgba(255,255,255,0.04) 48%, ${accentHex}44);
    box-shadow: 0 36px 90px rgba(0, 0, 0, 0.72), 0 0 60px ${accentHex}22;
    transform-origin: center center;
  }
  .device-inner {
    position: relative;
    width: 100%;
    height: 100%;
    border-radius: 28px;
    overflow: hidden;
    background: #070d1b;
  }
  .device-screen-img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top center;
    transition: none;
  }
  .device-glint {
    position: absolute;
    inset: 0;
    background: linear-gradient(115deg, transparent 30%, rgba(255, 255, 255, 0.16) 48%, transparent 65%);
    pointer-events: none;
  }
  .native-product-ui {
    width: 100%;
    height: 100%;
    padding: 28px 26px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    background: radial-gradient(circle at 50% 0%, ${accentHex}22, #070d1b 65%);
  }
  .native-ui-browserbar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 16px;
    border-radius: 14px;
    background: rgba(15, 23, 42, 0.9);
    border: 1px solid rgba(148, 163, 184, 0.2);
  }
  .ui-dot { width: 10px; height: 10px; border-radius: 9999px; display: inline-block; }
  .ui-dot-r { background: #ef4444; }
  .ui-dot-y { background: #f59e0b; }
  .ui-dot-g { background: #10b981; }
  .ui-url { margin-left: 8px; font-size: 16px; font-weight: 600; color: #e2e8f0; }
  .native-ui-hero { padding: 12px 4px; }
  .native-ui-pill {
    display: inline-block;
    font-size: 13px;
    font-weight: 800;
    letter-spacing: 0.14em;
    color: ${accentHex};
    background: ${accentHex}1f;
    border: 1px solid ${accentHex}55;
    padding: 6px 12px;
    border-radius: 9999px;
    margin-bottom: 12px;
  }
  .native-ui-title { font-size: 36px; font-weight: 800; color: #fff; margin-bottom: 8px; }
  .native-ui-sub { font-size: 20px; line-height: 1.4; color: #cbd5e1; }
  .native-ui-cards { display: flex; flex-direction: column; gap: 14px; margin-top: 6px; }
  .native-ui-card {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    padding: 16px 18px;
    border-radius: 18px;
    background: rgba(15, 23, 42, 0.78);
    border: 1px solid rgba(255, 255, 255, 0.1);
  }
  .native-ui-num { font-size: 16px; font-weight: 800; color: ${accentHex}; padding-top: 2px; }
  .native-ui-text { font-size: 19px; line-height: 1.38; color: #e2e8f0; }

  /* Beat 3 Value Proof Cards */
  #beat3-proof {
    position: absolute;
    left: ${sidePadLeft}px;
    right: ${sidePadRight}px;
    bottom: ${isLandscape ? 110 : 610}px;
    z-index: 25;
    display: flex;
    flex-direction: column;
    gap: 18px;
    opacity: 0;
    pointer-events: none;
  }
  .proof-card {
    display: flex;
    align-items: stretch;
    border-radius: 20px;
    overflow: hidden;
    background: rgba(7, 13, 27, 0.86);
    border: 1px solid ${accentHex}44;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
  }
  .proof-accent {
    width: 6px;
    background: linear-gradient(to bottom, ${accentHex}, #3b82f6);
  }
  .proof-body {
    padding: 18px 24px;
  }
  .proof-kicker {
    font-size: 13px;
    font-weight: 800;
    letter-spacing: 0.16em;
    color: ${accentHex};
    margin-bottom: 6px;
  }
  .proof-copy {
    font-size: ${isLandscape ? 22 : 24}px;
    font-weight: 600;
    line-height: 1.36;
    color: #f8fafc;
  }

  /* Beat 4 Clean Apple-Keynote Editorial End-Card (Zero fake cyan button) */
  #beat4-endcard {
    position: absolute;
    inset: 0;
    z-index: 30;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: ${isLandscape ? '80px 84px' : '296px 204px 610px 72px'};
    opacity: 0;
    pointer-events: none;
  }
  .end-logo-wrap {
    width: ${endLogoSize + 36}px;
    height: ${endLogoSize + 36}px;
    border-radius: 28px;
    padding: 18px;
    background: rgba(10, 18, 36, 0.85);
    border: 1.5px solid ${accentHex}66;
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65), 0 0 48px ${accentHex}28;
    margin-bottom: 30px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .end-logo-wrap img { width: 100%; height: 100%; object-fit: contain; }
  .end-brand {
    font-size: ${isLandscape ? 58 : 66}px;
    font-weight: 850;
    letter-spacing: -0.02em;
    color: #ffffff;
    margin-bottom: 16px;
  }
  .end-tagline {
    font-size: ${isLandscape ? 26 : 29}px;
    line-height: 1.4;
    color: #cbd5e1;
    max-width: 780px;
    margin-bottom: 38px;
  }
  .end-editorial-cta {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 18px 34px;
    border-radius: 18px;
    background: rgba(7, 13, 27, 0.86);
    border-left: 5px solid ${accentHex};
    border-top: 1px solid rgba(255,255,255,0.12);
    border-right: 1px solid rgba(255,255,255,0.12);
    border-bottom: 1px solid rgba(255,255,255,0.12);
  }
  .end-cta-kicker {
    font-size: ${isLandscape ? 18 : 20}px;
    font-weight: 800;
    letter-spacing: 0.1em;
    color: ${accentHex};
  }
  .end-cta-url {
    font-size: ${isLandscape ? 24 : 26}px;
    font-weight: 700;
    color: #ffffff;
  }

  /* Broadcast Kinetic Captions (safe-zone positioned, transparent glow instead of black bar) */
  #captions-wrap {
    position: absolute;
    left: ${sidePadLeft}px;
    right: ${sidePadRight}px;
    bottom: ${isLandscape ? 46 : 492}px;
    z-index: 35;
    display: flex;
    justify-content: center;
    pointer-events: none;
  }
  #captions-text {
    max-width: 960px;
    text-align: center;
    font-size: ${isLandscape ? 36 : 42}px;
    font-weight: 800;
    line-height: 1.24;
    color: #ffffff;
    text-shadow: 0 3px 18px rgba(0, 0, 0, 0.92), 0 1px 4px rgba(0, 0, 0, 0.95);
    padding: 8px 18px;
  }
</style>
<script type="importmap">
{
  "imports": {
    "three": "/three/build/three.module.js",
    "three/addons/": "/three/examples/jsm/"
  }
}
</script>
</head>
<body>
<div id="stage-root">
  <div id="orb-a" class="aurora-orb"></div>
  <div id="orb-b" class="aurora-orb"></div>
  <div id="rim-halo"></div>
  <div class="studio-grid"></div>
  <canvas id="bokeh-canvas" width="${width}" height="${height}"></canvas>

  <header id="top-header">
    <div class="category-pill"><span class="category-dot"></span><span>${badgeLabel}</span></div>
    ${logoAssetUrl ? `<div class="brand-logo-chip"><img src="${escapeHtml(logoAssetUrl)}" alt="${brandName}" /></div>` : ''}
  </header>

  <div id="maya-cameo-ring"></div>
  <div id="maya-stage-layer" class="hero-feather" style="${mode === 'maya_studio_pbr' ? '' : 'display:none;'}"></div>

  <div id="motion-orb-wrap" style="${mode === 'motion_product_demo' ? '' : 'display:none;'}">
    <canvas id="motion-orb-canvas" width="520" height="520"></canvas>
  </div>

  <section id="beat1-copy">
    ${
      mode === 'maya_studio_pbr'
        ? `<div class="presenter-bar">
             <div class="presenter-accent"></div>
             <div>
               <div class="presenter-name">${presenterName}</div>
               <div class="presenter-role">${presenterRole} • Maya Studio</div>
             </div>
           </div>`
        : ''
    }
    <div class="hero-brand-kicker">${brandName.toUpperCase()}</div>
    <div class="hero-headline">${hookWordsHtml}</div>
  </section>

  <section id="beat2-demo">
    <div class="demo-header-strip">
      <div class="demo-eyebrow">LIVE WEB EXPERIENCE</div>
      <div class="demo-title">${brandName}</div>
      <div class="demo-sub">${brandTagline}</div>
    </div>
    <div class="device-frame-wrap" id="device-frame">
      <div class="device-inner">
        ${productScreensHtml}
        <div class="device-glint" id="device-glint"></div>
      </div>
    </div>
  </section>

  <section id="beat3-proof">
    ${proofCardsHtml}
  </section>

  <section id="beat4-endcard">
    ${logoAssetUrl ? `<div class="end-logo-wrap"><img src="${escapeHtml(logoAssetUrl)}" alt="${brandName}" /></div>` : ''}
    <div class="end-brand">${brandName}</div>
    <div class="end-tagline">${brandTagline}</div>
    <div class="end-editorial-cta">
      <div class="end-cta-kicker">${safeCta}</div>
      <div class="end-cta-url">${shortDomain}</div>
    </div>
  </section>

  <div id="captions-wrap">
    <div id="captions-text"></div>
  </div>
</div>

<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { AvatarPresenceEngine, AVATAR_STAGE_LIGHTING_PRESETS } from '/services/mayaAvatarPresence.js';
import { createStudioEnvironmentTexture, applyPhysicalPortraitMaterialPass } from '/services/mayaAvatarLighting.js';
import {
  resolveAvatarHeadRig,
  resolveAvatarLimbChains,
  captureLimbRestPoses,
  applyAnatomicalHeadPose,
  applyAnatomicalArmPose,
  applyFacialExpressionToGlbMesh,
} from '/services/mayaAvatarControls.js';

const CFG = ${JSON.stringify(stagePayload)};
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / Math.max(1e-5, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);

// Deterministic studio bokeh particles (zero random jitter)
const bokehCanvas = document.getElementById('bokeh-canvas');
const bokehCtx = bokehCanvas.getContext('2d');
const BOKEH = Array.from({ length: 24 }, (_, i) => ({
  bx: ((i * 197 + 41) % 100) / 100,
  by: ((i * 313 + 73) % 100) / 100,
  r: 18 + (i % 5) * 14,
  sx: 0.12 + (i % 4) * 0.05,
  sy: 0.09 + ((i + 2) % 4) * 0.04,
  a: 0.045 + (i % 3) * 0.028,
}));

function drawBokeh(t) {
  bokehCtx.clearRect(0, 0, CFG.width, CFG.height);
  for (const b of BOKEH) {
    const cx = (b.bx + Math.sin(t * b.sx + b.by * 6) * 0.04) * CFG.width;
    const cy = (b.by + Math.cos(t * b.sy + b.bx * 6) * 0.035) * CFG.height;
    const g = bokehCtx.createRadialGradient(cx, cy, 0, cx, cy, b.r);
    g.addColorStop(0, CFG.accentHex + Math.round(b.a * 255).toString(16).padStart(2, '0'));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    bokehCtx.fillStyle = g;
    bokehCtx.beginPath();
    bokehCtx.arc(cx, cy, b.r, 0, Math.PI * 2);
    bokehCtx.fill();
  }
}

// Option 1 Reactive Voice Orb Canvas
const orbCanvas = document.getElementById('motion-orb-canvas');
const orbCtx = orbCanvas ? orbCanvas.getContext('2d') : null;
function drawVoiceOrb(t, energy) {
  if (!orbCtx || CFG.mode !== 'motion_product_demo') return;
  const w = orbCanvas.width;
  const h = orbCanvas.height;
  const cx = w / 2;
  const cy = h / 2;
  orbCtx.clearRect(0, 0, w, h);

  const glow = orbCtx.createRadialGradient(cx, cy, 18, cx, cy, w * 0.45);
  glow.addColorStop(0, CFG.accentHex + '66');
  glow.addColorStop(0.55, CFG.accentHex + '1a');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  orbCtx.fillStyle = glow;
  orbCtx.beginPath();
  orbCtx.arc(cx, cy, w * 0.45, 0, Math.PI * 2);
  orbCtx.fill();

  for (let ring = 0; ring < 3; ring += 1) {
    orbCtx.beginPath();
    const baseR = 96 + ring * 34 + energy * (18 + ring * 6);
    for (let a = 0; a <= Math.PI * 2 + 0.05; a += 0.08) {
      const ripple = Math.sin(a * (4 + ring * 2) + t * (3.2 + ring)) * (4 + energy * 18);
      const r = baseR + ripple;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (a === 0) orbCtx.moveTo(x, y);
      else orbCtx.lineTo(x, y);
    }
    orbCtx.closePath();
    orbCtx.strokeStyle = CFG.accentHex + (ring === 0 ? 'ee' : ring === 1 ? '88' : '44');
    orbCtx.lineWidth = ring === 0 ? 3.5 : 2;
    orbCtx.stroke();
  }
}

// Three.js Maya PBR WebGL State
const mayaLayerEl = document.getElementById('maya-stage-layer');
const cameoRingEl = document.getElementById('maya-cameo-ring');
const lightingPreset = AVATAR_STAGE_LIGHTING_PRESETS[CFG.lightingPresetId] || AVATAR_STAGE_LIGHTING_PRESETS.studio;
let renderer = null;
let scene = null;
let camera = null;
let presence = null;
const avatarState = {
  ready: false,
  root: null,
  morphMeshes: [],
  headRig: null,
  limbChains: null,
  limbRestPoses: null,
  spineBone: null,
  spineRestQuat: null,
  chestBone: null,
  chestRestQuat: null,
  faceY: 1.55,
  headTopY: 1.75,
  totalH: 1.75,
  baseRotationY: 0.06,
  webglError: null,
};

function normName(n) {
  return String(n || '').toLowerCase().replace(/[\\s_:-]/g, '');
}
function findBone(root, names) {
  for (const nm of names) {
    const exact = root.getObjectByName(nm);
    if (exact) return exact;
  }
  const set = new Set(names.map(normName));
  let hit = null;
  root.traverse((o) => {
    if (!hit && set.has(normName(o.name))) hit = o;
  });
  return hit;
}
function relaxArmBone(upperArm, childBone, targetDownRad = 1.43) {
  if (!upperArm || !upperArm.parent || !childBone) return;
  upperArm.updateMatrixWorld(true);
  const p0 = new THREE.Vector3();
  const p1 = new THREE.Vector3();
  upperArm.getWorldPosition(p0);
  childBone.getWorldPosition(p1);
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  if (Math.hypot(dx, dy) < 1e-4) return;
  const cur = Math.atan2(-dy, Math.max(1e-4, Math.abs(dx)));
  const delta = targetDownRad - cur;
  if (delta <= 0.03) return;
  const zSign = dx >= 0 ? -1 : 1;
  const pq = new THREE.Quaternion();
  upperArm.parent.getWorldQuaternion(pq);
  const wd = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), zSign * delta);
  const ld = pq.clone().invert().multiply(wd).multiply(pq);
  upperArm.quaternion.premultiply(ld);
  upperArm.updateMatrixWorld(true);
}
function relaxArms(root) {
  const pairs = [
    [['Bip01 L UpperArm', 'Bip01_L_UpperArm'], ['Bip01 L Forearm', 'Bip01_L_Forearm']],
    [['Bip01 R UpperArm', 'Bip01_R_UpperArm'], ['Bip01 R Forearm', 'Bip01_R_Forearm']],
    [['mixamorig:LeftArm', 'mixamorigLeftArm', 'LeftArm'], ['mixamorig:LeftForeArm', 'LeftForeArm']],
    [['mixamorig:RightArm', 'mixamorigRightArm', 'RightArm'], ['mixamorig:RightForeArm', 'RightForeArm']],
  ];
  for (const [u, c] of pairs) relaxArmBone(findBone(root, u), findBone(root, c), 1.43);
}

function initThreeStudio() {
  if (CFG.mode !== 'maya_studio_pbr') return { ok: true, mode: 'motion_product_demo' };
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    const glW = Math.max(320, Math.round(CFG.width * 0.40));
    const glH = Math.max(320, Math.round(CFG.height * 0.40));
    renderer.setSize(glW, glH, false);
    renderer.setPixelRatio(1);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = lightingPreset.exposure || 1.06;
    mayaLayerEl.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(28, CFG.width / CFG.height, 0.05, 40);

    const envTex = createStudioEnvironmentTexture(renderer, CFG.lightingPresetId);
    if (envTex) scene.environment = envTex;

    scene.add(new THREE.HemisphereLight(lightingPreset.hemiSky, lightingPreset.hemiGround, lightingPreset.hemiIntensity || 0.62));
    const keyLight = new THREE.DirectionalLight(lightingPreset.keyColor, lightingPreset.keyIntensity || 1.55);
    keyLight.position.set(1.8, 2.4, 2.6);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(lightingPreset.fillColor, lightingPreset.fillIntensity || 0.68);
    fillLight.position.set(-2.2, 1.4, 1.9);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(CFG.accentHex, (lightingPreset.rimIntensity || 1.15) * 1.25);
    rimLight.position.set(-0.85, 2.1, -2.2);
    scene.add(rimLight);

    presence = new AvatarPresenceEngine();
    return { ok: true };
  } catch (err) {
    avatarState.webglError = err?.message || 'WebGL init failed';
    return { ok: false, error: avatarState.webglError };
  }
}

window.__initStudioAvatar = async (glbUrl) => {
  const initRes = initThreeStudio();
  if (!initRes.ok) return initRes;
  if (CFG.mode !== 'maya_studio_pbr') return { ok: true, mode: 'motion_product_demo' };

  try {
    const loader = new GLTFLoader();
    try {
      const mod = await import('three/addons/libs/meshopt_decoder.module.js');
      if (mod?.MeshoptDecoder) loader.setMeshoptDecoder(mod.MeshoptDecoder);
    } catch {}

    const gltf = await loader.loadAsync(glbUrl);
    const root = gltf.scene || gltf.scenes[0];
    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.frustumCulled = false;
        if (obj.morphTargetDictionary && obj.morphTargetInfluences) {
          avatarState.morphMeshes.push(obj);
        }
      }
    });

    relaxArms(root);
    root.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(root);
    const c = new THREE.Vector3();
    box.getCenter(c);
    root.position.x -= c.x;
    root.position.z -= c.z;
    root.position.y -= box.min.y;
    root.rotation.y = avatarState.baseRotationY;
    root.updateMatrixWorld(true);

    applyPhysicalPortraitMaterialPass(root, lightingPreset.envIntensity || 0.92);

    const aligned = new THREE.Box3().setFromObject(root);
    avatarState.totalH = Math.max(0.4, aligned.max.y - aligned.min.y);
    avatarState.headTopY = Number.isFinite(aligned.max.y) ? aligned.max.y : avatarState.totalH;
    avatarState.headRig = resolveAvatarHeadRig(root);
    avatarState.limbChains = resolveAvatarLimbChains(root);
    avatarState.limbRestPoses = captureLimbRestPoses(avatarState.limbChains);
    avatarState.spineBone = findBone(root, ['Bip01 Spine1', 'Bip01_Spine1', 'Spine', 'mixamorig:Spine']);
    avatarState.spineRestQuat = avatarState.spineBone ? avatarState.spineBone.quaternion.clone() : null;
    avatarState.chestBone = findBone(root, ['Bip01 Spine2', 'Bip01_Spine2', 'UpperChest', 'Chest', 'Spine2']);
    avatarState.chestRestQuat = avatarState.chestBone ? avatarState.chestBone.quaternion.clone() : null;

    let faceY = avatarState.totalH * 0.88;
    const headBone = avatarState.headRig?.head || findBone(root, ['Bip01 Head', 'Bip01_Head', 'Head']);
    if (headBone) {
      const hw = new THREE.Vector3();
      headBone.getWorldPosition(hw);
      if (Number.isFinite(hw.y) && hw.y > avatarState.totalH * 0.45) {
        faceY = hw.y + Math.min(0.05, avatarState.totalH * 0.03);
      }
    }
    avatarState.faceY = faceY;

    scene.add(root);
    avatarState.root = root;
    avatarState.ready = true;
    renderer.render(scene, camera);
    return { ok: true, morphMeshCount: avatarState.morphMeshes.length, totalH: avatarState.totalH, faceY };
  } catch (err) {
    avatarState.webglError = err?.message || 'GLB load failed';
    return { ok: false, error: avatarState.webglError };
  }
};

// DOM animation references
const beat1El = document.getElementById('beat1-copy');
const beat2El = document.getElementById('beat2-demo');
const beat3El = document.getElementById('beat3-proof');
const beat4El = document.getElementById('beat4-endcard');
const orbAEl = document.getElementById('orb-a');
const orbBEl = document.getElementById('orb-b');
const rimHaloEl = document.getElementById('rim-halo');
const deviceFrameEl = document.getElementById('device-frame');
const deviceGlintEl = document.getElementById('device-glint');
const motionOrbWrapEl = document.getElementById('motion-orb-wrap');
const captionsWrapEl = document.getElementById('captions-wrap');
const captionsTextEl = document.getElementById('captions-text');
const hookWordEls = Array.from(document.querySelectorAll('.hook-word'));
const proofCardEls = Array.from(document.querySelectorAll('.proof-card'));
const screenImgEls = Array.from(document.querySelectorAll('.device-screen-img'));

function updateCaptions(timeSec, p) {
  const cues = CFG.subtitles || [];
  const fadeOut = 1 - smoothstep(0.86, 0.90, p);
  captionsWrapEl.style.opacity = String(fadeOut);
  if (fadeOut <= 0.01) return;

  const active = cues.find((c) => timeSec >= c.startSec && timeSec <= c.endSec);
  if (!active) {
    captionsTextEl.innerHTML = '';
    return;
  }
  const words = String(active.text || '').trim().split(/\\s+/).filter(Boolean);
  const progress = clamp((timeSec - active.startSec) / Math.max(0.25, active.endSec - active.startSec), 0, 0.999);
  const activeIdx = Math.min(words.length - 1, Math.floor(progress * words.length));
  captionsTextEl.innerHTML = words
    .map((w, i) => {
      const safeW = w.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      if (i === activeIdx) return '<span style="color:' + CFG.accentHex + ';">' + safeW + '</span>';
      return '<span>' + safeW + '</span>';
    })
    .join(' ');
}

function applySafeGlbArm(armKey, pose, ctx, blend = 0.24) {
  const chain = avatarState.limbChains?.[armKey];
  if (!chain?.upper || !chain?.lower) return;
  const prevU = chain.upper.quaternion.clone();
  const prevL = chain.lower.quaternion.clone();
  applyAnatomicalArmPose(chain, pose, ctx);
  chain.upper.quaternion.slerpQuaternions(prevU, chain.upper.quaternion, blend);
  chain.lower.quaternion.slerpQuaternions(prevL, chain.lower.quaternion, blend);
}

function slerpArmRest(armKey, blend = 0.16) {
  const chain = avatarState.limbChains?.[armKey];
  const rest = avatarState.limbRestPoses?.[armKey];
  if (!chain?.upper || !chain?.lower || !rest?.upper || !rest?.lower) return;
  chain.upper.quaternion.slerp(rest.upper, blend);
  chain.lower.quaternion.slerp(rest.lower, blend);
}

window.__renderStudioFrame = (lip, timeSec) => {
  const dur = CFG.durationSec;
  const p = clamp(timeSec / dur, 0, 1);
  const isSpeaking = Boolean(lip && (lip.energy > 0.03 || lip.PP > 0.22));
  const talkVal = lip?.energy || 0;

  // Ambient studio drift + bokeh
  drawBokeh(timeSec);
  orbAEl.style.transform = 'translate(' + (Math.sin(timeSec * 0.28) * 42).toFixed(1) + 'px,' + (Math.cos(timeSec * 0.24) * 32).toFixed(1) + 'px)';
  orbBEl.style.transform = 'translate(' + (Math.cos(timeSec * 0.22) * -38).toFixed(1) + 'px,' + (Math.sin(timeSec * 0.26) * 28).toFixed(1) + 'px)';

  // 4-Beat scene envelope weights (smooth crossfades over ~0.45s)
  const wBeat1 = 1 - smoothstep(0.22, 0.26, p);
  const wBeat2 = smoothstep(0.22, 0.26, p) * (1 - smoothstep(0.62, 0.66, p));
  const wBeat3 = smoothstep(0.62, 0.66, p) * (1 - smoothstep(0.83, 0.87, p));
  const wBeat4 = smoothstep(0.84, 0.88, p);

  // Beat 1: Hook word stagger + presenter lower-third
  beat1El.style.opacity = String(wBeat1);
  beat1El.style.transform = 'translateY(' + ((1 - wBeat1) * 28).toFixed(1) + 'px)';
  hookWordEls.forEach((el, idx) => {
    const enterT = smoothstep(idx * 0.014, idx * 0.014 + 0.038, p);
    el.style.opacity = String(enterT);
    el.style.transform = 'translateY(' + ((1 - enterT) * 22).toFixed(1) + 'px)';
  });

  // Beat 2: 3D tilted device + live scrolling screen capture
  beat2El.style.opacity = String(wBeat2);
  if (wBeat2 > 0.005) {
    const beat2Local = clamp((p - 0.23) / 0.42, 0, 1);
    const rotY = lerp(CFG.isLandscape ? -10 : -8, CFG.isLandscape ? -3 : 6, beat2Local);
    const scaleD = lerp(0.92, 1.0, smoothstep(0, 0.2, beat2Local));
    deviceFrameEl.style.transform =
      'perspective(1200px) rotateY(' + rotY.toFixed(2) + 'deg) rotateX(3deg) scale(' + scaleD.toFixed(3) + ')';
    deviceGlintEl.style.transform = 'translateX(' + lerp(-120, 140, beat2Local).toFixed(1) + '%)';

    if (screenImgEls.length > 0) {
      const segLen = 1 / screenImgEls.length;
      const activeIdx = Math.min(screenImgEls.length - 1, Math.floor(beat2Local / segLen));
      const localInSeg = (beat2Local - activeIdx * segLen) / segLen;
      screenImgEls.forEach((img, idx) => {
        img.style.opacity = idx === activeIdx ? '1' : '0';
        if (idx === activeIdx) {
          img.style.transform = 'scale(' + lerp(1.0, 1.045, localInSeg).toFixed(4) + ') translateY(' + lerp(0, -14, localInSeg).toFixed(1) + 'px)';
        }
      });
    }
  }

  // Beat 3: Staggered Glassmorphic Proof Cards
  beat3El.style.opacity = String(wBeat3);
  if (wBeat3 > 0.005) {
    const beat3Local = clamp((p - 0.63) / 0.22, 0, 1);
    proofCardEls.forEach((card, idx) => {
      const cIn = smoothstep(idx * 0.14, idx * 0.14 + 0.26, beat3Local);
      card.style.opacity = String(cIn);
      card.style.transform = 'translateY(' + ((1 - cIn) * 26).toFixed(1) + 'px)';
    });
  }

  // Beat 4: Clean Editorial End-Card
  beat4El.style.opacity = String(wBeat4);
  beat4El.style.transform = 'scale(' + lerp(0.95, 1, wBeat4).toFixed(3) + ')';

  // Option 1 Reactive Orb visibility & draw
  if (CFG.mode === 'motion_product_demo') {
    const orbAlpha = clamp(wBeat1 + wBeat3 * 0.9, 0, 1) * (1 - wBeat4);
    motionOrbWrapEl.style.opacity = String(orbAlpha);
    drawVoiceOrb(timeSec, talkVal);
  }

  // Overhauled Maya Studio 3D Presence, PBR Camera & Cameo Transition
  if (CFG.mode === 'maya_studio_pbr' && avatarState.ready) {
    const ps = presence.step({
      time: timeSec,
      dt: 1 / (CFG.fps || 24),
      isSpeaking,
      talkValue: talkVal,
      blinkFrequency: 3.2,
    });

    // Cameo morph envelope during Beat 2 (t = 0 full hero, t = 1 floating cameo orb)
    const cameoT = wBeat2;
    const heroFade = clamp((1 - wBeat4) * (1 - cameoT * 0.08), 0, 1);
    cameoRingEl.style.opacity = String(cameoT * (1 - wBeat4));
    rimHaloEl.style.opacity = String(1 - cameoT * 0.7 - wBeat4 * 0.5);

    if (cameoT > 0.05) {
      mayaLayerEl.classList.remove('hero-feather');
      const rSize = CFG.isLandscape ? 256 : 268;
      const rRight = CFG.isLandscape ? 58 : 48;
      const rBottom = CFG.isLandscape ? 62 : 340;
      const targetLeft = CFG.width - rRight - rSize;
      const targetTop = CFG.height - rBottom - rSize;
      const curLeft = lerp(0, targetLeft, cameoT);
      const curTop = lerp(0, targetTop, cameoT);
      const curW = lerp(CFG.width, rSize, cameoT);
      const curH = lerp(CFG.height, rSize, cameoT);
      mayaLayerEl.style.left = curLeft.toFixed(1) + 'px';
      mayaLayerEl.style.top = curTop.toFixed(1) + 'px';
      mayaLayerEl.style.width = curW.toFixed(1) + 'px';
      mayaLayerEl.style.height = curH.toFixed(1) + 'px';
      mayaLayerEl.style.borderRadius = (cameoT * 999).toFixed(0) + 'px';
    } else {
      mayaLayerEl.classList.add('hero-feather');
      mayaLayerEl.style.left = '0px';
      mayaLayerEl.style.top = '0px';
      mayaLayerEl.style.width = CFG.width + 'px';
      mayaLayerEl.style.height = CFG.height + 'px';
      mayaLayerEl.style.borderRadius = '0px';
    }
    mayaLayerEl.style.opacity = String(heroFade);

    if (heroFade > 0.01) {
      // Dynamic telephoto cinema camera anchored cleanly below headTopY for guaranteed headroom + hands
      const layerW = parseFloat(mayaLayerEl.style.width) || CFG.width;
      const layerH = parseFloat(mayaLayerEl.style.height) || CFG.height;
      const aspect = layerW / Math.max(1, layerH);
      const totalH = avatarState.totalH;
      const headTopY = avatarState.headTopY || totalH;
      const dolly = Math.sin(timeSec * 0.42) * 0.02;
      const heroDist = CFG.isLandscape ? Math.max(1.22, totalH * 0.74) : Math.max(1.48, totalH * 0.88);
      const cameoDist = Math.max(0.68, totalH * 0.41);
      const camDist = lerp(heroDist, cameoDist, cameoT) + dolly;
      const heroLookY = headTopY - totalH * (CFG.isLandscape ? 0.16 : 0.185);
      const cameoLookY = headTopY - totalH * 0.088;
      const lookY = lerp(heroLookY, cameoLookY, cameoT);
      const camX = CFG.isLandscape ? lerp(0.24, 0.01, cameoT) : 0.015;

      if (Math.abs(camera.aspect - aspect) > 0.01) {
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
      }
      camera.position.set(camX, lookY + totalH * 0.025, camDist);
      camera.lookAt(camX * 0.45, lookY, 0);

      // Natural standing posture & breathing
      if (avatarState.root) {
        avatarState.root.rotation.y = avatarState.baseRotationY + ps.spineCounterYaw * 0.55;
      }
      if (avatarState.chestBone && avatarState.chestRestQuat) {
        const qChest = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(ps.breathChest, ps.spineCounterYaw * 0.85, ps.hipSwayRoll * 0.6)
        );
        avatarState.chestBone.quaternion.copy(avatarState.chestRestQuat).multiply(qChest);
      }
      if (avatarState.spineBone && avatarState.spineRestQuat) {
        const qSpine = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(ps.breathChest * 0.7, 0, ps.hipSwayRoll * 0.8)
        );
        avatarState.spineBone.quaternion.copy(avatarState.spineRestQuat).multiply(qSpine);
      }

      // Anatomical head motion synced to cadence + emphasis nods
      if (avatarState.headRig) {
        const empNod = (lip?.emphasis || 0) * -0.045;
        const targetYaw = ps.eyeGazeX * 0.09 + Math.sin(timeSec * 0.55) * 0.035;
        const targetPitch = (isSpeaking ? Math.sin(timeSec * 4.8) * talkVal * 0.026 : 0) + empNod;
        const targetRoll = (isSpeaking ? Math.cos(timeSec * 3.4) * talkVal * 0.014 : 0) + ps.hipSwayRoll * 0.6;
        const prev = avatarState.headRig.currentPose || { yawRad: 0, pitchRad: 0, rollRad: 0 };
        applyAnatomicalHeadPose(avatarState.headRig, {
          yawRad: lerp(prev.yawRad, targetYaw, 0.14),
          pitchRad: lerp(prev.pitchRad, targetPitch, 0.14),
          rollRad: lerp(prev.rollRad, targetRoll, 0.14),
        });
      }

      // Conversational collision-safe arm/hand gestures from AvatarPresenceEngine
      const ctx = {
        root: avatarState.root,
        chains: avatarState.limbChains,
        headRig: avatarState.headRig,
        vrm: null,
      };
      if (isSpeaking && ps.convoArmRight.activeWeight > 0.04) {
        applySafeGlbArm('rightArm', {
          ...ps.convoArmRight,
          flexionRad: ps.convoArmRight.flexionRad * 1.18,
          elbowFlexionRad: Math.min(1.8, ps.convoArmRight.elbowFlexionRad * 1.15),
        }, ctx);
      } else {
        slerpArmRest('rightArm');
      }
      if (isSpeaking && ps.convoArmLeft.activeWeight > 0.04) {
        applySafeGlbArm('leftArm', {
          ...ps.convoArmLeft,
          flexionRad: ps.convoArmLeft.flexionRad * 1.15,
          elbowFlexionRad: Math.min(1.7, ps.convoArmLeft.elbowFlexionRad * 1.12),
        }, ctx);
      } else {
        slerpArmRest('leftArm');
      }

      // Full facial expression + micro-saccades + double-blinks + phoneme lip sync
      const dynamicEmotion =
        p > 0.25 && p < 0.55 && CFG.baseEmotion === 'happy' && (lip?.emphasis || 0) < 0.25
          ? 'neutral'
          : CFG.baseEmotion;
      for (const mesh of avatarState.morphMeshes) {
        applyFacialExpressionToGlbMesh(mesh, dynamicEmotion, {
          isSpeaking,
          talkValue: talkVal,
          lipSync: lip || null,
          lipSyncIntensity: 'balanced',
          blinkVal: ps.blinkVal,
          eyeGazeX: ps.eyeGazeX,
          eyeGazeY: ps.eyeGazeY,
          vocalBrowBoost: ps.vocalBrowBoost,
          cheekWarmth: ps.cheekWarmth,
          smileStrength: dynamicEmotion === 'happy' ? 0.30 : 0.12,
          lerpAlpha: 0.42,
          time: timeSec,
        });
      }

      renderer.render(scene, camera);
    }
  }

  updateCaptions(timeSec, p);
  return { ok: true, mode: CFG.mode, mayaReady: avatarState.ready };
};
</script>
</body>
</html>`;
}

function startBroadcastStageServer({ stageHtml, outDir }) {
  const threeDir = path.join(REPO_ROOT, 'node_modules', 'three');
  const avatarsDir = path.join(REPO_ROOT, 'public', 'avatars');
  const servicesDir = path.join(REPO_ROOT, 'src', 'services');
  const publicDir = path.join(REPO_ROOT, 'public');

  const resolveStaticTarget = (cleanUrl) => {
    const mapPrefix = [
      ['/three/', threeDir],
      ['/avatars/', avatarsDir],
      ['/services/', servicesDir],
      ['/assets/', publicDir],
      ['/capture/', outDir],
    ];

    for (const [prefix, baseDir] of mapPrefix) {
      if (!baseDir || !cleanUrl.startsWith(prefix)) continue;
      const rel = cleanUrl.slice(prefix.length).replace(/\.\./g, '');
      const full = path.join(baseDir, rel);
      const resolvedBase = path.resolve(baseDir);
      const resolvedTarget = path.resolve(full);
      if (!resolvedTarget.startsWith(resolvedBase)) return null;

      if (fs.existsSync(resolvedTarget) && !fs.statSync(resolvedTarget).isDirectory()) {
        return resolvedTarget;
      }
      // Automatically resolve extensionless ES module imports inside /services/*
      if (!path.extname(resolvedTarget) && fs.existsSync(`${resolvedTarget}.js`)) {
        return `${resolvedTarget}.js`;
      }
      return null;
    }
    return null;
  };

  const server = http.createServer((req, res) => {
    const cleanUrl = String(req.url || '/').split('?')[0];
    if (cleanUrl === '/stage.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(stageHtml);
      return;
    }

    const filePath = resolveStaticTarget(cleanUrl);
    if (!filePath) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_MAP[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

async function launchStudioBrowser(puppeteerMod) {
  const args = [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--mute-audio',
  ];
  try {
    return await puppeteerMod.launch({
      headless: 'shell',
      args,
      timeout: 60000,
      protocolTimeout: 90000,
    });
  } catch (shellErr) {
    return await puppeteerMod.launch({
      headless: 'new',
      args,
      timeout: 45000,
      protocolTimeout: 90000,
    }).catch(() => {
      throw shellErr;
    });
  }
}

async function encodeBroadcastFramesWithAudio({ outPath, audioPath, durationSec, fps = 20, onReady }) {
  const proc = spawn(ffmpegStatic, [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'mjpeg',
    '-framerate', String(fps),
    '-i', 'pipe:0',
    '-i', audioPath,
    '-map', '0:v:0',
    '-map', '1:a:0',
    '-c:v', 'libx264',
    '-crf', '19',
    '-preset', 'veryfast',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-t', String(durationSec),
    '-shortest',
    '-movflags', '+faststart',
    outPath,
  ]);

  let stderr = '';
  proc.stderr.on('data', (d) => {
    stderr += d.toString();
  });

  const donePromise = new Promise((resolve, reject) => {
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg studio encode failed (${code}): ${stderr.slice(-500)}`));
    });
  });

  await onReady(async (buf) => {
    if (!proc.stdin.write(buf)) {
      await new Promise((r) => proc.stdin.once('drain', r));
    }
  });
  proc.stdin.end();
  await donePromise;
}

/**
 * Renders a 30fps full-frame broadcast MP4 video using either:
 *  - `maya_studio_pbr` (Overhauled Maya PBR 3D Studio + AvatarPresenceEngine + alpha composite + live product beats)
 *  - `motion_product_demo` (Option 1 Multi-Scene Kinetic Motion Graphics + Live Product Demo)
 * Automatically degrades to `motion_product_demo` if headless WebGL cannot initialize on the host.
 */
export async function renderBroadcastStudioVideo({
  brand,
  brandProfile = null,
  avatar,
  copy,
  audioPath,
  masterAudioPath = null,
  durationSec = 15,
  subtitles = [],
  width = 1080,
  height = 1920,
  fps = 20,
  outPath,
  outDir,
  engineId = 'maya_studio_pbr',
  liveProductFrames = [],
  editorialBadge = '',
  editorialCtaText = '',
  timelineOutPath = null,
}) {
  const safeOutDir = outDir || path.dirname(outPath);
  fs.mkdirSync(safeOutDir, { recursive: true });

  const mergedBrand = brandProfile
    ? {
        ...brand,
        accentHex: brandProfile?.theme?.accentHex || brand?.accentHex,
        bgHex: brandProfile?.theme?.bgHex || brand?.bgHex,
        logoAsset: brandProfile?.assets?.logoAsset || brand?.logoAsset,
        category: brandProfile?.theme?.badgeText || brand?.category,
      }
    : brand;

  const requestedMode = engineId === 'motion_product_demo' ? 'motion_product_demo' : 'maya_studio_pbr';
  const lipTrack = await generateLipSyncTrackForAudio({
    text: copy?.voiceoverScript || copy?.hook || mergedBrand?.tagline || '',
    audioPath,
    durationSec,
    fps,
  });

  if (timelineOutPath) {
    fs.writeFileSync(
      timelineOutPath,
      JSON.stringify(
        {
          fps,
          engineRequested: requestedMode,
          speechIslandsCount: lipTrack.speechIslandsCount,
          frameCount: lipTrack.frameCount,
          durationSec: lipTrack.durationSec,
          framesSample: lipTrack.frames.filter((_, idx) => idx % 5 === 0),
        },
        null,
        2
      ),
      'utf-8'
    );
  }

  let puppeteerMod;
  try {
    puppeteerMod = (await import('puppeteer')).default;
  } catch {
    try {
      puppeteerMod = (await import('puppeteer-core')).default;
    } catch (err) {
      return {
        rendered: false,
        engineUsed: 'ffmpeg_fallback',
        reason: `Puppeteer unavailable: ${err.message}`,
        speechIslandsCount: lipTrack.speechIslandsCount || 0,
      };
    }
  }

  const liveUrls = (liveProductFrames || [])
    .filter((p) => p && fs.existsSync(p))
    .map((p) => `/capture/${path.basename(p)}`);

  const logoRel = String(mergedBrand?.logoAsset || '').replace(/^public\//, '');
  const logoAssetUrl = logoRel && fs.existsSync(path.join(REPO_ROOT, 'public', logoRel)) ? `/assets/${logoRel}` : null;

  const runPass = async (passMode) => {
    const glbRel = avatar?.glbAsset || 'public/avatars/enterprise/business-female-03.glb';
    const glbExists = fs.existsSync(path.join(REPO_ROOT, glbRel));
    const effectiveMode = passMode === 'maya_studio_pbr' && glbExists ? 'maya_studio_pbr' : 'motion_product_demo';

    const stageHtml = buildBroadcastStageHtml({
      width,
      height,
      mode: effectiveMode,
      lightingPresetId: selectStudioLightingPreset(mergedBrand?.id),
      brand: mergedBrand,
      avatar,
      copy,
      liveProductFrameUrls: liveUrls,
      logoAssetUrl,
      editorialBadge: editorialBadge || sanitizeStudioCategoryLabel(brandProfile?.theme?.badgeText, mergedBrand?.category),
      editorialCtaText: editorialCtaText || brandProfile?.approvedCtas?.[0] || `EXPLORE ${String(mergedBrand?.name || 'SENTAIENT').toUpperCase()}`,
      subtitles,
      durationSec: lipTrack.durationSec,
      fps,
    });

    let serverHandle = null;
    let browser = null;
    try {
      serverHandle = await startBroadcastStageServer({ stageHtml, outDir: safeOutDir });
      browser = await launchStudioBrowser(puppeteerMod);

      const page = await browser.newPage();
      await page.setViewport({ width, height, deviceScaleFactor: 1 });
      await page.goto(`http://127.0.0.1:${serverHandle.port}/stage.html`, {
        waitUntil: 'networkidle2',
        timeout: 25000,
      });

      const glbHttpUrl = `/${glbRel.replace(/^public\//, '')}`;
      const initResult = await page.evaluate(async (url) => {
        return await window.__initStudioAvatar(url);
      }, glbHttpUrl);

      if (effectiveMode === 'maya_studio_pbr' && !initResult?.ok) {
        return {
          rendered: false,
          webglFailed: true,
          reason: initResult?.error || 'Maya WebGL avatar failed to initialize',
        };
      }

      const cdp = await page.target().createCDPSession();
      const renderStart = Date.now();
      await encodeBroadcastFramesWithAudio({
        outPath,
        audioPath: masterAudioPath && fs.existsSync(masterAudioPath) ? masterAudioPath : audioPath,
        durationSec: lipTrack.durationSec,
        fps,
        onReady: async (writeFrame) => {
          for (let f = 0; f < lipTrack.frames.length; f += 1) {
            const lip = lipTrack.frames[f];
            const t = f / fps;
            await page.evaluate(({ l, time }) => window.__renderStudioFrame(l, time), { l: lip, time: t });
            const shot = await cdp.send('Page.captureScreenshot', {
              format: 'jpeg',
              quality: 90,
              fromSurface: true,
            });
            await writeFrame(Buffer.from(shot.data, 'base64'));
            if ((f + 1) % 40 === 0 || f === lipTrack.frames.length - 1) {
              const avgMs = Math.round((Date.now() - renderStart) / (f + 1));
              console.log(`[StudioVideo] Progress ${f + 1}/${lipTrack.frames.length} (${avgMs}ms/frame)`);
            }
          }
        },
      });

      return {
        rendered: true,
        engineUsed: effectiveMode,
        speechIslandsCount: lipTrack.speechIslandsCount || 0,
        frameCount: lipTrack.frameCount,
        liveScreensCount: liveUrls.length,
        durationSec: lipTrack.durationSec,
      };
    } finally {
      if (browser) await browser.close().catch(() => {});
      if (serverHandle?.server) await new Promise((r) => serverHandle.server.close(r));
    }
  };

  try {
    const firstPass = await runPass(requestedMode);
    if (firstPass.rendered) return firstPass;

    if (firstPass.webglFailed && requestedMode === 'maya_studio_pbr') {
      console.warn(`[StudioVideo] Maya WebGL fallback -> motion_product_demo (${firstPass.reason})`);
      const fallbackPass = await runPass('motion_product_demo');
      if (fallbackPass.rendered) {
        return { ...fallbackPass, fallbackTriggered: true, fallbackReason: firstPass.reason };
      }
    }
    return {
      rendered: false,
      engineUsed: 'ffmpeg_fallback',
      reason: firstPass.reason || 'Broadcast studio pass failed',
      speechIslandsCount: lipTrack.speechIslandsCount || 0,
    };
  } catch (err) {
    console.warn(`[StudioVideo] Broadcast render error (${err.message})`);
    return {
      rendered: false,
      engineUsed: 'ffmpeg_fallback',
      reason: err.message,
      speechIslandsCount: lipTrack.speechIslandsCount || 0,
    };
  }
}
