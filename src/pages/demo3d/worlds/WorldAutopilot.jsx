import React, { useRef, useMemo, useEffect, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Text, useScroll } from '@react-three/drei';
import * as THREE from 'three';

// ============================================================================
// WORLD AUTOPILOT: Autonomous Social Media & Omnichannel Marketing Command Citadel
// Replaces legacy factory/conveyor layout with:
//   1. Atmospheric Broadcast Studio Sky Dome (GLSL emerald/cyan/rose horizon)
//   2. Reflective Obsidian Stage Floor with expanding GLSL Broadcast Pulse Rings
//   3. Central Hero Holographic Global Viral Reach Core (180 hotspots, 16 curved arcs, 32 pulses, 3 gyro rings)
//   4. 4 Curved Panoramic Living Studio Displays (throttled live 512x320 CanvasTextures)
//   5. 6 Floating Omnichannel Social Beacons linked by curved Bezier signal streams & 48 pulse orbs
//   6. Rising Field of 320 Smooth Glowing Viral Impression Orbs
//   7. Crisp Aspect-Preserving Hero Brand Crown (/autopilot_logo.png, auto-exempt from GlobalPageTint)
// ============================================================================

const CORE_POS = [0, -25, -80];
const CORE_RADIUS = 135;

const SKY_VERTEX_SHADER = `
  varying vec3 vWorldDir;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT_SHADER = `
  varying vec3 vWorldDir;
  varying vec2 vUv;
  uniform float uTime;

  void main() {
    float h = clamp(vWorldDir.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 zenith = vec3(0.012, 0.018, 0.055);
    vec3 midIndigo = vec3(0.025, 0.048, 0.115);
    vec3 horizonEmerald = vec3(0.035, 0.28, 0.22);
    vec3 horizonCyan = vec3(0.02, 0.24, 0.36);
    vec3 horizonRose = vec3(0.32, 0.05, 0.16);

    float azimuth = atan(vWorldDir.z, vWorldDir.x);
    float bandMix = 0.5 + 0.5 * sin(azimuth * 2.0 + uTime * 0.18);
    float roseAccent = pow(max(0.0, sin(azimuth - 0.8 - uTime * 0.12)), 4.0);

    vec3 horizon = mix(horizonEmerald, horizonCyan, bandMix);
    horizon = mix(horizon, horizonRose, roseAccent * 0.65);

    float horizonMask = exp(-pow((h - 0.46) * 4.5, 2.0));
    vec3 col = mix(zenith, midIndigo, smoothstep(0.18, 0.52, h));
    col = mix(col, horizon, horizonMask * 0.92);

    // Subtle animated equatorial studio signal waves
    float waveLine = sin(vWorldDir.y * 90.0 - uTime * 1.4) * 0.5 + 0.5;
    float scanBand = smoothstep(0.38, 0.46, h) * (1.0 - smoothstep(0.50, 0.60, h));
    col += vec3(0.06, 0.85, 0.68) * pow(waveLine, 8.0) * scanBand * 0.14;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const STAGE_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const STAGE_FRAGMENT_SHADER = `
  varying vec2 vUv;
  uniform float uTime;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float outerFade = 1.0 - smoothstep(0.55, 0.98, r);
    if (outerFade <= 0.005) discard;

    float angle = atan(p.y, p.x);

    // Expanding concentric omnichannel broadcast pulse rings
    float ringWave1 = pow(0.5 + 0.5 * sin(r * 28.0 - uTime * 2.8), 10.0);
    float ringWave2 = pow(0.5 + 0.5 * sin(r * 16.0 - uTime * 1.7 + 1.5), 14.0);

    // Crisp architectural radial sector lines (12 broadcast sectors)
    float sector = abs(sin(angle * 6.0));
    float sectorLine = 1.0 - smoothstep(0.0, 0.025, sector);

    // Subtle static concentric anchor rings
    float staticRing = pow(0.5 + 0.5 * cos(r * 42.0), 28.0) * 0.45;

    vec3 emerald = vec3(0.06, 0.72, 0.51);
    vec3 cyan = vec3(0.0, 0.89, 1.0);
    vec3 rose = vec3(1.0, 0.20, 0.40);

    vec3 color = vec3(0.0);
    color += emerald * ringWave1 * 0.65;
    color += rose * ringWave2 * 0.50 * (1.0 - smoothstep(0.15, 0.85, r));
    color += cyan * staticRing * 0.55;
    color += emerald * sectorLine * (0.28 + 0.22 * ringWave1) * smoothstep(0.06, 0.16, r);

    // Center platform glow halo beneath the Global Reach Core
    float coreGlow = exp(-r * r * 18.0);
    color += mix(emerald, cyan, 0.5) * coreGlow * 0.55;

    float alpha = clamp((ringWave1 * 0.6 + ringWave2 * 0.45 + staticRing * 0.4 + sectorLine * 0.3 + coreGlow * 0.5), 0.0, 0.92) * outerFade;
    gl_FragColor = vec4(color, alpha);
  }
`;

const PANEL_CONFIGS = [
  {
    id: 'roas',
    position: [-560, 12, -180],
    rotationY: 0.58,
    accent: '#10B981',
    accentAlt: '#FBBF24',
    title: 'ROAS & REVENUE VELOCITY',
  },
  {
    id: 'content',
    position: [-330, 8, -340],
    rotationY: 0.30,
    accent: '#FF3366',
    accentAlt: '#C084FC',
    title: 'OMNICHANNEL CONTENT ENGINE',
  },
  {
    id: 'radar',
    position: [330, 8, -340],
    rotationY: -0.30,
    accent: '#00E5FF',
    accentAlt: '#A855F7',
    title: 'VIRAL ENGAGEMENT RADAR',
  },
  {
    id: 'optimizer',
    position: [560, 12, -180],
    rotationY: -0.58,
    accent: '#FBBF24',
    accentAlt: '#10B981',
    title: 'A/B CREATIVE OPTIMIZER',
  },
];

const BEACON_CONFIGS = [
  { id: 'video', label: 'Short-Form Video', sub: 'Reels · TikTok · Shorts', color: '#FF3366', angle: -2.42, radius: 345, y: 120, speed: 0.075 },
  { id: 'social', label: 'Viral Social', sub: 'X · LinkedIn · Threads', color: '#00E5FF', angle: -1.90, radius: 375, y: -115, speed: 0.068 },
  { id: 'copy', label: 'AI Hooks & Copy', sub: '98.4 Hook Retention', color: '#C084FC', angle: -0.68, radius: 365, y: 135, speed: 0.072 },
  { id: 'roas', label: 'Paid Media ROAS', sub: 'Auto-Bid Scaling', color: '#10B981', angle: 0.25, radius: 385, y: -105, speed: 0.065 },
  { id: 'creator', label: 'Creator Reach', sub: '14.8M Impressions', color: '#FBBF24', angle: 1.15, radius: 345, y: 110, speed: 0.070 },
  { id: 'convert', label: 'Conversion AI', sub: '3.8x Pipeline Lift', color: '#38BDF8', angle: 2.35, radius: 370, y: -95, speed: 0.074 },
];

function createRadialGlowTexture(size = 64) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.82)');
  grad.addColorStop(0.62, 'rgba(255, 255, 255, 0.24)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function renderPanelCanvas(ctx, config, t) {
  const w = 512;
  const h = 320;
  ctx.clearRect(0, 0, w, h);

  // Dark broadcast glass background
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, 'rgba(5, 12, 26, 0.94)');
  bg.addColorStop(1, 'rgba(2, 6, 16, 0.96)');
  drawRoundedRect(ctx, 4, 4, w - 8, h - 8, 18);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = config.accent;
  ctx.stroke();

  // Header strip
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.fillRect(14, 14, w - 28, 36);
  ctx.fillStyle = config.accent;
  ctx.beginPath();
  ctx.arc(30, 32, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '700 15px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#E2E8F0';
  ctx.textBaseline = 'middle';
  ctx.fillText(config.title, 44, 32);

  // Live badge
  ctx.font = '700 11px ui-monospace, SFMono-Regular, monospace';
  ctx.fillStyle = config.accent;
  ctx.textAlign = 'right';
  ctx.fillText('● LIVE', w - 24, 32);
  ctx.textAlign = 'left';

  if (config.id === 'roas') {
    // KPI row
    ctx.font = '800 42px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#10B981';
    ctx.fillText('+418%', 26, 98);
    ctx.font = '600 13px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('BLENDED ROAS', 26, 128);

    ctx.font = '800 32px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#FBBF24';
    ctx.fillText('14.8M', 280, 96);
    ctx.font = '600 13px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('MONTHLY REACH', 280, 126);

    // Animated revenue bars
    const barCount = 12;
    const baseY = 266;
    for (let i = 0; i < barCount; i += 1) {
      const pulse = 0.85 + 0.15 * Math.sin(t * 2.2 + i * 0.65);
      const barH = (26 + i * 7.2) * pulse;
      const bx = 28 + i * 38;
      const grad = ctx.createLinearGradient(0, baseY - barH, 0, baseY);
      grad.addColorStop(0, i >= 9 ? '#FBBF24' : '#10B981');
      grad.addColorStop(1, 'rgba(16, 185, 129, 0.18)');
      ctx.fillStyle = grad;
      drawRoundedRect(ctx, bx, baseY - barH, 24, barH, 4);
      ctx.fill();
    }

    // Exponential conversion curve
    ctx.beginPath();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#6EE7B7';
    for (let i = 0; i <= 40; i += 1) {
      const u = i / 40;
      const x = 28 + u * 452;
      const y = 264 - Math.pow(u, 1.8) * 116 - Math.sin(u * 10 - t * 3.0) * 5;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.font = '600 12px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = '#6EE7B7';
    ctx.fillText('AUTONOMOUS BID ENGINE: ACTIVE // BUDGET AUTO-SCALED', 26, 294);
  } else if (config.id === 'content') {
    // 3 vertical short-form video preview cards
    const cardLabels = ['REEL', 'TIKTOK', 'SHORT'];
    const cardColors = ['#FF3366', '#00E5FF', '#C084FC'];
    for (let i = 0; i < 3; i += 1) {
      const cx = 24 + i * 96;
      const cy = 68;
      const cw = 82;
      const ch = 140;
      const cGrad = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
      cGrad.addColorStop(0, `${cardColors[i]}44`);
      cGrad.addColorStop(1, 'rgba(15, 23, 42, 0.92)');
      drawRoundedRect(ctx, cx, cy, cw, ch, 10);
      ctx.fillStyle = cGrad;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = cardColors[i];
      ctx.stroke();

      // Play icon triangle
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(cx + cw * 0.42, cy + ch * 0.36);
      ctx.lineTo(cx + cw * 0.42, cy + ch * 0.56);
      ctx.lineTo(cx + cw * 0.62, cy + ch * 0.46);
      ctx.closePath();
      ctx.fill();

      ctx.font = '700 11px ui-monospace, SFMono-Regular, monospace';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(cardLabels[i], cx + 10, cy + 20);
      ctx.fillStyle = cardColors[i];
      ctx.fillText(`+${(18 + i * 7 + Math.sin(t * 1.5 + i) * 2).toFixed(0)}K`, cx + 10, cy + ch - 16);
    }

    // Hook Score gauge on right
    ctx.font = '800 36px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#FF3366';
    ctx.fillText('98.4', 326, 106);
    ctx.font = '600 12px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText('AI HOOK SCORE', 326, 134);
    ctx.fillStyle = '#C084FC';
    ctx.fillText('42 POSTS QUEUED', 326, 166);
    ctx.fillStyle = '#38BDF8';
    ctx.fillText('6 CHANNELS SYNCED', 326, 190);

    // Queue progress bars
    const queues = [
      { label: 'TikTok & Reels', pct: 0.78 + 0.14 * Math.sin(t * 0.9), color: '#FF3366' },
      { label: 'YouTube Shorts', pct: 0.62 + 0.22 * Math.sin(t * 0.7 + 1.1), color: '#C084FC' },
      { label: 'X & LinkedIn', pct: 0.84 + 0.10 * Math.sin(t * 0.8 + 2.3), color: '#00E5FF' },
    ];
    queues.forEach((q, idx) => {
      const qy = 232 + idx * 24;
      ctx.font = '600 12px ui-monospace, SFMono-Regular, monospace';
      ctx.fillStyle = '#CBD5E1';
      ctx.fillText(q.label, 24, qy + 6);
      drawRoundedRect(ctx, 166, qy, 320, 12, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fill();
      drawRoundedRect(ctx, 166, qy, Math.max(24, 320 * Math.min(1, q.pct)), 12, 6);
      ctx.fillStyle = q.color;
      ctx.fill();
    });
  } else if (config.id === 'radar') {
    // Animated engagement radar on left
    const rcx = 135;
    const rcy = 180;
    for (let r = 26; r <= 96; r += 23) {
      ctx.beginPath();
      ctx.arc(rcx, rcy, r, 0, Math.PI * 2);
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.35)';
      ctx.stroke();
    }
    const sweep = (t * 1.4) % (Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(rcx, rcy);
    ctx.arc(rcx, rcy, 96, sweep - 0.55, sweep);
    ctx.closePath();
    const sGrad = ctx.createRadialGradient(rcx, rcy, 0, rcx, rcy, 96);
    sGrad.addColorStop(0, 'rgba(0, 229, 255, 0.05)');
    sGrad.addColorStop(1, 'rgba(0, 229, 255, 0.42)');
    ctx.fillStyle = sGrad;
    ctx.fill();

    // Hot nodes
    for (let i = 0; i < 9; i += 1) {
      const a = i * 0.72 + 0.4;
      const d = 28 + (i % 4) * 20;
      const pulse = 3.5 + 1.8 * Math.sin(t * 3.5 + i);
      ctx.beginPath();
      ctx.arc(rcx + Math.cos(a) * d, rcy + Math.sin(a) * d, pulse, 0, Math.PI * 2);
      ctx.fillStyle = i % 3 === 0 ? '#FF3366' : '#00E5FF';
      ctx.fill();
    }

    // Metrics on right
    ctx.font = '800 38px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#00E5FF';
    ctx.fillText('2.9K', 268, 114);
    ctx.font = '600 13px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('SHARES / MINUTE', 268, 144);

    ctx.font = '800 38px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#10B981';
    ctx.fillText('96%', 268, 206);
    ctx.font = '600 13px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('POSITIVE SENTIMENT', 268, 236);

    ctx.font = '600 12px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = '#C084FC';
    ctx.fillText('184 GLOBAL TREND NODES', 268, 274);
  } else {
    // A/B Creative Optimizer
    const drawVariantCard = (x, title, stat, sub, color, winner) => {
      drawRoundedRect(ctx, x, 72, 224, 152, 12);
      ctx.fillStyle = winner ? 'rgba(16, 185, 129, 0.14)' : 'rgba(255, 255, 255, 0.04)';
      ctx.fill();
      ctx.lineWidth = winner ? 2.5 : 1.5;
      ctx.strokeStyle = winner ? '#10B981' : 'rgba(148, 163, 184, 0.35)';
      ctx.stroke();

      ctx.font = '700 13px ui-monospace, SFMono-Regular, monospace';
      ctx.fillStyle = winner ? '#6EE7B7' : '#CBD5E1';
      ctx.fillText(title, x + 16, 98);
      if (winner) {
        ctx.fillStyle = '#FBBF24';
        ctx.fillText('★ WINNER', x + 132, 98);
      }

      ctx.font = '800 40px Inter, system-ui, sans-serif';
      ctx.fillStyle = color;
      ctx.fillText(stat, x + 16, 152);
      ctx.font = '600 13px ui-monospace, SFMono-Regular, monospace';
      ctx.fillStyle = '#CBD5E1';
      ctx.fillText(sub, x + 16, 192);
    };

    drawVariantCard(24, 'HOOK A', '+64%', 'CTR BENCHMARK', '#FBBF24', false);
    drawVariantCard(264, 'HOOK B', '+118%', 'CVR AUTO-SCALED', '#10B981', true);

    // Real-time funnel bar
    ctx.font = '600 12px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('AUTONOMOUS FUNNEL ALLOCATION', 24, 252);
    const split = 0.72 + 0.04 * Math.sin(t * 1.4);
    drawRoundedRect(ctx, 24, 266, 464, 18, 9);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.fill();
    drawRoundedRect(ctx, 24, 266, 464 * split, 18, 9);
    ctx.fillStyle = '#10B981';
    ctx.fill();
    ctx.font = '700 11px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = '#04120B';
    ctx.fillText(`${Math.round(split * 100)}% TO WINNER HOOK B`, 38, 275);
  }
}

function createBeaconTexture(beacon) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 104;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 320, 104);
  bg.addColorStop(0, 'rgba(7, 15, 32, 0.94)');
  bg.addColorStop(1, 'rgba(3, 8, 20, 0.96)');
  drawRoundedRect(ctx, 4, 4, 312, 96, 18);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = beacon.color;
  ctx.stroke();

  // Icon badge circle
  ctx.fillStyle = `${beacon.color}28`;
  ctx.beginPath();
  ctx.arc(52, 52, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = beacon.color;
  ctx.stroke();

  // Custom vector icon per beacon
  ctx.strokeStyle = '#FFFFFF';
  ctx.fillStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  if (beacon.id === 'video') {
    ctx.beginPath();
    ctx.moveTo(45, 39);
    ctx.lineTo(45, 65);
    ctx.lineTo(66, 52);
    ctx.closePath();
    ctx.fill();
  } else if (beacon.id === 'social') {
    ctx.beginPath();
    ctx.arc(42, 52, 5, 0, Math.PI * 2);
    ctx.arc(62, 41, 5, 0, Math.PI * 2);
    ctx.arc(62, 63, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(42, 52);
    ctx.lineTo(62, 41);
    ctx.moveTo(42, 52);
    ctx.lineTo(62, 63);
    ctx.stroke();
  } else if (beacon.id === 'copy') {
    ctx.beginPath();
    ctx.moveTo(54, 34);
    ctx.lineTo(42, 54);
    ctx.lineTo(52, 54);
    ctx.lineTo(49, 70);
    ctx.lineTo(63, 48);
    ctx.lineTo(53, 48);
    ctx.closePath();
    ctx.fill();
  } else if (beacon.id === 'roas') {
    ctx.beginPath();
    ctx.moveTo(36, 63);
    ctx.lineTo(46, 52);
    ctx.lineTo(54, 57);
    ctx.lineTo(67, 40);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(58, 40);
    ctx.lineTo(67, 40);
    ctx.lineTo(67, 49);
    ctx.stroke();
  } else if (beacon.id === 'creator') {
    ctx.beginPath();
    ctx.arc(52, 52, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(52, 52, 13, -0.8, 0.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(52, 52, 13, Math.PI - 0.8, Math.PI + 0.8);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(52, 52, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(52, 52, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(52, 52, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.font = '800 20px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'middle';
  ctx.fillText(beacon.label, 96, 40);

  ctx.font = '600 13px ui-monospace, SFMono-Regular, monospace';
  ctx.fillStyle = beacon.color;
  ctx.fillText(beacon.sub, 96, 68);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function latLonToVec3(lat, lon, radius, target) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  target.set(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
  return target;
}

const _scratchV = new THREE.Vector3();

const WorldAutopilot = ({ position, rotation, visible }) => {
  const { gl, camera } = useThree();
  const scroll = useScroll();
  const [hasLocked, setHasLocked] = useState(false);
  const [logoTexture, setLogoTexture] = useState(null);

  const globeGroupRef = useRef();
  const gyroRefs = useRef([]);
  const beaconRefs = useRef([]);
  const arcPulsesRef = useRef();
  const streamPulsesRef = useRef();
  const ambientOrbsRef = useRef();
  const panelTickRef = useRef({ acc: 0, idx: 0 });

  const skyUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const stageUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  // Load official Autopilot logo with crisp SRGB filtering
  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.load('/autopilot_logo.png', (tex) => {
      if (cancelled) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      setLogoTexture(tex);
    });
    return () => {
      cancelled = true;
    };
  }, [gl]);

  useEffect(() => {
    return () => {
      logoTexture?.dispose?.();
    };
  }, [logoTexture]);

  // Smooth circular radial glow sprite texture (shared by all Points systems — zero square blocks)
  const glowTex = useMemo(() => createRadialGlowTexture(64), []);
  useEffect(() => {
    return () => {
      glowTex?.dispose?.();
    };
  }, [glowTex]);

  // 4 live panoramic studio CanvasTextures
  const studioPanels = useMemo(() => {
    if (typeof document === 'undefined') return [];
    return PANEL_CONFIGS.map((cfg) => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 320;
      const ctx = canvas.getContext('2d');
      if (ctx) renderPanelCanvas(ctx, cfg, 0);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      return { cfg, canvas, ctx, tex };
    });
  }, []);

  useEffect(() => {
    return () => {
      studioPanels.forEach((p) => p.tex.dispose());
    };
  }, [studioPanels]);

  // 6 floating omnichannel beacon textures
  const beaconTextures = useMemo(() => {
    return BEACON_CONFIGS.map((b) => createBeaconTexture(b));
  }, []);

  useEffect(() => {
    return () => {
      beaconTextures.forEach((t) => t?.dispose?.());
    };
  }, [beaconTextures]);

  // Globe meridian & latitude wireframe lattice
  const globeLatticeGeo = useMemo(() => {
    const positions = [];
    const colors = [];
    const cEmerald = new THREE.Color('#10B981');
    const cCyan = new THREE.Color('#00E5FF');
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();

    // Latitude rings
    for (let lat = -60; lat <= 60; lat += 30) {
      const col = lat === 0 ? cCyan : cEmerald;
      for (let lon = -180; lon < 180; lon += 10) {
        latLonToVec3(lat, lon, CORE_RADIUS + 1, a);
        latLonToVec3(lat, lon + 10, CORE_RADIUS + 1, b);
        positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
        colors.push(col.r, col.g, col.b, col.r, col.g, col.b);
      }
    }
    // Longitude meridians
    for (let lon = -180; lon < 180; lon += 30) {
      for (let lat = -85; lat < 85; lat += 10) {
        latLonToVec3(lat, lon, CORE_RADIUS + 1, a);
        latLonToVec3(lat + 10, lon, CORE_RADIUS + 1, b);
        positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
        colors.push(cCyan.r * 0.7, cCyan.g * 0.7, cCyan.b * 0.7, cEmerald.r * 0.7, cEmerald.g * 0.7, cEmerald.b * 0.7);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return geo;
  }, []);

  // 180 pulsing audience city hotspots on globe surface
  const hotspotGeo = useMemo(() => {
    const count = 180;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#10B981'),
      new THREE.Color('#00E5FF'),
      new THREE.Color('#FF3366'),
      new THREE.Color('#FBBF24'),
    ];
    const v = new THREE.Vector3();
    for (let i = 0; i < count; i += 1) {
      const y = 1 - (i / (count - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const golden = 2.3999632297 * i;
      v.set(Math.cos(golden) * radiusAtY, y, Math.sin(golden) * radiusAtY).multiplyScalar(CORE_RADIUS + 3);
      positions[i * 3] = v.x;
      positions[i * 3 + 1] = v.y;
      positions[i * 3 + 2] = v.z;
      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  // 16 curved 3D viral distribution arcs + 32 pulse orbs
  const viralArcs = useMemo(() => {
    const arcCount = 16;
    const segs = 28;
    const linePositions = [];
    const lineColors = [];
    const curves = [];
    const cEmerald = new THREE.Color('#10B981');
    const cRose = new THREE.Color('#FF3366');
    const cCyan = new THREE.Color('#00E5FF');
    const cGold = new THREE.Color('#FBBF24');
    const arcPalette = [cEmerald, cRose, cCyan, cGold];

    for (let i = 0; i < arcCount; i += 1) {
      const lat1 = -48 + ((i * 37) % 96);
      const lon1 = -165 + ((i * 53) % 330);
      const lat2 = -42 + ((i * 29 + 41) % 84);
      const lon2 = lon1 + 55 + ((i * 23) % 90);
      const start = latLonToVec3(lat1, lon1, CORE_RADIUS + 2, new THREE.Vector3());
      const end = latLonToVec3(lat2, lon2, CORE_RADIUS + 2, new THREE.Vector3());
      const mid = start.clone().add(end).multiplyScalar(0.5);
      mid.normalize().multiplyScalar(CORE_RADIUS + 48 + (i % 3) * 18);
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      curves.push({ curve, color: arcPalette[i % arcPalette.length], speed: 0.28 + (i % 4) * 0.08 });

      const pts = curve.getPoints(segs);
      const col = arcPalette[i % arcPalette.length];
      for (let s = 0; s < segs; s += 1) {
        linePositions.push(pts[s].x, pts[s].y, pts[s].z, pts[s + 1].x, pts[s + 1].y, pts[s + 1].z);
        lineColors.push(col.r, col.g, col.b, col.r, col.g, col.b);
      }
    }

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    lineGeo.setAttribute('color', new THREE.Float32BufferAttribute(lineColors, 3));

    const pulseCount = arcCount * 2;
    const pulsePositions = new Float32Array(pulseCount * 3);
    const pulseColors = new Float32Array(pulseCount * 3);
    for (let i = 0; i < arcCount; i += 1) {
      const col = curves[i].color;
      for (let k = 0; k < 2; k += 1) {
        const idx = i * 2 + k;
        pulseColors[idx * 3] = col.r;
        pulseColors[idx * 3 + 1] = col.g;
        pulseColors[idx * 3 + 2] = col.b;
      }
    }
    const pulseGeo = new THREE.BufferGeometry();
    pulseGeo.setAttribute('position', new THREE.BufferAttribute(pulsePositions, 3));
    pulseGeo.setAttribute('color', new THREE.BufferAttribute(pulseColors, 3));

    return { curves, lineGeo, pulseGeo, pulseCount };
  }, []);

  // 6 curved Bezier signal conduits connecting beacons <-> Central Global Reach Core
  const beaconStreams = useMemo(() => {
    const segs = 28;
    const linePositions = [];
    const lineColors = [];
    const curves = [];

    for (let i = 0; i < BEACON_CONFIGS.length; i += 1) {
      const b = BEACON_CONFIGS[i];
      const start = new THREE.Vector3(CORE_POS[0], CORE_POS[1], CORE_POS[2]);
      const end = new THREE.Vector3(
        Math.cos(b.angle) * b.radius,
        b.y,
        CORE_POS[2] + Math.sin(b.angle) * b.radius * 0.55 + 60
      );
      const mid = start.clone().lerp(end, 0.5);
      mid.y += i % 2 === 0 ? 55 : -40;
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const col = new THREE.Color(b.color);
      curves.push({ curve, color: col });

      const pts = curve.getPoints(segs);
      for (let s = 0; s < segs; s += 1) {
        linePositions.push(pts[s].x, pts[s].y, pts[s].z, pts[s + 1].x, pts[s + 1].y, pts[s + 1].z);
        lineColors.push(col.r, col.g, col.b, col.r, col.g, col.b);
      }
    }

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    lineGeo.setAttribute('color', new THREE.Float32BufferAttribute(lineColors, 3));

    const orbsPerStream = 8;
    const pulseCount = BEACON_CONFIGS.length * orbsPerStream;
    const pulsePositions = new Float32Array(pulseCount * 3);
    const pulseColors = new Float32Array(pulseCount * 3);
    for (let i = 0; i < BEACON_CONFIGS.length; i += 1) {
      const col = curves[i].color;
      for (let k = 0; k < orbsPerStream; k += 1) {
        const idx = i * orbsPerStream + k;
        pulseColors[idx * 3] = col.r;
        pulseColors[idx * 3 + 1] = col.g;
        pulseColors[idx * 3 + 2] = col.b;
      }
    }
    const pulseGeo = new THREE.BufferGeometry();
    pulseGeo.setAttribute('position', new THREE.BufferAttribute(pulsePositions, 3));
    pulseGeo.setAttribute('color', new THREE.BufferAttribute(pulseColors, 3));

    return { curves, lineGeo, pulseGeo, pulseCount, orbsPerStream };
  }, []);

  // 320 rising viral impression orbs
  const ambientOrbs = useMemo(() => {
    const count = 320;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const seeds = [];
    const palette = [
      new THREE.Color('#10B981'),
      new THREE.Color('#00E5FF'),
      new THREE.Color('#FF3366'),
      new THREE.Color('#FBBF24'),
    ];
    for (let i = 0; i < count; i += 1) {
      const r = 180 + Math.random() * 880;
      const a = Math.random() * Math.PI * 2;
      const y = -250 + Math.random() * 680;
      const x = Math.cos(a) * r;
      const z = -120 + Math.sin(a) * r * 0.68;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      seeds.push({ y, speed: 18 + Math.random() * 28 });
      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return { geo, seeds, count };
  }, []);

  useEffect(() => {
    return () => {
      globeLatticeGeo.dispose();
      hotspotGeo.dispose();
      viralArcs.lineGeo.dispose();
      viralArcs.pulseGeo.dispose();
      beaconStreams.lineGeo.dispose();
      beaconStreams.pulseGeo.dispose();
      ambientOrbs.geo.dispose();
    };
  }, [globeLatticeGeo, hotspotGeo, viralArcs, beaconStreams, ambientOrbs]);

  useFrame((state, delta) => {
    if (!visible) return;
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    // Preserve legacy Autopilot arrival lock
    if (scroll.offset > 0.29 && scroll.offset < 0.31 && !hasLocked && !window.autopilotLocked) {
      window.autopilotLocked = true;
      setHasLocked(true);
      setTimeout(() => {
        window.autopilotLocked = false;
      }, 1500);
    }
    if ((scroll.offset < 0.27 || scroll.offset > 0.33) && hasLocked) {
      setHasLocked(false);
      window.autopilotLocked = false;
    }

    skyUniforms.uTime.value = t;
    stageUniforms.uTime.value = t;

    // Spin central holographic Global Viral Reach Core
    if (globeGroupRef.current) {
      globeGroupRef.current.rotation.y = t * 0.22;
      globeGroupRef.current.rotation.x = Math.sin(t * 0.35) * 0.08 + 0.16;
    }

    // Counter-rotating gyroscope orbital rings
    const g0 = gyroRefs.current[0];
    const g1 = gyroRefs.current[1];
    const g2 = gyroRefs.current[2];
    if (g0) {
      g0.rotation.x = 0.55 + Math.sin(t * 0.3) * 0.08;
      g0.rotation.y = t * 0.38;
    }
    if (g1) {
      g1.rotation.x = -0.62;
      g1.rotation.z = -t * 0.31;
    }
    if (g2) {
      g2.rotation.y = t * 0.24;
      g2.rotation.z = 0.42 + Math.cos(t * 0.25) * 0.1;
    }

    // Animate 32 viral distribution arc pulses
    if (arcPulsesRef.current) {
      const pAttr = arcPulsesRef.current.geometry.attributes.position;
      const arr = pAttr.array;
      for (let i = 0; i < viralArcs.curves.length; i += 1) {
        const entry = viralArcs.curves[i];
        for (let k = 0; k < 2; k += 1) {
          const u = (t * entry.speed + k * 0.5 + i * 0.11) % 1.0;
          entry.curve.getPoint(u, _scratchV);
          const idx = i * 2 + k;
          arr[idx * 3] = _scratchV.x;
          arr[idx * 3 + 1] = _scratchV.y;
          arr[idx * 3 + 2] = _scratchV.z;
        }
      }
      pAttr.needsUpdate = true;
    }

    // Gently float & billboard 6 omnichannel beacons
    for (let i = 0; i < BEACON_CONFIGS.length; i += 1) {
      const node = beaconRefs.current[i];
      if (!node) continue;
      const b = BEACON_CONFIGS[i];
      const bob = Math.sin(t * 1.4 + i * 1.1) * 14;
      node.position.set(
        Math.cos(b.angle) * b.radius,
        b.y + bob,
        CORE_POS[2] + Math.sin(b.angle) * b.radius * 0.55 + 60
      );
      node.quaternion.copy(camera.quaternion);
    }

    // Animate 48 data pulse orbs along Bezier beacon conduits
    if (streamPulsesRef.current) {
      const sAttr = streamPulsesRef.current.geometry.attributes.position;
      const arr = sAttr.array;
      const { curves, orbsPerStream } = beaconStreams;
      for (let i = 0; i < curves.length; i += 1) {
        const curve = curves[i].curve;
        for (let k = 0; k < orbsPerStream; k += 1) {
          const raw = (t * 0.42 + k / orbsPerStream + i * 0.13) % 1.0;
          const u = k % 2 === 0 ? raw : 1.0 - raw;
          curve.getPoint(u, _scratchV);
          const idx = i * orbsPerStream + k;
          arr[idx * 3] = _scratchV.x;
          arr[idx * 3 + 1] = _scratchV.y;
          arr[idx * 3 + 2] = _scratchV.z;
        }
      }
      sAttr.needsUpdate = true;
    }

    // Rise 320 ambient viral impression orbs
    if (ambientOrbsRef.current) {
      const oAttr = ambientOrbsRef.current.geometry.attributes.position;
      const arr = oAttr.array;
      for (let i = 0; i < ambientOrbs.count; i += 1) {
        const s = ambientOrbs.seeds[i];
        let y = arr[i * 3 + 1] + s.speed * dt;
        if (y > 430) y = -250;
        arr[i * 3 + 1] = y;
      }
      oAttr.needsUpdate = true;
    }

    // Throttled live CanvasTexture refresh (~10 Hz, alternating 1 display per tick)
    panelTickRef.current.acc += dt;
    if (studioPanels.length > 0 && panelTickRef.current.acc >= 0.10) {
      panelTickRef.current.acc = 0;
      const idx = panelTickRef.current.idx % studioPanels.length;
      panelTickRef.current.idx += 1;
      const panel = studioPanels[idx];
      if (panel?.ctx) {
        renderPanelCanvas(panel.ctx, panel.cfg, t);
        panel.tex.needsUpdate = true;
      }
    }
  });

  return (
    <group visible={visible} position={position} rotation={rotation}>
      {/* 1. Atmospheric Broadcast Studio Sky Dome */}
      <mesh>
        <sphereGeometry args={[2200, 48, 32]} />
        <shaderMaterial
          vertexShader={SKY_VERTEX_SHADER}
          fragmentShader={SKY_FRAGMENT_SHADER}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Studio Lighting */}
      <ambientLight intensity={0.45} color="#0c1a2a" />
      <pointLight color="#10B981" intensity={24} distance={1800} position={[-380, 260, 240]} />
      <pointLight color="#FF3366" intensity={18} distance={1600} position={[420, 200, 120]} />
      <pointLight color="#00E5FF" intensity={20} distance={1700} position={[0, 320, -280]} />

      {/* 2. Reflective Obsidian Stage Floor + Expanding GLSL Omnichannel Pulse Disc */}
      <mesh position={[0, -255, -80]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4200, 4200]} />
        <meshStandardMaterial color="#030812" roughness={0.14} metalness={0.92} />
      </mesh>
      <mesh position={[0, -252, -80]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2100, 2100]} />
        <shaderMaterial
          vertexShader={STAGE_VERTEX_SHADER}
          fragmentShader={STAGE_FRAGMENT_SHADER}
          uniforms={stageUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* 3. Central Hero Monument: Holographic Global Viral Reach Core */}
      <group position={CORE_POS}>
        <group ref={globeGroupRef}>
          {/* Translucent Inner Hologram Core */}
          <mesh>
            <sphereGeometry args={[CORE_RADIUS - 3, 36, 28]} />
            <meshBasicMaterial
              color="#042630"
              transparent
              opacity={0.28}
              depthWrite={false}
            />
          </mesh>
          <mesh>
            <sphereGeometry args={[CORE_RADIUS * 0.42, 24, 18]} />
            <meshBasicMaterial
              color="#10B981"
              transparent
              opacity={0.26}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>

          {/* Latitude/Longitude Meridian Lattice */}
          <lineSegments geometry={globeLatticeGeo}>
            <lineBasicMaterial
              vertexColors
              transparent
              opacity={0.58}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </lineSegments>

          {/* 180 Audience City Hotspots */}
          <points geometry={hotspotGeo}>
            <pointsMaterial
              map={glowTex}
              alphaTest={0.01}
              size={13}
              vertexColors
              transparent
              opacity={0.95}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              sizeAttenuation
            />
          </points>

          {/* 16 Curved Viral Distribution Arcs */}
          <lineSegments geometry={viralArcs.lineGeo}>
            <lineBasicMaterial
              vertexColors
              transparent
              opacity={0.52}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </lineSegments>

          {/* 32 Racing Viral Pulse Orbs */}
          <points ref={arcPulsesRef} geometry={viralArcs.pulseGeo}>
            <pointsMaterial
              map={glowTex}
              alphaTest={0.01}
              size={22}
              vertexColors
              transparent
              opacity={1.0}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              sizeAttenuation
            />
          </points>
        </group>

        {/* 3 Counter-Rotating Holographic Gyroscope Orbital Rings */}
        <mesh ref={(el) => { gyroRefs.current[0] = el; }}>
          <torusGeometry args={[175, 2.2, 12, 96]} />
          <meshBasicMaterial
            color="#10B981"
            transparent
            opacity={0.72}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh ref={(el) => { gyroRefs.current[1] = el; }}>
          <torusGeometry args={[208, 1.9, 12, 96]} />
          <meshBasicMaterial
            color="#FF3366"
            transparent
            opacity={0.62}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh ref={(el) => { gyroRefs.current[2] = el; }}>
          <torusGeometry args={[242, 1.6, 12, 96]} />
          <meshBasicMaterial
            color="#00E5FF"
            transparent
            opacity={0.52}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* 4. Curved Panoramic Studio Command Displays */}
      {studioPanels.map((panel) => (
        <group
          key={panel.cfg.id}
          position={panel.cfg.position}
          rotation={[0, panel.cfg.rotationY, 0]}
        >
          {/* Back glow halo */}
          {glowTex && (
            <mesh position={[0, 0, -6]} scale={[335, 225, 1]}>
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial
                map={glowTex}
                color={panel.cfg.accent}
                transparent
                opacity={0.18}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          )}
          {/* Main Live Display */}
          <mesh>
            <planeGeometry args={[268, 168]} />
            <meshBasicMaterial
              map={panel.tex}
              transparent
              depthWrite={false}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* 5. Curved Bezier Signal Conduits + 48 Data Pulse Orbs */}
      <lineSegments geometry={beaconStreams.lineGeo}>
        <lineBasicMaterial
          vertexColors
          transparent
          opacity={0.38}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>
      <points ref={streamPulsesRef} geometry={beaconStreams.pulseGeo} frustumCulled={false}>
        <pointsMaterial
          map={glowTex}
          alphaTest={0.01}
          size={18}
          vertexColors
          transparent
          opacity={0.95}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      {/* 6 Floating Omnichannel Social & Growth Beacons */}
      {BEACON_CONFIGS.map((beacon, idx) => (
        <group
          key={beacon.id}
          ref={(el) => {
            beaconRefs.current[idx] = el;
          }}
          position={[
            Math.cos(beacon.angle) * beacon.radius,
            beacon.y,
            CORE_POS[2] + Math.sin(beacon.angle) * beacon.radius * 0.55 + 60,
          ]}
        >
          {glowTex && (
            <mesh position={[0, 0, -2]} scale={[200, 95, 1]}>
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial
                map={glowTex}
                color={beacon.color}
                transparent
                opacity={0.22}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          )}
          {beaconTextures[idx] && (
            <mesh>
              <planeGeometry args={[146, 48]} />
              <meshBasicMaterial
                map={beaconTextures[idx]}
                transparent
                depthWrite={false}
                side={THREE.DoubleSide}
                toneMapped={false}
              />
            </mesh>
          )}
        </group>
      ))}

      {/* 6. Rising Field of 320 Smooth Viral Impression Orbs */}
      <points ref={ambientOrbsRef} geometry={ambientOrbs.geo} frustumCulled={false}>
        <pointsMaterial
          map={glowTex}
          alphaTest={0.01}
          size={14}
          vertexColors
          transparent
          opacity={0.78}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      {/* 7. Hero Brand Crown (Aspect-Preserving, Auto Tint-Exempt Logo) */}
      <group position={[0, 295, -240]}>
        {glowTex && (
          <>
            <mesh position={[0, 82, -6]} scale={[330, 190, 1]}>
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial
                map={glowTex}
                color="#10B981"
                transparent
                opacity={0.22}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0, 82, -5]} scale={[220, 130, 1]}>
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial
                map={glowTex}
                color="#FF3366"
                transparent
                opacity={0.14}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          </>
        )}
        {logoTexture && (
          <mesh position={[0, 82, 0]}>
            <planeGeometry args={[230, 126]} />
            <meshBasicMaterial
              map={logoTexture}
              transparent
              depthWrite={false}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
        )}

        <Text
          font="/fonts/Roboto.woff"
          fallbackFonts={[]}
          position={[0, -6, 0]}
          fontSize={52}
          color="#FFFFFF"
          outlineWidth={1.8}
          outlineColor="#064E3B"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.12}
        >
          AUTOPILOT
        </Text>

        <Text
          font="/fonts/Roboto.woff"
          fallbackFonts={[]}
          position={[0, -56, 0]}
          fontSize={22}
          color="#34D399"
          outlineWidth={1.2}
          outlineColor="#021D15"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.14}
        >
          AUTONOMOUS SOCIAL MEDIA &amp; GROWTH ENGINE
        </Text>
      </group>
    </group>
  );
};

export default WorldAutopilot;
