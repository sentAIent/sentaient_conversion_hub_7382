import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clapperboard,
  Copy,
  Download,
  FileText,
  Film,
  Layers,
  Loader2,
  Play,
  Rocket,
  Sliders,
  Sparkles,
  Trash2,
  Video,
  Wand2,
} from 'lucide-react';
import Header from '../components/ui/Header';
import MayaAvatarStage from '../components/ecosystem/MayaAvatarStage';
import MayaClipStudioModal from '../components/ecosystem/MayaClipStudioModal';
import MayaClipScriptLibraryDrawer from '../components/ecosystem/MayaClipScriptLibraryDrawer';
import MayaWardrobeCustomizerPanel from '../components/ecosystem/MayaWardrobeCustomizerPanel';
import {
  loadAvatarCustomizationForId,
  saveAvatarCustomizationForId,
} from '../services/mayaAvatarCustomization';
import {
  MAYA_AVATAR_PRESETS,
  MAYA_VOICES,
  getMayaAvatarPreset,
  loadSelectedAvatar,
  saveSelectedAvatar,
  sharedMayaVoicePlayer,
} from '../services/mayaEngine';
import {
  CLIP_SCRIPT_TONES,
  CONVERSATIONAL_VOICE_STYLE_PROMPT,
  CompositedClipRecorder,
  SOCIAL_EXPORT_PLATFORMS,
  applyScriptTone,
  buildShareableClipUrl,
  buildSubtitleCuesFromSpeech,
  compileDirectorPromptToStoryboard,
  createClipProject,
  exportClipToSocialPlatform,
  exportSubtitlesToSrt,
  getActiveActionAtTime,
  getScriptToneById,
  getToneVoiceStylePrompt,
  saveClipToInbox,
  stripScriptActionTags,
  syncSubtitlesFromScript,
  triggerBlobDownload,
} from '../services/mayaClipStudio';
import {
  AVATAR_TALENT_ROLES,
  CLIP_CHANNEL_PROFILES,
  buildChannelExportPackage,
  consumeAutopilotPendingClip,
  deleteAutopilotCampaignItem,
  enqueueAutopilotAvatarCampaign,
  estimateScriptMetrics,
  generateAbHookVariants,
  getChannelProfileById,
  getTalentRoleById,
  loadAutopilotCampaignQueue,
  peekAutopilotPendingClip,
  updateAutopilotCampaignStatus,
} from '../services/clipStudioLibrary';
import { usePassport } from '../context/PassportContext';

export default function AutopilotAvatarStudioPage() {
  const { passport } = usePassport();
  const stageRef = useRef(null);
  const recorderRef = useRef(null);
  const projectRef = useRef(null);

  const [avatarUrl, setAvatarUrl] = useState(
    () => loadSelectedAvatar() || '/avatars/vrm1-sample.vrm'
  );
  const [framing, setFraming] = useState('upper');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [emotion, setEmotion] = useState('neutral');
  const [gesture, setGesture] = useState('idle');
  const [audioAnalyser, setAudioAnalyser] = useState(null);
  const [liveSubtitle, setLiveSubtitle] = useState('');

  const [roleId, setRoleId] = useState('spokesperson');
  const [channelId, setChannelId] = useState('social_short');
  const [scriptTone, setScriptTone] = useState('casual');
  const [promptTone, setPromptTone] = useState('casual');
  const [promptInput, setPromptInput] = useState('');
  const baseScriptRef = useRef('');
  const [instantVoice, setInstantVoice] = useState(true);
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [showLibraryDrawer, setShowLibraryDrawer] = useState(false);
  const [showCapCutModal, setShowCapCutModal] = useState(false);
  const [talentCategory, setTalentCategory] = useState('all');
  const [showWardrobeStudio, setShowWardrobeStudio] = useState(false);
  const [avatarCustomization, setAvatarCustomization] = useState(() => {
    const initUrl = loadSelectedAvatar() || '/avatars/vrm1-sample.vrm';
    return loadAvatarCustomizationForId(initUrl, getMayaAvatarPreset(initUrl)?.defaultCustomization);
  });
  const [exportKitTab, setExportKitTab] = useState('email');
  const [statusMessage, setStatusMessage] = useState('Ready — pick an avatar, role, or 64+ script template.');

  const [rawVideoUrl, setRawVideoUrl] = useState(null);
  const [rawVideoBlob, setRawVideoBlob] = useState(null);

  const activePreset = useMemo(() => getMayaAvatarPreset(avatarUrl), [avatarUrl]);
  const activeRole = useMemo(() => getTalentRoleById(roleId), [roleId]);
  const activeChannel = useMemo(() => getChannelProfileById(channelId), [channelId]);

  const [project, setProject] = useState(() => {
    const preset = getMayaAvatarPreset(loadSelectedAvatar() || '/avatars/vrm1-sample.vrm');
    return createClipProject({
      title: 'Autopilot AI Avatar Launch',
      senderName: passport?.name || 'sentAIent Studio',
      avatarUrl: loadSelectedAvatar() || '/avatars/vrm1-sample.vrm',
      avatarName: preset?.name?.split('—')[0]?.trim() || 'Maya',
      voiceName: preset?.defaultVoice || 'Aoede',
      aspectRatio: '9:16',
      avatarRole: 'spokesperson',
      channelId: 'social_short',
      brandName: 'sentAIent',
      lowerThirdTitle: preset?.name?.split('—')[0]?.trim() || 'Maya',
      lowerThirdSubtitle: 'Official Spokesperson',
      showLowerThird: true,
      ctaBannerText: 'Try Free Today',
      showCtaBanner: true,
      showProgressBar: true,
      script:
        "[wave, happy] Hey! Quick launch drop — you can now cast an AI avatar spokesperson or UGC creator right inside Autopilot and publish everywhere in seconds!",
      directorPrompt:
        'Wave smiling at 0s, nod confidently halfway, playful wink at the end',
    });
  });
  projectRef.current = project;

  const updateProject = (next) => {
    projectRef.current = next;
    setProject(next);
  };

  const [campaignQueue, setCampaignQueue] = useState(() => loadAutopilotCampaignQueue());

  useEffect(() => {
    if (peekAutopilotPendingClip()) {
      const staged = consumeAutopilotPendingClip();
      if (staged?.project) {
        const merged = createClipProject(staged.project);
        updateProject(merged);
        if (staged.roleId) setRoleId(staged.roleId);
        if (staged.channelId) setChannelId(staged.channelId);
        if (staged.project.avatarUrl) setAvatarUrl(staged.project.avatarUrl);
        setStatusMessage(`Loaded "${merged.title}" from Clip Studio handoff.`);
      }
    }
    setCampaignQueue(loadAutopilotCampaignQueue());
  }, []);

  useEffect(() => {
    if (!isRecording) return undefined;
    const id = window.setInterval(() => {
      if (recorderRef.current) {
        setRecordingSec(recorderRef.current.getElapsedSec());
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [isRecording]);

  const metrics = useMemo(
    () => estimateScriptMetrics(project.script || '', project.playbackRate ?? 1),
    [project.script, project.playbackRate]
  );

  const abHooks = useMemo(
    () =>
      generateAbHookVariants(project.script || '', roleId, {
        brand: project.brandName || 'sentAIent',
        recipient: project.recipientName || 'friend',
        product: project.title || 'AI Avatar Studio',
      }, scriptTone),
    [project.script, roleId, project.brandName, project.title, project.recipientName, scriptTone]
  );

  const shareUrl = useMemo(() => buildShareableClipUrl(project), [project]);
  const channelPkg = useMemo(
    () => buildChannelExportPackage(project, shareUrl, channelId),
    [project, shareUrl, channelId]
  );

  const handleSelectAvatar = (url) => {
    const preset = getMayaAvatarPreset(url);
    setAvatarUrl(url);
    saveSelectedAvatar(url);
    setAvatarCustomization(loadAvatarCustomizationForId(url, preset?.defaultCustomization));
    const shortName = preset?.name?.split('—')[0]?.trim() || 'Maya';
    updateProject(
      createClipProject({
        ...projectRef.current,
        avatarUrl: url,
        avatarName: shortName,
        voiceName: preset?.defaultVoice || 'Aoede',
        lowerThirdTitle: shortName,
      })
    );
  };

  const handleSelectRole = (nextRoleId) => {
    const role = getTalentRoleById(nextRoleId);
    setRoleId(role.id);
    setScriptTone(role.defaultVibe);
    setPromptTone(role.defaultVibe);
    setFraming(role.defaultFraming === 'portrait' ? 'upper' : role.defaultFraming);
    updateProject(
      createClipProject({
        ...projectRef.current,
        avatarRole: role.id,
        aspectRatio: role.defaultAspectRatio,
        subtitleStyle: role.defaultSubtitleStyle,
        lowerThirdTitle: projectRef.current.lowerThirdTitle || projectRef.current.avatarName,
        lowerThirdSubtitle: role.lowerThirdPrefix,
        showLowerThird: true,
      })
    );
  };

  const handleSelectChannel = (nextChannelId) => {
    const ch = getChannelProfileById(nextChannelId);
    setChannelId(ch.id);
    updateProject(
      createClipProject({
        ...projectRef.current,
        channelId: ch.id,
        aspectRatio: ch.aspectRatio,
        subtitleStyle: ch.subtitleStyle,
      })
    );
  };

  const startCapture = () => {
    if (recorderRef.current) return false;
    const canvas = stageRef.current?.querySelector('canvas');
    if (!canvas) {
      setStatusMessage('Waiting for 3D avatar canvas to initialize...');
      return false;
    }
    const { id: _oldId, createdAt: _oldCreated, ...rest } = projectRef.current;
    const fresh = createClipProject({
      ...rest,
      subtitles: [],
      audioSegments: [],
    });
    updateProject(fresh);
    const rec = new CompositedClipRecorder(
      canvas,
      () => projectRef.current,
      sharedMayaVoicePlayer.getRecordingAudioStream(),
      { burnOverlaysDuringCapture: false }
    );
    rec.start();
    recorderRef.current = rec;
    setIsRecording(true);
    setRecordingSec(0);
    return true;
  };

  const stopCapture = async () => {
    if (!recorderRef.current) return null;
    const { blob, durationSec } = await recorderRef.current.stop();
    recorderRef.current = null;
    setIsRecording(false);
    setLiveSubtitle('');
    if (rawVideoUrl) URL.revokeObjectURL(rawVideoUrl);
    const url = URL.createObjectURL(blob);
    setRawVideoBlob(blob);
    setRawVideoUrl(url);
    let finalProj = createClipProject({
      ...projectRef.current,
      durationSec: Math.max(durationSec, projectRef.current.durationSec),
      trimEndSec: Math.max(durationSec, projectRef.current.durationSec),
    });
    if (finalProj.subtitles.length === 0 && finalProj.script) {
      finalProj = syncSubtitlesFromScript(finalProj, finalProj.script);
    }
    updateProject(finalProj);
    saveClipToInbox(finalProj);
    setStatusMessage(`Captured ${durationSec.toFixed(1)}s AI avatar video cleanly!`);
    return { blob, finalProj };
  };

  const handleSpeakAndRecord = async () => {
    const rawScript = project.script || '';
    const compiled = compileDirectorPromptToStoryboard(
      project.directorPrompt || '',
      rawScript,
      projectRef.current,
      scriptTone
    );
    updateProject(compiled.project);
    const clean = stripScriptActionTags(compiled.cleanScript || rawScript);
    if (!clean) return;

    const actions = compiled.project.actions || [];
    let actionTimer = null;
    let began = false;
    const beginRecording = () => {
      if (began) return;
      began = true;
      startCapture();
      let lastKey = '';
      actionTimer = window.setInterval(() => {
        if (!recorderRef.current) return;
        const t = recorderRef.current.getElapsedSec();
        const cue = getActiveActionAtTime(actions, t);
        const key = cue ? `${cue.id}:${cue.expression}:${cue.movement}` : 'idle';
        if (key !== lastKey) {
          lastKey = key;
          setEmotion(cue?.expression || 'neutral');
          setGesture(cue?.movement || 'idle');
        }
      }, 60);
    };

    try {
      setStatusMessage(
        instantVoice ? 'Recording 3D AI avatar clip with Instant Voice...' : 'Synthesizing studio voice...'
      );
      if (instantVoice) {
        beginRecording();
      }
      const preset = activePreset;
      const targetVoice =
        MAYA_VOICES.find((v) => v.id === project.voiceName)?.id || preset?.defaultVoice || 'Aoede';

      await sharedMayaVoicePlayer.speak(clean, {
        voiceName: targetVoice,
        voiceStylePrompt: `${preset?.voiceStylePrompt || ''} ${activeRole.voiceStylePrompt} ${getToneVoiceStylePrompt(scriptTone)} ${CONVERSATIONAL_VOICE_STYLE_PROMPT}`.trim(),
        gender: preset?.gender || 'female',
        lang: 'en-US',
        allowBrowserFallback: true,
        forceStudio: true,
        fastStart: true,
        preferInstantVoice: instantVoice,
        onAnalyser: setAudioAnalyser,
        onStart: () => {
          beginRecording();
          setIsSpeaking(true);
          if (recorderRef.current) {
            const recStart = recorderRef.current.getElapsedSec();
            const estDur = Math.max(1.5, clean.length / 14.0);
            const cues = buildSubtitleCuesFromSpeech(clean, recStart, recStart + estDur);
            updateProject({
              ...projectRef.current,
              durationSec: Math.max(projectRef.current.durationSec, recStart + estDur + 0.3),
              trimEndSec: Math.max(projectRef.current.durationSec, recStart + estDur + 0.3),
              subtitles: cues,
            });
            setLiveSubtitle(clean);
          }
        },
        onError: () => setIsSpeaking(false),
        onEnd: () => {
          setIsSpeaking(false);
          setLiveSubtitle('');
        },
      });
      await new Promise((r) => setTimeout(r, 250));
      await stopCapture();
    } finally {
      if (actionTimer) window.clearInterval(actionTimer);
      setIsSpeaking(false);
      setEmotion('neutral');
      setGesture('idle');
    }
  };

  const handleQueueInAutopilot = (status = 'scheduled') => {
    const synced = syncSubtitlesFromScript(projectRef.current, projectRef.current.script || '');
    updateProject(synced);
    saveClipToInbox(synced);
    const nextQueue = enqueueAutopilotAvatarCampaign({
      status,
      title: synced.title,
      brand: synced.brandName || 'sentAIent',
      avatarName: synced.avatarName,
      avatarUrl: synced.avatarUrl,
      roleId,
      channelId,
      aspectRatio: synced.aspectRatio,
      script: synced.script,
      emailSubject: channelPkg.emailSubject,
      shareUrl,
      hasVideoBlob: Boolean(rawVideoBlob),
      projectSnapshot: synced,
    });
    setCampaignQueue(nextQueue);
    setStatusMessage(`Queued "${synced.title}" (${activeChannel.label}) into Autopilot!`);
  };

  return (
    <div className="min-h-screen bg-[#050814] text-white flex flex-col">
      <Header />

      <main className="flex-1 pt-20 pb-12 px-4 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto space-y-5">
        {/* Hero Bar */}
        <div className="rounded-2xl bg-gradient-to-r from-slate-900/95 via-indigo-950/80 to-cyan-950/75 border border-cyan-500/35 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-2xl">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-[10px] font-mono font-bold text-amber-200 uppercase">
                Autopilot × Maya Video Engine
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-[10px] font-mono text-cyan-200">
                10 AI Talent Roles • 64+ Scenario Scripts • 12 Channels
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              AI Avatar Marketing, UGC, Spokesperson &amp; Celebration Studio
            </h1>
            <p className="text-xs text-slate-300">{statusMessage}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLibraryDrawer(true)}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:brightness-110 text-xs font-extrabold text-white flex items-center gap-1.5 cursor-pointer shadow-lg"
            >
              <BookOpen className="w-4 h-4" /> Browse 64+ Scripts
            </button>
            <button
              type="button"
              onClick={() => setShowCapCutModal(true)}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
            >
              <Clapperboard className="w-4 h-4 text-cyan-300" /> Full CapCut Timeline
            </button>
            <Link
              to="/autopilot"
              className="px-3 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-300"
            >
              ← Autopilot Hub
            </Link>
          </div>
        </div>

        {/* AI Talent Role Strip */}
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono text-amber-300 uppercase">
            <span>1. Choose AI Avatar Talent Role</span>
            <span className="text-slate-400">{activeRole.tagline}</span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {AVATAR_TALENT_ROLES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => handleSelectRole(r.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 border transition cursor-pointer ${
                  roleId === r.id
                    ? 'bg-amber-500/25 border-amber-400 text-amber-100 shadow-md'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                {r.emoji} {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main Studio Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: 3D Stage + Avatar Casting + Recorded Playback */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl bg-slate-900/90 border border-cyan-500/30 p-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono text-[11px] font-bold text-cyan-300 uppercase">
                  Live 3D Talent Stage
                </span>
                <div className="flex items-center gap-1">
                  {['face', 'portrait', 'full'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFraming(f)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono capitalize border cursor-pointer ${
                        framing === f
                          ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                          : 'bg-slate-950 border-slate-700 text-slate-400'
                      }`}
                    >
                      {f === 'portrait' ? 'upper' : f}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowSafeZone((s) => !s)}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono border cursor-pointer ${
                      showSafeZone
                        ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                        : 'bg-slate-950 border-slate-700 text-slate-400'
                    }`}
                  >
                    Safe Zone
                  </button>
                </div>
              </div>

              <div
                ref={stageRef}
                className="relative h-80 sm:h-96 rounded-xl overflow-hidden border border-slate-800 bg-slate-950"
              >
                <MayaAvatarStage
                  avatarUrl={avatarUrl}
                  framing={framing}
                  customization={avatarCustomization}
                  isSpeaking={isSpeaking}
                  emotion={emotion}
                  gesture={gesture}
                  onEmotionChange={setEmotion}
                  audioAnalyser={audioAnalyser}
                  className="w-full h-full"
                />

                {project.showProgressBar && (
                  <div className="pointer-events-none absolute top-0 left-0 right-0 h-1 bg-white/15 z-20">
                    <div
                      style={{ width: isRecording ? `${Math.min(100, Math.round((recordingSec / project.durationSec) * 100))}%` : '40%' }}
                      className="h-full bg-gradient-to-r from-cyan-400 to-pink-500"
                    />
                  </div>
                )}

                {isRecording && (
                  <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-600/95 border border-rose-300/60 text-white text-[10px] font-mono font-bold shadow-lg">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                    REC {recordingSec.toFixed(1)}s
                  </div>
                )}

                {project.brandName && (
                  <div className="pointer-events-none absolute top-3 right-3 z-20 px-2.5 py-0.5 rounded-lg bg-slate-950/80 border border-cyan-400/40 text-[10px] font-extrabold uppercase tracking-wider text-white">
                    {project.brandName}
                  </div>
                )}

                {project.showLowerThird && (project.lowerThirdTitle || project.lowerThirdSubtitle) && (
                  <div className="pointer-events-none absolute bottom-12 left-3 z-20 max-w-[66%] px-2.5 py-1 rounded-lg bg-slate-950/85 border-l-4 border-cyan-400 backdrop-blur-md">
                    <div className="text-xs font-extrabold text-white truncate">
                      {project.lowerThirdTitle || project.avatarName}
                    </div>
                    {project.lowerThirdSubtitle && (
                      <div className="text-[10px] font-semibold text-cyan-300 truncate">
                        {project.lowerThirdSubtitle}
                      </div>
                    )}
                  </div>
                )}

                {project.showCtaBanner && project.ctaBannerText && (
                  <div className="pointer-events-none absolute bottom-12 right-3 z-20 px-2.5 py-1 rounded-lg bg-gradient-to-r from-cyan-400 to-indigo-500 text-slate-950 text-[10px] font-extrabold shadow-lg">
                    ▶ {project.ctaBannerText}
                  </div>
                )}

                {showSafeZone && (
                  <div className="pointer-events-none absolute inset-x-4 inset-y-8 border border-dashed border-amber-400/70 rounded-lg z-30" />
                )}

                {liveSubtitle && (
                  <div className="pointer-events-none absolute bottom-2 left-3 right-3 z-20 px-3 py-1 rounded-lg bg-slate-950/90 border border-cyan-400/40 text-xs font-bold text-center text-white">
                    {liveSubtitle}
                  </div>
                )}
              </div>

              {/* Avatar Casting Grid */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[10px] font-mono uppercase text-slate-400">
                    Cast AI Talent ({MAYA_AVATAR_PRESETS.length} Avatars Available)
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowWardrobeStudio((v) => !v)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                      showWardrobeStudio
                        ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                        : 'bg-slate-950 border-cyan-400/40 text-cyan-200 hover:bg-slate-800'
                    }`}
                  >
                    🎨 {showWardrobeStudio ? 'Hide Wardrobe & Body Studio' : 'Body, Face & Wardrobe Studio'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {[
                    { id: 'all', label: `All (${MAYA_AVATAR_PRESETS.length})` },
                    { id: 'lifestyle', label: `Lifestyle & Sports (${MAYA_AVATAR_PRESETS.filter((p) => p.category === 'lifestyle').length})` },
                    { id: 'pro', label: `Executives (${MAYA_AVATAR_PRESETS.filter((p) => p.category === 'professional' || p.enterpriseRecommended).length})` },
                    { id: 'creative', label: `Creative & AI (${MAYA_AVATAR_PRESETS.filter((p) => p.category !== 'lifestyle' && p.category !== 'professional' && !p.enterpriseRecommended).length})` },
                  ].map((ct) => (
                    <button
                      key={ct.id}
                      type="button"
                      onClick={() => setTalentCategory(ct.id)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                        talentCategory === ct.id
                          ? ct.id === 'lifestyle'
                            ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                            : 'bg-cyan-500 text-slate-950 border-cyan-300'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-cyan-400/40'
                      }`}
                    >
                      {ct.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-44 overflow-y-auto pr-1">
                  {MAYA_AVATAR_PRESETS.filter((p) => {
                    const isPro = p.category === 'professional' || p.enterpriseRecommended;
                    if (talentCategory === 'all') return true;
                    if (talentCategory === 'lifestyle') return p.category === 'lifestyle';
                    if (talentCategory === 'pro') return isPro;
                    return !isPro && p.category !== 'lifestyle';
                  }).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectAvatar(p.id)}
                      className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                        avatarUrl === p.id
                          ? 'bg-cyan-500/20 border-cyan-400 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="text-[11px] font-bold truncate">{p.name.split('—')[0].trim()}</div>
                      <div className="text-[9px] text-cyan-300/80 truncate">{p.badge || p.subtitle}</div>
                    </button>
                  ))}
                </div>
              </div>

              {showWardrobeStudio && (
                <div className="rounded-xl bg-slate-950/90 border border-cyan-400/35 p-3">
                  <MayaWardrobeCustomizerPanel
                    value={avatarCustomization}
                    defaultProfile={activePreset?.defaultCustomization}
                    onChange={(nextCust) => {
                      setAvatarCustomization(nextCust);
                      saveAvatarCustomizationForId(avatarUrl, nextCust);
                    }}
                  />
                </div>
              )}
            </div>

            {/* Captured Video Player Card */}
            <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="flex items-center gap-1.5 text-emerald-300">
                  <Video className="w-4 h-4" /> Recorded Video Output
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {project.aspectRatio} • {project.subtitles.length} subtitle cues
                </span>
              </div>
              {rawVideoUrl ? (
                <video
                  src={rawVideoUrl}
                  controls
                  playsInline
                  className="w-full max-h-56 rounded-xl bg-black border border-slate-700"
                />
              ) : (
                <div className="h-32 rounded-xl border border-dashed border-slate-700 bg-slate-950/70 flex flex-col items-center justify-center text-xs text-slate-400">
                  <span>Click Speak &amp; Record Clip to capture a live 3D AI avatar video</span>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!rawVideoBlob) {
                      setStatusMessage('Record a clip first with Speak & Record Clip before downloading .webm.');
                      return;
                    }
                    triggerBlobDownload(rawVideoBlob, `${project.id || 'autopilot_avatar_clip'}.webm`);
                    setStatusMessage('Downloaded .webm avatar video!');
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Download .WEBM
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const srt = exportSubtitlesToSrt(project.subtitles);
                    triggerBlobDownload(
                      new Blob([srt || '1\n00:00:00,000 --> 00:00:03,000\nSubtitles ready\n'], { type: 'text/plain;charset=utf-8' }),
                      `${project.id || 'autopilot_clip'}.srt`
                    );
                    setStatusMessage('Downloaded .SRT caption file!');
                  }}
                  className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-amber-300" /> .SRT
                </button>
              </div>
            </div>
          </div>

          {/* Right: Channel, Script, Choreography, Broadcast Overlays, Export Kit & Autopilot Queue */}
          <div className="lg:col-span-7 space-y-4">
            {/* Channel & Script Composer */}
            <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase text-cyan-300 font-bold">
                  2. Destination Channel, Script &amp; Directing
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono text-emerald-300">
                    {metrics.wordCount}w • ~{metrics.estimatedSec}s • Hook {metrics.hookScore}/99
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  aria-label="Destination Channel"
                  value={channelId}
                  onChange={(e) => handleSelectChannel(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-cyan-200 font-semibold"
                >
                  {CLIP_CHANNEL_PROFILES.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.emoji} {ch.label} ({ch.aspectRatio})
                    </option>
                  ))}
                </select>
                <input
                  aria-label="Campaign Title"
                  value={project.title}
                  onChange={(e) => updateProject({ ...project, title: e.target.value })}
                  placeholder="Campaign Title"
                  className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <input
                  aria-label="Brand Watermark"
                  value={project.brandName || ''}
                  onChange={(e) => updateProject({ ...project, brandName: e.target.value })}
                  placeholder="Brand (e.g. sentAIent)"
                  className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                  <div className="flex flex-wrap items-center gap-1">
                    {CLIP_SCRIPT_TONES.map((t) => {
                      const active = scriptTone === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setScriptTone(t.id);
                            setPromptTone(t.id);
                            const sourceBase = (baseScriptRef.current || project.baseScript || project.script || '').trim();
                            if (!sourceBase) return;
                            baseScriptRef.current = sourceBase;
                            const rewritten = t.id === 'original' ? sourceBase : applyScriptTone(sourceBase, t.id);
                            updateProject(
                              syncSubtitlesFromScript(
                                { ...project, script: rewritten, baseScript: sourceBase, scriptTone: t.id },
                                rewritten
                              )
                            );
                            setStatusMessage(`Adjusted script tone → ${t.label}`);
                          }}
                          title={t.description}
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer transition ${
                            active
                              ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                              : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {t.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setInstantVoice(true)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                        instantVoice
                          ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                          : 'bg-slate-950 border-slate-700 text-slate-400'
                      }`}
                    >
                      ⚡ Instant Voice
                    </button>
                    <button
                      type="button"
                      onClick={() => setInstantVoice(false)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                        !instantVoice
                          ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                          : 'bg-slate-950 border-slate-700 text-slate-400'
                      }`}
                    >
                      🎙️ Cloud HD
                    </button>
                  </div>
                </div>
                <textarea
                  aria-label="Autopilot Avatar Script"
                  value={project.script}
                  onChange={(e) => {
                    baseScriptRef.current = e.target.value;
                    updateProject({
                      ...project,
                      script: e.target.value,
                      baseScript: e.target.value,
                      scriptTone,
                    });
                  }}
                  rows={3}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <div className="mt-2 p-2.5 rounded-xl bg-violet-950/25 border border-violet-400/35 flex flex-wrap items-center gap-2">
                  <input
                    aria-label="Autopilot Prompt Script Generator"
                    type="text"
                    value={promptInput}
                    onChange={(e) => setPromptInput(e.target.value)}
                    placeholder='Prompt new script + cues (e.g. "Announce Q4 launch in executive tone, wave at 0s")'
                    className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-white outline-none focus:border-violet-400"
                  />
                  <select
                    aria-label="Autopilot Prompt Tone"
                    value={promptTone}
                    onChange={(e) => setPromptTone(e.target.value)}
                    className="px-2 py-1.5 rounded-lg bg-slate-950 border border-violet-400/40 text-[11px] text-white outline-none"
                  >
                    {CLIP_SCRIPT_TONES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!promptInput.trim()}
                    onClick={() => {
                      const compiled = compileDirectorPromptToStoryboard(
                        promptInput,
                        '',
                        { ...projectRef.current, directorPrompt: promptInput },
                        promptTone,
                        { forceGenerateScript: true }
                      );
                      baseScriptRef.current = compiled.project.baseScript || compiled.cleanScript;
                      setScriptTone(compiled.project.scriptTone || promptTone);
                      updateProject(compiled.project);
                      setStatusMessage(`Drafted ${getScriptToneById(compiled.project.scriptTone || promptTone).shortLabel} script + ${compiled.actionCount} timeline cues!`);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-violet-600/85 hover:bg-violet-500 disabled:opacity-40 text-[11px] font-bold text-white cursor-pointer"
                  >
                    ✨ Draft from Prompt
                  </button>
                </div>
              </div>

              {/* A/B Hooks Row */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-mono text-pink-300 uppercase flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> 3 A/B Hooks:
                </span>
                {abHooks.map((hv) => (
                  <button
                    key={hv.id}
                    type="button"
                    onClick={() => {
                      updateProject(syncSubtitlesFromScript({ ...project, script: hv.script }, hv.script));
                      setStatusMessage(`Applied ${hv.angle} A/B hook!`);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-pink-500/15 hover:bg-pink-500/30 border border-pink-400/40 text-[10px] font-bold text-pink-100 cursor-pointer"
                  >
                    {hv.badge} — {hv.angle}
                  </button>
                ))}
              </div>

              {/* Broadcast Overlay Quick Controls */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 border-t border-slate-800">
                <input
                  value={project.lowerThirdTitle || ''}
                  onChange={(e) => updateProject({ ...project, lowerThirdTitle: e.target.value, showLowerThird: true })}
                  placeholder="Lower-Third Title"
                  className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-white"
                />
                <input
                  value={project.lowerThirdSubtitle || ''}
                  onChange={(e) => updateProject({ ...project, lowerThirdSubtitle: e.target.value, showLowerThird: true })}
                  placeholder="Role / Subtitle"
                  className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-white"
                />
                <input
                  value={project.ctaBannerText || ''}
                  onChange={(e) => updateProject({ ...project, ctaBannerText: e.target.value, showCtaBanner: true })}
                  placeholder="CTA Pill Text"
                  className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-white"
                />
                <input
                  value={project.recipientName || ''}
                  onChange={(e) => updateProject({ ...project, recipientName: e.target.value })}
                  placeholder="Recipient (@name)"
                  className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-white"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={isRecording}
                  onClick={handleSpeakAndRecord}
                  className="flex-1 min-w-[180px] py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:brightness-110 disabled:opacity-50 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
                >
                  {isRecording ? <Loader2 className="w-4 h-4 animate-spin" /> : <Film className="w-4 h-4" />}
                  {isRecording ? `Recording (${recordingSec.toFixed(1)}s)...` : 'Speak & Record Clip'}
                </button>
                <button
                  type="button"
                  onClick={() => handleQueueInAutopilot('scheduled')}
                  className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-110 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-lg"
                >
                  <Rocket className="w-4 h-4" /> Queue in Autopilot
                </button>
              </div>
            </div>

            {/* Channel Export Kit (Email HTML / Blog / Reddit / SMS / All Socials) */}
            <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase text-indigo-300 font-bold">
                  3. Multi-Channel Export Kit (Email, Blog, Website, Reddit, SMS, Social)
                </span>
                <div className="flex items-center gap-1">
                  {['email', 'embed', 'reddit', 'sms'].map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setExportKitTab(tab)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase cursor-pointer ${
                        exportKitTab === tab
                          ? 'bg-indigo-500/30 border-indigo-400 text-white'
                          : 'bg-slate-950 border-slate-700 text-slate-400'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-200 max-h-24 overflow-y-auto whitespace-pre-wrap">
                {exportKitTab === 'email'
                  ? `Subject: ${channelPkg.emailSubject}\n\n${channelPkg.emailHtml}`
                  : exportKitTab === 'embed'
                  ? channelPkg.blogIframeHtml
                  : exportKitTab === 'reddit'
                  ? `${channelPkg.redditTitle}\n\n${channelPkg.redditMarkdown}`
                  : channelPkg.smsText}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1">
                  {SOCIAL_EXPORT_PLATFORMS.map((plat) => (
                    <button
                      key={plat.id}
                      type="button"
                      onClick={async () => {
                        await exportClipToSocialPlatform({
                          platformId: plat.id,
                          project: projectRef.current,
                          videoBlob: rawVideoBlob,
                          shareUrl,
                        });
                        setStatusMessage(`Exported to ${plat.name}!`);
                      }}
                      className={`px-2 py-1 rounded-lg text-[10px] font-semibold border cursor-pointer ${
                        plat.id === 'icebreaker'
                          ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-cyan-400/50'
                      }`}
                    >
                      {plat.id === 'icebreaker' ? '❄️ Icebreaker' : plat.shortLabel}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const txt =
                      exportKitTab === 'email'
                        ? channelPkg.emailHtml
                        : exportKitTab === 'embed'
                        ? channelPkg.blogIframeHtml
                        : exportKitTab === 'reddit'
                        ? channelPkg.redditMarkdown
                        : channelPkg.smsText;
                    try {
                      await navigator.clipboard.writeText(txt);
                      setStatusMessage(`Copied ${exportKitTab.toUpperCase()} export snippet!`);
                    } catch {
                      setStatusMessage(`Prepared ${exportKitTab} snippet.`);
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-400/50 text-emerald-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy {exportKitTab.toUpperCase()} Kit
                </button>
              </div>
            </div>

            {/* Autopilot Campaign Queue */}
            <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase text-amber-300 font-bold flex items-center gap-1.5">
                  <CalendarClock className="w-4 h-4" /> Autopilot Avatar Campaign Queue ({campaignQueue.length})
                </span>
              </div>
              {campaignQueue.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No campaigns queued yet — click "Queue in Autopilot" above to schedule this AI avatar video.
                </p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {campaignQueue.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-white truncate">{item.title}</div>
                        <div className="text-[10px] font-mono text-slate-400 truncate">
                          {item.avatarName} • {getTalentRoleById(item.roleId).label} • {getChannelProfileById(item.channelId).label}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <select
                          aria-label={`Status for ${item.title}`}
                          value={item.status}
                          onChange={(e) => setCampaignQueue(updateAutopilotCampaignStatus(item.id, e.target.value))}
                          className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[10px] text-cyan-200"
                        >
                          <option value="draft">Draft</option>
                          <option value="scheduled">Scheduled</option>
                          <option value="published">Published</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            if (item.projectSnapshot) {
                              updateProject(createClipProject(item.projectSnapshot));
                              setAvatarUrl(item.avatarUrl);
                              setRoleId(item.roleId);
                              setChannelId(item.channelId);
                              setStatusMessage(`Reloaded "${item.title}" into Studio.`);
                            }
                          }}
                          className="px-2 py-1 rounded bg-indigo-500/20 border border-indigo-400/50 text-[10px] font-bold text-indigo-200 cursor-pointer"
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => setCampaignQueue(deleteAutopilotCampaignItem(item.id))}
                          className="p-1 rounded text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                          title="Delete queued campaign"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <MayaClipScriptLibraryDrawer
        isOpen={showLibraryDrawer}
        onClose={() => setShowLibraryDrawer(false)}
        initialRoleId={roleId}
        initialChannelId={channelId}
        initialGlobalTone={scriptTone}
        initialMergeVars={{
          brand: project.brandName || 'sentAIent',
          recipient: project.recipientName || '',
          sender: project.senderName,
          cta: project.ctaBannerText || '',
        }}
        onSelectTemplate={(payload) => {
          handleSelectRole(payload.roleId);
          handleSelectChannel(payload.channelId);
          const selectedTone = payload.toneId || 'original';
          baseScriptRef.current = payload.baseHydratedScript || payload.hydratedScript;
          const compiled = compileDirectorPromptToStoryboard(
            payload.directorPrompt,
            payload.hydratedScript,
            {
              ...projectRef.current,
              title: payload.template.title,
              avatarRole: payload.roleId,
              channelId: payload.channelId,
              templateId: payload.template.id,
              baseScript: baseScriptRef.current,
              scriptTone: selectedTone,
              aspectRatio: getChannelProfileById(payload.channelId).aspectRatio,
              brandName: payload.mergeVars.brand || 'sentAIent',
              recipientName: payload.mergeVars.recipient || undefined,
              lowerThirdTitle: projectRef.current.avatarName,
              lowerThirdSubtitle: getTalentRoleById(payload.roleId).lowerThirdPrefix,
              showLowerThird: true,
              ctaBannerText: payload.cta,
              showCtaBanner: Boolean(payload.cta),
            },
            selectedTone
          );
          updateProject(compiled.project);
          setScriptTone(selectedTone);
          setPromptTone(selectedTone);
          setShowLibraryDrawer(false);
          setStatusMessage(`Loaded "${payload.template.title}" (${getScriptToneById(selectedTone).shortLabel}) — ready to Speak & Record or Queue!`);
        }}
      />

      <MayaClipStudioModal
        isOpen={showCapCutModal}
        onClose={() => setShowCapCutModal(false)}
        canUseClipStudio={true}
        userTier={passport?.tier || 'Enterprise'}
        project={project}
        onChangeProject={updateProject}
        rawVideoUrl={rawVideoUrl}
        rawVideoBlob={rawVideoBlob}
        isRecordingLive={isRecording}
        recordingElapsedSec={recordingSec}
        onStartLiveRecord={startCapture}
        onStopLiveRecord={stopCapture}
        onSpeakScriptAndRecord={async (txt, acts, opt) => {
          updateProject({ ...projectRef.current, script: txt, actions: acts || projectRef.current.actions });
          if (opt?.instantVoice !== undefined) setInstantVoice(opt.instantVoice);
          await handleSpeakAndRecord();
          setShowCapCutModal(true);
        }}
        onTriggerExpression={(ex) => setEmotion(ex)}
        onTriggerMovement={(mv) => setGesture(mv)}
        defaultScript={project.script}
      />
    </div>
  );
}
