"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import type { Message, MayaMood, MayaSettings, AgentWorkflowMode, ResponseStyleMode } from "@/lib/types";
import { getAiResponse, getSynthesizedSpeech, performDeepResearch, getTranscription } from "@/app/actions";
import { streamAiResponse } from "@/lib/streaming-chat";
import { trackConversionEvent } from "@/lib/analytics-attribution";
import { DailyRitualModal } from "@/components/daily-ritual-modal";
import { supabase, useUser } from '@/components/supabase-provider';

import MayaHeader from "./maya-header";
import MayaDisplay from "./maya-display";
import ChatPanel from "./chat-panel";
import SettingsPanel from "./settings-panel";
import { ConvoExportModal } from "./convo-export-modal";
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
import { Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AvatarGesture } from "./vrm-maya";
import { parseNaturalCommand } from "@/lib/voice-commands";
import {
  getStoredConversations,
  getStoredConversation,
  saveStoredConversation,
  deleteStoredConversation,
  createNewConversation,
  getActiveConversationId,
  setActiveConversationId,
  updateConversationTitle,
  createAutoTitle,
  type StoredConversation,
} from "@/lib/conversation-store";

const MayaCore = () => {
  const { user } = useUser();
  const { toast } = useToast();

  const [settings, setSettings] = useState<MayaSettings>({
    mayaUrl: "/avatars/avatar-sample-a.vrm",
    volume: 1.0,
    speechRate: 1.0,
    voiceName: "Algenib",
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
  const videoRecorderRef = useRef<VideoRecorder | null>(null);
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

  // Knowledge Base, Insights, Research, History & Export Studio State
  const [activeTab, setActiveTab] = useState<'chat' | 'history' | 'kb'>('chat');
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
  const [isVTuberOpen, setIsVTuberOpen] = useState(false);
  const [isMeetingCopilotOpen, setIsMeetingCopilotOpen] = useState(false);
  const [isDigitalTwinOpen, setIsDigitalTwinOpen] = useState(false);
  const [isCrisisOpen, setIsCrisisOpen] = useState(false);
  const [isSocraticTutorOpen, setIsSocraticTutorOpen] = useState(false);
  const [isDesktopVisionOpen, setIsDesktopVisionOpen] = useState(false);
  const [isBreathworkOpen, setIsBreathworkOpen] = useState(false);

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

  // Load Settings from Supabase
  useEffect(() => {
    if (!user || user.id === 'local-demo-user') return;
    const fetchSettings = async () => {
      try {
        const { data } = await supabase.from('maya_settings').select('settings').eq('user_id', user.id).single();
        if (data && data.settings) {
          setSettings(prev => ({ ...prev, ...data.settings }));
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

  const playAudioUriAndWait = useCallback((audioDataUri: string): Promise<void> => {
    return new Promise(async (resolve) => {
      if (!audioRef.current) {
        resolve();
        return;
      }
      try {
        const routing = getOrCreateAudioRouting(audioRef.current);
        if (routing?.audioContext?.state === 'suspended') {
          await routing.audioContext.resume().catch(() => {});
        }
        setAudioAnalyser(routing.analyser);
      } catch (e) {
        // Ignore routing errors
      }
      setIsSpeaking(true);
      setMayaMood("talking");
      audioRef.current.muted = false;
      audioRef.current.src = audioDataUri;
      audioRef.current.volume = Math.max(0.1, settings.volume ?? 1.0);
      audioRef.current.onended = () => {
        setIsSpeaking(false);
        setMayaMood("neutral");
        resolve();
      };
      audioRef.current.onerror = () => {
        setIsSpeaking(false);
        setMayaMood("neutral");
        resolve();
      };
      try {
        await audioRef.current.play();
      } catch (e) {
        console.error("Audio playback error:", e);
        setIsSpeaking(false);
        setMayaMood("neutral");
        resolve();
      }
    });
  }, [settings.volume]);
  
  const speak = useCallback(async (text: string): Promise<string | null> => {
    if (!text || !isClient) return null;

    const preset = getAvatarPresetById(settings.mayaUrl);
    const targetVoice = settings.voiceName || preset?.defaultVoice || (preset?.gender === 'male' ? 'Puck' : 'Algenib');

    try {
      // 1. Try Cloud TTS (with 3.5s timeout)
      const audioDataUri = await getSynthesizedSpeech(text, targetVoice);

      if (audioDataUri) {
        await playAudioUriAndWait(audioDataUri);
        return audioDataUri;
      }

      // 2. High-reliability fallback to browser Web Speech API (speechSynthesis)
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
              setTimeout(r, 250);
            });
            allVoices = window.speechSynthesis.getVoices();
          }

          const cleanText = text.replace(/[*_#>`]/g, '').replace(/\n+/g, ' ').trim();
          const utterance = new SpeechSynthesisUtterance(cleanText);
          utterance.volume = Math.max(0.3, settings.volume ?? 1.0);
          utterance.rate = settings.speechRate || 1.0;
          utterance.pitch = 1.0;

          // Select matching English browser voice for avatar gender
          const englishVoices = (allVoices || []).filter(v => v.lang && v.lang.toLowerCase().startsWith('en'));
          const candidateVoices = englishVoices.length > 0 ? englishVoices : (allVoices || []);

          let matchedVoice: SpeechSynthesisVoice | undefined;
          const isMale = preset?.gender === 'male';

          if (isMale) {
            matchedVoice = candidateVoices.find(v => /daniel|david|alex|george|oliver|fred|arthur|guy|james|eddy|male/i.test(v.name));
          } else if (preset?.gender === 'female') {
            matchedVoice = candidateVoices.find(v => /samantha|victoria|karen|moira|fiona|jenny|catherine|flo|female/i.test(v.name));
          }
          if (!matchedVoice && candidateVoices.length > 0) {
            matchedVoice = candidateVoices[0];
          }

          if (matchedVoice) {
            utterance.voice = matchedVoice;
            utterance.lang = matchedVoice.lang || 'en-US';
          } else {
            utterance.lang = 'en-US';
          }

          let lipInterval: any = null;
          utterance.onstart = () => {
            setIsSpeaking(true);
            setMayaMood("talking");
            lipInterval = setInterval(() => {
              window.dispatchEvent(new CustomEvent('webrtc-lipsync', { detail: 0.16 + Math.random() * 0.22 }));
            }, 80);
          };

          utterance.onend = () => {
            if (lipInterval) clearInterval(lipInterval);
            window.dispatchEvent(new CustomEvent('webrtc-lipsync', { detail: 0 }));
            setIsSpeaking(false);
            setMayaMood("neutral");
            resolve();
          };

          utterance.onerror = (err) => {
            console.warn("SpeechSynthesis error:", err);
            if (lipInterval) clearInterval(lipInterval);
            window.dispatchEvent(new CustomEvent('webrtc-lipsync', { detail: 0 }));
            setIsSpeaking(false);
            setMayaMood("neutral");
            resolve();
          };

          // Short delay ensures Chrome speech thread resets after cancel()
          setTimeout(() => {
            window.speechSynthesis.resume();
            window.speechSynthesis.speak(utterance);
          }, 60);
        });
        return null;
      }

      setIsSpeaking(false);
      setMayaMood("neutral");
      return null;
    } catch (error) {
      console.error("Error in speak function:", error);
      setIsSpeaking(false);
      setMayaMood("neutral");
      return null;
    }
  }, [isClient, settings.mayaUrl, settings.voiceName, settings.volume, settings.speechRate, playAudioUriAndWait]);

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
        await handleUpdateSettings({
          ...settings,
          accessories: outfit.accessories,
          clothingColor: outfit.clothingColor || settings.clothingColor,
          hairColor: outfit.hairColor || settings.hairColor,
          eyeColor: outfit.eyeColor || settings.eyeColor,
        });
        triggerGesture('adjust_glasses');
        setMayaMood("happy");
      } else if (naturalCmd.type === 'clear_accessories') {
        await handleUpdateSettings({
          ...settings,
          accessories: [],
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
      saveStoredConversation({
        id: activeConvId,
        title: (existingActive && existingActive.title && existingActive.title !== 'New Conversation' && existingActive.title !== 'Getting Started')
          ? existingActive.title
          : createAutoTitle(textToSend),
        createdAt: existingActive?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: updatedConvo,
        pinned: existingActive?.pinned || false,
      });

      if (user && currentConversationId) {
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

    if (user && currentConversationId) {
      await supabase.from('messages').insert({ conversation_id: currentConversationId, role: 'user', content: textToSend });
    }

    try {
        const kbPayload = knowledgeBase.map(({ name, mimeType, dataUri }) => ({ name, mimeType, dataUri }));
        const insightsPayload = insights.map((i) => i.content);
        const aiResponse = cameraImageUri || kbPayload.length > 0
          ? await getAiResponse(
              currentConversation,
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
              settings.customSystemPrompt,
              settings.language,
              (settings.userTier === 'ultra' ? 'pro' : settings.userTier) || 'free',
              activeMode,
              activeStyle
            )
          : await streamAiResponse({
              history: currentConversation,
              message: textToSend,
              provider: (settings.modelId as 'gemini' | 'openai' | 'grok' | 'groq' | 'local') || 'gemini',
              personaId: settings.personaId,
              customSystemPrompt: settings.customSystemPrompt,
              language: settings.language,
              userTier: (settings.userTier === 'ultra' ? 'pro' : settings.userTier) || 'free',
              workflowMode: activeMode,
              responseStyle: activeStyle,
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
        
        if (user && currentConversationId) {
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

  const stopSpeaking = useCallback(() => {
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
    if (avatarUrl && avatarUrl !== settings.mayaUrl) {
      await handleUpdateSettings({
        ...settings,
        mayaUrl: avatarUrl,
        voiceName: voiceName || settings.voiceName,
      });
    }

    try {
      const audioUri = await getSynthesizedSpeech(text, voiceName || settings.voiceName || 'Algenib');
      if (audioUri) {
        await playAudioUriAndWait(audioUri);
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

  const handleToggleRecordClip = async () => {
    if (isRecording) {
      if (videoRecorderRef.current) {
        const blob = await videoRecorderRef.current.stopRecording();
        setIsRecording(false);
        triggerBlobDownload(blob, `maya_live_clip_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.webm`);
        toast({
          title: "Clip Exported!",
          description: "Saved 3D Avatar Video & Voice Audio clip (.webm).",
        });
      }
    } else {
      const canvas = document.querySelector('canvas');
      if (!canvas) {
        toast({
          variant: "destructive",
          title: "Canvas Not Ready",
          description: "Wait for the 3D Avatar viewport to finish loading before recording.",
        });
        return;
      }
      const recorder = new VideoRecorder(canvas, audioRef.current || undefined);
      videoRecorderRef.current = recorder;
      recorder.startRecording();
      setIsRecording(true);
      toast({
        title: "Recording Avatar & Voice...",
        description: "Click 'Stop & Save Clip' whenever you're ready to download.",
      });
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
      for (let i = 0; i < assistantTurns.length; i++) {
        const turn = assistantTurns[i];
        if (!turn.audioDataUri) {
          setExportProgressText(`Synthesizing voice audio for turn ${i + 1} of ${assistantTurns.length}...`);
          const uri = await getSynthesizedSpeech(turn.content, settings.voiceName || 'Algenib');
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
          await playAudioUriAndWait(turn.audioDataUri);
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

  if (!isClient) {
    return null;
  }

  return (
    <div className="h-screen w-full flex flex-col overflow-hidden">
      <audio ref={audioRef} className="hidden" crossOrigin="anonymous" />
      <MayaHeader isSpeaking={isSpeaking} openSettings={() => setShowSettingsPanel(true)} />
      
      <main className="flex-1 min-h-0 h-full flex flex-col md:flex-row overflow-hidden">
        <MayaDisplay 
          mayaUrl={settings.mayaUrl} 
          mayaMood={mayaMood}
          isSpeaking={isSpeaking}
          onStopSpeaking={stopSpeaking}
          userTier={settings.userTier || 'free'}
          showWatermarkForTiers={settings.showWatermarkForTiers || ['free']}
          audioAnalyser={audioAnalyser}
          isRecordingClip={isRecording}
          onToggleRecordClip={handleToggleRecordClip}
          onOpenExportModal={() => setShowExportModal(true)}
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
          lowPowerMode={settings.lowPowerMode}
          conversationTurnCount={conversation.length}
          onSelectAvatar={(newMayaUrl, newBackdropId) => {
            const targetPreset = getAvatarPresetById(newMayaUrl);
            const matchedVoice = targetPreset?.defaultVoice || (targetPreset?.gender === 'male' ? 'Puck' : 'Algenib');
            handleUpdateSettings({
              ...settings,
              mayaUrl: newMayaUrl,
              voiceName: matchedVoice,
              ...(newBackdropId ? { backdropId: newBackdropId } : {}),
            });
          }}
          onOpenSettings={() => setShowSettingsPanel(true)}
          activeGesture={activeGesture}
          onTriggerGesture={triggerGesture}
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
        />
      </main>

      <ConvoExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        conversation={conversation}
        onExportVideoAndAudio={handleExportVideoAndAudio}
        onSynthesizeMissingAudio={(text) => getSynthesizedSpeech(text, settings.voiceName || 'Algenib')}
        isExportingVideo={isExportingVideo}
        exportProgressText={exportProgressText}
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

      <button
        type="button"
        onClick={() => setIsDailyRitualOpen(true)}
        className="fixed bottom-24 left-4 z-30 px-3 py-1.5 rounded-full bg-slate-900/85 border border-cyan-400/30 text-cyan-200 text-xs font-semibold shadow-lg backdrop-blur-md hover:bg-slate-800 transition-colors cursor-pointer"
      >
        ✨ Daily Check-In
      </button>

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
            const uri = await getSynthesizedSpeech(text, voice || settings.voiceName || 'Algenib');
            if (uri) {
              await playAudioUriAndWait(uri);
              return;
            }
          } catch {}
          await speak(text);
        }}
      />

      <ViralReelModal
        isOpen={isViralReelOpen}
        onClose={() => setIsViralReelOpen(false)}
        defaultText={conversation.length > 0 ? conversation[conversation.length - 1].content : undefined}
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

      {showSettingsPanel && (
        <SettingsPanel
          settings={settings}
          setSettings={handleUpdateSettings}
          closePanel={() => setShowSettingsPanel(false)}
        />
      )}
    </div>
  );
};

export default MayaCore;
