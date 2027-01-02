export const WIDGET_TINT_IDS = ['maya', 'mindwave', 'sphinx', 'icebreaker'];
export const WIDGET_TINT_SURFACES = ['button', 'window'];
export const VALID_WIDGET_TINT_MODES = new Set(['off', 'match-page', 'custom']);
export const VALID_WIDGET_TINT_BLENDS = new Set(['ambient', 'color', 'soft-light']);

export const WIDGET_TINT_STORAGE_KEY = 'sentaient_widget_tints_v1';
export const WIDGET_TINT_EVENT = 'sentaient:widget-tint-changed';

export const WIDGET_TINT_META = Object.freeze({
  maya: Object.freeze({ label: 'Maya', defaultColor: '#A855F7' }),
  mindwave: Object.freeze({ label: 'MindWave', defaultColor: '#22D3EE' }),
  sphinx: Object.freeze({ label: 'Sphinx', defaultColor: '#06B6D4' }),
  icebreaker: Object.freeze({ label: 'Icebreaker', defaultColor: '#00FFCC' }),
});

export const DEFAULT_SURFACE_TINT = Object.freeze({
  mode: 'off',
  color: '#60A9FF',
  rainbow: false,
  intensity: 0.55,
  blend: 'color',
});

function buildDefaultSurface(widgetId) {
  const defaultColor = WIDGET_TINT_META[widgetId]?.defaultColor || DEFAULT_SURFACE_TINT.color;
  return Object.freeze({
    ...DEFAULT_SURFACE_TINT,
    color: defaultColor,
  });
}

export const DEFAULT_WIDGET_TINTS = Object.freeze({
  maya: Object.freeze({
    button: buildDefaultSurface('maya'),
    window: buildDefaultSurface('maya'),
  }),
  mindwave: Object.freeze({
    button: buildDefaultSurface('mindwave'),
    window: buildDefaultSurface('mindwave'),
  }),
  sphinx: Object.freeze({
    button: buildDefaultSurface('sphinx'),
    window: buildDefaultSurface('sphinx'),
  }),
  icebreaker: Object.freeze({
    button: buildDefaultSurface('icebreaker'),
    window: buildDefaultSurface('icebreaker'),
  }),
});

function sanitizeHexColor(raw, fallback) {
  const str = typeof raw === 'string' ? raw.trim() : '';
  return /^#[0-9a-fA-F]{6}$/.test(str) ? str.toUpperCase() : fallback;
}

export function sanitizeSurfaceTint(raw, defaultColor = DEFAULT_SURFACE_TINT.color) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const mode = VALID_WIDGET_TINT_MODES.has(src.mode) ? src.mode : DEFAULT_SURFACE_TINT.mode;
  const fallbackColor = sanitizeHexColor(defaultColor, DEFAULT_SURFACE_TINT.color);
  const color = sanitizeHexColor(src.color, fallbackColor);
  const rainbow = Boolean(src.rainbow);
  const rawIntensity = Number(src.intensity);
  const intensity = Number.isFinite(rawIntensity)
    ? Math.max(0.05, Math.min(1.0, Math.round(rawIntensity * 100) / 100))
    : DEFAULT_SURFACE_TINT.intensity;
  const blend = VALID_WIDGET_TINT_BLENDS.has(src.blend) ? src.blend : DEFAULT_SURFACE_TINT.blend;
  return { mode, color, rainbow, intensity, blend };
}

export function sanitizeWidgetTints(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const out = {};
  for (const id of WIDGET_TINT_IDS) {
    const defaultColor = WIDGET_TINT_META[id].defaultColor;
    const entry = src[id] && typeof src[id] === 'object' ? src[id] : {};
    out[id] = {
      button: sanitizeSurfaceTint(entry.button, defaultColor),
      window: sanitizeSurfaceTint(entry.window, defaultColor),
    };
  }
  return out;
}

export function loadWidgetTints() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return sanitizeWidgetTints(DEFAULT_WIDGET_TINTS);
  }
  try {
    const raw = window.localStorage.getItem(WIDGET_TINT_STORAGE_KEY);
    if (!raw) return sanitizeWidgetTints(DEFAULT_WIDGET_TINTS);
    return sanitizeWidgetTints(JSON.parse(raw));
  } catch {
    return sanitizeWidgetTints(DEFAULT_WIDGET_TINTS);
  }
}

export function saveWidgetTints(nextOrUpdater) {
  const current = loadWidgetTints();
  const candidate = typeof nextOrUpdater === 'function' ? nextOrUpdater(current) : nextOrUpdater;
  const next = sanitizeWidgetTints(candidate);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage?.setItem(WIDGET_TINT_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(WIDGET_TINT_EVENT, { detail: { widgetTints: next } }));
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}

export function updateWidgetSurfaceTint(widgetId, surfaceOrBoth, patch = {}) {
  if (!WIDGET_TINT_IDS.includes(widgetId)) {
    return loadWidgetTints();
  }
  const safePatch = patch && typeof patch === 'object' ? patch : {};
  const defaultColor = WIDGET_TINT_META[widgetId].defaultColor;
  return saveWidgetTints((current) => {
    const curWidget = current[widgetId];
    const nextButton =
      surfaceOrBoth === 'button' || surfaceOrBoth === 'both'
        ? sanitizeSurfaceTint({ ...curWidget.button, ...safePatch }, defaultColor)
        : { ...curWidget.button };
    const nextWindow =
      surfaceOrBoth === 'window' || surfaceOrBoth === 'both'
        ? sanitizeSurfaceTint({ ...curWidget.window, ...safePatch }, defaultColor)
        : { ...curWidget.window };
    return {
      ...current,
      [widgetId]: {
        button: nextButton,
        window: nextWindow,
      },
    };
  });
}

export function resetWidgetTint(widgetId) {
  if (!widgetId) {
    return saveWidgetTints(DEFAULT_WIDGET_TINTS);
  }
  if (!WIDGET_TINT_IDS.includes(widgetId)) {
    return loadWidgetTints();
  }
  return saveWidgetTints((current) => ({
    ...current,
    [widgetId]: {
      button: buildDefaultSurface(widgetId),
      window: buildDefaultSurface(widgetId),
    },
  }));
}

export function resolveEffectiveSurfaceTint(surfaceTint, pageTint) {
  const safe = sanitizeSurfaceTint(surfaceTint);
  if (safe.mode === 'off') {
    return {
      active: false,
      mode: 'off',
      color: safe.color,
      rainbow: safe.rainbow,
      intensity: safe.intensity,
      blend: safe.blend,
    };
  }
  if (safe.mode === 'match-page') {
    const pageEnabled = Boolean(pageTint?.enabled) && Number(pageTint?.intensity) > 0;
    const pageBlend = VALID_WIDGET_TINT_BLENDS.has(pageTint?.mode)
      ? pageTint.mode
      : safe.blend;
    const rawPageIntensity = Number(pageTint?.intensity);
    const pageIntensity = Number.isFinite(rawPageIntensity)
      ? Math.max(0.05, Math.min(1.0, Math.round(rawPageIntensity * 100) / 100))
      : safe.intensity;
    return {
      active: pageEnabled,
      mode: 'match-page',
      color: sanitizeHexColor(pageTint?.color, safe.color),
      rainbow: Boolean(pageTint?.rainbow),
      intensity: pageIntensity,
      blend: pageBlend,
    };
  }
  return {
    active: safe.intensity > 0,
    mode: 'custom',
    color: safe.color,
    rainbow: safe.rainbow,
    intensity: safe.intensity,
    blend: safe.blend,
  };
}
