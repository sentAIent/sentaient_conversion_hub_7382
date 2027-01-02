/**
 * Web Concierge Engine
 * Generates embeddable 3D avatar assistant snippets, granular feature capability controls,
 * domain origin allowlists, and specialized client role configurations powered by /embed/maya.
 */

import {
  DEFAULT_LAUNCHER_CONFIG,
  LEGACY_LAUNCHER_SUBTITLE_RE,
  buildLauncherDataAttributes,
  formatBrandAvatarsSubtitle,
  getAppLauncherDefaults,
  normalizeLauncherConfig,
  type LauncherPosition,
  type MayaLauncherConfig,
} from './maya-launcher-config';
import {
  normalizeAllowedOriginsList,
  sanitizeAvatarUrl,
  sanitizePromptInput,
  sanitizeUrl,
} from './security-guard';

export interface KnowledgeSnippet {
  id: string;
  question: string;
  answer: string;
  keywords: string[];
  category: 'pricing' | 'features' | 'support' | 'sales' | 'general';
}

export interface ConciergeLead {
  id: string;
  timestamp: number;
  name: string;
  email: string;
  company?: string;
  inquiry: string;
  status: 'new' | 'contacted' | 'qualified';
}

export interface ConciergeFeatureFlags {
  translation: boolean;
  languageLearning: boolean;
  voice: boolean;
  vision: boolean;
  attachments: boolean;
  clipRecorder: boolean;
  avatarPicker: boolean;
  livePhotorealistic: boolean;
  expressionControls: boolean;
  themePicker: boolean;
  knowledgeBase: boolean;
  pronunciation: boolean;
  memory: boolean;
  conversationHistory: boolean;
  personalityEvaluation: boolean;
  workflows: boolean;
  fourVoiceCouncil: boolean;
  personas: boolean;
  contentStudio: boolean;
  ecosystemOrchestrator: boolean;
  adminIntegrations: boolean;
  passportTierSwitcher: boolean;
  studioLink: boolean;
  leadCapture: boolean;
}

export interface ConciergeRolePreset {
  id: string;
  label: string;
  roleTitle: string;
  defaultAvatarUrl: string;
  defaultGreeting: string;
  instructions: string;
  enableLanguageLearning: boolean;
}

export interface ConciergeConfig {
  siteId: string;
  siteName: string;
  avatarPresetId: string;
  framing?: 'face' | 'portrait' | 'full';
  councilAvatars?: string[];
  specializedRole: string;
  roleTitle: string;
  roleInstructions: string;
  brandPrimaryColor: string;
  brandSecondaryColor: string;
  position: LauncherPosition;
  ecosystemAppId?: string;
  launcher: MayaLauncherConfig;
  welcomeGreeting: string;
  proactiveGreetingDelaySeconds: number;
  calendlyUrl?: string;
  hostOrigin?: string;
  allowedOrigins?: string[];
  fallbackMode: 'webgl_3d' | 'sprite_2d' | 'audio_only';
  features: ConciergeFeatureFlags;
  knowledgeBase: KnowledgeSnippet[];
}

export const CONCIERGE_FEATURE_METADATA: Array<{
  key: keyof ConciergeFeatureFlags;
  label: string;
  description: string;
}> = [
  { key: 'translation', label: 'Multilingual Translation', description: 'Live 13+ language communication without tutoring lessons' },
  { key: 'languageLearning', label: 'Language Learning (CEFR)', description: 'Interactive language-tutor drills and CEFR levels' },
  { key: 'voice', label: 'Gemini Neural Voice', description: 'Voice output, push-to-talk mic, and hands-free call' },
  { key: 'vision', label: 'Camera Vision', description: 'Live visitor webcam frames for multimodal help' },
  { key: 'attachments', label: 'File Attachments', description: 'PDF, image, and document uploads' },
  {
    key: 'clipRecorder',
    label: 'Avatar Clip Studio & Shareable Reels',
    description: 'Record talking avatar clips with live subtitles, clickable talking emojis, CapCut-style timeline editing, and peer-to-peer clip sharing.',
  },
  { key: 'avatarPicker', label: 'Visitor Avatar Switcher', description: 'Let visitors switch between 3D avatars' },
  { key: 'livePhotorealistic', label: 'Live Video Avatar Toggle', description: 'Switch between WebGL 3D and photorealistic video' },
  {
    key: 'expressionControls',
    label: 'Emoji Expressions & Limb Posing',
    description: 'Show 12 clickable facial expressions and anatomical right-click limb posing on the 3D avatar.',
  },
  { key: 'themePicker', label: 'Color Theme Customizer', description: 'Expose color palette theme picker' },
  { key: 'knowledgeBase', label: 'Knowledge Base Drawer', description: 'Expose visitor KB inspector (site KB still grounds replies)' },
  { key: 'pronunciation', label: 'Pronunciation Lexicon', description: 'Expose custom phonetic pronunciation rules' },
  { key: 'memory', label: 'Session Memory', description: 'Remember returning visitor context' },
  {
    key: 'conversationHistory',
    label: 'Full Conversation History (Opt-Out)',
    description: 'Automatically save visitor conversation history locally (can be disabled anytime by site owner or visitor).',
  },
  {
    key: 'personalityEvaluation',
    label: 'Personality Evaluation & Quizzes',
    description: 'Ongoing conversational personality assessment, 8 category quizzes, and avatar-spoken progress',
  },
  { key: 'workflows', label: 'Workflow Mode Pills', description: 'Show Concierge / Planner / Council / Socratic / Zen pills' },
  {
    key: 'fourVoiceCouncil',
    label: '4-Voice Council (4-Avatar Mode)',
    description: 'Enable 4-Voice Council with 4 equal avatar windows, roster chooser, and distinct per-seat voices.',
  },
  { key: 'personas', label: 'Persona Switcher', description: 'Allow switching base AI personas' },
  {
    key: 'contentStudio',
    label: 'Content Creation Studio & Multi-Channel Publish',
    description: 'Auto-score & flag promising convos and publish directly to Social, Website, Blog, Email & SMS.',
  },
  { key: 'ecosystemOrchestrator', label: 'sentAIent 14-App Bridge', description: 'Connect to sentAIent apps & multi-app orchestration' },
  {
    key: 'adminIntegrations',
    label: 'Calendar, Email & Liquid Banking',
    description: 'Allow Maya to integrate with Calendars, Email, Liquid Banking (Plaid/Treasury), Slack, CRM, and Webhooks.',
  },
  { key: 'passportTierSwitcher', label: 'Access Tier Switcher', description: 'Expose Explorer / Institutional / Admin dropdown' },
  { key: 'studioLink', label: 'Maya Studio Link', description: 'Show STUDIO ↗ button to full Maya app' },
  { key: 'leadCapture', label: 'Demo Booking CTA', description: 'Show Calendly Book Demo button & lead capture' },
];

export const CONCIERGE_ROLE_PRESETS: ConciergeRolePreset[] = [
  {
    id: 'sales_concierge',
    label: 'Sales & Demo Concierge',
    roleTitle: '24/7 Sales & Product Specialist',
    defaultAvatarUrl: '/avatars/enterprise/business-female-02.glb',
    defaultGreeting: 'Welcome! I can walk you through our solutions, answer pricing questions, and book a live walkthrough.',
    instructions: 'Qualify visitor needs, explain products and pricing accurately from the Knowledge Base, and help book a demo.',
    enableLanguageLearning: false,
  },
  {
    id: 'customer_support',
    label: '24/7 Customer Support Specialist',
    roleTitle: 'Customer Success & Technical Support',
    defaultAvatarUrl: '/avatars/enterprise/business-female-03.glb',
    defaultGreeting: 'Hi there! How can I troubleshoot an issue or help you get the most out of our platform today?',
    instructions: 'Resolve customer questions calmly using the site Knowledge Base and escalate scheduling when needed.',
    enableLanguageLearning: false,
  },
  {
    id: 'legal_intake',
    label: 'Legal Intake & Consultation Advisor',
    roleTitle: 'Client Intake & Practice Concierge',
    defaultAvatarUrl: '/avatars/enterprise/business-female-01.glb',
    defaultGreeting: 'Welcome. I can share practice information and help schedule a confidential attorney consultation.',
    instructions: 'Share general informational practice guidance without formal legal advice and help visitors schedule a consultation.',
    enableLanguageLearning: false,
  },
  {
    id: 'real_estate_advisor',
    label: 'Real Estate & Property Concierge',
    roleTitle: 'Commercial & Residential Property Advisor',
    defaultAvatarUrl: '/avatars/enterprise/business-male-02.glb',
    defaultGreeting: 'Welcome! Tell me about the property specs, neighborhood, or investment criteria you are looking for.',
    instructions: 'Assist buyers, tenants, and investors with property features, availability, and private tour scheduling.',
    enableLanguageLearning: false,
  },
  {
    id: 'financial_advisor',
    label: 'Wealth & Financial Client Advisor',
    roleTitle: 'Wealth Strategy & Client Relations',
    defaultAvatarUrl: '/avatars/enterprise/business-male-01.glb',
    defaultGreeting: 'Good day. I can introduce our advisory services and arrange a portfolio strategy session.',
    instructions: 'Introduce advisory capabilities and onboarding steps professionally without personalized investment advice.',
    enableLanguageLearning: false,
  },
  {
    id: 'healthcare_reception',
    label: 'Patient Scheduling & Triage Concierge',
    roleTitle: 'Patient Care Coordinator',
    defaultAvatarUrl: '/avatars/enterprise/business-female-04.glb',
    defaultGreeting: 'Hello! I can answer clinic questions, check service availability, and help arrange your visit.',
    instructions: 'Assist visitors on hours, preparation, and appointment booking without providing medical diagnoses.',
    enableLanguageLearning: false,
  },
  {
    id: 'language_coach',
    label: 'Multilingual Academy Tutor',
    roleTitle: 'CEFR Immersion & Communication Coach',
    defaultAvatarUrl: '/avatars/vrm1-sample.vrm',
    defaultGreeting: 'Hello! Pick a target language and CEFR level, and let us practice natural conversation together.',
    instructions: 'Tutor visitors interactively in their target language calibrated to CEFR proficiency.',
    enableLanguageLearning: true,
  },
  {
    id: 'custom',
    label: 'Custom Specialized Role',
    roleTitle: 'Dedicated AI Website Representative',
    defaultAvatarUrl: '/avatars/enterprise/business-male-04.glb',
    defaultGreeting: 'Hello! How can I assist you on our website today?',
    instructions: 'Represent the website accurately in your specialized role using the supplied Knowledge Base.',
    enableLanguageLearning: false,
  },
];

export const DEFAULT_EXTERNAL_CLIENT_FEATURES: ConciergeFeatureFlags = {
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

export const DEFAULT_CONCIERGE_KNOWLEDGE: KnowledgeSnippet[] = [
  {
    id: 'k1',
    question: 'How much does your service cost?',
    answer: 'Our plans start at $29/month for individuals and $199/month for enterprise teams with custom SLA.',
    keywords: ['price', 'pricing', 'cost', 'plans', 'subscription', 'how much'],
    category: 'pricing'
  },
  {
    id: 'k2',
    question: 'Can I book a live demonstration?',
    answer: 'Absolutely! Click the "Book Demo" button in our chat widget to schedule a 15-minute product tour.',
    keywords: ['demo', 'demonstration', 'tour', 'book', 'schedule', 'call'],
    category: 'sales'
  },
  {
    id: 'k3',
    question: 'How do I integrate this into my website?',
    answer: 'Integration requires just pasting a single script tag before the closing </body> tag of your HTML.',
    keywords: ['integrate', 'integration', 'install', 'setup', 'script', 'embed'],
    category: 'features'
  },
  {
    id: 'k4',
    question: 'Is user data encrypted and secure?',
    answer: 'Yes, all communications are end-to-end encrypted with zero retention of sensitive customer credentials.',
    keywords: ['security', 'secure', 'encrypt', 'privacy', 'compliance', 'gdpr'],
    category: 'support'
  }
];

export const DEFAULT_CONCIERGE_CONFIG: ConciergeConfig = {
  siteId: 'site_demo_' + Math.random().toString(36).substring(2, 8),
  siteName: 'My SaaS Platform',
  avatarPresetId: '/avatars/enterprise/business-female-02.glb',
  framing: 'face',
  councilAvatars: [],
  specializedRole: 'sales_concierge',
  roleTitle: '24/7 Sales & Product Specialist',
  roleInstructions:
    'Qualify visitor needs, explain products and pricing accurately from the Knowledge Base, and help book a demo.',
  brandPrimaryColor: '#6366f1',
  brandSecondaryColor: '#8b5cf6',
  position: 'bottom-right',
  ecosystemAppId: '',
  launcher: { ...DEFAULT_LAUNCHER_CONFIG },
  welcomeGreeting: 'Hi there! I am your 24/7 AI Concierge. How can I assist you on our website today?',
  proactiveGreetingDelaySeconds: 4,
  calendlyUrl: 'https://calendly.com/demo/maya-tour',
  allowedOrigins: [],
  fallbackMode: 'webgl_3d',
  features: { ...DEFAULT_EXTERNAL_CLIENT_FEATURES },
  knowledgeBase: DEFAULT_CONCIERGE_KNOWLEDGE
};

/**
 * Validates a concierge configuration object
 */
export function validateConciergeConfig(config: Partial<ConciergeConfig>): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!config.siteName || config.siteName.trim().length === 0) {
    errors.push('Site name is required.');
  }
  if (!config.brandPrimaryColor || !/^#[0-9A-Fa-f]{6}$/.test(config.brandPrimaryColor)) {
    errors.push('Primary brand color must be a valid hex color code.');
  }
  if (!config.welcomeGreeting || config.welcomeGreeting.trim().length < 5) {
    errors.push('Welcome greeting must be at least 5 characters long.');
  }
  return {
    valid: errors.length === 0,
    errors
  };
}

function buildWireConfig(config: ConciergeConfig) {
  const safeSiteName = sanitizePromptInput(config.siteName, 80) || 'Website';
  const brandSubtitle = formatBrandAvatarsSubtitle(safeSiteName);
  const rawSub = config.launcher?.subtitle;
  const shouldUseBrandSub =
    !config.ecosystemAppId?.trim() &&
    (!rawSub || rawSub === 'sentAIent Avatars' || LEGACY_LAUNCHER_SUBTITLE_RE.test(rawSub));
  const resolvedLauncher = normalizeLauncherConfig(
    {
      ...(config.launcher || {}),
      ...(shouldUseBrandSub ? { subtitle: brandSubtitle } : {}),
      position: config.launcher?.position || config.position,
    },
    { ...DEFAULT_LAUNCHER_CONFIG, subtitle: brandSubtitle }
  );
  return {
    siteId: sanitizePromptInput(config.siteId, 80) || 'site_demo',
    siteName: safeSiteName,
    specializedRole: sanitizePromptInput(config.specializedRole || 'sales_concierge', 60),
    roleTitle: sanitizePromptInput(config.roleTitle || 'AI Website Representative', 100),
    roleInstructions: sanitizePromptInput(config.roleInstructions || '', 1600),
    avatarUrl: sanitizeAvatarUrl(config.avatarPresetId || '/avatars/enterprise/business-female-02.glb'),
    framing: config.framing || 'face',
    councilAvatars: Array.isArray(config.councilAvatars)
      ? config.councilAvatars.map((u) => sanitizeAvatarUrl(u))
      : [],
    color: /^#[0-9A-Fa-f]{6}$/.test(String(config.brandPrimaryColor || ''))
      ? config.brandPrimaryColor
      : '#6366f1',
    position: resolvedLauncher.position,
    launcher: resolvedLauncher,
    greeting: sanitizePromptInput(config.welcomeGreeting, 400),
    delay: Math.max(0, Math.min(60, Number(config.proactiveGreetingDelaySeconds) || 4)),
    calendly: sanitizeUrl(config.calendlyUrl || '', {
      allowRelative: false,
      allowHttpLocalhost: false,
      fallback: '',
    }),
    allowedOrigins: normalizeAllowedOriginsList(config.allowedOrigins || []),
    mode: config.fallbackMode,
    isExternalClient: true,
    features: {
      ...DEFAULT_EXTERNAL_CLIENT_FEATURES,
      ...(config.features || {}),
    },
    knowledgeBase: Array.isArray(config.knowledgeBase) ? config.knowledgeBase.slice(0, 12) : [],
  };
}

export function resolveConciergeHostOrigin(explicitOrigin?: string): string {
  if (explicitOrigin && /^https?:\/\//i.test(explicitOrigin)) {
    return explicitOrigin.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return 'https://sentaient.com';
}

export function buildEmbedPreviewUrl(config: ConciergeConfig, explicitOrigin?: string): string {
  const origin = resolveConciergeHostOrigin(explicitOrigin || config.hostOrigin);
  const jsonAttr = encodeURIComponent(JSON.stringify(buildWireConfig(config)));
  return `${origin}/embed/maya?config=${jsonAttr}`;
}

/**
 * Generates the 1-line script tag backed by the live sentAIent /embed/maya & /maya-concierge.js runtime
 */
export function generateEmbedSnippet(config: ConciergeConfig, explicitOrigin?: string): string {
  const origin = resolveConciergeHostOrigin(explicitOrigin || config.hostOrigin);
  if (config.ecosystemAppId && config.ecosystemAppId.trim()) {
    const cleanApp = sanitizePromptInput(config.ecosystemAppId, 40).toLowerCase();
    const baseLauncher = getAppLauncherDefaults(cleanApp);
    const attrs = buildLauncherDataAttributes(
      { ...(config.launcher || {}), position: config.launcher?.position || config.position },
      baseLauncher
    );
    const attrLines = attrs
      .map(([k, v]) => `\n  ${k}="${String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`)
      .join('');
    return `<!-- sentAIent Ecosystem Maya Copilot (${cleanApp}) -->\n<script\n  src="${origin}/maya-concierge.js"\n  data-maya-app="${cleanApp}"${attrLines}\n  async\n></script>`;
  }
  const jsonAttr = encodeURIComponent(JSON.stringify(buildWireConfig(config)));
  return `<!-- sentAIent Live 3D Maya Concierge Embed -->\n<script\n  src="${origin}/maya-concierge.js"\n  data-maya-config="${jsonAttr}"\n  async\n></script>`;
}

/**
 * Queries the knowledge base with fallback matching
 */
export function queryConciergeKnowledge(
  query: string,
  knowledge: KnowledgeSnippet[] = DEFAULT_CONCIERGE_KNOWLEDGE
): { answer: string; confidence: number; source?: string } {
  const cleanQuery = query.toLowerCase().trim();
  let bestMatch: KnowledgeSnippet | null = null;
  let highestScore = 0;

  for (const item of knowledge) {
    let score = 0;
    for (const kw of item.keywords) {
      if (cleanQuery.includes(kw.toLowerCase())) {
        score += 1;
      }
    }
    if (cleanQuery.includes(item.question.toLowerCase().replace(/[^a-z0-9 ]/g, ''))) {
      score += 3;
    }
    if (score > highestScore) {
      highestScore = score;
      bestMatch = item;
    }
  }

  if (bestMatch && highestScore > 0) {
    const confidence = Math.min(1.0, 0.5 + highestScore * 0.2);
    return {
      answer: bestMatch.answer,
      confidence,
      source: bestMatch.question
    };
  }

  return {
    answer: "I'd be glad to help with that! Would you like me to connect you with our team or schedule a quick walkthrough?",
    confidence: 0.35
  };
}

/**
 * Captures a lead submitted through the concierge widget
 */
export function captureConciergeLead(lead: Partial<ConciergeLead>): { success: boolean; leadId: string; error?: string } {
  if (!lead.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) {
    return { success: false, leadId: '', error: 'Valid email is required.' };
  }
  const leadId = 'lead_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 6);
  return {
    success: true,
    leadId
  };
}
