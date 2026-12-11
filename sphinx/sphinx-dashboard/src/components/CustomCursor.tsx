"use client";
import React, { useMemo, useEffect } from 'react';
import { CursorSettings } from '../lib/useSettings';

export const CURSOR_SHAPES: Record<string, {
  name: string;
  icon: string;
  imageUrl?: string;
  hoverImageUrl?: string;
  create: (color: string, secondary?: string) => string | null;
}> = {
  sun: {
    name: 'Sun',
    icon: '☀️',
    create: (color) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="32" height="32">
      <g>
        <polygon points="46,35 54,35 50,8" fill="${color}" transform="rotate(0,50,50)"/>
        <polygon points="46,35 54,35 50,8" fill="${color}" transform="rotate(45,50,50)"/>
        <polygon points="46,35 54,35 50,8" fill="${color}" transform="rotate(90,50,50)"/>
        <polygon points="46,35 54,35 50,8" fill="${color}" transform="rotate(135,50,50)"/>
        <polygon points="46,35 54,35 50,8" fill="${color}" transform="rotate(180,50,50)"/>
        <polygon points="46,35 54,35 50,8" fill="${color}" transform="rotate(225,50,50)"/>
        <polygon points="46,35 54,35 50,8" fill="${color}" transform="rotate(270,50,50)"/>
        <polygon points="46,35 54,35 50,8" fill="${color}" transform="rotate(315,50,50)"/>
        <polygon points="48,35 52,35 50,18" fill="${color}" transform="rotate(22.5,50,50)"/>
        <polygon points="48,35 52,35 50,18" fill="${color}" transform="rotate(67.5,50,50)"/>
        <polygon points="48,35 52,35 50,18" fill="${color}" transform="rotate(112.5,50,50)"/>
        <polygon points="48,35 52,35 50,18" fill="${color}" transform="rotate(157.5,50,50)"/>
        <polygon points="48,35 52,35 50,18" fill="${color}" transform="rotate(202.5,50,50)"/>
        <polygon points="48,35 52,35 50,18" fill="${color}" transform="rotate(247.5,50,50)"/>
        <polygon points="48,35 52,35 50,18" fill="${color}" transform="rotate(292.5,50,50)"/>
        <polygon points="48,35 52,35 50,18" fill="${color}" transform="rotate(337.5,50,50)"/>
        <circle cx="50" cy="50" r="15" fill="none" stroke="${color}" stroke-width="5"/>
      </g>
    </svg>`
  },
  sun2: {
    name: 'Tribal Sun',
    icon: '🌞',
    create: (color) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="32" height="32">
      <g>
        <circle cx="50" cy="50" r="20" fill="#050811"/>
        <circle cx="50" cy="50" r="22" fill="none" stroke="${color}" stroke-width="4.5"/>
        <polyline points="43.5,27 50,5 56.5,27" fill="none" stroke="${color}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" transform="rotate(0,50,50)"/>
        <polyline points="43.5,27 50,5 56.5,27" fill="none" stroke="${color}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" transform="rotate(45,50,50)"/>
        <polyline points="43.5,27 50,5 56.5,27" fill="none" stroke="${color}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" transform="rotate(90,50,50)"/>
        <polyline points="43.5,27 50,5 56.5,27" fill="none" stroke="${color}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" transform="rotate(135,50,50)"/>
        <polyline points="43.5,27 50,5 56.5,27" fill="none" stroke="${color}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" transform="rotate(180,50,50)"/>
        <polyline points="43.5,27 50,5 56.5,27" fill="none" stroke="${color}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" transform="rotate(225,50,50)"/>
        <polyline points="43.5,27 50,5 56.5,27" fill="none" stroke="${color}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" transform="rotate(270,50,50)"/>
        <polyline points="43.5,27 50,5 56.5,27" fill="none" stroke="${color}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" transform="rotate(315,50,50)"/>
        <polygon points="46,27 54,27 50,14" fill="${color}" transform="rotate(22.5,50,50)"/>
        <polygon points="46,27 54,27 50,14" fill="${color}" transform="rotate(67.5,50,50)"/>
        <polygon points="46,27 54,27 50,14" fill="${color}" transform="rotate(112.5,50,50)"/>
        <polygon points="46,27 54,27 50,14" fill="${color}" transform="rotate(157.5,50,50)"/>
        <polygon points="46,27 54,27 50,14" fill="${color}" transform="rotate(202.5,50,50)"/>
        <polygon points="46,27 54,27 50,14" fill="${color}" transform="rotate(247.5,50,50)"/>
        <polygon points="46,27 54,27 50,14" fill="${color}" transform="rotate(292.5,50,50)"/>
        <polygon points="46,27 54,27 50,14" fill="${color}" transform="rotate(337.5,50,50)"/>
      </g>
    </svg>`
  },
  crosshair: {
    name: 'Crosshair',
    icon: '🎯',
    create: (color) => `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <circle cx="16" cy="16" r="11" fill="none" stroke="${color}" stroke-width="1.5" opacity="0.9"/>
      <circle cx="16" cy="16" r="5" fill="none" stroke="${color}" stroke-width="1.2" opacity="0.6"/>
      <circle cx="16" cy="16" r="1.5" fill="${color}"/>
      <line x1="16" y1="1" x2="16" y2="8" stroke="${color}" stroke-width="1.5"/>
      <line x1="16" y1="24" x2="16" y2="31" stroke="${color}" stroke-width="1.5"/>
      <line x1="1" y1="16" x2="8" y2="16" stroke="${color}" stroke-width="1.5"/>
      <line x1="24" y1="16" x2="31" y2="16" stroke="${color}" stroke-width="1.5"/>
    </svg>`
  },
  moon: {
    name: 'Moon',
    icon: '🌙',
    create: (color) => `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <path d="M 26 4 A 14 14 0 1 1 4 26 A 16 16 0 0 0 26 4 Z" fill="${color}"/>
    </svg>`
  },
  heart: {
    name: 'Heart',
    icon: '❤️',
    create: (color) => `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
      <path d="M14 24l-1.5-1.3C7.4 18.1 4 15.1 4 11.5 4 8.4 6.4 6 9.5 6c1.7 0 3.4.8 4.5 2.1 1.1-1.3 2.8-2.1 4.5-2.1 3.1 0 5.5 2.4 5.5 5.5 0 3.6-3.4 6.6-8.5 11.2L14 24z" fill="${color}"/>
    </svg>`
  },
  lotus: {
    name: 'Lotus',
    icon: '🪷',
    create: (color) => `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <ellipse cx="16" cy="16" rx="4" ry="8" fill="${color}" opacity="0.8"/>
      <ellipse cx="16" cy="16" rx="4" ry="8" fill="${color}" opacity="0.6" transform="rotate(45 16 16)"/>
      <ellipse cx="16" cy="16" rx="4" ry="8" fill="${color}" opacity="0.6" transform="rotate(-45 16 16)"/>
      <ellipse cx="16" cy="16" rx="4" ry="8" fill="${color}" opacity="0.6" transform="rotate(90 16 16)"/>
      <circle cx="16" cy="16" r="3" fill="${color}"/>
    </svg>`
  },
  mindwave: {
    name: 'MindWave',
    icon: '🪷',
    imageUrl: '/sphinx/mindwave-cursor.png',
    hoverImageUrl: '/sphinx/mindwave-cursor-hover.png',
    create: () => null // uses /mindwave-cursor.png
  },
  default: {
    name: 'Default',
    icon: '↖',
    create: () => null
  }
};

function getComplementaryColor(colorStr: string): string {
  if (!colorStr) return '#ffb660';
  let r = 0, g = 229, b = 255;
  const trimmed = String(colorStr).trim();
  if (trimmed.startsWith('#')) {
    let hex = trimmed.slice(1);
    if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
    if (hex.length === 6) {
      r = parseInt(hex.substring(0, 2), 16);
      g = parseInt(hex.substring(2, 4), 16);
      b = parseInt(hex.substring(4, 6), 16);
    }
  }
  const rNorm = r / 255, gNorm = g / 255, bNorm = b / 255;
  const max = Math.max(rNorm, gNorm, bNorm), min = Math.min(rNorm, gNorm, bNorm);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max === min) return l > 0.5 ? '#1e293b' : '#fbbf24';
  const d = max - min;
  s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  switch (max) {
    case rNorm: h = (gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0); break;
    case gNorm: h = (bNorm - rNorm) / d + 2; break;
    case bNorm: h = (rNorm - gNorm) / d + 4; break;
  }
  h = (h / 6 + 0.5) % 1;
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const toHex = (n: number) => Math.min(255, Math.max(0, Math.round(n * 255))).toString(16).padStart(2, '0');
  return `#${toHex(hue2rgb(p, q, h + 1 / 3))}${toHex(hue2rgb(p, q, h))}${toHex(hue2rgb(p, q, h - 1 / 3))}`;
}

export function CustomCursor({ settings }: { settings?: CursorSettings }) {
  const shape = settings?.shape || 'sun';
  const color = settings?.color || '#00e5ff';
  const secondary = settings?.secondaryColor || '#fb7185';
  const opacity = settings?.opacity ?? 1.0;

  const css = useMemo(() => {
    if (shape === 'default') {
      return `*, *::before, *::after { cursor: auto !important; }`;
    }

    let cursorUrl = '';
    let hoverCursorUrl = '';
    if (shape === 'mindwave') {
      cursorUrl = `url('/sphinx/mindwave-cursor.png') 16 16, url('/mindwave-cursor.png') 16 16, auto`;
      hoverCursorUrl = `url('/sphinx/mindwave-cursor-hover.png') 16 16, url('/mindwave-cursor-hover.png') 16 16, auto`;
    } else {
      const generator = CURSOR_SHAPES[shape]?.create;
      if (!generator) return '';

      const svg = generator(color, secondary);
      if (!svg) return '';

      let finalSvg = svg;
      if (opacity !== 1.0) {
        finalSvg = finalSvg.replace('<svg ', `<svg opacity="${opacity}" `);
      }

      cursorUrl = `url("data:image/svg+xml,${encodeURIComponent(finalSvg)}") 16 16, auto`;

      const compColor = getComplementaryColor(color);
      const compSecondary = getComplementaryColor(secondary);
      const hoverRaw = generator(compColor, compSecondary);
      if (hoverRaw) {
        let hoverSvg = hoverRaw;
        if (opacity !== 1.0) {
          hoverSvg = hoverSvg.replace('<svg ', `<svg opacity="${opacity}" `);
        }
        hoverSvg = hoverSvg
          .replace(/width="(\d+)"/, (_, w) => `width="${Math.round(parseInt(w, 10) * 0.7)}"`)
          .replace(/height="(\d+)"/, (_, h) => `height="${Math.round(parseInt(h, 10) * 0.7)}"`);
        hoverCursorUrl = `url("data:image/svg+xml,${encodeURIComponent(hoverSvg)}") 11 11, auto`;
      }
    }

    const hoverRule = hoverCursorUrl ? `
      a, a *, button, button *, [role="button"], [role="button"] *, [role="tab"], [role="tab"] *,
      [role="switch"], [role="switch"] *, input, select, textarea, label, label *, .cursor-pointer, .cursor-pointer * {
        cursor: ${hoverCursorUrl} !important;
      }
    ` : '';

    return `
      *, *::before, *::after {
        cursor: ${cursorUrl} !important;
      }
      ${hoverRule}
      .cursor-ns-resize, .cursor-ns-resize * { cursor: ns-resize !important; }
      .cursor-ew-resize, .cursor-ew-resize * { cursor: ew-resize !important; }
      .cursor-nwse-resize, .cursor-nwse-resize * { cursor: nwse-resize !important; }
      .cursor-nesw-resize, .cursor-nesw-resize * { cursor: nesw-resize !important; }
      .cursor-grab, .cursor-grab * { cursor: grab !important; }
      .cursor-grabbing, .cursor-grabbing * { cursor: grabbing !important; }
      .cursor-crosshair, .cursor-crosshair * { cursor: crosshair !important; }
    `;
  }, [shape, color, secondary, opacity]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    let el = document.getElementById('sphinx-custom-cursor-style');
    if (!el) {
      el = document.createElement('style');
      el.id = 'sphinx-custom-cursor-style';
      document.head.appendChild(el);
    }
    el.textContent = css;
  }, [css]);

  return null;
}
