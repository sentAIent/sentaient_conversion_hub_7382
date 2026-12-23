import type { AvatarExpressionId } from './avatar-expressions';
import type { AvatarCustomizationProfile } from './avatar-customization';
export type { AvatarExpressionId, AvatarCustomizationProfile };

export type MayaUserTier = 'free' | 'pro' | 'premium' | 'ultra' | 'enterprise' | 'institutional' | 'admin';

export type AgentWorkflowMode =
  | 'standard'
  | 'planner'
  | 'socratic'
  | 'brainstorm'
  | 'zen_grounding'
  | 'language_tutor'
  | 'ecosystem_orchestrator';

export type ResponseStyleMode =
  | 'professional'
  | 'warm'
  | 'concise'
  | 'all';

export interface ResponseStyleOption {
  id: ResponseStyleMode;
  label: string;
  icon: string;
  shortDesc: string;
  description: string;
}

export const RESPONSE_STYLES: ResponseStyleOption[] = [
  {
    id: 'professional',
    label: 'Professional & Direct',
    icon: '💼',
    shortDesc: 'Assertive & Polished',
    description: 'Clear, authoritative, boundary-affirming and business-ready.',
  },
  {
    id: 'warm',
    label: 'Warm & Collaborative',
    icon: '🤝',
    shortDesc: 'Empathetic & Diplomatic',
    description: 'Empathetic, constructive, bridge-building and diplomatic.',
  },
  {
    id: 'concise',
    label: 'Concise & Minimal',
    icon: '⚡',
    shortDesc: 'Quick & To-the-Point',
    description: 'Zero fluff, respectful, high-velocity and immediate.',
  },
  {
    id: 'all',
    label: 'All 3 Options',
    icon: '✨',
    shortDesc: 'Compare All 3 Styles',
    description: 'Generates Professional, Warm, and Concise drafts side-by-side.',
  },
];

export type ActionPlanItem = {
  id: string;
  title: string;
  detail?: string;
  completed: boolean;
  priority?: 'high' | 'medium' | 'low';
  estimatedMinutes?: number;
};

export type ActionPlan = {
  id: string;
  goal: string;
  overview: string;
  items: ActionPlanItem[];
  createdAt: string;
};

export type MessageAttachment = {
  name: string;
  mimeType: string;
  dataUrl: string;
};

export type Message = {
  role: "user" | "assistant";
  content: string;
  trace_id?: string;
  audioDataUri?: string;
  imageDataUri?: string;
  attachments?: MessageAttachment[];
  timestamp?: string;
  workflowMode?: AgentWorkflowMode;
  responseStyle?: ResponseStyleMode;
  actionPlan?: ActionPlan;
};

export type MayaMood = "talking" | AvatarExpressionId;

export type PresetMaya = {
  name: string;
  id: string;
  description: string;
};

export interface AvatarBodyPose {
  stance?: 'stand' | 'sit';
  leftArmRaise?: number;
  rightArmRaise?: number;
  leftHandCurl?: number;
  rightHandCurl?: number;
  headPitch?: number;
  headYaw?: number;
  legSpread?: number;
}

export type MayaSettings = {
  mayaUrl: string;
  volume: number;
  speechRate: number; // This is now less relevant with server-side TTS
  voiceName: string | null;
  modelId: string; // 'gemini' | 'ollama/llama3' | 'ollama/mistral' | 'ollama/gemma2' | 'ollama/custom'
  customOllamaModel?: string; // e.g. 'phi3'
  ollamaUrl?: string; // e.g. 'http://127.0.0.1:11434'
  ttsEngine?: 'kokoro' | 'xtts' | 'voxcpm'; // 'kokoro' | 'xtts' | 'voxcpm'
  smileStrength?: number; // 0 to 1
  blinkFrequency?: number; // 1 to 5 (seconds between blinks)
  personaId?: string; // 'kai' | 'elena' | 'socrates' | 'maya' | 'orion' | 'custom'
  customSystemPrompt?: string;
  userTier?: MayaUserTier;
  language?: string; // 'en-US' | 'es-ES' | 'ja-JP' | 'fr-FR' | 'de-DE' | 'zh-CN'
  backdropId?: 'boardroom' | 'hologram' | 'zen' | 'cyberpunk' | 'library';
  avatarRenderMode?: '3d' | 'photorealistic';
  checkinTime?: string; // e.g. "09:00"
  enableNotifications?: boolean;
  accessories?: string[];
  clothingColor?: string;
  hairColor?: string;
  eyeColor?: string;
  chronosLineColor?: string;
  chronosCoreColor?: string;
  bodyPose?: AvatarBodyPose;
  roomPropMode?: 'none' | 'study-desk' | 'cafe' | 'ielts-examiner';
  whiteboardText?: string;
  facialHairStyle?: string;
  facialHairColor?: string;
  avatarCustomization?: AvatarCustomizationProfile;
  lowPowerMode?: boolean;
  lipSyncEnabled?: boolean;
  lipSyncIntensity?: 'subtle' | 'balanced' | 'expressive';
  lightingPreset?: import('./avatar-presence').AvatarLightingPresetId;
  cameraShot?: import('./avatar-presence').AvatarCameraShotId;
  focusModeActive?: boolean;
  voiceboxUrl?: string; // e.g. "http://localhost:1312"
  debateAvatars?: { id: string; url: string; personaId: string }[];
  favorites?: FavoriteProfile[];
  enableEmotionTracking?: boolean;
  saveConversationHistory?: boolean;
  saveVoiceTranscripts?: boolean;
  sophisticationLevel?: 'child' | 'beginner' | 'standard' | 'advanced' | 'expert';
  showWatermarkForTiers?: MayaUserTier[];
  activeWorkflowMode?: AgentWorkflowMode;
  activeResponseStyle?: ResponseStyleMode;
  personaTraits?: {
    warmth: number;
    humor: number;
    directness: number;
    empathy: number;
  };
  neuralVoiceTimbre?: 'warm_velvet' | 'crisp_studio' | 'calm_zen' | 'energetic_spark';
  environmentPreset?: 'sanctuary_zen' | 'cyber_loft' | 'tokyo_cafe' | 'minimal_studio';
};

export type FavoriteProfile = {
  id: string;
  name: string;
  mayaUrl: string;
  voiceName: string | null;
  personaId: string;
};

