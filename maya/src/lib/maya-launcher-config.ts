/**
 * Canonical Ask Maya Launcher Placement & Minimize-to-Lotus Config Engine (TS)
 * Kept 1:1 with src/services/mayaLauncherConfig.js.
 */

export const MAYA_LAUNCHER_CONFIG_EVENT = 'sentaient-maya-launcher-change';
export const MAYA_LAUNCHER_MINIMIZED_STORAGE_PREFIX = 'sentaient_maya_launcher_minimized_v1:';
export const MAYA_APP_LAUNCHER_OVERRIDES_KEY = 'sentaient_maya_app_launcher_overrides_v1';

export type LauncherPosition =
  | 'bottom-right'
  | 'bottom-left'
  | 'top-right'
  | 'top-left'
  | 'middle-right'
  | 'middle-left'
  | 'bottom-center'
  | 'top-center';

export type LauncherMobilePosition = 'inherit' | LauncherPosition;
export type LauncherSize = 'sm' | 'md' | 'lg';
export type LauncherDefaultState = 'expanded' | 'minimized';
export type LauncherDockEdge = 'auto' | 'left' | 'right';

export interface LauncherPositionMeta {
  id: LauncherPosition;
  label: string;
  shortLabel: string;
  horizontal: 'left' | 'center' | 'right';
  vertical: 'top' | 'middle' | 'bottom';
  defaultDockEdge: 'left' | 'right';
}

export interface MayaLauncherConfig {
  position: LauncherPosition;
  offsetX: number;
  offsetY: number;
  mobilePosition: LauncherMobilePosition;
  mobileOffsetX: number;
  mobileOffsetY: number;
  size: LauncherSize;
  zIndex: number;
  allowMinimize: boolean;
  defaultState: LauncherDefaultState;
  minimizedEdge: LauncherDockEdge;
  draggable: boolean;
  autoMinimizeSeconds: number;
  hideOnMobile: boolean;
  hideOnRoutes: string[];
  anchorSelector: string;
  label: string;
  subtitle: string;
  showSubtitle: boolean;
  persistUserState: boolean;
}

export const LAUNCHER_POSITIONS: LauncherPositionMeta[] = [
  { id: 'bottom-right', label: 'Bottom Right', shortLabel: 'BR', horizontal: 'right', vertical: 'bottom', defaultDockEdge: 'right' },
  { id: 'bottom-left', label: 'Bottom Left', shortLabel: 'BL', horizontal: 'left', vertical: 'bottom', defaultDockEdge: 'left' },
  { id: 'top-right', label: 'Top Right', shortLabel: 'TR', horizontal: 'right', vertical: 'top', defaultDockEdge: 'right' },
  { id: 'top-left', label: 'Top Left', shortLabel: 'TL', horizontal: 'left', vertical: 'top', defaultDockEdge: 'left' },
  { id: 'middle-right', label: 'Middle Right', shortLabel: 'MR', horizontal: 'right', vertical: 'middle', defaultDockEdge: 'right' },
  { id: 'middle-left', label: 'Middle Left', shortLabel: 'ML', horizontal: 'left', vertical: 'middle', defaultDockEdge: 'left' },
  { id: 'bottom-center', label: 'Bottom Center', shortLabel: 'BC', horizontal: 'center', vertical: 'bottom', defaultDockEdge: 'right' },
  { id: 'top-center', label: 'Top Center', shortLabel: 'TC', horizontal: 'center', vertical: 'top', defaultDockEdge: 'right' },
];

const POSITION_MAP = new Map<string, LauncherPositionMeta>(LAUNCHER_POSITIONS.map((p) => [p.id, p]));

export const LEGACY_LAUNCHER_SUBTITLE_RE =
  /^(?:(?:sentAIent\s*)?[•·|\-–—]?\s*(?:4D(?:\s*[•·|\-–—]?\s*(?:AI|Voice|Chat))*|AI(?:\s*[•·|\-–—]?\s*(?:4D|Voice|Chat))+)|(?:4D|AI)\s*[•·|\-–—]?\s*Voice)$/i;

export function formatBrandAvatarsSubtitle(brandName: unknown, fallback = 'sentAIent Avatars'): string {
  let clean = sanitizeText(brandName, 40, '');
  clean = clean
    .replace(/^(?:maya\s*[•·-]\s*|ask\s+)/i, '')
    .trim();
  if (
    !clean ||
    /^(?:ai concierge|maya|my website|sentaient ecosystem hub|website)$/i.test(clean)
  ) {
    return fallback;
  }
  clean = clean.replace(/\s+avatars$/i, '').trim();
  if (!clean) return fallback;
  return `${clean} Avatars`.slice(0, 48);
}

export const DEFAULT_LAUNCHER_CONFIG: MayaLauncherConfig = {
  position: 'bottom-right',
  offsetX: 20,
  offsetY: 20,
  mobilePosition: 'inherit',
  mobileOffsetX: 12,
  mobileOffsetY: 14,
  size: 'md',
  zIndex: 95,
  allowMinimize: true,
  defaultState: 'expanded',
  minimizedEdge: 'auto',
  draggable: false,
  autoMinimizeSeconds: 0,
  hideOnMobile: false,
  hideOnRoutes: [],
  anchorSelector: '',
  label: 'Ask Maya',
  subtitle: 'sentAIent Avatars',
  showSubtitle: true,
  persistUserState: true,
};

export const SENTAIENT_APP_LAUNCHER_DEFAULTS: Record<string, MayaLauncherConfig> = {
  sentaient: { ...DEFAULT_LAUNCHER_CONFIG, subtitle: 'sentAIent Avatars' },
  sphinx: { ...DEFAULT_LAUNCHER_CONFIG, offsetY: 62, subtitle: 'Sphinx Avatars' },
  contango: { ...DEFAULT_LAUNCHER_CONFIG, subtitle: 'Contango Avatars' },
  liquid: { ...DEFAULT_LAUNCHER_CONFIG, subtitle: 'Liquid Avatars' },
  legal: { ...DEFAULT_LAUNCHER_CONFIG, subtitle: 'Legal Eagle Avatars' },
  autopilot: { ...DEFAULT_LAUNCHER_CONFIG, subtitle: 'Autopilot Avatars' },
  pyramid: { ...DEFAULT_LAUNCHER_CONFIG, subtitle: 'Pyramid Avatars' },
  matrix: { ...DEFAULT_LAUNCHER_CONFIG, subtitle: 'Matrix Avatars' },
  lightspeed: { ...DEFAULT_LAUNCHER_CONFIG, subtitle: 'LightSpeed Avatars' },
  fantasy: { ...DEFAULT_LAUNCHER_CONFIG, mobileOffsetY: 68, subtitle: 'FantasyQuant Avatars' },
  mindwave: { ...DEFAULT_LAUNCHER_CONFIG, subtitle: 'MindWave Avatars' },
  elevate: { ...DEFAULT_LAUNCHER_CONFIG, subtitle: 'Elevate Avatars' },
  icebreaker: { ...DEFAULT_LAUNCHER_CONFIG, subtitle: 'Icebreaker Avatars' },
  interstellar: { ...DEFAULT_LAUNCHER_CONFIG, defaultState: 'minimized', subtitle: 'Interstellar Avatars' },
  maya: { ...DEFAULT_LAUNCHER_CONFIG, subtitle: 'sentAIent Avatars' },
};

function sanitizeText(val: unknown, maxLen: number, fallback: string): string {
  const str = String(val === undefined || val === null ? '' : val)
    .replace(/[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g, '')
    .trim();
  if (!str) return fallback;
  return str.slice(0, maxLen);
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function isValidLauncherPosition(pos: unknown): pos is LauncherPosition {
  return typeof pos === 'string' && POSITION_MAP.has(pos);
}

export function getLauncherPositionMeta(pos: string): LauncherPositionMeta {
  return POSITION_MAP.get(pos) || POSITION_MAP.get('bottom-right')!;
}

export function sanitizeAnchorSelector(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().slice(0, 80);
  if (!cleaned) return '';
  if (!/^[a-zA-Z0-9#._\- >[\]=:]+$/.test(cleaned)) return '';
  if (/['"`<\\;{}()]/.test(cleaned)) return '';
  return cleaned;
}

export function sanitizeHideOnRoutes(raw: unknown): string[] {
  let list: unknown[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string') {
    list = raw.split(/[\n,]+/);
  } else {
    return [];
  }
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    const clean = sanitizeText(item, 120, '');
    if (!clean) continue;
    const normalized = clean.startsWith('/') || clean.startsWith('*') ? clean : `/${clean}`;
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    out.push(normalized);
    if (out.length >= 20) break;
  }
  return out;
}

export function normalizeLauncherConfig(
  raw?: Partial<MayaLauncherConfig> & { bottomOffset?: number } | null,
  fallback: MayaLauncherConfig = DEFAULT_LAUNCHER_CONFIG
): MayaLauncherConfig {
  const base: MayaLauncherConfig = {
    ...DEFAULT_LAUNCHER_CONFIG,
    ...(fallback && typeof fallback === 'object' ? fallback : {}),
  };
  const src = (raw && typeof raw === 'object' ? raw : {}) as Partial<MayaLauncherConfig> & {
    bottomOffset?: number;
  };

  const position: LauncherPosition = isValidLauncherPosition(src.position)
    ? src.position
    : isValidLauncherPosition(base.position)
    ? base.position
    : 'bottom-right';

  const mobilePosition: LauncherMobilePosition =
    src.mobilePosition === 'inherit' || isValidLauncherPosition(src.mobilePosition)
      ? src.mobilePosition
      : base.mobilePosition === 'inherit' || isValidLauncherPosition(base.mobilePosition)
      ? base.mobilePosition
      : 'inherit';

  const rawSize = String(src.size ?? base.size ?? 'md').toLowerCase();
  const size: LauncherSize = rawSize === 'sm' || rawSize === 'lg' ? rawSize : 'md';

  const rawState = String(src.defaultState ?? base.defaultState ?? 'expanded').toLowerCase();
  const defaultState: LauncherDefaultState = rawState === 'minimized' ? 'minimized' : 'expanded';

  const rawEdge = String(src.minimizedEdge ?? base.minimizedEdge ?? 'auto').toLowerCase();
  const minimizedEdge: LauncherDockEdge = rawEdge === 'left' || rawEdge === 'right' ? rawEdge : 'auto';

  const rawOffsetY = src.offsetY !== undefined ? src.offsetY : src.bottomOffset;
  const rawAutoMin = Number(
    src.autoMinimizeSeconds !== undefined ? src.autoMinimizeSeconds : base.autoMinimizeSeconds
  );
  const autoMinimizeSeconds =
    Number.isFinite(rawAutoMin) && rawAutoMin > 0
      ? Math.max(5, Math.min(120, Math.round(rawAutoMin)))
      : 0;

  return {
    position,
    offsetX: clampNum(src.offsetX !== undefined ? src.offsetX : base.offsetX, 0, 320, base.offsetX),
    offsetY: clampNum(rawOffsetY !== undefined ? rawOffsetY : base.offsetY, 0, 320, base.offsetY),
    mobilePosition,
    mobileOffsetX: clampNum(
      src.mobileOffsetX !== undefined ? src.mobileOffsetX : base.mobileOffsetX,
      0,
      160,
      base.mobileOffsetX
    ),
    mobileOffsetY: clampNum(
      src.mobileOffsetY !== undefined ? src.mobileOffsetY : base.mobileOffsetY,
      0,
      220,
      base.mobileOffsetY
    ),
    size,
    zIndex: clampNum(src.zIndex !== undefined ? src.zIndex : base.zIndex, 10, 2147483000, base.zIndex),
    allowMinimize: typeof src.allowMinimize === 'boolean' ? src.allowMinimize : Boolean(base.allowMinimize),
    defaultState,
    minimizedEdge,
    draggable: typeof src.draggable === 'boolean' ? src.draggable : Boolean(base.draggable),
    autoMinimizeSeconds,
    hideOnMobile: typeof src.hideOnMobile === 'boolean' ? src.hideOnMobile : Boolean(base.hideOnMobile),
    hideOnRoutes:
      src.hideOnRoutes !== undefined
        ? sanitizeHideOnRoutes(src.hideOnRoutes)
        : sanitizeHideOnRoutes(base.hideOnRoutes),
    anchorSelector:
      src.anchorSelector !== undefined
        ? sanitizeAnchorSelector(src.anchorSelector)
        : sanitizeAnchorSelector(base.anchorSelector),
    label: sanitizeText(src.label !== undefined ? src.label : base.label, 40, DEFAULT_LAUNCHER_CONFIG.label),
    subtitle: (() => {
      const fallbackSub = base.subtitle || DEFAULT_LAUNCHER_CONFIG.subtitle;
      const s = sanitizeText(
        src.subtitle !== undefined ? src.subtitle : fallbackSub,
        48,
        fallbackSub
      );
      return LEGACY_LAUNCHER_SUBTITLE_RE.test(s) ? fallbackSub : s;
    })(),
    showSubtitle: typeof src.showSubtitle === 'boolean' ? src.showSubtitle : Boolean(base.showSubtitle),
    persistUserState:
      typeof src.persistUserState === 'boolean' ? src.persistUserState : Boolean(base.persistUserState),
  };
}

export function getAppLauncherDefaults(appId?: string | null): MayaLauncherConfig {
  const key = String(appId || 'sentaient').trim().toLowerCase();
  return normalizeLauncherConfig(SENTAIENT_APP_LAUNCHER_DEFAULTS[key] || DEFAULT_LAUNCHER_CONFIG);
}

export function resolveActiveLauncherPosition(
  config?: Partial<MayaLauncherConfig> | null,
  isMobile = false
): LauncherPosition {
  const cfg = normalizeLauncherConfig(config);
  if (isMobile && cfg.mobilePosition && cfg.mobilePosition !== 'inherit' && isValidLauncherPosition(cfg.mobilePosition)) {
    return cfg.mobilePosition;
  }
  return cfg.position;
}

export function resolveMinimizedDockEdge(
  config?: Partial<MayaLauncherConfig> | null,
  isMobile = false
): 'left' | 'right' {
  const cfg = normalizeLauncherConfig(config);
  if (cfg.minimizedEdge === 'left' || cfg.minimizedEdge === 'right') {
    return cfg.minimizedEdge;
  }
  const activePos = resolveActiveLauncherPosition(cfg, isMobile);
  return getLauncherPositionMeta(activePos).defaultDockEdge;
}

export function computeLauncherPositionStyle(
  config?: Partial<MayaLauncherConfig> | null,
  opts: {
    isMinimized?: boolean;
    isMobile?: boolean;
    baseZIndex?: number;
    dragPos?: { edge?: 'left' | 'right'; topPx?: number } | null;
  } = {}
): Record<string, string | number> {
  const cfg = normalizeLauncherConfig(config);
  const isMobile = Boolean(opts.isMobile);
  const isMinimized = Boolean(opts.isMinimized);
  const baseZIndex = Number.isFinite(Number(opts.baseZIndex)) ? Number(opts.baseZIndex) : cfg.zIndex;
  const dragPos = opts.dragPos && typeof opts.dragPos === 'object' ? opts.dragPos : null;

  const activePos = resolveActiveLauncherPosition(cfg, isMobile);
  const meta = getLauncherPositionMeta(activePos);
  const offX = isMobile ? cfg.mobileOffsetX : cfg.offsetX;
  const offY = isMobile ? cfg.mobileOffsetY : cfg.offsetY;

  const style: Record<string, string | number> = {
    position: 'fixed',
    zIndex: Math.max(10, Math.min(2147483000, Math.round(baseZIndex))),
  };

  if (isMinimized) {
    const dockEdge =
      dragPos?.edge === 'left' || dragPos?.edge === 'right'
        ? dragPos.edge
        : resolveMinimizedDockEdge(cfg, isMobile);
    style[dockEdge] = '0px';
    if (dragPos && Number.isFinite(dragPos.topPx)) {
      style.top = `${Math.max(8, Math.round(dragPos.topPx!))}px`;
    } else if (meta.vertical === 'top') {
      style.top = `calc(${offY}px + env(safe-area-inset-top, 0px))`;
    } else if (meta.vertical === 'middle') {
      style.top = '50%';
      style.transform = 'translateY(-50%)';
    } else {
      style.bottom = `calc(${offY}px + env(safe-area-inset-bottom, 0px))`;
    }
    return style;
  }

  if (dragPos && Number.isFinite(dragPos.topPx)) {
    const edge = dragPos.edge === 'left' ? 'left' : 'right';
    style[edge] = `${offX}px`;
    style.top = `${Math.max(8, Math.round(dragPos.topPx!))}px`;
    return style;
  }

  if (meta.vertical === 'top') {
    style.top = `calc(${offY}px + env(safe-area-inset-top, 0px))`;
  } else if (meta.vertical === 'middle') {
    style.top = '50%';
  } else {
    style.bottom = `calc(${offY}px + env(safe-area-inset-bottom, 0px))`;
  }

  if (meta.horizontal === 'left') {
    style.left = `${offX}px`;
    if (meta.vertical === 'middle') {
      style.transform = 'translateY(-50%)';
    }
  } else if (meta.horizontal === 'center') {
    style.left = '50%';
    style.transform = meta.vertical === 'middle' ? 'translate(-50%, -50%)' : 'translateX(-50%)';
  } else {
    style.right = `${offX}px`;
    if (meta.vertical === 'middle') {
      style.transform = 'translateY(-50%)';
    }
  }

  return style;
}

export function shouldHideLauncherOnPath(pathname?: string, hideOnRoutes?: unknown): boolean {
  const routes = sanitizeHideOnRoutes(hideOnRoutes);
  if (routes.length === 0) return false;
  const cleanPath = String(pathname || '/').split('?')[0].split('#')[0].toLowerCase() || '/';
  for (const rawPattern of routes) {
    const pat = rawPattern.toLowerCase();
    if (pat === '*') return true;
    if (pat.includes('*')) {
      const escaped = pat.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
      if (new RegExp(`^${escaped}$`).test(cleanPath)) return true;
    } else if (cleanPath === pat || (pat !== '/' && cleanPath.startsWith(`${pat.replace(/\/+$/, '')}/`))) {
      return true;
    }
  }
  return false;
}

export function loadLauncherMinimizedState(
  scopeKey?: string,
  defaultState: LauncherDefaultState = 'expanded',
  persistUserState = true
): boolean {
  const fallback = defaultState === 'minimized';
  if (!persistUserState || typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(`${MAYA_LAUNCHER_MINIMIZED_STORAGE_PREFIX}${scopeKey || 'sentaient'}`);
    if (raw === '1' || raw === 'true') return true;
    if (raw === '0' || raw === 'false') return false;
    return fallback;
  } catch {
    return fallback;
  }
}

export function saveLauncherMinimizedState(scopeKey: string, minimized: boolean, persistUserState = true): boolean {
  const boolVal = Boolean(minimized);
  if (!persistUserState || typeof window === 'undefined' || !window.localStorage) {
    return boolVal;
  }
  try {
    window.localStorage.setItem(
      `${MAYA_LAUNCHER_MINIMIZED_STORAGE_PREFIX}${scopeKey || 'sentaient'}`,
      boolVal ? '1' : '0'
    );
  } catch {
    // ignore storage quota errors
  }
  return boolVal;
}

export function loadAppLauncherOverrides(): Record<string, MayaLauncherConfig> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(MAYA_APP_LAUNCHER_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    let mutated = false;
    const cleaned: Record<string, MayaLauncherConfig> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v === 'object') {
        const sub = typeof (v as Partial<MayaLauncherConfig>).subtitle === 'string'
          ? String((v as Partial<MayaLauncherConfig>).subtitle).trim()
          : '';
        if (sub && LEGACY_LAUNCHER_SUBTITLE_RE.test(sub)) {
          cleaned[k] = { ...(v as MayaLauncherConfig), subtitle: getAppLauncherDefaults(k).subtitle };
          mutated = true;
        } else {
          cleaned[k] = v as MayaLauncherConfig;
        }
      }
    }
    if (mutated) {
      window.localStorage.setItem(MAYA_APP_LAUNCHER_OVERRIDES_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return {};
  }
}

export function getAppLauncherOverride(appId?: string | null): MayaLauncherConfig | null {
  const key = String(appId || 'sentaient').trim().toLowerCase();
  const map = loadAppLauncherOverrides();
  return map[key] && typeof map[key] === 'object' ? map[key] : null;
}

export function saveAppLauncherOverride(
  appId: string,
  patch?: Partial<MayaLauncherConfig> | null
): MayaLauncherConfig {
  const key = String(appId || 'sentaient').trim().toLowerCase();
  const defaults = getAppLauncherDefaults(key);
  const existing = getAppLauncherOverride(key) || {};
  const next = normalizeLauncherConfig({ ...existing, ...(patch || {}) }, defaults);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const map = loadAppLauncherOverrides();
      map[key] = next;
      window.localStorage.setItem(MAYA_APP_LAUNCHER_OVERRIDES_KEY, JSON.stringify(map));
      window.dispatchEvent(new CustomEvent(MAYA_LAUNCHER_CONFIG_EVENT, { detail: { appId: key, launcher: next } }));
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}

export function resetAppLauncherOverride(appId: string): MayaLauncherConfig {
  const key = String(appId || 'sentaient').trim().toLowerCase();
  const defaults = getAppLauncherDefaults(key);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const map = loadAppLauncherOverrides();
      delete map[key];
      window.localStorage.setItem(MAYA_APP_LAUNCHER_OVERRIDES_KEY, JSON.stringify(map));
      window.dispatchEvent(new CustomEvent(MAYA_LAUNCHER_CONFIG_EVENT, { detail: { appId: key, launcher: defaults } }));
    } catch {
      // ignore storage quota errors
    }
  }
  return defaults;
}

export function buildLauncherDataAttributes(
  config?: Partial<MayaLauncherConfig> | null,
  defaults: MayaLauncherConfig = DEFAULT_LAUNCHER_CONFIG
): Array<[string, string]> {
  const cfg = normalizeLauncherConfig(config, defaults);
  const base = normalizeLauncherConfig(defaults, DEFAULT_LAUNCHER_CONFIG);
  const attrs: Array<[string, string]> = [];
  if (cfg.position !== base.position) attrs.push(['data-maya-position', cfg.position]);
  if (cfg.offsetX !== base.offsetX) attrs.push(['data-maya-offset-x', String(cfg.offsetX)]);
  if (cfg.offsetY !== base.offsetY) attrs.push(['data-maya-offset-y', String(cfg.offsetY)]);
  if (cfg.mobilePosition !== base.mobilePosition) attrs.push(['data-maya-mobile-position', cfg.mobilePosition]);
  if (cfg.mobileOffsetX !== base.mobileOffsetX) attrs.push(['data-maya-mobile-offset-x', String(cfg.mobileOffsetX)]);
  if (cfg.mobileOffsetY !== base.mobileOffsetY) attrs.push(['data-maya-mobile-offset-y', String(cfg.mobileOffsetY)]);
  if (cfg.size !== base.size) attrs.push(['data-maya-size', cfg.size]);
  if (cfg.zIndex !== base.zIndex) attrs.push(['data-maya-z-index', String(cfg.zIndex)]);
  if (cfg.defaultState !== base.defaultState) attrs.push(['data-maya-default-state', cfg.defaultState]);
  if (cfg.allowMinimize !== base.allowMinimize) attrs.push(['data-maya-allow-minimize', cfg.allowMinimize ? 'true' : 'false']);
  if (cfg.minimizedEdge !== base.minimizedEdge) attrs.push(['data-maya-minimized-edge', cfg.minimizedEdge]);
  if (cfg.draggable !== base.draggable) attrs.push(['data-maya-draggable', cfg.draggable ? 'true' : 'false']);
  if (cfg.autoMinimizeSeconds !== base.autoMinimizeSeconds) attrs.push(['data-maya-auto-minimize', String(cfg.autoMinimizeSeconds)]);
  if (cfg.hideOnMobile !== base.hideOnMobile) attrs.push(['data-maya-hide-mobile', cfg.hideOnMobile ? 'true' : 'false']);
  if (cfg.hideOnRoutes.length > 0) attrs.push(['data-maya-hide-routes', cfg.hideOnRoutes.join(',')]);
  if (cfg.anchorSelector) attrs.push(['data-maya-anchor', cfg.anchorSelector]);
  if (cfg.label !== base.label) attrs.push(['data-maya-label', cfg.label]);
  if (cfg.subtitle !== base.subtitle) attrs.push(['data-maya-subtitle', cfg.subtitle]);
  if (cfg.showSubtitle !== base.showSubtitle) attrs.push(['data-maya-show-subtitle', cfg.showSubtitle ? 'true' : 'false']);
  if (cfg.persistUserState !== base.persistUserState) attrs.push(['data-maya-persist-state', cfg.persistUserState ? 'true' : 'false']);
  return attrs;
}
