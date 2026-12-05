/**
 * VTuber Autonomous Live Streamer & Multi-Platform Social Media Auto-Poster
 * Manages live stream broadcast loop and cross-posts video/text content to
 * Instagram, Facebook, TikTok, X (Twitter), and LinkedIn.
 */

export type SocialPlatform = 'instagram' | 'facebook' | 'tiktok' | 'x' | 'linkedin';

export interface StreamChatComment {
  id: string;
  timestamp: number;
  username: string;
  badge?: 'mod' | 'subscriber' | 'vip' | 'regular';
  message: string;
  isSuperchat?: boolean;
  superchatAmount?: number;
  superchatCurrency?: string;
}

export interface StreamTelemetry {
  isLive: boolean;
  streamDurationSeconds: number;
  currentViewers: number;
  peakViewers: number;
  fps: number;
  bitrateKbps: number;
  virtualCamActive: boolean;
  transparentBackground: boolean;
  totalDonationsUSD: number;
}

export interface SocialPostPayload {
  title: string;
  rawContent: string;
  platforms: SocialPlatform[];
  videoUrl?: string;
  hashtags?: string[];
  scheduleTime?: number; // Epoch ms, or 0 for immediate
}

export interface SocialPostResult {
  platform: SocialPlatform;
  success: boolean;
  postId: string;
  publishedAt: number;
  formattedContent: string;
  charCount: number;
}

export const PLATFORM_LIMITS: Record<SocialPlatform, { maxChars: number; supportsVideo: boolean; preferredAspect: string; name: string }> = {
  x: { maxChars: 280, supportsVideo: true, preferredAspect: '16:9', name: 'X (Twitter)' },
  linkedin: { maxChars: 3000, supportsVideo: true, preferredAspect: '16:9', name: 'LinkedIn' },
  tiktok: { maxChars: 2200, supportsVideo: true, preferredAspect: '9:16', name: 'TikTok' },
  instagram: { maxChars: 2200, supportsVideo: true, preferredAspect: '9:16', name: 'Instagram Reels' },
  facebook: { maxChars: 5000, supportsVideo: true, preferredAspect: '16:9', name: 'Facebook' }
};

export const SAMPLE_STREAM_COMMENTS: StreamChatComment[] = [
  { id: 'c1', timestamp: Date.now() - 32000, username: 'PixelMaster99', badge: 'subscriber', message: 'Maya what is your favorite sci-fi universe?' },
  { id: 'c2', timestamp: Date.now() - 25000, username: 'TechFoundry', badge: 'vip', message: 'Loving the real-time lip sync! Can you explain quantum computing in 10 seconds?' },
  { id: 'c3', timestamp: Date.now() - 14000, username: 'CosmoRider', badge: 'regular', message: 'Greetings from Tokyo! 🗼', isSuperchat: true, superchatAmount: 10, superchatCurrency: '$' },
  { id: 'c4', timestamp: Date.now() - 8000, username: 'Elena_Codes', badge: 'mod', message: 'Welcome everyone! Hit that subscribe button for daily broadcasts!' }
];

/**
 * Formats raw text according to specific platform conventions and character limits
 */
export function formatPostForPlatform(
  rawContent: string,
  platform: SocialPlatform,
  hashtags: string[] = []
): { formattedText: string; characterCount: number; isValid: boolean; warning?: string } {
  const limit = PLATFORM_LIMITS[platform];
  const tagString = hashtags.length > 0 ? '\n\n' + hashtags.map((t) => (t.startsWith('#') ? t : `#${t}`)).join(' ') : '';

  let formatted = rawContent.trim();

  if (platform === 'x') {
    const available = limit.maxChars - tagString.length;
    if (formatted.length > available) {
      formatted = formatted.slice(0, Math.max(0, available - 3)) + '...';
    }
    formatted = formatted + tagString;
  } else if (platform === 'linkedin') {
    // Professional formatting with clear paragraphs and bullet points
    formatted = `💡 Insights from Maya AI Studio:\n\n${formatted}${tagString}\n\n#ArtificialIntelligence #Innovation #FutureOfWork`;
  } else if (platform === 'tiktok') {
    // Punchy caption with call to action
    formatted = `${formatted}${tagString} #fyp #viral #ai #tech`;
  } else if (platform === 'instagram') {
    // Aesthetic caption
    formatted = `✨ Broadcast Highlight:\n${formatted}${tagString}\n.\n.\n#MayaAI #VirtualCreator #3DAvatar`;
  } else if (platform === 'facebook') {
    formatted = `${formatted}${tagString}`;
  }

  const characterCount = formatted.length;
  const isValid = characterCount <= limit.maxChars && characterCount > 0;
  const warning = !isValid ? `Content exceeds ${limit.name} limit (${characterCount}/${limit.maxChars})` : undefined;

  return {
    formattedText: formatted,
    characterCount,
    isValid,
    warning
  };
}

/**
 * Simulates publishing content to all selected platforms
 */
export function publishToMultiplePlatforms(
  payload: SocialPostPayload,
  platforms: SocialPlatform[] = payload.platforms
): SocialPostResult[] {
  const results: SocialPostResult[] = [];
  const now = Date.now();

  for (const plat of platforms) {
    const formatted = formatPostForPlatform(payload.rawContent, plat, payload.hashtags);
    const postId = `${plat}_post_${now}_${Math.random().toString(36).substring(2, 7)}`;
    results.push({
      platform: plat,
      success: formatted.isValid,
      postId,
      publishedAt: now,
      formattedContent: formatted.formattedText,
      charCount: formatted.characterCount
    });
  }

  return results;
}

/**
 * Generates an automated celebratory voice line and reaction for superchats
 */
export function handleSuperchatCelebration(
  comment: StreamChatComment
): { reactionGesture: string; vocalResponse: string; confettiDurationMs: number } {
  const amount = comment.superchatAmount || 5;
  const username = comment.username;

  let gesture = 'cheer';
  let response = `Thank you so much ${username} for the generous ${comment.superchatCurrency || '$'}${amount} superchat! You are amazing!`;

  if (amount >= 50) {
    gesture = 'victory_celebration';
    response = `WOW! ${username}, that is monumental! ${comment.superchatCurrency || '$'}${amount}! Thank you for fueling our autonomous AI journey!`;
  } else if (amount >= 20) {
    gesture = 'bow_gratitude';
    response = `Incredible support, ${username}! A massive ${comment.superchatCurrency || '$'}${amount} superchat! Sending love to the entire community!`;
  }

  return {
    reactionGesture: gesture,
    vocalResponse: response,
    confettiDurationMs: Math.min(8000, 3000 + amount * 80)
  };
}
