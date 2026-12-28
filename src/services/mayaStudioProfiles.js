/**
 * Dynamic Character-Aware Intro Messages & Saved Studio Profiles Service
 * Stores reusable per-avatar or global Maya Avatar scenes:
 * - Body pose preset + exact manual right-click dragged limb/head quaternions
 * - Default facial expression + pinned toggle + expression intensity
 * - Custom / dynamic intro message template (with {{name}}, {{firstName}}, {{role}}, {{app}})
 * - Voice selection, speed, pitch & response style
 * - Camera framing, studio lighting preset & wardrobe snapshot
 */

import { sanitizePromptInput } from '../utils/securityGuard';

export const MAYA_STUDIO_PROFILES_STORAGE_KEY = 'sentaient_maya_studio_profiles_v1';
export const MAYA_STUDIO_PROFILES_EVENT = 'sentaient-maya-studio-profiles-change';

export const INTRO_TEMPLATE_TOKENS = [
  { token: '{{name}}', label: 'Full Name' },
  { token: '{{firstName}}', label: 'First Name' },
  { token: '{{role}}', label: 'Role / Title' },
  { token: '{{app}}', label: 'App / Site' },
];

export const DEFAULT_INTRO_TEMPLATES = {
  professional:
    "Hello, I'm {{name}} ({{role}}). I'm here on {{app}} — ask me anything about strategy, workflows, or tap an option below to get started.",
  everyday:
    "Hi, I'm {{name}}, {{role}}. Great to meet you on {{app}}! Tell me what you're working on or tap any quick option below.",
  sports:
    "Hey there! I'm {{name}}, {{role}}. Ready to dive into {{app}} with you — let's talk goals, routines, or whatever you need today.",
  creative:
    "Hey, I'm {{name}}. Welcome to {{app}}! Ask me anything, explore a workflow, or let's build something cool together.",
};

export const BUILT_IN_DIRECTOR_SCENES = [
  {
    id: 'scene_warm_welcome',
    name: 'Warm Everyday Welcome',
    description: 'Relaxed natural stance, warm smile, daylight studio lighting & conversational cadence.',
    isBuiltIn: true,
    bodyPoseId: 'relaxed_natural',
    expressionId: 'happy',
    expressionPinned: false,
    expressionIntensity: 1.0,
    framing: 'portrait',
    lightingPreset: 'daylight',
    voiceRate: 1.0,
    voicePitch: 1.0,
    responseStyle: 'warm',
    introMessageTemplate:
      "Hi, I'm {{name}}, {{role}}. Welcome to {{app}}! Tell me what's on your mind or pick a quick action below.",
    autoSpeakIntro: false,
  },
  {
    id: 'scene_boardroom_keynote',
    name: 'Boardroom Keynote',
    description: 'Confident executive posture, polished boardroom rim lighting & crisp direct pace.',
    isBuiltIn: true,
    bodyPoseId: 'executive_confident',
    expressionId: 'neutral',
    expressionPinned: false,
    expressionIntensity: 0.92,
    framing: 'portrait',
    lightingPreset: 'boardroom',
    voiceRate: 0.98,
    voicePitch: 0.99,
    responseStyle: 'professional',
    introMessageTemplate:
      "Good to connect — I'm {{name}}, {{role}}. Let's review your priorities on {{app}} and move straight to outcomes.",
    autoSpeakIntro: false,
  },
  {
    id: 'scene_coffeehouse_chat',
    name: 'Coffeehouse Storytelling',
    description: 'Casual lean, soft inviting smile, warm editorial 3/4 framing & unhurried rhythm.',
    isBuiltIn: true,
    bodyPoseId: 'casual_lean',
    expressionId: 'happy',
    expressionPinned: true,
    expressionIntensity: 0.95,
    framing: 'three_quarter',
    lightingPreset: 'studio',
    voiceRate: 0.96,
    voicePitch: 1.0,
    responseStyle: 'balanced',
    introMessageTemplate:
      "Hey, I'm {{firstName}} — {{role}}. Pull up a chair on {{app}} and let's talk through whatever you're exploring today.",
    autoSpeakIntro: false,
  },
  {
    id: 'scene_product_host',
    name: 'Product Demo Host',
    description: 'Open presenter posture, bright expressive face & lively upbeat spokesperson pace.',
    isBuiltIn: true,
    bodyPoseId: 'open_presenter',
    expressionId: 'happy',
    expressionPinned: false,
    expressionIntensity: 1.15,
    framing: 'portrait',
    lightingPreset: 'daylight',
    voiceRate: 1.04,
    voicePitch: 1.02,
    responseStyle: 'concise',
    introMessageTemplate:
      "Welcome to {{app}}! I'm {{name}}, your {{role}}. Want a fast walkthrough or a tailored recommendation?",
    autoSpeakIntro: false,
  },
  {
    id: 'scene_attentive_advisor',
    name: 'Attentive Advisor',
    description: 'Thoughtful listening pose, calm studio close-up & measured empathetic tone.',
    isBuiltIn: true,
    bodyPoseId: 'thoughtful_listen',
    expressionId: 'empathetic',
    expressionPinned: false,
    expressionIntensity: 0.95,
    framing: 'face',
    lightingPreset: 'studio',
    voiceRate: 0.94,
    voicePitch: 0.99,
    responseStyle: 'warm',
    introMessageTemplate:
      "I'm {{name}}, {{role}}. Take your time — tell me what matters most on {{app}} and we'll tackle it step by step.",
    autoSpeakIntro: false,
  },
  {
    id: 'scene_dramatic_editorial',
    name: 'Dramatic Editorial',
    description: 'Arms crossed confident stance, moody noir rim light & crisp 3/4 editorial framing.',
    isBuiltIn: true,
    bodyPoseId: 'arms_crossed',
    expressionId: 'neutral',
    expressionPinned: false,
    expressionIntensity: 1.0,
    framing: 'three_quarter',
    lightingPreset: 'noir',
    voiceRate: 0.97,
    voicePitch: 0.98,
    responseStyle: 'professional',
    introMessageTemplate:
      "I'm {{name}} — {{role}} on {{app}}. Ask the hard questions and let's get you clear answers.",
    autoSpeakIntro: false,
  },
];

const HARDCODED_SPEAKER_PREFIX_RX = [
  /^(?:richard thorne|marcus sterling|marcus cole|julian vance|julian mercer|claire beaumont|elena rostova|victoria vance|alexander sterling|dr\.?\s*maya lin|david chen|nadia al-mansoor)\s+(?:here\s+(?:for|in|at)|for|with|at)\s+[^.!?]{1,40}[.!—-]\s*/i,
  /^hi,\s*i\s*(?:am|'m)\s+maya\s*(?:[—–-]\s*powered by gemini\.)?\s*/i,
  /^hello,\s*i\s*(?:am|'m)\s+maya\s*[.!—-]\s*/i,
  /^welcome to [^!.]*[!.]\s*i\s*(?:am|'m)\s+maya\s*[—–-]\s*/i,
];

export function stripHardcodedSpeakerPrefix(greetingText) {
  let out = String(greetingText || '').trim();
  if (!out) return '';
  for (const rx of HARDCODED_SPEAKER_PREFIX_RX) {
    out = out.replace(rx, '').trim();
  }
  return out;
}

const TECHNICAL_FORMAT_RX = /\b(?:vrm\s*\d*(?:\.\d+)?|glb|gltf|fbx|usdz|vroid)\b/gi;

function stripTechnicalFormatText(str) {
  return String(str || '')
    .replace(TECHNICAL_FORMAT_RX, '')
    .replace(/\s*\(\s*\)\s*/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s/—–,-]+|[\s/—–,-]+$/g, '')
    .trim();
}

export function parseAvatarIdentity(avatarPreset) {
  const rawName = String(avatarPreset?.name || 'Maya').trim();
  const dashSplit = rawName.split(/\s+[—–-]\s+/);
  let fullName = dashSplit[0].trim();
  let roleFromName = dashSplit.length > 1 ? stripTechnicalFormatText(dashSplit.slice(1).join(' — ')) : '';

  const parenMatch = fullName.match(/^([^(]+?)\s*\(([^)]+)\)\s*$/);
  if (parenMatch) {
    fullName = parenMatch[1].trim();
    const cleanedParen = stripTechnicalFormatText(parenMatch[2]);
    if (!roleFromName && cleanedParen) roleFromName = cleanedParen;
  }
  fullName = stripTechnicalFormatText(fullName);
  if (fullName.includes('/')) {
    fullName = fullName.split('/')[0].trim();
  }
  const cleanNameParts = fullName.replace(/^(?:Dr\.?|Prof\.?)\s+/i, '').trim().split(/\s+/);
  const firstName = cleanNameParts[0] || fullName || 'Maya';
  const cleanedSubtitle = stripTechnicalFormatText(String(avatarPreset?.subtitle || '').split('(')[0]);
  const roleTitle = roleFromName || cleanedSubtitle || 'AI Companion';
  const category = String(avatarPreset?.category || avatarPreset?.styleCategory || 'creative').toLowerCase();
  const lifestyleGroup = String(avatarPreset?.lifestyleGroup || '').toLowerCase();

  let bucket = 'creative';
  if (category === 'professional' || avatarPreset?.enterpriseRecommended) {
    bucket = 'professional';
  } else if (category === 'lifestyle') {
    bucket = lifestyleGroup === 'sports' ? 'sports' : 'everyday';
  }

  return {
    id: avatarPreset?.id || '',
    fullName: fullName || 'Maya',
    firstName: firstName || 'Maya',
    roleTitle: roleTitle || 'AI Assistant',
    category,
    lifestyleGroup,
    bucket,
  };
}

export function interpolateIntroTemplate(template, tokens) {
  const raw = String(template || '');
  return raw
    .replace(/\{\{\s*name\s*\}\}/gi, tokens.name)
    .replace(/\{\{\s*firstName\s*\}\}/gi, tokens.firstName)
    .replace(/\{\{\s*role\s*\}\}/gi, tokens.role)
    .replace(/\{\{\s*app\s*\}\}/gi, tokens.app)
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildDynamicIntroMessage({
  avatarPreset,
  effectiveConfig,
  customIntroTemplate = '',
} = {}) {
  const identity = parseAvatarIdentity(avatarPreset);
  const appName = String(effectiveConfig?.siteName || 'sentAIent')
    .replace(/\s*Ecosystem Hub$/i, '')
    .trim() || 'sentAIent';

  const tokenValues = {
    name: identity.fullName,
    firstName: identity.firstName,
    role: identity.roleTitle,
    app: appName,
  };

  if (customIntroTemplate && String(customIntroTemplate).trim()) {
    return interpolateIntroTemplate(customIntroTemplate, tokenValues);
  }

  const baseAppGreeting = stripHardcodedSpeakerPrefix(effectiveConfig?.welcomeGreeting || '');
  const hasUsefulSuffix =
    baseAppGreeting.length >= 18 &&
    !/^(hi|hello|hey|welcome)\b.{0,12}$/i.test(baseAppGreeting);

  let lead = '';
  if (identity.bucket === 'professional') {
    lead = `Hello, I'm ${identity.fullName}, ${identity.roleTitle}.`;
  } else if (identity.bucket === 'sports') {
    lead = `Hey there! I'm ${identity.fullName}, ${identity.roleTitle}.`;
  } else if (identity.bucket === 'everyday') {
    lead = `Hi, I'm ${identity.fullName}, ${identity.roleTitle}.`;
  } else {
    lead = `Hi, I'm ${identity.fullName}.`;
  }

  if (hasUsefulSuffix) {
    // Cleanly capitalize the trailing sentence without repeating the old speaker name
    const suffix = baseAppGreeting.charAt(0).toUpperCase() + baseAppGreeting.slice(1);
    // Avoid mentioning another character's name if the raw app preset somehow slipped one through
    if (/\b(richard thorne|marcus sterling|julian vance|claire beaumont|elena rostova)\b/i.test(suffix)) {
      return interpolateIntroTemplate(DEFAULT_INTRO_TEMPLATES[identity.bucket], tokenValues);
    }
    return `${lead} ${suffix}`.trim();
  }

  return interpolateIntroTemplate(DEFAULT_INTRO_TEMPLATES[identity.bucket], tokenValues);
}

function clampNum(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeVec4(q) {
  if (Array.isArray(q) && q.length === 4 && q.every((n) => Number.isFinite(Number(n)))) {
    return [Number(q[0]), Number(q[1]), Number(q[2]), Number(q[3])];
  }
  return null;
}

export function sanitizeRigPoseSnapshot(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const limbs = {};
  if (raw.limbs && typeof raw.limbs === 'object') {
    for (const [k, v] of Object.entries(raw.limbs)) {
      if (!['leftArm', 'rightArm', 'leftLeg', 'rightLeg'].includes(k)) continue;
      const upper = sanitizeVec4(v?.upper);
      const lower = sanitizeVec4(v?.lower);
      if (upper && lower) {
        limbs[k] = { upper, lower };
      }
    }
  }
  let head = null;
  if (raw.head && typeof raw.head === 'object') {
    const yawRad = Number(raw.head.yawRad);
    const pitchRad = Number(raw.head.pitchRad);
    const rollRad = Number(raw.head.rollRad ?? 0);
    if (Number.isFinite(yawRad) && Number.isFinite(pitchRad) && Number.isFinite(rollRad)) {
      head = {
        yawRad: clampNum(yawRad, -1.25, 1.25, 0),
        pitchRad: clampNum(pitchRad, -0.8, 0.8, 0),
        rollRad: clampNum(rollRad, -0.5, 0.5, 0),
      };
    }
  }
  if (Object.keys(limbs).length === 0 && !head) return null;
  return { limbs, head };
}

export function normalizeStudioProfile(input) {
  const now = new Date().toISOString();
  const id = String(input?.id || `prof_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`);
  return {
    id,
    name: sanitizePromptInput(String(input?.name || 'Untitled Scene'), 60) || 'Untitled Scene',
    description: sanitizePromptInput(String(input?.description || ''), 160),
    scope: input?.scope === 'avatar' ? 'avatar' : 'global',
    avatarUrl: input?.avatarUrl ? String(input.avatarUrl).slice(0, 240) : '',
    bodyPoseId: String(input?.bodyPoseId || 'relaxed_natural'),
    rigPoseSnapshot: sanitizeRigPoseSnapshot(input?.rigPoseSnapshot),
    expressionId: String(input?.expressionId || 'happy'),
    expressionPinned: Boolean(input?.expressionPinned),
    expressionIntensity: clampNum(input?.expressionIntensity, 0.5, 1.35, 1.0),
    introMessageTemplate: sanitizePromptInput(String(input?.introMessageTemplate || ''), 400),
    autoSpeakIntro: Boolean(input?.autoSpeakIntro),
    voiceName: String(input?.voiceName || '').slice(0, 40),
    voiceRate: clampNum(input?.voiceRate, 0.8, 1.25, 1.0),
    voicePitch: clampNum(input?.voicePitch, 0.85, 1.15, 1.0),
    responseStyle: ['balanced', 'professional', 'warm', 'concise', 'all'].includes(input?.responseStyle)
      ? input.responseStyle
      : 'balanced',
    framing: ['face', 'portrait', 'three_quarter', 'full'].includes(input?.framing)
      ? input.framing
      : 'portrait',
    lightingPreset: ['studio', 'boardroom', 'daylight', 'hologram', 'noir'].includes(input?.lightingPreset)
      ? input.lightingPreset
      : 'studio',
    wardrobeSnapshot:
      input?.wardrobeSnapshot && typeof input.wardrobeSnapshot === 'object'
        ? { ...input.wardrobeSnapshot }
        : null,
    createdAt: input?.createdAt || now,
    updatedAt: now,
  };
}

export const DEFAULT_STUDIO_PROFILES_STATE = {
  profiles: [],
  defaultProfileId: null,
  perAvatarDefaults: {},
  customIntroTemplates: {},
  autoSpeakIntro: false,
  voiceRate: 1.0,
  voicePitch: 1.0,
  expressionIntensity: 1.0,
  defaultBodyPoseId: 'relaxed_natural',
};

function emitProfilesChange(state) {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent(MAYA_STUDIO_PROFILES_EVENT, { detail: state }));
    } catch {
      // ignore
    }
  }
}

export function loadStudioProfilesState() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_STUDIO_PROFILES_STATE, profiles: [], perAvatarDefaults: {}, customIntroTemplates: {} };
  }
  try {
    const raw = window.localStorage.getItem(MAYA_STUDIO_PROFILES_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_STUDIO_PROFILES_STATE, profiles: [], perAvatarDefaults: {}, customIntroTemplates: {} };
    }
    const parsed = JSON.parse(raw);
    const profiles = Array.isArray(parsed?.profiles)
      ? parsed.profiles.filter((p) => p && typeof p === 'object').slice(0, 40).map(normalizeStudioProfile)
      : [];
    const perAvatarDefaults = {};
    if (parsed?.perAvatarDefaults && typeof parsed.perAvatarDefaults === 'object') {
      for (const [k, v] of Object.entries(parsed.perAvatarDefaults)) {
        if (typeof k === 'string' && typeof v === 'string') perAvatarDefaults[k] = v;
      }
    }
    const customIntroTemplates = {};
    if (parsed?.customIntroTemplates && typeof parsed.customIntroTemplates === 'object') {
      for (const [k, v] of Object.entries(parsed.customIntroTemplates)) {
        if (typeof k === 'string' && typeof v === 'string') {
          customIntroTemplates[k] = sanitizePromptInput(v, 400);
        }
      }
    }
    return {
      profiles,
      defaultProfileId: typeof parsed?.defaultProfileId === 'string' ? parsed.defaultProfileId : null,
      perAvatarDefaults,
      customIntroTemplates,
      autoSpeakIntro: Boolean(parsed?.autoSpeakIntro),
      voiceRate: clampNum(parsed?.voiceRate, 0.8, 1.25, 1.0),
      voicePitch: clampNum(parsed?.voicePitch, 0.85, 1.15, 1.0),
      expressionIntensity: clampNum(parsed?.expressionIntensity, 0.5, 1.35, 1.0),
      defaultBodyPoseId: String(parsed?.defaultBodyPoseId || 'relaxed_natural'),
    };
  } catch {
    return { ...DEFAULT_STUDIO_PROFILES_STATE, profiles: [], perAvatarDefaults: {}, customIntroTemplates: {} };
  }
}

export function persistStudioProfilesState(nextState) {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(MAYA_STUDIO_PROFILES_STORAGE_KEY, JSON.stringify(nextState));
    } catch {
      // ignore quota error
    }
  }
  emitProfilesChange(nextState);
  return nextState;
}

export function updateStudioPreferences(patch) {
  const cur = loadStudioProfilesState();
  const next = {
    ...cur,
    ...(patch?.autoSpeakIntro !== undefined ? { autoSpeakIntro: Boolean(patch.autoSpeakIntro) } : {}),
    ...(patch?.voiceRate !== undefined ? { voiceRate: clampNum(patch.voiceRate, 0.8, 1.25, cur.voiceRate) } : {}),
    ...(patch?.voicePitch !== undefined ? { voicePitch: clampNum(patch.voicePitch, 0.85, 1.15, cur.voicePitch) } : {}),
    ...(patch?.expressionIntensity !== undefined
      ? { expressionIntensity: clampNum(patch.expressionIntensity, 0.5, 1.35, cur.expressionIntensity) }
      : {}),
    ...(patch?.defaultBodyPoseId !== undefined
      ? { defaultBodyPoseId: String(patch.defaultBodyPoseId || 'relaxed_natural') }
      : {}),
    customIntroTemplates:
      patch?.customIntroTemplates && typeof patch.customIntroTemplates === 'object'
        ? { ...cur.customIntroTemplates, ...patch.customIntroTemplates }
        : { ...cur.customIntroTemplates },
  };
  return persistStudioProfilesState(next);
}

export function saveCustomIntroTemplate(avatarUrlOrGlobal, templateText) {
  const cur = loadStudioProfilesState();
  const key = avatarUrlOrGlobal || '__global__';
  const cleaned = sanitizePromptInput(String(templateText || ''), 400);
  const nextTemplates = { ...cur.customIntroTemplates };
  if (cleaned) {
    nextTemplates[key] = cleaned;
  } else {
    delete nextTemplates[key];
  }
  return persistStudioProfilesState({
    ...cur,
    customIntroTemplates: nextTemplates,
  });
}

export function getEffectiveIntroTemplate(avatarUrl, state = null) {
  const s = state || loadStudioProfilesState();
  if (avatarUrl && s.customIntroTemplates?.[avatarUrl]) {
    return s.customIntroTemplates[avatarUrl];
  }
  if (s.customIntroTemplates?.__global__) {
    return s.customIntroTemplates.__global__;
  }
  return '';
}

export function saveStudioProfile(profileInput, { makeDefault = false, avatarUrlForDefault = null } = {}) {
  const cur = loadStudioProfilesState();
  const normalized = normalizeStudioProfile(profileInput);
  const existsIdx = cur.profiles.findIndex((p) => p.id === normalized.id);
  const nextProfiles =
    existsIdx >= 0
      ? cur.profiles.map((p, idx) => (idx === existsIdx ? { ...normalized, createdAt: p.createdAt } : p))
      : [normalized, ...cur.profiles].slice(0, 40);

  let defaultProfileId = cur.defaultProfileId;
  const perAvatarDefaults = { ...cur.perAvatarDefaults };
  if (makeDefault) {
    if (avatarUrlForDefault) {
      perAvatarDefaults[avatarUrlForDefault] = normalized.id;
    } else {
      defaultProfileId = normalized.id;
    }
  }
  return persistStudioProfilesState({
    ...cur,
    profiles: nextProfiles,
    defaultProfileId,
    perAvatarDefaults,
  });
}

export function deleteStudioProfile(id) {
  const cur = loadStudioProfilesState();
  const nextProfiles = cur.profiles.filter((p) => p.id !== id);
  const nextDefaultId = cur.defaultProfileId === id ? null : cur.defaultProfileId;
  const nextPerAvatar = {};
  for (const [k, v] of Object.entries(cur.perAvatarDefaults)) {
    if (v !== id) nextPerAvatar[k] = v;
  }
  return persistStudioProfilesState({
    ...cur,
    profiles: nextProfiles,
    defaultProfileId: nextDefaultId,
    perAvatarDefaults: nextPerAvatar,
  });
}

export function duplicateStudioProfile(id) {
  const cur = loadStudioProfilesState();
  const target = cur.profiles.find((p) => p.id === id);
  if (!target) return cur;
  const copy = normalizeStudioProfile({
    ...target,
    id: `prof_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: `${target.name} (Copy)`,
    createdAt: new Date().toISOString(),
  });
  return persistStudioProfilesState({
    ...cur,
    profiles: [copy, ...cur.profiles].slice(0, 40),
  });
}

export function setDefaultStudioProfile(id, avatarUrl = null) {
  const cur = loadStudioProfilesState();
  const perAvatarDefaults = { ...cur.perAvatarDefaults };
  let defaultProfileId = cur.defaultProfileId;
  if (avatarUrl) {
    if (id) perAvatarDefaults[avatarUrl] = id;
    else delete perAvatarDefaults[avatarUrl];
  } else {
    defaultProfileId = id || null;
  }
  return persistStudioProfilesState({
    ...cur,
    defaultProfileId,
    perAvatarDefaults,
  });
}

export function resolveActiveStudioProfile(avatarUrl, state = null) {
  const s = state || loadStudioProfilesState();
  const avatarDefId = avatarUrl ? s.perAvatarDefaults?.[avatarUrl] : null;
  if (avatarDefId) {
    const found = s.profiles.find((p) => p.id === avatarDefId);
    if (found) return found;
  }
  if (s.defaultProfileId) {
    const found = s.profiles.find((p) => p.id === s.defaultProfileId);
    if (found) return found;
  }
  return null;
}

export function exportStudioProfilesJson(state = null) {
  const s = state || loadStudioProfilesState();
  return JSON.stringify(
    {
      schema: 'sentaient.maya.studioProfiles.v1',
      exportedAt: new Date().toISOString(),
      ...s,
    },
    null,
    2
  );
}

export function importStudioProfilesJson(jsonText) {
  const parsed = JSON.parse(String(jsonText || ''));
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.profiles)) {
    throw new Error('Invalid Studio Profiles JSON format (expected a profiles array).');
  }
  const cur = loadStudioProfilesState();
  const incoming = parsed.profiles
    .filter((p) => p && typeof p === 'object')
    .slice(0, 40)
    .map(normalizeStudioProfile);

  const byId = new Map(cur.profiles.map((p) => [p.id, p]));
  for (const prof of incoming) {
    byId.set(prof.id, prof);
  }
  const next = {
    ...cur,
    profiles: Array.from(byId.values()).slice(0, 40),
    customIntroTemplates:
      parsed.customIntroTemplates && typeof parsed.customIntroTemplates === 'object'
        ? { ...cur.customIntroTemplates, ...parsed.customIntroTemplates }
        : { ...cur.customIntroTemplates },
  };
  return persistStudioProfilesState(next);
}
