'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Clapperboard,
  Copy,
  Check,
  Download,
  FileText,
  Film,
  Inbox,
  Layers,
  Link2,
  Loader2,
  Lock,
  Magnet,
  Pause,
  Play,
  Plus,
  Redo2,
  RefreshCw,
  Scissors,
  Send,
  Share2,
  Smile,
  Sparkles,
  Square,
  Subtitles,
  Trash2,
  Undo2,
  UserCheck,
  Video,
  Volume2,
  VolumeX,
  Wand2,
  X,
  ZoomIn,
} from 'lucide-react';
import ClipScriptLibraryDrawer, {
  type ScriptTemplateSelectionPayload,
} from './clip-script-library-drawer';
import {
  AVATAR_TALENT_ROLES,
  CLIP_CHANNEL_PROFILES,
  buildChannelExportPackage,
  enqueueAutopilotAvatarCampaign,
  estimateScriptMetrics,
  generateAbHookVariants,
  getChannelProfileById,
  getTalentRoleById,
  stageClipForAutopilot,
} from '@/lib/clip-studio-library';
import {
  CLIP_BODY_MOVEMENTS,
  CLIP_EMOJI_PALETTE,
  CLIP_EXPRESSION_OPTIONS,
  CLIP_SCRIPT_TONES,
  DIRECTOR_PROMPT_PRESETS,
  SOCIAL_EXPORT_PLATFORMS,
  addActionCue,
  addSubtitleCue,
  applyScriptTone,
  assignTimelineLanes,
  buildDirectUserShareUrl,
  buildShareableClipUrl,
  compileDirectorPromptToStoryboard,
  createClipProject,
  deleteSavedClip,
  deleteTimelineItem,
  duplicateTimelineItem,
  exportClipToSocialPlatform,
  exportSubtitlesToSrt,
  getActiveActionAtTime,
  getActiveEmojisAtTime,
  getActiveSubtitleAtTime,
  getScriptToneById,
  insertEmojiOnTimeline,
  loadSavedClips,
  moveTimelineItem,
  renderEditedClipVideo,
  saveClipToInbox,
  shareClipWithPeers,
  splitSubtitleCueAtTime,
  syncSubtitlesFromScript,
  trimTimelineItem,
  updateActionCue,
  updateClipTrimAndSpeed,
  updateEmojiEvent,
  updateSubtitleCue,
  type AvatarClipProject,
  type ClipActionCue,
  type ClipBodyMovement,
  type ClipEmojiAnimation,
  type ClipExpressionId,
  type ClipScriptToneId,
  type ClipSubtitlePosition,
  type ClipSubtitleStyle,
} from '@/lib/avatar-clip-studio';
import { triggerBlobDownload } from '@/lib/video-recorder';
import { enrichClipWithCatalogMeta, saveEnrichedClipToInbox } from '@/lib/clip-catalog-director';
import {
  VIDEO_DESIGN_AESTHETICS,
  getVideoAestheticById,
  remixVideoProject,
} from '@/lib/convo-video-director';

interface ClipStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  canUseClipStudio?: boolean;
  userTier?: string;
  onOpenUpgrade?: () => void;
  project: AvatarClipProject;
  onChangeProject: (next: AvatarClipProject) => void;
  rawVideoUrl?: string | null;
  rawVideoBlob?: Blob | null;
  isRecordingLive?: boolean;
  recordingElapsedSec?: number;
  onStartLiveRecord?: () => void;
  onStopLiveRecord?: () => void;
  onSpeakScriptAndRecord?: (
    scriptText: string,
    scheduledActions?: ClipActionCue[],
    opts?: { instantVoice?: boolean }
  ) => Promise<void> | void;
  onTriggerExpression?: (exprId: string) => void;
  onTriggerMovement?: (movement: ClipBodyMovement) => void;
  defaultScript?: string;
}

export default function ClipStudioModal({
  isOpen,
  onClose,
  canUseClipStudio = false,
  userTier = 'free',
  onOpenUpgrade,
  project,
  onChangeProject,
  rawVideoUrl = null,
  rawVideoBlob = null,
  isRecordingLive = false,
  recordingElapsedSec = 0,
  onStartLiveRecord,
  onStopLiveRecord,
  onSpeakScriptAndRecord,
  onTriggerExpression,
  onTriggerMovement,
  defaultScript = "Hey, quick one for you — just wanted to hop on here real fast and share what I've been up to. Let me know what you think!",
}: ClipStudioModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const projectRef = useRef<AvatarClipProject>(project);
  projectRef.current = project;
  const [playheadSec, setPlayheadSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedVideoClip, setSelectedVideoClip] = useState(false);
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [selectedEmojiId, setSelectedEmojiId] = useState<string | null>(null);
  const [selectedActionId, setSelectedActionId] = useState<string | null>(null);
  const [undoStack, setUndoStack] = useState<AvatarClipProject[]>([]);
  const [redoStack, setRedoStack] = useState<AvatarClipProject[]>([]);
  const [quickScript, setQuickScript] = useState(project.script || defaultScript);
  const [directorPrompt, setDirectorPrompt] = useState(project.directorPrompt || '');
  const [recipientInput, setRecipientInput] = useState(project.recipientName || '');
  const [scriptTone, setScriptTone] = useState<ClipScriptToneId>(project.scriptTone || 'casual');
  const [promptTone, setPromptTone] = useState<ClipScriptToneId>(project.scriptTone || 'casual');
  const baseScriptRef = useRef<string>(project.baseScript || project.script || defaultScript);
  const [instantVoice, setInstantVoice] = useState(true);
  const [isScripting, setIsScripting] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [renderPct, setRenderPct] = useState(0);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [showInbox, setShowInbox] = useState(false);
  const [inboxClips, setInboxClips] = useState<AvatarClipProject[]>([]);
  const [showScriptLibrary, setShowScriptLibrary] = useState(false);
  const [showBroadcastBar, setShowBroadcastBar] = useState(false);
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [showAbHooks, setShowAbHooks] = useState(false);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [timelineZoom, setTimelineZoom] = useState<1 | 1.5 | 2>(1);
  const [exportKitTab, setExportKitTab] = useState<'email' | 'embed' | 'reddit' | 'sms'>('email');

  const commitProject = (next: AvatarClipProject, recordHistory = true) => {
    if (recordHistory) {
      setUndoStack((prev) => [...prev.slice(-29), projectRef.current]);
      setRedoStack([]);
    }
    onChangeProject(next);
  };

  const handleUndo = () => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const target = prev[prev.length - 1];
      setRedoStack((r) => [...r.slice(-29), projectRef.current]);
      onChangeProject(target);
      setShareFeedback('Undid last timeline edit.');
      return prev.slice(0, -1);
    });
  };

  const handleRedo = () => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const target = prev[prev.length - 1];
      setUndoStack((u) => [...u.slice(-29), projectRef.current]);
      onChangeProject(target);
      setShareFeedback('Redid timeline edit.');
      return prev.slice(0, -1);
    });
  };

  useEffect(() => {
    if (isOpen) {
      setInboxClips(loadSavedClips());
      setPlayheadSec(project.trimStartSec ?? 0);
      setIsPlaying(false);
      setUndoStack([]);
      setRedoStack([]);
      if (project.script) {
        setQuickScript(project.script);
        baseScriptRef.current = project.baseScript || project.script;
      } else if (defaultScript && !quickScript.trim()) {
        setQuickScript(defaultScript);
        baseScriptRef.current = defaultScript;
      }
      if (project.scriptTone) {
        setScriptTone(project.scriptTone);
        setPromptTone(project.scriptTone);
      }
      if (project.directorPrompt !== undefined) {
        setDirectorPrompt(project.directorPrompt);
      }
      if (project.recipientName !== undefined) {
        setRecipientInput(project.recipientName);
      }
    }
  }, [isOpen, defaultScript]);

  useEffect(() => {
    if (isOpen) {
      setInboxClips(loadSavedClips());
    }
    if (rawVideoBlob) {
      setShareFeedback((prev) => (prev && prev.includes('Record a clip first') ? null : prev));
    }
  }, [isOpen, rawVideoBlob, project.id]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleSeek(Math.max(0, playheadSec - 0.25));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleSeek(Math.min(projectRef.current.durationSec, playheadSec + 0.25));
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedSubId) {
          e.preventDefault();
          commitProject(deleteTimelineItem(projectRef.current, 'subtitles', selectedSubId));
          setSelectedSubId(null);
        } else if (selectedEmojiId) {
          e.preventDefault();
          commitProject(deleteTimelineItem(projectRef.current, 'emojis', selectedEmojiId));
          setSelectedEmojiId(null);
        } else if (selectedActionId) {
          e.preventDefault();
          commitProject(deleteTimelineItem(projectRef.current, 'actions', selectedActionId));
          setSelectedActionId(null);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, playheadSec, selectedSubId, selectedEmojiId, selectedActionId]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = project.playbackRate ?? 1;
      videoRef.current.muted = Boolean(project.audioMuted);
    }
  }, [project.playbackRate, project.audioMuted, rawVideoUrl]);

  useEffect(() => {
    if (!isPlaying) return undefined;
    const trimStart = project.trimStartSec ?? 0;
    const trimEnd = Math.min(project.durationSec, project.trimEndSec ?? project.durationSec);
    const speed = Math.max(0.5, Math.min(2, project.playbackRate ?? 1));
    if (rawVideoUrl && videoRef.current) {
      let raf = 0;
      const tick = () => {
        if (videoRef.current) {
          const cur = videoRef.current.currentTime;
          setPlayheadSec(cur);
          if (cur >= trimEnd - 0.03 || videoRef.current.ended || videoRef.current.paused) {
            videoRef.current.pause();
            if (cur >= trimEnd - 0.03) {
              videoRef.current.currentTime = trimStart;
              setPlayheadSec(trimStart);
            }
            setIsPlaying(false);
            return;
          }
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }
    const startMs = performance.now();
    const anchorSec = playheadSec < trimStart || playheadSec >= trimEnd ? trimStart : playheadSec;
    let raf = 0;
    const simTick = () => {
      const nextT = anchorSec + ((performance.now() - startMs) / 1000) * speed;
      if (nextT >= trimEnd) {
        setPlayheadSec(trimStart);
        setIsPlaying(false);
        return;
      }
      setPlayheadSec(nextT);
      raf = requestAnimationFrame(simTick);
    };
    raf = requestAnimationFrame(simTick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, rawVideoUrl, project.durationSec, project.trimStartSec, project.trimEndSec, project.playbackRate]);

  const activeSubtitle = useMemo(
    () => (project.showSubtitles ? getActiveSubtitleAtTime(project.subtitles, playheadSec) : null),
    [project.showSubtitles, project.subtitles, playheadSec]
  );

  const activeEmojis = useMemo(
    () => (project.showEmojis ? getActiveEmojisAtTime(project.emojis, playheadSec) : []),
    [project.showEmojis, project.emojis, playheadSec]
  );

  const activeAction = useMemo(
    () => getActiveActionAtTime(project.actions, playheadSec),
    [project.actions, playheadSec]
  );

  const subLanes = useMemo(() => assignTimelineLanes(project.subtitles), [project.subtitles]);
  const emojiLanes = useMemo(() => assignTimelineLanes(project.emojis), [project.emojis]);
  const actionLanes = useMemo(() => assignTimelineLanes(project.actions || []), [project.actions]);

  const selectedSub = project.subtitles.find((s) => s.id === selectedSubId) || null;
  const selectedEmoji = project.emojis.find((e) => e.id === selectedEmojiId) || null;
  const selectedAction = (project.actions || []).find((a) => a.id === selectedActionId) || null;
  const shareUrl = useMemo(
    () =>
      recipientInput.trim()
        ? buildDirectUserShareUrl(project, recipientInput.trim())
        : buildShareableClipUrl(project),
    [project, recipientInput]
  );

  const scriptMetrics = useMemo(() => estimateScriptMetrics(quickScript, project.playbackRate ?? 1), [quickScript, project.playbackRate]);
  const abHooks = useMemo(
    () =>
      generateAbHookVariants(quickScript, (project.avatarRole as any) || 'spokesperson', {
        brand: project.brandName || 'sentAIent',
        recipient: recipientInput.trim() || project.recipientName || 'friend',
        product: project.title || 'AI Avatar Studio',
      }, scriptTone),
    [quickScript, project.avatarRole, project.brandName, project.title, project.recipientName, recipientInput, scriptTone]
  );
  const channelPackage = useMemo(
    () => buildChannelExportPackage(project, shareUrl, (project.channelId as any) || 'social_short'),
    [project, shareUrl]
  );

  if (!isOpen) return null;

  if (!canUseClipStudio) {
    return (
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-xl"
      >
        <div className="w-full max-w-md rounded-2xl bg-slate-900/95 border border-amber-400/40 shadow-2xl shadow-amber-500/15 p-6 text-white space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h2 className="text-base font-bold tracking-tight">Clip Studio Locked</h2>
                <p className="text-[11px] font-mono uppercase text-amber-300/90">
                  Current Tier: {String(userTier || 'free')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Clip Studio"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Clip Studio creation, choreography recording, <strong className="text-white">.WEBM</strong> / <strong className="text-white">.SRT</strong> exports, and social publishing are available only to <strong className="text-amber-300">Maya Premium, Enterprise, and sentAIent Admin</strong> accounts.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {onOpenUpgrade && (
              <button
                type="button"
                onClick={onOpenUpgrade}
                className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-cyan-400 hover:brightness-110 text-slate-950 font-bold text-xs cursor-pointer"
              >
                Upgrade to Premium / Enterprise
              </button>
            )}
            <a
              href="/pricing"
              className="flex-1 py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-xs text-center"
            >
              View Plans
            </a>
          </div>
        </div>
      </div>
    );
  }

  const safeDur = Math.max(0.5, project.durationSec);
  const safeTrimStart = Math.max(0, Math.min(safeDur - 0.5, project.trimStartSec ?? 0));
  const safeTrimEnd = Math.max(safeTrimStart + 0.5, Math.min(safeDur, project.trimEndSec ?? safeDur));

  const startTimelineDrag = (
    e: React.PointerEvent<HTMLButtonElement>,
    track: 'subtitles' | 'emojis' | 'actions',
    item: { id: string; startSec: number; endSec: number },
    onClickSelect: () => void
  ) => {
    if (e.button !== 0) return;
    const container = e.currentTarget.parentElement;
    const widthPx = Math.max(80, container?.getBoundingClientRect().width || 400);
    const startX = e.clientX;
    const initialSnap = projectRef.current;
    let moved = false;
    const handleMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      if (!moved && Math.abs(dx) < 4) return;
      moved = true;
      const dtSec = (dx / widthPx) * safeDur;
      const rawStart = item.startSec + dtSec;
      const targetStart = snapToGrid ? Math.round(rawStart * 4) / 4 : rawStart;
      const curProj = projectRef.current;
      const updated =
        track === 'subtitles'
          ? { ...curProj, subtitles: moveTimelineItem(curProj.subtitles, item.id, targetStart, safeDur) }
          : track === 'actions'
          ? { ...curProj, actions: moveTimelineItem(curProj.actions || [], item.id, targetStart, safeDur) }
          : { ...curProj, emojis: moveTimelineItem(curProj.emojis, item.id, targetStart, safeDur) };
      onChangeProject(updated);
    };
    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      if (moved) {
        setUndoStack((prev) => [...prev.slice(-29), initialSnap]);
        setRedoStack([]);
      } else {
        onClickSelect();
      }
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const handleSeek = (nextSec: number) => {
    const clamped = Math.max(0, Math.min(safeDur, nextSec));
    setPlayheadSec(clamped);
    if (videoRef.current && rawVideoUrl) {
      videoRef.current.currentTime = clamped;
    }
  };

  const handleTogglePlay = () => {
    if (rawVideoUrl && videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        if (videoRef.current.currentTime < safeTrimStart || videoRef.current.currentTime >= safeTrimEnd - 0.05) {
          videoRef.current.currentTime = safeTrimStart;
        }
        videoRef.current.playbackRate = project.playbackRate ?? 1;
        videoRef.current.muted = Boolean(project.audioMuted);
        videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      }
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const handleInsertEmoji = (item: (typeof CLIP_EMOJI_PALETTE)[number]) => {
    if (item.expressionId) {
      onTriggerExpression?.(item.expressionId);
    }
    const targetSec = isRecordingLive ? recordingElapsedSec : playheadSec;
    const next = insertEmojiOnTimeline(project, {
      emoji: item.emoji,
      label: item.label,
      expressionId: item.expressionId,
      startSec: targetSec,
      durationSec: 1.6,
      animation: item.defaultAnimation,
      source: isRecordingLive ? 'live-click' : 'timeline',
    });
    commitProject(next);
    const created = next.emojis[next.emojis.length - 1];
    if (created) {
      setSelectedEmojiId(created.id);
      setSelectedSubId(null);
      setSelectedActionId(null);
      setSelectedVideoClip(false);
    }
  };

  const handleAddSubtitleAtPlayhead = () => {
    const next = addSubtitleCue(project, {
      text: 'Edit caption here',
      startSec: playheadSec,
      endSec: Math.min(safeDur, playheadSec + 2.2),
    });
    commitProject(next);
    const newest = next.subtitles.find((s) => s.text === 'Edit caption here');
    if (newest) {
      setSelectedSubId(newest.id);
      setSelectedEmojiId(null);
      setSelectedActionId(null);
      setSelectedVideoClip(false);
    }
  };

  const handleAddActionAtPlayhead = () => {
    const next = addActionCue(project, {
      startSec: playheadSec,
      endSec: Math.min(safeDur, playheadSec + 1.8),
      expression: 'happy',
      movement: 'wave',
      scriptPart: activeSubtitle?.cue?.text || quickScript.slice(0, 48),
    });
    commitProject(next);
    const created = next.actions?.[next.actions.length - 1];
    if (created) {
      setSelectedActionId(created.id);
      setSelectedSubId(null);
      setSelectedEmojiId(null);
      setSelectedVideoClip(false);
    }
  };

  const handleApplyScriptTone = (nextTone: ClipScriptToneId) => {
    setScriptTone(nextTone);
    setPromptTone(nextTone);
    const sourceBase = (baseScriptRef.current || quickScript || '').trim();
    if (!sourceBase) return;
    baseScriptRef.current = sourceBase;
    const rewritten = nextTone === 'original' ? sourceBase : applyScriptTone(sourceBase, nextTone);
    setQuickScript(rewritten);
    const synced = syncSubtitlesFromScript(
      { ...project, script: rewritten, baseScript: sourceBase, scriptTone: nextTone },
      rewritten
    );
    commitProject(synced);
    const toneMeta = getScriptToneById(nextTone);
    setShareFeedback(`Adjusted script tone → ${toneMeta.label}`);
  };

  const handleApplyDirectorPrompt = (forceGenerateScript = false) => {
    const seedScript = forceGenerateScript ? '' : (baseScriptRef.current || quickScript);
    const compiled = compileDirectorPromptToStoryboard(
      directorPrompt,
      seedScript,
      {
        ...project,
        ...(forceGenerateScript ? {} : { baseScript: seedScript }),
        recipientName: recipientInput.trim() || project.recipientName,
      },
      promptTone,
      { forceGenerateScript }
    );
    setScriptTone(compiled.project.scriptTone || promptTone);
    baseScriptRef.current = compiled.project.baseScript || compiled.cleanScript;
    commitProject(compiled.project);
    setQuickScript(compiled.cleanScript);
    if (compiled.project.actions.length > 0) {
      setSelectedActionId(compiled.project.actions[0].id);
      setSelectedSubId(null);
      setSelectedEmojiId(null);
      setSelectedVideoClip(false);
    }
    saveEnrichedClipToInbox(compiled.project);
    setInboxClips(loadSavedClips());
    const toneMeta = getScriptToneById(compiled.project.scriptTone || promptTone);
    setShareFeedback(
      forceGenerateScript
        ? `Drafted new ${toneMeta.shortLabel} script + ${compiled.actionCount} timeline cues!`
        : compiled.summary
    );
  };

  const handleExportToPlatform = async (platformId: string) => {
    const res = await exportClipToSocialPlatform({
      platformId,
      project: createClipProject({
        ...project,
        script: quickScript,
        directorPrompt,
        recipientName: recipientInput.trim() || undefined,
      }),
      videoBlob: rawVideoBlob,
      shareUrl,
    });
    setInboxClips(loadSavedClips());
    const platName = SOCIAL_EXPORT_PLATFORMS.find((p) => p.id === platformId)?.name || platformId;
    if (res.handedOffToIcebreaker) {
      setShareFeedback(
        'Clip staged & opened in Icebreaker post composer with caption & 3D clip link ready!'
      );
    } else if (res.downloadedVideo && res.copied) {
      setShareFeedback(`Exported .webm clip + copied ${platName} caption!`);
    } else if (res.copied) {
      setShareFeedback(`Copied ${platName} caption + 3D link & opened ${platName}.`);
    } else {
      setShareFeedback(`Opened ${platName} share composer.`);
    }
  };

  const handleDownloadRenderedVideo = async () => {
    if (!rawVideoUrl && !rawVideoBlob) {
      setShareFeedback('Record a clip first (or use Speak & Record) before downloading .webm video.');
      return;
    }
    setIsRendering(true);
    setRenderPct(5);
    try {
      let finalBlob: Blob | null = rawVideoBlob;
      if (rawVideoUrl) {
        finalBlob = await renderEditedClipVideo({
          sourceVideoUrl: rawVideoUrl,
          project,
          onProgress: (pct) => setRenderPct(pct),
        });
      }
      if (finalBlob) {
        const slug = project.title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
        triggerBlobDownload(finalBlob, `${slug || 'avatar_clip'}.webm`);
        setShareFeedback('Downloaded edited .webm clip with burned-in subtitles & emojis!');
      }
    } catch (err: any) {
      if (rawVideoBlob) {
        triggerBlobDownload(rawVideoBlob, `avatar_clip_${project.id}.webm`);
        setShareFeedback('Downloaded captured .webm clip.');
      } else {
        setShareFeedback(err?.message || 'Unable to render clip video in this browser.');
      }
    } finally {
      setIsRendering(false);
      setRenderPct(0);
    }
  };

  const handleExportSrt = () => {
    const srt = exportSubtitlesToSrt(project.subtitles);
    if (!srt) {
      setShareFeedback('Add at least one subtitle cue to export .SRT.');
      return;
    }
    triggerBlobDownload(new Blob([srt], { type: 'text/plain;charset=utf-8' }), `${project.id}.srt`);
    setShareFeedback('Exported timed .SRT subtitles file.');
  };

  const handleSaveAndCopyLink = async () => {
    const nextInbox = saveEnrichedClipToInbox(project);
    setInboxClips(nextInbox);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareFeedback('Saved to Inbox & copied interactive 3D clip link!');
    } catch {
      setShareFeedback(`Share URL ready: ${shareUrl.slice(0, 48)}...`);
    }
  };

  const handleSendPeerShare = async () => {
    const nextInbox = saveClipToInbox(project);
    setInboxClips(nextInbox);
    const res = await shareClipWithPeers({ project, videoBlob: rawVideoBlob, shareUrl });
    if (res.method === 'native-file') {
      setShareFeedback('Shared avatar video file directly!');
    } else if (res.method === 'native-link') {
      setShareFeedback('Shared interactive 3D clip link!');
    } else if (res.method === 'clipboard') {
      setShareFeedback('Copied shareable 3D clip link to clipboard — paste in chat/SMS/email to send!');
    } else {
      setShareFeedback('Saved to Inbox. Copy the /clip link below to send to friends.');
    }
  };

  return (
    <div className="fixed inset-0 z-[140] flex items-center justify-center p-2 sm:p-4 bg-slate-950/90 backdrop-blur-xl">
      <div className="w-full max-w-5xl max-h-[94vh] flex flex-col rounded-2xl bg-slate-900 border border-cyan-400/35 shadow-2xl shadow-cyan-500/20 overflow-hidden text-white">
        {/* Top Bar */}
        <div className="px-4 py-2.5 bg-slate-950/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clapperboard className="w-4 h-4 text-cyan-400" />
            <div>
              <h2 className="text-xs sm:text-sm font-bold tracking-wide flex items-center gap-2">
                Avatar Clip Studio
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/30 text-cyan-300">
                  CapCut Timeline
                </span>
              </h2>
              <p className="text-[10px] text-slate-400 font-mono">
                {project.avatarName} • Voice: {project.voiceName} • {safeDur.toFixed(1)}s
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              title="Undo timeline edit (Ctrl/Cmd+Z)"
              aria-label="Undo edit"
              className="px-2 py-1 rounded-lg text-[11px] font-semibold border border-slate-700 bg-slate-800/70 hover:bg-slate-800 disabled:opacity-35 text-slate-200 cursor-pointer flex items-center gap-1"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Undo
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              title="Redo timeline edit (Ctrl/Cmd+Shift+Z)"
              aria-label="Redo edit"
              className="px-2 py-1 rounded-lg text-[11px] font-semibold border border-slate-700 bg-slate-800/70 hover:bg-slate-800 disabled:opacity-35 text-slate-200 cursor-pointer flex items-center gap-1"
            >
              <Redo2 className="w-3.5 h-3.5" />
              Redo
            </button>
            <button
              type="button"
              onClick={() => commitProject({ ...project, showSubtitles: !project.showSubtitles })}
              aria-pressed={project.showSubtitles}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer flex items-center gap-1 ${
                project.showSubtitles
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                  : 'bg-slate-800/70 border-slate-700 text-slate-400'
              }`}
            >
              <Subtitles className="w-3.5 h-3.5" />
              Subtitles: {project.showSubtitles ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={() => onChangeProject({ ...project, showEmojis: !project.showEmojis })}
              aria-pressed={project.showEmojis}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer flex items-center gap-1 ${
                project.showEmojis
                  ? 'bg-pink-500/20 border-pink-400/60 text-pink-200'
                  : 'bg-slate-800/70 border-slate-700 text-slate-400'
              }`}
            >
              <Smile className="w-3.5 h-3.5" />
              Emojis: {project.showEmojis ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={() => setShowInbox((v) => !v)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer flex items-center gap-1 ${
                showInbox
                  ? 'bg-indigo-600 border-indigo-400 text-white'
                  : 'bg-slate-800/70 border-slate-700 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              Clips ({inboxClips.length})
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Clip Studio"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-3">
          {showInbox && (
            <div className="rounded-xl border border-indigo-400/35 bg-slate-950/90 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-indigo-300">
                <span>Saved &amp; Sent Clips Inbox</span>
                <button
                  type="button"
                  onClick={() => setShowInbox(false)}
                  className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                >
                  Hide
                </button>
              </div>
              {inboxClips.length === 0 ? (
                <p className="text-[11px] text-slate-400">
                  No saved clips yet. Record or edit a clip and click Save / Send to keep it here.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                  {inboxClips.map((c) => {
                    const meta = enrichClipWithCatalogMeta(c);
                    return (
                      <div
                        key={c.id}
                        className="flex items-start justify-between gap-2 p-2.5 rounded-lg bg-slate-900 border border-slate-800"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-xs font-semibold truncate">{c.title}</div>
                          {meta.oneLiner && (
                            <div className="text-[10px] text-cyan-200/90 line-clamp-1">{meta.oneLiner}</div>
                          )}
                          <div className="text-[10px] text-slate-400 font-mono truncate">
                            {c.senderName} • {c.durationSec.toFixed(1)}s • {c.subtitles.length} cues • {c.emojis.length} emojis
                          </div>
                          {meta.keywords && meta.keywords.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {meta.keywords.slice(0, 4).map((kw) => (
                                <span
                                  key={kw}
                                  className="px-1.5 py-0.2 rounded bg-slate-950 border border-slate-800 text-[9px] font-mono text-purple-200"
                                >
                                  #{kw}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onChangeProject(createClipProject(meta));
                              setShowInbox(false);
                            }}
                            className="px-2 py-1 rounded bg-cyan-500/20 text-cyan-200 text-[10px] font-bold cursor-pointer"
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            onClick={() => setInboxClips(deleteSavedClip(c.id))}
                            className="p-1 rounded text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                            title="Delete saved clip"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Top Grid: Video Preview + Live Script/Style Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            {/* Preview Viewport */}
            <div className="lg:col-span-7 flex flex-col items-center justify-center rounded-xl bg-slate-950/90 border border-slate-800 p-3 space-y-2">
              <div
                className={`relative overflow-hidden rounded-xl border border-slate-700 bg-gradient-to-b from-slate-900 via-slate-950 to-indigo-950 flex items-center justify-center ${
                  project.aspectRatio === '9:16'
                    ? 'w-52 h-80'
                    : project.aspectRatio === '1:1'
                    ? 'w-64 h-64'
                    : 'w-full aspect-video max-h-72'
                }`}
              >
                {rawVideoUrl ? (
                  <video
                    ref={videoRef}
                    src={rawVideoUrl}
                    playsInline
                    onEnded={() => setIsPlaying(false)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center px-4 space-y-1.5">
                    <Video className="w-8 h-8 mx-auto text-cyan-400/75" />
                    <p className="text-xs font-semibold text-slate-200">
                      {isRecordingLive ? 'Recording Live Avatar & Voice...' : 'Preview Stage Ready'}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Subtitles &amp; emojis preview live below on the timeline, or record a clip on the right.
                    </p>
                  </div>
                )}

                {/* Top Retention Progress Bar */}
                {project.showProgressBar && (
                  <div className="pointer-events-none absolute top-0 left-0 right-0 h-1 bg-white/15 z-30">
                    <div
                      style={{ width: `${Math.min(100, Math.round((playheadSec / safeDur) * 100))}%` }}
                      className="h-full bg-gradient-to-r from-cyan-400 to-pink-500"
                    />
                  </div>
                )}

                {/* Sender pill */}
                <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/65 border border-white/15 text-[10px] font-mono text-cyan-300">
                  {project.senderName} • {project.avatarName}
                </div>

                {/* Brand Watermark Pill */}
                {project.brandName && (
                  <div className="pointer-events-none absolute top-2 right-2 px-2 py-0.5 rounded-md bg-slate-950/80 border border-cyan-400/40 text-[10px] font-extrabold uppercase tracking-wider text-white">
                    {project.brandName}
                  </div>
                )}

                {activeAction && (
                  <div
                    className={`absolute right-2 px-2 py-0.5 rounded-full bg-violet-950/85 border border-violet-400/50 text-[10px] font-mono text-violet-200 flex items-center gap-1 ${
                      project.brandName ? 'top-8' : 'top-2'
                    }`}
                  >
                    <Sparkles className="w-3 h-3 text-violet-300" />
                    {activeAction.label}
                  </div>
                )}

                {/* Broadcast Lower-Third Overlay */}
                {project.showLowerThird && (project.lowerThirdTitle || project.lowerThirdSubtitle) && (
                  <div className="pointer-events-none absolute bottom-14 left-2.5 z-20 max-w-[68%] px-2.5 py-1 rounded-lg bg-slate-950/85 border-l-4 border-cyan-400 backdrop-blur-md">
                    <div className="text-[11px] font-extrabold text-white truncate">
                      {project.lowerThirdTitle || project.avatarName}
                    </div>
                    {project.lowerThirdSubtitle && (
                      <div className="text-[9px] font-semibold text-cyan-300 truncate">
                        {project.lowerThirdSubtitle}
                      </div>
                    )}
                  </div>
                )}

                {/* CTA Action Banner */}
                {project.showCtaBanner && project.ctaBannerText && (
                  <div className="pointer-events-none absolute bottom-14 right-2.5 z-20 px-2.5 py-1 rounded-lg bg-gradient-to-r from-cyan-400 to-indigo-500 text-slate-950 text-[10px] font-extrabold shadow-lg">
                    ▶ {project.ctaBannerText}
                  </div>
                )}

                {/* TikTok / Reels Safe Zone Guide */}
                {showSafeZone && (
                  <div className="pointer-events-none absolute inset-x-3 inset-y-8 border border-dashed border-amber-400/70 rounded-lg z-30 flex items-start justify-end p-1">
                    <span className="text-[8px] font-mono bg-amber-500/20 text-amber-200 px-1 rounded">
                      SAFE ZONE
                    </span>
                  </div>
                )}

                {/* Live / Preview Emoji Overlays */}
                {activeEmojis.map((item) => (
                  <div
                    key={item.event.id}
                    style={{
                      left: `${item.event.xPct}%`,
                      top: `${item.event.yPct}%`,
                      opacity: item.opacity,
                      transform: `translate(-50%, calc(-50% + ${item.offsetY}px)) scale(${item.scale})`,
                    }}
                    className="pointer-events-none absolute text-3xl sm:text-4xl drop-shadow-[0_4px_10px_rgba(0,0,0,0.8)] select-none"
                  >
                    {item.event.emoji}
                  </div>
                ))}

                {/* Live / Preview Subtitle Overlay */}
                {activeSubtitle && (
                  <div
                    className={`pointer-events-none absolute left-3 right-3 text-center px-3 py-1.5 rounded-xl ${
                      project.subtitlePosition === 'top'
                        ? 'top-10'
                        : project.subtitlePosition === 'middle'
                        ? 'top-1/2 -translate-y-1/2'
                        : 'bottom-3'
                    } ${
                      project.subtitleStyle === 'minimal'
                        ? 'bg-transparent'
                        : 'bg-slate-950/80 border border-cyan-400/35 backdrop-blur-md'
                    }`}
                  >
                    <div
                      style={{ fontSize: `${Math.round(13 * (project.subtitleScale ?? 1))}px` }}
                      className="font-extrabold leading-snug"
                    >
                      {activeSubtitle.words.map((w, idx) => (
                        <span
                          key={idx}
                          className={`inline-block mx-0.5 px-1 rounded ${
                            project.subtitleStyle === 'kinetic' && idx === activeSubtitle.activeWordIdx
                              ? 'bg-yellow-400/25 text-yellow-300'
                              : 'text-white'
                          }`}
                        >
                          {w}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Transport & Aspect Ratio */}
              <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {isPlaying ? 'Pause' : 'Play'}
                  </button>
                  <span className="font-mono text-[11px] text-cyan-200">
                    {playheadSec.toFixed(1)}s / {safeDur.toFixed(1)}s
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  {(['16:9', '9:16', '1:1'] as const).map((ar) => (
                    <button
                      key={ar}
                      type="button"
                      onClick={() => onChangeProject({ ...project, aspectRatio: ar })}
                      className={`px-2 py-1 rounded text-[10px] font-mono font-bold border cursor-pointer ${
                        project.aspectRatio === ar
                          ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      {ar}
                    </button>
                  ))}
                  {(['kinetic', 'classic', 'minimal'] as ClipSubtitleStyle[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onChangeProject({ ...project, subtitleStyle: st })}
                      className={`px-2 py-1 rounded text-[10px] font-mono capitalize border cursor-pointer ${
                        project.subtitleStyle === st
                          ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowBroadcastBar((v) => !v)}
                    className={`px-2 py-1 rounded text-[10px] font-mono font-bold border cursor-pointer flex items-center gap-1 ${
                      showBroadcastBar
                        ? 'bg-indigo-500/30 border-indigo-400 text-indigo-100'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-indigo-400/60'
                    }`}
                  >
                    <Layers className="w-3 h-3" /> Broadcast
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSafeZone((v) => !v)}
                    className={`px-2 py-1 rounded text-[10px] font-mono font-bold border cursor-pointer ${
                      showSafeZone
                        ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    Safe Zone
                  </button>
                </div>
              </div>

              {showBroadcastBar && (
                <div className="w-full p-2.5 rounded-xl bg-slate-900/90 border border-indigo-500/35 space-y-2 text-[10px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        commitProject({
                          ...project,
                          showLowerThird: !project.showLowerThird,
                          lowerThirdTitle: project.lowerThirdTitle || project.avatarName,
                        })
                      }
                      className={`px-2 py-1 rounded border font-bold cursor-pointer ${
                        project.showLowerThird
                          ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                          : 'bg-slate-950 border-slate-700 text-slate-400'
                      }`}
                    >
                      Lower-Third: {project.showLowerThird ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => commitProject({ ...project, showCtaBanner: !project.showCtaBanner })}
                      className={`px-2 py-1 rounded border font-bold cursor-pointer ${
                        project.showCtaBanner
                          ? 'bg-indigo-500/25 border-indigo-400 text-indigo-200'
                          : 'bg-slate-950 border-slate-700 text-slate-400'
                      }`}
                    >
                      CTA Pill: {project.showCtaBanner ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => commitProject({ ...project, showProgressBar: !project.showProgressBar })}
                      className={`px-2 py-1 rounded border font-bold cursor-pointer ${
                        project.showProgressBar
                          ? 'bg-pink-500/25 border-pink-400 text-pink-200'
                          : 'bg-slate-950 border-slate-700 text-slate-400'
                      }`}
                    >
                      Progress Bar
                    </button>
                    <select
                      aria-label="Scene Backdrop Theme"
                      value={project.sceneBackdrop || 'studio-dark'}
                      onChange={(e) => commitProject({ ...project, sceneBackdrop: e.target.value as any })}
                      className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-slate-200"
                    >
                      <option value="studio-dark">Dark Studio</option>
                      <option value="sunset-warm">Warm Sunset</option>
                      <option value="emerald-lux">Emerald Lux</option>
                      <option value="neon-cyber">Neon Cyber</option>
                      <option value="clean-light">Clean Editorial</option>
                    </select>
                    <select
                      aria-label="Design Aesthetic Theme"
                      value={project.aestheticId || ''}
                      onChange={(e) => {
                        const aesId = e.target.value;
                        if (!aesId) {
                          commitProject({ ...project, aestheticId: undefined });
                          return;
                        }
                        const aes = getVideoAestheticById(aesId);
                        commitProject({
                          ...project,
                          aestheticId: aes.id,
                          sceneBackdrop: aes.sceneBackdrop,
                          subtitleStyle: aes.subtitleStyle,
                        });
                      }}
                      className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-cyan-200"
                    >
                      <option value="">Aesthetic: Classic</option>
                      {VIDEO_DESIGN_AESTHETICS.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Visual Layout Mode"
                      value={project.layoutMode || 'split_screen'}
                      onChange={(e) => commitProject({ ...project, layoutMode: e.target.value as any })}
                      className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-purple-200"
                    >
                      <option value="split_screen">Split Visual</option>
                      <option value="pip_visual">PiP Maya</option>
                      <option value="avatar_full">Full Avatar</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const rx = remixVideoProject(project, 'surprise_me');
                        commitProject(rx);
                        setShareFeedback(`Remixed: ${rx.remixMeta?.label || 'New Cut'}`);
                      }}
                      className="px-2 py-1 rounded bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-200 font-bold cursor-pointer"
                    >
                      🎲 Quick Remix
                    </button>
                    {Array.isArray(project.visualInserts) && project.visualInserts.length > 0 && (
                      <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 font-mono text-[10px]">
                        📊 {project.visualInserts.length} Visuals
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    <input
                      value={project.lowerThirdTitle || ''}
                      onChange={(e) => onChangeProject({ ...project, lowerThirdTitle: e.target.value, showLowerThird: true })}
                      placeholder="Lower-Third Name"
                      className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white"
                    />
                    <input
                      value={project.lowerThirdSubtitle || ''}
                      onChange={(e) => onChangeProject({ ...project, lowerThirdSubtitle: e.target.value, showLowerThird: true })}
                      placeholder="Title / Role Badge"
                      className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white"
                    />
                    <input
                      value={project.brandName || ''}
                      onChange={(e) => onChangeProject({ ...project, brandName: e.target.value })}
                      placeholder="Watermark Brand"
                      className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white"
                    />
                    <input
                      value={project.ctaBannerText || ''}
                      onChange={(e) => onChangeProject({ ...project, ctaBannerText: e.target.value, showCtaBanner: true })}
                      placeholder="CTA Banner Text"
                      className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Right: Record Avatar Talking + Metadata */}
            <div className="lg:col-span-5 rounded-xl bg-slate-950/90 border border-slate-800 p-3 flex flex-col justify-between space-y-2.5">
              <div className="space-y-2">
                {/* 64+ Script Library + AI Talent Role + Channel Strip */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowScriptLibrary(true)}
                    className="flex-1 min-w-[150px] px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500/20 to-indigo-500/25 hover:brightness-110 border border-cyan-400/50 text-xs font-extrabold text-cyan-100 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-cyan-300" />
                    64+ Script Library
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAbHooks((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 cursor-pointer ${
                      showAbHooks
                        ? 'bg-pink-500/25 border-pink-400 text-pink-100'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-pink-400/50'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-pink-300" /> A/B Hooks
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    aria-label="Avatar Talent Role"
                    value={project.avatarRole || 'spokesperson'}
                    onChange={(e) => {
                      const role = getTalentRoleById(e.target.value);
                      setScriptTone(role.defaultVibe);
                      setPromptTone(role.defaultVibe);
                      commitProject({
                        ...project,
                        avatarRole: role.id,
                        scriptTone: role.defaultVibe,
                        aspectRatio: role.defaultAspectRatio,
                        subtitleStyle: role.defaultSubtitleStyle,
                        lowerThirdTitle: project.lowerThirdTitle || project.avatarName,
                        lowerThirdSubtitle: role.lowerThirdPrefix,
                      });
                    }}
                    className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-amber-200 font-semibold"
                  >
                    {AVATAR_TALENT_ROLES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.emoji} {r.label}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Target Distribution Channel"
                    value={project.channelId || 'social_short'}
                    onChange={(e) => {
                      const ch = getChannelProfileById(e.target.value);
                      commitProject({
                        ...project,
                        channelId: ch.id,
                        aspectRatio: ch.aspectRatio,
                        subtitleStyle: ch.subtitleStyle,
                      });
                    }}
                    className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-cyan-200 font-semibold"
                  >
                    {CLIP_CHANNEL_PROFILES.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.emoji} {ch.label}
                      </option>
                    ))}
                  </select>
                </div>

                {showAbHooks && (
                  <div className="p-2 rounded-lg bg-pink-950/20 border border-pink-400/35 space-y-1">
                    <div className="text-[9px] font-mono uppercase text-pink-200">
                      Click an A/B Hook Variant to Apply
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {abHooks.map((hv) => (
                        <button
                          key={hv.id}
                          type="button"
                          onClick={() => {
                            setQuickScript(hv.script);
                            const synced = syncSubtitlesFromScript({ ...project, script: hv.script }, hv.script);
                            commitProject(synced);
                            setShareFeedback(`Applied ${hv.angle} A/B hook!`);
                          }}
                          className="px-1.5 py-1 rounded bg-slate-900 hover:bg-pink-500/25 border border-pink-400/40 text-[10px] font-bold text-pink-100 truncate cursor-pointer"
                        >
                          {hv.badge}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-mono uppercase text-slate-400">Clip Title</label>
                    <input
                      value={project.title}
                      onChange={(e) => onChangeProject({ ...project, title: e.target.value })}
                      className="w-full mt-0.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono uppercase text-slate-400">Your Name (Sender)</label>
                    <input
                      value={project.senderName}
                      onChange={(e) => onChangeProject({ ...project, senderName: e.target.value })}
                      className="w-full mt-0.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                    <label className="text-[10px] font-mono uppercase text-slate-400">
                      Script ({scriptMetrics.wordCount}w • ~{scriptMetrics.estimatedSec}s • Hook {scriptMetrics.hookScore}/99)
                    </label>
                    <span className="text-[10px] font-mono text-cyan-300">
                      Tone: {getScriptToneById(scriptTone).label}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1 mb-1.5">
                    {CLIP_SCRIPT_TONES.map((t) => {
                      const active = scriptTone === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleApplyScriptTone(t.id)}
                          title={t.description}
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold border cursor-pointer transition ${
                            active
                              ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                              : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {t.label}
                        </button>
                      );
                    })}
                  </div>
                  <textarea
                    aria-label="Clip script textarea"
                    value={quickScript}
                    onChange={(e) => {
                      baseScriptRef.current = e.target.value;
                      setQuickScript(e.target.value);
                      onChangeProject({
                        ...project,
                        script: e.target.value,
                        baseScript: e.target.value,
                        scriptTone,
                      });
                    }}
                    rows={2}
                    placeholder='Talk naturally here — optionally add [wave, happy] or [thinking, nod] inline...'
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>

                <div className="rounded-lg bg-violet-950/25 border border-violet-400/35 p-2 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <label className="text-[10px] font-mono uppercase text-violet-300 flex items-center gap-1">
                      <Wand2 className="w-3 h-3" /> Director Action &amp; Script Prompt
                    </label>
                    <label className="flex items-center gap-1 text-[10px] font-mono text-violet-200">
                      <span>PROMPT TONE:</span>
                      <select
                        aria-label="Prompt Generation Tone"
                        value={promptTone}
                        onChange={(e) => setPromptTone(e.target.value as ClipScriptToneId)}
                        className="bg-slate-950 border border-violet-400/40 rounded px-1.5 py-0.5 text-[10px] text-white outline-none"
                      >
                        {CLIP_SCRIPT_TONES.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {DIRECTOR_PROMPT_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setDirectorPrompt(preset.prompt);
                          baseScriptRef.current = preset.script;
                          const compiled = compileDirectorPromptToStoryboard(
                            preset.prompt,
                            preset.script,
                            {
                              ...project,
                              baseScript: preset.script,
                              aspectRatio: preset.aspectRatio,
                              recipientName: recipientInput.trim() || project.recipientName,
                            },
                            promptTone
                          );
                          setScriptTone(promptTone);
                          setQuickScript(compiled.cleanScript);
                          onChangeProject(compiled.project);
                          setShareFeedback(compiled.summary);
                        }}
                        className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-violet-500/25 border border-slate-700 text-[9px] text-violet-200 cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <textarea
                    aria-label="Director choreography prompt"
                    value={directorPrompt}
                    onChange={(e) => setDirectorPrompt(e.target.value)}
                    rows={2}
                    placeholder='e.g. "Q4 enterprise product launch — wave at 0s, confident nod when saying ROI, hands on hips at end"'
                    className="w-full px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleApplyDirectorPrompt(true)}
                      disabled={!directorPrompt.trim()}
                      className="px-2.5 py-1.5 rounded-lg bg-indigo-600/85 hover:bg-indigo-500 disabled:opacity-40 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      Draft New Script ({getScriptToneById(promptTone).shortLabel})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyDirectorPrompt(false)}
                      disabled={!directorPrompt.trim() && !quickScript.trim()}
                      className="px-2.5 py-1.5 rounded-lg bg-violet-600/80 hover:bg-violet-500 disabled:opacity-40 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Apply Prompt + Actions
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                  <span className="text-slate-400">VOICE START SPEED</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setInstantVoice(true)}
                      className={`px-2 py-0.5 rounded border cursor-pointer font-bold ${
                        instantVoice
                          ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      ⚡ Instant Voice
                    </button>
                    <button
                      type="button"
                      onClick={() => setInstantVoice(false)}
                      className={`px-2 py-0.5 rounded border cursor-pointer font-bold ${
                        !instantVoice
                          ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      🎙️ Cloud HD
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                {onSpeakScriptAndRecord && (
                  <button
                    type="button"
                    disabled={isScripting || isRecordingLive || !quickScript.trim()}
                    onClick={async () => {
                      setIsScripting(true);
                      try {
                        let actionsToRun = project.actions || [];
                        let scriptToSpeak = quickScript;
                        if (actionsToRun.length === 0 && (directorPrompt.trim() || quickScript.includes('['))) {
                          const compiled = compileDirectorPromptToStoryboard(
                            directorPrompt,
                            quickScript,
                            project,
                            scriptTone
                          );
                          onChangeProject(compiled.project);
                          actionsToRun = compiled.project.actions;
                          scriptToSpeak = compiled.cleanScript || quickScript;
                        } else {
                          const synced = syncSubtitlesFromScript(
                            { ...project, script: quickScript, actions: actionsToRun },
                            quickScript
                          );
                          onChangeProject(synced);
                        }
                        await onSpeakScriptAndRecord(scriptToSpeak, actionsToRun, { instantVoice });
                      } finally {
                        setIsScripting(false);
                      }
                    }}
                    className="px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:brightness-110 disabled:opacity-50 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isScripting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Film className="w-3.5 h-3.5" />}
                    {isScripting ? 'Starting Voice...' : 'Speak & Record Clip'}
                  </button>
                )}

                {(onStartLiveRecord || onStopLiveRecord) && (
                  <button
                    type="button"
                    onClick={() => (isRecordingLive ? onStopLiveRecord?.() : onStartLiveRecord?.())}
                    className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      isRecordingLive
                        ? 'bg-rose-600 hover:bg-rose-500 text-white animate-pulse'
                        : 'bg-slate-800 hover:bg-slate-700 border border-rose-400/40 text-rose-200'
                    }`}
                  >
                    {isRecordingLive ? <Square className="w-3.5 h-3.5 fill-current" /> : <Video className="w-3.5 h-3.5" />}
                    {isRecordingLive ? `Stop (${recordingElapsedSec.toFixed(1)}s)` : 'Record Live Convo'}
                  </button>
                )}
                </div>
              </div>
            </div>
          </div>

          {/* Clickable Emoji Palette (stamps live while talking OR inserts at timeline playhead!) */}
          <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
              <span>
                CLICKABLE EMOJIS (Tap while avatar talks or click to insert at{' '}
                <strong className="text-pink-300">{playheadSec.toFixed(1)}s</strong> on timeline)
              </span>
              <span className="text-slate-400">Facial Emojis also trigger 3D expressions</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {CLIP_EMOJI_PALETTE.map((item) => (
                <button
                  key={`${item.emoji}_${item.label}`}
                  type="button"
                  onClick={() => handleInsertEmoji(item)}
                  title={`${item.label} — click to insert onto Emoji track at ${playheadSec.toFixed(1)}s`}
                  className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-pink-500/25 border border-slate-700 hover:border-pink-400/60 text-xs flex items-center gap-1 transition cursor-pointer"
                >
                  <span className="text-sm">{item.emoji}</span>
                  <span className="text-[10px] text-slate-300 hidden sm:inline">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* CapCut-Style 3-Track Timeline Editor */}
          <div className="rounded-xl bg-slate-950/95 border border-slate-800 p-3 space-y-2">
            {/* Ruler + Scrubber */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>TIMELINE PLAYHEAD ({playheadSec.toFixed(2)}s / {safeDur.toFixed(2)}s)</span>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setSnapToGrid((s) => !s)}
                    className={`px-2 py-0.5 rounded border font-bold flex items-center gap-1 cursor-pointer ${
                      snapToGrid
                        ? 'bg-teal-500/20 border-teal-400/60 text-teal-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}
                  >
                    <Magnet className="w-3 h-3" /> Snap 0.25s
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimelineZoom((z) => (z === 1 ? 1.5 : z === 1.5 ? 2 : 1))}
                    className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <ZoomIn className="w-3 h-3" /> {timelineZoom}x
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const synced = syncSubtitlesFromScript(project, quickScript);
                      commitProject(synced);
                      setShareFeedback(`Synced ${synced.subtitles.length} subtitle cues from script!`);
                    }}
                    className="px-2 py-0.5 rounded bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-200 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" /> Sync Subtitles
                  </button>
                  <button
                    type="button"
                    onClick={handleAddActionAtPlayhead}
                    className="px-2 py-0.5 rounded bg-violet-500/20 hover:bg-violet-500/35 border border-violet-400/50 text-violet-200 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Action at {playheadSec.toFixed(1)}s
                  </button>
                  <button
                    type="button"
                    onClick={handleAddSubtitleAtPlayhead}
                    className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Subtitle at {playheadSec.toFixed(1)}s
                  </button>
                </div>
              </div>
              <input
                aria-label="Timeline playhead scrubber"
                type="range"
                min={0}
                max={safeDur}
                step={0.05}
                value={Math.min(safeDur, playheadSec)}
                onChange={(e) => handleSeek(parseFloat(e.target.value))}
                className="w-full accent-rose-500 cursor-pointer"
              />
            </div>

            {/* Track 1: Video / Audio Clip Trim, Speed & Mute */}
            <div className="grid grid-cols-12 items-center gap-2">
              <div className="col-span-2 text-[10px] font-mono font-bold text-teal-300 uppercase">
                Clip / Audio
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedVideoClip(true);
                  setSelectedSubId(null);
                  setSelectedEmojiId(null);
                  setSelectedActionId(null);
                }}
                aria-label="Select Clip Trim and Speed Track"
                className={`col-span-10 relative h-8 rounded-lg bg-slate-900 border overflow-hidden cursor-pointer text-left ${
                  selectedVideoClip ? 'border-teal-300 ring-1 ring-teal-400/60' : 'border-slate-800 hover:border-teal-500/50'
                }`}
              >
                <div
                  style={{
                    left: `${(safeTrimStart / safeDur) * 100}%`,
                    width: `${Math.max(5, ((safeTrimEnd - safeTrimStart) / safeDur) * 100)}%`,
                  }}
                  className="absolute top-1 bottom-1 rounded bg-teal-500/30 border border-teal-400/60 flex items-center justify-between px-2 text-[10px] font-mono text-teal-100 truncate"
                >
                  <span>
                    {project.avatarName} ({(project.playbackRate ?? 1).toFixed(2)}x{project.audioMuted ? ' • Muted' : ''})
                  </span>
                  <span>
                    {safeTrimStart.toFixed(1)}s – {safeTrimEnd.toFixed(1)}s
                  </span>
                </div>
                <div
                  style={{ left: `${(playheadSec / safeDur) * 100}%` }}
                  className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-rose-500"
                />
              </button>
            </div>

            {/* Track 2: Subtitles */}
            <div className="grid grid-cols-12 items-center gap-2">
              <div className="col-span-2 text-[10px] font-mono font-bold text-amber-300 uppercase">
                Subtitles ({project.subtitles.length})
              </div>
              <div
                style={{ height: `${Math.max(36, subLanes.laneCount * 28 + 8)}px` }}
                className="col-span-10 relative rounded-lg bg-slate-900 border border-slate-800 overflow-hidden"
              >
                {project.subtitles.map((cue) => {
                  const leftPct = (cue.startSec / safeDur) * 100;
                  const widthPct = Math.max(4, ((cue.endSec - cue.startSec) / safeDur) * 100);
                  const active = selectedSubId === cue.id;
                  const lane = subLanes.lanes[cue.id] ?? 0;
                  return (
                    <button
                      key={cue.id}
                      type="button"
                      onPointerDown={(e) =>
                        startTimelineDrag(e, 'subtitles', cue, () => {
                          setSelectedSubId(cue.id);
                          setSelectedEmojiId(null);
                          setSelectedActionId(null);
                          setSelectedVideoClip(false);
                          handleSeek(cue.startSec);
                        })
                      }
                      style={{ left: `${leftPct}%`, width: `${widthPct}%`, top: `${4 + lane * 28}px`, height: '24px' }}
                      title={`${cue.text} (${cue.startSec.toFixed(1)}s–${cue.endSec.toFixed(1)}s) — drag to move`}
                      className={`absolute rounded px-1.5 text-[10px] font-semibold truncate border text-left cursor-grab active:cursor-grabbing ${
                        active
                          ? 'bg-amber-500 text-slate-950 border-white z-10'
                          : 'bg-amber-500/30 text-amber-100 border-amber-400/50 hover:bg-amber-500/45'
                      }`}
                    >
                      {cue.text}
                    </button>
                  );
                })}
                <div
                  style={{ left: `${(playheadSec / safeDur) * 100}%` }}
                  className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-rose-500 z-20"
                />
              </div>
            </div>

            {/* Track 3: Emojis */}
            <div className="grid grid-cols-12 items-center gap-2">
              <div className="col-span-2 text-[10px] font-mono font-bold text-pink-300 uppercase">
                Emojis ({project.emojis.length})
              </div>
              <div
                style={{ height: `${Math.max(36, emojiLanes.laneCount * 28 + 8)}px` }}
                className="col-span-10 relative rounded-lg bg-slate-900 border border-slate-800 overflow-hidden"
              >
                {project.emojis.map((em) => {
                  const leftPct = (em.startSec / safeDur) * 100;
                  const widthPct = Math.max(5, ((em.endSec - em.startSec) / safeDur) * 100);
                  const active = selectedEmojiId === em.id;
                  const lane = emojiLanes.lanes[em.id] ?? 0;
                  return (
                    <button
                      key={em.id}
                      type="button"
                      onPointerDown={(e) =>
                        startTimelineDrag(e, 'emojis', em, () => {
                          setSelectedEmojiId(em.id);
                          setSelectedSubId(null);
                          setSelectedActionId(null);
                          setSelectedVideoClip(false);
                          handleSeek(em.startSec);
                        })
                      }
                      style={{ left: `${leftPct}%`, width: `${widthPct}%`, top: `${4 + lane * 28}px`, height: '24px' }}
                      title={`${em.emoji} ${em.label} (${em.startSec.toFixed(1)}s–${em.endSec.toFixed(1)}s) — drag to move`}
                      className={`absolute rounded px-1 text-xs font-bold truncate border flex items-center gap-1 cursor-grab active:cursor-grabbing ${
                        active
                          ? 'bg-pink-500 text-white border-white z-10'
                          : 'bg-pink-500/30 text-pink-100 border-pink-400/50 hover:bg-pink-500/45'
                      }`}
                    >
                      <span>{em.emoji}</span>
                      <span className="text-[9px] font-mono">{em.startSec.toFixed(1)}s</span>
                    </button>
                  );
                })}
                <div
                  style={{ left: `${(playheadSec / safeDur) * 100}%` }}
                  className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-rose-500 z-20"
                />
              </div>
            </div>

            {/* Track 4: Choreographed Facial Expressions & Body Actions (Non-overlapping lanes + drag) */}
            <div className="grid grid-cols-12 items-center gap-2">
              <div className="col-span-2 text-[10px] font-mono font-bold text-violet-300 uppercase">
                Actions ({project.actions?.length || 0})
              </div>
              <div
                style={{ height: `${Math.max(36, actionLanes.laneCount * 28 + 8)}px` }}
                className="col-span-10 relative rounded-lg bg-slate-900 border border-slate-800 overflow-hidden"
              >
                {(project.actions || []).map((act) => {
                  const leftPct = (act.startSec / safeDur) * 100;
                  const widthPct = Math.max(5, ((act.endSec - act.startSec) / safeDur) * 100);
                  const active = selectedActionId === act.id;
                  const lane = actionLanes.lanes[act.id] ?? 0;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onPointerDown={(e) =>
                        startTimelineDrag(e, 'actions', act, () => {
                          setSelectedActionId(act.id);
                          setSelectedSubId(null);
                          setSelectedEmojiId(null);
                          setSelectedVideoClip(false);
                          handleSeek(act.startSec);
                        })
                      }
                      style={{ left: `${leftPct}%`, width: `${widthPct}%`, top: `${4 + lane * 28}px`, height: '24px' }}
                      title={`${act.label} (${act.startSec.toFixed(1)}s–${act.endSec.toFixed(1)}s) — drag to move`}
                      className={`absolute rounded px-1.5 text-[10px] font-semibold truncate border text-left cursor-grab active:cursor-grabbing ${
                        active
                          ? 'bg-violet-500 text-white border-white z-10'
                          : 'bg-violet-500/30 text-violet-100 border-violet-400/50 hover:bg-violet-500/45'
                      }`}
                    >
                      {act.label}
                    </button>
                  );
                })}
                <div
                  style={{ left: `${(playheadSec / safeDur) * 100}%` }}
                  className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-rose-500 z-20"
                />
              </div>
            </div>

            {selectedVideoClip && (
              <div className="p-2.5 rounded-lg bg-teal-950/30 border border-teal-400/40 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono text-[10px] font-bold text-teal-300">CLIP INSPECTOR</span>
                <label className="text-[10px] font-mono text-slate-300 flex items-center gap-1">
                  Trim In
                  <input
                    aria-label="Clip Trim In"
                    type="number"
                    step={0.1}
                    min={0}
                    max={Math.max(0, safeTrimEnd - 0.5)}
                    value={safeTrimStart}
                    onChange={(e) =>
                      commitProject(updateClipTrimAndSpeed(project, { trimStartSec: parseFloat(e.target.value) || 0 }))
                    }
                    className="w-14 px-1 py-0.5 rounded bg-slate-900 border border-slate-700 text-xs"
                  />
                </label>
                <label className="text-[10px] font-mono text-slate-300 flex items-center gap-1">
                  Trim Out
                  <input
                    aria-label="Clip Trim Out"
                    type="number"
                    step={0.1}
                    min={Math.min(safeDur, safeTrimStart + 0.5)}
                    max={safeDur}
                    value={safeTrimEnd}
                    onChange={(e) =>
                      commitProject(
                        updateClipTrimAndSpeed(project, { trimEndSec: parseFloat(e.target.value) || safeDur })
                      )
                    }
                    className="w-14 px-1 py-0.5 rounded bg-slate-900 border border-slate-700 text-xs"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => commitProject(updateClipTrimAndSpeed(project, { trimStartSec: playheadSec }))}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-mono cursor-pointer"
                >
                  Set In @ {playheadSec.toFixed(1)}s
                </button>
                <button
                  type="button"
                  onClick={() => commitProject(updateClipTrimAndSpeed(project, { trimEndSec: playheadSec }))}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-mono cursor-pointer"
                >
                  Set Out @ {playheadSec.toFixed(1)}s
                </button>
                <label className="text-[10px] font-mono text-slate-300 flex items-center gap-1">
                  Length
                  <input
                    aria-label="Clip Total Duration"
                    type="number"
                    step={0.5}
                    min={1}
                    max={120}
                    value={safeDur}
                    onChange={(e) =>
                      commitProject(updateClipTrimAndSpeed(project, { durationSec: parseFloat(e.target.value) || 6 }))
                    }
                    className="w-14 px-1 py-0.5 rounded bg-slate-900 border border-slate-700 text-xs"
                  />
                </label>
                <select
                  aria-label="Playback Speed"
                  value={String(project.playbackRate ?? 1)}
                  onChange={(e) =>
                    commitProject(updateClipTrimAndSpeed(project, { playbackRate: parseFloat(e.target.value) || 1 }))
                  }
                  className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] text-white"
                >
                  {[0.5, 0.75, 1, 1.25, 1.5, 2].map((sp) => (
                    <option key={sp} value={String(sp)}>
                      {sp}x Speed
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => commitProject(updateClipTrimAndSpeed(project, { audioMuted: !project.audioMuted }))}
                  className={`px-2 py-1 rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                    project.audioMuted ? 'bg-rose-600/40 text-rose-100' : 'bg-slate-800 text-slate-200'
                  }`}
                >
                  {project.audioMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                  {project.audioMuted ? 'Muted' : 'Audio ON'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    commitProject(updateClipTrimAndSpeed(project, { trimStartSec: 0, trimEndSec: safeDur, playbackRate: 1 }))
                  }
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] cursor-pointer"
                >
                  Reset Trim
                </button>
              </div>
            )}

            {/* Selected Block Inspector */}
            {selectedAction && (
              <div className="p-2.5 rounded-lg bg-violet-950/30 border border-violet-400/40 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono text-[10px] font-bold text-violet-300">ACTION INSPECTOR</span>
                <select
                  aria-label="Action facial expression"
                  value={selectedAction.expression || 'happy'}
                  onChange={(e) =>
                    onChangeProject(
                      updateActionCue(project, selectedAction.id, {
                        expression: e.target.value as ClipExpressionId,
                      })
                    )
                  }
                  className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] text-white"
                >
                  {CLIP_EXPRESSION_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.emoji} {opt.label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Action body movement"
                  value={selectedAction.movement || 'idle'}
                  onChange={(e) =>
                    onChangeProject(
                      updateActionCue(project, selectedAction.id, {
                        movement: e.target.value as ClipBodyMovement,
                      })
                    )
                  }
                  className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] text-white"
                >
                  {CLIP_BODY_MOVEMENTS.map((mv) => (
                    <option key={mv.id} value={mv.id}>
                      {mv.emoji} {mv.label}
                    </option>
                  ))}
                </select>
                <input
                  value={selectedAction.scriptPart || ''}
                  placeholder="Script cue phrase..."
                  onChange={(e) =>
                    onChangeProject(updateActionCue(project, selectedAction.id, { scriptPart: e.target.value }))
                  }
                  className="w-36 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] text-white"
                />
                <label className="text-[10px] font-mono text-slate-300 flex items-center gap-1">
                  Start
                  <input
                    type="number"
                    step={0.1}
                    min={0}
                    max={safeDur}
                    value={selectedAction.startSec}
                    onChange={(e) =>
                      onChangeProject(
                        updateActionCue(project, selectedAction.id, {
                          startSec: parseFloat(e.target.value) || 0,
                        })
                      )
                    }
                    className="w-14 px-1 py-0.5 rounded bg-slate-900 border border-slate-700 text-xs"
                  />
                </label>
                <label className="text-[10px] font-mono text-slate-300 flex items-center gap-1">
                  End
                  <input
                    type="number"
                    step={0.1}
                    min={0.25}
                    max={safeDur}
                    value={selectedAction.endSec}
                    onChange={(e) =>
                      onChangeProject(
                        updateActionCue(project, selectedAction.id, {
                          endSec: parseFloat(e.target.value) || selectedAction.endSec,
                        })
                      )
                    }
                    className="w-14 px-1 py-0.5 rounded bg-slate-900 border border-slate-700 text-xs"
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    commitProject({
                      ...project,
                      actions: moveTimelineItem(
                        project.actions || [],
                        selectedAction.id,
                        selectedAction.startSec - 0.25,
                        safeDur
                      ),
                    })
                  }
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-mono cursor-pointer"
                >
                  ◀ -0.25s
                </button>
                <button
                  type="button"
                  onClick={() =>
                    commitProject({
                      ...project,
                      actions: moveTimelineItem(
                        project.actions || [],
                        selectedAction.id,
                        selectedAction.startSec + 0.25,
                        safeDur
                      ),
                    })
                  }
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-mono cursor-pointer"
                >
                  +0.25s ▶
                </button>
                <button
                  type="button"
                  onClick={() => commitProject(duplicateTimelineItem(project, 'actions', selectedAction.id))}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold cursor-pointer"
                >
                  Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedAction.expression) onTriggerExpression?.(selectedAction.expression);
                    if (selectedAction.movement) onTriggerMovement?.(selectedAction.movement);
                  }}
                  className="px-2 py-1 rounded bg-violet-600/40 hover:bg-violet-600 text-[10px] font-bold text-white cursor-pointer"
                >
                  Preview Pose
                </button>
                <button
                  type="button"
                  onClick={() => {
                    commitProject(deleteTimelineItem(project, 'actions', selectedAction.id));
                    setSelectedActionId(null);
                  }}
                  className="p-1.5 rounded bg-rose-600/30 hover:bg-rose-600 text-rose-200 cursor-pointer"
                  title="Delete action cue"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {selectedSub && (
              <div className="p-2.5 rounded-lg bg-amber-950/30 border border-amber-400/40 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono text-[10px] font-bold text-amber-300">SUBTITLE INSPECTOR</span>
                <input
                  value={selectedSub.text}
                  onChange={(e) =>
                    commitProject(updateSubtitleCue(project, selectedSub.id, { text: e.target.value }))
                  }
                  className="flex-1 min-w-[180px] px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white"
                />
                <label className="text-[10px] font-mono text-slate-300 flex items-center gap-1">
                  Start
                  <input
                    type="number"
                    step={0.1}
                    min={0}
                    max={safeDur}
                    value={selectedSub.startSec}
                    onChange={(e) =>
                      commitProject({
                        ...project,
                        subtitles: trimTimelineItem(
                          project.subtitles,
                          selectedSub.id,
                          parseFloat(e.target.value) || 0,
                          selectedSub.endSec,
                          safeDur
                        ),
                      })
                    }
                    className="w-14 px-1 py-0.5 rounded bg-slate-900 border border-slate-700 text-xs"
                  />
                </label>
                <label className="text-[10px] font-mono text-slate-300 flex items-center gap-1">
                  End
                  <input
                    type="number"
                    step={0.1}
                    min={0.25}
                    max={safeDur}
                    value={selectedSub.endSec}
                    onChange={(e) =>
                      commitProject({
                        ...project,
                        subtitles: trimTimelineItem(
                          project.subtitles,
                          selectedSub.id,
                          selectedSub.startSec,
                          parseFloat(e.target.value) || selectedSub.endSec,
                          safeDur
                        ),
                      })
                    }
                    className="w-14 px-1 py-0.5 rounded bg-slate-900 border border-slate-700 text-xs"
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    commitProject({
                      ...project,
                      subtitles: moveTimelineItem(project.subtitles, selectedSub.id, selectedSub.startSec - 0.25, safeDur),
                    })
                  }
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-mono cursor-pointer"
                >
                  ◀ -0.25s
                </button>
                <button
                  type="button"
                  onClick={() =>
                    commitProject({
                      ...project,
                      subtitles: moveTimelineItem(project.subtitles, selectedSub.id, selectedSub.startSec + 0.25, safeDur),
                    })
                  }
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-mono cursor-pointer"
                >
                  +0.25s ▶
                </button>
                <button
                  type="button"
                  onClick={() => commitProject(splitSubtitleCueAtTime(project, selectedSub.id, playheadSec))}
                  className="px-2 py-1 rounded bg-amber-600/35 hover:bg-amber-600/55 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Scissors className="w-3 h-3" /> Split
                </button>
                <button
                  type="button"
                  onClick={() => commitProject(duplicateTimelineItem(project, 'subtitles', selectedSub.id))}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold cursor-pointer"
                >
                  Duplicate
                </button>
                <select
                  aria-label="Subtitle position"
                  value={project.subtitlePosition || 'bottom'}
                  onChange={(e) =>
                    commitProject({ ...project, subtitlePosition: e.target.value as ClipSubtitlePosition })
                  }
                  className="px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-[10px] text-white"
                >
                  <option value="bottom">Bottom</option>
                  <option value="middle">Middle</option>
                  <option value="top">Top</option>
                </select>
                <select
                  aria-label="Subtitle scale"
                  value={String(project.subtitleScale ?? 1)}
                  onChange={(e) => commitProject({ ...project, subtitleScale: parseFloat(e.target.value) || 1 })}
                  className="px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-[10px] text-white"
                >
                  <option value="0.8">Small</option>
                  <option value="1">Medium</option>
                  <option value="1.3">Large</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    commitProject(deleteTimelineItem(project, 'subtitles', selectedSub.id));
                    setSelectedSubId(null);
                  }}
                  className="p-1.5 rounded bg-rose-600/30 hover:bg-rose-600 text-rose-200 cursor-pointer"
                  title="Delete subtitle cue"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {selectedEmoji && (
              <div className="p-2.5 rounded-lg bg-pink-950/30 border border-pink-400/40 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono text-[10px] font-bold text-pink-300">
                  EMOJI {selectedEmoji.emoji} ({selectedEmoji.label})
                </span>
                <select
                  aria-label="Swap emoji icon"
                  value={selectedEmoji.emoji}
                  onChange={(e) => {
                    const hit = CLIP_EMOJI_PALETTE.find((p) => p.emoji === e.target.value);
                    if (hit) {
                      commitProject(
                        updateEmojiEvent(project, selectedEmoji.id, {
                          emoji: hit.emoji,
                          label: hit.label,
                          expressionId: hit.expressionId,
                        })
                      );
                    }
                  }}
                  className="px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] text-white"
                >
                  {CLIP_EMOJI_PALETTE.map((item) => (
                    <option key={`${item.emoji}_${item.label}`} value={item.emoji}>
                      {item.emoji} {item.label}
                    </option>
                  ))}
                </select>
                <label className="text-[10px] font-mono text-slate-300 flex items-center gap-1">
                  Start
                  <input
                    type="number"
                    step={0.1}
                    min={0}
                    max={safeDur}
                    value={selectedEmoji.startSec}
                    onChange={(e) =>
                      commitProject({
                        ...project,
                        emojis: trimTimelineItem(
                          project.emojis,
                          selectedEmoji.id,
                          parseFloat(e.target.value) || 0,
                          selectedEmoji.endSec,
                          safeDur
                        ),
                      })
                    }
                    className="w-14 px-1 py-0.5 rounded bg-slate-900 border border-slate-700 text-xs"
                  />
                </label>
                <label className="text-[10px] font-mono text-slate-300 flex items-center gap-1">
                  End
                  <input
                    type="number"
                    step={0.1}
                    min={0.25}
                    max={safeDur}
                    value={selectedEmoji.endSec}
                    onChange={(e) =>
                      commitProject({
                        ...project,
                        emojis: trimTimelineItem(
                          project.emojis,
                          selectedEmoji.id,
                          selectedEmoji.startSec,
                          parseFloat(e.target.value) || selectedEmoji.endSec,
                          safeDur
                        ),
                      })
                    }
                    className="w-14 px-1 py-0.5 rounded bg-slate-900 border border-slate-700 text-xs"
                  />
                </label>
                <select
                  aria-label="Emoji animation style"
                  value={selectedEmoji.animation}
                  onChange={(e) =>
                    commitProject(
                      updateEmojiEvent(project, selectedEmoji.id, {
                        animation: e.target.value as ClipEmojiAnimation,
                      })
                    )
                  }
                  className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] text-white"
                >
                  <option value="pop">Pop</option>
                  <option value="float">Float</option>
                  <option value="bounce">Bounce</option>
                  <option value="pulse">Pulse</option>
                </select>
                <label className="text-[10px] font-mono text-slate-300 flex items-center gap-1">
                  Size
                  <input
                    aria-label="Emoji Scale"
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    value={selectedEmoji.scale ?? 1}
                    onChange={(e) =>
                      commitProject(
                        updateEmojiEvent(project, selectedEmoji.id, { scale: parseFloat(e.target.value) || 1 })
                      )
                    }
                    className="w-14 accent-pink-400"
                  />
                </label>
                <label className="text-[10px] font-mono text-slate-300 flex items-center gap-1">
                  X
                  <input
                    aria-label="Emoji X Position"
                    type="range"
                    min={10}
                    max={90}
                    step={2}
                    value={selectedEmoji.xPct}
                    onChange={(e) =>
                      commitProject(updateEmojiEvent(project, selectedEmoji.id, { xPct: parseFloat(e.target.value) }))
                    }
                    className="w-14 accent-pink-400"
                  />
                </label>
                <label className="text-[10px] font-mono text-slate-300 flex items-center gap-1">
                  Y
                  <input
                    aria-label="Emoji Y Position"
                    type="range"
                    min={12}
                    max={80}
                    step={2}
                    value={selectedEmoji.yPct}
                    onChange={(e) =>
                      commitProject(updateEmojiEvent(project, selectedEmoji.id, { yPct: parseFloat(e.target.value) }))
                    }
                    className="w-14 accent-pink-400"
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    commitProject(updateEmojiEvent(project, selectedEmoji.id, { xPct: 22, yPct: 26 }))
                  }
                  className="px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] cursor-pointer"
                >
                  Top-L
                </button>
                <button
                  type="button"
                  onClick={() =>
                    commitProject(updateEmojiEvent(project, selectedEmoji.id, { xPct: 78, yPct: 26 }))
                  }
                  className="px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] cursor-pointer"
                >
                  Top-R
                </button>
                <button
                  type="button"
                  onClick={() => commitProject(duplicateTimelineItem(project, 'emojis', selectedEmoji.id))}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold cursor-pointer"
                >
                  Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => {
                    commitProject(deleteTimelineItem(project, 'emojis', selectedEmoji.id));
                    setSelectedEmojiId(null);
                  }}
                  className="p-1.5 rounded bg-rose-600/30 hover:bg-rose-600 text-rose-200 cursor-pointer"
                  title="Delete emoji overlay"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer: Send to User + Export to All Social Platforms (incl. Icebreaker) */}
        <div className="px-4 py-3 bg-slate-950/95 border-t border-slate-800 space-y-2.5">
          {/* Channel Export Kit Strip (Email HTML / Blog & Website Embed / Reddit / SMS) */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2">
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10px] font-mono text-indigo-300 uppercase mr-1">
                Channel Export Kit:
              </span>
              {(['email', 'embed', 'reddit', 'sms'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setExportKitTab(tab)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase cursor-pointer ${
                    exportKitTab === tab
                      ? 'bg-indigo-500/30 border-indigo-400 text-white'
                      : 'bg-slate-900 border-slate-700 text-slate-400'
                  }`}
                >
                  {tab === 'email' ? '📧 Email HTML' : tab === 'embed' ? '🌐 Web / Blog Embed' : tab === 'reddit' ? '🤖 Reddit MD' : '💬 SMS Text'}
                </button>
              ))}
              <button
                type="button"
                onClick={async () => {
                  const textToCopy =
                    exportKitTab === 'email'
                      ? channelPackage.emailHtml
                      : exportKitTab === 'embed'
                      ? channelPackage.blogIframeHtml
                      : exportKitTab === 'reddit'
                      ? channelPackage.redditMarkdown
                      : channelPackage.smsText;
                  try {
                    await navigator.clipboard.writeText(textToCopy);
                    setShareFeedback(`Copied ${exportKitTab.toUpperCase()} distribution snippet!`);
                  } catch {
                    setShareFeedback(`Ready ${exportKitTab} package.`);
                  }
                }}
                className="px-2.5 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-[10px] font-bold text-emerald-200 cursor-pointer flex items-center gap-1"
              >
                <Copy className="w-3 h-3" /> Copy Kit
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                const stagedProj = createClipProject({
                  ...project,
                  script: quickScript,
                  directorPrompt,
                  recipientName: recipientInput.trim() || undefined,
                });
                saveEnrichedClipToInbox(stagedProj);
                stageClipForAutopilot({
                  project: stagedProj,
                  roleId: (stagedProj.avatarRole as any) || 'spokesperson',
                  channelId: (stagedProj.channelId as any) || 'social_short',
                  templateId: stagedProj.templateId,
                  brand: stagedProj.brandName || 'sentAIent',
                  campaignTitle: stagedProj.title,
                });
                enqueueAutopilotAvatarCampaign({
                  status: 'scheduled',
                  title: stagedProj.title,
                  brand: stagedProj.brandName || 'sentAIent',
                  avatarName: stagedProj.avatarName,
                  avatarUrl: stagedProj.avatarUrl,
                  roleId: (stagedProj.avatarRole as any) || 'spokesperson',
                  channelId: (stagedProj.channelId as any) || 'social_short',
                  aspectRatio: stagedProj.aspectRatio,
                  script: quickScript,
                  emailSubject: channelPackage.emailSubject,
                  shareUrl,
                  hasVideoBlob: Boolean(rawVideoBlob),
                  projectSnapshot: stagedProj,
                });
                setShareFeedback('Queued campaign & opened Autopilot AI Avatar Studio!');
                if (typeof window !== 'undefined') {
                  window.open('/autopilot/studio?fromClip=1', '_blank', 'noopener,noreferrer');
                }
              }}
              className="px-3 py-1 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-110 text-slate-950 text-[11px] font-extrabold cursor-pointer"
            >
              🚀 Send to Autopilot
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <UserCheck className="w-3.5 h-3.5 text-cyan-300" />
              <input
                aria-label="Send to user handle or email"
                value={recipientInput}
                onChange={(e) => {
                  setRecipientInput(e.target.value);
                  onChangeProject({ ...project, recipientName: e.target.value });
                }}
                placeholder="Send to user (@handle or name)..."
                className="w-52 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
              />
              <button
                type="button"
                onClick={async () => {
                  const nextProj = createClipProject({
                    ...project,
                    recipientName: recipientInput.trim() || undefined,
                  });
                  onChangeProject(nextProj);
                  saveEnrichedClipToInbox(nextProj);
                  setInboxClips(loadSavedClips());
                  const directUrl = buildDirectUserShareUrl(nextProj, recipientInput.trim() || 'friend');
                  try {
                    await navigator.clipboard.writeText(directUrl);
                    setShareFeedback(
                      `Prepared direct user clip link${recipientInput.trim() ? ` for ${recipientInput.trim()}` : ''} & copied!`
                    );
                  } catch {
                    setShareFeedback(`Direct clip link: ${directUrl.slice(0, 56)}...`);
                  }
                }}
                className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-xs font-bold text-cyan-200 cursor-pointer"
              >
                Send to User
              </button>
            </div>
            <div className="text-[11px] font-mono text-cyan-200 truncate max-w-md">
              {shareFeedback || `3D Clip Share URL: ${shareUrl.slice(0, 56)}...`}
            </div>
          </div>

          {/* Channel Export Kit Strip (Email HTML / Blog & Website Embed / Reddit / SMS) */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2">
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10px] font-mono text-indigo-300 uppercase mr-1">
                Channel Export Kit:
              </span>
              {(['email', 'embed', 'reddit', 'sms'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setExportKitTab(tab)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase cursor-pointer ${
                    exportKitTab === tab
                      ? 'bg-indigo-500/30 border-indigo-400 text-white'
                      : 'bg-slate-900 border-slate-700 text-slate-400'
                  }`}
                >
                  {tab === 'email' ? '📧 Email HTML' : tab === 'embed' ? '🌐 Web / Blog Embed' : tab === 'reddit' ? '🤖 Reddit MD' : '💬 SMS Text'}
                </button>
              ))}
              <button
                type="button"
                onClick={async () => {
                  const textToCopy =
                    exportKitTab === 'email'
                      ? channelPackage.emailHtml
                      : exportKitTab === 'embed'
                      ? channelPackage.blogIframeHtml
                      : exportKitTab === 'reddit'
                      ? channelPackage.redditMarkdown
                      : channelPackage.smsText;
                  try {
                    await navigator.clipboard.writeText(textToCopy);
                    setShareFeedback(`Copied ${exportKitTab.toUpperCase()} distribution snippet!`);
                  } catch {
                    setShareFeedback(`Ready ${exportKitTab} package.`);
                  }
                }}
                className="px-2.5 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-[10px] font-bold text-emerald-200 cursor-pointer flex items-center gap-1"
              >
                <Copy className="w-3 h-3" /> Copy Kit
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                const stagedProj = createClipProject({
                  ...project,
                  script: quickScript,
                  directorPrompt,
                  recipientName: recipientInput.trim() || undefined,
                });
                saveEnrichedClipToInbox(stagedProj);
                stageClipForAutopilot({
                  project: stagedProj,
                  roleId: (stagedProj.avatarRole as any) || 'spokesperson',
                  channelId: (stagedProj.channelId as any) || 'social_short',
                  templateId: stagedProj.templateId,
                  brand: stagedProj.brandName || 'sentAIent',
                  campaignTitle: stagedProj.title,
                });
                enqueueAutopilotAvatarCampaign({
                  status: 'scheduled',
                  title: stagedProj.title,
                  brand: stagedProj.brandName || 'sentAIent',
                  avatarName: stagedProj.avatarName,
                  avatarUrl: stagedProj.avatarUrl,
                  roleId: (stagedProj.avatarRole as any) || 'spokesperson',
                  channelId: (stagedProj.channelId as any) || 'social_short',
                  aspectRatio: stagedProj.aspectRatio,
                  script: quickScript,
                  emailSubject: channelPackage.emailSubject,
                  shareUrl,
                  hasVideoBlob: Boolean(rawVideoBlob),
                  projectSnapshot: stagedProj,
                });
                setShareFeedback('Queued campaign & opened Autopilot AI Avatar Studio!');
                if (typeof window !== 'undefined') {
                  window.open('/autopilot/studio?fromClip=1', '_blank', 'noopener,noreferrer');
                }
              }}
              className="px-3 py-1 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-110 text-slate-950 text-[11px] font-extrabold cursor-pointer"
            >
              🚀 Send to Autopilot
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10px] font-mono text-slate-400 uppercase flex items-center gap-1 mr-1">
                <Share2 className="w-3 h-3 text-cyan-300" /> Export Social:
              </span>
              {SOCIAL_EXPORT_PLATFORMS.map((plat) => (
                <button
                  key={plat.id}
                  type="button"
                  onClick={() => handleExportToPlatform(plat.id)}
                  title={`Export to ${plat.name}`}
                  className={`px-2 py-1 rounded-lg text-[10px] font-semibold border cursor-pointer transition ${
                    plat.id === 'icebreaker'
                      ? 'bg-gradient-to-r from-cyan-500/30 to-indigo-500/30 border-cyan-400 text-cyan-100 hover:brightness-110'
                      : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-cyan-400/50'
                  }`}
                >
                  {plat.id === 'icebreaker' ? '❄️ Icebreaker' : plat.shortLabel}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportSrt}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-amber-300" />
                Export .SRT
              </button>
              <button
                type="button"
                disabled={isRendering}
                onClick={handleDownloadRenderedVideo}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {isRendering ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                {isRendering ? `Rendering ${renderPct}%` : 'Download .WEBM'}
              </button>
              <button
                type="button"
                onClick={handleSaveAndCopyLink}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" />
                Copy 3D Link
              </button>
              <button
                type="button"
                onClick={handleSendPeerShare}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-pink-500 hover:brightness-110 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Send Clip
              </button>
            </div>
          </div>
        </div>
      </div>

      <ClipScriptLibraryDrawer
        isOpen={showScriptLibrary}
        onClose={() => setShowScriptLibrary(false)}
        initialRoleId={project.avatarRole}
        initialChannelId={project.channelId}
        initialGlobalTone={scriptTone}
        initialMergeVars={{
          brand: project.brandName || 'sentAIent',
          recipient: recipientInput.trim() || project.recipientName || '',
          sender: project.senderName,
          cta: project.ctaBannerText || '',
        }}
        onSelectTemplate={(payload: ScriptTemplateSelectionPayload) => {
          const ch = getChannelProfileById(payload.channelId);
          const role = getTalentRoleById(payload.roleId);
          const selectedTone = payload.toneId || 'original';
          baseScriptRef.current = payload.baseHydratedScript || payload.hydratedScript;
          const compiled = compileDirectorPromptToStoryboard(
            payload.directorPrompt,
            payload.hydratedScript,
            {
              ...project,
              title: payload.template.title,
              avatarRole: role.id,
              channelId: ch.id,
              templateId: payload.template.id,
              baseScript: baseScriptRef.current,
              scriptTone: selectedTone,
              aspectRatio: ch.aspectRatio,
              subtitleStyle: ch.subtitleStyle,
              brandName: payload.mergeVars.brand || project.brandName || 'sentAIent',
              recipientName: payload.mergeVars.recipient || recipientInput.trim() || undefined,
              lowerThirdTitle: project.avatarName,
              lowerThirdSubtitle: role.lowerThirdPrefix,
              showLowerThird: true,
              ctaBannerText: payload.cta,
              showCtaBanner: Boolean(payload.cta),
              showProgressBar: true,
            },
            selectedTone
          );
          setQuickScript(compiled.cleanScript);
          setDirectorPrompt(payload.directorPrompt);
          if (payload.mergeVars.recipient) {
            setRecipientInput(payload.mergeVars.recipient);
          }
          setScriptTone(selectedTone);
          setPromptTone(selectedTone);
          commitProject(compiled.project);
          setShowScriptLibrary(false);
          setShareFeedback(`Loaded "${payload.template.title}" (${getScriptToneById(selectedTone).shortLabel})!`);
        }}
      />
    </div>
  );
}
