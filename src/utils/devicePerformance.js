/**
 * Unified Safe Performance Mode detection for:
 *  - All mobile phones & tablets (iOS, iPadOS desktop-mode Safari, Android, coarse-pointer / touch tablets)
 *  - Low-RAM / low-core desktops & laptops (<= 8 GB RAM or <= 4 CPU cores across Chrome, Safari, Firefox, Edge)
 */

const MOBILE_TABLET_UA_RE =
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet|Silk|Kindle|PlayBook|KFAPWI|SM-T/i;

const SAFE_MODE_STORAGE_KEY = 'sentaient_safe_mode';

function resolveEnv(env) {
  if (env && typeof env === 'object') {
    return env;
  }
  return {
    win: typeof window !== 'undefined' ? window : null,
    nav: typeof navigator !== 'undefined' ? navigator : null,
    scr: typeof screen !== 'undefined' ? screen : null,
    doc: typeof document !== 'undefined' ? document : null,
  };
}

function parseBooleanFlag(value) {
  if (value === null || value === undefined) return null;
  const normalized = String(value).trim().toLowerCase();
  if (normalized === '1' || normalized === 'true' || normalized === 'on' || normalized === 'yes') {
    return true;
  }
  if (normalized === '0' || normalized === 'false' || normalized === 'off' || normalized === 'no') {
    return false;
  }
  return null;
}

/**
 * Returns true for phones and tablets across iOS, iPadOS (including desktop-mode Safari), Android, and touch devices.
 */
export function isMobileOrTabletBrowser(env) {
  const { win, nav, scr } = resolveEnv(env);
  if (!nav && !win) return false;

  if (nav?.userAgentData?.mobile === true) {
    return true;
  }

  const ua = String(nav?.userAgent || '');
  if (ua && MOBILE_TABLET_UA_RE.test(ua)) {
    return true;
  }

  const touchPoints = Number(nav?.maxTouchPoints) || 0;
  // iPadOS Safari defaults to reporting platform='MacIntel' with maxTouchPoints > 1
  if (nav?.platform === 'MacIntel' && touchPoints > 1) {
    return true;
  }

  if (typeof win?.matchMedia === 'function') {
    try {
      if (win.matchMedia('(pointer: coarse)')?.matches || win.matchMedia('(hover: none)')?.matches) {
        return true;
      }
    } catch {
      // ignore invalid matchMedia implementations
    }
  }

  const screenObj = scr || win?.screen;
  const sw = Number(screenObj?.width);
  const sh = Number(screenObj?.height);
  const minScreenDim =
    Number.isFinite(sw) && sw > 0 && Number.isFinite(sh) && sh > 0
      ? Math.min(sw, sh)
      : NaN;

  if (touchPoints > 0 && Number.isFinite(minScreenDim) && minScreenDim > 0 && minScreenDim <= 1024) {
    return true;
  }

  return false;
}

/**
 * Returns true on <= 8 GB RAM or <= 4 CPU core hardware (works in both Chromium and Safari).
 */
export function isLowSpecHardware(env) {
  const { nav } = resolveEnv(env);
  if (!nav) return false;

  const deviceMem = Number(nav.deviceMemory);
  if (Number.isFinite(deviceMem) && deviceMem > 0 && deviceMem <= 8) {
    return true;
  }

  const cores = Number(nav.hardwareConcurrency);
  if (Number.isFinite(cores) && cores > 0 && cores <= 4) {
    return true;
  }

  return false;
}

/**
 * Determines whether Safe Performance Mode should be active.
 * Checks explicit URL (?safemode=1|0) and localStorage overrides before auto-detection.
 */
export function detectSafePerformanceMode(env) {
  const { win } = resolveEnv(env);

  try {
    const search = win?.location?.search;
    if (typeof search === 'string' && search.length > 0) {
      const params = new URLSearchParams(search);
      const override = parseBooleanFlag(params.get('safemode'));
      if (override !== null) {
        return override;
      }
    }
  } catch {
    // ignore malformed URLs
  }

  try {
    const storage = win?.localStorage;
    if (storage && typeof storage.getItem === 'function') {
      const stored = parseBooleanFlag(storage.getItem(SAFE_MODE_STORAGE_KEY));
      if (stored !== null) {
        return stored;
      }
    }
  } catch {
    // ignore blocked storage
  }

  return isMobileOrTabletBrowser(env) || isLowSpecHardware(env);
}

let cachedSafeMode = null;

/**
 * Memoized runtime getter for Safe Performance Mode.
 */
export function isSafePerformanceMode() {
  if (typeof window === 'undefined' && typeof navigator === 'undefined') {
    return false;
  }
  if (cachedSafeMode === null) {
    cachedSafeMode = detectSafePerformanceMode();
  }
  return cachedSafeMode;
}

/**
 * Returns true only on ultra-low-memory devices (<= 3 GB RAM) where Bloom should be fully bypassed.
 */
export function isUltraLowMemoryDevice(env) {
  const { nav } = resolveEnv(env);
  if (!nav) return false;
  const deviceMem = Number(nav.deviceMemory);
  return Number.isFinite(deviceMem) && deviceMem > 0 && deviceMem <= 3;
}

/**
 * Returns the active manual override ('safe' | 'hd' | 'auto') from URL query or localStorage.
 */
export function getSafeModeOverride(env) {
  const { win } = resolveEnv(env);
  try {
    const search = win?.location?.search;
    if (typeof search === 'string' && search.length > 0) {
      const params = new URLSearchParams(search);
      const override = parseBooleanFlag(params.get('safemode'));
      if (override === true) return 'safe';
      if (override === false) return 'hd';
    }
  } catch {
    // ignore malformed URLs
  }
  try {
    const storage = win?.localStorage;
    if (storage && typeof storage.getItem === 'function') {
      const stored = parseBooleanFlag(storage.getItem(SAFE_MODE_STORAGE_KEY));
      if (stored === true) return 'safe';
      if (stored === false) return 'hd';
    }
  } catch {
    // ignore blocked storage
  }
  return 'auto';
}

/**
 * Persists a manual Safe Mode / HD / Auto override, refreshes <html> class, and broadcasts live change event.
 */
export function setSafePerformanceModeOverride(mode) {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      if (mode === 'safe') {
        window.localStorage.setItem(SAFE_MODE_STORAGE_KEY, '1');
      } else if (mode === 'hd') {
        window.localStorage.setItem(SAFE_MODE_STORAGE_KEY, '0');
      } else {
        window.localStorage.removeItem(SAFE_MODE_STORAGE_KEY);
      }
    } catch {
      // ignore blocked storage
    }
  }
  cachedSafeMode = null;
  const enabled = applySafeModeDocumentClass();
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent('sentaient:safe-mode-change', { detail: { enabled, mode } }));
    } catch {
      // ignore event restrictions
    }
  }
  return enabled;
}

/**
 * Applies `sentaient-safe-mode` class and `data-safe-mode` attribute on <html>.
 */
export function applySafeModeDocumentClass(env) {
  const { doc } = resolveEnv(env);
  const enabled = env ? detectSafePerformanceMode(env) : isSafePerformanceMode();
  const root = doc?.documentElement;
  if (root) {
    if (root.classList) {
      root.classList.toggle('sentaient-safe-mode', enabled);
    }
    if (root.dataset) {
      root.dataset.safeMode = enabled ? 'true' : 'false';
    }
  }
  return enabled;
}
