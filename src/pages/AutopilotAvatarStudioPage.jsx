import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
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
  FolderSearch,
  Globe,
  Layers,
  Loader2,
  Lock,
  MessageSquare,
  Palette,
  Play,
  Plus,
  Rocket,
  Search,
  ShieldCheck,
  Shuffle,
  Sliders,
  Sparkles,
  Tag,
  Trash2,
  Video,
  Wand2,
  X,
} from 'lucide-react';
import Header from '../components/ui/Header';
import MayaAvatarStage from '../components/ecosystem/MayaAvatarStage';
const MayaClipStudioModal = lazy(() => import('../components/ecosystem/MayaClipStudioModal'));
const MayaClipScriptLibraryDrawer = lazy(() => import('../components/ecosystem/MayaClipScriptLibraryDrawer'));
const MayaWardrobeCustomizerPanel = lazy(() => import('../components/ecosystem/MayaWardrobeCustomizerPanel'));
import AutopilotCheckinBanner from '../components/autopilot/AutopilotCheckinBanner';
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
import {
  DIRECTOR_STYLE_PRESETS,
  compileBlueprintToClipProject,
  enrichClipWithCatalogMeta,
  generateDirectedBlueprint,
  generateDirectedSeries,
  saveBlueprintToClipVaultAndAutopilot,
  saveEnrichedClipToInbox,
  searchUnifiedContentVault,
} from '../services/mayaClipCatalogDirector';
import {
  VIDEO_DESIGN_AESTHETICS,
  VIDEO_REMIX_RECIPES,
  compileConversationToAutoEditedProject,
  getVideoAestheticById,
  publishVideoToSocialPlatforms,
  remixVideoProject,
  renderAutoEditedVideoOffline,
} from '../services/mayaConvoVideoDirector';
import {
  AUTOPILOT_DRIP_PRESETS,
  AUTOPILOT_SYNC_CHANNEL,
  dispatchToAutopilotEngine,
  loadAllMayaConversationsForAutopilot,
} from '../services/autopilotBridge';
import {
  HUMAN_ACTION_CHOREOGRAPHY_PRESETS,
  MAYA_WORLDS_CHANGE_EVENT,
  MAYA_WORLDS_STORAGE_KEY,
  MAYA_WORLDS_SYNC_CHANNEL,
  addPersonToWorld,
  buildAutopilotCastPayloadFromWorldPerson,
  compileWorldPersonVoicePrompt,
  consumeAutopilotPendingWorldCast,
  findWorldPerson,
  getAllWorldPeople,
  getHumanActionPresetById,
  loadMayaWorldsState,
  saveMayaWorldsState,
} from '../services/mayaWorlds';
import { architectPersonalityWithAI } from '../services/mayaPersonalityArchitect';
const MayaConvoVideoStudio = lazy(() => import('../components/ecosystem/MayaConvoVideoStudio'));
import { usePassport } from '../context/PassportContext';
import {
  addClientLibraryItem,
  loadClientBrandProfiles,
  saveClientBrandProfileLocal,
  useAutopilotAccess,
} from '../utils/autopilotAccess';

export default function AutopilotAvatarStudioPage() {
  const { passport } = usePassport();
  const { isAdmin, isInternalBrand } = useAutopilotAccess();
  const [clientBrands, setClientBrands] = useState(() => loadClientBrandProfiles());
  const [showNewBrandForm, setShowNewBrandForm] = useState(false);
  const [newBrandName, setNewBrandName] = useState('');
  const [newBrandUrl, setNewBrandUrl] = useState('');
  const [newBrandColor, setNewBrandColor] = useState('#22d3ee');
  const stageRef = useRef(null);
  const recorderRef = useRef(null);
  const projectRef = useRef(null);

  const initHandoffRef = useRef(null);
  if (initHandoffRef.current === null) {
    let worldCast = consumeAutopilotPendingWorldCast();
    if (!worldCast && typeof window !== 'undefined') {
      const qs = new URLSearchParams(window.location.search);
      const qPersonId = qs.get('personId');
      const qWorldId = qs.get('worldId');
      if (qPersonId) {
        const match = findWorldPerson(loadMayaWorldsState(), qPersonId, qWorldId);
        if (match) {
          worldCast = buildAutopilotCastPayloadFromWorldPerson(match.person, match.world);
        }
      }
    }
    const pendingClip = peekAutopilotPendingClip() ? consumeAutopilotPendingClip() : null;
    const initialAvatarUrl =
      worldCast?.avatarUrl ||
      pendingClip?.project?.avatarUrl ||
      loadSelectedAvatar() ||
      '/avatars/vrm1-sample.vrm';
    const initialPreset = getMayaAvatarPreset(initialAvatarUrl);
    initHandoffRef.current = {
      worldCast: worldCast || null,
      pendingClip: pendingClip?.project ? pendingClip : null,
      initialAvatarUrl,
      initialPreset,
    };
  }
  const initHandoff = initHandoffRef.current;
  const initWorldCast = initHandoff.worldCast;
  const initClip = initHandoff.pendingClip;
  const initAvatarUrl = initHandoff.initialAvatarUrl;
  const initPreset = initHandoff.initialPreset;

  const [avatarUrl, setAvatarUrl] = useState(initAvatarUrl);
  const [framing, setFraming] = useState('portrait');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [emotion, setEmotion] = useState(initWorldCast?.defaultExpression || 'neutral');
  const [gesture, setGesture] = useState(initWorldCast?.defaultPose || 'idle');
  const [audioAnalyser, setAudioAnalyser] = useState(null);
  const [liveSubtitle, setLiveSubtitle] = useState('');

  const [roleId, setRoleId] = useState(initWorldCast?.roleId || initClip?.roleId || 'spokesperson');
  const [channelId, setChannelId] = useState(initClip?.channelId || 'social_short');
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
  const [avatarCustomization, setAvatarCustomization] = useState(() =>
    loadAvatarCustomizationForId(initAvatarUrl, initPreset?.defaultCustomization)
  );
  const [exportKitTab, setExportKitTab] = useState('email');
  const [vaultQuery, setVaultQuery] = useState('');
  const [vaultRevision, setVaultRevision] = useState(0);
  const [directorStyle, setDirectorStyle] = useState('friendly_explainer');
  const [activeBlueprint, setActiveBlueprint] = useState(null);
  const [activeSeries, setActiveSeries] = useState([]);
  const [showDirectorWorkbench, setShowDirectorWorkbench] = useState(false);
  const [statusMessage, setStatusMessage] = useState(() => {
    if (initWorldCast) {
      return `Cast "${initWorldCast.avatarName}" (${initWorldCast.companyRoleTitle || initWorldCast.worldName}) with human-like voice & actions!`;
    }
    if (initClip?.project) {
      return `Loaded "${initClip.project.title || 'Clip'}" from Clip Studio handoff.`;
    }
    return 'Ready — pick an avatar, role, or 64+ script template.';
  });

  const [rawVideoUrl, setRawVideoUrl] = useState(null);
  const [rawVideoBlob, setRawVideoBlob] = useState(null);

  const activePreset = useMemo(() => getMayaAvatarPreset(avatarUrl), [avatarUrl]);
  const activeRole = useMemo(() => getTalentRoleById(roleId), [roleId]);
  const activeChannel = useMemo(() => getChannelProfileById(channelId), [channelId]);

  const [project, setProject] = useState(() => {
    if (initClip?.project) {
      const mergedClip = createClipProject(initClip.project);
      if (initWorldCast) {
        return createClipProject({
          ...mergedClip,
          title: `${initWorldCast.avatarName} — ${initWorldCast.companyRoleTitle || 'Creator Video'}`,
          avatarUrl: initWorldCast.avatarUrl || mergedClip.avatarUrl,
          avatarName: initWorldCast.avatarName || mergedClip.avatarName,
          voiceName: initWorldCast.voiceName || mergedClip.voiceName,
          brandName: initWorldCast.brandName || mergedClip.brandName,
          avatarRole: initWorldCast.roleId || mergedClip.avatarRole,
          lowerThirdTitle: initWorldCast.lowerThirdTitle || initWorldCast.avatarName,
          lowerThirdSubtitle: initWorldCast.lowerThirdSubtitle || initWorldCast.companyRoleTitle,
          showLowerThird: true,
          directorPrompt: initWorldCast.directorPrompt || mergedClip.directorPrompt,
          script: initWorldCast.script || mergedClip.script,
        });
      }
      return mergedClip;
    }
    const shortName = initPreset?.name?.split('—')[0]?.trim() || 'Maya';
    const baseProject = createClipProject({
      title: 'Autopilot AI Avatar Launch',
      senderName: passport?.name || 'sentAIent Studio',
      avatarUrl: initAvatarUrl,
      avatarName: shortName,
      voiceName: initPreset?.defaultVoice || 'Aoede',
      aspectRatio: '9:16',
      avatarRole: 'spokesperson',
      channelId: 'social_short',
      brandName: 'sentAIent',
      lowerThirdTitle: shortName,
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
    if (initWorldCast) {
      return createClipProject({
        ...baseProject,
        title: `${initWorldCast.avatarName} — ${initWorldCast.companyRoleTitle || 'Creator Video'}`,
        avatarUrl: initWorldCast.avatarUrl || baseProject.avatarUrl,
        avatarName: initWorldCast.avatarName || baseProject.avatarName,
        voiceName: initWorldCast.voiceName || baseProject.voiceName,
        brandName: initWorldCast.brandName || baseProject.brandName,
        avatarRole: initWorldCast.roleId || baseProject.avatarRole,
        lowerThirdTitle: initWorldCast.lowerThirdTitle || initWorldCast.avatarName,
        lowerThirdSubtitle: initWorldCast.lowerThirdSubtitle || initWorldCast.companyRoleTitle,
        showLowerThird: true,
        directorPrompt: initWorldCast.directorPrompt || baseProject.directorPrompt,
        script: initWorldCast.script || baseProject.script,
      });
    }
    return baseProject;
  });
  projectRef.current = project;
  const isSentAIentLocked = !isAdmin && isInternalBrand(project.brandName || 'sentAIent');
  const clientBrandList = useMemo(() => Object.values(clientBrands || {}), [clientBrands]);

  const handleQuickCreateClientBrand = (e) => {
    e.preventDefault();
    const cleanName = newBrandName.trim();
    if (!cleanName) return;
    const res = saveClientBrandProfileLocal({
      id: cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''),
      name: cleanName,
      webUrl: newBrandUrl.trim() || 'https://example.com',
      category: 'Client Brand',
      theme: { accentHex: newBrandColor, bgHex: '#070D1B', badgeText: cleanName.toUpperCase() },
      assets: { approvedGallery: [] },
      verifiedOffers: [],
      approvedFacts: [],
      approvedCtas: ['LEARN MORE'],
      forbiddenClaims: [],
      voiceGuidelines: `Official voice for ${cleanName}.`,
      hashtags: [],
    });
    if (!res.ok) {
      setStatusMessage(res.error);
      return;
    }
    setClientBrands(loadClientBrandProfiles());
    updateProject({ ...projectRef.current, brandName: res.profile.name });
    setNewBrandName('');
    setNewBrandUrl('');
    setShowNewBrandForm(false);
    setStatusMessage(`Created "${res.profile.name}" — Studio saving, library & queuing are now unlocked for your brand!`);
  };

  const updateProject = (next) => {
    projectRef.current = next;
    setProject(next);
  };

  const [campaignQueue, setCampaignQueue] = useState(() => loadAutopilotCampaignQueue());
  const [mayaConvos, setMayaConvos] = useState(() => loadAllMayaConversationsForAutopilot());
  const [worldsState, setWorldsState] = useState(() => loadMayaWorldsState());
  const [activeWorldCast, setActiveWorldCast] = useState(initWorldCast);
  const [companyNameInput, setCompanyNameInput] = useState(initWorldCast?.companyName || 'sentAIent');
  const [companyRoleTitleInput, setCompanyRoleTitleInput] = useState(initWorldCast?.companyRoleTitle || 'Official Spokesperson');
  const [humanActionPresetId, setHumanActionPresetId] = useState(initWorldCast?.humanActionPresetId || 'natural_conversational');
  const [showContentStudioModal, setShowContentStudioModal] = useState(false);
  const [nlPresenterInput, setNlPresenterInput] = useState('');
  const [nlPresenterBusy, setNlPresenterBusy] = useState(false);
  const [nlPresenterSummary, setNlPresenterSummary] = useState(null);
  const [nlBuiltPerson, setNlBuiltPerson] = useState(null);
  const allWorldPeople = useMemo(() => getAllWorldPeople(worldsState), [worldsState]);
  const [selectedImportConvId, setSelectedImportConvId] = useState('');
  const [dripPresetId, setDripPresetId] = useState('flash_social_blitz');
  const [includeAbPack, setIncludeAbPack] = useState(true);
  const [isLaunchingDrip, setIsLaunchingDrip] = useState(false);
  const [dripReceipt, setDripReceipt] = useState(null);

  const applyWorldCastToStudio = (payload) => {
    if (!payload) return;
    setActiveWorldCast(payload);
    if (payload.avatarUrl) {
      setAvatarUrl(payload.avatarUrl);
      saveSelectedAvatar(payload.avatarUrl);
      const preset = getMayaAvatarPreset(payload.avatarUrl);
      setAvatarCustomization(loadAvatarCustomizationForId(payload.avatarUrl, preset?.defaultCustomization));
    }
    if (payload.roleId) setRoleId(payload.roleId);
    if (payload.companyName) setCompanyNameInput(payload.companyName);
    if (payload.companyRoleTitle) setCompanyRoleTitleInput(payload.companyRoleTitle);
    if (payload.humanActionPresetId) setHumanActionPresetId(payload.humanActionPresetId);
    if (payload.defaultExpression) setEmotion(payload.defaultExpression);
    if (payload.defaultPose) setGesture(payload.defaultPose);
    updateProject(
      createClipProject({
        ...projectRef.current,
        title: `${payload.avatarName} — ${payload.companyRoleTitle || 'Creator Video'}`,
        avatarUrl: payload.avatarUrl || projectRef.current.avatarUrl,
        avatarName: payload.avatarName || projectRef.current.avatarName,
        voiceName: payload.voiceName || projectRef.current.voiceName,
        brandName: payload.brandName || projectRef.current.brandName,
        avatarRole: payload.roleId || projectRef.current.avatarRole,
        lowerThirdTitle: payload.lowerThirdTitle || payload.avatarName,
        lowerThirdSubtitle: payload.lowerThirdSubtitle || payload.companyRoleTitle,
        showLowerThird: true,
        directorPrompt: payload.directorPrompt || projectRef.current.directorPrompt,
        script: payload.script || projectRef.current.script,
      })
    );
    setStatusMessage(`Cast "${payload.avatarName}" (${payload.companyRoleTitle || payload.worldName}) with human-like voice & actions!`);
  };

  useEffect(() => {
    const syncQueue = () => {
      setCampaignQueue(loadAutopilotCampaignQueue());
      setMayaConvos(loadAllMayaConversationsForAutopilot());
      setClientBrands(loadClientBrandProfiles());
      setWorldsState(loadMayaWorldsState());
    };
    const onWorldsEv = (e) => {
      if (e?.detail && typeof e.detail === 'object') setWorldsState(e.detail);
      else setWorldsState(loadMayaWorldsState());
    };
    let bc = null;
    let wbc = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel(AUTOPILOT_SYNC_CHANNEL);
        bc.onmessage = (ev) => {
          syncQueue();
          if (ev?.data?.type === 'autopilot:world-cast-staged' && ev.data.payload) {
            applyWorldCastToStudio(ev.data.payload);
          }
        };
        wbc = new BroadcastChannel(MAYA_WORLDS_SYNC_CHANNEL);
        wbc.onmessage = () => setWorldsState(loadMayaWorldsState());
      }
    } catch {
      // ignore BroadcastChannel errors
    }
    window.addEventListener('storage', syncQueue);
    window.addEventListener(MAYA_WORLDS_CHANGE_EVENT, onWorldsEv);
    return () => {
      window.removeEventListener('storage', syncQueue);
      window.removeEventListener(MAYA_WORLDS_CHANGE_EVENT, onWorldsEv);
      try {
        bc?.close();
        wbc?.close();
      } catch {}
    };
  }, []);

  useEffect(() => {
    if (initWorldCast?.avatarUrl) {
      saveSelectedAvatar(initWorldCast.avatarUrl);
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
    setFraming(role.defaultFraming || 'portrait');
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
    saveEnrichedClipToInbox(finalProj);
    setVaultRevision((r) => r + 1);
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

      const worldVoiceHint = activeWorldCast?.voiceStylePrompt || '';
      const actionPresetHint = getHumanActionPresetById(humanActionPresetId).voiceDeliveryHint;
      await sharedMayaVoicePlayer.speak(clean, {
        voiceName: targetVoice,
        voiceStylePrompt: `${preset?.voiceStylePrompt || ''} ${worldVoiceHint} ${actionPresetHint} ${activeRole.voiceStylePrompt} ${getToneVoiceStylePrompt(scriptTone)} ${CONVERSATIONAL_VOICE_STYLE_PROMPT}`.trim(),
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
    if (!isAdmin && isInternalBrand(projectRef.current.brandName || 'sentAIent')) {
      setStatusMessage('SentAIent queuing is Admin-only. Create or select your own brand above to queue and save to your library.');
      return;
    }
    const synced = enrichClipWithCatalogMeta(
      syncSubtitlesFromScript(projectRef.current, projectRef.current.script || '')
    );
    updateProject(synced);
    if (!isAdmin) {
      addClientLibraryItem({
        brandId: synced.brandName,
        brandName: synced.brandName,
        title: synced.title,
        caption: synced.script,
        platform: channelId,
        assetType: 'avatar_clip',
      });
    } else {
      saveEnrichedClipToInbox(synced);
    }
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
      keywords: synced.keywords,
      terminology: synced.terminology,
      oneLiner: synced.oneLiner,
      synopsis: synced.synopsis,
      takeaways: synced.takeaways,
      projectSnapshot: synced,
    });
    setCampaignQueue(nextQueue);
    setVaultRevision((r) => r + 1);
    setStatusMessage(`Queued "${synced.title}" (${activeChannel.label}) into Autopilot & Clip Vault!`);
  };

  const vaultSearch = useMemo(
    () =>
      searchUnifiedContentVault(
        vaultQuery,
        { includeTemplates: true },
        {}
      ),
    [vaultQuery, vaultRevision, campaignQueue]
  );

  const loadDirectedBlueprintOnStage = (bp) => {
    const compiled = compileBlueprintToClipProject(bp, {
      avatarName: activePreset?.name?.split('—')[0]?.trim() || 'Maya',
      avatarUrl,
    });
    baseScriptRef.current = compiled.script;
    updateProject(compiled);
    const openFrame = bp.cameraPlan?.openingFraming || 'portrait';
    setFraming(openFrame || 'portrait');
    setScriptTone(bp.deliveryPlan?.toneId || 'casual');
    setPromptTone(bp.deliveryPlan?.toneId || 'casual');
    setStatusMessage(`Directed "${bp.title}" (${bp.stylePreset?.label || 'AI Director'}) onto 3D Stage!`);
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
                {AVATAR_TALENT_ROLES.length} Human Roles • {allWorldPeople.length} Maya Worlds Cast • 64+ Scripts • 12 Channels
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              AI Avatar Marketing, UGC, Founder, Employee &amp; Maya Worlds Studio
            </h1>
            <p className="text-xs text-slate-300">{statusMessage}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="autopilot-open-content-studio-btn"
              onClick={() => setShowContentStudioModal(true)}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-600 hover:brightness-110 text-xs font-extrabold text-white flex items-center gap-1.5 cursor-pointer shadow-lg"
            >
              <Sparkles className="w-4 h-4" /> Maya Content Studio ({mayaConvos.length})
            </button>
            <a
              href="/maya/index.html?openWorlds=1"
              className="px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/45 text-xs font-bold text-cyan-100 flex items-center gap-1.5"
            >
              <Globe className="w-4 h-4" /> Maya Worlds ({allWorldPeople.length})
            </a>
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
              to="/autopilot/planner"
              className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-xs font-bold text-emerald-200 flex items-center gap-1.5"
            >
              <CalendarClock className="w-4 h-4" /> Content Planner &amp; Calendar
            </Link>
            <Link
              to="/autopilot"
              className="px-3 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-300"
            >
              ← Autopilot Hub
            </Link>
          </div>
        </div>

        <AutopilotCheckinBanner />

        {/* Studio Workspace & Brand Lock Bar */}
        <div
          data-testid="studio-brand-workspace-bar"
          className={`rounded-2xl border p-3.5 space-y-3 ${
            isAdmin
              ? 'bg-emerald-500/10 border-emerald-400/35'
              : isSentAIentLocked
              ? 'bg-amber-950/45 border-amber-400/45'
              : 'bg-cyan-950/45 border-cyan-400/45'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {isAdmin ? (
                <span className="inline-flex items-center gap-1.5 font-mono font-bold text-emerald-200">
                  <ShieldCheck className="w-4 h-4" /> Admin Mode • Full SentAIent + Client Studio Control
                </span>
              ) : isSentAIentLocked ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-200">
                  <Lock className="w-4 h-4 shrink-0" /> SentAIent Demo Mode (Read-Only Controls) — Switch to or create your own brand to queue, save &amp; export.
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" /> Editing Your Brand Workspace: <strong className="text-white">{project.brandName}</strong>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {!isAdmin && (
                <>
                  <button
                    type="button"
                    onClick={() => updateProject({ ...projectRef.current, brandName: 'sentAIent' })}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      isSentAIentLocked ? 'bg-amber-500/20 border-amber-400 text-amber-100' : 'bg-slate-950 border-slate-700 text-slate-300'
                    }`}
                  >
                    SentAIent Demo
                  </button>
                  {clientBrandList.map((cb) => {
                    const active = String(project.brandName || '').toLowerCase() === String(cb.name || '').toLowerCase();
                    return (
                      <button
                        key={cb.id}
                        type="button"
                        onClick={() => updateProject({ ...projectRef.current, brandName: cb.name })}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          active ? 'bg-emerald-500/25 border-emerald-400 text-white' : 'bg-slate-950 border-slate-700 text-cyan-200'
                        }`}
                      >
                        {cb.name}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    data-testid="studio-create-my-brand-btn"
                    onClick={() => setShowNewBrandForm((v) => !v)}
                    className="px-3 py-1 rounded-lg bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Create My Brand
                  </button>
                </>
              )}
            </div>
          </div>

          {!isAdmin && showNewBrandForm && (
            <form onSubmit={handleQuickCreateClientBrand} className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-white/10">
              <input
                type="text"
                required
                data-testid="studio-new-brand-name-input"
                value={newBrandName}
                onChange={(e) => setNewBrandName(e.target.value)}
                placeholder="Your Brand Name (e.g. Acme Studio)"
                className="sm:col-span-4 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <input
                type="url"
                value={newBrandUrl}
                onChange={(e) => setNewBrandUrl(e.target.value)}
                placeholder="https://yourbrand.com (optional)"
                className="sm:col-span-4 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <div className="sm:col-span-2 flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700">
                <input type="color" value={newBrandColor} onChange={(e) => setNewBrandColor(e.target.value)} className="w-6 h-6 bg-transparent cursor-pointer" />
                <span className="text-[10px] font-mono text-slate-300">{newBrandColor}</span>
              </div>
              <button
                type="submit"
                data-testid="studio-new-brand-submit-btn"
                className="sm:col-span-2 px-3 py-1.5 rounded-lg bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Save &amp; Unlock
              </button>
            </form>
          )}
        </div>

        {/* Specific Company Role & Human-Like Delivery Bar */}
        <div
          data-testid="autopilot-human-role-bar"
          className="rounded-2xl bg-slate-900/85 border border-violet-500/35 p-3.5 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end"
        >
          {/* Plain-English Video Presenter Builder */}
          <div className="md:col-span-12 rounded-xl border border-cyan-400/35 bg-gradient-to-r from-cyan-950/60 via-slate-950/80 to-violet-950/60 p-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold uppercase text-cyan-200">
              <span className="flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5 text-cyan-300" /> Describe Your Video Presenter in Plain English
              </span>
              <div className="flex flex-wrap gap-1 normal-case">
                {[
                  { label: 'Candid UGC Creator', prompt: 'Energetic UGC creator talking like a best friend with quick handheld hooks, zero salesy vibe' },
                  { label: 'Startup Founder', prompt: 'Direct, passionate startup founder sharing an honest launch story with measured poise and zero jargon' },
                  { label: 'Friendly Engineer', prompt: 'Clear, approachable company software engineer explaining a feature in simple everyday English' },
                  { label: 'Warm Best Friend', prompt: 'Warm, funny everyday friend giving a genuine candid recommendation with relaxed pacing' },
                ].map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => setNlPresenterInput(chip.prompt)}
                    className="px-2 py-0.5 rounded-full bg-white/10 hover:bg-cyan-500/25 text-[9px] text-slate-200 cursor-pointer"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                data-testid="autopilot-nl-presenter-input"
                value={nlPresenterInput}
                onChange={(e) => setNlPresenterInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    document.getElementById('autopilot-nl-cast-submit')?.click();
                  }
                }}
                placeholder="e.g. Energetic 26yo UGC creator for PeakCoffee talking like a best friend with quick handheld hooks..."
                className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <button
                id="autopilot-nl-cast-submit"
                type="button"
                data-testid="autopilot-nl-cast-btn"
                disabled={nlPresenterBusy || !nlPresenterInput.trim()}
                onClick={async () => {
                  const clean = nlPresenterInput.trim();
                  if (!clean) return;
                  setNlPresenterBusy(true);
                  try {
                    const res = await architectPersonalityWithAI({
                      mode: nlBuiltPerson ? 'refine' : 'create',
                      description: clean,
                      existingPerson: nlBuiltPerson || null,
                      defaultCompany: companyNameInput || projectRef.current.brandName,
                    });
                    if (res?.person) {
                      setNlBuiltPerson(res.person);
                      const cast = buildAutopilotCastPayloadFromWorldPerson(res.person, {
                        id: 'autopilot_nl',
                        name: 'Autopilot NL Cast',
                      });
                      applyWorldCastToStudio(cast);
                      setNlPresenterSummary(res.diffSummary || ['Configured presenter']);
                      setNlPresenterInput('');
                    }
                  } finally {
                    setNlPresenterBusy(false);
                  }
                }}
                className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-cyan-400 to-violet-500 hover:brightness-110 disabled:opacity-50 text-slate-950 text-xs font-extrabold whitespace-nowrap cursor-pointer"
              >
                {nlPresenterBusy ? 'Casting…' : '✨ Cast & Configure'}
              </button>
              {nlBuiltPerson && (
                <button
                  type="button"
                  data-testid="autopilot-save-to-worlds-btn"
                  onClick={() => {
                    const targetWorldId = worldsState?.worlds?.[0]?.id;
                    if (!targetWorldId) return;
                    const updated = saveMayaWorldsState(
                      addPersonToWorld(worldsState, targetWorldId, nlBuiltPerson)
                    );
                    setWorldsState(updated);
                    setStatusMessage(`Saved "${nlBuiltPerson.name}" to Maya Worlds — now callable anytime inside Maya!`);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-400/45 text-emerald-200 text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  💾 Save to Maya Worlds
                </button>
              )}
            </div>
            {nlPresenterSummary && (
              <div className="text-[10px] text-emerald-300 font-semibold">
                ✓ {nlPresenterSummary.join(' • ')}
              </div>
            )}
          </div>

          <div className="md:col-span-3">
            <label className="text-[10px] font-mono uppercase text-violet-300 block mb-1">Company / Brand Represented</label>
            <input
              type="text"
              value={companyNameInput}
              onChange={(e) => {
                const v = e.target.value;
                setCompanyNameInput(v);
                updateProject({
                  ...projectRef.current,
                  lowerThirdSubtitle: [companyRoleTitleInput, v].filter(Boolean).join(' • '),
                  showLowerThird: true,
                });
              }}
              placeholder="Any company name"
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            />
          </div>
          <div className="md:col-span-3">
            <label className="text-[10px] font-mono uppercase text-violet-300 block mb-1">Specific Role / Job Title</label>
            <input
              type="text"
              value={companyRoleTitleInput}
              onChange={(e) => {
                const v = e.target.value;
                setCompanyRoleTitleInput(v);
                updateProject({
                  ...projectRef.current,
                  lowerThirdSubtitle: [v, companyNameInput].filter(Boolean).join(' • '),
                  showLowerThird: true,
                });
              }}
              placeholder="e.g. Head of Product, Founder, Friend"
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            />
          </div>
          <div className="md:col-span-4">
            <label className="text-[10px] font-mono uppercase text-cyan-300 block mb-1">Human-Like Action &amp; Expression Style</label>
            <select
              data-testid="autopilot-human-action-select"
              value={humanActionPresetId}
              onChange={(e) => {
                const preset = getHumanActionPresetById(e.target.value);
                setHumanActionPresetId(preset.id);
                setEmotion(preset.defaultExpression);
                setGesture(preset.defaultPose);
                updateProject({ ...projectRef.current, directorPrompt: preset.directorPrompt });
                setStatusMessage(`Applied "${preset.label}" human-like choreography & voice delivery.`);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            >
              {HUMAN_ACTION_CHOREOGRAPHY_PRESETS.map((hp) => (
                <option key={hp.id} value={hp.id}>
                  {hp.emoji} {hp.label} — {hp.description.slice(0, 44)}...
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={async () => {
                const clean = stripScriptActionTags(projectRef.current.script || '');
                if (!clean) return;
                const hp = getHumanActionPresetById(humanActionPresetId);
                setEmotion(hp.defaultExpression);
                setGesture(hp.defaultPose);
                setIsSpeaking(true);
                try {
                  await sharedMayaVoicePlayer.speak(clean, {
                    voiceName: projectRef.current.voiceName || activePreset?.defaultVoice || 'Aoede',
                    voiceStylePrompt: `${activeWorldCast?.voiceStylePrompt || activePreset?.voiceStylePrompt || ''} ${hp.voiceDeliveryHint}`.trim(),
                    gender: activePreset?.gender || 'female',
                    allowBrowserFallback: true,
                    fastStart: true,
                    onAnalyser: setAudioAnalyser,
                    onEnd: () => setIsSpeaking(false),
                    onError: () => setIsSpeaking(false),
                  });
                } finally {
                  setIsSpeaking(false);
                }
              }}
              className="w-full py-1.5 px-3 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/45 text-emerald-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" /> Rehearse Live
            </button>
          </div>
          {activeWorldCast && (
            <div className="md:col-span-12 flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10 text-[11px]">
              <span className="text-emerald-200 font-semibold">
                🌍 Active Maya World Cast: <strong>{activeWorldCast.avatarName}</strong> ({activeWorldCast.worldName}) — Psychology: {activeWorldCast.psychologySummary}
              </span>
              <button
                type="button"
                onClick={() => setActiveWorldCast(null)}
                className="text-slate-400 hover:text-white underline cursor-pointer"
              >
                Clear World Cast
              </button>
            </div>
          )}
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
                className="relative h-80 sm:h-96 min-h-[320px] rounded-xl overflow-hidden border border-slate-800 bg-slate-950"
              >
                <MayaAvatarStage
                  avatarUrl={avatarUrl}
                  framing={framing}
                  onChangeFraming={setFraming}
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
                    { id: 'worlds', label: `🌍 Maya Worlds (${allWorldPeople.length})` },
                    { id: 'lifestyle', label: `Lifestyle & Everyday (${MAYA_AVATAR_PRESETS.filter((p) => p.category === 'lifestyle').length})` },
                    { id: 'pro', label: `Executives (${MAYA_AVATAR_PRESETS.filter((p) => p.category === 'professional' || p.enterpriseRecommended).length})` },
                    { id: 'creative', label: `Creative & AI (${MAYA_AVATAR_PRESETS.filter((p) => p.category !== 'lifestyle' && p.category !== 'professional' && !p.enterpriseRecommended).length})` },
                  ].map((ct) => (
                    <button
                      key={ct.id}
                      type="button"
                      onClick={() => setTalentCategory(ct.id)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                        talentCategory === ct.id
                          ? ct.id === 'worlds'
                            ? 'bg-violet-500 text-white border-violet-300'
                            : ct.id === 'lifestyle'
                            ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                            : 'bg-cyan-500 text-slate-950 border-cyan-300'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-cyan-400/40'
                      }`}
                    >
                      {ct.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-52 overflow-y-auto pr-1">
                  {talentCategory === 'worlds'
                    ? allWorldPeople.map((wp) => (
                        <button
                          key={wp.id}
                          type="button"
                          onClick={() =>
                            applyWorldCastToStudio(
                              buildAutopilotCastPayloadFromWorldPerson(wp, { id: wp.worldId, name: wp.worldName })
                            )
                          }
                          className={`p-1.5 rounded-xl border text-left transition cursor-pointer flex items-center gap-1.5 ${
                            activeWorldCast?.personId === wp.id
                              ? 'bg-violet-500/25 border-violet-400 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-violet-400/50'
                          }`}
                        >
                          <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-800 shrink-0">
                            {wp.thumbnailUrl && <img src={wp.thumbnailUrl} alt={wp.name} loading="lazy" decoding="async" className="w-full h-full object-cover" />}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold truncate">{wp.name}</div>
                            <div className="text-[9px] text-violet-300 truncate">{wp.roleTitle}</div>
                          </div>
                        </button>
                      ))
                    : MAYA_AVATAR_PRESETS.filter((p) => {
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
                          className={`p-1.5 rounded-xl border text-left transition cursor-pointer flex items-center gap-1.5 ${
                            avatarUrl === p.id
                              ? 'bg-cyan-500/20 border-cyan-400 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-800 shrink-0">
                            {p.thumbnailUrl && <img src={p.thumbnailUrl} alt={p.name} loading="lazy" decoding="async" className="w-full h-full object-cover" />}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold truncate">{p.name.split('—')[0].trim()}</div>
                            <div className="text-[9px] text-cyan-300/80 truncate">{p.badge || p.subtitle}</div>
                          </div>
                        </button>
                      ))}
                </div>
              </div>

              {showWardrobeStudio && (
                <div className="rounded-xl bg-slate-950/90 border border-cyan-400/35 p-3">
                  <Suspense fallback={<div className="p-4 text-center text-xs text-cyan-200">Loading wardrobe…</div>}>
                    <MayaWardrobeCustomizerPanel
                      value={avatarCustomization}
                      defaultProfile={activePreset?.defaultCustomization}
                      onChange={(nextCust) => {
                        setAvatarCustomization(nextCust);
                        saveAvatarCustomizationForId(avatarUrl, nextCust);
                      }}
                    />
                  </Suspense>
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

          {/* Right: Clip Vault + Zero-Gap Director, Channel, Script, Choreography, Export Kit & Autopilot Queue */}
          <div className="lg:col-span-7 space-y-4">
            {/* Maya Conversation Importer, 8 Design Aesthetics & Creative Remix */}
            <div
              data-testid="autopilot-convo-importer"
              className="rounded-2xl bg-gradient-to-br from-slate-900/95 via-fuchsia-950/25 to-slate-900/95 border border-fuchsia-500/35 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase text-fuchsia-300 font-bold flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  Import Maya Convo, Design Aesthetics &amp; Creative Remix
                </span>
                <span className="text-[10px] font-mono text-cyan-300">
                  {Array.isArray(project.visualInserts) ? `${project.visualInserts.length} Visuals` : '0 Visuals'} • v{project.remixMeta?.version || 1}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Import Maya Conversation"
                  value={selectedImportConvId || mayaConvos[0]?.id || ''}
                  onChange={(e) => setSelectedImportConvId(e.target.value)}
                  className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  {mayaConvos.length === 0 ? (
                    <option value="">No saved Maya conversations yet — chat with Maya or use active stage</option>
                  ) : (
                    mayaConvos.map((c) => (
                      <option key={c.id} value={c.id}>
                        [{c.sourceSurface}] {c.title || 'Session'} ({c.messages?.length || 0} msgs)
                      </option>
                    ))
                  )}
                </select>
                <button
                  type="button"
                  data-testid="autopilot-import-convo-btn"
                  disabled={mayaConvos.length === 0}
                  onClick={() => {
                    const targetId = selectedImportConvId || mayaConvos[0]?.id;
                    const found = mayaConvos.find((c) => c.id === targetId);
                    if (!found) return;
                    const compiled = compileConversationToAutoEditedProject(found, {
                      aestheticId: project.aestheticId || 'cyber_keynote',
                      toneId: scriptTone || 'casual',
                      aspectRatio: project.aspectRatio || '9:16',
                      brandName: project.brandName || 'sentAIent',
                      avatarUrl,
                    });
                    baseScriptRef.current = compiled.script;
                    updateProject(compiled);
                    setStatusMessage(`Imported "${compiled.title}" with ${(compiled.visualInserts || []).length} visual insert(s)!`);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  Auto-Edit Convo onto Stage
                </button>
              </div>

              {/* 8 Design Aesthetic Cards */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-300">
                  <span className="flex items-center gap-1 font-bold uppercase text-pink-300">
                    <Palette className="w-3 h-3" /> Video Design Aesthetics (8)
                  </span>
                  <div className="flex items-center gap-1">
                    {['split_screen', 'pip_visual', 'avatar_full'].map((lay) => (
                      <button
                        key={lay}
                        type="button"
                        onClick={() => updateProject({ ...projectRef.current, layoutMode: lay })}
                        className={`px-2 py-0.5 rounded border text-[9px] font-mono cursor-pointer ${
                          (project.layoutMode || 'split_screen') === lay
                            ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        {lay === 'split_screen' ? 'Split' : lay === 'pip_visual' ? 'PiP' : 'Full'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {VIDEO_DESIGN_AESTHETICS.map((aes) => (
                    <button
                      key={aes.id}
                      type="button"
                      data-testid={`autopilot-aesthetic-${aes.id}`}
                      onClick={() => {
                        const toned = applyScriptTone(baseScriptRef.current || projectRef.current.script, aes.defaultTone || scriptTone);
                        const updated = syncSubtitlesFromScript(
                          createClipProject({
                            ...projectRef.current,
                            aestheticId: aes.id,
                            sceneBackdrop: aes.sceneBackdrop,
                            subtitleStyle: aes.subtitleStyle,
                            layoutMode: aes.defaultLayout || projectRef.current.layoutMode,
                            scriptTone: aes.defaultTone || scriptTone,
                            script: toned,
                          }),
                          toned
                        );
                        updateProject(updated);
                        setScriptTone(aes.defaultTone || scriptTone);
                        setStatusMessage(`Applied aesthetic: ${aes.name}`);
                      }}
                      className={`p-1.5 rounded-lg border text-left cursor-pointer transition ${
                        project.aestheticId === aes.id
                          ? 'bg-cyan-500/20 border-cyan-400 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-1 mb-0.5">
                        {aes.swatch.map((hex, i) => (
                          <span key={i} className="w-2 h-2 rounded-full border border-white/20" style={{ backgroundColor: hex }} />
                        ))}
                      </div>
                      <div className="text-[10px] font-bold truncate">{aes.name}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Creative Remix Recipes */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/80">
                <span className="text-[10px] font-mono text-fuchsia-300 font-bold flex items-center gap-1">
                  <Shuffle className="w-3 h-3" /> Remix:
                </span>
                {VIDEO_REMIX_RECIPES.map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    data-testid={`autopilot-remix-${rec.id}`}
                    onClick={() => {
                      const remixed = remixVideoProject(projectRef.current, rec.id, { avatarRoster: MAYA_AVATAR_PRESETS });
                      baseScriptRef.current = remixed.baseScript || remixed.script;
                      updateProject(remixed);
                      if (remixed.avatarUrl && remixed.avatarUrl !== avatarUrl) {
                        handleSelectAvatar(remixed.avatarUrl);
                      }
                      if (remixed.avatarCustomization) {
                        setAvatarCustomization((prev) => ({ ...prev, ...remixed.avatarCustomization }));
                      }
                      setScriptTone(remixed.scriptTone || scriptTone);
                      setStatusMessage(`Remixed: ${remixed.remixMeta?.label || rec.label}`);
                    }}
                    className="px-2 py-0.5 rounded-md bg-slate-950 hover:bg-fuchsia-500/25 border border-fuchsia-400/35 text-[10px] font-semibold text-fuchsia-100 cursor-pointer"
                  >
                    {rec.icon} {rec.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Clip Vault Search & Zero-Gap AI Director Card */}
            <div
              data-testid="autopilot-vault-director-card"
              className="rounded-2xl bg-gradient-to-br from-slate-900/95 via-purple-950/35 to-slate-900/95 border border-purple-500/35 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase text-purple-300 font-bold flex items-center gap-1.5">
                  <FolderSearch className="w-3.5 h-3.5" />
                  Maya ↔ Autopilot Clip Vault &amp; Zero-Gap AI Director
                </span>
                <span className="text-[10px] font-mono text-cyan-300">
                  {vaultSearch.items.length} indexed assets ({vaultSearch.videoItems.length} video/scripts)
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-purple-300 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    data-testid="autopilot-vault-search-input"
                    value={vaultQuery}
                    onChange={(e) => setVaultQuery(e.target.value)}
                    placeholder="Search Maya clips, keywords, terminology (ROI, CAPEX, SaaS...)"
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
                <select
                  aria-label="Director Style"
                  value={directorStyle}
                  onChange={(e) => setDirectorStyle(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-purple-200"
                >
                  {DIRECTOR_STYLE_PRESETS.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.label} ({st.aspectRatio})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  data-testid="autopilot-zero-gap-direct-btn"
                  onClick={() => {
                    const topic = vaultQuery.trim() || project.title || 'sentAIent Product Capabilities';
                    const bp = generateDirectedBlueprint(topic, {
                      stylePreset: directorStyle,
                      toneId: scriptTone,
                      brandName: project.brandName || 'sentAIent',
                    });
                    setActiveBlueprint(bp);
                    setActiveSeries([]);
                    setShowDirectorWorkbench(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white text-xs font-mono font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" /> Zero-Gap Direct
                </button>
              </div>

              {vaultSearch.allKnownTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  <Tag className="w-3 h-3 text-slate-400" />
                  {vaultSearch.allKnownTags.slice(0, 10).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setVaultQuery(tag)}
                      className="px-2 py-0.5 rounded-full bg-slate-950 hover:bg-purple-500/20 border border-slate-800 text-[10px] font-mono text-slate-300 cursor-pointer"
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}

              {(vaultSearch.hasGap || showDirectorWorkbench || activeBlueprint) && (() => {
                const bp =
                  activeBlueprint ||
                  (vaultQuery.trim().length > 1
                    ? generateDirectedBlueprint(vaultQuery.trim(), {
                        stylePreset: directorStyle,
                        toneId: scriptTone,
                        brandName: project.brandName || 'sentAIent',
                      })
                    : null);
                if (!bp) return null;
                return (
                  <div className="p-3 rounded-xl bg-slate-950/90 border border-purple-400/40 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-bold text-purple-200">
                        {vaultSearch.hasGap ? `No exact clip for "${vaultQuery}" — Auto-Directed Blueprint:` : `AI Director Blueprint:`}{' '}
                        <span className="text-white">{bp.title}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const series = generateDirectedSeries(vaultQuery.trim() || project.title || 'Launch', {
                            toneId: scriptTone,
                            brandName: project.brandName || 'sentAIent',
                          });
                          setActiveSeries(series);
                          setActiveBlueprint(series[0] || null);
                        }}
                        className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[10px] font-mono font-bold cursor-pointer"
                      >
                        Draft 3-Part Series
                      </button>
                    </div>
                    <p className="text-[11px] text-cyan-200">{bp.oneLiner}</p>
                    <p className="text-[10px] text-slate-400 font-mono">
                      Cam: {bp.cameraPlan.shotProgression} • Wardrobe: {bp.castingPlan.recommendedOutfitLabel} • {bp.beats.length} timed beats
                    </p>
                    {activeSeries.length > 1 && (
                      <div className="flex flex-wrap gap-1.5">
                        {activeSeries.map((part, idx) => (
                          <button
                            key={part.id}
                            type="button"
                            onClick={() => setActiveBlueprint(part)}
                            className={`px-2 py-0.5 rounded text-[10px] font-mono border cursor-pointer ${
                              bp.id === part.id
                                ? 'bg-cyan-500/25 border-cyan-400 text-white font-bold'
                                : 'bg-slate-900 border-slate-800 text-slate-400'
                            }`}
                          >
                            Part {idx + 1} ({part.cameraPlan.aspectRatio})
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => loadDirectedBlueprintOnStage(bp)}
                        className="px-3 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[11px] font-mono font-bold cursor-pointer"
                      >
                        Load onto 3D Stage
                      </button>
                      <button
                        type="button"
                        disabled={isSentAIentLocked}
                        onClick={() => {
                          if (isSentAIentLocked) return;
                          const list = activeSeries.length > 1 ? activeSeries : [bp];
                          list.forEach((entry) =>
                            saveBlueprintToClipVaultAndAutopilot(entry, {
                              brandName: project.brandName || 'sentAIent',
                              avatarName: activePreset?.name?.split('—')[0]?.trim() || 'Maya',
                              avatarUrl,
                            })
                          );
                          setCampaignQueue(loadAutopilotCampaignQueue());
                          setVaultRevision((r) => r + 1);
                          setStatusMessage(`Saved ${list.length > 1 ? `${list.length}-part series` : `"${bp.title}"`} to Clip Vault & Queue!`);
                        }}
                        className="px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[11px] font-mono font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-1"
                      >
                        {isSentAIentLocked && <Lock className="w-3 h-3" />}
                        Save to Vault &amp; Queue
                      </button>
                    </div>
                  </div>
                );
              })()}

              {vaultSearch.items.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                  {vaultSearch.items.slice(0, 6).map((item) => (
                    <div
                      key={item.id}
                      data-testid="autopilot-vault-result-card"
                      className="p-2 rounded-xl bg-slate-950/90 border border-slate-800 flex flex-col justify-between gap-1.5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-bold text-white truncate">{item.title}</span>
                          <span className="px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-200 text-[9px] font-mono uppercase">
                            {item.sourceType}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">{item.oneLiner}</p>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex flex-wrap gap-1 overflow-hidden max-h-4">
                          {item.keywords.slice(0, 3).map((kw) => (
                            <span key={kw} className="text-[9px] font-mono text-cyan-300">
                              #{kw}
                            </span>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (item.rawClip) {
                              const loaded = createClipProject(item.rawClip);
                              baseScriptRef.current = loaded.script;
                              updateProject(loaded);
                            } else {
                              const synced = syncSubtitlesFromScript(
                                { ...projectRef.current, title: item.title, script: item.script },
                                item.script
                              );
                              baseScriptRef.current = synced.script;
                              updateProject(synced);
                            }
                            setStatusMessage(`Loaded "${item.title}" from Clip Vault!`);
                          }}
                          className="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-purple-200 text-[10px] font-mono font-bold shrink-0 cursor-pointer"
                        >
                          Load Stage
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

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
                  data-testid="studio-queue-autopilot-btn"
                  disabled={isSentAIentLocked}
                  title={isSentAIentLocked ? 'SentAIent queuing is Admin-only. Switch to or create your own brand above.' : 'Queue in Autopilot'}
                  onClick={() => handleQueueInAutopilot('scheduled')}
                  className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-110 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-lg disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {isSentAIentLocked ? <Lock className="w-4 h-4" /> : <Rocket className="w-4 h-4" />}
                  {isSentAIentLocked ? 'Queue Locked (Demo)' : isAdmin ? 'Queue in Autopilot' : `Queue for ${project.brandName}`}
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
                      disabled={isSentAIentLocked}
                      title={isSentAIentLocked ? 'Admin-only for SentAIent brands. Create your own brand to export.' : `Export to ${plat.name}`}
                      onClick={async () => {
                        if (isSentAIentLocked) return;
                        setStatusMessage(`Preparing & dispatching to ${plat.name}...`);
                        let blobToSend = rawVideoBlob;
                        if (!blobToSend) {
                          try {
                            blobToSend = await renderAutoEditedVideoOffline({
                              project: projectRef.current,
                              sourceCanvas: stageRef.current?.querySelector('canvas') || null,
                            });
                            setRawVideoBlob(blobToSend);
                          } catch {
                            blobToSend = null;
                          }
                        }
                        await publishVideoToSocialPlatforms({
                          platforms: [plat.id],
                          project: projectRef.current,
                          videoBlob: blobToSend,
                        });
                        setStatusMessage(`Exported & dispatched to ${plat.name}!`);
                      }}
                        className={`px-2 py-1 rounded-lg text-[10px] font-semibold border cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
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

            {/* Autopilot Omnichannel Drip & 3-Variant A/B Launcher */}
            <div className="rounded-2xl bg-slate-900/90 border border-amber-500/35 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase text-amber-300 font-bold flex items-center gap-1.5">
                  <Rocket className="w-4 h-4" /> 4. Launch Omnichannel Drip &amp; 3-Variant A/B Campaign
                </span>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeAbPack}
                    onChange={(e) => setIncludeAbPack(e.target.checked)}
                    className="accent-amber-400"
                  />
                  Include 3 A/B Variants (9:16 + 16:9 + 1:1)
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  aria-label="Autopilot Drip Sequence Preset"
                  value={dripPresetId}
                  onChange={(e) => setDripPresetId(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  {AUTOPILOT_DRIP_PRESETS.map((dp) => (
                    <option key={dp.id} value={dp.id}>
                      {dp.name} ({dp.badge})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  data-testid="autopilot-launch-drip-btn"
                  disabled={isSentAIentLocked || isLaunchingDrip}
                  title={isSentAIentLocked ? 'Admin-only for SentAIent brands. Create your own brand above to dispatch.' : 'Dispatch drip campaign'}
                  onClick={async () => {
                    if (isSentAIentLocked) return;
                    setIsLaunchingDrip(true);
                    try {
                      const res = await dispatchToAutopilotEngine({
                        project: projectRef.current,
                        roleId,
                        channelId,
                        platforms: ['icebreaker', 'linkedin', 'x', 'instagram', 'tiktok'],
                        dripPresetId,
                        includeAbVariants: includeAbPack,
                        brandName: projectRef.current.brandName || 'sentAIent',
                      });
                      setCampaignQueue(loadAutopilotCampaignQueue());
                      setDripReceipt(res);
                      setStatusMessage(`Launched ${res.queuedVariants} A/B variant(s) & ${res.dripSchedule.steps.length}-step drip!`);
                    } finally {
                      setIsLaunchingDrip(false);
                    }
                  }}
                  className="py-2 px-4 rounded-xl bg-gradient-to-r from-amber-400 via-orange-400 to-pink-500 hover:brightness-110 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {isSentAIentLocked ? <Lock className="w-3.5 h-3.5" /> : isLaunchingDrip ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Rocket className="w-3.5 h-3.5" />}
                  {isSentAIentLocked
                    ? 'Admin Only — Drip Locked'
                    : isLaunchingDrip
                    ? 'Launching Drip…'
                    : `⚡ Dispatch ${includeAbPack ? '3-Variant A/B ' : ''}Drip Campaign`}
                </button>
              </div>

              {dripReceipt && (
                <div
                  data-testid="autopilot-studio-drip-receipt"
                  className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/40 text-[11px] font-mono text-amber-100 flex flex-wrap items-center justify-between gap-2"
                >
                  <span>
                    ✓ {dripReceipt.campaignId} • {dripReceipt.queuedVariants} variant(s) • {dripReceipt.dripSchedule.steps.length} drip touches
                  </span>
                  <span className="text-cyan-300 truncate max-w-full">{dripReceipt.utmShareUrl}</span>
                </div>
              )}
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
                  {campaignQueue.map((item) => {
                    const rowLocked = !isAdmin && isInternalBrand(item.brand || item.title);
                    return (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-white truncate">{item.title}</div>
                        <div className="text-[10px] font-mono text-slate-400 truncate">
                          {item.avatarName} • {getTalentRoleById(item.roleId).label} • {getChannelProfileById(item.channelId).label}
                        </div>
                        {item.oneLiner && (
                          <div className="text-[10px] text-cyan-200/85 line-clamp-1 mt-0.5">{item.oneLiner}</div>
                        )}
                        {Array.isArray(item.keywords) && item.keywords.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {item.keywords.slice(0, 4).map((kw) => (
                              <span key={kw} className="px-1.5 py-0.2 rounded bg-slate-900 border border-slate-800 text-[9px] font-mono text-purple-200">
                                #{kw}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <select
                          aria-label={`Status for ${item.title}`}
                          disabled={rowLocked}
                          value={item.status}
                          onChange={(e) => setCampaignQueue(updateAutopilotCampaignStatus(item.id, e.target.value))}
                          className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[10px] text-cyan-200 disabled:opacity-45 disabled:cursor-not-allowed"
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
                          disabled={rowLocked}
                          onClick={() => setCampaignQueue(deleteAutopilotCampaignItem(item.id))}
                          className="p-1 rounded text-rose-400 hover:bg-rose-500/20 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                          title={rowLocked ? 'Admin only' : 'Delete queued campaign'}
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
          </div>
        </div>
      </main>

      {showLibraryDrawer && (
        <Suspense fallback={null}>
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
        </Suspense>
      )}

      {showCapCutModal && (
        <Suspense fallback={null}>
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
        </Suspense>
      )}

      {showContentStudioModal && (
        <div
          data-testid="autopilot-content-studio-modal"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
        >
          <div className="w-full max-w-6xl max-h-[90vh] rounded-2xl bg-slate-950 border border-violet-400/45 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-white/10 bg-slate-900 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                <Sparkles className="w-4 h-4 text-violet-300" />
                Maya Content Studio — Auto-Edit Conversations &amp; Cast Any World Avatar
              </div>
              <button
                type="button"
                onClick={() => setShowContentStudioModal(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 cursor-pointer"
                aria-label="Close Maya Content Studio"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto p-3">
              <Suspense fallback={<div className="p-8 text-center text-xs text-cyan-200">Loading Maya Content Studio…</div>}>
                <MayaConvoVideoStudio
                  conversations={mayaConvos}
                  selectedConvId={selectedImportConvId || mayaConvos[0]?.id || ''}
                  onSelectConvId={setSelectedImportConvId}
                  brandName={project.brandName || 'sentAIent'}
                  avatarUrl={avatarUrl}
                  avatarCustomization={avatarCustomization}
                  onChangeAvatarUrl={handleSelectAvatar}
                  onChangeAvatarCustomization={(nextCust) => {
                    setAvatarCustomization(nextCust);
                    saveAvatarCustomizationForId(avatarUrl, nextCust);
                  }}
                  onTriggerExpression={(ex) => setEmotion(ex)}
                  onTriggerMovement={(mv) => setGesture(mv)}
                  onOpenInCapCutTimeline={(proj) => {
                    updateProject(proj);
                    setShowContentStudioModal(false);
                    setShowCapCutModal(true);
                  }}
                />
              </Suspense>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
