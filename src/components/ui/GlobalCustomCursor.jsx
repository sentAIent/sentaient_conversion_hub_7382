import { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_CURSOR_PREFS,
  USER_PREFS_EVENT,
  loadUserPreferences,
} from '../../services/userPreferences';

export const CURSOR_COLOR_SWATCHES = [
  '#60A9FF',
  '#00E5FF',
  '#D8B4FE',
  '#A855F7',
  '#00FF88',
  '#F59E0B',
  '#FB7185',
  '#FFFFFF',
];

export const CURSOR_SHAPES = {
  sun: {
    name: 'Sun',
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
    </svg>`,
  },
  sun2: {
    name: 'Tribal Sun',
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
    </svg>`,
  },
  crosshair: {
    name: 'Crosshair',
    create: (color) => `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <circle cx="16" cy="16" r="11" fill="none" stroke="${color}" stroke-width="1.5" opacity="0.9"/>
      <circle cx="16" cy="16" r="5" fill="none" stroke="${color}" stroke-width="1.2" opacity="0.6"/>
      <circle cx="16" cy="16" r="1.5" fill="${color}"/>
      <line x1="16" y1="1" x2="16" y2="8" stroke="${color}" stroke-width="1.5"/>
      <line x1="16" y1="24" x2="16" y2="31" stroke="${color}" stroke-width="1.5"/>
      <line x1="1" y1="16" x2="8" y2="16" stroke="${color}" stroke-width="1.5"/>
      <line x1="24" y1="16" x2="31" y2="16" stroke="${color}" stroke-width="1.5"/>
    </svg>`,
  },
  moon: {
    name: 'Moon',
    create: (color) => `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <path d="M 26 4 A 14 14 0 1 1 4 26 A 16 16 0 0 0 26 4 Z" fill="${color}"/>
    </svg>`,
  },
  heart: {
    name: 'Heart',
    create: (color) => `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
      <path d="M14 24l-1.5-1.3C7.4 18.1 4 15.1 4 11.5 4 8.4 6.4 6 9.5 6c1.7 0 3.4.8 4.5 2.1 1.1-1.3 2.8-2.1 4.5-2.1 3.1 0 5.5 2.4 5.5 5.5 0 3.6-3.4 6.6-8.5 11.2L14 24z" fill="${color}"/>
    </svg>`,
  },
  lotus: {
    name: 'Lotus',
    create: (color) => `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <ellipse cx="16" cy="16" rx="4" ry="8" fill="${color}" opacity="0.8"/>
      <ellipse cx="16" cy="16" rx="4" ry="8" fill="${color}" opacity="0.6" transform="rotate(45 16 16)"/>
      <ellipse cx="16" cy="16" rx="4" ry="8" fill="${color}" opacity="0.6" transform="rotate(-45 16 16)"/>
      <ellipse cx="16" cy="16" rx="4" ry="8" fill="${color}" opacity="0.6" transform="rotate(90 16 16)"/>
      <circle cx="16" cy="16" r="3" fill="${color}"/>
    </svg>`,
  },
  mindwave: {
    name: 'MindWave',
    imageUrl: '/mindwave-cursor.png',
    hoverImageUrl: '/mindwave-cursor-hover.png',
    create: () => null,
  },
  default: {
    name: 'Default',
    create: () => null,
  },
};

export function getComplementaryColor(colorStr) {
  if (!colorStr) return '#ffb660';
  let r = 96;
  let g = 169;
  let b = 255;
  const trimmed = String(colorStr).trim();
  if (trimmed.startsWith('#')) {
    let hex = trimmed.slice(1);
    if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
    if (hex.length === 6) {
      r = parseInt(hex.substring(0, 2), 16);
      g = parseInt(hex.substring(2, 4), 16);
      b = parseInt(hex.substring(4, 6), 16);
    }
  } else if (trimmed.startsWith('rgb')) {
    const parts = trimmed.match(/\d+/g);
    if (parts && parts.length >= 3) {
      r = parseInt(parts[0], 10);
      g = parseInt(parts[1], 10);
      b = parseInt(parts[2], 10);
    }
  }

  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;
  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max === min) {
    return l > 0.5 ? '#1e293b' : '#fbbf24';
  }

  const d = max - min;
  s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  switch (max) {
    case rNorm:
      h = (gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0);
      break;
    case gNorm:
      h = (bNorm - rNorm) / d + 2;
      break;
    case bNorm:
      h = (rNorm - gNorm) / d + 4;
      break;
  }
  h = (h / 6 + 0.5) % 1;

  const hue2rgb = (p, q, t) => {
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
  const toHex = (n) => Math.min(255, Math.max(0, Math.round(n * 255))).toString(16).padStart(2, '0');
  return `#${toHex(hue2rgb(p, q, h + 1 / 3))}${toHex(hue2rgb(p, q, h))}${toHex(hue2rgb(p, q, h - 1 / 3))}`;
}

export function buildCursorSvg(shape, color, secondaryColor, opacity = 1.0, sizeScale = 1.0) {
  const generator = CURSOR_SHAPES[shape]?.create;
  if (!generator) return null;
  let svg = generator(color, secondaryColor);
  if (!svg) return null;
  if (opacity !== 1.0) {
    svg = svg.replace('<svg ', `<svg opacity="${opacity}" `);
  }
  if (sizeScale !== 1.0) {
    svg = svg
      .replace(/width="(\d+)"/, (_, w) => `width="${Math.round(parseInt(w, 10) * sizeScale)}"`)
      .replace(/height="(\d+)"/, (_, h) => `height="${Math.round(parseInt(h, 10) * sizeScale)}"`);
  }
  return svg;
}

export default function GlobalCustomCursor() {
  const [cursorPrefs, setCursorPrefs] = useState(() => loadUserPreferences().cursor || DEFAULT_CURSOR_PREFS);

  useEffect(() => {
    const onPrefsChange = (ev) => {
      if (ev?.detail?.cursor) {
        setCursorPrefs(ev.detail.cursor);
      } else {
        setCursorPrefs(loadUserPreferences().cursor || DEFAULT_CURSOR_PREFS);
      }
    };
    const onStorage = (ev) => {
      if (!ev || ev.key === 'sentaient_user_prefs_v1') {
        setCursorPrefs(loadUserPreferences().cursor || DEFAULT_CURSOR_PREFS);
      }
    };
    window.addEventListener(USER_PREFS_EVENT, onPrefsChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(USER_PREFS_EVENT, onPrefsChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const css = useMemo(() => {
    const shape = cursorPrefs?.shape || 'sun2';
    if (shape === 'default' || !CURSOR_SHAPES[shape]) {
      return '';
    }

    const color = cursorPrefs.color || DEFAULT_CURSOR_PREFS.color;
    const secondary = cursorPrefs.secondaryColor || DEFAULT_CURSOR_PREFS.secondaryColor;
    const opacity = cursorPrefs.opacity ?? 1.0;
    const hoverEffect = cursorPrefs.hoverEffect !== false;

    const resizePreserve = `
      .cursor-ns-resize, .cursor-ns-resize * { cursor: ns-resize !important; }
      .cursor-ew-resize, .cursor-ew-resize * { cursor: ew-resize !important; }
      .cursor-nwse-resize, .cursor-nwse-resize * { cursor: nwse-resize !important; }
      .cursor-nesw-resize, .cursor-nesw-resize * { cursor: nesw-resize !important; }
      .cursor-grab, .cursor-grab * { cursor: grab !important; }
      .cursor-grabbing, .cursor-grabbing * { cursor: grabbing !important; }
    `;

    const imageUrl = CURSOR_SHAPES[shape]?.imageUrl;
    if (imageUrl) {
      const hoverImageUrl = CURSOR_SHAPES[shape]?.hoverImageUrl;
      const imgCursorUrl = `url('${imageUrl}') 16 16, auto`;
      const hoverImgCursorUrl = hoverEffect && hoverImageUrl ? `url('${hoverImageUrl}') 16 16, auto` : imgCursorUrl;
      return `
        *, *::before, *::after { cursor: ${imgCursorUrl} !important; }
        a, a *, button, button *, [role="button"], [role="button"] *, [role="tab"], [role="tab"] *,
        [role="switch"], [role="switch"] *, input, select, textarea, label, label *, summary, summary *,
        .cursor-pointer, .cursor-pointer *,
        body[style*="cursor: pointer"], body[style*="cursor:pointer"],
        body[style*="cursor: pointer"] *, body[style*="cursor:pointer"] * {
          cursor: ${hoverImgCursorUrl} !important;
        }
        ${resizePreserve}
      `;
    }

    const baseSvg = buildCursorSvg(shape, color, secondary, opacity, 1.0);
    if (!baseSvg) return '';
    const baseUri = `url("data:image/svg+xml;utf8,${encodeURIComponent(baseSvg)}") 16 16, auto`;

    let hoverRule = '';
    if (hoverEffect) {
      const compPrimary = getComplementaryColor(color);
      const compSecondary = getComplementaryColor(secondary);
      const hoverSvg = buildCursorSvg(shape, compPrimary, compSecondary, opacity, 0.7);
      if (hoverSvg) {
        const hoverUri = `url("data:image/svg+xml;utf8,${encodeURIComponent(hoverSvg)}") 11 11, auto`;
        hoverRule = `
          a, a *, button, button *, [role="button"], [role="button"] *, [role="tab"], [role="tab"] *,
          [role="switch"], [role="switch"] *, input, select, textarea, label, label *, summary, summary *,
          .cursor-pointer, .cursor-pointer *,
          body[style*="cursor: pointer"], body[style*="cursor:pointer"],
          body[style*="cursor: pointer"] *, body[style*="cursor:pointer"] * {
            cursor: ${hoverUri} !important;
          }
        `;
      }
    }

    return `
      *, *::before, *::after {
        cursor: ${baseUri} !important;
      }
      ${hoverRule}
      ${resizePreserve}
    `;
  }, [cursorPrefs]);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    let el = document.getElementById('sentaient-custom-cursor-style');
    if (!el) {
      el = document.createElement('style');
      el.id = 'sentaient-custom-cursor-style';
      document.head.appendChild(el);
    }
    el.textContent = css;
    return undefined;
  }, [css]);

  useEffect(() => {
    return () => {
      if (typeof document === 'undefined') return;
      const el = document.getElementById('sentaient-custom-cursor-style');
      if (el) el.remove();
    };
  }, []);

  return null;
}
