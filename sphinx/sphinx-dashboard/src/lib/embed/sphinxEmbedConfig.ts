// sphinxEmbedConfig.ts
// Shared configuration, URL builder, sanitizer, and snippet generator for Embeddable SPHINX.
// Mirrors SentAIent's Maya & MindWave embed architecture (floating script + inline iframe).

export type SphinxEmbedPreset = 'all' | 'homebuyer' | 'solar' | 'weather' | 'tactical';
export type SphinxEmbedMode = 'map' | 'compact';
export type SphinxEmbedWindowMode = 'compact' | 'tall' | 'fullscreen';
export type SphinxEmbedPaneMode = 'auto' | 'custom' | 'map_full' | 'data_full';
export type SphinxEmbedPosition = 'bottom-right' | 'bottom-left';
export type SphinxEmbedTab = 'alerts' | 'weather' | 'solar' | 'soil' | 'rad_space';

export interface EmbedLayoutMetrics {
  mapHeight: number;
  bodyHeight: number;
  hasOverflow: boolean;
  preferredWindowHeight: number;
  effectivePaneMode: SphinxEmbedPaneMode;
}

const EMBED_MAP_BOUNDS: Record<SphinxEmbedWindowMode, { minMap: number; idealMap: number; maxMap: number }> = {
  compact: { minMap: 175, idealMap: 225, maxMap: 280 },
  tall: { minMap: 210, idealMap: 270, maxMap: 360 },
  fullscreen: { minMap: 240, idealMap: 320, maxMap: 460 },
};

export function computeEmbedLayout(params: {
  containerHeight: number;
  fixedChromeHeight: number;
  tabContentHeight: number;
  hostWindowMode: SphinxEmbedWindowMode;
  paneMode?: SphinxEmbedPaneMode;
  manualSplitRatio?: number | null;
}): EmbedLayoutMetrics {
  const modeKey: SphinxEmbedWindowMode =
    params.hostWindowMode === 'tall' || params.hostWindowMode === 'fullscreen'
      ? params.hostWindowMode
      : 'compact';
  const paneMode: SphinxEmbedPaneMode =
    params.paneMode === 'map_full' || params.paneMode === 'data_full' || params.paneMode === 'custom'
      ? params.paneMode
      : 'auto';
  const bounds = EMBED_MAP_BOUNDS[modeKey];
  const containerHeight = Number.isFinite(params.containerHeight) ? Math.max(0, params.containerHeight) : 0;
  const fixedChromeHeight = Number.isFinite(params.fixedChromeHeight) ? Math.max(0, params.fixedChromeHeight) : 0;
  const tabContentHeight = Number.isFinite(params.tabContentHeight) ? Math.max(0, params.tabContentHeight) : 0;

  const available = Math.max(0, containerHeight - fixedChromeHeight);
  const neededContent = tabContentHeight + 24;
  const preferredWindowHeight = Math.ceil(fixedChromeHeight + bounds.idealMap + neededContent + 8);

  if (paneMode === 'map_full') {
    return {
      mapHeight: Math.round(available),
      bodyHeight: 0,
      hasOverflow: false,
      preferredWindowHeight,
      effectivePaneMode: 'map_full',
    };
  }

  if (paneMode === 'data_full') {
    const bodyHeight = Math.round(available);
    return {
      mapHeight: 0,
      bodyHeight,
      hasOverflow: neededContent > bodyHeight,
      preferredWindowHeight,
      effectivePaneMode: 'data_full',
    };
  }

  if (
    paneMode === 'custom' &&
    typeof params.manualSplitRatio === 'number' &&
    Number.isFinite(params.manualSplitRatio)
  ) {
    const clampedRatio = Math.max(0, Math.min(1, params.manualSplitRatio));
    const mapHeight =
      available <= 128
        ? Math.round(available * clampedRatio)
        : Math.round(Math.max(64, Math.min(available - 64, available * clampedRatio)));
    const bodyHeight = Math.max(0, Math.round(available - mapHeight));
    return {
      mapHeight,
      bodyHeight,
      hasOverflow: neededContent > bodyHeight,
      preferredWindowHeight,
      effectivePaneMode: 'custom',
    };
  }

  if (available >= bounds.minMap + neededContent) {
    const mapHeight = Math.round(Math.min(bounds.maxMap, Math.max(bounds.minMap, available - neededContent)));
    const bodyHeight = Math.max(0, Math.round(available - mapHeight));
    return {
      mapHeight,
      bodyHeight,
      hasOverflow: false,
      preferredWindowHeight,
      effectivePaneMode: 'auto',
    };
  }

  const mapHeight = Math.round(Math.max(150, Math.min(bounds.idealMap, available * 0.36)));
  const bodyHeight = Math.max(0, Math.round(available - mapHeight));
  return {
    mapHeight,
    bodyHeight,
    hasOverflow: true,
    preferredWindowHeight,
    effectivePaneMode: 'auto',
  };
}

export interface SphinxEmbedConfig {
  lat: number | null;
  lon: number | null;
  label: string;
  preset: SphinxEmbedPreset;
  mode: SphinxEmbedMode;
  accentColor: string;
  position: SphinxEmbedPosition;
  channelToken: string;
  parentOrigin: string;
  siteName: string;
  showSearch: boolean;
  showLaunchCta: boolean;
}

export const PRESET_DEFAULT_TAB: Record<SphinxEmbedPreset, SphinxEmbedTab> = {
  all: 'alerts',
  homebuyer: 'soil',
  solar: 'solar',
  weather: 'weather',
  tactical: 'rad_space',
};

export const PRESET_META: Array<{ id: SphinxEmbedPreset; label: string; description: string }> = [
  { id: 'all', label: 'All Brief', description: 'Full 5-tab live sector brief (alerts, weather, solar, soil, rad/space)' },
  { id: 'homebuyer', label: 'Homebuyer', description: 'Opens on Soil Contamination, EPA sites, PFAS/metal mobility & runoff' },
  { id: 'solar', label: 'Solar & Sun', description: 'Opens on circadian spectral bands, irradiance, NASA POWER anomaly & PV yield' },
  { id: 'weather', label: 'Weather & Air', description: 'Opens on live conditions, NOAA ASOS barometer, US AQI & PM2.5 monitors' },
  { id: 'tactical', label: 'Tactical', description: 'Opens on Safecast gamma, space weather, aurora, ionosondes & grid alerts' },
];

export const EMBED_ACCENT_COLORS: Array<{ hex: string; name: string }> = [
  { hex: '#06b6d4', name: 'Cyan' },
  { hex: '#10b981', name: 'Emerald' },
  { hex: '#f59e0b', name: 'Amber' },
  { hex: '#38bdf8', name: 'Sky' },
  { hex: '#8b5cf6', name: 'Violet' },
];

const VALID_PRESETS = new Set<SphinxEmbedPreset>(['all', 'homebuyer', 'solar', 'weather', 'tactical']);
const VALID_MODES = new Set<SphinxEmbedMode>(['map', 'compact']);

function cleanText(val: unknown, maxLen: number, fallback = ''): string {
  const s = String(val === undefined || val === null ? '' : val)
    .replace(/[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g, '')
    .trim();
  if (!s) return fallback;
  return s.slice(0, maxLen);
}

function sanitizeHexColor(val: unknown, fallback = '#06b6d4'): string {
  const s = String(val || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s : fallback;
}

function parseBoundedNum(val: unknown, min: number, max: number): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
}

export function parseSphinxEmbedParams(search: string): SphinxEmbedConfig {
  const rawSearch = String(search || '').replace(/^\?/, '');
  const params = new URLSearchParams(rawSearch);

  const rawLat = parseBoundedNum(params.get('lat'), -90, 90);
  const rawLon = parseBoundedNum(params.get('lon') ?? params.get('lng'), -180, 180);
  const hasValidPair = rawLat !== null && rawLon !== null;

  const rawPreset = String(params.get('preset') || 'all').trim().toLowerCase() as SphinxEmbedPreset;
  const preset: SphinxEmbedPreset = VALID_PRESETS.has(rawPreset) ? rawPreset : 'all';

  const rawMode = String(params.get('mode') || 'map').trim().toLowerCase() as SphinxEmbedMode;
  const mode: SphinxEmbedMode = VALID_MODES.has(rawMode) ? rawMode : 'map';

  const position: SphinxEmbedPosition =
    params.get('position') === 'bottom-left' ? 'bottom-left' : 'bottom-right';

  const channelToken = String(params.get('channelToken') || '')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 64);

  const parentOriginRaw = String(params.get('parentOrigin') || '').trim();
  let parentOrigin = '';
  if (/^https?:\/\//i.test(parentOriginRaw)) {
    try {
      parentOrigin = new URL(parentOriginRaw).origin;
    } catch {
      parentOrigin = '';
    }
  }

  return {
    lat: hasValidPair ? Number(rawLat.toFixed(5)) : null,
    lon: hasValidPair ? Number(rawLon.toFixed(5)) : null,
    label: cleanText(params.get('label'), 80, ''),
    preset,
    mode,
    accentColor: sanitizeHexColor(params.get('color'), '#06b6d4'),
    position,
    channelToken,
    parentOrigin,
    siteName: cleanText(params.get('siteName'), 60, 'SPHINX Live'),
    showSearch: params.get('search') !== '0',
    showLaunchCta: params.get('cta') !== '0',
  };
}

export function buildSphinxEmbedUrl(
  opts: Partial<SphinxEmbedConfig>,
  hostOrigin = 'https://sentaient.com'
): string {
  const base = String(hostOrigin || 'https://sentaient.com').replace(/\/+$/, '');
  const params = new URLSearchParams();

  if (
    typeof opts.lat === 'number' &&
    typeof opts.lon === 'number' &&
    Number.isFinite(opts.lat) &&
    Number.isFinite(opts.lon) &&
    opts.lat >= -90 &&
    opts.lat <= 90 &&
    opts.lon >= -180 &&
    opts.lon <= 180
  ) {
    params.set('lat', opts.lat.toFixed(4));
    params.set('lon', opts.lon.toFixed(4));
  }
  const label = cleanText(opts.label, 80, '');
  if (label) params.set('label', label);
  if (opts.preset && VALID_PRESETS.has(opts.preset) && opts.preset !== 'all') {
    params.set('preset', opts.preset);
  }
  if (opts.mode && VALID_MODES.has(opts.mode) && opts.mode !== 'map') {
    params.set('mode', opts.mode);
  }
  const color = sanitizeHexColor(opts.accentColor, '');
  if (color && color.toLowerCase() !== '#06b6d4') {
    params.set('color', color);
  }
  if (opts.siteName && cleanText(opts.siteName, 60, '') !== 'SPHINX Live') {
    params.set('siteName', cleanText(opts.siteName, 60, 'SPHINX Live'));
  }
  if (opts.position === 'bottom-left') params.set('position', 'bottom-left');
  if (opts.showSearch === false) params.set('search', '0');
  if (opts.showLaunchCta === false) params.set('cta', '0');
  if (opts.channelToken) params.set('channelToken', opts.channelToken);
  if (opts.parentOrigin) params.set('parentOrigin', opts.parentOrigin);

  const q = params.toString();
  return `${base}/embed/sphinx${q ? `?${q}` : ''}`;
}

export function buildSphinxFullLaunchUrl(
  opts: {
    lat?: number | null;
    lon?: number | null;
    label?: string;
    saveHome?: boolean;
    openAlerts?: boolean;
    openWeatherMod?: boolean;
    weatherModState?: string;
    openReportCard?: boolean;
  },
  hostOrigin = 'https://sentaient.com'
): string {
  const base = String(hostOrigin || 'https://sentaient.com').replace(/\/+$/, '');
  const params = new URLSearchParams();
  if (
    typeof opts.lat === 'number' &&
    typeof opts.lon === 'number' &&
    Number.isFinite(opts.lat) &&
    Number.isFinite(opts.lon) &&
    opts.lat >= -90 &&
    opts.lat <= 90 &&
    opts.lon >= -180 &&
    opts.lon <= 180
  ) {
    params.set('lat', opts.lat.toFixed(4));
    params.set('lon', opts.lon.toFixed(4));
  }
  const label = cleanText(opts.label, 80, '');
  if (label) params.set('label', label);
  if (opts.saveHome) params.set('saveHome', '1');
  if (opts.openAlerts) params.set('openAlerts', '1');
  if (opts.openWeatherMod) params.set('wm_open', '1');
  if (opts.weatherModState) params.set('wm_st', opts.weatherModState.toUpperCase().slice(0, 2));
  if (opts.openReportCard) params.set('report', '1');
  const q = params.toString();
  return `${base}/sphinx/${q ? `?${q}` : ''}`;
}

export function generateSphinxEmbedSnippets(
  opts: Partial<SphinxEmbedConfig>,
  hostOrigin = 'https://sentaient.com'
): { scriptSnippet: string; iframeSnippet: string; directUrl: string } {
  const base = String(hostOrigin || 'https://sentaient.com').replace(/\/+$/, '');
  const directUrl = buildSphinxEmbedUrl(opts, base);

  const attrs: string[] = [];
  if (opts.preset && opts.preset !== 'all') attrs.push(`data-sphinx-preset="${opts.preset}"`);
  if (opts.mode && opts.mode !== 'map') attrs.push(`data-sphinx-mode="${opts.mode}"`);
  if (typeof opts.lat === 'number' && typeof opts.lon === 'number' && Number.isFinite(opts.lat) && Number.isFinite(opts.lon)) {
    attrs.push(`data-sphinx-lat="${opts.lat.toFixed(4)}"`);
    attrs.push(`data-sphinx-lon="${opts.lon.toFixed(4)}"`);
  }
  const label = cleanText(opts.label, 80, '').replace(/"/g, '&quot;');
  if (label) attrs.push(`data-sphinx-label="${label}"`);
  const color = sanitizeHexColor(opts.accentColor, '#06b6d4');
  if (color.toLowerCase() !== '#06b6d4') attrs.push(`data-sphinx-color="${color}"`);
  if (opts.position === 'bottom-left') attrs.push(`data-sphinx-position="bottom-left"`);
  const siteName = cleanText(opts.siteName, 60, '').replace(/"/g, '&quot;');
  if (siteName && siteName !== 'SPHINX Live') attrs.push(`data-sphinx-site-name="${siteName}"`);

  const attrStr = attrs.length > 0 ? ` ${attrs.join(' ')}` : '';
  const scriptSnippet = `<script src="${base}/sphinx-embed.js"${attrStr} defer></script>`;

  const height = opts.mode === 'compact' ? '480' : '640';
  const iframeSnippet =
    `<iframe\n` +
    `  src="${directUrl}"\n` +
    `  title="${siteName || 'SPHINX Live Environmental & Hazard Intel'}"\n` +
    `  width="100%"\n` +
    `  height="${height}"\n` +
    `  style="border:1px solid rgba(6,182,212,0.3);border-radius:16px;background:#040914;"\n` +
    `  allow="geolocation"\n` +
    `  sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"\n` +
    `  loading="lazy"\n` +
    `></iframe>`;

  return { scriptSnippet, iframeSnippet, directUrl };
}
