import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { Palette, X, RotateCcw, Pause, Play, RotateCw, Lock, Check } from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { usePassport } from '../../context/PassportContext';
import {
  DEFAULT_PAGE_TINT,
  PAGE_TINT_EVENT,
  PAGE_TINT_SWATCHES,
  RAINBOW_SWATCH_BG,
  USER_PREFS_EVENT,
  loadAccountPageTint,
  loadSessionPageTint,
  loadUserPreferences,
  resolveAccountTintKey,
  sanitizePageTintPrefs,
  saveAccountPageTint,
  saveSessionPageTint,
  saveUserPreferences,
} from '../../services/userPreferences';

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
 * Loads /fonts/Roboto.woff once into document.fonts so canvas text cutouts match Troika Text.
 */
function ensureTaglineFontLoaded() {
  if (typeof window === 'undefined' || typeof FontFace === 'undefined') return;
  if (taglineFontState !== 'idle') return;
  taglineFontState = 'loading';
  try {
    const face = new FontFace('SentaientTaglineRoboto', 'url(/fonts/Roboto.woff)', {
      weight: '700',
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
function punchHeaderLogoCutout(ctx, headerRect, onReady) {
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

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(sil, drawX - 1, drawY - 1, drawW + 2, drawH + 2);
}

/**
 * Draws a rounded-pill destination-out hole matching a button bounds (e.g., Ask Maya launcher).
 */
function punchRoundedPillCutout(ctx, rect) {
  if (!rect || rect.width <= 0 || rect.height <= 0) return;
  const x = rect.left - 1;
  const y = rect.top - 1;
  const w = rect.width + 2;
  const h = rect.height + 2;
  const r = Math.min(h / 2, w / 2);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000';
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
  if (accountKey) {
    if (currentUser?.preferences?.pageTint) {
      return sanitizePageTintPrefs(currentUser.preferences.pageTint);
    }
    const storedAccount = loadAccountPageTint(accountKey);
    if (storedAccount) return storedAccount;
    const generalPref = loadUserPreferences().pageTint;
    if (generalPref?.enabled) return sanitizePageTintPrefs(generalPref);
    return { ...DEFAULT_PAGE_TINT };
  }
  return loadSessionPageTint();
}

const EMPTY_SHARED_TINT_STATE = {
  active: false,
  logoTransforms: {},
  coreCutouts: {},
  worldLogoMasks: { count: 0, items: [] },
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
    };
  }
  return window.__sentaientTintState;
}

function normalizeRingDir(val) {
  return val === 'ccw' || val === 'paused' ? val : 'cw';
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
  const [ringDir, setRingDir] = useState(() => normalizeRingDir(loadUserPreferences().ringRotationDirection));
  const lastActiveRingDirRef = useRef(ringDir === 'ccw' ? 'ccw' : 'cw');
  const [ringMask, setRingMask] = useState(() =>
    typeof window !== 'undefined' ? window.__sentaientRingMask || null : null
  );
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight || 900 : 900,
  }));
  const [avoidCanvasMixBlend] = useState(() => shouldAvoidCanvasMixBlend());
  const [pickerOpen, setPickerOpen] = useState(false);
  const containerRef = useRef(null);
  const pickerRef = useRef(null);
  const tintCanvasRef = useRef(null);
  const logoTransformsRef = useRef({});
  const coreCutoutsRef = useRef({});
  const headerRectRef = useRef(null);
  const askMayaRectRef = useRef(null);
  const worldCardLogoRectRef = useRef(null);
  const redrawTintRef = useRef(null);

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
    if (typeof window !== 'undefined' && window.__sentaientRingMask) {
      setRingMask(window.__sentaientRingMask);
    }
    window.addEventListener('sentaient:ring-mask-change', onRingMaskChange);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('sentaient:ring-mask-change', onRingMaskChange);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(() => {
    setTint(readEffectivePageTint(currentUser, accountKey));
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
      if (!isLoggedIn) return;
      if (ev?.detail?.pageTint) {
        setTint(sanitizePageTintPrefs(ev.detail.pageTint));
      }
    };
    const onStorage = () => {
      setTint(readEffectivePageTint(currentUser, accountKey));
      const nextDir = normalizeRingDir(loadUserPreferences().ringRotationDirection);
      if (nextDir === 'cw' || nextDir === 'ccw') {
        lastActiveRingDirRef.current = nextDir;
      }
      setRingDir(nextDir);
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
    if (!pickerOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    const onPointerDown = (e) => {
      const inBar = containerRef.current && containerRef.current.contains(e.target);
      const inPicker = pickerRef.current && pickerRef.current.contains(e.target);
      if (!inBar && !inPicker) {
        setPickerOpen(false);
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
  }, [pickerOpen]);

  const path = (location?.pathname || '/').toLowerCase();
  const isHomeHub = path === '/';
  const ringLogos = Array.isArray(ringMask?.logos) ? ringMask.logos : [];
  const isTintActive = Boolean(
    typeof document !== 'undefined' &&
      !path.startsWith('/embed') &&
      tint.enabled &&
      tint.intensity > 0
  );
  const usePerLogoCanvasMask = Boolean(
    isTintActive && isHomeHub && ringMask?.visible && ringLogos.length > 0
  );

  useEffect(() => {
    if (!isTintActive || typeof document === 'undefined') {
      headerRectRef.current = null;
      askMayaRectRef.current = null;
      worldCardLogoRectRef.current = null;
      return undefined;
    }

    let imgEl = null;
    let worldImgEl = null;
    let obsRaf = 0;

    const syncExemptElements = () => {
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

      const mayaTarget = document.querySelector('[data-tint-exempt="ask-maya"]');
      if (mayaTarget) {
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

      redrawTintRef.current?.();
    };

    const scheduleSync = () => {
      if (obsRaf) return;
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
      return undefined;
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

      const w = viewport.w || 1280;
      const h = viewport.h || 900;
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const hue = (((typeof now === 'number' ? now : performance.now()) * 0.025) % 360);
      const resolveFill = (alpha) =>
        tint.rainbow
          ? `hsla(${hue.toFixed(1)}, 95%, 60%, ${alpha})`
          : hexToRgba(tint.color, alpha);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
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

      const liveRingMask = window.__sentaientRingMask || ringMask;
      const liveLogos = Array.isArray(liveRingMask?.logos) ? liveRingMask.logos : ringLogos;
      const liveShowRing = Boolean(isHomeHub && liveRingMask?.visible && liveLogos.length > 0);

      if (liveShowRing) {
        const transforms = sharedState.logoTransforms;
        for (let i = 0; i < liveLogos.length; i += 1) {
          const item = liveLogos[i];
          const tr = transforms[item.name];
          const sil = getLogoSilhouette(item.logoUrl, { onReady: drawOnce });
          if (tr?.visible && isUsableSilhouette(sil)) {
            ctx.setTransform(tr.a, tr.b, tr.c, tr.d, tr.cx, tr.cy);
            ctx.drawImage(sil, -0.5, -0.5, 1, 1);
          }
        }

        const cutouts = sharedState.coreCutouts;
        const torus = cutouts.torus;
        if (torus?.visible && torus.rx > 4 && torus.ry > 4) {
          ctx.setTransform(torus.rx, 0, 0, torus.ry, torus.cx, torus.cy);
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
          ctx.setTransform(emblem.a, emblem.b, emblem.c, emblem.d, emblem.cx, emblem.cy);
          ctx.drawImage(emblemSil, -0.5, -0.5, 1, 1);
        }

        const tag = cutouts.tagline;
        if (tag?.visible && tag.width > 10 && tag.height > 4) {
          const fontFamily =
            taglineFontState === 'loaded'
              ? "'SentaientTaglineRoboto', Roboto, sans-serif"
              : 'Roboto, sans-serif';
          const fontSize = Math.max(8, tag.height * 0.92);
          ctx.setTransform(1, 0, 0, 1, tag.cx, tag.cy);
          ctx.font = `700 ${fontSize.toFixed(2)}px ${fontFamily}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const measuredW = ctx.measureText('Autonomous AI App Ecosystem').width || tag.width;
          const scaleX = Math.max(0.5, Math.min(2.0, tag.width / measuredW));
          ctx.scale(scaleX, 1);
          ctx.strokeStyle = '#000';
          ctx.lineWidth = Math.max(2.5, fontSize * 0.16);
          ctx.lineJoin = 'round';
          ctx.strokeText('Autonomous AI App Ecosystem', 0, 0);
          ctx.fillStyle = '#000';
          ctx.fillText('Autonomous AI App Ecosystem', 0, 0);
        }
      } else if (isHomeHub) {
        const wMasks = sharedState.worldLogoMasks;
        for (let i = 0; i < wMasks.count; i += 1) {
          const item = wMasks.items[i];
          if (!item || !item.logoUrl) continue;
          const sil = getLogoSilhouette(item.logoUrl, { bold: item.bold, onReady: drawOnce });
          if (isUsableSilhouette(sil)) {
            ctx.setTransform(item.a, item.b, item.c, item.d, item.cx, item.cy);
            ctx.drawImage(sil, -0.5, -0.5, 1, 1);
          }
        }
      }

      punchHeaderLogoCutout(ctx, headerRectRef.current, drawOnce);
      punchHeaderLogoCutout(ctx, worldCardLogoRectRef.current, drawOnce);
      punchRoundedPillCutout(ctx, askMayaRectRef.current);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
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

    const drawFrame = (now) => {
      rafId = window.requestAnimationFrame(drawFrame);
      if (document.hidden || now - lastDraw < 32) return;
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
    const next = sanitizePageTintPrefs({ ...tint, ...patch });
    setTint(next);
    if (isLoggedIn) {
      saveAccountPageTint(accountKey, next);
      if (currentUser?.uid && db) {
        setDoc(doc(db, 'users', currentUser.uid), { preferences: { pageTint: next } }, { merge: true }).catch(() => {});
      }
    } else {
      saveSessionPageTint(next);
    }
  };

  const handleRingDirChange = (nextDir) => {
    if (nextDir === 'cw' || nextDir === 'ccw') {
      lastActiveRingDirRef.current = nextDir;
    }
    setRingDir(nextDir);
    saveUserPreferences({ ringRotationDirection: nextDir });
  };

  const renderOverlay = () => {
    if (!tint.enabled || tint.intensity <= 0) return null;

    const blendStyle = avoidCanvasMixBlend
      ? undefined
      : tint.mode === 'color'
        ? { mixBlendMode: 'color' }
        : tint.mode === 'soft-light'
          ? { mixBlendMode: 'soft-light' }
          : undefined;

    return (
      <canvas
        ref={tintCanvasRef}
        aria-hidden="true"
        data-testid="global-page-tint-overlay"
        width={viewport.w}
        height={viewport.h}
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
          className="fixed bottom-[98px] left-2.5 md:bottom-[62px] md:left-5 z-[9995] w-[min(18rem,calc(100vw-20px))] max-h-[calc(100dvh-120px)] overflow-y-auto rounded-2xl bg-[#070d1b]/95 backdrop-blur-xl border border-white/15 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.88),0_0_32px_rgba(96,169,255,0.2)] p-3.5 text-white space-y-3"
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
                  Page Color Tint
                </span>
              </div>
              <div className="flex items-center gap-2">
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
          </div>
        )}

      <div
        ref={containerRef}
        className="fixed bottom-[58px] left-2.5 md:bottom-5 md:left-5 z-[9985] flex items-center gap-2"
      >
        {/* Floating Universal Page Tint Button */}
        <button
          type="button"
          onClick={() => setPickerOpen((prev) => !prev)}
          aria-expanded={pickerOpen}
          aria-label="Open Page Color Tint Picker"
          title="Page Color Tint"
          className="group inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#070d1b]/85 hover:bg-[#0d172e]/95 border border-white/20 hover:border-[#60A9FF]/70 text-slate-200 hover:text-white text-[11px] font-semibold backdrop-blur-xl shadow-[0_8px_24px_rgba(0,0,0,0.65)] transition-all cursor-pointer"
        >
          <Palette className="w-3.5 h-3.5 text-[#60A9FF] group-hover:scale-110 transition-transform" />
          <span className="hidden sm:inline">Tint</span>
          {tint.enabled && (
            <span
              className="w-2.5 h-2.5 rounded-full border border-white/60 shadow-[0_0_8px_currentColor]"
              style={{
                background: tint.rainbow ? RAINBOW_SWATCH_BG : tint.color,
                color: tint.rainbow ? '#A855F7' : tint.color,
              }}
            />
          )}
        </button>

        {/* Ring of Logos Rotation Direction Controls next to Tint on Homepage Hub */}
        {isHomeHub && ringMask?.visible !== false && (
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
        )}
      </div>
    </>,
    document.body
  );
}
