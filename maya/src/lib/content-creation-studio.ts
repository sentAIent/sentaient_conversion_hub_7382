import type { Message } from './types';
import type { StoredConversation } from './conversation-store';
import {
  applyScriptTone,
  applyToneToEmailSubject,
  CLIP_SCRIPT_TONES,
  type ClipScriptToneId,
} from './avatar-clip-studio';

export type ContentGoalId =
  | 'promote_business'
  | 'educate_audience'
  | 'client_prospect_education'
  | 'product_faq'
  | 'thought_leadership'
  | 'story_case_study';

export type PublishChannelId = 'social' | 'website' | 'blog' | 'email' | 'sms' | 'video';

export interface ContentGoalMeta {
  id: ContentGoalId;
  label: string;
  shortLabel: string;
  badge: string;
  description: string;
  defaultCta: string;
}

export const CONTENT_GOALS: ContentGoalMeta[] = [
  {
    id: 'promote_business',
    label: 'Promote Business & Brand',
    shortLabel: 'Promote Business',
    badge: '🚀 Growth',
    description: 'Turn high-value avatar answers into conversion-ready promotional posts and campaigns.',
    defaultCta: 'See how it works — book a quick walkthrough today.',
  },
  {
    id: 'educate_audience',
    label: 'Educate Audience',
    shortLabel: 'Educate Audience',
    badge: '🎓 Educate',
    description: 'Package clear how-to frameworks and tutorials for followers, readers, and subscribers.',
    defaultCta: 'Save this breakdown and follow for more practical guides.',
  },
  {
    id: 'client_prospect_education',
    label: 'Educate Clients & Prospects',
    shortLabel: 'Clients & Prospects',
    badge: '🤝 Client Enablement',
    description: 'Help prospects and customers understand ROI, workflows, and next steps.',
    defaultCta: 'Have questions for your team? Reply or schedule a tailored session.',
  },
  {
    id: 'product_faq',
    label: 'Product FAQ & Objection Handling',
    shortLabel: 'FAQ & Objections',
    badge: '💡 FAQ',
    description: 'Publish clear Q&A blocks and JSON-LD schema directly to your website, email, or help center.',
    defaultCta: 'Explore full capabilities or ask our AI Concierge live.',
  },
  {
    id: 'thought_leadership',
    label: 'Thought Leadership & Insights',
    shortLabel: 'Thought Leadership',
    badge: '🧠 Authority',
    description: 'Position your brand as an industry authority with sharp takeaways and strategic POVs.',
    defaultCta: 'What is your perspective on this shift? Join the conversation.',
  },
  {
    id: 'story_case_study',
    label: 'Customer Story & Proof',
    shortLabel: 'Case Study',
    badge: '📈 Proof',
    description: 'Highlight real-world outcomes, time saved, and measurable results.',
    defaultCta: 'See how teams are putting this workflow into production.',
  },
];

export interface SocialPublishPlatformMeta {
  id: string;
  name: string;
  shortLabel: string;
  maxChars: number;
  directMode: 'web-intent' | 'icebreaker-composer' | 'copy-open';
  hint: string;
}

export const SOCIAL_PUBLISH_PLATFORMS: SocialPublishPlatformMeta[] = [
  { id: 'x', name: 'X / Twitter', shortLabel: 'X', maxChars: 280, directMode: 'web-intent', hint: 'Opens X post composer pre-filled' },
  { id: 'linkedin', name: 'LinkedIn', shortLabel: 'LinkedIn', maxChars: 2800, directMode: 'web-intent', hint: 'Opens LinkedIn share dialog' },
  { id: 'facebook', name: 'Facebook', shortLabel: 'Facebook', maxChars: 2000, directMode: 'web-intent', hint: 'Opens Facebook sharer with quote' },
  { id: 'reddit', name: 'Reddit', shortLabel: 'Reddit', maxChars: 4000, directMode: 'web-intent', hint: 'Opens Reddit submit dialog' },
  { id: 'threads', name: 'Threads', shortLabel: 'Threads', maxChars: 500, directMode: 'web-intent', hint: 'Opens Threads post composer' },
  { id: 'whatsapp', name: 'WhatsApp', shortLabel: 'WhatsApp', maxChars: 1500, directMode: 'web-intent', hint: 'Sends formatted message via WhatsApp' },
  { id: 'icebreaker', name: 'Icebreaker', shortLabel: 'Icebreaker', maxChars: 2000, directMode: 'icebreaker-composer', hint: 'Hands off straight into Icebreaker post composer' },
  { id: 'instagram', name: 'Instagram', shortLabel: 'Instagram', maxChars: 2200, directMode: 'copy-open', hint: 'Copies caption & hashtags and opens Instagram' },
  { id: 'tiktok', name: 'TikTok', shortLabel: 'TikTok', maxChars: 2200, directMode: 'copy-open', hint: 'Copies hook caption and opens TikTok Upload' },
  { id: 'youtube', name: 'YouTube', shortLabel: 'YouTube', maxChars: 4000, directMode: 'copy-open', hint: 'Copies video description and opens YouTube Studio' },
];

export interface ContentReviewScore {
  conversationId: string;
  overallScore: number;
  tier: 'viral_gold' | 'promising' | 'useful' | 'casual';
  isPromising: boolean;
  dimensions: {
    educationalValue: number;
    businessPromoImpact: number;
    hookStrength: number;
    quotability: number;
    depthClarity: number;
  };
  primaryGoal: ContentGoalId;
  secondaryGoals: ContentGoalId[];
  suggestedTitle: string;
  bestQuote: string;
  keyTakeaways: string[];
  suggestedHooks: string[];
  recommendedChannels: PublishChannelId[];
  flagReason: string;
  meaningfulTurns: number;
  wordCount: number;
  evaluatedAt: string;
}

export interface ContentStudioState {
  reviewedIds: string[];
  dismissedIds: string[];
  publishedByConv: Record<string, string[]>;
  lastCheckedAt?: string;
}

export interface CatalogedConversation {
  conversation: StoredConversation;
  review: ContentReviewScore;
  isUnreadFlag: boolean;
  isReviewed: boolean;
  isDismissed: boolean;
  publishedChannels: string[];
}

export interface ContentStudioCatalog {
  flaggedNotifications: CatalogedConversation[];
  promisingCatalog: CatalogedConversation[];
  allCataloged: CatalogedConversation[];
  unreadCount: number;
  categoryCounts: Record<ContentGoalId, number>;
}

export interface MultiChannelPublishPackage {
  conversationId: string;
  title: string;
  summary: string;
  bestQuote: string;
  hashtags: string[];
  goal: ContentGoalId;
  toneId: ClipScriptToneId;
  brandName: string;
  ctaText: string;
  websiteUrl: string;
  social: {
    posts: Record<string, string>;
    xThread: string[];
    redditTitle: string;
    redditBody: string;
    publishUrls: Record<string, string>;
  };
  website: {
    htmlCard: string;
    embedSnippet: string;
    faqJsonLd: string;
  };
  blog: {
    slug: string;
    title: string;
    metaDescription: string;
    markdown: string;
    html: string;
  };
  email: {
    subject: string;
    preheader: string;
    plainText: string;
    html: string;
    mailtoUrl: string;
  };
  sms: {
    message: string;
    charCount: number;
    smsUrl: string;
  };
  videoScript: {
    title: string;
    script: string;
    estimatedSeconds: number;
  };
}

export const CONTENT_STUDIO_STATE_KEY = 'maya_content_studio_state_v1';
export const CONTENT_STUDIO_STATE_EVENT = 'maya-content-studio-state-change';

let memoryStudioState: ContentStudioState = {
  reviewedIds: [],
  dismissedIds: [],
  publishedByConv: {},
};

function hasStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanText(input: string): string {
  return String(input || '')
    .replace(/\r\n/g, '\n')
    .replace(/\[([^\]]+)\]/g, (_, inner) => {
      // Strip inline avatar stage cues like [wave, happy]
      if (/,|smile|wave|nod|laugh|think|surprised|encouraging/i.test(inner)) return '';
      return `[${inner}]`;
    })
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function splitSentences(text: string): string[] {
  const cleaned = cleanText(text).replace(/\n+/g, ' ');
  return cleaned
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function countKeywordHits(lowerText: string, patterns: string[]): number {
  let hits = 0;
  for (const kw of patterns) {
    if (lowerText.includes(kw)) hits += 1;
  }
  return hits;
}

const EDUCATIONAL_KEYWORDS = [
  'how to',
  'step',
  'steps',
  'framework',
  'guide',
  'because',
  'means',
  'example',
  'practice',
  'strategy',
  'learn',
  'understand',
  'explain',
  'breakdown',
  'first',
  'second',
  'third',
  'tip',
  'checklist',
  'process',
  'workflow',
];

const BUSINESS_PROMO_KEYWORDS = [
  'roi',
  'client',
  'clients',
  'customer',
  'customers',
  'prospect',
  'prospects',
  'revenue',
  'growth',
  'conversion',
  'convert',
  'marketing',
  'sales',
  'business',
  'brand',
  'automate',
  'automation',
  'save time',
  'efficiency',
  'onboarding',
  'pricing',
  'demo',
  'platform',
  'solution',
  'outcome',
  'results',
  'scale',
];

const THOUGHT_LEADERSHIP_KEYWORDS = [
  'future',
  'shift',
  'most teams',
  'mistake',
  'principle',
  'insight',
  'perspective',
  'why most',
  'truth',
  'competitive',
  'advantage',
  'leverage',
  'trust',
];

const CASE_STUDY_KEYWORDS = [
  '%',
  'percent',
  'hours saved',
  'faster',
  'reduced',
  'increased',
  'case study',
  'after switching',
  'within weeks',
  'results',
  'metric',
];

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function deriveSuggestedTitle(conv: StoredConversation, userMsgs: Message[], assistantMsgs: Message[]): string {
  const rawTitle = String(conv.title || '').trim();
  if (rawTitle && rawTitle !== 'New Conversation' && rawTitle !== 'Conversation' && rawTitle.length >= 6) {
    return rawTitle;
  }
  const firstQuestion = cleanText(userMsgs[0]?.content || '');
  if (firstQuestion) {
    const trimmed = firstQuestion.replace(/[?!.]+$/, '');
    if (trimmed.length <= 64) {
      return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
    }
    const cut = trimmed.slice(0, 62);
    const spaceIdx = cut.lastIndexOf(' ');
    return (spaceIdx > 20 ? cut.slice(0, spaceIdx) : cut) + '...';
  }
  const firstSentence = splitSentences(assistantMsgs[0]?.content || '')[0] || 'AI Avatar Insight';
  return firstSentence.length <= 64 ? firstSentence : `${firstSentence.slice(0, 60)}...`;
}

function extractBestQuote(assistantMsgs: Message[]): string {
  const candidates: Array<{ sentence: string; score: number }> = [];
  for (const msg of assistantMsgs) {
    const sentences = splitSentences(msg.content);
    sentences.forEach((sentence, idx) => {
      const len = sentence.length;
      if (len < 36 || len > 220) return;
      const lower = sentence.toLowerCase();
      let score = 30;
      if (len >= 55 && len <= 165) score += 20;
      if (idx === 0) score += 10;
      if (/\d/.test(sentence)) score += 16;
      score += countKeywordHits(lower, BUSINESS_PROMO_KEYWORDS) * 6;
      score += countKeywordHits(lower, EDUCATIONAL_KEYWORDS) * 5;
      score += countKeywordHits(lower, THOUGHT_LEADERSHIP_KEYWORDS) * 7;
      if (!/[.!?]$/.test(sentence)) score -= 8;
      candidates.push({ sentence, score });
    });
  }
  candidates.sort((a, b) => b.score - a.score);
  if (candidates[0]) return candidates[0].sentence;
  const fallback = cleanText(assistantMsgs[0]?.content || '');
  if (!fallback) return 'Practical insight captured during your AI avatar session.';
  return fallback.length > 180 ? `${fallback.slice(0, 177)}...` : fallback;
}

function extractTakeaways(assistantMsgs: Message[], bestQuote: string): string[] {
  const seen = new Set<string>();
  const takeaways: string[] = [];

  for (const msg of assistantMsgs) {
    const lines = cleanText(msg.content)
      .split('\n')
      .map((l) => l.replace(/^(?:[-*•]|\d+[.)])\s*/, '').trim())
      .filter((l) => l.length >= 24 && l.length <= 180);

    for (const line of lines) {
      const normalized = line.toLowerCase();
      if (!seen.has(normalized) && takeaways.length < 4) {
        seen.add(normalized);
        takeaways.push(line);
      }
    }
  }

  if (takeaways.length < 3) {
    for (const msg of assistantMsgs) {
      for (const s of splitSentences(msg.content)) {
        if (s.length >= 30 && s.length <= 190) {
          const norm = s.toLowerCase();
          if (!seen.has(norm) && takeaways.length < 4) {
            seen.add(norm);
            takeaways.push(s);
          }
        }
      }
    }
  }

  if (takeaways.length === 0 && bestQuote) {
    takeaways.push(bestQuote);
  }
  return takeaways;
}

/**
 * Deterministic, zero-cost conversation review & scoring algorithm.
 * Scores conversations across educational value, business promotional impact,
 * hook strength, quotability, and depth/clarity, flagging promising content.
 */
export function evaluateConversationForContent(conv: StoredConversation): ContentReviewScore {
  const allMessages = Array.isArray(conv?.messages)
    ? conv.messages.filter((m) => m && (m.role === 'user' || m.role === 'assistant') && cleanText(m.content).length > 0)
    : [];

  const userMsgs = allMessages.filter((m) => m.role === 'user');
  const assistantMsgs = allMessages.filter((m) => m.role === 'assistant');

  const meaningfulTurns = allMessages.filter((m) => cleanText(m.content).length >= 16).length;
  const combinedText = allMessages.map((m) => cleanText(m.content)).join('\n');
  const lowerCombined = combinedText.toLowerCase();
  const wordCount = combinedText ? combinedText.split(/\s+/).filter(Boolean).length : 0;

  const hasListFormatting = /(?:^|\n)\s*(?:\d+[.)]|[-*•])\s+/m.test(combinedText);
  const questionCount = (combinedText.match(/\?/g) || []).length;
  const numericMatches = (combinedText.match(/\b\d+(?:\.\d+)?%?\b/g) || []).length;

  const eduHits = countKeywordHits(lowerCombined, EDUCATIONAL_KEYWORDS);
  const bizHits = countKeywordHits(lowerCombined, BUSINESS_PROMO_KEYWORDS);
  const leadershipHits = countKeywordHits(lowerCombined, THOUGHT_LEADERSHIP_KEYWORDS);
  const caseHits = countKeywordHits(lowerCombined, CASE_STUDY_KEYWORDS);

  const educationalValue = clampScore(
    20 +
      Math.min(42, eduHits * 8) +
      (hasListFormatting ? 18 : 0) +
      Math.min(12, questionCount * 6) +
      (assistantMsgs.some((m) => cleanText(m.content).length > 140) ? 10 : 0)
  );

  const businessPromoImpact = clampScore(
    18 +
      Math.min(48, bizHits * 8) +
      Math.min(18, caseHits * 7) +
      (userMsgs.some((m) => /client|customer|price|pricing|cost|roi|team|sell|market|website|grow/i.test(m.content)) ? 14 : 0)
  );

  const hookStrength = clampScore(
    22 +
      (questionCount > 0 ? 18 : 0) +
      Math.min(20, numericMatches * 7) +
      Math.min(20, leadershipHits * 8) +
      (assistantMsgs[0] && splitSentences(assistantMsgs[0].content)[0]?.length >= 35 ? 12 : 0)
  );

  const bestQuote = extractBestQuote(assistantMsgs);
  const quotableSentences = assistantMsgs
    .flatMap((m) => splitSentences(m.content))
    .filter((s) => s.length >= 42 && s.length <= 200);

  const quotability = clampScore(
    20 +
      Math.min(35, quotableSentences.length * 9) +
      (bestQuote.length >= 50 ? 16 : 0) +
      (numericMatches > 0 ? 14 : 0) +
      (leadershipHits > 0 ? 10 : 0)
  );

  const depthClarity = clampScore(
    15 +
      Math.min(32, meaningfulTurns * 8) +
      Math.min(30, Math.floor(wordCount / 14) * 4) +
      (userMsgs.length >= 1 && assistantMsgs.length >= 1 ? 14 : 0) +
      (hasListFormatting ? 10 : 0)
  );

  let overallScore = Math.round(
    educationalValue * 0.25 +
      businessPromoImpact * 0.24 +
      hookStrength * 0.17 +
      quotability * 0.17 +
      depthClarity * 0.17
  );

  // Guard against trivial or one-sided chatter being flagged
  if (meaningfulTurns < 2 || wordCount < 25 || assistantMsgs.length === 0) {
    overallScore = Math.min(overallScore, 42);
  }

  const tier: ContentReviewScore['tier'] =
    overallScore >= 82
      ? 'viral_gold'
      : overallScore >= 65
      ? 'promising'
      : overallScore >= 45
      ? 'useful'
      : 'casual';

  const isPromising = overallScore >= 65 && meaningfulTurns >= 2 && assistantMsgs.length >= 1;

  // Determine primary and secondary goals
  const goalScores: Array<{ id: ContentGoalId; score: number }> = [
    {
      id: 'client_prospect_education',
      score:
        businessPromoImpact * 0.55 +
        educationalValue * 0.45 +
        (countKeywordHits(lowerCombined, ['client', 'prospect', 'onboarding', 'workflow', 'solution']) * 7),
    },
    {
      id: 'promote_business',
      score:
        businessPromoImpact * 0.8 +
        hookStrength * 0.2 +
        (countKeywordHits(lowerCombined, ['roi', 'revenue', 'sales', 'convert', 'demo', 'marketing', 'growth']) * 8),
    },
    {
      id: 'educate_audience',
      score:
        educationalValue * 0.8 +
        depthClarity * 0.2 +
        (hasListFormatting ? 12 : 0),
    },
    {
      id: 'product_faq',
      score:
        questionCount * 14 +
        countKeywordHits(lowerCombined, ['pricing', 'cost', 'how does', 'can i', 'integrate', 'support', 'security']) * 11,
    },
    {
      id: 'thought_leadership',
      score: leadershipHits * 13 + quotability * 0.6,
    },
    {
      id: 'story_case_study',
      score: caseHits * 15 + numericMatches * 9,
    },
  ];
  goalScores.sort((a, b) => b.score - a.score);

  const primaryGoal = goalScores[0].id;
  const secondaryGoals = goalScores.slice(1, 3).map((g) => g.id);

  const suggestedTitle = deriveSuggestedTitle(conv, userMsgs, assistantMsgs);
  const keyTakeaways = extractTakeaways(assistantMsgs, bestQuote);

  const suggestedHooks = [
    `Most teams miss this when evaluating ${suggestedTitle.toLowerCase()}: ${bestQuote}`,
    userMsgs[0]
      ? `Real question we got today: "${cleanText(userMsgs[0].content).slice(0, 110)}" — here is the clearest answer:`
      : `Quick breakdown on ${suggestedTitle}:`,
    keyTakeaways[0]
      ? `3-second takeaway: ${keyTakeaways[0]}`
      : `Why ${suggestedTitle} matters right now.`,
  ];

  const recommendedChannels: PublishChannelId[] = [];
  if (primaryGoal === 'product_faq') {
    recommendedChannels.push('website', 'email', 'social', 'blog', 'video', 'sms');
  } else if (wordCount >= 100) {
    recommendedChannels.push('blog', 'social', 'email', 'website', 'video', 'sms');
  } else {
    recommendedChannels.push('social', 'video', 'sms', 'email', 'website', 'blog');
  }

  const reasons: string[] = [];
  if (educationalValue >= 68) reasons.push('strong educational structure');
  if (businessPromoImpact >= 68) reasons.push('high business & prospect conversion fit');
  if (quotability >= 68) reasons.push('standout quotable insights');
  if (hasListFormatting) reasons.push('clean step-by-step takeaways');
  if (reasons.length === 0) {
    reasons.push(
      isPromising
        ? 'well-rounded multi-turn Q&A ready for distribution'
        : 'needs more depth or actionable detail before auto-flagging'
    );
  }

  const flagReason = isPromising
    ? `Auto-flagged (${overallScore}/100): ${reasons.join(', ')} (${meaningfulTurns} substantive turns, ${keyTakeaways.length} takeaways).`
    : `Score ${overallScore}/100 (${tier}): ${reasons.join(', ')}.`;

  return {
    conversationId: conv.id,
    overallScore,
    tier,
    isPromising,
    dimensions: {
      educationalValue,
      businessPromoImpact,
      hookStrength,
      quotability,
      depthClarity,
    },
    primaryGoal,
    secondaryGoals,
    suggestedTitle,
    bestQuote,
    keyTakeaways,
    suggestedHooks,
    recommendedChannels,
    flagReason,
    meaningfulTurns,
    wordCount,
    evaluatedAt: new Date().toISOString(),
  };
}

export function loadContentStudioState(): ContentStudioState {
  if (!hasStorage()) {
    return {
      reviewedIds: [...memoryStudioState.reviewedIds],
      dismissedIds: [...memoryStudioState.dismissedIds],
      publishedByConv: { ...memoryStudioState.publishedByConv },
      lastCheckedAt: memoryStudioState.lastCheckedAt,
    };
  }
  try {
    const raw = window.localStorage.getItem(CONTENT_STUDIO_STATE_KEY);
    if (!raw) {
      return { reviewedIds: [], dismissedIds: [], publishedByConv: {} };
    }
    const parsed = JSON.parse(raw);
    return {
      reviewedIds: Array.isArray(parsed?.reviewedIds) ? parsed.reviewedIds : [],
      dismissedIds: Array.isArray(parsed?.dismissedIds) ? parsed.dismissedIds : [],
      publishedByConv:
        parsed?.publishedByConv && typeof parsed.publishedByConv === 'object' ? parsed.publishedByConv : {},
      lastCheckedAt: parsed?.lastCheckedAt,
    };
  } catch {
    return { reviewedIds: [], dismissedIds: [], publishedByConv: {} };
  }
}

function saveContentStudioState(next: ContentStudioState): ContentStudioState {
  memoryStudioState = next;
  if (hasStorage()) {
    try {
      window.localStorage.setItem(CONTENT_STUDIO_STATE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(CONTENT_STUDIO_STATE_EVENT, { detail: next }));
    } catch {
      // ignore quota errors
    }
  }
  return next;
}

export function markContentReviewed(convId: string): ContentStudioState {
  const curr = loadContentStudioState();
  if (curr.reviewedIds.includes(convId)) return curr;
  return saveContentStudioState({
    ...curr,
    reviewedIds: [...curr.reviewedIds, convId],
    lastCheckedAt: new Date().toISOString(),
  });
}

export function dismissContentFlag(convId: string): ContentStudioState {
  const curr = loadContentStudioState();
  if (curr.dismissedIds.includes(convId)) return curr;
  return saveContentStudioState({
    ...curr,
    dismissedIds: [...curr.dismissedIds, convId],
    lastCheckedAt: new Date().toISOString(),
  });
}

export function restoreContentFlag(convId: string): ContentStudioState {
  const curr = loadContentStudioState();
  return saveContentStudioState({
    ...curr,
    reviewedIds: curr.reviewedIds.filter((id) => id !== convId),
    dismissedIds: curr.dismissedIds.filter((id) => id !== convId),
    lastCheckedAt: new Date().toISOString(),
  });
}

export function recordStudioPublishedChannel(convId: string, channel: string): ContentStudioState {
  const curr = loadContentStudioState();
  const prevChannels = Array.isArray(curr.publishedByConv[convId]) ? curr.publishedByConv[convId] : [];
  const nextChannels = prevChannels.includes(channel) ? prevChannels : [...prevChannels, channel];
  return saveContentStudioState({
    ...curr,
    reviewedIds: curr.reviewedIds.includes(convId) ? curr.reviewedIds : [...curr.reviewedIds, convId],
    publishedByConv: {
      ...curr.publishedByConv,
      [convId]: nextChannels,
    },
    lastCheckedAt: new Date().toISOString(),
  });
}

export function resetContentStudioState(): ContentStudioState {
  const empty: ContentStudioState = { reviewedIds: [], dismissedIds: [], publishedByConv: {} };
  return saveContentStudioState(empty);
}

/**
 * Automatically catalogs all conversations, ranking promising content and surfacing
 * unread flagged notifications for the Content Creation Studio.
 */
export function catalogConversationsForStudio(
  conversations: StoredConversation[],
  explicitState?: ContentStudioState
): ContentStudioCatalog {
  const state = explicitState || loadContentStudioState();
  const reviewedSet = new Set(state.reviewedIds);
  const dismissedSet = new Set(state.dismissedIds);

  const categoryCounts: Record<ContentGoalId, number> = {
    promote_business: 0,
    educate_audience: 0,
    client_prospect_education: 0,
    product_faq: 0,
    thought_leadership: 0,
    story_case_study: 0,
  };

  const allCataloged: CatalogedConversation[] = (conversations || []).map((conversation) => {
    const review = evaluateConversationForContent(conversation);
    const isReviewed = reviewedSet.has(conversation.id);
    const isDismissed = dismissedSet.has(conversation.id);
    const isUnreadFlag = review.isPromising && !isReviewed && !isDismissed;
    const storedChannels = (conversation.publishedChannels || []).map((p) => p.channel);
    const stateChannels = state.publishedByConv[conversation.id] || [];
    const publishedChannels = Array.from(new Set([...storedChannels, ...stateChannels]));

    categoryCounts[review.primaryGoal] = (categoryCounts[review.primaryGoal] || 0) + 1;

    return {
      conversation,
      review,
      isUnreadFlag,
      isReviewed,
      isDismissed,
      publishedChannels,
    };
  });

  const promisingCatalog = allCataloged
    .filter((item) => item.review.isPromising && !item.isDismissed)
    .sort((a, b) => b.review.overallScore - a.review.overallScore);

  const flaggedNotifications = promisingCatalog.filter((item) => item.isUnreadFlag);

  return {
    flaggedNotifications,
    promisingCatalog,
    allCataloged,
    unreadCount: flaggedNotifications.length,
    categoryCounts,
  };
}

function getGoalMeta(goalId: ContentGoalId): ContentGoalMeta {
  return CONTENT_GOALS.find((g) => g.id === goalId) || CONTENT_GOALS[0];
}

function slugify(input: string): string {
  return (
    String(input || 'ai-insight')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'ai-insight'
  );
}

function clampChars(text: string, maxChars: number): string {
  const normalized = String(text || '').replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxChars) return normalized;
  const sliced = normalized.slice(0, Math.max(10, maxChars - 3));
  const lastSpace = sliced.lastIndexOf(' ');
  return `${lastSpace > maxChars * 0.5 ? sliced.slice(0, lastSpace) : sliced}...`;
}

function buildQaPairs(messages: Message[]): Array<{ question: string; answer: string }> {
  const pairs: Array<{ question: string; answer: string }> = [];
  let pendingQuestion = '';

  for (const msg of messages) {
    const content = cleanText(msg.content);
    if (!content) continue;
    if (msg.role === 'user') {
      pendingQuestion = content;
    } else if (msg.role === 'assistant') {
      pairs.push({
        question: pendingQuestion || 'Key Insight from AI Session',
        answer: content,
      });
      pendingQuestion = '';
    }
  }
  return pairs;
}

export function buildMultiChannelPublishPackage(
  conv: StoredConversation,
  opts: {
    selectedIndices?: number[];
    goal?: ContentGoalId;
    toneId?: ClipScriptToneId | string;
    brandName?: string;
    ctaText?: string;
    websiteUrl?: string;
    avatarName?: string;
  } = {}
): MultiChannelPublishPackage {
  const allMessages = Array.isArray(conv?.messages) ? conv.messages : [];
  const selectedMessages =
    Array.isArray(opts.selectedIndices) && opts.selectedIndices.length > 0
      ? opts.selectedIndices.map((idx) => allMessages[idx]).filter(Boolean)
      : allMessages;

  const workingConv: StoredConversation = {
    ...conv,
    messages: selectedMessages.length > 0 ? selectedMessages : allMessages,
  };

  const review = evaluateConversationForContent(workingConv);
  const goal: ContentGoalId = opts.goal || review.primaryGoal;
  const goalMeta = getGoalMeta(goal);
  const toneId = (CLIP_SCRIPT_TONES.some((t) => t.id === opts.toneId)
    ? opts.toneId
    : 'original') as ClipScriptToneId;

  const brandName = String(opts.brandName || 'sentAIent').trim() || 'sentAIent';
  const websiteUrl = String(opts.websiteUrl || 'https://sentaient.com').trim() || 'https://sentaient.com';
  const ctaText = String(opts.ctaText || goalMeta.defaultCta).trim() || goalMeta.defaultCta;
  const avatarName = String(opts.avatarName || conv.avatarName || 'Maya AI').trim();

  const title = review.suggestedTitle;
  const quoteText = applyScriptTone(review.bestQuote, toneId);
  const takeaways = review.keyTakeaways.map((t) => applyScriptTone(t, toneId));
  const qaPairs = buildQaPairs(workingConv.messages);
  const primaryAnswer = cleanText(
    workingConv.messages.filter((m) => m.role === 'assistant').map((m) => m.content).join('\n\n')
  );
  const tonedCoreAnswer = applyScriptTone(primaryAnswer || review.bestQuote, toneId);

  const hashtagByGoal: Record<ContentGoalId, string[]> = {
    promote_business: ['#AIForBusiness', '#GrowthStrategy', '#Automation', '#Innovation'],
    educate_audience: ['#HowTo', '#PracticalGuide', '#LearnWithAI', '#Playbook'],
    client_prospect_education: ['#ClientSuccess', '#ROI', '#DigitalWorkflow', '#B2B'],
    product_faq: ['#ProductFAQ', '#CustomerSupport', '#Transparency', '#Solutions'],
    thought_leadership: ['#ThoughtLeadership', '#FutureOfWork', '#Strategy', '#AIStrategy'],
    story_case_study: ['#CaseStudy', '#CustomerResults', '#Proof', '#Efficiency'],
  };
  const hashtags = hashtagByGoal[goal] || hashtagByGoal.educate_audience;
  const hashtagString = hashtags.slice(0, 3).join(' ');

  // 1. Social Media Posts
  const xLead = clampChars(quoteText, 195);
  const xPost = clampChars(`${xLead} ${ctaText} ${hashtagString}`, 280);
  const xThread = [
    clampChars(`🧵 ${title}\n\n${quoteText}`, 275),
    ...takeaways.slice(0, 3).map((t, i) => clampChars(`${i + 2}/ ${t}`, 275)),
    clampChars(`Want to go deeper? ${ctaText} ${websiteUrl} ${hashtagString}`, 275),
  ];

  const takeawayBullets = takeaways.map((t) => `• ${t}`).join('\n');
  const linkedinPost = [
    `${title}`,
    '',
    `"${quoteText}"`,
    '',
    takeaways.length > 0 ? `Key takeaways from today's ${avatarName} session:\n${takeawayBullets}` : tonedCoreAnswer,
    '',
    `${ctaText} (${websiteUrl})`,
    '',
    hashtags.join(' '),
  ]
    .filter((line) => line !== undefined)
    .join('\n');

  const facebookPost = `${title}\n\n${quoteText}\n\n${takeawayBullets}\n\n${ctaText} ${websiteUrl}\n${hashtagString}`;
  const redditTitle = clampChars(`${title} — Key Takeaways & Discussion`, 280);
  const redditBody = [
    `Summary from an interactive ${brandName} AI session (${goalMeta.shortLabel}):`,
    '',
    quoteText,
    '',
    takeaways.length > 0 ? '### Takeaways\n' + takeaways.map((t) => `- ${t}`).join('\n') : '',
    '',
    qaPairs.length > 0
      ? '### Q&A Highlight\n' +
        qaPairs
          .slice(0, 3)
          .map((qa) => `**Q: ${qa.question}**\n${applyScriptTone(qa.answer, toneId)}`)
          .join('\n\n')
      : '',
    '',
    `More context: ${websiteUrl}`,
  ]
    .filter(Boolean)
    .join('\n');

  const threadsPost = clampChars(`${title}\n\n${quoteText}\n\n${ctaText} ${hashtagString}`, 490);
  const whatsappPost = `${title}\n\n${quoteText}\n\n${takeawayBullets}\n\n${ctaText}: ${websiteUrl}`;
  const icebreakerPost = `${title}\n\n"${quoteText}"\n\n${takeawayBullets}\n\n${ctaText} • ${brandName} ${hashtags.join(' ')}`;
  const instagramPost = `${title}\n\n${quoteText}\n\nTakeaways:\n${takeawayBullets}\n\nSave this post & share with your team. ${ctaText}\n.\n.\n${hashtags.join(' ')}`;
  const tiktokPost = clampChars(`${title}: ${quoteText} ${ctaText} ${hashtags.join(' ')}`, 1800);
  const youtubeDesc = `${title}\n\n${quoteText}\n\nKey Takeaways:\n${takeawayBullets}\n\n${ctaText}\nLearn more: ${websiteUrl}\n\n${hashtags.join(' ')}`;

  const posts: Record<string, string> = {
    x: xPost,
    linkedin: linkedinPost,
    facebook: facebookPost,
    reddit: `${redditTitle}\n\n${redditBody}`,
    threads: threadsPost,
    whatsapp: whatsappPost,
    icebreaker: icebreakerPost,
    instagram: instagramPost,
    tiktok: tiktokPost,
    youtube: youtubeDesc,
  };

  const publishUrls: Record<string, string> = {
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(xPost)}&url=${encodeURIComponent(websiteUrl)}`,
    linkedin: `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(linkedinPost)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(websiteUrl)}&quote=${encodeURIComponent(facebookPost)}`,
    reddit: `https://www.reddit.com/submit?title=${encodeURIComponent(redditTitle)}&text=${encodeURIComponent(redditBody)}`,
    threads: `https://www.threads.net/intent/post?text=${encodeURIComponent(threadsPost)}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(whatsappPost)}`,
    icebreaker: `/icebreaker/create-post?title=${encodeURIComponent(title)}&body=${encodeURIComponent(icebreakerPost)}`,
    instagram: 'https://www.instagram.com/',
    tiktok: 'https://www.tiktok.com/creator-center/upload',
    youtube: 'https://studio.youtube.com/',
  };

  // 2. Website HTML Embed Card + FAQ JSON-LD
  const escapedTitle = escapeHtml(title);
  const escapedBrand = escapeHtml(brandName);
  const escapedBadge = escapeHtml(goalMeta.shortLabel);
  const escapedQuote = escapeHtml(quoteText);
  const escapedCta = escapeHtml(ctaText);
  const escapedUrl = escapeHtml(websiteUrl);

  const htmlTakeaways = takeaways.map((t) => `    <li style="margin:6px 0;color:#cbd5e1;">${escapeHtml(t)}</li>`).join('\n');
  const htmlQaBlocks = qaPairs
    .slice(0, 4)
    .map(
      (qa) =>
        `  <div style="margin-top:14px;padding:14px;border-radius:12px;background:rgba(15,23,42,0.75);border:1px solid rgba(56,189,248,0.2);">\n` +
        `    <div style="font-size:13px;font-weight:700;color:#67e8f9;margin-bottom:6px;">Q: ${escapeHtml(qa.question)}</div>\n` +
        `    <div style="font-size:14px;line-height:1.6;color:#e2e8f0;">${escapeHtml(applyScriptTone(qa.answer, toneId))}</div>\n` +
        `  </div>`
    )
    .join('\n');

  const htmlCard =
`<section data-sentaient-content-card="true" style="font-family:system-ui,-apple-system,sans-serif;max-width:720px;margin:24px auto;padding:24px;border-radius:16px;background:linear-gradient(135deg,#0f172a,#111827);border:1px solid rgba(34,211,238,0.3);color:#f8fafc;">
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
    <span style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#22d3ee;">${escapedBrand} • ${escapedBadge}</span>
    <span style="font-size:11px;color:#94a3b8;">Reviewed by ${escapeHtml(avatarName)}</span>
  </div>
  <h2 style="margin:0 0 12px 0;font-size:22px;line-height:1.3;color:#ffffff;">${escapedTitle}</h2>
  <blockquote style="margin:0 0 16px 0;padding:12px 16px;border-left:3px solid #22d3ee;background:rgba(34,211,238,0.08);border-radius:0 8px 8px 0;font-size:15px;line-height:1.6;color:#e0f2fe;">"${escapedQuote}"</blockquote>
${takeaways.length > 0 ? `  <ul style="margin:0 0 16px 18px;padding:0;">\n${htmlTakeaways}\n  </ul>` : ''}
${htmlQaBlocks}
  <div style="margin-top:18px;padding-top:14px;border-top:1px solid rgba(148,163,184,0.2);display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
    <span style="font-size:13px;color:#cbd5e1;">${escapedCta}</span>
    <a href="${escapedUrl}" style="padding:10px 16px;border-radius:10px;background:#06b6d4;color:#082f49;font-weight:700;font-size:13px;text-decoration:none;">Learn More →</a>
  </div>
</section>`;

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: (qaPairs.length > 0 ? qaPairs : [{ question: title, answer: quoteText }]).map((qa) => ({
      '@type': 'Question',
      name: qa.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: applyScriptTone(qa.answer, toneId),
      },
    })),
  };
  const faqJsonLd = `<script type="application/ld+json">\n${JSON.stringify(faqSchema, null, 2)}\n</script>`;
  const embedSnippet = `${htmlCard}\n${faqJsonLd}`;

  // 3. Blog Post (Markdown + HTML)
  const slug = slugify(title);
  const metaDescription = clampChars(`${quoteText} ${ctaText}`, 155);
  const blogMarkdown = [
    `# ${title}`,
    '',
    `> "${quoteText}"`,
    '',
    `*Published via ${brandName} Content Studio • Goal: ${goalMeta.label}*`,
    '',
    '## Key Takeaways',
    '',
    ...(takeaways.length > 0 ? takeaways.map((t) => `- ${t}`) : [`- ${quoteText}`]),
    '',
    '## Full Breakdown & Q&A',
    '',
    ...qaPairs.flatMap((qa) => [`### ${qa.question}`, '', applyScriptTone(qa.answer, toneId), '']),
    '## Next Steps',
    '',
    `${ctaText} [Visit ${brandName}](${websiteUrl})`,
  ].join('\n');

  const blogHtml =
`<article style="font-family:system-ui,-apple-system,sans-serif;max-width:760px;margin:0 auto;color:#0f172a;line-height:1.7;">
  <h1>${escapedTitle}</h1>
  <p style="font-size:18px;color:#334155;border-left:4px solid #06b6d4;padding-left:16px;">${escapedQuote}</p>
  <h2>Key Takeaways</h2>
  <ul>
${takeaways.map((t) => `    <li>${escapeHtml(t)}</li>`).join('\n')}
  </ul>
  <h2>Full Breakdown &amp; Q&amp;A</h2>
${qaPairs
  .map(
    (qa) =>
      `  <h3>${escapeHtml(qa.question)}</h3>\n  <p>${escapeHtml(applyScriptTone(qa.answer, toneId))}</p>`
  )
  .join('\n')}
  <hr />
  <p><strong>${escapedCta}</strong> — <a href="${escapedUrl}">${escapedBrand}</a></p>
</article>`;

  // 4. Email Newsletter / Outreach
  const rawSubject = `${title}: ${clampChars(quoteText, 58)}`;
  const emailSubject = applyToneToEmailSubject(rawSubject, toneId);
  const emailPreheader = clampChars(takeaways[0] || quoteText, 95);
  const emailPlainText = [
    `Hi there,`,
    '',
    `${quoteText}`,
    '',
    takeaways.length > 0 ? `Highlights from our ${avatarName} briefing:` : '',
    ...takeaways.map((t) => `• ${t}`),
    '',
    tonedCoreAnswer !== quoteText ? tonedCoreAnswer : '',
    '',
    `${ctaText}`,
    `${websiteUrl}`,
    '',
    `— The ${brandName} Team`,
  ]
    .filter((l) => l !== '')
    .join('\n');

  const emailHtml =
`<div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#ffffff;color:#0f172a;border:1px solid #e2e8f0;border-radius:12px;">
  <p style="font-size:12px;text-transform:uppercase;letter-spacing:0.08em;color:#0891b2;font-weight:700;margin:0 0 8px 0;">${escapedBrand} • ${escapedBadge}</p>
  <h2 style="margin:0 0 14px 0;font-size:20px;color:#0f172a;">${escapedTitle}</h2>
  <p style="font-size:15px;line-height:1.6;color:#334155;background:#f0f9ff;padding:14px;border-radius:8px;border-left:3px solid #06b6d4;">"${escapedQuote}"</p>
  ${takeaways.length > 0 ? `<ul style="padding-left:20px;color:#334155;line-height:1.6;">${takeaways.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>` : ''}
  <p style="margin-top:20px;">
    <a href="${escapedUrl}" style="display:inline-block;padding:12px 20px;background:#0891b2;color:#ffffff;font-weight:700;border-radius:8px;text-decoration:none;">${escapedCta}</a>
  </p>
  <p style="font-size:12px;color:#64748b;margin-top:20px;">— ${escapeHtml(avatarName)} &amp; ${escapedBrand}</p>
</div>`;

  const mailtoUrl = `mailto:?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailPlainText)}`;

  // 5. SMS / Text Message (strict <= 320 chars)
  const smsRaw = `${brandName}: ${quoteText} ${ctaText} ${websiteUrl}`;
  const smsMessage = clampChars(smsRaw, 316);
  const smsUrl = `sms:?&body=${encodeURIComponent(smsMessage)}`;

  // 6. Avatar Video Script for Clip Studio / Autopilot
  const spokenParts = [
    `[smile, wave] Here is a quick highlight on ${title}.`,
    takeaways.length > 0
      ? takeaways.slice(0, 3).map((t) => t).join(' ')
      : quoteText,
    `[encouraging] ${ctaText}`,
  ];
  const rawVideoScript = applyScriptTone(spokenParts.join(' '), toneId);
  const wordTotal = rawVideoScript.split(/\s+/).filter(Boolean).length;
  const estimatedSeconds = Math.max(8, Math.round(wordTotal / 2.4));

  return {
    conversationId: conv.id,
    title,
    summary: quoteText,
    bestQuote: review.bestQuote,
    hashtags,
    goal,
    toneId,
    brandName,
    ctaText,
    websiteUrl,
    social: {
      posts,
      xThread,
      redditTitle,
      redditBody,
      publishUrls,
    },
    website: {
      htmlCard,
      embedSnippet,
      faqJsonLd,
    },
    blog: {
      slug,
      title,
      metaDescription,
      markdown: blogMarkdown,
      html: blogHtml,
    },
    email: {
      subject: emailSubject,
      preheader: emailPreheader,
      plainText: emailPlainText,
      html: emailHtml,
      mailtoUrl,
    },
    sms: {
      message: smsMessage,
      charCount: smsMessage.length,
      smsUrl,
    },
    videoScript: {
      title,
      script: rawVideoScript,
      estimatedSeconds,
    },
  };
}

export function buildDirectPublishUrl(platformId: string, pkg: MultiChannelPublishPackage): string {
  if (platformId === 'email') return pkg.email.mailtoUrl;
  if (platformId === 'sms') return pkg.sms.smsUrl;
  return pkg.social.publishUrls[platformId] || pkg.social.publishUrls.x;
}
