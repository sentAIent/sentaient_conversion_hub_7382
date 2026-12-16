import {
  applyScriptTone,
  buildSubtitleCuesFromSpeech,
  createClipProject,
  insertEmojiOnTimeline,
  loadSavedClips,
  saveClipToInbox,
  stripScriptActionTags,
  syncSubtitlesFromScript,
  type AvatarClipProject,
  type ClipActionCue,
  type ClipAspectRatio,
  type ClipBodyMovement,
  type ClipEmojiEvent,
  type ClipExpressionId,
  type ClipSceneBackdrop,
  type ClipScriptToneId,
  type ClipSubtitleStyle,
} from './avatar-clip-studio';
import {
  CLIP_SCRIPT_LIBRARY,
  enqueueAutopilotAvatarCampaign,
  loadAutopilotCampaignQueue,
  stageClipForAutopilot,
  type AutopilotAvatarCampaignItem,
  type ClipChannelId,
  type ClipScriptTemplate,
} from './clip-studio-library';
import { AVATAR_PRESET_OPTIONS, type AvatarPresetOption } from './avatar-presets';
import type { StoredConversation } from './conversation-store';

export interface TerminologyEntry {
  term: string;
  aliases: string[];
  category:
    | 'finance_quant'
    | 'real_estate'
    | 'engineering_security'
    | 'marketing_growth'
    | 'legal_compliance'
    | 'lifestyle_sports'
    | 'sentaient_ecosystem';
  definition: string;
  pronunciationHint?: string;
}

export const DOMAIN_TERMINOLOGY_GLOSSARY: TerminologyEntry[] = [
  // Finance & Quant
  { term: 'ROI', aliases: ['return on investment', 'payback', 'yield'], category: 'finance_quant', definition: 'Return on Investment — net value gained divided by total cost.', pronunciationHint: 'R O I' },
  { term: 'GAAP', aliases: ['generally accepted accounting principles', 'accounting ledger'], category: 'finance_quant', definition: 'Standardized financial reporting & ledger reconciliation rules.', pronunciationHint: 'gap' },
  { term: 'EBITDA', aliases: ['operating profit', 'earnings before interest'], category: 'finance_quant', definition: 'Operating profitability measure before interest, taxes, depreciation & amortization.', pronunciationHint: 'ee-bit-dah' },
  { term: 'Contango', aliases: ['futures curve', 'algo trading', 'quant', 'vix', 'volatility'], category: 'finance_quant', definition: 'Futures market pricing structure & sentAIent high-frequency quant engine.', pronunciationHint: 'con-tang-go' },
  { term: 'Sharpe', aliases: ['sharpe ratio', 'risk adjusted return'], category: 'finance_quant', definition: 'Excess return earned per unit of portfolio volatility.', pronunciationHint: 'Sharp' },
  { term: 'Kelly', aliases: ['kelly criterion', 'bankroll sizing', 'fantasyquant'], category: 'finance_quant', definition: 'Mathematical position-sizing formula balancing edge and variance.' },
  { term: 'Treasury', aliases: ['cashflow', 'plaid', 'liquid banking', 'tax-loss harvesting'], category: 'finance_quant', definition: 'Liquidity, automated cashflow, bank linking, and multi-entity accounting via Liquid.' },
  { term: 'CAPEX', aliases: ['capital expenditure', 'cap ex', 'infrastructure spend'], category: 'finance_quant', definition: 'Capital Expenditure invested in durable hardware, infrastructure, or long-term assets.', pronunciationHint: 'cap ex' },

  // Real Estate
  { term: 'Cap Rate', aliases: ['capitalization rate', 'noi yield', 'multifamily yield'], category: 'real_estate', definition: 'Annual Net Operating Income divided by current property valuation.' },
  { term: 'NOI', aliases: ['net operating income', 'property cashflow'], category: 'real_estate', definition: 'Property rental revenue minus operating expenses before debt service.', pronunciationHint: 'N O I' },
  { term: 'CRE', aliases: ['commercial real estate', 'real estate', 'property', 'zoning', 'parcel'], category: 'real_estate', definition: 'Commercial real estate underwriting, zoning, and parcel analysis via Sphinx.' },

  // Engineering & Security
  { term: 'Zero-Trust', aliases: ['zero trust', 'lightspeed', 'defense in depth', 'cybersecurity'], category: 'engineering_security', definition: 'Security model requiring strict origin, auth, and least-privilege verification everywhere.' },
  { term: 'CSP', aliases: ['content security policy', 'xss protection'], category: 'engineering_security', definition: 'HTTP header policy restricting script execution, framing, and network exfiltration.' },
  { term: 'SSRF', aliases: ['server-side request forgery', 'metadata block', 'webhook security'], category: 'engineering_security', definition: 'Blocking outbound server requests to internal networks or cloud metadata endpoints.' },
  { term: 'API', aliases: ['endpoint', 'webhook', 'integration', 'sdk'], category: 'engineering_security', definition: 'Programmatic integration layer connecting software and live data pipelines.' },
  { term: 'SaaS', aliases: ['software as a service', 'cloud platform', 'subscription software'], category: 'engineering_security', definition: 'Cloud-delivered multi-tenant Software as a Service architecture.', pronunciationHint: 'sass' },
  { term: 'SOC2', aliases: ['soc 2', 'type ii compliance', 'security audit'], category: 'legal_compliance', definition: 'AICPA Trust Services Criteria compliance standard for customer data security.', pronunciationHint: 'sock two' },
  { term: 'HIPAA', aliases: ['healthcare compliance', 'phi protection', 'medical privacy'], category: 'legal_compliance', definition: 'Healthcare privacy & security standard protecting patient health information.', pronunciationHint: 'hip-ah' },

  // Marketing & Growth
  { term: 'UGC', aliases: ['user generated content', 'creator video', 'influencer'], category: 'marketing_growth', definition: 'Authentic creator-style video crafted for organic social reach and high trust.' },
  { term: 'Autopilot', aliases: ['automated campaigns', 'omnichannel', 'campaign queue', 'video engine'], category: 'marketing_growth', definition: 'sentAIent Autonomous Marketing & Avatar Video Studio powering omnichannel publishing.' },
  { term: 'Conversion Funnel', aliases: ['onboarding', 'lead capture', 'demo booking', 'retention'], category: 'marketing_growth', definition: 'End-to-end journey guiding prospects from first question to booked customer.' },
  { term: 'A/B Hook', aliases: ['hook variant', 'pattern interrupt', 'scroll stopper'], category: 'marketing_growth', definition: 'Testing multiple opening 3-second hooks to maximize viewer watch-through.' },

  // Legal & Compliance
  { term: 'NDA', aliases: ['non-disclosure agreement', 'confidentiality', 'contract review'], category: 'legal_compliance', definition: 'Confidentiality agreement audited quickly with Legal Eagle.', pronunciationHint: 'N D A' },
  { term: 'Redline', aliases: ['clause audit', 'liability', 'indemnification', 'legal eagle'], category: 'legal_compliance', definition: 'Automated clause-by-clause risk review and balanced contract markup.' },

  // Lifestyle & Sports
  { term: 'Backcountry', aliases: ['snowboard', 'alpine', 'powder', 'winter sports', 'layering'], category: 'lifestyle_sports', definition: 'Cold-weather alpine snowboarding, safety gear, and technical layering workflows.' },
  { term: 'Street Skate', aliases: ['skateboard', 'skate', 'board', 'action sports'], category: 'lifestyle_sports', definition: 'Skateboard mechanics, protective gear, and dynamic full-body trick coverage.' },
  { term: 'Recovery & HIIT', aliases: ['workout', 'training', 'fitness', 'elevate', 'endurance'], category: 'lifestyle_sports', definition: 'Structured athletic conditioning, altitude adaptation, and sustainable recovery.' },

  // sentAIent Ecosystem
  { term: 'sentAIent', aliases: ['sentaient ecosystem', '14 apps', 'multi-app orchestrator'], category: 'sentaient_ecosystem', definition: 'Autonomous AI App Ecosystem uniting 14 specialized platforms under Maya.', pronunciationHint: 'sentient' },
  { term: 'Sphinx', aliases: ['geospatial', 'parcel recon'], category: 'sentaient_ecosystem', definition: 'sentAIent Real Estate & Geospatial Intelligence platform.' },
  { term: 'Liquid', aliases: ['accounting', 'ledger', 'banking', 'gaap'], category: 'sentaient_ecosystem', definition: 'sentAIent Autonomous Accounting, Banking & Treasury platform.' },
  { term: 'Matrix', aliases: ['code generation', 'architecture'], category: 'sentaient_ecosystem', definition: 'sentAIent Autonomous Software Engineering & Deep Technical Research platform.' },
  { term: 'MindWave', aliases: ['binaural', 'focus audio', 'soundscape'], category: 'sentaient_ecosystem', definition: 'sentAIent Neuro-Acoustic Cognitive Audio Lab for deep flow states.', pronunciationHint: 'Mind Wave' },
  { term: 'Icebreaker', aliases: ['venues', 'social meetup', 'events'], category: 'sentaient_ecosystem', definition: 'sentAIent Real-World Venue Discovery & Live Social Connections platform.' },
];

const STOPWORDS = new Set([
  'about', 'above', 'after', 'again', 'against', 'all', 'almost', 'alone', 'along', 'already', 'also',
  'although', 'always', 'among', 'another', 'any', 'anyone', 'anything', 'around', 'because', 'been',
  'before', 'being', 'below', 'between', 'both', 'could', 'doing', 'during', 'each', 'either', 'enough',
  'every', 'everyone', 'first', 'from', 'further', 'getting', 'great', 'have', 'having', 'here', 'hers',
  'herself', 'himself', 'however', 'into', 'just', 'keep', 'know', 'like', 'make', 'making', 'many',
  'maybe', 'might', 'more', 'most', 'much', 'must', 'myself', 'need', 'never', 'only', 'other', 'ours',
  'over', 'please', 'quick', 'really', 'right', 'same', 'should', 'since', 'some', 'someone', 'something',
  'still', 'such', 'sure', 'take', 'than', 'that', 'their', 'them', 'then', 'there', 'these', 'they',
  'thing', 'think', 'this', 'those', 'though', 'through', 'today', 'together', 'very', 'want', 'wanted',
  'watch', 'were', 'what', 'when', 'where', 'whether', 'which', 'while', 'with', 'within', 'without',
  'would', 'your', 'yours', 'maya', 'hello', 'hey', 'share', 'video', 'clip',
]);

export interface ClipSummaryBundle {
  oneLiner: string;
  synopsis: string;
  takeaways: string[];
}

export interface KeywordExtractionResult {
  keywords: string[];
  terminology: string[];
  terminologyDetails: TerminologyEntry[];
}

export type DirectorStylePresetId =
  | 'apple_keynote'
  | 'tiktok_ugc'
  | 'bloomberg_desk'
  | 'friendly_explainer'
  | 'action_lifestyle'
  | 'founder_fireside';

export interface DirectorStylePreset {
  id: DirectorStylePresetId;
  label: string;
  tagline: string;
  aspectRatio: ClipAspectRatio;
  openingFraming: 'face' | 'portrait' | 'full';
  shotProgression: string;
  lightingMood: string;
  sceneBackdrop: ClipSceneBackdrop;
  subtitleStyle: ClipSubtitleStyle;
  toneId: ClipScriptToneId;
  targetWpm: number;
}

export const DIRECTOR_STYLE_PRESETS: DirectorStylePreset[] = [
  {
    id: 'apple_keynote',
    label: 'Apple Keynote',
    tagline: 'Clean dark minimalist stage, slow push-in clarity, executive polish',
    aspectRatio: '16:9',
    openingFraming: 'portrait',
    shotProgression: 'Open waist-up (portrait) -> hold calm eye contact for hook -> wide full-body posture shift for key reveal -> punch-in face close-up for closing CTA',
    lightingMood: 'Crisp studio key light with cool rim separation',
    sceneBackdrop: 'studio-dark',
    subtitleStyle: 'minimal',
    toneId: 'executive',
    targetWpm: 138,
  },
  {
    id: 'tiktok_ugc',
    label: 'TikTok / Reels UGC',
    tagline: 'Close vertical frame, fast conversational hook, high-energy emojis',
    aspectRatio: '9:16',
    openingFraming: 'face',
    shotProgression: 'Tight close-up (face) at 0s -> lean-in animated gestures (portrait) at 5s -> kinetic captions throughout -> energetic wave close',
    lightingMood: 'Warm lifestyle fill light with soft background bokeh',
    sceneBackdrop: 'sunset-warm',
    subtitleStyle: 'kinetic',
    toneId: 'casual',
    targetWpm: 162,
  },
  {
    id: 'bloomberg_desk',
    label: 'Bloomberg Executive Desk',
    tagline: 'Institutional financial authority, crisp data callouts & steady posture',
    aspectRatio: '16:9',
    openingFraming: 'portrait',
    shotProgression: 'Centered newsroom portrait -> deliberate nod on key metrics -> confident lower-third data overlay -> measured closing sign-off',
    lightingMood: 'Cool high-contrast institutional broadcast lighting',
    sceneBackdrop: 'emerald-lux',
    subtitleStyle: 'classic',
    toneId: 'executive',
    targetWpm: 144,
  },
  {
    id: 'friendly_explainer',
    label: 'Friendly Explainer',
    tagline: 'Bright educational studio, clear numbered beats, encouraging warmth',
    aspectRatio: '16:9',
    openingFraming: 'portrait',
    shotProgression: 'Friendly wave opener (portrait) -> count out 3 clear takeaways with open palms -> steady close-up recap & CTA banner',
    lightingMood: 'Bright airy daylight studio key',
    sceneBackdrop: 'clean-light',
    subtitleStyle: 'classic',
    toneId: 'warm',
    targetWpm: 146,
  },
  {
    id: 'action_lifestyle',
    label: 'Sports & Lifestyle',
    tagline: 'Full-body athleticism & gear showcase, upbeat rhythmic movement',
    aspectRatio: '9:16',
    openingFraming: 'full',
    shotProgression: 'Full-body stance showcasing gear/wardrobe at 0s -> dynamic motion pan -> portrait gear callout -> celebrate finisher punch-in',
    lightingMood: 'High-contrast vivid athletic edge glow',
    sceneBackdrop: 'neon-cyber',
    subtitleStyle: 'kinetic',
    toneId: 'hype',
    targetWpm: 158,
  },
  {
    id: 'founder_fireside',
    label: 'Founder Fireside',
    tagline: 'Square 1:1 authentic story, empathetic rhythm, direct eye connection',
    aspectRatio: '1:1',
    openingFraming: 'face',
    shotProgression: 'Intimate close-up (face) opener -> thoughtful pause on turning point -> warm nod & direct invitation at close',
    lightingMood: 'Soft golden-hour amber key light',
    sceneBackdrop: 'sunset-warm',
    subtitleStyle: 'minimal',
    toneId: 'empathetic',
    targetWpm: 136,
  },
];

export interface DirectedBeat {
  beatIndex: number;
  label: string;
  startSec: number;
  endSec: number;
  spokenText: string;
  cameraFraming: 'face' | 'portrait' | 'full';
  cameraDirection: string;
  expression: ClipExpressionId;
  movement: ClipBodyMovement;
  visualOverlay: string;
}

export interface DirectedProductionBlueprint {
  id: string;
  title: string;
  topic: string;
  oneLiner: string;
  synopsis: string;
  takeaways: string[];
  keywords: string[];
  terminology: string[];
  pronunciationRules: Array<{ term: string; spoken: string; enabled: boolean }>;
  stylePreset: DirectorStylePreset;
  channelId: ClipChannelId;
  script: string;
  cleanSpokenScript: string;
  beats: DirectedBeat[];
  cameraPlan: {
    aspectRatio: ClipAspectRatio;
    openingFraming: 'face' | 'portrait' | 'full';
    shotProgression: string;
    lightingMood: string;
    sceneBackdrop: ClipSceneBackdrop;
    subtitleStyle: ClipSubtitleStyle;
    lowerThirdTitle: string;
    lowerThirdSubtitle: string;
    ctaBannerText: string;
  };
  castingPlan: {
    avatarUrl: string;
    avatarName: string;
    avatarCategory: string;
    recommendedOutfitLabel: string;
    recommendedAccessories: string[];
    rationale: string;
  };
  deliveryPlan: {
    toneId: ClipScriptToneId;
    voiceName: string;
    targetWpm: number;
    emphasisWords: string[];
    estimatedSeconds: number;
  };
  choreographyPlan: {
    actionCues: ClipActionCue[];
    emojiEvents: ClipEmojiEvent[];
  };
}

export type VaultSourceType =
  | 'recorded_clip'
  | 'autopilot_campaign'
  | 'flagged_conversation'
  | 'script_template';

export interface UnifiedVaultItem {
  id: string;
  sourceType: VaultSourceType;
  title: string;
  oneLiner: string;
  synopsis: string;
  takeaways: string[];
  keywords: string[];
  terminology: string[];
  script: string;
  avatarName?: string;
  avatarUrl?: string;
  aspectRatio?: ClipAspectRatio;
  toneId?: string;
  cameraFraming?: 'face' | 'portrait' | 'full';
  directorStyle?: string;
  createdAt?: string;
  durationSec?: number;
  relevanceScore: number;
  matchedTerms: string[];
  rawClip?: AvatarClipProject;
  rawCampaign?: AutopilotAvatarCampaignItem;
  rawConversation?: StoredConversation;
  rawTemplate?: ClipScriptTemplate;
}

export interface VaultSearchResult {
  query: string;
  items: UnifiedVaultItem[];
  videoItems: UnifiedVaultItem[];
  totalMatches: number;
  hasGap: boolean;
  expandedTerms: string[];
  matchedTerminology: TerminologyEntry[];
  allKnownTags: string[];
}

export interface ConversationGapItem {
  topic: string;
  askCount: number;
  matchingClipsCount: number;
  sampleQuestion: string;
  recommendedStyle: DirectorStylePresetId;
  suggestedKeywords: string[];
}

export interface SmartLivingPlaylist {
  id: string;
  name: string;
  query: string;
  createdAt: string;
  description?: string;
}

export const SMART_PLAYLISTS_STORAGE_KEY = 'sentaient_smart_playlists_v1';
const PRONUNCIATION_STORAGE_KEY = 'sentaient_maya_pronunciations_v1';

let memorySmartPlaylists: SmartLivingPlaylist[] = [];

function normalizeClean(text: unknown): string {
  return String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

export function expandQueryTerms(query: string): string[] {
  const clean = normalizeClean(query).toLowerCase();
  if (!clean) return [];
  const terms = new Set<string>([clean]);

  for (const token of clean.split(/[^a-z0-9._-]+/).filter((t) => t.length >= 2)) {
    terms.add(token);
  }

  for (const entry of DOMAIN_TERMINOLOGY_GLOSSARY) {
    const termLower = entry.term.toLowerCase();
    const allForms = [termLower, ...entry.aliases.map((a) => a.toLowerCase())];
    const matched = allForms.some((form) => clean.includes(form) || form.includes(clean));
    if (matched) {
      for (const form of allForms) terms.add(form);
    }
  }

  return Array.from(terms);
}

export function extractKeywordsAndTerminology(
  text: string,
  extraMeta?: { title?: string; tags?: string[]; existingKeywords?: string[]; brandName?: string }
): KeywordExtractionResult {
  const combined = [
    extraMeta?.title || '',
    extraMeta?.brandName || '',
    stripScriptActionTags(text || ''),
  ]
    .filter(Boolean)
    .join(' ');
  const lower = combined.toLowerCase();

  const matchedDetails: TerminologyEntry[] = [];
  const seenTerms = new Set<string>();

  for (const entry of DOMAIN_TERMINOLOGY_GLOSSARY) {
    const candidates = [entry.term, ...entry.aliases];
    const hit = candidates.some((c) => lower.includes(c.toLowerCase()));
    if (hit && !seenTerms.has(entry.term)) {
      seenTerms.add(entry.term);
      matchedDetails.push(entry);
    }
  }

  const freq = new Map<string, number>();
  for (const token of lower.split(/[^a-z0-9_-]+/)) {
    if (token.length < 3 || STOPWORDS.has(token) || /^\d+$/.test(token)) continue;
    freq.set(token, (freq.get(token) || 0) + 1);
  }

  const topTokens = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([word]) => word);

  const keywordSet = new Set<string>();
  for (const manual of extraMeta?.existingKeywords || []) {
    const clean = normalizeClean(manual);
    if (clean) keywordSet.add(clean);
  }
  for (const t of extraMeta?.tags || []) {
    const clean = normalizeClean(t);
    if (clean && !STOPWORDS.has(clean.toLowerCase())) keywordSet.add(clean);
  }
  for (const term of seenTerms) keywordSet.add(term);
  for (const tok of topTokens) keywordSet.add(tok);

  return {
    keywords: Array.from(keywordSet).slice(0, 16),
    terminology: Array.from(seenTerms),
    terminologyDetails: matchedDetails,
  };
}

export function generateClipSummary(input: {
  title?: string;
  script?: string;
  subtitles?: Array<{ text?: string }>;
  directorPrompt?: string;
  brandName?: string;
}): ClipSummaryBundle {
  const rawScript =
    stripScriptActionTags(input.script || '') ||
    (Array.isArray(input.subtitles) ? input.subtitles.map((s) => s.text || '').join(' ').trim() : '') ||
    normalizeClean(input.directorPrompt || '');

  const cleanBody = normalizeClean(rawScript).replace(/\n+/g, ' ');
  const sentences = cleanBody
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);

  const title = normalizeClean(input.title || '') || 'Avatar Video Highlight';
  const oneLinerSource = sentences[0] || cleanBody || title;
  const oneLiner =
    oneLinerSource.length <= 112 ? oneLinerSource : `${oneLinerSource.slice(0, 109).trim()}...`;

  let synopsis = sentences.slice(0, 2).join(' ');
  if (!synopsis) {
    synopsis = `${title}${input.brandName ? ` for ${input.brandName}` : ''} — ready-to-publish avatar video clip.`;
  } else if (synopsis.length > 260) {
    synopsis = `${synopsis.slice(0, 257).trim()}...`;
  }

  const takeaways = sentences
    .slice(0, 3)
    .map((s) => (s.length <= 140 ? s : `${s.slice(0, 137).trim()}...`));
  if (takeaways.length === 0) {
    takeaways.push(oneLiner);
  }

  return { oneLiner, synopsis, takeaways };
}

export function enrichClipWithCatalogMeta(clip: AvatarClipProject): AvatarClipProject {
  const extracted = extractKeywordsAndTerminology(clip.script || clip.directorPrompt || '', {
    title: clip.title,
    existingKeywords: clip.keywords,
    brandName: clip.brandName,
    tags: clip.sharedPlatforms,
  });
  const summary = generateClipSummary({
    title: clip.title,
    script: clip.script,
    subtitles: clip.subtitles,
    directorPrompt: clip.directorPrompt,
    brandName: clip.brandName,
  });

  return {
    ...clip,
    keywords: clip.keywords?.length ? Array.from(new Set([...clip.keywords, ...extracted.keywords])).slice(0, 18) : extracted.keywords,
    terminology: clip.terminology?.length
      ? Array.from(new Set([...clip.terminology, ...extracted.terminology]))
      : extracted.terminology,
    oneLiner: clip.oneLiner || summary.oneLiner,
    synopsis: clip.synopsis || summary.synopsis,
    takeaways: clip.takeaways?.length ? clip.takeaways : summary.takeaways,
  };
}

export function saveEnrichedClipToInbox(clip: AvatarClipProject): AvatarClipProject[] {
  return saveClipToInbox(enrichClipWithCatalogMeta(clip));
}

export function updateClipCatalogMetadata(
  clipId: string,
  patch: { keywords?: string[]; oneLiner?: string; synopsis?: string }
): AvatarClipProject[] {
  const existing = loadSavedClips().find((c) => c.id === clipId);
  if (!existing) return loadSavedClips();
  const next = enrichClipWithCatalogMeta({
    ...existing,
    ...(patch.keywords ? { keywords: patch.keywords } : {}),
    ...(patch.oneLiner !== undefined ? { oneLiner: patch.oneLiner } : {}),
    ...(patch.synopsis !== undefined ? { synopsis: patch.synopsis } : {}),
  });
  return saveClipToInbox(next);
}

export function indexClipsAndContent(sources?: {
  clips?: AvatarClipProject[];
  campaigns?: AutopilotAvatarCampaignItem[];
  conversations?: StoredConversation[];
  includeTemplates?: boolean;
}): UnifiedVaultItem[] {
  const clips = (sources?.clips ?? loadSavedClips()).map(enrichClipWithCatalogMeta);
  const campaigns = sources?.campaigns ?? loadAutopilotCampaignQueue();
  const conversations = sources?.conversations ?? [];
  const includeTemplates = sources?.includeTemplates !== false;

  const items: UnifiedVaultItem[] = [];

  for (const clip of clips) {
    items.push({
      id: clip.id,
      sourceType: 'recorded_clip',
      title: clip.title,
      oneLiner: clip.oneLiner || clip.title,
      synopsis: clip.synopsis || clip.script,
      takeaways: clip.takeaways || [],
      keywords: clip.keywords || [],
      terminology: clip.terminology || [],
      script: clip.script || '',
      avatarName: clip.avatarName,
      avatarUrl: clip.avatarUrl,
      aspectRatio: clip.aspectRatio,
      toneId: clip.scriptTone || 'original',
      cameraFraming: clip.cameraFraming,
      directorStyle: clip.directorStyle,
      createdAt: clip.createdAt,
      durationSec: clip.durationSec,
      relevanceScore: 50,
      matchedTerms: [],
      rawClip: clip,
    });
  }

  for (const camp of campaigns) {
    const ext = extractKeywordsAndTerminology(camp.script || '', {
      title: camp.title,
      existingKeywords: camp.keywords,
      brandName: camp.brand,
    });
    const sum = generateClipSummary({
      title: camp.title,
      script: camp.script,
      brandName: camp.brand,
    });
    items.push({
      id: camp.id,
      sourceType: 'autopilot_campaign',
      title: camp.title,
      oneLiner: camp.oneLiner || sum.oneLiner,
      synopsis: camp.synopsis || sum.synopsis,
      takeaways: camp.takeaways?.length ? camp.takeaways : sum.takeaways,
      keywords: camp.keywords?.length ? camp.keywords : ext.keywords,
      terminology: camp.terminology?.length ? camp.terminology : ext.terminology,
      script: camp.script,
      avatarName: camp.avatarName,
      avatarUrl: camp.avatarUrl,
      aspectRatio: camp.aspectRatio,
      toneId: camp.projectSnapshot?.scriptTone || 'original',
      cameraFraming: camp.cameraFraming,
      directorStyle: camp.directorStyle,
      createdAt: camp.createdAt,
      durationSec: camp.projectSnapshot?.durationSec,
      relevanceScore: 52,
      matchedTerms: [],
      rawCampaign: camp,
    });
  }

  for (const conv of conversations) {
    const joined = (conv.messages || []).map((m) => m.content).join(' ');
    if (!joined.trim()) continue;
    const ext = extractKeywordsAndTerminology(joined, { title: conv.title });
    const assistantJoined = (conv.messages || [])
      .filter((m) => m.role === 'assistant')
      .map((m) => m.content)
      .join(' ');
    const sum = generateClipSummary({ title: conv.title, script: assistantJoined || joined });
    items.push({
      id: conv.id,
      sourceType: 'flagged_conversation',
      title: conv.title,
      oneLiner: sum.oneLiner,
      synopsis: sum.synopsis,
      takeaways: sum.takeaways,
      keywords: ext.keywords,
      terminology: ext.terminology,
      script: assistantJoined || joined,
      avatarName: conv.avatarName || 'Maya AI',
      avatarUrl: conv.avatarUrl,
      aspectRatio: '16:9',
      createdAt: conv.updatedAt || conv.createdAt,
      relevanceScore: 44,
      matchedTerms: [],
      rawConversation: conv,
    });
  }

  if (includeTemplates) {
    for (const tpl of CLIP_SCRIPT_LIBRARY) {
      const ext = extractKeywordsAndTerminology(tpl.script, {
        title: tpl.title,
        tags: tpl.tags,
      });
      const sum = generateClipSummary({ title: tpl.title, script: tpl.script });
      items.push({
        id: tpl.id,
        sourceType: 'script_template',
        title: tpl.title,
        oneLiner: sum.oneLiner,
        synopsis: sum.synopsis,
        takeaways: sum.takeaways,
        keywords: ext.keywords,
        terminology: ext.terminology,
        script: tpl.script,
        toneId: 'original',
        relevanceScore: 40,
        matchedTerms: [],
        rawTemplate: tpl,
      });
    }
  }

  return items;
}

export function searchUnifiedContentVault(
  query: string,
  sources?: {
    clips?: AvatarClipProject[];
    campaigns?: AutopilotAvatarCampaignItem[];
    conversations?: StoredConversation[];
    includeTemplates?: boolean;
  },
  filters?: {
    sourceType?: VaultSourceType | 'all';
    toneId?: string;
    aspectRatio?: ClipAspectRatio | 'all';
  }
): VaultSearchResult {
  const allIndexed = indexClipsAndContent(sources);
  const cleanQuery = normalizeClean(query);
  const expandedTerms = expandQueryTerms(cleanQuery);

  const tagCounts = new Map<string, number>();
  for (const item of allIndexed) {
    for (const k of [...item.terminology, ...item.keywords]) {
      tagCounts.set(k, (tagCounts.get(k) || 0) + 1);
    }
  }
  const allKnownTags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 24)
    .map(([tag]) => tag);

  const matchedTerminology = cleanQuery
    ? DOMAIN_TERMINOLOGY_GLOSSARY.filter((entry) =>
        expandedTerms.some(
          (t) =>
            entry.term.toLowerCase() === t ||
            entry.aliases.some((a) => a.toLowerCase() === t)
        )
      )
    : [];

  const filtered = allIndexed.filter((item) => {
    if (filters?.sourceType && filters.sourceType !== 'all' && item.sourceType !== filters.sourceType) {
      return false;
    }
    if (filters?.aspectRatio && filters.aspectRatio !== 'all' && item.aspectRatio && item.aspectRatio !== filters.aspectRatio) {
      return false;
    }
    if (filters?.toneId && filters.toneId !== 'all' && item.toneId && item.toneId !== filters.toneId) {
      return false;
    }
    return true;
  });

  if (!cleanQuery) {
    const videoItems = filtered.filter(
      (i) => i.sourceType === 'recorded_clip' || i.sourceType === 'autopilot_campaign'
    );
    return {
      query: cleanQuery,
      items: filtered,
      videoItems,
      totalMatches: filtered.length,
      hasGap: false,
      expandedTerms: [],
      matchedTerminology: [],
      allKnownTags,
    };
  }

  const scored: UnifiedVaultItem[] = [];
  for (const item of filtered) {
    const titleLower = item.title.toLowerCase();
    const keywordsLower = item.keywords.map((k) => k.toLowerCase());
    const termsLower = item.terminology.map((t) => t.toLowerCase());
    const synopsisLower = item.synopsis.toLowerCase();
    const scriptLower = item.script.toLowerCase();

    let score = 0;
    const matched = new Set<string>();

    for (const qTerm of expandedTerms) {
      const isDirectQuery = qTerm === cleanQuery.toLowerCase();
      if (termsLower.some((t) => t === qTerm || t.includes(qTerm))) {
        score += isDirectQuery ? 38 : 24;
        matched.add(qTerm);
      }
      if (keywordsLower.some((k) => k === qTerm || k.includes(qTerm))) {
        score += isDirectQuery ? 32 : 18;
        matched.add(qTerm);
      }
      if (titleLower.includes(qTerm)) {
        score += isDirectQuery ? 28 : 15;
        matched.add(qTerm);
      }
      if (synopsisLower.includes(qTerm)) {
        score += 14;
        matched.add(qTerm);
      }
      if (scriptLower.includes(qTerm)) {
        score += 10;
        matched.add(qTerm);
      }
    }

    if (score > 0) {
      const sourceBoost =
        item.sourceType === 'recorded_clip'
          ? 12
          : item.sourceType === 'autopilot_campaign'
          ? 10
          : item.sourceType === 'flagged_conversation'
          ? 5
          : 0;
      scored.push({
        ...item,
        relevanceScore: score + sourceBoost,
        matchedTerms: Array.from(matched).slice(0, 6),
      });
    }
  }

  scored.sort((a, b) => b.relevanceScore - a.relevanceScore);
  const videoItems = scored.filter(
    (i) => i.sourceType === 'recorded_clip' || i.sourceType === 'autopilot_campaign'
  );

  return {
    query: cleanQuery,
    items: scored,
    videoItems,
    totalMatches: scored.length,
    hasGap: cleanQuery.length >= 2 && videoItems.length === 0,
    expandedTerms,
    matchedTerminology,
    allKnownTags,
  };
}

function chooseSmartCasting(topic: string, style: DirectorStylePreset): DirectedProductionBlueprint['castingPlan'] {
  const lower = topic.toLowerCase();
  const findByMatch = (re: RegExp): AvatarPresetOption | undefined =>
    AVATAR_PRESET_OPTIONS.find((a) => re.test(`${a.name} ${a.subtitle || ''} ${a.enterpriseDomain || ''}`));

  let chosen: AvatarPresetOption | undefined;
  let recommendedOutfitLabel = 'Executive Tailored Suit';
  let recommendedAccessories: string[] = ['glasses-modern'];
  let rationale = 'Balanced conversational clarity and studio presence.';

  if (/\b(snowboard|ski|powder|alpine|winter|mountain|backcountry)\b/i.test(lower)) {
    chosen = findByMatch(/skyler/i);
    recommendedOutfitLabel = 'Backcountry Alpine Snowboard Kit';
    recommendedAccessories = ['snowboard-kit', 'ski-goggles', 'beanie'];
    rationale = 'Athletic alpine specialist fits winter sports, gear, and backcountry storytelling.';
  } else if (/\b(skate|streetwear|bmx|surf|sport|fitness|workout|hiit|elevate)\b/i.test(lower)) {
    chosen = findByMatch(/devon/i) || AVATAR_PRESET_OPTIONS.find((a) => a.styleCategory === 'lifestyle');
    recommendedOutfitLabel = 'Urban Streetwear & Action Kit';
    recommendedAccessories = ['skateboard', 'cap-backwards'];
    rationale = 'Dynamic lifestyle athlete ideal for sports & action demonstrations.';
  } else if (/\b(roi|gaap|ebitda|finance|treasury|accounting|tax|liquid|contango|trading|risk|cap rate|noi)\b/i.test(lower)) {
    chosen = findByMatch(/marcus|sterling/i);
    recommendedOutfitLabel = 'Boardroom Financial Executive';
    recommendedAccessories = ['glasses-gold'];
    rationale = 'Financial executive gravitas boosts trust on ROI, GAAP, and underwriting topics.';
  } else if (/\b(security|zero-trust|csp|ssrf|api|code|matrix|lightspeed|engineering|ai|architecture)\b/i.test(lower)) {
    chosen = findByMatch(/elena/i);
    recommendedOutfitLabel = 'Tech Architect Blazer';
    recommendedAccessories = ['glasses-modern'];
    rationale = 'CTO authority simplifies technical security and engineering concepts.';
  } else if (/\b(legal|nda|contract|redline|compliance|liability)\b/i.test(lower)) {
    chosen = findByMatch(/julian/i);
    recommendedOutfitLabel = 'Corporate Counsel Suit';
    recommendedAccessories = ['glasses-tortoise'];
    rationale = 'Chief Legal Counsel authority frames compliance & contract workflows cleanly.';
  } else if (/\b(marketing|ugc|autopilot|funnel|seo|growth|social|brand|campaign)\b/i.test(lower)) {
    chosen = findByMatch(/claire/i);
    recommendedOutfitLabel = 'Creative CMO Studio Look';
    recommendedAccessories = ['earrings-pearl'];
    rationale = 'CMO storytelling energy maximizes hook velocity and campaign engagement.';
  }

  if (!chosen) {
    chosen =
      style.id === 'action_lifestyle'
        ? AVATAR_PRESET_OPTIONS.find((a) => a.styleCategory === 'lifestyle') || AVATAR_PRESET_OPTIONS[0]
        : AVATAR_PRESET_OPTIONS[0];
  }

  return {
    avatarUrl: chosen.id,
    avatarName: chosen.name.split('—')[0].trim(),
    avatarCategory: chosen.styleCategory || 'professional',
    recommendedOutfitLabel,
    recommendedAccessories,
    rationale,
  };
}

export function generateDirectedBlueprint(
  topicOrQuery: string,
  opts: {
    stylePreset?: DirectorStylePresetId;
    toneId?: ClipScriptToneId;
    channelId?: ClipChannelId;
    brandName?: string;
    goal?: 'promote' | 'educate' | 'client_onboarding' | 'faq';
  } = {}
): DirectedProductionBlueprint {
  const cleanTopic = normalizeClean(topicOrQuery) || 'How sentAIent Automates Business Growth';
  const topicTitle = cleanTopic.charAt(0).toUpperCase() + cleanTopic.slice(1);
  const lower = cleanTopic.toLowerCase();

  let chosenStyleId = opts.stylePreset;
  if (!chosenStyleId) {
    if (/\b(snowboard|skate|sport|fitness|surf|ski)\b/i.test(lower)) chosenStyleId = 'action_lifestyle';
    else if (/\b(gaap|roi|cap rate|noi|treasury|quant|contango|ebitda)\b/i.test(lower)) chosenStyleId = 'bloomberg_desk';
    else if (/\b(tiktok|reels|ugc|short|viral|social)\b/i.test(lower)) chosenStyleId = 'tiktok_ugc';
    else if (/\b(story|founder|journey|why)\b/i.test(lower)) chosenStyleId = 'founder_fireside';
    else if (/\b(zero-trust|api|product|launch|keynote)\b/i.test(lower)) chosenStyleId = 'apple_keynote';
    else chosenStyleId = 'friendly_explainer';
  }

  const stylePreset =
    DIRECTOR_STYLE_PRESETS.find((s) => s.id === chosenStyleId) || DIRECTOR_STYLE_PRESETS[3];
  const toneId = opts.toneId || stylePreset.toneId;
  const brandName = normalizeClean(opts.brandName || 'sentAIent') || 'sentAIent';
  const channelId: ClipChannelId =
    opts.channelId || (stylePreset.aspectRatio === '9:16' ? 'social_short' : 'social_landscape');

  const glossaryMatches = DOMAIN_TERMINOLOGY_GLOSSARY.filter((entry) =>
    [entry.term, ...entry.aliases].some((form) => lower.includes(form.toLowerCase()))
  );
  const leadTerm = glossaryMatches[0];
  const termExplanation = leadTerm
    ? leadTerm.definition
    : `${topicTitle} is one of the highest-leverage workflows teams ask about right now.`;

  const beat1Raw = `Quick stop if you are looking into ${topicTitle} — most people make this way harder than it needs to be.`;
  const beat2Raw = `Here is the plain-English breakdown: ${termExplanation} Inside ${brandName}, we automate the heavy lifting so you get clean, repeatable answers in seconds.`;
  const beat3Raw = `Three immediate wins: first, faster onboarding with zero guesswork; second, crystal-clear ROI tracking; and third, instant sharing across social, website, email, and SMS.`;
  const beat4Raw = `Want to see ${topicTitle} tailored to your workflow? Drop a question or book a live session with ${brandName} today.`;

  const beat1Spoken = applyScriptTone(beat1Raw, toneId);
  const beat2Spoken = applyScriptTone(beat2Raw, toneId);
  const beat3Spoken = applyScriptTone(beat3Raw, toneId);
  const beat4Spoken = applyScriptTone(beat4Raw, toneId);

  const beats: DirectedBeat[] = [
    {
      beatIndex: 0,
      label: 'Hook',
      startSec: 0,
      endSec: 5,
      spokenText: beat1Spoken,
      cameraFraming: stylePreset.openingFraming,
      cameraDirection: `Open on ${stylePreset.openingFraming} frame; steady eye contact on opening word.`,
      expression: 'surprised',
      movement: 'wave',
      visualOverlay: `Lower-Third: ${topicTitle}`,
    },
    {
      beatIndex: 1,
      label: 'Breakdown',
      startSec: 5,
      endSec: 13,
      spokenText: beat2Spoken,
      cameraFraming: 'portrait',
      cameraDirection: 'Shift smoothly to portrait torso framing to give open hand gestures breathing room.',
      expression: 'thinking',
      movement: 'hands_on_hips',
      visualOverlay: leadTerm ? `Term Callout: ${leadTerm.term}` : 'Key Insight Subtitle Push',
    },
    {
      beatIndex: 2,
      label: 'Framework & Proof',
      startSec: 13,
      endSec: 21,
      spokenText: beat3Spoken,
      cameraFraming: stylePreset.id === 'action_lifestyle' || stylePreset.id === 'apple_keynote' ? 'full' : 'portrait',
      cameraDirection:
        stylePreset.id === 'action_lifestyle' || stylePreset.id === 'apple_keynote'
          ? 'Widen to full-body stance to showcase posture & outfit while counting 3 key points.'
          : 'Hold balanced waist-up framing; emphasize each numbered point with clean head nod.',
      expression: 'happy',
      movement: 'nod',
      visualOverlay: 'Animated Takeaways Badge (1 • 2 • 3)',
    },
    {
      beatIndex: 3,
      label: 'Call To Action',
      startSec: 21,
      endSec: 27,
      spokenText: beat4Spoken,
      cameraFraming: 'face',
      cameraDirection: 'Push in smoothly to close-up face framing for warm eye connection on final CTA.',
      expression: 'empathetic',
      movement: 'wave',
      visualOverlay: `CTA Banner: Explore ${topicTitle} • ${brandName}`,
    },
  ];

  const scriptWithTags = beats
    .map((b) => `[${b.expression}, ${b.movement}] ${b.spokenText}`)
    .join('\n\n');
  const cleanSpokenScript = beats.map((b) => b.spokenText).join(' ');

  const castingPlan = chooseSmartCasting(cleanTopic, stylePreset);
  const extracted = extractKeywordsAndTerminology(`${topicTitle} ${cleanSpokenScript}`, {
    title: topicTitle,
    brandName,
  });
  const summary = generateClipSummary({
    title: `${topicTitle} — ${stylePreset.label}`,
    script: cleanSpokenScript,
    brandName,
  });

  const actionCues: ClipActionCue[] = beats.map((b, idx) => ({
    id: `dir_cue_${idx}_${Date.now().toString(36)}`,
    startSec: b.startSec,
    endSec: b.endSec,
    expression: b.expression,
    movement: b.movement,
    label: `${b.label} (${b.cameraFraming})`,
    scriptPart: b.spokenText.slice(0, 60),
  }));

  let emojiHolder = createClipProject({ durationSec: 28, emojis: [] });
  emojiHolder = insertEmojiOnTimeline(emojiHolder, { emoji: '✨', label: 'Hook', startSec: 1.0, animation: 'pop' });
  emojiHolder = insertEmojiOnTimeline(emojiHolder, { emoji: '💡', label: 'Insight', startSec: 8.5, animation: 'float' });
  emojiHolder = insertEmojiOnTimeline(emojiHolder, { emoji: '🚀', label: 'CTA', startSec: 22.0, animation: 'bounce' });
  const emojiEvents: ClipEmojiEvent[] = emojiHolder.emojis;

  const pronunciationRules = extracted.terminologyDetails
    .filter((d) => Boolean(d.pronunciationHint))
    .map((d) => ({ term: d.term, spoken: d.pronunciationHint!, enabled: true }));

  const emphasisWords = [topicTitle, ...extracted.terminology, brandName].slice(0, 6);
  const wordCount = cleanSpokenScript.split(/\s+/).filter(Boolean).length;
  const estimatedSeconds = Math.max(12, Math.round((wordCount / (stylePreset.targetWpm / 60))));

  return {
    id: `bp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    title: `${topicTitle} — ${stylePreset.label}`,
    topic: topicTitle,
    oneLiner: summary.oneLiner,
    synopsis: summary.synopsis,
    takeaways: summary.takeaways,
    keywords: extracted.keywords,
    terminology: extracted.terminology,
    pronunciationRules,
    stylePreset,
    channelId,
    script: scriptWithTags,
    cleanSpokenScript,
    beats,
    cameraPlan: {
      aspectRatio: stylePreset.aspectRatio,
      openingFraming: stylePreset.openingFraming,
      shotProgression: stylePreset.shotProgression,
      lightingMood: stylePreset.lightingMood,
      sceneBackdrop: stylePreset.sceneBackdrop,
      subtitleStyle: stylePreset.subtitleStyle,
      lowerThirdTitle: topicTitle.slice(0, 42),
      lowerThirdSubtitle: `${castingPlan.avatarName} • ${brandName}`,
      ctaBannerText: `Explore ${topicTitle} →`,
    },
    castingPlan,
    deliveryPlan: {
      toneId,
      voiceName: 'Aoede',
      targetWpm: stylePreset.targetWpm,
      emphasisWords,
      estimatedSeconds,
    },
    choreographyPlan: {
      actionCues,
      emojiEvents,
    },
  };
}

export function generateDirectedSeries(
  topicOrQuery: string,
  opts: { toneId?: ClipScriptToneId; brandName?: string } = {}
): DirectedProductionBlueprint[] {
  const part1 = generateDirectedBlueprint(topicOrQuery, {
    ...opts,
    stylePreset: 'tiktok_ugc',
    channelId: 'social_short',
  });
  part1.title = `Part 1 (15s Hook): ${part1.topic}`;

  const part2 = generateDirectedBlueprint(topicOrQuery, {
    ...opts,
    stylePreset: 'friendly_explainer',
    channelId: 'social_landscape',
  });
  part2.title = `Part 2 (Deep Explainer): ${part2.topic}`;

  const part3 = generateDirectedBlueprint(topicOrQuery, {
    ...opts,
    stylePreset: 'bloomberg_desk',
    channelId: 'website_hero',
  });
  part3.title = `Part 3 (ROI & Buyer Proof): ${part3.topic}`;
  part3.cameraPlan.aspectRatio = '1:1';

  return [part1, part2, part3];
}

export function compileBlueprintToClipProject(
  blueprint: DirectedProductionBlueprint,
  overrides?: { avatarUrl?: string; avatarName?: string; voiceName?: string }
): AvatarClipProject {
  const cleanText = stripScriptActionTags(blueprint.script);
  const subtitleCues = buildSubtitleCuesFromSpeech(
    cleanText,
    0,
    blueprint.deliveryPlan.estimatedSeconds
  );
  const project = createClipProject({
    title: blueprint.title,
    avatarUrl: overrides?.avatarUrl || blueprint.castingPlan.avatarUrl,
    avatarName: overrides?.avatarName || blueprint.castingPlan.avatarName,
    voiceName: overrides?.voiceName || blueprint.deliveryPlan.voiceName,
    aspectRatio: blueprint.cameraPlan.aspectRatio,
    sceneBackdrop: blueprint.cameraPlan.sceneBackdrop,
    subtitleStyle: blueprint.cameraPlan.subtitleStyle,
    script: blueprint.script,
    baseScript: blueprint.script,
    scriptTone: blueprint.deliveryPlan.toneId,
    directorPrompt: `${blueprint.stylePreset.label}: ${blueprint.cameraPlan.shotProgression}`,
    lowerThirdTitle: blueprint.cameraPlan.lowerThirdTitle,
    lowerThirdSubtitle: blueprint.cameraPlan.lowerThirdSubtitle,
    showLowerThird: true,
    ctaBannerText: blueprint.cameraPlan.ctaBannerText,
    showCtaBanner: true,
    keywords: blueprint.keywords,
    terminology: blueprint.terminology,
    oneLiner: blueprint.oneLiner,
    synopsis: blueprint.synopsis,
    takeaways: blueprint.takeaways,
    cameraFraming: blueprint.cameraPlan.openingFraming,
    directorStyle: blueprint.stylePreset.label,
    durationSec: blueprint.deliveryPlan.estimatedSeconds,
    subtitles: subtitleCues,
    emojis: blueprint.choreographyPlan.emojiEvents,
    actions: blueprint.choreographyPlan.actionCues,
    channelId: blueprint.channelId,
  });

  return syncSubtitlesFromScript(project, cleanText);
}

export function saveBlueprintToClipVaultAndAutopilot(
  blueprint: DirectedProductionBlueprint,
  overrides?: { brandName?: string; avatarUrl?: string; avatarName?: string; websiteUrl?: string }
): { project: AvatarClipProject; queue: AutopilotAvatarCampaignItem[] } {
  const stamped = compileBlueprintToClipProject(blueprint, overrides);
  stamped.savedToAutopilotAt = new Date().toISOString();
  saveEnrichedClipToInbox(stamped);

  stageClipForAutopilot({
    project: stamped,
    roleId: 'spokesperson',
    channelId: blueprint.channelId,
    brand: overrides?.brandName || 'sentAIent',
    campaignTitle: stamped.title,
  });

  const queue = enqueueAutopilotAvatarCampaign({
    status: 'draft',
    title: stamped.title,
    brand: overrides?.brandName || 'sentAIent',
    avatarName: stamped.avatarName,
    avatarUrl: stamped.avatarUrl,
    roleId: 'spokesperson',
    channelId: blueprint.channelId,
    aspectRatio: stamped.aspectRatio,
    script: stamped.script,
    emailSubject: `${blueprint.topic} — ${blueprint.oneLiner.slice(0, 56)}`,
    shareUrl: overrides?.websiteUrl || 'https://sentaient.com/autopilot/studio',
    hasVideoBlob: false,
    keywords: stamped.keywords,
    terminology: stamped.terminology,
    oneLiner: stamped.oneLiner,
    synopsis: stamped.synopsis,
    takeaways: stamped.takeaways,
    directorStyle: stamped.directorStyle,
    cameraFraming: stamped.cameraFraming,
    projectSnapshot: stamped,
  });

  return { project: stamped, queue };
}

export function syncBlueprintPronunciations(
  rules: Array<{ term: string; spoken: string; enabled?: boolean }>
): number {
  if (!rules || rules.length === 0 || typeof window === 'undefined' || !window.localStorage) {
    return 0;
  }
  try {
    const raw = window.localStorage.getItem(PRONUNCIATION_STORAGE_KEY);
    const existing: Array<{ term: string; spoken: string; enabled?: boolean }> = raw ? JSON.parse(raw) : [];
    const map = new Map<string, { term: string; spoken: string; enabled: boolean }>();
    for (const r of Array.isArray(existing) ? existing : []) {
      if (r?.term) map.set(r.term.toLowerCase(), { term: r.term, spoken: r.spoken, enabled: r.enabled !== false });
    }
    let added = 0;
    for (const next of rules) {
      if (!next.term || !next.spoken) continue;
      const k = next.term.toLowerCase();
      if (!map.has(k)) {
        map.set(k, { term: next.term, spoken: next.spoken, enabled: true });
        added += 1;
      }
    }
    window.localStorage.setItem(PRONUNCIATION_STORAGE_KEY, JSON.stringify(Array.from(map.values())));
    return added;
  } catch {
    return 0;
  }
}

export function detectContentGapsFromConversations(
  conversations: StoredConversation[],
  clips?: AvatarClipProject[]
): ConversationGapItem[] {
  const targetClips = (clips ?? loadSavedClips()).map(enrichClipWithCatalogMeta);
  const topicCounts = new Map<string, { topic: string; askCount: number; sampleQuestion: string; keywords: string[] }>();

  for (const conv of conversations || []) {
    const userMsgs = (conv.messages || []).filter((m) => m.role === 'user' && m.content?.trim().length >= 12);
    for (const msg of userMsgs) {
      const ext = extractKeywordsAndTerminology(msg.content, { title: conv.title });
      const candidateTopic = ext.terminology[0] || ext.keywords[0];
      if (!candidateTopic) continue;
      const key = candidateTopic.toLowerCase();
      const prev = topicCounts.get(key);
      if (prev) {
        prev.askCount += 1;
      } else {
        topicCounts.set(key, {
          topic: candidateTopic,
          askCount: 1,
          sampleQuestion: msg.content.trim().slice(0, 140),
          keywords: ext.keywords.slice(0, 5),
        });
      }
    }
  }

  const gaps: ConversationGapItem[] = [];
  for (const item of topicCounts.values()) {
    const search = searchUnifiedContentVault(item.topic, { clips: targetClips, includeTemplates: false });
    if (search.videoItems.length === 0) {
      const blueprintPreview = generateDirectedBlueprint(item.topic);
      gaps.push({
        topic: item.topic,
        askCount: item.askCount,
        matchingClipsCount: 0,
        sampleQuestion: item.sampleQuestion,
        recommendedStyle: blueprintPreview.stylePreset.id,
        suggestedKeywords: item.keywords,
      });
    }
  }

  return gaps.sort((a, b) => b.askCount - a.askCount).slice(0, 6);
}

export function loadSmartPlaylists(): SmartLivingPlaylist[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [...memorySmartPlaylists];
  }
  try {
    const raw = window.localStorage.getItem(SMART_PLAYLISTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSmartPlaylist(name: string, query: string, description?: string): SmartLivingPlaylist[] {
  const cleanName = normalizeClean(name) || `Playlist: ${query}`;
  const cleanQuery = normalizeClean(query);
  if (!cleanQuery) return loadSmartPlaylists();
  const nextItem: SmartLivingPlaylist = {
    id: `pl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    name: cleanName,
    query: cleanQuery,
    description: description ? normalizeClean(description) : undefined,
    createdAt: new Date().toISOString(),
  };
  const updated = [nextItem, ...loadSmartPlaylists().filter((p) => p.query.toLowerCase() !== cleanQuery.toLowerCase())].slice(0, 20);
  memorySmartPlaylists = updated;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(SMART_PLAYLISTS_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
  }
  return updated;
}

export function deleteSmartPlaylist(id: string): SmartLivingPlaylist[] {
  const updated = loadSmartPlaylists().filter((p) => p.id !== id);
  memorySmartPlaylists = updated;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(SMART_PLAYLISTS_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
  }
  return updated;
}

export function evaluateSmartPlaylist(
  playlist: SmartLivingPlaylist,
  sources?: { clips?: AvatarClipProject[]; campaigns?: AutopilotAvatarCampaignItem[]; conversations?: StoredConversation[] }
): VaultSearchResult {
  return searchUnifiedContentVault(playlist.query, { ...sources, includeTemplates: true });
}
