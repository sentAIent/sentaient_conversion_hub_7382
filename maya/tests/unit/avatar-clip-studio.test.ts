import { describe, it, expect, beforeEach } from 'vitest';
import {
  CLIP_BODY_MOVEMENTS,
  CLIP_EMOJI_PALETTE,
  CLIP_EXPRESSION_OPTIONS,
  CLIP_SCRIPT_TONES,
  CLIP_SCRIPT_VIBES,
  CONVERSATIONAL_VOICE_STYLE_PROMPT,
  DIRECTOR_PROMPT_PRESETS,
  ICEBREAKER_PENDING_CLIP_STORAGE_KEY,
  SOCIAL_EXPORT_PLATFORMS,
  addActionCue,
  addSubtitleCue,
  applyScriptTone,
  applyToneToEmailSubject,
  assignTimelineLanes,
  buildDirectUserShareUrl,
  buildShareableClipUrl,
  buildSocialPlatformExportUrl,
  buildSubtitleCuesFromSpeech,
  compileDirectorPromptToStoryboard,
  conversationalizeScript,
  createClipProject,
  decodeShareableClipPayload,
  deleteSavedClip,
  deleteTimelineItem,
  detectToneFromPrompt,
  duplicateTimelineItem,
  encodeShareableClipPayload,
  exportClipToSocialPlatform,
  exportSubtitlesToSrt,
  getActiveActionAtTime,
  getActiveEmojisAtTime,
  getActiveSubtitleAtTime,
  getClipCanvasDimensions,
  getToneVoiceStylePrompt,
  insertEmojiOnTimeline,
  loadSavedClips,
  moveTimelineItem,
  parseInlineScriptActions,
  renderClipFrameToCanvas,
  saveClipToInbox,
  splitSubtitleCueAtTime,
  stripScriptActionTags,
  syncSubtitlesFromScript,
  trimTimelineItem,
  updateActionCue,
  updateClipTrimAndSpeed,
  updateEmojiEvent,
  updateSubtitleCue,
  type ClipEmojiAnimation,
} from '@/lib/avatar-clip-studio';

function makeSpyCanvasContext() {
  const fillTexts: string[] = [];
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'middle',
    globalAlpha: 1,
    shadowColor: '',
    shadowBlur: 0,
    createLinearGradient: () => ({ addColorStop: () => {} }),
    fillRect: () => {},
    drawImage: () => {},
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    quadraticCurveTo: () => {},
    closePath: () => {},
    fill: () => {},
    stroke: () => {},
    save: () => {},
    restore: () => {},
    measureText: (txt: string) => ({ width: txt.length * 10 }),
    fillText: (txt: string) => {
      fillTexts.push(txt);
    },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, fillTexts };
}

describe('Avatar Clip Studio, CapCut Timeline & Peer-to-Peer Sharing', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as Record<string, unknown>).window = {
      location: { origin: 'https://sentaient.com' },
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, String(v));
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
      dispatchEvent: () => true,
      CustomEvent: class CustomEvent {},
    };
  });

  it('maintains 1:1 API and output parity between Maya Studio and sentAIent Website Clip Studio modules', async () => {
    const webClip = await import('../../../src/services/mayaClipStudio.js');

    expect(webClip.CLIP_EMOJI_PALETTE).toHaveLength(CLIP_EMOJI_PALETTE.length);
    for (let i = 0; i < CLIP_EMOJI_PALETTE.length; i += 1) {
      expect(webClip.CLIP_EMOJI_PALETTE[i].emoji).toBe(CLIP_EMOJI_PALETTE[i].emoji);
      expect(webClip.CLIP_EMOJI_PALETTE[i].expressionId).toBe(CLIP_EMOJI_PALETTE[i].expressionId);
    }

    const speech = 'Hello team! Welcome to our autonomous Q4 product walkthrough today.';
    const mayaCues = buildSubtitleCuesFromSpeech(speech, 0, 5.0);
    const webCues = webClip.buildSubtitleCuesFromSpeech(speech, 0, 5.0);
    expect(webCues.length).toBe(mayaCues.length);
    for (let i = 0; i < mayaCues.length; i += 1) {
      expect(webCues[i].text).toBe(mayaCues[i].text);
      expect(webCues[i].startSec).toBeCloseTo(mayaCues[i].startSec, 2);
      expect(webCues[i].endSec).toBeCloseTo(mayaCues[i].endSec, 2);
    }

    const proj = createClipProject({
      title: 'Parity Check 🔥',
      senderName: 'Elena',
      durationSec: 6.0,
      subtitles: mayaCues,
    });
    const encoded = encodeShareableClipPayload(proj);
    const decodedWeb = webClip.decodeShareableClipPayload(encoded);
    expect(decodedWeb).not.toBeNull();
    expect(decodedWeb!.title).toBe('Parity Check 🔥');
    expect(decodedWeb!.senderName).toBe('Elena');
    expect(exportSubtitlesToSrt(mayaCues)).toBe(webClip.exportSubtitlesToSrt(mayaCues));
  });

  it('chunks speech into timed 4-7 word subtitle cues and advances karaoke activeWordIdx monotonically', () => {
    const cues = buildSubtitleCuesFromSpeech(
      '**Bold markdown** [Link](https://sentaient.com) First sentence here. Second longer sentence splits cleanly into readable caption lines!',
      0.5,
      6.5
    );
    expect(cues.length).toBeGreaterThanOrEqual(2);
    expect(cues[0].startSec).toBeCloseTo(0.5, 2);
    expect(cues[cues.length - 1].endSec).toBeCloseTo(6.5, 2);

    for (const c of cues) {
      expect(c.text).not.toContain('**');
      expect(c.text).not.toContain('https://');
      expect(c.text.split(/\s+/).length).toBeLessThanOrEqual(6);
      expect(c.endSec).toBeGreaterThan(c.startSec);
    }

    // Active word index advances smoothly from word 0 to last word within cue
    const midCue = cues[cues.length - 1];
    const span = midCue.endSec - midCue.startSec;
    const early = getActiveSubtitleAtTime(cues, midCue.startSec + span * 0.05)!;
    const late = getActiveSubtitleAtTime(cues, midCue.startSec + span * 0.95)!;
    expect(early).not.toBeNull();
    expect(late).not.toBeNull();
    expect(late.activeWordIdx).toBeGreaterThanOrEqual(early.activeWordIdx);
  });

  it('performs immutable CapCut timeline operations (insert, move, trim, update, delete) within bounds', () => {
    const base = createClipProject({ durationSec: 8.0 });
    const snapshot = JSON.stringify(base);

    // Live-click emoji + timeline emoji insertion
    const withLive = insertEmojiOnTimeline(base, {
      emoji: '😂',
      label: 'Laugh',
      expressionId: 'laughing',
      startSec: 1.5,
      durationSec: 1.6,
      source: 'live-click',
    });
    expect(JSON.stringify(base)).toBe(snapshot); // immutable
    expect(withLive.emojis).toHaveLength(1);
    expect(withLive.emojis[0].source).toBe('live-click');

    const withPastEnd = insertEmojiOnTimeline(withLive, {
      emoji: '🔥',
      startSec: 99,
      durationSec: 2.0,
      source: 'timeline',
    });
    expect(withPastEnd.emojis).toHaveLength(2);
    expect(withPastEnd.emojis[1].endSec).toBeLessThanOrEqual(8.0);
    expect(withPastEnd.emojis[1].startSec).toBeLessThanOrEqual(7.75);

    // Move preserves duration and clamps to [0, durationSec]
    const liveId = withPastEnd.emojis[0].id;
    const movedEnd = moveTimelineItem(withPastEnd.emojis, liveId, 50, 8.0);
    const movedTarget = movedEnd.find((e) => e.id === liveId)!;
    expect(movedTarget.endSec).toBeCloseTo(8.0, 2);
    expect(movedTarget.startSec).toBeCloseTo(6.4, 2);

    const movedNeg = moveTimelineItem(withPastEnd.emojis, liveId, -5, 8.0);
    const movedNegTarget = movedNeg.find((e) => e.id === liveId)!;
    expect(movedNegTarget.startSec).toBe(0);
    expect(movedNegTarget.endSec).toBeCloseTo(1.6, 2);

    // Trim enforces minimum 0.25s span
    const trimmed = trimTimelineItem(withPastEnd.emojis, liveId, 3.0, 3.05, 8.0);
    const trimTarget = trimmed.find((e) => e.id === liveId)!;
    expect(trimTarget.endSec - trimTarget.startSec).toBeCloseTo(0.25, 2);

    // Add, update, and delete subtitle cue & emoji event
    const withSub = addSubtitleCue(withPastEnd, { text: 'Hello World', startSec: 1, endSec: 3 });
    expect(withSub.subtitles).toHaveLength(1);
    const subId = withSub.subtitles[0].id;
    const editedSub = updateSubtitleCue(withSub, subId, { text: 'Updated Caption', startSec: 1.2, endSec: 4.0 });
    expect(editedSub.subtitles[0].text).toBe('Updated Caption');

    const editedEmoji = updateEmojiEvent(editedSub, liveId, { xPct: 20, yPct: 30, animation: 'float' });
    expect(editedEmoji.emojis.find((e) => e.id === liveId)?.xPct).toBe(20);

    const deletedSub = deleteTimelineItem(editedEmoji, 'subtitles', subId);
    expect(deletedSub.subtitles).toHaveLength(0);
    const deletedEm = deleteTimelineItem(deletedSub, 'emojis', liveId);
    expect(deletedEm.emojis).toHaveLength(1);
  });

  it('computes finite animations across pop/float/bounce/pulse and exports valid SRT', () => {
    const animations: ClipEmojiAnimation[] = ['pop', 'float', 'bounce', 'pulse'];
    let proj = createClipProject({ durationSec: 10 });
    animations.forEach((anim, idx) => {
      proj = insertEmojiOnTimeline(proj, {
        emoji: CLIP_EMOJI_PALETTE[idx].emoji,
        startSec: 1.0,
        durationSec: 2.0,
        animation: anim,
      });
    });

    for (const t of [1.05, 1.5, 2.0, 2.9]) {
      const states = getActiveEmojisAtTime(proj.emojis, t);
      expect(states).toHaveLength(4);
      for (const st of states) {
        expect(Number.isFinite(st.opacity)).toBe(true);
        expect(st.opacity).toBeGreaterThanOrEqual(0);
        expect(st.opacity).toBeLessThanOrEqual(1);
        expect(Number.isFinite(st.scale)).toBe(true);
        expect(Number.isFinite(st.offsetY)).toBe(true);
      }
    }

    const withCues = addSubtitleCue(addSubtitleCue(proj, { text: 'First line', startSec: 0, endSec: 1.5 }), {
      text: 'Second line',
      startSec: 2.0,
      endSec: 4.25,
    });
    const srt = exportSubtitlesToSrt(withCues.subtitles);
    expect(srt).toContain('1\n00:00:00,000 --> 00:00:01,500\nFirst line');
    expect(srt).toContain('2\n00:00:02,000 --> 00:00:04,250\nSecond line');
  });

  it('round-trips Unicode peer-to-peer share URLs cleanly and manages saved Clips Inbox', () => {
    let proj = createClipProject({
      title: 'Launch Update 🚀',
      senderName: 'Elena & Maya ✨',
      avatarUrl: '/avatars/enterprise/business-female-02.glb',
      avatarName: 'Elena Rostova',
      voiceName: 'Erinome',
      durationSec: 5.5,
      aspectRatio: '9:16',
      subtitleStyle: 'kinetic',
    });
    proj = addSubtitleCue(proj, { text: 'Deploying Zero-Trust now! 🔐', startSec: 0, endSec: 2.5 });
    proj = insertEmojiOnTimeline(proj, { emoji: '🔥', label: 'Fire', startSec: 0.8, source: 'live-click' });

    const shareUrl = buildShareableClipUrl(proj, 'https://sentaient.com');
    expect(shareUrl.startsWith('https://sentaient.com/clip?c=')).toBe(true);
    const token = shareUrl.split('?c=')[1];
    const decoded = decodeShareableClipPayload(token);
    expect(decoded).not.toBeNull();
    expect(decoded!.senderName).toBe('Elena & Maya ✨');
    expect(decoded!.voiceName).toBe('Erinome');
    expect(decoded!.aspectRatio).toBe('9:16');
    expect(decoded!.subtitles[0].text).toBe('Deploying Zero-Trust now! 🔐');
    expect(decoded!.emojis[0].emoji).toBe('🔥');
    expect(decodeShareableClipPayload('%%%bad%%%')).toBeNull();

    saveClipToInbox(proj);
    expect(loadSavedClips()).toHaveLength(1);
    deleteSavedClip(proj.id);
    expect(loadSavedClips()).toHaveLength(0);
  });

  it('renders subtitles & emojis onto 2D compositor canvas only when enabled', () => {
    const dimsPortrait = getClipCanvasDimensions('9:16');
    expect(dimsPortrait).toEqual({ width: 720, height: 1280 });
    const dimsLandscape = getClipCanvasDimensions('16:9');
    expect(dimsLandscape).toEqual({ width: 1280, height: 720 });

    let proj = createClipProject({
      senderName: 'Richard',
      avatarName: 'CEO',
      durationSec: 4,
      showSubtitles: true,
      showEmojis: true,
      subtitleStyle: 'kinetic',
    });
    proj = addSubtitleCue(proj, { text: 'Quarter targets beat!', startSec: 0, endSec: 3 });
    proj = insertEmojiOnTimeline(proj, { emoji: '💯', startSec: 0.2, durationSec: 2.0 });

    const { ctx, fillTexts } = makeSpyCanvasContext();
    renderClipFrameToCanvas(ctx, null, proj, 1.0, dimsLandscape.width, dimsLandscape.height);
    expect(fillTexts).toContain('💯');
    expect(fillTexts).toContain('Quarter');
    expect(fillTexts).toContain('targets');
    expect(fillTexts).toContain('beat!');

    const mutedProj = { ...proj, showSubtitles: false, showEmojis: false };
    const spy2 = makeSpyCanvasContext();
    renderClipFrameToCanvas(spy2.ctx, null, mutedProj, 1.0, dimsLandscape.width, dimsLandscape.height);
    expect(spy2.fillTexts).not.toContain('💯');
    expect(spy2.fillTexts).not.toContain('Quarter');
  });

  it('exposes clipRecorder optionality toggle across sentAIent default, external client default, and embed configs', async () => {
    const widgetConfig: any = await import('../../../src/services/mayaWidgetConfig.js');
    expect(widgetConfig.SENTAIENT_SITE_DEFAULT_FEATURES.clipRecorder).toBe(true);
    expect(widgetConfig.EXTERNAL_CLIENT_DEFAULT_FEATURES.clipRecorder).toBe(false);

    const customExternal = widgetConfig.resolveWidgetConfig(
      { siteName: 'Partner Co', features: { clipRecorder: true, languageLearning: false } },
      { isExternalClient: true }
    );
    expect(customExternal.features.clipRecorder).toBe(true);
    expect(customExternal.features.languageLearning).toBe(false);

    const encoded = widgetConfig.encodeEmbedConfig(customExternal);
    const decoded = widgetConfig.decodeEmbedConfig(encoded);
    expect(decoded.features.clipRecorder).toBe(true);
    expect(decoded.features.languageLearning).toBe(false);
  });

  it('compiles director prompts and inline [tags] into timed avatar action cues and clean speech', () => {
    expect(CLIP_BODY_MOVEMENTS.length).toBeGreaterThanOrEqual(7);
    expect(CLIP_EXPRESSION_OPTIONS.length).toBeGreaterThanOrEqual(12);
    expect(DIRECTOR_PROMPT_PRESETS.length).toBeGreaterThanOrEqual(4);

    const rawScript =
      '[wave, happy] Welcome everyone! [thinking, thoughtful] Our autonomous platform scales globally [hands_on_hips, proud] every single day.';
    expect(stripScriptActionTags(rawScript)).toBe(
      'Welcome everyone! Our autonomous platform scales globally every single day.'
    );

    const inline = parseInlineScriptActions(rawScript);
    expect(inline.actions.length).toBeGreaterThanOrEqual(3);
    expect(inline.actions[0].movement).toBe('wave');
    expect(inline.actions[0].expression).toBe('happy');
    expect(inline.actions[1].movement).toBe('thinking');

    const compiled = compileDirectorPromptToStoryboard(
      'Wave happily at 0s, look amazed when saying "autonomous" with rocket, nod seriously at the end',
      'Welcome everyone! Watch our autonomous engine launch now.'
    );
    expect(compiled.cleanScript).toBe('Welcome everyone! Watch our autonomous engine launch now.');
    expect(compiled.actionCount).toBeGreaterThanOrEqual(2);
    expect(compiled.project.subtitles.length).toBeGreaterThan(0);
    expect(compiled.project.emojis.some((e) => e.emoji === '🚀')).toBe(true);
    expect(getActiveActionAtTime(compiled.project.actions, 0.2)).not.toBeNull();

    // 4th Actions track CRUD + URL persistence
    let manual = createClipProject({ durationSec: 8, recipientName: 'Jordan' });
    manual = addActionCue(manual, {
      startSec: 1.5,
      endSec: 3.5,
      expression: 'wink',
      movement: 'adjust_glasses',
      scriptPart: 'watch this detail',
    });
    expect(manual.actions).toHaveLength(1);
    const actId = manual.actions[0].id;
    manual = updateActionCue(manual, actId, { movement: 'namaste_bow', expression: 'happy' });
    expect(manual.actions[0].movement).toBe('namaste_bow');
    expect(getActiveActionAtTime(manual.actions, 2.0)?.movement).toBe('namaste_bow');

    const roundTripped = decodeShareableClipPayload(encodeShareableClipPayload(manual));
    expect(roundTripped?.recipientName).toBe('Jordan');
    expect(roundTripped?.actions).toHaveLength(1);
    expect(roundTripped?.actions[0].movement).toBe('namaste_bow');

    const afterDelete = deleteTimelineItem(manual, 'actions', actId);
    expect(afterDelete.actions).toHaveLength(0);
  });

  it('builds direct-to-user URLs and exports to all 11 major social platforms including Icebreaker with JS parity', async () => {
    expect(SOCIAL_EXPORT_PLATFORMS.length).toBe(11);
    const ids = SOCIAL_EXPORT_PLATFORMS.map((p) => p.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        'icebreaker',
        'tiktok',
        'instagram',
        'youtube',
        'x',
        'linkedin',
        'facebook',
        'whatsapp',
        'telegram',
        'reddit',
        'email',
      ])
    );

    const compiled = compileDirectorPromptToStoryboard(
      DIRECTOR_PROMPT_PRESETS[1].prompt,
      DIRECTOR_PROMPT_PRESETS[1].script
    );
    const directUrl = buildDirectUserShareUrl(compiled.project, 'Alex Rivera', 'https://sentaient.com');
    expect(directUrl).toContain('/clip?c=');
    expect(directUrl).toContain('&to=Alex%20Rivera');

    for (const plat of SOCIAL_EXPORT_PLATFORMS) {
      const exportUrl = buildSocialPlatformExportUrl(plat.id, compiled.project, directUrl, 'https://sentaient.com');
      expect(exportUrl.length).toBeGreaterThan(10);
    }

    const iceRes = await exportClipToSocialPlatform({
      platformId: 'icebreaker',
      project: compiled.project,
      shareUrl: directUrl,
      explicitOrigin: 'https://sentaient.com',
      openWindow: false,
    });
    expect(iceRes.platformId).toBe('icebreaker');
    expect(iceRes.handedOffToIcebreaker).toBe(true);
    expect(iceRes.url).toContain('https://sentaient.com/icebreaker/create-post?clip=');
    const stagedRaw = window.localStorage.getItem(ICEBREAKER_PENDING_CLIP_STORAGE_KEY);
    expect(stagedRaw).toBeTruthy();
    const stagedParsed = JSON.parse(stagedRaw!);
    expect(stagedParsed.shareUrl).toBe(directUrl);
    expect(stagedParsed.project.actions.length).toBeGreaterThan(0);

    // Verify 1:1 parity against src/services/mayaClipStudio.js
    const jsStudio: any = await import('../../../src/services/mayaClipStudio.js');
    expect(jsStudio.SOCIAL_EXPORT_PLATFORMS.length).toBe(SOCIAL_EXPORT_PLATFORMS.length);
    const jsCompiled = jsStudio.compileDirectorPromptToStoryboard(
      'Wave happily at 0s then nod at the end',
      'Hello from sentAIent widget!'
    );
    expect(jsCompiled.actions?.length ?? jsCompiled.actionCount).toBeGreaterThanOrEqual(2);
    const jsIce = await jsStudio.exportClipToSocialPlatform({
      platformId: 'icebreaker',
      project: jsCompiled.project,
      explicitOrigin: 'https://sentaient.com',
      openWindow: false,
    });
    expect(jsIce.handedOffToIcebreaker).toBe(true);
    expect(jsIce.url).toContain('/icebreaker/create-post?clip=');
  });

  it('supports full CapCut editing primitives (trim, speed, mute, split, duplicate, sync, lanes) with JS parity', async () => {
    let proj = createClipProject({
      durationSec: 10,
      script: '[wave, happy] Hello world this is an extended talking avatar demo.',
      subtitlePosition: 'top',
      subtitleScale: 1.3,
    });
    proj = addActionCue(proj, { startSec: 0, endSec: 3, expression: 'happy', movement: 'wave' });
    proj = addActionCue(proj, { startSec: 1.5, endSec: 4, expression: 'thinking', movement: 'thinking' });
    proj = insertEmojiOnTimeline(proj, { emoji: '🚀', startSec: 1, durationSec: 2 });

    // Non-overlapping lane assignment for overlapping action blocks
    const laneLayout = assignTimelineLanes(proj.actions);
    expect(laneLayout.laneCount).toBe(2);
    expect(laneLayout.lanes[proj.actions[0].id]).toBe(0);
    expect(laneLayout.lanes[proj.actions[1].id]).toBe(1);

    // Sync subtitles from script strips [tags] while preserving actions & emojis
    proj = syncSubtitlesFromScript(proj);
    expect(proj.subtitles.length).toBeGreaterThanOrEqual(1);
    expect(proj.subtitles[0].text).not.toContain('[wave');
    expect(proj.actions).toHaveLength(2);
    expect(proj.emojis).toHaveLength(1);

    // Trim, speed, mute bounds
    proj = updateClipTrimAndSpeed(proj, {
      durationSec: 8,
      trimStartSec: 1.0,
      trimEndSec: 7.0,
      playbackRate: 1.5,
      audioMuted: true,
    });
    expect(proj.trimStartSec).toBe(1);
    expect(proj.trimEndSec).toBe(7);
    expect(proj.playbackRate).toBe(1.5);
    expect(proj.audioMuted).toBe(true);

    // Split a subtitle cue into 2 word-aligned cues
    proj = addSubtitleCue(proj, { text: 'First half and second half words', startSec: 1, endSec: 5 });
    const longCue = proj.subtitles[proj.subtitles.length - 1];
    const beforeSplitCount = proj.subtitles.length;
    proj = splitSubtitleCueAtTime(proj, longCue.id, 3.0);
    expect(proj.subtitles.length).toBe(beforeSplitCount + 1);

    // Duplicate across all 3 tracks
    proj = duplicateTimelineItem(proj, 'subtitles', proj.subtitles[0].id);
    proj = duplicateTimelineItem(proj, 'emojis', proj.emojis[0].id);
    proj = duplicateTimelineItem(proj, 'actions', proj.actions[0].id);
    expect(proj.subtitles.length).toBe(beforeSplitCount + 2);
    expect(proj.emojis).toHaveLength(2);
    expect(proj.actions).toHaveLength(3);

    // URL encode/decode preserves trim/speed/mute/position/scale
    const roundTripped = decodeShareableClipPayload(encodeShareableClipPayload(proj));
    expect(roundTripped?.trimStartSec).toBe(1);
    expect(roundTripped?.trimEndSec).toBe(7);
    expect(roundTripped?.playbackRate).toBe(1.5);
    expect(roundTripped?.audioMuted).toBe(true);
    expect(roundTripped?.subtitlePosition).toBe('top');
    expect(roundTripped?.subtitleScale).toBe(1.3);

    // Render top/middle/bottom subtitles onto canvas without errors
    const { ctx, fillTexts } = makeSpyCanvasContext();
    renderClipFrameToCanvas(ctx, null, proj, 1.5, 1280, 720);
    expect(fillTexts.length).toBeGreaterThan(0);

    // 1:1 parity in src/services/mayaClipStudio.js
    const jsStudio: any = await import('../../../src/services/mayaClipStudio.js');
    let jsProj = jsStudio.createClipProject({
      durationSec: 8,
      script: '[wave] Testing JS full editor primitives right now.',
    });
    jsProj = jsStudio.syncSubtitlesFromScript(jsProj);
    jsProj = jsStudio.updateClipTrimAndSpeed(jsProj, { trimStartSec: 0.5, trimEndSec: 6.5, playbackRate: 1.25 });
    jsProj = jsStudio.duplicateTimelineItem(jsProj, 'subtitles', jsProj.subtitles[0].id);
    expect(jsProj.trimStartSec).toBe(0.5);
    expect(jsProj.playbackRate).toBe(1.25);
    expect(jsProj.subtitles.length).toBeGreaterThanOrEqual(2);
    const jsLanes = jsStudio.assignTimelineLanes(proj.actions);
    expect(jsLanes.laneCount).toBe(2);
  });

  it('transforms stiff scripts into natural conversational speech across vibes with JS parity', async () => {
    expect(CLIP_SCRIPT_VIBES.map((v) => v.id)).toEqual(['casual', 'hype', 'warm', 'direct']);
    expect(CONVERSATIONAL_VOICE_STYLE_PROMPT.toLowerCase()).toContain('casual');

    const stiff = '[wave, happy] Hello everyone! I am going to utilize this in order to assist you. We cannot fail.';
    const casual = conversationalizeScript(stiff, 'casual');
    expect(casual).toContain('[wave, happy]');
    expect(casual.toLowerCase()).toContain('hey everyone');
    expect(casual).toContain("I'm gonna use");
    expect(casual).toContain("can't");
    expect(casual).not.toContain('in order to');

    const direct = conversationalizeScript('We will not delay your onboarding.', 'direct');
    expect(direct.startsWith('Real quick —')).toBe(true);
    expect(direct).toContain("won't");

    for (const preset of DIRECTOR_PROMPT_PRESETS) {
      expect(preset.script).not.toContain('Here is your 10-second brief');
      expect(preset.script).not.toContain('Could not have done');
    }

    const jsStudio: any = await import('../../../src/services/mayaClipStudio.js');
    expect(jsStudio.CLIP_SCRIPT_VIBES).toHaveLength(4);
    expect(jsStudio.conversationalizeScript(stiff, 'hype')).toBe(conversationalizeScript(stiff, 'hype'));
  });

  it('assigns unique clip IDs across repeated takes and increments saveClipToInbox cleanly', async () => {
    const take1 = createClipProject({ title: 'Take 1', script: 'Hey first take!' });
    saveClipToInbox(take1);
    const { id: _prevId, createdAt: _prevCreated, ...rest } = take1;
    const take2 = createClipProject({ ...rest, title: 'Take 2', script: 'Hey second take!' });
    expect(take2.id).not.toBe(take1.id);
    const inboxAfterSecond = saveClipToInbox(take2);
    expect(inboxAfterSecond).toHaveLength(2);
    expect(loadSavedClips().map((c) => c.id)).toEqual([take2.id, take1.id]);

    const jsStudio: any = await import('../../../src/services/mayaClipStudio.js');
    const jsTake = jsStudio.createClipProject({ ...rest, title: 'JS Take 3', script: 'Third take!' });
    expect(jsTake.id).not.toBe(take1.id);
    expect(jsStudio.saveClipToInbox(jsTake)).toHaveLength(3);
  });

  it('preserves broadcast lower-thirds, watermarks, CTA banners, progress bar, and backdrops across TS/JS', async () => {
    const broadcastProj = createClipProject({
      title: 'Broadcast Launch',
      avatarRole: 'spokesperson',
      channelId: 'social_landscape',
      templateId: 'mkt_brand_origin',
      brandName: 'sentAIent',
      lowerThirdTitle: 'Victoria Vance',
      lowerThirdSubtitle: 'Chief Operating Officer',
      showLowerThird: true,
      ctaBannerText: 'Book Demo',
      showCtaBanner: true,
      showProgressBar: true,
      sceneBackdrop: 'emerald-lux',
      subtitles: [{ id: 's1', text: 'Broadcasting cleanly!', startSec: 0, endSec: 3 }],
    });

    const decoded = decodeShareableClipPayload(encodeShareableClipPayload(broadcastProj));
    expect(decoded?.brandName).toBe('sentAIent');
    expect(decoded?.lowerThirdTitle).toBe('Victoria Vance');
    expect(decoded?.lowerThirdSubtitle).toBe('Chief Operating Officer');
    expect(decoded?.showLowerThird).toBe(true);
    expect(decoded?.ctaBannerText).toBe('Book Demo');
    expect(decoded?.showCtaBanner).toBe(true);
    expect(decoded?.showProgressBar).toBe(true);
    expect(decoded?.sceneBackdrop).toBe('emerald-lux');
    expect(decoded?.avatarRole).toBe('spokesperson');

    const { ctx, fillTexts } = makeSpyCanvasContext();
    renderClipFrameToCanvas(ctx, null, broadcastProj, 1.2, 1280, 720);
    expect(fillTexts).toContain('SENTAIENT');
    expect(fillTexts).toContain('Victoria Vance');
    expect(fillTexts).toContain('Chief Operating Officer');
    expect(fillTexts.some((t) => t.includes('Book Demo'))).toBe(true);

    const jsStudio: any = await import('../../../src/services/mayaClipStudio.js');
    const jsSpy = makeSpyCanvasContext();
    const jsProj = jsStudio.createClipProject(broadcastProj);
    jsStudio.renderClipFrameToCanvas(jsSpy.ctx, null, jsProj, 1.2, 1280, 720);
    expect(jsSpy.fillTexts).toContain('SENTAIENT');
    expect(jsSpy.fillTexts).toContain('Victoria Vance');
  });

  it('supports all 10 studio tones non-destructively across transitions, email subjects, and prompt compilation with JS parity', async () => {
    expect(CLIP_SCRIPT_TONES).toHaveLength(10);
    expect(CLIP_SCRIPT_TONES.map((t) => t.id)).toEqual([
      'original',
      'casual',
      'professional',
      'executive',
      'hype',
      'warm',
      'direct',
      'playful',
      'empathetic',
      'luxury',
    ]);

    const source =
      '[wave, happy] Hello everyone! In order to help your team scale faster, we are launching our automated outreach engine today.';

    // Switching through multiple tones in sequence from source should preserve tags & never double-stack openers
    let rolling = source;
    const toneSequence = [
      'casual',
      'professional',
      'executive',
      'hype',
      'warm',
      'direct',
      'playful',
      'empathetic',
      'luxury',
      'original',
    ] as const;

    const jsStudio: any = await import('../../../src/services/mayaClipStudio.js');
    expect(jsStudio.CLIP_SCRIPT_TONES).toHaveLength(CLIP_SCRIPT_TONES.length);

    for (const toneId of toneSequence) {
      const fromSource = applyScriptTone(source, toneId);
      const fromRolling = applyScriptTone(rolling, toneId);
      rolling = toneId === 'original' ? source : fromRolling;

      expect(fromSource.startsWith('[wave, happy]')).toBe(true);
      expect(fromSource).not.toMatch(/No fluff:\s*No fluff:/i);
      expect(fromSource).not.toMatch(/Honestly,\s*Honestly,/i);
      expect(fromSource).not.toMatch(/Quick summary —\s*Quick summary —/i);
      expect(jsStudio.applyScriptTone(source, toneId)).toBe(fromSource);
      expect(getToneVoiceStylePrompt(toneId).length).toBeGreaterThan(20);
      expect(jsStudio.getToneVoiceStylePrompt(toneId)).toBe(getToneVoiceStylePrompt(toneId));
    }

    expect(applyScriptTone(source, 'casual')).toContain("we're");
    expect(applyScriptTone("[nod] Wait — we're gonna ship it today.", 'professional')).toContain('we are going to');
    expect(applyScriptTone(source, 'original')).toBe(source);

    expect(applyToneToEmailSubject('Product update for {{company}}', 'executive')).toBe(
      '[Briefing] Product update for {{company}}'
    );
    expect(applyToneToEmailSubject('Product update', 'direct')).toBe('Quick note: Product update');
    expect(applyToneToEmailSubject('Product update', 'original')).toBe('Product update');
    expect(jsStudio.applyToneToEmailSubject('Product update', 'executive')).toBe(
      applyToneToEmailSubject('Product update', 'executive')
    );

    expect(detectToneFromPrompt('Brief the CEO and boardroom stakeholders on Q4 ROI')).toBe('executive');
    expect(detectToneFromPrompt('Make it super hype and viral for TikTok')).toBe('hype');
    expect(jsStudio.detectToneFromPrompt('Warm birthday gratitude wish for our customer')).toBe('warm');

    // Drafting a new script via forceGenerateScript uses explicit tone or prompt-detected tone
    const compiledExplicit = compileDirectorPromptToStoryboard(
      'Announce our Q4 enterprise security release to clients',
      source,
      undefined,
      'executive',
      { forceGenerateScript: true }
    );
    expect(compiledExplicit.project.scriptTone).toBe('executive');
    expect(compiledExplicit.project.script).not.toBe(source);
    expect(compiledExplicit.project.script.length).toBeGreaterThan(20);
    expect(compiledExplicit.project.subtitles.length).toBeGreaterThan(0);

    const compiledAuto = compileDirectorPromptToStoryboard(
      'Give a heartfelt customer thank you after a milestone renewal',
      '',
      undefined,
      undefined,
      { forceGenerateScript: true }
    );
    expect(compiledAuto.project.scriptTone).toBe('warm');

    const jsCompiled = jsStudio.compileDirectorPromptToStoryboard(
      'Announce our Q4 enterprise security release to clients',
      source,
      undefined,
      'executive',
      { forceGenerateScript: true }
    );
    expect(jsCompiled.project.scriptTone).toBe(compiledExplicit.project.scriptTone);
    expect(jsCompiled.project.script).toBe(compiledExplicit.project.script);
  });
});
