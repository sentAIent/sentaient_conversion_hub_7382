export const MINDWAVE_EMBED_MODES = ['minimized', 'compact', 'fullscreen'];

export const MINDWAVE_TOP_PRESETS = [
  {
    id: 'deep-focus',
    label: 'Deep Focus',
    description: '40 Hz Gamma · Peak Flow',
    band: 'Gamma',
    baseHz: 200,
    beatHz: 40,
    audioMode: 'binaural',
    soundscapes: ['rain'],
    visual: 'matrix',
    accent: '#22d3ee',
    beatsVolume: 0.42,
    atmosVolume: 0.55,
  },
  {
    id: 'calm-flow',
    label: 'Calm Flow',
    description: '10 Hz Alpha · Creative Ease',
    band: 'Alpha',
    baseHz: 180,
    beatHz: 10,
    audioMode: 'binaural',
    soundscapes: ['rain'],
    visual: 'flow',
    accent: '#2dd4bf',
    beatsVolume: 0.4,
    atmosVolume: 0.55,
  },
  {
    id: 'ocean-meditation',
    label: 'Ocean Drift',
    description: '6 Hz Theta · Deep Meditation',
    band: 'Theta',
    baseHz: 150,
    beatHz: 6,
    audioMode: 'binaural',
    soundscapes: ['ocean'],
    visual: 'ocean',
    accent: '#38bdf8',
    beatsVolume: 0.38,
    atmosVolume: 0.65,
  },
  {
    id: 'deep-sleep',
    label: 'Night Sleep',
    description: '2.5 Hz Delta · Restorative Sleep',
    band: 'Delta',
    baseHz: 120,
    beatHz: 2.5,
    audioMode: 'binaural',
    soundscapes: ['wind'],
    visual: 'galaxy',
    accent: '#818cf8',
    beatsVolume: 0.35,
    atmosVolume: 0.55,
  },
  {
    id: 'temple-zen',
    label: '432 Hz Zen',
    description: '7.83 Hz · 432 Hz Solfeggio',
    band: 'Schumann',
    baseHz: 432,
    beatHz: 7.83,
    audioMode: 'binaural',
    soundscapes: ['bells'],
    visual: 'mandala',
    accent: '#a855f7',
    beatsVolume: 0.32,
    atmosVolume: 0.5,
  },
  {
    id: 'cozy-reset',
    label: 'Cozy Reset',
    description: '8.5 Hz · Warm Grounding',
    band: 'Alpha',
    baseHz: 174,
    beatHz: 8.5,
    audioMode: 'binaural',
    soundscapes: ['fireplace'],
    visual: 'snowflake',
    accent: '#f97316',
    beatsVolume: 0.36,
    atmosVolume: 0.6,
  },
];

export const MINDWAVE_TOP_SOUNDSCAPES = [
  { id: 'rain', label: 'Heavy Rain', shortLabel: 'Rain', category: 'nature' },
  { id: 'ocean', label: 'Ocean Waves', shortLabel: 'Ocean', category: 'nature' },
  { id: 'wind', label: 'Alpine Wind', shortLabel: 'Wind', category: 'nature' },
  { id: 'fireplace', label: 'Fireplace', shortLabel: 'Fire', category: 'warmth' },
  { id: 'bells', label: 'Temple Bells', shortLabel: 'Bells', category: 'chime' },
  { id: 'pink', label: 'Pink Noise', shortLabel: 'Pink', category: 'mask' },
];

export const MINDWAVE_TOP_VISUALS = [
  { id: 'ocean', label: 'Ocean Waves', shortLabel: 'Ocean' },
  { id: 'matrix', label: 'Quantum Matrix', shortLabel: 'Matrix' },
  { id: 'mandala', label: 'Sacred Mandala', shortLabel: 'Mandala' },
  { id: 'galaxy', label: 'Cosmic Galaxy', shortLabel: 'Galaxy' },
  { id: 'snowflake', label: 'Lotus Snow', shortLabel: 'Snow' },
  { id: 'flow', label: 'Zen Aurora', shortLabel: 'Flow' },
];

export const MINDWAVE_AUDIO_MODES = [
  { id: 'binaural', label: 'Binaural', hint: 'Headphones' },
  { id: 'isochronic', label: 'Isochronic', hint: 'Speakers OK' },
  { id: 'mono', label: 'Pure Mono', hint: 'Harmonic' },
];

export const MINDWAVE_TIMER_OPTIONS = [0, 10, 20, 30, 60];

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function getMindWavePresetById(presetId) {
  const key = String(presetId || '').trim().toLowerCase();
  return MINDWAVE_TOP_PRESETS.find((p) => p.id === key) || MINDWAVE_TOP_PRESETS[0];
}

export function getMindWaveVisualById(visualId) {
  const key = String(visualId || '').trim().toLowerCase();
  return MINDWAVE_TOP_VISUALS.find((v) => v.id === key) || MINDWAVE_TOP_VISUALS[0];
}

export function getBrainwaveBandLabel(beatHz) {
  const hz = Number(beatHz) || 0;
  if (hz < 4) return 'Delta';
  if (hz < 7.5) return 'Theta';
  if (hz <= 8.2 && hz >= 7.5) return 'Schumann';
  if (hz < 14) return 'Alpha';
  if (hz < 30) return 'Beta';
  return 'Gamma';
}

export function sanitizeWindowMode(mode, fallback = 'minimized') {
  const normalized = String(mode || '').trim().toLowerCase();
  if (MINDWAVE_EMBED_MODES.includes(normalized)) return normalized;
  if (normalized === 'open' || normalized === 'window' || normalized === 'restore') return 'compact';
  if (normalized === 'maximize' || normalized === 'max' || normalized === 'full') return 'fullscreen';
  if (normalized === 'min' || normalized === 'logo' || normalized === 'close') return 'minimized';
  return MINDWAVE_EMBED_MODES.includes(fallback) ? fallback : 'minimized';
}

export function parseAllowedOrigins(raw) {
  if (Array.isArray(raw)) {
    return raw.map((o) => String(o || '').trim()).filter(Boolean).slice(0, 32);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean)
      .slice(0, 32);
  }
  return [];
}

export function resolveMindWaveEmbedConfig(overrides = {}) {
  const src = overrides && typeof overrides === 'object' ? overrides : {};
  const preset = getMindWavePresetById(src.preset || src.presetId);
  const visual = getMindWaveVisualById(src.visual || src.visualId || preset.visual);
  const mode = sanitizeWindowMode(src.mode || src.defaultMode, 'minimized');
  const position = src.position === 'bottom-right' ? 'bottom-right' : 'bottom-left';
  const accentColor = HEX_COLOR_RE.test(String(src.accentColor || src.color || ''))
    ? String(src.accentColor || src.color)
    : preset.accent;
  const bottomOffset = Math.max(12, Math.min(240, Number(src.bottomOffset) || 20));
  const allowedOrigins = parseAllowedOrigins(src.allowedOrigins);
  const audioMode = ['binaural', 'isochronic', 'mono'].includes(String(src.audioMode || '').toLowerCase())
    ? String(src.audioMode).toLowerCase()
    : preset.audioMode;

  return {
    presetId: preset.id,
    visualId: visual.id,
    mode,
    position,
    accentColor,
    bottomOffset,
    allowedOrigins,
    audioMode,
    beatSync: src.beatSync !== false,
    siteName: typeof src.siteName === 'string' && src.siteName.trim() ? src.siteName.trim().slice(0, 60) : 'MindWave',
  };
}

export function generateMindWaveEmbedSnippet(origin = 'https://sentaient.com', options = {}) {
  const cleanOrigin = String(origin || 'https://sentaient.com').replace(/\/+$/, '');
  const cfg = resolveMindWaveEmbedConfig(options);
  const attrs = [
    `  src="${cleanOrigin}/mindwave-embed.js"`,
    `  data-mindwave-preset="${cfg.presetId}"`,
    `  data-mindwave-visual="${cfg.visualId}"`,
    `  data-mindwave-mode="${cfg.mode}"`,
    `  data-mindwave-position="${cfg.position}"`,
  ];
  if (cfg.accentColor && cfg.accentColor !== '#22d3ee') {
    attrs.push(`  data-mindwave-color="${cfg.accentColor}"`);
  }
  attrs.push('  async');
  return `<!-- sentAIent MindWave Binaural Window Embed -->\n<script\n${attrs.join('\n')}\n></script>`;
}

export function formatSessionClock(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
