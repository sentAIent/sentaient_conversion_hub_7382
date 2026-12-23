'use client';

import React, { useState, useRef, useEffect } from "react";
import DOMPurify from 'dompurify';
import { submitAiContentReport } from '@/lib/content-moderation';
import { 
  Mic, 
  Send, 
  Zap, 
  Database, 
  Upload, 
  Trash2, 
  FileText, 
  Brain, 
  Edit2, 
  Check, 
  X, 
  Search, 
  Plus, 
  FileAudio, 
  FileVideo,
  Download,
  Camera,
  Video,
  VideoOff,
  Sun,
  Users,
  ThumbsUp,
  ThumbsDown,
  BookOpen,
  Sparkles,
  Loader2,
  Film,
  Clock,
  Copy,
  Target,
  CheckSquare,
  Square,
  ArrowRight,
  History,
  Pin,
  MessageSquare,
  Flag,
  Share2,
  Image as ImageIcon,
  LayoutGrid,
  ChevronDown,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { type Message, type AgentWorkflowMode, type ResponseStyleMode, RESPONSE_STYLES } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  getStoredConversations,
  deleteStoredConversation,
  clearAllStoredConversations,
  togglePinConversation,
  updateConversationTitle,
  searchAllMessages,
  exportConversation,
  isConversationHistoryEnabled,
  setConversationHistoryEnabled,
  type StoredConversation,
  type MessageSearchResult,
} from "@/lib/conversation-store";
import { evaluateConversationForContent } from "@/lib/content-creation-studio";

import { MemoryGraph } from "./memory-graph";
import { useTextAI } from "@/hooks/useTextAI";
import RichMessageContent from "./rich-message-content";

function formatMessageTimestamp(timestamp?: string): string {
  if (!timestamp) {
    return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  try {
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return timestamp;
    const now = new Date();
    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

    const timeStr = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    if (isToday) {
      return timeStr;
    }
    const dateStr = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    return `${dateStr}, ${timeStr}`;
  } catch {
    return timestamp;
  }
}

export const WORKFLOW_MODES: { id: AgentWorkflowMode; label: string; icon: string; desc: string }[] = [
  { id: 'standard', label: 'Standard', icon: '💬', desc: 'Natural companion conversation' },
  { id: 'planner', label: 'Goal Planner', icon: '🎯', desc: 'Decomposes goals into milestone action plans' },
  { id: 'socratic', label: 'Socratic Mentor', icon: '🧠', desc: 'Dialectic inquiry & blind-spot analysis' },
  { id: 'brainstorm', label: '4-Voice Council', icon: '👥', desc: 'Visionary, Realist, Contrarian, User Advocate' },
  { id: 'zen_grounding', label: 'Zen Grounding', icon: '🧘', desc: 'Mindful breathwork & calming presence' },
];

interface ParsedChecklistItem {
  title: string;
  initialChecked: boolean;
  sublines: string[];
}

function parseMessageWithChecklist(content: string): { beforeText: string; items: ParsedChecklistItem[]; afterText: string } | null {
  const lines = content.split('\n');
  const hasChecklist = lines.some((line) => /^\s*-\s*\[([ xX])\]/.test(line));
  if (!hasChecklist) {
    return null;
  }

  const beforeLines: string[] = [];
  const items: ParsedChecklistItem[] = [];
  const afterLines: string[] = [];

  let state: 'before' | 'items' | 'after' = 'before';
  let currentItem: ParsedChecklistItem | null = null;

  for (const line of lines) {
    const checkMatch = line.match(/^\s*-\s*\[([ xX])\]\s*(.*)$/);
    if (checkMatch) {
      if (currentItem) {
        items.push(currentItem);
      }
      state = 'items';
      currentItem = {
        title: checkMatch[2].trim(),
        initialChecked: checkMatch[1].toLowerCase() === 'x',
        sublines: [],
      };
    } else if (state === 'items') {
      if (
        line.trim().startsWith('•') ||
        line.trim().startsWith('- ') ||
        line.trim().startsWith('* ') ||
        (line.startsWith(' ') && line.trim().length > 0)
      ) {
        currentItem?.sublines.push(line.trim());
      } else if (line.trim() === '') {
        // preserve spacing
      } else {
        if (currentItem) {
          items.push(currentItem);
          currentItem = null;
        }
        state = 'after';
        afterLines.push(line);
      }
    } else if (state === 'before') {
      beforeLines.push(line);
    } else {
      afterLines.push(line);
    }
  }

  if (currentItem) {
    items.push(currentItem);
  }

  return {
    beforeText: beforeLines.join('\n').trim(),
    items,
    afterText: afterLines.join('\n').trim(),
  };
}

type ChatPanelProps = {
  conversation: Message[];
  isProcessing: boolean;
  messagesEndRef: React.RefObject<HTMLDivElement>;
  message: string;
  setMessage: (message: string) => void;
  handleSendMessage: (
    message?: string,
    cameraImageUri?: string,
    workflowMode?: AgentWorkflowMode,
    responseStyle?: ResponseStyleMode
  ) => void;
  activeWorkflowMode?: AgentWorkflowMode;
  onWorkflowModeChange?: (mode: AgentWorkflowMode) => void;
  activeResponseStyle?: ResponseStyleMode;
  onResponseStyleChange?: (style: ResponseStyleMode) => void;
  isListening: boolean;
  isTranscribing?: boolean;
  micLevel?: number;
  toggleListening: () => void;
  speechRecognitionAvailable: boolean;
  clearConversation: () => void;
  voiceError: string;
  setVoiceError: (error: string) => void;
  
  // New props for Knowledge Base and Insights
  knowledgeBase?: any[];
  insights?: any[];
  recordVoiceChats?: boolean;
  setRecordVoiceChats?: (val: boolean) => void;
  activeTab?: 'chat' | 'history' | 'kb';
  setActiveTab?: (tab: 'chat' | 'history' | 'kb') => void;
  
  // Historical Conversations & Message Tracking
  currentConversationId?: string | null;
  onSelectConversation?: (id: string) => void;
  onNewConversation?: () => void;
  onDeleteConversation?: (id: string) => void;
  onRenameConversation?: (id: string, title: string) => void;
  
  // Callback Handlers
  onUploadFile?: (fileData: { name: string; mimeType: string; dataUri: string; size: number }) => void;
  onDeleteFile?: (id: string) => void;
  onAddInsight?: (content: string, category: string, importance?: string) => void;
  onDeleteInsight?: (id: string) => void;
  onUpdateInsight?: (id: string, content: string) => void;
  onProactiveCheckIn?: () => void;
  onEngageBlindSpot?: () => void;
  onEngageDebateMode?: () => void;
  onClearAllInsights?: () => void;
  onDeepResearch?: (topic: string) => Promise<void>;
  isResearching?: boolean;
  lastResearchDossier?: any;
  onOpenExportModal?: () => void;
  onOpenTheatre?: () => void;
  onOpenRoleplay?: () => void;
  activeRoleplayScenario?: any | null;
  onEndRoleplaySession?: () => void;
  onOpenPanel?: () => void;
  onOpenVocalCoach?: () => void;
  onOpenVisionMirror?: () => void;
  onOpenPodcast?: () => void;
  onOpenImmersion?: () => void;
  onOpenViralReel?: () => void;
  onOpenWhiteboard?: () => void;
  onOpenConcierge?: () => void;
  onOpenVTuber?: () => void;
  onOpenMeetingCopilot?: () => void;
  onOpenDigitalTwin?: () => void;
  onOpenCrisisSimulator?: () => void;
  onOpenSocraticTutor?: () => void;
  onOpenDesktopVision?: () => void;
  onOpenBreathwork?: () => void;
  historyEnabled?: boolean;
  onToggleHistoryEnabled?: (enabled: boolean) => void;
  onOpenContentStudio?: (
    convId?: string,
    tab?: 'notifications' | 'catalog' | 'vault' | 'publisher' | 'video_studio',
    selectedIndices?: number[]
  ) => void;
  promisingContentCount?: number;
};

const ChatPanel = ({
  conversation,
  isProcessing,
  messagesEndRef,
  message,
  setMessage,
  handleSendMessage,
  isListening,
  isTranscribing = false,
  micLevel = 0,
  toggleListening,
  speechRecognitionAvailable,
  clearConversation,
  voiceError,
  setVoiceError,
  knowledgeBase,
  insights,
  recordVoiceChats,
  setRecordVoiceChats,
  activeTab: externalActiveTab,
  setActiveTab: externalSetActiveTab,
  onUploadFile,
  onDeleteFile,
  onAddInsight,
  onDeleteInsight,
  onUpdateInsight,
  onProactiveCheckIn,
  onEngageBlindSpot,
  onEngageDebateMode,
  onClearAllInsights,
  onDeepResearch,
  isResearching = false,
  lastResearchDossier,
  onOpenExportModal,
  activeWorkflowMode: externalActiveWorkflowMode,
  onWorkflowModeChange,
  activeResponseStyle: externalActiveResponseStyle,
  onResponseStyleChange,
  currentConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onRenameConversation,
  onOpenTheatre,
  onOpenRoleplay,
  activeRoleplayScenario,
  onEndRoleplaySession,
  onOpenPanel,
  onOpenVocalCoach,
  onOpenVisionMirror,
  onOpenPodcast,
  onOpenImmersion,
  onOpenViralReel,
  onOpenWhiteboard,
  onOpenConcierge,
  onOpenVTuber,
  onOpenMeetingCopilot,
  onOpenDigitalTwin,
  onOpenCrisisSimulator,
  onOpenSocraticTutor,
  onOpenDesktopVision,
  onOpenBreathwork,
  historyEnabled: externalHistoryEnabled,
  onToggleHistoryEnabled,
  onOpenContentStudio,
  promisingContentCount = 0,
}: ChatPanelProps) => {
  const [internalHistoryEnabled, setInternalHistoryEnabled] = useState<boolean>(() => isConversationHistoryEnabled());
  const historyEnabled = externalHistoryEnabled ?? internalHistoryEnabled;
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [internalTab, setInternalTab] = useState<'chat' | 'history' | 'kb'>('chat');
  const activeTab = externalActiveTab ?? internalTab;
  const setActiveTab = externalSetActiveTab ?? setInternalTab;
  const [historySearch, setHistorySearch] = useState("");
  const [editingConvId, setEditingConvId] = useState<string | null>(null);
  const [editingTitleText, setEditingTitleText] = useState("");
  const [allConversations, setAllConversations] = useState<StoredConversation[]>([]);
  const [chatTextSize, setChatTextSize] = useState<'xs' | 'sm' | 'md'>(() => {
    if (typeof window === 'undefined') return 'sm';
    try {
      const saved = localStorage.getItem('maya_chat_text_size_v1');
      if (saved === 'xs' || saved === 'sm' || saved === 'md') return saved;
    } catch {}
    return 'sm';
  });
  const [showAppsMenu, setShowAppsMenu] = useState(false);
  const [showWorkflowMenu, setShowWorkflowMenu] = useState(false);
  const [showStyleMenu, setShowStyleMenu] = useState(false);
  const [openReframeIdx, setOpenReframeIdx] = useState<number | null>(null);

  const updateChatTextSize = (size: 'xs' | 'sm' | 'md') => {
    setChatTextSize(size);
    try {
      localStorage.setItem('maya_chat_text_size_v1', size);
    } catch {}
  };
  const chatTextSizeClass =
    chatTextSize === 'xs' ? 'text-[12px]' : chatTextSize === 'md' ? 'text-[15px]' : 'text-[13px]';

  const refreshConversations = React.useCallback(() => {
    setAllConversations(getStoredConversations());
  }, []);

  useEffect(() => {
    refreshConversations();
  }, [conversation, activeTab, refreshConversations]);

  const searchResults: MessageSearchResult[] = React.useMemo(() => {
    if (!historySearch.trim()) return [];
    return searchAllMessages(historySearch);
  }, [historySearch, allConversations]);

  const handleExportSingleConversation = (conv: StoredConversation) => {
    const md = exportConversation(conv, 'markdown');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${conv.title.replace(/[^a-z0-9_-]/gi, '_') || 'conversation'}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportAllConversations = () => {
    const all = getStoredConversations();
    if (all.length === 0) return;
    const fullText = all
      .map(c => exportConversation(c, 'markdown'))
      .join('\n\n========================================\n\n');
    const blob = new Blob([fullText], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `maya_historical_conversations_${Date.now()}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  const [internalWorkflowMode, setInternalWorkflowMode] = useState<AgentWorkflowMode>('standard');
  const activeWorkflowMode = externalActiveWorkflowMode ?? internalWorkflowMode;
  const setActiveWorkflowMode = (mode: AgentWorkflowMode) => {
    setInternalWorkflowMode(mode);
    onWorkflowModeChange?.(mode);
  };

  const [internalResponseStyle, setInternalResponseStyle] = useState<ResponseStyleMode>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('maya_response_style') as ResponseStyleMode;
        if (stored && ['professional', 'warm', 'concise', 'all'].includes(stored)) {
          return stored;
        }
      } catch {}
    }
    return 'all';
  });
  const activeResponseStyle = externalActiveResponseStyle ?? internalResponseStyle;
  const setActiveResponseStyle = (style: ResponseStyleMode) => {
    setInternalResponseStyle(style);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('maya_response_style', style);
      } catch {}
    }
    onResponseStyleChange?.(style);
  };
  const [toggledChecklistItems, setToggledChecklistItems] = useState<Record<string, boolean>>({});
  const [researchTopic, setResearchTopic] = useState("");
  const [kbSearch, setKbSearch] = useState("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<'all' | 'personal' | 'professional' | 'spiritual'>('all');
  const [newInsightImportance, setNewInsightImportance] = useState<'low' | 'medium' | 'high'>('medium');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // User message history for Up/Down arrow key cycling (Terminal-style)
  const [userHistory, setUserHistory] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('maya_chat_history');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {}
    }
    return conversation.filter(m => m.role === 'user' && m.content.trim()).map(m => m.content.trim());
  });
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const tempDraftRef = useRef<string>('');
  const { toast } = useToast();
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [reportedIndex, setReportedIndex] = useState<number | null>(null);

  const handleReportMessage = async (text: string, idx: number) => {
    try {
      setReportedIndex(idx);
      await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messageId: `msg-${idx}`,
          content: text,
          reason: 'user_flagged_inappropriate_or_offensive',
          timestamp: new Date().toISOString(),
        }),
      });
      toast({
        title: "Response Reported",
        description: "Thank you for helping keep Sentaient safe. Our safety team reviews all flagged content within 24 hours.",
      });
    } catch {
      toast({
        title: "Report Recorded",
        description: "Thank you for reporting. This response has been flagged for safety review.",
      });
    }
  };

  const handleShareMessage = async (text: string) => {
    const shareData = {
      title: "Sentaient AI Advice",
      text: `"${text}"\n\n— via Sentaient 3D AI Companion`,
    };
    try {
      if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        await navigator.share(shareData);
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareData.text}\nhttps://sentaient.com`);
        toast({
          title: "Copied for Sharing",
          description: "Formatted advice copied to clipboard! Ready to paste into social media or messages.",
        });
      }
    } catch {
      // User cancelled share
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUri = event.target?.result as string;
      if (dataUri) {
        setAttachedImage(dataUri);
        toast({
          title: "Screenshot Attached",
          description: "Ready to decode subtext & draft replies!",
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCopyMessage = (text: string, idx: number) => {
    if (!text) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }
      setCopiedIndex(idx);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch (err) {
      console.warn("Failed to copy text:", err);
    }
  };

  // Sync conversation history into userHistory
  useEffect(() => {
    if (conversation && conversation.length > 0) {
      const pastUserMsgs = conversation
        .filter(m => m.role === 'user' && m.content && m.content.trim())
        .map(m => m.content.trim());
      if (pastUserMsgs.length > 0) {
        setUserHistory(prev => {
          const merged = [...prev];
          pastUserMsgs.forEach(m => {
            if (!merged.includes(m)) merged.push(m);
          });
          return merged;
        });
      }
    }
  }, [conversation]);

  // Persist userHistory in localStorage
  useEffect(() => {
    if (typeof window !== 'undefined' && userHistory.length > 0) {
      try {
        localStorage.setItem('maya_chat_history', JSON.stringify(userHistory.slice(-50)));
      } catch {}
    }
  }, [userHistory]);

  // Edge AI Worker
  const { isReady: aiReady, loadingProgress, redactPII, analyzeSentiment } = useTextAI();

  const interceptSendMessage = async (
    msg?: string,
    cameraImageUri?: string,
    mode?: AgentWorkflowMode,
    style?: ResponseStyleMode
  ) => {
    const rawText = msg ?? message;
    if (!rawText.trim() || isProcessing) return;

    // Immediately clear input field to prevent duplicate submits
    setMessage("");

    // Retain message in user history for cycling
    const trimmed = rawText.trim();
    setUserHistory(prev => (prev[prev.length - 1] === trimmed ? prev : [...prev, trimmed]));
    setHistoryIndex(-1);
    tempDraftRef.current = '';
    
    // 1. Sanitize text with DOMPurify against XSS
    let textToSend = rawText;
    try {
      textToSend = DOMPurify.sanitize(rawText) || rawText;
    } catch {
      textToSend = rawText;
    }
    
    // 2. Non-blocking local sentiment analysis & PII redaction
    let redactedText = textToSend;
    try {
      const sentiment = await analyzeSentiment(textToSend);
      if (sentiment && sentiment.length > 0) {
        window.dispatchEvent(new CustomEvent('local-sentiment', { detail: sentiment[0] }));
      }
      redactedText = (await redactPII(textToSend)) || textToSend;
    } catch {
      redactedText = textToSend;
    }
    
    handleSendMessage(redactedText, cameraImageUri, mode || activeWorkflowMode, style || activeResponseStyle);
  };

  // WebCam Vision State
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsCameraActive(true);
    } catch (err) {
      console.error("Camera access error:", err);
      alert("Could not access WebCam. Please check browser camera permissions.");
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const captureFrameAndSend = () => {
    if (!videoRef.current || !isCameraActive) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const frameDataUri = canvas.toDataURL("image/jpeg", 0.8);
      interceptSendMessage(`[WebCam Snapshot Analysis Request]: Kai, please look at what I'm showing you in my camera snapshot.`, frameDataUri);
    }
  };

  useEffect(() => {
    (window as any).captureActiveFrame = () => {
      if (!isCameraActive || !videoRef.current) return undefined;
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/jpeg", 0.8);
      }
      return undefined;
    };
    return () => {
      delete (window as any).captureActiveFrame;
    };
  }, [isCameraActive]);

  // New Insight Form State
  const [newInsightText, setNewInsightText] = useState("");
  const [newInsightCategory, setNewInsightCategory] = useState<'personal' | 'professional' | 'spiritual'>('personal');

  // Editing Insight State
  const [editingInsightId, setEditingInsightId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const [showMemoryGraph, setShowMemoryGraph] = useState(false);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState<Record<string, 'up' | 'down'>>({});

  const submitFeedback = async (traceId: string, score: number, type: 'up' | 'down') => {
    if (feedbackSubmitted[traceId]) return;
    try {
      const hostname = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
      await fetch(`http://${hostname}:3002/api/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trace_id: traceId, score })
      });
      setFeedbackSubmitted(prev => ({ ...prev, [traceId]: type }));
    } catch (err) {
      console.error("Failed to submit feedback", err);
    }
  };

  const exportTranscript = () => {
    if (conversation.length === 0) return;
    const content = conversation.map(m => `**${m.role === 'user' ? 'User' : 'Companion'}**: ${m.content}\n`).join('\n');
    const blob = new Blob([`# Conversation Transcript\n\n${content}`], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transcript_${new Date().toISOString().split('T')[0]}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportMemoryReport = () => {
    const kbSection = (knowledgeBase || []).map(f => `- **${f.name}** (${f.mimeType || 'Document'})`).join('\n');
    const insightsSection = (insights || []).map(i => `- [${i.category || 'general'}] ${i.content}`).join('\n');
    const text = `# Memory & Knowledge Base Report\n\n## Learned Insights\n${insightsSection || 'None'}\n\n## Knowledge Base Documents\n${kbSection || 'None'}\n`;
    const blob = new Blob([text], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `memory_report_${new Date().toISOString().split('T')[0]}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 800 * 1024) {
      alert("File is too large! Please upload files under 800KB to fit Firestore size limits.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64DataUri = reader.result as string;
      onUploadFile?.({
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        dataUri: base64DataUri,
        size: file.size
      });
    };
    reader.onerror = (err) => {
      console.error("Error reading file:", err);
    };
    reader.readAsDataURL(file);

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleRemoveFile = (id: string) => {
    onDeleteFile?.(id);
  };

  const handleAddInsight = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInsightText.trim()) return;

    onAddInsight?.(newInsightText.trim(), newInsightCategory, newInsightImportance);
    setNewInsightText("");
  };

  const handleRemoveInsight = (id: string) => {
    onDeleteInsight?.(id);
  };

  const startEditingInsight = (id: string, currentText: string) => {
    setEditingInsightId(id);
    setEditingContent(currentText);
  };

  const saveEditingInsight = (id: string) => {
    if (!editingContent.trim()) return;

    onUpdateInsight?.(id, editingContent.trim());
    setEditingInsightId(null);
  };

  // Helper to determine icon based on mime type
  const getFileIcon = (mime: string) => {
    if (mime.startsWith('audio/')) return <FileAudio className="w-5 h-5 text-emerald-400" />;
    if (mime.startsWith('video/')) return <FileVideo className="w-5 h-5 text-indigo-400" />;
    return <FileText className="w-5 h-5 text-cyan-400" />;
  };

  // Filter listings based on search text
  const filteredFiles = (knowledgeBase || []).filter(file => 
    file.name.toLowerCase().includes(kbSearch.toLowerCase())
  );

  const filteredInsights = (insights || []).filter(ins => {
    const matchesSearch = ins.content.toLowerCase().includes(kbSearch.toLowerCase()) ||
      ins.category.toLowerCase().includes(kbSearch.toLowerCase());
    const matchesFilter = selectedCategoryFilter === 'all' || ins.category === selectedCategoryFilter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="w-full md:w-96 bg-black/60 backdrop-blur-md border-t md:border-t-0 md:border-l border-cyan-400/30 flex flex-col shadow-2xl shadow-cyan-500/10 md:max-h-full flex-1">
      
      {/* Tabs bar */}
      <div className="flex border-b border-cyan-400/20 bg-slate-950/60 items-center">
        <button
          onClick={() => setActiveTab?.('chat')}
          className={cn(
            "flex-1 py-3 text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 border-b-2 transition-all duration-300",
            activeTab === 'chat'
              ? "text-cyan-400 border-cyan-400 bg-cyan-400/10"
              : "text-slate-400 border-transparent hover:text-cyan-300 hover:bg-white/5"
          )}
        >
          <Zap className="w-3.5 h-3.5" />
          Chat
        </button>
        <button
          onClick={() => {
            refreshConversations();
            setActiveTab?.('history');
          }}
          className={cn(
            "flex-1 py-3 text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 border-b-2 transition-all duration-300 relative",
            activeTab === 'history'
              ? "text-cyan-400 border-cyan-400 bg-cyan-400/10"
              : "text-slate-400 border-transparent hover:text-cyan-300 hover:bg-white/5"
          )}
        >
          <History className="w-3.5 h-3.5" />
          History
          {allConversations.length > 0 && (
            <span className="text-[10px] font-mono px-1.5 py-0.2 bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 rounded-full font-bold">
              {allConversations.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab?.('kb')}
          className={cn(
            "flex-1 py-3 text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 border-b-2 transition-all duration-300",
            activeTab === 'kb'
              ? "text-cyan-400 border-cyan-400 bg-cyan-400/10"
              : "text-slate-400 border-transparent hover:text-cyan-300 hover:bg-white/5"
          )}
        >
          <Database className="w-3.5 h-3.5" />
          Memory
        </button>
        {activeTab === 'chat' && conversation.length > 0 && (
          <div className="flex items-center border-l border-cyan-400/20">
            <button
              type="button"
              onClick={() => (onOpenExportModal ? onOpenExportModal() : exportTranscript())}
              title="Export conversation (Video, Audio, Transcript)"
              className="px-2.5 py-3 text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors"
              aria-label="Export conversation"
            >
              <Film className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={clearConversation}
              title="Clear current chat"
              className="px-2.5 py-3 text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
              aria-label="Clear chat"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        <button
          onClick={() => {
            if (onNewConversation) {
              onNewConversation();
            }
            setActiveTab?.('chat');
          }}
          title="Start a new conversation thread"
          className="px-3 py-3 text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/10 border-l border-cyan-400/20 transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {activeTab === 'chat' ? (
        // --- CHAT ROOM TAB ---
        <>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 scroll-smooth">
            {conversation.length === 0 && (
              <div className="text-center text-cyan-300 mt-8 px-4">
                <Zap className="w-12 h-12 mx-auto mb-4 text-cyan-400 animate-pulse" />
                <p className="text-lg font-medium mb-2 font-mono">Initiate Session</p>
                <p className="text-sm opacity-75">
                  Type a message or use voice input
                </p>
                <div className="mt-6 space-y-2 text-xs opacity-60 font-mono">
                  <p>⚡ Upfront Response Style: Professional, Warm, or Concise</p>
                  <p>🎙️ Real-time lip-synced audio</p>
                  <p>📁 Dynamic knowledge base integration</p>
                </div>
                {onProactiveCheckIn && (
                  <button
                    onClick={onProactiveCheckIn}
                    className="mt-6 px-4 py-2.5 bg-gradient-to-r from-amber-500/20 to-orange-500/20 hover:from-amber-500/30 hover:to-orange-500/30 border border-amber-400/30 rounded-xl text-amber-300 text-xs font-semibold flex items-center justify-center gap-2 mx-auto shadow-lg shadow-amber-500/10 transition-all duration-300"
                  >
                    <Sun className="w-4 h-4 text-amber-400 animate-pulse" />
                    Proactive Morning Check-In ☀️
                  </button>
                )}
                {onEngageBlindSpot && (
                  <button
                    onClick={onEngageBlindSpot}
                    className="mt-3 px-4 py-2.5 bg-gradient-to-r from-purple-500/20 to-fuchsia-500/20 hover:from-purple-500/30 hover:to-fuchsia-500/30 border border-purple-400/30 rounded-xl text-purple-300 text-xs font-semibold flex items-center justify-center gap-2 mx-auto shadow-lg shadow-purple-500/10 transition-all duration-300"
                  >
                    <Brain className="w-4 h-4 text-purple-400 animate-pulse" />
                    Engage Blind Spot Mode 👁️
                  </button>
                )}
                {onEngageDebateMode && (
                  <button
                    onClick={onEngageDebateMode}
                    className="mt-3 px-4 py-2.5 bg-gradient-to-r from-indigo-500/20 to-blue-500/20 hover:from-indigo-500/30 hover:to-blue-500/30 border border-indigo-400/30 rounded-xl text-indigo-300 text-xs font-semibold flex items-center justify-center gap-2 mx-auto shadow-lg shadow-indigo-500/10 transition-all duration-300"
                  >
                    <Users className="w-4 h-4 text-indigo-400 animate-pulse" />
                    Engage Multi-Agent Debate 🗣️
                  </button>
                )}
              </div>
            )}
            {conversation.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                } animate-fadeIn`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2 shadow-lg ${
                    msg.role === "user"
                      ? "bg-gradient-to-br from-cyan-500 to-teal-600 text-white shadow-cyan-500/20"
                      : "bg-gradient-to-br from-slate-900 to-slate-800 text-slate-100 shadow-slate-950/50 border border-cyan-400/20"
                  }`}
                >
                  {msg.role === "assistant" && msg.workflowMode && msg.workflowMode !== 'standard' && (
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 mb-2 rounded-full text-[10px] font-mono bg-cyan-500/20 border border-cyan-400/30 text-cyan-300">
                      <Sparkles className="w-2.5 h-2.5 text-cyan-400" />
                      <span className="capitalize">{msg.workflowMode.replace('_', ' ')} Mode</span>
                    </div>
                  )}
                  {(() => {
                    const parsed = msg.role === "assistant" ? parseMessageWithChecklist(msg.content) : null;
                    const handleClipTurn = onOpenContentStudio
                      ? () => {
                          const pair = idx > 0 && conversation[idx - 1]?.role === "user" ? [idx - 1, idx] : [idx];
                          onOpenContentStudio(currentConversationId || undefined, 'video_studio', pair);
                        }
                      : undefined;
                    if (!parsed) {
                      return (
                        <div className={chatTextSizeClass}>
                          <RichMessageContent
                            text={msg.content}
                            attachments={msg.attachments}
                            imageDataUri={msg.imageDataUri}
                            isLightTheme={false}
                            onClipVisual={handleClipTurn}
                          />
                        </div>
                      );
                    }

                    const completedCount = parsed.items.reduce((acc, item, itemIdx) => {
                      const key = `${idx}-${itemIdx}`;
                      const isChecked = toggledChecklistItems[key] !== undefined ? toggledChecklistItems[key] : item.initialChecked;
                      return acc + (isChecked ? 1 : 0);
                    }, 0);
                    const percent = Math.round((completedCount / parsed.items.length) * 100);

                    return (
                      <div>
                        {parsed.beforeText && (
                          <p className="text-sm leading-relaxed whitespace-pre-wrap mb-2.5">{parsed.beforeText}</p>
                        )}
                        <div className="my-2 bg-slate-950/80 border border-cyan-400/30 rounded-xl p-3 shadow-inner">
                          <div className="flex items-center justify-between pb-2 mb-2 border-b border-cyan-400/20">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
                              <CheckSquare className="w-4 h-4 text-cyan-400" />
                              <span>Action Plan Milestones</span>
                            </div>
                            <span className="text-[11px] font-mono text-cyan-200/90 font-medium">
                              {completedCount}/{parsed.items.length} done ({percent}%)
                            </span>
                          </div>
                          
                          <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden mb-2.5 border border-cyan-400/20">
                            <div 
                              className="bg-gradient-to-r from-cyan-400 to-emerald-400 h-1.5 rounded-full transition-all duration-300"
                              style={{ width: `${percent}%` }}
                            />
                          </div>

                          <div className="space-y-2">
                            {parsed.items.map((item, itemIdx) => {
                              const key = `${idx}-${itemIdx}`;
                              const isChecked = toggledChecklistItems[key] !== undefined ? toggledChecklistItems[key] : item.initialChecked;
                              return (
                                <div 
                                  key={itemIdx}
                                  className={cn(
                                    "p-2 rounded-lg border transition-all text-xs",
                                    isChecked 
                                      ? "bg-slate-900/40 border-emerald-500/30 text-slate-400" 
                                      : "bg-slate-900/80 border-cyan-400/20 text-slate-100 hover:border-cyan-400/40"
                                  )}
                                >
                                  <div className="flex items-start gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setToggledChecklistItems(prev => ({ ...prev, [key]: !isChecked }));
                                      }}
                                      className="mt-0.5 text-cyan-400 hover:text-cyan-300 transition-transform active:scale-90"
                                      title={isChecked ? "Mark incomplete" : "Mark complete"}
                                    >
                                      {isChecked ? (
                                        <CheckSquare className="w-4 h-4 text-emerald-400" />
                                      ) : (
                                        <Square className="w-4 h-4 text-cyan-400/80" />
                                      )}
                                    </button>
                                    <div className="flex-1 min-w-0">
                                      <span className={cn("font-medium select-none cursor-pointer", isChecked && "line-through text-slate-400")}>
                                        {item.title}
                                      </span>
                                      {item.sublines.length > 0 && (
                                        <div className="mt-1 space-y-0.5 pl-1.5 border-l border-cyan-400/20 text-[11px] text-slate-300/80">
                                          {item.sublines.map((sub, sIdx) => (
                                            <div key={sIdx} className="leading-snug">{sub}</div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                    {!isChecked && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          interceptSendMessage(`Let's work on: ${item.title}`);
                                        }}
                                        className="shrink-0 px-2 py-0.5 rounded bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-[10px] font-mono flex items-center gap-1 border border-cyan-400/30 transition-all hover:scale-105 active:scale-95"
                                        title="Tackle this milestone now"
                                      >
                                        <span>Execute</span>
                                        <ArrowRight className="w-2.5 h-2.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                        {parsed.afterText && (
                          <p className="text-sm leading-relaxed whitespace-pre-wrap mt-2">{parsed.afterText}</p>
                        )}
                      </div>
                    );
                  })()}
                  
                  <div className={cn("relative flex items-center justify-between gap-2 mt-2 pt-1.5 border-t text-[10px] select-none font-mono", msg.role === "user" ? "border-white/10 text-cyan-100/75" : "border-cyan-400/10 text-slate-400/80")}>
                    <div className="flex items-center gap-1 shrink-0">
                      <Clock className="w-2.5 h-2.5 opacity-60" />
                      <span>{formatMessageTimestamp(msg.timestamp)}</span>
                    </div>
                    <div className="flex items-center gap-1 flex-wrap justify-end">
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg.content, idx)}
                        className={cn(
                          "flex items-center gap-1 px-1.5 py-0.5 rounded transition-all hover:bg-white/15 active:scale-95",
                          copiedIndex === idx ? "text-emerald-400 font-semibold" : "opacity-75 hover:opacity-100"
                        )}
                        title="Copy message to clipboard"
                      >
                        {copiedIndex === idx ? <Check className="w-2.5 h-2.5 text-emerald-400" /> : <Copy className="w-2.5 h-2.5" />}
                        <span className="hidden sm:inline">{copiedIndex === idx ? "Copied" : "Copy"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleShareMessage(msg.content)}
                        className="flex items-center gap-1 px-1.5 py-0.5 rounded transition-all hover:bg-white/15 opacity-75 hover:opacity-100 active:scale-95 text-cyan-300"
                        title="Share advice to social media or messaging apps"
                      >
                        <Share2 className="w-2.5 h-2.5" />
                      </button>

                      {onOpenContentStudio && (
                        <button
                          type="button"
                          onClick={() => {
                            const pair = idx > 0 && conversation[idx - 1]?.role === "user" ? [idx - 1, idx] : [idx];
                            onOpenContentStudio(currentConversationId || undefined, 'video_studio', pair);
                          }}
                          className="flex items-center gap-1 px-1.5 py-0.5 rounded transition-all hover:bg-cyan-500/20 opacity-85 hover:opacity-100 active:scale-95 text-cyan-300"
                          title="Auto-edit this exchange & visuals into a social video"
                        >
                          <Film className="w-2.5 h-2.5" />
                        </button>
                      )}

                      {msg.role === "assistant" && (
                        <>
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => setOpenReframeIdx(openReframeIdx === idx ? null : idx)}
                              className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-800/70 hover:bg-cyan-500/20 text-slate-300 hover:text-cyan-200 border border-white/10 transition-colors"
                              title="Re-frame this reply in another style"
                            >
                              <span>Re-frame</span>
                              <ChevronDown className="w-2.5 h-2.5" />
                            </button>
                            {openReframeIdx === idx && (
                              <div className="absolute right-0 bottom-full mb-1.5 z-30 w-36 rounded-xl border border-cyan-400/35 bg-slate-950/95 p-1 shadow-2xl backdrop-blur-xl space-y-0.5">
                                {RESPONSE_STYLES.filter((s) => s.id !== 'all').map((s) => (
                                  <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => {
                                      setOpenReframeIdx(null);
                                      setActiveResponseStyle(s.id);
                                      interceptSendMessage(`Please give me the "${s.label}" version of your previous reply.`, undefined, undefined, s.id);
                                    }}
                                    className="w-full px-2 py-1 rounded-lg text-left text-[11px] text-slate-200 hover:bg-cyan-500/20 flex items-center gap-1.5"
                                  >
                                    <span>{s.icon}</span>
                                    <span>{s.label.split(' ')[0]}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>

                          {msg.trace_id && (
                            <>
                              <button
                                type="button"
                                onClick={() => submitFeedback(msg.trace_id!, 1, 'up')}
                                disabled={!!feedbackSubmitted[msg.trace_id!]}
                                className={cn("p-1 rounded hover:bg-cyan-500/20 transition-colors", feedbackSubmitted[msg.trace_id!] === 'up' ? "text-emerald-400" : "text-slate-500")}
                                aria-label="Helpful response"
                              >
                                <ThumbsUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => submitFeedback(msg.trace_id!, 0, 'down')}
                                disabled={!!feedbackSubmitted[msg.trace_id!]}
                                className={cn("p-1 rounded hover:bg-cyan-500/20 transition-colors", feedbackSubmitted[msg.trace_id!] === 'down' ? "text-rose-400" : "text-slate-500")}
                                aria-label="Unhelpful response"
                              >
                                <ThumbsDown className="w-3 h-3" />
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={async () => {
                              handleReportMessage(msg.content, idx);
                              await submitAiContentReport({
                                messageId: msg.trace_id || `msg_${idx}`,
                                reason: 'inappropriate_or_nsfw',
                                excerpt: msg.content,
                              });
                              toast({
                                title: 'AI Content Reported',
                                description: 'Thank you. This response has been flagged for safety review.',
                              });
                            }}
                            className={cn(
                              "flex items-center gap-1 px-1.5 py-0.5 rounded transition-all hover:bg-rose-500/20 active:scale-95",
                              reportedIndex === idx ? "text-amber-400 font-medium" : "text-slate-500 hover:text-rose-300"
                            )}
                            title="Report AI Content"
                            aria-label="Report AI Content"
                          >
                            <Flag className="w-2.5 h-2.5" />
                            {reportedIndex === idx && <span>Reported</span>}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {isProcessing && (
              <div className="flex justify-start animate-fadeIn">
                <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl px-4 py-3 border border-cyan-400/20">
                  <div className="flex gap-1">
                    <div
                      className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce"
                      style={{ animationDelay: "0ms" }}
                    />
                    <div
                      className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce"
                      style={{ animationDelay: "150ms" }}
                    />
                    <div
                      className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce"
                      style={{ animationDelay: "300ms" }}
                    />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-4 border-t border-cyan-400/30 bg-gradient-to-b from-transparent to-black/30">
            
            {/* Live WebCam Stream Preview */}
            <div className={cn("mb-3 relative rounded-xl overflow-hidden border border-cyan-400/30 bg-black/60 transition-all duration-300", isCameraActive ? "block" : "hidden")}>
              <video ref={videoRef} className="w-full h-36 object-cover rounded-xl" muted playsInline />
              <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm px-2.5 py-1 rounded-lg text-[10px] text-cyan-300 font-mono flex items-center gap-1.5 border border-cyan-400/20">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                Live WebCam Active
              </div>
              <button
                onClick={captureFrameAndSend}
                className="absolute bottom-2 right-2 bg-cyan-500 hover:bg-cyan-400 text-black px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-cyan-500/40 transition-all duration-300"
              >
                <Camera className="w-3.5 h-3.5" />
                Snap & Analyze 📷
              </button>
            </div>

            {voiceError && (
              <div className="mb-3 bg-rose-500/20 border border-rose-400/40 rounded-xl p-3 text-rose-300 text-sm">
                <div className="flex items-start gap-2">
                  <span className="text-lg pt-0.5">⚠️</span>
                  <div className="flex-1">
                    <p className="font-medium mb-1">Voice Input Error</p>
                    <p className="text-xs opacity-90">{voiceError}</p>
                    <button
                      onClick={() => setVoiceError("")}
                      className="text-xs underline mt-2 hover:text-rose-200"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            )}

            {!aiReady && loadingProgress && (
              <div className="mb-3 bg-cyan-500/10 border border-cyan-400/30 rounded-xl p-3 text-cyan-300 text-sm">
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs font-mono">
                    <span>Downloading Local AI Models...</span>
                    <span>{Math.round(loadingProgress.progress || 0)}%</span>
                  </div>
                  <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                    <div 
                      className="bg-cyan-400 h-1.5 rounded-full transition-all duration-300"
                      style={{ width: `${loadingProgress.progress || 0}%` }}
                    />
                  </div>
                  <p className="text-[10px] opacity-70 text-right mt-0.5">
                    {loadingProgress.file || "Initializing..."}
                  </p>
                </div>
              </div>
            )}

            {/* Active Roleplay Session Banner */}
            {activeRoleplayScenario && (
              <div className="mb-2.5 p-2.5 bg-gradient-to-r from-amber-950/80 via-slate-900 to-slate-950 border border-amber-400/40 rounded-xl flex items-center justify-between gap-2 text-xs shadow-lg shadow-amber-500/10">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-lg shrink-0">{activeRoleplayScenario.icon}</span>
                  <div className="min-w-0">
                    <span className="font-bold text-amber-300 block truncate">
                      {activeRoleplayScenario.title}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono truncate block">
                      {activeRoleplayScenario.opponentPersona.name} ({activeRoleplayScenario.opponentPersona.role})
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onEndRoleplaySession}
                  className="px-2.5 py-1 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-bold text-[11px] rounded-lg shadow-md transition-all active:scale-95 shrink-0"
                >
                  End &amp; Score
                </button>
              </div>
            )}

            {/* Row 1: Compact Mode, Style, Text Size & Categorized Apps Launcher */}
            <div className="relative flex items-center justify-between gap-1.5 mb-2 flex-wrap">
              {(showAppsMenu || showWorkflowMenu || showStyleMenu) && (
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => {
                    setShowAppsMenu(false);
                    setShowWorkflowMenu(false);
                    setShowStyleMenu(false);
                  }}
                  aria-hidden="true"
                />
              )}

              <div className="flex items-center gap-1.5 flex-wrap">
                {/* Workflow Mode Popover */}
                <div className="relative">
                  <button
                    type="button"
                    data-testid="maya-chat-workflow-btn"
                    onClick={() => {
                      setShowWorkflowMenu((v) => !v);
                      setShowStyleMenu(false);
                      setShowAppsMenu(false);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/85 hover:bg-slate-800 border border-cyan-400/25 text-[11px] font-medium text-cyan-200 transition cursor-pointer"
                    title="Choose Agentic Workflow"
                  >
                    <span>{WORKFLOW_MODES.find((m) => m.id === activeWorkflowMode)?.icon || '✨'}</span>
                    <span className="max-w-[92px] truncate">{WORKFLOW_MODES.find((m) => m.id === activeWorkflowMode)?.label || 'Mode'}</span>
                    <ChevronDown className="w-3 h-3 opacity-70" />
                  </button>
                  {showWorkflowMenu && (
                    <div className="absolute left-0 bottom-full mb-2 z-30 w-60 rounded-2xl border border-cyan-400/35 bg-slate-950/95 p-1.5 shadow-2xl backdrop-blur-xl space-y-0.5 max-h-64 overflow-y-auto">
                      <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-cyan-300/75 font-bold">
                        Agentic Workflow
                      </div>
                      {WORKFLOW_MODES.map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => {
                            setActiveWorkflowMode(mode.id);
                            setShowWorkflowMenu(false);
                          }}
                          className={cn(
                            "w-full text-left px-2.5 py-1.5 rounded-xl text-xs flex items-start gap-2 transition cursor-pointer",
                            activeWorkflowMode === mode.id
                              ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40"
                              : "text-slate-300 hover:bg-slate-800/80"
                          )}
                        >
                          <span className="shrink-0 mt-0.5">{mode.icon}</span>
                          <div className="min-w-0">
                            <div className="font-semibold leading-tight">{mode.label}</div>
                            <div className="text-[10px] text-slate-400 leading-snug">{mode.desc}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Response Style Popover */}
                <div className="relative">
                  <button
                    type="button"
                    data-testid="maya-chat-style-btn"
                    onClick={() => {
                      setShowStyleMenu((v) => !v);
                      setShowWorkflowMenu(false);
                      setShowAppsMenu(false);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/85 hover:bg-slate-800 border border-white/15 text-[11px] font-medium text-slate-200 transition cursor-pointer"
                    title="Choose Response Style"
                  >
                    <span>{RESPONSE_STYLES.find((s) => s.id === activeResponseStyle)?.icon || '💬'}</span>
                    <span>{RESPONSE_STYLES.find((s) => s.id === activeResponseStyle)?.label.split(' ')[0] || 'Style'}</span>
                    <ChevronDown className="w-3 h-3 opacity-70" />
                  </button>
                  {showStyleMenu && (
                    <div className="absolute left-0 bottom-full mb-2 z-30 w-52 rounded-2xl border border-cyan-400/35 bg-slate-950/95 p-1.5 shadow-2xl backdrop-blur-xl space-y-0.5">
                      <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-cyan-300/75 font-bold">
                        Response Style
                      </div>
                      {RESPONSE_STYLES.map((style) => (
                        <button
                          key={style.id}
                          type="button"
                          onClick={() => {
                            setActiveResponseStyle(style.id);
                            setShowStyleMenu(false);
                          }}
                          className={cn(
                            "w-full text-left px-2.5 py-1.5 rounded-xl text-xs flex items-center gap-2 transition cursor-pointer",
                            activeResponseStyle === style.id
                              ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 font-semibold"
                              : "text-slate-300 hover:bg-slate-800/80"
                          )}
                        >
                          <span>{style.icon}</span>
                          <span>{style.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Apps & Modes Categorized Launcher */}
                <div className="relative">
                  <button
                    type="button"
                    data-testid="maya-chat-apps-btn"
                    onClick={() => {
                      setShowAppsMenu((v) => !v);
                      setShowWorkflowMenu(false);
                      setShowStyleMenu(false);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition cursor-pointer",
                      showAppsMenu
                        ? "bg-cyan-500 text-slate-950 border-cyan-300"
                        : "bg-slate-900/85 hover:bg-slate-800 border-white/15 text-slate-200"
                    )}
                    title="Open specialized modes, coaching & studio tools"
                  >
                    <LayoutGrid className="w-3 h-3" />
                    <span>Apps</span>
                  </button>
                  {showAppsMenu && (
                    <div
                      data-testid="maya-chat-apps-popover"
                      className="absolute left-0 sm:left-auto sm:right-0 bottom-full mb-2 z-30 w-72 max-w-[90vw] max-h-80 overflow-y-auto rounded-2xl border border-cyan-400/35 bg-slate-950/95 p-3 shadow-2xl backdrop-blur-xl space-y-3"
                    >
                      {[
                        {
                          title: 'Coaching & Growth',
                          items: [
                            onEngageBlindSpot && { label: 'Blind Spot', icon: '👁️', onClick: onEngageBlindSpot },
                            onProactiveCheckIn && { label: 'Check-In', icon: '☀️', onClick: onProactiveCheckIn },
                            onOpenRoleplay && { label: 'Rehearse', icon: '🎯', onClick: onOpenRoleplay },
                            onOpenCrisisSimulator && { label: 'Crisis Sim', icon: '🔥', onClick: onOpenCrisisSimulator },
                            onOpenSocraticTutor && { label: 'Tutor', icon: '🧠', onClick: onOpenSocraticTutor },
                            onOpenBreathwork && { label: 'Breathwork', icon: '🫁', onClick: onOpenBreathwork },
                          ].filter(Boolean) as { label: string; icon: string; onClick: () => void }[],
                        },
                        {
                          title: 'Media & Creation',
                          items: [
                            onOpenTheatre && { label: 'Theatre', icon: '🎭', onClick: onOpenTheatre },
                            onOpenPodcast && { label: 'Podcast', icon: '📻', onClick: onOpenPodcast },
                            onOpenViralReel && { label: 'Viral Reel', icon: '📱', onClick: onOpenViralReel },
                            onOpenVTuber && { label: 'VTuber', icon: '📡', onClick: onOpenVTuber },
                          ].filter(Boolean) as { label: string; icon: string; onClick: () => void }[],
                        },
                        {
                          title: 'Live & Multi-Agent',
                          items: [
                            onEngageDebateMode && { label: 'Debate', icon: '🗣️', onClick: onEngageDebateMode },
                            onOpenPanel && { label: '3D Panel', icon: '🦈', onClick: onOpenPanel },
                            onOpenVocalCoach && { label: 'Vocal Coach', icon: '🎙️', onClick: onOpenVocalCoach },
                            onOpenVisionMirror && { label: 'Vision Mirror', icon: '🪞', onClick: onOpenVisionMirror },
                            onOpenImmersion && { label: 'Language', icon: '🌐', onClick: onOpenImmersion },
                          ].filter(Boolean) as { label: string; icon: string; onClick: () => void }[],
                        },
                        {
                          title: 'Workspace & Tools',
                          items: [
                            onOpenWhiteboard && { label: 'Whiteboard', icon: '🎨', onClick: onOpenWhiteboard },
                            onOpenMeetingCopilot && { label: 'Meeting', icon: '🛡️', onClick: onOpenMeetingCopilot },
                            onOpenConcierge && { label: 'Web Widget', icon: '🌐', onClick: onOpenConcierge },
                            onOpenDigitalTwin && { label: 'Digital Twin', icon: '🧬', onClick: onOpenDigitalTwin },
                            onOpenDesktopVision && { label: 'Vision OS', icon: '💻', onClick: onOpenDesktopVision },
                          ].filter(Boolean) as { label: string; icon: string; onClick: () => void }[],
                        },
                      ]
                        .filter((g) => g.items.length > 0)
                        .map((group) => (
                          <div key={group.title} className="space-y-1.5">
                            <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-300/75 font-bold px-1">
                              {group.title}
                            </div>
                            <div className="grid grid-cols-2 gap-1">
                              {group.items.map((item) => (
                                <button
                                  key={item.label}
                                  type="button"
                                  onClick={() => {
                                    setShowAppsMenu(false);
                                    item.onClick();
                                  }}
                                  className="px-2 py-1.5 rounded-xl bg-slate-900/90 hover:bg-cyan-500/20 border border-white/10 hover:border-cyan-400/40 text-left text-[11px] font-medium text-slate-200 flex items-center gap-1.5 transition cursor-pointer"
                                >
                                  <span>{item.icon}</span>
                                  <span className="truncate">{item.label}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Persisted Chat Text Size Switcher (S / M / L) */}
              <div
                data-testid="maya-chat-text-size-control"
                role="group"
                aria-label="Chat Text Size"
                className="inline-flex items-center rounded-lg bg-slate-900/85 border border-white/10 p-0.5 text-[10px] font-mono"
              >
                {(['xs', 'sm', 'md'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => updateChatTextSize(sz)}
                    title={`Chat text size: ${sz === 'xs' ? 'Compact' : sz === 'sm' ? 'Standard' : 'Large'}`}
                    className={cn(
                      "px-1.5 py-0.5 rounded transition cursor-pointer",
                      chatTextSize === sz
                        ? "bg-cyan-500/30 text-cyan-200 font-bold"
                        : "text-slate-400 hover:text-white"
                    )}
                  >
                    {sz === 'xs' ? 'S' : sz === 'sm' ? 'M' : 'L'}
                  </button>
                ))}
              </div>
            </div>

            {/* Attached Screenshot Preview */}
            {attachedImage && (
              <div className="mb-2 p-2 rounded-xl bg-slate-900 border border-cyan-400/40 flex items-center justify-between gap-3 animate-fadeIn">
                <div className="flex items-center gap-2">
                  <img src={attachedImage} alt="Screenshot" className="w-10 h-10 object-cover rounded-lg border border-cyan-400/30 shrink-0" />
                  <div>
                    <span className="text-xs font-bold text-cyan-300 block">Screenshot Attached</span>
                    <span className="text-[10px] text-slate-400">Ready to decode subtext &amp; draft replies</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const prompt = "Please analyze this screenshot of a message/email. 1. Identify the sender, platform, and key points. 2. Decode the unspoken subtext and emotional tone. 3. Suggest 3 distinct replies: Professional & Direct, Warm & Collaborative, and Concise & Minimal.";
                      interceptSendMessage(prompt, attachedImage);
                      setAttachedImage(null);
                    }}
                    className="px-3 py-1 bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 font-bold text-xs rounded-lg shadow-md hover:scale-105 active:scale-95 transition-all"
                  >
                    Analyze &amp; Draft Replies ✨
                  </button>
                  <button
                    type="button"
                    onClick={() => setAttachedImage(null)}
                    className="p-1 text-slate-400 hover:text-white rounded"
                    title="Remove attachment"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Row 2: Unified Multimodal Input Capsule */}
            <div className="flex items-center gap-1.5 bg-slate-900/85 border border-cyan-400/30 rounded-2xl p-1.5 focus-within:border-cyan-400 focus-within:shadow-lg focus-within:shadow-cyan-500/15 transition-all">
              <button
                type="button"
                onClick={isCameraActive ? stopCamera : startCamera}
                title={isCameraActive ? "Turn Off WebCam" : "Enable WebCam Vision"}
                className={cn(
                  "p-1.5 rounded-xl transition-all flex items-center justify-center shrink-0 cursor-pointer",
                  isCameraActive
                    ? "bg-rose-500/20 text-rose-300"
                    : "text-slate-400 hover:text-cyan-300 hover:bg-white/5"
                )}
              >
                {isCameraActive ? <VideoOff className="w-4 h-4 text-rose-400" /> : <Video className="w-4 h-4" />}
              </button>

              <label
                title="Upload or drop screenshot of message/email"
                className="p-1.5 rounded-xl text-slate-400 hover:text-cyan-300 hover:bg-white/5 transition-all flex items-center justify-center cursor-pointer shrink-0"
              >
                <ImageIcon className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>

              <input
                type="text"
                value={message}
                onPaste={(e) => {
                  const items = e.clipboardData?.items;
                  if (items) {
                    for (let i = 0; i < items.length; i++) {
                      if (items[i].type.startsWith("image/")) {
                        const file = items[i].getAsFile();
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (evt) => {
                            const dataUri = evt.target?.result as string;
                            if (dataUri) {
                              setAttachedImage(dataUri);
                              toast({
                                title: "Screenshot Pasted",
                                description: "Ready to decode subtext & draft replies!",
                              });
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                      }
                    }
                  }
                }}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (historyIndex !== -1) {
                    setHistoryIndex(-1);
                  }
                }}
                placeholder={
                  activeResponseStyle === 'professional'
                    ? "Message Maya (Professional)..."
                    : activeResponseStyle === 'warm'
                    ? "Message Maya (Warm)..."
                    : activeResponseStyle === 'concise'
                    ? "Message Maya (Concise)..."
                    : "Message Maya..."
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !isProcessing) {
                    e.preventDefault();
                    interceptSendMessage();
                  } else if (e.key === "ArrowUp") {
                    if (userHistory.length === 0) return;
                    e.preventDefault();
                    if (historyIndex === -1) {
                      tempDraftRef.current = message;
                      const nextIdx = userHistory.length - 1;
                      setHistoryIndex(nextIdx);
                      setMessage(userHistory[nextIdx]);
                    } else if (historyIndex > 0) {
                      const nextIdx = historyIndex - 1;
                      setHistoryIndex(nextIdx);
                      setMessage(userHistory[nextIdx]);
                    }
                  } else if (e.key === "ArrowDown") {
                    if (historyIndex === -1) return;
                    e.preventDefault();
                    if (historyIndex < userHistory.length - 1) {
                      const nextIdx = historyIndex + 1;
                      setHistoryIndex(nextIdx);
                      setMessage(userHistory[nextIdx]);
                    } else {
                      setHistoryIndex(-1);
                      setMessage(tempDraftRef.current);
                    }
                  }
                }}
                disabled={isProcessing}
                className={cn(
                  "flex-1 min-w-0 bg-transparent px-1.5 py-1 text-white placeholder-slate-400 focus:outline-none disabled:opacity-50",
                  chatTextSizeClass
                )}
              />

              <button
                type="button"
                onClick={toggleListening}
                disabled={isProcessing}
                className={cn(
                  "rounded-xl flex items-center justify-center gap-1.5 transition-all font-medium disabled:opacity-50 disabled:cursor-not-allowed shrink-0 cursor-pointer",
                  isTranscribing
                    ? "px-2.5 py-1.5 bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs"
                    : isListening
                    ? "px-2.5 py-1.5 bg-gradient-to-r from-rose-500 to-pink-600 text-white text-xs shadow-lg shadow-rose-500/30"
                    : "p-1.5 text-cyan-300 hover:bg-cyan-500/15"
                )}
                title={isListening ? "Finish and send voice message" : "Voice Input (Push-to-Talk)"}
                aria-label={isListening ? "Stop listening and send" : "Start voice input"}
              >
                {isTranscribing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-300" />
                    <span className="hidden sm:inline">…</span>
                  </>
                ) : isListening ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                    <Mic className="w-3.5 h-3.5" />
                    <span
                      className="inline-block h-1.5 bg-white/90 rounded-full transition-all duration-75"
                      style={{ width: `${Math.max(4, Math.round(micLevel * 22))}px` }}
                    />
                  </>
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => interceptSendMessage()}
                disabled={isProcessing || !message.trim()}
                className="bg-gradient-to-br from-cyan-500 to-teal-600 hover:from-cyan-400 hover:to-teal-500 text-white p-1.5 rounded-xl transition-all shadow-md shadow-cyan-500/25 disabled:opacity-40 disabled:cursor-not-allowed shrink-0 cursor-pointer"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </>
      ) : activeTab === 'history' ? (
        // --- HISTORICAL CONVERSATIONS & MESSAGES TAB ---
        <div className="flex-1 flex flex-col min-h-0 bg-slate-950/30 overflow-hidden">
          {/* Top Search & Actions Bar */}
          <div className="p-3 border-b border-cyan-400/20 space-y-2.5 bg-slate-950/60">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search all historical messages..."
                  className="w-full pl-9 pr-8 py-2 bg-slate-900/90 border border-cyan-400/30 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:border-cyan-400 font-mono transition-all"
                />
                {historySearch && (
                  <button
                    onClick={() => setHistorySearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                onClick={() => {
                  if (onNewConversation) onNewConversation();
                  setActiveTab?.('chat');
                }}
                className="px-3 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-xl text-xs font-bold font-mono flex items-center gap-1.5 shadow-md shadow-cyan-500/20 transition-all flex-shrink-0"
                title="Start a new conversation thread"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New</span>
              </button>
            </div>

            {/* Quick Stats, History Toggle & Bulk Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-mono px-0.5">
              <div className="flex items-center gap-2">
                <span>
                  {historySearch.trim()
                    ? `Found ${searchResults.length} matching message${searchResults.length === 1 ? '' : 's'}`
                    : `${allConversations.length} conversation${allConversations.length === 1 ? '' : 's'} saved`}
                </span>
                <button
                  type="button"
                  data-testid="chat-history-toggle"
                  onClick={() => {
                    const next = !historyEnabled;
                    setInternalHistoryEnabled(next);
                    setConversationHistoryEnabled(next);
                    onToggleHistoryEnabled?.(next);
                  }}
                  className={cn(
                    "px-2 py-0.5 rounded-md border text-[10px] font-bold transition-colors",
                    historyEnabled
                      ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-300"
                      : "bg-amber-500/15 border-amber-400/40 text-amber-300"
                  )}
                  title="Toggle automatic conversation history saving"
                >
                  Save: {historyEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
              <div className="flex items-center gap-2">
                {onOpenContentStudio && (
                  <button
                    type="button"
                    onClick={() => onOpenContentStudio(undefined, 'notifications')}
                    className="text-emerald-300 hover:text-emerald-200 flex items-center gap-1 transition-colors font-bold"
                    title="Open Content Creation Studio"
                  >
                    <Sparkles className="w-3 h-3" />
                    Studio{promisingContentCount > 0 ? ` (${promisingContentCount})` : ''}
                  </button>
                )}
                {allConversations.length > 0 && !historySearch && (
                  <>
                    <button
                      onClick={() => handleExportAllConversations()}
                      className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors"
                      title="Export all conversations as a Markdown file"
                    >
                      <Download className="w-3 h-3" />
                      Export All
                    </button>
                    <span className="text-slate-600">•</span>
                    <button
                      onClick={() => {
                        if (confirm("Are you sure you want to clear all conversation history? This cannot be undone.")) {
                          clearAllStoredConversations();
                          refreshConversations();
                          if (onNewConversation) onNewConversation();
                        }
                      }}
                      className="text-rose-400 hover:text-rose-300 flex items-center gap-1 transition-colors"
                      title="Clear all conversation history"
                    >
                      <Trash2 className="w-3 h-3" />
                      Clear
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Body: Search Results or Conversation List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {historySearch.trim() ? (
              // Search Results Mode
              searchResults.length === 0 ? (
                <div className="text-center py-12 text-slate-400 space-y-2">
                  <Search className="w-8 h-8 mx-auto text-slate-600" />
                  <p className="text-xs font-mono">No messages matched "{historySearch}"</p>
                  <p className="text-[11px] text-slate-500">Try searching for keywords like advice, respond, meeting, or plan</p>
                </div>
              ) : (
                searchResults.map((res, idx) => (
                  <div
                    key={`${res.conversationId}-${res.messageIndex}-${idx}`}
                    onClick={() => {
                      if (onSelectConversation) {
                        onSelectConversation(res.conversationId);
                      }
                      setActiveTab?.('chat');
                    }}
                    className="p-3 bg-slate-900/70 hover:bg-slate-900 border border-cyan-400/20 hover:border-cyan-400/50 rounded-xl cursor-pointer transition-all space-y-1.5 group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
                        <span className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors truncate max-w-[200px]">
                          {res.conversationTitle}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {formatMessageTimestamp(res.timestamp)}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-300 bg-slate-950/50 p-2 rounded-lg border border-white/5 font-sans leading-relaxed">
                      <span className="text-cyan-400 font-mono font-semibold mr-1.5">
                        {res.message.role === 'user' ? 'You:' : 'Kai:'}
                      </span>
                      {res.matchSnippet}
                    </div>
                    <div className="flex items-center justify-end text-[10px] text-cyan-400 font-mono opacity-0 group-hover:opacity-100 transition-opacity">
                      Click to jump to conversation →
                    </div>
                  </div>
                ))
              )
            ) : allConversations.length === 0 ? (
              // Empty State
              <div className="text-center py-12 px-4 space-y-4 text-slate-400">
                <History className="w-12 h-12 mx-auto text-cyan-400/60 animate-pulse" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-white font-mono">No Historical Conversations Yet</p>
                  <p className="text-xs text-slate-400 leading-relaxed max-w-xs mx-auto">
                    Every message and conversation session you have with Kai is automatically tracked and saved here for you to pull up anytime.
                  </p>
                </div>
                <button
                  onClick={() => {
                    if (onNewConversation) onNewConversation();
                    setActiveTab?.('chat');
                  }}
                  className="px-4 py-2 bg-cyan-500/20 border border-cyan-400/40 hover:bg-cyan-500/30 text-cyan-300 rounded-xl text-xs font-bold font-mono transition-all inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Start a Conversation
                </button>
              </div>
            ) : (
              // Conversations List Mode
              allConversations.map((conv) => {
                const isActive = conv.id === currentConversationId;
                const lastMsg = conv.messages && conv.messages.length > 0 ? conv.messages[conv.messages.length - 1] : null;
                const isEditing = editingConvId === conv.id;
                const contentEval = evaluateConversationForContent(conv);

                return (
                  <div
                    key={conv.id}
                    className={cn(
                      "p-3 rounded-xl border transition-all duration-200 space-y-2 group",
                      isActive
                        ? "bg-cyan-950/40 border-cyan-400/60 shadow-md shadow-cyan-500/10"
                        : "bg-slate-900/60 border-slate-800/80 hover:bg-slate-900 hover:border-cyan-400/30"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              value={editingTitleText}
                              onChange={(e) => setEditingTitleText(e.target.value)}
                              className="w-full px-2 py-1 bg-slate-950 border border-cyan-400 rounded text-xs text-white font-mono focus:outline-none"
                              autoFocus
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  updateConversationTitle(conv.id, editingTitleText);
                                  setEditingConvId(null);
                                  refreshConversations();
                                  onRenameConversation?.(conv.id, editingTitleText);
                                } else if (e.key === 'Escape') {
                                  setEditingConvId(null);
                                }
                              }}
                            />
                            <button
                              onClick={() => {
                                updateConversationTitle(conv.id, editingTitleText);
                                setEditingConvId(null);
                                refreshConversations();
                                onRenameConversation?.(conv.id, editingTitleText);
                              }}
                              className="p-1 hover:text-emerald-400 text-slate-400"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingConvId(null)}
                              className="p-1 hover:text-rose-400 text-slate-400"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            {conv.pinned && (
                              <Pin className="w-3 h-3 text-amber-400 fill-amber-400 flex-shrink-0" />
                            )}
                            <h4
                              onClick={() => {
                                if (onSelectConversation) onSelectConversation(conv.id);
                                setActiveTab?.('chat');
                              }}
                              className="text-xs font-bold text-white hover:text-cyan-300 transition-colors truncate cursor-pointer font-sans"
                            >
                              {conv.title || 'Untitled Conversation'}
                            </h4>
                            {isActive && (
                              <span className="text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-400/30 px-1.5 py-0.2 rounded flex-shrink-0">
                                Active
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Header Actions */}
                      <div className="flex items-center gap-1 opacity-75 group-hover:opacity-100 transition-opacity flex-shrink-0">
                        {contentEval.isPromising && (
                          <span
                            title={contentEval.flagReason}
                            className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[9px] font-mono font-bold mr-0.5"
                          >
                            ★ {contentEval.overallScore}
                          </span>
                        )}
                        {onOpenContentStudio && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenContentStudio(conv.id, 'publisher');
                            }}
                            title="Publish to Social, Website, Blog, Email or SMS"
                            className="p-1 text-cyan-400 hover:text-cyan-200 transition-colors"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            togglePinConversation(conv.id);
                            refreshConversations();
                          }}
                          title={conv.pinned ? "Unpin conversation" : "Pin conversation to top"}
                          className="p-1 text-slate-400 hover:text-amber-400 transition-colors"
                        >
                          <Pin className={cn("w-3.5 h-3.5", conv.pinned && "fill-amber-400 text-amber-400")} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingConvId(conv.id);
                            setEditingTitleText(conv.title);
                          }}
                          title="Rename conversation"
                          className="p-1 text-slate-400 hover:text-cyan-300 transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleExportSingleConversation(conv);
                          }}
                          title="Download Markdown transcript"
                          className="p-1 text-slate-400 hover:text-cyan-300 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm(`Delete "${conv.title}"?`)) {
                              deleteStoredConversation(conv.id);
                              refreshConversations();
                              onDeleteConversation?.(conv.id);
                            }
                          }}
                          title="Delete conversation"
                          className="p-1 text-slate-400 hover:text-rose-400 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Preview of last message */}
                    {lastMsg && (
                      <p
                        onClick={() => {
                          if (onSelectConversation) onSelectConversation(conv.id);
                          setActiveTab?.('chat');
                        }}
                        className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed cursor-pointer hover:text-slate-300 transition-colors"
                      >
                        <span className="text-cyan-400/80 font-mono mr-1">
                          {lastMsg.role === 'user' ? 'You:' : 'Kai:'}
                        </span>
                        {lastMsg.content}
                      </p>
                    )}

                    {/* Card Footer */}
                    <div className="flex items-center justify-between pt-1 border-t border-white/5 text-[10px] text-slate-400 font-mono">
                      <span>{formatMessageTimestamp(conv.updatedAt || conv.createdAt)}</span>
                      <div className="flex items-center gap-2">
                        <span className="bg-slate-800/80 px-1.5 py-0.5 rounded text-slate-300 border border-slate-700">
                          {conv.messages.length} msg{conv.messages.length === 1 ? '' : 's'}
                        </span>
                        <button
                          onClick={() => {
                            if (onSelectConversation) onSelectConversation(conv.id);
                            setActiveTab?.('chat');
                          }}
                          className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-0.5"
                        >
                          Open →
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        // --- KNOWLEDGE BASE & MEMORY TAB ---
        <div className="flex-1 flex flex-col min-h-0 bg-slate-950/20 p-4 space-y-4 overflow-y-auto">
          
          {/* Deep Research & Analytics Scoring Engine */}
          {onDeepResearch && (
            <div className="bg-gradient-to-br from-cyan-950/60 via-slate-900/90 to-purple-950/50 border border-cyan-400/30 rounded-xl p-3.5 space-y-2.5 shadow-lg shadow-cyan-500/5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5 font-mono">
                  <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
                  Deep Research & Analytics Engine
                </h3>
                {lastResearchDossier && (
                  <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2 py-0.5 rounded-full font-bold">
                    Score: {lastResearchDossier.overallAnalyticsScore}/100
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Research any topic (e.g., <strong>Buddhism</strong>), download the highest-scoring scholarly & philosophical sources into KB, and equip Maya to speak eloquently with wisdom, insights, data, and quotes.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!researchTopic.trim() || isResearching) return;
                  onDeepResearch(researchTopic.trim());
                  setResearchTopic("");
                }}
                className="flex gap-1.5"
              >
                <input
                  type="text"
                  value={researchTopic}
                  onChange={(e) => setResearchTopic(e.target.value)}
                  placeholder="e.g. Buddhism, Stoicism, Quantum Physics..."
                  disabled={isResearching}
                  className="flex-1 bg-slate-950/80 border border-cyan-400/30 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="submit"
                  disabled={isResearching || !researchTopic.trim()}
                  className="bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 disabled:opacity-50 transition-all"
                >
                  {isResearching ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Scoring...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      Research
                    </>
                  )}
                </button>
              </form>

              {lastResearchDossier && (
                <div className="bg-slate-950/80 border border-cyan-400/20 rounded-lg p-2.5 space-y-2 text-[11px]">
                  <div className="flex items-center justify-between text-cyan-300 font-mono font-bold">
                    <span>📚 Dossier: {lastResearchDossier.topic}</span>
                    <span>{lastResearchDossier.sourcesAnalyzed} Sources Ranked</span>
                  </div>
                  <p className="text-slate-300 line-clamp-2 text-[10px]">
                    {lastResearchDossier.eloquentSynthesis?.executiveOverview}
                  </p>
                  {lastResearchDossier.topSources?.[0]?.scores && (
                    <div className="grid grid-cols-4 gap-1 pt-1 border-t border-cyan-400/10 text-[9px] font-mono text-center">
                      <div className="bg-slate-900/90 rounded p-1">
                        <div className="text-slate-400">Auth</div>
                        <div className="text-cyan-300 font-bold">{lastResearchDossier.topSources[0].scores.authority}</div>
                      </div>
                      <div className="bg-slate-900/90 rounded p-1">
                        <div className="text-slate-400">Depth</div>
                        <div className="text-teal-300 font-bold">{lastResearchDossier.topSources[0].scores.depth}</div>
                      </div>
                      <div className="bg-slate-900/90 rounded p-1">
                        <div className="text-slate-400">Wisdom</div>
                        <div className="text-purple-300 font-bold">{lastResearchDossier.topSources[0].scores.wisdomDensity}</div>
                      </div>
                      <div className="bg-slate-900/90 rounded p-1">
                        <div className="text-slate-400">Quotes</div>
                        <div className="text-amber-300 font-bold">{lastResearchDossier.topSources[0].scores.dataAndQuotes}</div>
                      </div>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const blob = new Blob([lastResearchDossier.markdownDocument || ""], { type: "text/markdown" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `Maya_Research_Dossier_${lastResearchDossier.topic.replace(/\s+/g, "_")}_Score_${lastResearchDossier.overallAnalyticsScore}.md`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="w-full py-1.5 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/30 rounded text-cyan-300 font-mono text-[10px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Download className="w-3 h-3" />
                    Download Full Scored Dossier (.MD)
                  </button>
                </div>
              )}
            </div>
          )}

          {/* KB Q&A & Search Input */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-cyan-400/50" />
              <input
                type="text"
                value={kbSearch}
                onChange={(e) => setKbSearch(e.target.value)}
                placeholder="Search documents & insights..."
                className="w-full bg-slate-900/60 border border-cyan-400/20 rounded-xl pl-9 pr-4 py-2 text-sm text-white placeholder-cyan-300/30 focus:outline-none focus:border-cyan-400/50 transition-all duration-300"
              />
            </div>
            <button
              onClick={exportMemoryReport}
              title="Export Memory & KB Report"
              className="px-3 py-2 bg-slate-800 border border-slate-700 hover:bg-slate-700 text-cyan-300 rounded-xl transition-all duration-300 text-xs font-medium flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              Report
            </button>
          </div>

          {/* Upload Documents Zone */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5 font-mono">
              <Upload className="w-3.5 h-3.5" />
              Upload to Knowledge Base
            </h3>
            
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="border border-dashed border-cyan-400/30 hover:border-cyan-400/60 rounded-xl p-4 text-center cursor-pointer bg-cyan-400/5 hover:bg-cyan-400/10 transition-all duration-300 group"
            >
              <Upload className="w-6 h-6 mx-auto mb-2 text-cyan-400/60 group-hover:text-cyan-400 group-hover:scale-110 transition-all duration-300" />
              <p className="text-xs text-slate-300 font-medium">Drag & drop or click to upload</p>
              <p className="text-[10px] text-cyan-400/50 mt-1 font-mono">PDF, TXT, Audio, Video (Max 800KB)</p>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept=".txt,.pdf,audio/*,video/*"
                className="hidden"
              />
            </div>

            {/* Documents List */}
            {filteredFiles.length > 0 ? (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {filteredFiles.map((file) => (
                  <div 
                    key={file.id} 
                    className="flex items-center justify-between p-2 bg-slate-900/80 border border-cyan-400/10 rounded-lg text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      {getFileIcon(file.mimeType)}
                      <span className="truncate text-slate-200 font-mono" title={file.name}>
                        {file.name}
                      </span>
                    </div>
                    <button
                      onClick={() => handleRemoveFile(file.id)}
                      className="text-slate-500 hover:text-rose-400 p-1 transition-colors duration-200"
                      title="Remove file"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              kbSearch && (
                <p className="text-[11px] text-slate-500 text-center font-mono">No matching documents</p>
              )
            )}
          </div>

          {/* AI Memory Logs / Insights */}
          <div className="space-y-3 flex-1 flex flex-col min-h-0 border-t border-cyan-400/10 pt-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5 font-mono">
                  <Brain className="w-3.5 h-3.5 text-cyan-400" />
                  AI Memory Logs
                </h3>
                <button
                  onClick={() => setShowMemoryGraph(!showMemoryGraph)}
                  className="px-2 py-0.5 text-[10px] bg-cyan-500/20 text-cyan-300 rounded border border-cyan-500/30 hover:bg-cyan-500/40"
                >
                  {showMemoryGraph ? "Hide Graph" : "View Graph"}
                </button>
              </div>
              
              {onClearAllInsights && (insights?.length || 0) > 0 && (
                <button
                  onClick={onClearAllInsights}
                  className="text-[10px] text-rose-400 hover:text-rose-300 font-bold border border-rose-400/30 rounded-lg px-2 py-0.5 bg-rose-500/5 transition-all"
                >
                  Clear All
                </button>
              )}
            </div>

            {showMemoryGraph && (
              <div className="w-full mt-2 mb-2 h-64 border border-cyan-400/20 rounded-lg overflow-hidden bg-slate-950">
                <MemoryGraph />
              </div>
            )}

            {/* Memory Matrix Stats */}
            <div className="grid grid-cols-4 gap-1 text-[9px] font-mono bg-slate-900/60 p-2 rounded-xl border border-cyan-400/10">
              <div className="text-center">
                <div className="text-slate-400">Total</div>
                <div className="font-bold text-white text-xs mt-0.5">{(insights?.length || 0)}</div>
              </div>
              <div className="text-center border-l border-cyan-400/10">
                <div className="text-rose-400">Pers</div>
                <div className="font-bold text-white text-xs mt-0.5">{(insights || []).filter(i => i.category === 'personal').length}</div>
              </div>
              <div className="text-center border-l border-cyan-400/10">
                <div className="text-cyan-400">Work</div>
                <div className="font-bold text-white text-xs mt-0.5">{(insights || []).filter(i => i.category === 'professional').length}</div>
              </div>
              <div className="text-center border-l border-cyan-400/10">
                <div className="text-purple-400">Spirit</div>
                <div className="font-bold text-white text-xs mt-0.5">{(insights || []).filter(i => i.category === 'spiritual').length}</div>
              </div>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex gap-1 bg-slate-900/80 p-0.5 rounded-lg border border-cyan-400/10 text-[9px] font-bold font-mono">
              {[
                { id: 'all', label: 'ALL' },
                { id: 'personal', label: 'PERS' },
                { id: 'professional', label: 'WORK' },
                { id: 'spiritual', label: 'SPIR' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setSelectedCategoryFilter(tab.id as any)}
                  className={cn("flex-1 py-1 rounded transition-all",
                    selectedCategoryFilter === tab.id
                      ? 'bg-cyan-500 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-white'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Add Custom Insight Form */}
            <form onSubmit={handleAddInsight} className="flex gap-1.5">
              <input
                type="text"
                value={newInsightText}
                onChange={(e) => setNewInsightText(e.target.value)}
                placeholder="Log a custom memory..."
                className="flex-1 bg-slate-900/50 border border-cyan-400/20 rounded-lg px-2.5 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400/40"
              />
              <select
                value={newInsightCategory}
                onChange={(e: any) => setNewInsightCategory(e.target.value)}
                className="bg-slate-900/50 border border-cyan-400/20 rounded-lg text-slate-300 text-[10px] px-1 focus:outline-none focus:border-cyan-400/40 font-mono"
              >
                <option value="personal">Personal</option>
                <option value="professional">Work</option>
                <option value="spiritual">Spirit</option>
              </select>
              <select
                value={newInsightImportance}
                onChange={(e: any) => setNewInsightImportance(e.target.value)}
                className="bg-slate-900/50 border border-cyan-400/20 rounded-lg text-slate-300 text-[10px] px-1 focus:outline-none focus:border-cyan-400/40 font-mono"
              >
                <option value="low">Low</option>
                <option value="medium">Med</option>
                <option value="high">High</option>
              </select>
              <button
                type="submit"
                className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 p-1.5 rounded-lg transition-colors duration-200"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </form>

            {/* Insights list */}
            {filteredInsights.length > 0 ? (
              <div className="flex-1 overflow-y-auto pr-1 space-y-2 min-h-0">
                {filteredInsights.map((ins) => (
                  <div 
                    key={ins.id}
                    className="p-2.5 bg-slate-900/80 border border-cyan-400/10 rounded-xl space-y-1.5 relative group"
                  >
                    {/* Category Label */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className={cn(
                          "text-[9px] font-bold px-1.5 py-0.5 rounded font-mono uppercase tracking-wider",
                          ins.category === 'personal' && "bg-rose-500/10 text-rose-400 border border-rose-500/20",
                          ins.category === 'professional' && "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20",
                          ins.category === 'spiritual' && "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                        )}>
                          {ins.category}
                        </span>
                        
                        <span className={cn(
                          "text-[8px] font-bold px-1 py-0.2 rounded font-mono uppercase",
                          ins.importance === 'high' && "bg-rose-500/20 text-rose-400",
                          ins.importance === 'low' && "bg-slate-800 text-slate-400",
                          (!ins.importance || ins.importance === 'medium') && "bg-cyan-500/20 text-cyan-300"
                        )}>
                          {ins.importance || 'medium'}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-1">
                        {editingInsightId !== ins.id && (
                          <button
                            onClick={() => startEditingInsight(ins.id, ins.content)}
                            className="text-slate-500 hover:text-cyan-400 p-0.5"
                            title="Edit memory"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          onClick={() => handleRemoveInsight(ins.id)}
                          className="text-slate-500 hover:text-rose-400 p-0.5"
                          title="Delete memory"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Content Display/Editor */}
                    {editingInsightId === ins.id ? (
                      <div className="flex gap-1.5 items-end">
                        <textarea
                          value={editingContent}
                          onChange={(e) => setEditingContent(e.target.value)}
                          rows={2}
                          className="flex-1 bg-slate-950 border border-cyan-400/40 rounded-lg p-1.5 text-xs text-white focus:outline-none"
                        />
                        <div className="flex flex-col gap-1">
                          <button
                            onClick={() => saveEditingInsight(ins.id)}
                            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 p-1 rounded"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => setEditingInsightId(null)}
                            className="bg-slate-800 hover:bg-slate-700 text-slate-300 p-1 rounded"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-300 leading-relaxed font-mono">
                        {ins.content}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center border border-slate-900 rounded-xl p-4 text-center">
                <p className="text-xs text-slate-500 font-mono">
                  {kbSearch ? "No matching memory logs" : "AI memory log is currently empty. Start chatting, and Kai will log notes about you!"}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatPanel;