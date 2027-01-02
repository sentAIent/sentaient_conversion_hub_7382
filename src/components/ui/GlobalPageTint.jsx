import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { Palette, X, RotateCcw, Pause, Play, RotateCw, ChevronLeft, ChevronRight, Timer, Lock, Check, Sparkles } from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { usePassport } from '../../context/PassportContext';
import analytics from '../../services/ComprehensiveAnalytics';
import { getOrCreateAbAssignment } from '../../services/abExperiments';
import {
  isSafePerformanceMode,
  setSafePerformanceModeOverride,
} from '../../utils/devicePerformance';
import {
  ACCOUNT_TINT_STORAGE_PREFIX,
  DEFAULT_PAGE_TINT,
  HUB_BACKGROUND_MODES,
  HUB_BG_AUTO_DEFAULT_SECONDS,
  HUB_BG_AUTO_MAX_SECONDS,
  HUB_BG_AUTO_MIN_SECONDS,
  HUB_BG_AUTO_PRESETS,
  PAGE_TINT_EVENT,
  PAGE_TINT_EXPLICIT_STORAGE_KEY,
  PAGE_TINT_SESSION_STORAGE_KEY,
  PAGE_TINT_SWATCHES,
  RAINBOW_SWATCH_BG,
  USER_PREFS_EVENT,
  USER_PREFS_STORAGE_KEY,
  VALID_HUB_BACKGROUND_MODES,
  VALID_TINT_AUTO_DISENGAGE_MODES,
  loadAccountPageTint,
  loadExplicitPageTintOverride,
  loadSessionPageTint,
  loadUserPreferences,
  resolveAccountTintKey,
  sanitizePageTintPrefs,
  saveAccountPageTint,
  saveExplicitPageTintOverride,
  saveSessionPageTint,
  saveUserPreferences,
} from '../../services/userPreferences';
import WidgetTintControls from './WidgetTintControls';
import { WIDGET_TINT_IDS, WIDGET_TINT_META, saveWidgetTints } from '../../services/widgetTint';

const HUB_BG_DESIGN_META = {
  vortex: {
    label: 'Vortex',
    accent: '#00E5FF',
    secondary: '#60A9FF',
    glow: 'rgba(0,229,255,0.22)',
    textClass: 'text-cyan-100',
    desc: 'Electric blue data-stream matrix vortex',
  },
  nebula: {
    label: 'Nebula',
    accent: '#60A9FF',
    secondary: '#93C5FD',
    glow: 'rgba(96,169,255,0.26)',
    textClass: 'text-sky-100',
    desc: 'Cosmic aurora ribbons & twinkling stardust',
  },
  prism: {
    label: 'Prism',
    accent: '#34D399',
    secondary: '#22D3EE',
    glow: 'rgba(52,211,153,0.24)',
    textClass: 'text-emerald-100',
    desc: 'Hexagonal quantum lattice with pulsing waves',
  },
  warp: {
    label: 'Warp',
    accent: '#60A9FF',
    secondary: '#BFDBFE',
    glow: 'rgba(96,169,255,0.25)',
    textClass: 'text-sky-100',
    desc: 'Hyperspace starlight streaks',
  },
  plasma: {
    label: 'Plasma',
    accent: '#60A9FF',
    secondary: '#3B82F6',
    glow: 'rgba(96,169,255,0.25)',
    textClass: 'text-sky-100',
    desc: 'Harmonic SentAIent blue energy caustics',
  },
  void: {
    label: 'Void',
    accent: '#64748B',
    secondary: '#475569',
    glow: 'rgba(0,0,0,0)',
    textClass: 'text-slate-400',
    desc: 'Calm deep-space void',
  },
};

const HUB_BG_AUTO_CYCLE_MODES = HUB_BACKGROUND_MODES.filter((m) => m !== 'void');

const RAINBOW_START_HUE = 212.5; // sentAIent Blue #60A9FF

function resolveHubBgModeFromPrefs(prefs) {
  if (VALID_HUB_BACKGROUND_MODES.has(prefs?.hubBackgroundMode)) {
    return prefs.hubBackgroundMode;
  }
  return prefs?.hubBackgroundVortex === false ? 'void' : 'warp';
}

const TINT_MODES = [
  { id: 'ambient', label: 'Atmospheric' },
  { id: 'color', label: 'Color Grade' },
  { id: 'soft-light', label: 'Soft Glow' },
];

function hexToRgba(hex, alpha) {
  const clean = String(hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `rgba(96, 169, 255, ${alpha})`;
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Detects mobile/Safari/WebKit browsers where CSS mix-blend-mode on fixed canvases turns opaque over WebGL.
 */
function shouldAvoidCanvasMixBlend() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isSafari =
    /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR/i.test(ua);
  const isCoarsePointer =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  return isIOS || isAndroid || isSafari || isCoarsePointer;
}

const silhouetteCache = new Map();
const silhouetteWaiters = new Map();
let taglineFontState = 'idle'; // 'idle' | 'loading' | 'loaded' | 'error'

/**
 * Loads /fonts/Luminari.ttf once into document.fonts so canvas text cutouts match Troika Text.
 */
function ensureTaglineFontLoaded() {
  if (typeof window === 'undefined' || typeof FontFace === 'undefined') return;
  if (taglineFontState !== 'idle') return;
  taglineFontState = 'loading';
  try {
    const face = new FontFace('SentaientTaglineLuminari', 'url(/fonts/Luminari.ttf)', {
      weight: '400',
      style: 'normal',
    });
    face
      .load()
      .then((loaded) => {
        if (document.fonts) {
          document.fonts.add(loaded);
        }
        taglineFontState = 'loaded';
      })
      .catch(() => {
        taglineFontState = 'error';
      });
  } catch {
    taglineFontState = 'error';
  }
}

function isUsableSilhouette(sil) {
  return Boolean(sil && sil.complete && sil.naturalWidth > 0 && sil.naturalHeight > 0);
}

/**
 * Lazily bakes a natural-aspect black alpha silhouette PNG once per logo URL for zero-filter canvas masking.
 * Stores CPU-backed HTMLImageElements (never detached offscreen canvases) so GPU eviction cannot blank dropouts.
 * When `bold` is true, dilates and alpha-thresholds thin wordmark strokes so zero tint bleeds through.
 */
function getLogoSilhouette(logoUrl, options = {}) {
  if (!logoUrl || typeof document === 'undefined') return null;
  const bold = Boolean(options.bold);
  const onReady = typeof options.onReady === 'function' ? options.onReady : null;
  const cacheKey = `${logoUrl}::${bold ? 'bold' : 'std'}`;

  const cached = silhouetteCache.get(cacheKey);
  if (cached === 'loading') {
    if (onReady) {
      let set = silhouetteWaiters.get(cacheKey);
      if (!set) {
        set = new Set();
        silhouetteWaiters.set(cacheKey, set);
      }
      set.add(onReady);
    }
    return null;
  }
  if (cached) {
    if (isUsableSilhouette(cached)) return cached;
    silhouetteCache.delete(cacheKey);
  }

  silhouetteCache.set(cacheKey, 'loading');
  if (onReady) {
    let set = silhouetteWaiters.get(cacheKey);
    if (!set) {
      set = new Set();
      silhouetteWaiters.set(cacheKey, set);
    }
    set.add(onReady);
  }

  const img = new Image();
  const isCrossOrigin =
    typeof window !== 'undefined' &&
    /^https?:\/\//i.test(logoUrl) &&
    !logoUrl.startsWith(window.location.origin);
  if (isCrossOrigin) {
    img.crossOrigin = 'anonymous';
  }
  img.onload = () => {
    const flushWaiters = () => {
      const waiters = silhouetteWaiters.get(cacheKey);
      if (waiters) {
        silhouetteWaiters.delete(cacheKey);
        waiters.forEach((cb) => {
          try {
            cb();
          } catch {
            // ignore waiter errors
          }
        });
      }
    };

    let off = null;
    try {
      const natW = img.naturalWidth || 128;
      const natH = img.naturalHeight || 128;
      const maxDim = Math.max(natW, natH, 1);
      const targetMax = bold ? 512 : 256;
      const scale = Math.min(1, targetMax / maxDim);
      const w = Math.max(16, Math.round(natW * scale));
      const h = Math.max(16, Math.round(natH * scale));
      off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d', { willReadFrequently: true });
      if (!octx) {
        off.width = 0;
        off.height = 0;
        if (isUsableSilhouette(img)) {
          silhouetteCache.set(cacheKey, img);
          flushWaiters();
        } else {
          silhouetteCache.delete(cacheKey);
          silhouetteWaiters.delete(cacheKey);
        }
        return;
      }

      if (bold) {
        const offsets = [
          [-1.5, 0],
          [1.5, 0],
          [0, -1.5],
          [0, 1.5],
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
          [0, 0],
        ];
        for (let i = 0; i < offsets.length; i += 1) {
          octx.drawImage(img, offsets[i][0], offsets[i][1], w, h);
        }
      } else {
        octx.drawImage(img, 0, 0, w, h);
      }

      octx.globalCompositeOperation = 'source-in';
      octx.fillStyle = '#000';
      octx.fillRect(0, 0, w, h);

      if (bold) {
        try {
          const imgData = octx.getImageData(0, 0, w, h);
          const data = imgData.data;
          for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] > 20) {
              data[i] = 0;
              data[i + 1] = 0;
              data[i + 2] = 0;
              data[i + 3] = 255;
            } else {
              data[i + 3] = 0;
            }
          }
          octx.putImageData(imgData, 0, 0);
        } catch {
          // Keep source-in silhouette if pixel readback is blocked
        }
      }

      let pngDataUrl = '';
      try {
        pngDataUrl = off.toDataURL('image/png');
      } finally {
        off.width = 0;
        off.height = 0;
      }

      if (!pngDataUrl || !pngDataUrl.startsWith('data:image/png')) {
        if (isUsableSilhouette(img)) {
          silhouetteCache.set(cacheKey, img);
          flushWaiters();
        } else {
          silhouetteCache.delete(cacheKey);
          silhouetteWaiters.delete(cacheKey);
        }
        return;
      }

      const silImg = new Image();
      silImg.decoding = 'sync';
      silImg.onload = () => {
        if (isUsableSilhouette(silImg)) {
          silhouetteCache.set(cacheKey, silImg);
        } else if (isUsableSilhouette(img)) {
          silhouetteCache.set(cacheKey, img);
        } else {
          silhouetteCache.delete(cacheKey);
        }
        flushWaiters();
      };
      silImg.onerror = () => {
        if (isUsableSilhouette(img)) {
          silhouetteCache.set(cacheKey, img);
        } else {
          silhouetteCache.delete(cacheKey);
        }
        flushWaiters();
      };
      silImg.src = pngDataUrl;
    } catch {
      if (off) {
        off.width = 0;
        off.height = 0;
      }
      if (isUsableSilhouette(img)) {
        silhouetteCache.set(cacheKey, img);
        flushWaiters();
      } else {
        silhouetteCache.delete(cacheKey);
        silhouetteWaiters.delete(cacheKey);
      }
    }
  };
  img.onerror = () => {
    silhouetteCache.delete(cacheKey);
    silhouetteWaiters.delete(cacheKey);
  };
  img.src = logoUrl;
  return null;
}

/**
 * Draws a contained destination-out silhouette over the cached top-left header sentAIent logo bounds.
 */
function punchHeaderLogoCutout(ctx, headerRect, onReady, canvasScale = 1) {
  if (!headerRect || !headerRect.src || headerRect.width <= 0 || headerRect.height <= 0) return;
  const sil = getLogoSilhouette(headerRect.src, { bold: true, onReady });
  if (!isUsableSilhouette(sil)) return;

  const boxW = headerRect.width;
  const boxH = headerRect.height;
  const silAspect = sil.naturalWidth / (sil.naturalHeight || 1);
  const boxAspect = boxW / (boxH || 1);
  let drawW = boxW;
  let drawH = boxH;
  let drawX = headerRect.left;
  let drawY = headerRect.top;
  if (silAspect > boxAspect) {
    drawH = boxW / silAspect;
    drawY = headerRect.top + (boxH - drawH) * 0.5;
  } else {
    drawW = boxH * silAspect;
    drawX = headerRect.left + (boxW - drawW) * 0.5;
  }

  ctx.setTransform(canvasScale, 0, 0, canvasScale, 0, 0);
  ctx.drawImage(sil, drawX - 1, drawY - 1, drawW + 2, drawH + 2);
}

/**
 * Draws a rounded-pill destination-out hole matching a button bounds (e.g., Ask Maya launcher).
 */
function punchRoundedPillCutout(ctx, rect, canvasScale = 1) {
  if (!rect || rect.width <= 0 || rect.height <= 0) return;
  const x = rect.left - 1;
  const y = rect.top - 1;
  const w = rect.width + 2;
  const h = rect.height + 2;
  const r =
    typeof rect.radius === 'number'
      ? Math.max(0, Math.min(rect.radius, h / 2, w / 2))
      : Math.min(h / 2, w / 2);

  ctx.setTransform(canvasScale, 0, 0, canvasScale, 0, 0);
  ctx.fillStyle = '#000';
  if (r === 0) {
    ctx.fillRect(x, y, w, h);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
  ctx.fill();
}

/**
 * Resolves the initial page tint from account/Firestore/local preferences or guest session.
 */
function readEffectivePageTint(currentUser, accountKey) {
  const explicit = loadExplicitPageTintOverride();
  const explicitTs = Number(explicit?.updatedAt) || 0;
  if (accountKey) {
    const remote = currentUser?.preferences?.pageTint
      ? sanitizePageTintPrefs(currentUser.preferences.pageTint)
      : null;
    const remoteTs = Number(remote?.updatedAt) || 0;
    const storedAccount = loadAccountPageTint(accountKey);
    const storedAccountTs = Number(storedAccount?.updatedAt) || 0;

    if (explicit?.userExplicit && explicitTs >= remoteTs && explicitTs >= storedAccountTs) {
      return explicit;
    }
    if (storedAccount?.userExplicit && storedAccountTs >= remoteTs) {
      return storedAccount;
    }
    if (remote) {
      return remote;
    }
    if (storedAccount) return storedAccount;
    const generalPref = loadUserPreferences().pageTint;
    if (generalPref?.enabled) return sanitizePageTintPrefs(generalPref);
    return loadSessionPageTint();
  }
  const sessionTint = loadSessionPageTint();
  const sessionTs = Number(sessionTint?.updatedAt) || 0;
  if (explicit?.userExplicit && explicitTs >= sessionTs) {
    return explicit;
  }
  return sessionTint;
}

const EMPTY_SHARED_TINT_STATE = {
  active: false,
  logoTransforms: {},
  coreCutouts: {},
  worldLogoMasks: { count: 0, items: [] },
  toroidalLogoMasks: { ownerId: null, count: 0, items: [], updatedAt: 0 },
};

/**
 * Returns the persistent global tint-mask shared object so 3D useFrame writers never lose references across effects.
 */
function getTintSharedState() {
  if (typeof window === 'undefined') return EMPTY_SHARED_TINT_STATE;
  if (!window.__sentaientTintState) {
    window.__sentaientTintState = {
      active: false,
      logoTransforms: {},
      coreCutouts: {},
      worldLogoMasks: { count: 0, items: [] },
      toroidalLogoMasks: { ownerId: null, count: 0, items: [], updatedAt: 0 },
    };
  }
  return window.__sentaientTintState;
}

function normalizeRingDir(val) {
  return val === 'cw' || val === 'ccw' || val === 'paused' ? val : 'paused';
}

/**
 * Renders the full-viewport page color tint overlay and floating universal color picker.
 */
export default function GlobalPageTint() {
  const location = useLocation();
  const navigate = useNavigate();
  const auth = useAuth();
  const currentUser = auth?.currentUser;
  const { passport } = usePassport();

  const accountKey = resolveAccountTintKey(currentUser, passport);
  const isLoggedIn = Boolean(accountKey);

  const [tint, setTint] = useState(() => readEffectivePageTint(currentUser, accountKey));
  const [tintAutoDisengage, setTintAutoDisengage] = useState(
    () => loadUserPreferences().tintAutoDisengage || 'ask'
  );
  const [tintSuspendedForExplore, setTintSuspendedForExplore] = useState(false);
  const [explorePromptOpen, setExplorePromptOpen] = useState(false);
  const [ringDir, setRingDir] = useState(() => normalizeRingDir(loadUserPreferences().ringRotationDirection));
  const [bgMode, setBgMode] = useState(() => resolveHubBgModeFromPrefs(loadUserPreferences()));
  const [bgAutoScroll, setBgAutoScroll] = useState(
    () => Boolean(loadUserPreferences().hubBackgroundAutoScroll)
  );
  const [bgAutoSeconds, setBgAutoSeconds] = useState(
    () => loadUserPreferences().hubBackgroundAutoSeconds || HUB_BG_AUTO_DEFAULT_SECONDS
  );
  const [bgAutoRemaining, setBgAutoRemaining] = useState(
    () => loadUserPreferences().hubBackgroundAutoSeconds || HUB_BG_AUTO_DEFAULT_SECONDS
  );
  const [bgTimerOpen, setBgTimerOpen] = useState(false);
  const [vortexPulseKey, setVortexPulseKey] = useState(0);
  const lastActiveRingDirRef = useRef(ringDir === 'ccw' ? 'ccw' : 'cw');
  const bgTimerRef = useRef(null);
  const bgAutoRemainingMsRef = useRef(
    (loadUserPreferences().hubBackgroundAutoSeconds || HUB_BG_AUTO_DEFAULT_SECONDS) * 1000
  );
  const bgModeRef = useRef(bgMode);
  bgModeRef.current = bgMode;
  const [ringMask, setRingMask] = useState(() =>
    typeof window !== 'undefined' ? window.__sentaientRingMask || null : null
  );
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight || 900 : 900,
  }));
  const [avoidCanvasMixBlend] = useState(() => shouldAvoidCanvasMixBlend());
  const [safeMode, setSafeMode] = useState(() => isSafePerformanceMode());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [activeTintTab, setActiveTintTab] = useState('page');
  const ringDirRef = useRef(ringDir);
  ringDirRef.current = ringDir;
  const safeModeRef = useRef(safeMode);
  safeModeRef.current = safeMode;
  const containerRef = useRef(null);
  const pickerRef = useRef(null);
  const explorePromptRef = useRef(null);
  const tintCanvasRef = useRef(null);
  const tintRef = useRef(tint);
  tintRef.current = tint;
  const userToggledTintThisSessionRef = useRef(false);
  const tintAutoDisengageRef = useRef(tintAutoDisengage);
  tintAutoDisengageRef.current = tintAutoDisengage;
  const tintSuspendedRef = useRef(tintSuspendedForExplore);
  tintSuspendedRef.current = tintSuspendedForExplore;
  const promptDismissedForTripRef = useRef(false);
  const prevAutoTourActiveRef = useRef(false);
  const prevHubRingVisibleRef = useRef(true);
  const forwardWheelAccRef = useRef(0);
  const lastWheelTsRef = useRef(0);
  const logoTransformsRef = useRef({});
  const coreCutoutsRef = useRef({});
  const headerRectRef = useRef(null);
  const askMayaRectRef = useRef(null);
  const mindwaveRectsRef = useRef([]);
  const worldCardLogoRectRef = useRef(null);
  const sideCardLogoRectRef = useRef(null);
  const redrawTintRef = useRef(null);
  const rainbowOriginRef = useRef(null);

  useEffect(() => {
    const onRingMaskChange = (ev) => {
      setRingMask(ev?.detail || null);
    };
    const onResize = () => {
      setViewport({
        w: window.innerWidth || 1280,
        h: window.innerHeight || 900,
      });
    };
    const onSafeModeChange = (ev) => {
      setSafeMode(typeof ev?.detail?.enabled === 'boolean' ? ev.detail.enabled : isSafePerformanceMode());
    };
    if (typeof window !== 'undefined' && window.__sentaientRingMask) {
      setRingMask(window.__sentaientRingMask);
    }
    window.addEventListener('sentaient:ring-mask-change', onRingMaskChange);
    window.addEventListener('sentaient:safe-mode-change', onSafeModeChange);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('sentaient:ring-mask-change', onRingMaskChange);
      window.removeEventListener('sentaient:safe-mode-change', onSafeModeChange);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(() => {
    if (!userToggledTintThisSessionRef.current) {
      setTint(readEffectivePageTint(currentUser, accountKey));
    }
    const remoteMode = currentUser?.preferences?.tintAutoDisengage;
    if (VALID_TINT_AUTO_DISENGAGE_MODES.has(remoteMode)) {
      setTintAutoDisengage(remoteMode);
    }
    if (currentUser?.preferences?.widgetTints && typeof currentUser.preferences.widgetTints === 'object') {
      saveWidgetTints(currentUser.preferences.widgetTints);
    }
  }, [accountKey, currentUser]);

  useEffect(() => {
    const onTintEvent = (ev) => {
      const next = ev?.detail?.tint;
      if (next) {
        setTint(sanitizePageTintPrefs(next));
      } else {
        setTint(readEffectivePageTint(currentUser, accountKey));
      }
    };
    const onPrefsEvent = (ev) => {
      if (ev?.detail?.ringRotationDirection) {
        const nextDir = normalizeRingDir(ev.detail.ringRotationDirection);
        if (nextDir === 'cw' || nextDir === 'ccw') {
          lastActiveRingDirRef.current = nextDir;
        }
        setRingDir(nextDir);
      }
      if (
        VALID_HUB_BACKGROUND_MODES.has(ev?.detail?.hubBackgroundMode) ||
        typeof ev?.detail?.hubBackgroundVortex === 'boolean'
      ) {
        setBgMode(resolveHubBgModeFromPrefs(ev.detail));
      }
      if (typeof ev?.detail?.hubBackgroundAutoScroll === 'boolean') {
        setBgAutoScroll(ev.detail.hubBackgroundAutoScroll);
      }
      if (Number.isFinite(Number(ev?.detail?.hubBackgroundAutoSeconds))) {
        const clamped = Math.max(
          HUB_BG_AUTO_MIN_SECONDS,
          Math.min(HUB_BG_AUTO_MAX_SECONDS, Math.round(Number(ev.detail.hubBackgroundAutoSeconds)))
        );
        setBgAutoSeconds(clamped);
      }
      if (VALID_TINT_AUTO_DISENGAGE_MODES.has(ev?.detail?.tintAutoDisengage)) {
        setTintAutoDisengage(ev.detail.tintAutoDisengage);
      }
      if (!isLoggedIn) return;
      if (ev?.detail?._bgCycleOnly) return;
      if (Array.isArray(ev?.detail?._changedKeys) && !ev.detail._changedKeys.includes('pageTint')) {
        return;
      }
      if (ev?.detail?.pageTint) {
        setTint(sanitizePageTintPrefs(ev.detail.pageTint));
      }
    };
    const onStorage = (ev) => {
      const key = ev?.key ?? null;
      const isPrefsKey = key === null || key === USER_PREFS_STORAGE_KEY;
      const isTintKey =
        key === null ||
        key === PAGE_TINT_EXPLICIT_STORAGE_KEY ||
        key === PAGE_TINT_SESSION_STORAGE_KEY ||
        key === USER_PREFS_STORAGE_KEY ||
        Boolean(accountKey && key === `${ACCOUNT_TINT_STORAGE_PREFIX}${accountKey}`);
      if (!isPrefsKey && !isTintKey) return;
      if (isTintKey) {
        setTint(readEffectivePageTint(currentUser, accountKey));
      }
      if (isPrefsKey) {
        const storedPrefs = loadUserPreferences();
        const nextDir = normalizeRingDir(storedPrefs.ringRotationDirection);
        if (nextDir === 'cw' || nextDir === 'ccw') {
          lastActiveRingDirRef.current = nextDir;
        }
        setRingDir(nextDir);
        setBgMode(resolveHubBgModeFromPrefs(storedPrefs));
        setBgAutoScroll(Boolean(storedPrefs.hubBackgroundAutoScroll));
        setBgAutoSeconds(storedPrefs.hubBackgroundAutoSeconds || HUB_BG_AUTO_DEFAULT_SECONDS);
        setTintAutoDisengage(
          VALID_TINT_AUTO_DISENGAGE_MODES.has(storedPrefs.tintAutoDisengage)
            ? storedPrefs.tintAutoDisengage
            : 'ask'
        );
      }
    };

    window.addEventListener(PAGE_TINT_EVENT, onTintEvent);
    window.addEventListener(USER_PREFS_EVENT, onPrefsEvent);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(PAGE_TINT_EVENT, onTintEvent);
      window.removeEventListener(USER_PREFS_EVENT, onPrefsEvent);
      window.removeEventListener('storage', onStorage);
    };
  }, [accountKey, currentUser, isLoggedIn]);

  useEffect(() => {
    if (!pickerOpen && !bgTimerOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setPickerOpen(false);
        setBgTimerOpen(false);
      }
    };
    const onPointerDown = (e) => {
      const inBar = containerRef.current && containerRef.current.contains(e.target);
      const inPicker = pickerRef.current && pickerRef.current.contains(e.target);
      const inTimer = bgTimerRef.current && bgTimerRef.current.contains(e.target);
      if (!inBar && !inPicker && !inTimer) {
        setPickerOpen(false);
        setBgTimerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, [pickerOpen, bgTimerOpen]);

  const path = (location?.pathname || '/').toLowerCase();
  const isHomeHub = path === '/';
  const is3DHubRoute = isHomeHub || path.startsWith('/demo3d') || path.startsWith('/landing3d');
  const isHeaderDockedTint = !is3DHubRoute;
  const ringLogos = Array.isArray(ringMask?.logos) ? ringMask.logos : [];
  const showHubControls = isHomeHub && ringMask?.visible !== false;

  useEffect(() => {
    if (!bgAutoScroll || !showHubControls) {
      bgAutoRemainingMsRef.current = bgAutoSeconds * 1000;
      setBgAutoRemaining(bgAutoSeconds);
      return undefined;
    }

    bgAutoRemainingMsRef.current = bgAutoSeconds * 1000;
    setBgAutoRemaining(bgAutoSeconds);
    let lastTick = Date.now();

    const id = window.setInterval(() => {
      const now = Date.now();
      const dt = Math.min(1000, Math.max(0, now - lastTick));
      lastTick = now;
      if (document.hidden) return;

      bgAutoRemainingMsRef.current = Math.max(0, bgAutoRemainingMsRef.current - dt);
      if (bgAutoRemainingMsRef.current <= 0) {
        const curMode = bgModeRef.current;
        const curCycleIdx = HUB_BG_AUTO_CYCLE_MODES.indexOf(curMode);
        const nextMode =
          curCycleIdx === -1
            ? 'warp'
            : HUB_BG_AUTO_CYCLE_MODES[(curCycleIdx + 1) % HUB_BG_AUTO_CYCLE_MODES.length];
        bgModeRef.current = nextMode;
        setBgMode(nextMode);
        setVortexPulseKey((k) => k + 1);
        // Broadcast live cycle transition without overwriting the visitor's assigned starting background in localStorage
        try {
          document.documentElement.dataset.hubBackgroundMode = nextMode;
          document.documentElement.dataset.hubBackgroundVortex = nextMode === 'void' ? 'false' : 'true';
          const livePrefs = {
            ...(window.__sentaientPrefs || loadUserPreferences()),
            pageTint: tintRef.current,
            hubBackgroundMode: nextMode,
            hubBackgroundVortex: nextMode !== 'void',
          };
          window.__sentaientPrefs = livePrefs;
          window.dispatchEvent(
            new CustomEvent(USER_PREFS_EVENT, {
              detail: { ...livePrefs, _bgCycleOnly: true },
            })
          );
        } catch {
          // ignore DOM restrictions
        }
        bgAutoRemainingMsRef.current = bgAutoSeconds * 1000;
        setBgAutoRemaining(bgAutoSeconds);
      } else {
        const nextLeft = Math.max(1, Math.ceil(bgAutoRemainingMsRef.current / 1000));
        setBgAutoRemaining((prev) => (prev === nextLeft ? prev : nextLeft));
      }
    }, 250);

    return () => window.clearInterval(id);
  }, [bgAutoScroll, bgAutoSeconds, showHubControls]);
  const effectiveTintEnabled = Boolean(tint.enabled && !tintSuspendedForExplore);
  const isTintActive = Boolean(
    typeof document !== 'undefined' &&
      !path.startsWith('/embed') &&
      effectiveTintEnabled &&
      tint.intensity > 0
  );

  // Prompt or auto-disengage tint when starting Auto Tour or scrolling off the Home screen
  useEffect(() => {
    if (!isHomeHub) {
      setExplorePromptOpen(false);
      setTintSuspendedForExplore(false);
      return undefined;
    }

    const triggerExploreTintCheck = (reason) => {
      if (!tintRef.current?.enabled || tintSuspendedRef.current) return;
      const mode = tintAutoDisengageRef.current;
      if (mode === 'keep') return;
      if (mode === 'auto') {
        if (reason === 'autotour' || reason === 'leave-hub') {
          setTintSuspendedForExplore(true);
          setExplorePromptOpen(false);
        }
        return;
      }
      if (!promptDismissedForTripRef.current) {
        setPickerOpen(false);
        setBgTimerOpen(false);
        setExplorePromptOpen(true);
      }
    };

    const onAutoTourUpdate = (ev) => {
      const active = Boolean(ev?.detail?.isActive);
      const wasActive = prevAutoTourActiveRef.current;
      prevAutoTourActiveRef.current = active;
      if (!wasActive && active) {
        triggerExploreTintCheck('autotour');
      } else if (wasActive && !active && window.__sentaientRingMask?.visible !== false) {
        promptDismissedForTripRef.current = false;
        forwardWheelAccRef.current = 0;
        setExplorePromptOpen(false);
        setTintSuspendedForExplore(false);
      }
    };

    const onWheel = (e) => {
      if (!tintRef.current?.enabled || tintSuspendedRef.current) return;
      if (window._isAutoTourActive) return;
      if (window.__sentaientRingMask?.visible === false) return;
      if (tintAutoDisengageRef.current !== 'ask' || promptDismissedForTripRef.current) return;
      if (e.ctrlKey) return;
      const target = e.target;
      if (
        target?.closest?.('input, textarea, .scrollable-modal') ||
        pickerRef.current?.contains(target) ||
        bgTimerRef.current?.contains(target) ||
        explorePromptRef.current?.contains(target)
      ) {
        return;
      }

      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (now - lastWheelTsRef.current > 700) {
        forwardWheelAccRef.current = 0;
      }
      lastWheelTsRef.current = now;

      const scale = e.deltaMode === 1 ? 28 : e.deltaMode === 2 ? 320 : 1;
      const deltaY = e.deltaY * scale;
      if (deltaY > 0) {
        forwardWheelAccRef.current += Math.min(120, deltaY);
        if (forwardWheelAccRef.current >= 120) {
          forwardWheelAccRef.current = 0;
          triggerExploreTintCheck('home-scroll');
        }
      } else if (deltaY < -20) {
        forwardWheelAccRef.current = 0;
      }
    };

    window.addEventListener('autotour:update', onAutoTourUpdate);
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      window.removeEventListener('autotour:update', onAutoTourUpdate);
      window.removeEventListener('wheel', onWheel);
    };
  }, [isHomeHub]);

  useEffect(() => {
    if (!isHomeHub) return;
    const hubVisible = ringMask?.visible !== false;
    const wasVisible = prevHubRingVisibleRef.current;
    prevHubRingVisibleRef.current = hubVisible;

    if (wasVisible && !hubVisible) {
      if (tintRef.current?.enabled && !tintSuspendedRef.current) {
        const mode = tintAutoDisengageRef.current;
        if (mode === 'auto') {
          setTintSuspendedForExplore(true);
          setExplorePromptOpen(false);
        } else if (mode === 'ask' && !promptDismissedForTripRef.current) {
          setPickerOpen(false);
          setBgTimerOpen(false);
          setExplorePromptOpen(true);
        }
      }
    } else if (!wasVisible && hubVisible && !window._isAutoTourActive) {
      promptDismissedForTripRef.current = false;
      forwardWheelAccRef.current = 0;
      setExplorePromptOpen(false);
      setTintSuspendedForExplore(false);
    }
  }, [isHomeHub, ringMask?.visible]);
  const usePerLogoCanvasMask = Boolean(
    isTintActive && isHomeHub && ringMask?.visible && ringLogos.length > 0
  );

  useEffect(() => {
    if (!isTintActive || typeof document === 'undefined') {
      headerRectRef.current = null;
      askMayaRectRef.current = null;
      worldCardLogoRectRef.current = null;
      sideCardLogoRectRef.current = null;
      return undefined;
    }

    let imgEl = null;
    let worldImgEl = null;
    let sideImgEl = null;
    let obsRaf = 0;

    const syncExemptElements = () => {
      if (document.hidden) return;
      const headerTarget = document.querySelector('img[data-tint-exempt="header-logo"]');
      if (headerTarget) {
        const r = headerTarget.getBoundingClientRect();
        headerRectRef.current = {
          left: r.left,
          top: r.top,
          width: r.width,
          height: r.height,
          src: headerTarget.currentSrc || headerTarget.getAttribute('src') || '',
        };
        if (headerTarget !== imgEl) {
          if (imgEl) imgEl.removeEventListener('load', syncExemptElements);
          imgEl = headerTarget;
          if (!headerTarget.complete) {
            headerTarget.addEventListener('load', syncExemptElements, { once: true });
          }
        }
      } else {
        headerRectRef.current = null;
      }

      const isAboveTintOverlay = (node) => {
        if (!node || typeof window === 'undefined') return false;
        let maxTopZ = 0;
        let cur = node;
        while (cur && cur !== document.body && cur !== document.documentElement) {
          const cs = window.getComputedStyle(cur);
          const z = Number.parseFloat(cs.zIndex);
          const hasZ = Number.isFinite(z);
          const createsContext =
            hasZ ||
            cs.position === 'fixed' ||
            cs.position === 'sticky' ||
            cs.isolation === 'isolate' ||
            cs.transform !== 'none' ||
            cs.filter !== 'none' ||
            (cs.backdropFilter && cs.backdropFilter !== 'none') ||
            Number.parseFloat(cs.opacity) < 1;
          if (createsContext) {
            maxTopZ = hasZ ? z : 0;
          }
          cur = cur.parentElement;
        }
        return Number.isFinite(maxTopZ) && maxTopZ > 9990;
      };

      const mayaTarget = document.querySelector('[data-tint-exempt="ask-maya"]');
      if (mayaTarget && !isAboveTintOverlay(mayaTarget)) {
        const mr = mayaTarget.getBoundingClientRect();
        askMayaRectRef.current = {
          left: mr.left,
          top: mr.top,
          width: mr.width,
          height: mr.height,
        };
      } else {
        askMayaRectRef.current = null;
      }

      const nextMindwaveRects = [];
      const mindwaveTargets = document.querySelectorAll(
        '[data-tint-exempt="mindwave-embed"], [data-tint-exempt="sphinx-embed"], [data-tint-exempt="ask-maya-window"]'
      );
      for (let i = 0; i < mindwaveTargets.length; i += 1) {
        const el = mindwaveTargets[i];
        if (!el || isAboveTintOverlay(el)) continue;
        const testId = el.getAttribute('data-testid');
        if (
          testId === 'mindwave-embed-window' ||
          testId === 'sphinx-embed-window' ||
          testId === 'maya-mini-window'
        ) {
          const wr = el.getBoundingClientRect();
          if (wr.width > 2 && wr.height > 2) {
            nextMindwaveRects.push({
              left: wr.left - 2,
              top: wr.top - 2,
              width: wr.width + 4,
              height: wr.height + 4,
              radius: el.getAttribute('data-window-mode') === 'fullscreen' ? 0 : 16,
            });
          }
        } else {
          const children = el.children && el.children.length > 0 ? el.children : [el];
          for (let j = 0; j < children.length; j += 1) {
            const cr = children[j].getBoundingClientRect();
            if (cr.width > 2 && cr.height > 2) {
              nextMindwaveRects.push({
                left: cr.left,
                top: cr.top,
                width: cr.width,
                height: cr.height,
              });
            }
          }
        }
      }
      mindwaveRectsRef.current = nextMindwaveRects;

      const cardLogoTarget = document.querySelector('img[data-tint-exempt="world-card-logo"]');
      if (cardLogoTarget && cardLogoTarget.style.display !== 'none') {
        const parentOverlay = cardLogoTarget.closest('.demo3d-portal-root > div');
        const isVisibleOverlay =
          !parentOverlay ||
          (parentOverlay.style.opacity !== '0' &&
            (parentOverlay.style.opacity === '1' ||
              parseFloat(window.getComputedStyle(parentOverlay).opacity) > 0.05));
        const wr = cardLogoTarget.getBoundingClientRect();
        if (isVisibleOverlay && wr.width > 2 && wr.height > 2) {
          worldCardLogoRectRef.current = {
            left: wr.left,
            top: wr.top,
            width: wr.width,
            height: wr.height,
            src: cardLogoTarget.currentSrc || cardLogoTarget.getAttribute('src') || '',
          };
          if (cardLogoTarget !== worldImgEl) {
            if (worldImgEl) worldImgEl.removeEventListener('load', syncExemptElements);
            worldImgEl = cardLogoTarget;
            if (!cardLogoTarget.complete) {
              cardLogoTarget.addEventListener('load', syncExemptElements, { once: true });
            }
          }
        } else {
          worldCardLogoRectRef.current = null;
        }
      } else {
        worldCardLogoRectRef.current = null;
      }

      const sideLogoTarget = document.querySelector('img[data-tint-exempt="sentaient-side-card-logo"]');
      if (sideLogoTarget) {
        const sr = sideLogoTarget.getBoundingClientRect();
        if (sr.width > 2 && sr.height > 2) {
          sideCardLogoRectRef.current = {
            left: sr.left,
            top: sr.top,
            width: sr.width,
            height: sr.height,
            src: sideLogoTarget.currentSrc || sideLogoTarget.getAttribute('src') || '',
          };
          if (sideLogoTarget !== sideImgEl) {
            if (sideImgEl) sideImgEl.removeEventListener('load', syncExemptElements);
            sideImgEl = sideLogoTarget;
            if (!sideLogoTarget.complete) {
              sideLogoTarget.addEventListener('load', syncExemptElements, { once: true });
            }
          }
        } else {
          sideCardLogoRectRef.current = null;
        }
      } else {
        sideCardLogoRectRef.current = null;
      }

      redrawTintRef.current?.();
    };

    const scheduleSync = () => {
      if (obsRaf || document.hidden) return;
      obsRaf = window.requestAnimationFrame(() => {
        obsRaf = 0;
        syncExemptElements();
      });
    };

    syncExemptElements();
    const rafSync = window.requestAnimationFrame(syncExemptElements);
    const fallbackTimer = window.setInterval(() => {
      if (!document.hidden && (!headerRectRef.current || !askMayaRectRef.current)) {
        syncExemptElements();
      }
    }, 2000);
    const observer =
      typeof MutationObserver !== 'undefined' && document.body
        ? new MutationObserver(scheduleSync)
        : null;
    observer?.observe(document.body, { childList: true, subtree: true });

    window.addEventListener('resize', scheduleSync);
    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('sentaient:exempt-sync', scheduleSync);
    document.addEventListener('visibilitychange', scheduleSync);
    return () => {
      window.cancelAnimationFrame(rafSync);
      window.clearInterval(fallbackTimer);
      if (obsRaf) window.cancelAnimationFrame(obsRaf);
      observer?.disconnect();
      if (imgEl) imgEl.removeEventListener('load', syncExemptElements);
      if (worldImgEl) worldImgEl.removeEventListener('load', syncExemptElements);
      if (sideImgEl) sideImgEl.removeEventListener('load', syncExemptElements);
      window.removeEventListener('resize', scheduleSync);
      window.removeEventListener('scroll', scheduleSync);
      window.removeEventListener('sentaient:exempt-sync', scheduleSync);
      document.removeEventListener('visibilitychange', scheduleSync);
    };
  }, [isTintActive, path, viewport.w, viewport.h]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const sharedState = getTintSharedState();
    sharedState.active = isTintActive;
    if (!isTintActive) {
      redrawTintRef.current = null;
      rainbowOriginRef.current = null;
      if (tintCanvasRef.current) {
        tintCanvasRef.current.width = 0;
        tintCanvasRef.current.height = 0;
      }
      return undefined;
    }
    if (!tint.rainbow) {
      rainbowOriginRef.current = null;
    }

    if (usePerLogoCanvasMask) {
      for (let i = 0; i < ringLogos.length; i += 1) {
        getLogoSilhouette(ringLogos[i].logoUrl);
      }
      getLogoSilhouette('/sentaient_logo_final.png', { bold: true });
      ensureTaglineFontLoaded();
    }

    let disposed = false;

    const drawOnce = (now) => {
      if (disposed) return;
      const canvas = tintCanvasRef.current;
      if (!canvas) return;

      // Always draw tint cutouts at full 1x logical resolution so center logo, torus & tagline stay razor-sharp
      const canvasScale = 1;
      const w = viewport.w || 1280;
      const h = viewport.h || 900;
      const bw = Math.max(1, Math.round(w * canvasScale));
      const bh = Math.max(1, Math.round(h * canvasScale));
      if (canvas.width !== bw) canvas.width = bw;
      if (canvas.height !== bh) canvas.height = bh;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const resetTransform = () => ctx.setTransform(canvasScale, 0, 0, canvasScale, 0, 0);
      const setScaledTransform = (a, b, c, d, e, f) =>
        ctx.setTransform(
          a * canvasScale,
          b * canvasScale,
          c * canvasScale,
          d * canvasScale,
          e * canvasScale,
          f * canvasScale
        );

      const frameNow = typeof now === 'number' ? now : performance.now();
      if (tint.rainbow && rainbowOriginRef.current === null) {
        rainbowOriginRef.current = frameNow;
      }
      const rainbowStartHue = getOrCreateAbAssignment().rainbowStartHue ?? RAINBOW_START_HUE;
      const hue = tint.rainbow
        ? (rainbowStartHue + Math.max(0, frameNow - (rainbowOriginRef.current ?? frameNow)) * 0.025) % 360
        : rainbowStartHue;
      const resolveFill = (alpha) =>
        tint.rainbow
          ? `hsla(${hue.toFixed(1)}, 95%, 60%, ${alpha})`
          : hexToRgba(tint.color, alpha);

      resetTransform();
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';

      if (avoidCanvasMixBlend) {
        const [baseAlpha, glowAlpha] =
          tint.mode === 'color'
            ? [Math.min(0.42, tint.intensity * 0.42), Math.min(0.24, tint.intensity * 0.24)]
            : tint.mode === 'soft-light'
              ? [Math.min(0.26, tint.intensity * 0.26), Math.min(0.32, tint.intensity * 0.32)]
              : [Math.min(0.30, tint.intensity * 0.28), Math.min(0.36, tint.intensity * 0.30)];
        ctx.fillStyle = resolveFill(baseAlpha);
        ctx.fillRect(0, 0, w, h);
        const radius = Math.max(w, h) * 0.72;
        const grad = ctx.createRadialGradient(w * 0.5, h * 0.35, 0, w * 0.5, h * 0.35, radius);
        grad.addColorStop(0, resolveFill(glowAlpha));
        grad.addColorStop(1, resolveFill(0));
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      } else if (tint.mode === 'color') {
        ctx.fillStyle = resolveFill(Math.min(1.0, tint.intensity));
        ctx.fillRect(0, 0, w, h);
      } else if (tint.mode === 'soft-light') {
        ctx.fillStyle = resolveFill(Math.min(1.0, tint.intensity));
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.fillStyle = resolveFill(Math.min(0.65, tint.intensity * 0.45));
        ctx.fillRect(0, 0, w, h);
        const radius = Math.max(w, h) * 0.72;
        const grad = ctx.createRadialGradient(w * 0.5, h * 0.35, 0, w * 0.5, h * 0.35, radius);
        grad.addColorStop(0, resolveFill(Math.min(0.55, tint.intensity * 0.40)));
        grad.addColorStop(1, resolveFill(0));
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      ctx.globalCompositeOperation = 'destination-out';

      const suppressHubCutouts = Boolean(
        typeof window !== 'undefined' &&
          (window.__sentaientMayaOpen ||
            window.__sentaientMayaExpanded ||
            (Number(window.__sentaientOpenModalCount) || 0) > 0)
      );
      const liveRingMask = window.__sentaientRingMask || ringMask;
      const liveLogos = Array.isArray(liveRingMask?.logos) ? liveRingMask.logos : ringLogos;
      const liveShowRing = Boolean(isHomeHub && liveRingMask?.visible && liveLogos.length > 0);

      if (!suppressHubCutouts) {
        if (liveShowRing) {
        const transforms = sharedState.logoTransforms;
        for (let i = 0; i < liveLogos.length; i += 1) {
          const item = liveLogos[i];
          const tr = transforms[item.name];
          const sil = getLogoSilhouette(item.logoUrl, { onReady: drawOnce });
          if (tr?.visible && isUsableSilhouette(sil)) {
            setScaledTransform(tr.a, tr.b, tr.c, tr.d, tr.cx, tr.cy);
            ctx.drawImage(sil, -0.5, -0.5, 1, 1);
          }
        }

        const cutouts = sharedState.coreCutouts;
        const torus = cutouts.torus;
        if (torus?.visible && torus.rx > 4 && torus.ry > 4) {
          setScaledTransform(torus.rx, 0, 0, torus.ry, torus.cx, torus.cy);
          const tGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1.05);
          tGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
          tGrad.addColorStop(0.88, 'rgba(0, 0, 0, 1)');
          tGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = tGrad;
          ctx.beginPath();
          ctx.arc(0, 0, 1.05, 0, Math.PI * 2);
          ctx.fill();
        }

        const emblem = cutouts.emblem;
        const emblemSil = getLogoSilhouette(emblem?.logoUrl || '/sentaient_logo_final.png', { bold: true, onReady: drawOnce });
        if (emblem?.visible && isUsableSilhouette(emblemSil)) {
          setScaledTransform(emblem.a, emblem.b, emblem.c, emblem.d, emblem.cx, emblem.cy);
          ctx.drawImage(emblemSil, -0.5, -0.5, 1, 1);
        }

        const tag = cutouts.tagline;
        if (tag?.visible && tag.width > 10 && tag.height > 4) {
          const fontFamily =
            taglineFontState === 'loaded'
              ? "'SentaientTaglineLuminari', Luminari, serif"
              : 'Luminari, serif';
          const fontSize = Math.max(8, tag.height * 0.92);
          setScaledTransform(1, 0, 0, 1, tag.cx, tag.cy);
          ctx.font = `400 ${fontSize.toFixed(2)}px ${fontFamily}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const measuredW = ctx.measureText('Intelligent Digital Ecosystems').width || tag.width;
          const scaleX = Math.max(0.5, Math.min(2.0, tag.width / measuredW));
          ctx.scale(scaleX, 1);
          ctx.strokeStyle = '#000';
          ctx.lineWidth = Math.max(2.5, fontSize * 0.16);
          ctx.lineJoin = 'round';
          ctx.strokeText('Intelligent Digital Ecosystems', 0, 0);
          ctx.fillStyle = '#000';
          ctx.fillText('Intelligent Digital Ecosystems', 0, 0);
        }
      } else if (isHomeHub) {
        const wMasks = sharedState.worldLogoMasks;
        for (let i = 0; i < wMasks.count; i += 1) {
          const item = wMasks.items[i];
          if (!item || !item.logoUrl) continue;
          const sil = getLogoSilhouette(item.logoUrl, { bold: item.bold, onReady: drawOnce });
          if (isUsableSilhouette(sil)) {
            setScaledTransform(item.a, item.b, item.c, item.d, item.cx, item.cy);
            ctx.drawImage(sil, -0.5, -0.5, 1, 1);
          }
        }
      }

      const isHubTorusCovered = Boolean(liveShowRing && sharedState.coreCutouts?.torus?.visible);
      if (isHomeHub && !isHubTorusCovered) {
        const tMasks = sharedState.toroidalLogoMasks;
        const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (tMasks && tMasks.count > 0 && nowPerf - (tMasks.updatedAt || 0) < 400) {
          resetTransform();
          for (let i = 0; i < tMasks.count; i += 1) {
            const sp = tMasks.items[i];
            if (!sp || !sp.logoUrl || sp.size < 3) continue;
            const sil = getLogoSilhouette(sp.logoUrl, { onReady: drawOnce });
            if (isUsableSilhouette(sil)) {
              const natW = sil.naturalWidth || 1;
              const natH = sil.naturalHeight || 1;
              const maxDraw = sp.size * (sp.padScale || 0.96);
              let drawW = maxDraw;
              let drawH = maxDraw;
              if (natW >= natH) {
                drawH = maxDraw * (natH / natW);
              } else {
                drawW = maxDraw * (natW / natH);
              }
              ctx.drawImage(sil, sp.cx - drawW * 0.5, sp.cy - drawH * 0.5, drawW, drawH);
            }
          }
        }
      }

        punchHeaderLogoCutout(ctx, headerRectRef.current, drawOnce, canvasScale);
        punchHeaderLogoCutout(ctx, worldCardLogoRectRef.current, drawOnce, canvasScale);
        punchHeaderLogoCutout(ctx, sideCardLogoRectRef.current, drawOnce, canvasScale);
      }
      punchRoundedPillCutout(ctx, askMayaRectRef.current, canvasScale);
      const mwRects = mindwaveRectsRef.current;
      for (let i = 0; i < mwRects.length; i += 1) {
        punchRoundedPillCutout(ctx, mwRects[i], canvasScale);
      }
      resetTransform();
    };

    redrawTintRef.current = drawOnce;
    drawOnce();

    const overlayCanvas = tintCanvasRef.current;
    let lastDraw = 0;
    const onContextLost = (e) => {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
    };
    const onContextRestored = () => {
      lastDraw = 0;
      drawOnce(typeof performance !== 'undefined' ? performance.now() : Date.now());
    };
    overlayCanvas?.addEventListener('contextlost', onContextLost);
    overlayCanvas?.addEventListener('contextrestored', onContextRestored);

    if (!isHomeHub && !tint.rainbow) {
      return () => {
        disposed = true;
        redrawTintRef.current = null;
        sharedState.active = false;
        overlayCanvas?.removeEventListener('contextlost', onContextLost);
        overlayCanvas?.removeEventListener('contextrestored', onContextRestored);
      };
    }

    let rafId = 0;
    let lastWebGLSyncMs = 0;
    let lastCamZ = typeof window._cameraWorldZ === 'number' ? window._cameraWorldZ : NaN;
    let lastP = typeof window._currentProgress === 'number' ? window._currentProgress : NaN;
    let lastZoom = typeof window._toroidalZoom?.current === 'number' ? window._toroidalZoom.current : 0;

    sharedState.onWebGLFrame = () => {
      if (disposed || document.hidden) return;
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      lastWebGLSyncMs = now;

      const curCamZ = typeof window._cameraWorldZ === 'number' ? window._cameraWorldZ : NaN;
      const curP = typeof window._currentProgress === 'number' ? window._currentProgress : NaN;
      const curZoom = typeof window._toroidalZoom?.current === 'number' ? window._toroidalZoom.current : 0;
      const camMoved =
        (Number.isFinite(curCamZ) && (!Number.isFinite(lastCamZ) || Math.abs(curCamZ - lastCamZ) > 0.02)) ||
        (Number.isFinite(curP) && (!Number.isFinite(lastP) || Math.abs(curP - lastP) > 0.00005)) ||
        Math.abs(curZoom - lastZoom) > 0.0005 ||
        Boolean(window._isTransitActive);
      const ringSpinning =
        isHomeHub && window.__sentaientRingMask?.visible !== false && ringDirRef.current !== 'paused';

      lastCamZ = curCamZ;
      lastP = curP;
      lastZoom = curZoom;

      const idleIntervalMs = safeModeRef.current ? 50 : 32;
      if (camMoved || ringSpinning || now - lastDraw >= idleIntervalMs) {
        lastDraw = now;
        drawOnce(now);
      }
    };

    const drawFrame = (now) => {
      rafId = window.requestAnimationFrame(drawFrame);
      if (document.hidden) return;
      // Avoid double-drawing when R3F TintFrameSync is actively driving lockstep redraws
      if (now - lastWebGLSyncMs < 120) return;
      const idleIntervalMs = safeModeRef.current ? 50 : 32;
      if (now - lastDraw < idleIntervalMs) return;
      lastDraw = now;
      drawOnce(now);
    };

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastDraw = 0;
        drawOnce(typeof performance !== 'undefined' ? performance.now() : Date.now());
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    rafId = window.requestAnimationFrame(drawFrame);
    return () => {
      disposed = true;
      redrawTintRef.current = null;
      sharedState.onWebGLFrame = null;
      sharedState.active = false;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      overlayCanvas?.removeEventListener('contextlost', onContextLost);
      overlayCanvas?.removeEventListener('contextrestored', onContextRestored);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isTintActive, isHomeHub, usePerLogoCanvasMask, ringLogos, ringMask, tint.color, tint.rainbow, tint.intensity, tint.mode, viewport.w, viewport.h, avoidCanvasMixBlend]);

  if (typeof document === 'undefined' || path.startsWith('/embed')) {
    return null;
  }

  const applyTintPatch = (patch) => {
    const prevKey = tint.enabled ? (tint.rainbow ? 'rainbow' : tint.color) : 'off';
    const next = sanitizePageTintPrefs({
      ...tint,
      ...patch,
      userExplicit: true,
      updatedAt: Date.now(),
    });
    const nextKey = next.enabled ? (next.rainbow ? 'rainbow' : next.color) : 'off';
    if (prevKey !== nextKey) {
      analytics.trackExperimentOverride('tint', prevKey, nextKey);
    }
    userToggledTintThisSessionRef.current = true;
    saveExplicitPageTintOverride(next);
    if (typeof window !== 'undefined' && window.__sentaientPrefs && typeof window.__sentaientPrefs === 'object') {
      window.__sentaientPrefs = { ...window.__sentaientPrefs, pageTint: next };
    }
    if (typeof document !== 'undefined' && document.documentElement?.dataset) {
      document.documentElement.dataset.pageTintEnabled = next.enabled ? 'true' : 'false';
      document.documentElement.dataset.pageTintColor = next.color;
    }
    setTint(next);
    setTintSuspendedForExplore(false);
    setExplorePromptOpen(false);
    if (next.enabled && isHomeHub && ringMask?.visible === false) {
      promptDismissedForTripRef.current = true;
    } else if (!next.enabled) {
      promptDismissedForTripRef.current = false;
    }
    if (isLoggedIn) {
      saveAccountPageTint(accountKey, next);
      if (currentUser?.uid && db) {
        setDoc(doc(db, 'users', currentUser.uid), { preferences: { pageTint: next } }, { merge: true }).catch(() => {});
      }
    } else {
      saveSessionPageTint(next);
    }
  };

  const handleSetTintAutoDisengage = (nextMode) => {
    const valid = VALID_TINT_AUTO_DISENGAGE_MODES.has(nextMode) ? nextMode : 'ask';
    setTintAutoDisengage(valid);
    saveUserPreferences({ tintAutoDisengage: valid });
    if (valid === 'keep') {
      setTintSuspendedForExplore(false);
      setExplorePromptOpen(false);
    }
    if (isLoggedIn && currentUser?.uid && db) {
      setDoc(
        doc(db, 'users', currentUser.uid),
        { preferences: { tintAutoDisengage: valid } },
        { merge: true }
      ).catch(() => {});
    }
  };

  const handleRingDirChange = (nextDir) => {
    if (nextDir !== ringDir) {
      analytics.trackExperimentOverride('ringRotation', ringDir, nextDir);
    }
    if (nextDir === 'cw' || nextDir === 'ccw') {
      lastActiveRingDirRef.current = nextDir;
    }
    setRingDir(nextDir);
    saveUserPreferences({ ringRotationDirection: nextDir });
  };

  const handleCycleBgMode = (e, step = 1) => {
    e.preventDefault();
    e.stopPropagation();
    const len = HUB_BACKGROUND_MODES.length;
    const curIdx = Math.max(0, HUB_BACKGROUND_MODES.indexOf(bgMode));
    const nextMode = HUB_BACKGROUND_MODES[(curIdx + step + len) % len];
    if (nextMode !== bgMode) {
      analytics.trackExperimentOverride('backgroundMode', bgMode, nextMode);
    }
    setBgMode(nextMode);
    setVortexPulseKey((k) => k + 1);
    bgAutoRemainingMsRef.current = bgAutoSeconds * 1000;
    setBgAutoRemaining(bgAutoSeconds);
    saveUserPreferences({ hubBackgroundMode: nextMode });
  };

  const handleToggleBgAuto = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const nextAuto = !bgAutoScroll;
    analytics.trackExperimentOverride('backgroundAutoScroll', String(bgAutoScroll), String(nextAuto));
    const switchToStart = nextAuto && bgMode === 'void';
    setBgAutoScroll(nextAuto);
    bgAutoRemainingMsRef.current = bgAutoSeconds * 1000;
    setBgAutoRemaining(bgAutoSeconds);
    if (switchToStart) {
      setBgMode('warp');
      setVortexPulseKey((k) => k + 1);
    }
    saveUserPreferences({
      hubBackgroundAutoScroll: nextAuto,
      ...(switchToStart ? { hubBackgroundMode: 'warp' } : {}),
    });
  };

  const handleSetBgAutoSeconds = (nextSec) => {
    const num = Number(nextSec);
    const clamped = Number.isFinite(num)
      ? Math.max(HUB_BG_AUTO_MIN_SECONDS, Math.min(HUB_BG_AUTO_MAX_SECONDS, Math.round(num)))
      : HUB_BG_AUTO_DEFAULT_SECONDS;
    setBgAutoSeconds(clamped);
    bgAutoRemainingMsRef.current = clamped * 1000;
    setBgAutoRemaining(clamped);
    saveUserPreferences({ hubBackgroundAutoSeconds: clamped });
  };

  const renderOverlay = () => {
    if (!effectiveTintEnabled || tint.intensity <= 0) return null;

    const blendStyle = avoidCanvasMixBlend
      ? undefined
      : tint.mode === 'color'
        ? { mixBlendMode: 'color' }
        : tint.mode === 'soft-light'
          ? { mixBlendMode: 'soft-light' }
          : undefined;

    const backingW = Math.max(1, Math.round(viewport.w));
    const backingH = Math.max(1, Math.round(viewport.h));

    return (
      <canvas
        ref={tintCanvasRef}
        aria-hidden="true"
        data-testid="global-page-tint-overlay"
        width={backingW}
        height={backingH}
        className="fixed inset-0 w-full h-full pointer-events-none z-[9990]"
        style={blendStyle}
      />
    );
  };

  return createPortal(
    <>
      {renderOverlay()}

      {pickerOpen && (
        <div
          ref={pickerRef}
          role="dialog"
          aria-label="Page Color Tint Picker"
          className={`fixed ${
            isHeaderDockedTint
              ? 'top-12 left-2.5 sm:top-14 sm:left-5 md:top-16 md:left-6'
              : isHomeHub && ringMask?.visible !== false
                ? 'bottom-[172px] left-2.5 md:bottom-[138px] md:left-5'
                : 'bottom-[98px] left-2.5 md:bottom-[62px] md:left-5'
          } z-[9995] w-[min(18rem,calc(100vw-20px))] max-h-[calc(100dvh-120px)] overflow-y-auto rounded-2xl bg-[#070d1b]/95 backdrop-blur-xl border border-white/15 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.88),0_0_32px_rgba(96,169,255,0.2)] p-3.5 text-white space-y-3`}
        >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-3 h-3 rounded-full border border-white/30 shrink-0"
                  style={{
                    background: tint.enabled
                      ? tint.rainbow
                        ? RAINBOW_SWATCH_BG
                        : tint.color
                      : 'rgba(255,255,255,0.18)',
                  }}
                />
                <span className="text-xs font-bold tracking-wide text-white truncate">
                  {activeTintTab === 'page'
                    ? 'Page Color Tint'
                    : `${WIDGET_TINT_META[activeTintTab]?.label || activeTintTab} Tint`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {activeTintTab === 'page' && (
                <button
                  type="button"
                  role="switch"
                  aria-label="Toggle Page Color Tint"
                  aria-checked={tint.enabled}
                  onClick={() => applyTintPatch({ enabled: !tint.enabled })}
                  className={`relative w-9 h-5 rounded-full transition-colors cursor-pointer border ${
                    tint.enabled
                      ? 'bg-[#60A9FF]/80 border-[#60A9FF]'
                      : 'bg-slate-800 border-white/15'
                  }`}
                >
                  <span
                    className={`block w-3.5 h-3.5 rounded-full bg-white shadow transition-transform ${
                      tint.enabled ? 'translate-x-[17px]' : 'translate-x-[2px]'
                    }`}
                  />
                </button>
                )}
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  aria-label="Close Page Color Tint Picker"
                  className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white cursor-pointer transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Per-Widget Tint Tabs */}
            <div
              role="tablist"
              aria-label="Tint target selector"
              className="grid grid-cols-5 gap-1 bg-white/[0.04] p-0.5 rounded-xl border border-white/10"
            >
              {['page', ...WIDGET_TINT_IDS].map((tabId) => {
                const active = activeTintTab === tabId;
                const label =
                  tabId === 'page'
                    ? 'Page'
                    : tabId === 'mindwave'
                      ? 'MW'
                      : tabId === 'icebreaker'
                        ? 'Ice'
                        : WIDGET_TINT_META[tabId]?.label || tabId;
                return (
                  <button
                    key={tabId}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`tint-tab-${tabId}`}
                    onClick={() => setActiveTintTab(tabId)}
                    className={`px-1 py-1 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer truncate ${
                      active
                        ? 'bg-[#60A9FF]/25 border border-[#60A9FF]/70 text-white'
                        : 'border border-transparent text-slate-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {activeTintTab !== 'page' ? (
              <WidgetTintControls
                key={activeTintTab}
                widgetId={activeTintTab}
                initialSurface="both"
                onPersistAccount={(nextWidgetTints) => {
                  if (isLoggedIn && currentUser?.uid && db) {
                    setDoc(
                      doc(db, 'users', currentUser.uid),
                      { preferences: { widgetTints: nextWidgetTints } },
                      { merge: true }
                    ).catch(() => {});
                  }
                }}
              />
            ) : (
            <>

            {/* Color Picker + Swatches */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-slate-300">Tint Color</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    aria-label="Choose page tint color"
                    value={tint.color}
                    onChange={(e) => applyTintPatch({ color: e.target.value, rainbow: false, enabled: true })}
                    className="w-7 h-7 rounded-lg border border-white/20 bg-transparent cursor-pointer p-0"
                  />
                  <span className="text-[11px] font-mono text-[#B8D9FF]">
                    {tint.rainbow ? 'RAINBOW' : tint.color}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                {PAGE_TINT_SWATCHES.map((hex) => {
                  const active = tint.enabled && !tint.rainbow && tint.color.toUpperCase() === hex.toUpperCase();
                  return (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => applyTintPatch({ color: hex, rainbow: false, enabled: true })}
                      aria-label={`Select tint color ${hex}`}
                      title={hex}
                      style={{ backgroundColor: hex }}
                      className={`w-5 h-5 rounded-full border transition-transform hover:scale-125 cursor-pointer ${
                        active ? 'ring-2 ring-white scale-110 border-white' : 'border-white/25'
                      }`}
                    />
                  );
                })}
                <button
                  type="button"
                  onClick={() => applyTintPatch({ rainbow: true, enabled: true })}
                  aria-label="Select Rainbow cycling tint"
                  title="Rainbow Cycle"
                  style={{ background: RAINBOW_SWATCH_BG }}
                  className={`w-5 h-5 rounded-full border transition-transform hover:scale-125 cursor-pointer ${
                    tint.enabled && tint.rainbow ? 'ring-2 ring-white scale-110 border-white' : 'border-white/25'
                  }`}
                />
              </div>
            </div>

            {/* Intensity Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-300 font-medium">Intensity</span>
                <span className="px-1.5 py-0.5 rounded bg-[#60A9FF]/15 border border-[#60A9FF]/30 font-mono text-[#B8D9FF]">
                  {Math.round(tint.intensity * 100)}%
                </span>
              </div>
              <input
                type="range"
                aria-label="Page tint intensity"
                min={0.05}
                max={1.0}
                step={0.01}
                value={tint.intensity}
                onChange={(e) =>
                  applyTintPatch({ intensity: Number(e.target.value), enabled: true })
                }
                className="w-full accent-[#60A9FF] cursor-pointer"
              />
            </div>

            {/* Blend Mode Pills */}
            <div className="space-y-1.5">
              <span className="text-[11px] text-slate-300 font-medium block">Blend Style</span>
              <div className="grid grid-cols-3 gap-1.5">
                {TINT_MODES.map((m) => {
                  const active = tint.mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => applyTintPatch({ mode: m.id, enabled: true })}
                      className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer truncate ${
                        active
                          ? 'bg-[#60A9FF]/20 border-[#60A9FF] text-white'
                          : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Auto-Disengage During Auto Tour / Scrolling */}
            <div className="space-y-1.5" data-testid="tint-auto-disengage-control">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-300 font-medium">Tour &amp; Scroll</span>
                <span className="text-[10px] font-mono text-[#99C8FF]">Maximize experience</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'ask', label: 'Ask' },
                  { id: 'auto', label: 'Auto Off' },
                  { id: 'keep', label: 'Keep On' },
                ].map((opt) => {
                  const active = tintAutoDisengage === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSetTintAutoDisengage(opt.id)}
                      className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer truncate ${
                        active
                          ? 'bg-[#60A9FF]/20 border-[#60A9FF] text-white'
                          : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-slate-400 leading-snug">
                {tintAutoDisengage === 'auto'
                  ? 'Auto-disengages tint during Auto Tour or scrolling off Home.'
                  : tintAutoDisengage === 'keep'
                    ? 'Keeps tint on throughout Auto Tour and 3D worlds.'
                    : 'Prompts to disengage tint when starting Auto Tour or scrolling off Home.'}
              </p>
            </div>

            {/* Footer: Reset & Account Persistence Status */}
            <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => applyTintPatch({ ...DEFAULT_PAGE_TINT, enabled: false })}
                className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[10px] text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3 h-3" /> Reset / Off
              </button>

              {isLoggedIn ? (
                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-300 font-medium">
                  <Check className="w-3 h-3" /> Saved in Settings
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setPickerOpen(false);
                    navigate('/login');
                  }}
                  className="inline-flex items-center gap-1 text-[10px] text-[#60A9FF] hover:text-[#99C8FF] font-semibold cursor-pointer"
                >
                  <Lock className="w-3 h-3" /> Sign in to save in Settings
                </button>
              )}
            </div>
            </>
            )}
          </div>
        )}

      {explorePromptOpen && isHomeHub && tint.enabled && !tintSuspendedForExplore && (
        <div
          ref={explorePromptRef}
          role="dialog"
          aria-label="Maximize 3D Experience"
          data-testid="tint-explore-prompt"
          className={`fixed ${
            showHubControls
              ? 'bottom-[172px] left-2.5 md:bottom-[142px] md:left-5'
              : 'bottom-[98px] left-2.5 md:bottom-[68px] md:left-5'
          } z-[9996] w-[min(19.5rem,calc(100vw-20px))] rounded-2xl bg-[#070d1b]/95 backdrop-blur-xl border border-[#60A9FF]/45 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.9),0_0_28px_rgba(96,169,255,0.22)] p-3.5 text-white space-y-2.5`}
        >
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/10">
            <div className="flex items-center gap-1.5 min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-[#60A9FF] shrink-0" />
              <span className="text-xs font-bold tracking-wide text-white truncate">
                Maximize 3D Experience?
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                promptDismissedForTripRef.current = true;
                setExplorePromptOpen(false);
              }}
              aria-label="Dismiss tint prompt"
              className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white cursor-pointer transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <p className="text-[11px] text-slate-300 leading-relaxed">
            Disengage color tint while touring or scrolling off the home screen to see every 3D world in full native color? (Tint restores when you return home.)
          </p>

          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              data-testid="tint-explore-auto-off"
              onClick={() => {
                handleSetTintAutoDisengage('auto');
                setTintSuspendedForExplore(true);
                setExplorePromptOpen(false);
              }}
              className="w-full py-1.5 px-3 rounded-xl bg-gradient-to-r from-[#60A9FF] to-[#38BDF8] hover:brightness-110 text-slate-950 text-[11px] font-bold transition-all cursor-pointer"
            >
              Auto-Disengage &amp; Turn Off
            </button>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="tint-explore-once-off"
                onClick={() => {
                  promptDismissedForTripRef.current = true;
                  setTintSuspendedForExplore(true);
                  setExplorePromptOpen(false);
                }}
                className="py-1.5 px-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-100 text-[11px] font-semibold transition-colors cursor-pointer"
              >
                Turn Off Once
              </button>
              <button
                type="button"
                data-testid="tint-explore-keep"
                onClick={() => {
                  promptDismissedForTripRef.current = true;
                  handleSetTintAutoDisengage('keep');
                  setExplorePromptOpen(false);
                }}
                className="py-1.5 px-2.5 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white text-[11px] font-medium transition-colors cursor-pointer"
              >
                Keep Tint On
              </button>
            </div>
          </div>
        </div>
      )}

      {bgTimerOpen && showHubControls && (
        <div
          ref={bgTimerRef}
          role="dialog"
          aria-label="Background Auto-Scroll Timer"
          className="fixed bottom-[172px] left-2.5 md:bottom-[138px] md:left-5 z-[9995] w-[min(16.5rem,calc(100vw-20px))] rounded-2xl bg-[#070d1b]/95 backdrop-blur-xl border border-white/15 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.88),0_0_28px_rgba(0,229,255,0.18)] p-3.5 text-white space-y-3"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div className="flex items-center gap-1.5 min-w-0">
              <Timer className="w-3.5 h-3.5 text-[#00E5FF] shrink-0" />
              <span className="text-xs font-bold tracking-wide text-white truncate">
                Auto-Scroll Timer
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                role="switch"
                aria-label="Toggle background auto-scroll"
                aria-checked={bgAutoScroll}
                onClick={handleToggleBgAuto}
                className={`relative w-9 h-5 rounded-full transition-colors cursor-pointer border ${
                  bgAutoScroll
                    ? 'bg-[#00E5FF]/75 border-[#00E5FF]'
                    : 'bg-slate-800 border-white/15'
                }`}
              >
                <span
                  className={`block w-3.5 h-3.5 rounded-full bg-white shadow transition-transform ${
                    bgAutoScroll ? 'translate-x-[17px]' : 'translate-x-[2px]'
                  }`}
                />
              </button>
              <button
                type="button"
                onClick={() => setBgTimerOpen(false)}
                aria-label="Close background auto-scroll timer"
                className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white cursor-pointer transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-slate-300 block">
              Quick Presets
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {HUB_BG_AUTO_PRESETS.map((preset) => {
                const active = bgAutoSeconds === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleSetBgAutoSeconds(preset)}
                    className={`py-1 rounded-lg text-[10px] font-mono font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#00E5FF]/20 border-[#00E5FF] text-white'
                        : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {preset}s
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-300 font-medium">Duration / BG</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Decrease background duration by 1 second"
                  onClick={() => handleSetBgAutoSeconds(bgAutoSeconds - 1)}
                  className="w-5 h-5 rounded bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200 text-xs font-bold leading-none flex items-center justify-center cursor-pointer"
                >
                  −
                </button>
                <span className="px-1.5 py-0.5 rounded bg-[#00E5FF]/15 border border-[#00E5FF]/30 font-mono text-[10px] text-cyan-200 tabular-nums min-w-[42px] text-center">
                  {bgAutoSeconds}s
                </span>
                <button
                  type="button"
                  aria-label="Increase background duration by 1 second"
                  onClick={() => handleSetBgAutoSeconds(bgAutoSeconds + 1)}
                  className="w-5 h-5 rounded bg-white/5 hover:bg-white/15 border border-white/15 text-slate-200 text-xs font-bold leading-none flex items-center justify-center cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
            <input
              type="range"
              aria-label="Background auto-scroll duration in seconds"
              min={HUB_BG_AUTO_MIN_SECONDS}
              max={HUB_BG_AUTO_MAX_SECONDS}
              step={1}
              value={bgAutoSeconds}
              onChange={(e) => handleSetBgAutoSeconds(e.target.value)}
              className="w-full accent-[#00E5FF] cursor-pointer"
            />
          </div>

          <p className="text-[10px] text-slate-400 leading-snug">
            {bgAutoScroll
              ? `Cycling 5 animated backgrounds every ${bgAutoSeconds}s (${bgAutoRemaining}s left).`
              : 'Auto-scroll is paused. Enable to cycle through all 5 animated designs.'}
          </p>
        </div>
      )}

      <div
        ref={containerRef}
        className={
          isHeaderDockedTint
            ? 'fixed top-1.5 left-2.5 sm:top-3 sm:left-5 md:top-3.5 md:left-6 z-[9985] flex flex-row items-center gap-2'
            : 'fixed bottom-[58px] left-2.5 md:bottom-5 md:left-5 z-[9985] flex flex-col items-start gap-2'
        }
      >
        {/* Safe Mode / HD Visual Mode Indicator & 1-Click Toggle (3D hub routes only) */}
        {is3DHubRoute && (
          <button
            type="button"
            onClick={() => setSafePerformanceModeOverride(safeMode ? 'hd' : 'safe')}
            aria-pressed={safeMode}
            aria-label={safeMode ? 'Safe Mode active. Click to switch to Full HD' : 'Full HD mode active. Click to switch to Safe Mode'}
            title={
              safeMode
                ? 'Safe Mode active (lighter GPU/RAM). Click to switch to Full HD.'
                : 'Full HD mode active. Click to switch to Safe Mode.'
            }
            data-testid="safe-mode-badge-toggle"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-mono font-bold tracking-wider uppercase shadow-[0_8px_24px_rgba(0,0,0,0.65)] transition-all cursor-pointer ${
              safeMode
                ? 'bg-[#070d1b]/90 border-amber-400/50 text-amber-200 hover:border-amber-300/80'
                : 'bg-[#070d1b]/85 border-cyan-400/45 text-cyan-200 hover:border-cyan-300/80'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                safeMode
                  ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]'
                  : 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.9)]'
              }`}
            />
            <span>{safeMode ? 'Safe Mode' : 'HD'}</span>
          </button>
        )}

        {/* Floating Universal Page Tint Button */}
        <button
          type="button"
          onClick={() => {
            setBgTimerOpen(false);
            setExplorePromptOpen(false);
            setPickerOpen((prev) => !prev);
          }}
          aria-expanded={pickerOpen}
          aria-label="Open Page Color Tint Picker"
          title={
            tint.enabled && tintSuspendedForExplore
              ? 'Page Color Tint (Paused for 3D Tour — click to resume)'
              : 'Page Color Tint'
          }
          data-testid="global-tint-trigger"
          className="group inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#070d1b]/85 hover:bg-[#0d172e]/95 border border-white/20 hover:border-[#60A9FF]/70 text-slate-200 hover:text-white text-[11px] font-semibold backdrop-blur-xl shadow-[0_8px_24px_rgba(0,0,0,0.65)] transition-all cursor-pointer"
        >
          <Palette className="w-3.5 h-3.5 text-[#60A9FF] group-hover:scale-110 transition-transform" />
          <span className="hidden sm:inline">Tint</span>
          {tint.enabled && (
            <span
              className={`w-2.5 h-2.5 rounded-full border border-white/60 ${
                tintSuspendedForExplore ? 'opacity-40' : 'shadow-[0_0_8px_currentColor]'
              }`}
              style={{
                background: tint.rainbow ? RAINBOW_SWATCH_BG : tint.color,
                color: tint.rainbow ? '#A855F7' : tint.color,
              }}
            />
          )}
        </button>

        {/* Ring of Logos Rotation Direction & Kinetic Vortex Background Controls next to Tint on Homepage Hub */}
        {isHomeHub && ringMask?.visible !== false && (
          <>
            <div
              role="group"
              aria-label="Ring of Logos Rotation Direction"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#070d1b]/85 border border-white/20 backdrop-blur-xl shadow-[0_8px_24px_rgba(0,0,0,0.65)]"
            >
              <span className="hidden sm:inline text-[10px] font-bold tracking-wider uppercase text-slate-300 pl-0.5 pr-1">
                Ring
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleRingDirChange('ccw');
                }}
                aria-label="Rotate logo ring counterclockwise"
                aria-pressed={ringDir === 'ccw'}
                title="Counterclockwise rotation"
                className={`w-6 h-5 rounded-full border inline-flex items-center justify-center transition-all cursor-pointer ${
                  ringDir === 'ccw'
                    ? 'bg-[#60A9FF]/30 border-[#60A9FF]/85 text-white shadow-[0_0_10px_rgba(96,169,255,0.45)]'
                    : 'bg-white/[0.06] border-white/15 text-slate-400 hover:text-white hover:border-white/30'
                }`}
              >
                <RotateCcw className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (ringDir === 'paused') {
                    handleRingDirChange(lastActiveRingDirRef.current || 'cw');
                  } else {
                    lastActiveRingDirRef.current = ringDir === 'ccw' ? 'ccw' : 'cw';
                    handleRingDirChange('paused');
                  }
                }}
                aria-label={
                  ringDir === 'paused'
                    ? 'Resume logo ring rotation'
                    : 'Pause logo ring rotation and center logos'
                }
                aria-pressed={ringDir === 'paused'}
                title={ringDir === 'paused' ? 'Resume rotation' : 'Pause rotation (center at 0°)'}
                className={`w-6 h-5 rounded-full border inline-flex items-center justify-center transition-all cursor-pointer ${
                  ringDir === 'paused'
                    ? 'bg-[#60A9FF]/30 border-[#60A9FF]/85 text-white shadow-[0_0_10px_rgba(96,169,255,0.45)]'
                    : 'bg-white/[0.06] border-white/15 text-slate-400 hover:text-white hover:border-white/30'
                }`}
              >
                {ringDir === 'paused' ? (
                  <Play className="w-2.5 h-2.5" />
                ) : (
                  <Pause className="w-2.5 h-2.5" />
                )}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleRingDirChange('cw');
                }}
                aria-label="Rotate logo ring clockwise"
                aria-pressed={ringDir === 'cw'}
                title="Clockwise rotation"
                className={`w-6 h-5 rounded-full border inline-flex items-center justify-center transition-all cursor-pointer ${
                  ringDir === 'cw'
                    ? 'bg-[#60A9FF]/30 border-[#60A9FF]/85 text-white shadow-[0_0_10px_rgba(96,169,255,0.45)]'
                    : 'bg-white/[0.06] border-white/15 text-slate-400 hover:text-white hover:border-white/30'
                }`}
              >
                <RotateCw className="w-3 h-3" />
              </button>
            </div>

            {(() => {
              const curIdx = Math.max(0, HUB_BACKGROUND_MODES.indexOf(bgMode));
              const len = HUB_BACKGROUND_MODES.length;
              const prevModeId = HUB_BACKGROUND_MODES[(curIdx - 1 + len) % len];
              const nextModeId = HUB_BACKGROUND_MODES[(curIdx + 1) % len];
              const meta = HUB_BG_DESIGN_META[bgMode] || HUB_BG_DESIGN_META.vortex;
              const prevMeta = HUB_BG_DESIGN_META[prevModeId] || HUB_BG_DESIGN_META.vortex;
              const nextMeta = HUB_BG_DESIGN_META[nextModeId] || HUB_BG_DESIGN_META.vortex;
              const isVoid = bgMode === 'void';

              return (
                <div
                  role="group"
                  aria-label="Background Design Controls"
                  style={{
                    borderColor: isVoid ? 'rgba(255,255,255,0.2)' : `${meta.accent}8C`,
                    boxShadow: isVoid
                      ? '0 8px 24px rgba(0,0,0,0.65)'
                      : `0 8px 24px rgba(0,0,0,0.65), 0 0 16px ${meta.glow}`,
                  }}
                  className={`inline-flex items-center gap-1 px-1.5 py-1 rounded-full border backdrop-blur-xl transition-all duration-300 ${
                    isVoid
                      ? 'bg-[#070d1b]/85'
                      : 'bg-[#070d1b]/90'
                  } ${meta.textClass}`}
                >
                  <button
                    type="button"
                    onClick={(e) => handleCycleBgMode(e, -1)}
                    aria-label={`Previous background: ${prevMeta.label}`}
                    title={`Previous background: ${prevMeta.label}`}
                    className="w-5 h-5 rounded-full border bg-white/[0.06] border-white/15 text-slate-300 hover:text-white hover:border-white/35 inline-flex items-center justify-center transition-all cursor-pointer shrink-0"
                  >
                    <ChevronLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleCycleBgMode(e, 1)}
                    aria-label={`Background design: ${meta.label} (${curIdx + 1} of ${len}). Click for ${nextMeta.label}.`}
                    title={`${meta.label} (${curIdx + 1}/${len}) — ${meta.desc}. Click for ${nextMeta.label}.`}
                    className={`group relative inline-flex items-center gap-1.5 px-1 cursor-pointer bg-transparent border-0 text-inherit ${
                      isVoid ? 'hover:text-slate-200' : ''
                    }`}
                  >
                  <span className="relative w-5 h-5 flex items-center justify-center shrink-0">
                    {vortexPulseKey > 0 && (
                      <span
                        key={vortexPulseKey}
                        aria-hidden="true"
                        style={{
                          animation: 'vortexIrisPulse 460ms ease-out forwards',
                          borderColor: meta.accent,
                        }}
                        className="absolute inset-0 rounded-full border pointer-events-none"
                      />
                    )}
                    <svg viewBox="0 0 24 24" className="w-5 h-5 overflow-visible" aria-hidden="true">
                      <g
                        style={{
                          transformOrigin: '12px 12px',
                          animation: isVoid ? 'none' : 'vortexSpinCw 6s linear infinite',
                        }}
                      >
                        <circle
                          cx="12"
                          cy="12"
                          r="9.5"
                          fill="none"
                          stroke={meta.accent}
                          strokeWidth="1.6"
                          strokeDasharray={
                            bgMode === 'warp'
                              ? '2 4'
                              : bgMode === 'prism'
                                ? '5 2.5'
                                : '10 5 4 5'
                          }
                          strokeLinecap="round"
                        />
                      </g>
                      {bgMode === 'vortex' && (
                        <>
                          <g style={{ transformOrigin: '12px 12px', animation: 'vortexSpinCcw 3.6s linear infinite' }}>
                            <circle
                              cx="12"
                              cy="12"
                              r="5.6"
                              fill="none"
                              stroke={meta.secondary}
                              strokeWidth="1.4"
                              strokeDasharray="6 4"
                              strokeLinecap="round"
                            />
                          </g>
                          <circle cx="12" cy="12" r="2.2" fill={meta.accent} />
                        </>
                      )}
                      {bgMode === 'nebula' && (
                        <>
                          <g style={{ transformOrigin: '12px 12px', animation: 'vortexSpinCcw 4.5s linear infinite' }}>
                            <ellipse
                              cx="12"
                              cy="12"
                              rx="6.2"
                              ry="3.2"
                              fill="none"
                              stroke={meta.secondary}
                              strokeWidth="1.2"
                              transform="rotate(-25 12 12)"
                            />
                          </g>
                          <path
                            d="M12 7.2 L13.1 10.9 L16.8 12 L13.1 13.1 L12 16.8 L10.9 13.1 L7.2 12 L10.9 10.9 Z"
                            fill={meta.accent}
                          />
                        </>
                      )}
                      {bgMode === 'prism' && (
                        <>
                          <g style={{ transformOrigin: '12px 12px', animation: 'vortexSpinCcw 5s linear infinite' }}>
                            <polygon
                              points="12,6 17.2,9 17.2,15 12,18 6.8,15 6.8,9"
                              fill="none"
                              stroke={meta.accent}
                              strokeWidth="1.35"
                              strokeLinejoin="round"
                            />
                          </g>
                          <circle cx="12" cy="12" r="2" fill={meta.secondary} />
                        </>
                      )}
                      {bgMode === 'warp' && (
                        <>
                          <g style={{ transformOrigin: '12px 12px', animation: 'vortexSpinCw 2.8s linear infinite' }}>
                            <path
                              d="M12 5.2 L12 8.2 M12 15.8 L12 18.8 M5.2 12 L8.2 12 M15.8 12 L18.8 12 M7.2 7.2 L9.3 9.3 M14.7 14.7 L16.8 16.8 M16.8 7.2 L14.7 9.3 M9.3 14.7 L7.2 16.8"
                              stroke={meta.secondary}
                              strokeWidth="1.35"
                              strokeLinecap="round"
                            />
                          </g>
                          <circle cx="12" cy="12" r="2.2" fill={meta.accent} />
                        </>
                      )}
                      {bgMode === 'plasma' && (
                        <>
                          <g style={{ transformOrigin: '12px 12px', animation: 'vortexSpinCcw 3.2s linear infinite' }}>
                            <path
                              d="M7 12 A5 5 0 0 1 17 12"
                              fill="none"
                              stroke={meta.accent}
                              strokeWidth="1.5"
                              strokeLinecap="round"
                            />
                            <path
                              d="M17 12 A5 5 0 0 1 7 12"
                              fill="none"
                              stroke={meta.secondary}
                              strokeWidth="1.5"
                              strokeDasharray="3 3"
                              strokeLinecap="round"
                            />
                          </g>
                          <circle cx="12" cy="12" r="2.6" fill={meta.secondary} />
                          <circle cx="12" cy="12" r="1.2" fill="#FFF7ED" />
                        </>
                      )}
                      {isVoid && (
                        <>
                          <circle
                            cx="12"
                            cy="12"
                            r="5.6"
                            fill="none"
                            stroke={meta.secondary}
                            strokeWidth="1.3"
                            strokeDasharray="6 4"
                            strokeLinecap="round"
                          />
                          <circle
                            cx="12"
                            cy="12"
                            r="2.1"
                            fill="none"
                            stroke={meta.accent}
                            strokeWidth="1.2"
                          />
                        </>
                      )}
                    </svg>
                  </span>
                  <span className="hidden sm:inline-block w-[48px] text-center text-[10px] font-bold tracking-wider uppercase whitespace-nowrap">
                    {meta.label}
                  </span>
                  <span
                    className="hidden sm:inline-flex items-center gap-0.5 pl-0.5"
                    aria-hidden="true"
                  >
                    {HUB_BACKGROUND_MODES.map((mId) => {
                      const active = mId === bgMode;
                      const mAccent = HUB_BG_DESIGN_META[mId]?.accent || '#64748B';
                      return (
                        <span
                          key={mId}
                          className={`h-1 rounded-full transition-all duration-300 ${
                            active ? 'w-2.5' : 'w-1 bg-white/20'
                          }`}
                          style={
                            active
                              ? {
                                  backgroundColor: mAccent,
                                  boxShadow: isVoid ? 'none' : `0 0 6px ${mAccent}`,
                                }
                              : undefined
                          }
                        />
                      );
                    })}
                  </span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleCycleBgMode(e, 1)}
                    aria-label={`Next background: ${nextMeta.label}`}
                    title={`Next background: ${nextMeta.label}`}
                    className="w-5 h-5 rounded-full border bg-white/[0.06] border-white/15 text-slate-300 hover:text-white hover:border-white/35 inline-flex items-center justify-center transition-all cursor-pointer shrink-0"
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                  <span className="w-px h-3.5 bg-white/15 mx-0.5 shrink-0" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={handleToggleBgAuto}
                    aria-pressed={bgAutoScroll}
                    aria-label={
                      bgAutoScroll
                        ? `Pause background auto-scroll (${bgAutoSeconds}s interval)`
                        : `Start background auto-scroll (${bgAutoSeconds}s interval)`
                    }
                    title={
                      bgAutoScroll
                        ? `Pause auto-scroll (${bgAutoRemaining}s left)`
                        : `Auto-scroll backgrounds (${bgAutoSeconds}s each)`
                    }
                    style={
                      bgAutoScroll
                        ? {
                            borderColor: isVoid ? '#00E5FF' : `${meta.accent}AA`,
                            backgroundColor: isVoid ? 'rgba(0,229,255,0.2)' : `${meta.accent}28`,
                            color: '#ffffff',
                          }
                        : undefined
                    }
                    className={`w-5 h-5 rounded-full border inline-flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                      bgAutoScroll
                        ? 'shadow-[0_0_10px_rgba(0,229,255,0.35)]'
                        : 'bg-white/[0.06] border-white/15 text-slate-300 hover:text-white hover:border-white/35'
                    }`}
                  >
                    {bgAutoScroll ? (
                      <Pause className="w-2.5 h-2.5" />
                    ) : (
                      <Play className="w-2.5 h-2.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setPickerOpen(false);
                      setBgTimerOpen((prev) => !prev);
                    }}
                    aria-expanded={bgTimerOpen}
                    aria-label="Configure background auto-scroll timer"
                    title="Auto-scroll timer settings"
                    style={
                      bgTimerOpen || bgAutoScroll
                        ? {
                            borderColor: isVoid ? 'rgba(0,229,255,0.6)' : `${meta.accent}80`,
                            backgroundColor: bgTimerOpen ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.06)',
                          }
                        : undefined
                    }
                    className={`inline-flex items-center justify-center gap-1 h-5 px-1.5 rounded-full border text-[9px] font-mono font-bold tabular-nums w-[44px] shrink-0 transition-all cursor-pointer ${
                      bgTimerOpen || bgAutoScroll
                        ? 'text-white'
                        : 'bg-white/[0.06] border-white/15 text-slate-300 hover:text-white hover:border-white/35'
                    }`}
                  >
                    <Timer className="w-2.5 h-2.5 shrink-0" />
                    <span>{bgAutoScroll ? bgAutoRemaining : bgAutoSeconds}s</span>
                  </button>
                </div>
              );
            })()}
          </>
        )}
      </div>
    </>,
    document.body
  );
}
