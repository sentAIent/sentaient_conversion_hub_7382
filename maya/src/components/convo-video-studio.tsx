'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clapperboard,
  Download,
  Film,
  Loader2,
  Palette,
  Pause,
  Play,
  Rocket,
  Send,
  Shirt,
  Shuffle,
  Smile,
  Subtitles,
  Volume2,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { AvatarCharacterStudio } from './avatar-character-studio';
import { AVATAR_PRESET_OPTIONS, getAvatarPresetById } from '@/lib/avatar-presets';
import { GEMINI_STUDIO_VOICES } from '@/lib/avatar-voices';
import {
  loadAvatarCustomizationForId,
  saveAvatarCustomizationForId,
  type AvatarCustomizationProfile,
} from '@/lib/avatar-customization';
import {
  CLIP_BODY_MOVEMENTS,
  CLIP_EXPRESSION_OPTIONS,
  CLIP_SCRIPT_TONES,
  applyScriptTone,
  createClipProject,
  exportSubtitlesToSrt,
  getClipCanvasDimensions,
  renderClipFrameToCanvas,
  saveClipToInbox,
  syncSubtitlesFromScript,
  type AvatarClipProject,
  type ClipBodyMovement,
  type ClipExpressionId,
  type ClipScriptToneId,
} from '@/lib/avatar-clip-studio';
import { triggerBlobDownload } from '@/lib/video-recorder';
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
} from '@/lib/convo-video-director';
import { extractVisualAssetsFromMessages } from '@/lib/rich-visuals';
import {
  AVATAR_TALENT_ROLES,
  enqueueAutopilotAvatarCampaign,
  generateAbHookVariants,
  getTalentRoleById,
  stageClipForAutopilot,
  type AvatarTalentRoleId,
} from '@/lib/clip-studio-library';
import { enrichClipWithCatalogMeta, saveEnrichedClipToInbox } from '@/lib/clip-catalog-director';
import {
  AUTOPILOT_DRIP_PRESETS,
  buildAutopilotDripSchedule,
  dispatchToAutopilotEngine,
} from '@/lib/autopilot-bridge';

const ASPECT_OPTIONS: Array<'9:16' | '16:9' | '1:1'> = ['9:16', '16:9', '1:1'];
const LAYOUT_OPTIONS: Array<{ id: 'split_screen' | 'pip_visual' | 'avatar_full'; label: string }> = [
  { id: 'split_screen', label: 'Split Visual + Maya' },
  { id: 'pip_visual', label: 'Visual + PiP Maya' },
  { id: 'avatar_full', label: 'Full Stage Maya' },
];

export interface ConvoVideoStudioProps {
  conversations?: Array<any>;
  selectedConvId?: string;
  onSelectConvId?: (id: string) => void;
  initialSelectedIndices?: number[] | null;
  brandName?: string;
  avatarUrl?: string;
  avatarCustomization?: Partial<AvatarCustomizationProfile>;
  onChangeAvatarUrl?: (nextUrl: string) => void;
  onChangeAvatarCustomization?: (nextCust: AvatarCustomizationProfile) => void;
  onTriggerExpression?: (exp: ClipExpressionId) => void;
  onTriggerMovement?: (mov: ClipBodyMovement) => void;
  onPreviewSpeak?: (text: string) => void;
  onOpenInCapCutTimeline?: (project: AvatarClipProject, videoBlob: Blob | null, videoUrl: string | null) => void;
  onRecordedPublish?: (convId: string | undefined, channelLabel: string) => void;
}

export default function ConvoVideoStudio({
  conversations = [],
  selectedConvId = '',
  onSelectConvId,
  initialSelectedIndices = null,
  brandName = 'sentAIent',
  avatarUrl = '/avatars/avatar-sample-a.vrm',
  avatarCustomization,
  onChangeAvatarUrl,
  onChangeAvatarCustomization,
  onTriggerExpression,
  onTriggerMovement,
  onPreviewSpeak,
  onOpenInCapCutTimeline,
  onRecordedPublish,
}: ConvoVideoStudioProps) {
  const { toast } = useToast();
  const activeConv = useMemo(
    () => conversations.find((c) => c.id === selectedConvId) || conversations[0] || null,
    [conversations, selectedConvId]
  );

  const convMessages = useMemo(() => activeConv?.messages || [], [activeConv]);

  const [selectedIndices, setSelectedIndices] = useState<number[]>(() => {
    if (Array.isArray(initialSelectedIndices) && initialSelectedIndices.length > 0) {
      return initialSelectedIndices;
    }
    return convMessages.map((_: any, idx: number) => idx);
  });

  useEffect(() => {
    if (Array.isArray(initialSelectedIndices) && initialSelectedIndices.length > 0) {
      setSelectedIndices(initialSelectedIndices.filter((n) => n >= 0 && n < convMessages.length));
    } else {
      setSelectedIndices(convMessages.map((_: any, idx: number) => idx));
    }
  }, [activeConv?.id, convMessages.length, initialSelectedIndices]);

  const detectedVisuals = useMemo(
    () => extractVisualAssetsFromMessages(convMessages, selectedIndices),
    [convMessages, selectedIndices]
  );
  const [excludedVisualIds, setExcludedVisualIds] = useState<string[]>([]);

  const [aestheticId, setAestheticId] = useState('cyber_keynote');
  const [toneId, setToneId] = useState<ClipScriptToneId>('casual');
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '16:9' | '1:1'>('16:9');
  const [layoutMode, setLayoutMode] = useState<'split_screen' | 'pip_visual' | 'avatar_full'>('split_screen');
  const [studioTab, setStudioTab] = useState<'script_tone' | 'character' | 'performance' | 'publish' | 'autopilot'>('script_tone');
  const [showFullWardrobe, setShowFullWardrobe] = useState(false);

  const [project, setProject] = useState<AvatarClipProject>(() =>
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
        loadAvatarCustomizationForId(avatarUrl, getAvatarPresetById(avatarUrl)?.defaultCustomization),
    })
  );
  const [remixHistory, setRemixHistory] = useState<AvatarClipProject[]>(() => [project]);

  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(['icebreaker', 'linkedin', 'x']);
  const [previewPlatformId, setPreviewPlatformId] = useState('icebreaker');
  const [customCaptions, setCustomCaptions] = useState<Record<string, string>>({});
  const [isPlaying, setIsPlaying] = useState(false);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [renderPct, setRenderPct] = useState(0);
  const [renderedVideoBlob, setRenderedVideoBlob] = useState<Blob | null>(null);
  const [publishSummary, setPublishSummary] = useState<any>(null);
  const [apRoleId, setApRoleId] = useState<AvatarTalentRoleId>('spokesperson');
  const [apDripPresetId, setApDripPresetId] = useState('flash_social_blitz');
  const [apIncludeAbPack, setApIncludeAbPack] = useState(true);
  const [apScheduledAt, setApScheduledAt] = useState('');
  const [isDispatchingAutopilot, setIsDispatchingAutopilot] = useState(false);
  const [autopilotReceipt, setAutopilotReceipt] = useState<any>(null);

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

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());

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

  useEffect(() => {
    if (!isPlaying) return undefined;
    let raf = 0;
    let lastMs = performance.now();
    const tick = (now: number) => {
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

  const applyProjectUpdate = (patch: Partial<AvatarClipProject>) => {
    setProject((prev) => createClipProject({ ...prev, ...patch }));
    setRenderedVideoBlob(null);
  };

  const handleSelectAesthetic = (id: string) => {
    const aes = getVideoAestheticById(id);
    const nextTone = (aes.defaultTone || toneId) as ClipScriptToneId;
    setAestheticId(id);
    setToneId(nextTone);
    setLayoutMode(aes.defaultLayout || layoutMode);
    const rawBase = project.baseScript !== undefined ? project.baseScript : project.script;
    const nextScript = applyScriptTone(rawBase, nextTone);
    let next = createClipProject({
      ...project,
      aestheticId: aes.id,
      sceneBackdrop: aes.sceneBackdrop,
      subtitleStyle: aes.subtitleStyle,
      layoutMode: aes.defaultLayout || layoutMode,
      scriptTone: nextTone,
      baseScript: rawBase,
      script: nextScript,
      lowerThirdSubtitle: `${aes.name} • Remix`,
    });
    next = syncSubtitlesFromScript(next, nextScript);
    setProject(next);
    setRenderedVideoBlob(null);
  };

  const handleRemix = (recipeId: string) => {
    const remixed = remixVideoProject(project, recipeId, { avatarRoster: AVATAR_PRESET_OPTIONS });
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
      onChangeAvatarCustomization(remixed.avatarCustomization as AvatarCustomizationProfile);
    }
    const firstAct = remixed.actions?.[0];
    if (firstAct?.expression) onTriggerExpression?.(firstAct.expression);
    if (firstAct?.movement) onTriggerMovement?.(firstAct.movement);
    toast({ title: 'Creative Remix Applied', description: remixed.remixMeta?.label || recipeId });
  };

  const handleApplyWardrobeLook = (look: (typeof STUDIO_QUICK_WARDROBE_LOOKS)[number]) => {
    const merged = {
      ...(project.avatarCustomization || avatarCustomization || {}),
      ...look.patch,
    } as AvatarCustomizationProfile;
    saveAvatarCustomizationForId(project.avatarUrl || avatarUrl, merged);
    onChangeAvatarCustomization?.(merged);
    applyProjectUpdate({ avatarCustomization: merged });
    onTriggerMovement?.('adjust_glasses');
    toast({ title: `Wardrobe Applied: ${look.label}` });
  };

  const handleToggleTurn = (idx: number) => {
    setSelectedIndices((prev) => {
      if (prev.includes(idx)) {
        if (prev.length <= 1) return prev;
        return prev.filter((n) => n !== idx);
      }
      return [...prev, idx].sort((a, b) => a - b);
    });
  };

  const handleQuickTurnPreset = (preset: 'all' | 'last_exchange' | 'visuals_only') => {
    if (preset === 'all') {
      setSelectedIndices(convMessages.map((_: any, i: number) => i));
    } else if (preset === 'last_exchange') {
      const lastTwo = convMessages.length >= 2 ? [convMessages.length - 2, convMessages.length - 1] : [0];
      setSelectedIndices(lastTwo.filter((n) => n >= 0 && n < convMessages.length));
    } else {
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
        setSelectedIndices(convMessages.map((_: any, i: number) => i));
      }
    }
  };

  const handleGenerateAndPublish = async () => {
    if (selectedPlatforms.length === 0) {
      toast({ title: 'Select a platform', description: 'Pick at least one social platform first.' });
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

      const publishRes = await publishVideoToSocialPlatforms({
        platforms: selectedPlatforms,
        project: enriched,
        videoBlob: blob,
        customCaptions,
        openWindows: true,
      });

      setPublishSummary(publishRes);
      onRecordedPublish?.(activeConv?.id, selectedPlatforms.join(', '));
      toast({
        title: `Posted to ${publishRes.results.length} platform(s)`,
        description: 'Auto-edited video saved to Clip Vault & Autopilot.',
      });
    } catch (err: any) {
      toast({ title: 'Publish Error', description: err?.message || 'Unable to publish video' });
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
      toast({ title: 'Video Downloaded', description: 'Saved .webm video cleanly.' });
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  const activeCaptionPreview =
    customCaptions[previewPlatformId] ?? buildPlatformSocialPostCopy(project, previewPlatformId);

  return (
    <div data-testid="maya-convo-video-studio" className="space-y-3 text-xs">
      {/* 1. Conversation Segment & Visual Picker */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Clapperboard className="w-4 h-4 text-cyan-300" />
            <span className="font-mono font-bold text-white text-xs uppercase">
              Conversation → Auto-Edited Video
            </span>
          </div>
          {conversations.length > 0 && (
            <select
              aria-label="Source Conversation"
              value={activeConv?.id || ''}
              onChange={(e) => onSelectConvId?.(e.target.value)}
              className="max-w-[260px] px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            >
              {conversations.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title || 'Session'} ({c.messages?.length || 0} msgs)
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['all', 'Full Convo'],
              ['last_exchange', 'Last Exchange'],
              ['visuals_only', 'Charts/Tables/Screens Only'],
            ] as const
          ).map(([pid, label]) => (
            <button
              key={pid}
              type="button"
              onClick={() => handleQuickTurnPreset(pid)}
              className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-mono text-cyan-200 cursor-pointer"
            >
              {label}
            </button>
          ))}
        </div>

        {convMessages.length > 0 && (
          <div className="max-h-28 overflow-y-auto space-y-1 pr-1">
            {convMessages.map((m: any, idx: number) => {
              const checked = selectedIndices.includes(idx);
              const snippet = String(m.text ?? m.content ?? '').replace(/\s+/g, ' ').slice(0, 88);
              return (
                <label
                  key={idx}
                  className={`flex items-center gap-2 px-2.5 py-1 rounded-lg border cursor-pointer text-[11px] ${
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

        <div className="space-y-1">
          <div className="text-[11px] font-mono text-slate-400">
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
                  className={`px-2 py-0.5 rounded-full border text-[11px] font-mono cursor-pointer transition ${
                    excluded
                      ? 'bg-slate-950 border-slate-800 text-slate-500 line-through'
                      : 'bg-indigo-500/20 border-indigo-400/50 text-indigo-100'
                  }`}
                >
                  {icon} {vis.title.slice(0, 30)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. Live Animated Canvas Preview + Control Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <div className="lg:col-span-5 space-y-2.5">
          <div className="rounded-xl border border-cyan-500/30 bg-slate-950 p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
              <span className="text-cyan-300 font-bold">LIVE PREVIEW • {project.aspectRatio}</span>
              <span className="px-2 py-0.5 rounded bg-white/10 text-slate-200">
                v{project.remixMeta?.version || 1}
              </span>
            </div>

            <div className="w-full flex justify-center bg-black/50 rounded-lg overflow-hidden p-1.5">
              <canvas
                ref={previewCanvasRef}
                data-testid="convo-video-preview-canvas"
                className="max-h-60 w-auto max-w-full rounded-lg border border-white/10"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying((v) => !v)}
                className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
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

            <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-slate-800">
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
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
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

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-slate-200 uppercase">
              <Palette className="w-3.5 h-3.5 text-pink-400" />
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

        <div className="lg:col-span-7 space-y-2.5">
          {/* Creative Remix Recipes & Version Strip */}
          <div className="rounded-xl border border-fuchsia-500/30 bg-gradient-to-br from-fuchsia-950/35 to-slate-900/90 p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-fuchsia-200">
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
                        className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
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
                  className="px-2.5 py-1 rounded-lg bg-slate-950/80 hover:bg-fuchsia-500/25 border border-fuchsia-400/35 text-[11px] font-semibold text-fuchsia-100 cursor-pointer transition"
                >
                  {rec.icon} {rec.label}
                </button>
              ))}
            </div>
          </div>

          {/* 4-Tab Creative Control Deck */}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['script_tone', 'Script & Tone', <Subtitles key="s" className="w-3.5 h-3.5" />],
                ['character', 'Character & Wardrobe', <Shirt key="w" className="w-3.5 h-3.5" />],
                ['performance', 'Expressions & Moves', <Smile key="e" className="w-3.5 h-3.5" />],
                ['publish', `Direct Publish (${selectedPlatforms.length})`, <Send key="p" className="w-3.5 h-3.5" />],
                ['autopilot', 'Autopilot', <Rocket key="a" className="w-3.5 h-3.5 text-amber-300" />],
              ] as const
            ).map(([tid, label, icon]) => (
              <button
                key={tid}
                type="button"
                data-testid={`video-studio-subtab-${tid}`}
                onClick={() => setStudioTab(tid)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-mono font-bold flex items-center gap-1.5 border cursor-pointer ${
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

          {studioTab === 'script_tone' && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 space-y-2.5">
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
                    className={`px-2 py-0.5 rounded-full text-[11px] font-mono border cursor-pointer ${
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
                  <label className="text-[11px] font-mono uppercase text-cyan-300 font-bold">
                    Editable Spoken Script (Updates Speech &amp; Captions Live)
                  </label>
                  {onPreviewSpeak && (
                    <button
                      type="button"
                      onClick={() => onPreviewSpeak(project.script)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold cursor-pointer"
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
                  className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-mono text-slate-400 block mb-0.5">Video Title</label>
                  <input
                    type="text"
                    value={project.title}
                    onChange={(e) => applyProjectUpdate({ title: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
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
                    className="w-full accent-cyan-400 mt-1.5"
                  />
                </div>
              </div>
            </div>
          )}

          {studioTab === 'character' && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 space-y-2.5">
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
                      const preset = getAvatarPresetById(nextUrl);
                      const nextCust = loadAvatarCustomizationForId(nextUrl, preset?.defaultCustomization);
                      onChangeAvatarUrl?.(nextUrl);
                      applyProjectUpdate({
                        avatarUrl: nextUrl,
                        avatarName: preset?.name?.split('—')[0]?.trim() || 'Maya',
                        voiceName: preset?.defaultVoice || project.voiceName,
                        avatarCustomization: nextCust,
                      });
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                  >
                    {AVATAR_PRESET_OPTIONS.map((av) => (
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
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                  >
                    {GEMINI_STUDIO_VOICES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label} ({v.gender})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-mono text-cyan-300 font-bold uppercase">
                    1-Click Wardrobe &amp; Styling Looks
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowFullWardrobe((v) => !v)}
                    className="text-[11px] text-indigo-300 hover:text-indigo-200 font-mono underline cursor-pointer"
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
                      className="px-2 py-1.5 rounded-lg bg-slate-950 hover:bg-indigo-500/20 border border-slate-800 hover:border-indigo-400/50 text-left text-[11px] text-slate-200 cursor-pointer"
                    >
                      <span className="mr-1">{look.icon}</span>
                      {look.label}
                    </button>
                  ))}
                </div>
              </div>

              {showFullWardrobe && (
                <div className="pt-2 border-t border-slate-800 max-h-72 overflow-y-auto">
                  <AvatarCharacterStudio
                    value={(project.avatarCustomization || avatarCustomization) as Partial<AvatarCustomizationProfile>}
                    defaultProfile={getAvatarPresetById(project.avatarUrl)?.defaultCustomization}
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

          {studioTab === 'performance' && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 space-y-2.5">
              <div>
                <div className="text-[11px] font-mono text-cyan-300 font-bold uppercase mb-1">
                  Trigger Live Facial Expression
                </div>
                <div className="flex flex-wrap gap-1.5">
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
                      className="px-2 py-1 rounded-md bg-slate-950 hover:bg-cyan-500/20 border border-slate-800 text-[11px] text-slate-200 cursor-pointer"
                    >
                      {exp.emoji} {exp.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-mono text-cyan-300 font-bold uppercase mb-1">
                  Trigger Body Movement
                </div>
                <div className="flex flex-wrap gap-1.5">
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
                      className="px-2 py-1 rounded-md bg-slate-950 hover:bg-purple-500/20 border border-slate-800 text-[11px] text-slate-200 cursor-pointer"
                    >
                      {mv.emoji} {mv.label}
                    </button>
                  ))}
                </div>
              </div>

              {Array.isArray(project.actions) && project.actions.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-slate-800">
                  <div className="text-[11px] font-mono text-slate-400 uppercase">
                    Beat-by-Beat Choreography ({project.actions.length} scenes)
                  </div>
                  {project.actions.map((act, idx) => (
                    <div
                      key={act.id || idx}
                      className="flex flex-wrap items-center gap-2 p-2 rounded-lg bg-slate-950 border border-slate-800 text-[11px]"
                    >
                      <span className="font-mono text-cyan-300 shrink-0">
                        {act.startSec.toFixed(1)}s
                      </span>
                      <span className="text-slate-300 truncate max-w-[130px]">{act.label || `Beat ${idx + 1}`}</span>
                      <select
                        value={act.expression || 'happy'}
                        onChange={(e) => {
                          const val = e.target.value as ClipExpressionId;
                          applyProjectUpdate({
                            actions: project.actions.map((a, i) => (i === idx ? { ...a, expression: val } : a)),
                          });
                        }}
                        className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-white text-[11px]"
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
                          const val = e.target.value as ClipBodyMovement;
                          applyProjectUpdate({
                            actions: project.actions.map((a, i) => (i === idx ? { ...a, movement: val } : a)),
                          });
                        }}
                        className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-white text-[11px]"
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

          {studioTab === 'publish' && (
            <div className="rounded-xl border border-emerald-500/30 bg-slate-900/80 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-bold text-emerald-300 uppercase">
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
                  className="text-[11px] font-mono text-cyan-300 underline cursor-pointer"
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
                      className={`p-2 rounded-lg border cursor-pointer flex items-center justify-between gap-1 text-[11px] ${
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
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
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
                  className="w-full p-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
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
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-mono font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> .webm
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const srt = exportSubtitlesToSrt(project.subtitles);
                    triggerBlobDownload(new Blob([srt], { type: 'text/plain' }), 'maya_captions.srt');
                  }}
                  className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-mono text-xs cursor-pointer"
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
                  className="w-full py-2 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/40 text-purple-200 font-mono font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Film className="w-3.5 h-3.5" /> Open Auto-Edited Video in CapCut Multi-Track Timeline Editor
                </button>
              )}

              {publishSummary && (
                <div
                  data-testid="social-publish-results"
                  className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-400/40 space-y-1 text-[11px] font-mono text-emerald-200"
                >
                  <div className="font-bold flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Dispatched to {publishSummary.results.length} platform(s)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {publishSummary.results.map((r: any) => (
                      <span
                        key={r.platformId}
                        className="px-2 py-0.5 rounded bg-slate-950/70 border border-emerald-400/30 text-emerald-100"
                      >
                        {r.platformId}: {r.status}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {studioTab === 'autopilot' && (
            <div className="rounded-xl border border-amber-500/35 bg-slate-900/80 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-bold text-amber-300 uppercase flex items-center gap-1.5">
                  <Rocket className="w-3.5 h-3.5" /> Autopilot Campaign &amp; Drip Automation
                </span>
                <a
                  href="/autopilot/studio"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-mono text-cyan-300 hover:underline"
                >
                  Open /autopilot/studio ↗
                </a>
              </div>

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
                      className={`px-2 py-1 rounded-md border text-[11px] cursor-pointer ${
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

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-mono text-pink-300 font-bold">
                    ✨ 3 A/B Hooks (Click to Preview)
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={apIncludeAbPack}
                      onChange={(e) => setApIncludeAbPack(e.target.checked)}
                      className="accent-amber-400"
                    />
                    Queue All 3 A/B Variants (9:16 + 16:9 + 1:1)
                  </label>
                </div>
                <div className="flex flex-wrap gap-1.5">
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
                        toast({ title: `Applied hook: ${hv.angle}` });
                      }}
                      className="px-2 py-1 rounded bg-pink-500/15 hover:bg-pink-500/25 border border-pink-400/40 text-[11px] text-pink-100 cursor-pointer"
                    >
                      {hv.badge} — {hv.angle}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-mono text-slate-400 block mb-0.5">
                    Omnichannel Drip Sequence
                  </label>
                  <select
                    aria-label="Autopilot Drip Sequence"
                    value={apDripPresetId}
                    onChange={(e) => setApDripPresetId(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white text-xs"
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
                    className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white text-xs"
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1 text-[11px]">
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
                    toast({
                      title: `Dispatched to Autopilot (${res.queuedVariants} variant(s))`,
                      description: `${res.dripSchedule.steps.length}-step drip queued with UTM attribution.`,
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

              {autopilotReceipt && (
                <div
                  data-testid="autopilot-dispatch-receipt"
                  className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-400/40 space-y-1 text-[11px] font-mono text-amber-100"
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
