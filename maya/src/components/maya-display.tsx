
"use client";

import React, { useEffect, useRef, useState } from "react";
import { Pause, Video, Square, Film, Users, Check, Upload, Volume2, X, Palette, Mic, Eye, Globe2 } from "lucide-react";
import type { AvatarBodyPose, MayaMood, MayaSettings } from "@/lib/types";
import { cn } from "@/lib/utils";
import VrmMaya, { AvatarGesture } from "./vrm-maya";
import { AVATAR_PRESET_OPTIONS, getAvatarPresetById } from "@/lib/avatar-presets";
import { ambientSoundscapes, AMBIENT_SOUNDSCAPES, type AmbientSoundscapeId } from "@/lib/ambient-soundscapes";
import { captureLiveVisionFrame, evaluateBargeIn, pickBackchannelPhrase } from "@/lib/duplex-voice-vision";
import { joinMultiplayer3DRoom, simulateRemotePeerTurn, type MultiplayerParticipant } from "@/lib/multiplayer-3d-room";
import { loadLookPosePresets, saveLookPosePreset, getUnlockedProgressionBadges, type SavedLookPosePreset } from "@/lib/look-presets-store";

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
  isSpeaking: boolean;
  onStopSpeaking: () => void;
  userTier?: 'free' | 'pro' | 'ultra';
  showWatermarkForTiers?: ('free' | 'pro' | 'ultra')[];
  audioAnalyser?: AnalyserNode | null;
  isRecordingClip?: boolean;
  onToggleRecordClip?: () => void;
  onOpenExportModal?: () => void;
  backdropId?: 'hologram' | 'zen' | 'cyberpunk' | 'library';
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
  lowPowerMode?: boolean;
  conversationTurnCount?: number;
  onSelectAvatar?: (mayaUrl: string, backdropId?: 'hologram' | 'zen' | 'cyberpunk' | 'library') => void;
  onOpenSettings?: () => void;
  activeGesture?: AvatarGesture;
  onTriggerGesture?: (gesture: AvatarGesture) => void;
};

const MayaDisplay = ({
  mayaUrl,
  mayaMood,
  isSpeaking,
  onStopSpeaking,
  userTier = 'free',
  showWatermarkForTiers = ['free'],
  audioAnalyser,
  isRecordingClip = false,
  onToggleRecordClip,
  onOpenExportModal,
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
  lowPowerMode,
  conversationTurnCount,
  onSelectAvatar,
  onOpenSettings,
  activeGesture = 'idle',
  onTriggerGesture,
}: MayaDisplayProps) => {
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [showCustomizeDrawer, setShowCustomizeDrawer] = useState(false);
  const [showDuplexDrawer, setShowDuplexDrawer] = useState(false);
  const [showRoomDrawer, setShowRoomDrawer] = useState(false);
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
  const [mpPeerAvatarUrl, setMpPeerAvatarUrl] = useState('/avatars/realistic-male.glb');
  const [mpPeerLang, setMpPeerLang] = useState('es');
  const [mpInput, setMpInput] = useState('');
  const [mpPeerState, setMpPeerState] = useState<MultiplayerParticipant | null>(null);
  const mpChannelRef = useRef<ReturnType<typeof joinMultiplayer3DRoom> | null>(null);

  const [lookPresets, setLookPresets] = useState<SavedLookPosePreset[]>(() => loadLookPosePresets());
  const [newPresetName, setNewPresetName] = useState('');
  const [currentSoundscape, setCurrentSoundscape] = useState<AmbientSoundscapeId>('off');
  const [showSoundscapeMenu, setShowSoundscapeMenu] = useState(false);
  const currentPreset = getAvatarPresetById(mayaUrl);

  // Stop duplex & vision streams cleanly on unmount
  useEffect(() => {
    return () => {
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

  return (
    <div className="flex-1 w-full h-full min-h-[55vh] md:min-h-0 relative flex flex-col overflow-hidden">
      <div className="relative w-full h-full flex-1 flex flex-col overflow-hidden">
        <VrmMaya
          mayaUrl={mayaUrl}
          emotion={mayaMood as any}
          isSpeaking={isSpeaking}
          audioAnalyser={audioAnalyser}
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
          lowPowerMode={lowPowerMode}
          conversationTurnCount={conversationTurnCount}
          activeGesture={activeGesture}
          onSelectAvatar={onSelectAvatar}
          onOpenSettings={onOpenSettings}
        />

        {/* Floating Quick 3D Poses & Gestures Bar */}
        <div className="absolute top-4 left-4 z-20 flex items-center gap-1 p-1 bg-slate-950/80 backdrop-blur-md border border-cyan-400/25 rounded-full shadow-lg shadow-black/40">
          <span className="text-[10px] font-mono text-cyan-400/70 uppercase px-2 font-bold select-none hidden md:inline">
            Poses:
          </span>
          {GESTURE_OPTIONS.map((g) => {
            const isAct = activeGesture === g.id;
            return (
              <button
                key={g.id}
                onClick={() => onTriggerGesture?.(isAct ? 'idle' : g.id)}
                className={cn(
                  "px-2.5 py-1 rounded-full text-xs transition-all flex items-center gap-1 select-none",
                  isAct
                    ? "bg-gradient-to-r from-cyan-500 to-teal-400 text-slate-950 font-bold shadow-md shadow-cyan-500/40 scale-105"
                    : "text-slate-300 hover:text-cyan-200 hover:bg-slate-800/80"
                )}
                title={`Trigger 3D Avatar Pose: ${g.label}`}
              >
                <span>{g.icon}</span>
                <span className="text-[11px] font-medium hidden sm:inline">{g.label}</span>
              </button>
            );
          })}
        </div>

        {/* Floating Quick Avatar Picker Drawer */}
        {showAvatarPicker && (
          <>
            <div
              className="fixed inset-0 z-20"
              onClick={() => setShowAvatarPicker(false)}
              aria-hidden="true"
            />
            <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-lg bg-slate-950/90 backdrop-blur-xl border border-cyan-400/30 rounded-2xl p-3.5 shadow-2xl shadow-cyan-500/20">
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
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {AVATAR_PRESET_OPTIONS.map((preset) => {
                const isSelected =
                  mayaUrl === preset.id ||
                  (mayaUrl === '/avatars/companion.vrm' && preset.id === '/avatars/avatar-sample-a.vrm');
                return (
                  <button
                    key={preset.id}
                    onClick={() => {
                      onSelectAvatar?.(preset.id, preset.backdropId);
                      setShowAvatarPicker(false);
                    }}
                    className={cn(
                      "text-left p-2.5 rounded-xl border transition-all duration-200 flex flex-col justify-between relative group",
                      isSelected
                        ? "bg-cyan-500/15 border-cyan-400 shadow-lg shadow-cyan-500/15"
                        : "bg-slate-900/80 border-slate-700/80 hover:border-cyan-400/40 hover:bg-slate-800/80"
                    )}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/30 shadow-sm"
                        style={{ backgroundColor: preset.swatchHex }}
                      />
                      <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/10 text-cyan-200">
                        {preset.badge}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-white truncate flex items-center gap-1">
                      {preset.name}
                      {isSelected && <Check className="w-3 h-3 text-cyan-400 shrink-0" />}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">
                      {preset.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          </>
        )}

        {/* Live Color Wheels & Body Part Pose Studio Drawer */}
        {showCustomizeDrawer && (
          <>
            <div
              className="fixed inset-0 z-20"
              onClick={() => setShowCustomizeDrawer(false)}
              aria-hidden="true"
            />
            <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-30 w-[94%] max-w-xl max-h-[70vh] overflow-y-auto bg-slate-950/95 backdrop-blur-xl border border-cyan-400/35 rounded-2xl p-4 shadow-2xl shadow-cyan-500/25 space-y-4">
              <div className="flex items-center justify-between border-b border-cyan-400/15 pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-300 font-mono flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-cyan-400" />
                  Color Wheels &amp; Body Pose Studio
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
                        onChange={(e) => onUpdateAppearance?.({ [c.key]: e.target.value })}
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
                      <span>Face Tilt (Pitch)</span>
                      <span className="font-mono text-cyan-300">{(bodyPose?.headPitch ?? 0).toFixed(2)}</span>
                    </div>
                    <input
                      type="range" min={-0.35} max={0.35} step={0.02}
                      value={bodyPose?.headPitch ?? 0}
                      onChange={(e) => onUpdateAppearance?.({ bodyPose: { ...(bodyPose || {}), headPitch: parseFloat(e.target.value) } })}
                      className="w-full accent-cyan-400"
                    />
                  </label>
                  <label className="space-y-1 bg-slate-900/70 p-2 rounded-lg">
                    <div className="flex justify-between text-slate-300">
                      <span>Face Turn (Yaw)</span>
                      <span className="font-mono text-cyan-300">{(bodyPose?.headYaw ?? 0).toFixed(2)}</span>
                    </div>
                    <input
                      type="range" min={-0.45} max={0.45} step={0.02}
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
          </>
        )}

        {/* Feature #1: Real-Time Interruptible Full-Duplex Voice + Live Vision Drawer */}
        {showDuplexDrawer && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setShowDuplexDrawer(false)} aria-hidden="true" />
            <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-md bg-slate-950/95 backdrop-blur-xl border border-emerald-400/35 rounded-2xl p-4 shadow-2xl space-y-3 text-xs">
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
          </>
        )}

        {/* Feature #5: Multiplayer 3D Language Exchange & Debate Room Drawer */}
        {showRoomDrawer && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setShowRoomDrawer(false)} aria-hidden="true" />
            <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-30 w-[94%] max-w-lg bg-slate-950/95 backdrop-blur-xl border border-cyan-400/35 rounded-2xl p-4 shadow-2xl space-y-3 text-xs">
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
          </>
        )}

        {/* Bottom Floating Control Bar: Switch Avatar, Record Live Clip, Export Whole/Part Convo, Stop Speaking */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20 flex-wrap justify-center">
          <button
            onClick={() => setShowAvatarPicker((prev) => !prev)}
            className={cn(
              "px-4 py-2.5 rounded-full flex items-center gap-2 text-xs font-bold transition-all duration-300 shadow-xl backdrop-blur-md border",
              showAvatarPicker
                ? "bg-cyan-500 text-slate-950 border-cyan-300 shadow-cyan-500/40"
                : "bg-slate-900/85 hover:bg-slate-800 text-cyan-300 border-cyan-400/30 shadow-cyan-500/10"
            )}
            title="Switch 3D Avatar Character"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Avatar: {currentPreset?.name.split(' ')[0] || 'Custom'}</span>
          </button>
          {onToggleRecordClip && (
            <button
              onClick={onToggleRecordClip}
              className={cn(
                "px-4 py-2.5 rounded-full flex items-center gap-2 text-xs font-bold transition-all duration-300 shadow-xl backdrop-blur-md border",
                isRecordingClip
                  ? "bg-rose-600 hover:bg-rose-500 text-white border-rose-400 animate-pulse shadow-rose-500/50"
                  : "bg-slate-900/80 hover:bg-slate-800 text-cyan-300 border-cyan-400/30 shadow-cyan-500/10"
              )}
              title="Record live 3D avatar video & voice audio clip"
            >
              {isRecordingClip ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" />
                  Stop & Save Clip
                </>
              ) : (
                <>
                  <Video className="w-3.5 h-3.5 text-rose-400" />
                  Record Clip
                </>
              )}
            </button>
          )}

          {onOpenExportModal && (
            <button
              onClick={onOpenExportModal}
              className="px-4 py-2.5 rounded-full bg-slate-900/80 hover:bg-slate-800 text-teal-300 border border-teal-400/30 shadow-xl backdrop-blur-md flex items-center gap-2 text-xs font-bold transition-all duration-300"
              title="Export whole or selected parts of conversation with Avatar Video & Audio"
            >
              <Film className="w-3.5 h-3.5 text-teal-400" />
              Export Video/Audio
            </button>
          )}

          <button
            onClick={() => {
              setShowCustomizeDrawer((prev) => !prev);
              setShowAvatarPicker(false);
              setShowDuplexDrawer(false);
              setShowRoomDrawer(false);
            }}
            className="px-3.5 py-2.5 rounded-full bg-slate-900/80 hover:bg-slate-800 text-indigo-300 border border-indigo-400/30 hover:border-indigo-400/60 shadow-xl backdrop-blur-md flex items-center gap-1.5 text-xs font-bold transition-all duration-300 cursor-pointer"
            title="Color Wheels & Body Part Pose Studio"
          >
            <Palette className="w-3.5 h-3.5 text-indigo-400" />
            <span>Customize</span>
          </button>

          <button
            onClick={() => {
              setShowDuplexDrawer((prev) => !prev);
              setShowCustomizeDrawer(false);
              setShowAvatarPicker(false);
              setShowRoomDrawer(false);
            }}
            className={cn(
              "px-3.5 py-2.5 rounded-full flex items-center gap-1.5 text-xs font-bold transition-all duration-300 shadow-xl backdrop-blur-md border cursor-pointer",
              duplexActive
                ? "bg-emerald-500 text-slate-950 border-emerald-300 animate-pulse"
                : "bg-slate-900/80 hover:bg-slate-800 text-emerald-300 border-emerald-400/30"
            )}
            title="Real-Time Interruptible Full-Duplex Voice & Live Vision"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Live Duplex</span>
          </button>

          <button
            onClick={() => {
              setShowRoomDrawer((prev) => !prev);
              setShowCustomizeDrawer(false);
              setShowAvatarPicker(false);
              setShowDuplexDrawer(false);
            }}
            className={cn(
              "px-3.5 py-2.5 rounded-full flex items-center gap-1.5 text-xs font-bold transition-all duration-300 shadow-xl backdrop-blur-md border cursor-pointer",
              mpConnected
                ? "bg-cyan-500 text-slate-950 border-cyan-300"
                : "bg-slate-900/80 hover:bg-slate-800 text-cyan-300 border-cyan-400/30"
            )}
            title="Multiplayer 3D Language Exchange & Debate Room"
          >
            <Globe2 className="w-3.5 h-3.5" />
            <span>3D Room</span>
          </button>

          <div className="relative">
            <button
              onClick={() => setShowSoundscapeMenu((prev) => !prev)}
              className={cn(
                "px-3.5 py-2.5 rounded-full flex items-center gap-1.5 text-xs font-bold transition-all duration-300 shadow-xl backdrop-blur-md border",
                currentSoundscape !== 'off'
                  ? "bg-purple-600/90 hover:bg-purple-500 text-white border-purple-400 shadow-purple-500/30"
                  : "bg-slate-900/80 hover:bg-slate-800 text-slate-300 border-cyan-400/30 hover:border-purple-400/40"
              )}
              title="Spatial Ambient Soundscape (Rain, Zen, Space)"
            >
              <span>{AMBIENT_SOUNDSCAPES.find(s => s.id === currentSoundscape)?.icon || '🔇'}</span>
              <span className="hidden sm:inline">
                {currentSoundscape === 'off' ? 'Ambience' : AMBIENT_SOUNDSCAPES.find(s => s.id === currentSoundscape)?.label.split(' ')[0]}
              </span>
            </button>

            {showSoundscapeMenu && (
              <div className="absolute bottom-12 left-1/2 -translate-x-1/2 w-48 bg-slate-950/95 backdrop-blur-xl border border-purple-400/30 rounded-xl p-2 shadow-2xl z-30 space-y-1">
                <div className="text-[10px] font-mono text-purple-300/80 font-bold px-2 py-1 uppercase tracking-wider">
                  Spatial Ambience
                </div>
                {AMBIENT_SOUNDSCAPES.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      ambientSoundscapes.setSoundscape(s.id, 0.35);
                      setCurrentSoundscape(s.id);
                      setShowSoundscapeMenu(false);
                    }}
                    className={cn(
                      "w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors",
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
            )}
          </div>

          {isSpeaking && (
            <button
              onClick={onStopSpeaking}
              className="bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white px-5 py-2.5 rounded-full flex items-center gap-2 shadow-2xl shadow-rose-500/50 transition-all duration-300 text-xs font-bold"
            >
              <Pause className="w-4 h-4" />
              Stop Speaking
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default MayaDisplay;
