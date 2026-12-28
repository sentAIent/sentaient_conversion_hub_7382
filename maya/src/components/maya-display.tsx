
"use client";

import React, { useEffect, useRef, useState } from "react";
import { Pause, Video, Square, Film, Users, Check, Upload, Volume2, X, Palette, Mic, Eye, Globe2, Layers, Activity, Clapperboard, Lock, Smile, Sparkles, SlidersHorizontal, MoreHorizontal, ZoomIn, Search } from "lucide-react";
import type { AvatarBodyPose, MayaMood, MayaSettings, MayaUserTier } from "@/lib/types";
import {
  AVATAR_CAMERA_ORDER,
  AVATAR_CAMERA_SHOTS,
  AVATAR_LIGHTING_ORDER,
  AVATAR_STAGE_LIGHTING_PRESETS,
  normalizeCameraShotId,
  normalizeLightingPresetId,
  type AvatarCameraShotId,
  type AvatarLightingPresetId,
} from "@/lib/avatar-presence";
import { AVATAR_FACIAL_EXPRESSIONS } from "@/lib/avatar-expressions";
import { cn } from "@/lib/utils";
import VrmMaya, { AvatarGesture } from "./vrm-maya";
import FourVoiceCouncilStage, { MayaCouncilRosterPicker } from "./four-voice-council-stage";
import PhotorealisticAvatarStage from "./photorealistic-avatar-stage";
import DigitalAdminDrawer from "./digital-admin-drawer";
import PersonalityEvaluationDrawer from "./personality-evaluation-drawer";
import {
  PERSONALITY_CHANGE_EVENT,
  computePersonalityReport,
  loadPersonalityEvaluation,
  type PersonalityCategoryId,
} from "@/lib/personality-evaluation";
import { hasInstitutionalOrAdminAccess } from "@/lib/ecosystem-orchestrator";
import { AVATAR_PRESET_OPTIONS, getAvatarPresetById } from "@/lib/avatar-presets";
import { ambientSoundscapes, AMBIENT_SOUNDSCAPES, type AmbientSoundscapeId } from "@/lib/ambient-soundscapes";
import { captureLiveVisionFrame, evaluateBargeIn, pickBackchannelPhrase } from "@/lib/duplex-voice-vision";
import { joinMultiplayer3DRoom, simulateRemotePeerTurn, type MultiplayerParticipant } from "@/lib/multiplayer-3d-room";
import { loadLookPosePresets, saveLookPosePreset, getUnlockedProgressionBadges, type SavedLookPosePreset } from "@/lib/look-presets-store";
import { AvatarCharacterStudio } from "./avatar-character-studio";
import { AvatarPreviewLightbox } from "./avatar-preview-lightbox";
import { mergeAvatarCustomization, type AvatarCustomizationProfile } from "@/lib/avatar-customization";

const GESTURE_OPTIONS: { id: AvatarGesture; label: string; icon: string }[] = [
  { id: 'wave', label: 'Wave', icon: '👋' },
  { id: 'thinking', label: 'Think', icon: '🤔' },
  { id: 'nod', label: 'Nod', icon: '👍' },
  { id: 'hands_on_hips', label: 'Hips', icon: '🧍' },
  { id: 'adjust_glasses', label: 'Adjust', icon: '👓' },
  { id: 'namaste_bow', label: 'Bow', icon: '🙏' },
];

type MayaDisplayProps = {
  mayaUrl: string;
  mayaMood: MayaMood;
  onMoodChange?: (mood: MayaMood) => void;
  isSpeaking: boolean;
  onStopSpeaking: () => void;
  userTier?: MayaUserTier;
  showWatermarkForTiers?: MayaUserTier[];
  audioAnalyser?: AnalyserNode | null;
  lipSyncEnabled?: boolean;
  lipSyncIntensity?: 'subtle' | 'balanced' | 'expressive';
  isRecordingClip?: boolean;
  onToggleRecordClip?: () => void;
  hasCapturedClip?: boolean;
  onDownloadCapturedClip?: () => void;
  onExportCapturedIcebreaker?: () => void;
  onDismissCapturedClip?: () => void;
  onOpenClipStudio?: () => void;
  onOpenExportModal?: () => void;
  onOpenDailyRitual?: () => void;
  onExpressionClick?: (exprId: string) => void;
  activeLiveSubtitle?: string;
  liveFloatingEmojis?: Array<{ id: string; emoji: string; xPct: number; yPct: number }>;
  recordingElapsedSec?: number;
  onStampLiveEmoji?: (item: { emoji: string; label: string; expressionId?: string }) => void;
  backdropId?: 'boardroom' | 'hologram' | 'zen' | 'cyberpunk' | 'library';
  smileStrength?: number;
  blinkFrequency?: number;
  accessories?: string[];
  clothingColor?: string;
  hairColor?: string;
  eyeColor?: string;
  chronosLineColor?: string;
  chronosCoreColor?: string;
  bodyPose?: AvatarBodyPose;
  roomPropMode?: 'none' | 'study-desk' | 'cafe' | 'ielts-examiner';
  whiteboardText?: string;
  language?: string;
  onSendDuplexTurn?: (transcript: string, cameraImageUri?: string) => void;
  onUpdateAppearance?: (patch: Partial<MayaSettings>) => void;
  facialHairStyle?: string;
  facialHairColor?: string;
  avatarCustomization?: Partial<AvatarCustomizationProfile>;
  lowPowerMode?: boolean;
  lightingPreset?: AvatarLightingPresetId;
  cameraShot?: AvatarCameraShotId;
  conversationTurnCount?: number;
  onSelectAvatar?: (mayaUrl: string, backdropId?: 'boardroom' | 'hologram' | 'zen' | 'cyberpunk' | 'library') => void;
  avatarRenderMode?: '3d' | 'photorealistic';
  onChangeAvatarRenderMode?: (mode: '3d' | 'photorealistic') => void;
  canUsePhotorealistic?: boolean;
  isStudioAdmin?: boolean;
  isLocalhostOrigin?: boolean;
  onEnableLocalAdmin?: () => void;
  onSwitchUserTier?: (tier: MayaSettings['userTier']) => void;
  onOpenSettings?: () => void;
  activeGesture?: AvatarGesture;
  onTriggerGesture?: (gesture: AvatarGesture) => void;
  onSharePersonalityProgress?: (focusCategoryId?: PersonalityCategoryId) => void;
  onAskPersonalityQuestion?: (categoryId?: PersonalityCategoryId) => void;
  isCouncilMode?: boolean;
  councilAvatars?: string[];
  activeCouncilSeat?: number;
  onSelectCouncilSeat?: (seatIdx: number) => void;
  onChangeCouncilAvatar?: (seatIdx: number, nextAvatarId: string) => void;
  onRandomizeCouncil?: () => void;
  onResetCouncil?: () => void;
  canUseClipStudio?: boolean;
};

const MayaDisplay = ({
  mayaUrl,
  mayaMood,
  onMoodChange,
  isSpeaking,
  onStopSpeaking,
  userTier = 'free',
  showWatermarkForTiers = ['free'],
  audioAnalyser,
  lipSyncEnabled = true,
  lipSyncIntensity = 'balanced',
  isRecordingClip = false,
  onToggleRecordClip,
  hasCapturedClip = false,
  onDownloadCapturedClip,
  onExportCapturedIcebreaker,
  onDismissCapturedClip,
  onOpenClipStudio,
  onOpenExportModal,
  onOpenDailyRitual,
  onExpressionClick,
  activeLiveSubtitle = '',
  liveFloatingEmojis = [],
  recordingElapsedSec = 0,
  onStampLiveEmoji,
  backdropId,
  smileStrength,
  blinkFrequency,
  accessories,
  clothingColor,
  hairColor,
  eyeColor,
  chronosLineColor,
  chronosCoreColor,
  bodyPose,
  roomPropMode,
  whiteboardText,
  language = 'en-US',
  onSendDuplexTurn,
  onUpdateAppearance,
  facialHairStyle,
  facialHairColor,
  avatarCustomization,
  lowPowerMode,
  lightingPreset = 'studio',
  cameraShot = 'portrait',
  conversationTurnCount,
  onSelectAvatar,
  avatarRenderMode = '3d',
  onChangeAvatarRenderMode,
  canUsePhotorealistic = false,
  isStudioAdmin = false,
  isLocalhostOrigin = false,
  onEnableLocalAdmin,
  onSwitchUserTier,
  onOpenSettings,
  activeGesture = 'idle',
  onTriggerGesture,
  onSharePersonalityProgress,
  onAskPersonalityQuestion,
  isCouncilMode = false,
  councilAvatars = [],
  activeCouncilSeat = 0,
  onSelectCouncilSeat,
  onChangeCouncilAvatar,
  onRandomizeCouncil,
  onResetCouncil,
  canUseClipStudio = false,
}: MayaDisplayProps) => {
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [showCouncilPicker, setShowCouncilPicker] = useState(false);
  const [showRecordChoiceMenu, setShowRecordChoiceMenu] = useState(false);
  const [showPosesFaceTray, setShowPosesFaceTray] = useState(false);
  const [showMoreToolsMenu, setShowMoreToolsMenu] = useState(false);
  const [showStageOptionsMenu, setShowStageOptionsMenu] = useState(false);
  const enterARRef = useRef<(() => void) | null>(null);
  const connectionLevel = Math.floor((120 + (conversationTurnCount || 0) * 15) / 100) + 1;
  useEffect(() => {
    if (isRecordingClip) setShowRecordChoiceMenu(false);
  }, [isRecordingClip]);
  useEffect(() => {
    if (!isCouncilMode) setShowCouncilPicker(false);
  }, [isCouncilMode]);
  const [avatarCategoryFilter, setAvatarCategoryFilter] = useState<'all' | 'professional' | 'lifestyle' | 'robot' | 'species' | 'anime' | 'ai'>('all');
  const [avatarSearchQuery, setAvatarSearchQuery] = useState('');
  const [avatarLightboxId, setAvatarLightboxId] = useState<string | null>(null);
  const [showCustomizeDrawer, setShowCustomizeDrawer] = useState(false);
  const [showDuplexDrawer, setShowDuplexDrawer] = useState(false);
  const [showRoomDrawer, setShowRoomDrawer] = useState(false);
  const [showDigitalAdminDrawer, setShowDigitalAdminDrawer] = useState(false);
  const [showPersonalityDrawer, setShowPersonalityDrawer] = useState(false);
  const [personalityPercent, setPersonalityPercent] = useState(() =>
    computePersonalityReport(loadPersonalityEvaluation()).overallPercent
  );
  useEffect(() => {
    const syncPersPct = () =>
      setPersonalityPercent(computePersonalityReport(loadPersonalityEvaluation()).overallPercent);
    window.addEventListener(PERSONALITY_CHANGE_EVENT, syncPersPct);
    window.addEventListener("storage", syncPersPct);

  return () => {
      window.removeEventListener(PERSONALITY_CHANGE_EVENT, syncPersPct);
      window.removeEventListener("storage", syncPersPct);
    };
  }, []);
  const [duplexActive, setDuplexActive] = useState(false);
  const [visionActive, setVisionActive] = useState(false);
  const [duplexStatus, setDuplexStatus] = useState<string>('Idle');
  const [duplexBackchannel, setDuplexBackchannel] = useState<string | null>(null);
  const visionVideoRef = useRef<HTMLVideoElement | null>(null);
  const visionStreamRef = useRef<MediaStream | null>(null);
  const duplexRecRef = useRef<any>(null);
  const duplexMicAnalyserRef = useRef<AnalyserNode | null>(null);
  const duplexAudioCtxRef = useRef<AudioContext | null>(null);

  const [mpRoomId, setMpRoomId] = useState('global-exchange-1');
  const [mpConnected, setMpConnected] = useState(false);
  const [mpPeerAvatarUrl, setMpPeerAvatarUrl] = useState('/avatars/enterprise/business-male-04.glb');
  const [mpPeerLang, setMpPeerLang] = useState('es');
  const [mpInput, setMpInput] = useState('');
  const [mpPeerState, setMpPeerState] = useState<MultiplayerParticipant | null>(null);
  const mpChannelRef = useRef<ReturnType<typeof joinMultiplayer3DRoom> | null>(null);

  const [lookPresets, setLookPresets] = useState<SavedLookPosePreset[]>(() => loadLookPosePresets());
  const [newPresetName, setNewPresetName] = useState('');
  const [currentSoundscape, setCurrentSoundscape] = useState<AmbientSoundscapeId>('off');
  const [showSoundscapeMenu, setShowSoundscapeMenu] = useState(false);
  const [pinnedExpr, setPinnedExpr] = useState<string | null>(null);
  const [tempExpr, setTempExpr] = useState<string | null>(null);
  const tempExprTimerRef = useRef<number | null>(null);
  const [studioResetNonce, setStudioResetNonce] = useState(0);
  const activeShotId = normalizeCameraShotId(cameraShot);
  const activeLightingId = normalizeLightingPresetId(lightingPreset);
  const activeLightingObj = AVATAR_STAGE_LIGHTING_PRESETS[activeLightingId];
  const currentPreset = getAvatarPresetById(mayaUrl);

  const clearTempExprTimer = () => {
    if (tempExprTimerRef.current !== null) {
      window.clearTimeout(tempExprTimerRef.current);
      tempExprTimerRef.current = null;
    }
  };

  const handleLeftClickExpr = (exprId: string) => {
    clearTempExprTimer();
    setPinnedExpr(null);
    setTempExpr(exprId);
    onMoodChange?.(exprId as MayaMood);
    onExpressionClick?.(exprId);
    tempExprTimerRef.current = window.setTimeout(() => {
      tempExprTimerRef.current = null;
      setTempExpr(null);
      onMoodChange?.('neutral');
    }, 2400);
  };

  const handleRightClickExpr = (e: React.MouseEvent, exprId: string) => {
    e.preventDefault();
    e.stopPropagation();
    clearTempExprTimer();
    setTempExpr(null);
    if (pinnedExpr === exprId) {
      setPinnedExpr(null);
      onMoodChange?.('neutral');
    } else {
      setPinnedExpr(exprId);
      onMoodChange?.(exprId as MayaMood);
      onExpressionClick?.(exprId);
    }
  };

  // Stop duplex & vision streams cleanly on unmount
  useEffect(() => {

  return () => {
      clearTempExprTimer();
      try { duplexRecRef.current?.stop?.(); } catch {}
      try { visionStreamRef.current?.getTracks().forEach((t) => t.stop()); } catch {}
      try { duplexAudioCtxRef.current?.close(); } catch {}
      try { mpChannelRef.current?.leave(); } catch {}
    };
  }, []);

  // VAD Barge-In Monitor while Duplex Mode is active
  useEffect(() => {
    if (!duplexActive) return;
    const id = window.setInterval(() => {
      const { shouldInterrupt } = evaluateBargeIn({
        analyser: duplexMicAnalyserRef.current,
        isAvatarSpeaking: isSpeaking,
      });
      if (shouldInterrupt) {
        onStopSpeaking();
        setDuplexStatus('Interrupted — listening to you!');
      }
    }, 180);

  return () => window.clearInterval(id);
  }, [duplexActive, isSpeaking, onStopSpeaking]);

  const toggleDuplexMode = async () => {
    if (duplexActive) {
      setDuplexActive(false);
      setDuplexStatus('Idle');
      try { duplexRecRef.current?.stop?.(); } catch {}
      duplexRecRef.current = null;
      return;
    }
    try {
      const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      duplexAudioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(micStream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      src.connect(analyser);
      duplexMicAnalyserRef.current = analyser;
    } catch {
      // SpeechRecognition can still run if mic analyser isn't granted
    }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SR) {
      const rec = new SR();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang = language || 'en-US';
      rec.onresult = (ev: any) => {
        const last = ev.results?.[ev.results.length - 1];
        const transcript = last?.[0]?.transcript?.trim();
        if (!transcript) return;
        if (isSpeaking) onStopSpeaking();
        setDuplexBackchannel(pickBackchannelPhrase(language, Date.now()));
        setDuplexStatus(`Heard: "${transcript.slice(0, 42)}..."`);
        const frame = visionActive ? captureLiveVisionFrame(visionVideoRef.current) : undefined;
        onSendDuplexTurn?.(transcript, frame);
      };
      rec.onerror = () => setDuplexStatus('Listening paused');
      try { rec.start(); } catch {}
      duplexRecRef.current = rec;
    }
    setDuplexActive(true);
    setDuplexStatus('Live Duplex Active — interrupt anytime');
  };

  const toggleLiveVision = async (mode: 'camera' | 'screen') => {
    if (visionActive) {
      visionStreamRef.current?.getTracks().forEach((t) => t.stop());
      visionStreamRef.current = null;
      if (visionVideoRef.current) visionVideoRef.current.srcObject = null;
      setVisionActive(false);
      return;
    }
    try {
      const stream =
        mode === 'screen'
          ? await navigator.mediaDevices.getDisplayMedia({ video: true })
          : await navigator.mediaDevices.getUserMedia({ video: true });
      visionStreamRef.current = stream;
      if (visionVideoRef.current) {
        visionVideoRef.current.srcObject = stream;
      }
      setVisionActive(true);
    } catch {
      setDuplexStatus('Camera/Screen permission denied');
    }
  };

  const activeStudioDrawer = showCustomizeDrawer
    ? 'customize'
    : showAvatarPicker
    ? 'avatar'
    : showDuplexDrawer
    ? 'duplex'
    : showRoomDrawer
    ? 'room'
    : isCouncilMode && showCouncilPicker
    ? 'council'
    : null;

  return (
    <div className="flex-1 w-full h-full min-h-[55vh] md:min-h-0 relative flex flex-col overflow-hidden bg-slate-950">
      {/* Zone 1: Docked Top Stage Utility Bar (outside 3D viewport) */}
      <div className="shrink-0 z-20 bg-slate-950/95 backdrop-blur-md border-b border-white/10 px-2.5 py-1 flex flex-col gap-1">
        <div className="flex items-center justify-between gap-1.5 flex-wrap">
          <div className="flex items-center gap-1 flex-wrap">
            <div
              role="group"
              aria-label="Camera Shots"
              className="flex items-center gap-0.5 p-0.5 rounded-full bg-slate-900/90 border border-white/10"
            >
              {AVATAR_CAMERA_ORDER.map((shotId) => {
                const shot = AVATAR_CAMERA_SHOTS[shotId];
                const isShot = activeShotId === shotId;

  return (
                  <button
                    key={shotId}
                    type="button"
                    data-testid={`maya-studio-shot-${shotId}`}
                    onClick={() => onUpdateAppearance?.({ cameraShot: shotId })}
                    className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-mono font-bold transition-all cursor-pointer",
                      isShot
                        ? "bg-cyan-400 text-slate-950 shadow"
                        : "text-slate-300 hover:text-white hover:bg-slate-800/80"
                    )}
                    title={`Camera framing: ${shot.label}`}
                  >
                    {shot.shortLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              data-testid="maya-studio-reset-view-btn"
              onClick={() => {
                setStudioResetNonce((n) => n + 1);
                onTriggerGesture?.('idle');
              }}
              className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold text-slate-300 bg-slate-900/90 hover:bg-slate-800 border border-white/15 cursor-pointer"
              title="Reset camera angle, pose, and manual limb drags"
            >
              ↺ Reset
            </button>
          </div>

          <div className="relative flex items-center gap-1.5">
            {showStageOptionsMenu && (
              <div
                className="fixed inset-0 z-20"
                onClick={() => setShowStageOptionsMenu(false)}
                aria-hidden="true"
              />
            )}

            <button
              type="button"
              data-testid="maya-studio-lipsync-toggle"
              aria-pressed={lipSyncEnabled}
              onClick={() => onUpdateAppearance?.({ lipSyncEnabled: !lipSyncEnabled })}
              className={cn(
                "px-2 py-0.5 rounded-full text-[10px] font-mono transition-all flex items-center gap-1 select-none cursor-pointer border",
                lipSyncEnabled
                  ? "bg-cyan-500/15 text-cyan-200 border-cyan-400/40 hover:bg-cyan-500/25"
                  : "bg-slate-900/90 text-amber-200 border-amber-400/45 hover:bg-slate-800"
              )}
              title={
                lipSyncEnabled
                  ? "Turn off avatar mouth lip-sync (voice keeps playing)"
                  : "Turn on avatar mouth lip-sync"
              }
            >
              <Smile className="w-3 h-3" />
              <span>Lip {lipSyncEnabled ? "ON" : "OFF"}</span>
            </button>

            <button
              type="button"
              data-testid="maya-studio-poses-toggle"
              aria-expanded={showPosesFaceTray}
              onClick={() => setShowPosesFaceTray((v) => !v)}
              className={cn(
                "px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold transition-all flex items-center gap-1 cursor-pointer border",
                showPosesFaceTray || activeGesture !== 'idle' || pinnedExpr || tempExpr
                  ? "bg-indigo-500/25 text-indigo-200 border-indigo-400/50"
                  : "bg-slate-900/90 text-slate-200 border-white/15 hover:bg-slate-800"
              )}
              title="Toggle Poses & Facial Expression Reactions"
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>Poses &amp; Face</span>
            </button>

            {onChangeAvatarRenderMode && (
              <button
                type="button"
                data-testid="maya-studio-render-mode-toggle"
                onClick={() => {
                  if (avatarRenderMode === 'photorealistic') {
                    onChangeAvatarRenderMode?.('3d');
                    return;
                  }
                  if (!canUsePhotorealistic) {
                    onOpenSettings?.();
                    return;
                  }
                  onChangeAvatarRenderMode?.('photorealistic');
                }}
                className={cn(
                  "px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border transition-all flex items-center gap-1 cursor-pointer",
                  avatarRenderMode === 'photorealistic'
                    ? "bg-amber-400 text-slate-950 border-amber-200"
                    : canUsePhotorealistic
                    ? "bg-slate-900/90 hover:bg-slate-800 text-amber-200 border-amber-400/40"
                    : "bg-slate-900/90 hover:bg-slate-800 text-slate-300 border-white/15"
                )}
                title={
                  canUsePhotorealistic
                    ? 'Toggle Option 2 (Enhanced 3D Default) vs Option 1 (Live Photorealistic Streaming)'
                    : 'Option 1 Live Streaming requires Premium or Enterprise tier'
                }
              >
                {!canUsePhotorealistic && <Lock className="w-2.5 h-2.5 text-amber-300" />}
                <span>{avatarRenderMode === 'photorealistic' ? 'LIVE HD' : '3D • LIVE'}</span>
              </button>
            )}

            <button
              type="button"
              data-testid="maya-studio-stage-menu-btn"
              onClick={() => setShowStageOptionsMenu((v) => !v)}
              className={cn(
                "px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border transition-all cursor-pointer",
                showStageOptionsMenu
                  ? "bg-cyan-500/20 text-cyan-200 border-cyan-400/50"
                  : "bg-slate-900/90 hover:bg-slate-800 text-slate-300 border-white/15"
              )}
              title="Lighting, Lip-Sync Intensity, AR & Admin Controls"
            >
              Stage ▾
            </button>

            {showStageOptionsMenu && (
              <div className="absolute right-0 top-full mt-1.5 z-30 w-60 rounded-2xl border border-cyan-400/35 bg-slate-950/95 p-2.5 shadow-2xl backdrop-blur-xl space-y-2 text-[11px]">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-300 px-1">
                  <span className="inline-flex items-center gap-1.5">
                    <span className={cn("w-2 h-2 rounded-full", isSpeaking ? "bg-emerald-400 animate-ping" : "bg-cyan-400")} />
                    {isSpeaking ? "SPEAKING" : "ACTIVE"}
                  </span>
                  <span className="text-cyan-300 font-bold">LVL {connectionLevel}</span>
                </div>

                <button
                  type="button"
                  data-testid="maya-studio-lighting-btn"
                  onClick={() => {
                    const idx = AVATAR_LIGHTING_ORDER.indexOf(activeLightingId);
                    const next = AVATAR_LIGHTING_ORDER[(idx + 1) % AVATAR_LIGHTING_ORDER.length];
                    onUpdateAppearance?.({ lightingPreset: next });
                  }}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-left text-amber-200 font-mono text-[10px] cursor-pointer flex items-center justify-between"
                >
                  <span>☀ Lighting</span>
                  <span>{activeLightingObj.label}</span>
                </button>

                {lipSyncEnabled && (
                  <div className="space-y-1 px-1">
                    <div className="text-[10px] font-mono text-slate-400">Lip-Sync Intensity</div>
                    <div className="grid grid-cols-3 gap-1">
                      {(['subtle', 'balanced', 'expressive'] as const).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          data-testid={lvl === lipSyncIntensity ? "maya-studio-lipsync-intensity" : undefined}
                          onClick={() => onUpdateAppearance?.({ lipSyncIntensity: lvl })}
                          className={cn(
                            "px-1.5 py-1 rounded-lg text-[10px] font-mono capitalize border cursor-pointer",
                            lipSyncIntensity === lvl
                              ? "bg-cyan-500/25 border-cyan-400/60 text-cyan-100 font-bold"
                              : "bg-slate-900 border-white/10 text-slate-400 hover:text-white"
                          )}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowStageOptionsMenu(false);
                    enterARRef.current?.();
                  }}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 font-mono font-bold text-[10px] cursor-pointer text-left"
                >
                  Enter Augmented Reality (AR)
                </button>

                {isStudioAdmin ? (
                  <div className="pt-1 border-t border-white/10 space-y-1">
                    <div className="text-[10px] font-mono text-amber-300/80 px-1">Admin QA Tier</div>
                    <select
                      data-testid="maya-studio-admin-tier-switcher"
                      aria-label="Admin Subscription Tier Switcher"
                      value={userTier}
                      onChange={(e) => onSwitchUserTier?.(e.target.value as MayaSettings['userTier'])}
                      className="w-full px-2 py-1 rounded-lg text-[10px] font-mono font-bold bg-amber-500/20 text-amber-200 border border-amber-400/45 outline-none cursor-pointer"
                    >
                      <option value="free" className="bg-slate-950 text-white">FREE</option>
                      <option value="pro" className="bg-slate-950 text-white">PRO</option>
                      <option value="premium" className="bg-slate-950 text-white">PREMIUM</option>
                      <option value="enterprise" className="bg-slate-950 text-white">ENTERPRISE</option>
                      <option value="admin" className="bg-slate-950 text-white">ADMIN</option>
                    </select>
                  </div>
                ) : (
                  isLocalhostOrigin && (
                    <button
                      type="button"
                      data-testid="maya-studio-local-admin-btn"
                      onClick={() => {
                        setShowStageOptionsMenu(false);
                        onEnableLocalAdmin?.();
                      }}
                      className="w-full px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 font-mono font-bold text-[10px] cursor-pointer text-left"
                    >
                      Enable Admin QA Switcher
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        </div>

        {/* Collapsible Docked Poses & Facial Expressions Sub-Strip (pushes stage down cleanly, never overlaps face) */}
        {showPosesFaceTray && (
          <div className="pt-1.5 border-t border-white/10 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center flex-wrap gap-1">
              <span className="text-[10px] font-mono text-cyan-400/75 uppercase pr-1 font-bold select-none">
                Poses:
              </span>
              {GESTURE_OPTIONS.map((g) => {
                const isAct = activeGesture === g.id;

  return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onTriggerGesture?.(isAct ? 'idle' : g.id)}
                    className={cn(
                      "px-2 py-0.5 rounded-full text-xs transition-all flex items-center gap-1 select-none cursor-pointer",
                      isAct
                        ? "bg-gradient-to-r from-cyan-500 to-teal-400 text-slate-950 font-bold shadow"
                        : "text-slate-300 hover:text-cyan-200 hover:bg-slate-800/80"
                    )}
                    title={`Trigger 3D Avatar Pose: ${g.label}`}
                  >
                    <span>{g.icon}</span>
                    <span className="text-[11px] font-medium">{g.label}</span>
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Avatar Facial Expressions"
              className="flex items-center flex-wrap gap-1"
            >
              <span className="text-[10px] font-mono text-indigo-300/80 uppercase pr-1 font-bold select-none">
                Face:
              </span>
              {AVATAR_FACIAL_EXPRESSIONS.map((expr) => {
                const isPinned = pinnedExpr === expr.id;
                const isTemp = !isPinned && tempExpr === expr.id;

  return (
                  <button
                    key={expr.id}
                    type="button"
                    onClick={() => handleLeftClickExpr(expr.id)}
                    onContextMenu={(e) => handleRightClickExpr(e, expr.id)}
                    aria-label={`${expr.label} expression`}
                    aria-pressed={isPinned}
                    title={
                      isPinned
                        ? `${expr.label} engaged (right-click to release, left-click for temporary)`
                        : `${expr.label} — left-click: temporary · right-click: hold`
                    }
                    className={cn(
                      "relative px-1.5 py-0.5 rounded-full text-xs transition-all flex items-center gap-1 select-none cursor-pointer",
                      isPinned
                        ? "bg-gradient-to-r from-indigo-500 to-cyan-400 text-slate-950 font-bold ring-1 ring-white shadow"
                        : isTemp
                        ? "bg-indigo-500/40 text-white font-semibold ring-1 ring-cyan-300/80"
                        : "text-slate-200 hover:bg-slate-800/85"
                    )}
                  >
                    <span className="text-sm leading-none">{expr.emoji}</span>
                  </button>
                );
              })}
            </div>
            <span className="text-[10px] font-mono text-slate-400 select-none hidden xl:inline">
              Right-click drag head/limbs on stage
            </span>
          </div>
        )}
      </div>

      {/* Zone 2: Unobstructed 3D Avatar Stage Viewport (+ Docked Side/Bottom Studio Pane) */}
      <div className="relative flex-1 min-h-0 w-full flex flex-col lg:flex-row overflow-hidden">
        <div
          data-testid="maya-live-avatar-stage"
          className={cn(
            "relative min-h-0 min-w-0 w-full flex flex-col overflow-hidden transition-all duration-200",
            activeStudioDrawer
              ? "shrink-0 h-[36%] min-h-[185px] lg:h-full lg:flex-1 lg:min-w-[240px] border-b lg:border-b-0 border-cyan-400/20"
              : "flex-1"
          )}
        >
          {activeStudioDrawer && (
            <div className="pointer-events-none absolute top-2 left-2 z-20 px-2 py-0.5 rounded-full bg-slate-950/75 border border-cyan-400/35 text-[9px] font-mono uppercase tracking-wider text-cyan-200 backdrop-blur-sm">
              Live Preview
            </div>
          )}
        {isCouncilMode && councilAvatars.length === 4 ? (
          <FourVoiceCouncilStage
            councilAvatars={councilAvatars}
            activeSeat={activeCouncilSeat}
            onSelectSeat={onSelectCouncilSeat}
            onChangeAvatar={onChangeCouncilAvatar}
            avatarRenderMode={avatarRenderMode}
            backdropId={backdropId}
            mayaMood={mayaMood}
            isSpeaking={isSpeaking}
            audioAnalyser={audioAnalyser}
            lipSyncEnabled={lipSyncEnabled}
            lipSyncIntensity={lipSyncIntensity}
            activeGesture={activeGesture}
            conversationTurnCount={conversationTurnCount}
            onOpenSettings={onOpenSettings}
          />
        ) : avatarRenderMode === 'photorealistic' ? (
          <PhotorealisticAvatarStage
            mayaUrl={mayaUrl}
            isSpeaking={isSpeaking}
            audioAnalyser={audioAnalyser}
            onSwitchTo3D={() => onChangeAvatarRenderMode?.('3d')}
            onOpenSettings={onOpenSettings}
          />
        ) : (
        <VrmMaya
          mayaUrl={mayaUrl}
          emotion={(pinnedExpr || tempExpr || mayaMood) as any}
          isSpeaking={isSpeaking}
          audioAnalyser={audioAnalyser}
          lipSyncEnabled={lipSyncEnabled}
          lipSyncIntensity={lipSyncIntensity}
          userTier={userTier}
          showWatermarkForTiers={showWatermarkForTiers}
          backdropId={backdropId}
          smileStrength={smileStrength}
          blinkFrequency={blinkFrequency}
          accessories={accessories}
          clothingColor={clothingColor}
          hairColor={hairColor}
          eyeColor={eyeColor}
          chronosLineColor={chronosLineColor}
          chronosCoreColor={chronosCoreColor}
          bodyPose={bodyPose}
          roomPropMode={roomPropMode}
          whiteboardText={whiteboardText}
          peerAvatarUrl={mpConnected ? mpPeerAvatarUrl : undefined}
          peerIsSpeaking={mpPeerState?.isSpeaking}
          peerName={mpPeerState?.name || 'Remote Partner'}
          peerSubtitle={mpPeerState?.lastTranslatedText}
          facialHairStyle={facialHairStyle}
          facialHairColor={facialHairColor}
          avatarCustomization={avatarCustomization}
          lowPowerMode={lowPowerMode}
          lightingPreset={activeLightingId}
          cameraShot={activeShotId}
          resetViewNonce={studioResetNonce}
          hideBuiltInOverlays={true}
          enterARRef={enterARRef}
          conversationTurnCount={conversationTurnCount}
          activeGesture={activeGesture}
          onSelectAvatar={onSelectAvatar}
          onOpenSettings={onOpenSettings}
        />
        )}

        {isRecordingClip && onStampLiveEmoji && (
          <div className="pointer-events-auto absolute top-3 left-3 z-20 flex items-center flex-wrap gap-1 px-2 py-1 bg-rose-950/85 backdrop-blur-md border border-rose-400/45 rounded-2xl shadow-lg">
            <span className="text-[10px] font-mono text-rose-200 font-bold uppercase pr-1">
              REC Stamp:
            </span>
            {[
              { emoji: '🔥', label: 'Fire' },
              { emoji: '✨', label: 'Sparkles' },
              { emoji: '💡', label: 'Idea' },
              { emoji: '🚀', label: 'Launch' },
              { emoji: '👏', label: 'Clap' },
              { emoji: '❤️', label: 'Heart' },
              { emoji: '💯', label: '100' },
              { emoji: '🎉', label: 'Celebrate' },
            ].map((re) => (
              <button
                key={re.label}
                type="button"
                onClick={() => onStampLiveEmoji(re)}
                title={`Stamp ${re.emoji} onto Clip Emoji timeline while talking`}
                className="w-7 h-7 rounded-lg bg-black/35 hover:bg-pink-500/35 border border-white/10 text-sm flex items-center justify-center transition hover:scale-110 cursor-pointer"
              >
                {re.emoji}
              </button>
            ))}
          </div>
        )}

        {hasCapturedClip && !isRecordingClip && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex flex-wrap items-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-950/95 border border-emerald-400/50 text-white text-xs shadow-2xl backdrop-blur-xl">
            <span className="font-mono font-bold text-emerald-300">Live Clip Ready</span>
            {onOpenClipStudio && (
              <button
                type="button"
                onClick={onOpenClipStudio}
                className="px-2.5 py-1 rounded-lg bg-pink-500/25 hover:bg-pink-500/40 border border-pink-400/50 text-pink-200 font-bold cursor-pointer"
              >
                Edit in Clip Studio
              </button>
            )}
            {onDownloadCapturedClip && (
              <button
                type="button"
                onClick={onDownloadCapturedClip}
                className="px-2.5 py-1 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-400/50 text-emerald-100 font-bold cursor-pointer"
              >
                Download .WEBM
              </button>
            )}
            {onExportCapturedIcebreaker && (
              <button
                type="button"
                onClick={onExportCapturedIcebreaker}
                className="px-2.5 py-1 rounded-lg bg-cyan-500/25 hover:bg-cyan-500/40 border border-cyan-400/50 text-cyan-200 font-bold cursor-pointer"
              >
                ❄️ Icebreaker
              </button>
            )}
            {onDismissCapturedClip && (
              <button
                type="button"
                aria-label="Dismiss captured clip banner"
                onClick={onDismissCapturedClip}
                className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        )}

        {/* Live Recording Status + Floating Emoji Pops + Live Subtitle Preview */}
        {isRecordingClip && (
          <>
            <div className="absolute top-4 right-4 z-20 flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-600/90 border border-rose-300/60 text-white text-xs font-mono font-bold shadow-xl backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-white animate-ping" />
              <span>REC {recordingElapsedSec.toFixed(1)}s</span>
            </div>
            {liveFloatingEmojis.map((pop) => (
              <div
                key={pop.id}
                style={{ left: `${pop.xPct}%`, top: `${pop.yPct}%` }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-20 text-4xl animate-bounce drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]"
              >
                {pop.emoji}
              </div>
            ))}
            {activeLiveSubtitle && (
              <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-20 max-w-lg px-4 py-1.5 rounded-xl bg-slate-950/85 border border-cyan-400/40 text-white text-sm font-bold text-center shadow-2xl backdrop-blur-md">
                {activeLiveSubtitle}
              </div>
            )}
          </>
        )}

        </div>

        {/* Docked Non-Obstructing Studio Menu Pane (side-by-side on desktop, below compact preview on small screens) */}
        {activeStudioDrawer && (
          <div
            data-testid="maya-docked-studio-pane"
            className="shrink-0 w-full flex-1 lg:flex-none lg:w-[56%] lg:min-w-[285px] lg:max-w-[390px] xl:w-[400px] lg:h-full min-h-0 overflow-y-auto overflow-x-hidden bg-slate-950/95 backdrop-blur-xl border-t lg:border-t-0 lg:border-l border-cyan-400/30 p-3 shadow-2xl z-20"
          >
        {/* Docked Quick Avatar Picker Drawer */}
        {showAvatarPicker && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 mb-2.5 pb-2 border-b border-cyan-400/15">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-300 font-mono flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-cyan-400" />
                  Select 3D Avatar & Style
                </span>
                <div className="flex items-center gap-1.5">
                  {onOpenSettings && (
                    <button
                      onClick={() => {
                        setShowAvatarPicker(false);
                        onOpenSettings();
                      }}
                      className="text-[11px] text-cyan-300 hover:text-cyan-200 flex items-center gap-1 font-mono bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-400/30 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                    >
                      <Upload className="w-3 h-3" />
                      Upload .VRM / .GLB
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowAvatarPicker(false)}
                    aria-label="Close avatar selector"
                    className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 border border-transparent hover:border-slate-700 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 mb-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={avatarSearchQuery}
                    onChange={(e) => setAvatarSearchQuery(e.target.value)}
                    placeholder="Search name, robot, species, role..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-400 outline-none focus:border-cyan-400/60"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 mb-2.5">
                {[
                  { id: 'all' as const, label: 'All' },
                  { id: 'professional' as const, label: 'Executives' },
                  { id: 'lifestyle' as const, label: 'Everyday & Active' },
                  { id: 'robot' as const, label: 'Robots' },
                  { id: 'species' as const, label: 'Species' },
                  { id: 'anime' as const, label: 'Anime / VRM' },
                  { id: 'ai' as const, label: 'AI & Art' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setAvatarCategoryFilter(cat.id)}
                    className={cn(
                      "px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors cursor-pointer",
                      avatarCategoryFilter === cat.id
                        ? cat.id === 'professional'
                          ? "bg-amber-400 text-slate-950 border-amber-200"
                          : cat.id === 'lifestyle'
                          ? "bg-emerald-400 text-slate-950 border-emerald-200"
                          : cat.id === 'species'
                          ? "bg-rose-400 text-slate-950 border-rose-200"
                          : "bg-cyan-500 text-slate-950 border-cyan-300"
                        : cat.id === 'professional'
                        ? "bg-amber-500/15 text-amber-300 border-amber-400/40 hover:bg-amber-500/25"
                        : cat.id === 'lifestyle'
                        ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/40 hover:bg-emerald-500/25"
                        : cat.id === 'species'
                        ? "bg-rose-500/15 text-rose-300 border-rose-400/40 hover:bg-rose-500/25"
                        : "bg-slate-900 text-slate-300 border-slate-700 hover:border-cyan-400/40"
                    )}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
              {(() => {
                const q = avatarSearchQuery.trim().toLowerCase();
                const filteredPresets = AVATAR_PRESET_OPTIONS.filter((preset) => {
                  if (avatarCategoryFilter === 'professional' && !(preset.isProfessional || preset.styleCategory === 'professional')) return false;
                  if (avatarCategoryFilter === 'lifestyle' && preset.styleCategory !== 'lifestyle') return false;
                  if (avatarCategoryFilter === 'robot' && preset.styleCategory !== 'robot') return false;
                  if (avatarCategoryFilter === 'species' && preset.styleCategory !== 'species') return false;
                  if (avatarCategoryFilter === 'anime' && preset.styleCategory !== 'anime') return false;
                  if (avatarCategoryFilter === 'ai' && !['hologram-orb', 'sculpture'].includes(preset.styleCategory)) return false;
                  if (!q) return true;
                  return `${preset.name} ${preset.subtitle} ${preset.badge} ${preset.styleCategory}`.toLowerCase().includes(q);
                });

  return (
                  <>
                    <div className="grid grid-cols-2 gap-2 pr-0.5">
                      {filteredPresets.map((preset) => {
                        const isSelected =
                          mayaUrl === preset.id ||
                          (mayaUrl === '/avatars/companion.vrm' && preset.id === '/avatars/avatar-sample-a.vrm');

  return (
                          <div
                            key={preset.id}
                            className={cn(
                              "text-left p-2 rounded-xl border transition-all duration-200 flex flex-col justify-between relative group",
                              isSelected
                                ? "bg-cyan-500/15 border-cyan-400 shadow-lg shadow-cyan-500/15"
                                : preset.enterpriseRecommended
                                ? "bg-slate-900/90 border-amber-400/35 hover:border-amber-300 hover:bg-slate-800/90"
                                : "bg-slate-900/80 border-slate-700/80 hover:border-cyan-400/40 hover:bg-slate-800/80"
                            )}
                          >
                            <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-slate-950 border border-white/10 mb-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectAvatar?.(preset.id, preset.backdropId);
                                  setShowAvatarPicker(false);
                                }}
                                className="w-full h-full block cursor-pointer"
                                aria-label={`Select ${preset.name}`}
                              >
                                {preset.thumbnailUrl ? (
                                  <img
                                    src={preset.thumbnailUrl}
                                    alt={preset.name}
                                    loading="lazy"
                                    className="w-full h-full object-cover object-top"
                                  />
                                ) : (
                                  <span
                                    className="w-full h-full flex items-center justify-center text-sm font-bold text-white"
                                    style={{ backgroundColor: preset.swatchHex }}
                                  >
                                    {preset.name.slice(0, 2).toUpperCase()}
                                  </span>
                                )}
                              </button>
                              <button
                                type="button"
                                data-testid="avatar-zoom-btn"
                                aria-label={`Enlarge preview of ${preset.name}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setAvatarLightboxId(preset.id);
                                }}
                                className="absolute top-1.5 right-1.5 w-7 h-7 rounded-lg bg-slate-950/75 hover:bg-cyan-400 hover:text-slate-950 border border-white/25 text-white flex items-center justify-center transition cursor-pointer"
                              >
                                <ZoomIn className="w-3.5 h-3.5" />
                              </button>
                              <span
                                className={cn(
                                  "absolute bottom-1 left-1 text-[8px] font-mono uppercase px-1.5 py-0.5 rounded truncate backdrop-blur-sm",
                                  preset.enterpriseRecommended
                                    ? "bg-amber-400/25 text-amber-200 border border-amber-400/40"
                                    : "bg-slate-950/75 text-cyan-200 border border-white/15"
                                )}
                              >
                                {preset.badge}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                onSelectAvatar?.(preset.id, preset.backdropId);
                                setShowAvatarPicker(false);
                              }}
                              className="text-left cursor-pointer"
                            >
                              <div className="text-[11px] font-bold text-white flex items-start justify-between gap-1 leading-snug">
                                <span className="truncate">{preset.name}</span>
                                {isSelected && <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
                              </div>
                              <div className="text-[9px] text-slate-400 truncate mt-0.5">
                                {preset.enterpriseDomain ? `${preset.enterpriseDomain} • ${preset.subtitle}` : preset.subtitle}
                              </div>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    <AvatarPreviewLightbox
                      presets={filteredPresets}
                      previewId={avatarLightboxId}
                      activeId={mayaUrl}
                      onChangePreviewId={setAvatarLightboxId}
                      onSelectAvatar={(p) => {
                        onSelectAvatar?.(p.id, p.backdropId);
                        setShowAvatarPicker(false);
                      }}
                    />
                  </>
                );
              })()}
          </div>
        )}

        {/* Docked Color Wheels & Body Part Pose Studio Drawer */}
        {showCustomizeDrawer && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-cyan-400/15 pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-300 font-mono flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-cyan-400" />
                  Character, Wardrobe &amp; Pose Studio
                </span>
                <button
                  type="button"
                  onClick={() => setShowCustomizeDrawer(false)}
                  aria-label="Close customize studio"
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Universal Body, Face, Hair, Skin & Full-Body Wardrobe / Sports & Seasonal Gear */}
              <div className="border-b border-slate-800 pb-3">
                <AvatarCharacterStudio
                  value={avatarCustomization}
                  defaultProfile={getAvatarPresetById(mayaUrl)?.defaultCustomization}
                  onChange={(nextCust) => {
                    onUpdateAppearance?.({
                      avatarCustomization: nextCust,
                      accessories: nextCust.accessories,
                      clothingColor: nextCust.clothingColor,
                      hairColor: nextCust.hairColor,
                      eyeColor: nextCust.eyeColor,
                      facialHairStyle: nextCust.facialHairStyle,
                      facialHairColor: nextCust.facialHairColor,
                    });
                  }}
                />
              </div>

              {/* Color Wheels */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                  <span>Color Wheels</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateAppearance?.({
                        chronosLineColor: undefined,
                        chronosCoreColor: undefined,
                        hairColor: undefined,
                        clothingColor: undefined,
                        eyeColor: undefined,
                        avatarCustomization: {
                          ...mergeAvatarCustomization(avatarCustomization),
                          skinTone: undefined,
                          hairColor: undefined,
                          clothingColor: undefined,
                          eyeColor: undefined,
                          lipColor: undefined,
                        },
                      })
                    }
                    className="text-[10px] text-cyan-300 hover:underline cursor-pointer"
                  >
                    Reset Colors
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[
                    { key: 'chronosLineColor' as const, label: 'Chronos Lines', fallback: '#d946ef', val: chronosLineColor },
                    { key: 'chronosCoreColor' as const, label: 'Orb Core', fallback: '#fbbf24', val: chronosCoreColor },
                    { key: 'hairColor' as const, label: 'Hair', fallback: '#2b1d14', val: hairColor },
                    { key: 'clothingColor' as const, label: 'Outfit', fallback: '#1e293b', val: clothingColor },
                    { key: 'eyeColor' as const, label: 'Eyes', fallback: '#0284c7', val: eyeColor },
                  ].map((c) => (
                    <label
                      key={c.key}
                      className="flex flex-col items-center gap-1 p-2 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-cyan-400/40 cursor-pointer"
                    >
                      <input
                        type="color"
                        value={c.val || c.fallback}
                        onChange={(e) => {
                          const nextVal = e.target.value;
                          const syncCust =
                            c.key === 'hairColor' || c.key === 'clothingColor' || c.key === 'eyeColor'
                              ? {
                                  avatarCustomization: mergeAvatarCustomization(avatarCustomization, {
                                    [c.key]: nextVal,
                                  }),
                                }
                              : {};
                          onUpdateAppearance?.({ [c.key]: nextVal, ...syncCust });
                        }}
                        className="w-10 h-10 rounded-full cursor-pointer border-2 border-white/25 bg-transparent p-0 overflow-hidden"
                      />
                      <span className="text-[10px] font-semibold text-white">{c.label}</span>
                      <span className="text-[9px] font-mono text-slate-400">{c.val || 'Default'}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Body Part Positions & Expression */}
              <div className="space-y-2 border-t border-slate-800 pt-3">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                  <span>Body Parts &amp; Stance</span>
                  <div className="flex items-center gap-1.5">
                    {(['stand', 'sit'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onUpdateAppearance?.({ bodyPose: { ...(bodyPose || {}), stance: st } })}
                        className={cn(
                          'px-2.5 py-0.5 rounded text-[10px] font-mono uppercase cursor-pointer',
                          (bodyPose?.stance || 'stand') === st
                            ? 'bg-cyan-500 text-slate-950 font-bold'
                            : 'bg-slate-800 text-slate-300'
                        )}
                      >
                        {st}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => onUpdateAppearance?.({ bodyPose: undefined, smileStrength: 0.3 })}
                      className="text-[10px] text-amber-300 hover:underline ml-1 cursor-pointer"
                    >
                      Reset Pose
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                  <label className="space-y-1 bg-slate-900/70 p-2 rounded-lg">
                    <div className="flex justify-between text-slate-300">
                      <span>Smile</span>
                      <span className="font-mono text-cyan-300">{Math.round((smileStrength ?? 0.3) * 100)}%</span>
                    </div>
                    <input
                      type="range" min={0} max={1} step={0.05}
                      value={smileStrength ?? 0.3}
                      onChange={(e) => onUpdateAppearance?.({ smileStrength: parseFloat(e.target.value) })}
                      className="w-full accent-cyan-400"
                    />
                  </label>
                  <label className="space-y-1 bg-slate-900/70 p-2 rounded-lg">
                    <div className="flex justify-between text-slate-300">
                      <span>Legs Spread</span>
                      <span className="font-mono text-cyan-300">{(bodyPose?.legSpread ?? 0).toFixed(2)}</span>
                    </div>
                    <input
                      type="range" min={0} max={0.35} step={0.02}
                      value={bodyPose?.legSpread ?? 0}
                      onChange={(e) => onUpdateAppearance?.({ bodyPose: { ...(bodyPose || {}), legSpread: parseFloat(e.target.value) } })}
                      className="w-full accent-cyan-400"
                    />
                  </label>
                  <label className="space-y-1 bg-slate-900/70 p-2 rounded-lg">
                    <div className="flex justify-between text-slate-300">
                      <span>Head Look Up / Down</span>
                      <span className="font-mono text-cyan-300">{Math.round((-(bodyPose?.headPitch ?? 0) * 180) / Math.PI)}°</span>
                    </div>
                    <input
                      type="range" min={-0.72} max={0.65} step={0.02}
                      value={bodyPose?.headPitch ?? 0}
                      onChange={(e) => onUpdateAppearance?.({ bodyPose: { ...(bodyPose || {}), headPitch: parseFloat(e.target.value) } })}
                      className="w-full accent-cyan-400"
                    />
                  </label>
                  <label className="space-y-1 bg-slate-900/70 p-2 rounded-lg">
                    <div className="flex justify-between text-slate-300">
                      <span>Head Turn Left / Right</span>
                      <span className="font-mono text-cyan-300">{Math.round(((bodyPose?.headYaw ?? 0) * 180) / Math.PI)}°</span>
                    </div>
                    <input
                      type="range" min={-1.12} max={1.12} step={0.02}
                      value={bodyPose?.headYaw ?? 0}
                      onChange={(e) => onUpdateAppearance?.({ bodyPose: { ...(bodyPose || {}), headYaw: parseFloat(e.target.value) } })}
                      className="w-full accent-cyan-400"
                    />
                  </label>
                  <label className="space-y-1 bg-slate-900/70 p-2 rounded-lg">
                    <div className="flex justify-between text-slate-300">
                      <span>Left Arm Raise</span>
                      <span className="font-mono text-cyan-300">{(bodyPose?.leftArmRaise ?? 0).toFixed(2)}</span>
                    </div>
                    <input
                      type="range" min={-0.4} max={1.4} step={0.05}
                      value={bodyPose?.leftArmRaise ?? 0}
                      onChange={(e) => onUpdateAppearance?.({ bodyPose: { ...(bodyPose || {}), leftArmRaise: parseFloat(e.target.value) } })}
                      className="w-full accent-cyan-400"
                    />
                  </label>
                  <label className="space-y-1 bg-slate-900/70 p-2 rounded-lg">
                    <div className="flex justify-between text-slate-300">
                      <span>Right Arm Raise</span>
                      <span className="font-mono text-cyan-300">{(bodyPose?.rightArmRaise ?? 0).toFixed(2)}</span>
                    </div>
                    <input
                      type="range" min={-0.4} max={1.4} step={0.05}
                      value={bodyPose?.rightArmRaise ?? 0}
                      onChange={(e) => onUpdateAppearance?.({ bodyPose: { ...(bodyPose || {}), rightArmRaise: parseFloat(e.target.value) } })}
                      className="w-full accent-cyan-400"
                    />
                  </label>
                  <label className="space-y-1 bg-slate-900/70 p-2 rounded-lg">
                    <div className="flex justify-between text-slate-300">
                      <span>Left Hand Angle</span>
                      <span className="font-mono text-cyan-300">{(bodyPose?.leftHandCurl ?? 0).toFixed(2)}</span>
                    </div>
                    <input
                      type="range" min={-0.8} max={0.8} step={0.05}
                      value={bodyPose?.leftHandCurl ?? 0}
                      onChange={(e) => onUpdateAppearance?.({ bodyPose: { ...(bodyPose || {}), leftHandCurl: parseFloat(e.target.value) } })}
                      className="w-full accent-cyan-400"
                    />
                  </label>
                  <label className="space-y-1 bg-slate-900/70 p-2 rounded-lg">
                    <div className="flex justify-between text-slate-300">
                      <span>Right Hand Angle</span>
                      <span className="font-mono text-cyan-300">{(bodyPose?.rightHandCurl ?? 0).toFixed(2)}</span>
                    </div>
                    <input
                      type="range" min={-0.8} max={0.8} step={0.05}
                      value={bodyPose?.rightHandCurl ?? 0}
                      onChange={(e) => onUpdateAppearance?.({ bodyPose: { ...(bodyPose || {}), rightHandCurl: parseFloat(e.target.value) } })}
                      className="w-full accent-cyan-400"
                    />
                  </label>
                </div>
              </div>

              {/* 3D Room Props & In-World Whiteboard */}
              <div className="space-y-2 border-t border-slate-800 pt-3 text-[11px]">
                <div className="font-bold text-slate-300 uppercase tracking-wider">3D Room Props &amp; Whiteboard</div>
                <div className="flex flex-wrap gap-1.5">
                  {(['none', 'study-desk', 'cafe', 'ielts-examiner'] as const).map((rm) => (
                    <button
                      key={rm}
                      type="button"
                      onClick={() => onUpdateAppearance?.({ roomPropMode: rm })}
                      className={cn(
                        'px-2.5 py-1 rounded text-[10px] font-mono uppercase cursor-pointer',
                        (roomPropMode || 'none') === rm
                          ? 'bg-cyan-500 text-slate-950 font-bold'
                          : 'bg-slate-800 text-slate-300'
                      )}
                    >
                      {rm}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={whiteboardText || ''}
                  onChange={(e) => onUpdateAppearance?.({ whiteboardText: e.target.value })}
                  placeholder="Write live notes on the 3D Whiteboard behind avatar..."
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white text-[11px]"
                />
              </div>

              {/* Saved Look & Pose Presets + Progression Badges */}
              <div className="space-y-2 border-t border-slate-800 pt-3 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-300 uppercase tracking-wider">Saved Look &amp; Pose Presets</span>
                  <div className="flex gap-1">
                    {getUnlockedProgressionBadges({
                      xp: (conversationTurnCount || 0) * 15,
                      streakDays: 1,
                      savedMocksCount: 0,
                    }).map((b) => (
                      <span
                        key={b.id}
                        title={b.requirement}
                        className={cn(
                          'px-1.5 py-0.5 rounded text-[9px] font-mono',
                          b.unlocked ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30' : 'bg-slate-800 text-slate-500'
                        )}
                      >
                        {b.title}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {lookPresets.map((lp) => (
                    <button
                      key={lp.id}
                      type="button"
                      onClick={() =>
                        onUpdateAppearance?.({
                          chronosLineColor: lp.chronosLineColor,
                          chronosCoreColor: lp.chronosCoreColor,
                          hairColor: lp.hairColor,
                          clothingColor: lp.clothingColor,
                          eyeColor: lp.eyeColor,
                          smileStrength: lp.smileStrength ?? smileStrength,
                          bodyPose: lp.bodyPose,
                        })
                      }
                      className="px-2.5 py-1 rounded bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/30 text-indigo-200 text-[10px] font-semibold cursor-pointer"
                    >
                      {lp.name}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newPresetName}
                    onChange={(e) => setNewPresetName(e.target.value)}
                    placeholder="Preset name (e.g. My IELTS Look)..."
                    className="flex-1 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const label = newPresetName.trim() || `Look ${lookPresets.length + 1}`;
                      const updated = saveLookPosePreset({
                        id: `custom-${Date.now()}`,
                        name: label,
                        avatarId: mayaUrl,
                        chronosLineColor,
                        chronosCoreColor,
                        hairColor,
                        clothingColor,
                        eyeColor,
                        smileStrength,
                        bodyPose,
                      });
                      setLookPresets(updated);
                      setNewPresetName('');
                    }}
                    className="px-2.5 py-1 rounded bg-emerald-500 text-slate-950 font-bold text-[10px] cursor-pointer"
                  >
                    Save Look
                  </button>
                </div>
              </div>
            </div>
        )}

        {/* Feature #1: Real-Time Interruptible Full-Duplex Voice + Live Vision Drawer */}
        {showDuplexDrawer && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-emerald-400/15 pb-2">
                <span className="font-bold uppercase tracking-wider text-emerald-300 font-mono flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5" />
                  Live Full-Duplex Voice &amp; Vision
                </span>
                <button
                  type="button"
                  onClick={() => setShowDuplexDrawer(false)}
                  aria-label="Close duplex studio"
                  className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="text-[11px] text-slate-300">
                Status: <span className="text-emerald-300 font-mono font-bold">{duplexStatus}</span>
              </div>
              {duplexBackchannel && (
                <div className="text-[11px] text-cyan-300 italic">Backchannel: &ldquo;{duplexBackchannel}&rdquo;</div>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={toggleDuplexMode}
                  className={cn(
                    'px-3 py-1.5 rounded-lg font-bold cursor-pointer',
                    duplexActive ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-slate-950'
                  )}
                >
                  {duplexActive ? 'Stop Live Duplex' : 'Start Live Duplex'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleLiveVision('camera')}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-400/30 cursor-pointer flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" />
                  {visionActive ? 'Stop Vision' : 'Webcam Vision'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleLiveVision('screen')}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-indigo-400/30 cursor-pointer"
                >
                  Share Screen
                </button>
              </div>
              <video
                ref={visionVideoRef}
                autoPlay
                muted
                playsInline
                className={cn('w-full rounded-lg border border-slate-800 bg-black', visionActive ? 'h-32 object-cover' : 'hidden')}
              />
            </div>
        )}

        {/* Feature #5: Multiplayer 3D Language Exchange & Debate Room Drawer */}
        {showRoomDrawer && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-cyan-400/15 pb-2">
                <span className="font-bold uppercase tracking-wider text-cyan-300 font-mono flex items-center gap-1.5">
                  <Globe2 className="w-3.5 h-3.5" />
                  Multiplayer 3D Exchange Room
                </span>
                <button
                  type="button"
                  onClick={() => setShowRoomDrawer(false)}
                  aria-label="Close multiplayer room"
                  className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                <input
                  value={mpRoomId}
                  onChange={(e) => setMpRoomId(e.target.value)}
                  placeholder="Room ID"
                  className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                />
                <select
                  value={mpPeerAvatarUrl}
                  onChange={(e) => setMpPeerAvatarUrl(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                >
                  {AVATAR_PRESET_OPTIONS.filter((p) => !p.id.startsWith('procedural://')).map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <select
                  value={mpPeerLang}
                  onChange={(e) => setMpPeerLang(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white"
                >
                  <option value="es">Partner: Spanish</option>
                  <option value="vi">Partner: Vietnamese</option>
                  <option value="fr">Partner: French</option>
                  <option value="ja">Partner: Japanese</option>
                  <option value="ko">Partner: Korean</option>
                  <option value="zh">Partner: Mandarin</option>
                </select>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (mpConnected) {
                      mpChannelRef.current?.leave();
                      mpChannelRef.current = null;
                      setMpConnected(false);
                      setMpPeerState(null);
                      return;
                    }
                    const myLang = (language || 'en-US').split('-')[0];
                    mpChannelRef.current = joinMultiplayer3DRoom({
                      roomId: mpRoomId,
                      localUser: {
                        id: `user-${Date.now()}`,
                        name: 'You',
                        avatarUrl: mayaUrl,
                        nativeLang: myLang,
                        targetLang: mpPeerLang,
                        isSpeaking: false,
                        updatedAt: new Date().toISOString(),
                      },
                      onPeerTurn: (peer) => setMpPeerState(peer),
                      onPeerPresence: (peer) => setMpPeerState(peer),
                    });
                    setMpConnected(true);
                  }}
                  className={cn(
                    'px-3 py-1.5 rounded-lg font-bold cursor-pointer',
                    mpConnected ? 'bg-rose-500 text-white' : 'bg-cyan-500 text-slate-950'
                  )}
                >
                  {mpConnected ? 'Leave 3D Room' : 'Join Dual-Avatar 3D Room'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!mpConnected) setMpConnected(true);
                    const sampleByLang: Record<string, string> = {
                      es: '¡Hola! Practiquemos español e inglés juntos hoy.',
                      vi: 'Chào bạn! Hôm nay chúng ta cùng luyện phản xạ nhé.',
                      fr: 'Bonjour ! Pratiquons ensemble aujourd’hui.',
                      ja: 'こんにちは！今日は一緒に会話の練習をしましょう。',
                      ko: '안녕하세요! 오늘 같이 회화 연습해요.',
                      zh: '你好！我们今天一起练习口语吧。',
                    };
                    const peer = await simulateRemotePeerTurn({
                      peerName: getAvatarPresetById(mpPeerAvatarUrl)?.name.split(' ')[0] || 'Partner',
                      peerAvatarUrl: mpPeerAvatarUrl,
                      peerLang: mpPeerLang,
                      viewerLang: (language || 'en-US').split('-')[0],
                      peerText: sampleByLang[mpPeerLang] || sampleByLang.es,
                    });
                    setMpPeerState(peer);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 font-semibold cursor-pointer"
                >
                  Simulate Peer Turn
                </button>
              </div>
              {mpConnected && (
                <div className="flex gap-1.5">
                  <input
                    value={mpInput}
                    onChange={(e) => setMpInput(e.target.value)}
                    placeholder="Broadcast live translated message to 3D room..."
                    className="flex-1 bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!mpInput.trim()) return;
                      await mpChannelRef.current?.sendTurn(mpInput);
                      setMpInput('');
                    }}
                    className="px-3 py-1.5 rounded bg-emerald-500 text-slate-950 font-bold cursor-pointer"
                  >
                    Send
                  </button>
                </div>
              )}
            </div>
        )}

        {/* Docked 4-Voice Council Roster Picker */}
        {isCouncilMode && showCouncilPicker && (
            <div className="w-full flex justify-center">
              <MayaCouncilRosterPicker
                councilAvatars={councilAvatars}
                activeSeat={activeCouncilSeat}
                onSelectSeat={onSelectCouncilSeat}
                onChangeAvatar={onChangeCouncilAvatar}
                onRandomize={onRandomizeCouncil}
                onReset={onResetCouncil}
                onClose={() => setShowCouncilPicker(false)}
              />
            </div>
        )}
          </div>
        )}
      </div>

      {/* Zone 3: Sleek Docked Bottom Studio Action Bar (outside 3D viewport) */}
      <div className="relative shrink-0 z-20 bg-slate-950/95 backdrop-blur-md border-t border-white/10 px-2.5 py-1.5 flex items-center justify-between gap-1.5 flex-wrap">
        {/* Left: Avatar Selector + Customize */}
        <div className="flex items-center gap-1.5 min-w-0">
          {isCouncilMode ? (
            <button
              type="button"
              onClick={() => {
                setShowMoreToolsMenu(false);
                setShowCustomizeDrawer(false);
                setShowDuplexDrawer(false);
                setShowRoomDrawer(false);
                setShowAvatarPicker(false);
                setShowCouncilPicker((prev) => !prev);
              }}
              className={cn(
                "px-2.5 py-1 rounded-full flex items-center gap-1.5 text-[11px] font-bold transition-all border cursor-pointer",
                showCouncilPicker
                  ? "bg-cyan-500 text-slate-950 border-cyan-300 shadow"
                  : "bg-slate-900 hover:bg-slate-800 text-cyan-300 border-cyan-400/35"
              )}
              title="Choose which 4 avatars sit in the 4 Council windows"
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>{showCouncilPicker ? 'Hide 4-Avatar Picker' : 'Choose 4 Avatars'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setShowMoreToolsMenu(false);
                setShowCustomizeDrawer(false);
                setShowDuplexDrawer(false);
                setShowRoomDrawer(false);
                setShowCouncilPicker(false);
                setShowAvatarPicker((prev) => !prev);
              }}
              className={cn(
                "px-2.5 py-1 rounded-full flex items-center gap-1.5 text-[11px] font-bold transition-all border max-w-[200px] sm:max-w-[240px] cursor-pointer",
                showAvatarPicker
                  ? "bg-cyan-500 text-slate-950 border-cyan-300 shadow"
                  : "bg-slate-900 hover:bg-slate-800 text-cyan-300 border-cyan-400/35"
              )}
              title={currentPreset ? `${currentPreset.name} — ${currentPreset.subtitle}` : "Switch 3D Avatar Character"}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{currentPreset?.name || 'Custom Avatar'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setShowCustomizeDrawer((prev) => !prev);
              setShowAvatarPicker(false);
              setShowDuplexDrawer(false);
              setShowRoomDrawer(false);
              setShowDigitalAdminDrawer(false);
              setShowPersonalityDrawer(false);
              setShowMoreToolsMenu(false);
            }}
            className={cn(
              "px-2.5 py-1 rounded-full border flex items-center gap-1 text-[11px] font-bold transition-all cursor-pointer",
              showCustomizeDrawer
                ? "bg-indigo-500 text-white border-indigo-300"
                : "bg-slate-900 hover:bg-slate-800 text-indigo-300 border-indigo-400/35"
            )}
            title="Color Wheels, Wardrobe & Body Part Pose Studio"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Customize</span>
          </button>
        </div>

        {/* Center: Primary Actions */}
        <div className="flex items-center gap-1 flex-wrap">
          {onToggleRecordClip && (
            <div className="relative">
              {showRecordChoiceMenu && !isRecordingClip && (
                <div className="absolute bottom-full left-0 mb-2 z-40 w-56 rounded-2xl bg-slate-950/95 border border-cyan-400/40 p-2 shadow-2xl backdrop-blur-xl space-y-1.5">
                  <div className="text-[10px] font-mono uppercase text-slate-400 px-1.5">
                    Choose Recorder Mode
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowRecordChoiceMenu(false);
                      onToggleRecordClip();
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-rose-600/25 hover:bg-rose-600/45 border border-rose-400/50 text-left text-xs font-bold text-rose-100 cursor-pointer flex items-center justify-between"
                  >
                    <span>🔴 Record Live Now</span>
                    <span className="text-[10px] text-rose-300 font-mono">Stage</span>
                  </button>
                  {onOpenClipStudio && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowRecordChoiceMenu(false);
                        onOpenClipStudio();
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-pink-600/25 hover:bg-pink-600/45 border border-pink-400/50 text-left text-xs font-bold text-pink-100 cursor-pointer flex items-center justify-between"
                    >
                      <span>🎬 Open Clip Studio</span>
                      <span className="text-[10px] text-pink-300 font-mono">Editor</span>
                    </button>
                  )}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowMoreToolsMenu(false);
                  if (isRecordingClip) {
                    onToggleRecordClip();
                  } else if (!canUseClipStudio) {
                    onOpenClipStudio?.();
                  } else {
                    setShowRecordChoiceMenu((v) => !v);
                  }
                }}
                className={cn(
                  "px-2.5 py-1 rounded-full flex items-center gap-1 text-[11px] font-bold transition-all border cursor-pointer",
                  isRecordingClip
                    ? "bg-rose-600 hover:bg-rose-500 text-white border-rose-400 animate-pulse"
                    : canUseClipStudio
                    ? "bg-slate-900 hover:bg-slate-800 text-cyan-300 border-cyan-400/35"
                    : "bg-slate-900 hover:bg-slate-800 text-amber-200/85 border-amber-400/35"
                )}
                title={
                  isRecordingClip
                    ? 'Stop live clip recording'
                    : canUseClipStudio
                    ? 'Choose Record Live or Open Clip Studio'
                    : 'Clip Studio Recording (Maya Premium, Enterprise & sentAIent Admin only)'
                }
              >
                {isRecordingClip ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    Stop Rec
                  </>
                ) : (
                  <>
                    {canUseClipStudio ? <Video className="w-3.5 h-3.5 text-rose-400" /> : <Lock className="w-3.5 h-3.5 text-amber-300" />}
                    Record
                  </>
                )}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setShowDuplexDrawer((prev) => !prev);
              setShowCustomizeDrawer(false);
              setShowAvatarPicker(false);
              setShowRoomDrawer(false);
              setShowDigitalAdminDrawer(false);
              setShowPersonalityDrawer(false);
              setShowMoreToolsMenu(false);
            }}
            className={cn(
              "px-2.5 py-1 rounded-full flex items-center gap-1 text-[11px] font-bold transition-all border cursor-pointer",
              duplexActive
                ? "bg-emerald-500 text-slate-950 border-emerald-300 animate-pulse"
                : "bg-slate-900 hover:bg-slate-800 text-emerald-300 border-emerald-400/35"
            )}
            title="Real-Time Interruptible Full-Duplex Voice & Live Vision"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Duplex</span>
          </button>

          {onOpenDailyRitual && (
            <button
              type="button"
              data-testid="maya-studio-daily-checkin-btn"
              onClick={() => {
                setShowMoreToolsMenu(false);
                onOpenDailyRitual();
              }}
              className="px-2.5 py-1 rounded-full bg-slate-900 hover:bg-slate-800 text-cyan-200 border border-cyan-400/35 flex items-center gap-1 text-[11px] font-bold transition-all cursor-pointer"
              title="Open Daily Check-In Ritual & Mood Trends"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
              <span>Check-In</span>
            </button>
          )}

          {isSpeaking && (
            <button
              type="button"
              onClick={onStopSpeaking}
              className="bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white px-3 py-1 rounded-full flex items-center gap-1.5 shadow-lg text-[11px] font-bold cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
              Stop
            </button>
          )}
        </div>

        {/* Right: Secondary Studio Tools Trigger */}
        <button
          type="button"
          data-testid="maya-studio-more-tools-btn"
          aria-expanded={showMoreToolsMenu}
          onClick={() => setShowMoreToolsMenu((prev) => !prev)}
          className={cn(
            "px-2.5 py-1 rounded-full flex items-center gap-1 text-[11px] font-bold border transition-all cursor-pointer shrink-0",
            showMoreToolsMenu || mpConnected || currentSoundscape !== 'off' || showDigitalAdminDrawer || showPersonalityDrawer || showRoomDrawer
              ? "bg-cyan-500/20 text-cyan-200 border-cyan-400/50"
              : "bg-slate-900 hover:bg-slate-800 text-slate-200 border-white/15"
          )}
          title="3D Room, Apps / Admin, Personality Evaluation & Spatial Ambience"
        >
          <MoreHorizontal className="w-3.5 h-3.5" />
          <span>Tools</span>
        </button>

        {/* Secondary Tools Popover anchored cleanly to Zone 3 container (never clips off left edge) */}
        {showMoreToolsMenu && (
          <div
            data-testid="maya-studio-tools-popover"
            className="absolute bottom-full right-2.5 mb-2 w-64 max-w-[calc(100%-1.25rem)] bg-slate-950/95 backdrop-blur-xl border border-cyan-400/35 rounded-2xl p-2.5 shadow-2xl z-40 space-y-1.5"
          >
            <div className="text-[10px] font-mono text-cyan-300/80 font-bold px-2 py-0.5 uppercase tracking-wider">
              Studio Tools
            </div>

            {onOpenClipStudio && (
              <button
                type="button"
                onClick={() => {
                  setShowMoreToolsMenu(false);
                  onOpenClipStudio();
                }}
                className="w-full text-left px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between text-pink-200 hover:bg-pink-500/15 cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2">
                  {canUseClipStudio ? <Clapperboard className="w-3.5 h-3.5 text-pink-400" /> : <Lock className="w-3.5 h-3.5 text-amber-300" />}
                  <span>Clip Studio</span>
                </span>
              </button>
            )}

            {onOpenExportModal && (
              <button
                type="button"
                onClick={() => {
                  setShowMoreToolsMenu(false);
                  onOpenExportModal();
                }}
                className="w-full text-left px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between text-teal-200 hover:bg-teal-500/15 cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Film className="w-3.5 h-3.5 text-teal-400" />
                  <span>Export Conversation</span>
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setShowRoomDrawer((prev) => !prev);
                setShowCustomizeDrawer(false);
                setShowAvatarPicker(false);
                setShowDuplexDrawer(false);
                setShowDigitalAdminDrawer(false);
                setShowPersonalityDrawer(false);
                setShowMoreToolsMenu(false);
              }}
              className={cn(
                "w-full text-left px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors",
                mpConnected ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40" : "text-slate-200 hover:bg-slate-800/85"
              )}
            >
              <span className="flex items-center gap-2">
                <Globe2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>3D Exchange Room</span>
              </span>
              {mpConnected && <Check className="w-3.5 h-3.5 text-cyan-300" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowDigitalAdminDrawer((prev) => !prev);
                setShowCustomizeDrawer(false);
                setShowAvatarPicker(false);
                setShowDuplexDrawer(false);
                setShowRoomDrawer(false);
                setShowPersonalityDrawer(false);
                setShowMoreToolsMenu(false);
              }}
              className={cn(
                "w-full text-left px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors",
                hasInstitutionalOrAdminAccess(userTier)
                  ? "text-amber-200 hover:bg-amber-500/15"
                  : "text-slate-200 hover:bg-slate-800/85"
              )}
            >
              <span className="flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-amber-400" />
                <span>Apps / Admin (14 Apps)</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowPersonalityDrawer((prev) => !prev);
                setShowDigitalAdminDrawer(false);
                setShowCustomizeDrawer(false);
                setShowAvatarPicker(false);
                setShowDuplexDrawer(false);
                setShowRoomDrawer(false);
                setShowMoreToolsMenu(false);
              }}
              className="w-full text-left px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between text-cyan-200 hover:bg-slate-800/85 cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2">
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
                <span>Personality Quiz</span>
              </span>
              <span className="text-[10px] font-mono text-cyan-300">{personalityPercent}%</span>
            </button>

            <div className="pt-1.5 mt-1 border-t border-white/10">
              <div className="text-[10px] font-mono text-purple-300/80 font-bold px-2 pb-1 uppercase tracking-wider">
                Spatial Ambience
              </div>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {AMBIENT_SOUNDSCAPES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      ambientSoundscapes.setSoundscape(s.id, 0.35);
                      setCurrentSoundscape(s.id);
                    }}
                    className={cn(
                      "w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors cursor-pointer",
                      currentSoundscape === s.id
                        ? "bg-purple-500/20 text-purple-300 font-bold border border-purple-400/40"
                        : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <span>{s.icon}</span>
                      <span>{s.label}</span>
                    </span>
                    {currentSoundscape === s.id && <Check className="w-3 h-3 text-purple-400" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <DigitalAdminDrawer
        isOpen={showDigitalAdminDrawer}
        onClose={() => setShowDigitalAdminDrawer(false)}
        userTier={userTier}
        onChangeTier={(tier) => onUpdateAppearance?.({ userTier: tier })}
        onDispatchToChat={(summary) => {
          setShowDigitalAdminDrawer(false);
          onSendDuplexTurn?.(summary);
        }}
      />
      <PersonalityEvaluationDrawer
        isOpen={showPersonalityDrawer}
        onClose={() => setShowPersonalityDrawer(false)}
        onSpeakProgress={(catId) => {
          setShowPersonalityDrawer(false);
          onSharePersonalityProgress?.(catId);
        }}
        onContinueInConvo={(catId) => {
          setShowPersonalityDrawer(false);
          onAskPersonalityQuestion?.(catId);
        }}
      />
    </div>
  );
};

export default MayaDisplay;
