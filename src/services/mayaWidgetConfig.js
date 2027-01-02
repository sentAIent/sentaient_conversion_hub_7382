/**
 * Unified Maya Website & External Client Embed Capability Config
 * Governs feature toggles (separating Multilingual Translation vs. Language Learning CEFR),
 * specialized client deployment roles, domain origin locking, localStorage persistence for sentAIent.com,
 * and portable embed snippet/URL generation for external websites.
 */

import {
  normalizeAllowedOriginsList,
  sanitizeAvatarUrl,
  sanitizePromptInput,
  sanitizeUrl,
} from '../utils/securityGuard';
import {
  FIRST_PARTY_SENTAIENT_ORIGINS,
  SENTAIENT_APP_EMBED_PRESETS,
  detectAppIdFromPathname,
  generateSentaientAppSnippet,
  getSentaientAppEmbedPreset,
  isFirstPartySentaientOrigin,
  resolveFirstPartyAppConfig,
} from './sentaientAppPresets';

import {
  DEFAULT_LAUNCHER_CONFIG,
  LAUNCHER_POSITIONS,
  LEGACY_LAUNCHER_SUBTITLE_RE,
  formatBrandAvatarsSubtitle,
  normalizeLauncherConfig,
} from './mayaLauncherConfig';

export {
  FIRST_PARTY_SENTAIENT_ORIGINS,
  SENTAIENT_APP_EMBED_PRESETS,
  LAUNCHER_POSITIONS,
  DEFAULT_LAUNCHER_CONFIG,
  normalizeLauncherConfig,
  detectAppIdFromPathname,
  generateSentaientAppSnippet,
  getSentaientAppEmbedPreset,
  isFirstPartySentaientOrigin,
  resolveFirstPartyAppConfig,
};

export const MAYA_SITE_CONFIG_STORAGE_KEY = 'sentaient_maya_site_config_v1';
export const MAYA_SITE_CONFIG_EVENT = 'sentaient-maya-site-config-change';

export const MAYA_FEATURE_DEFINITIONS = [
  {
    key: 'translation',
    label: 'Multilingual Translation',
    description: 'Translate and communicate seamlessly across 13+ visitor languages without language-tutor lessons.',
    group: 'Language & Communication',
  },
  {
    key: 'languageLearning',
    label: 'Language Learning & CEFR Tutor',
    description: 'Enable interactive foreign language tutoring workflows, grammar feedback, and CEFR A1–C2 controls.',
    group: 'Language & Communication',
  },
  {
    key: 'voice',
    label: 'Gemini Neural Voice & Calls',
    description: 'Enable neural TTS speech, push-to-talk mic commands, and hands-free duplex voice calls.',
    group: 'Modalities',
  },
  {
    key: 'vision',
    label: 'Live Camera Vision',
    description: 'Allow visitors to share live camera frames for multimodal AI understanding.',
    group: 'Modalities',
  },
  {
    key: 'attachments',
    label: 'File, Image & PDF Uploads',
    description: 'Allow visitors to attach documents, PDFs, or images into conversation.',
    group: 'Modalities',
  },
  {
    key: 'clipRecorder',
    label: 'Avatar Clip Studio & Shareable Reels',
    description: 'Record talking avatar clips with live subtitles, clickable talking emojis, CapCut-style timeline editing, and peer-to-peer clip sharing.',
    group: 'Modalities',
  },
  {
    key: 'avatarPicker',
    label: 'Visitor Avatar Switcher',
    description: 'Allow visitors to switch between Enterprise and Standard avatars directly inside the stage.',
    group: 'Avatar & Appearance',
  },
  {
    key: 'livePhotorealistic',
    label: 'Enterprise Live Portrait / Video',
    description: 'Allow switching between interactive avatar and photorealistic video portrait providers.',
    group: 'Avatar & Appearance',
  },
  {
    key: 'expressionControls',
    label: 'Emoji Expressions & Limb Posing',
    description: 'Show 12 clickable facial expressions and anatomical right-click limb posing on the 3D avatar.',
    group: 'Avatar & Appearance',
  },
  {
    key: 'themePicker',
    label: 'Color Theme Customizer',
    description: 'Expose the palette theme customizer drawer in the concierge header.',
    group: 'Avatar & Appearance',
  },
  {
    key: 'knowledgeBase',
    label: 'Visitor Knowledge Base Drawer',
    description: 'Allow visitors to view/manage local Knowledge Base notes (configured KB still grounds replies when hidden).',
    group: 'Intelligence & Memory',
  },
  {
    key: 'pronunciation',
    label: 'Pronunciation Lexicon Studio',
    description: 'Expose custom phonetic pronunciation controls in the header.',
    group: 'Intelligence & Memory',
  },
  {
    key: 'memory',
    label: 'Persistent Companion Memory',
    description: 'Remember returning visitor context and expose the Memory manager drawer.',
    group: 'Intelligence & Memory',
  },
  {
    key: 'conversationHistory',
    label: 'Full Conversation History (Opt-Out)',
    description: 'Automatically save visitor conversation history locally (can be disabled anytime by site owner or visitor).',
    group: 'Intelligence & Memory',
  },
  {
    key: 'personalityEvaluation',
    label: 'Personality Evaluation & Quizzes',
    description: 'Ongoing conversational personality assessment, 8 short-burst category quizzes, and avatar-spoken progress.',
    group: 'Intelligence & Memory',
  },
  {
    key: 'workflows',
    label: 'Workflow Mode Pills',
    description: 'Show workflow tabs (Concierge, Planner, 4-Voice Council, Socratic, Zen).',
    group: 'Capabilities',
  },
  {
    key: 'fourVoiceCouncil',
    label: '4-Voice Council (4-Avatar Mode)',
    description: 'Enable 4-Voice Council with 4 equal avatar windows, roster chooser, and distinct per-seat voices.',
    group: 'Capabilities',
  },
  {
    key: 'personas',
    label: 'Persona Switcher',
    description: 'Allow visitors to switch AI personas inside Settings.',
    group: 'Capabilities',
  },
  {
    key: 'contentStudio',
    label: 'Content Creation Studio & Multi-Channel Publish',
    description: 'Auto-score & flag promising convos and publish directly to Social, Website, Blog, Email & SMS.',
    group: 'Capabilities',
  },
  {
    key: 'ecosystemOrchestrator',
    label: 'sentAIent 14-App Orchestrator',
    description: 'Enable sentAIent world flight, sandboxes, app directory, and multi-app orchestration.',
    group: 'Capabilities',
  },
  {
    key: 'adminIntegrations',
    label: 'Calendar, Email & Liquid Banking',
    description: 'Allow Maya to integrate with Calendars, Email, Liquid Banking (Plaid/Treasury), Slack, CRM, and Webhooks.',
    group: 'Capabilities',
  },
  {
    key: 'passportTierSwitcher',
    label: 'Access Tier Switcher',
    description: 'Show the Explorer / Institutional / Admin tier selector in the top bar.',
    group: 'Capabilities',
  },
  {
    key: 'studioLink',
    label: 'Open Full Maya Studio Link',
    description: 'Show the STUDIO ↗ button linking to the standalone Maya application.',
    group: 'Capabilities',
  },
  {
    key: 'leadCapture',
    label: 'Demo Booking / Lead CTA',
    description: 'Show the Calendly Book Demo button and enable structured lead capture.',
    group: 'Conversion',
  },
];

export const SPECIALIZED_CLIENT_ROLES = [
  {
    id: 'sales_concierge',
    label: 'Sales & Demo Concierge',
    roleTitle: '24/7 Sales & Product Specialist',
    defaultAvatarUrl: '/avatars/enterprise/business-female-02.glb',
    defaultGreeting: 'Welcome! I can walk you through our solutions, answer pricing questions, and book a live walkthrough.',
    instructions:
      'Focus on qualifying visitor needs, clearly explaining products, pricing, and ROI from the provided Knowledge Base, and guiding interested prospects to book a demo.',
    enableLanguageLearning: false,
  },
  {
    id: 'customer_support',
    label: '24/7 Customer Support Specialist',
    roleTitle: 'Customer Success & Technical Support',
    defaultAvatarUrl: '/avatars/enterprise/business-female-03.glb',
    defaultGreeting: 'Hi there! How can I troubleshoot an issue or help you get the most out of our platform today?',
    instructions:
      'Resolve visitor support questions step-by-step using the Knowledge Base, verify symptoms calmly, and offer escalation or scheduling when needed.',
    enableLanguageLearning: false,
  },
  {
    id: 'legal_intake',
    label: 'Legal Intake & Consultation Advisor',
    roleTitle: 'Client Intake & Practice Concierge',
    defaultAvatarUrl: '/avatars/enterprise/business-female-01.glb',
    defaultGreeting: 'Welcome. I can share practice information and help schedule a confidential attorney consultation.',
    instructions:
      'Provide general informational guidance on practice areas and intake procedures without offering formal legal advice, and help visitors schedule a consultation.',
    enableLanguageLearning: false,
  },
  {
    id: 'real_estate_advisor',
    label: 'Real Estate & Property Concierge',
    roleTitle: 'Commercial & Residential Property Advisor',
    defaultAvatarUrl: '/avatars/enterprise/business-male-02.glb',
    defaultGreeting: 'Welcome! Tell me about the property specs, neighborhood, or investment criteria you are looking for.',
    instructions:
      'Assist prospective buyers, tenants, and investors with property features, availability, neighborhood highlights, and private tour booking.',
    enableLanguageLearning: false,
  },
  {
    id: 'financial_advisor',
    label: 'Wealth & Financial Client Advisor',
    roleTitle: 'Wealth Strategy & Client Relations',
    defaultAvatarUrl: '/avatars/enterprise/business-male-01.glb',
    defaultGreeting: 'Good day. I can introduce our advisory services and arrange a portfolio strategy session.',
    instructions:
      'Explain firm capabilities, onboarding steps, and fee structure professionally without giving personalized investment advice, and capture consultation requests.',
    enableLanguageLearning: false,
  },
  {
    id: 'healthcare_reception',
    label: 'Patient Scheduling & Triage Concierge',
    roleTitle: 'Patient Care Coordinator',
    defaultAvatarUrl: '/avatars/enterprise/business-female-04.glb',
    defaultGreeting: 'Hello! I can answer clinic questions, check service availability, and help arrange your visit.',
    instructions:
      'Guide patients warmly on clinic hours, preparation steps, insurance questions from the Knowledge Base, and appointment scheduling without diagnosing medical conditions.',
    enableLanguageLearning: false,
  },
  {
    id: 'language_coach',
    label: 'Multilingual Academy Tutor',
    roleTitle: 'CEFR Immersion & Communication Coach',
    defaultAvatarUrl: '/avatars/vrm1-sample.vrm',
    defaultGreeting: 'Hello! Pick a target language and CEFR level, and let us practice natural conversation together.',
    instructions:
      'Act as an encouraging bilingual tutor calibrated to the visitor CEFR level, giving concise corrections and natural idiomatic expressions.',
    enableLanguageLearning: true,
  },
  {
    id: 'custom',
    label: 'Custom Specialized Role',
    roleTitle: 'Dedicated AI Website Representative',
    defaultAvatarUrl: '/avatars/enterprise/business-male-04.glb',
    defaultGreeting: 'Hello! How can I assist you on our website today?',
    instructions:
      'Represent the host organization accurately in your assigned role using the supplied site context and Knowledge Base.',
    enableLanguageLearning: false,
  },
];

export const SENTAIENT_SITE_DEFAULT_FEATURES = {
  translation: true,
  languageLearning: false,
  voice: true,
  vision: true,
  attachments: true,
  clipRecorder: true,
  avatarPicker: true,
  livePhotorealistic: true,
  expressionControls: true,
  themePicker: true,
  knowledgeBase: true,
  pronunciation: true,
  memory: true,
  conversationHistory: true,
  personalityEvaluation: true,
  workflows: true,
  fourVoiceCouncil: true,
  personas: true,
  contentStudio: true,
  ecosystemOrchestrator: true,
  adminIntegrations: true,
  passportTierSwitcher: true,
  studioLink: true,
  leadCapture: false,
};

export const EXTERNAL_CLIENT_DEFAULT_FEATURES = {
  translation: true,
  languageLearning: false,
  voice: true,
  vision: false,
  attachments: true,
  clipRecorder: false,
  avatarPicker: false,
  livePhotorealistic: false,
  expressionControls: true,
  themePicker: false,
  knowledgeBase: false,
  pronunciation: false,
  memory: true,
  conversationHistory: true,
  personalityEvaluation: false,
  workflows: false,
  fourVoiceCouncil: false,
  personas: false,
  contentStudio: true,
  ecosystemOrchestrator: false,
  adminIntegrations: false,
  passportTierSwitcher: false,
  studioLink: false,
  leadCapture: true,
};

export const SENTAIENT_SITE_DEFAULT_CONFIG = {
  isExternalClient: false,
  siteId: 'sentaient_main',
  siteName: 'sentAIent AI',
  specializedRole: 'concierge',
  roleTitle: 'Ecosystem AI Concierge & Digital Admin',
  roleInstructions: '',
  avatarUrl: '/avatars/vrm1-sample.vrm',
  framing: 'face',
  councilAvatars: [],
  brandPrimaryColor: '#6366f1',
  position: 'bottom-right',
  launcher: { ...DEFAULT_LAUNCHER_CONFIG },
  welcomeGreeting:
    'Hi, I am Maya — powered by Gemini. Tap any app below for a quick overview of its features and benefits, or ask me anything.',
  proactiveGreetingDelaySeconds: 4,
  calendlyUrl: '',
  allowedOrigins: [],
  knowledgeBase: [],
  features: { ...SENTAIENT_SITE_DEFAULT_FEATURES },
};

export const EXTERNAL_CLIENT_DEFAULT_CONFIG = {
  isExternalClient: true,
  siteId: 'client_web_widget',
  siteName: 'Client Website',
  specializedRole: 'sales_concierge',
  roleTitle: '24/7 Sales & Product Specialist',
  roleInstructions:
    'Focus on qualifying visitor needs, clearly explaining products, pricing, and ROI from the provided Knowledge Base, and guiding interested prospects to book a demo.',
  avatarUrl: '/avatars/enterprise/business-female-02.glb',
  framing: 'face',
  councilAvatars: [],
  brandPrimaryColor: '#6366f1',
  position: 'bottom-right',
  launcher: { ...DEFAULT_LAUNCHER_CONFIG },
  welcomeGreeting:
    'Welcome! I can walk you through our solutions, answer pricing questions, and book a live walkthrough.',
  proactiveGreetingDelaySeconds: 4,
  calendlyUrl: '',
  allowedOrigins: [],
  knowledgeBase: [],
  features: { ...EXTERNAL_CLIENT_DEFAULT_FEATURES },
};

export function getSpecializedRoleTemplate(roleId) {
  return SPECIALIZED_CLIENT_ROLES.find((r) => r.id === roleId) || SPECIALIZED_CLIENT_ROLES[0];
}

/**
 * @param {Record<string, any> | null} [overrideConfig]
 * @param {{ isExternalClient?: boolean }} [options]
 */
export function resolveWidgetConfig(overrideConfig = null, { isExternalClient } = {}) {
  const external =
    typeof isExternalClient === 'boolean'
      ? isExternalClient
      : Boolean(overrideConfig?.isExternalClient);
  const base = external ? EXTERNAL_CLIENT_DEFAULT_CONFIG : SENTAIENT_SITE_DEFAULT_CONFIG;
  const raw = overrideConfig && typeof overrideConfig === 'object' ? overrideConfig : {};

  const resolvedFeatures = {};
  for (const def of MAYA_FEATURE_DEFINITIONS) {
    const k = def.key;
    if (raw.features && typeof raw.features[k] === 'boolean') {
      resolvedFeatures[k] = raw.features[k];
    } else if (typeof raw[k] === 'boolean') {
      resolvedFeatures[k] = raw[k];
    } else {
      resolvedFeatures[k] = Boolean(base.features[k]);
    }
  }

  const resolvedFraming = ['face', 'portrait', 'full'].includes(String(raw.framing || '').toLowerCase())
    ? String(raw.framing).toLowerCase()
    : base.framing;
  const resolvedCouncilAvatars =
    Array.isArray(raw.councilAvatars) &&
    raw.councilAvatars.length === 4 &&
    raw.councilAvatars.every((item) => typeof item === 'string' && item.trim().length > 0)
      ? raw.councilAvatars.map((item) => sanitizeAvatarUrl(item.trim()))
      : base.councilAvatars;
  const resolvedAllowedOrigins = normalizeAllowedOriginsList(raw.allowedOrigins ?? base.allowedOrigins);
  const safeAvatarUrl = sanitizeAvatarUrl(
    raw.avatarUrl || raw.avatar || raw.avatarPresetId || base.avatarUrl,
    base.avatarUrl
  );
  const safeCalendly = sanitizeUrl(raw.calendlyUrl || raw.calendly || base.calendlyUrl || '', {
    allowRelative: false,
    allowHttpLocalhost: false,
    fallback: '',
  });
  const safeKb = (Array.isArray(raw.knowledgeBase) ? raw.knowledgeBase : base.knowledgeBase)
    .slice(0, 24)
    .map((entry) =>
      entry && typeof entry === 'object'
        ? {
            ...entry,
            title: entry.title ? sanitizePromptInput(entry.title, 180) : entry.title,
            question: entry.question ? sanitizePromptInput(entry.question, 240) : entry.question,
            answer: entry.answer ? sanitizePromptInput(entry.answer, 1500) : entry.answer,
            content: entry.content ? sanitizePromptInput(entry.content, 1500) : entry.content,
          }
        : entry
    );
  const safeQuickPrompts = Array.isArray(raw.quickPrompts)
    ? raw.quickPrompts
        .map((q) => sanitizePromptInput(String(q || ''), 140))
        .filter(Boolean)
        .slice(0, 5)
    : Array.isArray(base.quickPrompts)
    ? base.quickPrompts
    : [];
  const safeAppId = raw.appId ? sanitizePromptInput(String(raw.appId), 40).toLowerCase() : base.appId || 'sentaient';
  const safeSiteName = sanitizePromptInput(raw.siteName || base.siteName, 80) || base.siteName;
  const launcherFallback = external
    ? {
        ...(base.launcher || DEFAULT_LAUNCHER_CONFIG),
        subtitle: formatBrandAvatarsSubtitle(raw.brandName || safeSiteName),
      }
    : base.launcher || DEFAULT_LAUNCHER_CONFIG;
  const resolvedLauncher = normalizeLauncherConfig(
    {
      ...(raw.position ? { position: raw.position } : {}),
      ...(raw.bottomOffset !== undefined ? { offsetY: raw.bottomOffset } : {}),
      ...(raw.launcher && typeof raw.launcher === 'object' ? raw.launcher : {}),
    },
    launcherFallback
  );

  return {
    ...base,
    ...raw,
    appId: safeAppId,
    isExternalClient: external,
    isFirstPartyApp: !external && Boolean(raw.isFirstPartyApp || !raw.isExternalClient),
    siteName: safeSiteName,
    avatarUrl: safeAvatarUrl,
    framing: resolvedFraming,
    councilAvatars: resolvedCouncilAvatars,
    brandPrimaryColor: /^#[0-9A-Fa-f]{6}$/.test(String(raw.brandPrimaryColor || raw.color || ''))
      ? String(raw.brandPrimaryColor || raw.color)
      : base.brandPrimaryColor,
    position: resolvedLauncher.position,
    launcher: resolvedLauncher,
    welcomeGreeting: sanitizePromptInput(raw.welcomeGreeting || raw.greeting || base.welcomeGreeting, 400) || base.welcomeGreeting,
    specializedRole: sanitizePromptInput(raw.specializedRole || raw.role || base.specializedRole, 60) || base.specializedRole,
    roleTitle: sanitizePromptInput(raw.roleTitle || base.roleTitle, 100) || base.roleTitle,
    roleInstructions: sanitizePromptInput(raw.roleInstructions ?? base.roleInstructions, 1600),
    calendlyUrl: safeCalendly,
    allowedOrigins: resolvedAllowedOrigins,
    knowledgeBase: safeKb,
    quickPrompts: safeQuickPrompts,
    gpuFriendlyDefault: Boolean(raw.gpuFriendlyDefault ?? base.gpuFriendlyDefault),
    audioDucking: Boolean(raw.audioDucking ?? base.audioDucking),
    features: resolvedFeatures,
  };
}

export function loadSentaientSiteConfig() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return resolveWidgetConfig(null, { isExternalClient: false });
  }
  try {
    const raw = window.localStorage.getItem(MAYA_SITE_CONFIG_STORAGE_KEY);
    if (!raw) return resolveWidgetConfig(null, { isExternalClient: false });
    const parsed = JSON.parse(raw);
    const resolved = resolveWidgetConfig(parsed, { isExternalClient: false });
    const rawSub = typeof parsed?.launcher?.subtitle === 'string' ? parsed.launcher.subtitle.trim() : '';
    if (rawSub && LEGACY_LAUNCHER_SUBTITLE_RE.test(rawSub)) {
      window.localStorage.setItem(MAYA_SITE_CONFIG_STORAGE_KEY, JSON.stringify(resolved));
    }
    return resolved;
  } catch {
    return resolveWidgetConfig(null, { isExternalClient: false });
  }
}

export function saveSentaientSiteConfig(patch) {
  const current = loadSentaientSiteConfig();
  const next = resolveWidgetConfig(
    {
      ...current,
      ...(patch || {}),
      launcher: normalizeLauncherConfig(
        {
          ...(current.launcher || {}),
          ...(patch?.position ? { position: patch.position } : {}),
          ...(patch?.launcher && typeof patch.launcher === 'object' ? patch.launcher : {}),
        },
        current.launcher || DEFAULT_LAUNCHER_CONFIG
      ),
      features: {
        ...current.features,
        ...(patch?.features || {}),
      },
    },
    { isExternalClient: false }
  );
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(MAYA_SITE_CONFIG_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(MAYA_SITE_CONFIG_EVENT, { detail: next }));
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}

export function resetSentaientSiteConfig() {
  const fresh = resolveWidgetConfig(null, { isExternalClient: false });
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(MAYA_SITE_CONFIG_STORAGE_KEY, JSON.stringify(fresh));
      window.dispatchEvent(new CustomEvent(MAYA_SITE_CONFIG_EVENT, { detail: fresh }));
    } catch {
      // ignore
    }
  }
  return fresh;
}

export function encodeEmbedConfig(config) {
  const resolved = resolveWidgetConfig(config, { isExternalClient: config?.isExternalClient ?? true });
  const wire = {
    appId: resolved.appId,
    siteId: resolved.siteId,
    siteName: resolved.siteName,
    specializedRole: resolved.specializedRole,
    roleTitle: resolved.roleTitle,
    roleInstructions: resolved.roleInstructions,
    avatarUrl: resolved.avatarUrl,
    framing: resolved.framing,
    councilAvatars: resolved.councilAvatars,
    color: resolved.brandPrimaryColor,
    position: resolved.launcher?.position || resolved.position,
    launcher: resolved.launcher,
    greeting: resolved.welcomeGreeting,
    delay: Number(resolved.proactiveGreetingDelaySeconds) || 4,
    calendly: resolved.calendlyUrl || '',
    allowedOrigins: resolved.allowedOrigins || [],
    quickPrompts: resolved.quickPrompts || [],
    gpuFriendlyDefault: Boolean(resolved.gpuFriendlyDefault),
    audioDucking: Boolean(resolved.audioDucking),
    features: resolved.features,
    isExternalClient: resolved.isExternalClient,
    knowledgeBase: Array.isArray(resolved.knowledgeBase) ? resolved.knowledgeBase.slice(0, 12) : [],
  };
  return encodeURIComponent(JSON.stringify(wire));
}

export function decodeEmbedConfig(encoded) {
  if (!encoded || typeof encoded !== 'string') return null;
  try {
    const decoded = encoded.startsWith('{') ? encoded : decodeURIComponent(encoded);
    const parsed = JSON.parse(decoded);
    if (!parsed || typeof parsed !== 'object') return null;
    return resolveWidgetConfig(parsed, {
      isExternalClient: parsed.isExternalClient !== undefined ? Boolean(parsed.isExternalClient) : true,
    });
  } catch {
    return null;
  }
}

export function resolveHostOrigin(explicitOrigin) {
  if (explicitOrigin && /^https?:\/\//i.test(explicitOrigin)) {
    return explicitOrigin.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return 'https://sentaient.com';
}

export function buildEmbedPreviewUrl(config, explicitOrigin) {
  const origin = resolveHostOrigin(explicitOrigin);
  return `${origin}/embed/maya?config=${encodeEmbedConfig(config)}`;
}

export function generateClientEmbedSnippet(config, explicitOrigin) {
  const origin = resolveHostOrigin(explicitOrigin);
  const encoded = encodeEmbedConfig(config);
  return `<!-- sentAIent Live Maya Concierge Embed -->\n<script\n  src="${origin}/maya-concierge.js"\n  data-maya-config="${encoded}"\n  async\n></script>`;
}
