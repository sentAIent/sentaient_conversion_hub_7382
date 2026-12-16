/**
 * Avatar Clip Studio, CapCut-Style Multi-Track Timeline & Peer Sharing Engine (Maya Studio)
 * - Captures 3D avatar canvas + voice audio with optional live/edited subtitles & clickable emojis
 * - Pure immutable timeline helpers for subtitles, emojis, move, trim, SRT export, & UTF-8 share links
 * - 2D canvas compositor for live capture + offline timeline re-rendering (.webm)
 */

import { getOrCreateAudioRouting, triggerBlobDownload } from './video-recorder';
import {
  drawVisualAssetToCanvas,
  getVideoAestheticById,
  type ConvoVisualAsset,
} from './rich-visuals';

export type ClipAspectRatio = '16:9' | '9:16' | '1:1';
export type ClipSubtitleStyle = 'kinetic' | 'classic' | 'minimal';
export type ClipSubtitlePosition = 'bottom' | 'middle' | 'top';
export type ClipEmojiAnimation = 'pop' | 'float' | 'bounce' | 'pulse';
export type ClipScriptVibe = 'casual' | 'hype' | 'warm' | 'direct';
export type ClipScriptToneId =
  | 'original'
  | 'casual'
  | 'professional'
  | 'executive'
  | 'hype'
  | 'warm'
  | 'direct'
  | 'playful'
  | 'empathetic'
  | 'luxury';
export type ClipSceneBackdrop = 'studio-dark' | 'sunset-warm' | 'emerald-lux' | 'clean-light' | 'neon-cyber';
export type ClipBodyMovement =
  | 'idle'
  | 'wave'
  | 'nod'
  | 'thinking'
  | 'hands_on_hips'
  | 'adjust_glasses'
  | 'namaste_bow';
export type ClipExpressionId =
  | 'neutral'
  | 'happy'
  | 'laughing'
  | 'surprised'
  | 'thinking'
  | 'empathetic'
  | 'sad'
  | 'angry'
  | 'wink'
  | 'kiss'
  | 'disgusted'
  | 'playful';

export const CLIP_BODY_MOVEMENTS: Array<{ id: ClipBodyMovement; label: string; emoji: string }> = [
  { id: 'idle', label: 'Natural Idle', emoji: '🧍' },
  { id: 'wave', label: 'Wave Hello', emoji: '👋' },
  { id: 'nod', label: 'Nod Agree', emoji: '🙂' },
  { id: 'thinking', label: 'Hand on Chin', emoji: '🤔' },
  { id: 'hands_on_hips', label: 'Hands on Hips', emoji: '🦸' },
  { id: 'adjust_glasses', label: 'Adjust Glasses', emoji: '🤓' },
  { id: 'namaste_bow', label: 'Gratitude Bow', emoji: '🙏' },
];

export const CLIP_EXPRESSION_OPTIONS: Array<{ id: ClipExpressionId; label: string; emoji: string }> = [
  { id: 'neutral', label: 'Neutral', emoji: '😐' },
  { id: 'happy', label: 'Happy', emoji: '😊' },
  { id: 'laughing', label: 'Joy', emoji: '😄' },
  { id: 'surprised', label: 'Surprised', emoji: '😮' },
  { id: 'thinking', label: 'Thinking', emoji: '🤔' },
  { id: 'empathetic', label: 'Empathetic', emoji: '🥺' },
  { id: 'sad', label: 'Sad', emoji: '😢' },
  { id: 'angry', label: 'Fierce', emoji: '😠' },
  { id: 'wink', label: 'Wink', emoji: '😉' },
  { id: 'kiss', label: 'Kiss', emoji: '😘' },
  { id: 'disgusted', label: 'Disgusted', emoji: '🤢' },
  { id: 'playful', label: 'Playful', emoji: '😜' },
];

export const CLIP_SCRIPT_VIBES: Array<{ id: ClipScriptVibe; label: string }> = [
  { id: 'casual', label: '🗣️ Casual' },
  { id: 'hype', label: '🔥 Hype' },
  { id: 'warm', label: '💛 Warm' },
  { id: 'direct', label: '⚡ Direct' },
];

export interface ClipScriptToneOption {
  id: ClipScriptToneId;
  label: string;
  shortLabel: string;
  emoji: string;
  description: string;
  voiceStylePrompt: string;
  defaultExpression: ClipExpressionId;
  defaultMovement: ClipBodyMovement;
}

export const CLIP_SCRIPT_TONES: ClipScriptToneOption[] = [
  {
    id: 'original',
    label: '📄 Original',
    shortLabel: 'Original',
    emoji: '📄',
    description: 'Keep the exact template or handwritten wording without tone rewriting.',
    voiceStylePrompt: 'Speak naturally with balanced clarity and authentic pacing.',
    defaultExpression: 'happy',
    defaultMovement: 'idle',
  },
  {
    id: 'casual',
    label: '🗣️ Casual',
    shortLabel: 'Casual',
    emoji: '🗣️',
    description: 'Relaxed everyday speech with natural contractions like talking to a friend.',
    voiceStylePrompt: 'Speak like a friend chatting naturally on camera — relaxed, warm, conversational contractions.',
    defaultExpression: 'happy',
    defaultMovement: 'wave',
  },
  {
    id: 'professional',
    label: '💼 Professional',
    shortLabel: 'Professional',
    emoji: '💼',
    description: 'Clean, articulate client-ready delivery with polished vocabulary and poise.',
    voiceStylePrompt: 'Speak clearly and professionally with articulate pacing and trustworthy business warmth.',
    defaultExpression: 'happy',
    defaultMovement: 'nod',
  },
  {
    id: 'executive',
    label: '🏛️ Executive',
    shortLabel: 'Executive',
    emoji: '🏛️',
    description: 'Crisp boardroom authority — decisive, strategic, zero fluff.',
    voiceStylePrompt: 'Speak with composed C-suite authority, deliberate cadence, and confident clarity.',
    defaultExpression: 'neutral',
    defaultMovement: 'nod',
  },
  {
    id: 'hype',
    label: '🔥 Hype',
    shortLabel: 'Hype',
    emoji: '🔥',
    description: 'High-energy pattern interrupt built for social feeds, drops, and launches.',
    voiceStylePrompt: 'Speak with high enthusiasm, dynamic upward inflection, and punchy creator momentum.',
    defaultExpression: 'laughing',
    defaultMovement: 'wave',
  },
  {
    id: 'warm',
    label: '💛 Warm',
    shortLabel: 'Warm',
    emoji: '💛',
    description: 'Sincere, welcoming personal warmth ideal for hospitality, customers, and milestones.',
    voiceStylePrompt: 'Speak with heartfelt kindness, gentle pacing, and genuine human connection.',
    defaultExpression: 'happy',
    defaultMovement: 'wave',
  },
  {
    id: 'direct',
    label: '⚡ Direct',
    shortLabel: 'Direct',
    emoji: '⚡',
    description: 'Concise, headline-first clarity with hedging and filler stripped out.',
    voiceStylePrompt: 'Speak briskly and concisely — get straight to the point with crisp emphasis.',
    defaultExpression: 'neutral',
    defaultMovement: 'nod',
  },
  {
    id: 'playful',
    label: '😜 Playful',
    shortLabel: 'Playful',
    emoji: '😜',
    description: 'Witty, charismatic energy with light humor and approachable charm.',
    voiceStylePrompt: 'Speak with a smile in your voice — upbeat, playful, and charmingly expressive.',
    defaultExpression: 'wink',
    defaultMovement: 'wave',
  },
  {
    id: 'empathetic',
    label: '🫶 Empathetic',
    shortLabel: 'Empathetic',
    emoji: '🫶',
    description: 'Supportive, understanding tone built for sensitive check-ins and customer care.',
    voiceStylePrompt: 'Speak softly, empathetically, and reassuringly with unhurried supportive cadence.',
    defaultExpression: 'empathetic',
    defaultMovement: 'nod',
  },
  {
    id: 'luxury',
    label: '✨ Luxury',
    shortLabel: 'Luxury',
    emoji: '✨',
    description: 'Refined editorial elegance with unhurried prestige and elevated diction.',
    voiceStylePrompt: 'Speak with calm editorial elegance, unhurried breath, and understated prestige.',
    defaultExpression: 'happy',
    defaultMovement: 'idle',
  },
];

const VALID_TONE_IDS = new Set<ClipScriptToneId>(CLIP_SCRIPT_TONES.map((t) => t.id));

export function normalizeClipScriptTone(tone?: string | null): ClipScriptToneId {
  const key = String(tone || '').trim().toLowerCase() as ClipScriptToneId;
  return VALID_TONE_IDS.has(key) ? key : 'casual';
}

export function getScriptToneById(toneId?: string | null): ClipScriptToneOption {
  const key = String(toneId || '').trim().toLowerCase();
  return CLIP_SCRIPT_TONES.find((t) => t.id === key) || CLIP_SCRIPT_TONES[1];
}

export function getToneVoiceStylePrompt(toneId?: string | null): string {
  return getScriptToneById(toneId).voiceStylePrompt;
}

export const CONVERSATIONAL_VOICE_STYLE_PROMPT =
  'Speak naturally like a real friend talking casually on camera — warm, relaxed pacing, genuine conversational rhythm, natural contractions, zero stiff announcer or robotic delivery.';

export interface DirectorPromptPreset {
  id: string;
  label: string;
  aspectRatio: ClipAspectRatio;
  prompt: string;
  script: string;
}

export const DIRECTOR_PROMPT_PRESETS: DirectorPromptPreset[] = [
  {
    id: 'product_launch',
    label: '🚀 Quick Launch',
    aspectRatio: '16:9',
    prompt:
      'Wave smiling at 0s, look amazed when saying "seconds" with rocket, nod casually halfway, and wink at the end',
    script:
      "Okay wait — you've gotta see what we just dropped. You can literally spin up your own talking 3D avatar in seconds and send it anywhere. Seriously, give it a try!",
  },
  {
    id: 'icebreaker_intro',
    label: '🧊 Icebreaker Vibe',
    aspectRatio: '9:16',
    prompt:
      'Wave smiling at 0s, think curiously halfway when saying "spot", laugh warmly with sparkles near the end, then bow playfully at the end',
    script:
      "Hey! Who's actually out near the spot tonight? I'm hanging around for a bit — drop a quick reply and let's grab a drink or say hi in person!",
  },
  {
    id: 'thought_leader',
    label: '💡 Real Talk',
    aspectRatio: '16:9',
    prompt:
      'Nod casually at 0s, put hand on chin thoughtfully at 2s, put hands on hips confidently halfway, adjust glasses cleanly at the end',
    script:
      "Real quick — everyone overthinks speed versus quality. Honestly? Move fast, keep it simple, and tweak as you go. That's literally the whole game this week.",
  },
  {
    id: 'celebration',
    label: '🎉 Big Shoutout',
    aspectRatio: '9:16',
    prompt:
      'Laugh with fire at 0s, look surprised with party at 2.5s, blow a playful kiss and wink at the end',
    script:
      "Yo, massive shoutout to everybody who pulled this off! Seriously, zero chance we'd be here without y'all — let's go celebrate!",
  },
];

export const ICEBREAKER_PENDING_CLIP_STORAGE_KEY = 'icebreaker_pending_avatar_clip_v1';

export interface SocialExportPlatform {
  id: string;
  name: string;
  shortLabel: string;
  aspectRatio: ClipAspectRatio;
  badge: string;
  directMode: 'icebreaker-composer' | 'upload-page' | 'web-intent';
}

export const SOCIAL_EXPORT_PLATFORMS: SocialExportPlatform[] = [
  { id: 'icebreaker', name: 'Icebreaker', shortLabel: 'Icebreaker', aspectRatio: '9:16', badge: 'Native App', directMode: 'icebreaker-composer' },
  { id: 'tiktok', name: 'TikTok', shortLabel: 'TikTok', aspectRatio: '9:16', badge: '9:16 Video', directMode: 'upload-page' },
  { id: 'instagram', name: 'Instagram Reels', shortLabel: 'Instagram', aspectRatio: '9:16', badge: '9:16 Reels', directMode: 'upload-page' },
  { id: 'youtube', name: 'YouTube Shorts', shortLabel: 'YouTube', aspectRatio: '9:16', badge: '9:16 Shorts', directMode: 'upload-page' },
  { id: 'x', name: 'X / Twitter', shortLabel: 'X', aspectRatio: '16:9', badge: 'Direct Post', directMode: 'web-intent' },
  { id: 'linkedin', name: 'LinkedIn', shortLabel: 'LinkedIn', aspectRatio: '16:9', badge: 'Direct Post', directMode: 'web-intent' },
  { id: 'facebook', name: 'Facebook / Reels', shortLabel: 'Facebook', aspectRatio: '9:16', badge: 'Direct Share', directMode: 'web-intent' },
  { id: 'whatsapp', name: 'WhatsApp', shortLabel: 'WhatsApp', aspectRatio: '9:16', badge: 'Direct DM', directMode: 'web-intent' },
  { id: 'telegram', name: 'Telegram', shortLabel: 'Telegram', aspectRatio: '9:16', badge: 'Direct DM', directMode: 'web-intent' },
  { id: 'reddit', name: 'Reddit', shortLabel: 'Reddit', aspectRatio: '16:9', badge: 'Submit Post', directMode: 'web-intent' },
  { id: 'email', name: 'Email / Direct', shortLabel: 'Email', aspectRatio: '16:9', badge: 'Mailto', directMode: 'web-intent' },
];

export interface ClipEmojiPaletteItem {
  emoji: string;
  label: string;
  expressionId?: string;
  defaultAnimation: ClipEmojiAnimation;
}

export const CLIP_EMOJI_PALETTE: ClipEmojiPaletteItem[] = [
  { emoji: '😄', label: 'Happy', expressionId: 'happy', defaultAnimation: 'pop' },
  { emoji: '😂', label: 'Laugh', expressionId: 'laughing', defaultAnimation: 'bounce' },
  { emoji: '😮', label: 'Wow', expressionId: 'surprised', defaultAnimation: 'pop' },
  { emoji: '🤔', label: 'Think', expressionId: 'thinking', defaultAnimation: 'pulse' },
  { emoji: '🥺', label: 'Aww', expressionId: 'empathetic', defaultAnimation: 'float' },
  { emoji: '😢', label: 'Sad', expressionId: 'sad', defaultAnimation: 'float' },
  { emoji: '😠', label: 'Fierce', expressionId: 'angry', defaultAnimation: 'bounce' },
  { emoji: '😉', label: 'Wink', expressionId: 'wink', defaultAnimation: 'pop' },
  { emoji: '😘', label: 'Kiss', expressionId: 'kiss', defaultAnimation: 'float' },
  { emoji: '🤢', label: 'Ugh', expressionId: 'disgusted', defaultAnimation: 'bounce' },
  { emoji: '😜', label: 'Playful', expressionId: 'playful', defaultAnimation: 'bounce' },
  { emoji: '🙂', label: 'Calm', expressionId: 'neutral', defaultAnimation: 'pulse' },
  { emoji: '🔥', label: 'Fire', defaultAnimation: 'bounce' },
  { emoji: '✨', label: 'Sparkles', defaultAnimation: 'float' },
  { emoji: '💡', label: 'Idea', defaultAnimation: 'pop' },
  { emoji: '🚀', label: 'Launch', defaultAnimation: 'float' },
  { emoji: '👏', label: 'Clap', defaultAnimation: 'bounce' },
  { emoji: '❤️', label: 'Heart', defaultAnimation: 'pulse' },
  { emoji: '💯', label: '100', defaultAnimation: 'pop' },
  { emoji: '🎉', label: 'Celebrate', defaultAnimation: 'float' },
];

export interface ClipSubtitleCue {
  id: string;
  text: string;
  startSec: number;
  endSec: number;
}

export interface ClipEmojiEvent {
  id: string;
  emoji: string;
  label: string;
  expressionId?: string;
  startSec: number;
  endSec: number;
  xPct: number;
  yPct: number;
  scale: number;
  animation: ClipEmojiAnimation;
  source: 'live-click' | 'timeline';
}

export interface ClipAudioSegment {
  id: string;
  label: string;
  startSec: number;
  endSec: number;
  text: string;
}

export interface ClipActionCue {
  id: string;
  startSec: number;
  endSec: number;
  expression?: ClipExpressionId;
  movement?: ClipBodyMovement;
  scriptPart?: string;
  label?: string;
}

export interface ClipVisualInsert {
  id: string;
  asset: ConvoVisualAsset;
  startSec: number;
  endSec: number;
  title?: string;
  kind?: string;
  transition?: 'fade' | 'slide' | 'pop';
  enabled?: boolean;
}

export interface ClipRemixMeta {
  version: number;
  recipeId?: string;
  label?: string;
  remixedFromId?: string;
  createdAt?: string;
}

export interface AvatarClipProject {
  id: string;
  title: string;
  createdAt: string;
  senderName: string;
  recipientName?: string;
  avatarUrl: string;
  avatarName: string;
  voiceName: string;
  durationSec: number;
  trimStartSec: number;
  trimEndSec: number;
  playbackRate: number;
  audioMuted: boolean;
  aspectRatio: ClipAspectRatio;
  showSubtitles: boolean;
  subtitleStyle: ClipSubtitleStyle;
  subtitlePosition: ClipSubtitlePosition;
  subtitleScale: number;
  showEmojis: boolean;
  script: string;
  baseScript?: string;
  scriptTone?: ClipScriptToneId;
  directorPrompt: string;
  sharedPlatforms: string[];
  avatarRole?: string;
  channelId?: string;
  templateId?: string;
  brandName?: string;
  lowerThirdTitle?: string;
  lowerThirdSubtitle?: string;
  showLowerThird?: boolean;
  ctaBannerText?: string;
  showCtaBanner?: boolean;
  showProgressBar?: boolean;
  sceneBackdrop?: ClipSceneBackdrop;
  keywords?: string[];
  terminology?: string[];
  oneLiner?: string;
  synopsis?: string;
  takeaways?: string[];
  cameraFraming?: 'face' | 'portrait' | 'full';
  directorStyle?: string;
  savedToAutopilotAt?: string;
  aestheticId?: string;
  layoutMode?: 'split_screen' | 'pip_visual' | 'avatar_full';
  visualInserts?: ClipVisualInsert[];
  avatarCustomization?: Record<string, any>;
  remixMeta?: ClipRemixMeta;
  sourceConversationId?: string;
  selectedMessageIndices?: number[];
  subtitles: ClipSubtitleCue[];
  emojis: ClipEmojiEvent[];
  actions: ClipActionCue[];
  audioSegments: ClipAudioSegment[];
}

export const CLIP_INBOX_STORAGE_KEY = 'sentaient_avatar_clips_v1';

const STAGGER_ANCHORS: Array<{ xPct: number; yPct: number }> = [
  { xPct: 78, yPct: 24 },
  { xPct: 22, yPct: 26 },
  { xPct: 82, yPct: 48 },
  { xPct: 20, yPct: 50 },
  { xPct: 50, yPct: 18 },
  { xPct: 74, yPct: 68 },
  { xPct: 26, yPct: 68 },
];

function makeClipId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function roundSec(v: number): number {
  return Math.round(v * 100) / 100;
}

export function createClipProject(opts: Partial<AvatarClipProject> = {}): AvatarClipProject {
  const durationSec = Math.max(0.5, roundSec(Number(opts.durationSec) || 6));
  const trimStartSec = roundSec(clamp(Number(opts.trimStartSec ?? 0) || 0, 0, Math.max(0, durationSec - 0.5)));
  const trimEndSec = roundSec(
    clamp(
      opts.trimEndSec !== undefined ? Number(opts.trimEndSec) : durationSec,
      Math.min(durationSec, roundSec(trimStartSec + 0.5)),
      durationSec
    )
  );
  const playbackRate = roundSec(clamp(Number(opts.playbackRate ?? 1) || 1, 0.5, 2.0));
  const subtitleScale = roundSec(clamp(Number(opts.subtitleScale ?? 1) || 1, 0.7, 1.6));
  const subtitlePosition: ClipSubtitlePosition =
    opts.subtitlePosition === 'top' || opts.subtitlePosition === 'middle' ? opts.subtitlePosition : 'bottom';
  const cleanRecipient = opts.recipientName ? String(opts.recipientName).trim() : undefined;
  const cleanBrand = opts.brandName ? String(opts.brandName).trim() : undefined;
  const cleanLtTitle = opts.lowerThirdTitle ? String(opts.lowerThirdTitle).trim() : undefined;
  const cleanLtSub = opts.lowerThirdSubtitle ? String(opts.lowerThirdSubtitle).trim() : undefined;
  const cleanCta = opts.ctaBannerText ? String(opts.ctaBannerText).trim() : undefined;
  const validBackdrop: ClipSceneBackdrop =
    opts.sceneBackdrop === 'sunset-warm' ||
    opts.sceneBackdrop === 'emerald-lux' ||
    opts.sceneBackdrop === 'clean-light' ||
    opts.sceneBackdrop === 'neon-cyber'
      ? opts.sceneBackdrop
      : 'studio-dark';
  return {
    id: opts.id || makeClipId('clip'),
    title: String(opts.title || 'Avatar Talking Clip').trim() || 'Avatar Talking Clip',
    createdAt: opts.createdAt || new Date().toISOString(),
    senderName: String(opts.senderName || 'sentAIent User').trim() || 'sentAIent User',
    ...(cleanRecipient ? { recipientName: cleanRecipient } : {}),
    avatarUrl: String(opts.avatarUrl || '/avatars/vrm1-sample.vrm'),
    avatarName: String(opts.avatarName || 'Maya'),
    voiceName: String(opts.voiceName || 'Aoede'),
    durationSec,
    trimStartSec,
    trimEndSec,
    playbackRate,
    audioMuted: Boolean(opts.audioMuted),
    aspectRatio: opts.aspectRatio === '9:16' || opts.aspectRatio === '1:1' ? opts.aspectRatio : '16:9',
    showSubtitles: opts.showSubtitles !== undefined ? Boolean(opts.showSubtitles) : true,
    subtitleStyle:
      opts.subtitleStyle === 'classic' || opts.subtitleStyle === 'minimal' ? opts.subtitleStyle : 'kinetic',
    subtitlePosition,
    subtitleScale,
    showEmojis: opts.showEmojis !== undefined ? Boolean(opts.showEmojis) : true,
    script: String(opts.script || ''),
    ...(opts.baseScript !== undefined ? { baseScript: String(opts.baseScript) } : {}),
    ...(opts.scriptTone && VALID_TONE_IDS.has(opts.scriptTone) ? { scriptTone: opts.scriptTone } : {}),
    directorPrompt: String(opts.directorPrompt || ''),
    sharedPlatforms: Array.isArray(opts.sharedPlatforms)
      ? Array.from(new Set(opts.sharedPlatforms.map((s) => String(s))))
      : [],
    ...(opts.avatarRole ? { avatarRole: String(opts.avatarRole) } : {}),
    ...(opts.channelId ? { channelId: String(opts.channelId) } : {}),
    ...(opts.templateId ? { templateId: String(opts.templateId) } : {}),
    ...(cleanBrand ? { brandName: cleanBrand } : {}),
    ...(cleanLtTitle ? { lowerThirdTitle: cleanLtTitle } : {}),
    ...(cleanLtSub ? { lowerThirdSubtitle: cleanLtSub } : {}),
    showLowerThird: Boolean(opts.showLowerThird),
    ...(cleanCta ? { ctaBannerText: cleanCta } : {}),
    showCtaBanner: Boolean(opts.showCtaBanner),
    showProgressBar: opts.showProgressBar !== undefined ? Boolean(opts.showProgressBar) : false,
    sceneBackdrop: validBackdrop,
    ...(Array.isArray(opts.keywords)
      ? { keywords: Array.from(new Set(opts.keywords.map((k) => String(k).trim()).filter(Boolean))).slice(0, 24) }
      : {}),
    ...(Array.isArray(opts.terminology)
      ? { terminology: Array.from(new Set(opts.terminology.map((t) => String(t).trim()).filter(Boolean))).slice(0, 16) }
      : {}),
    ...(opts.oneLiner ? { oneLiner: String(opts.oneLiner).trim() } : {}),
    ...(opts.synopsis ? { synopsis: String(opts.synopsis).trim() } : {}),
    ...(Array.isArray(opts.takeaways)
      ? { takeaways: opts.takeaways.map((t) => String(t).trim()).filter(Boolean).slice(0, 5) }
      : {}),
    ...(opts.cameraFraming === 'face' || opts.cameraFraming === 'portrait' || opts.cameraFraming === 'full'
      ? { cameraFraming: opts.cameraFraming }
      : {}),
    ...(opts.directorStyle ? { directorStyle: String(opts.directorStyle).trim() } : {}),
    ...(opts.savedToAutopilotAt ? { savedToAutopilotAt: String(opts.savedToAutopilotAt) } : {}),
    ...(opts.aestheticId ? { aestheticId: String(opts.aestheticId).trim() } : {}),
    ...(opts.layoutMode === 'split_screen' || opts.layoutMode === 'pip_visual' || opts.layoutMode === 'avatar_full'
      ? { layoutMode: opts.layoutMode }
      : {}),
    ...(Array.isArray(opts.visualInserts)
      ? { visualInserts: opts.visualInserts.map((v) => ({ ...v })) }
      : {}),
    ...(opts.avatarCustomization && typeof opts.avatarCustomization === 'object'
      ? { avatarCustomization: { ...opts.avatarCustomization } }
      : {}),
    ...(opts.remixMeta && typeof opts.remixMeta === 'object' ? { remixMeta: { ...opts.remixMeta } } : {}),
    ...(opts.sourceConversationId ? { sourceConversationId: String(opts.sourceConversationId) } : {}),
    ...(Array.isArray(opts.selectedMessageIndices)
      ? { selectedMessageIndices: opts.selectedMessageIndices.filter((n) => Number.isInteger(n) && n >= 0) }
      : {}),
    subtitles: Array.isArray(opts.subtitles) ? opts.subtitles.map((s) => ({ ...s })) : [],
    emojis: Array.isArray(opts.emojis) ? opts.emojis.map((e) => ({ ...e })) : [],
    actions: Array.isArray(opts.actions) ? opts.actions.map((a) => ({ ...a })) : [],
    audioSegments: Array.isArray(opts.audioSegments) ? opts.audioSegments.map((a) => ({ ...a })) : [],
  };
}

/**
 * Splits spoken text into timed 4-7 word subtitle blocks spanning [startSec, endSec].
 */
export function buildSubtitleCuesFromSpeech(
  rawText: string,
  startSec = 0,
  endSec?: number
): ClipSubtitleCue[] {
  const clean = String(rawText || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[*_#>~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!clean) return [];

  const safeStart = Math.max(0, startSec);
  const estDur = Math.max(1.2, clean.length / 14.5);
  const safeEnd = endSec !== undefined && endSec > safeStart ? endSec : safeStart + estDur;
  const totalSpan = Math.max(0.5, safeEnd - safeStart);

  // Split by sentence boundaries first, then chunk long sentences into 5-word lines
  const sentences = clean.split(/(?<=[.!?])\s+/).filter(Boolean);
  const chunks: string[] = [];

  for (const sentence of sentences) {
    const words = sentence.split(/\s+/).filter(Boolean);
    if (words.length <= 6) {
      chunks.push(words.join(' '));
    } else {
      for (let i = 0; i < words.length; i += 5) {
        chunks.push(words.slice(i, i + 5).join(' '));
      }
    }
  }

  const totalWeight = chunks.reduce((acc, c) => acc + Math.max(4, c.length), 0) || 1;
  let cursor = safeStart;

  return chunks.map((chunk, idx) => {
    const share = (Math.max(4, chunk.length) / totalWeight) * totalSpan;
    const cueStart = roundSec(cursor);
    const cueEnd = idx === chunks.length - 1 ? roundSec(safeEnd) : roundSec(Math.min(safeEnd, cursor + share));
    cursor += share;
    return {
      id: makeClipId(`sub_${idx}`),
      text: chunk,
      startSec: cueStart,
      endSec: Math.max(roundSec(cueStart + 0.25), cueEnd),
    };
  });
}

export function insertEmojiOnTimeline(
  project: AvatarClipProject,
  opts: {
    emoji: string;
    label?: string;
    expressionId?: string;
    startSec?: number;
    durationSec?: number;
    xPct?: number;
    yPct?: number;
    scale?: number;
    animation?: ClipEmojiAnimation;
    source?: 'live-click' | 'timeline';
  }
): AvatarClipProject {
  const maxDur = Math.max(0.5, project.durationSec);
  const requestedStart = clamp(Number(opts.startSec) || 0, 0, Math.max(0, maxDur - 0.25));
  const span = Math.max(0.25, Number(opts.durationSec) || 1.6);
  const endSec = roundSec(Math.min(maxDur, requestedStart + span));
  const anchor = STAGGER_ANCHORS[project.emojis.length % STAGGER_ANCHORS.length];
  const paletteHit = CLIP_EMOJI_PALETTE.find((p) => p.emoji === opts.emoji);

  const event: ClipEmojiEvent = {
    id: makeClipId('emoji'),
    emoji: opts.emoji || '✨',
    label: opts.label || paletteHit?.label || 'Reaction',
    expressionId: opts.expressionId ?? paletteHit?.expressionId,
    startSec: roundSec(requestedStart),
    endSec: Math.max(roundSec(requestedStart + 0.25), endSec),
    xPct: opts.xPct !== undefined ? clamp(opts.xPct, 8, 92) : anchor.xPct,
    yPct: opts.yPct !== undefined ? clamp(opts.yPct, 10, 82) : anchor.yPct,
    scale: opts.scale !== undefined ? clamp(opts.scale, 0.5, 2.2) : 1.0,
    animation: opts.animation || paletteHit?.defaultAnimation || 'pop',
    source: opts.source === 'live-click' ? 'live-click' : 'timeline',
  };

  return {
    ...project,
    emojis: [...project.emojis, event].sort((a, b) => a.startSec - b.startSec),
  };
}

export function addSubtitleCue(
  project: AvatarClipProject,
  opts: { text: string; startSec?: number; endSec?: number }
): AvatarClipProject {
  const maxDur = Math.max(0.5, project.durationSec);
  const start = roundSec(clamp(Number(opts.startSec) || 0, 0, Math.max(0, maxDur - 0.25)));
  const rawEnd = opts.endSec !== undefined ? Number(opts.endSec) : start + 2.0;
  const end = roundSec(clamp(rawEnd, start + 0.25, maxDur));

  const cue: ClipSubtitleCue = {
    id: makeClipId('sub'),
    text: String(opts.text || '').trim() || 'New subtitle caption',
    startSec: start,
    endSec: Math.max(roundSec(start + 0.25), end),
  };

  return {
    ...project,
    subtitles: [...project.subtitles, cue].sort((a, b) => a.startSec - b.startSec),
  };
}

export function updateSubtitleCue(
  project: AvatarClipProject,
  id: string,
  patch: Partial<Omit<ClipSubtitleCue, 'id'>>
): AvatarClipProject {
  const maxDur = Math.max(0.5, project.durationSec);
  return {
    ...project,
    subtitles: project.subtitles
      .map((c) => {
        if (c.id !== id) return c;
        const start = roundSec(clamp(patch.startSec ?? c.startSec, 0, Math.max(0, maxDur - 0.25)));
        const end = roundSec(clamp(patch.endSec ?? c.endSec, start + 0.25, maxDur));
        return {
          ...c,
          text: patch.text !== undefined ? patch.text : c.text,
          startSec: start,
          endSec: Math.max(roundSec(start + 0.25), end),
        };
      })
      .sort((a, b) => a.startSec - b.startSec),
  };
}

export function updateEmojiEvent(
  project: AvatarClipProject,
  id: string,
  patch: Partial<Omit<ClipEmojiEvent, 'id'>>
): AvatarClipProject {
  const maxDur = Math.max(0.5, project.durationSec);
  return {
    ...project,
    emojis: project.emojis
      .map((e) => {
        if (e.id !== id) return e;
        const start = roundSec(clamp(patch.startSec ?? e.startSec, 0, Math.max(0, maxDur - 0.25)));
        const end = roundSec(clamp(patch.endSec ?? e.endSec, start + 0.25, maxDur));
        return {
          ...e,
          ...patch,
          xPct: patch.xPct !== undefined ? clamp(patch.xPct, 8, 92) : e.xPct,
          yPct: patch.yPct !== undefined ? clamp(patch.yPct, 10, 82) : e.yPct,
          scale: patch.scale !== undefined ? clamp(patch.scale, 0.5, 2.2) : e.scale,
          startSec: start,
          endSec: Math.max(roundSec(start + 0.25), end),
        };
      })
      .sort((a, b) => a.startSec - b.startSec),
  };
}

export function moveTimelineItem<T extends { id: string; startSec: number; endSec: number }>(
  items: T[],
  id: string,
  newStartSec: number,
  durationSec: number
): T[] {
  const maxDur = Math.max(0.5, durationSec);
  return items
    .map((item) => {
      if (item.id !== id) return item;
      const span = Math.max(0.25, item.endSec - item.startSec);
      const start = roundSec(clamp(newStartSec, 0, Math.max(0, maxDur - span)));
      const end = roundSec(Math.min(maxDur, start + span));
      return { ...item, startSec: start, endSec: Math.max(roundSec(start + 0.25), end) };
    })
    .sort((a, b) => a.startSec - b.startSec);
}

export function trimTimelineItem<T extends { id: string; startSec: number; endSec: number }>(
  items: T[],
  id: string,
  newStartSec: number,
  newEndSec: number,
  durationSec: number
): T[] {
  const maxDur = Math.max(0.5, durationSec);
  return items
    .map((item) => {
      if (item.id !== id) return item;
      const clampedStart = roundSec(clamp(newStartSec, 0, Math.max(0, maxDur - 0.25)));
      const clampedEnd = roundSec(clamp(newEndSec, clampedStart + 0.25, maxDur));
      return {
        ...item,
        startSec: clampedStart,
        endSec: Math.max(roundSec(clampedStart + 0.25), clampedEnd),
      };
    })
    .sort((a, b) => a.startSec - b.startSec);
}

export function deleteTimelineItem(
  project: AvatarClipProject,
  track: 'subtitles' | 'emojis' | 'actions',
  id: string
): AvatarClipProject {
  if (track === 'subtitles') {
    return { ...project, subtitles: project.subtitles.filter((c) => c.id !== id) };
  }
  if (track === 'actions') {
    return { ...project, actions: project.actions.filter((a) => a.id !== id) };
  }
  return { ...project, emojis: project.emojis.filter((e) => e.id !== id) };
}

export function updateClipTrimAndSpeed(
  project: AvatarClipProject,
  patch: {
    durationSec?: number;
    trimStartSec?: number;
    trimEndSec?: number;
    playbackRate?: number;
    audioMuted?: boolean;
  }
): AvatarClipProject {
  const durationSec = Math.max(
    0.5,
    roundSec(patch.durationSec !== undefined ? Number(patch.durationSec) || project.durationSec : project.durationSec)
  );
  const rawStart = patch.trimStartSec !== undefined ? Number(patch.trimStartSec) : project.trimStartSec ?? 0;
  const trimStartSec = roundSec(clamp(Number.isFinite(rawStart) ? rawStart : 0, 0, Math.max(0, durationSec - 0.5)));
  const rawEnd = patch.trimEndSec !== undefined ? Number(patch.trimEndSec) : project.trimEndSec ?? durationSec;
  const minEnd = Math.min(durationSec, roundSec(trimStartSec + 0.5));
  const trimEndSec = roundSec(clamp(Number.isFinite(rawEnd) ? rawEnd : durationSec, minEnd, durationSec));
  const playbackRate =
    patch.playbackRate !== undefined
      ? roundSec(clamp(Number(patch.playbackRate) || 1, 0.5, 2.0))
      : project.playbackRate ?? 1;
  const audioMuted = patch.audioMuted !== undefined ? Boolean(patch.audioMuted) : Boolean(project.audioMuted);

  const clampCueSpan = <T extends { startSec: number; endSec: number }>(item: T): T => {
    const startSec = roundSec(clamp(item.startSec, 0, Math.max(0, durationSec - 0.25)));
    const endSec = roundSec(clamp(item.endSec, Math.min(durationSec, startSec + 0.25), durationSec));
    return { ...item, startSec, endSec: Math.max(roundSec(startSec + 0.25), endSec) };
  };

  return {
    ...project,
    durationSec,
    trimStartSec,
    trimEndSec,
    playbackRate,
    audioMuted,
    subtitles: project.subtitles.map(clampCueSpan),
    emojis: project.emojis.map(clampCueSpan),
    actions: (project.actions || []).map(clampCueSpan),
  };
}

export function splitSubtitleCueAtTime(
  project: AvatarClipProject,
  id: string,
  splitSec: number
): AvatarClipProject {
  const target = project.subtitles.find((s) => s.id === id);
  if (!target) return project;
  const span = target.endSec - target.startSec;
  if (span < 0.5) return project;
  const safeSplit =
    splitSec > target.startSec + 0.25 && splitSec < target.endSec - 0.25
      ? roundSec(splitSec)
      : roundSec((target.startSec + target.endSec) / 2);

  const words = target.text.trim().split(/\s+/).filter(Boolean);
  let firstText = target.text.trim();
  let secondText = target.text.trim();
  if (words.length >= 2) {
    const ratio = (safeSplit - target.startSec) / Math.max(0.1, span);
    const splitIdx = Math.max(1, Math.min(words.length - 1, Math.round(ratio * words.length)));
    firstText = words.slice(0, splitIdx).join(' ');
    secondText = words.slice(splitIdx).join(' ');
  }

  const firstCue: ClipSubtitleCue = {
    id: target.id,
    text: firstText,
    startSec: target.startSec,
    endSec: safeSplit,
  };
  const secondCue: ClipSubtitleCue = {
    id: makeClipId('sub'),
    text: secondText,
    startSec: safeSplit,
    endSec: target.endSec,
  };

  return {
    ...project,
    subtitles: project.subtitles
      .flatMap((c) => (c.id === id ? [firstCue, secondCue] : [c]))
      .sort((a, b) => a.startSec - b.startSec),
  };
}

export function duplicateTimelineItem(
  project: AvatarClipProject,
  track: 'subtitles' | 'emojis' | 'actions',
  id: string
): AvatarClipProject {
  const maxDur = Math.max(0.5, project.durationSec);
  const shiftClone = <T extends { id: string; startSec: number; endSec: number }>(
    item: T,
    prefix: string
  ): T => {
    const span = Math.max(0.25, item.endSec - item.startSec);
    const nextStart =
      item.endSec + span <= maxDur
        ? roundSec(item.endSec)
        : roundSec(clamp(item.startSec + 0.4, 0, Math.max(0, maxDur - 0.25)));
    const nextEnd = roundSec(Math.min(maxDur, Math.max(nextStart + 0.25, nextStart + span)));
    return {
      ...item,
      id: makeClipId(prefix),
      startSec: nextStart,
      endSec: nextEnd,
    };
  };

  if (track === 'subtitles') {
    const found = project.subtitles.find((s) => s.id === id);
    if (!found) return project;
    return {
      ...project,
      subtitles: [...project.subtitles, shiftClone(found, 'sub')].sort((a, b) => a.startSec - b.startSec),
    };
  }
  if (track === 'actions') {
    const found = (project.actions || []).find((a) => a.id === id);
    if (!found) return project;
    return {
      ...project,
      actions: [...(project.actions || []), shiftClone(found, 'act')].sort((a, b) => a.startSec - b.startSec),
    };
  }
  const found = project.emojis.find((e) => e.id === id);
  if (!found) return project;
  return {
    ...project,
    emojis: [...project.emojis, shiftClone(found, 'emoji')].sort((a, b) => a.startSec - b.startSec),
  };
}

export function syncSubtitlesFromScript(
  project: AvatarClipProject,
  rawScript?: string
): AvatarClipProject {
  const source = stripScriptActionTags(rawScript !== undefined ? rawScript : project.script || '');
  if (!source) return project;
  const start = clamp(project.trimStartSec ?? 0, 0, Math.max(0, project.durationSec - 0.5));
  const end = clamp(project.trimEndSec ?? project.durationSec, start + 0.5, project.durationSec);
  const cues = buildSubtitleCuesFromSpeech(source, start, end);
  return {
    ...project,
    script: rawScript !== undefined ? rawScript : project.script,
    subtitles: cues,
  };
}

export function assignTimelineLanes<T extends { id: string; startSec: number; endSec: number }>(
  items: T[]
): { lanes: Record<string, number>; laneCount: number } {
  const sorted = [...(items || [])].sort((a, b) => a.startSec - b.startSec);
  const laneEnds: number[] = [];
  const lanes: Record<string, number> = {};
  for (const item of sorted) {
    let placed = -1;
    for (let i = 0; i < laneEnds.length; i += 1) {
      if (item.startSec >= laneEnds[i] - 0.02) {
        placed = i;
        laneEnds[i] = Math.max(laneEnds[i], item.endSec);
        break;
      }
    }
    if (placed === -1) {
      placed = laneEnds.length;
      laneEnds.push(item.endSec);
    }
    lanes[item.id] = placed;
  }
  return { lanes, laneCount: Math.max(1, laneEnds.length) };
}

export function addActionCue(
  project: AvatarClipProject,
  opts: {
    startSec?: number;
    endSec?: number;
    expression?: ClipExpressionId;
    movement?: ClipBodyMovement;
    scriptPart?: string;
    label?: string;
  }
): AvatarClipProject {
  const maxDur = Math.max(0.5, project.durationSec);
  const start = roundSec(clamp(Number(opts.startSec) || 0, 0, Math.max(0, maxDur - 0.25)));
  const rawEnd = opts.endSec !== undefined ? Number(opts.endSec) : start + 1.8;
  const end = roundSec(clamp(rawEnd, start + 0.25, maxDur));

  const exp = opts.expression || 'happy';
  const mov = opts.movement || 'idle';
  const expMeta = CLIP_EXPRESSION_OPTIONS.find((e) => e.id === exp);
  const movMeta = CLIP_BODY_MOVEMENTS.find((m) => m.id === mov);
  const autoLabel =
    opts.label ||
    [expMeta ? `${expMeta.emoji} ${expMeta.label}` : '', movMeta && mov !== 'idle' ? `${movMeta.emoji} ${movMeta.label}` : '']
      .filter(Boolean)
      .join(' + ') ||
    'Pose';

  const cue: ClipActionCue = {
    id: makeClipId('act'),
    startSec: start,
    endSec: Math.max(roundSec(start + 0.25), end),
    expression: exp,
    movement: mov,
    ...(opts.scriptPart ? { scriptPart: String(opts.scriptPart).trim() } : {}),
    label: autoLabel,
  };

  return {
    ...project,
    actions: [...(project.actions || []), cue].sort((a, b) => a.startSec - b.startSec),
  };
}

export function updateActionCue(
  project: AvatarClipProject,
  id: string,
  patch: Partial<Omit<ClipActionCue, 'id'>>
): AvatarClipProject {
  const maxDur = Math.max(0.5, project.durationSec);
  return {
    ...project,
    actions: (project.actions || [])
      .map((a) => {
        if (a.id !== id) return a;
        const start = roundSec(clamp(patch.startSec ?? a.startSec, 0, Math.max(0, maxDur - 0.25)));
        const end = roundSec(clamp(patch.endSec ?? a.endSec, start + 0.25, maxDur));
        const exp = patch.expression ?? a.expression;
        const mov = patch.movement ?? a.movement;
        const expMeta = CLIP_EXPRESSION_OPTIONS.find((e) => e.id === exp);
        const movMeta = CLIP_BODY_MOVEMENTS.find((m) => m.id === mov);
        const computedLabel =
          patch.label !== undefined
            ? patch.label
            : patch.expression !== undefined || patch.movement !== undefined
            ? [
                expMeta ? `${expMeta.emoji} ${expMeta.label}` : '',
                movMeta && mov !== 'idle' ? `${movMeta.emoji} ${movMeta.label}` : '',
              ]
                .filter(Boolean)
                .join(' + ') || 'Pose'
            : a.label;
        return {
          ...a,
          ...patch,
          label: computedLabel,
          startSec: start,
          endSec: Math.max(roundSec(start + 0.25), end),
        };
      })
      .sort((a, b) => a.startSec - b.startSec),
  };
}

export function getActiveActionAtTime(
  actions: ClipActionCue[] | undefined,
  tSec: number
): ClipActionCue | null {
  if (!Array.isArray(actions) || !actions.length) return null;
  let match: ClipActionCue | null = null;
  for (const cue of actions) {
    if (tSec >= cue.startSec && tSec <= cue.endSec) {
      match = cue;
    }
  }
  return match;
}

export function stripScriptActionTags(rawScript: string): string {
  return String(rawScript || '')
    .replace(/\[([^\]]+)\](?!\()/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.!?;:])/g, '$1')
    .trim();
}

function detectExpressionFromClause(clauseLower: string): ClipExpressionId | undefined {
  if (/\b(laugh|laughing|giggle|chuckle|lol|haha)\b/.test(clauseLower)) return 'laughing';
  if (/\b(happy|smile|smiling|cheerful|joy|joyful|excited|enthusiastic|bright|proud|confident)\b/.test(clauseLower)) return 'happy';
  if (/\b(surpris|wow|shock|amaz|astonish|gasp)\b/.test(clauseLower)) return 'surprised';
  if (/\b(think|thinking|thoughtful|ponder|curious|wonder|analyz)\b/.test(clauseLower)) return 'thinking';
  if (/\b(empathetic|warm|warmly|caring|gentle|kind|aww)\b/.test(clauseLower)) return 'empathetic';
  if (/\b(sad|sorry|apolog|unfortunate|frown)\b/.test(clauseLower)) return 'sad';
  if (/\b(angry|fierce|stern|serious|intense)\b/.test(clauseLower)) return 'angry';
  if (/\b(wink|winking)\b/.test(clauseLower)) return 'wink';
  if (/\b(kiss|smooch|blow kiss)\b/.test(clauseLower)) return 'kiss';
  if (/\b(disgust|ew|yuck|cringe|ugh)\b/.test(clauseLower)) return 'disgusted';
  if (/\b(playful|cheeky|silly|tongue)\b/.test(clauseLower)) return 'playful';
  if (/\b(neutral|calm|reset face|straight face)\b/.test(clauseLower)) return 'neutral';
  return undefined;
}

function detectMovementFromClause(clauseLower: string): ClipBodyMovement | undefined {
  if (/\b(wave|waving|greet|hello|hi there|bye|goodbye)\b/.test(clauseLower)) return 'wave';
  if (/\b(nod|nodding|agree|yes)\b/.test(clauseLower)) return 'nod';
  if (/\b(hands_on_hips|hands?\s+on\s+hips|hips|power\s*pose|confident\s+stance)\b/.test(clauseLower)) return 'hands_on_hips';
  if (/\b(adjust_glasses|glasses|adjust\s+glasses|push\s+glasses|spectacles)\b/.test(clauseLower)) return 'adjust_glasses';
  if (/\b(namaste_bow|bow|bowing|namaste|thank|gratitude)\b/.test(clauseLower)) return 'namaste_bow';
  if (/\b(hand\s+on\s+chin|chin|ponder|thinking\s+pose|think\s+pose)\b/.test(clauseLower)) return 'thinking';
  if (/\b(idle|relax|rest\s+arms|arms\s+down|stand)\b/.test(clauseLower)) return 'idle';
  return undefined;
}

function detectEmojiFromClause(clauseLower: string): { emoji: string; label: string } | null {
  if (/\b(rocket|launch|moon|blast)\b/.test(clauseLower)) return { emoji: '🚀', label: 'Launch' };
  if (/\b(fire|lit|hot|flame)\b/.test(clauseLower)) return { emoji: '🔥', label: 'Fire' };
  if (/\b(sparkle|sparkles|magic|shine)\b/.test(clauseLower)) return { emoji: '✨', label: 'Sparkles' };
  if (/\b(heart|love)\b/.test(clauseLower)) return { emoji: '❤️', label: 'Heart' };
  if (/\b(clap|applause|bravo)\b/.test(clauseLower)) return { emoji: '👏', label: 'Clap' };
  if (/\b(100|hundred|perfect)\b/.test(clauseLower)) return { emoji: '💯', label: '100' };
  if (/\b(party|celebrat|congrat)\b/.test(clauseLower)) return { emoji: '🎉', label: 'Celebrate' };
  if (/\b(idea|lightbulb|tip)\b/.test(clauseLower)) return { emoji: '💡', label: 'Idea' };
  return null;
}

function parseExplicitSecFromText(text: string): { startSec?: number; endSec?: number } {
  const rangeMatch = text.match(/(?:from\s+)?(\d+(?:\.\d+)?)\s*(?:s|sec|secs|seconds?)?\s*(?:to|-|–)\s*(\d+(?:\.\d+)?)\s*(?:s|sec|secs|seconds?)?/i);
  if (rangeMatch) {
    return {
      startSec: parseFloat(rangeMatch[1]),
      endSec: parseFloat(rangeMatch[2]),
    };
  }
  const mmssMatch = text.match(/\b(\d+):(\d{2})\b/);
  if (mmssMatch) {
    return { startSec: parseInt(mmssMatch[1], 10) * 60 + parseInt(mmssMatch[2], 10) };
  }
  const singleMatch = text.match(/(?:at\s+)?(\d+(?:\.\d+)?)\s*(?:s|sec|secs|seconds)\b|\bat\s+(\d+(?:\.\d+)?)s?\b/i);
  if (singleMatch) {
    const val = parseFloat(singleMatch[1] || singleMatch[2]);
    if (Number.isFinite(val)) return { startSec: val };
  }
  return {};
}

export function parseInlineScriptActions(
  rawScript: string,
  explicitDurationSec?: number
): {
  cleanScript: string;
  durationSec: number;
  actions: ClipActionCue[];
  subtitles: ClipSubtitleCue[];
} {
  const src = String(rawScript || '');
  const tagRx = /\[([^\]]+)\](?!\()/g;
  const parsedMarkers: Array<{ tagText: string; charOffset: number }> = [];
  let cleanBuilder = '';
  let lastIndex = 0;
  let m: RegExpExecArray | null;

  while ((m = tagRx.exec(src)) !== null) {
    cleanBuilder += src.slice(lastIndex, m.index);
    const charOffset = cleanBuilder.replace(/\s+/g, ' ').trimStart().length;
    parsedMarkers.push({ tagText: m[1].trim(), charOffset });
    lastIndex = m.index + m[0].length;
  }
  cleanBuilder += src.slice(lastIndex);
  const cleanScript = cleanBuilder.replace(/\s+/g, ' ').replace(/\s+([,.!?;:])/g, '$1').trim();
  const estDur = Math.max(3.0, roundSec(cleanScript.length / 14.5));
  const durationSec = explicitDurationSec && explicitDurationSec > 0 ? roundSec(explicitDurationSec) : estDur;

  const actions: ClipActionCue[] = [];
  for (const marker of parsedMarkers) {
    const lower = marker.tagText.toLowerCase();
    const tokens = lower.split(/[,|\s]+/).filter(Boolean);
    const directMov = CLIP_BODY_MOVEMENTS.find((bm) => tokens.includes(bm.id))?.id;
    const directExp = CLIP_EXPRESSION_OPTIONS.find((ex) => tokens.includes(ex.id))?.id;
    const exp = detectExpressionFromClause(lower) || directExp;
    const mov = directMov || detectMovementFromClause(lower);
    if (!exp && !mov) continue;

    const explicit = parseExplicitSecFromText(lower);
    const ratio = cleanScript.length > 0 ? clamp(marker.charOffset / cleanScript.length, 0, 0.92) : 0;
    const startSec = roundSec(clamp(explicit.startSec ?? ratio * durationSec, 0, Math.max(0, durationSec - 0.35)));
    const endSec = roundSec(clamp(explicit.endSec ?? startSec + 1.8, startSec + 0.35, durationSec));
    const expMeta = CLIP_EXPRESSION_OPTIONS.find((e) => e.id === (exp || 'happy'));
    const movMeta = CLIP_BODY_MOVEMENTS.find((bm) => bm.id === (mov || 'idle'));

    actions.push({
      id: makeClipId('act'),
      startSec,
      endSec,
      expression: exp || 'happy',
      movement: mov || 'idle',
      scriptPart: marker.tagText,
      label:
        [expMeta ? `${expMeta.emoji} ${expMeta.label}` : '', movMeta && mov && mov !== 'idle' ? `${movMeta.emoji} ${movMeta.label}` : '']
          .filter(Boolean)
          .join(' + ') || marker.tagText,
    });
  }

  const subtitles = cleanScript ? buildSubtitleCuesFromSpeech(cleanScript, 0, durationSec) : [];
  return { cleanScript, durationSec, actions: actions.sort((a, b) => a.startSec - b.startSec), subtitles };
}

const MANAGED_TONE_OPENER_REGEXES: RegExp[] = [
  /^Hey,\s*quick thing\s*[—–-]\s*/i,
  /^Okay stop everything\s*[—–-]\s*/i,
  /^Okay wait\s*[—–-]\s*/i,
  /^Good to connect\s*[—–-]\s*/i,
  /^Executive update:\s*/i,
  /^Hey friend\s*[—–,-]\s*(?:so grateful to share this:\s*)?/i,
  /^Real quick\s*[—–-]\s*/i,
  /^Okay,\s*fun one for you\s*[—–-]\s*/i,
  /^I know how much this matters\s*[—–-]\s*/i,
  /^A moment worth sharing\s*[—–-]\s*/i,
];

function stripManagedToneOpeners(textWithoutLeadTags: string): string {
  let out = textWithoutLeadTags.trim();
  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    for (const rx of MANAGED_TONE_OPENER_REGEXES) {
      if (rx.test(out)) {
        out = out.replace(rx, '').trim();
        changed = true;
      }
    }
    if (!changed) break;
  }
  if (out.length > 0) {
    out = out.charAt(0).toUpperCase() + out.slice(1);
  }
  return out;
}

export function detectToneFromPrompt(prompt: string): ClipScriptToneId | null {
  const clean = String(prompt || '').trim();
  if (!clean) return null;
  if (/\b(executive|boardroom|cfo|ceo|investor|stakeholder|briefing|strategic)\b/i.test(clean)) return 'executive';
  if (/\b(professional|formal|corporate|enterprise|press|client|proposal|polished)\b/i.test(clean)) return 'professional';
  if (/\b(luxury|editorial|vip|bespoke|prestige|refined|atelier|exclusive)\b/i.test(clean)) return 'luxury';
  if (/\b(hype|viral|excited|energy|explosive|drop|crazy|hype up|scream)\b/i.test(clean)) return 'hype';
  if (/\b(empathetic|care|support|comfort|reassur|sorry|understanding)\b/i.test(clean)) return 'empathetic';
  if (/\b(playful|funny|witty|joke|quirky|cheeky|silly|fun)\b/i.test(clean)) return 'playful';
  if (/\b(warm|heartfelt|gratitude|thank|birthday|baby|graduation|family|holiday|sweet)\b/i.test(clean)) return 'warm';
  if (/\b(direct|concise|short|fast|tldr|bottom line|blunt|no fluff|roi)\b/i.test(clean)) return 'direct';
  return null;
}

function applyToneOpener(text: string, opener: string, alreadyOpenedRegex: RegExp, lowercaseFollow: boolean): string {
  const firstTagMatch = text.match(/^(?:__TAG_\d+__\s*)*/);
  const prefixLen = firstTagMatch ? firstTagMatch[0].length : 0;
  const lead = text.slice(0, prefixLen);
  const body = text.slice(prefixLen).trim();
  if (!body || alreadyOpenedRegex.test(body)) return text;
  const adjustedBody =
    lowercaseFollow && !(body.startsWith('I ') || body.startsWith("I'"))
      ? body.charAt(0).toLowerCase() + body.slice(1)
      : body.charAt(0).toUpperCase() + body.slice(1);
  return `${lead}${opener}${adjustedBody}`;
}

export function applyScriptTone(
  rawScript: string,
  toneId: ClipScriptToneId = 'casual'
): string {
  const input = String(rawScript || '').trim();
  if (!input) return '';
  if (toneId === 'original') return input;

  const tone = normalizeClipScriptTone(toneId);
  const tags: string[] = [];
  let tokenized = input.replace(/\[([^\]]+)\](?!\()/g, (full) => {
    const idx = tags.length;
    tags.push(full);
    return `__TAG_${idx}__`;
  });

  const leadMatch = tokenized.match(/^(?:__TAG_\d+__\s*)*/);
  const leadTags = leadMatch ? leadMatch[0] : '';
  let text = stripManagedToneOpeners(tokenized.slice(leadTags.length));

  const matchCase = (matched: string, replacement: string) =>
    matched[0] && matched[0] === matched[0].toUpperCase()
      ? replacement.charAt(0).toUpperCase() + replacement.slice(1)
      : replacement;

  const casualContractions: Array<[RegExp, string]> = [
    [/\bhello everyone\b/gi, 'hey everyone'],
    [/\bgreetings\b/gi, 'hey'],
    [/\bplease note that\b/gi, 'just so you know,'],
    [/\bin order to\b/gi, 'to'],
    [/\bi am\b/gi, "I'm"],
    [/\bwe are\b/gi, "we're"],
    [/\byou are\b/gi, "you're"],
    [/\bthey are\b/gi, "they're"],
    [/\bit is\b/gi, "it's"],
    [/\bthat is\b/gi, "that's"],
    [/\bdo not\b/gi, "don't"],
    [/\bdoes not\b/gi, "doesn't"],
    [/\bcannot\b/gi, "can't"],
    [/\bcan not\b/gi, "can't"],
    [/\bcould not\b/gi, "couldn't"],
    [/\bwould not\b/gi, "wouldn't"],
    [/\bwill not\b/gi, "won't"],
    [/\blet us\b/gi, "let's"],
    [/\bgoing to\b/gi, 'gonna'],
    [/\bwant to\b/gi, 'wanna'],
    [/\butilize\b/gi, 'use'],
    [/\bassist\b/gi, 'help'],
    [/\bfurthermore\b/gi, 'plus'],
    [/\bhowever\b/gi, 'though'],
    [/\btherefore\b/gi, 'so'],
  ];

  const formalExpansions: Array<[RegExp, string]> = [
    [/\byo,?\s+/gi, 'Hello — '],
    [/\by'all\b/gi, 'everyone'],
    [/\bhey everyone\b/gi, 'hello everyone'],
    [/\bhey friend\b/gi, 'hello'],
    [/\bgonna\b/gi, 'going to'],
    [/\bwanna\b/gi, 'want to'],
    [/\bgotta\b/gi, 'must'],
    [/\bkinda\b/gi, 'somewhat'],
    [/\bi'm\b/gi, 'I am'],
    [/\bwe're\b/gi, 'we are'],
    [/\byou're\b/gi, 'you are'],
    [/\bthey're\b/gi, 'they are'],
    [/\byou've\b/gi, 'you have'],
    [/\bwe've\b/gi, 'we have'],
    [/\bit's\b/gi, 'it is'],
    [/\bthat's\b/gi, 'that is'],
    [/\bdon't\b/gi, 'do not'],
    [/\bdoesn't\b/gi, 'does not'],
    [/\bcan't\b/gi, 'cannot'],
    [/\bcouldn't\b/gi, 'could not'],
    [/\bwouldn't\b/gi, 'would not'],
    [/\bwon't\b/gi, 'will not'],
    [/\blet's\b/gi, 'let us'],
    [/\bjust wanted to hop on here real fast and\b/gi, 'I would like to briefly'],
    [/\bjust wanted to\b/gi, 'I would like to'],
    [/\bhit me up\b/gi, 'reach out directly'],
    [/\bsuper\b/gi, 'exceptionally'],
    [/\bliterally\b\s*/gi, ''],
  ];

  const applyRuleList = (src: string, list: Array<[RegExp, string]>) => {
    let res = src;
    for (const [rx, rep] of list) {
      res = res.replace(rx, (m) => matchCase(m, rep));
    }
    return res.replace(/\s+/g, ' ').trim();
  };

  if (tone === 'professional') {
    text = applyRuleList(text, formalExpansions);
    text = text.replace(/\s*!+/g, '.');
    text = applyToneOpener(text, 'Good to connect — ', /^(hello|hi|dear|good\s|welcome|thank)/i, false);
  } else if (tone === 'executive') {
    text = applyRuleList(text, formalExpansions);
    text = text
      .replace(/\b(honestly\??|basically,?|seriously,?|real quick\s*[—–-]?)\s*/gi, '')
      .replace(/\s*!+/g, '.')
      .replace(/\s+/g, ' ')
      .trim();
    text = applyToneOpener(text, 'Executive update: ', /^(executive update|quarterly|board|briefing)/i, false);
  } else if (tone === 'luxury') {
    text = applyRuleList(text, formalExpansions);
    text = text
      .replace(/\bawesome\b/gi, 'remarkable')
      .replace(/\bcool\b/gi, 'refined')
      .replace(/\bdropped\b/gi, 'unveiled')
      .replace(/\bamazing\b/gi, 'extraordinary')
      .replace(/\s*!+/g, '.')
      .replace(/\s+/g, ' ')
      .trim();
    text = applyToneOpener(text, 'A moment worth sharing — ', /^(a moment|welcome|curated)/i, true);
  } else if (tone === 'direct') {
    text = applyRuleList(text, casualContractions);
    text = text
      .replace(/\b(just wanted to hop on here real fast and|just wanted to|honestly\??|basically,?|kind of|sort of|literally)\s*/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (text.length > 0) text = text.charAt(0).toUpperCase() + text.slice(1);
    text = applyToneOpener(text, 'Real quick — ', /^(real quick|bottom line)/i, true);
  } else if (tone === 'hype') {
    text = applyRuleList(text, casualContractions);
    text = text
      .replace(/\bnew\b/gi, (m) => matchCase(m, 'game-changing'))
      .replace(/\bgood\b/gi, (m) => matchCase(m, 'massive'))
      .replace(/\bnice\b/gi, (m) => matchCase(m, 'incredible'))
      .replace(/\.(\s|$)/g, '!$1');
    text = applyToneOpener(text, 'Okay stop everything — ', /^(okay stop everything|okay wait|yo,|massive|wait)/i, true);
  } else if (tone === 'playful') {
    text = applyRuleList(text, casualContractions);
    text = applyToneOpener(text, 'Okay, fun one for you — ', /^(okay, fun|haha|pssst|hey)/i, true);
  } else if (tone === 'empathetic') {
    text = applyRuleList(text, casualContractions);
    text = text
      .replace(/\s*!+/g, '.')
      .replace(/\s+/g, ' ')
      .trim();
    text = applyToneOpener(text, 'I know how much this matters — ', /^(i know|i understand|thank you|we care)/i, true);
  } else if (tone === 'warm') {
    text = applyRuleList(text, casualContractions);
    text = applyToneOpener(text, 'Hey friend — so grateful to share this: ', /^(hey friend|hey\b|hi\b|happy\b|congrats)/i, false);
  } else {
    // casual
    text = applyRuleList(text, casualContractions);
    text = applyToneOpener(text, 'Hey, quick thing — ', /^(hey|yo|hi|okay|ok|real quick|honestly|so|alright|look|listen|wait)\b/i, true);
  }

  return `${leadTags}${text}`
    .replace(/__TAG_(\d+)__/g, (_, i) => tags[Number(i)] || '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function applyToneToEmailSubject(subject: string, toneId: ClipScriptToneId = 'original'): string {
  const clean = String(subject || '').trim();
  if (!clean || toneId === 'original') return clean;
  const tone = normalizeClipScriptTone(toneId);
  if (tone === 'executive') return `[Briefing] ${clean.replace(/^\[[^\]]+\]\s*/, '')}`;
  if (tone === 'professional') return clean.replace(/!/g, '').replace(/\bHey\b/g, 'Hello');
  if (tone === 'hype') return clean.endsWith('!') ? clean : `${clean}!`;
  if (tone === 'direct') return `Quick note: ${clean.replace(/^Quick note:\s*/i, '')}`;
  if (tone === 'luxury') return clean.replace(/!/g, '').replace(/\s*[🔥🚀🎉]+/g, '').trim();
  return clean;
}

export function conversationalizeScript(
  rawScript: string,
  vibe: ClipScriptVibe = 'casual'
): string {
  return applyScriptTone(rawScript, normalizeClipScriptTone(vibe));
}

function buildFreshScriptSeedFromPrompt(cleanPrompt: string): string {
  const quoted = cleanPrompt.match(/["']([^"']{8,})["']/);
  if (quoted) {
    return quoted[1].trim();
  }
  if (/\b(birthday|born|new baby|baby|graduation|graduate|wedding|anniversary)\b/i.test(cleanPrompt)) {
    return "Congratulations on reaching such a memorable milestone! Wishing you every happiness, health, and success as this exciting new chapter unfolds.";
  }
  if (/\b(holiday|christmas|new year|thanksgiving|season|festive)\b/i.test(cleanPrompt)) {
    return "Wishing you and everyone around you a joyful season ahead! Thank you sincerely for being part of our journey this year.";
  }
  if (/\b(thank|appreciat|award|recognition|promot)\b/i.test(cleanPrompt)) {
    return "Thank you for raising the bar and making such an extraordinary impact. We could not be prouder to celebrate this achievement with you!";
  }
  if (/icebreaker|venue|hangout|party|meetup|spot/i.test(cleanPrompt)) {
    return "Anyone around the spot tonight? Just jumping on for a moment — drop a reply and let's connect in person!";
  }
  if (/sales|pitch|outreach|demo|proposal|client|deal|roi/i.test(cleanPrompt)) {
    return "We put together a concise walkthrough showing how teams cut manual busywork in half while lifting conversions. Let us know when you would like to review the numbers.";
  }
  if (/launch|product|ship|release|announce|feature/i.test(cleanPrompt)) {
    return "We just unveiled our new interactive experience, built to take you from idea to finished result in seconds. Take a look and tell us what you think!";
  }
  const compactTopic = cleanPrompt
    .replace(/^(create|make|write|draft|generate|build|record)\s+(a|an|the)?\s*(video|script|clip|message)?\s*(about|for|on|to)?\s*/i, '')
    .replace(/\.$/, '')
    .trim();
  if (compactTopic.length >= 6 && compactTopic.length <= 120) {
    return `Here is a focused update on ${compactTopic} — take a quick look at what matters most right now and let us know your thoughts.`;
  }
  return "Just wanted to share a quick update on what we have been building and where things are heading next. Let us know what you think!";
}

export function compileDirectorPromptToStoryboard(
  prompt: string,
  baseScript = '',
  currentProject?: Partial<AvatarClipProject>,
  tone?: ClipScriptToneId,
  opts?: { forceGenerateScript?: boolean }
): {
  project: AvatarClipProject;
  cleanScript: string;
  actionCount: number;
  summary: string;
} {
  const cleanPrompt = String(prompt || '').trim();
  const explicitTone = tone ? normalizeClipScriptTone(tone) : undefined;
  const effectiveTone: ClipScriptToneId =
    explicitTone || (cleanPrompt ? detectToneFromPrompt(cleanPrompt) : undefined) || currentProject?.scriptTone || 'casual';
  const toneDef = getScriptToneById(effectiveTone);

  let workingScript = opts?.forceGenerateScript ? '' : String(baseScript || '').trim();
  let generatedFromPrompt = false;

  if (!workingScript && cleanPrompt) {
    generatedFromPrompt = true;
    workingScript = buildFreshScriptSeedFromPrompt(cleanPrompt);
  }

  const resolvedBaseScript = generatedFromPrompt
    ? workingScript.trim()
    : String(currentProject?.baseScript || workingScript).trim();

  if (explicitTone || generatedFromPrompt) {
    workingScript = applyScriptTone(workingScript, effectiveTone);
  }

  const inline = parseInlineScriptActions(workingScript, currentProject?.durationSec);
  const cleanScript = inline.cleanScript || workingScript;
  const maxExplicitSec = cleanPrompt
    .split(/\n|;/)
    .reduce((acc, part) => {
      const t = parseExplicitSecFromText(part);
      return Math.max(acc, t.endSec ?? t.startSec ?? 0);
    }, 0);
  const durationSec = Math.max(inline.durationSec, maxExplicitSec > 0 ? roundSec(maxExplicitSec + 1.4) : 0);

  const clauses = cleanPrompt
    .split(/\s*(?:\n|;|\.|,(?=\s*(?:then|at|on|when|during|finally|start|halfway|middle|end|near|early|smile|happy|laugh|surpris|think|wink|kiss|wave|nod|bow|hips|glasses|angry|sad|playful))|\bthen\b|\band then\b)\s*/i)
    .map((c) => c.trim())
    .filter(Boolean);

  const draftActions: Array<Omit<ClipActionCue, 'id'> & { hadTiming: boolean; emojiHint: { emoji: string; label: string } | null }> = [];

  for (const clause of clauses) {
    const lower = clause.toLowerCase();
    const exp = detectExpressionFromClause(lower);
    const mov = detectMovementFromClause(lower);
    const emojiHint = detectEmojiFromClause(lower);
    if (!exp && !mov && !emojiHint) continue;

    const explicit = parseExplicitSecFromText(lower);
    let startSec: number | undefined = explicit.startSec;
    let endSec: number | undefined = explicit.endSec;
    let scriptPart: string | undefined;
    let hadTiming = startSec !== undefined;

    const phraseMatch = clause.match(/(?:when saying|saying|on|during)\s+["']([^"']+)["']/i);
    if (phraseMatch && startSec === undefined && cleanScript) {
      const targetPhrase = phraseMatch[1].trim().toLowerCase();
      scriptPart = phraseMatch[1].trim();
      const idx = cleanScript.toLowerCase().indexOf(targetPhrase);
      if (idx >= 0) {
        startSec = roundSec((idx / Math.max(1, cleanScript.length)) * durationSec);
        hadTiming = true;
      }
    }

    if (startSec === undefined) {
      if (/\b(start|opening|beginning|intro|first)\b/.test(lower)) {
        startSec = 0;
        hadTiming = true;
      } else if (/\b(early)\b/.test(lower)) {
        startSec = roundSec(durationSec * 0.22);
        hadTiming = true;
      } else if (/\b(halfway|middle|midway)\b/.test(lower)) {
        startSec = roundSec(durationSec * 0.48);
        hadTiming = true;
      } else if (/\b(near the end|before ending|almost done)\b/.test(lower)) {
        startSec = roundSec(durationSec * 0.74);
        hadTiming = true;
      } else if (/\b(end|closing|outro|finally|last)\b/.test(lower)) {
        startSec = roundSec(Math.max(0, durationSec - 1.9));
        hadTiming = true;
      }
    }

    draftActions.push({
      startSec: startSec ?? 0,
      endSec: endSec ?? 0,
      expression: exp || toneDef.defaultExpression || 'happy',
      movement: mov || (generatedFromPrompt ? toneDef.defaultMovement : 'idle'),
      scriptPart,
      hadTiming,
      emojiHint,
    });
  }

  if (draftActions.length === 0 && generatedFromPrompt) {
    draftActions.push({
      startSec: 0,
      endSec: roundSec(Math.min(durationSec, 2.4)),
      expression: toneDef.defaultExpression,
      movement: toneDef.defaultMovement,
      hadTiming: true,
      emojiHint: null,
    });
  }

  let untimedIdx = 0;
  const untimedTotal = draftActions.filter((d) => !d.hadTiming).length;
  const compiledActions: ClipActionCue[] = [...inline.actions];
  let compiledEmojis = [...(currentProject?.emojis || [])];

  for (const item of draftActions) {
    let start = item.startSec;
    if (!item.hadTiming) {
      const denom = Math.max(1, untimedTotal);
      start = roundSec((untimedIdx / denom) * Math.max(0.5, durationSec - 1.5));
      untimedIdx += 1;
    }
    start = roundSec(clamp(start, 0, Math.max(0, durationSec - 0.35)));
    const end = roundSec(clamp(item.endSec > start ? item.endSec : start + 1.85, start + 0.35, durationSec));
    const expMeta = CLIP_EXPRESSION_OPTIONS.find((e) => e.id === item.expression);
    const movMeta = CLIP_BODY_MOVEMENTS.find((bm) => bm.id === item.movement);

    compiledActions.push({
      id: makeClipId('act'),
      startSec: start,
      endSec: end,
      expression: item.expression,
      movement: item.movement,
      ...(item.scriptPart ? { scriptPart: item.scriptPart } : {}),
      label:
        [
          expMeta ? `${expMeta.emoji} ${expMeta.label}` : '',
          movMeta && item.movement && item.movement !== 'idle' ? `${movMeta.emoji} ${movMeta.label}` : '',
        ]
          .filter(Boolean)
          .join(' + ') || 'Pose',
    });

    if (item.emojiHint) {
      const paletteHit = CLIP_EMOJI_PALETTE.find((p) => p.emoji === item.emojiHint!.emoji);
      compiledEmojis.push({
        id: makeClipId('emoji'),
        emoji: item.emojiHint.emoji,
        label: item.emojiHint.label,
        expressionId: item.expression,
        startSec: start,
        endSec: end,
        xPct: STAGGER_ANCHORS[compiledEmojis.length % STAGGER_ANCHORS.length].xPct,
        yPct: STAGGER_ANCHORS[compiledEmojis.length % STAGGER_ANCHORS.length].yPct,
        scale: 1.0,
        animation: paletteHit?.defaultAnimation || 'pop',
        source: 'timeline',
      });
    }
  }

  const subtitles = cleanScript ? buildSubtitleCuesFromSpeech(cleanScript, 0, durationSec) : currentProject?.subtitles || [];
  const nextProject = createClipProject({
    ...currentProject,
    durationSec,
    trimStartSec: 0,
    trimEndSec: durationSec,
    script: cleanScript,
    ...(resolvedBaseScript ? { baseScript: resolvedBaseScript } : {}),
    scriptTone: effectiveTone,
    directorPrompt: cleanPrompt,
    subtitles,
    emojis: compiledEmojis.sort((a, b) => a.startSec - b.startSec),
    actions: compiledActions.sort((a, b) => a.startSec - b.startSec),
    audioSegments: cleanScript
      ? [
          {
            id: makeClipId('aud'),
            label: `${currentProject?.avatarName || 'Maya'} Script`,
            startSec: 0,
            endSec: durationSec,
            text: cleanScript,
          },
        ]
      : currentProject?.audioSegments || [],
  });

  const actionCount = nextProject.actions.length;
  return {
    project: nextProject,
    cleanScript,
    actionCount,
    summary:
      actionCount > 0
        ? `Choreographed ${actionCount} timed avatar action${actionCount === 1 ? '' : 's'} + ${nextProject.subtitles.length} subtitle cues across ${durationSec.toFixed(1)}s.`
        : `Prepared ${nextProject.subtitles.length} subtitle cues across ${durationSec.toFixed(1)}s.`,
  };
}

export interface ActiveSubtitleState {
  cue: ClipSubtitleCue;
  words: string[];
  activeWordIdx: number;
}

export function getActiveSubtitleAtTime(
  subtitles: ClipSubtitleCue[],
  tSec: number
): ActiveSubtitleState | null {
  if (!Array.isArray(subtitles) || !subtitles.length) return null;
  const cue = subtitles.find((c) => tSec >= c.startSec && tSec <= c.endSec);
  if (!cue || !cue.text.trim()) return null;
  const words = cue.text.trim().split(/\s+/);
  const span = Math.max(0.05, cue.endSec - cue.startSec);
  const progress = clamp((tSec - cue.startSec) / span, 0, 0.9999);
  const activeWordIdx = Math.min(words.length - 1, Math.floor(progress * words.length));
  return { cue, words, activeWordIdx };
}

export interface ActiveEmojiRenderState {
  event: ClipEmojiEvent;
  progress: number;
  opacity: number;
  offsetY: number;
  scale: number;
}

export function getActiveEmojisAtTime(
  emojis: ClipEmojiEvent[],
  tSec: number
): ActiveEmojiRenderState[] {
  if (!Array.isArray(emojis) || !emojis.length) return [];
  const active: ActiveEmojiRenderState[] = [];

  for (const event of emojis) {
    if (tSec < event.startSec || tSec > event.endSec) continue;
    const span = Math.max(0.15, event.endSec - event.startSec);
    const p = clamp((tSec - event.startSec) / span, 0, 1);

    // Smooth fade-in (first 15%) and fade-out (last 20%)
    const fadeIn = p < 0.15 ? p / 0.15 : 1;
    const fadeOut = p > 0.8 ? (1 - p) / 0.2 : 1;
    const opacity = clamp(Math.min(fadeIn, fadeOut), 0, 1);

    let offsetY = 0;
    let animScale = 1;
    if (event.animation === 'pop') {
      animScale = p < 0.2 ? 0.55 + (p / 0.2) * 0.65 : p < 0.35 ? 1.2 - ((p - 0.2) / 0.15) * 0.2 : 1.0;
      offsetY = -p * 12;
    } else if (event.animation === 'float') {
      offsetY = -p * 42;
      animScale = 0.95 + Math.sin(p * Math.PI) * 0.18;
    } else if (event.animation === 'bounce') {
      offsetY = -Math.abs(Math.sin(p * Math.PI * 3)) * 22;
      animScale = 1 + Math.abs(Math.sin(p * Math.PI * 3)) * 0.15;
    } else {
      // pulse
      animScale = 0.92 + Math.sin(p * Math.PI * 4) * 0.16;
    }

    active.push({
      event,
      progress: p,
      opacity,
      offsetY,
      scale: event.scale * animScale,
    });
  }

  return active;
}

function formatSrtTimestamp(sec: number): string {
  const safe = Math.max(0, sec);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.round((safe - Math.floor(safe)) * 1000);
  const pad = (n: number, len = 2) => String(n).padStart(len, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)},${pad(ms, 3)}`;
}

export function exportSubtitlesToSrt(subtitles: ClipSubtitleCue[]): string {
  if (!Array.isArray(subtitles) || !subtitles.length) return '';
  return subtitles
    .map(
      (cue, idx) =>
        `${idx + 1}\n${formatSrtTimestamp(cue.startSec)} --> ${formatSrtTimestamp(cue.endSec)}\n${cue.text.trim()}`
    )
    .join('\n\n');
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(b64Url: string): Uint8Array {
  const padded = b64Url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64Url.length + 3) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function encodeShareableClipPayload(project: AvatarClipProject): string {
  const compact = createClipProject(project);
  const json = JSON.stringify(compact);
  if (typeof TextEncoder !== 'undefined') {
    return bytesToBase64Url(new TextEncoder().encode(json));
  }
  const utf8Binary = unescape(encodeURIComponent(json));
  return btoa(utf8Binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeShareableClipPayload(encoded: string): AvatarClipProject | null {
  if (!encoded || typeof encoded !== 'string') return null;
  try {
    const clean = encoded.trim();
    if (!clean) return null;
    const bytes = base64UrlToBytes(clean);
    const json =
      typeof TextDecoder !== 'undefined'
        ? new TextDecoder().decode(bytes)
        : decodeURIComponent(escape(String.fromCharCode(...Array.from(bytes))));
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object') return null;
    return createClipProject(parsed);
  } catch {
    return null;
  }
}

export function buildShareableClipUrl(project: AvatarClipProject, explicitOrigin?: string): string {
  const origin =
    explicitOrigin && /^https?:\/\//i.test(explicitOrigin)
      ? explicitOrigin.replace(/\/+$/, '')
      : typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin.replace(/\/+$/, '')
      : 'https://sentaient.com';
  return `${origin}/clip?c=${encodeShareableClipPayload(project)}`;
}

export function buildDirectUserShareUrl(
  project: AvatarClipProject,
  recipientName?: string,
  explicitOrigin?: string
): string {
  const cleanRecipient = String(recipientName || project.recipientName || '').trim();
  const normalized = cleanRecipient ? { ...project, recipientName: cleanRecipient } : project;
  const baseUrl = buildShareableClipUrl(normalized, explicitOrigin);
  return cleanRecipient ? `${baseUrl}&to=${encodeURIComponent(cleanRecipient)}` : baseUrl;
}

export function buildPlatformCaption(
  project: AvatarClipProject,
  platformId: string,
  shareUrl?: string
): string {
  const resolvedUrl = shareUrl || buildShareableClipUrl(project);
  const spokenSummary =
    project.script?.trim() ||
    project.subtitles?.map((s) => s.text).filter(Boolean).join(' ').trim() ||
    project.title;
  const snippet = spokenSummary.length > 160 ? `${spokenSummary.slice(0, 157)}...` : spokenSummary;
  const recipientLine = project.recipientName ? `@${project.recipientName.replace(/^@/, '')} ` : '';

  if (platformId === 'icebreaker') {
    return `${recipientLine}${snippet}\n\nWatch my 3D Avatar Clip on sentAIent × Icebreaker: ${resolvedUrl} #Icebreaker #sentAIent #AvatarClip`;
  }
  return `${recipientLine}${project.title}: "${snippet}"\n\nInteractive 3D Clip: ${resolvedUrl} #sentAIent #3DAvatar #AI`;
}

export function buildSocialPlatformExportUrl(
  platformId: string,
  project: AvatarClipProject,
  shareUrl?: string,
  explicitOrigin?: string
): string {
  const origin =
    explicitOrigin && /^https?:\/\//i.test(explicitOrigin)
      ? explicitOrigin.replace(/\/+$/, '')
      : typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin.replace(/\/+$/, '')
      : 'https://sentaient.com';
  const resolvedUrl = shareUrl || buildShareableClipUrl(project, origin);
  const caption = buildPlatformCaption(project, platformId, resolvedUrl);

  switch (platformId) {
    case 'icebreaker':
      return `${origin}/icebreaker/create-post?clip=${encodeShareableClipPayload(project)}&title=${encodeURIComponent(
        project.title
      )}&clipUrl=${encodeURIComponent(resolvedUrl)}`;
    case 'x':
      return `https://twitter.com/intent/tweet?text=${encodeURIComponent(caption)}`;
    case 'linkedin':
      return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(resolvedUrl)}`;
    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(resolvedUrl)}&quote=${encodeURIComponent(
        caption
      )}`;
    case 'whatsapp':
      return `https://wa.me/?text=${encodeURIComponent(caption)}`;
    case 'telegram':
      return `https://t.me/share/url?url=${encodeURIComponent(resolvedUrl)}&text=${encodeURIComponent(caption)}`;
    case 'reddit':
      return `https://www.reddit.com/submit?url=${encodeURIComponent(resolvedUrl)}&title=${encodeURIComponent(
        project.title
      )}`;
    case 'tiktok':
      return 'https://www.tiktok.com/creator-center/upload';
    case 'instagram':
      return 'https://www.instagram.com/';
    case 'youtube':
      return 'https://studio.youtube.com/';
    case 'email':
    default:
      return `mailto:?subject=${encodeURIComponent(project.title)}&body=${encodeURIComponent(caption)}`;
  }
}

export async function exportClipToSocialPlatform(opts: {
  platformId: string;
  project: AvatarClipProject;
  videoBlob?: Blob | null;
  shareUrl?: string;
  caption?: string;
  explicitOrigin?: string;
  openWindow?: boolean;
}): Promise<{
  platformId: string;
  url: string;
  caption: string;
  copied: boolean;
  downloadedVideo: boolean;
  handedOffToIcebreaker: boolean;
}> {
  const updatedProject = createClipProject({
    ...opts.project,
    sharedPlatforms: [...(opts.project.sharedPlatforms || []), opts.platformId],
  });
  saveClipToInbox(updatedProject);

  const shareUrl = opts.shareUrl || buildShareableClipUrl(updatedProject, opts.explicitOrigin);
  const caption = opts.caption || buildPlatformCaption(updatedProject, opts.platformId, shareUrl);
  const url = buildSocialPlatformExportUrl(opts.platformId, updatedProject, shareUrl, opts.explicitOrigin);

  let handedOffToIcebreaker = false;
  if (opts.platformId === 'icebreaker' && typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(
        ICEBREAKER_PENDING_CLIP_STORAGE_KEY,
        JSON.stringify({
          project: updatedProject,
          shareUrl,
          caption,
          createdAt: new Date().toISOString(),
        })
      );
      handedOffToIcebreaker = true;
    } catch {
      // ignore quota errors
    }
  }

  let copied = false;
  const nav = typeof navigator !== 'undefined' ? (navigator as any) : null;
  if (nav?.clipboard && typeof nav.clipboard.writeText === 'function') {
    try {
      await nav.clipboard.writeText(caption);
      copied = true;
    } catch {
      // ignore
    }
  }

  let downloadedVideo = false;
  const isVideoFirst = ['tiktok', 'instagram', 'youtube', 'icebreaker'].includes(opts.platformId);
  if (isVideoFirst && opts.videoBlob) {
    if (nav && typeof nav.share === 'function' && typeof File !== 'undefined') {
      try {
        const file = new File(
          [opts.videoBlob],
          `${updatedProject.title.replace(/\s+/g, '_') || 'avatar_clip'}.webm`,
          { type: opts.videoBlob.type || 'video/webm' }
        );
        if (!nav.canShare || nav.canShare({ files: [file] })) {
          await nav.share({ files: [file], title: updatedProject.title, text: caption });
          downloadedVideo = true;
        }
      } catch {
        // fallback to download
      }
    }
    if (!downloadedVideo && typeof document !== 'undefined') {
      try {
        const slug = updatedProject.title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
        triggerBlobDownload(opts.videoBlob, `${slug || 'avatar_clip'}_${opts.platformId}.webm`);
        downloadedVideo = true;
      } catch {
        // ignore download error
      }
    }
  }

  if (opts.openWindow !== false && typeof window !== 'undefined' && typeof window.open === 'function') {
    try {
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch {
      // ignore popup blocker
    }
  }

  return {
    platformId: opts.platformId,
    url,
    caption,
    copied,
    downloadedVideo,
    handedOffToIcebreaker,
  };
}

export function loadSavedClips(): AvatarClipProject[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(CLIP_INBOX_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((p) => createClipProject(p));
  } catch {
    return [];
  }
}

export function saveClipToInbox(project: AvatarClipProject): AvatarClipProject[] {
  const normalized = createClipProject(project);
  const current = loadSavedClips().filter((c) => c.id !== normalized.id);
  const next = [normalized, ...current].slice(0, 20);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(CLIP_INBOX_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}

export function deleteSavedClip(id: string): AvatarClipProject[] {
  const next = loadSavedClips().filter((c) => c.id !== id);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(CLIP_INBOX_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export async function shareClipWithPeers(opts: {
  project: AvatarClipProject;
  videoBlob?: Blob | null;
  shareUrl?: string;
}): Promise<{ method: 'native-file' | 'native-link' | 'clipboard' | 'fallback'; shareUrl: string }> {
  const shareUrl = opts.shareUrl || buildShareableClipUrl(opts.project);
  const nav = typeof navigator !== 'undefined' ? (navigator as any) : null;

  if (nav && typeof nav.share === 'function') {
    if (opts.videoBlob && typeof File !== 'undefined') {
      try {
        const file = new File([opts.videoBlob], `${opts.project.title.replace(/\s+/g, '_')}.webm`, {
          type: opts.videoBlob.type || 'video/webm',
        });
        if (!nav.canShare || nav.canShare({ files: [file] })) {
          await nav.share({
            files: [file],
            title: opts.project.title,
            text: `Talking avatar clip from ${opts.project.senderName}`,
          });
          return { method: 'native-file', shareUrl };
        }
      } catch {
        // Fall through to link share
      }
    }
    try {
      await nav.share({
        title: opts.project.title,
        text: `Watch & listen to this 3D avatar clip from ${opts.project.senderName}`,
        url: shareUrl,
      });
      return { method: 'native-link', shareUrl };
    } catch {
      // Fall through to clipboard
    }
  }

  if (nav?.clipboard && typeof nav.clipboard.writeText === 'function') {
    try {
      await nav.clipboard.writeText(shareUrl);
      return { method: 'clipboard', shareUrl };
    } catch {
      // ignore
    }
  }

  return { method: 'fallback', shareUrl };
}

export function getClipCanvasDimensions(aspectRatio: ClipAspectRatio): { width: number; height: number } {
  if (aspectRatio === '9:16') return { width: 720, height: 1280 };
  if (aspectRatio === '1:1') return { width: 720, height: 720 };
  return { width: 1280, height: 720 };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function getActiveVisualInsertAtTime(
  visualInserts: ClipVisualInsert[] | undefined,
  tSec: number
): { insert: ClipVisualInsert; progress01: number } | null {
  if (!Array.isArray(visualInserts) || visualInserts.length === 0) return null;
  for (const ins of visualInserts) {
    if (!ins || ins.enabled === false) continue;
    if (tSec >= (ins.startSec ?? 0) && tSec <= (ins.endSec ?? 999)) {
      const span = Math.max(0.25, (ins.endSec ?? 1) - (ins.startSec ?? 0));
      const progress01 = clamp((tSec - (ins.startSec ?? 0)) / Math.min(1.4, span * 0.45), 0, 1);
      return { insert: ins, progress01 };
    }
  }
  return null;
}

function drawAvatarMediaInRect(
  ctx: CanvasRenderingContext2D,
  sourceEl: HTMLCanvasElement | HTMLVideoElement | null,
  project: AvatarClipProject,
  tSec: number,
  rect: { x: number; y: number; w: number; h: number; radius?: number },
  aesthetic: any
) {
  const { x, y, w, h } = rect;
  const sw = sourceEl ? (sourceEl as HTMLVideoElement).videoWidth || (sourceEl as HTMLCanvasElement).width || 0 : 0;
  const sh = sourceEl ? (sourceEl as HTMLVideoElement).videoHeight || (sourceEl as HTMLCanvasElement).height || 0 : 0;

  if (sourceEl && sw > 0 && sh > 0) {
    const scale = Math.max(w / sw, h / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    const dx = x + (w - dw) / 2;
    const dy = y + (h - dh) / 2;
    ctx.save();
    drawRoundedRectPath(ctx, x, y, w, h, rect.radius || 0);
    ctx.clip();
    try {
      ctx.drawImage(sourceEl as any, dx, dy, dw, dh);
    } catch {
      // Ignore transient unready frame
    }
    ctx.restore();
    return;
  }

  const accent = aesthetic?.accent || '#22d3ee';
  const secondary = aesthetic?.secondaryAccent || '#818cf8';
  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, rect.radius || 18);
  ctx.clip();

  const cardBg = ctx.createLinearGradient(x, y, x + w, y + h);
  cardBg.addColorStop(0, aesthetic?.isLight ? 'rgba(15,23,42,0.06)' : 'rgba(15,23,42,0.58)');
  cardBg.addColorStop(1, aesthetic?.isLight ? 'rgba(15,23,42,0.12)' : 'rgba(30,27,75,0.62)');
  ctx.fillStyle = cardBg;
  ctx.fillRect(x, y, w, h);

  const cx = x + w / 2;
  const cy = y + h * 0.44;
  const orbR = Math.max(28, Math.min(w, h) * 0.2);

  const pulse = 1 + Math.sin(tSec * 5.2) * 0.06;
  const glow = ctx.createRadialGradient(cx, cy, orbR * 0.25, cx, cy, orbR * 1.45 * pulse);
  glow.addColorStop(0, accent);
  glow.addColorStop(0.55, `${secondary}55`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, orbR * 1.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#090d1a';
  ctx.beginPath();
  ctx.arc(cx, cy, orbR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.stroke();

  const initial = (project?.avatarName || 'M').trim().charAt(0).toUpperCase() || 'M';
  ctx.font = `800 ${Math.round(orbR * 0.86)}px system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initial, cx, cy + 2);

  const barCount = 13;
  const barW = Math.max(3, Math.min(8, Math.round((w * 0.46) / (barCount * 1.8))));
  const gap = barW * 0.8;
  const totalBarsW = barCount * barW + (barCount - 1) * gap;
  const barsStartX = cx - totalBarsW / 2;
  const barBaseY = cy + orbR + Math.max(20, Math.round(h * 0.1));
  for (let i = 0; i < barCount; i += 1) {
    const wave = 0.25 + 0.75 * Math.abs(Math.sin(tSec * 7.5 + i * 0.65));
    const bh = Math.max(6, Math.round(Math.min(44, h * 0.14) * wave));
    ctx.fillStyle = i % 2 === 0 ? accent : secondary;
    drawRoundedRectPath(ctx, barsStartX + i * (barW + gap), barBaseY - bh / 2, barW, bh, 3);
    ctx.fill();
  }
  ctx.restore();
}

export function renderClipFrameToCanvas(
  ctx: CanvasRenderingContext2D,
  sourceEl: HTMLCanvasElement | HTMLVideoElement | null,
  project: AvatarClipProject,
  tSec: number,
  width: number,
  height: number,
  runtimeAssets: { imageCache?: Map<string, HTMLImageElement> } = {}
): void {
  const aesthetic = project.aestheticId ? getVideoAestheticById(project.aestheticId) : null;
  // 1. Studio gradient backdrop
  const backdropStops: Record<ClipSceneBackdrop, [string, string, string]> = {
    'studio-dark': ['#090d1a', '#0f172a', '#1e1b4b'],
    'sunset-warm': ['#1f0a1d', '#4c1d24', '#7c2d12'],
    'emerald-lux': ['#022c22', '#064e3b', '#0f172a'],
    'clean-light': ['#e2e8f0', '#f8fafc', '#cbd5e1'],
    'neon-cyber': ['#090218', '#1e0b36', '#042f2e'],
  };
  const stops = aesthetic?.backdropStops || backdropStops[project.sceneBackdrop || 'studio-dark'] || backdropStops['studio-dark'];
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, stops[0]);
  grad.addColorStop(0.55, stops[1]);
  grad.addColorStop(1, stops[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (aesthetic?.gridPattern) {
    ctx.save();
    ctx.strokeStyle = aesthetic.isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(103, 232, 249, 0.07)';
    ctx.lineWidth = 1;
    const step = 48;
    for (let gx = 0; gx < width; gx += step) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, height);
      ctx.stroke();
    }
    for (let gy = 0; gy < height; gy += step) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(width, gy);
      ctx.stroke();
    }
    ctx.restore();
  }

  const activeVis = getActiveVisualInsertAtTime(project.visualInserts, tSec);
  const layoutMode = project.layoutMode || (activeVis ? 'split_screen' : 'avatar_full');

  if (activeVis && layoutMode === 'split_screen') {
    const isPortrait = height > width;
    if (isPortrait) {
      const visRect = { x: 22, y: 74, w: width - 44, h: Math.round(height * 0.42) };
      const avatarRect = { x: 18, y: Math.round(height * 0.5), w: width - 36, h: Math.round(height * 0.44), radius: 18 };
      drawAvatarMediaInRect(ctx, sourceEl, project, tSec, avatarRect, aesthetic);
      drawVisualAssetToCanvas(ctx, activeVis.insert.asset, visRect, aesthetic || {}, activeVis.progress01, runtimeAssets?.imageCache || null);
    } else {
      const avatarRect = { x: 18, y: 66, w: Math.round(width * 0.41), h: height - 148, radius: 18 };
      const visRect = { x: Math.round(width * 0.45), y: 66, w: Math.round(width * 0.52), h: height - 190 };
      drawAvatarMediaInRect(ctx, sourceEl, project, tSec, avatarRect, aesthetic);
      drawVisualAssetToCanvas(ctx, activeVis.insert.asset, visRect, aesthetic || {}, activeVis.progress01, runtimeAssets?.imageCache || null);
    }
  } else if (activeVis && layoutMode === 'pip_visual') {
    const visRect = { x: 24, y: 72, w: width - 48, h: height - 210 };
    drawVisualAssetToCanvas(ctx, activeVis.insert.asset, visRect, aesthetic || {}, activeVis.progress01, runtimeAssets?.imageCache || null);
    const pipW = Math.round(Math.min(width, height) * 0.25);
    const pipH = Math.round(pipW * 1.12);
    const pipRect = { x: width - pipW - 28, y: height - pipH - Math.round(height * 0.19), w: pipW, h: pipH, radius: 18 };
    drawAvatarMediaInRect(ctx, sourceEl, project, tSec, pipRect, aesthetic);
    ctx.save();
    ctx.strokeStyle = aesthetic?.accent || '#22d3ee';
    ctx.lineWidth = 2.5;
    drawRoundedRectPath(ctx, pipRect.x, pipRect.y, pipRect.w, pipRect.h, 18);
    ctx.stroke();
    ctx.restore();
  } else if (sourceEl) {
    const sw = (sourceEl as HTMLVideoElement).videoWidth || (sourceEl as HTMLCanvasElement).width || 0;
    const sh = (sourceEl as HTMLVideoElement).videoHeight || (sourceEl as HTMLCanvasElement).height || 0;
    if (sw > 0 && sh > 0) {
      const scale = Math.max(width / sw, height / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      const dx = (width - dw) / 2;
      const dy = (height - dh) / 2;
      try {
        ctx.drawImage(sourceEl as any, dx, dy, dw, dh);
      } catch {
        // Ignore transient unready source frame
      }
    } else if (aesthetic) {
      drawAvatarMediaInRect(ctx, null, project, tSec, { x: 24, y: 72, w: width - 48, h: height - 190, radius: 22 }, aesthetic);
    }
  } else if (aesthetic) {
    drawAvatarMediaInRect(ctx, null, project, tSec, { x: 24, y: 72, w: width - 48, h: height - 190, radius: 22 }, aesthetic);
  }

  // 3. Top-left subtle sender badge
  if (project.senderName) {
    ctx.save();
    const badgeFontPx = Math.max(14, Math.round(Math.min(width, height) * 0.025));
    ctx.font = `700 ${badgeFontPx}px system-ui, -apple-system, sans-serif`;
    const badgeText = `${project.senderName} • ${project.avatarName}`;
    const tw = ctx.measureText(badgeText).width;
    const padX = 14;
    const boxW = Math.min(width - 32, tw + padX * 2);
    const boxH = badgeFontPx + 14;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.62)';
    drawRoundedRectPath(ctx, 18, 18, boxW, boxH, boxH / 2);
    ctx.fill();
    ctx.fillStyle = '#67e8f9';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(badgeText, 18 + padX, 18 + boxH / 2);
    ctx.restore();
  }

  // 3b. Top-right Brand Watermark Pill
  if (project.brandName) {
    ctx.save();
    const wmFontPx = Math.max(13, Math.round(Math.min(width, height) * 0.023));
    ctx.font = `800 ${wmFontPx}px system-ui, -apple-system, sans-serif`;
    const wmText = project.brandName.toUpperCase();
    const tw = ctx.measureText(wmText).width;
    const padX = 13;
    const boxW = Math.min(width * 0.42, tw + padX * 2);
    const boxH = wmFontPx + 12;
    const bx = width - boxW - 18;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    drawRoundedRectPath(ctx, bx, 18, boxW, boxH, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(wmText, bx + boxW / 2, 18 + boxH / 2);
    ctx.restore();
  }

  // 3c. Optional Top Retention Progress Bar
  if (project.showProgressBar) {
    const span = Math.max(0.5, (project.trimEndSec ?? project.durationSec) - (project.trimStartSec ?? 0));
    const ratio = clamp((tSec - (project.trimStartSec ?? 0)) / span, 0, 1);
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(0, 0, width, 6);
    const pGrad = ctx.createLinearGradient(0, 0, width, 0);
    pGrad.addColorStop(0, '#06b6d4');
    pGrad.addColorStop(1, '#ec4899');
    ctx.fillStyle = pGrad;
    ctx.fillRect(0, 0, Math.round(width * ratio), 6);
    ctx.restore();
  }

  // 3d. Broadcast Lower-Third Card
  if (project.showLowerThird && (project.lowerThirdTitle || project.lowerThirdSubtitle)) {
    ctx.save();
    const titlePx = Math.max(15, Math.round(Math.min(width, height) * 0.029));
    const subPx = Math.max(12, Math.round(titlePx * 0.74));
    const cardW = Math.min(width - 40, Math.round(width * 0.56));
    const cardH = project.lowerThirdSubtitle ? titlePx + subPx + 24 : titlePx + 20;
    const cardX = 22;
    const cardY =
      project.subtitlePosition === 'bottom'
        ? height - cardH - Math.round(height * 0.19)
        : height - cardH - 26;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
    drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 12);
    ctx.fill();
    ctx.fillStyle = '#22d3ee';
    drawRoundedRectPath(ctx, cardX, cardY, 6, cardH, 3);
    ctx.fill();
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.font = `800 ${titlePx}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(project.lowerThirdTitle || project.avatarName || 'Maya', cardX + 16, cardY + 8, cardW - 24);
    if (project.lowerThirdSubtitle) {
      ctx.font = `600 ${subPx}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = '#67e8f9';
      ctx.fillText(project.lowerThirdSubtitle, cardX + 16, cardY + 12 + titlePx, cardW - 24);
    }
    ctx.restore();
  }

  // 3e. CTA End/Action Banner Pill
  if (project.showCtaBanner && project.ctaBannerText) {
    ctx.save();
    const ctaPx = Math.max(13, Math.round(Math.min(width, height) * 0.024));
    ctx.font = `800 ${ctaPx}px system-ui, -apple-system, sans-serif`;
    const ctaLabel = `▶ ${project.ctaBannerText}`;
    const cw = Math.min(width - 44, ctx.measureText(ctaLabel).width + 28);
    const ch = ctaPx + 14;
    const cx = width - cw - 20;
    const cy =
      project.subtitlePosition === 'bottom'
        ? height - ch - Math.round(height * 0.19)
        : height - ch - 26;
    const ctaGrad = ctx.createLinearGradient(cx, cy, cx + cw, cy);
    ctaGrad.addColorStop(0, '#06b6d4');
    ctaGrad.addColorStop(1, '#6366f1');
    ctx.fillStyle = ctaGrad;
    drawRoundedRectPath(ctx, cx, cy, cw, ch, 10);
    ctx.fill();
    ctx.fillStyle = '#020617';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(ctaLabel, cx + cw / 2, cy + ch / 2, cw - 16);
    ctx.restore();
  }

  // 4. CapCut-style animated emoji overlays
  if (project.showEmojis) {
    const activeEmojis = getActiveEmojisAtTime(project.emojis, tSec);
    for (const item of activeEmojis) {
      ctx.save();
      const basePx = Math.round(Math.min(width, height) * 0.095 * item.scale);
      const x = (item.event.xPct / 100) * width;
      const y = (item.event.yPct / 100) * height + item.offsetY;
      ctx.globalAlpha = item.opacity;
      ctx.font = `${basePx}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 14;
      ctx.fillText(item.event.emoji, x, y);
      ctx.restore();
    }
  }

  // 5. Burned-in Subtitles (Kinetic Word Highlight / Classic / Minimal)
  if (project.showSubtitles) {
    const sub = getActiveSubtitleAtTime(project.subtitles, tSec);
    if (sub && sub.words.length > 0) {
      ctx.save();
      const subScale = clamp(project.subtitleScale ?? 1, 0.7, 1.6);
      const fontPx = Math.max(18, Math.round(Math.min(width, height) * 0.044 * subScale));
      ctx.font = `800 ${fontPx}px system-ui, -apple-system, sans-serif`;
      const spaceW = ctx.measureText(' ').width;
      const wordWidths = sub.words.map((w) => ctx.measureText(w).width);
      const totalLineW =
        wordWidths.reduce((acc, w) => acc + w, 0) + spaceW * Math.max(0, sub.words.length - 1);

      const centerY =
        project.subtitlePosition === 'top'
          ? Math.max(54, Math.round(height * 0.14))
          : project.subtitlePosition === 'middle'
          ? Math.round(height * 0.5)
          : height - Math.max(54, Math.round(height * 0.1));
      const padX = 22;
      const padY = 14;
      const pillW = Math.min(width - 40, totalLineW + padX * 2);
      const pillH = fontPx + padY * 2;
      const pillX = (width - pillW) / 2;
      const pillY = centerY - pillH / 2;

      if (project.subtitleStyle === 'classic' || project.subtitleStyle === 'kinetic') {
        ctx.fillStyle =
          project.subtitleStyle === 'classic' ? 'rgba(2, 6, 23, 0.84)' : 'rgba(9, 13, 28, 0.72)';
        drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 16);
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      let cursorX = (width - totalLineW) / 2;

      for (let idx = 0; idx < sub.words.length; idx += 1) {
        const w = sub.words[idx];
        const ww = wordWidths[idx];
        const isCurrent = project.subtitleStyle === 'kinetic' && idx === sub.activeWordIdx;

        if (isCurrent) {
          ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
          drawRoundedRectPath(ctx, cursorX - 5, centerY - fontPx * 0.62, ww + 10, fontPx * 1.24, 8);
          ctx.fill();
        }

        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = project.subtitleStyle === 'minimal' ? 10 : 4;
        ctx.fillStyle = isCurrent ? '#fde047' : '#ffffff';
        ctx.fillText(w, cursorX, centerY);
        cursorX += ww + spaceW;
      }

      ctx.restore();
    }
  }
}

export class CompositedClipRecorder {
  private compositorCanvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private rafId: number | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private canvasStream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private startPerfMs = 0;
  private burnOverlaysDuringCapture: boolean;

  constructor(
    private sourceCanvas: HTMLCanvasElement,
    private getProjectState: () => AvatarClipProject,
    private audioElementOrStream?: HTMLAudioElement | MediaStream | null,
    options?: { burnOverlaysDuringCapture?: boolean }
  ) {
    this.burnOverlaysDuringCapture = options?.burnOverlaysDuringCapture !== false;
    const initial = getProjectState();
    const { width, height } = getClipCanvasDimensions(initial.aspectRatio);
    this.compositorCanvas = document.createElement('canvas');
    this.compositorCanvas.width = width;
    this.compositorCanvas.height = height;
    const context = this.compositorCanvas.getContext('2d');
    if (!context) {
      throw new Error('2D compositor canvas unsupported');
    }
    this.ctx = context;
  }

  getElapsedSec(): number {
    if (!this.startPerfMs) return 0;
    return roundSec((performance.now() - this.startPerfMs) / 1000);
  }

  start(): void {
    this.chunks = [];
    this.startPerfMs = performance.now();

    const drawLoop = () => {
      const proj = this.getProjectState();
      const renderProj = this.burnOverlaysDuringCapture
        ? proj
        : {
            ...proj,
            senderName: '',
            brandName: undefined,
            showSubtitles: false,
            showEmojis: false,
            showLowerThird: false,
            showCtaBanner: false,
            showProgressBar: false,
          };
      const elapsed = (performance.now() - this.startPerfMs) / 1000;
      renderClipFrameToCanvas(
        this.ctx,
        this.sourceCanvas,
        renderProj,
        elapsed,
        this.compositorCanvas.width,
        this.compositorCanvas.height
      );
      this.rafId = requestAnimationFrame(drawLoop);
    };
    drawLoop();

    const canvasStream: MediaStream = (this.compositorCanvas as any).captureStream(30);
    this.canvasStream = canvasStream;
    const audioTracks: MediaStreamTrack[] = [];

    if (this.audioElementOrStream) {
      if (typeof (this.audioElementOrStream as MediaStream).getAudioTracks === 'function') {
        audioTracks.push(...(this.audioElementOrStream as MediaStream).getAudioTracks());
      } else {
        try {
          const routing = getOrCreateAudioRouting(this.audioElementOrStream as HTMLAudioElement);
          audioTracks.push(...routing.destination.stream.getAudioTracks());
        } catch (err) {
          console.warn('Composited clip audio routing warning:', err);
        }
      }
    }

    const combined = new MediaStream([...canvasStream.getVideoTracks(), ...audioTracks]);
    const candidates =
      audioTracks.length > 0
        ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
        : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];

    let recorder: MediaRecorder | null = null;
    for (const mt of candidates) {
      if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mt)) {
        try {
          const mr = new MediaRecorder(combined, { mimeType: mt });
          mr.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) {
              this.chunks.push(ev.data);
            }
          };
          mr.start(200);
          recorder = mr;
          break;
        } catch {
          // Try next codec candidate
        }
      }
    }
    if (!recorder) {
      const mr = new MediaRecorder(combined);
      mr.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          this.chunks.push(ev.data);
        }
      };
      mr.start(200);
      recorder = mr;
    }
    this.mediaRecorder = recorder;
  }

  stop(): Promise<{ blob: Blob; durationSec: number }> {
    const durationSec = Math.max(0.5, this.getElapsedSec());
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    const stopStreamTracks = () => {
      if (this.canvasStream) {
        this.canvasStream.getTracks().forEach((t) => {
          try {
            t.stop();
          } catch {}
        });
        this.canvasStream = null;
      }
    };

    return new Promise((resolve) => {
      if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
        stopStreamTracks();
        resolve({
          blob: new Blob(this.chunks, { type: 'video/webm' }),
          durationSec,
        });
        return;
      }

      let resolved = false;
      const done = () => {
        if (resolved) return;
        resolved = true;
        window.clearTimeout(fallbackTimer);
        stopStreamTracks();
        resolve({
          blob: new Blob(this.chunks, {
            type: this.mediaRecorder?.mimeType || 'video/webm',
          }),
          durationSec,
        });
      };

      const fallbackTimer = window.setTimeout(done, 1200);
      this.mediaRecorder.onstop = done;
      try {
        if (this.mediaRecorder.state === 'recording') {
          this.mediaRecorder.requestData();
        }
      } catch {
        // Ignore requestData errors on browsers that omit partial flush
      }
      try {
        this.mediaRecorder.stop();
      } catch {
        done();
      }
    });
  }
}

/**
 * Re-renders a recorded clip through the CapCut timeline compositor with edited subtitles/emojis/style.
 */
export async function renderEditedClipVideo(opts: {
  sourceVideoUrl: string;
  project: AvatarClipProject;
  onProgress?: (pct: number) => void;
}): Promise<Blob> {
  const { width, height } = getClipCanvasDimensions(opts.project.aspectRatio);
  const compCanvas = document.createElement('canvas');
  compCanvas.width = width;
  compCanvas.height = height;
  const ctx = compCanvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  const video = document.createElement('video');
  video.src = opts.sourceVideoUrl;
  video.muted = Boolean(opts.project.audioMuted);
  video.playbackRate = clamp(opts.project.playbackRate ?? 1, 0.5, 2.0);
  video.playsInline = true;
  video.crossOrigin = 'anonymous';

  await new Promise<void>((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error('Failed to load recorded clip video'));
  });

  const canvasStream: MediaStream = (compCanvas as any).captureStream(30);
  const videoStream: MediaStream | null =
    typeof (video as any).captureStream === 'function'
      ? (video as any).captureStream()
      : typeof (video as any).mozCaptureStream === 'function'
      ? (video as any).mozCaptureStream()
      : null;

  const audioTracks = videoStream ? videoStream.getAudioTracks() : [];
  const tracks = [...canvasStream.getVideoTracks(), ...audioTracks];
  const combined = new MediaStream(tracks);
  const candidates =
    audioTracks.length > 0
      ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
      : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];

  let recorder: MediaRecorder | null = null;
  const chunks: Blob[] = [];
  for (const mt of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mt)) {
      try {
        const mr = new MediaRecorder(combined, { mimeType: mt });
        mr.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };
        recorder = mr;
        break;
      } catch {
        // try next codec candidate
      }
    }
  }
  if (!recorder) {
    recorder = new MediaRecorder(combined);
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
  }

  const totalDur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : opts.project.durationSec;
  const trimStart = clamp(opts.project.trimStartSec ?? 0, 0, Math.max(0, totalDur - 0.5));
  const trimEnd = clamp(opts.project.trimEndSec ?? totalDur, Math.min(totalDur, trimStart + 0.5), totalDur);
  const activeSpan = Math.max(0.5, trimEnd - trimStart);

  if (trimStart > 0.05) {
    await new Promise<void>((resolve) => {
      let settled = false;
      const doneSeek = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      video.onseeked = doneSeek;
      video.currentTime = trimStart;
      window.setTimeout(doneSeek, 500);
    });
  } else {
    video.currentTime = 0;
  }

  const cleanupRender = () => {
    canvasStream.getTracks().forEach((t) => {
      try {
        t.stop();
      } catch {}
    });
    video.pause();
    video.removeAttribute('src');
    video.load();
  };

  return await new Promise<Blob>((resolve, reject) => {
    let raf = 0;
    let finished = false;
    let stopWatchdog: number | null = null;
    const finishBlob = () => {
      if (finished) return;
      finished = true;
      if (stopWatchdog) window.clearTimeout(stopWatchdog);
      cancelAnimationFrame(raf);
      cleanupRender();
      opts.onProgress?.(100);
      resolve(new Blob(chunks, { type: recorder?.mimeType || 'video/webm' }));
    };
    const stopRecordingNow = () => {
      cancelAnimationFrame(raf);
      video.pause();
      if (recorder && recorder.state !== 'inactive') {
        try {
          if (recorder.state === 'recording') recorder.requestData();
        } catch {}
        stopWatchdog = window.setTimeout(finishBlob, 1500);
        try {
          recorder.stop();
        } catch {
          finishBlob();
        }
      } else {
        finishBlob();
      }
    };
    const renderTick = () => {
      renderClipFrameToCanvas(ctx, video, opts.project, video.currentTime, width, height);
      opts.onProgress?.(Math.min(99, Math.round(((video.currentTime - trimStart) / activeSpan) * 100)));
      if (video.currentTime >= trimEnd - 0.03) {
        stopRecordingNow();
        return;
      }
      if (!video.paused && !video.ended) {
        raf = requestAnimationFrame(renderTick);
      }
    };

    recorder!.onstop = finishBlob;
    video.onended = () => {
      stopRecordingNow();
    };

    recorder!.start(200);
    video
      .play()
      .then(() => {
        renderTick();
      })
      .catch((err) => {
        cancelAnimationFrame(raf);
        cleanupRender();
        if (recorder && recorder.state !== 'inactive') {
          try {
            recorder.stop();
          } catch {}
        }
        reject(err);
      });
  });
}
