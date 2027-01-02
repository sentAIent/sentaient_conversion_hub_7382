"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import type { Message, MayaMood, MayaSettings, AgentWorkflowMode, ResponseStyleMode } from "@/lib/types";
import { getAiResponse, getSynthesizedSpeech, performDeepResearch, getTranscription } from "@/app/actions";
import { streamAiResponse } from "@/lib/streaming-chat";
import { applyPronunciationRules, loadStoredPronunciations } from "@/lib/pronunciation";
import { trackConversionEvent } from "@/lib/analytics-attribution";
import { DailyRitualModal } from "@/components/daily-ritual-modal";
import { supabase, useUser } from '@/components/supabase-provider';

import MayaHeader from "./maya-header";
import MayaDisplay from "./maya-display";
import ChatPanel from "./chat-panel";
import SettingsPanel from "./settings-panel";
import { ConvoExportModal } from "./convo-export-modal";
import ContentCreationStudioModal, { type ContentStudioTab } from "./content-creation-studio-modal";
import MayaHabitsModal from "./maya-habits-modal";
import MayaConnectionsModal from "./maya-connections-modal";
import MayaFlowModal from "./maya-flow-modal";
import MayaWorldsModal from "./maya-worlds-modal";
import MayaSportsNetworkModal from "./maya-sports-network-modal";
import { fetchMayaSportsFeed } from "@/lib/maya-sports-feed";
import {
  MAYA_WORLDS_CHANGE_EVENT,
  MAYA_WORLDS_STORAGE_KEY,
  buildAutopilotCastPayloadFromWorldPerson,
  compileWorldPersonSystemPrompt,
  createStarterWorldsState,
  getAllWorldPeople,
  loadMayaWorldsState,
  recordWorldCall,
  saveMayaWorldsState,
  stageWorldCastForAutopilot,
  updatePersonInWorld,
  type MayaWorld,
  type MayaWorldsState,
  type WorldPerson,
} from "@/lib/maya-worlds";
import {
  QUICK_PERSONALITY_TWEAK_CHIPS,
  architectPersonalityWithAI,
  type PersonalitySynthesisResult,
} from "@/lib/maya-personality-architect";
import {
  MAYA_FLOW_CHANGE_EVENT,
  MAYA_FLOW_STORAGE_KEY,
  createDefaultFlowState,
  getPendingApprovalsCount,
  loadFlowState,
  type MayaFlowState,
} from "@/lib/maya-flow-engine";
import {
  MAYA_CONNECTED_APPS_CHANGE_EVENT,
  MAYA_CONNECTED_APPS_STORAGE_KEY,
  createEmptyConnectedAppsState,
  executeConnectedAppAction,
  getHabitEligibleApps,
  loadConnectedAppsState,
  type MayaConnectedAppsState,
} from "@/lib/maya-connected-apps";
import {
  MAYA_HABITS_CHANGE_EVENT,
  MAYA_HABITS_STORAGE_KEY,
  createEmptyHabitsState,
  getDueHabits,
  loadHabitsState,
  logHabitRunToCloud,
  recordHabitRun,
  type MayaHabit,
  type MayaHabitsState,
} from "@/lib/maya-habits";
import TheatreStudio from "./theatre-studio";
import RoleplaySandbox from "./roleplay-sandbox";
import MultiAvatarPanel from "./multi-avatar-panel";
import VocalCoachHud from "./vocal-coach-hud";
import VisionMirrorModal from "./vision-mirror-modal";
import PodcastStudio from "./podcast-studio";
import LanguageImmersionHud from "./language-immersion-hud";
import ViralReelModal from "./viral-reel-modal";
import WhiteboardStudio from "./whiteboard-studio";
import WebConciergeModal from "./web-concierge-modal";
import VTuberBroadcastModal from "./vtuber-broadcast-modal";
import MeetingCopilotModal from "./meeting-copilot-modal";
import DigitalTwinModal from "./digital-twin-modal";
import CrisisSimulatorModal from "./crisis-simulator-modal";
import SocraticTutorModal from "./socratic-tutor-modal";
import DesktopVisionModal from "./desktop-vision-modal";
import SomaticBreathworkModal from "./somatic-breathwork-modal";
import { type DigitalTwinProfile } from "@/lib/digital-twin";
import { type PanelScenario } from "@/lib/multi-avatar-panel";
import { analyzeSpeechTelemetry, type VocalTelemetry } from "@/lib/vocal-coach";
import { type VisionEmotionFrame } from "@/lib/vision-emotion";
import {
  ROLEPLAY_SCENARIOS,
  evaluateRoleplayPerformance,
  type RoleplayScenario,
  type CommunicationScorecard,
} from "@/lib/roleplay-engine";
import { useToast } from "@/hooks/use-toast";
import { VideoRecorder, getOrCreateAudioRouting, triggerBlobDownload } from '@/lib/video-recorder';
import { globalEmotionDetector } from '@/lib/emotion-detector';
import { getAvatarPresetById } from '@/lib/avatar-presets';
import { mergeAvatarCustomization } from '@/lib/avatar-customization';
import { pickBrowserSpeechVoice, resolveVoiceForAvatar } from '@/lib/avatar-voices';
import { cleanTextForLipSync, sharedLipSyncController } from '@/lib/avatar-lipsync';
import {
  COUNCIL_SEATS,
  loadCouncilAvatars,
  parseCouncilSpeechSegments,
  randomizeCouncilAvatars,
  saveCouncilAvatars,
} from '@/lib/council-avatars';
import ClipStudioModal from './clip-studio-modal';
import {
  CLIP_EMOJI_PALETTE,
  CONVERSATIONAL_VOICE_STYLE_PROMPT,
  CompositedClipRecorder,
  buildSubtitleCuesFromSpeech,
  createClipProject,
  exportClipToSocialPlatform,
  getActiveActionAtTime,
  insertEmojiOnTimeline,
  saveClipToInbox,
  stripScriptActionTags,
  syncSubtitlesFromScript,
  type AvatarClipProject,
  type ClipActionCue,
} from '@/lib/avatar-clip-studio';
import {
  consumeAutopilotPendingClip,
  peekAutopilotPendingClip,
} from '@/lib/clip-studio-library';
import { Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AvatarGesture } from "./vrm-maya";
import { parseNaturalCommand } from "@/lib/voice-commands";
import { hasClipStudioAccess, hasPhotorealisticAccess } from "@/lib/ecosystem-orchestrator";
import {
  analyzeConversationTurn,
  buildAvatarProgressBriefing,
  buildConversationalQuestionPrompt,
  buildPersonalityContextForAvatar,
  loadPersonalityEvaluation,
  savePersonalityEvaluation,
  type PersonalityCategoryId,
} from "@/lib/personality-evaluation";
import {
  CONVERSATION_HISTORY_EVENT,
  getStoredConversations,
  getStoredConversation,
  saveStoredConversation,
  deleteStoredConversation,
  createNewConversation,
  getActiveConversationId,
  setActiveConversationId,
  updateConversationTitle,
  createAutoTitle,
  isConversationHistoryEnabled,
  setConversationHistoryEnabled,
  type StoredConversation,
} from "@/lib/conversation-store";
import {
  CONTENT_STUDIO_STATE_EVENT,
  catalogConversationsForStudio,
  evaluateConversationForContent,
  loadContentStudioState,
} from "@/lib/content-creation-studio";

const MayaCore = () => {
  const { user } = useUser();
  const { toast } = useToast();

  const [settings, setSettings] = useState<MayaSettings>({
    mayaUrl: "/avatars/avatar-sample-a.vrm",
    volume: 1.0,
    speechRate: 1.0,
    voiceName: "Leda",
    modelId: "gemini",
    activeWorkflowMode: "standard",
    activeResponseStyle: "all",
  });

  const [message, setMessage] = useState("");
  const [conversation, setConversation] = useState<Message[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showSettingsPanel, setShowSettingsPanel] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [localAdminQa, setLocalAdminQa] = useState(false);
  const [isLocalhostOrigin, setIsLocalhostOrigin] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const host = String(window.location?.hostname || '').toLowerCase();
    const isLocal = host === 'localhost' || host === '127.0.0.1';
    setIsLocalhostOrigin(isLocal);
    if (isLocal) {
      try {
        if (window.localStorage.getItem('maya_local_admin_test_v1') === '1') {
          setLocalAdminQa(true);
        }
      } catch {}
    }
  }, []);
  const staffEmail = String(user?.email || '').trim().toLowerCase();
  const isStaffEmail = staffEmail.endsWith('@sentaient.com') || staffEmail.endsWith('@sentaient.ai');
  const isStudioAdmin = isStaffEmail || (isLocalhostOrigin && localAdminQa) || settings.userTier === 'admin';
  const enableLocalAdminQa = useCallback(() => {
    if (typeof window === 'undefined') return;
    const host = String(window.location?.hostname || '').toLowerCase();
    if (host !== 'localhost' && host !== '127.0.0.1') return;
    setLocalAdminQa(true);
    try {
      window.localStorage.setItem('maya_local_admin_test_v1', '1');
    } catch {}
    handleUpdateSettings({ ...settings, userTier: 'admin' });
  }, [settings]);
  const canUseClipStudio = hasClipStudioAccess(settings.userTier || 'free', user?.email, isStudioAdmin);
  const canUsePhotorealistic = hasPhotorealisticAccess(settings.userTier || 'free', user?.email, isStudioAdmin);

  useEffect(() => {
    if (!canUsePhotorealistic && settings.avatarRenderMode === 'photorealistic') {
      handleUpdateSettings({ ...settings, avatarRenderMode: '3d' });
    }
  }, [canUsePhotorealistic, settings]);
  const compositedRecorderRef = useRef<CompositedClipRecorder | null>(null);
  const [clipProject, setClipProject] = useState<AvatarClipProject>(() =>
    createClipProject({
      avatarUrl: '/avatars/avatar-sample-a.vrm',
      avatarName: 'Maya',
      voiceName: 'Leda',
    })
  );
  const clipProjectRef = useRef<AvatarClipProject>(clipProject);
  const updateClipProject = useCallback((next: AvatarClipProject) => {
    clipProjectRef.current = next;
    setClipProject(next);
  }, []);
  const [clipRawVideoUrl, setClipRawVideoUrl] = useState<string | null>(null);
  const [clipRawVideoBlob, setClipRawVideoBlob] = useState<Blob | null>(null);
  const [showClipStudioModal, setShowClipStudioModal] = useState(false);
  const [capturedClipBanner, setCapturedClipBanner] = useState(false);
  const recordingOriginRef = useRef<'live-stage' | 'clip-studio'>('live-stage');
  const [recordingElapsedSec, setRecordingElapsedSec] = useState(0);
  const [activeLiveSubtitle, setActiveLiveSubtitle] = useState('');
  const [liveFloatingEmojis, setLiveFloatingEmojis] = useState<Array<{ id: string; emoji: string; xPct: number; yPct: number }>>([]);
  const [audioAnalyser, setAudioAnalyser] = useState<AnalyserNode | null>(null);
  const [mayaMood, setMayaMood] = useState<MayaMood>("neutral");
  const [isProcessing, setIsProcessing] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [speechRecognitionAvailable, setSpeechRecognitionAvailable] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [isClient, setIsClient] = useState(false);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [finalTranscript, setFinalTranscript] = useState<string>('');
  const [activeGesture, setActiveGesture] = useState<AvatarGesture>('idle');
  const gestureTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [councilAvatars, setCouncilAvatars] = useState<string[]>(() => loadCouncilAvatars());
  const [activeCouncilSeat, setActiveCouncilSeat] = useState<number>(0);
  const speakNonceRef = useRef<number>(0);

  const triggerGesture = useCallback((gesture: AvatarGesture) => {
    if (gestureTimeoutRef.current) {
      clearTimeout(gestureTimeoutRef.current);
      gestureTimeoutRef.current = null;
    }
    setActiveGesture(gesture);
    if (gesture && gesture !== 'idle') {
      gestureTimeoutRef.current = setTimeout(() => {
        setActiveGesture('idle');
      }, 4500);
    }
  }, []);

  // Knowledge Base, Insights, Research, History, Export & Content Creation Studio State
  const [activeTab, setActiveTab] = useState<'chat' | 'history' | 'kb'>('chat');
  const [isContentStudioOpen, setIsContentStudioOpen] = useState(false);
  const [contentStudioInitialTab, setContentStudioInitialTab] = useState<ContentStudioTab>('notifications');
  const [contentStudioInitialConvId, setContentStudioInitialConvId] = useState<string | null>(null);
  const [contentStudioInitialIndices, setContentStudioInitialIndices] = useState<number[] | null>(null);
  const [historyEnabled, setHistoryEnabled] = useState<boolean>(() => isConversationHistoryEnabled());
  const [promisingContentCount, setPromisingContentCount] = useState<number>(0);
  const notifiedPromisingIdsRef = useRef<Set<string>>(new Set());
  const [knowledgeBase, setKnowledgeBase] = useState<Array<{ id: string; name: string; mimeType: string; dataUri: string; size: number }>>([]);
  const [insights, setInsights] = useState<Array<{ id: string; content: string; category: string; importance?: string }>>([]);
  const [isResearching, setIsResearching] = useState(false);
  const [lastResearchDossier, setLastResearchDossier] = useState<any>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [exportProgressText, setExportProgressText] = useState("");
  const [isTheatreOpen, setIsTheatreOpen] = useState(false);
  const [isRoleplayOpen, setIsRoleplayOpen] = useState(false);
  const [activeRoleplayScenario, setActiveRoleplayScenario] = useState<RoleplayScenario | null>(null);
  const [roleplayScorecard, setRoleplayScorecard] = useState<CommunicationScorecard | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autopilotClip') === '1' && peekAutopilotPendingClip()) {
      const staged = consumeAutopilotPendingClip();
      if (staged?.project) {
        updateClipProject(createClipProject(staged.project));
        setShowClipStudioModal(true);
      }
    }
  }, []);

  // 7 Advanced Features State
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [activePanelScenario, setActivePanelScenario] = useState<PanelScenario | null>(null);
  const [isVocalCoachActive, setIsVocalCoachActive] = useState(false);
  const [vocalTelemetry, setVocalTelemetry] = useState<VocalTelemetry | null>(null);
  const [isVisionMirrorOpen, setIsVisionMirrorOpen] = useState(false);
  const [isDailyRitualOpen, setIsDailyRitualOpen] = useState(false);
  const [visionFrame, setVisionFrame] = useState<VisionEmotionFrame | null>(null);
  const [isPodcastOpen, setIsPodcastOpen] = useState(false);
  const [isImmersionOpen, setIsImmersionOpen] = useState(false);
  const [isViralReelOpen, setIsViralReelOpen] = useState(false);
  const [isWhiteboardOpen, setIsWhiteboardOpen] = useState(false);
  const [isConciergeOpen, setIsConciergeOpen] = useState(false);
  const [showHabitsModal, setShowHabitsModal] = useState(false);
  const [habitsState, setHabitsState] = useState<MayaHabitsState>(() => createEmptyHabitsState());
  const [runningHabitId, setRunningHabitId] = useState<string | null>(null);
  const runningHabitRef = useRef(false);
  const activeHabitsCount = (habitsState.habits || []).filter((h) => h.enabled).length;
  const [showConnectionsModal, setShowConnectionsModal] = useState(false);
  const [connectionsState, setConnectionsState] = useState<MayaConnectedAppsState>(() => createEmptyConnectedAppsState());
  const [pendingHabitDraft, setPendingHabitDraft] = useState<Partial<MayaHabit> | null>(null);
  const connectedAppsCount = Object.keys(connectionsState.connections || {}).length;
  const habitEligibleApps = getHabitEligibleApps(connectionsState);
  const [showFlowModal, setShowFlowModal] = useState(false);
  const [flowState, setFlowState] = useState<MayaFlowState>(() => createDefaultFlowState());
  const pendingApprovalsCount = getPendingApprovalsCount(flowState);
  const flowPaused = Boolean(flowState.privacy?.masterKillSwitch);
  const [showWorldsModal, setShowWorldsModal] = useState(false);
  const [showSportsNetworkModal, setShowSportsNetworkModal] = useState(false);
  const [sportsAlertsCount, setSportsAlertsCount] = useState(0);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('openSportsNetwork=1')) {
      setShowSportsNetworkModal(true);
    }
    let active = true;
    fetchMayaSportsFeed()
      .then((feed) => {
        if (active && feed?.breakingInjuryAlerts) {
          setSportsAlertsCount(feed.breakingInjuryAlerts.length);
        }
      })
      .catch(() => {
        // non-blocking
      });
    return () => {
      active = false;
    };
  }, []);
  const [worldsState, setWorldsState] = useState<MayaWorldsState>(() => createStarterWorldsState());
  const [activeWorldCall, setActiveWorldCall] = useState<{ world: MayaWorld; person: WorldPerson } | null>(null);
  const [showLiveTuneBar, setShowLiveTuneBar] = useState(false);
  const [liveTuneInput, setLiveTuneInput] = useState("");
  const [liveTuneBusy, setLiveTuneBusy] = useState(false);
  const [liveTuneDiff, setLiveTuneDiff] = useState<string[] | null>(null);
  const worldsPeopleCount = getAllWorldPeople(worldsState).length;

  useEffect(() => {
    setWorldsState(loadMayaWorldsState());
    if (typeof window !== 'undefined' && window.location.search.includes('openWorlds=1')) {
      setShowWorldsModal(true);
    }
    const syncWorlds = (e: Event) => {
      const detail = (e as CustomEvent<MayaWorldsState>).detail;
      setWorldsState(detail && typeof detail === 'object' ? detail : loadMayaWorldsState());
    };
    const onWorldsStorage = (e: StorageEvent) => {
      if (e.key === MAYA_WORLDS_STORAGE_KEY) setWorldsState(loadMayaWorldsState());
    };
    window.addEventListener(MAYA_WORLDS_CHANGE_EVENT, syncWorlds);
    window.addEventListener('storage', onWorldsStorage);
    return () => {
      window.removeEventListener(MAYA_WORLDS_CHANGE_EVENT, syncWorlds);
      window.removeEventListener('storage', onWorldsStorage);
    };
  }, []);

  useEffect(() => {
    setFlowState(loadFlowState());
    const syncFlow = (e: Event) => {
      const detail = (e as CustomEvent<MayaFlowState>).detail;
      setFlowState(detail && typeof detail === 'object' ? detail : loadFlowState());
    };
    const onFlowStorage = (e: StorageEvent) => {
      if (e.key === MAYA_FLOW_STORAGE_KEY) setFlowState(loadFlowState());
    };
    window.addEventListener(MAYA_FLOW_CHANGE_EVENT, syncFlow);
    window.addEventListener('storage', onFlowStorage);
    return () => {
      window.removeEventListener(MAYA_FLOW_CHANGE_EVENT, syncFlow);
      window.removeEventListener('storage', onFlowStorage);
    };
  }, []);

  useEffect(() => {
    setConnectionsState(loadConnectedAppsState());
    const syncConn = (e: Event) => {
      const detail = (e as CustomEvent<MayaConnectedAppsState>).detail;
      setConnectionsState(detail && typeof detail === 'object' ? detail : loadConnectedAppsState());
    };
    const onConnStorage = (e: StorageEvent) => {
      if (e.key === MAYA_CONNECTED_APPS_STORAGE_KEY) setConnectionsState(loadConnectedAppsState());
    };
    window.addEventListener(MAYA_CONNECTED_APPS_CHANGE_EVENT, syncConn);
    window.addEventListener('storage', onConnStorage);
    return () => {
      window.removeEventListener(MAYA_CONNECTED_APPS_CHANGE_EVENT, syncConn);
      window.removeEventListener('storage', onConnStorage);
    };
  }, []);

  useEffect(() => {
    setHabitsState(loadHabitsState());
    const syncLocal = (e: Event) => {
      const detail = (e as CustomEvent<MayaHabitsState>).detail;
      setHabitsState(detail && typeof detail === 'object' ? detail : loadHabitsState());
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === MAYA_HABITS_STORAGE_KEY) setHabitsState(loadHabitsState());
    };
    window.addEventListener(MAYA_HABITS_CHANGE_EVENT, syncLocal);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(MAYA_HABITS_CHANGE_EVENT, syncLocal);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  const [isVTuberOpen, setIsVTuberOpen] = useState(false);
  const [isMeetingCopilotOpen, setIsMeetingCopilotOpen] = useState(false);
  const [isDigitalTwinOpen, setIsDigitalTwinOpen] = useState(false);
  const [isCrisisOpen, setIsCrisisOpen] = useState(false);
  const [isSocraticTutorOpen, setIsSocraticTutorOpen] = useState(false);
  const [isDesktopVisionOpen, setIsDesktopVisionOpen] = useState(false);
  const [isBreathworkOpen, setIsBreathworkOpen] = useState(false);
  const [isMinimizedToLotus, setIsMinimizedToLotus] = useState(false);
  const [minimizedLotusEdge, setMinimizedLotusEdge] = useState<'right' | 'left'>('right');

  const recognitionRef = useRef<any>(null); // Use any for SpeechRecognition to avoid TS errors
  const transcriptRef = useRef<string>('');
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const micAudioContextRef = useRef<AudioContext | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);
  const micAnimFrameRef = useRef<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const refreshContentCatalogAndNotify = useCallback(
    (latestConv?: StoredConversation) => {
      const stored = getStoredConversations();
      const merged =
        latestConv && latestConv.messages?.length && !stored.some((c) => c.id === latestConv.id)
          ? [latestConv, ...stored]
          : stored;
      const catalog = catalogConversationsForStudio(merged, loadContentStudioState());
      setPromisingContentCount(catalog.unreadCount);

      if (latestConv && latestConv.messages?.length) {
        const evalRes = evaluateConversationForContent(latestConv);
        if (evalRes.isPromising && !notifiedPromisingIdsRef.current.has(latestConv.id)) {
          notifiedPromisingIdsRef.current.add(latestConv.id);
          toast({
            title: `Promising Content Flagged (${evalRes.overallScore}/100)`,
            description: `"${evalRes.suggestedTitle}" is cataloged in Content Studio for Social, Blog, Website, Email & SMS.`,
          });
        }
      }
    },
    [toast]
  );

  const handleToggleHistoryEnabled = useCallback((enabled: boolean) => {
    const next = setConversationHistoryEnabled(enabled);
    setHistoryEnabled(next);
    setSettings((prev) => ({ ...prev, saveConversationHistory: next }));
  }, []);

  const handleOpenContentStudio = useCallback(
    (convId?: string, tab: ContentStudioTab = 'notifications', selectedIndices?: number[]) => {
      setContentStudioInitialConvId(convId || null);
      setContentStudioInitialTab(tab);
      setContentStudioInitialIndices(Array.isArray(selectedIndices) && selectedIndices.length > 0 ? selectedIndices : null);
      setIsContentStudioOpen(true);
    },
    []
  );

  useEffect(() => {
    refreshContentCatalogAndNotify();
    if (typeof window === 'undefined') return undefined;
    const onStudioChange = () => refreshContentCatalogAndNotify();
    const onHistoryPrefChange = () => setHistoryEnabled(isConversationHistoryEnabled());
    window.addEventListener(CONTENT_STUDIO_STATE_EVENT, onStudioChange);
    window.addEventListener(CONVERSATION_HISTORY_EVENT, onHistoryPrefChange);
    return () => {
      window.removeEventListener(CONTENT_STUDIO_STATE_EVENT, onStudioChange);
      window.removeEventListener(CONVERSATION_HISTORY_EVENT, onHistoryPrefChange);
    };
  }, [refreshContentCatalogAndNotify]);

  // Load Settings from Supabase
  useEffect(() => {
    if (!user || user.id === 'local-demo-user') return;
    const fetchSettings = async () => {
      try {
        const { data } = await supabase.from('maya_settings').select('settings').eq('user_id', user.id).single();
        if (data && data.settings) {
          setSettings((prev) => {
            const merged = { ...prev, ...data.settings };
            const p = getAvatarPresetById(merged.mayaUrl);
            merged.voiceName = resolveVoiceForAvatar(p, merged.voiceName);
            return merged;
          });
        }
      } catch (e) {
        // Ignore offline/placeholder DB errors
      }
    };
    fetchSettings();
  }, [user]);

  // Load conversation from persistent store on mount
  useEffect(() => {
    const stored = getStoredConversations();
    const activeId = getActiveConversationId();
    let initialConv: StoredConversation | null = null;
    if (activeId) {
      initialConv = stored.find(c => c.id === activeId) || null;
    }
    if (!initialConv && stored.length > 0) {
      initialConv = stored[0];
    }
    if (initialConv) {
      setCurrentConversationId(initialConv.id);
      setConversation(initialConv.messages || []);
      setActiveConversationId(initialConv.id);
    } else {
      const newConv = createNewConversation('Getting Started');
      setCurrentConversationId(newConv.id);
      setConversation([]);
    }
  }, []);

  // Sync active conversation from Supabase if logged in
  useEffect(() => {
    if (!user || user.id === 'local-demo-user') return;
    const fetchConversation = async () => {
      try {
        const { data: convData } = await supabase
          .from('conversations')
          .select('id')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();
        
        if (convData) {
          setCurrentConversationId(convData.id);
          setActiveConversationId(convData.id);
          const { data: msgData } = await supabase
            .from('messages')
            .select('*')
            .eq('conversation_id', convData.id)
            .order('created_at', { ascending: true });
            
          if (msgData && msgData.length > 0) {
            const mapped = msgData.map((m: any) => ({ role: m.role, content: m.content, timestamp: m.created_at || new Date().toISOString() }));
            setConversation(mapped);
            saveStoredConversation({
              id: convData.id,
              title: createAutoTitle(mapped[0]?.content || 'Cloud Conversation'),
              createdAt: msgData[0]?.created_at || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              messages: mapped,
            });
          }
        }
      } catch (e) {
        // Ignore offline/placeholder DB errors
      }
    };
    fetchConversation();
  }, [user]);

  const handleUpdateSettings = async (newSettings: MayaSettings) => {
      setSettings(newSettings);
      if (user && user.id !== 'local-demo-user') {
        try {
          await supabase.from('maya_settings').upsert({ user_id: user.id, settings: newSettings });
        } catch (e) {}
      }
  };

  const playAudioUriAndWait = useCallback((
    audioDataUri: string,
    spokenText: string = '',
    opts?: { onPlaybackStart?: () => void; preserveChoreographedMood?: boolean }
  ): Promise<void> => {
    return new Promise(async (resolve) => {
      if (!audioRef.current) {
        resolve();
        return;
      }
      let decodedBuffer: AudioBuffer | null = null;
      let routedCtx: AudioContext | null = null;
      try {
        const routing = getOrCreateAudioRouting(audioRef.current);
        routedCtx = routing?.audioContext || null;
        if (routing?.audioContext?.state === 'suspended') {
          await routing.audioContext.resume().catch(() => {});
        }
        setAudioAnalyser(routing.analyser);
        if (routedCtx && audioDataUri) {
          const resp = await fetch(audioDataUri);
          const arr = await resp.arrayBuffer();
          decodedBuffer = await routedCtx.decodeAudioData(arr.slice(0));
        }
      } catch (e) {
        // Ignore routing or decode errors — falls back cleanly to duration timeline
      }
      audioRef.current.muted = false;
      audioRef.current.src = audioDataUri;
      audioRef.current.volume = Math.max(0.1, settings.volume ?? 1.0);
      audioRef.current.onended = () => {
        sharedLipSyncController.stop();
        setIsSpeaking(false);
        setMayaMood("neutral");
        setActiveLiveSubtitle('');
        resolve();
      };
      audioRef.current.onerror = () => {
        sharedLipSyncController.stop();
        setIsSpeaking(false);
        setMayaMood("neutral");
        setActiveLiveSubtitle('');
        resolve();
      };
      try {
        await audioRef.current.play();
      } catch (e) {
        console.error("Audio playback error:", e);
        sharedLipSyncController.stop();
        setIsSpeaking(false);
        setMayaMood("neutral");
        resolve();
        return;
      }
      opts?.onPlaybackStart?.();
      setIsSpeaking(true);
      if (!opts?.preserveChoreographedMood) {
        setMayaMood("talking");
      }
      if (spokenText) {
        sharedLipSyncController.startAudioClip(spokenText, audioRef.current.duration, audioRef.current, {
          audioBuffer: decodedBuffer,
        });
        if (compositedRecorderRef.current) {
          const recStart = compositedRecorderRef.current.getElapsedSec();
          const estDur =
            Number.isFinite(audioRef.current.duration) && audioRef.current.duration > 0
              ? audioRef.current.duration
              : Math.max(1.2, cleanTextForLipSync(spokenText).length / 14.5);
          const newCues = buildSubtitleCuesFromSpeech(spokenText, recStart, recStart + estDur);
          const nextDur = Math.max(clipProjectRef.current.durationSec, recStart + estDur + 0.3);
          const prev = clipProjectRef.current;
          updateClipProject({
            ...prev,
            durationSec: nextDur,
            trimStartSec: 0,
            trimEndSec: nextDur,
            subtitles: [...prev.subtitles, ...newCues],
            audioSegments: [
              ...prev.audioSegments,
              {
                id: `aud_${Date.now().toString(36)}`,
                label: prev.avatarName,
                startSec: recStart,
                endSec: Math.round((recStart + estDur) * 100) / 100,
                text: cleanTextForLipSync(spokenText),
              },
            ],
          });
          setActiveLiveSubtitle(cleanTextForLipSync(spokenText));
        }
      }
    });
  }, [settings.volume, updateClipProject]);

  const speakSegmentWithVoice = useCallback(async (
    segmentText: string,
    preset: ReturnType<typeof getAvatarPresetById>,
    targetVoice: string,
    nonce: number,
    opts?: {
      fastStart?: boolean;
      instantVoice?: boolean;
      voiceStylePromptOverride?: string;
      onPlaybackStart?: () => void;
      preserveChoreographedMood?: boolean;
    }
  ): Promise<string | null> => {
    if (!segmentText || !isClient || nonce !== speakNonceRef.current) return null;

    const { rules: storedRules, knowledgeBase: storedKb } = loadStoredPronunciations();
    const spokenText = applyPronunciationRules(segmentText, storedRules, storedKb);
    const mergedStylePrompt = [preset?.voiceStylePrompt, opts?.voiceStylePromptOverride].filter(Boolean).join(' ');

    try {
      const audioDataUri = opts?.instantVoice
        ? null
        : await getSynthesizedSpeech(
            spokenText,
            targetVoice,
            mergedStylePrompt,
            storedRules,
            { timeoutMs: opts?.fastStart ? 6000 : 12000 }
          );
      if (nonce !== speakNonceRef.current) return null;

      if (audioDataUri) {
        await playAudioUriAndWait(audioDataUri, spokenText, {
          onPlaybackStart: opts?.onPlaybackStart,
          preserveChoreographedMood: opts?.preserveChoreographedMood,
        });
        return audioDataUri;
      }

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        await new Promise<void>(async (resolve) => {
          try {
            window.speechSynthesis.cancel();
            window.speechSynthesis.resume();
          } catch {}

          let allVoices = window.speechSynthesis.getVoices();
          if (!allVoices || allVoices.length === 0) {
            await new Promise<void>((r) => {
              const onVoices = () => {
                window.speechSynthesis.removeEventListener('voiceschanged', onVoices);
                r();
              };
              window.speechSynthesis.addEventListener('voiceschanged', onVoices);
              setTimeout(r, 180);
            });
            allVoices = window.speechSynthesis.getVoices();
          }
          if (nonce !== speakNonceRef.current) {
            resolve();
            return;
          }

          const cleanText = cleanTextForLipSync(spokenText);
          const utterance = new SpeechSynthesisUtterance(cleanText);
          utterance.volume = Math.max(0.3, settings.volume ?? 1.0);

          const picked = pickBrowserSpeechVoice(allVoices, {
            gender: preset?.gender,
            voiceName: targetVoice,
            lang: settings.language || 'en-US',
            baseRate: settings.speechRate || 1.0,
          });
          if (picked.voice) utterance.voice = picked.voice;
          utterance.lang = picked.lang;
          utterance.pitch = picked.pitch;
          utterance.rate = picked.rate;

          let settled = false;
          let started = false;
          let startedAtMs = 0;
          let simulatedPlayback = false;
          let startWatchdog: number | null = null;
          let endWatchdog: number | null = null;
          const estDurSec = Math.max(1.5, Math.min(18, cleanText.length / (14.0 * (picked.rate || 1.0))));
          const estMs = Math.round(estDurSec * 1000);

          const finish = () => {
            if (settled) return;
            settled = true;
            if (startWatchdog) window.clearTimeout(startWatchdog);
            if (endWatchdog) window.clearTimeout(endWatchdog);
            sharedLipSyncController.stop();
            setIsSpeaking(false);
            setMayaMood("neutral");
            setActiveLiveSubtitle('');
            resolve();
          };

          const triggerStarted = (isSimulated = false) => {
            if (started || settled) return;
            started = true;
            startedAtMs = performance.now();
            simulatedPlayback = isSimulated;
            if (startWatchdog) {
              window.clearTimeout(startWatchdog);
              startWatchdog = null;
            }
            opts?.onPlaybackStart?.();
            setAudioAnalyser(null);
            sharedLipSyncController.startBrowserUtterance(cleanText, picked.rate);
            setIsSpeaking(true);
            if (!opts?.preserveChoreographedMood) {
              setMayaMood("talking");
            }
            if (compositedRecorderRef.current) {
              const recStart = compositedRecorderRef.current.getElapsedSec();
              const newCues = buildSubtitleCuesFromSpeech(cleanText, recStart, recStart + estDurSec);
              const nextDur = Math.max(clipProjectRef.current.durationSec, recStart + estDurSec + 0.3);
              const prev = clipProjectRef.current;
              updateClipProject({
                ...prev,
                durationSec: nextDur,
                trimStartSec: 0,
                trimEndSec: nextDur,
                subtitles: [...prev.subtitles, ...newCues],
                audioSegments: [
                  ...prev.audioSegments,
                  {
                    id: `aud_${Date.now().toString(36)}`,
                    label: prev.avatarName,
                    startSec: recStart,
                    endSec: Math.round((recStart + estDurSec) * 100) / 100,
                    text: cleanText,
                  },
                ],
              });
              setActiveLiveSubtitle(cleanText);
            }
            endWatchdog = window.setTimeout(() => finish(), isSimulated ? estMs : estMs + 1500);
          };

          utterance.onstart = () => {
            triggerStarted(false);
          };

          utterance.onboundary = (ev: SpeechSynthesisEvent) => {
            if (typeof ev.charIndex === 'number') {
              sharedLipSyncController.notifyBrowserBoundary(ev.charIndex);
            }
          };

          utterance.onend = () => {
            if (nonce !== speakNonceRef.current) {
              finish();
              return;
            }
            if (!started && !settled) {
              triggerStarted(true);
              return;
            }
            if (simulatedPlayback || performance.now() - startedAtMs < 120) {
              return;
            }
            finish();
          };
          utterance.onerror = () => {
            if (nonce !== speakNonceRef.current) {
              finish();
              return;
            }
            if (!started && !settled) {
              // Headless or muted browsers without OS voices fire onerror immediately; simulate timed lip-sync/recording cleanly
              triggerStarted(true);
              return;
            }
            if (simulatedPlayback || performance.now() - startedAtMs < 500) {
              return;
            }
            finish();
          };

          setTimeout(() => {
            if (nonce !== speakNonceRef.current) {
              finish();
              return;
            }
            try {
              window.speechSynthesis.resume();
              window.speechSynthesis.speak(utterance);
              startWatchdog = window.setTimeout(() => {
                if (!started && !settled) triggerStarted(true);
              }, 380);
            } catch {
              finish();
            }
          }, 25);
        });
        return null;
      }

      setIsSpeaking(false);
      setMayaMood("neutral");
      return null;
    } catch (error) {
      console.error("Error in speakSegmentWithVoice:", error);
      sharedLipSyncController.stop();
      setIsSpeaking(false);
      setMayaMood("neutral");
      return null;
    }
  }, [isClient, settings.volume, settings.speechRate, settings.language, playAudioUriAndWait, updateClipProject]);

  const speak = useCallback(async (
    text: string,
    opts?: {
      fastStart?: boolean;
      instantVoice?: boolean;
      voiceStylePromptOverride?: string;
      onPlaybackStart?: () => void;
      preserveChoreographedMood?: boolean;
    }
  ): Promise<string | null> => {
    if (!text || !isClient) return null;
    const nonce = ++speakNonceRef.current;

    if (settings.activeWorkflowMode === 'brainstorm') {
      const segments = parseCouncilSpeechSegments(text);
      if (segments.length >= 2) {
        let lastAudio: string | null = null;
        for (const seg of segments) {
          if (nonce !== speakNonceRef.current) break;
          setActiveCouncilSeat(seg.seatIdx);
          const seatPreset = getAvatarPresetById(councilAvatars[seg.seatIdx] || settings.mayaUrl);
          const seatVoice = resolveVoiceForAvatar(seatPreset, seatPreset?.defaultVoice);
          lastAudio = await speakSegmentWithVoice(seg.text, seatPreset, seatVoice, nonce, opts);
        }
        return lastAudio;
      }
      const activePreset = getAvatarPresetById(councilAvatars[activeCouncilSeat] || settings.mayaUrl);
      const seatVoice = resolveVoiceForAvatar(activePreset, activePreset?.defaultVoice || settings.voiceName);
      return speakSegmentWithVoice(text, activePreset, seatVoice, nonce, opts);
    }

    const preset = getAvatarPresetById(settings.mayaUrl);
    const targetVoice = resolveVoiceForAvatar(preset, settings.voiceName);
    return speakSegmentWithVoice(text, preset, targetVoice, nonce, opts);
  }, [
    isClient,
    settings.mayaUrl,
    settings.voiceName,
    settings.activeWorkflowMode,
    councilAvatars,
    activeCouncilSeat,
    speakSegmentWithVoice,
  ]);

  const handleDeepResearch = useCallback(async (topic: string) => {
    if (!topic.trim() || isResearching) return;
    setIsResearching(true);
    setMayaMood("thinking");
    toast({
      title: `Researching "${topic}"...`,
      description: "Querying repositories & computing Internal Research & Analytics Scores...",
    });

    try {
      const dossier = await performDeepResearch(topic);
      if (!dossier) {
        throw new Error("Could not synthesize research dossier.");
      }

      setLastResearchDossier(dossier);

      // 1. Download synthesized Markdown Dossier into Knowledge Base
      const markdownText = dossier.markdownDocument || "";
      const base64Doc = typeof window !== "undefined"
        ? `data:text/markdown;base64,${btoa(unescape(encodeURIComponent(markdownText)))}`
        : "";
      const docName = `Research_Dossier_${dossier.topic.replace(/\s+/g, "_")}_Score_${dossier.overallAnalyticsScore}.md`;

      setKnowledgeBase((prev) => [
        {
          id: `research-${Date.now()}`,
          name: docName,
          mimeType: "text/markdown",
          dataUri: base64Doc,
          size: markdownText.length,
        },
        ...prev.filter((f) => f.name !== docName),
      ]);

      // 2. Log high-importance wisdom & insights into AI Memory
      const newInsightsToLog = [
        ...(dossier.eloquentSynthesis?.deepWisdomAndPhilosophicalInsights || []).slice(0, 2),
        ...(dossier.eloquentSynthesis?.empiricalDataAndHistoricalMetrics || []).slice(0, 1),
      ].map((item: string, idx: number) => ({
        id: `ins-${Date.now()}-${idx}`,
        content: `[${dossier.topic} Research]: ${item}`,
        category: "spiritual",
        importance: "high",
      }));
      setInsights((prev) => [...newInsightsToLog, ...prev]);

      // 3. Deliver eloquent spoken response in chat & voice
      const spokenMessage =
        dossier.eloquentSynthesis?.spokenEloquencePrompt ||
        `I have completed a deep research synthesis on ${dossier.topic} with an analytics score of ${dossier.overallAnalyticsScore} out of 100, and downloaded the dossier into my Knowledge Base.`;

      const userReqMsg: Message = {
        role: "user",
        content: `Research "${dossier.topic}" and download the best info based on our internal research and analytics scores so you can speak eloquently on its knowledge, wisdom, insights, data, and quotes.`,
        timestamp: new Date().toISOString(),
      };
      const assistantMsg: Message = {
        role: "assistant",
        content: spokenMessage,
        timestamp: new Date().toISOString(),
      };

      setConversation((prev) => [...prev, userReqMsg, assistantMsg]);

      toast({
        title: `Research Complete: ${dossier.topic} (Score: ${dossier.overallAnalyticsScore}/100)`,
        description: `Downloaded "${docName}" to Knowledge Base & logged key insights.`,
      });

      const audioUri = await speak(spokenMessage);
      if (audioUri) {
        setConversation((prev) =>
          prev.map((m) => (m === assistantMsg ? { ...m, audioDataUri: audioUri } : m))
        );
      }
    } catch (e: any) {
      console.error("Deep research error:", e);
      toast({
        variant: "destructive",
        title: "Research Failed",
        description: e.message || "Could not complete deep research.",
      });
      setMayaMood("neutral");
    } finally {
      setIsResearching(false);
    }
  }, [isResearching, speak, toast]);
  
  const handleSendMessage = useCallback(async (
    messageText?: string,
    cameraImageUri?: string,
    workflowMode?: AgentWorkflowMode,
    responseStyle?: ResponseStyleMode
  ) => {
    const textToSend = messageText || message;
    if (!textToSend.trim() || isProcessing) return;

    // Natural language command detection: if user tells the LLM to research & download a topic
    const researchMatch =
      textToSend.match(
        /^(?:please\s+)?(?:can\s+you\s+|could\s+you\s+|i\s+need\s+you\s+to\s+|i\s+want\s+you\s+to\s+)?(?:research|deep\s+research|study\s+and\s+download|download\s+(?:the\s+best\s+)?(?:info|research)\s+on)\s+(?:the\s+(?:topic|subject)\s+(?:of\s+)?)?["']?([^.,"'\n]+?)["']?(?:\s+(?:and\s+download|based\s+on|for\s+me|then\s+speak|so\s+you\s+can).*)?$/i
      ) ||
      textToSend.match(
        /research\s+(?:a\s+topic\s*,?\s*(?:for\s+example|like|such\s+as)\s+|the\s+topic\s+of\s+)["']?([^.,"'\n]+?)["']?(?:\s+and\s+download|\s+based\s+on|$)/i
      );
    if (researchMatch && researchMatch[1] && textToSend.length < 300) {
      setMessage("");
      await handleDeepResearch(researchMatch[1].trim());
      return;
    }

    // Natural voice and chat commands for Wardrobe Outfits, Accessories, 3D Poses & Workflow Modes
    const naturalCmd = parseNaturalCommand(textToSend);
    if (naturalCmd && !cameraImageUri) {
      setMessage("");
      setIsProcessing(true);
      const executedResponse = naturalCmd.responseText;

      if (naturalCmd.type === 'gesture') {
        triggerGesture(naturalCmd.gesture);
        setMayaMood("happy");
      } else if (naturalCmd.type === 'outfit') {
        const { outfit } = naturalCmd;
        const nextCustom = mergeAvatarCustomization(settings.avatarCustomization, {
          outfitId: outfit.id,
          topGarment: outfit.topGarment || 'none',
          bottomGarment: outfit.bottomGarment || 'none',
          accessories: outfit.accessories,
          clothingColor: outfit.clothingColor || settings.clothingColor,
          secondaryColor: outfit.secondaryColor || settings.avatarCustomization?.secondaryColor,
          accentColor: outfit.accentColor || settings.avatarCustomization?.accentColor,
          ...(outfit.hairColor ? { hairColor: outfit.hairColor } : {}),
          ...(outfit.eyeColor ? { eyeColor: outfit.eyeColor } : {}),
        });
        await handleUpdateSettings({
          ...settings,
          accessories: outfit.accessories,
          clothingColor: outfit.clothingColor || settings.clothingColor,
          hairColor: outfit.hairColor || settings.hairColor,
          eyeColor: outfit.eyeColor || settings.eyeColor,
          avatarCustomization: nextCustom,
        });
        triggerGesture('adjust_glasses');
        setMayaMood("happy");
      } else if (naturalCmd.type === 'clear_accessories') {
        await handleUpdateSettings({
          ...settings,
          accessories: [],
          avatarCustomization: mergeAvatarCustomization(settings.avatarCustomization, { accessories: [] }),
        });
        triggerGesture('nod');
        setMayaMood("happy");
      } else if (naturalCmd.type === 'equip_accessory') {
        const currentAcc = settings.accessories || [];
        const nextAcc = currentAcc.includes(naturalCmd.accessory.id)
          ? currentAcc
          : [...currentAcc, naturalCmd.accessory.id];
        await handleUpdateSettings({
          ...settings,
          accessories: nextAcc,
          avatarCustomization: mergeAvatarCustomization(settings.avatarCustomization, { accessories: nextAcc }),
        });
        triggerGesture('nod');
        setMayaMood("happy");
      } else if (naturalCmd.type === 'unequip_accessory') {
        const currentAcc = settings.accessories || [];
        await handleUpdateSettings({
          ...settings,
          accessories: currentAcc.filter((id) => id !== naturalCmd.accessory.id),
        });
        triggerGesture('nod');
        setMayaMood("happy");
      } else if (naturalCmd.type === 'workflow_mode') {
        await handleUpdateSettings({
          ...settings,
          activeWorkflowMode: naturalCmd.mode,
        });
        triggerGesture('hands_on_hips');
        if (naturalCmd.mode === 'zen_grounding') {
          setMayaMood("empathetic");
        } else {
          setMayaMood("happy");
        }
      } else if (naturalCmd.type === 'response_style') {
        await handleUpdateSettings({
          ...settings,
          activeResponseStyle: naturalCmd.style,
        });
        triggerGesture('nod');
        setMayaMood("happy");
      }

      const userMessage: Message = {
        role: "user",
        content: textToSend,
        timestamp: new Date().toISOString(),
      };
      const assistantMessage: Message = {
        role: "assistant",
        content: executedResponse,
        timestamp: new Date().toISOString(),
      };
      const updatedConvo = [...conversation, userMessage, assistantMessage];
      setConversation(updatedConvo);

      const activeConvId = currentConversationId || `conv_${Date.now()}`;
      if (!currentConversationId) {
        setCurrentConversationId(activeConvId);
        setActiveConversationId(activeConvId);
      }
      const existingActive = getStoredConversation(activeConvId);
      const convRecord: StoredConversation = {
        id: activeConvId,
        title: (existingActive && existingActive.title && existingActive.title !== 'New Conversation' && existingActive.title !== 'Getting Started')
          ? existingActive.title
          : createAutoTitle(textToSend),
        createdAt: existingActive?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: updatedConvo,
        pinned: existingActive?.pinned || false,
      };
      saveStoredConversation(convRecord);
      refreshContentCatalogAndNotify(convRecord);

      if (user && currentConversationId && isConversationHistoryEnabled()) {
        await supabase.from('messages').insert([
          { conversation_id: currentConversationId, role: 'user', content: textToSend },
          { conversation_id: currentConversationId, role: 'assistant', content: executedResponse },
        ]);
      }

      const audioUri = await speak(executedResponse);
      if (audioUri) {
        setConversation((prev) =>
          prev.map((m) => (m === assistantMessage ? { ...m, audioDataUri: audioUri } : m))
        );
      }
      setIsProcessing(false);
      return;
    }
  
    setMessage("");
    setIsProcessing(true);
    const activeMode = (workflowMode || settings.activeWorkflowMode || 'standard') as AgentWorkflowMode;
    const activeStyle = (responseStyle || settings.activeResponseStyle || 'all') as ResponseStyleMode;
    if (activeMode === 'zen_grounding') {
      setMayaMood("empathetic");
    } else {
      setMayaMood("thinking");
    }
  
    const userMessage: Message = { 
      role: "user", 
      content: textToSend, 
      ...(cameraImageUri ? { imageDataUri: cameraImageUri } : {}),
      timestamp: new Date().toISOString(),
      workflowMode: activeMode,
      responseStyle: activeStyle,
    };
    const currentConversation = [...conversation, userMessage];
  
    // Optimistically update UI
    setConversation(currentConversation);

    // Compute live vocal telemetry
    try {
      const telemetry = analyzeSpeechTelemetry(textToSend, Math.max(2, textToSend.split(/\s+/).length * 0.45));
      setVocalTelemetry(telemetry);
    } catch {}

    // Save user message to persistent conversation store
    const convId = currentConversationId || `conv_${Date.now()}`;
    if (!currentConversationId) {
      setCurrentConversationId(convId);
      setActiveConversationId(convId);
    }
    const existing = getStoredConversation(convId);
    const convRecord: StoredConversation = {
      id: convId,
      title: (existing && existing.title && existing.title !== 'New Conversation' && existing.title !== 'Getting Started')
        ? existing.title
        : createAutoTitle(textToSend),
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: currentConversation,
      pinned: existing?.pinned || false,
    };
    saveStoredConversation(convRecord);

    if (user && currentConversationId && isConversationHistoryEnabled()) {
      await supabase.from('messages').insert({ conversation_id: currentConversationId, role: 'user', content: textToSend });
    }

    try {
        // Continuously analyze conversation for psychometric cues & answer capture
        const curPers = loadPersonalityEvaluation();
        const analyzedPers = analyzeConversationTurn(curPers, textToSend);
        const latestPers =
          analyzedPers.nextState !== curPers
            ? savePersonalityEvaluation(analyzedPers.nextState)
            : curPers;
        const persContextBlock = buildPersonalityContextForAvatar(latestPers);
        const augmentedSystemPrompt = [
          activeWorldCall?.person
            ? compileWorldPersonSystemPrompt(activeWorldCall.person, activeWorldCall.world)
            : '',
          settings.customSystemPrompt || '',
          `[LIVE USER PERSONALITY EVALUATION & CATEGORY PROGRESS]\n${persContextBlock}\nWhenever the user asks about their personality progress, traits, remaining categories, or wishes to continue in conversation, speak the exact X/48 counts, category completion statuses, confidence %, and next recommended burst naturally.`,
        ]
          .filter(Boolean)
          .join('\n\n');

        const kbPayload = knowledgeBase.map(({ name, mimeType, dataUri }) => ({ name, mimeType, dataUri }));
        const insightsPayload = insights.map((i) => i.content);
        const aiResponse = cameraImageUri || kbPayload.length > 0
          ? await getAiResponse(
              conversation,
              textToSend,
              settings.modelId,
              settings.customOllamaModel,
              settings.ollamaUrl,
              kbPayload,
              insightsPayload,
              cameraImageUri,
              user?.id,
              user?.email,
              settings.personaId,
              augmentedSystemPrompt,
              settings.language,
              settings.userTier || 'free',
              activeMode,
              activeStyle
            )
          : await streamAiResponse({
              history: conversation,
              message: textToSend,
              provider: (settings.modelId as 'gemini' | 'openai' | 'grok' | 'groq' | 'local') || 'gemini',
              personaId: settings.personaId,
              customSystemPrompt: augmentedSystemPrompt,
              language: settings.language,
              userTier: settings.userTier || 'free',
              workflowMode: activeMode,
              responseStyle: activeStyle,
              insights: insightsPayload,
              userId: user?.id,
              onDelta: (partial) => {
                setConversation([
                  ...currentConversation,
                  {
                    role: 'assistant',
                    content: partial,
                    timestamp: new Date().toISOString(),
                    workflowMode: activeMode,
                    responseStyle: activeStyle,
                  },
                ]);
              },
            });
        trackConversionEvent('ai_turn_completed', { mode: activeMode, language: settings.language });
        const assistantMessage: Message = {
          role: "assistant",
          content: aiResponse,
          timestamp: new Date().toISOString(),
          workflowMode: activeMode,
          responseStyle: activeStyle,
        };
    
        const fullConversation = [...currentConversation, assistantMessage];
        setConversation(fullConversation);
        convRecord.messages = fullConversation;
        convRecord.updatedAt = new Date().toISOString();
        saveStoredConversation(convRecord);
        refreshContentCatalogAndNotify(convRecord);

        if (user && currentConversationId && isConversationHistoryEnabled()) {
          await supabase.from('messages').insert({ conversation_id: currentConversationId, role: 'assistant', content: aiResponse });
        }
    
        const audioUri = await speak(aiResponse);
        if (audioUri) {
          setConversation((prev) => {
            const withAudio = prev.map((m) => (m === assistantMessage ? { ...m, audioDataUri: audioUri } : m));
            convRecord.messages = withAudio;
            saveStoredConversation(convRecord);
            return withAudio;
          });
        }
    } catch (error) {
        console.error("Error processing message:", error);
    } finally {
        setIsProcessing(false);
        if (activeMode === 'zen_grounding') {
          setMayaMood("empathetic");
        }
    }
  
  }, [message, isProcessing, conversation, speak, user, currentConversationId, knowledgeBase, insights, settings, handleDeepResearch]);

  useEffect(() => {
    if (finalTranscript) {
      handleSendMessage(finalTranscript);
      setFinalTranscript(''); // Reset after sending
    }
  }, [finalTranscript, handleSendMessage]);

  const stopAudioMeter = useCallback(() => {
    if (micAnimFrameRef.current) {
      cancelAnimationFrame(micAnimFrameRef.current);
      micAnimFrameRef.current = null;
    }
    if (micAudioContextRef.current && micAudioContextRef.current.state !== 'closed') {
      micAudioContextRef.current.close().catch(() => {});
      micAudioContextRef.current = null;
    }
    micAnalyserRef.current = null;
    setMicLevel(0);
  }, []);

  const handleExecuteStudioHabit = useCallback(
    async (habit: MayaHabit, trigger: 'manual' | 'scheduled' = 'manual') => {
      if (!habit || runningHabitRef.current) return;
      runningHabitRef.current = true;
      setRunningHabitId(habit.id);
      if (habit.expressionId) setMayaMood(habit.expressionId as MayaMood);
      if (habit.bodyPoseId) triggerGesture(habit.bodyPoseId as AvatarGesture);

      let replyText = '';
      let status: 'success' | 'error' = 'success';
      const extIds = Array.isArray(habit.connectedAppIds) ? habit.connectedAppIds : [];
      const extSnapshots: string[] = [];
      try {
        if (extIds.length > 0) {
          const latestConns = loadConnectedAppsState();
          for (const extId of extIds.slice(0, 5)) {
            try {
              const extRes = await executeConnectedAppAction({ appId: extId, state: latestConns });
              if (extRes?.summary) extSnapshots.push(`• ${extRes.summary}`);
            } catch {}
          }
        }
        const snapshotPrefix = extSnapshots.length > 0 ? `[CONNECTED APP SNAPSHOTS]\n${extSnapshots.join('\n')}\n\n` : '';
        const res = await getAiResponse(
          conversation.slice(-6),
          `[SCHEDULED HABIT: ${habit.title} | Tone: ${habit.tone}]\n${snapshotPrefix}${habit.prompt}`,
          settings.modelId,
          settings.customOllamaModel,
          settings.ollamaUrl,
          knowledgeBase.map(({ name, mimeType, dataUri }) => ({ name, mimeType, dataUri })),
          insights.map((i) => i.content),
          undefined,
          user?.id,
          user?.email,
          settings.personaId,
          settings.customSystemPrompt,
          settings.language,
          settings.userTier || 'free',
          settings.activeWorkflowMode || 'standard',
          settings.activeResponseStyle || 'all'
        );
        replyText = `${habit.icon} **${habit.title}**\n\n${res || 'Habit completed cleanly.'}`;
      } catch {
        status = 'error';
        replyText = `${habit.icon} **${habit.title}** hit a temporary issue. Will retry next scheduled cycle.`;
      } finally {
        const assistantMessage: Message = {
          role: 'assistant',
          content: replyText,
          timestamp: new Date().toISOString(),
        };
        setConversation((prev) => [...prev, assistantMessage]);

        if (habit.speakAloud) {
          speak(replyText.replace(/[*#`]/g, ''));
        }
        if (
          habit.notifyBrowser &&
          typeof window !== 'undefined' &&
          'Notification' in window &&
          window.Notification.permission === 'granted'
        ) {
          try {
            new window.Notification(`Maya Habit · ${habit.title}`, {
              body: replyText.replace(/[*#`]/g, '').slice(0, 140),
            });
          } catch {}
        }

        const nextState = recordHabitRun(loadHabitsState(), habit.id, {
          trigger,
          status,
          summary: replyText.replace(/[*#`]/g, '').slice(0, 420),
          appsContacted: habit.targetApps || [],
        });
        setHabitsState(nextState);
        logHabitRunToCloud({
          userId: user?.email || user?.id || 'local_default',
          habit,
          runEntry: nextState.runHistory?.[0],
        });
        toast({
          title: `Habit Executed: ${habit.title}`,
          description: status === 'success' ? 'Logged to Activity History.' : 'Completed with fallback warning.',
        });
        runningHabitRef.current = false;
        setRunningHabitId(null);
      }
    },
    [conversation, insights, knowledgeBase, settings, speak, toast, triggerGesture, user]
  );

  const handleExecuteStudioHabitRef = useRef(handleExecuteStudioHabit);
  handleExecuteStudioHabitRef.current = handleExecuteStudioHabit;

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (runningHabitRef.current) return;
      if (loadFlowState().privacy?.masterKillSwitch) return;
      const due = getDueHabits(loadHabitsState());
      if (due.length > 0) {
        handleExecuteStudioHabitRef.current(due[0], 'scheduled');
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  const stopSpeaking = useCallback(() => {
    speakNonceRef.current += 1;
    sharedLipSyncController.stop();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    setIsSpeaking(false);
    setMayaMood("neutral");
  }, []);

  const handleStartRoleplay = useCallback(async (scenario: RoleplayScenario) => {
    setActiveRoleplayScenario(scenario);
    setIsRoleplayOpen(false);
    setRoleplayScorecard(null);

    await handleUpdateSettings({
      ...settings,
      mayaUrl: scenario.opponentPersona.avatarId,
      voiceName: scenario.opponentPersona.voiceName,
    });

    const openingText = scenario.openingLine || `Hello, I'm ${scenario.opponentPersona.name}. What would you like to discuss?`;

    const openingAssistantMsg: Message = {
      role: "assistant",
      content: openingText,
      timestamp: new Date().toISOString(),
    };

    setConversation((prev) => [...prev, openingAssistantMsg]);

    const audioUri = await speak(openingText);
    if (audioUri) {
      setConversation((prev) =>
        prev.map((m) => (m === openingAssistantMsg ? { ...m, audioDataUri: audioUri } : m))
      );
    }
    triggerGesture('nod');
  }, [handleUpdateSettings, settings, speak, triggerGesture]);

  const handleEndRoleplay = useCallback(() => {
    if (!activeRoleplayScenario) return;
    const userMsgs = conversation.filter((m) => m.role === 'user').map((m) => m.content);
    const card = evaluateRoleplayPerformance(activeRoleplayScenario, userMsgs);
    setRoleplayScorecard(card);
    setIsRoleplayOpen(true);
    setActiveRoleplayScenario(null);
  }, [activeRoleplayScenario, conversation]);

  const handleTheatreSpeakLine = useCallback(async (text: string, voiceName: string, avatarUrl: string) => {
    const preset = getAvatarPresetById(avatarUrl || settings.mayaUrl);
    const resolvedVoice = resolveVoiceForAvatar(preset, voiceName || settings.voiceName);
    if (avatarUrl && avatarUrl !== settings.mayaUrl) {
      await handleUpdateSettings({
        ...settings,
        mayaUrl: avatarUrl,
        voiceName: resolvedVoice,
      });
    }

    try {
      const audioUri = await getSynthesizedSpeech(text, resolvedVoice, preset?.voiceStylePrompt);
      if (audioUri) {
        await playAudioUriAndWait(audioUri, text);
        return;
      }
    } catch (err) {
      console.warn("TTS synthesis error:", err);
    }

    await speak(text);
  }, [handleUpdateSettings, playAudioUriAndWait, settings, speak]);

  useEffect(() => {
    setIsClient(true);
    const hasSpeech = typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
    const hasMedia = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
    setSpeechRecognitionAvailable(hasSpeech || hasMedia);

    return () => {
      stopAudioMeter();
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch {}
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [stopAudioMeter]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [conversation]);
  
  const stopListeningAndProcess = useCallback(async () => {
    setIsListening(false);
    stopAudioMeter();

    // 1. Stop SpeechRecognition cleanly
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }

    // 2. Stop MediaRecorder and grab audio blob
    const mr = mediaRecorderRef.current;
    const stream = mediaStreamRef.current;

    let recordedBlob: Blob | null = null;
    if (mr && mr.state !== 'inactive') {
      try {
        recordedBlob = await new Promise<Blob | null>((resolve) => {
          mr.onstop = () => {
            const mime = mr.mimeType || 'audio/webm';
            const blob = audioChunksRef.current.length > 0 ? new Blob(audioChunksRef.current, { type: mime }) : null;
            resolve(blob);
          };
          mr.stop();
        });
      } catch {
        recordedBlob = audioChunksRef.current.length > 0 ? new Blob(audioChunksRef.current, { type: 'audio/webm' }) : null;
      }
    } else if (audioChunksRef.current.length > 0) {
      recordedBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
    }

    // 3. Stop microphone stream tracks
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;

    // 4. Use Web Speech live transcript if captured
    const capturedTranscript = (transcriptRef.current || message).trim();
    if (capturedTranscript) {
      transcriptRef.current = '';
      setMessage('');
      handleSendMessage(capturedTranscript);
      return;
    }

    // 5. Fallback to AI audio transcription if SpeechRecognition had no text
    if (recordedBlob && recordedBlob.size > 2000) {
      setIsTranscribing(true);
      try {
        const reader = new FileReader();
        const base64Audio = await new Promise<string>((resolve, reject) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(recordedBlob!);
        });

        const transcribed = await getTranscription(base64Audio);
        if (transcribed && transcribed.trim()) {
          setMessage('');
          handleSendMessage(transcribed.trim());
        } else {
          setVoiceError("No clear speech detected. Please speak closer to your microphone and try again.");
        }
      } catch (err: any) {
        console.error("Audio transcription fallback error:", err);
        setVoiceError("Could not transcribe voice audio. Please try again or type your message.");
      } finally {
        setIsTranscribing(false);
      }
    } else {
      setVoiceError("No speech detected. Please speak into your microphone and click to send.");
    }
  }, [handleSendMessage, message, stopAudioMeter]);

  const startListening = useCallback(async () => {
    if (isProcessing || isTranscribing) return;
    stopSpeaking();
    setVoiceError('');
    transcriptRef.current = '';
    audioChunksRef.current = [];

    let stream: MediaStream | null = null;
    try {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        mediaStreamRef.current = stream;

        // Audio level metering
        try {
          const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioCtx) {
            const ctx = new AudioCtx();
            const source = ctx.createMediaStreamSource(stream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            source.connect(analyser);
            micAudioContextRef.current = ctx;
            micAnalyserRef.current = analyser;

            const dataArray = new Uint8Array(analyser.frequencyBinCount);
            const checkMeter = () => {
              if (!micAnalyserRef.current) return;
              micAnalyserRef.current.getByteFrequencyData(dataArray);
              let sum = 0;
              for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
              const avg = sum / dataArray.length;
              setMicLevel(Math.min(avg / 85, 1));
              micAnimFrameRef.current = requestAnimationFrame(checkMeter);
            };
            micAnimFrameRef.current = requestAnimationFrame(checkMeter);
          }
        } catch {
          // Metering optional
        }

        // Setup MediaRecorder
        if (typeof MediaRecorder !== 'undefined') {
          const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
            ? 'audio/webm;codecs=opus'
            : MediaRecorder.isTypeSupported('audio/webm')
            ? 'audio/webm'
            : MediaRecorder.isTypeSupported('audio/mp4')
            ? 'audio/mp4'
            : '';
          const mr = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
          mediaRecorderRef.current = mr;
          mr.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) {
              audioChunksRef.current.push(e.data);
            }
          };
          mr.start(250);
        }
      }
    } catch (err: any) {
      console.error("Microphone access error:", err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setVoiceError("Microphone access denied. Please click the lock or settings icon in your browser URL bar and allow microphone permissions.");
      } else {
        setVoiceError(`Could not access microphone: ${err.message || 'Please check audio device.'}`);
      }
      setIsListening(false);
      return;
    }

    setIsListening(true);

    // Initialize Web Speech Recognition if available
    const SpeechRec = typeof window !== 'undefined' ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) : null;
    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        recognitionRef.current = rec;
        rec.lang = settings.language || 'en-US';
        rec.continuous = true;
        rec.interimResults = true;

        rec.onresult = (event: any) => {
          let interim = '';
          let final = '';
          for (let i = 0; i < event.results.length; i++) {
            if (event.results[i].isFinal) {
              final += event.results[i][0].transcript + ' ';
            } else {
              interim += event.results[i][0].transcript;
            }
          }
          const full = (final + interim).trim();
          if (full) {
            transcriptRef.current = full;
            setMessage(full);
          }
        };

        rec.onerror = (event: any) => {
          console.warn("SpeechRecognition event notice:", event.error);
          if (event.error === 'not-allowed') {
            setVoiceError("Microphone access denied for speech recognition.");
          }
        };

        rec.onend = () => {
          // If ended unexpectedly, MediaRecorder will capture remaining audio
        };

        rec.start();
      } catch (recErr) {
        console.warn("SpeechRecognition fallback to MediaRecorder:", recErr);
      }
    }
  }, [isProcessing, isTranscribing, settings.language, stopSpeaking]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListeningAndProcess();
    } else {
      startListening();
    }
  }, [isListening, stopListeningAndProcess, startListening]);

  const clearConversation = async () => {
    stopSpeaking();
    setConversation([]);
    if (currentConversationId) {
      const conv = getStoredConversation(currentConversationId);
      if (conv) {
        conv.messages = [];
        conv.updatedAt = new Date().toISOString();
        saveStoredConversation(conv);
      }
    }
    if (user && user.id !== 'local-demo-user') {
      const { data: newConv } = await supabase.from('conversations').insert({ user_id: user.id }).select().single();
      if (newConv) setCurrentConversationId(newConv.id);
    }
  };

  const handleSelectConversation = useCallback((convId: string) => {
    stopSpeaking();
    const conv = getStoredConversation(convId);
    if (conv) {
      setCurrentConversationId(conv.id);
      setActiveConversationId(conv.id);
      setConversation(conv.messages || []);
      setActiveTab('chat');
    }
  }, [stopSpeaking]);

  const handleNewConversation = useCallback(() => {
    stopSpeaking();
    const newConv = createNewConversation();
    setCurrentConversationId(newConv.id);
    setActiveConversationId(newConv.id);
    setConversation([]);
    setActiveTab('chat');
  }, [stopSpeaking]);

  const handleDeleteConversation = useCallback((convId: string) => {
    deleteStoredConversation(convId);
    if (currentConversationId === convId) {
      const remaining = getStoredConversations();
      if (remaining.length > 0) {
        setCurrentConversationId(remaining[0].id);
        setActiveConversationId(remaining[0].id);
        setConversation(remaining[0].messages || []);
      } else {
        const fresh = createNewConversation();
        setCurrentConversationId(fresh.id);
        setActiveConversationId(fresh.id);
        setConversation([]);
      }
    }
  }, [currentConversationId]);

  const handleRenameConversation = useCallback((convId: string, title: string) => {
    updateConversationTitle(convId, title);
  }, []);

  useEffect(() => {
    if (!isRecording) return undefined;
    const id = window.setInterval(() => {
      if (compositedRecorderRef.current) {
        setRecordingElapsedSec(compositedRecorderRef.current.getElapsedSec());
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [isRecording]);

  const handleStampClipEmoji = useCallback(
    (item: { emoji: string; label: string; expressionId?: string }) => {
      if (!compositedRecorderRef.current) return;
      const tSec = compositedRecorderRef.current.getElapsedSec();
      const prev = clipProjectRef.current;
      const expanded = {
        ...prev,
        durationSec: Math.max(prev.durationSec, tSec + 1.8),
      };
      const updated = insertEmojiOnTimeline(expanded, {
        emoji: item.emoji,
        label: item.label,
        expressionId: item.expressionId,
        startSec: tSec,
        durationSec: 1.6,
        source: 'live-click',
      });
      updateClipProject(updated);
      const newest = updated.emojis[updated.emojis.length - 1];
      if (newest) {
        const pop = { id: newest.id, emoji: newest.emoji, xPct: newest.xPct, yPct: newest.yPct };
        setLiveFloatingEmojis((list) => [...list, pop]);
        window.setTimeout(() => {
          setLiveFloatingEmojis((list) => list.filter((p) => p.id !== pop.id));
        }, 1600);
      }
    },
    [updateClipProject]
  );

  const handleToggleRecordClip = async (opts?: {
    action?: 'toggle' | 'start' | 'stop';
    preserveChoreography?: boolean;
    origin?: 'live-stage' | 'clip-studio';
  }) => {
    const hasActiveRecorder = Boolean(compositedRecorderRef.current);
    const shouldStop =
      opts?.action === 'stop'
        ? true
        : opts?.action === 'start'
        ? false
        : hasActiveRecorder;

    if (!shouldStop && !canUseClipStudio) {
      toast({
        variant: 'destructive',
        title: 'Maya Premium & Enterprise Only',
        description: 'Clip Studio creation and export require a Premium, Enterprise, or sentAIent Admin account.',
      });
      setShowClipStudioModal(true);
      return;
    }

    if (shouldStop) {
      if (!compositedRecorderRef.current) {
        setIsRecording(false);
        setRecordingElapsedSec(0);
        return;
      }
      const { blob, durationSec } = await compositedRecorderRef.current.stop();
      compositedRecorderRef.current = null;
      setIsRecording(false);
      setRecordingElapsedSec(0);
      setActiveLiveSubtitle('');
      if (clipRawVideoUrl) {
        URL.revokeObjectURL(clipRawVideoUrl);
      }
      const url = URL.createObjectURL(blob);
      setClipRawVideoBlob(blob);
      setClipRawVideoUrl(url);
      let finalProj = createClipProject({
        ...clipProjectRef.current,
        durationSec: Math.max(durationSec, clipProjectRef.current.durationSec),
        trimEndSec: Math.max(durationSec, clipProjectRef.current.durationSec),
      });
      if (finalProj.subtitles.length === 0 && finalProj.script) {
        finalProj = syncSubtitlesFromScript(finalProj, finalProj.script);
      }
      updateClipProject(finalProj);
      saveClipToInbox(finalProj);
      if (recordingOriginRef.current === 'clip-studio') {
        setCapturedClipBanner(false);
        setShowClipStudioModal(true);
        toast({
          title: 'Studio Recording Ready!',
          description: 'Edit your timeline tracks, trim, split subtitles, or export to social.',
        });
      } else {
        setCapturedClipBanner(true);
        toast({
          title: 'Live Clip Saved!',
          description: 'Use the stage bar to Edit in Clip Studio, download, or post to Icebreaker.',
        });
      }
    } else {
      if (compositedRecorderRef.current) return;
      const canvas = document.querySelector('canvas');
      if (!canvas) {
        toast({
          variant: 'destructive',
          title: 'Canvas Not Ready',
          description: 'Wait for the 3D Avatar viewport to finish loading before recording.',
        });
        return;
      }
      const origin = opts?.origin || 'live-stage';
      recordingOriginRef.current = origin;
      setCapturedClipBanner(false);
      if (origin === 'clip-studio') {
        setShowClipStudioModal(false);
      }
      const preset = getAvatarPresetById(settings.mayaUrl);
      const { id: _prevId, createdAt: _prevCreated, ...restPrev } = clipProjectRef.current;
      const freshProj = opts?.preserveChoreography
        ? createClipProject({
            ...restPrev,
            title: restPrev.title || `${preset?.name?.split('—')[0]?.trim() || 'Maya'} Clip`,
            senderName: restPrev.senderName || (user?.email ? user.email.split('@')[0] : 'Maya User'),
            avatarUrl: settings.mayaUrl,
            avatarName: preset?.name?.split('—')[0]?.trim() || 'Maya',
            voiceName: resolveVoiceForAvatar(preset, settings.voiceName),
            subtitles: [],
            audioSegments: [],
          })
        : createClipProject({
            title: `${preset?.name?.split('—')[0]?.trim() || 'Maya'} Clip`,
            senderName: user?.email ? user.email.split('@')[0] : 'Maya User',
            avatarUrl: settings.mayaUrl,
            avatarName: preset?.name?.split('—')[0]?.trim() || 'Maya',
            voiceName: resolveVoiceForAvatar(preset, settings.voiceName),
            durationSec: 6,
          });
      updateClipProject(freshProj);
      try {
        const recorder = new CompositedClipRecorder(
          canvas,
          () => clipProjectRef.current,
          audioRef.current || undefined,
          { burnOverlaysDuringCapture: origin !== 'clip-studio' }
        );
        recorder.start();
        compositedRecorderRef.current = recorder;
        setIsRecording(true);
        setRecordingElapsedSec(0);
        toast({
          title: 'Recording Avatar + Choreography + Subtitles...',
          description: 'Performing preset facial expressions, body movements, and live emoji stamps.',
        });
      } catch (err) {
        compositedRecorderRef.current = null;
        setIsRecording(false);
        if (origin === 'clip-studio') {
          setShowClipStudioModal(true);
        }
        toast({
          variant: 'destructive',
          title: 'Recorder Start Failed',
          description: err instanceof Error ? err.message : 'Unable to start video capture on this browser.',
        });
      }
    }
  };

  const handleSpeakScriptAndRecord = async (
    scriptText: string,
    scheduledActions?: ClipActionCue[],
    opts?: { instantVoice?: boolean }
  ) => {
    if (!canUseClipStudio) {
      toast({
        variant: 'destructive',
        title: 'Maya Premium & Enterprise Only',
        description: 'Clip Studio creation and export require a Premium, Enterprise, or sentAIent Admin account.',
      });
      setShowClipStudioModal(true);
      return;
    }
    const cleanScript = stripScriptActionTags(String(scriptText || '').trim());
    if (!cleanScript) return;
    const actionsList = Array.isArray(scheduledActions)
      ? scheduledActions
      : clipProjectRef.current.actions || [];
    updateClipProject(
      createClipProject({
        ...clipProjectRef.current,
        script: scriptText,
        actions: actionsList,
      })
    );
    setShowClipStudioModal(false);

    let actionTimer: number | null = null;
    let didStartRecording = false;
    const startRecordingAndChoreography = async () => {
      if (didStartRecording) return;
      didStartRecording = true;
      if (!compositedRecorderRef.current) {
        await handleToggleRecordClip({ action: 'start', preserveChoreography: true, origin: 'clip-studio' });
      }
      let lastCueKey = '';
      actionTimer = window.setInterval(() => {
        if (!compositedRecorderRef.current) return;
        const elapsed = compositedRecorderRef.current.getElapsedSec();
        const activeCue = getActiveActionAtTime(clipProjectRef.current.actions || actionsList, elapsed);
        const cueKey = activeCue ? `${activeCue.id}:${activeCue.expression}:${activeCue.movement}` : 'idle';
        if (cueKey !== lastCueKey) {
          lastCueKey = cueKey;
          setMayaMood((activeCue?.expression || 'neutral') as MayaMood);
          setActiveGesture((activeCue?.movement || 'idle') as AvatarGesture);
        }
      }, 60);
    };

    try {
      if (opts?.instantVoice) {
        await startRecordingAndChoreography();
      }
      await speak(cleanScript, {
        fastStart: true,
        instantVoice: Boolean(opts?.instantVoice),
        voiceStylePromptOverride: CONVERSATIONAL_VOICE_STYLE_PROMPT,
        preserveChoreographedMood: actionsList.length > 0,
        onPlaybackStart: () => {
          void startRecordingAndChoreography();
        },
      });
      if (compositedRecorderRef.current) {
        await new Promise((r) => setTimeout(r, 250));
        await handleToggleRecordClip({ action: 'stop', preserveChoreography: true, origin: 'clip-studio' });
      } else {
        setShowClipStudioModal(true);
      }
    } finally {
      if (actionTimer) window.clearInterval(actionTimer);
      setMayaMood('neutral');
      setActiveGesture('idle');
    }
  };

  const handleExportVideoAndAudio = async (selectedMessages: Message[], selectedIndices: number[]) => {
    const canvas = document.querySelector('canvas');
    if (!canvas) {
      toast({
        variant: "destructive",
        title: "3D Viewport Required",
        description: "Could not locate the 3D Avatar WebGL canvas for video capture.",
      });
      return;
    }

    const assistantTurns = selectedMessages.filter((m) => m.role === "assistant");
    if (assistantTurns.length === 0) return;

    setIsExportingVideo(true);
    stopSpeaking();

    try {
      // 1. Ensure all selected assistant turns have synthesized voice audio
      const exportPreset = getAvatarPresetById(settings.mayaUrl);
      const exportVoice = resolveVoiceForAvatar(exportPreset, settings.voiceName);
      for (let i = 0; i < assistantTurns.length; i++) {
        const turn = assistantTurns[i];
        if (!turn.audioDataUri) {
          setExportProgressText(`Synthesizing voice audio for turn ${i + 1} of ${assistantTurns.length}...`);
          const uri = await getSynthesizedSpeech(turn.content, exportVoice, exportPreset?.voiceStylePrompt);
          if (uri) {
            turn.audioDataUri = uri;
          }
        }
      }

      // 2. Start synchronized WebGL Canvas + WebAudio MediaRecorder
      const recorder = new VideoRecorder(canvas, audioRef.current || undefined);
      recorder.startRecording();

      // 3. Play each selected turn sequentially so the 3D Avatar lip-syncs and animates into the recording
      for (let i = 0; i < assistantTurns.length; i++) {
        const turn = assistantTurns[i];
        setExportProgressText(`Recording 3D Avatar & Voice (${i + 1} of ${assistantTurns.length})...`);
        if (turn.audioDataUri) {
          await playAudioUriAndWait(turn.audioDataUri, turn.content);
          await new Promise((r) => setTimeout(r, 300));
        }
      }

      const videoBlob = await recorder.stopRecording();
      const isWhole = selectedIndices.length === conversation.length;
      const filename = `maya_convo_${isWhole ? 'full' : `turns_${selectedIndices[0] + 1}_to_${selectedIndices[selectedIndices.length - 1] + 1}`}_${new Date().toISOString().slice(0, 10)}.webm`;
      triggerBlobDownload(videoBlob, filename);

      toast({
        title: "Conversation Video & Audio Exported!",
        description: `Downloaded ${filename}`,
      });
      setShowExportModal(false);
    } catch (err: any) {
      console.error("Error exporting conversation video/audio:", err);
      toast({
        variant: "destructive",
        title: "Export Failed",
        description: err.message || "Could not render conversation video.",
      });
    } finally {
      setIsExportingVideo(false);
      setExportProgressText("");
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const savedMin = window.localStorage.getItem('sentaient_maya_app_minimized_v1');
      if (savedMin === '1') setIsMinimizedToLotus(true);
      const savedEdge = window.localStorage.getItem('sentaient_maya_app_minimized_edge_v1');
      if (savedEdge === 'left' || savedEdge === 'right') setMinimizedLotusEdge(savedEdge);
    } catch {}
  }, []);

  const handleSetAppMinimized = useCallback((nextMin: boolean) => {
    setIsMinimizedToLotus(nextMin);
    try {
      window.localStorage.setItem('sentaient_maya_app_minimized_v1', nextMin ? '1' : '0');
    } catch {}
  }, []);

  const handleFlipMinimizedEdge = useCallback(() => {
    setMinimizedLotusEdge((prev) => {
      const next = prev === 'right' ? 'left' : 'right';
      try {
        window.localStorage.setItem('sentaient_maya_app_minimized_edge_v1', next);
      } catch {}
      return next;
    });
  }, []);

  if (!isClient) {
    return null;
  }

  return (
    <div className="h-screen w-full flex flex-col overflow-hidden relative">
      <audio ref={audioRef} className="hidden" crossOrigin="anonymous" />
      {isMinimizedToLotus && (
        <div
          data-testid="maya-app-minimized-lotus-overlay"
          className="fixed inset-0 z-[80] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="text-center space-y-2 max-w-xs">
            <p className="text-xs font-mono uppercase tracking-wider text-purple-300">
              Maya Minimized to Side Lotus
            </p>
            <p className="text-[11px] text-slate-400">
              Click the glowing Maya Lotus tab on the {minimizedLotusEdge} edge to resume your workspace.
            </p>
          </div>
          <div
            data-testid="maya-app-minimized-lotus-tab"
            data-dock-edge={minimizedLotusEdge}
            className={`fixed bottom-8 z-[85] flex items-center bg-transparent border-0 shadow-none ${
              minimizedLotusEdge === 'right' ? 'right-2' : 'left-2'
            }`}
          >
            <div
              className={`group relative w-[50px] h-[50px] rounded-full transition-transform duration-200 ${
                minimizedLotusEdge === 'right' ? 'hover:-translate-x-0.5' : 'hover:translate-x-0.5'
              }`}
              style={{
                background: 'radial-gradient(circle at 50% 42%, #1e1b4b, #0b132b)',
                boxShadow: '0 0 20px rgba(34, 211, 238, 0.36), 0 6px 20px rgba(2, 6, 23, 0.6)',
              }}
            >
              <svg
                viewBox="0 0 48 48"
                className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
                aria-hidden="true"
              >
                <path
                  d={
                    minimizedLotusEdge === 'right'
                      ? 'M 4.1 15.9 A 21.5 21.5 0 1 1 4.1 32.1'
                      : 'M 43.9 32.1 A 21.5 21.5 0 1 1 43.9 15.9'
                  }
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="1.75"
                  strokeOpacity="0.9"
                  strokeLinecap="round"
                  style={{ filter: 'drop-shadow(0 0 4px rgba(34,211,238,0.6))' }}
                />
              </svg>
              <button
                type="button"
                onClick={() => handleSetAppMinimized(false)}
                aria-label="Restore Maya Studio from side lotus"
                title="Restore Maya Studio"
                className="absolute inset-0 rounded-full flex items-center justify-center cursor-pointer"
              >
                <img
                  src="/maya/maya_logo_final.png"
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (!img.dataset.fallbackTried) {
                      img.dataset.fallbackTried = '1';
                      img.src = '/maya_logo_final.png';
                    }
                  }}
                  alt="Maya Lotus"
                  className="w-7 h-7 object-contain transition-transform duration-200 group-hover:scale-110"
                  style={{
                    transform: minimizedLotusEdge === 'right' ? 'translateX(1px)' : 'translateX(-1px)',
                    filter: 'drop-shadow(0 0 6px rgba(216,180,254,0.45))',
                  }}
                />
              </button>
              <button
                type="button"
                data-testid="maya-app-flip-edge-btn"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleFlipMinimizedEdge();
                }}
                title={`Move Lotus to ${minimizedLotusEdge === 'right' ? 'left' : 'right'} side`}
                aria-label={`Move Lotus to ${minimizedLotusEdge === 'right' ? 'left' : 'right'} side`}
                className={`absolute top-1/2 -translate-y-1/2 z-20 w-[18px] h-8 bg-transparent border-0 p-0 flex items-center justify-center cursor-pointer transition-transform duration-200 ${
                  minimizedLotusEdge === 'right' ? '-left-[1px] hover:-translate-x-0.5' : '-right-[1px] hover:translate-x-0.5'
                }`}
              >
                <svg
                  viewBox="0 0 12 18"
                  className="w-3 h-[18px] overflow-visible"
                  aria-hidden="true"
                >
                  <path
                    d={minimizedLotusEdge === 'right' ? 'M 8.4 3.4 L 2.8 9 L 8.4 14.6' : 'M 3.6 3.4 L 9.2 9 L 3.6 14.6'}
                    fill="none"
                    stroke="#f5d0fe"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ filter: 'drop-shadow(0 0 5px #d8b4fe) drop-shadow(0 0 11px #22d3ee)' }}
                  />
                </svg>
              </button>
              <span
                className={`absolute bottom-0.5 flex h-2 w-2 pointer-events-none ${
                  minimizedLotusEdge === 'right' ? 'right-0.5' : 'left-0.5'
                }`}
              >
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D8B4FE] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#D8B4FE] border border-[#0b132b] shadow-[0_0_6px_#D8B4FE]" />
              </span>
            </div>
          </div>
        </div>
      )}
      <MayaHeader
        isSpeaking={isSpeaking}
        openSettings={() => setShowSettingsPanel(true)}
        openWorlds={() => setShowWorldsModal(true)}
        worldsPeopleCount={worldsPeopleCount}
        activeWorldCallName={activeWorldCall?.person?.name || null}
        openSportsNetwork={() => setShowSportsNetworkModal(true)}
        sportsAlertsCount={sportsAlertsCount}
        openFlow={() => setShowFlowModal(true)}
        pendingApprovalsCount={pendingApprovalsCount}
        flowPaused={flowPaused}
        openConnections={() => setShowConnectionsModal(true)}
        connectedAppsCount={connectedAppsCount}
        openHabits={() => setShowHabitsModal(true)}
        activeHabitsCount={activeHabitsCount}
        openContentStudio={() => handleOpenContentStudio(currentConversationId || undefined, promisingContentCount > 0 ? 'notifications' : 'catalog')}
        promisingContentCount={promisingContentCount}
        onMinimizeToLotus={() => handleSetAppMinimized(true)}
        onOpenWebConcierge={() => setIsConciergeOpen(true)}
      />

      {activeWorldCall?.person && (
        <div
          data-testid="maya-studio-active-world-call-bar"
          className="relative z-20 px-4 py-2 border-b border-emerald-400/40 bg-emerald-950/75 backdrop-blur-md space-y-2 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <span className="font-extrabold text-emerald-200 truncate">
                On Call: {activeWorldCall.person.name} · {activeWorldCall.person.roleTitle}
              </span>
              <span className="hidden sm:inline text-emerald-100/70 text-[11px] truncate">
                ({activeWorldCall.world.name})
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                data-testid="maya-studio-live-tune-btn"
                onClick={() => setShowLiveTuneBar((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                  showLiveTuneBar
                    ? "bg-violet-500 text-white border-violet-300"
                    : "bg-violet-500/25 hover:bg-violet-500/35 border-violet-400/45 text-violet-100"
                }`}
              >
                ✨ Tune Personality
              </button>
              <button
                type="button"
                onClick={() => {
                  const payload = buildAutopilotCastPayloadFromWorldPerson(
                    activeWorldCall.person,
                    activeWorldCall.world
                  );
                  stageWorldCastForAutopilot(payload);
                  if (typeof window !== 'undefined') {
                    window.open(
                      `/autopilot/studio?from=maya_world&worldId=${encodeURIComponent(payload.worldId || '')}&personId=${encodeURIComponent(payload.personId || '')}`,
                      '_blank',
                      'noopener,noreferrer'
                    );
                  }
                }}
                className="px-2.5 py-1 rounded-lg bg-cyan-500/25 hover:bg-cyan-500/35 border border-cyan-400/45 text-cyan-100 text-[11px] font-bold cursor-pointer"
              >
                Cast in Autopilot
              </button>
              <button
                type="button"
                onClick={() => setShowWorldsModal(true)}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold cursor-pointer"
              >
                Switch Person
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveWorldCall(null);
                  setShowLiveTuneBar(false);
                  setLiveTuneDiff(null);
                }}
                className="px-2.5 py-1 rounded-lg bg-rose-500/25 hover:bg-rose-500/35 border border-rose-400/40 text-rose-200 text-[11px] font-bold cursor-pointer"
              >
                End Call
              </button>
            </div>
          </div>
          {showLiveTuneBar && (
            <div className="pt-2 border-t border-emerald-400/25 flex flex-col gap-1.5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const txt = liveTuneInput.trim();
                  if (!txt || liveTuneBusy) return;
                  setLiveTuneBusy(true);
                  try {
                    const res = (await architectPersonalityWithAI({
                      mode: "refine",
                      description: txt,
                      existingPerson: activeWorldCall.person,
                    })) as PersonalitySynthesisResult;
                    if (res?.person) {
                      setWorldsState(
                        saveMayaWorldsState(
                          updatePersonInWorld(worldsState, activeWorldCall.world.id, activeWorldCall.person.id, res.person)
                        )
                      );
                      setActiveWorldCall({ ...activeWorldCall, person: res.person });
                      setLiveTuneDiff(res.diffSummary);
                      setLiveTuneInput("");
                    }
                  } finally {
                    setLiveTuneBusy(false);
                  }
                }}
                className="flex gap-2"
              >
                <input
                  value={liveTuneInput}
                  onChange={(e) => setLiveTuneInput(e.target.value)}
                  placeholder="Describe a live personality tweak (e.g. warmer, funnier, simpler analogies)..."
                  className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950/90 border border-violet-400/40 text-xs text-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={liveTuneBusy || !liveTuneInput.trim()}
                  className="px-3 py-1.5 rounded-lg bg-violet-500 hover:bg-violet-400 disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer"
                >
                  {liveTuneBusy ? "…" : "Apply Live"}
                </button>
              </form>
              <div className="flex flex-wrap items-center gap-1.5">
                {QUICK_PERSONALITY_TWEAK_CHIPS.slice(0, 6).map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    disabled={liveTuneBusy}
                    onClick={async () => {
                      setLiveTuneBusy(true);
                      try {
                        const res = (await architectPersonalityWithAI({
                          mode: "refine",
                          description: chip.prompt,
                          existingPerson: activeWorldCall.person,
                        })) as PersonalitySynthesisResult;
                        if (res?.person) {
                          setWorldsState(
                            saveMayaWorldsState(
                              updatePersonInWorld(worldsState, activeWorldCall.world.id, activeWorldCall.person.id, res.person)
                            )
                          );
                          setActiveWorldCall({ ...activeWorldCall, person: res.person });
                          setLiveTuneDiff(res.diffSummary);
                        }
                      } finally {
                        setLiveTuneBusy(false);
                      }
                    }}
                    className="px-2 py-0.5 rounded-full bg-white/10 hover:bg-violet-500/30 text-[10px] text-violet-100 cursor-pointer"
                  >
                    + {chip.label}
                  </button>
                ))}
                {liveTuneDiff && (
                  <span className="text-[10px] text-emerald-200 font-semibold ml-auto">
                    ✓ {liveTuneDiff.slice(0, 3).join(" • ")}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      
      <main className="flex-1 min-h-0 h-full flex flex-col md:flex-row overflow-hidden">
        <MayaDisplay 
          mayaUrl={settings.mayaUrl} 
          mayaMood={mayaMood}
          onMoodChange={setMayaMood}
          isSpeaking={isSpeaking}
          onStopSpeaking={stopSpeaking}
          userTier={settings.userTier || 'free'}
          canUsePhotorealistic={canUsePhotorealistic}
          isStudioAdmin={isStudioAdmin}
          isLocalhostOrigin={isLocalhostOrigin}
          onEnableLocalAdmin={enableLocalAdminQa}
          onSwitchUserTier={(tier) => handleUpdateSettings({ ...settings, userTier: tier })}
          showWatermarkForTiers={settings.showWatermarkForTiers || ['free']}
          audioAnalyser={audioAnalyser}
          lipSyncEnabled={settings.lipSyncEnabled !== false}
          lipSyncIntensity={settings.lipSyncIntensity || 'balanced'}
          isCouncilMode={settings.activeWorkflowMode === 'brainstorm'}
          councilAvatars={councilAvatars}
          activeCouncilSeat={activeCouncilSeat}
          onSelectCouncilSeat={(idx) => setActiveCouncilSeat(idx)}
          onChangeCouncilAvatar={(seatIdx, nextAvatarId) => {
            const nextList = councilAvatars.map((id, i) => (i === seatIdx ? nextAvatarId : id));
            setCouncilAvatars(saveCouncilAvatars(nextList));
          }}
          onRandomizeCouncil={() => {
            setCouncilAvatars(saveCouncilAvatars(randomizeCouncilAvatars()));
          }}
          onResetCouncil={() => {
            setCouncilAvatars(saveCouncilAvatars(COUNCIL_SEATS.map((s) => s.defaultAvatarId)));
          }}
          isRecordingClip={isRecording}
          canUseClipStudio={canUseClipStudio}
          onToggleRecordClip={() => handleToggleRecordClip({ origin: 'live-stage' })}
          hasCapturedClip={!isRecording && capturedClipBanner && Boolean(clipRawVideoBlob)}
          onDownloadCapturedClip={() => {
            if (!canUseClipStudio) {
              setShowClipStudioModal(true);
              return;
            }
            if (clipRawVideoBlob) {
              triggerBlobDownload(clipRawVideoBlob, `${clipProject.id || 'maya_live_clip'}.webm`);
              toast({ title: 'Clip Downloaded', description: 'Saved live .webm video to your device.' });
            }
          }}
          onExportCapturedIcebreaker={async () => {
            if (!canUseClipStudio) {
              setShowClipStudioModal(true);
              return;
            }
            await exportClipToSocialPlatform({
              platformId: 'icebreaker',
              project: clipProject,
              videoBlob: clipRawVideoBlob,
            });
            toast({ title: 'Sent to Icebreaker', description: 'Clip opened in Icebreaker post composer.' });
          }}
          onDismissCapturedClip={() => setCapturedClipBanner(false)}
          onOpenClipStudio={() => {
            setCapturedClipBanner(false);
            if (!canUseClipStudio) {
              setShowClipStudioModal(true);
              return;
            }
            if (!isRecording && clipProject.subtitles.length === 0) {
              const preset = getAvatarPresetById(settings.mayaUrl);
              const lastAi = [...conversation].reverse().find((m) => m.role === 'assistant')?.content || '';
              const cues = lastAi ? buildSubtitleCuesFromSpeech(lastAi, 0, Math.max(4, lastAi.length / 14.5)) : [];
              updateClipProject(
                createClipProject({
                  ...clipProject,
                  avatarUrl: settings.mayaUrl,
                  avatarName: preset?.name?.split('—')[0]?.trim() || 'Maya',
                  voiceName: resolveVoiceForAvatar(preset, settings.voiceName),
                  senderName: user?.email ? user.email.split('@')[0] : clipProject.senderName,
                  subtitles: cues,
                  durationSec: cues.length ? Math.max(4, cues[cues.length - 1].endSec + 0.5) : 6,
                })
              );
            }
            setShowClipStudioModal(true);
          }}
          onExpressionClick={(exprId) => {
            if (!compositedRecorderRef.current) return;
            const hit = CLIP_EMOJI_PALETTE.find((e) => e.expressionId === exprId);
            if (hit) handleStampClipEmoji(hit);
          }}
          activeLiveSubtitle={activeLiveSubtitle}
          liveFloatingEmojis={liveFloatingEmojis}
          recordingElapsedSec={recordingElapsedSec}
          onStampLiveEmoji={handleStampClipEmoji}
          onOpenExportModal={() => setShowExportModal(true)}
          onOpenDailyRitual={() => setIsDailyRitualOpen(true)}
          backdropId={settings.backdropId}
          smileStrength={settings.smileStrength}
          blinkFrequency={settings.blinkFrequency}
          accessories={settings.accessories}
          clothingColor={settings.clothingColor}
          hairColor={settings.hairColor}
          eyeColor={settings.eyeColor}
          chronosLineColor={settings.chronosLineColor}
          chronosCoreColor={settings.chronosCoreColor}
          bodyPose={settings.bodyPose}
          roomPropMode={settings.roomPropMode}
          whiteboardText={settings.whiteboardText}
          language={settings.language}
          onSendDuplexTurn={(transcript, camUri) => handleSendMessage(transcript, camUri)}
          onUpdateAppearance={(patch) => handleUpdateSettings({ ...settings, ...patch })}
          facialHairStyle={settings.facialHairStyle}
          facialHairColor={settings.facialHairColor}
          avatarCustomization={settings.avatarCustomization}
          lowPowerMode={settings.lowPowerMode}
          lightingPreset={settings.lightingPreset || 'studio'}
          cameraShot={settings.cameraShot || 'portrait'}
          conversationTurnCount={conversation.length}
          onSelectAvatar={(newMayaUrl, newBackdropId) => {
            const targetPreset = getAvatarPresetById(newMayaUrl);
            const matchedVoice = resolveVoiceForAvatar(targetPreset, targetPreset?.defaultVoice);
            const nextCust = targetPreset?.defaultCustomization
              ? mergeAvatarCustomization(targetPreset.defaultCustomization)
              : undefined;
            handleUpdateSettings({
              ...settings,
              mayaUrl: newMayaUrl,
              voiceName: matchedVoice,
              clothingColor: targetPreset?.defaultClothingColor,
              hairColor: targetPreset?.defaultHairColor,
              eyeColor: targetPreset?.defaultEyeColor,
              accessories: targetPreset?.defaultAccessories ?? [],
              facialHairStyle: targetPreset?.defaultFacialHairStyle || 'none',
              avatarCustomization: nextCust,
              ...(newBackdropId ? { backdropId: newBackdropId } : {}),
            });
          }}
          onOpenSettings={() => setShowSettingsPanel(true)}
          activeGesture={activeGesture}
          onTriggerGesture={triggerGesture}
          avatarRenderMode={settings.avatarRenderMode || '3d'}
          onChangeAvatarRenderMode={(mode) => handleUpdateSettings({ ...settings, avatarRenderMode: mode })}
          onSharePersonalityProgress={async (focusCategoryId?: PersonalityCategoryId) => {
            const briefing = buildAvatarProgressBriefing(loadPersonalityEvaluation(), { focusCategoryId });
            const assistantMsg: Message = {
              role: "assistant",
              content: briefing.text,
              timestamp: new Date().toISOString(),
            };
            const updatedConvo = [...conversation, assistantMsg];
            setConversation(updatedConvo);
            const activeConvId = currentConversationId || `conv_${Date.now()}`;
            saveStoredConversation({
              id: activeConvId,
              title: getStoredConversation(activeConvId)?.title || "Personality Evaluation Progress",
              createdAt: getStoredConversation(activeConvId)?.createdAt || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              messages: updatedConvo,
            });
            triggerGesture('nod');
            setMayaMood('happy');
            await speak(briefing.spokenText);
          }}
          onAskPersonalityQuestion={async (categoryId?: PersonalityCategoryId) => {
            const promptRes = buildConversationalQuestionPrompt(loadPersonalityEvaluation(), categoryId);
            savePersonalityEvaluation(promptRes.nextState);
            const assistantMsg: Message = {
              role: "assistant",
              content: promptRes.text,
              timestamp: new Date().toISOString(),
            };
            const updatedConvo = [...conversation, assistantMsg];
            setConversation(updatedConvo);
            const activeConvId = currentConversationId || `conv_${Date.now()}`;
            saveStoredConversation({
              id: activeConvId,
              title: getStoredConversation(activeConvId)?.title || "Personality Evaluation",
              createdAt: getStoredConversation(activeConvId)?.createdAt || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              messages: updatedConvo,
            });
            triggerGesture('nod');
            setMayaMood('happy');
            await speak(promptRes.spokenText);
          }}
        />
        <ChatPanel 
          conversation={conversation}
          isProcessing={isProcessing}
          messagesEndRef={messagesEndRef}
          message={message}
          setMessage={setMessage}
          handleSendMessage={(msg, camUri, mode, style) => handleSendMessage(msg, camUri, mode, style)}
          activeWorkflowMode={settings.activeWorkflowMode || 'standard'}
          onWorkflowModeChange={(mode) => setSettings((prev) => ({ ...prev, activeWorkflowMode: mode }))}
          activeResponseStyle={settings.activeResponseStyle || 'all'}
          onResponseStyleChange={(style) => setSettings((prev) => ({ ...prev, activeResponseStyle: style }))}
          isListening={isListening}
          isTranscribing={isTranscribing}
          micLevel={micLevel}
          toggleListening={toggleListening}
          speechRecognitionAvailable={speechRecognitionAvailable}
          clearConversation={clearConversation}
          voiceError={voiceError}
          setVoiceError={setVoiceError}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          currentConversationId={currentConversationId}
          onSelectConversation={handleSelectConversation}
          onNewConversation={handleNewConversation}
          onDeleteConversation={handleDeleteConversation}
          onRenameConversation={handleRenameConversation}
          knowledgeBase={knowledgeBase}
          insights={insights}
          onUploadFile={(file) =>
            setKnowledgeBase((prev) => [{ id: `kb-${Date.now()}`, ...file }, ...prev])
          }
          onDeleteFile={(id) =>
            setKnowledgeBase((prev) => prev.filter((f) => f.id !== id))
          }
          onAddInsight={(content, category, importance) =>
            setInsights((prev) => [
              { id: `ins-${Date.now()}`, content, category, importance },
              ...prev,
            ])
          }
          onDeleteInsight={(id) =>
            setInsights((prev) => prev.filter((i) => i.id !== id))
          }
          onUpdateInsight={(id, content) =>
            setInsights((prev) =>
              prev.map((i) => (i.id === id ? { ...i, content } : i))
            )
          }
          onClearAllInsights={() => setInsights([])}
          onDeepResearch={handleDeepResearch}
          isResearching={isResearching}
          lastResearchDossier={lastResearchDossier}
          onOpenExportModal={() => setShowExportModal(true)}
          onOpenTheatre={() => setIsTheatreOpen(true)}
          onOpenRoleplay={() => setIsRoleplayOpen(true)}
          activeRoleplayScenario={activeRoleplayScenario}
          onEndRoleplaySession={handleEndRoleplay}
          onOpenPanel={() => setIsPanelOpen(true)}
          onOpenVocalCoach={() => setIsVocalCoachActive((prev) => !prev)}
          onOpenVisionMirror={() => setIsVisionMirrorOpen(true)}
          onOpenPodcast={() => setIsPodcastOpen(true)}
          onOpenImmersion={() => setIsImmersionOpen(true)}
          onOpenViralReel={() => setIsViralReelOpen(true)}
          onOpenWhiteboard={() => setIsWhiteboardOpen(true)}
          onOpenConcierge={() => setIsConciergeOpen(true)}
          onOpenVTuber={() => setIsVTuberOpen(true)}
          onOpenMeetingCopilot={() => setIsMeetingCopilotOpen(true)}
          onOpenDigitalTwin={() => setIsDigitalTwinOpen(true)}
          onOpenCrisisSimulator={() => setIsCrisisOpen(true)}
          onOpenSocraticTutor={() => setIsSocraticTutorOpen(true)}
          onOpenDesktopVision={() => setIsDesktopVisionOpen(true)}
          onOpenBreathwork={() => setIsBreathworkOpen(true)}
          historyEnabled={historyEnabled}
          onToggleHistoryEnabled={handleToggleHistoryEnabled}
          onOpenContentStudio={handleOpenContentStudio}
          promisingContentCount={promisingContentCount}
        />
      </main>

      <ConvoExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        conversation={conversation}
        onExportVideoAndAudio={handleExportVideoAndAudio}
        onSynthesizeMissingAudio={(text) => {
          const p = getAvatarPresetById(settings.mayaUrl);
          return getSynthesizedSpeech(text, resolveVoiceForAvatar(p, settings.voiceName), p?.voiceStylePrompt);
        }}
        isExportingVideo={isExportingVideo}
        exportProgressText={exportProgressText}
        onOpenContentStudio={() => handleOpenContentStudio(currentConversationId || undefined, 'publisher')}
      />

      <ContentCreationStudioModal
        isOpen={isContentStudioOpen}
        onClose={() => setIsContentStudioOpen(false)}
        initialTab={contentStudioInitialTab}
        initialConversationId={contentStudioInitialConvId}
        initialSelectedIndices={contentStudioInitialIndices}
        activeConversation={
          conversation.length > 0
            ? {
                id: currentConversationId || 'active_session',
                title: getStoredConversation(currentConversationId || '')?.title || createAutoTitle(conversation[0]?.content || 'Current Session'),
                createdAt: conversation[0]?.timestamp || new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                messages: conversation,
              }
            : null
        }
        historyEnabled={historyEnabled}
        onToggleHistoryEnabled={handleToggleHistoryEnabled}
        onSelectConversationInChat={handleSelectConversation}
        onAfterClearHistory={() => {
          handleNewConversation();
          refreshContentCatalogAndNotify();
        }}
        onOpenClipStudioWithScript={(script, title) => {
          const preset = getAvatarPresetById(settings.mayaUrl);
          updateClipProject(
            createClipProject({
              ...clipProject,
              title,
              script,
              baseScript: script,
              avatarUrl: settings.mayaUrl,
              avatarName: preset?.name?.split('—')[0]?.trim() || 'Maya',
              voiceName: resolveVoiceForAvatar(preset, settings.voiceName),
            })
          );
          setShowClipStudioModal(true);
        }}
        onOpenClipStudioProject={(proj, blob, url) => {
          const preset = getAvatarPresetById(settings.mayaUrl);
          updateClipProject(
            createClipProject({
              ...clipProject,
              ...proj,
              avatarUrl: proj.avatarUrl || settings.mayaUrl,
              avatarName: proj.avatarName || preset?.name?.split('—')[0]?.trim() || 'Maya',
              voiceName: proj.voiceName || resolveVoiceForAvatar(preset, settings.voiceName),
            })
          );
          if (blob) setClipRawVideoBlob(blob);
          if (url) setClipRawVideoUrl(url);
          setIsContentStudioOpen(false);
          setShowClipStudioModal(true);
        }}
        onOpenBasicExportModal={() => setShowExportModal(true)}
        avatarName={getAvatarPresetById(settings.mayaUrl)?.name?.split('—')[0]?.trim() || 'Maya AI'}
        avatarUrl={settings.mayaUrl}
        avatarCustomization={settings.avatarCustomization}
        onChangeAvatarUrl={(nextUrl) =>
          handleUpdateSettings({
            ...settings,
            mayaUrl: nextUrl,
          })
        }
        onChangeAvatarCustomization={(nextCust) =>
          handleUpdateSettings({
            ...settings,
            avatarCustomization: nextCust,
          })
        }
        onTriggerExpression={(exp) => setMayaMood(exp as MayaMood)}
        onTriggerMovement={(mov) => triggerGesture(mov as AvatarGesture)}
        onPreviewSpeak={(txt) => speak(txt)}
      />

      <TheatreStudio
        isOpen={isTheatreOpen}
        onClose={() => setIsTheatreOpen(false)}
        onSpeakLine={handleTheatreSpeakLine}
        onStopSpeaking={stopSpeaking}
        onSelectAvatar={(avatarUrl) => {
          handleUpdateSettings({
            ...settings,
            mayaUrl: avatarUrl,
          });
        }}
      />

      <RoleplaySandbox
        isOpen={isRoleplayOpen}
        onClose={() => setIsRoleplayOpen(false)}
        onStartScenario={handleStartRoleplay}
        onEndSessionAndScore={(scenario) => {
          const userMsgs = conversation.filter((m) => m.role === 'user').map((m) => m.content);
          const card = evaluateRoleplayPerformance(scenario, userMsgs);
          setRoleplayScorecard(card);
        }}
        activeScenario={activeRoleplayScenario}
        scorecard={roleplayScorecard}
        onClearScorecard={() => setRoleplayScorecard(null)}
      />

      <VocalCoachHud
        telemetry={vocalTelemetry}
        isActive={isVocalCoachActive}
        onToggle={() => setIsVocalCoachActive(false)}
      />

      <MultiAvatarPanel
        isOpen={isPanelOpen}
        onClose={() => setIsPanelOpen(false)}
        activeScenario={activePanelScenario}
        onSelectScenario={(sc) => {
          setActivePanelScenario(sc);
          handleSendMessage(sc.openingStatementPrompt);
        }}
        onEndPanel={() => setActivePanelScenario(null)}
      />

      <VisionMirrorModal
        isOpen={isVisionMirrorOpen}
        onClose={() => setIsVisionMirrorOpen(false)}
        onFrameUpdate={(frame) => setVisionFrame(frame)}
      />

      <DailyRitualModal
        isOpen={isDailyRitualOpen}
        onClose={() => setIsDailyRitualOpen(false)}
        onReflectWithMaya={(summaryPrompt) => {
          setIsDailyRitualOpen(false);
          handleSendMessage(summaryPrompt);
        }}
      />

      <PodcastStudio
        isOpen={isPodcastOpen}
        onClose={() => setIsPodcastOpen(false)}
        onSpeakSegment={async (text) => {
          await speak(text);
        }}
        userName={user?.email ? user.email.split('@')[0] : 'Partner'}
        recentInsights={insights.map((i) => i.content)}
      />

      <LanguageImmersionHud
        isOpen={isImmersionOpen}
        onClose={() => setIsImmersionOpen(false)}
        onSpeakPhrase={async (text, voice) => {
          try {
            const p = getAvatarPresetById(settings.mayaUrl);
            const targetVoice = resolveVoiceForAvatar(p, voice || settings.voiceName);
            const uri = await getSynthesizedSpeech(text, targetVoice, p?.voiceStylePrompt);
            if (uri) {
              await playAudioUriAndWait(uri, text);
              return;
            }
          } catch {}
          await speak(text);
        }}
      />

      <ViralReelModal
        isOpen={isViralReelOpen}
        onClose={() => setIsViralReelOpen(false)}
        canUseClipStudio={canUseClipStudio}
        userTier={settings.userTier || 'free'}
        onOpenUpgrade={() => {
          setIsViralReelOpen(false);
          setShowSettingsPanel(true);
        }}
        defaultText={conversation.length > 0 ? conversation[conversation.length - 1].content : undefined}
      />

      <ClipStudioModal
        isOpen={showClipStudioModal}
        onClose={() => setShowClipStudioModal(false)}
        canUseClipStudio={canUseClipStudio}
        userTier={settings.userTier || 'free'}
        onOpenUpgrade={() => {
          setShowClipStudioModal(false);
          setShowSettingsPanel(true);
        }}
        project={clipProject}
        onChangeProject={updateClipProject}
        rawVideoUrl={clipRawVideoUrl}
        rawVideoBlob={clipRawVideoBlob}
        isRecordingLive={isRecording}
        recordingElapsedSec={recordingElapsedSec}
        onStartLiveRecord={() => handleToggleRecordClip({ action: 'start', preserveChoreography: true, origin: 'clip-studio' })}
        onStopLiveRecord={() => handleToggleRecordClip({ action: 'stop', origin: 'clip-studio' })}
        onSpeakScriptAndRecord={handleSpeakScriptAndRecord}
        onTriggerExpression={(exprId) => {
          setMayaMood(exprId as MayaMood);
          window.setTimeout(() => setMayaMood('neutral'), 2200);
        }}
        onTriggerMovement={(movId) => {
          setActiveGesture(movId as AvatarGesture);
          window.setTimeout(() => setActiveGesture('idle'), 2400);
        }}
        defaultScript={
          conversation.length > 0
            ? conversation[conversation.length - 1].content
            : "Hey, quick one for you — just wanted to hop on here real fast and share what I've been up to. Let me know what you think!"
        }
      />

      <WhiteboardStudio
        isOpen={isWhiteboardOpen}
        onClose={() => setIsWhiteboardOpen(false)}
        onStepFocus={(nodeLabel) => {
          triggerGesture('thinking');
        }}
      />

      <WebConciergeModal
        isOpen={isConciergeOpen}
        onClose={() => setIsConciergeOpen(false)}
      />

      <MayaHabitsModal
        isOpen={showHabitsModal}
        onClose={() => setShowHabitsModal(false)}
        habitsState={habitsState}
        onStateChange={setHabitsState}
        onRunHabitNow={(habit) => handleExecuteStudioHabit(habit, 'manual')}
        runningHabitId={runningHabitId}
        connectedApps={habitEligibleApps}
        onOpenConnections={() => {
          setShowHabitsModal(false);
          setShowConnectionsModal(true);
        }}
        initialDraft={pendingHabitDraft}
        onConsumeInitialDraft={() => setPendingHabitDraft(null)}
        userId={user?.email || user?.id || 'local_default'}
      />

      <MayaConnectionsModal
        isOpen={showConnectionsModal}
        onClose={() => setShowConnectionsModal(false)}
        connectionsState={connectionsState}
        onStateChange={setConnectionsState}
        userId={user?.email || user?.id || 'local_default'}
        onSendToChat={(txt) => {
          setConversation((prev) => [...prev, { role: 'assistant', content: txt, timestamp: new Date().toISOString() }]);
          setShowConnectionsModal(false);
        }}
        onCreateHabitForApp={(spec) => {
          setPendingHabitDraft({
            icon: spec.icon || '✨',
            title: `${spec.shortName} Daily Pulse`,
            prompt: spec.habitStarterPrompt || `Deliver a concise briefing from ${spec.name}.`,
            actionType: spec.category === 'investing' || spec.category === 'banking' ? 'ecosystem_pulse' : 'digital_admin',
            connectedAppIds: [spec.id],
          });
          setShowConnectionsModal(false);
          setShowHabitsModal(true);
        }}
      />

      <MayaWorldsModal
        isOpen={showWorldsModal}
        onClose={() => setShowWorldsModal(false)}
        worldsState={worldsState}
        onStateChange={setWorldsState}
        activeCallPersonId={activeWorldCall?.person?.id || null}
        onCallPerson={(world, person) => {
          setActiveWorldCall({ world, person });
          setWorldsState(saveMayaWorldsState(recordWorldCall(worldsState, world.id, person.id)));
          handleUpdateSettings({
            ...settings,
            mayaUrl: person.avatarUrl || settings.mayaUrl,
            voiceName: person.voiceName || settings.voiceName,
          });
          setConversation((prev) => [
            ...prev,
            {
              role: 'assistant',
              content: `**[On Call: ${person.name} — ${person.roleTitle}${person.companyName ? ` @ ${person.companyName}` : ''}]**\n${person.greeting}`,
              timestamp: new Date().toISOString(),
            },
          ]);
          speak(person.greeting);
        }}
        onStartRoundtable={({ prompt }) => {
          setActiveWorldCall(null);
          handleSendMessage(prompt);
        }}
        onPreviewVoice={(sampleText) => {
          speak(sampleText);
        }}
        onCastInAutopilot={(payload) => {
          stageWorldCastForAutopilot(payload);
          if (typeof window !== 'undefined') {
            window.open(`/autopilot/studio?from=maya_world&worldId=${encodeURIComponent(payload.worldId || '')}&personId=${encodeURIComponent(payload.personId || '')}`, '_blank', 'noopener,noreferrer');
          }
        }}
      />

      <MayaFlowModal
        isOpen={showFlowModal}
        onClose={() => setShowFlowModal(false)}
        flowState={flowState}
        habitsState={habitsState}
        connectionsState={connectionsState}
        onStateChange={setFlowState}
        onSpeakBriefing={(script) => speak(script)}
        onSendToChat={(txt) => {
          setConversation((prev) => [...prev, { role: 'assistant', content: txt, timestamp: new Date().toISOString() }]);
          setShowFlowModal(false);
        }}
      />

      <VTuberBroadcastModal
        isOpen={isVTuberOpen}
        onClose={() => setIsVTuberOpen(false)}
        onSpeak={(t) => {
          speak(t);
        }}
      />

      <MeetingCopilotModal
        isOpen={isMeetingCopilotOpen}
        onClose={() => setIsMeetingCopilotOpen(false)}
        onSpeak={(t) => {
          speak(t);
        }}
      />

      <DigitalTwinModal
        isOpen={isDigitalTwinOpen}
        onClose={() => setIsDigitalTwinOpen(false)}
        onApplyTwin={(twin) => {
          setSettings((prev) => ({
            ...prev,
            voiceName: twin.vocal.voiceCloneId || prev.voiceName,
          }));
        }}
        onSpeak={(t) => {
          speak(t);
        }}
      />

      <CrisisSimulatorModal
        isOpen={isCrisisOpen}
        onClose={() => setIsCrisisOpen(false)}
        onSpeak={(t) => {
          speak(t);
        }}
      />

      <SocraticTutorModal
        isOpen={isSocraticTutorOpen}
        onClose={() => setIsSocraticTutorOpen(false)}
        onSpeak={(t) => {
          speak(t);
        }}
      />

      <DesktopVisionModal
        isOpen={isDesktopVisionOpen}
        onClose={() => setIsDesktopVisionOpen(false)}
        onSpeak={(t) => {
          speak(t);
        }}
      />

      <SomaticBreathworkModal
        isOpen={isBreathworkOpen}
        onClose={() => setIsBreathworkOpen(false)}
        onSpeak={(t) => {
          speak(t);
        }}
      />

      <MayaSportsNetworkModal
        isOpen={showSportsNetworkModal}
        onClose={() => setShowSportsNetworkModal(false)}
        onSpeakSegment={(t) => {
          speak(t);
        }}
      />

      {showSettingsPanel && (
        <SettingsPanel
          settings={settings}
          setSettings={handleUpdateSettings}
          canUsePhotorealistic={canUsePhotorealistic}
          closePanel={() => setShowSettingsPanel(false)}
        />
      )}
    </div>
  );
};

export default MayaCore;
