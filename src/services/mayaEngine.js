/**
 * Unified Client Maya Engine
 * Connects sentAIent UI components to Gemini 3 Flash (/api/maya-agent),
 * Gemini Neural Voice (/api/maya-speech) with pipelined sentence streaming,
 * custom Knowledge Base management, Pronunciation Studio lexicon,
 * Gemini audio transcription (/api/maya-transcribe),
 * full-duplex VAD barge-in, live camera vision, and persistent companion memory.
 */

import { ECOSYSTEM_APPS, ROLE_STACKS, findEcosystemApp } from './ecosystemBridge';
import {
  buildAvatarProgressBriefing,
  buildConversationalQuestionPrompt,
  isPersonalityProgressQuery,
  loadPersonalityEvaluation,
  recordConversationObservation,
  savePersonalityEvaluation,
} from './mayaPersonalityEvaluation';

export const MAYA_AVATAR_PRESETS = [
  {
    id: '/avatars/vrm1-sample.vrm',
    name: 'Maya / Angle (VRM 1.0)',
    subtitle: 'Flagship Expressive 3D Companion',
    defaultVoice: 'Aoede',
  },
  {
    id: '/avatars/realistic-male.glb',
    name: 'Marcus (Realistic 3D)',
    subtitle: 'Photorealistic Executive Male',
    defaultVoice: 'Puck',
  },
  {
    id: '/avatars/robot-expressive.glb',
    name: 'BEMO (3D Robot)',
    subtitle: 'Pixar-Style Animated Droid',
    defaultVoice: 'Puck',
  },
  {
    id: '/avatars/cyber-xbot.glb',
    name: 'Nexus-X (Cyber Android)',
    subtitle: 'Sophisticated Ceramic Android',
    defaultVoice: 'Zephyr',
  },
  {
    id: 'procedural://neural-orb',
    name: 'Aether (Neural AI Orb)',
    subtitle: 'Audio-Reactive Plasma Core',
    defaultVoice: 'Aoede',
  },
  {
    id: '/avatars/sculpt-bust.glb',
    name: 'Socrates (3D Sculpture)',
    subtitle: 'Classical Gilded Bronze Bust',
    defaultVoice: 'Charon',
  },
  {
    id: '/avatars/avatar-sample-a.vrm',
    name: 'Maya (Anime VRM)',
    subtitle: 'High-Detail VRoid Companion',
    defaultVoice: 'Algenib',
  },
  {
    id: '/avatars/realistic-soldier.glb',
    name: 'Kai (Tactical 3D)',
    subtitle: 'Executive Field Strategist',
    defaultVoice: 'Fenrir',
  },
  {
    id: '/avatars/avatar-sample-d.vrm',
    name: 'Astra (Stylized VRM)',
    subtitle: 'Sleek Futuristic Strategist',
    defaultVoice: 'Aoede',
  },
  {
    id: '/avatars/avatar-sample-c.vrm',
    name: 'Kael (Cyber Guardian VRM)',
    subtitle: 'Stylized Tactical Strategist',
    defaultVoice: 'Charon',
  },
  {
    id: '/avatars/alicia-solid.vrm',
    name: 'Alicia (Solid VRM)',
    subtitle: 'Twin-Tail VTuber Companion',
    defaultVoice: 'Leda',
  },
  {
    id: '/avatars/avatar-sample-b.vrm',
    name: 'Kuro (Cyberpunk VRM)',
    subtitle: 'Neo-Tokyo Street Hacker',
    defaultVoice: 'Fenrir',
  },
  {
    id: 'procedural://quantum-chronos',
    name: 'Chronos (Quantum Tesseract)',
    subtitle: '4D Relativistic Hypercore',
    defaultVoice: 'Zephyr',
  },
  // --- Professional & Enterprise Suite (All Users, Tailored for Enterprise Subscribers) ---
  {
    id: '/avatars/enterprise/business-male-ceo.glb',
    name: 'Richard Thorne — Chief Executive Officer',
    subtitle: 'Corporate Strategy, Board Governance & Vision (Executive Leadership)',
    category: 'professional',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/enterprise/thumbs/business-male-ceo.webp',
    enterpriseRecommended: true,
    enterpriseDomain: 'Executive Leadership',
    defaultVoice: 'Charon',
  },
  {
    id: '/avatars/enterprise/business-female-01.glb',
    name: 'Victoria Vance — Chief Operating Officer',
    subtitle: 'Enterprise Operations & Real Estate Strategy (Sphinx CRE)',
    category: 'professional',
    rigType: 'valid',
    thumbnailUrl: '/avatars/enterprise/thumbs/business-female-01.webp?v=valid2026',
    enterpriseRecommended: true,
    enterpriseDomain: 'Sphinx CRE',
    defaultVoice: 'Kore',
  },
  {
    id: '/avatars/enterprise/business-male-01.glb',
    name: 'Alexander Sterling — Managing Director',
    subtitle: 'Investment Banking & Quant Lead (Contango Quant)',
    category: 'professional',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/enterprise/thumbs/business-male-01.webp',
    enterpriseRecommended: true,
    enterpriseDomain: 'Contango Quant',
    defaultVoice: 'Charon',
  },
  {
    id: '/avatars/enterprise/business-female-02.glb',
    name: 'Elena Rostova — Chief Technical Officer',
    subtitle: 'Zero-Trust Infra & AI Systems (LightSpeed & Matrix)',
    category: 'professional',
    rigType: 'valid',
    thumbnailUrl: '/avatars/enterprise/thumbs/business-female-02.webp?v=valid2026',
    enterpriseRecommended: true,
    enterpriseDomain: 'LightSpeed & Matrix',
    defaultVoice: 'Algenib',
  },
  {
    id: '/avatars/enterprise/business-male-02.glb',
    name: 'Julian Mercer — Chief Legal Counsel',
    subtitle: 'General Counsel, Contracts & M&A (Legal Eagle)',
    category: 'professional',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/enterprise/thumbs/business-male-02.webp',
    enterpriseRecommended: true,
    enterpriseDomain: 'Legal Eagle',
    defaultVoice: 'Fenrir',
  },
  {
    id: '/avatars/enterprise/business-female-03.glb',
    name: 'Dr. Maya Lin — Chief Scientist',
    subtitle: 'AI Research, R&D & Frontier Systems (Maya & Pyramid)',
    category: 'professional',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/enterprise/thumbs/business-female-03.webp',
    enterpriseRecommended: true,
    enterpriseDomain: 'Maya & Pyramid',
    defaultVoice: 'Zephyr',
  },
  {
    id: '/avatars/enterprise/business-male-04.glb',
    name: 'Marcus Cole — Chief Financial Officer',
    subtitle: 'GAAP Accounting, Treasury & Tax Strategy (Liquid)',
    category: 'professional',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/enterprise/thumbs/business-male-04.webp',
    enterpriseRecommended: true,
    enterpriseDomain: 'Liquid',
    defaultVoice: 'Puck',
  },
  {
    id: '/avatars/enterprise/business-female-04.glb',
    name: 'Claire Beaumont — Chief Marketing Officer',
    subtitle: 'Omnichannel Revenue, Brand & Growth (Autopilot)',
    category: 'professional',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/enterprise/thumbs/business-female-04.webp',
    enterpriseRecommended: true,
    enterpriseDomain: 'Autopilot',
    defaultVoice: 'Aoede',
  },
  {
    id: '/avatars/enterprise/business-male-06.glb',
    name: 'David Chen — Director of Quantitative Trading & Risk Mgmt',
    subtitle: 'Algorithmic Markets, Sports Analytics & Kelly Sizing (Contango & FantasyQuant)',
    category: 'professional',
    rigType: 'rocketbox',
    thumbnailUrl: '/avatars/enterprise/thumbs/business-male-06.webp',
    enterpriseRecommended: true,
    enterpriseDomain: 'Contango & FantasyQuant',
    defaultVoice: 'Puck',
  },
  {
    id: '/avatars/enterprise/business-female-05.glb',
    name: 'Nadia Al-Mansoor — Director of Human Resources',
    subtitle: 'Talent Strategy, Culture & People Ops (People & Culture)',
    category: 'professional',
    rigType: 'valid',
    thumbnailUrl: '/avatars/enterprise/thumbs/business-female-05.webp',
    enterpriseRecommended: true,
    enterpriseDomain: 'People & Culture',
    defaultVoice: 'Aoede',
  },
  {
    id: 'procedural://sovereign-monolith',
    name: 'Sovereign AI — Boardroom Monolith',
    subtitle: 'Obsidian & Gold Executive Core (Institutional Boardroom)',
    category: 'professional',
    rigType: 'procedural',
    enterpriseRecommended: true,
    enterpriseDomain: 'Institutional Boardroom',
    defaultVoice: 'Algenib',
  },
];

export function getMayaAvatarPreset(id) {
  if (!id) return MAYA_AVATAR_PRESETS[0];
  const exact = MAYA_AVATAR_PRESETS.find((av) => av.id === id);
  if (exact) return exact;
  const base = String(id).split('#')[0];
  return MAYA_AVATAR_PRESETS.find((av) => av.id === base) || MAYA_AVATAR_PRESETS[0];
}

export const MAYA_PERSONAS = [
  {
    id: 'maya',
    name: 'Maya',
    role: 'Executive AI Concierge',
    description: 'Warm, perceptive 3D AI concierge for ecosystem navigation, stack design & growth.',
    defaultVoice: 'Aoede',
  },
  {
    id: 'angle',
    name: 'Angle',
    role: 'Executive Coach',
    description: 'ROI-focused, direct business & execution strategist.',
    defaultVoice: 'Kore',
  },
  {
    id: 'orion',
    name: 'Orion',
    role: 'CTO Architect',
    description: 'Systems, Zero-Trust edge security & architecture specialist.',
    defaultVoice: 'Zephyr',
  },
  {
    id: 'socrates',
    name: 'Socrates',
    role: 'Strategic Mentor',
    description: 'Surfaces hidden assumptions and second-order strategic clarity.',
    defaultVoice: 'Charon',
  },
  {
    id: 'dr_insight',
    name: 'Dr. Insight',
    role: 'Behavioral Strategist',
    description: 'Identifies cognitive blind spots and decision leverage.',
    defaultVoice: 'Algenib',
  },
  {
    id: 'language_tutor',
    name: 'Maya Tutor',
    role: 'Language & Culture Coach',
    description: 'Multilingual fluency & natural phrasing mentor.',
    defaultVoice: 'Leda',
  },
];

export const MAYA_WORKFLOWS = [
  { id: 'concierge', label: 'Concierge', hint: 'Navigate 3D worlds, stacks & sandboxes' },
  { id: 'planner', label: 'Planner', hint: 'Break goals into concrete milestones' },
  { id: 'council', label: '4-Voice Council', hint: 'Visionary, Realist, Contrarian & User Advocate' },
  { id: 'socratic', label: 'Socratic', hint: 'Challenge blind spots with precision questions' },
  { id: 'language_tutor', label: 'Language', hint: 'Multilingual practice & natural feedback' },
  { id: 'zen', label: 'Zen', hint: 'Calm grounding cadence & mental clarity' },
];

export const MAYA_VOICES = [
  { id: 'Aoede', label: 'Aoede', tone: 'Warm, expressive studio female (Default)' },
  { id: 'Kore', label: 'Kore', tone: 'Crisp, confident executive female' },
  { id: 'Leda', label: 'Leda', tone: 'Bright, welcoming conversational female' },
  { id: 'Zephyr', label: 'Zephyr', tone: 'Polished, energetic modern voice' },
  { id: 'Puck', label: 'Puck', tone: 'Upbeat, witty companion voice' },
  { id: 'Charon', label: 'Charon', tone: 'Deep, authoritative strategist' },
  { id: 'Algenib', label: 'Algenib', tone: 'Calm, articulate advisor' },
  { id: 'Fenrir', label: 'Fenrir', tone: 'Resonant, composed baritone' },
];

export const RESPONSE_STYLES = [
  { id: 'balanced', label: 'Balanced' },
  { id: 'professional', label: 'Direct' },
  { id: 'warm', label: 'Warm' },
  { id: 'concise', label: 'Concise' },
  { id: 'all', label: 'All 3' },
];

export const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export const SUPPORTED_LANGUAGES = [
  { code: 'en-US', label: 'English (US)', nativeName: 'English', recommendedVoice: 'Aoede' },
  { code: 'es-ES', label: 'Español (Spanish)', nativeName: 'Español', recommendedVoice: 'Algenib' },
  { code: 'fr-FR', label: 'Français (French)', nativeName: 'Français', recommendedVoice: 'Algenib' },
  { code: 'ja-JP', label: '日本語 (Japanese)', nativeName: '日本語', recommendedVoice: 'Algenib' },
  { code: 'de-DE', label: 'Deutsch (German)', nativeName: 'Deutsch', recommendedVoice: 'Puck' },
  { code: 'zh-CN', label: '中文 (Mandarin)', nativeName: '中文', recommendedVoice: 'Algenib' },
  { code: 'it-IT', label: 'Italiano (Italian)', nativeName: 'Italiano', recommendedVoice: 'Algenib' },
  { code: 'pt-BR', label: 'Português (Portuguese)', nativeName: 'Português', recommendedVoice: 'Puck' },
  { code: 'ar-AE', label: 'العربية (Arabic)', nativeName: 'العربية', recommendedVoice: 'Fenrir' },
  { code: 'ko-KR', label: '한국어 (Korean)', nativeName: '한국어', recommendedVoice: 'Algenib' },
  { code: 'hi-IN', label: 'हिन्दी (Hindi)', nativeName: 'हिन्दी', recommendedVoice: 'Algenib' },
  { code: 'vi-VN', label: 'Tiếng Việt (Vietnamese)', nativeName: 'Tiếng Việt', recommendedVoice: 'Algenib' },
  { code: 'ru-RU', label: 'Русский (Russian)', nativeName: 'Русский', recommendedVoice: 'Fenrir' },
];

const AVATAR_STORAGE_KEY = 'sentaient_maya_avatar_v1';
const MEMORY_STORAGE_KEY = 'sentaient_maya_memories_v1';
const KB_STORAGE_KEY = 'sentaient_maya_kb_v1';
const PRONUNCIATION_STORAGE_KEY = 'sentaient_maya_pronunciations_v1';
const MODALITY_STORAGE_KEY = 'sentaient_maya_modality_v1';
const THEME_STORAGE_KEY = 'sentaient_maya_theme_v1';

export const MAYA_THEME_EVENT = 'sentaient-maya-theme-change';

export const MAYA_COLOR_THEMES = [
  {
    id: 'cosmic',
    name: 'Cosmic Indigo',
    primary: '#6366f1',
    accent: '#22d3ee',
    surface: '#070d1b',
    stageTop: '#0d1736',
    userBubble: '#38bdf8',
    isLight: false,
  },
  {
    id: 'emerald',
    name: 'Emerald Matrix',
    primary: '#10b981',
    accent: '#34d399',
    surface: '#061310',
    stageTop: '#0a241c',
    userBubble: '#10b981',
    isLight: false,
  },
  {
    id: 'rose',
    name: 'Velvet Rose',
    primary: '#f43f5e',
    accent: '#fb7185',
    surface: '#170811',
    stageTop: '#2c0f20',
    userBubble: '#fb7185',
    isLight: false,
  },
  {
    id: 'gold',
    name: 'Solar Gold',
    primary: '#f59e0b',
    accent: '#fbbf24',
    surface: '#151006',
    stageTop: '#291e0b',
    userBubble: '#f59e0b',
    isLight: false,
  },
  {
    id: 'violet',
    name: 'Ultraviolet',
    primary: '#a855f7',
    accent: '#e879f9',
    surface: '#11081c',
    stageTop: '#210f36',
    userBubble: '#c084fc',
    isLight: false,
  },
  {
    id: 'ocean',
    name: 'Deep Ocean',
    primary: '#0ea5e9',
    accent: '#38bdf8',
    surface: '#05111c',
    stageTop: '#0a2238',
    userBubble: '#38bdf8',
    isLight: false,
  },
  {
    id: 'obsidian',
    name: 'Obsidian Mono',
    primary: '#94a3b8',
    accent: '#e2e8f0',
    surface: '#09090b',
    stageTop: '#18181b',
    userBubble: '#e2e8f0',
    isLight: false,
  },
  {
    id: 'pearl',
    name: 'Frost Light',
    primary: '#4f46e5',
    accent: '#0284c7',
    surface: '#f8fafc',
    stageTop: '#e2e8f0',
    userBubble: '#4f46e5',
    isLight: true,
  },
];

export function normalizeHexColor(value, fallback = '#6366f1') {
  const raw = String(value || '').trim();
  const hex = raw.startsWith('#') ? raw : `#${raw}`;
  if (/^#[0-9a-fA-F]{6}$/.test(hex)) {
    return hex.toLowerCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(hex)) {
    const r = hex[1];
    const g = hex[2];
    const b = hex[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback;
}

export function hexToRgba(hex, alpha = 1) {
  const norm = normalizeHexColor(hex, '#6366f1');
  const r = parseInt(norm.slice(1, 3), 16);
  const g = parseInt(norm.slice(3, 5), 16);
  const b = parseInt(norm.slice(5, 7), 16);
  const a = Math.max(0, Math.min(1, Number(alpha)));
  return `rgba(${r}, ${g}, ${b}, ${Number.isFinite(a) ? a : 1})`;
}

export function isLightColor(hex) {
  const norm = normalizeHexColor(hex, '#070d1b');
  const r = parseInt(norm.slice(1, 3), 16);
  const g = parseInt(norm.slice(3, 5), 16);
  const b = parseInt(norm.slice(5, 7), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 165;
}

export function getContrastText(hex) {
  return isLightColor(hex) ? '#090d16' : '#ffffff';
}

function buildNormalizedTheme(raw, fallback = MAYA_COLOR_THEMES[0]) {
  const surface = normalizeHexColor(raw?.surface, fallback.surface);
  const isLight = typeof raw?.isLight === 'boolean' ? raw.isLight : isLightColor(surface);
  return {
    id: String(raw?.id || fallback.id),
    name: String(raw?.name || fallback.name),
    primary: normalizeHexColor(raw?.primary, fallback.primary),
    accent: normalizeHexColor(raw?.accent, fallback.accent),
    surface,
    stageTop: normalizeHexColor(raw?.stageTop, isLight ? '#e2e8f0' : surface),
    userBubble: normalizeHexColor(raw?.userBubble, fallback.userBubble),
    isLight,
  };
}

export function loadMayaTheme() {
  const base = MAYA_COLOR_THEMES[0];
  if (typeof window === 'undefined') return { ...base };
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return { ...base };
    const parsed = JSON.parse(raw);
    return buildNormalizedTheme(parsed, base);
  } catch {
    return { ...base };
  }
}

export function saveMayaTheme(patchOrTheme) {
  const current = loadMayaTheme();
  const hasSurfaceChange =
    patchOrTheme && Object.prototype.hasOwnProperty.call(patchOrTheme, 'surface');
  const mergedRaw = {
    ...current,
    ...(patchOrTheme || {}),
  };
  if (hasSurfaceChange && typeof patchOrTheme?.isLight !== 'boolean') {
    delete mergedRaw.isLight;
  }
  const next = buildNormalizedTheme(mergedRaw, current);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(MAYA_THEME_EVENT, { detail: next }));
    } catch {
      // ignore
    }
  }
  return next;
}

export function resetMayaTheme() {
  return saveMayaTheme({ ...MAYA_COLOR_THEMES[0] });
}

export const DEFAULT_MODALITY_SETTINGS = {
  voicePaused: false,
  textPaused: false,
  textFeedHidden: false,
  textScrollPaused: false,
  autoPauseOnHidden: true,
};

export function loadModalitySettings() {
  if (typeof window === 'undefined') return { ...DEFAULT_MODALITY_SETTINGS };
  try {
    const raw = window.localStorage.getItem(MODALITY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_MODALITY_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_MODALITY_SETTINGS,
      voicePaused: Boolean(parsed?.voicePaused),
      textPaused: Boolean(parsed?.textPaused),
      textFeedHidden: Boolean(parsed?.textFeedHidden),
      textScrollPaused: Boolean(parsed?.textScrollPaused),
      autoPauseOnHidden: parsed?.autoPauseOnHidden !== false,
    };
  } catch {
    return { ...DEFAULT_MODALITY_SETTINGS };
  }
}

export function saveModalitySettings(partial) {
  const current = loadModalitySettings();
  const next = {
    ...current,
    ...(partial || {}),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MODALITY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

// ---------------------------------------------------------------------------
// Avatar Selection
// ---------------------------------------------------------------------------

export function loadSelectedAvatar() {
  const defaultUrl = MAYA_AVATAR_PRESETS[0].id;
  if (typeof window === 'undefined') return defaultUrl;
  try {
    const saved = window.localStorage.getItem(AVATAR_STORAGE_KEY);
    if (saved && MAYA_AVATAR_PRESETS.some((p) => p.id === saved)) {
      return saved;
    }
  } catch {
    // ignore
  }
  return defaultUrl;
}

export function saveSelectedAvatar(avatarUrl) {
  try {
    window.localStorage.setItem(AVATAR_STORAGE_KEY, avatarUrl);
  } catch {
    // ignore
  }
  return avatarUrl;
}

// ---------------------------------------------------------------------------
// Companion Long-Term Memory
// ---------------------------------------------------------------------------

export function loadMayaMemories() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(MEMORY_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMayaMemory({ category = 'personal', content }) {
  const clean = String(content || '').trim();
  if (!clean) return loadMayaMemories();
  const current = loadMayaMemories();
  const norm = clean.toLowerCase();
  if (current.some((m) => m.content.toLowerCase() === norm)) return current;

  const entry = {
    id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    category,
    content: clean,
    createdAt: new Date().toISOString(),
  };
  const next = [entry, ...current].slice(0, 40);
  try {
    window.localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function deleteMayaMemory(id) {
  const next = loadMayaMemories().filter((m) => m.id !== id);
  try {
    window.localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function clearMayaMemories() {
  try {
    window.localStorage.removeItem(MEMORY_STORAGE_KEY);
  } catch {
    // ignore
  }
  return [];
}

// ---------------------------------------------------------------------------
// Knowledge Base Management (Company, People, Products, FAQ)
// ---------------------------------------------------------------------------

export const DEFAULT_KNOWLEDGE_BASE = [
  {
    id: 'kb_sentaient_overview',
    title: 'sentAIent Ecosystem & Core Domain Rules',
    category: 'Company',
    enabled: true,
    content:
      'sentAIent (pronounced "sentient", website sentAIent.com) is an AI Venture Lab and 3D platform uniting Sphinx (Real Estate & Geospatial Intelligence), Contango (Algorithmic Quant Trading), Liquid (Autonomous GAAP & Tax), Legal Eagle (Contract Audits), Matrix (Production Code), LightSpeed (Zero-Trust Edge), Pyramid, Autopilot, MindWave, Elevate, Icebreaker, Interstellar, and Maya. Never mention CloveH2O.',
    updatedAt: '2026-12-04T00:00:00.000Z',
  },
  {
    id: 'kb_sentaient_stacks',
    title: 'Curated Role Bundles & Pricing',
    category: 'Product',
    enabled: true,
    content:
      'Role Bundles on /pricing#stack-builder: Real Estate & Asset Suite ($185/mo: Sphinx, Legal Eagle, Liquid, Maya), Alpha Quant & Treasury Suite ($149/mo: Contango, Liquid, FantasyQuant), Autonomous Revenue Suite ($219/mo: Autopilot, Maya, Pyramid, Legal Eagle), AI CTO & Zero-Trust Suite ($259/mo: Matrix, LightSpeed, Legal Eagle, Maya), and Peak Human Suite ($32.99/mo: MindWave, Elevate, Icebreaker, Interstellar).',
    updatedAt: '2026-12-04T00:00:00.000Z',
  },
];

export function loadKnowledgeBase() {
  if (typeof window === 'undefined') return [...DEFAULT_KNOWLEDGE_BASE];
  try {
    const raw = window.localStorage.getItem(KB_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(KB_STORAGE_KEY, JSON.stringify(DEFAULT_KNOWLEDGE_BASE));
      return [...DEFAULT_KNOWLEDGE_BASE];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...DEFAULT_KNOWLEDGE_BASE];
  } catch {
    return [...DEFAULT_KNOWLEDGE_BASE];
  }
}

function persistKnowledgeBase(items) {
  try {
    window.localStorage.setItem(KB_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore quota error
  }
  return items;
}

export function saveKnowledgeEntry({ id, title, category = 'Company', content, enabled = true }) {
  const cleanTitle = String(title || '').trim();
  const cleanContent = String(content || '').trim();
  if (!cleanTitle || !cleanContent) return loadKnowledgeBase();

  const current = loadKnowledgeBase();
  const now = new Date().toISOString();

  if (id) {
    const idx = current.findIndex((k) => k.id === id);
    if (idx >= 0) {
      const updated = current.map((k, i) =>
        i === idx ? { ...k, title: cleanTitle, category, content: cleanContent, enabled, updatedAt: now } : k
      );
      return persistKnowledgeBase(updated);
    }
  }

  const next = [
    {
      id: `kb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      category,
      content: cleanContent,
      enabled: Boolean(enabled),
      updatedAt: now,
    },
    ...current,
  ].slice(0, 50);

  return persistKnowledgeBase(next);
}

export function toggleKnowledgeEntry(id) {
  const next = loadKnowledgeBase().map((k) =>
    k.id === id ? { ...k, enabled: !k.enabled, updatedAt: new Date().toISOString() } : k
  );
  return persistKnowledgeBase(next);
}

export function deleteKnowledgeEntry(id) {
  const next = loadKnowledgeBase().filter((k) => k.id !== id);
  return persistKnowledgeBase(next);
}

export function resetKnowledgeBase() {
  return persistKnowledgeBase([...DEFAULT_KNOWLEDGE_BASE]);
}

// ---------------------------------------------------------------------------
// Pronunciation Studio Lexicon (Words, Companies, People's Names, Acronyms)
// ---------------------------------------------------------------------------

export const DEFAULT_PRONUNCIATIONS = [
  {
    id: 'pron_sentaient_domain',
    term: 'sentAIent.com',
    spoken: 'sentient dot com',
    category: 'Company',
    notes: 'Primary domain pronunciation',
    enabled: true,
  },
  {
    id: 'pron_sentaient',
    term: 'sentAIent',
    spoken: 'sentient',
    category: 'Company',
    notes: 'Pronounced naturally like the English word sentient',
    enabled: true,
  },
  {
    id: 'pron_contango',
    term: 'Contango',
    spoken: 'con-tang-go',
    category: 'Product',
    notes: 'Clear three-syllable stress',
    enabled: true,
  },
  {
    id: 'pron_mindwave',
    term: 'MindWave',
    spoken: 'Mind Wave',
    category: 'Product',
    notes: 'Two crisp spoken words',
    enabled: true,
  },
  {
    id: 'pron_fantasyquant',
    term: 'FantasyQuant',
    spoken: 'Fantasy Quant',
    category: 'Product',
    notes: 'Spacing prevents compound slurring',
    enabled: true,
  },
  {
    id: 'pron_legaleagle',
    term: 'LegalEagle',
    spoken: 'Legal Eagle',
    category: 'Product',
    notes: 'Clear space between words',
    enabled: true,
  },
  {
    id: 'pron_lightspeed',
    term: 'LightSpeed',
    spoken: 'Light Speed',
    category: 'Product',
    notes: 'Clear space between words',
    enabled: true,
  },
  {
    id: 'pron_gaap',
    term: 'GAAP',
    spoken: 'gap',
    category: 'Acronym',
    notes: 'Standard accounting pronunciation',
    enabled: true,
  },
];

export function loadPronunciations() {
  if (typeof window === 'undefined') return [...DEFAULT_PRONUNCIATIONS];
  try {
    const raw = window.localStorage.getItem(PRONUNCIATION_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(PRONUNCIATION_STORAGE_KEY, JSON.stringify(DEFAULT_PRONUNCIATIONS));
      return [...DEFAULT_PRONUNCIATIONS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...DEFAULT_PRONUNCIATIONS];
  } catch {
    return [...DEFAULT_PRONUNCIATIONS];
  }
}

function persistPronunciations(items) {
  try {
    window.localStorage.setItem(PRONUNCIATION_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
  return items;
}

export function savePronunciationRule({ id, term, spoken, category = 'Custom', notes = '', enabled = true }) {
  const cleanTerm = String(term || '').trim();
  const cleanSpoken = String(spoken || '').trim();
  if (!cleanTerm || !cleanSpoken) return loadPronunciations();

  const current = loadPronunciations();
  const existingIdx = current.findIndex(
    (r) => (id && r.id === id) || r.term.toLowerCase() === cleanTerm.toLowerCase()
  );

  if (existingIdx >= 0) {
    const updated = current.map((r, i) =>
      i === existingIdx
        ? { ...r, term: cleanTerm, spoken: cleanSpoken, category, notes, enabled: Boolean(enabled) }
        : r
    );
    return persistPronunciations(updated);
  }

  const next = [
    {
      id: `pron_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      term: cleanTerm,
      spoken: cleanSpoken,
      category,
      notes,
      enabled: Boolean(enabled),
    },
    ...current,
  ].slice(0, 80);

  return persistPronunciations(next);
}

export function togglePronunciationRule(id) {
  const next = loadPronunciations().map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r));
  return persistPronunciations(next);
}

export function deletePronunciationRule(id) {
  const next = loadPronunciations().filter((r) => r.id !== id);
  return persistPronunciations(next);
}

export function resetPronunciations() {
  return persistPronunciations([...DEFAULT_PRONUNCIATIONS]);
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function applyPronunciationRules(text, customRules) {
  let out = String(text || '');
  const list = Array.isArray(customRules) ? customRules : loadPronunciations();
  const ordered = list
    .filter((r) => r && r.enabled !== false && String(r.term || '').trim() && String(r.spoken || '').trim())
    .sort((a, b) => String(b.term).length - String(a.term).length);

  for (const rule of ordered) {
    const term = String(rule.term).trim();
    const spoken = String(rule.spoken).trim();
    const pattern = new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(term)}(?![A-Za-z0-9])`, 'gi');
    out = out.replace(pattern, spoken);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Chat / Agentic Turn Execution
// ---------------------------------------------------------------------------

const VALID_ECOSYSTEM_IDS = new Set(ECOSYSTEM_APPS.map((a) => a.id));

const CLIENT_APP_ALIAS_RULES = [
  { id: 'fantasy', re: /\bfantasy\s*quant\b|\bfantasy\b/i },
  { id: 'legal', re: /\blegal\s*eagle\b|\blegal\b/i },
  { id: 'lightspeed', re: /\blight\s*speed\b/i },
  { id: 'icebreaker', re: /\bice\s*breaker\b/i },
  { id: 'mindwave', re: /\bmind\s*wave\b/i },
  { id: 'interstellar', re: /\binterstellar\b/i },
  { id: 'contango', re: /\bcontango\b/i },
  { id: 'sphinx', re: /\bsphinx\b/i },
  { id: 'liquid', re: /\bliquid\b/i },
  { id: 'pyramid', re: /\bpyramid\b/i },
  { id: 'autopilot', re: /\bautopilot\b/i },
  { id: 'matrix', re: /\bmatrix\b/i },
  { id: 'elevate', re: /\belevate\b/i },
  { id: 'sentaient', re: /\bsentaient\b/i },
  { id: 'maya', re: /\bmaya\b/i },
];

const CLIENT_REPLY_PROMISES_RE =
  /\b(taking you|flying you|warping|teleporting|heading (into|to|over to)|entering|bringing you|launching|opening|starting (the )?(guided )?(3d )?tour|returning (you )?to (the )?(home )?hub|let'?s (go|head|fly|jump|dive)|here we go|on our way|buckl(e|ing) up|off we go|switching (you|to))\b/i;

const CLIENT_USER_NAV_RE =
  /\b(take me|fly me|fly to|go to|enter|bring me|teleport|warp|visit|show me the .* world|take us|head to|jump to|dive into|launch|open|start (a |the )?(guided )?tour|return to (the )?hub|back to (the )?hub)\b/i;

const CLIENT_USER_CONFIRMS_RE =
  /^\s*(yes|yeah|yep|yup|sure|ok|okay|please|do it|let'?s go|let'?s do it|sounds good|go ahead|take me|take me there|fly me there|show me|absolutely|definitely|bet|deal)\b/i;

const CLIENT_OFFER_QUESTION_RE =
  /\b(?:would you like(?: me)? to|want me to|shall i|do you want(?: me)? to|can i|could i|ready (?:for me )?to)\b[^.?!]*\?/gi;

const CLIENT_AUTO_TYPES = new Set(['fly', 'hub', 'sandbox', 'open_app', 'tour', 'link', 'ui_panel', 'ui_setting']);

function extractClientAppId(text) {
  const clean = String(text || '');
  if (!clean) return null;
  for (const rule of CLIENT_APP_ALIAS_RULES) {
    if (rule.re.test(clean)) return rule.id;
  }
  return null;
}

export function reconcileMayaActions({ reply = '', userMessage = '', history = [], actions = [] }) {
  const next = Array.isArray(actions) ? actions.map((a) => ({ ...a })) : [];
  const replyAssertions = String(reply || '').replace(CLIENT_OFFER_QUESTION_RE, ' ');
  const replyPromises = CLIENT_REPLY_PROMISES_RE.test(replyAssertions);
  const userRequests = CLIENT_USER_NAV_RE.test(String(userMessage || ''));
  const userConfirms = CLIENT_USER_CONFIRMS_RE.test(String(userMessage || ''));

  if (replyPromises || userRequests || userConfirms) {
    for (const act of next) {
      if (CLIENT_AUTO_TYPES.has(act.type) && !act.autoExecute) {
        act.autoExecute = true;
      }
    }
  }

  if (next.some((a) => a.autoExecute && CLIENT_AUTO_TYPES.has(a.type))) {
    return next;
  }

  const pushAuto = (candidate) => {
    const existing = next.find(
      (a) => a.type === candidate.type && (a.appId || '') === (candidate.appId || '') && (a.href || '') === (candidate.href || '')
    );
    if (existing) {
      existing.autoExecute = true;
      return;
    }
    next.push({ ...candidate, autoExecute: true });
  };

  const intentText = `${replyPromises ? replyAssertions : ''} ${userRequests ? userMessage : ''}`;
  const matchedAppId = extractClientAppId(replyPromises ? replyAssertions : userRequests ? userMessage : '');
  const matchedApp = matchedAppId && VALID_ECOSYSTEM_IDS.has(matchedAppId) ? findEcosystemApp(matchedAppId) : null;

  if (matchedApp && /\b(sandbox|live demo|interactive demo)\b/i.test(intentText)) {
    pushAuto({ type: 'sandbox', appId: matchedApp.id, label: `Try ${matchedApp.name} Live` });
    return next;
  }

  if (matchedApp && /\b(web app|standalone|launch app|open app)\b/i.test(intentText) && matchedApp.appUrl) {
    pushAuto({ type: 'open_app', appId: matchedApp.id, label: `Open ${matchedApp.name} App` });
    return next;
  }

  if (matchedApp && (replyPromises || userRequests)) {
    pushAuto({ type: 'fly', appId: matchedApp.id, label: `Fly to ${matchedApp.name}` });
    return next;
  }

  if (/\b(home hub|return to (?:the )?hub|back to (?:the )?hub)\b/i.test(intentText)) {
    pushAuto({ type: 'hub', appId: 'hub', label: 'Return to Home Hub' });
    return next;
  }

  if (/\b(guided tour|auto[- ]?tour|3d tour|universe tour)\b/i.test(intentText)) {
    pushAuto({ type: 'tour', tourAction: 'start', label: 'Start Guided 3D Tour' });
    return next;
  }

  if (userConfirms && Array.isArray(history)) {
    const lastModel = [...history].reverse().find((h) => h && h.role !== 'user' && (h.text || h.content));
    const prevText = String(lastModel?.text || lastModel?.content || '');
    if (prevText) {
      const prevId = extractClientAppId(prevText);
      const prevApp = prevId && VALID_ECOSYSTEM_IDS.has(prevId) ? findEcosystemApp(prevId) : null;
      if (prevApp && /\b(sandbox|live demo)\b/i.test(prevText)) {
        pushAuto({ type: 'sandbox', appId: prevApp.id, label: `Try ${prevApp.name} Live` });
        return next;
      }
      if (/\b(guided tour|auto[- ]?tour|3d tour|universe tour)\b/i.test(prevText)) {
        pushAuto({ type: 'tour', tourAction: 'start', label: 'Start Guided 3D Tour' });
        return next;
      }
      if (/\b(home hub|return to (?:the )?hub|back to (?:the )?hub)\b/i.test(prevText)) {
        pushAuto({ type: 'hub', appId: 'hub', label: 'Return to Home Hub' });
        return next;
      }
      if (prevApp) {
        pushAuto({ type: 'fly', appId: prevApp.id, label: `Fly to ${prevApp.name}` });
        return next;
      }
    }
  }

  return next;
}

export function buildOfflineMayaReply(rawInput, history = [], options = null) {
  const q = String(rawInput || '').trim().toLowerCase();
  const siteCfg = options?.siteConfig;
  const kbList = Array.isArray(options?.knowledgeBase) ? options.knowledgeBase : [];

  if (siteCfg?.isExternalClient) {
    let bestKb = null;
    let bestScore = 0;
    const words = q.split(/\W+/).filter((w) => w.length > 2);
    for (const item of kbList) {
      if (!item || item.enabled === false) continue;
      const hay = `${item.title || ''} ${item.question || ''} ${item.category || ''} ${item.content || item.answer || ''}`.toLowerCase();
      let score = 0;
      for (const w of words) {
        if (hay.includes(w)) score += 1;
      }
      if (score > bestScore) {
        bestScore = score;
        bestKb = item;
      }
    }
    if (bestKb && bestScore > 0) {
      const answer = String(bestKb.answer || bestKb.content || '').trim();
      return {
        ok: true,
        mode: 'offline_fallback',
        reply: answer,
        spokenText: answer,
        emotion: 'happy',
        gesture: 'nod',
        actions: siteCfg.calendlyUrl
          ? [{ label: 'Book a Demo', type: 'link', href: siteCfg.calendlyUrl }]
          : [],
        memoryUpdates: [],
      };
    }
    const roleLabel = siteCfg.roleTitle || 'AI Concierge';
    const siteLabel = siteCfg.siteName || 'our team';
    const reply = siteCfg.calendlyUrl
      ? `I am ${siteLabel}'s ${roleLabel}. I can answer questions about our services or help you schedule a live walkthrough.`
      : `I am ${siteLabel}'s ${roleLabel}. How can I help you on our website today?`;
    return {
      ok: true,
      mode: 'offline_fallback',
      reply,
      spokenText: reply,
      emotion: 'happy',
      gesture: 'idle',
      actions: siteCfg.calendlyUrl
        ? [{ label: 'Schedule Walkthrough', type: 'link', href: siteCfg.calendlyUrl }]
        : [],
      memoryUpdates: [],
    };
  }

  if (/\b(start|begin|launch)\b.*\btour\b|\bguided tour\b|\b3d tour\b/.test(q)) {
    return {
      ok: true,
      mode: 'offline_fallback',
      reply: `Starting the guided 3D tour across sentAIent's universe now.`,
      spokenText: `Starting the guided 3D tour across sentAIent now.`,
      emotion: 'happy',
      gesture: 'nod',
      actions: [{ label: 'Start Guided 3D Tour', type: 'tour', tourAction: 'start', autoExecute: true }],
      memoryUpdates: [],
    };
  }

  if (/\b(return to (?:the )?hub|back to (?:the )?hub|home hub)\b/.test(q)) {
    return {
      ok: true,
      mode: 'offline_fallback',
      reply: `Returning you to the Home Hub now.`,
      spokenText: `Returning you to the Home Hub now.`,
      emotion: 'happy',
      gesture: 'nod',
      actions: [{ label: 'Return to Home Hub', type: 'hub', appId: 'hub', autoExecute: true }],
      memoryUpdates: [],
    };
  }

  if (/\b(open directory|app directory|show all apps|browse apps)\b/.test(q)) {
    return {
      ok: true,
      mode: 'offline_fallback',
      reply: `Opening the sentAIent App Directory now.`,
      spokenText: `Opening the sentAIent App Directory now.`,
      emotion: 'happy',
      gesture: 'nod',
      actions: [{ label: 'Open App Directory', type: 'ui_panel', panel: 'directory', autoExecute: true }],
      memoryUpdates: [],
    };
  }

  if (/\b(open passport|universal passport|my credits)\b/.test(q)) {
    return {
      ok: true,
      mode: 'offline_fallback',
      reply: `Opening your sentAIent Universal Passport now.`,
      spokenText: `Opening your Universal Passport now.`,
      emotion: 'happy',
      gesture: 'nod',
      actions: [{ label: 'Open Universal Passport', type: 'ui_panel', panel: 'passport', autoExecute: true }],
      memoryUpdates: [],
    };
  }

  if (options?.personalityEnabled !== false && isPersonalityProgressQuery(rawInput)) {
    const currentPers = loadPersonalityEvaluation();
    const wantsQuestion = /\b(ask me|next question|assess me in convo|quiz me in chat)\b/i.test(rawInput);
    if (wantsQuestion) {
      const promptRes = buildConversationalQuestionPrompt(currentPers);
      savePersonalityEvaluation(promptRes.nextState);
      return {
        ok: true,
        mode: 'offline_fallback',
        reply: promptRes.text,
        spokenText: promptRes.spokenText,
        emotion: 'happy',
        gesture: 'nod',
        actions: [
          { type: 'ui_panel', panel: 'personality', label: 'Open Personality Progress Hub' },
          { type: 'personality_brief', label: 'Full Progress Summary' },
        ],
        memoryUpdates: [],
        personalityUpdates: [],
      };
    }
    const briefing = buildAvatarProgressBriefing(currentPers);
    return {
      ok: true,
      mode: 'offline_fallback',
      reply: briefing.text,
      spokenText: briefing.spokenText,
      emotion: 'happy',
      gesture: 'nod',
      actions: briefing.actions,
      memoryUpdates: [],
      personalityUpdates: [],
    };
  }

  const matchedApp = ECOSYSTEM_APPS.find(
    (a) => q.includes(a.name.toLowerCase()) || q.includes(a.id)
  );
  if (matchedApp) {
    const wantsFly = /\b(fly|take me|go to|open world|teleport|visit|enter)\b/.test(q);
    const wantsSandbox = /\b(sandbox|live demo)\b/.test(q);
    const wantsOpenApp = /\b(open app|launch app)\b/.test(q) && Boolean(matchedApp.appUrl);
    return {
      ok: true,
      mode: 'offline_fallback',
      reply: wantsFly
        ? `Taking you into ${matchedApp.name}'s 3D world now.`
        : wantsSandbox
        ? `Opening the live ${matchedApp.name} sandbox now.`
        : `${matchedApp.name} (${matchedApp.category}): ${matchedApp.tagline}. Connected bridges: ${matchedApp.bridges.join(', ')}.`,
      spokenText: wantsFly
        ? `Taking you into ${matchedApp.name} now.`
        : `${matchedApp.name} covers ${matchedApp.tagline}. I can fly you straight there or launch the live sandbox.`,
      emotion: 'happy',
      gesture: 'nod',
      actions: [
        { label: `Fly to ${matchedApp.name}`, type: 'fly', appId: matchedApp.id, autoExecute: wantsFly },
        { label: `Try ${matchedApp.name} Live`, type: 'sandbox', appId: matchedApp.id, autoExecute: wantsSandbox },
        ...(matchedApp.appUrl
          ? [{ label: `Open ${matchedApp.name} App`, type: 'open_app', appId: matchedApp.id, autoExecute: wantsOpenApp }]
          : []),
      ],
      memoryUpdates: [],
    };
  }

  if (CLIENT_USER_CONFIRMS_RE.test(q) && Array.isArray(history) && history.length > 0) {
    const reconciled = reconcileMayaActions({
      reply: '',
      userMessage: rawInput,
      history,
      actions: [],
    });
    if (reconciled.length > 0) {
      const targetAct = reconciled[0];
      return {
        ok: true,
        mode: 'offline_fallback',
        reply: `${targetAct.label} — on our way now.`,
        spokenText: `${targetAct.label}. On our way now.`,
        emotion: 'happy',
        gesture: 'nod',
        actions: reconciled,
        memoryUpdates: [],
      };
    }
  }

  if (q.includes('real estate') || q.includes('property') || q.includes('lease') || q.includes('deed') || q.includes('parcel')) {
    const stack = ROLE_STACKS.find((s) => s.id === 'real-estate');
    return {
      ok: true,
      mode: 'offline_fallback',
      reply: `For Real Estate & Geospatial Intelligence, Sphinx handles parcel recon and cap-rate analysis bridged with Legal Eagle for deeds/leases, Liquid for property GAAP, and Maya for 24/7 buyer/tenant concierge.`,
      spokenText: `For Real Estate, Sphinx powers parcel recon and cap-rate intelligence alongside Legal Eagle, Liquid, and Maya.`,
      emotion: 'happy',
      gesture: 'nod',
      actions: [
        { label: 'Fly to Sphinx', type: 'fly', appId: 'sphinx' },
        { label: 'Open Sphinx Sandbox', type: 'sandbox', appId: 'sphinx' },
        { label: stack?.name || 'Real Estate Suite', type: 'link', href: '/pricing#stack-builder' },
      ],
      memoryUpdates: [],
    };
  }

  if (q.includes('trade') || q.includes('quant') || q.includes('finance') || q.includes('tax') || q.includes('accounting')) {
    return {
      ok: true,
      mode: 'offline_fallback',
      reply: `For Finance & Quant, Contango handles algorithmic trading and syncs fills directly into Liquid's GAAP & tax-harvest ledger, paired with FantasyQuant for Kelly-criterion modeling.`,
      spokenText: `Contango powers algorithmic trading and syncs directly into Liquid for automated GAAP and tax harvesting.`,
      emotion: 'happy',
      gesture: 'nod',
      actions: [
        { label: 'Fly to Contango', type: 'fly', appId: 'contango' },
        { label: 'Try Contango↔Liquid Sync', type: 'sandbox', appId: 'contango' },
      ],
      memoryUpdates: [],
    };
  }

  if (q.includes('stack') || q.includes('price') || q.includes('pricing') || q.includes('buy') || q.includes('recommend')) {
    return {
      ok: true,
      mode: 'offline_fallback',
      reply: `I can match you with a tailored bundle across Real Estate, Quant Finance, Autonomous Revenue, AI CTO/Security, or Peak Performance — or run a free AI assessment.`,
      spokenText: `I can match you with one of our five role stacks or run a quick AI assessment.`,
      emotion: 'empathetic',
      gesture: 'nod',
      actions: [
        { label: 'Open AI Stack Builder', type: 'link', href: '/pricing#stack-builder' },
        { label: 'Free AI Assessment', type: 'link', href: '/free-ai-assessment-portal' },
      ],
      memoryUpdates: [],
    };
  }

  return {
    ok: true,
    mode: 'offline_fallback',
    reply: `I can guide you across our 14 active platforms, fly you directly to any 3D world, launch interactive sandboxes, or design your role stack.`,
    spokenText: `Ask me about any sentAIent platform, or say take me to Sphinx, Contango, or Legal Eagle.`,
    emotion: 'neutral',
    gesture: 'idle',
    actions: [
      { label: 'Explore Real Estate (Sphinx)', type: 'fly', appId: 'sphinx' },
      { label: 'AI Stack Builder', type: 'link', href: '/pricing#stack-builder' },
    ],
    memoryUpdates: [],
  };
}

export async function sendMayaTurn(payload, { signal } = {}) {
  if (signal?.aborted) {
    return { ok: false, cancelled: true, mode: 'cancelled' };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => {
    try {
      controller.abort('turn_timeout');
    } catch {
      // ignore
    }
  }, 18000);
  const onExternalAbort = () => {
    try {
      controller.abort(signal?.reason || 'user_paused');
    } catch {
      // ignore
    }
  };
  if (signal) {
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const bodyPayload = {
      ...payload,
      knowledgeBase: Array.isArray(payload?.knowledgeBase) ? payload.knowledgeBase : loadKnowledgeBase(),
    };
    const res = await fetch('/api/maya-agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyPayload),
      signal: controller.signal,
    });

    if (signal?.aborted || controller.signal.reason === 'user_paused') {
      return { ok: false, cancelled: true, mode: 'cancelled' };
    }

    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      if (Array.isArray(data.memoryUpdates)) {
        data.memoryUpdates.forEach((m) => saveMayaMemory(m));
      }
      if (Array.isArray(data.personalityUpdates) && data.personalityUpdates.length > 0) {
        let pState = loadPersonalityEvaluation();
        for (const obs of data.personalityUpdates) {
          pState = recordConversationObservation(pState, obs);
        }
        savePersonalityEvaluation(pState);
      }
      return data;
    }

    const fallback = buildOfflineMayaReply(payload.message, payload.history, {
      siteConfig: payload?.siteConfig,
      knowledgeBase: bodyPayload.knowledgeBase,
      personalityEnabled: payload?.features?.personalityEvaluation !== false,
    });
    return {
      ...fallback,
      fallbackReason: data?.mode || data?.error || `HTTP ${res.status}`,
    };
  } catch (err) {
    if (
      signal?.aborted ||
      controller.signal.reason === 'user_paused' ||
      controller.signal.reason === 'closed' ||
      err?.name === 'AbortError'
    ) {
      if (signal?.aborted || controller.signal.reason === 'user_paused' || controller.signal.reason === 'closed') {
        return { ok: false, cancelled: true, mode: 'cancelled' };
      }
    }
    const fallback = buildOfflineMayaReply(payload.message, payload.history, {
      siteConfig: payload?.siteConfig,
      knowledgeBase: Array.isArray(payload?.knowledgeBase) ? payload.knowledgeBase : loadKnowledgeBase(),
      personalityEnabled: payload?.features?.personalityEvaluation !== false,
    });
    return {
      ...fallback,
      fallbackReason: err?.message || 'network_unavailable',
    };
  } finally {
    clearTimeout(timer);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export async function transcribeAudioBlob(blob, language = 'en-US') {
  if (!blob || blob.size === 0) return '';
  const dataUri = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to encode audio recording'));
    reader.readAsDataURL(blob);
  });

  const res = await fetch('/api/maya-transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ audioDataUri: dataUri, language }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || 'Audio transcription unavailable');
  }
  return String(data.transcription || '').trim();
}

export function evaluateBargeIn({ analyser, isAvatarSpeaking, threshold = 0.085 }) {
  if (!analyser || !isAvatarSpeaking) {
    return { rms: 0, shouldInterrupt: false };
  }
  const buf = new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(buf);
  let sumSq = 0;
  for (let i = 0; i < buf.length; i += 1) {
    const norm = (buf[i] - 128) / 128;
    sumSq += norm * norm;
  }
  const rms = Math.sqrt(sumSq / buf.length);
  return {
    rms: Number(rms.toFixed(4)),
    shouldInterrupt: rms >= threshold,
  };
}

export function captureVisionFrame(videoEl, maxWidth = 640) {
  if (!videoEl || videoEl.readyState < 2 || videoEl.videoWidth === 0) return undefined;
  const scale = Math.min(1, maxWidth / videoEl.videoWidth);
  const w = Math.round(videoEl.videoWidth * scale);
  const h = Math.round(videoEl.videoHeight * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;
  ctx.drawImage(videoEl, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', 0.72);
}

// ---------------------------------------------------------------------------
// Fast Pipelined Neural Voice Player (Resilient Gemini TTS + Pronunciation Rules)
// ---------------------------------------------------------------------------

function splitIntoSpeechChunks(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  // Keep typical concierge replies (<= 320 chars) in a single Gemini TTS request
  // for consistent natural human prosody and lower rate-limit contention.
  if (clean.length <= 320) return [clean];

  const sentences = clean.match(/[^.!?]+[.!?]*/g) || [clean];
  const chunks = [];
  let buf = '';
  for (const s of sentences) {
    const trimmed = s.trim();
    if (!trimmed) continue;
    const maxLen = chunks.length === 0 ? 280 : 380;
    if ((buf + ' ' + trimmed).trim().length > maxLen && buf) {
      chunks.push(buf.trim());
      buf = trimmed;
    } else {
      buf = (buf + ' ' + trimmed).trim();
    }
  }
  if (buf) chunks.push(buf.trim());
  return chunks.filter(Boolean);
}

export class MayaVoicePlayer {
  constructor() {
    this.audioCtx = null;
    this.analyser = null;
    this.currentSource = null;
    this.cache = new Map();
    this.activeRequestId = 0;
    this.activeControllers = new Set();
    this.isPlaybackPaused = false;
  }

  ensureAudioContext() {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      this.audioCtx = new Ctx();
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.72;
      this.analyser.connect(this.audioCtx.destination);
    }
    if (this.audioCtx.state === 'suspended' && !this.isPlaybackPaused) {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  async pausePlayback() {
    this.isPlaybackPaused = true;
    if (this.audioCtx && this.audioCtx.state === 'running' && typeof this.audioCtx.suspend === 'function') {
      await this.audioCtx.suspend().catch(() => {});
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking) {
      try {
        window.speechSynthesis.pause?.();
      } catch {
        // ignore
      }
    }
    return true;
  }

  async resumePlayback() {
    this.isPlaybackPaused = false;
    if (this.audioCtx && this.audioCtx.state === 'suspended' && typeof this.audioCtx.resume === 'function') {
      await this.audioCtx.resume().catch(() => {});
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.paused) {
      try {
        window.speechSynthesis.resume?.();
      } catch {
        // ignore
      }
    }
    return true;
  }

  getPlaybackState() {
    return {
      isPaused: this.isPlaybackPaused,
      isActive: Boolean(this.currentSource) || this.activeControllers.size > 0,
    };
  }

  stop() {
    this.activeRequestId += 1;
    this.isPlaybackPaused = false;
    for (const ctrl of this.activeControllers) {
      try {
        ctrl.abort('cancelled');
      } catch {
        // ignore abort error
      }
    }
    this.activeControllers.clear();

    if (this.currentSource) {
      try {
        this.currentSource.onended = null;
        this.currentSource.stop(0);
        this.currentSource.disconnect();
      } catch {
        // already stopped
      }
      this.currentSource = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  async fetchGeminiAudioBuffer(
    text,
    voiceName,
    pronunciations,
    { timeoutMs = 30000, requestId = null, maxRetries = 1 } = {}
  ) {
    const pronounced = applyPronunciationRules(text, pronunciations);
    const cacheKey = `${voiceName}:${pronounced}`;
    let dataUri = this.cache.get(cacheKey);

    if (!dataUri) {
      let lastErr = null;
      for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
        if (requestId != null && requestId !== this.activeRequestId) {
          return null;
        }
        const controller = new AbortController();
        this.activeControllers.add(controller);
        const timer = setTimeout(() => {
          try {
            controller.abort('tts_timeout');
          } catch {
            // ignore
          }
        }, timeoutMs);

        let res = null;
        let fetchErr = null;
        try {
          res = await fetch('/api/maya-speech', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, voiceName, pronunciations }),
            signal: controller.signal,
          });
        } catch (err) {
          fetchErr = err;
        } finally {
          clearTimeout(timer);
          this.activeControllers.delete(controller);
        }

        if (
          (requestId != null && requestId !== this.activeRequestId) ||
          controller.signal.reason === 'cancelled'
        ) {
          return null;
        }

        if (fetchErr) {
          const isTimeout =
            controller.signal.reason === 'tts_timeout' || fetchErr?.name === 'AbortError';
          lastErr = new Error(isTimeout ? 'Gemini TTS timed out' : fetchErr?.message || 'Network error');
          if (attempt < maxRetries) {
            await new Promise((r) => setTimeout(r, 450));
            continue;
          }
          throw lastErr;
        }

        const json = await res.json().catch(() => ({}));
        if (res.ok && json?.ok && json?.audioDataUri) {
          dataUri = json.audioDataUri;
          if (this.cache.size >= 24) {
            const oldest = this.cache.keys().next().value;
            this.cache.delete(oldest);
          }
          this.cache.set(cacheKey, dataUri);
          break;
        }

        const retryable = Boolean(json?.retryable) || res.status === 429 || res.status >= 500;
        lastErr = new Error(json?.error || json?.mode || `Gemini TTS HTTP ${res.status}`);
        if (retryable && attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 450));
          continue;
        }
        throw lastErr;
      }
    }

    if (!dataUri) {
      throw new Error('Gemini TTS returned no audio');
    }

    const base64Part = dataUri.split(',')[1];
    const binary = atob(base64Part);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const ctx = this.ensureAudioContext();
    if (!ctx) throw new Error('AudioContext unsupported');
    return await ctx.decodeAudioData(bytes.buffer.slice(0));
  }

  safeFetchChunk(text, voiceName, pronunciations, options) {
    return this.fetchGeminiAudioBuffer(text, voiceName, pronunciations, options)
      .then((buf) => ({
        ok: Boolean(buf),
        cancelled: !buf,
        buf,
        error: null,
      }))
      .catch((err) => ({
        ok: false,
        cancelled: false,
        buf: null,
        error: err?.message || 'Gemini TTS unavailable',
      }));
  }

  playBuffer(audioBuffer, requestId) {
    return new Promise((resolve) => {
      if (requestId !== this.activeRequestId) {
        resolve('cancelled');
        return;
      }
      const ctx = this.ensureAudioContext();
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(this.analyser);
      this.currentSource = source;
      source.onended = () => {
        if (this.currentSource === source) {
          this.currentSource = null;
        }
        resolve(requestId === this.activeRequestId ? 'done' : 'cancelled');
      };
      source.start(0);
    });
  }

  speakWithBrowserFallback(text, pronunciations, { onStart, onEnd, onError }) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onError?.('Speech synthesis unavailable');
      onEnd?.();
      return { voiceSource: 'none' };
    }
    window.speechSynthesis.cancel();
    const spoken = applyPronunciationRules(text, pronunciations);
    const utterance = new SpeechSynthesisUtterance(spoken);
    utterance.rate = 1.02;
    utterance.pitch = 1.04;
    const voices = window.speechSynthesis.getVoices();
    const pick =
      voices.find(
        (v) =>
          v.lang.startsWith('en') &&
          (v.name.includes('Natural') || v.name.includes('Samantha') || v.name.includes('Google'))
      ) || voices[0];
    if (pick) utterance.voice = pick;
    utterance.onstart = () => onStart?.({ voiceSource: 'browser', analyser: null });
    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();
    window.speechSynthesis.speak(utterance);
    return { voiceSource: 'browser' };
  }

  async speak(
    text,
    {
      voiceName = 'Aoede',
      pronunciations,
      allowBrowserFallback = false,
      forceStudio = false,
      onStatus,
      onStart,
      onEnd,
      onError,
      onAnalyser,
    } = {}
  ) {
    const activeRules = Array.isArray(pronunciations) ? pronunciations : loadPronunciations();
    const clean = String(text || '').trim();
    if (!clean) {
      onEnd?.();
      return { voiceSource: 'none' };
    }

    this.stop();
    const requestId = this.activeRequestId;
    const chunks = splitIntoSpeechChunks(clean);
    const timeoutMs = forceStudio ? 35000 : 30000;

    onStatus?.('synthesizing');
    const firstRes = await this.safeFetchChunk(chunks[0], voiceName, activeRules, {
      timeoutMs,
      requestId,
      maxRetries: 1,
    });

    if (requestId !== this.activeRequestId || firstRes.cancelled) {
      return { voiceSource: 'cancelled' };
    }

    if (!firstRes.ok || !firstRes.buf) {
      if (allowBrowserFallback) {
        return this.speakWithBrowserFallback(clean, activeRules, { onStart, onEnd, onError });
      }
      onError?.(firstRes.error || 'Gemini Neural Voice unavailable');
      onEnd?.();
      return { voiceSource: 'unavailable', error: firstRes.error };
    }

    onAnalyser?.(this.analyser);
    onStart?.({ voiceSource: 'gemini', analyser: this.analyser });

    // Prefetch at most 1 next chunk ahead while current chunk plays
    let nextPromise =
      chunks.length > 1
        ? this.safeFetchChunk(chunks[1], voiceName, activeRules, { timeoutMs, requestId, maxRetries: 1 })
        : null;

    const status0 = await this.playBuffer(firstRes.buf, requestId);
    if (status0 === 'cancelled' || requestId !== this.activeRequestId) {
      return { voiceSource: 'cancelled' };
    }

    for (let i = 1; i < chunks.length; i += 1) {
      if (requestId !== this.activeRequestId || !nextPromise) {
        return { voiceSource: 'cancelled' };
      }
      const chunkRes = await nextPromise;
      if (requestId !== this.activeRequestId || chunkRes.cancelled) {
        return { voiceSource: 'cancelled' };
      }
      if (!chunkRes.ok || !chunkRes.buf) {
        // Stop cleanly rather than mixing robotic browser speech after Gemini played
        onError?.(chunkRes.error || 'Next Gemini voice segment timed out');
        onEnd?.();
        return { voiceSource: 'gemini', partial: true, error: chunkRes.error };
      }
      nextPromise =
        i + 1 < chunks.length
          ? this.safeFetchChunk(chunks[i + 1], voiceName, activeRules, {
              timeoutMs,
              requestId,
              maxRetries: 1,
            })
          : null;

      const st = await this.playBuffer(chunkRes.buf, requestId);
      if (st === 'cancelled' || requestId !== this.activeRequestId) {
        return { voiceSource: 'cancelled' };
      }
    }

    if (requestId === this.activeRequestId) {
      onEnd?.();
    }
    return { voiceSource: 'gemini', analyser: this.analyser };
  }
}

export const sharedMayaVoicePlayer = new MayaVoicePlayer();

// ---------------------------------------------------------------------------
// Curated 5-20s App Feature & Benefit Briefings + Cross-UI Explanation Trigger
// ---------------------------------------------------------------------------

export const MAYA_EXPLAIN_APP_EVENT = 'sentaient-maya-explain-app';

export const FEATURED_EXPLORE_APP_IDS = [
  'sphinx',
  'contango',
  'liquid',
  'legal',
  'autopilot',
  'matrix',
];

export const APP_FEATURE_BRIEFINGS = {
  sphinx: {
    id: 'sphinx',
    name: 'Sphinx',
    shortLabel: 'Real Estate (Sphinx)',
    summary:
      "Sphinx is sentAIent's Real Estate and Geospatial Intelligence platform. It automates parcel reconnaissance, zoning verification, cap-rate modeling, and deal screening, helping investors and brokers evaluate commercial or residential properties in seconds with verifiable spatial data.",
  },
  contango: {
    id: 'contango',
    name: 'Contango',
    shortLabel: 'Quant (Contango)',
    summary:
      'Contango is our Algorithmic Trading and High-Frequency Market Intelligence engine. It automates multi-strategy execution, order-book analysis, and VIX volatility modeling, syncing every fill directly into Liquid so desks capture alpha with strict automated risk controls.',
  },
  liquid: {
    id: 'liquid',
    name: 'Liquid',
    shortLabel: 'Accounting (Liquid)',
    summary:
      "Liquid is sentAIent's Autonomous Accounting and Treasury platform. It reconciles multi-entity ledgers, tracks real-time GAAP profitability, automates tax-loss harvesting, and generates audit-ready financial reports—giving founders and quant teams continuous financial clarity without manual bookkeeping.",
  },
  legal: {
    id: 'legal',
    name: 'Legal Eagle',
    shortLabel: 'Legal Eagle',
    summary:
      'Legal Eagle is our Autonomous AI Legal Counsel and Contract Audit system. Backed by Bouvier and Black Law libraries, it runs rapid redlines, liability scoring, and compliance checks so teams spot hidden contract risks in moments.',
  },
  autopilot: {
    id: 'autopilot',
    name: 'Autopilot',
    shortLabel: 'Growth (Autopilot)',
    summary:
      'Autopilot is our Autonomous Marketing and Omnichannel Growth Engine. It generates data-driven campaigns, programmatic SEO video assets, and personalized conversion funnels—automatically routing high-intent leads into Maya and Pyramid to scale revenue around the clock.',
  },
  pyramid: {
    id: 'pyramid',
    name: 'Pyramid',
    shortLabel: 'Profit (Pyramid)',
    summary:
      "Pyramid is sentAIent's Autonomous Profit Engine and Executive Strategy Hub. It models unit economics, allocates budget across high-ROI initiatives, includes an AI dubbing studio, and coordinates Autopilot and Liquid to compound operating margins.",
  },
  matrix: {
    id: 'matrix',
    name: 'Matrix',
    shortLabel: 'Code AI (Matrix)',
    summary:
      'Matrix is our Autonomous Software Engineering and Deep Technical Research platform. It architects full-stack applications, runs automated code audits, and synthesizes technical research into production-ready pull requests—accelerating engineering velocity with consistent code quality.',
  },
  lightspeed: {
    id: 'lightspeed',
    name: 'LightSpeed',
    shortLabel: 'CTO Edge (LightSpeed)',
    summary:
      'LightSpeed is our Autonomous AI CTO and Zero-Trust Edge Defense platform. It secures API routes, enforces sub-10ms global routing, monitors cloud spend, and maintains continuous compliance so engineering teams ship reliably at scale.',
  },
  fantasy: {
    id: 'fantasy',
    name: 'FantasyQuant',
    shortLabel: 'FantasyQuant',
    summary:
      'FantasyQuant brings institutional quantitative analytics to sports markets. It combines player telemetry, odds arbitrage scanning, and Kelly criterion bankroll modeling—helping analysts size positions systematically instead of relying on guesswork.',
  },
  mindwave: {
    id: 'mindwave',
    name: 'MindWave',
    shortLabel: 'Focus (MindWave)',
    summary:
      "MindWave is sentAIent's Neuro-Acoustic Cognitive Audio Lab. Using precision binaural frequencies and adaptive focus soundscapes, it helps engineers, traders, and executives enter deep flow states faster and recover sustainably after intense work.",
  },
  elevate: {
    id: 'elevate',
    name: 'Elevate',
    shortLabel: 'Peak Perf (Elevate)',
    summary:
      'Elevate is our High-Altitude Personal Performance and Resilience hub. It pairs immersive alpine simulation with real-time recovery pacing, biometric readiness insights, and focused coaching so users build lasting stamina and mental composure.',
  },
  icebreaker: {
    id: 'icebreaker',
    name: 'Icebreaker',
    shortLabel: 'Social (Icebreaker)',
    summary:
      'Icebreaker powers real-world venue discovery and authentic human connections. It surfaces curated local spots, live social perks, and verified host introductions—making it effortless to step offline and connect cleanly in person.',
  },
  interstellar: {
    id: 'interstellar',
    name: 'Interstellar',
    shortLabel: '3D Strategy (Interstellar)',
    summary:
      'Interstellar is our 3D Spatial Strategy and Autonomous Fleet Simulation experience. Command multi-system fleets, allocate orbital resources, and test multi-agent tactical coordination in a real-time WebGL galactic sandbox.',
  },
  maya: {
    id: 'maya',
    name: 'Maya',
    shortLabel: '4D Concierge (Maya)',
    summary:
      "Maya is sentAIent's flagship 3D/4D Expressive AI Concierge and Companion. Combining Gemini multimodal reasoning, neural voices, custom knowledge bases, and pronunciation control, Maya guides visitors, coaches teams, and connects every app in your ecosystem.",
  },
};

export function getAppFeatureBriefing(appIdOrName) {
  const matchedApp = findEcosystemApp(appIdOrName);
  const rawId = matchedApp?.id || String(appIdOrName || 'sphinx').trim().toLowerCase();
  const safeId = rawId === 'cloveh2o' || !APP_FEATURE_BRIEFINGS[rawId] ? 'sphinx' : rawId;
  const entry = APP_FEATURE_BRIEFINGS[safeId];
  const app =
    ECOSYSTEM_APPS.find((a) => a.id === safeId) ||
    matchedApp || { id: safeId, name: entry.name, appUrl: null, bridges: [] };

  const bridgesNote =
    Array.isArray(app.bridges) && app.bridges.length > 0
      ? `\nBridges cleanly with ${app.bridges.slice(0, 2).join(' and ')}.`
      : '';

  const text = `${entry.summary}${bridgesNote}`;
  const spokenText = entry.summary;

  const actions = [
    { label: `Fly to ${app.name} 3D World`, type: 'fly', appId: app.id },
    { label: `Try ${app.name} Live Sandbox`, type: 'sandbox', appId: app.id },
  ];
  if (app.appUrl) {
    actions.push({ label: `Launch ${app.name}`, type: 'link', href: app.appUrl });
  }

  return {
    app,
    entry,
    text,
    spokenText,
    actions,
  };
}

export function triggerMayaAppBriefing(appId, { openModal = true } = {}) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(MAYA_EXPLAIN_APP_EVENT, {
      detail: { appId, openModal },
    })
  );
}
