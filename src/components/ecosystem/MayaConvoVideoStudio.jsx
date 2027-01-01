import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clapperboard,
  Download,
  Film,
  Layers,
  Loader2,
  Palette,
  Pause,
  Play,
  RefreshCw,
  Rocket,
  Send,
  Shirt,
  Shuffle,
  Sliders,
  Smile,
  Sparkles,
  Subtitles,
  UserCheck,
  Volume2,
  Wand2,
} from 'lucide-react';
import { notify } from '../../utils/notify';
import MayaWardrobeCustomizerPanel from './MayaWardrobeCustomizerPanel';
import { MAYA_AVATAR_PRESETS, MAYA_VOICES, getMayaAvatarPreset } from '../../services/mayaEngine';
import {
  loadAvatarCustomizationForId,
  saveAvatarCustomizationForId,
} from '../../services/mayaAvatarCustomization';
import {
  CLIP_BODY_MOVEMENTS,
  CLIP_EMOJI_PALETTE,
  CLIP_EXPRESSION_OPTIONS,
  CLIP_SCRIPT_TONES,
  applyScriptTone,
  createClipProject,
  exportSubtitlesToSrt,
  getClipCanvasDimensions,
  renderClipFrameToCanvas,
  saveClipToInbox,
  syncSubtitlesFromScript,
  triggerBlobDownload,
} from '../../services/mayaClipStudio';
import {
  SOCIAL_DIRECT_PLATFORMS,
  STUDIO_QUICK_WARDROBE_LOOKS,
  VIDEO_DESIGN_AESTHETICS,
  VIDEO_REMIX_RECIPES,
  buildPlatformSocialPostCopy,
  compileConversationToAutoEditedProject,
  getVideoAestheticById,
  publishVideoToSocialPlatforms,
  remixVideoProject,
  renderAutoEditedVideoOffline,
} from '../../services/mayaConvoVideoDirector';
import { extractVisualAssetsFromMessages } from '../../services/mayaRichVisuals';
import {
  AVATAR_TALENT_ROLES,
  enqueueAutopilotAvatarCampaign,
  generateAbHookVariants,
  getTalentRoleById,
  stageClipForAutopilot,
} from '../../services/clipStudioLibrary';
import { enrichClipWithCatalogMeta, saveEnrichedClipToInbox } from '../../services/mayaClipCatalogDirector';
import {
  AUTOPILOT_DRIP_PRESETS,
  buildAutopilotDripSchedule,
  dispatchToAutopilotEngine,
} from '../../services/autopilotBridge';
import {
  buildAutopilotCastPayloadFromWorldPerson,
  getAllWorldPeople,
  loadMayaWorldsState,
  stageWorldCastForAutopilot,
} from '../../services/mayaWorlds';
import { architectPersonalityWithAI } from '../../services/mayaPersonalityArchitect';

const ASPECT_OPTIONS = ['9:16', '16:9', '1:1'];
const LAYOUT_OPTIONS = [
  { id: 'split_screen', label: 'Split Visual + Maya' },
  { id: 'pip_visual', label: 'Visual + PiP Maya' },
  { id: 'avatar_full', label: 'Full Stage Maya' },
];

export default function MayaConvoVideoStudio({
  conversations = [],
  selectedConvId = '',
  onSelectConvId,
  initialSelectedIndices = null,
  brandName = 'sentAIent',
  isExternalClient = false,
  avatarUrl = '/avatars/vrm1-sample.vrm',
  avatarCustomization = null,
  onChangeAvatarUrl,
  onChangeAvatarCustomization,
  onTriggerExpression,
  onTriggerMovement,
  onPreviewSpeak,
  onOpenInCapCutTimeline,
  onRecordedPublish,
  compact = false,
}) {
  const activeConv = useMemo(
    () => conversations.find((c) => c.id === selectedConvId) || conversations[0] || null,
    [conversations, selectedConvId]
  );

  const convMessages = useMemo(() => activeConv?.messages || [], [activeConv]);

  const [selectedIndices, setSelectedIndices] = useState(() => {
    if (Array.isArray(initialSelectedIndices) && initialSelectedIndices.length > 0) {
      return initialSelectedIndices;
    }
    return convMessages.map((_, idx) => idx);
  });

  useEffect(() => {
    if (Array.isArray(initialSelectedIndices) && initialSelectedIndices.length > 0) {
      setSelectedIndices(initialSelectedIndices.filter((n) => n >= 0 && n < convMessages.length));
    } else {
      setSelectedIndices(convMessages.map((_, idx) => idx));
    }
  }, [activeConv?.id, convMessages.length, initialSelectedIndices]);

  const detectedVisuals = useMemo(
    () => extractVisualAssetsFromMessages(convMessages, selectedIndices),
    [convMessages, selectedIndices]
  );
  const [excludedVisualIds, setExcludedVisualIds] = useState([]);

  const [aestheticId, setAestheticId] = useState('cyber_keynote');
  const [toneId, setToneId] = useState('casual');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [layoutMode, setLayoutMode] = useState('split_screen');
  const [studioTab, setStudioTab] = useState('script_tone');
  const [showFullWardrobe, setShowFullWardrobe] = useState(false);

  const [project, setProject] = useState(() =>
    compileConversationToAutoEditedProject(activeConv || { messages: [] }, {
      selectedMessageIndices: selectedIndices,
      excludedVisualIds,
      aestheticId,
      toneId,
      aspectRatio,
      layoutMode,
      brandName,
      avatarUrl,
      avatarCustomization:
        avatarCustomization ||
        loadAvatarCustomizationForId(avatarUrl, getMayaAvatarPreset(avatarUrl)?.defaultCustomization),
    })
  );
  const [remixHistory, setRemixHistory] = useState(() => [project]);

  const [selectedPlatforms, setSelectedPlatforms] = useState(['icebreaker', 'linkedin', 'x']);
  const [previewPlatformId, setPreviewPlatformId] = useState('icebreaker');
  const [customCaptions, setCustomCaptions] = useState({});
  const [isPlaying, setIsPlaying] = useState(false);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [renderPct, setRenderPct] = useState(0);
  const [renderedVideoBlob, setRenderedVideoBlob] = useState(null);
  const [publishSummary, setPublishSummary] = useState(null);
  const [apRoleId, setApRoleId] = useState('spokesperson');
  const [apDripPresetId, setApDripPresetId] = useState('flash_social_blitz');
  const worldCastList = useMemo(() => getAllWorldPeople(loadMayaWorldsState()), []);
  const [selectedWorldPersonId, setSelectedWorldPersonId] = useState('');
  const [nlStyleTweak, setNlStyleTweak] = useState('');
  const [nlStyleBusy, setNlStyleBusy] = useState(false);
  const [nlStyleNote, setNlStyleNote] = useState('');
  const [apIncludeAbPack, setApIncludeAbPack] = useState(true);
  const [apScheduledAt, setApScheduledAt] = useState('');
  const [isDispatchingAutopilot, setIsDispatchingAutopilot] = useState(false);
  const [autopilotReceipt, setAutopilotReceipt] = useState(null);

  const apHooks = useMemo(
    () =>
      generateAbHookVariants(
        project.script || project.title,
        apRoleId,
        { brand: brandName || 'sentAIent', product: project.title, recipient: project.recipientName || 'friend' },
        project.scriptTone || toneId
      ),
    [project.script, project.title, project.recipientName, project.scriptTone, apRoleId, brandName, toneId]
  );

  const apDripPreview = useMemo(
    () => buildAutopilotDripSchedule(project, apDripPresetId, { scheduledAt: apScheduledAt || null }),
    [project, apDripPresetId, apScheduledAt]
  );

  const previewCanvasRef = useRef(null);
  const imageCacheRef = useRef(new Map());

  const recompileFromSelections = (overrides = {}) => {
    const nextAes = overrides.aestheticId || aestheticId;
    const nextTone = overrides.toneId || toneId;
    const nextRatio = overrides.aspectRatio || aspectRatio;
    const nextLayout = overrides.layoutMode || layoutMode;
    const nextIndices = overrides.selectedIndices || selectedIndices;
    const nextExcluded = overrides.excludedVisualIds || excludedVisualIds;

    const compiled = compileConversationToAutoEditedProject(activeConv || { messages: [] }, {
      selectedMessageIndices: nextIndices,
      excludedVisualIds: nextExcluded,
      aestheticId: nextAes,
      toneId: nextTone,
      aspectRatio: nextRatio,
      layoutMode: nextLayout,
      brandName,
      avatarUrl: project.avatarUrl || avatarUrl,
      voiceName: project.voiceName,
      playbackRate: project.playbackRate,
      avatarCustomization: project.avatarCustomization || avatarCustomization,
      ctaBannerText: project.ctaBannerText,
    });
    setProject(compiled);
    setRemixHistory((prev) => [compiled, ...prev.slice(0, 7)]);
    setRenderedVideoBlob(null);
    setPlayheadSec(0);
  };

  // Re-compile automatically when conversation or selection changes intentionally
  useEffect(() => {
    if (!activeConv) return;
    const compiled = compileConversationToAutoEditedProject(activeConv, {
      selectedMessageIndices: selectedIndices,
      excludedVisualIds,
      aestheticId,
      toneId,
      aspectRatio,
      layoutMode,
      brandName,
      avatarUrl: project?.avatarUrl || avatarUrl,
      avatarCustomization: project?.avatarCustomization || avatarCustomization,
    });
    setProject(compiled);
    setRemixHistory([compiled]);
    setPlayheadSec(0);
    setRenderedVideoBlob(null);
  }, [activeConv?.id, selectedIndices.join(','), excludedVisualIds.join(',')]);

  // Preload screenshot assets for preview canvas
  useEffect(() => {
    const shots = (project.visualInserts || [])
      .map((ins) => ins?.asset)
      .filter((a) => a?.kind === 'screenshot' && a?.payload?.src);
    shots.forEach((s) => {
      if (imageCacheRef.current.has(s.payload.src)) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        imageCacheRef.current.set(s.payload.src, img);
      };
      img.src = s.payload.src;
    });
  }, [project.visualInserts]);

  // Playback ticker
  useEffect(() => {
    if (!isPlaying) return undefined;
    let raf = 0;
    let lastMs = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.1, (now - lastMs) / 1000) * (project.playbackRate || 1);
      lastMs = now;
      setPlayheadSec((prev) => {
        const next = prev + dt;
        return next >= (project.trimEndSec || project.durationSec) ? 0 : next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, project.playbackRate, project.trimEndSec, project.durationSec]);

  // Render live animated canvas preview frame
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const dims = getClipCanvasDimensions(project.aspectRatio);
    const scale = 0.5;
    canvas.width = Math.round(dims.width * scale);
    canvas.height = Math.round(dims.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderClipFrameToCanvas(ctx, null, project, playheadSec, canvas.width, canvas.height, {
      imageCache: imageCacheRef.current,
    });
  }, [project, playheadSec]);

  const applyProjectUpdate = (patchOrFn) => {
    setProject((prev) => {
      const next = typeof patchOrFn === 'function' ? patchOrFn(prev) : createClipProject({ ...prev, ...patchOrFn });
      return next;
    });
    setRenderedVideoBlob(null);
  };

  const handleSelectAesthetic = (id) => {
    const aes = getVideoAestheticById(id);
    setAestheticId(id);
    setToneId(aes.defaultTone || toneId);
    setLayoutMode(aes.defaultLayout || layoutMode);
    const rawBase = project.baseScript !== undefined ? project.baseScript : project.script;
    const nextScript = applyScriptTone(rawBase, aes.defaultTone || toneId);
    let next = createClipProject({
      ...project,
      aestheticId: aes.id,
      sceneBackdrop: aes.sceneBackdrop,
      subtitleStyle: aes.subtitleStyle,
      layoutMode: aes.defaultLayout || layoutMode,
      scriptTone: aes.defaultTone || toneId,
      baseScript: rawBase,
      script: nextScript,
      lowerThirdSubtitle: `${aes.name} • Remix`,
    });
    next = syncSubtitlesFromScript(next, nextScript);
    setProject(next);
    setRenderedVideoBlob(null);
  };

  const handleRemix = (recipeId) => {
    const remixed = remixVideoProject(project, recipeId, { avatarRoster: MAYA_AVATAR_PRESETS });
    setProject(remixed);
    setAestheticId(remixed.aestheticId || aestheticId);
    setToneId(remixed.scriptTone || toneId);
    setAspectRatio(remixed.aspectRatio);
    setLayoutMode(remixed.layoutMode || 'split_screen');
    setRemixHistory((prev) => [remixed, ...prev.slice(0, 7)]);
    setRenderedVideoBlob(null);
    setPlayheadSec(0);
    if (remixed.avatarUrl && onChangeAvatarUrl && remixed.avatarUrl !== avatarUrl) {
      onChangeAvatarUrl(remixed.avatarUrl);
    }
    if (remixed.avatarCustomization && onChangeAvatarCustomization) {
      onChangeAvatarCustomization(remixed.avatarCustomization);
    }
    const firstAct = remixed.actions?.[0];
    if (firstAct?.expression) onTriggerExpression?.(firstAct.expression);
    if (firstAct?.movement) onTriggerMovement?.(firstAct.movement);
    notify({ message: `Remixed: ${remixed.remixMeta?.label || recipeId}`, tone: 'success' });
  };

  const handleApplyWardrobeLook = (look) => {
    const merged = { ...(project.avatarCustomization || avatarCustomization || {}), ...look.patch };
    saveAvatarCustomizationForId(project.avatarUrl || avatarUrl, merged);
    onChangeAvatarCustomization?.(merged);
    applyProjectUpdate({ avatarCustomization: merged });
    onTriggerMovement?.('adjust_glasses');
    notify({ message: `Applied wardrobe: ${look.label}`, tone: 'success' });
  };

  const handleToggleTurn = (idx) => {
    setSelectedIndices((prev) => {
      if (prev.includes(idx)) {
        if (prev.length <= 1) return prev;
        return prev.filter((n) => n !== idx);
      }
      return [...prev, idx].sort((a, b) => a - b);
    });
  };

  const handleQuickTurnPreset = (preset) => {
    if (preset === 'all') {
      setSelectedIndices(convMessages.map((_, i) => i));
    } else if (preset === 'last_exchange') {
      const lastTwo = convMessages.length >= 2 ? [convMessages.length - 2, convMessages.length - 1] : [0];
      setSelectedIndices(lastTwo.filter((n) => n >= 0 && n < convMessages.length));
    } else if (preset === 'visuals_only') {
      const allAssets = extractVisualAssetsFromMessages(convMessages, null);
      const visIndices = Array.from(
        new Set(allAssets.filter((a) => a.kind !== 'chat_card').map((a) => a.messageIndex))
      );
      if (visIndices.length > 0) {
        const expanded = Array.from(
          new Set(visIndices.flatMap((idx) => (idx > 0 ? [idx - 1, idx] : [idx])))
        ).sort((a, b) => a - b);
        setSelectedIndices(expanded);
      } else {
        setSelectedIndices(convMessages.map((_, i) => i));
      }
    }
  };

  const handleGenerateAndPublish = async () => {
    if (selectedPlatforms.length === 0) {
      notify({ message: 'Select at least one platform to publish to.', tone: 'error' });
      return;
    }
    setIsGeneratingVideo(true);
    setRenderPct(8);
    setPublishSummary(null);
    try {
      const blob =
        renderedVideoBlob ||
        (await renderAutoEditedVideoOffline({
          project,
          onProgress: (p) => setRenderPct(p),
        }));
      setRenderedVideoBlob(blob);

      const enriched = enrichClipWithCatalogMeta(project);
      saveEnrichedClipToInbox(enriched);
      saveClipToInbox(enriched);
      if (!isExternalClient) {
        const chId = selectedPlatforms.includes('icebreaker') ? 'icebreaker' : 'social_short';
        stageClipForAutopilot({
          project: enriched,
          brand: brandName,
          campaignTitle: enriched.title,
          roleId: 'spokesperson',
          channelId: chId,
        });
        enqueueAutopilotAvatarCampaign({
          status: 'draft',
          title: enriched.title,
          brand: brandName,
          avatarName: enriched.avatarName,
          avatarUrl: enriched.avatarUrl,
          roleId: 'spokesperson',
          channelId: chId,
          aspectRatio: enriched.aspectRatio,
          script: enriched.script,
          emailSubject: `${enriched.title} — Social Video Recap`,
          shareUrl: 'https://sentaient.com',
          hasVideoBlob: Boolean(blob),
          projectSnapshot: enriched,
        });
      }

      const publishRes = await publishVideoToSocialPlatforms({
        platforms: selectedPlatforms,
        project: enriched,
        videoBlob: blob,
        customCaptions,
        openWindows: true,
      });

      setPublishSummary(publishRes);
      onRecordedPublish?.(activeConv?.id, selectedPlatforms.join(', '));
      notify({
        message: `Auto-edited video ready & dispatched to ${publishRes.results.length} platform(s)!`,
        tone: 'success',
      });
    } catch (err) {
      notify({ message: err?.message || 'Video publish encountered an issue', tone: 'error' });
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  const handleDownloadVideo = async () => {
    setIsGeneratingVideo(true);
    setRenderPct(10);
    try {
      const blob =
        renderedVideoBlob ||
        (await renderAutoEditedVideoOffline({
          project,
          onProgress: (p) => setRenderPct(p),
        }));
      setRenderedVideoBlob(blob);
      const slug = project.title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'maya_convo_video';
      triggerBlobDownload(blob, `${slug}_${project.aestheticId || 'studio'}.webm`);
      notify({ message: 'Downloaded auto-edited .webm video!', tone: 'success' });
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  const activeCaptionPreview =
    customCaptions[previewPlatformId] ?? buildPlatformSocialPostCopy(project, previewPlatformId);

  return (
    <div data-testid="maya-convo-video-studio" className="space-y-3 text-xs">
      {/* 1. Conversation Segment & Visual Picker */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Clapperboard className="w-3.5 h-3.5 text-cyan-300" />
            <span className="font-mono font-bold text-white text-[11px] uppercase">
              Conversation → Auto-Edited Video
            </span>
          </div>
          {conversations.length > 0 && (
            <select
              aria-label="Source Conversation"
              value={activeConv?.id || ''}
              onChange={(e) => onSelectConvId?.(e.target.value)}
              className="max-w-[200px] px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-white"
            >
              {conversations.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title || 'Session'} ({c.messages?.length || 0} msgs)
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap gap-1">
          {[
            ['all', 'Full Convo'],
            ['last_exchange', 'Last Exchange'],
            ['visuals_only', 'Charts/Tables/Screens Only'],
          ].map(([pid, label]) => (
            <button
              key={pid}
              type="button"
              onClick={() => handleQuickTurnPreset(pid)}
              className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-mono text-cyan-200 cursor-pointer"
            >
              {label}
            </button>
          ))}
        </div>

        {convMessages.length > 0 && (
          <div className="max-h-24 overflow-y-auto space-y-1 pr-1">
            {convMessages.map((m, idx) => {
              const checked = selectedIndices.includes(idx);
              const snippet = String(m.text ?? m.content ?? '').replace(/\s+/g, ' ').slice(0, 72);
              return (
                <label
                  key={idx}
                  className={`flex items-center gap-2 px-2 py-1 rounded-lg border cursor-pointer text-[10px] ${
                    checked
                      ? 'bg-cyan-500/15 border-cyan-400/40 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggleTurn(idx)}
                    className="accent-cyan-400"
                  />
                  <span className="font-mono font-bold uppercase text-cyan-300 shrink-0">
                    {m.role === 'user' ? 'You' : 'Maya'}
                  </span>
                  <span className="truncate">{snippet || '[Attachment]'}</span>
                </label>
              );
            })}
          </div>
        )}

        {/* Detected visual assets toggles */}
        <div className="space-y-1">
          <div className="text-[10px] font-mono text-slate-400">
            Included Visuals ({(project.visualInserts || []).length}):
          </div>
          <div className="flex flex-wrap gap-1.5" data-testid="video-studio-visual-pills">
            {detectedVisuals.map((vis) => {
              const excluded = excludedVisualIds.includes(vis.id);
              const icon =
                vis.kind === 'chart'
                  ? '📊'
                  : vis.kind === 'table'
                  ? '📋'
                  : vis.kind === 'screenshot'
                  ? '🖼️'
                  : '💬';
              return (
                <button
                  key={vis.id}
                  type="button"
                  onClick={() =>
                    setExcludedVisualIds((prev) =>
                      prev.includes(vis.id) ? prev.filter((id) => id !== vis.id) : [...prev, vis.id]
                    )
                  }
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-mono cursor-pointer transition ${
                    excluded
                      ? 'bg-slate-950 border-slate-800 text-slate-500 line-through'
                      : 'bg-indigo-500/20 border-indigo-400/50 text-indigo-100'
                  }`}
                >
                  {icon} {vis.title.slice(0, 26)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. Live Animated Canvas Preview + Aesthetic & Remix Bar */}
      <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'}`}>
        <div className={compact ? '' : 'lg:col-span-5'}>
          <div className="rounded-xl border border-cyan-500/30 bg-slate-950 p-2 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
              <span className="text-cyan-300 font-bold">
                LIVE STUDIO PREVIEW • {project.aspectRatio}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-white/10 text-slate-200">
                v{project.remixMeta?.version || 1}
              </span>
            </div>

            <div className="w-full flex justify-center bg-black/50 rounded-lg overflow-hidden p-1.5">
              <canvas
                ref={previewCanvasRef}
                data-testid="convo-video-preview-canvas"
                className="max-h-56 w-auto max-w-full rounded-lg border border-white/10"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying((v) => !v)}
                className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-[10px] flex items-center gap-1 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <input
                type="range"
                min={0}
                max={project.durationSec || 8}
                step={0.1}
                value={Math.min(playheadSec, project.durationSec || 8)}
                onChange={(e) => {
                  setIsPlaying(false);
                  setPlayheadSec(Number(e.target.value));
                }}
                aria-label="Preview timeline scrubber"
                className="flex-1 accent-cyan-400"
              />
              <span className="font-mono text-[10px] text-slate-300 shrink-0">
                {playheadSec.toFixed(1)}s / {(project.durationSec || 8).toFixed(1)}s
              </span>
            </div>

            {/* Aspect Ratio & Layout Pills */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-slate-800">
              <div className="flex items-center gap-1">
                {ASPECT_OPTIONS.map((ar) => (
                  <button
                    key={ar}
                    type="button"
                    onClick={() => {
                      setAspectRatio(ar);
                      applyProjectUpdate({ aspectRatio: ar });
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold cursor-pointer ${
                      project.aspectRatio === ar
                        ? 'bg-cyan-500 text-slate-950'
                        : 'bg-slate-900 text-slate-300 border border-slate-700'
                    }`}
                  >
                    {ar}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                {LAYOUT_OPTIONS.map((lay) => (
                  <button
                    key={lay.id}
                    type="button"
                    onClick={() => {
                      setLayoutMode(lay.id);
                      applyProjectUpdate({ layoutMode: lay.id });
                    }}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono cursor-pointer ${
                      (project.layoutMode || 'split_screen') === lay.id
                        ? 'bg-purple-500/30 border border-purple-400 text-purple-100'
                        : 'bg-slate-900 text-slate-400 border border-slate-800'
                    }`}
                  >
                    {lay.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 8 Design Aesthetic Cards */}
          <div className="mt-2 rounded-xl border border-slate-800 bg-slate-900/70 p-2 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-slate-200 uppercase">
              <Palette className="w-3 h-3 text-pink-400" />
              Design Aesthetic ({VIDEO_DESIGN_AESTHETICS.length})
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {VIDEO_DESIGN_AESTHETICS.map((aes) => {
                const active = project.aestheticId === aes.id;
                return (
                  <button
                    key={aes.id}
                    type="button"
                    data-testid={`aesthetic-card-${aes.id}`}
                    onClick={() => handleSelectAesthetic(aes.id)}
                    className={`p-1.5 rounded-lg border text-left cursor-pointer transition ${
                      active
                        ? 'border-cyan-400 bg-cyan-500/15 ring-1 ring-cyan-400/50'
                        : 'border-slate-800 bg-slate-950/70 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center gap-1 mb-1">
                      {aes.swatch.map((hex, i) => (
                        <span
                          key={i}
                          className="w-2.5 h-2.5 rounded-full border border-white/20"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <div className="text-[10px] font-bold text-white truncate">{aes.name}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Side: Remix Engine + 4-Tab Creative Control Deck */}
        <div className={`space-y-2 ${compact ? '' : 'lg:col-span-7'}`}>
          {/* Creative Remix Recipes & Version Strip */}
          <div className="rounded-xl border border-fuchsia-500/30 bg-gradient-to-br from-fuchsia-950/35 to-slate-900/90 p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-fuchsia-200">
                <Shuffle className="w-3.5 h-3.5 text-fuchsia-400" />
                Creative Remix Engine
              </div>
              {remixHistory.length > 1 && (
                <div className="flex items-center gap-1 flex-wrap">
                  {remixHistory.slice(0, 5).map((verProj, idx) => {
                    const isCur = verProj.id === project.id;
                    return (
                      <button
                        key={verProj.id || idx}
                        type="button"
                        onClick={() => setProject(verProj)}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-mono cursor-pointer ${
                          isCur
                            ? 'bg-fuchsia-500 text-white font-bold'
                            : 'bg-slate-900 text-slate-300 border border-slate-700'
                        }`}
                      >
                        v{verProj.remixMeta?.version || remixHistory.length - idx}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {VIDEO_REMIX_RECIPES.map((rec) => (
                <button
                  key={rec.id}
                  type="button"
                  data-testid={`remix-btn-${rec.id}`}
                  onClick={() => handleRemix(rec.id)}
                  title={rec.description}
                  className="px-2 py-1 rounded-lg bg-slate-950/80 hover:bg-fuchsia-500/25 border border-fuchsia-400/35 text-[10px] font-semibold text-fuchsia-100 cursor-pointer transition"
                >
                  {rec.icon} {rec.label}
                </button>
              ))}
            </div>
          </div>

          {/* 4-Tab Control Deck Navigation */}
          <div className="flex flex-wrap gap-1">
            {[
              ['script_tone', 'Script & Tone', <Subtitles key="s" className="w-3 h-3" />],
              ['character', 'Character & Wardrobe', <Shirt key="w" className="w-3 h-3" />],
              ['performance', 'Expressions & Moves', <Smile key="e" className="w-3 h-3" />],
              ['publish', `Direct Publish (${selectedPlatforms.length})`, <Send key="p" className="w-3 h-3" />],
              ...(!isExternalClient ? [['autopilot', 'Autopilot', <Rocket key="a" className="w-3 h-3 text-amber-300" />]] : []),
            ].map(([tid, label, icon]) => (
              <button
                key={tid}
                type="button"
                data-testid={`video-studio-subtab-${tid}`}
                onClick={() => setStudioTab(tid)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1 border cursor-pointer ${
                  studioTab === tid
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {icon}
                {label}
              </button>
            ))}
          </div>

          {/* TAB A: Script, Tone & Speech Controls */}
          {studioTab === 'script_tone' && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-2.5 space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {CLIP_SCRIPT_TONES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setToneId(t.id);
                      const base = project.baseScript !== undefined ? project.baseScript : project.script;
                      const toned = applyScriptTone(base, t.id);
                      const next = syncSubtitlesFromScript(
                        createClipProject({
                          ...project,
                          scriptTone: t.id,
                          baseScript: base,
                          script: toned,
                          lowerThirdSubtitle: `${getVideoAestheticById(project.aestheticId).name} • ${t.shortLabel}`,
                        }),
                        toned
                      );
                      setProject(next);
                      setRenderedVideoBlob(null);
                    }}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono border cursor-pointer ${
                      (project.scriptTone || toneId) === t.id
                        ? 'bg-amber-400/25 border-amber-400 text-amber-200 font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-mono uppercase text-cyan-300 font-bold">
                    Editable Spoken Script (Updates Speech &amp; Captions Live)
                  </label>
                  {onPreviewSpeak && (
                    <button
                      type="button"
                      onClick={() => onPreviewSpeak(project.script)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-bold cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" /> Preview Voice
                    </button>
                  )}
                </div>
                <textarea
                  rows={4}
                  data-testid="video-studio-script-textarea"
                  value={project.script}
                  onChange={(e) => {
                    const edited = e.target.value;
                    const updated = syncSubtitlesFromScript(
                      createClipProject({ ...project, script: edited, baseScript: edited }),
                      edited
                    );
                    setProject(updated);
                    setRenderedVideoBlob(null);
                  }}
                  className="w-full p-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-mono text-slate-400 block mb-0.5">Video Title</label>
                  <input
                    type="text"
                    value={project.title}
                    onChange={(e) => applyProjectUpdate({ title: e.target.value })}
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono text-slate-400 block mb-0.5">
                    Speech Pacing ({(project.playbackRate || 1).toFixed(2)}x)
                  </label>
                  <input
                    type="range"
                    min={0.75}
                    max={1.5}
                    step={0.05}
                    value={project.playbackRate || 1}
                    onChange={(e) => applyProjectUpdate({ playbackRate: Number(e.target.value) })}
                    className="w-full accent-cyan-400 mt-1"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB B: Character, Voice & Wardrobe Controls */}
          {studioTab === 'character' && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-2.5 space-y-2.5">
              {worldCastList.length > 0 && (
                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-violet-300 font-bold uppercase block">
                    Cast from Maya Worlds ({worldCastList.length} Specialists, Creators &amp; Friends)
                  </label>
                  <select
                    aria-label="Cast from Maya Worlds"
                    value={selectedWorldPersonId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setSelectedWorldPersonId(id);
                      const person = worldCastList.find((w) => w.id === id);
                      if (!person) return;
                      const cast = buildAutopilotCastPayloadFromWorldPerson(person, {
                        id: person.worldId,
                        name: person.worldName,
                      });
                      onChangeAvatarUrl?.(cast.avatarUrl);
                      setApRoleId(cast.roleId || apRoleId);
                      applyProjectUpdate({
                        avatarUrl: cast.avatarUrl,
                        avatarName: cast.avatarName,
                        voiceName: cast.voiceName,
                        lowerThirdTitle: cast.lowerThirdTitle,
                        lowerThirdSubtitle: cast.lowerThirdSubtitle,
                        directorPrompt: cast.directorPrompt,
                      });
                      stageWorldCastForAutopilot(cast);
                    }}
                    className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-violet-500/40 text-white text-[11px]"
                  >
                    <option value="">— Optional: Pick a Maya World Person —</option>
                    {worldCastList.map((wp) => (
                      <option key={wp.id} value={wp.id}>
                        {wp.worldEmoji} {wp.name} — {wp.roleTitle} ({wp.worldName})
                      </option>
                    ))}
                  </select>
                  <div className="flex gap-1.5 pt-1">
                    <input
                      type="text"
                      data-testid="convo-studio-nl-style-input"
                      value={nlStyleTweak}
                      onChange={(e) => setNlStyleTweak(e.target.value)}
                      placeholder="✨ Style tweak (e.g. warmer, faster UGC hooks, less formal)..."
                      className="flex-1 px-2 py-1 rounded-lg bg-slate-950 border border-cyan-500/35 text-[10px] text-white"
                    />
                    <button
                      type="button"
                      disabled={nlStyleBusy || !nlStyleTweak.trim()}
                      onClick={async () => {
                        const clean = nlStyleTweak.trim();
                        if (!clean) return;
                        setNlStyleBusy(true);
                        try {
                          const activeWorldPerson = worldCastList.find((w) => w.id === selectedWorldPersonId) || null;
                          const res = await architectPersonalityWithAI({
                            mode: activeWorldPerson ? 'refine' : 'create',
                            description: clean,
                            existingPerson: activeWorldPerson,
                          });
                          if (res?.person) {
                            const cast = buildAutopilotCastPayloadFromWorldPerson(res.person, {
                              id: activeWorldPerson?.worldId || 'content_studio',
                              name: activeWorldPerson?.worldName || 'Content Studio',
                            });
                            onChangeAvatarUrl?.(cast.avatarUrl);
                            applyProjectUpdate({
                              avatarUrl: cast.avatarUrl,
                              avatarName: cast.avatarName,
                              voiceName: cast.voiceName,
                              lowerThirdTitle: cast.lowerThirdTitle,
                              lowerThirdSubtitle: cast.lowerThirdSubtitle,
                              directorPrompt: cast.directorPrompt,
                            });
                            stageWorldCastForAutopilot(cast);
                            setNlStyleNote((res.diffSummary || []).slice(0, 2).join(' • '));
                            setNlStyleTweak('');
                          }
                        } finally {
                          setNlStyleBusy(false);
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 text-[10px] font-extrabold cursor-pointer"
                    >
                      {nlStyleBusy ? '…' : 'Apply'}
                    </button>
                  </div>
                  {nlStyleNote && <div className="text-[9px] text-emerald-300">✓ {nlStyleNote}</div>}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-mono text-slate-400 block mb-1">
                    Avatar Character
                  </label>
                  <select
                    aria-label="Studio Avatar Character"
                    value={project.avatarUrl}
                    onChange={(e) => {
                      const nextUrl = e.target.value;
                      const preset = getMayaAvatarPreset(nextUrl);
                      const nextCust = loadAvatarCustomizationForId(nextUrl, preset?.defaultCustomization);
                      onChangeAvatarUrl?.(nextUrl);
                      applyProjectUpdate({
                        avatarUrl: nextUrl,
                        avatarName: preset?.name?.split('—')[0]?.trim() || 'Maya',
                        voiceName: preset?.defaultVoice || project.voiceName,
                        avatarCustomization: nextCust,
                      });
                    }}
                    className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-[11px]"
                  >
                    {MAYA_AVATAR_PRESETS.map((av) => (
                      <option key={av.id} value={av.id}>
                        {av.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-mono text-slate-400 block mb-1">
                    Neural Voice
                  </label>
                  <select
                    aria-label="Studio Neural Voice"
                    value={project.voiceName}
                    onChange={(e) => applyProjectUpdate({ voiceName: e.target.value })}
                    className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-[11px]"
                  >
                    {MAYA_VOICES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label} ({v.gender})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-mono text-cyan-300 font-bold uppercase">
                    1-Click Wardrobe &amp; Styling Looks
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowFullWardrobe((v) => !v)}
                    className="text-[10px] text-indigo-300 hover:text-indigo-200 font-mono underline cursor-pointer"
                  >
                    {showFullWardrobe ? 'Hide Full Customizer' : 'Open Full Face/Body/Wardrobe'}
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {STUDIO_QUICK_WARDROBE_LOOKS.map((look) => (
                    <button
                      key={look.id}
                      type="button"
                      onClick={() => handleApplyWardrobeLook(look)}
                      className="px-2 py-1.5 rounded-lg bg-slate-950 hover:bg-indigo-500/20 border border-slate-800 hover:border-indigo-400/50 text-left text-[10px] text-slate-200 cursor-pointer"
                    >
                      <span className="mr-1">{look.icon}</span>
                      {look.label}
                    </button>
                  ))}
                </div>
              </div>

              {showFullWardrobe && (
                <div className="pt-2 border-t border-slate-800 max-h-72 overflow-y-auto">
                  <MayaWardrobeCustomizerPanel
                    value={project.avatarCustomization || avatarCustomization}
                    defaultProfile={getMayaAvatarPreset(project.avatarUrl)?.defaultCustomization}
                    onChange={(nextCust) => {
                      saveAvatarCustomizationForId(project.avatarUrl, nextCust);
                      onChangeAvatarCustomization?.(nextCust);
                      applyProjectUpdate({ avatarCustomization: nextCust });
                    }}
                    compact
                  />
                </div>
              )}
            </div>
          )}

          {/* TAB C: Expressions & Body Movement Choreography */}
          {studioTab === 'performance' && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-2.5 space-y-2.5">
              <div>
                <div className="text-[10px] font-mono text-cyan-300 font-bold uppercase mb-1">
                  Trigger Live Facial Expression
                </div>
                <div className="flex flex-wrap gap-1">
                  {CLIP_EXPRESSION_OPTIONS.map((exp) => (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => {
                        onTriggerExpression?.(exp.id);
                        const first = project.actions?.[0];
                        if (first) {
                          applyProjectUpdate({
                            actions: project.actions.map((a, i) => (i === 0 ? { ...a, expression: exp.id } : a)),
                          });
                        }
                      }}
                      className="px-2 py-0.5 rounded-md bg-slate-950 hover:bg-cyan-500/20 border border-slate-800 text-[10px] text-slate-200 cursor-pointer"
                    >
                      {exp.emoji} {exp.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-mono text-cyan-300 font-bold uppercase mb-1">
                  Trigger Body Movement
                </div>
                <div className="flex flex-wrap gap-1">
                  {CLIP_BODY_MOVEMENTS.map((mv) => (
                    <button
                      key={mv.id}
                      type="button"
                      onClick={() => {
                        onTriggerMovement?.(mv.id);
                        const first = project.actions?.[0];
                        if (first) {
                          applyProjectUpdate({
                            actions: project.actions.map((a, i) => (i === 0 ? { ...a, movement: mv.id } : a)),
                          });
                        }
                      }}
                      className="px-2 py-0.5 rounded-md bg-slate-950 hover:bg-purple-500/20 border border-slate-800 text-[10px] text-slate-200 cursor-pointer"
                    >
                      {mv.emoji} {mv.label}
                    </button>
                  ))}
                </div>
              </div>

              {Array.isArray(project.actions) && project.actions.length > 0 && (
                <div className="space-y-1.5 pt-1 border-t border-slate-800">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">
                    Beat-by-Beat Choreography ({project.actions.length} scenes)
                  </div>
                  {project.actions.map((act, idx) => (
                    <div
                      key={act.id || idx}
                      className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-[10px]"
                    >
                      <span className="font-mono text-cyan-300 shrink-0">
                        {act.startSec.toFixed(1)}s
                      </span>
                      <span className="text-slate-300 truncate max-w-[110px]">{act.label || `Beat ${idx + 1}`}</span>
                      <select
                        value={act.expression || 'happy'}
                        onChange={(e) => {
                          const val = e.target.value;
                          applyProjectUpdate({
                            actions: project.actions.map((a, i) => (i === idx ? { ...a, expression: val } : a)),
                          });
                        }}
                        className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-white text-[10px]"
                      >
                        {CLIP_EXPRESSION_OPTIONS.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.emoji} {ex.label}
                          </option>
                        ))}
                      </select>
                      <select
                        value={act.movement || 'idle'}
                        onChange={(e) => {
                          const val = e.target.value;
                          applyProjectUpdate({
                            actions: project.actions.map((a, i) => (i === idx ? { ...a, movement: val } : a)),
                          });
                        }}
                        className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-white text-[10px]"
                      >
                        {CLIP_BODY_MOVEMENTS.map((mv) => (
                          <option key={mv.id} value={mv.id}>
                            {mv.emoji} {mv.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB D: Direct Publish to All Major Socials + Icebreaker */}
          {studioTab === 'publish' && (
            <div className="rounded-xl border border-emerald-500/30 bg-slate-900/80 p-2.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono font-bold text-emerald-300 uppercase">
                  Select Target Platforms (Direct Post + Icebreaker)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedPlatforms(
                      selectedPlatforms.length === SOCIAL_DIRECT_PLATFORMS.length
                        ? ['icebreaker']
                        : SOCIAL_DIRECT_PLATFORMS.map((p) => p.id)
                    )
                  }
                  className="text-[10px] font-mono text-cyan-300 underline cursor-pointer"
                >
                  {selectedPlatforms.length === SOCIAL_DIRECT_PLATFORMS.length ? 'Select Icebreaker Only' : 'Select All 12'}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5" data-testid="social-platform-grid">
                {SOCIAL_DIRECT_PLATFORMS.map((plat) => {
                  const selected = selectedPlatforms.includes(plat.id);
                  return (
                    <div
                      key={plat.id}
                      onClick={() => {
                        setPreviewPlatformId(plat.id);
                        setSelectedPlatforms((prev) =>
                          prev.includes(plat.id) ? prev.filter((p) => p !== plat.id) : [...prev, plat.id]
                        );
                      }}
                      className={`p-1.5 rounded-lg border cursor-pointer flex items-center justify-between gap-1 text-[10px] ${
                        selected
                          ? plat.id === 'icebreaker'
                            ? 'bg-cyan-500/20 border-cyan-400 text-white font-bold'
                            : 'bg-emerald-500/15 border-emerald-400/60 text-white font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      <span className="truncate">
                        {plat.icon} {plat.shortLabel}
                      </span>
                      <span className="text-[9px] font-mono opacity-75 shrink-0">{plat.badge.split(' ')[0]}</span>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span>Caption for {previewPlatformId.toUpperCase()}</span>
                  <span>{activeCaptionPreview.length} chars</span>
                </div>
                <textarea
                  rows={3}
                  value={activeCaptionPreview}
                  onChange={(e) =>
                    setCustomCaptions((prev) => ({
                      ...prev,
                      [previewPlatformId]: e.target.value,
                    }))
                  }
                  className="w-full p-2 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-white"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  data-testid="one-click-generate-post-btn"
                  disabled={isGeneratingVideo}
                  onClick={handleGenerateAndPublish}
                  className="flex-1 min-w-[200px] py-2 px-3 rounded-xl bg-gradient-to-r from-cyan-400 via-emerald-400 to-indigo-400 hover:brightness-110 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isGeneratingVideo ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Rendering &amp; Posting ({renderPct}%)…
                    </>
                  ) : (
                    <>
                      <Rocket className="w-3.5 h-3.5" /> ⚡ One-Click Generate &amp; Post ({selectedPlatforms.length})
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isGeneratingVideo}
                  onClick={handleDownloadVideo}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-mono font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> .webm
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const srt = exportSubtitlesToSrt(project.subtitles);
                    triggerBlobDownload(new Blob([srt], { type: 'text/plain' }), 'maya_captions.srt');
                  }}
                  className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-mono text-[11px] cursor-pointer"
                >
                  .srt
                </button>
              </div>

              {onOpenInCapCutTimeline && (
                <button
                  type="button"
                  data-testid="open-in-capcut-timeline-btn"
                  onClick={() => {
                    const url = renderedVideoBlob ? URL.createObjectURL(renderedVideoBlob) : null;
                    onOpenInCapCutTimeline(project, renderedVideoBlob, url);
                  }}
                  className="w-full py-1.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/40 text-purple-200 font-mono font-bold text-[10px] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Film className="w-3 h-3" /> Open Auto-Edited Video in CapCut Multi-Track Timeline Editor
                </button>
              )}

              {publishSummary && (
                <div
                  data-testid="social-publish-results"
                  className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-400/40 space-y-1 text-[10px] font-mono text-emerald-200"
                >
                  <div className="font-bold flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Dispatched to {publishSummary.results.length} platform(s)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {publishSummary.results.map((r) => (
                      <span
                        key={r.platformId}
                        className="px-1.5 py-0.5 rounded bg-slate-950/70 border border-emerald-400/30 text-emerald-100"
                      >
                        {r.platformId}: {r.status}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB E: Deep Bidirectional Autopilot Campaign & Drip Orchestrator */}
          {studioTab === 'autopilot' && !isExternalClient && (
            <div className="rounded-xl border border-amber-500/35 bg-slate-900/80 p-2.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono font-bold text-amber-300 uppercase flex items-center gap-1.5">
                  <Rocket className="w-3.5 h-3.5" /> Autopilot Campaign &amp; Drip Automation
                </span>
                <a
                  href="/autopilot/studio"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] font-mono text-cyan-300 hover:underline"
                >
                  Open /autopilot/studio ↗
                </a>
              </div>

              {/* AI Talent Role Selector */}
              <div className="space-y-1">
                <label className="text-[10px] font-mono text-slate-400 block">
                  AI Avatar Talent Role ({getTalentRoleById(apRoleId).label})
                </label>
                <div className="flex flex-wrap gap-1">
                  {AVATAR_TALENT_ROLES.slice(0, 6).map((role) => (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => {
                        setApRoleId(role.id);
                        applyProjectUpdate({
                          avatarRole: role.id,
                          lowerThirdSubtitle: role.lowerThirdPrefix,
                        });
                      }}
                      className={`px-2 py-0.5 rounded-md border text-[10px] cursor-pointer ${
                        apRoleId === role.id
                          ? 'bg-amber-500/25 border-amber-400 text-amber-100 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-300'
                      }`}
                    >
                      {role.emoji} {role.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3 A/B Hook Variants */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[10px] font-mono text-pink-300 font-bold">
                    ✨ 3 A/B Hooks (Click to Preview)
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-[10px] text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={apIncludeAbPack}
                      onChange={(e) => setApIncludeAbPack(e.target.checked)}
                      className="accent-amber-400"
                    />
                    Queue All 3 A/B Variants (9:16 + 16:9 + 1:1)
                  </label>
                </div>
                <div className="flex flex-wrap gap-1">
                  {apHooks.map((hv) => (
                    <button
                      key={hv.id}
                      type="button"
                      onClick={() => {
                        const updated = syncSubtitlesFromScript(
                          createClipProject({ ...project, script: hv.script, baseScript: hv.script }),
                          hv.script
                        );
                        setProject(updated);
                        notify({ message: `Applied hook: ${hv.angle}`, tone: 'info' });
                      }}
                      className="px-2 py-0.5 rounded bg-pink-500/15 hover:bg-pink-500/25 border border-pink-400/40 text-[10px] text-pink-100 cursor-pointer"
                    >
                      {hv.badge} — {hv.angle}
                    </button>
                  ))}
                </div>
              </div>

              {/* Drip Sequence Preset & Schedule */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-mono text-slate-400 block mb-0.5">
                    Omnichannel Drip Sequence
                  </label>
                  <select
                    aria-label="Autopilot Drip Sequence"
                    value={apDripPresetId}
                    onChange={(e) => setApDripPresetId(e.target.value)}
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white text-[11px]"
                  >
                    {AUTOPILOT_DRIP_PRESETS.map((dp) => (
                      <option key={dp.id} value={dp.id}>
                        {dp.name} ({dp.badge})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-mono text-slate-400 block mb-0.5">
                    Schedule Launch (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={apScheduledAt}
                    onChange={(e) => setApScheduledAt(e.target.value)}
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white text-[11px]"
                  />
                </div>
              </div>

              <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 space-y-1 text-[10px]">
                <div className="font-mono text-amber-300 font-bold">
                  {apDripPreview.presetName} ({apDripPreview.steps.length} touches)
                </div>
                {apDripPreview.steps.map((st) => (
                  <div key={st.stepNumber} className="flex items-center justify-between gap-2 text-slate-300">
                    <span className="truncate">
                      Day {st.dayOffset}: {st.label}
                    </span>
                    <span className="font-mono text-cyan-300 shrink-0">{st.platforms.join(', ')}</span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                data-testid="launch-autopilot-campaign-btn"
                disabled={isDispatchingAutopilot}
                onClick={async () => {
                  setIsDispatchingAutopilot(true);
                  try {
                    const res = await dispatchToAutopilotEngine({
                      project,
                      roleId: apRoleId,
                      channelId: selectedPlatforms.includes('icebreaker') ? 'icebreaker' : 'social_short',
                      platforms: selectedPlatforms,
                      dripPresetId: apDripPresetId,
                      includeAbVariants: apIncludeAbPack,
                      scheduledAt: apScheduledAt || null,
                      brandName,
                    });
                    setAutopilotReceipt(res);
                    onRecordedPublish?.(activeConv?.id, `Autopilot (${res.queuedVariants}v)`);
                    notify({
                      message: `Dispatched ${res.queuedVariants} variant(s) & ${res.dripSchedule.steps.length}-step drip to Autopilot!`,
                      tone: 'success',
                    });
                  } finally {
                    setIsDispatchingAutopilot(false);
                  }
                }}
                className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-400 via-orange-400 to-pink-500 hover:brightness-110 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {isDispatchingAutopilot ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Launching into Autopilot…
                  </>
                ) : (
                  <>
                    <Rocket className="w-3.5 h-3.5" /> ⚡ Launch Autopilot Campaign ({apIncludeAbPack ? '3 A/B Variants' : '1 Cut'} • {apDripPreview.steps.length} Drip Steps)
                  </>
                )}
              </button>

              <button
                type="button"
                data-testid="open-in-autopilot-studio-btn"
                onClick={() => {
                  stageClipForAutopilot(project, { roleId: apRoleId, channelId: 'social_short' });
                  const chosen = worldCastList.find((w) => w.id === selectedWorldPersonId);
                  if (chosen) {
                    stageWorldCastForAutopilot(
                      buildAutopilotCastPayloadFromWorldPerson(chosen, {
                        id: chosen.worldId,
                        name: chosen.worldName,
                      })
                    );
                  }
                  if (typeof window !== 'undefined') {
                    window.open('/autopilot/studio?from=content_studio', '_blank', 'noopener,noreferrer');
                  }
                }}
                className="w-full py-1.5 px-3 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/45 text-cyan-100 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                Open &amp; Film in Autopilot Studio →
              </button>

              {autopilotReceipt && (
                <div
                  data-testid="autopilot-dispatch-receipt"
                  className="p-2 rounded-lg bg-amber-500/10 border border-amber-400/40 space-y-1 text-[10px] font-mono text-amber-100"
                >
                  <div className="font-bold flex items-center justify-between gap-2">
                    <span>✓ Queued in Autopilot ({autopilotReceipt.campaignId})</span>
                    <span className="text-emerald-300">{autopilotReceipt.queuedVariants} variant(s)</span>
                  </div>
                  <div className="truncate text-cyan-200">UTM: {autopilotReceipt.utmShareUrl}</div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
