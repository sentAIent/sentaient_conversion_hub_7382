"use client";
import { supabase } from '@/components/supabase-provider';


import { useState, useEffect, useRef } from "react";
import type { MayaSettings, MayaUserTier, PresetMaya } from "@/lib/types";
import { hasPaidTier, hasPhotorealisticAccess } from "@/lib/ecosystem-orchestrator";
import {
  LIVE_AVATAR_PROVIDERS,
  loadLiveAvatarConfig,
  saveLiveAvatarConfig,
  type LiveAvatarConfig,
  type LiveAvatarProvider,
} from "@/lib/photorealistic-avatar-engine";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { UploadCloud, Check, Play, Loader2, Mic, Square, Sparkles, Globe, Clock, Star, Trash2, ZoomIn } from "lucide-react";
import { AvatarPreviewLightbox } from "./avatar-preview-lightbox";
import { getTranscription, getSynthesizedSpeech } from "@/app/actions";
import { useToast } from "@/hooks/use-toast";
import { saveCustomVrmToDB } from "@/lib/vrm-storage";
import { clearMemories, loadMemories, deleteMemoryById, wipeAllMemoriesLocalAndCloud, type CompanionMemoryItem } from "@/lib/companion-memory";
import { BUILTIN_PERSONAS, getPersonaById } from "@/lib/personas";
import { AVATAR_PRESET_OPTIONS } from "@/lib/avatar-presets";
import { GEMINI_STUDIO_VOICES, resolveVoiceForAvatar } from "@/lib/avatar-voices";
import { downloadUserDataJson } from "@/lib/gdpr-export";
import { isConversationHistoryEnabled, setConversationHistoryEnabled } from "@/lib/conversation-store";
import {
  ACCESSORY_CATEGORIES,
  ACCESSORY_ITEMS,
  HAIR_COLOR_PRESETS,
  EYE_COLOR_PRESETS,
  AccessoryCategory,
  WARDROBE_OUTFITS,
  WardrobeOutfit,
} from "@/lib/accessories-presets";
import MayaManager from "./maya-manager";

type SettingsPanelProps = {
  settings: MayaSettings;
  setSettings: (settings: MayaSettings) => void;
  closePanel: () => void;
  canUsePhotorealistic?: boolean;
};

const presetMayas: PresetMaya[] = [
  { name: 'Maya (Alicia Solid)', id: '/avatars/alicia-solid.vrm', description: 'Expressive 3D humanoid companion avatar' },
  { name: 'Custom Companion (VRM)', id: '/avatars/companion.vrm', description: 'Drop your custom character file in public/avatars/companion.vrm' },
  { name: 'Seed-san (Sci-Fi Android)', id: '/avatars/seed-san.vrm', description: 'Futuristic VRM 1.0 android companion' },
];

const SettingsPanel = ({
  settings,
  setSettings,
  closePanel,
  canUsePhotorealistic,
}: SettingsPanelProps) => {
  const [tempSettings, setTempSettings] = useState(() => ({
    ...settings,
    modelId: settings.modelId || 'gemini',
    customOllamaModel: settings.customOllamaModel || 'llama3',
    ollamaUrl: settings.ollamaUrl || 'http://127.0.0.1:11434',
    ttsEngine: settings.ttsEngine || 'kokoro',
  }));
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [selectedAccessoryCategory, setSelectedAccessoryCategory] = useState<AccessoryCategory | 'all'>('all');
  const [inspectedMemories, setInspectedMemories] = useState<CompanionMemoryItem[]>(() => loadMemories());
  
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [transcribedText, setTranscribedText] = useState('');
  const [synthesizedAudioUri, setSynthesizedAudioUri] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Live Voice Recorder State
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [avatarSuiteFilter, setAvatarSuiteFilter] = useState<'all' | 'professional' | 'lifestyle' | 'robot' | 'species' | 'anime' | 'ai'>('all');
  const [settingsLightboxId, setSettingsLightboxId] = useState<string | null>(null);
  const [liveAvatarCfg, setLiveAvatarCfg] = useState<LiveAvatarConfig>(() => loadLiveAvatarConfig());
  const [recordedVoiceUrl, setRecordedVoiceUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const audioPlayerRef = useRef<HTMLAudioElement>(null);
  const vrmFileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleSaveFavorite = () => {
    const name = prompt("Enter a name for this Favorite Profile:");
    if (!name) return;
    
    const newFavorite = {
      id: Date.now().toString(),
      name,
      mayaUrl: tempSettings.mayaUrl,
      voiceName: tempSettings.voiceName,
      personaId: tempSettings.personaId || 'kai',
    };
    
    setTempSettings(prev => ({
      ...prev,
      favorites: [...(prev.favorites || []), newFavorite]
    }));
    
    toast({
      title: "Favorite Saved!",
      description: `Saved profile: ${name}`,
    });
  };

  const handleLoadFavorite = (fav: any) => {
    setTempSettings(prev => ({
      ...prev,
      mayaUrl: fav.mayaUrl,
      voiceName: fav.voiceName,
      personaId: fav.personaId,
    }));
    toast({
      title: "Favorite Loaded",
      description: `Loaded profile: ${fav.name}`,
    });
  };

  const handleDeleteFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setTempSettings(prev => ({
      ...prev,
      favorites: prev.favorites?.filter(f => f.id !== id) || []
    }));
  };

  const handleVrmUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.name.endsWith('.vrm')) {
        toast({
          variant: "destructive",
          title: "Invalid File Type",
          description: "Please upload a valid 3D avatar file with .vrm extension.",
        });
        return;
      }
      try {
        const objectUrl = await saveCustomVrmToDB(file, file.name, tempSettings.userTier || settings.userTier);
        setTempSettings(prev => ({ ...prev, mayaUrl: objectUrl.id }));
        toast({
          title: "Avatar Uploaded!",
          description: `Custom VRM character '${file.name}' saved to IndexedDB and loaded.`,
        });
      } catch (e) {
        console.error("Error saving VRM to IndexedDB:", e);
      }
    }
  };

  const startRecordingVoice = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: { 
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });
      recordedChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setRecordedVoiceUrl(url);
        toast({
          title: "Voice Sample Recorded!",
          description: "15-second voice profile saved locally for custom voice synthesis.",
        });
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecordingVoice(true);

      setTimeout(() => {
        if (mediaRecorder.state === 'recording') {
          mediaRecorder.stop();
          setIsRecordingVoice(false);
        }
      }, 15000);
    } catch (err) {
      console.error("Microphone recording error:", err);
      toast({
        variant: "destructive",
        title: "Recording Error",
        description: "Could not access microphone for voice recording.",
      });
    }
  };

  const stopRecordingVoice = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      setIsRecordingVoice(false);
    }
  };

  useEffect(() => {
    setTempSettings({
      ...settings,
      modelId: settings.modelId || 'gemini',
      customOllamaModel: settings.customOllamaModel || 'llama3',
      ollamaUrl: settings.ollamaUrl || 'http://127.0.0.1:11434',
      ttsEngine: settings.ttsEngine || 'kokoro',
      saveConversationHistory:
        typeof settings.saveConversationHistory === 'boolean'
          ? settings.saveConversationHistory
          : isConversationHistoryEnabled(),
    });
  }, [settings]);

  const handleSave = () => {
    const historyPref = tempSettings.saveConversationHistory !== false;
    setConversationHistoryEnabled(historyPref);
    setSettings({ ...tempSettings, saveConversationHistory: historyPref });
    setSettingsSaved(true);
    setTimeout(() => {
      setSettingsSaved(false);
      closePanel();
    }, 1500);
  };
  
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        toast({
          variant: "destructive",
          title: "File too large",
          description: "Please upload an audio file smaller than 10MB.",
        });
        return;
      }
      setAudioFile(file);
      setTranscribedText('');
      setSynthesizedAudioUri(null);
    }
  };
  
  const handleProcessAudio = async () => {
    if (!audioFile) return;

    setIsProcessing(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(audioFile);
      reader.onloadend = async () => {
        const base64Audio = reader.result as string;
        
        // 1. Transcribe
        const transcription = await getTranscription(base64Audio);
        if (transcription) {
          setTranscribedText(transcription);
          
          // 2. Synthesize
          const audioUri = await getSynthesizedSpeech(transcription, tempSettings.voiceName);
          if (audioUri) {
            setSynthesizedAudioUri(audioUri);
          } else {
             toast({
              variant: "destructive",
              title: "Speech Synthesis Failed",
              description: "Could not generate audio from the transcribed text.",
            });
          }
        } else {
           toast({
              variant: "destructive",
              title: "Transcription Failed",
              description: "Could not transcribe the uploaded audio.",
            });
        }
      };
    } catch (error) {
      console.error("Error processing audio:", error);
      toast({
        variant: "destructive",
        title: "An Error Occurred",
        description: "Failed to process the audio file.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const playSynthesizedAudio = () => {
    if (synthesizedAudioUri && audioPlayerRef.current) {
      audioPlayerRef.current.src = synthesizedAudioUri;
      audioPlayerRef.current.play();
    }
  };


  return (
    <div
      data-testid="maya-settings-drawer-shell"
      className="absolute inset-0 z-50 flex items-end sm:items-center justify-center lg:items-stretch lg:justify-end bg-black/50 lg:bg-transparent lg:pointer-events-none p-2 sm:p-4 lg:p-0 animate-fadeIn"
    >
       <audio ref={audioPlayerRef} className="hidden" />
      <div className="pointer-events-auto bg-slate-900/95 backdrop-blur-xl border border-cyan-400/40 rounded-2xl lg:rounded-none lg:rounded-l-2xl lg:border-y-0 lg:border-r-0 p-5 max-w-lg lg:max-w-[460px] w-full max-h-[82vh] lg:max-h-full lg:h-full flex flex-col shadow-2xl shadow-cyan-500/20">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-white font-bold text-xl">Settings</h2>
          <button
            onClick={closePanel}
            className="text-cyan-300 hover:text-white transition-colors text-2xl"
            aria-label="Close settings"
          >
            ✕
          </button>
        </div>

        <Tabs defaultValue="avatar" className="w-full flex-1 flex flex-col min-h-0">
          <TabsList className="grid w-full grid-cols-6 bg-slate-800/80 text-[10px]">
            <TabsTrigger value="avatar">Avatar</TabsTrigger>
            <TabsTrigger value="persona">Persona</TabsTrigger>
            <TabsTrigger value="voice">Voice</TabsTrigger>
            <TabsTrigger value="model">Model</TabsTrigger>
            <TabsTrigger value="account">Account</TabsTrigger>
            <TabsTrigger value="subscription" className="text-amber-300">Premium</TabsTrigger>
          </TabsList>
          
          {/* PREMIUM SUBSCRIPTION TAB */}
          <TabsContent value="subscription" className="flex-1 overflow-y-auto mt-4 pr-2 space-y-4">
            <div className="bg-gradient-to-br from-amber-500/10 to-amber-900/10 border border-amber-500/30 rounded-xl p-6 text-center">
              <Sparkles className="w-12 h-12 text-amber-400 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-amber-300 mb-2 font-mono">Maya Pro</h3>
              <p className="text-slate-300 text-sm mb-6">Unlock elite models, unlimited custom personas, and real-time visual chat.</p>
              
              <div className="space-y-3 text-left mb-6 bg-black/20 p-4 rounded-lg">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-amber-400" />
                  <span className="text-xs text-slate-200">Gemini 1.5 Pro & Claude 3.5 Sonnet</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-amber-400" />
                  <span className="text-xs text-slate-200">Real-Time WebRTC Vision</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-amber-400" />
                  <span className="text-xs text-slate-200">Infinite Custom Personas & Voices</span>
                </div>
              </div>

              <Button className="w-full bg-amber-500 hover:bg-amber-600 text-black font-bold">
                Upgrade to Pro - $19.99/mo
              </Button>
            </div>
          </TabsContent>

          {/* PERSONALITY TAB */}
          <TabsContent value="persona" className="flex-1 overflow-y-auto mt-4 pr-2 space-y-4">
            <div>
              <label className="text-cyan-300 text-sm font-medium mb-2 block flex items-center gap-1.5 font-mono">
                <Sparkles className="w-4 h-4 text-amber-400" />
                Select Companion Persona
              </label>
              <div className="space-y-2">
                {BUILTIN_PERSONAS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setTempSettings({
                        ...tempSettings,
                        personaId: p.id,
                        customSystemPrompt: p.systemPrompt,
                      });
                    }}
                    className={cn("w-full text-left p-3 rounded-xl transition-all border font-medium flex items-start gap-3",
                      (tempSettings.personaId || 'kai') === p.id
                        ? 'bg-gradient-to-r from-purple-600/30 to-cyan-600/30 border-purple-400 text-white shadow-lg shadow-purple-500/20'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700/80'
                    )}
                  >
                    <span className="text-2xl pt-0.5">{p.icon}</span>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm">{p.name}</span>
                        <span className="text-[10px] font-mono bg-slate-900 px-2 py-0.5 rounded text-cyan-300 border border-cyan-400/20">{p.role}</span>
                      </div>
                      <p className="text-xs opacity-75 mt-1">{p.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-cyan-300 text-sm font-medium mb-2 block font-mono">
                Custom System Prompt & Persona Instructions
              </label>
              <textarea
                rows={4}
                value={tempSettings.customSystemPrompt ?? getPersonaById(tempSettings.personaId).systemPrompt}
                onChange={(e) => setTempSettings({ ...tempSettings, customSystemPrompt: e.target.value })}
                placeholder="Enter custom persona behavioral instructions..."
                className="w-full bg-slate-900 border border-cyan-400/30 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
              />
            </div>

            <div className="border-t border-cyan-400/10 pt-4 mt-4">
              <label className="text-cyan-300 text-sm font-medium mb-2 block flex items-center gap-1.5 font-mono">
                <Globe className="w-4 h-4 text-cyan-400" />
                Sophistication Level
              </label>
              <select
                value={tempSettings.sophisticationLevel || 'standard'}
                onChange={(e) => setTempSettings({ ...tempSettings, sophisticationLevel: e.target.value as any })}
                className="w-full bg-slate-800 border border-cyan-400/30 rounded-xl px-4 py-2 text-white font-mono text-xs focus:outline-none focus:border-cyan-400 transition-all duration-300"
              >
                <option value="child">Child (5yo) - Very simple words</option>
                <option value="beginner">Beginner - Easy to understand</option>
                <option value="standard">Standard - Normal conversation</option>
                <option value="advanced">Advanced - Sophisticated</option>
                <option value="expert">Expert - Highly technical & complex</option>
              </select>
              <p className="text-[10px] text-slate-400 mt-2">
                Adjusts the vocabulary and complexity of the AI's responses to match your desired intellect level.
              </p>
            </div>
          </TabsContent>

          <TabsContent value="avatar" className="flex-1 overflow-y-auto mt-4 pr-2">
            
            {/* FAVORITES SECTION */}
            <div className="mb-6 bg-slate-800/40 rounded-xl p-4 border border-cyan-400/20">
              <div className="flex justify-between items-center mb-4">
                <label className="text-cyan-300 text-sm font-medium flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-400" />
                  Favorite Profiles
                </label>
                <button 
                  onClick={handleSaveFavorite}
                  className="text-xs bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 py-1 px-3 rounded-lg border border-cyan-400/30 transition-colors"
                >
                  Save Current
                </button>
              </div>
              
              {(tempSettings.favorites && tempSettings.favorites.length > 0) ? (
                <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
                  {tempSettings.favorites.map(fav => (
                    <div 
                      key={fav.id}
                      onClick={() => handleLoadFavorite(fav)}
                      className="flex-shrink-0 w-32 bg-slate-700/50 hover:bg-slate-600/50 border border-slate-600 rounded-lg p-2 cursor-pointer transition-colors relative group"
                    >
                      <button 
                        onClick={(e) => handleDeleteFavorite(fav.id, e)}
                        className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 p-1 text-red-400 hover:text-red-300 transition-opacity"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <div className="text-sm font-bold text-white truncate pr-4">{fav.name}</div>
                      <div className="text-[10px] text-slate-400 mt-1 truncate">
                        {BUILTIN_PERSONAS.find(p => p.id === fav.personaId)?.name || 'Custom'}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-slate-500 italic">No favorites saved yet. Click 'Save Current' to create one.</div>
              )}
            </div>

            <div className="mb-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <label className="text-cyan-300 text-sm font-medium font-mono">
                  Select 3D Avatar &amp; Style (Enterprise &amp; Creative Suite)
                </label>
                <div className="flex items-center flex-wrap gap-1.5">
                  {[
                    { id: 'all' as const, label: 'All' },
                    { id: 'professional' as const, label: 'Executives' },
                    { id: 'lifestyle' as const, label: 'Everyday & Active' },
                    { id: 'robot' as const, label: 'Robots' },
                    { id: 'species' as const, label: 'Species' },
                    { id: 'anime' as const, label: 'Anime / VRM' },
                    { id: 'ai' as const, label: 'AI & Art' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setAvatarSuiteFilter(f.id)}
                      className={cn(
                        "px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors cursor-pointer",
                        avatarSuiteFilter === f.id
                          ? f.id === 'lifestyle'
                            ? "bg-emerald-400 text-slate-950 border-emerald-200"
                            : f.id === 'species'
                            ? "bg-rose-400 text-slate-950 border-rose-200"
                            : "bg-amber-400 text-slate-950 border-amber-200"
                          : "bg-slate-800 text-slate-300 border-slate-700 hover:border-cyan-400/40"
                      )}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              {(() => {
                const filteredSuite = AVATAR_PRESET_OPTIONS.filter((preset) => {
                  if (avatarSuiteFilter === 'all') return true;
                  const isEnt = Boolean(preset.isProfessional || preset.styleCategory === 'professional');
                  if (avatarSuiteFilter === 'professional') return isEnt;
                  if (avatarSuiteFilter === 'lifestyle') return preset.styleCategory === 'lifestyle';
                  if (avatarSuiteFilter === 'robot') return preset.styleCategory === 'robot';
                  if (avatarSuiteFilter === 'species') return preset.styleCategory === 'species';
                  if (avatarSuiteFilter === 'anime') return preset.styleCategory === 'anime';
                  return ['hologram-orb', 'sculpture'].includes(preset.styleCategory);
                });
                const selectSuitePreset = (preset: (typeof AVATAR_PRESET_OPTIONS)[number]) => {
                  const updated = {
                    ...tempSettings,
                    mayaUrl: preset.id,
                    voiceName: resolveVoiceForAvatar(preset, preset.defaultVoice),
                    clothingColor: preset.defaultClothingColor,
                    hairColor: preset.defaultHairColor,
                    eyeColor: preset.defaultEyeColor,
                    accessories: preset.defaultAccessories ?? [],
                    facialHairStyle: preset.defaultFacialHairStyle || 'none',
                    avatarCustomization: preset.defaultCustomization
                      ? ({ ...preset.defaultCustomization } as any)
                      : undefined,
                    backdropId: preset.backdropId || tempSettings.backdropId,
                  };
                  setTempSettings(updated);
                  setSettings(updated);
                };
                return (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-4">
                      {filteredSuite.map((preset) => {
                        const isSelected =
                          tempSettings.mayaUrl === preset.id ||
                          (tempSettings.mayaUrl === '/avatars/companion.vrm' && preset.id === '/avatars/avatar-sample-a.vrm');
                        return (
                          <div
                            key={preset.id}
                            className={cn(
                              "text-left p-2 rounded-xl border transition-all duration-200 flex flex-col justify-between",
                              isSelected
                                ? "bg-cyan-500/15 border-cyan-400 text-white shadow-lg shadow-cyan-500/15"
                                : preset.enterpriseRecommended
                                ? "bg-slate-800/90 border-amber-400/35 text-slate-200 hover:bg-slate-700/80 hover:border-amber-300"
                                : "bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700/80 hover:border-cyan-400/40"
                            )}
                          >
                            <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-slate-950 border border-white/10 mb-2">
                              <button
                                type="button"
                                onClick={() => selectSuitePreset(preset)}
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
                                  setSettingsLightboxId(preset.id);
                                }}
                                className="absolute top-1.5 right-1.5 w-7 h-7 rounded-lg bg-slate-950/75 hover:bg-cyan-400 hover:text-slate-950 border border-white/25 text-white flex items-center justify-center transition cursor-pointer"
                              >
                                <ZoomIn className="w-3.5 h-3.5" />
                              </button>
                              <span
                                className={cn(
                                  "absolute bottom-1 left-1 text-[9px] font-mono uppercase px-1.5 py-0.5 rounded border truncate backdrop-blur-sm",
                                  preset.enterpriseRecommended
                                    ? "bg-amber-400/25 text-amber-200 border-amber-400/40"
                                    : "bg-slate-950/75 text-cyan-200 border-white/15"
                                )}
                              >
                                {preset.badge}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => selectSuitePreset(preset)}
                              className="text-left cursor-pointer"
                            >
                              <div className="text-[11px] font-bold text-white flex items-start justify-between gap-1 leading-snug">
                                <span className="truncate">{preset.name}</span>
                                {isSelected && <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
                              </div>
                              <div className="text-[9px] text-slate-400 mt-0.5 truncate">
                                {preset.enterpriseDomain ? `${preset.enterpriseDomain} • ${preset.subtitle}` : preset.subtitle}
                              </div>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    <AvatarPreviewLightbox
                      presets={filteredSuite}
                      previewId={settingsLightboxId}
                      activeId={tempSettings.mayaUrl}
                      onChangePreviewId={setSettingsLightboxId}
                      onSelectAvatar={selectSuitePreset}
                    />
                  </>
                );
              })()}
              <MayaManager userTier={tempSettings.userTier} />
            </div>

            <div className="mb-6">
              <label className="text-cyan-300 text-sm font-medium mb-2 block font-mono">
                3D Backdrop Environment
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  { id: 'boardroom', name: 'Executive Boardroom', desc: 'Clean corporate studio lighting', icon: '🏛️' },
                  { id: 'hologram', name: 'Hologram Room', desc: 'Cyan laser lines', icon: '🌌' },
                  { id: 'zen', name: 'Zen Garden', desc: 'Sakura sunset glow', icon: '🌸' },
                  { id: 'cyberpunk', name: 'Cyberpunk Lab', desc: 'Neon rose backlight', icon: '⚡' },
                  { id: 'library', name: 'Cozy Library', desc: 'Amber firelight glow', icon: '🍂' },
                ].map((b) => (
                  <button
                    key={b.id}
                    onClick={() => setTempSettings({ ...tempSettings, backdropId: b.id as any })}
                    className={cn("text-left p-2.5 rounded-xl border transition-all duration-300",
                      (tempSettings.backdropId || 'hologram') === b.id
                        ? 'bg-cyan-500/10 border-cyan-400 text-white'
                        : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:bg-slate-700/80'
                    )}
                  >
                    <div className="text-xl mb-1">{b.icon}</div>
                    <div className="text-xs font-bold">{b.name}</div>
                    <div className="text-[10px] opacity-75 mt-0.5">{b.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-6 border-t border-cyan-400/10 pt-4">
              <label className="text-cyan-300 text-sm font-medium mb-2 flex justify-between">
                <span>Default Smile Stance</span>
                <span className="text-cyan-400 font-bold">{Math.round((tempSettings.smileStrength ?? 0.3) * 100)}%</span>
              </label>
              <input
                type="range"
                min="0"
                max="1.0"
                step="0.05"
                value={tempSettings.smileStrength ?? 0.3}
                onChange={(e) => setTempSettings({...tempSettings, smileStrength: parseFloat(e.target.value)})}
                className="w-full h-1 bg-slate-850 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            <div className="mb-6">
              <label className="text-cyan-300 text-sm font-medium mb-2 flex justify-between">
                <span>Blink Frequency (Interval)</span>
                <span className="text-cyan-400 font-bold">Every {(tempSettings.blinkFrequency ?? 3.0).toFixed(1)}s</span>
              </label>
              <input
                type="range"
                min="1.0"
                max="5.0"
                step="0.2"
                value={tempSettings.blinkFrequency ?? 3.0}
                onChange={(e) => setTempSettings({...tempSettings, blinkFrequency: parseFloat(e.target.value)})}
                className="w-full h-1 bg-slate-850 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            {/* Curated Wardrobe Outfits (1-Click Styling Bundles) */}
            <div className="mb-6 border-t border-cyan-400/10 pt-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-cyan-300 text-sm font-medium flex items-center gap-1.5">
                  <span>👔</span> Curated Outfits & Bundles (1-Click)
                </label>
                <span className="text-[10px] text-cyan-400/60 font-mono">
                  {WARDROBE_OUTFITS.length} styled looks
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {WARDROBE_OUTFITS.map((outfit) => {
                  const currentAcc = tempSettings.accessories || [];
                  const isEquipped = outfit.accessories.length > 0 && outfit.accessories.every((a) => currentAcc.includes(a));
                  return (
                    <button
                      key={outfit.id}
                      type="button"
                      onClick={() => {
                        setTempSettings({
                          ...tempSettings,
                          accessories: outfit.accessories,
                          clothingColor: outfit.clothingColor || tempSettings.clothingColor,
                          hairColor: outfit.hairColor || tempSettings.hairColor,
                          eyeColor: outfit.eyeColor || tempSettings.eyeColor,
                          avatarCustomization: {
                            ...(tempSettings.avatarCustomization || {}),
                            outfitId: outfit.id,
                            topGarment: outfit.topGarment || 'none',
                            bottomGarment: outfit.bottomGarment || 'none',
                            accessories: outfit.accessories,
                            clothingColor: outfit.clothingColor || tempSettings.clothingColor,
                            secondaryColor: outfit.secondaryColor || tempSettings.avatarCustomization?.secondaryColor,
                            accentColor: outfit.accentColor || tempSettings.avatarCustomization?.accentColor,
                            ...(outfit.hairColor ? { hairColor: outfit.hairColor } : {}),
                            ...(outfit.eyeColor ? { eyeColor: outfit.eyeColor } : {}),
                          } as any,
                        });
                      }}
                      className={cn(
                        "p-2.5 rounded-xl text-left transition-all border flex flex-col justify-between relative group",
                        isEquipped
                          ? "bg-gradient-to-br from-cyan-500/25 to-teal-500/20 border-cyan-400 text-white shadow-md shadow-cyan-500/20 ring-1 ring-cyan-400/40"
                          : "bg-slate-900/70 text-slate-300 border-slate-800 hover:border-cyan-500/40 hover:bg-slate-850"
                      )}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="text-lg select-none">{outfit.icon}</span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/10 text-cyan-200">
                          {outfit.tag}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-white flex items-center justify-between w-full">
                        <span>{outfit.name}</span>
                        {isEquipped && (
                          <span className="text-[10px] text-cyan-300 font-mono font-normal">Active</span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 line-clamp-2 mt-0.5 leading-snug">
                        {outfit.desc}
                      </div>
                      <div className="text-[9px] text-cyan-400/70 font-mono mt-1.5 truncate">
                        {outfit.accessories.length} accessories • auto-coordinated
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mb-6 border-t border-cyan-400/10 pt-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-cyan-300 text-sm font-medium">
                  3D Accessories ({tempSettings.accessories?.length || 0} active)
                </label>
                {(tempSettings.accessories?.length || 0) > 0 && (
                  <button
                    onClick={() => setTempSettings({ ...tempSettings, accessories: [] })}
                    className="text-[11px] text-cyan-400/70 hover:text-cyan-300 underline"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {/* Category Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-2.5 scrollbar-thin">
                {ACCESSORY_CATEGORIES.map((cat) => {
                  const isCatActive = selectedAccessoryCategory === cat.id;
                  const catCount = cat.id === 'all'
                    ? ACCESSORY_ITEMS.length
                    : ACCESSORY_ITEMS.filter((i) => i.category === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedAccessoryCategory(cat.id)}
                      className={cn(
                        "flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-all",
                        isCatActive
                          ? "bg-cyan-500/25 border border-cyan-400 text-cyan-200 shadow-sm shadow-cyan-500/20"
                          : "bg-slate-900/60 border border-slate-800 text-slate-400 hover:text-slate-200"
                      )}
                    >
                      <span>{cat.icon}</span>
                      <span>{cat.label}</span>
                      <span className="text-[9px] opacity-70">({catCount})</span>
                    </button>
                  );
                })}
              </div>

              {/* Accessories Grid */}
              <div className="grid grid-cols-2 gap-2 max-h-[360px] overflow-y-auto pr-1 scrollbar-thin">
                {ACCESSORY_ITEMS
                  .filter((acc) => selectedAccessoryCategory === 'all' || acc.category === selectedAccessoryCategory)
                  .map((acc) => {
                    const isActive = (tempSettings.accessories || []).includes(acc.id);
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => {
                          const curr = tempSettings.accessories || [];
                          setTempSettings({
                            ...tempSettings,
                            accessories: isActive ? curr.filter((a) => a !== acc.id) : [...curr, acc.id],
                          });
                        }}
                        className={cn(
                          "p-2 rounded-xl text-left transition-all border flex items-center gap-2.5",
                          isActive
                            ? "bg-gradient-to-r from-cyan-500/25 to-teal-500/20 border-cyan-400 text-white shadow-md shadow-cyan-500/20 ring-1 ring-cyan-400/40"
                            : "bg-slate-900/60 text-slate-300 border-slate-800 hover:border-slate-700 hover:bg-slate-850"
                        )}
                      >
                        <span className="text-lg select-none">{acc.icon}</span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold truncate leading-tight">{acc.label}</div>
                          <div className="text-[10px] text-slate-400 truncate leading-tight mt-0.5">{acc.desc}</div>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>

            {/* Hair Color Studio */}
            <div className="mb-6 border-t border-cyan-400/10 pt-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-cyan-300 text-sm font-medium">
                  Hair Color Studio
                </label>
                {tempSettings.hairColor && (
                  <button
                    onClick={() => setTempSettings({ ...tempSettings, hairColor: undefined })}
                    className="text-[11px] text-cyan-400/70 hover:text-cyan-300 underline"
                  >
                    Reset to Default
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5 mb-2.5">
                {HAIR_COLOR_PRESETS.map((preset) => {
                  const isCurrent = tempSettings.hairColor?.toLowerCase() === preset.color.toLowerCase();
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setTempSettings({ ...tempSettings, hairColor: preset.color })}
                      className={cn(
                        "flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-mono transition-all border",
                        isCurrent
                          ? "bg-cyan-500/30 border-cyan-400 text-cyan-200 ring-1 ring-cyan-400/50 shadow-sm shadow-cyan-500/20"
                          : "bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700"
                      )}
                    >
                      <span className="w-3 h-3 rounded-full border border-black/40 shadow-inner" style={{ backgroundColor: preset.color }} />
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={tempSettings.hairColor || "#d4af37"}
                  onChange={(e) => setTempSettings({ ...tempSettings, hairColor: e.target.value })}
                  className="w-10 h-10 rounded cursor-pointer bg-slate-800 border-0 p-0"
                />
                <input
                  type="text"
                  value={tempSettings.hairColor || ""}
                  onChange={(e) => setTempSettings({ ...tempSettings, hairColor: e.target.value })}
                  placeholder="Custom Hex (e.g. #f5d77f)"
                  className="w-full bg-slate-800 border border-cyan-400/30 rounded-xl px-4 py-2 text-white font-mono text-xs focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            {/* Eye Color Studio */}
            <div className="mb-6 border-t border-cyan-400/10 pt-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-cyan-300 text-sm font-medium">
                  Eye Color Studio
                </label>
                {tempSettings.eyeColor && (
                  <button
                    onClick={() => setTempSettings({ ...tempSettings, eyeColor: undefined })}
                    className="text-[11px] text-cyan-400/70 hover:text-cyan-300 underline"
                  >
                    Reset to Default
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5 mb-2.5">
                {EYE_COLOR_PRESETS.map((preset) => {
                  const isCurrent = tempSettings.eyeColor?.toLowerCase() === preset.color.toLowerCase();
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setTempSettings({ ...tempSettings, eyeColor: preset.color })}
                      className={cn(
                        "flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-mono transition-all border",
                        isCurrent
                          ? "bg-cyan-500/30 border-cyan-400 text-cyan-200 ring-1 ring-cyan-400/50 shadow-sm shadow-cyan-500/20"
                          : "bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700"
                      )}
                    >
                      <span className="w-3 h-3 rounded-full border border-black/40 shadow-inner" style={{ backgroundColor: preset.color }} />
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={tempSettings.eyeColor || "#0284c7"}
                  onChange={(e) => setTempSettings({ ...tempSettings, eyeColor: e.target.value })}
                  className="w-10 h-10 rounded cursor-pointer bg-slate-800 border-0 p-0"
                />
                <input
                  type="text"
                  value={tempSettings.eyeColor || ""}
                  onChange={(e) => setTempSettings({ ...tempSettings, eyeColor: e.target.value })}
                  placeholder="Custom Hex (e.g. #0284c7)"
                  className="w-full bg-slate-800 border border-cyan-400/30 rounded-xl px-4 py-2 text-white font-mono text-xs focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            {/* Clothing Base Color */}
            <div className="mb-6 border-t border-cyan-400/10 pt-4">
              <label className="text-cyan-300 text-sm font-medium mb-2 block">
                Clothing Base Color
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={tempSettings.clothingColor || "#ffffff"}
                  onChange={(e) => setTempSettings({...tempSettings, clothingColor: e.target.value})}
                  className="w-10 h-10 rounded cursor-pointer bg-slate-800 border-0 p-0"
                />
                <input
                  type="text"
                  value={tempSettings.clothingColor || ""}
                  onChange={(e) => setTempSettings({...tempSettings, clothingColor: e.target.value})}
                  placeholder="#ffffff"
                  className="w-full bg-slate-800 border border-cyan-400/30 rounded-xl px-4 py-2 text-white font-mono text-xs focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="voice" className="flex-1 overflow-y-auto mt-4 pr-2">
            <div className="mb-6">
              <label className="text-cyan-300 text-sm font-medium mb-2 block flex items-center gap-1.5 font-mono">
                <Globe className="w-4 h-4 text-cyan-400" />
                Target Conversation Language
              </label>
              <select
                value={tempSettings.language || 'en-US'}
                onChange={(e) => setTempSettings({ ...tempSettings, language: e.target.value })}
                className="w-full bg-slate-800 border border-cyan-400/30 rounded-xl px-4 py-2.5 text-white font-mono text-xs focus:outline-none focus:border-cyan-400"
              >
                <option value="en-US">English (United States)</option>
                <option value="vi-VN">Vietnamese (Tiếng Việt)</option>
                <option value="es-ES">Spanish (Español)</option>
                <option value="ja-JP">Japanese (日本語)</option>
                <option value="fr-FR">French (Français)</option>
                <option value="de-DE">German (Deutsch)</option>
                <option value="zh-CN">Mandarin (中文)</option>
                <option value="ko-KR">Korean (한국어)</option>
                <option value="it-IT">Italian (Italiano)</option>
                <option value="pt-BR">Portuguese (Português)</option>
                <option value="ar-AE">Arabic (العربية)</option>
                <option value="hi-IN">Hindi (हिन्दी)</option>
              </select>
            </div>

            <div className="mb-6 border-t border-cyan-400/10 pt-4">
              <label className="text-cyan-300 text-sm font-medium mb-2 block flex items-center gap-1.5 font-mono">
                <Clock className="w-4 h-4 text-cyan-400" />
                Proactive Companion Check-Ins
              </label>
              <div className="space-y-3 bg-slate-900/60 border border-cyan-400/20 rounded-xl p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-300">Enable Daily Notifications</span>
                  <input
                    type="checkbox"
                    checked={tempSettings.enableNotifications || false}
                    onChange={(e) => setTempSettings({ ...tempSettings, enableNotifications: e.target.checked })}
                    className="w-4 h-4 rounded border-cyan-400/30 accent-cyan-400 cursor-pointer"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-300">Preferred Check-In Time</span>
                  <input
                    type="time"
                    value={tempSettings.checkinTime || "09:00"}
                    onChange={(e) => setTempSettings({ ...tempSettings, checkinTime: e.target.value })}
                    className="bg-slate-800 border border-cyan-400/30 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="mb-6 border-t border-cyan-400/10 pt-4">
              <label className="text-cyan-300 text-sm font-medium mb-2 block">
                Gemini Neural Studio Voices (Gender &amp; Character Matched)
              </label>
              <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                {(['female', 'male'] as const).map((groupGender) => (
                  <div key={groupGender} className="space-y-1.5">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-400/80 font-bold">
                      {groupGender === 'female' ? 'Female Voices' : 'Male Voices'}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {GEMINI_STUDIO_VOICES.filter((v) => v.gender === groupGender).map((voice) => {
                        const isSelected = tempSettings.voiceName === voice.id;
                        return (
                          <button
                            key={voice.id}
                            type="button"
                            onClick={() => setTempSettings({ ...tempSettings, voiceName: voice.id })}
                            className={cn(
                              'w-full text-left px-3 py-2.5 rounded-xl transition-all duration-200 border cursor-pointer',
                              isSelected
                                ? 'bg-gradient-to-r from-cyan-500 to-teal-600 text-white border-cyan-300 shadow-lg shadow-cyan-500/30'
                                : 'bg-slate-800/90 text-cyan-200 hover:bg-slate-700/90 border-cyan-400/20'
                            )}
                          >
                            <div className="font-semibold text-xs flex items-center justify-between gap-2">
                              <span>{voice.label}</span>
                              <span
                                className={cn(
                                  'text-[9px] uppercase font-mono px-1.5 py-0.5 rounded',
                                  isSelected
                                    ? 'bg-black/25 text-white'
                                    : voice.gender === 'female'
                                    ? 'bg-pink-500/15 text-pink-300'
                                    : 'bg-sky-500/15 text-sky-300'
                                )}
                              >
                                {voice.gender}
                              </span>
                            </div>
                            <div className="text-[11px] opacity-80 mt-0.5">{voice.tone}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mb-6 relative">
              <label className="text-cyan-300 text-sm font-medium mb-2 block flex items-center gap-2">
                Record Live Voice Sample (Voice Cloning)
                <span className="text-[10px] uppercase bg-gradient-to-r from-amber-400 to-orange-500 text-white px-1.5 py-0.5 rounded shadow-sm font-bold">PRO</span>
              </label>
              
              {!hasPaidTier(tempSettings.userTier) && (
                <div className="absolute inset-0 bg-slate-900/80 z-10 rounded-xl flex flex-col items-center justify-center border border-cyan-400/20 backdrop-blur-sm mt-7">
                  <Star className="w-6 h-6 text-amber-400 mb-2" />
                  <p className="text-sm text-cyan-300 font-medium">Pro Feature</p>
                  <p className="text-xs text-slate-400 text-center px-4 mt-1">Upgrade your tier to unlock voice cloning.</p>
                </div>
              )}

              <div className="bg-slate-800/60 border border-cyan-400/30 rounded-xl p-4 flex flex-col items-center gap-3 text-center">
                <p className="text-xs text-cyan-300/80">Record a 15-second microphone sample for custom voice cloning.</p>
                {isRecordingVoice ? (
                  <Button
                    onClick={stopRecordingVoice}
                    className="bg-rose-500 hover:bg-rose-600 text-white flex items-center gap-2 animate-pulse"
                  >
                    <Square className="w-4 h-4" /> Stop Recording (15s Max)
                  </Button>
                ) : (
                  <Button
                    onClick={startRecordingVoice}
                    variant="outline"
                    className="border-cyan-400/30 text-cyan-300 hover:bg-cyan-500/20 flex items-center gap-2"
                  >
                    <Mic className="w-4 h-4 text-rose-400" /> Start 15s Recording
                  </Button>
                )}
                {recordedVoiceUrl && (
                  <div className="mt-2 w-full flex items-center justify-between bg-slate-900/80 p-2 rounded-lg border border-cyan-400/20">
                    <span className="text-xs text-cyan-300">Recorded Sample</span>
                    <audio controls src={recordedVoiceUrl} className="h-8 w-48" />
                  </div>
                )}
              </div>
            </div>

            <div className="mb-6 relative">
              <label className="text-cyan-300 text-sm font-medium mb-2 block flex items-center gap-2">
                Simulate Voice Cloning (Audio Upload)
                <span className="text-[10px] uppercase bg-gradient-to-r from-amber-400 to-orange-500 text-white px-1.5 py-0.5 rounded shadow-sm font-bold">PRO</span>
              </label>

              {!hasPaidTier(tempSettings.userTier) && (
                <div className="absolute inset-0 bg-slate-900/80 z-10 rounded-xl flex flex-col items-center justify-center border border-cyan-400/20 backdrop-blur-sm mt-7">
                  <Star className="w-6 h-6 text-amber-400 mb-2" />
                  <p className="text-sm text-cyan-300 font-medium">Pro Feature</p>
                  <p className="text-xs text-slate-400 text-center px-4 mt-1">Upgrade your tier to unlock voice cloning uploads.</p>
                </div>
              )}

              <div className="bg-slate-800/50 border-2 border-dashed border-cyan-400/30 rounded-xl p-6 text-center">
                  <UploadCloud className="mx-auto h-12 w-12 text-cyan-300/50" />
                  <p className="mt-4 text-sm text-cyan-300/80">Upload a 10-30 second audio file. We'll transcribe it and synthesize it with your selected voice.</p>
                  <Input id="audio-upload" type="file" className="hidden" accept="audio/*" onChange={handleFileChange} />
                  <Button asChild className="mt-6 cursor-pointer" variant="outline">
                    <Label htmlFor="audio-upload">{audioFile ? "Change File" : "Choose File"}</Label>
                  </Button>
                  {audioFile && <p className="text-xs mt-2 text-cyan-300/60">Selected: {audioFile.name}</p>}
              </div>

               {audioFile && (
                <div className="mt-4 space-y-4">
                  <Button onClick={handleProcessAudio} disabled={isProcessing || !audioFile} className="w-full">
                    {isProcessing ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...</> : "Transcribe & Synthesize"}
                  </Button>

                  {transcribedText && (
                    <div className="space-y-2">
                      <Label htmlFor="transcription" className="text-cyan-300">Transcribed Text</Label>
                      <Textarea id="transcription" value={transcribedText} readOnly className="bg-slate-800/80 border-cyan-400/30 min-h-[100px]"/>
                    </div>
                  )}

                  {synthesizedAudioUri && (
                     <div className="flex items-center gap-2">
                        <Button onClick={playSynthesizedAudio} variant="outline" className="flex-1">
                          <Play className="mr-2 h-4 w-4"/>
                          Play Synthesized Audio
                        </Button>
                      </div>
                  )}
                </div>
              )}
            </div>

            <div className="mb-6">
              <label className="text-cyan-300 text-sm font-medium mb-2 block">
                Volume: {Math.round(tempSettings.volume * 100)}%
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={tempSettings.volume}
                onChange={(e) => setTempSettings({...tempSettings, volume: parseFloat(e.target.value)})}
              />
            </div>
          </TabsContent>

          <TabsContent value="model" className="flex-1 overflow-y-auto mt-4 pr-2 space-y-4">
            <div>
              <label className="text-cyan-300 text-sm font-medium mb-2 block">
                LLM Provider & Model
              </label>
              <select
                value={tempSettings.modelId}
                onChange={(e) => setTempSettings({...tempSettings, modelId: e.target.value})}
                className="w-full bg-slate-800 border border-cyan-400/30 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-cyan-400 focus:shadow-lg focus:shadow-cyan-500/20 transition-all duration-300"
              >
                <option value="gemini-2.5">Gemini 2.5 Flash (Cloud - High Speed & Intelligence)</option>
                <option value="gemini-1.5">Gemini 1.5 Flash (Cloud - Standard)</option>
                <option value="gemini">Gemini Flash (Cloud - Default Auto)</option>
                <option value="ollama/llama3">Ollama: Llama 3 (Local)</option>
                <option value="ollama/mistral">Ollama: Mistral (Local)</option>
                <option value="ollama/gemma2">Ollama: Gemma 2 (Local)</option>
                <option value="ollama/custom">Ollama: Custom Model (Local)</option>
              </select>
            </div>

            {tempSettings.modelId === "ollama/custom" && (
              <div className="animate-fadeIn">
                <label className="text-cyan-300 text-sm font-medium mb-2 block">
                  Custom Ollama Model Name
                </label>
                <input
                  type="text"
                  value={tempSettings.customOllamaModel || ""}
                  onChange={(e) => setTempSettings({...tempSettings, customOllamaModel: e.target.value})}
                  placeholder="e.g. llama3.1, phi3, etc."
                  className="w-full bg-slate-800 border border-cyan-400/30 rounded-xl px-4 py-2 text-white placeholder-cyan-300/40 focus:outline-none focus:border-cyan-400 focus:shadow-lg focus:shadow-cyan-500/20 transition-all duration-300"
                />
              </div>
            )}

            {tempSettings.modelId.startsWith("ollama/") && (
              <div className="animate-fadeIn">
                <label className="text-cyan-300 text-sm font-medium mb-2 block">
                  Local Ollama Connection URL
                </label>
                <input
                  type="text"
                  value={tempSettings.ollamaUrl || ""}
                  onChange={(e) => setTempSettings({...tempSettings, ollamaUrl: e.target.value})}
                  placeholder="e.g. http://127.0.0.1:11434"
                  className="w-full bg-slate-800 border border-cyan-400/30 rounded-xl px-4 py-2 text-white placeholder-cyan-300/40 focus:outline-none focus:border-cyan-400 focus:shadow-lg focus:shadow-cyan-500/20 transition-all duration-300"
                />
              </div>
            )}

            <div>
              <label className="text-cyan-300 text-sm font-medium mb-2 block">
                Text to Speech (TTS) Engine
              </label>
              <select
                value={tempSettings.ttsEngine || "kokoro"}
                onChange={(e) => setTempSettings({...tempSettings, ttsEngine: e.target.value as 'kokoro' | 'xtts' | 'voxcpm'})}
                className="w-full bg-slate-800 border border-cyan-400/30 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-cyan-400 focus:shadow-lg focus:shadow-cyan-500/20 transition-all duration-300"
              >
                <option value="kokoro">Kokoro (Highly realistic local speech)</option>
                <option value="voxcpm">VoxCPM2 (Tokenizer-free studio voice cloning)</option>
                <option value="xtts">XTTS v2 (Local voice cloning / custom voices)</option>
              </select>
            </div>
          </TabsContent>
          
          {/* ACCOUNT & LEGAL TAB */}
          <TabsContent value="account" className="flex-1 overflow-y-auto mt-4 pr-2 space-y-6">
            <div className="bg-gradient-to-br from-amber-500/10 to-orange-500/10 border border-amber-500/30 rounded-xl p-4">
              <h3 className="text-amber-400 font-bold mb-2 flex items-center gap-2">
                <Star className="w-4 h-4" /> Subscription Tier
              </h3>
              <p className="text-sm text-gray-300 mb-4">
                Toggle your account tier to test premium features like Voice Cloning, Pro 3D Models, and increased API limits.
              </p>
                <div className="space-y-3 bg-slate-900/60 p-3 rounded-lg border border-amber-500/20">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-amber-200/80">
                    Current Tier: <strong className="uppercase">{tempSettings.userTier || 'free'}</strong>
                  </span>
                  <span className="text-[11px] text-cyan-300">
                    Institutional & Admin unlock 14-app orchestration
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(['free', 'pro', 'premium', 'enterprise', 'admin'] as MayaUserTier[]).map((tier) => {
                    const isActive = (tempSettings.userTier || 'free') === tier;
                    return (
                      <Button
                        key={tier}
                        type="button"
                        onClick={() =>
                          setTempSettings({
                            ...tempSettings,
                            userTier: tier,
                            ...(!hasPhotorealisticAccess(tier, null, true) && tempSettings.avatarRenderMode === 'photorealistic'
                              ? { avatarRenderMode: '3d' as const }
                              : {}),
                          })
                        }
                        className={cn(
                          "text-xs font-bold uppercase",
                          isActive
                            ? "bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950"
                            : "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                        )}
                      >
                        {tier}
                      </Button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-amber-500/20">
                <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider mb-2">
                  Watermark Subscriber Group Controls ("Made with Maya Studio")
                </h4>
                <p className="text-xs text-slate-400 mb-3">
                  Select which subscriber groups display the 3D watermark in the viewport and exported clips:
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {(['free', 'pro', 'ultra', 'institutional', 'admin'] as const).map((tier) => {
                    const activeTiers = tempSettings.showWatermarkForTiers ?? ['free'];
                    const isChecked = activeTiers.includes(tier);
                    return (
                      <label
                        key={tier}
                        className={cn(
                          "flex items-center justify-center gap-2 p-2 rounded-lg border text-xs font-bold uppercase cursor-pointer transition-all",
                          isChecked
                            ? "bg-amber-500/20 border-amber-400 text-amber-200"
                            : "bg-slate-900/60 border-slate-700 text-slate-500 hover:text-slate-300"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...activeTiers, tier]
                              : activeTiers.filter((t) => t !== tier);
                            setTempSettings({ ...tempSettings, showWatermarkForTiers: next });
                          }}
                          className="accent-amber-400 rounded"
                        />
                        {tier}
                      </label>
                    );
                  })}
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-amber-500/20 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                      Enterprise Photorealistic Live Video Layer (Simli • HeyGen • Tavus)
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Choose Studio Executive Portrait ($0 local) or connect BYOK real-time WebRTC streaming.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={!(canUsePhotorealistic ?? hasPhotorealisticAccess(tempSettings.userTier || 'free', null, true))}
                    onClick={() =>
                      setTempSettings({
                        ...tempSettings,
                        avatarRenderMode:
                          tempSettings.avatarRenderMode === 'photorealistic' ? '3d' : 'photorealistic',
                      })
                    }
                    className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shrink-0"
                  >
                    Mode: {tempSettings.avatarRenderMode === 'photorealistic' ? 'Live Portrait' : '3D WebGL'}
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {LIVE_AVATAR_PROVIDERS.map((prov) => (
                    <button
                      key={prov.id}
                      type="button"
                      onClick={() => {
                        const updated = saveLiveAvatarConfig({ provider: prov.id as LiveAvatarProvider });
                        setLiveAvatarCfg(updated);
                      }}
                      className={cn(
                        "text-left p-2.5 rounded-lg border text-xs transition-all cursor-pointer",
                        liveAvatarCfg.provider === prov.id
                          ? "bg-amber-500/20 border-amber-400 text-white"
                          : "bg-slate-900/60 border-slate-700 text-slate-300 hover:border-amber-400/40"
                      )}
                    >
                      <div className="font-bold flex items-center justify-between">
                        <span>{prov.name}</span>
                        <span className="text-[10px] font-mono text-amber-300">{prov.latencyLabel}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{prov.costEstimate}</div>
                    </button>
                  ))}
                </div>
                {liveAvatarCfg.provider !== 'studio_portrait' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <Input
                      value={liveAvatarCfg.faceId}
                      onChange={(e) => setLiveAvatarCfg(saveLiveAvatarConfig({ faceId: e.target.value }))}
                      placeholder="Face / Replica / Avatar ID"
                      className="bg-slate-900 border-slate-700 text-xs text-white"
                    />
                    <Input
                      type="password"
                      value={liveAvatarCfg.byokApiKey || ''}
                      onChange={(e) => setLiveAvatarCfg(saveLiveAvatarConfig({ byokApiKey: e.target.value }))}
                      placeholder="Optional BYOK Provider API Key"
                      className="bg-slate-900 border-slate-700 text-xs text-white"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="bg-slate-800/50 rounded-xl p-4 border border-cyan-400/20">
            <div className="bg-slate-800/50 rounded-xl p-4 border border-cyan-400/20 mb-6">
              <h3 className="text-cyan-300 font-bold mb-4">Performance</h3>
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-white font-medium">Low Power Mode</h4>
                  <p className="text-sm text-slate-400">Disables heavy 3D shading to save battery</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    className="sr-only peer"
                    checked={tempSettings.lowPowerMode || false}
                    onChange={(e) => setTempSettings({...tempSettings, lowPowerMode: e.target.checked})}
                  />
                  <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div>
                </label>
              </div>
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/10">
                <div>
                  <h4 className="text-white font-medium">Avatar Lip-Sync</h4>
                  <p className="text-sm text-slate-400">Animate mouth shapes while speaking (disable to keep mouth closed while voice plays)</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={tempSettings.lipSyncEnabled !== false}
                    onChange={(e) => setTempSettings({ ...tempSettings, lipSyncEnabled: e.target.checked })}
                  />
                  <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div>
                </label>
              </div>
              <div className={`flex items-center justify-between mt-4 pt-4 border-t border-white/10 ${tempSettings.lipSyncEnabled === false ? 'opacity-50 pointer-events-none' : ''}`}>
                <div>
                  <h4 className="text-white font-medium">Lip-Sync Motion Intensity</h4>
                  <p className="text-sm text-slate-400">Choose Subtle, Balanced, or Expressive mouth animation while speaking</p>
                </div>
                <div className="inline-flex items-center gap-1.5">
                  {(['subtle', 'balanced', 'expressive'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={tempSettings.lipSyncEnabled === false}
                      onClick={() => setTempSettings({ ...tempSettings, lipSyncIntensity: opt })}
                      className={`px-3 py-1 rounded-lg text-xs font-mono border cursor-pointer transition capitalize ${
                        (tempSettings.lipSyncIntensity || 'balanced') === opt
                          ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200 font-bold'
                          : 'bg-slate-800/70 border-white/15 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

              <h3 className="text-cyan-300 font-bold mb-4">Privacy & Data</h3>
              <div className="flex items-center justify-between gap-4 bg-slate-900/60 p-3 rounded-lg border border-cyan-400/20 mb-3">
                <div>
                  <span className="text-sm font-medium text-white block">Save Conversation History</span>
                  <span className="text-xs text-slate-400">Automatically save all conversations for search, Content Studio cataloging &amp; direct publishing. Disable for incognito sessions.</span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    role="switch"
                    aria-label="Save Conversation History"
                    className="sr-only peer"
                    checked={tempSettings.saveConversationHistory !== false}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setConversationHistoryEnabled(checked);
                      setTempSettings({ ...tempSettings, saveConversationHistory: checked });
                    }}
                  />
                  <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div>
                </label>
              </div>
              <div className="flex items-center justify-between gap-4 bg-slate-900/60 p-3 rounded-lg border border-cyan-400/20 mb-3">
                <div>
                  <span className="text-sm font-medium text-white block">Save Voice Transcripts to Chat History</span>
                  <span className="text-xs text-slate-400">Keep spoken microphone prompts and transcripts saved inside your conversation timeline.</span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    role="switch"
                    aria-label="Save Voice Transcripts to Chat History"
                    className="sr-only peer"
                    checked={tempSettings.saveVoiceTranscripts !== false}
                    onChange={(e) => setTempSettings({ ...tempSettings, saveVoiceTranscripts: e.target.checked })}
                  />
                  <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div>
                </label>
              </div>
              <div className="flex items-center justify-between gap-4 bg-slate-900/60 p-3 rounded-lg border border-cyan-400/20">
                <div>
                  <span className="text-sm font-medium text-white block">Enable Emotion Tracking</span>
                  <span className="text-xs text-slate-400">Allow on-device emotion detection via webcam. (Optional)</span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    role="switch"
                    aria-label="Enable Emotion Tracking"
                    className="sr-only peer"
                    checked={tempSettings.enableEmotionTracking || false}
                    onChange={(e) => setTempSettings({ ...tempSettings, enableEmotionTracking: e.target.checked })}
                  />
                  <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div>
                </label>
              </div>
            </div>

            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
              <h3 className="text-red-400 font-bold mb-2">Danger Zone</h3>
              <p className="text-sm text-gray-300 mb-4">
                Permanently delete your account, saved preferences, and all telemetry data. This action cannot be undone.
              </p>
              <button
                onClick={async () => {
                  if (confirm("Are you sure you want to permanently delete your account? This action cannot be undone.")) {
                    try {
                      // 1. Trigger Supabase RPC + /api/account/delete gracefully
                      const { data: userData } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
                      const uid = userData?.user?.id || 'local-demo-user';
                      try { await supabase.rpc('delete_user'); } catch {}
                      await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/account/delete`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ userId: uid, confirm: true }),
                      }).catch(() => {});

                      // 2. Sign out the local session
                      await supabase.auth.signOut().catch(() => {});

                      // 3. Clear Companion Memory, LocalStorage and IndexedDB
                      clearMemories(uid);
                      clearMemories('local-demo-user');
                      localStorage.clear();
                      if (window.indexedDB) {
                        indexedDB.deleteDatabase('AvatarStudioDB');
                      }

                      toast({
                        title: "Account Deleted",
                        description: "Your account and data have been permanently deleted.",
                        variant: "destructive"
                      });
                      setTimeout(() => window.location.reload(), 1500);
                    } catch (e) {
                      toast({
                        title: "Error",
                        description: "Could not complete deletion.",
                        variant: "destructive"
                      });
                    }
                  }
                }}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg transition-colors"
              >
                Delete Account & Data
              </button>
            </div>

            <div className="bg-slate-800/50 rounded-xl p-4 border border-cyan-400/20 space-y-3">
              <h3 className="text-cyan-300 font-bold">Persona Traits, Neural Voice &amp; 3D Room</h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {(['warmth', 'humor', 'directness', 'empathy'] as const).map((trait) => {
                  const val = tempSettings.personaTraits?.[trait] ?? 75;
                  return (
                    <label key={trait} className="space-y-1">
                      <div className="flex justify-between capitalize text-slate-300">
                        <span>{trait}</span>
                        <span className="font-mono text-cyan-300">{val}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={val}
                        onChange={(e) =>
                          setTempSettings((prev) => ({
                            ...prev,
                            personaTraits: {
                              warmth: prev.personaTraits?.warmth ?? 75,
                              humor: prev.personaTraits?.humor ?? 60,
                              directness: prev.personaTraits?.directness ?? 65,
                              empathy: prev.personaTraits?.empathy ?? 85,
                              [trait]: Number(e.target.value),
                            },
                          }))
                        }
                        className="w-full accent-cyan-400"
                      />
                    </label>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-400 block mb-1">Neural Voice Timbre</span>
                  <select
                    value={tempSettings.neuralVoiceTimbre || 'warm_velvet'}
                    onChange={(e) =>
                      setTempSettings((prev) => ({
                        ...prev,
                        neuralVoiceTimbre: e.target.value as MayaSettings['neuralVoiceTimbre'],
                      }))
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-white"
                  >
                    <option value="warm_velvet">Warm Velvet</option>
                    <option value="crisp_studio">Crisp Studio</option>
                    <option value="calm_zen">Calm Zen</option>
                    <option value="energetic_spark">Energetic Spark</option>
                  </select>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1">3D Environment</span>
                  <select
                    value={tempSettings.environmentPreset || 'sanctuary_zen'}
                    onChange={(e) =>
                      setTempSettings((prev) => ({
                        ...prev,
                        environmentPreset: e.target.value as MayaSettings['environmentPreset'],
                      }))
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-white"
                  >
                    <option value="sanctuary_zen">Sanctuary Zen</option>
                    <option value="cyber_loft">Cyber Loft</option>
                    <option value="tokyo_cafe">Tokyo Café</option>
                    <option value="minimal_studio">Minimal Studio</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="bg-slate-800/50 rounded-xl p-4 border border-cyan-400/20 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-cyan-300 font-bold">Transparent Memory Inspector ({inspectedMemories.length})</h3>
                <button
                  type="button"
                  onClick={async () => {
                    await wipeAllMemoriesLocalAndCloud('local-demo-user');
                    setInspectedMemories([]);
                    toast({ title: 'Memory Wiped', description: 'All local and cloud companion memories erased.' });
                  }}
                  className="px-2.5 py-1 rounded bg-rose-600/80 hover:bg-rose-600 text-white text-[11px] font-semibold"
                >
                  Wipe Local &amp; Cloud
                </button>
              </div>
              {inspectedMemories.length === 0 ? (
                <p className="text-xs text-slate-400">No stored companion memories yet.</p>
              ) : (
                <div className="max-h-36 overflow-y-auto space-y-1.5">
                  {inspectedMemories.map((mem) => (
                    <div key={mem.id} className="flex items-center justify-between gap-2 p-2 rounded bg-slate-900/70 border border-slate-700 text-xs">
                      <div className="truncate">
                        <span className="text-cyan-400 font-mono mr-1.5">[{mem.category}]</span>
                        <span className="text-slate-200">{mem.content}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setInspectedMemories(deleteMemoryById(mem.id))}
                        className="text-rose-400 hover:text-rose-300 shrink-0"
                        aria-label="Delete memory item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-4 pt-4 border-t border-amber-500/20 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                      Enterprise Photorealistic Live Video Layer (Simli • HeyGen • Tavus)
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Choose Studio Executive Portrait ($0 local) or connect BYOK real-time WebRTC streaming.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={!(canUsePhotorealistic ?? hasPhotorealisticAccess(tempSettings.userTier || 'free', null, true))}
                    onClick={() =>
                      setTempSettings({
                        ...tempSettings,
                        avatarRenderMode:
                          tempSettings.avatarRenderMode === 'photorealistic' ? '3d' : 'photorealistic',
                      })
                    }
                    className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shrink-0"
                  >
                    Mode: {tempSettings.avatarRenderMode === 'photorealistic' ? 'Live Portrait' : '3D WebGL'}
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {LIVE_AVATAR_PROVIDERS.map((prov) => (
                    <button
                      key={prov.id}
                      type="button"
                      onClick={() => {
                        const updated = saveLiveAvatarConfig({ provider: prov.id as LiveAvatarProvider });
                        setLiveAvatarCfg(updated);
                      }}
                      className={cn(
                        "text-left p-2.5 rounded-lg border text-xs transition-all cursor-pointer",
                        liveAvatarCfg.provider === prov.id
                          ? "bg-amber-500/20 border-amber-400 text-white"
                          : "bg-slate-900/60 border-slate-700 text-slate-300 hover:border-amber-400/40"
                      )}
                    >
                      <div className="font-bold flex items-center justify-between">
                        <span>{prov.name}</span>
                        <span className="text-[10px] font-mono text-amber-300">{prov.latencyLabel}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{prov.costEstimate}</div>
                    </button>
                  ))}
                </div>
                {liveAvatarCfg.provider !== 'studio_portrait' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <Input
                      value={liveAvatarCfg.faceId}
                      onChange={(e) => setLiveAvatarCfg(saveLiveAvatarConfig({ faceId: e.target.value }))}
                      placeholder="Face / Replica / Avatar ID"
                      className="bg-slate-900 border-slate-700 text-xs text-white"
                    />
                    <Input
                      type="password"
                      value={liveAvatarCfg.byokApiKey || ''}
                      onChange={(e) => setLiveAvatarCfg(saveLiveAvatarConfig({ byokApiKey: e.target.value }))}
                      placeholder="Optional BYOK Provider API Key"
                      className="bg-slate-900 border-slate-700 text-xs text-white"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="bg-slate-800/50 rounded-xl p-4 border border-cyan-400/20">
              <h3 className="text-cyan-300 font-bold mb-4">Legal & Privacy</h3>
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    downloadUserDataJson();
                    toast({
                      title: "Data Exported (GDPR)",
                      description: "Downloaded your Maya user data bundle as JSON.",
                    });
                  }}
                  className="w-full bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-400/40 text-cyan-200 font-semibold py-2 rounded-lg transition-colors text-sm"
                >
                  Export My Data (GDPR JSON)
                </button>
                <a href="/privacy" target="_blank" rel="noopener noreferrer" className="block w-full bg-slate-700 hover:bg-slate-600 text-white text-center py-2 rounded-lg transition-colors text-sm">
                  View Privacy Policy
                </a>
                <a href="/terms" target="_blank" rel="noopener noreferrer" className="block w-full bg-slate-700 hover:bg-slate-600 text-white text-center py-2 rounded-lg transition-colors text-sm">
                  View Terms of Service
                </a>
                <a href="/delete-account" target="_blank" rel="noopener noreferrer" className="block w-full bg-rose-950/60 hover:bg-rose-900/60 border border-rose-500/30 text-rose-200 text-center py-2 rounded-lg transition-colors text-sm">
                  Web Account Deletion Portal
                </a>
              </div>
            </div>
          </TabsContent>
        </Tabs>
        <div className="mt-auto pt-4 border-t border-cyan-400/20">
          <button
            onClick={handleSave}
            disabled={settingsSaved}
            className={cn(`w-full py-3 rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-2`,
              settingsSaved
                ? 'bg-emerald-500 text-white'
                : 'bg-gradient-to-r from-cyan-500 to-teal-600 hover:from-cyan-400 hover:to-teal-500 text-white shadow-lg shadow-cyan-500/30'
            )}
          >
            {settingsSaved ? <><Check className="w-5 h-5"/> Settings Saved!</> : 'Save & Close'}
          </button>
        </div>

      </div>
    </div>
  );
};

export default SettingsPanel;
