/**
 * 1:1 Mirror of src/services/mayaConvoVideoDirector.js
 * Auto-edits any selected portion of a Maya conversation (including charts, tables,
 * screenshots & chat cards) into a styled, choreographed multi-track video project,
 * supports non-destructive creative remixing, and orchestrates multi-platform publishing.
 */
import {
  VIDEO_DESIGN_AESTHETICS,
  extractVisualAssetsFromMessages,
  getVideoAestheticById,
  type ConvoVisualAsset,
} from './rich-visuals';
import {
  ICEBREAKER_PENDING_CLIP_STORAGE_KEY,
  applyScriptTone,
  buildShareableClipUrl,
  buildSocialPlatformExportUrl,
  createClipProject,
  getClipCanvasDimensions,
  getScriptToneById,
  renderClipFrameToCanvas,
  saveClipToInbox,
  stripScriptActionTags,
  syncSubtitlesFromScript,
  type AvatarClipProject,
  type ClipActionCue,
  type ClipAspectRatio,
  type ClipEmojiEvent,
  type ClipScriptToneId,
  type ClipVisualInsert,
} from './avatar-clip-studio';
import { triggerBlobDownload } from './video-recorder';
import { AVATAR_PRESET_OPTIONS, getAvatarPresetById, type AvatarPresetOption } from './avatar-presets';

export { VIDEO_DESIGN_AESTHETICS, getVideoAestheticById };

export interface StudioQuickWardrobeLook {
  id: string;
  label: string;
  icon: string;
  patch: Record<string, any>;
}

export const STUDIO_QUICK_WARDROBE_LOOKS: StudioQuickWardrobeLook[] = [
  {
    id: 'executive_tailored',
    label: 'Executive Tailored',
    icon: '🏛️',
    patch: {
      topGarment: 'blazer',
      bottomGarment: 'slacks',
      clothingColor: '#0f172a',
      secondaryColor: '#f8fafc',
      accentColor: '#38bdf8',
      accessories: ['glasses'],
    },
  },
  {
    id: 'founder_minimal',
    label: 'Founder Minimal',
    icon: '⚡',
    patch: {
      topGarment: 'turtleneck',
      bottomGarment: 'slacks',
      clothingColor: '#18181b',
      secondaryColor: '#e4e4e7',
      accentColor: '#22d3ee',
      accessories: [],
    },
  },
  {
    id: 'creator_street',
    label: 'Creator Streetwear',
    icon: '🛹',
    patch: {
      topGarment: 'hoodie',
      bottomGarment: 'cargo_pants',
      clothingColor: '#312e81',
      secondaryColor: '#f43f5e',
      accentColor: '#facc15',
      accessories: ['headphones'],
    },
  },
  {
    id: 'alpine_pro',
    label: 'Alpine Rider',
    icon: '🏂',
    patch: {
      topGarment: 'snow_parka',
      bottomGarment: 'snow_bib',
      clothingColor: '#0369a1',
      secondaryColor: '#f97316',
      accentColor: '#f8fafc',
      accessories: ['ski_goggles'],
    },
  },
  {
    id: 'studio_casual',
    label: 'Smart Casual',
    icon: '☕',
    patch: {
      topGarment: 'denim_jacket',
      bottomGarment: 'jeans',
      clothingColor: '#1e3a8a',
      secondaryColor: '#f1f5f9',
      accentColor: '#fb923c',
      accessories: [],
    },
  },
  {
    id: 'editorial_gala',
    label: 'Editorial Gala',
    icon: '✨',
    patch: {
      topGarment: 'trench_coat',
      bottomGarment: 'slacks',
      clothingColor: '#292524',
      secondaryColor: '#fef3c7',
      accentColor: '#facc15',
      accessories: ['sunglasses'],
    },
  },
  {
    id: 'creative_director',
    label: 'Creative Director',
    icon: '🎨',
    patch: {
      topGarment: 'varsity_jacket',
      bottomGarment: 'joggers',
      clothingColor: '#4c1d95',
      secondaryColor: '#22d3ee',
      accentColor: '#f472b6',
      accessories: ['beret'],
    },
  },
  {
    id: 'coastal_resort',
    label: 'Coastal Warm',
    icon: '🌴',
    patch: {
      topGarment: 'linen_shirt',
      bottomGarment: 'shorts',
      clothingColor: '#f8fafc',
      secondaryColor: '#fde68a',
      accentColor: '#06b6d4',
      accessories: ['sunglasses'],
    },
  },
];

export interface VideoRemixRecipe {
  id: string;
  label: string;
  icon: string;
  description: string;
  aspectRatio?: ClipAspectRatio;
  aestheticId?: string;
  toneId?: ClipScriptToneId;
  layoutMode?: 'split_screen' | 'pip_visual' | 'avatar_full';
  playbackRate?: number;
  wardrobeLookId?: string;
}

export const VIDEO_REMIX_RECIPES: VideoRemixRecipe[] = [
  {
    id: 'surprise_me',
    label: 'Surprise Remix',
    icon: '🎲',
    description: 'Randomize aesthetic, pace, framing, tone & fresh camera choreography',
  },
  {
    id: 'viral_shorts',
    label: 'Viral Shorts 9:16',
    icon: '📱',
    description: 'High-energy vertical Reels/TikTok cut with kinetic captions & PiP visuals',
    aspectRatio: '9:16',
    aestheticId: 'viral_creator',
    toneId: 'hype',
    layoutMode: 'pip_visual',
    playbackRate: 1.12,
    wardrobeLookId: 'creator_street',
  },
  {
    id: 'executive_deck',
    label: 'Executive Deck 16:9',
    icon: '🏛️',
    description: 'Boardroom Quant Desk aesthetic, executive tone & tailored blazer look',
    aspectRatio: '16:9',
    aestheticId: 'bloomberg_desk',
    toneId: 'executive',
    layoutMode: 'split_screen',
    playbackRate: 1.0,
    wardrobeLookId: 'executive_tailored',
  },
  {
    id: 'icebreaker_vibe',
    label: 'Icebreaker Vibe 9:16',
    icon: '🧊',
    description: 'Neon nightlife energy, playful hook & instant Icebreaker social framing',
    aspectRatio: '9:16',
    aestheticId: 'neon_synth',
    toneId: 'playful',
    layoutMode: 'pip_visual',
    playbackRate: 1.06,
    wardrobeLookId: 'creative_director',
  },
  {
    id: 'editorial_quote',
    label: 'Editorial Square 1:1',
    icon: '✨',
    description: 'Gold serif luxury aesthetic crafted for LinkedIn carousels & feed cards',
    aspectRatio: '1:1',
    aestheticId: 'editorial_luxury',
    toneId: 'luxury',
    layoutMode: 'split_screen',
    playbackRate: 0.96,
    wardrobeLookId: 'editorial_gala',
  },
  {
    id: 'recast_talent',
    label: 'Recast Talent & Voice',
    icon: '🎭',
    description: 'Swap to a new Maya persona, neural voice & matching studio outfit',
  },
  {
    id: 'cinematic_story',
    label: 'Cinematic Recap',
    icon: '🎞️',
    description: 'Widescreen warm storytelling with Fireside / Cinema pacing & minimal captions',
    aspectRatio: '16:9',
    aestheticId: 'cinematic_doc',
    toneId: 'warm',
    layoutMode: 'split_screen',
    playbackRate: 0.98,
    wardrobeLookId: 'studio_casual',
  },
];

export interface SocialDirectPlatformMeta {
  id: string;
  name: string;
  shortLabel: string;
  icon: string;
  aspectRatio: ClipAspectRatio;
  maxChars: number;
  badge: string;
  hashtags: string[];
}

export const SOCIAL_DIRECT_PLATFORMS: SocialDirectPlatformMeta[] = [
  { id: 'icebreaker', name: 'Icebreaker', shortLabel: 'Icebreaker', icon: '🧊', aspectRatio: '9:16', maxChars: 2000, badge: 'Native App', hashtags: ['#Icebreaker', '#sentAIent'] },
  { id: 'x', name: 'X / Twitter', shortLabel: 'X', icon: '𝕏', aspectRatio: '16:9', maxChars: 280, badge: 'Direct Post / API', hashtags: ['#AI', '#sentAIent'] },
  { id: 'linkedin', name: 'LinkedIn', shortLabel: 'LinkedIn', icon: '💼', aspectRatio: '16:9', maxChars: 2800, badge: 'Direct Post / API', hashtags: ['#ExecutiveAI', '#Workflows'] },
  { id: 'instagram', name: 'Instagram Reels', shortLabel: 'Instagram', icon: '📸', aspectRatio: '9:16', maxChars: 2200, badge: 'Reels Video', hashtags: ['#Reels', '#AIStudio'] },
  { id: 'tiktok', name: 'TikTok', shortLabel: 'TikTok', icon: '🎵', aspectRatio: '9:16', maxChars: 2200, badge: 'Short Video', hashtags: ['#AIAvatar', '#TechTok'] },
  { id: 'youtube', name: 'YouTube Shorts', shortLabel: 'YouTube', icon: '▶️', aspectRatio: '9:16', maxChars: 4000, badge: 'Shorts / Studio', hashtags: ['#Shorts', '#MayaAI'] },
  { id: 'facebook', name: 'Facebook', shortLabel: 'Facebook', icon: '📘', aspectRatio: '9:16', maxChars: 2000, badge: 'Feed / Reels', hashtags: ['#AI', '#Innovation'] },
  { id: 'threads', name: 'Threads', shortLabel: 'Threads', icon: '🧵', aspectRatio: '9:16', maxChars: 500, badge: 'Composer', hashtags: ['#Threads', '#AI'] },
  { id: 'reddit', name: 'Reddit', shortLabel: 'Reddit', icon: '👽', aspectRatio: '16:9', maxChars: 4000, badge: 'Submit Post', hashtags: ['#ArtificialIntelligence'] },
  { id: 'pinterest', name: 'Pinterest', shortLabel: 'Pinterest', icon: '📌', aspectRatio: '9:16', maxChars: 500, badge: 'Idea Pin', hashtags: ['#Infographic', '#DataViz'] },
  { id: 'whatsapp', name: 'WhatsApp', shortLabel: 'WhatsApp', icon: '💬', aspectRatio: '9:16', maxChars: 1500, badge: 'Direct Share', hashtags: [] },
  { id: 'telegram', name: 'Telegram', shortLabel: 'Telegram', icon: '✈️', aspectRatio: '9:16', maxChars: 1500, badge: 'Direct Share', hashtags: [] },
];

export const ICEBREAKER_BROADCAST_CHANNEL = 'sentaient_icebreaker_publish';

function cleanSpokenPiece(raw: unknown): string {
  return String(raw || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^\s*\|[:\s|-]+\|\s*$/gm, ' ')
    .replace(/^\s*\|(.+)\|\s*$/gm, (_, row: string) =>
      row
        .split('|')
        .map((c) => c.trim())
        .filter(Boolean)
        .join(' — ')
    )
    .replace(/\[([^\]]+)\]/g, (_, inner: string) =>
      /wave|smile|nod|laugh|think|encouraging|surprised|happy/i.test(inner) ? '' : inner
    )
    .replace(/[*_`>#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function summarizeConvoTurnsToScript(
  messages: Array<any>,
  selectedIndices: number[],
  visualAssets: ConvoVisualAsset[],
  title: string
): string {
  const chosenSet =
    Array.isArray(selectedIndices) && selectedIndices.length > 0 ? new Set(selectedIndices) : null;
  const subset = (messages || [])
    .map((m, idx) => ({ m, idx }))
    .filter(({ idx }) => (chosenSet ? chosenSet.has(idx) : true));

  const userQs = subset
    .filter(({ m }) => m?.role === 'user')
    .map(({ m }) => cleanSpokenPiece(m.text ?? m.content ?? ''))
    .filter(Boolean);
  const assistantAs = subset
    .filter(({ m }) => m?.role !== 'user')
    .map(({ m }) => cleanSpokenPiece(m.text ?? m.content ?? ''))
    .filter(Boolean);

  const hook = userQs[0]
    ? `Quick breakdown on ${userQs[0].replace(/\?+$/, '')}.`
    : `Here's the highlight on ${title}.`;

  const coreBody = assistantAs.join(' ').trim();
  const sentences = coreBody
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);

  const selectedSentences = sentences.slice(0, 4).join(' ');
  const chartOrTableNote = visualAssets.some((v) => v.kind === 'chart' || v.kind === 'table')
    ? ' Check the live data breakdown right alongside me.'
    : '';
  const outro = ' Save this recap or drop your next question anytime.';

  const full = `${hook} ${selectedSentences || coreBody || 'Here are the key takeaways.'}${chartOrTableNote}${outro}`
    .replace(/\s+/g, ' ')
    .trim();

  const words = full.split(/\s+/);
  if (words.length > 68) {
    return `${words.slice(0, 64).join(' ')}...`;
  }
  return full;
}

export function compileConversationToAutoEditedProject(conv: any = {}, options: Record<string, any> = {}): AvatarClipProject {
  const messages = Array.isArray(conv?.messages) ? conv.messages : [];
  const allIndices = messages.map((_: any, idx: number) => idx);
  const selectedIndices: number[] =
    Array.isArray(options.selectedMessageIndices) && options.selectedMessageIndices.length > 0
      ? options.selectedMessageIndices.filter((n: number) => Number.isInteger(n) && n >= 0 && n < messages.length)
      : allIndices;

  const aesthetic = getVideoAestheticById(options.aestheticId || 'cyber_keynote');
  const toneId = (options.toneId || aesthetic.defaultTone || 'casual') as ClipScriptToneId;
  const toneMeta = getScriptToneById(toneId);
  const aspectRatio: ClipAspectRatio = options.aspectRatio || (options.layoutMode === 'pip_visual' ? '9:16' : '16:9');
  const layoutMode: 'split_screen' | 'pip_visual' | 'avatar_full' = options.layoutMode || aesthetic.defaultLayout || 'split_screen';

  const allVisuals = extractVisualAssetsFromMessages(messages, selectedIndices);
  const disabledSet = new Set(Array.isArray(options.excludedVisualIds) ? options.excludedVisualIds : []);
  const activeVisuals = allVisuals.filter((v) => !disabledSet.has(v.id));

  const title =
    String(options.title || conv?.title || '').trim() ||
    (activeVisuals[0]?.title ? `${activeVisuals[0].title} — Recap` : 'Maya Conversation Highlight');

  const rawBaseScript =
    options.customScript !== undefined && String(options.customScript).trim()
      ? String(options.customScript)
      : summarizeConvoTurnsToScript(messages, selectedIndices, activeVisuals, title);
  const spokenScript = options.preserveExactScript
    ? rawBaseScript
    : applyScriptTone(rawBaseScript, toneId);

  const speechRate = Number(options.playbackRate) || 1.0;
  const wordCount = Math.max(8, stripScriptActionTags(spokenScript).split(/\s+/).filter(Boolean).length);
  const estDuration = Math.max(5.5, Math.min(45, Math.round(((wordCount / (2.5 * speechRate)) + 1.2) * 10) / 10));

  const orderedVisuals = [
    ...activeVisuals.filter((v) => v.kind === 'chart'),
    ...activeVisuals.filter((v) => v.kind === 'table'),
    ...activeVisuals.filter((v) => v.kind === 'screenshot'),
    ...activeVisuals.filter((v) => v.kind === 'chat_card'),
  ].slice(0, 6);

  const visualCount = orderedVisuals.length;
  const visualInserts: ClipVisualInsert[] = orderedVisuals.map((asset, idx) => {
    const segDur = estDuration / Math.max(1, visualCount);
    return {
      id: `v_ins_${idx + 1}_${asset.id}`,
      asset,
      title: asset.title,
      kind: asset.kind,
      startSec: Math.round(idx * segDur * 100) / 100,
      endSec: Math.round((idx === visualCount - 1 ? estDuration : (idx + 1) * segDur) * 100) / 100,
      transition: idx % 2 === 0 ? 'slide' : 'pop',
      enabled: true,
    };
  });

  const beatMoves = ['wave', 'thinking', 'nod', 'hands_on_hips', 'adjust_glasses', 'namaste_bow'] as const;
  const beatExprs = [toneMeta.defaultExpression || 'happy', 'thinking', 'happy', 'surprised', 'wink'] as const;
  const beatEmojis = ['✨', '📊', '💡', '🚀', '🔥', '👏'];
  const actionCount = Math.max(2, Math.min(5, visualCount || 3));
  const actionSpan = estDuration / actionCount;

  const actions: ClipActionCue[] = Array.from({ length: actionCount }, (_, idx) => {
    const startSec = Math.round(idx * actionSpan * 100) / 100;
    const endSec = Math.round((idx + 1) * actionSpan * 100) / 100;
    const expression = (idx === 0 ? toneMeta.defaultExpression || 'happy' : beatExprs[idx % beatExprs.length]) as any;
    const movement = (idx === 0 ? toneMeta.defaultMovement || 'wave' : beatMoves[idx % beatMoves.length]) as any;
    return {
      id: `act_auto_${idx + 1}`,
      startSec,
      endSec,
      expression,
      movement,
      label: visualInserts[idx]?.title || `Beat ${idx + 1}`,
    };
  });

  const emojis: ClipEmojiEvent[] = actions.slice(0, 3).map((act, idx) => ({
    id: `em_auto_${idx + 1}`,
    emoji: beatEmojis[(idx + (toneId === 'hype' ? 3 : 0)) % beatEmojis.length],
    label: 'Accent',
    expressionId: act.expression,
    startSec: Math.round((act.startSec + 0.35) * 100) / 100,
    endSec: Math.round(Math.min(estDuration, act.startSec + 1.85) * 100) / 100,
    xPct: idx % 2 === 0 ? 18 : 82,
    yPct: 20 + idx * 14,
    scale: 1.0,
    animation: idx % 2 === 0 ? 'pop' : 'float',
    source: 'timeline',
  }));

  const avatarUrl = options.avatarUrl || conv?.avatarUrl || '/avatars/vrm1-sample.vrm';
  const preset = getAvatarPresetById(avatarUrl);
  const avatarName = options.avatarName || preset?.name?.split('—')[0]?.trim() || conv?.avatarName || 'Maya';
  const voiceName = options.voiceName || preset?.defaultVoice || 'Aoede';

  let proj = createClipProject({
    id: options.projectId,
    title,
    senderName: options.senderName || 'sentAIent Studio',
    avatarUrl,
    avatarName,
    voiceName,
    durationSec: estDuration,
    trimStartSec: 0,
    trimEndSec: estDuration,
    playbackRate: speechRate,
    aspectRatio,
    showSubtitles: options.showSubtitles !== undefined ? options.showSubtitles : true,
    subtitleStyle: aesthetic.subtitleStyle || 'kinetic',
    subtitlePosition: options.subtitlePosition || 'bottom',
    showEmojis: options.showEmojis !== undefined ? options.showEmojis : true,
    script: spokenScript,
    baseScript: rawBaseScript,
    scriptTone: toneId,
    brandName: options.brandName || 'sentAIent',
    lowerThirdTitle: options.lowerThirdTitle || avatarName,
    lowerThirdSubtitle: options.lowerThirdSubtitle || `${aesthetic.name} • ${toneMeta.shortLabel}`,
    showLowerThird: true,
    ctaBannerText: options.ctaBannerText || 'Ask Maya Live',
    showCtaBanner: true,
    showProgressBar: true,
    sceneBackdrop: aesthetic.sceneBackdrop,
    aestheticId: aesthetic.id,
    layoutMode,
    visualInserts,
    avatarCustomization: options.avatarCustomization,
    sourceConversationId: conv?.id || options.sourceConversationId || 'active_session',
    selectedMessageIndices: selectedIndices,
    remixMeta: options.remixMeta || {
      version: 1,
      recipeId: 'initial_auto_edit',
      label: `Auto-Edit (${aesthetic.name})`,
      createdAt: new Date().toISOString(),
    },
    actions,
    emojis,
  });

  proj = syncSubtitlesFromScript(proj, spokenScript);
  return proj;
}

export function remixVideoProject(
  project: AvatarClipProject,
  recipeId = 'surprise_me',
  context: { avatarRoster?: AvatarPresetOption[] } = {}
): AvatarClipProject {
  const base = createClipProject(project);
  const recipe = VIDEO_REMIX_RECIPES.find((r) => r.id === recipeId) || VIDEO_REMIX_RECIPES[0];
  const prevVer = Number(base.remixMeta?.version || 1);
  const prevAesIdx = Math.max(0, VIDEO_DESIGN_AESTHETICS.findIndex((a) => a.id === base.aestheticId));

  let nextAestheticId = recipe.aestheticId || base.aestheticId || 'cyber_keynote';
  let nextAspect: ClipAspectRatio = recipe.aspectRatio || base.aspectRatio || '16:9';
  let nextTone: ClipScriptToneId = recipe.toneId || base.scriptTone || 'casual';
  let nextLayout = recipe.layoutMode || base.layoutMode || 'split_screen';
  let nextRate = recipe.playbackRate || base.playbackRate || 1.0;
  let nextAvatarUrl = base.avatarUrl;
  let nextAvatarName = base.avatarName;
  let nextVoice = base.voiceName;
  let nextCust = base.avatarCustomization ? { ...base.avatarCustomization } : undefined;

  if (recipeId === 'surprise_me') {
    const aesIdx = (prevAesIdx + 1 + (prevVer % 3)) % VIDEO_DESIGN_AESTHETICS.length;
    const pickedAes = VIDEO_DESIGN_AESTHETICS[aesIdx];
    nextAestheticId = pickedAes.id;
    nextTone = (pickedAes.defaultTone || 'casual') as ClipScriptToneId;
    const ratios: ClipAspectRatio[] = ['9:16', '16:9', '1:1'];
    nextAspect = ratios[(ratios.indexOf(base.aspectRatio) + 1) % ratios.length];
    const layouts: Array<'split_screen' | 'pip_visual'> = ['split_screen', 'pip_visual'];
    nextLayout = layouts[(layouts.indexOf((base.layoutMode as any) || 'split_screen') + 1) % layouts.length];
    nextRate = nextAspect === '9:16' ? 1.08 : 1.0;
  }

  if (recipe.wardrobeLookId) {
    const look = STUDIO_QUICK_WARDROBE_LOOKS.find((l) => l.id === recipe.wardrobeLookId);
    if (look) {
      nextCust = { ...(nextCust || {}), ...look.patch };
    }
  }

  if (recipeId === 'recast_talent') {
    const roster =
      Array.isArray(context.avatarRoster) && context.avatarRoster.length > 0
        ? context.avatarRoster
        : AVATAR_PRESET_OPTIONS;
    const curIdx = Math.max(0, roster.findIndex((a) => a.id === base.avatarUrl));
    const nextAvatar = roster[(curIdx + 1) % roster.length] || roster[0];
    if (nextAvatar) {
      nextAvatarUrl = nextAvatar.id;
      nextAvatarName = nextAvatar.name?.split('—')[0]?.trim() || nextAvatar.name || base.avatarName;
      nextVoice = nextAvatar.defaultVoice || base.voiceName;
      if (nextAvatar.defaultCustomization) {
        nextCust = { ...(nextCust || {}), ...nextAvatar.defaultCustomization };
      }
    }
    const aesIdx = (prevAesIdx + 2) % VIDEO_DESIGN_AESTHETICS.length;
    nextAestheticId = VIDEO_DESIGN_AESTHETICS[aesIdx].id;
  }

  const aesthetic = getVideoAestheticById(nextAestheticId);
  const rawBase = base.baseScript !== undefined ? base.baseScript : base.script;
  const remixedScript = applyScriptTone(rawBase, nextTone);
  const toneMeta = getScriptToneById(nextTone);

  const rotatedActions = (base.actions || []).map((a, i) => ({
    ...a,
    id: `act_rx_${prevVer + 1}_${i}`,
    expression: i === 0 ? toneMeta.defaultExpression || a.expression : a.expression,
    movement: i === 0 ? toneMeta.defaultMovement || a.movement : a.movement,
  }));

  const reversedInserts =
    (recipeId === 'surprise_me' || recipeId === 'viral_shorts') &&
    Array.isArray(base.visualInserts) &&
    base.visualInserts.length > 1
      ? base.visualInserts.map((ins, i) => ({
          ...ins,
          transition: (i % 2 === 0 ? 'pop' : 'slide') as 'pop' | 'slide',
        }))
      : base.visualInserts;

  let remixed = createClipProject({
    ...base,
    id: undefined,
    createdAt: new Date().toISOString(),
    avatarUrl: nextAvatarUrl,
    avatarName: nextAvatarName,
    voiceName: nextVoice,
    aspectRatio: nextAspect,
    playbackRate: nextRate,
    aestheticId: aesthetic.id,
    sceneBackdrop: aesthetic.sceneBackdrop,
    subtitleStyle: aesthetic.subtitleStyle,
    layoutMode: nextLayout,
    scriptTone: nextTone,
    baseScript: rawBase,
    script: remixedScript,
    lowerThirdTitle: nextAvatarName,
    lowerThirdSubtitle: `${aesthetic.name} • Remix v${prevVer + 1}`,
    visualInserts: reversedInserts,
    avatarCustomization: nextCust,
    actions: rotatedActions,
    remixMeta: {
      version: prevVer + 1,
      recipeId: recipe.id,
      label: `${recipe.label} • v${prevVer + 1}`,
      remixedFromId: base.id,
      createdAt: new Date().toISOString(),
    },
  });

  remixed = syncSubtitlesFromScript(remixed, remixedScript);
  return remixed;
}

export function buildPlatformSocialPostCopy(
  project: AvatarClipProject,
  platformId: string,
  customUrl?: string
): string {
  const plat = SOCIAL_DIRECT_PLATFORMS.find((p) => p.id === platformId) || SOCIAL_DIRECT_PLATFORMS[0];
  const shareUrl = customUrl || buildShareableClipUrl(project);
  const cleanSpoken = stripScriptActionTags(project.script || '') || project.title;
  const maxBody = Math.max(60, plat.maxChars - shareUrl.length - 48);
  const body = cleanSpoken.length > maxBody ? `${cleanSpoken.slice(0, maxBody - 3)}...` : cleanSpoken;
  const hashLine = plat.hashtags.join(' ');

  if (platformId === 'x') {
    const line = `${body}\n\n${shareUrl} ${hashLine}`.trim();
    return line.slice(0, 280);
  }
  if (platformId === 'icebreaker') {
    return `${project.title}\n\n${body}\n\n${hashLine}\nWatch interactive clip: ${shareUrl}`.trim();
  }
  return `${project.title}\n\n${body}\n\nWatch & interact: ${shareUrl}${hashLine ? `\n${hashLine}` : ''}`.trim();
}

export async function renderAutoEditedVideoOffline(opts: {
  project: AvatarClipProject;
  sourceCanvas?: HTMLCanvasElement | null;
  audioStream?: MediaStream | null;
  onProgress?: (pct: number) => void;
}): Promise<Blob> {
  if (typeof document === 'undefined' || typeof MediaRecorder === 'undefined') {
    const fallbackText = JSON.stringify({
      title: opts.project?.title || 'Maya Clip',
      aestheticId: opts.project?.aestheticId,
      script: opts.project?.script || '',
    });
    return new Blob([fallbackText], { type: 'video/webm' });
  }

  const normalized = createClipProject(opts.project);
  const { width, height } = getClipCanvasDimensions(normalized.aspectRatio);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');

  const imageCache = new Map<string, HTMLImageElement>();
  const shots = (normalized.visualInserts || [])
    .map((ins) => ins?.asset)
    .filter((a) => a?.kind === 'screenshot' && a?.payload?.src);
  await Promise.all(
    shots.map(
      (s) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            imageCache.set(s.payload.src, img);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = s.payload.src;
          window.setTimeout(resolve, 900);
        })
    )
  );

  const trimStart = normalized.trimStartSec ?? 0;
  const trimEnd = Math.min(normalized.trimEndSec ?? normalized.durationSec, trimStart + 18);
  const span = Math.max(1.0, (trimEnd - trimStart) / Math.max(0.5, normalized.playbackRate || 1));

  renderClipFrameToCanvas(ctx, opts.sourceCanvas || null, normalized, trimStart, width, height, { imageCache });

  const stream = canvas.captureStream(24);
  const audioTracks =
    opts.audioStream && typeof opts.audioStream.getAudioTracks === 'function'
      ? opts.audioStream.getAudioTracks()
      : [];
  const combined = new MediaStream([...stream.getVideoTracks(), ...audioTracks]);

  const candidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  let recorder: MediaRecorder | null = null;
  const chunks: Blob[] = [];
  for (const mt of candidates) {
    if (MediaRecorder.isTypeSupported(mt)) {
      try {
        recorder = new MediaRecorder(combined, { mimeType: mt });
        break;
      } catch {
        // try next
      }
    }
  }
  if (!recorder) recorder = new MediaRecorder(combined);
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  return await new Promise<Blob>((resolve) => {
    let raf = 0;
    let settled = false;
    const startMs = performance.now();

    const finish = () => {
      if (settled) return;
      settled = true;
      cancelAnimationFrame(raf);
      stream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {}
      });
      opts.onProgress?.(100);
      resolve(new Blob(chunks, { type: recorder?.mimeType || 'video/webm' }));
    };

    recorder!.onstop = finish;

    const tick = () => {
      const elapsedSec = (performance.now() - startMs) / 1000;
      const tSec = trimStart + elapsedSec * (normalized.playbackRate || 1);
      renderClipFrameToCanvas(ctx, opts.sourceCanvas || null, normalized, tSec, width, height, { imageCache });
      opts.onProgress?.(Math.min(98, Math.round((elapsedSec / span) * 100)));
      if (elapsedSec >= span) {
        try {
          if (recorder!.state === 'recording') recorder!.stop();
          else finish();
        } catch {
          finish();
        }
        window.setTimeout(finish, 900);
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    recorder!.start(200);
    raf = requestAnimationFrame(tick);
  });
}

export async function publishVideoToSocialPlatforms(opts: {
  platforms: string[];
  project: AvatarClipProject;
  videoBlob?: Blob | null;
  customCaptions?: Record<string, string>;
  explicitOrigin?: string;
  openWindows?: boolean;
  authToken?: string | null;
}) {
  const uniquePlatforms = Array.from(new Set((opts.platforms || []).map((p) => String(p).toLowerCase()).filter(Boolean)));
  const updatedProject = createClipProject({
    ...opts.project,
    sharedPlatforms: [...(opts.project?.sharedPlatforms || []), ...uniquePlatforms],
  });
  saveClipToInbox(updatedProject);

  const shareUrl = buildShareableClipUrl(updatedProject, opts.explicitOrigin);
  const captionsByPlatform: Record<string, string> = {};
  for (const pid of uniquePlatforms) {
    captionsByPlatform[pid] =
      opts.customCaptions?.[pid] || buildPlatformSocialPostCopy(updatedProject, pid, shareUrl);
  }

  let icebreakerDelivered = false;
  if (uniquePlatforms.includes('icebreaker') && typeof window !== 'undefined') {
    const icePayload = {
      project: updatedProject,
      shareUrl,
      caption: captionsByPlatform.icebreaker,
      visualCount: (updatedProject.visualInserts || []).length,
      aestheticId: updatedProject.aestheticId,
      createdAt: new Date().toISOString(),
    };
    try {
      window.localStorage?.setItem(ICEBREAKER_PENDING_CLIP_STORAGE_KEY, JSON.stringify(icePayload));
      icebreakerDelivered = true;
    } catch {
      // ignore storage quota errors
    }
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel(ICEBREAKER_BROADCAST_CHANNEL);
        ch.postMessage({ type: 'ICEBREAKER_PUBLISH_CLIP', payload: icePayload });
        ch.close();
      }
    } catch {
      // ignore
    }
  }

  let serverResults: Array<any> | null = null;
  if (typeof fetch === 'function') {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (opts.authToken) headers.Authorization = `Bearer ${opts.authToken}`;
      const res = await fetch('/api/social-publish', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          platforms: uniquePlatforms,
          title: updatedProject.title,
          shareUrl,
          aestheticId: updatedProject.aestheticId,
          aspectRatio: updatedProject.aspectRatio,
          captions: captionsByPlatform,
          visualSummary: (updatedProject.visualInserts || []).map((v) => ({
            kind: v.kind,
            title: v.title,
          })),
        }),
      });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.ok && Array.isArray(data.results)) {
          serverResults = data.results;
        }
      }
    } catch {
      // Offline / static preview fallback
    }
  }

  const results: Array<{
    platformId: string;
    status: string;
    postUrl: string | null;
    intentUrl: string;
    caption: string;
    downloadedVideo: boolean;
  }> = [];
  const primaryCaption = captionsByPlatform[uniquePlatforms[0]] || shareUrl;

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(primaryCaption);
    } catch {
      // ignore clipboard errors
    }
  }

  const needsVideoFile = uniquePlatforms.some((p) => ['tiktok', 'instagram', 'youtube', 'icebreaker'].includes(p));
  if (needsVideoFile && opts.videoBlob && typeof document !== 'undefined') {
    const slug = updatedProject.title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'maya_video';
    triggerBlobDownload(opts.videoBlob, `${slug}.webm`);
  }

  for (const pid of uniquePlatforms) {
    const srv = serverResults?.find((r) => r.platformId === pid);
    const intentUrl = buildSocialPlatformExportUrl(pid, updatedProject, shareUrl, opts.explicitOrigin);
    const deliveredDirectly = srv?.status === 'published';

    if (opts.openWindows !== false && !deliveredDirectly && typeof window !== 'undefined' && typeof window.open === 'function') {
      try {
        window.open(intentUrl, '_blank', 'noopener,noreferrer');
      } catch {
        // ignore popup blocker
      }
    }

    results.push({
      platformId: pid,
      status: deliveredDirectly
        ? 'published'
        : pid === 'icebreaker' && icebreakerDelivered
        ? 'icebreaker_ready'
        : 'composer_handoff',
      postUrl: srv?.postUrl || null,
      intentUrl,
      caption: captionsByPlatform[pid],
      downloadedVideo: Boolean(needsVideoFile && opts.videoBlob),
    });
  }

  return {
    project: updatedProject,
    shareUrl,
    results,
  };
}
