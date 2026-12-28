import * as THREE from 'three';
import type { VisemeWeights } from './avatar-lipsync';

export type AvatarExpressionId =
  | 'neutral'
  | 'happy'
  | 'laughing'
  | 'surprised'
  | 'thinking'
  | 'empathetic'
  | 'sad'
  | 'angry'
  | 'wink'
  | 'kiss'
  | 'disgusted'
  | 'playful';

export interface AvatarExpressionOption {
  id: AvatarExpressionId;
  emoji: string;
  label: string;
  badgeColor: string;
}

export const AVATAR_FACIAL_EXPRESSIONS: AvatarExpressionOption[] = [
  { id: 'neutral', emoji: '😐', label: 'Neutral', badgeColor: 'text-cyan-400 border-cyan-400/30 bg-cyan-400/5' },
  { id: 'happy', emoji: '😊', label: 'Happy', badgeColor: 'text-emerald-400 border-emerald-400/30 bg-emerald-400/5' },
  { id: 'laughing', emoji: '😄', label: 'Joy', badgeColor: 'text-yellow-300 border-yellow-400/30 bg-yellow-400/10' },
  { id: 'surprised', emoji: '😮', label: 'Surprised', badgeColor: 'text-purple-400 border-purple-400/30 bg-purple-400/5' },
  { id: 'thinking', emoji: '🤔', label: 'Thinking', badgeColor: 'text-amber-400 border-amber-400/30 bg-amber-400/5' },
  { id: 'empathetic', emoji: '🥺', label: 'Empathetic', badgeColor: 'text-rose-400 border-rose-400/30 bg-rose-400/5' },
  { id: 'sad', emoji: '😢', label: 'Sad', badgeColor: 'text-blue-400 border-blue-400/30 bg-blue-400/5' },
  { id: 'angry', emoji: '😠', label: 'Angry', badgeColor: 'text-red-400 border-red-400/30 bg-red-400/5' },
  { id: 'wink', emoji: '😉', label: 'Wink', badgeColor: 'text-pink-400 border-pink-400/30 bg-pink-400/5' },
  { id: 'kiss', emoji: '😘', label: 'Kiss', badgeColor: 'text-fuchsia-400 border-fuchsia-400/30 bg-fuchsia-400/5' },
  { id: 'disgusted', emoji: '🤢', label: 'Disgusted', badgeColor: 'text-lime-400 border-lime-400/30 bg-lime-400/5' },
  { id: 'playful', emoji: '😜', label: 'Playful', badgeColor: 'text-orange-400 border-orange-400/30 bg-orange-400/5' },
];

export type MiAmorExtraExpressionId =
  | 'flirty'
  | 'blushing'
  | 'dreamy'
  | 'smirk'
  | 'curious'
  | 'relieved'
  | 'proud'
  | 'shy'
  | 'starstruck'
  | 'adore'
  | 'smitten'
  | 'cheeks_puffed'
  | 'giggle'
  | 'serene'
  | 'mischievous'
  | 'butterflies'
  | 'melt'
  | 'soulful_gaze';

export type MiAmorExpressionId = AvatarExpressionId | MiAmorExtraExpressionId;

export interface MiAmorExpressionOption {
  id: MiAmorExpressionId;
  emoji: string;
  label: string;
  badgeColor: string;
  tier: 'standard' | 'premium';
  goldPrice: number;
  cashPrice: number;
}

export const MI_AMOR_EXTRA_EXPRESSIONS: MiAmorExpressionOption[] = [
  { id: 'flirty', emoji: '😏', label: 'Flirty', badgeColor: 'text-rose-300 border-rose-400/30 bg-rose-500/10', tier: 'standard', goldPrice: 0, cashPrice: 0 },
  { id: 'blushing', emoji: '🥰', label: 'Blushing', badgeColor: 'text-pink-300 border-pink-400/30 bg-pink-500/10', tier: 'standard', goldPrice: 0, cashPrice: 0 },
  { id: 'dreamy', emoji: '😌', label: 'Dreamy', badgeColor: 'text-fuchsia-300 border-fuchsia-400/30 bg-fuchsia-500/10', tier: 'standard', goldPrice: 80, cashPrice: 0 },
  { id: 'smirk', emoji: '😎', label: 'Smirk', badgeColor: 'text-amber-300 border-amber-400/30 bg-amber-500/10', tier: 'standard', goldPrice: 80, cashPrice: 0 },
  { id: 'curious', emoji: '🧐', label: 'Curious', badgeColor: 'text-sky-300 border-sky-400/30 bg-sky-500/10', tier: 'standard', goldPrice: 80, cashPrice: 0 },
  { id: 'relieved', emoji: '😮‍💨', label: 'Relieved', badgeColor: 'text-emerald-300 border-emerald-400/30 bg-emerald-500/10', tier: 'standard', goldPrice: 80, cashPrice: 0 },
  { id: 'proud', emoji: '🥹', label: 'Proud', badgeColor: 'text-yellow-300 border-yellow-400/30 bg-yellow-500/10', tier: 'standard', goldPrice: 100, cashPrice: 0 },
  { id: 'shy', emoji: '🙈', label: 'Shy', badgeColor: 'text-rose-200 border-rose-300/30 bg-rose-400/10', tier: 'standard', goldPrice: 100, cashPrice: 0 },
  { id: 'starstruck', emoji: '🤩', label: 'Starstruck', badgeColor: 'text-amber-200 border-amber-300/40 bg-amber-500/15', tier: 'premium', goldPrice: 0, cashPrice: 2.49 },
  { id: 'adore', emoji: '😍', label: 'Adore', badgeColor: 'text-rose-200 border-rose-400/40 bg-rose-500/15', tier: 'premium', goldPrice: 0, cashPrice: 2.49 },
  { id: 'smitten', emoji: '💘', label: 'Smitten', badgeColor: 'text-pink-200 border-pink-400/40 bg-pink-500/15', tier: 'premium', goldPrice: 0, cashPrice: 2.49 },
  { id: 'cheeks_puffed', emoji: '😚', label: 'Pouty Cute', badgeColor: 'text-fuchsia-200 border-fuchsia-400/40 bg-fuchsia-500/15', tier: 'premium', goldPrice: 0, cashPrice: 2.49 },
  { id: 'giggle', emoji: '🤭', label: 'Giggle', badgeColor: 'text-rose-200 border-rose-300/40 bg-rose-400/15', tier: 'premium', goldPrice: 0, cashPrice: 2.49 },
  { id: 'serene', emoji: '🕊️', label: 'Serene', badgeColor: 'text-amber-100 border-amber-200/40 bg-amber-300/15', tier: 'premium', goldPrice: 0, cashPrice: 2.49 },
  { id: 'mischievous', emoji: '😈', label: 'Mischievous', badgeColor: 'text-purple-200 border-purple-400/40 bg-purple-500/15', tier: 'premium', goldPrice: 0, cashPrice: 2.49 },
  { id: 'butterflies', emoji: '🦋', label: 'Butterflies', badgeColor: 'text-pink-200 border-pink-300/40 bg-pink-400/15', tier: 'premium', goldPrice: 0, cashPrice: 2.49 },
  { id: 'melt', emoji: '🫠', label: 'Melt', badgeColor: 'text-orange-200 border-orange-300/40 bg-orange-400/15', tier: 'premium', goldPrice: 0, cashPrice: 2.49 },
  { id: 'soulful_gaze', emoji: '✨', label: 'Soulful Gaze', badgeColor: 'text-yellow-100 border-yellow-300/40 bg-yellow-400/15', tier: 'premium', goldPrice: 0, cashPrice: 2.49 },
];

export const MI_AMOR_EXPRESSIONS: MiAmorExpressionOption[] = [
  ...AVATAR_FACIAL_EXPRESSIONS.map((e) => ({
    ...e,
    tier: 'standard' as const,
    goldPrice: 0,
    cashPrice: 0,
  })),
  ...MI_AMOR_EXTRA_EXPRESSIONS,
];

const VALID_EXPRESSION_IDS = new Set<string>([
  ...AVATAR_FACIAL_EXPRESSIONS.map((e) => e.id),
  ...MI_AMOR_EXTRA_EXPRESSIONS.map((e) => e.id),
]);

export function normalizeExpressionId(emotion?: string | null): MiAmorExpressionId {
  const key = String(emotion || '').trim().toLowerCase();
  if (key === 'talking' || !key) return 'neutral';
  if (VALID_EXPRESSION_IDS.has(key)) return key as MiAmorExpressionId;
  return 'neutral';
}

export type LipSyncIntensity = 'subtle' | 'balanced' | 'expressive';

export const LIP_SYNC_INTENSITY_SCALES: Record<LipSyncIntensity, number> = {
  subtle: 0.65,
  balanced: 1.0,
  expressive: 1.25,
};

export function normalizeLipSyncIntensity(intensity?: string | null): LipSyncIntensity {
  const key = String(intensity || '').trim().toLowerCase();
  return key === 'subtle' || key === 'expressive' ? key : 'balanced';
}

export function getLipSyncIntensityScale(intensity?: string | null): number {
  return LIP_SYNC_INTENSITY_SCALES[normalizeLipSyncIntensity(intensity)] ?? 1.0;
}

export interface GlbExpressionFrameOptions {
  isSpeaking: boolean;
  talkValue: number;
  blinkVal: number;
  smileStrength?: number;
  time?: number;
  lerpAlpha?: number;
  dt?: number;
  immediateBoost?: boolean;
  expressionIntensity?: number;
  lipSync?: VisemeWeights | null;
  lipSyncIntensity?: LipSyncIntensity;
  lipSyncScale?: number;
  eyeGazeX?: number;
  eyeGazeY?: number;
  vocalBrowBoost?: number;
  cheekWarmth?: number;
}

export interface VrmExpressionFrameOptions extends GlbExpressionFrameOptions {
  gestureWeight?: number;
  activeGesture?: string | null;
}

function setMorphTarget(
  dict: Record<string, number>,
  inf: number[],
  key: string,
  target: number,
  alpha: number
) {
  const idx = dict[key];
  if (idx === undefined) return;
  const next = alpha >= 1 ? target : THREE.MathUtils.lerp(inf[idx] || 0, target, alpha);
  inf[idx] = next < 0.006 ? 0 : next;
}

function setMorphPair(
  dict: Record<string, number>,
  inf: number[],
  primaryKey: string,
  altKey: string | null,
  target: number,
  alpha: number
) {
  const key = dict[primaryKey] !== undefined ? primaryKey : altKey && dict[altKey] !== undefined ? altKey : null;
  if (!key) return;
  const idx = dict[key];
  const next = alpha >= 1 ? target : THREE.MathUtils.lerp(inf[idx] || 0, target, alpha);
  inf[idx] = next < 0.006 ? 0 : next;
}

function setVisemeMorph(
  dict: Record<string, number>,
  inf: number[],
  key: string,
  target: number,
  openAlpha: number,
  closeAlpha: number
) {
  const idx = dict[key];
  if (idx === undefined) return;
  const curr = inf[idx] || 0;
  const a = openAlpha >= 1 ? 1 : target < curr ? closeAlpha : openAlpha;
  const next = a >= 1 ? target : THREE.MathUtils.lerp(curr, target, a);
  inf[idx] = next < 0.006 ? 0 : next;
}

function setVisemePair(
  dict: Record<string, number>,
  inf: number[],
  primaryKey: string,
  altKey: string | null,
  target: number,
  openAlpha: number,
  closeAlpha: number
) {
  const key = dict[primaryKey] !== undefined ? primaryKey : altKey && dict[altKey] !== undefined ? altKey : null;
  if (!key) return;
  const idx = dict[key];
  const curr = inf[idx] || 0;
  const a = openAlpha >= 1 ? 1 : target < curr ? closeAlpha : openAlpha;
  const next = a >= 1 ? target : THREE.MathUtils.lerp(curr, target, a);
  inf[idx] = next < 0.006 ? 0 : next;
}

const ROCKETBOX_MANAGED_KEYS = [
  'AK_01_BrowDownLeft',
  'AK_02_BrowDownRight',
  'AK_03_BrowInnerUp',
  'AK_04_BrowOuterUpLeft',
  'AK_05_BrowOuterUpRight',
  'AK_06_CheekPuff',
  'AK_07_CheekSquintLeft',
  'AK_08_CheekSquintRight',
  'AK_19_EyeSquintLeft',
  'AK_20_EyeSquintRight',
  'AK_21_EyeWideLeft',
  'AK_22_EyeWideRight',
  'AK_25_JawOpen',
  'AK_30_MouthFrownLeft',
  'AK_31_MouthFrownRight',
  'AK_32_MouthFunnel',
  'AK_36_MouthPressLeft',
  'AK_37_MouthPressRight',
  'AK_38_MouthPucker',
  'AK_44_MouthSmileLeft',
  'AK_45_MouthSmileRight',
  'AK_48_MouthUpperUpLeft',
  'AK_49_MouthUpperUpRight',
  'AK_50_NoseSneerLeft',
  'AK_51_NoseSneerRight',
  'AK_52_TongueOut',
] as const;

const VALID_MANAGED_KEYS = [
  'h_expressions.RsmileClose_h',
  'h_expressions.LsmileClose_h',
  'h_expressions.RsmileOpen_h',
  'h_expressions.LsmileOpen_h',
  'h_expressions.RmouthSad_h',
  'h_expressions.LmouthSad_h',
  'h_expressions.Rsad_h',
  'h_expressions.Lsad_h',
  'h_expressions.Rpityful_h',
  'h_expressions.Lpityful_h',
  'h_expressions.Rdisgust_h',
  'h_expressions.Ldisgust_h',
  'h_expressions.Kiss_h',
  'h_expressions.Shout_h',
  'h_expressions.ReyeOpen_h',
  'h_expressions.LeyeOpen_h',
  'h_expressions.Rsquint_h',
  'h_expressions.Lsquint_h',
  'h_expressions.RbrowUp_h',
  'h_expressions.LbrowUp_h',
  'h_expressions.RRbrowUp_h',
  'h_expressions.LLbrowUp_h',
  'h_expressions.RbrowDown_h',
  'h_expressions.LbrowDown_h',
  'h_expressions.Rnostril_h',
  'h_expressions.Lnostril_h',
  'OutMiddle_tg_h',
] as const;

const ARKIT_CAMEL_MANAGED_KEYS = [
  'mouthSmile',
  'mouthSmileLeft',
  'mouthSmileRight',
  'mouthFrownLeft',
  'mouthFrownRight',
  'browDownLeft',
  'browDownRight',
  'browInnerUp',
  'browOuterUpLeft',
  'browOuterUpRight',
  'eyeSquintLeft',
  'eyeSquintRight',
  'eyeWideLeft',
  'eyeWideRight',
  'cheekSquintLeft',
  'cheekSquintRight',
  'cheekPuff',
  'mouthPucker',
  'mouthFunnel',
  'noseSneerLeft',
  'noseSneerRight',
  'tongueOut',
] as const;

function buildRocketboxTargets(
  expr: MiAmorExpressionId,
  { isSpeaking, talkValue, smileStrength }: { isSpeaking: boolean; talkValue: number; smileStrength: number }
): Record<string, number> {
  const t: Record<string, number> = {};
  const speechJaw = isSpeaking ? Math.min(talkValue * 0.52, 0.65) : 0;
  const speechBrow = isSpeaking ? Math.min(0.18, talkValue * 0.22) : 0.04;
  const baseSmile = Math.max(0.14, smileStrength * 0.36);

  switch (expr) {
    case 'happy':
      t.AK_44_MouthSmileLeft = 0.52;
      t.AK_45_MouthSmileRight = 0.52;
      t.AK_07_CheekSquintLeft = 0.26;
      t.AK_08_CheekSquintRight = 0.26;
      t.AK_03_BrowInnerUp = Math.max(speechBrow, 0.08);
      break;
    case 'laughing':
      t.AK_44_MouthSmileLeft = 0.78;
      t.AK_45_MouthSmileRight = 0.78;
      t.AK_07_CheekSquintLeft = 0.48;
      t.AK_08_CheekSquintRight = 0.48;
      t.AK_19_EyeSquintLeft = 0.35;
      t.AK_20_EyeSquintRight = 0.35;
      t.AK_25_JawOpen = 0.38;
      break;
    case 'surprised':
      t.AK_03_BrowInnerUp = 0.62;
      t.AK_04_BrowOuterUpLeft = 0.62;
      t.AK_05_BrowOuterUpRight = 0.62;
      t.AK_21_EyeWideLeft = 0.68;
      t.AK_22_EyeWideRight = 0.68;
      t.AK_25_JawOpen = 0.46;
      t.AK_32_MouthFunnel = 0.28;
      break;
    case 'thinking':
      t.AK_01_BrowDownLeft = 0.45;
      t.AK_05_BrowOuterUpRight = 0.42;
      t.AK_19_EyeSquintLeft = 0.28;
      t.AK_36_MouthPressLeft = 0.28;
      t.AK_37_MouthPressRight = 0.22;
      break;
    case 'empathetic':
      t.AK_03_BrowInnerUp = 0.54;
      t.AK_44_MouthSmileLeft = 0.22;
      t.AK_45_MouthSmileRight = 0.22;
      t.AK_07_CheekSquintLeft = 0.14;
      t.AK_08_CheekSquintRight = 0.14;
      break;
    case 'sad':
      t.AK_03_BrowInnerUp = 0.56;
      t.AK_01_BrowDownLeft = 0.22;
      t.AK_02_BrowDownRight = 0.22;
      t.AK_30_MouthFrownLeft = 0.68;
      t.AK_31_MouthFrownRight = 0.68;
      break;
    case 'angry':
      t.AK_01_BrowDownLeft = 0.82;
      t.AK_02_BrowDownRight = 0.82;
      t.AK_19_EyeSquintLeft = 0.42;
      t.AK_20_EyeSquintRight = 0.42;
      t.AK_30_MouthFrownLeft = 0.48;
      t.AK_31_MouthFrownRight = 0.48;
      t.AK_50_NoseSneerLeft = 0.36;
      t.AK_51_NoseSneerRight = 0.36;
      break;
    case 'wink':
      t.AK_44_MouthSmileLeft = 0.58;
      t.AK_45_MouthSmileRight = 0.38;
      t.AK_07_CheekSquintLeft = 0.22;
      t.AK_08_CheekSquintRight = 0.44;
      t.AK_04_BrowOuterUpLeft = 0.26;
      break;
    case 'kiss':
      t.AK_38_MouthPucker = 0.84;
      t.AK_32_MouthFunnel = 0.25;
      t.AK_07_CheekSquintLeft = 0.18;
      t.AK_08_CheekSquintRight = 0.18;
      break;
    case 'disgusted':
      t.AK_50_NoseSneerLeft = 0.78;
      t.AK_51_NoseSneerRight = 0.78;
      t.AK_01_BrowDownLeft = 0.46;
      t.AK_02_BrowDownRight = 0.46;
      t.AK_48_MouthUpperUpLeft = 0.52;
      t.AK_49_MouthUpperUpRight = 0.52;
      t.AK_30_MouthFrownLeft = 0.36;
      t.AK_31_MouthFrownRight = 0.36;
      break;
    case 'playful':
      t.AK_44_MouthSmileLeft = 0.52;
      t.AK_45_MouthSmileRight = 0.52;
      t.AK_52_TongueOut = 0.82;
      t.AK_25_JawOpen = 0.32;
      t.AK_04_BrowOuterUpLeft = 0.34;
      break;
    case 'flirty':
      t.AK_44_MouthSmileLeft = 0.54;
      t.AK_45_MouthSmileRight = 0.24;
      t.AK_04_BrowOuterUpLeft = 0.36;
      t.AK_01_BrowDownRight = 0.18;
      t.AK_19_EyeSquintLeft = 0.22;
      t.AK_20_EyeSquintRight = 0.28;
      break;
    case 'blushing':
      t.AK_44_MouthSmileLeft = 0.62;
      t.AK_45_MouthSmileRight = 0.62;
      t.AK_07_CheekSquintLeft = 0.42;
      t.AK_08_CheekSquintRight = 0.42;
      t.AK_03_BrowInnerUp = 0.28;
      t.AK_19_EyeSquintLeft = 0.18;
      t.AK_20_EyeSquintRight = 0.18;
      break;
    case 'dreamy':
      t.AK_44_MouthSmileLeft = 0.38;
      t.AK_45_MouthSmileRight = 0.38;
      t.AK_03_BrowInnerUp = 0.22;
      t.AK_19_EyeSquintLeft = 0.3;
      t.AK_20_EyeSquintRight = 0.3;
      break;
    case 'smirk':
      t.AK_44_MouthSmileLeft = 0.68;
      t.AK_45_MouthSmileRight = 0.12;
      t.AK_04_BrowOuterUpLeft = 0.24;
      t.AK_02_BrowDownRight = 0.2;
      t.AK_07_CheekSquintLeft = 0.24;
      break;
    case 'curious':
      t.AK_04_BrowOuterUpLeft = 0.58;
      t.AK_02_BrowDownRight = 0.3;
      t.AK_03_BrowInnerUp = 0.24;
      t.AK_32_MouthFunnel = 0.18;
      t.AK_44_MouthSmileLeft = 0.18;
      t.AK_45_MouthSmileRight = 0.18;
      break;
    case 'relieved':
      t.AK_44_MouthSmileLeft = 0.4;
      t.AK_45_MouthSmileRight = 0.4;
      t.AK_03_BrowInnerUp = 0.16;
      t.AK_19_EyeSquintLeft = 0.24;
      t.AK_20_EyeSquintRight = 0.24;
      t.AK_32_MouthFunnel = 0.2;
      break;
    case 'proud':
      t.AK_44_MouthSmileLeft = 0.58;
      t.AK_45_MouthSmileRight = 0.58;
      t.AK_07_CheekSquintLeft = 0.28;
      t.AK_08_CheekSquintRight = 0.28;
      t.AK_04_BrowOuterUpLeft = 0.18;
      t.AK_05_BrowOuterUpRight = 0.18;
      break;
    case 'shy':
      t.AK_44_MouthSmileLeft = 0.32;
      t.AK_45_MouthSmileRight = 0.32;
      t.AK_03_BrowInnerUp = 0.38;
      t.AK_36_MouthPressLeft = 0.24;
      t.AK_37_MouthPressRight = 0.24;
      t.AK_07_CheekSquintLeft = 0.2;
      t.AK_08_CheekSquintRight = 0.2;
      break;
    case 'starstruck':
      t.AK_44_MouthSmileLeft = 0.82;
      t.AK_45_MouthSmileRight = 0.82;
      t.AK_21_EyeWideLeft = 0.62;
      t.AK_22_EyeWideRight = 0.62;
      t.AK_03_BrowInnerUp = 0.54;
      t.AK_04_BrowOuterUpLeft = 0.48;
      t.AK_05_BrowOuterUpRight = 0.48;
      t.AK_25_JawOpen = 0.26;
      break;
    case 'adore':
      t.AK_44_MouthSmileLeft = 0.68;
      t.AK_45_MouthSmileRight = 0.68;
      t.AK_07_CheekSquintLeft = 0.48;
      t.AK_08_CheekSquintRight = 0.48;
      t.AK_03_BrowInnerUp = 0.42;
      t.AK_19_EyeSquintLeft = 0.22;
      t.AK_20_EyeSquintRight = 0.22;
      break;
    case 'smitten':
      t.AK_44_MouthSmileLeft = 0.72;
      t.AK_45_MouthSmileRight = 0.72;
      t.AK_07_CheekSquintLeft = 0.5;
      t.AK_08_CheekSquintRight = 0.5;
      t.AK_38_MouthPucker = 0.22;
      t.AK_03_BrowInnerUp = 0.36;
      break;
    case 'cheeks_puffed':
      t.AK_06_CheekPuff = 0.85;
      t.AK_38_MouthPucker = 0.52;
      t.AK_01_BrowDownLeft = 0.16;
      t.AK_02_BrowDownRight = 0.16;
      break;
    case 'giggle':
      t.AK_44_MouthSmileLeft = 0.74;
      t.AK_45_MouthSmileRight = 0.74;
      t.AK_07_CheekSquintLeft = 0.52;
      t.AK_08_CheekSquintRight = 0.52;
      t.AK_19_EyeSquintLeft = 0.42;
      t.AK_20_EyeSquintRight = 0.42;
      t.AK_36_MouthPressLeft = 0.18;
      t.AK_37_MouthPressRight = 0.18;
      break;
    case 'serene':
      t.AK_44_MouthSmileLeft = 0.34;
      t.AK_45_MouthSmileRight = 0.34;
      t.AK_19_EyeSquintLeft = 0.28;
      t.AK_20_EyeSquintRight = 0.28;
      t.AK_07_CheekSquintLeft = 0.18;
      t.AK_08_CheekSquintRight = 0.18;
      break;
    case 'mischievous':
      t.AK_44_MouthSmileLeft = 0.72;
      t.AK_45_MouthSmileRight = 0.42;
      t.AK_01_BrowDownLeft = 0.44;
      t.AK_02_BrowDownRight = 0.34;
      t.AK_19_EyeSquintLeft = 0.3;
      t.AK_20_EyeSquintRight = 0.3;
      break;
    case 'butterflies':
      t.AK_44_MouthSmileLeft = 0.56;
      t.AK_45_MouthSmileRight = 0.56;
      t.AK_03_BrowInnerUp = 0.46;
      t.AK_21_EyeWideLeft = 0.24;
      t.AK_22_EyeWideRight = 0.24;
      t.AK_07_CheekSquintLeft = 0.34;
      t.AK_08_CheekSquintRight = 0.34;
      break;
    case 'melt':
      t.AK_44_MouthSmileLeft = 0.64;
      t.AK_45_MouthSmileRight = 0.64;
      t.AK_03_BrowInnerUp = 0.34;
      t.AK_19_EyeSquintLeft = 0.36;
      t.AK_20_EyeSquintRight = 0.36;
      t.AK_07_CheekSquintLeft = 0.4;
      t.AK_08_CheekSquintRight = 0.4;
      break;
    case 'soulful_gaze':
      t.AK_44_MouthSmileLeft = 0.3;
      t.AK_45_MouthSmileRight = 0.3;
      t.AK_03_BrowInnerUp = 0.36;
      t.AK_07_CheekSquintLeft = 0.18;
      t.AK_08_CheekSquintRight = 0.18;
      t.AK_21_EyeWideLeft = 0.22;
      t.AK_22_EyeWideRight = 0.22;
      break;
    case 'neutral':
    default:
      t.AK_44_MouthSmileLeft = baseSmile;
      t.AK_45_MouthSmileRight = baseSmile;
      t.AK_07_CheekSquintLeft = 0.06;
      t.AK_08_CheekSquintRight = 0.06;
      t.AK_03_BrowInnerUp = speechBrow;
      break;
  }

  t.AK_25_JawOpen = Math.max(t.AK_25_JawOpen || 0, speechJaw);
  return t;
}

function buildValidTargets(
  expr: MiAmorExpressionId,
  { isSpeaking, talkValue, smileStrength }: { isSpeaking: boolean; talkValue: number; smileStrength: number }
): Record<string, number> {
  const t: Record<string, number> = {};
  const speechBrow = isSpeaking ? Math.min(0.16, talkValue * 0.2) : 0.04;
  const baseSmile = Math.max(0.12, smileStrength * 0.32) * (isSpeaking ? 0.55 : 1);

  switch (expr) {
    case 'happy':
      t['h_expressions.RsmileClose_h'] = 0.38 * (isSpeaking ? 0.55 : 1);
      t['h_expressions.LsmileClose_h'] = 0.38 * (isSpeaking ? 0.55 : 1);
      t['h_expressions.Rsquint_h'] = 0.22;
      t['h_expressions.Lsquint_h'] = 0.22;
      t['h_expressions.RbrowUp_h'] = Math.max(speechBrow, 0.08);
      t['h_expressions.LbrowUp_h'] = Math.max(speechBrow, 0.08);
      break;
    case 'laughing':
      t['h_expressions.RsmileOpen_h'] = 0.72;
      t['h_expressions.LsmileOpen_h'] = 0.72;
      t['h_expressions.Rsquint_h'] = 0.42;
      t['h_expressions.Lsquint_h'] = 0.42;
      t['h_expressions.Shout_h'] = 0.18;
      break;
    case 'surprised':
      t['h_expressions.RbrowUp_h'] = 0.68;
      t['h_expressions.LbrowUp_h'] = 0.68;
      t['h_expressions.RRbrowUp_h'] = 0.55;
      t['h_expressions.LLbrowUp_h'] = 0.55;
      t['h_expressions.ReyeOpen_h'] = 0.65;
      t['h_expressions.LeyeOpen_h'] = 0.65;
      t['h_expressions.Shout_h'] = 0.34;
      break;
    case 'thinking':
      t['h_expressions.LbrowDown_h'] = 0.45;
      t['h_expressions.RbrowUp_h'] = 0.42;
      t['h_expressions.Lsquint_h'] = 0.28;
      break;
    case 'empathetic':
      t['h_expressions.Rpityful_h'] = 0.48;
      t['h_expressions.Lpityful_h'] = 0.48;
      t['h_expressions.RbrowUp_h'] = 0.38;
      t['h_expressions.LbrowUp_h'] = 0.38;
      t['h_expressions.RsmileClose_h'] = 0.16;
      t['h_expressions.LsmileClose_h'] = 0.16;
      break;
    case 'sad':
      t['h_expressions.Rsad_h'] = 0.68;
      t['h_expressions.Lsad_h'] = 0.68;
      t['h_expressions.RmouthSad_h'] = 0.72;
      t['h_expressions.LmouthSad_h'] = 0.72;
      t['h_expressions.Rpityful_h'] = 0.42;
      t['h_expressions.Lpityful_h'] = 0.42;
      break;
    case 'angry':
      t['h_expressions.RbrowDown_h'] = 0.85;
      t['h_expressions.LbrowDown_h'] = 0.85;
      t['h_expressions.Rsquint_h'] = 0.45;
      t['h_expressions.Lsquint_h'] = 0.45;
      t['h_expressions.RmouthSad_h'] = 0.45;
      t['h_expressions.LmouthSad_h'] = 0.45;
      t['h_expressions.Rnostril_h'] = 0.48;
      t['h_expressions.Lnostril_h'] = 0.48;
      break;
    case 'wink':
      t['h_expressions.LsmileClose_h'] = 0.56;
      t['h_expressions.RsmileClose_h'] = 0.42;
      t['h_expressions.LbrowUp_h'] = 0.28;
      break;
    case 'kiss':
      t['h_expressions.Kiss_h'] = 0.88;
      t['h_expressions.Rsquint_h'] = 0.16;
      t['h_expressions.Lsquint_h'] = 0.16;
      break;
    case 'disgusted':
      t['h_expressions.Rdisgust_h'] = 0.84;
      t['h_expressions.Ldisgust_h'] = 0.84;
      t['h_expressions.RbrowDown_h'] = 0.45;
      t['h_expressions.LbrowDown_h'] = 0.45;
      t['h_expressions.Rnostril_h'] = 0.52;
      t['h_expressions.Lnostril_h'] = 0.52;
      break;
    case 'playful':
      t['h_expressions.RsmileOpen_h'] = 0.44;
      t['h_expressions.LsmileOpen_h'] = 0.44;
      t['OutMiddle_tg_h'] = 0.85;
      t['h_expressions.LbrowUp_h'] = 0.34;
      break;
    case 'flirty':
      t['h_expressions.LsmileClose_h'] = 0.52;
      t['h_expressions.RsmileClose_h'] = 0.24;
      t['h_expressions.LbrowUp_h'] = 0.36;
      t['h_expressions.RbrowDown_h'] = 0.16;
      t['h_expressions.Lsquint_h'] = 0.22;
      t['h_expressions.Rsquint_h'] = 0.28;
      break;
    case 'blushing':
      t['h_expressions.LsmileClose_h'] = 0.58;
      t['h_expressions.RsmileClose_h'] = 0.58;
      t['h_expressions.Lsquint_h'] = 0.36;
      t['h_expressions.Rsquint_h'] = 0.36;
      t['h_expressions.LbrowUp_h'] = 0.24;
      t['h_expressions.RbrowUp_h'] = 0.24;
      break;
    case 'dreamy':
      t['h_expressions.LsmileClose_h'] = 0.38;
      t['h_expressions.RsmileClose_h'] = 0.38;
      t['h_expressions.Lsquint_h'] = 0.32;
      t['h_expressions.Rsquint_h'] = 0.32;
      t['h_expressions.LbrowUp_h'] = 0.18;
      t['h_expressions.RbrowUp_h'] = 0.18;
      break;
    case 'smirk':
      t['h_expressions.LsmileClose_h'] = 0.66;
      t['h_expressions.RsmileClose_h'] = 0.12;
      t['h_expressions.LbrowUp_h'] = 0.26;
      t['h_expressions.RbrowDown_h'] = 0.18;
      break;
    case 'curious':
      t['h_expressions.LbrowUp_h'] = 0.56;
      t['h_expressions.RbrowDown_h'] = 0.28;
      t['h_expressions.LeyeOpen_h'] = 0.28;
      t['h_expressions.LsmileClose_h'] = 0.18;
      t['h_expressions.RsmileClose_h'] = 0.18;
      break;
    case 'relieved':
      t['h_expressions.LsmileClose_h'] = 0.4;
      t['h_expressions.RsmileClose_h'] = 0.4;
      t['h_expressions.Lsquint_h'] = 0.22;
      t['h_expressions.Rsquint_h'] = 0.22;
      break;
    case 'proud':
      t['h_expressions.LsmileClose_h'] = 0.56;
      t['h_expressions.RsmileClose_h'] = 0.56;
      t['h_expressions.Lsquint_h'] = 0.26;
      t['h_expressions.Rsquint_h'] = 0.26;
      t['h_expressions.LLbrowUp_h'] = 0.18;
      t['h_expressions.RRbrowUp_h'] = 0.18;
      break;
    case 'shy':
      t['h_expressions.LsmileClose_h'] = 0.3;
      t['h_expressions.RsmileClose_h'] = 0.3;
      t['h_expressions.Lpityful_h'] = 0.26;
      t['h_expressions.Rpityful_h'] = 0.26;
      t['h_expressions.Lsquint_h'] = 0.18;
      t['h_expressions.Rsquint_h'] = 0.18;
      break;
    case 'starstruck':
      t['h_expressions.LsmileOpen_h'] = 0.72;
      t['h_expressions.RsmileOpen_h'] = 0.72;
      t['h_expressions.LeyeOpen_h'] = 0.58;
      t['h_expressions.ReyeOpen_h'] = 0.58;
      t['h_expressions.LbrowUp_h'] = 0.54;
      t['h_expressions.RbrowUp_h'] = 0.54;
      break;
    case 'adore':
      t['h_expressions.LsmileClose_h'] = 0.64;
      t['h_expressions.RsmileClose_h'] = 0.64;
      t['h_expressions.Lsquint_h'] = 0.42;
      t['h_expressions.Rsquint_h'] = 0.42;
      t['h_expressions.LbrowUp_h'] = 0.36;
      t['h_expressions.RbrowUp_h'] = 0.36;
      break;
    case 'smitten':
      t['h_expressions.LsmileClose_h'] = 0.68;
      t['h_expressions.RsmileClose_h'] = 0.68;
      t['h_expressions.Kiss_h'] = 0.22;
      t['h_expressions.Lsquint_h'] = 0.36;
      t['h_expressions.Rsquint_h'] = 0.36;
      break;
    case 'cheeks_puffed':
      t['h_expressions.Kiss_h'] = 0.62;
      t['h_expressions.LbrowDown_h'] = 0.18;
      t['h_expressions.RbrowDown_h'] = 0.18;
      break;
    case 'giggle':
      t['h_expressions.LsmileClose_h'] = 0.7;
      t['h_expressions.RsmileClose_h'] = 0.7;
      t['h_expressions.Lsquint_h'] = 0.48;
      t['h_expressions.Rsquint_h'] = 0.48;
      break;
    case 'serene':
      t['h_expressions.LsmileClose_h'] = 0.32;
      t['h_expressions.RsmileClose_h'] = 0.32;
      t['h_expressions.Lsquint_h'] = 0.26;
      t['h_expressions.Rsquint_h'] = 0.26;
      break;
    case 'mischievous':
      t['h_expressions.LsmileClose_h'] = 0.68;
      t['h_expressions.RsmileClose_h'] = 0.4;
      t['h_expressions.LbrowDown_h'] = 0.42;
      t['h_expressions.RbrowDown_h'] = 0.34;
      t['h_expressions.Lsquint_h'] = 0.28;
      t['h_expressions.Rsquint_h'] = 0.28;
      break;
    case 'butterflies':
      t['h_expressions.LsmileClose_h'] = 0.54;
      t['h_expressions.RsmileClose_h'] = 0.54;
      t['h_expressions.LbrowUp_h'] = 0.42;
      t['h_expressions.RbrowUp_h'] = 0.42;
      t['h_expressions.LeyeOpen_h'] = 0.22;
      t['h_expressions.ReyeOpen_h'] = 0.22;
      break;
    case 'melt':
      t['h_expressions.LsmileClose_h'] = 0.6;
      t['h_expressions.RsmileClose_h'] = 0.6;
      t['h_expressions.Lsquint_h'] = 0.38;
      t['h_expressions.Rsquint_h'] = 0.38;
      t['h_expressions.Lpityful_h'] = 0.22;
      t['h_expressions.Rpityful_h'] = 0.22;
      break;
    case 'soulful_gaze':
      t['h_expressions.LsmileClose_h'] = 0.28;
      t['h_expressions.RsmileClose_h'] = 0.28;
      t['h_expressions.LbrowUp_h'] = 0.32;
      t['h_expressions.RbrowUp_h'] = 0.32;
      t['h_expressions.LeyeOpen_h'] = 0.24;
      t['h_expressions.ReyeOpen_h'] = 0.24;
      break;
    case 'neutral':
    default:
      t['h_expressions.RsmileClose_h'] = baseSmile;
      t['h_expressions.LsmileClose_h'] = baseSmile;
      t['h_expressions.RbrowUp_h'] = speechBrow;
      t['h_expressions.LbrowUp_h'] = speechBrow;
      break;
  }
  return t;
}

function buildArkitCamelTargets(
  expr: MiAmorExpressionId,
  { isSpeaking, talkValue, smileStrength }: { isSpeaking: boolean; talkValue: number; smileStrength: number }
): Record<string, number> {
  const t: Record<string, number> = {};
  const speechJaw = isSpeaking ? Math.min(talkValue * 0.85, 0.95) : 0;
  const baseSmile = Math.max(0.12, smileStrength * 0.55);

  switch (expr) {
    case 'happy':
      t.mouthSmile = 0.72;
      t.mouthSmileLeft = 0.64;
      t.mouthSmileRight = 0.64;
      t.cheekSquintLeft = 0.28;
      t.cheekSquintRight = 0.28;
      break;
    case 'laughing':
      t.mouthSmile = 0.92;
      t.mouthSmileLeft = 0.88;
      t.mouthSmileRight = 0.88;
      t.cheekSquintLeft = 0.48;
      t.cheekSquintRight = 0.48;
      t.eyeSquintLeft = 0.35;
      t.eyeSquintRight = 0.35;
      t.jawOpen = 0.42;
      break;
    case 'surprised':
      t.browInnerUp = 0.68;
      t.browOuterUpLeft = 0.68;
      t.browOuterUpRight = 0.68;
      t.eyeWideLeft = 0.7;
      t.eyeWideRight = 0.7;
      t.jawOpen = 0.5;
      t.mouthFunnel = 0.3;
      break;
    case 'thinking':
      t.browDownLeft = 0.45;
      t.browOuterUpRight = 0.42;
      t.eyeSquintLeft = 0.26;
      break;
    case 'empathetic':
      t.browInnerUp = 0.52;
      t.mouthSmile = 0.28;
      t.mouthSmileLeft = 0.24;
      t.mouthSmileRight = 0.24;
      break;
    case 'sad':
      t.browInnerUp = 0.58;
      t.browDownLeft = 0.22;
      t.browDownRight = 0.22;
      t.mouthFrownLeft = 0.72;
      t.mouthFrownRight = 0.72;
      break;
    case 'angry':
      t.browDownLeft = 0.82;
      t.browDownRight = 0.82;
      t.eyeSquintLeft = 0.42;
      t.eyeSquintRight = 0.42;
      t.mouthFrownLeft = 0.52;
      t.mouthFrownRight = 0.52;
      t.noseSneerLeft = 0.38;
      t.noseSneerRight = 0.38;
      break;
    case 'wink':
      t.mouthSmile = 0.62;
      t.mouthSmileLeft = 0.62;
      t.mouthSmileRight = 0.38;
      t.browOuterUpLeft = 0.28;
      t.cheekSquintRight = 0.4;
      break;
    case 'kiss':
      t.mouthPucker = 0.88;
      t.mouthFunnel = 0.24;
      break;
    case 'disgusted':
      t.noseSneerLeft = 0.78;
      t.noseSneerRight = 0.78;
      t.browDownLeft = 0.48;
      t.browDownRight = 0.48;
      t.mouthFrownLeft = 0.4;
      t.mouthFrownRight = 0.4;
      break;
    case 'playful':
      t.mouthSmile = 0.56;
      t.mouthSmileLeft = 0.56;
      t.mouthSmileRight = 0.56;
      t.tongueOut = 0.85;
      t.jawOpen = 0.34;
      t.browOuterUpLeft = 0.35;
      break;
    case 'flirty':
      t.mouthSmile = 0.44;
      t.mouthSmileLeft = 0.6;
      t.mouthSmileRight = 0.24;
      t.browOuterUpLeft = 0.36;
      t.browDownRight = 0.18;
      t.eyeSquintLeft = 0.2;
      t.eyeSquintRight = 0.28;
      break;
    case 'blushing':
      t.mouthSmile = 0.66;
      t.mouthSmileLeft = 0.62;
      t.mouthSmileRight = 0.62;
      t.cheekSquintLeft = 0.42;
      t.cheekSquintRight = 0.42;
      t.browInnerUp = 0.26;
      break;
    case 'dreamy':
      t.mouthSmile = 0.42;
      t.mouthSmileLeft = 0.38;
      t.mouthSmileRight = 0.38;
      t.eyeSquintLeft = 0.3;
      t.eyeSquintRight = 0.3;
      t.browInnerUp = 0.2;
      break;
    case 'smirk':
      t.mouthSmile = 0.42;
      t.mouthSmileLeft = 0.72;
      t.mouthSmileRight = 0.12;
      t.browOuterUpLeft = 0.24;
      t.browDownRight = 0.2;
      break;
    case 'curious':
      t.browOuterUpLeft = 0.58;
      t.browDownRight = 0.3;
      t.mouthFunnel = 0.2;
      t.mouthSmile = 0.2;
      break;
    case 'relieved':
      t.mouthSmile = 0.44;
      t.eyeSquintLeft = 0.24;
      t.eyeSquintRight = 0.24;
      t.mouthFunnel = 0.18;
      break;
    case 'proud':
      t.mouthSmile = 0.64;
      t.mouthSmileLeft = 0.6;
      t.mouthSmileRight = 0.6;
      t.cheekSquintLeft = 0.28;
      t.cheekSquintRight = 0.28;
      t.browOuterUpLeft = 0.18;
      t.browOuterUpRight = 0.18;
      break;
    case 'shy':
      t.mouthSmile = 0.34;
      t.browInnerUp = 0.38;
      t.cheekSquintLeft = 0.22;
      t.cheekSquintRight = 0.22;
      break;
    case 'starstruck':
      t.mouthSmile = 0.88;
      t.mouthSmileLeft = 0.84;
      t.mouthSmileRight = 0.84;
      t.eyeWideLeft = 0.62;
      t.eyeWideRight = 0.62;
      t.browInnerUp = 0.54;
      t.jawOpen = 0.28;
      break;
    case 'adore':
      t.mouthSmile = 0.74;
      t.mouthSmileLeft = 0.7;
      t.mouthSmileRight = 0.7;
      t.cheekSquintLeft = 0.48;
      t.cheekSquintRight = 0.48;
      t.browInnerUp = 0.4;
      break;
    case 'smitten':
      t.mouthSmile = 0.78;
      t.cheekSquintLeft = 0.5;
      t.cheekSquintRight = 0.5;
      t.mouthPucker = 0.22;
      t.browInnerUp = 0.36;
      break;
    case 'cheeks_puffed':
      t.cheekPuff = 0.88;
      t.mouthPucker = 0.54;
      t.browDownLeft = 0.16;
      t.browDownRight = 0.16;
      break;
    case 'giggle':
      t.mouthSmile = 0.78;
      t.cheekSquintLeft = 0.52;
      t.cheekSquintRight = 0.52;
      t.eyeSquintLeft = 0.42;
      t.eyeSquintRight = 0.42;
      break;
    case 'serene':
      t.mouthSmile = 0.36;
      t.eyeSquintLeft = 0.28;
      t.eyeSquintRight = 0.28;
      break;
    case 'mischievous':
      t.mouthSmileLeft = 0.74;
      t.mouthSmileRight = 0.42;
      t.browDownLeft = 0.44;
      t.browDownRight = 0.34;
      t.eyeSquintLeft = 0.3;
      t.eyeSquintRight = 0.3;
      break;
    case 'butterflies':
      t.mouthSmile = 0.6;
      t.browInnerUp = 0.46;
      t.eyeWideLeft = 0.24;
      t.eyeWideRight = 0.24;
      t.cheekSquintLeft = 0.34;
      t.cheekSquintRight = 0.34;
      break;
    case 'melt':
      t.mouthSmile = 0.68;
      t.browInnerUp = 0.34;
      t.eyeSquintLeft = 0.36;
      t.eyeSquintRight = 0.36;
      t.cheekSquintLeft = 0.4;
      t.cheekSquintRight = 0.4;
      break;
    case 'soulful_gaze':
      t.mouthSmile = 0.32;
      t.browInnerUp = 0.36;
      t.eyeWideLeft = 0.22;
      t.eyeWideRight = 0.22;
      break;
    case 'neutral':
    default:
      t.mouthSmile = baseSmile;
      t.mouthSmileLeft = baseSmile * 0.6;
      t.mouthSmileRight = baseSmile * 0.6;
      break;
  }

  t.jawOpen = Math.max(t.jawOpen || 0, speechJaw);
  return t;
}

/**
 * Applies facial expressions & viseme lip-sync to any GLB mesh (Rocketbox, VALID, ARKit camelCase, or Robot).
 * Managed expression keys smoothly decay back to 0 when switching to another expression.
 */
export function applyFacialExpressionToGlbMesh(
  mesh: THREE.Mesh,
  rawEmotion: string | undefined,
  options: GlbExpressionFrameOptions
): void {
  const dict = mesh.morphTargetDictionary as Record<string, number> | undefined;
  const inf = mesh.morphTargetInfluences as number[] | undefined;
  if (!dict || !inf) return;

  const expr = normalizeExpressionId(rawEmotion);
  const lip = options.lipSync || null;
  const isSpeaking = Boolean(options.isSpeaking);
  const talkValue = lip ? lip.energy : (options.talkValue || 0);
  const blinkVal = options.blinkVal || 0;
  const smileStrength = options.smileStrength ?? 0.3;
  const t = options.time ?? 0;
  const dt = Number.isFinite(options.dt) && (options.dt as number) > 0 ? Math.min(options.dt as number, 0.05) : 0;
  const rawAlpha = options.lerpAlpha ?? (dt > 0 ? 1 - Math.exp(-22 * dt) : 0.42);
  const alpha = options.immediateBoost ? Math.max(rawAlpha, 0.62) : rawAlpha;
  const visemeAlpha = alpha >= 1 ? 1 : lip ? Math.max(alpha, 0.5) : 0.4;
  const visemeCloseAlpha = alpha >= 1 ? 1 : 0.76;
  const lipScale = Number.isFinite(options.lipSyncScale)
    ? Math.max(0.4, Math.min(1.35, options.lipSyncScale as number))
    : getLipSyncIntensityScale(options.lipSyncIntensity);
  const winkRightEye = expr === 'wink' || expr === 'playful';
  const eyeGazeX = Math.max(-1, Math.min(1, options.eyeGazeX ?? 0));
  const eyeGazeY = Math.max(-1, Math.min(1, options.eyeGazeY ?? 0));
  const vocalBrowBoost = Math.max(0, Math.min(0.45, options.vocalBrowBoost ?? 0));
  const cheekWarmth = Math.max(0, Math.min(0.45, options.cheekWarmth ?? 0));
  const eyeRightOut = Math.max(0, eyeGazeX) * 0.72;
  const eyeLeftOut = Math.max(0, -eyeGazeX) * 0.72;
  const eyeUpVal = Math.max(0, eyeGazeY) * 0.65;
  const eyeDownVal = Math.max(0, -eyeGazeY) * 0.65;
  const gazeAlpha = alpha >= 1 ? 1 : Math.max(alpha, 0.28);
  const sculptBase = (mesh.userData?.__sculptBaseKeys as Record<string, number> | undefined) || null;
  const withSculpt = (k: string, val: number) => {
    const baseVal = sculptBase && typeof sculptBase[k] === 'number' ? sculptBase[k] : 0;
    return Math.min(0.95, Math.max(val, baseVal));
  };
  const speechSmileDamp =
    isSpeaking && lip
      ? Math.max(
          0.22,
          1 - Math.min(1, (lip.energy || 0) * 1.15 + (lip.O || 0) * 0.65 + (lip.U || 0) * 0.65 + (lip.PP || 0) * 0.85) * 0.78
        )
      : 1;

  // 1. Expressive Robot morphs
  if (dict.Surprised !== undefined || dict.Angry !== undefined || dict.Sad !== undefined) {
    const robotSurprised = isSpeaking
      ? Math.min(talkValue * 0.72, 0.82)
      : expr === 'surprised' || expr === 'laughing' || expr === 'playful'
      ? 0.82
      : 0;
    const robotAngry = expr === 'angry' || expr === 'disgusted' ? 0.85 : 0;
    const robotSad = expr === 'sad' || expr === 'empathetic' || expr === 'thinking' ? 0.72 : 0;
    setMorphTarget(dict, inf, 'Surprised', robotSurprised, Math.max(alpha, 0.24));
    setMorphTarget(dict, inf, 'Angry', robotAngry, Math.max(alpha, 0.24));
    setMorphTarget(dict, inf, 'Sad', robotSad, Math.max(alpha, 0.24));
  }

  // 2. ARKit camelCase (e.g., realistic-male.glb)
  if (dict.jawOpen !== undefined || dict.viseme_aa !== undefined || dict.mouthSmile !== undefined) {
    const targets = buildArkitCamelTargets(expr, {
      isSpeaking: lip ? false : isSpeaking,
      talkValue,
      smileStrength,
    });
    if (vocalBrowBoost > 0 && expr !== 'angry' && expr !== 'disgusted' && expr !== 'sad') {
      targets.browInnerUp = Math.min(0.85, (targets.browInnerUp ?? 0) + vocalBrowBoost);
      targets.browOuterUpLeft = Math.min(0.75, (targets.browOuterUpLeft ?? 0) + vocalBrowBoost * 0.65);
      targets.browOuterUpRight = Math.min(0.75, (targets.browOuterUpRight ?? 0) + vocalBrowBoost * 0.65);
    }
    if (cheekWarmth > 0 && expr !== 'angry' && expr !== 'disgusted' && expr !== 'sad') {
      targets.cheekSquintLeft = Math.min(0.75, (targets.cheekSquintLeft ?? 0) + cheekWarmth * 0.65);
      targets.cheekSquintRight = Math.min(0.75, (targets.cheekSquintRight ?? 0) + cheekWarmth * 0.65);
      targets.mouthSmile = Math.min(0.85, (targets.mouthSmile ?? 0) + cheekWarmth * 0.45);
      targets.mouthSmileLeft = Math.min(0.85, (targets.mouthSmileLeft ?? 0) + cheekWarmth * 0.35);
      targets.mouthSmileRight = Math.min(0.85, (targets.mouthSmileRight ?? 0) + cheekWarmth * 0.35);
    }
    if (speechSmileDamp < 0.999) {
      if (targets.mouthSmile !== undefined) targets.mouthSmile *= speechSmileDamp;
      if (targets.mouthSmileLeft !== undefined) targets.mouthSmileLeft *= speechSmileDamp;
      if (targets.mouthSmileRight !== undefined) targets.mouthSmileRight *= speechSmileDamp;
    }
    for (const k of ARKIT_CAMEL_MANAGED_KEYS) {
      setMorphTarget(dict, inf, k, withSculpt(k, targets[k] ?? 0), alpha);
    }

    if (lip) {
      const suppressOpen = !isSpeaking || lip.PP > 0.24 || lip.sil > 0.42;
      const openScale = suppressOpen ? 0 : 1;
      const lipJaw = suppressOpen ? 0 : Math.min(0.11, Math.min(0.08, lip.jawOpen * 0.14) * lipScale);
      setVisemeMorph(dict, inf, 'jawOpen', Math.max(targets.jawOpen ?? 0, lipJaw), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(
        dict,
        inf,
        'mouthClose',
        Math.min(0.82, lip.PP * 0.78 + (isSpeaking && lip.sil > 0.55 ? 0.32 : 0)),
        visemeAlpha,
        visemeCloseAlpha
      );
      if (dict.mouthOpen !== undefined) {
        const exprMOpen = expr === 'surprised' ? 0.42 : expr === 'laughing' ? 0.28 : 0;
        setVisemeMorph(dict, inf, 'mouthOpen', exprMOpen, visemeAlpha, visemeCloseAlpha);
      }
      setVisemeMorph(dict, inf, 'viseme_sil', isSpeaking ? Math.min(0.8, lip.sil * 0.8) : 0, visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'viseme_PP', Math.min(0.88, lip.PP * 0.9), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'viseme_FF', Math.min(0.58, lip.FF * 0.62), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'viseme_TH', Math.min(0.55, lip.TH * 0.58), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'viseme_DD', Math.min(0.52, lip.DD * 0.55), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'viseme_kk', Math.min(0.5, lip.KK * 0.54), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'viseme_CH', Math.min(0.54, lip.CH * 0.58), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'viseme_SS', Math.min(0.58, lip.SS * 0.62), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'viseme_nn', Math.min(0.45, lip.DD * 0.36), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'viseme_RR', Math.min(0.48, lip.RR * 0.5), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'viseme_aa', Math.min(0.60, Math.min(0.46, lip.AA * 0.56) * lipScale * openScale), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'viseme_E', Math.min(0.52, Math.min(0.42, lip.E * 0.50) * lipScale * openScale), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'viseme_I', Math.min(0.48, Math.min(0.38, lip.I * 0.46) * lipScale * openScale), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'viseme_O', Math.min(0.56, Math.min(0.45, lip.O * 0.54) * lipScale * openScale), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'viseme_U', Math.min(0.52, Math.min(0.42, lip.U * 0.50) * lipScale * openScale), visemeAlpha, visemeCloseAlpha);
    } else {
      setMorphTarget(dict, inf, 'jawOpen', targets.jawOpen ?? 0, isSpeaking ? 0.38 : alpha);
      setMorphTarget(dict, inf, 'mouthClose', 0, alpha);
      if (dict.mouthOpen !== undefined) {
        const mOpen = isSpeaking ? Math.min(talkValue * 0.45, 0.55) : expr === 'surprised' ? 0.45 : expr === 'laughing' ? 0.32 : 0;
        setMorphTarget(dict, inf, 'mouthOpen', mOpen, 0.35);
      }
      setMorphTarget(dict, inf, 'viseme_aa', isSpeaking ? Math.min(talkValue * 0.75, 0.8) : 0, 0.35);
      setMorphTarget(dict, inf, 'viseme_O', isSpeaking ? Math.max(0, Math.sin(t * 9.0)) * talkValue * 0.35 : 0, 0.3);
      setMorphTarget(dict, inf, 'viseme_E', isSpeaking ? Math.max(0, Math.cos(t * 11.0)) * talkValue * 0.32 : 0, 0.3);
    }

    if (dict.eyeBlinkLeft !== undefined && dict.eyeBlinkRight !== undefined) {
      inf[dict.eyeBlinkLeft] = blinkVal;
      inf[dict.eyeBlinkRight] = winkRightEye ? 1.0 : blinkVal;
    }
    setMorphTarget(dict, inf, 'eyeLookOutRight', eyeRightOut, gazeAlpha);
    setMorphTarget(dict, inf, 'eyeLookInLeft', eyeRightOut, gazeAlpha);
    setMorphTarget(dict, inf, 'eyeLookOutLeft', eyeLeftOut, gazeAlpha);
    setMorphTarget(dict, inf, 'eyeLookInRight', eyeLeftOut, gazeAlpha);
    setMorphTarget(dict, inf, 'eyeLookUpLeft', eyeUpVal, gazeAlpha);
    setMorphTarget(dict, inf, 'eyeLookUpRight', eyeUpVal, gazeAlpha);
    setMorphTarget(dict, inf, 'eyeLookDownLeft', eyeDownVal, gazeAlpha);
    setMorphTarget(dict, inf, 'eyeLookDownRight', eyeDownVal, gazeAlpha);
  }

  // 3. Microsoft Rocketbox 175 blendshapes (AK_* + AA_VI_* visemes)
  if (dict.AK_25_JawOpen !== undefined || dict.AA_VI_10_aa !== undefined) {
    const rbTargets = buildRocketboxTargets(expr, {
      isSpeaking: lip ? false : isSpeaking,
      talkValue,
      smileStrength,
    });
    if (vocalBrowBoost > 0 && expr !== 'angry' && expr !== 'disgusted' && expr !== 'sad') {
      rbTargets.AK_03_BrowInnerUp = Math.min(0.82, (rbTargets.AK_03_BrowInnerUp ?? 0) + vocalBrowBoost);
      rbTargets.AK_04_BrowOuterUpLeft = Math.min(0.72, (rbTargets.AK_04_BrowOuterUpLeft ?? 0) + vocalBrowBoost * 0.65);
      rbTargets.AK_05_BrowOuterUpRight = Math.min(0.72, (rbTargets.AK_05_BrowOuterUpRight ?? 0) + vocalBrowBoost * 0.65);
    }
    if (cheekWarmth > 0 && expr !== 'angry' && expr !== 'disgusted' && expr !== 'sad') {
      rbTargets.AK_07_CheekSquintLeft = Math.min(0.72, (rbTargets.AK_07_CheekSquintLeft ?? 0) + cheekWarmth * 0.6);
      rbTargets.AK_08_CheekSquintRight = Math.min(0.72, (rbTargets.AK_08_CheekSquintRight ?? 0) + cheekWarmth * 0.6);
      rbTargets.AK_44_MouthSmileLeft = Math.min(0.78, (rbTargets.AK_44_MouthSmileLeft ?? 0) + cheekWarmth * 0.36);
      rbTargets.AK_45_MouthSmileRight = Math.min(0.78, (rbTargets.AK_45_MouthSmileRight ?? 0) + cheekWarmth * 0.36);
    }
    if (speechSmileDamp < 0.999) {
      if (rbTargets.AK_44_MouthSmileLeft !== undefined) rbTargets.AK_44_MouthSmileLeft *= speechSmileDamp;
      if (rbTargets.AK_45_MouthSmileRight !== undefined) rbTargets.AK_45_MouthSmileRight *= speechSmileDamp;
    }
    for (const k of ROCKETBOX_MANAGED_KEYS) {
      const targetVal = withSculpt(k, rbTargets[k] ?? 0);
      setMorphTarget(dict, inf, k, targetVal, k === 'AK_25_JawOpen' && isSpeaking ? 0.38 : alpha);
    }

    if (lip) {
      const suppressOpen = !isSpeaking || lip.PP > 0.24 || lip.sil > 0.42;
      const openScale = suppressOpen ? 0 : 1;
      const lipJaw = suppressOpen ? 0 : Math.min(0.30, Math.min(0.24, lip.jawOpen * 0.44) * lipScale);
      setVisemeMorph(dict, inf, 'AK_25_JawOpen', Math.max(rbTargets.AK_25_JawOpen ?? 0, lipJaw), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(
        dict,
        inf,
        'AK_27_MouthClose',
        Math.min(0.88, lip.PP * 0.85 + (isSpeaking && lip.sil > 0.52 ? 0.36 : 0)),
        visemeAlpha,
        visemeCloseAlpha
      );
      setVisemeMorph(dict, inf, 'AK_32_MouthFunnel', Math.min(0.76, Math.min(0.65, lip.O * 0.45 + lip.CH * 0.35 + lip.RR * 0.28) * lipScale * openScale), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'AK_38_MouthPucker', Math.min(0.78, Math.min(0.68, lip.U * 0.56 + lip.O * 0.18) * lipScale * openScale), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'AK_40_MouthRollLower', Math.min(0.62, lip.FF * 0.58), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'AK_36_MouthPressLeft', Math.min(0.55, lip.PP * 0.5), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'AK_37_MouthPressRight', Math.min(0.55, lip.PP * 0.5), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'AA_VI_00_Sil', isSpeaking ? Math.min(0.85, lip.sil * 0.85) : 0, visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'AA_VI_01_PP', Math.min(0.92, lip.PP * 0.94), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'AA_VI_02_FF', Math.min(0.68, lip.FF * 0.72), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'AA_VI_03_TH', Math.min(0.62, lip.TH * 0.66), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'AA_VI_04_DD', Math.min(0.58, lip.DD * 0.62), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'AA_VI_05_KK', Math.min(0.56, lip.KK * 0.6), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'AA_VI_06_CH', Math.min(0.62, lip.CH * 0.66), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'AA_VI_07_SS', Math.min(0.66, lip.SS * 0.7), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'AA_VI_08_nn', Math.min(0.5, lip.DD * 0.4), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'AA_VI_09_RR', Math.min(0.55, lip.RR * 0.58), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'AA_VI_10_aa', Math.min(0.70, Math.min(0.56, lip.AA * 0.64) * lipScale * openScale), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'AA_VI_11_E', Math.min(0.62, Math.min(0.48, lip.E * 0.56) * lipScale * openScale), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'AA_VI_12_I', Math.min(0.56, Math.min(0.44, lip.I * 0.50) * lipScale * openScale), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'AA_VI_13_O', Math.min(0.66, Math.min(0.52, lip.O * 0.60) * lipScale * openScale), visemeAlpha, visemeCloseAlpha);
      setVisemeMorph(dict, inf, 'AA_VI_14_U', Math.min(0.62, Math.min(0.48, lip.U * 0.56) * lipScale * openScale), visemeAlpha, visemeCloseAlpha);
    } else {
      setMorphTarget(dict, inf, 'AK_27_MouthClose', 0, alpha);
      setMorphTarget(
        dict,
        inf,
        'AA_VI_10_aa',
        isSpeaking ? Math.min(talkValue * 0.55, 0.7) * (0.6 + 0.4 * Math.abs(Math.sin(t * 8.0))) : 0,
        0.35
      );
      setMorphTarget(dict, inf, 'AA_VI_11_E', isSpeaking ? Math.max(0, Math.cos(t * 10.5)) * talkValue * 0.35 : 0, 0.32);
      setMorphTarget(dict, inf, 'AA_VI_12_I', isSpeaking ? Math.max(0, Math.sin(t * 13.0)) * talkValue * 0.28 : 0, 0.32);
      setMorphTarget(dict, inf, 'AA_VI_13_O', isSpeaking ? Math.max(0, Math.sin(t * 9.0 + 1.2)) * talkValue * 0.38 : 0, 0.32);
      setMorphTarget(dict, inf, 'AA_VI_14_U', isSpeaking ? Math.max(0, Math.cos(t * 7.5)) * talkValue * 0.3 : 0, 0.32);
    }

    if (dict.AK_09_EyeBlinkLeft !== undefined && dict.AK_10_EyeBlinkRight !== undefined) {
      inf[dict.AK_09_EyeBlinkLeft] = blinkVal;
      inf[dict.AK_10_EyeBlinkRight] = winkRightEye ? 1.0 : blinkVal;
    }
    setMorphTarget(dict, inf, 'AK_16_EyeLookOutRight', eyeRightOut, gazeAlpha);
    setMorphTarget(dict, inf, 'AK_13_EyeLookInLeft', eyeRightOut, gazeAlpha);
    setMorphTarget(dict, inf, 'AK_15_EyeLookOutLeft', eyeLeftOut, gazeAlpha);
    setMorphTarget(dict, inf, 'AK_14_EyeLookInRight', eyeLeftOut, gazeAlpha);
    setMorphTarget(dict, inf, 'AK_17_EyeLookUpLeft', eyeUpVal, gazeAlpha);
    setMorphTarget(dict, inf, 'AK_18_EyeLookUpRight', eyeUpVal, gazeAlpha);
    setMorphTarget(dict, inf, 'AK_11_EyeLookDownLeft', eyeDownVal, gazeAlpha);
    setMorphTarget(dict, inf, 'AK_12_EyeLookDownRight', eyeDownVal, gazeAlpha);
  }

  // 4. UCF/Google VALID Executive Avatars (h_expressions.* + lower teeth & tongue companions)
  if (
    dict['h_expressions.MouthOpen_h'] !== undefined ||
    dict['h_expressions.AE_AA_h'] !== undefined ||
    dict.t_MouthOpen_h !== undefined ||
    dict['h_teeth.t_MouthOpen_h'] !== undefined ||
    dict.OutMiddle_tg_h !== undefined ||
    dict['h_teeth.OutMiddle_tg_h'] !== undefined
  ) {
    const vTargets = buildValidTargets(expr, { isSpeaking, talkValue, smileStrength });
    if (vocalBrowBoost > 0 && expr !== 'angry' && expr !== 'disgusted' && expr !== 'sad') {
      vTargets['h_expressions.LbrowUp_h'] = Math.min(0.78, (vTargets['h_expressions.LbrowUp_h'] ?? 0) + vocalBrowBoost * 0.9);
      vTargets['h_expressions.RbrowUp_h'] = Math.min(0.78, (vTargets['h_expressions.RbrowUp_h'] ?? 0) + vocalBrowBoost * 0.9);
    }
    if (cheekWarmth > 0 && expr !== 'angry' && expr !== 'disgusted' && expr !== 'sad') {
      vTargets['h_expressions.Lsquint_h'] = Math.min(0.72, (vTargets['h_expressions.Lsquint_h'] ?? 0) + cheekWarmth * 0.55);
      vTargets['h_expressions.Rsquint_h'] = Math.min(0.72, (vTargets['h_expressions.Rsquint_h'] ?? 0) + cheekWarmth * 0.55);
      vTargets['h_expressions.LsmileClose_h'] = Math.min(0.78, (vTargets['h_expressions.LsmileClose_h'] ?? 0) + cheekWarmth * 0.38);
      vTargets['h_expressions.RsmileClose_h'] = Math.min(0.78, (vTargets['h_expressions.RsmileClose_h'] ?? 0) + cheekWarmth * 0.38);
    }
    if (speechSmileDamp < 0.999) {
      if (vTargets['h_expressions.LsmileClose_h'] !== undefined) vTargets['h_expressions.LsmileClose_h'] *= speechSmileDamp;
      if (vTargets['h_expressions.RsmileClose_h'] !== undefined) vTargets['h_expressions.RsmileClose_h'] *= speechSmileDamp;
      if (vTargets['h_expressions.LsmileOpen_h'] !== undefined) vTargets['h_expressions.LsmileOpen_h'] *= speechSmileDamp;
      if (vTargets['h_expressions.RsmileOpen_h'] !== undefined) vTargets['h_expressions.RsmileOpen_h'] *= speechSmileDamp;
    }
    for (const k of VALID_MANAGED_KEYS) {
      setMorphTarget(dict, inf, k, withSculpt(k, vTargets[k] ?? 0), alpha);
    }
    setMorphPair(dict, inf, 'OutMiddle_tg_h', 'h_teeth.OutMiddle_tg_h', expr === 'playful' ? 0.85 : 0, alpha);

    const exprMouthOpen =
      expr === 'surprised' ? 0.42 : expr === 'laughing' ? 0.34 : expr === 'playful' ? 0.28 : 0;

    if (lip) {
      const suppressOpen = !isSpeaking || lip.PP > 0.24 || lip.sil > 0.42;
      const openScale = suppressOpen ? 0 : 1;
      const validOpen = Math.max(exprMouthOpen, suppressOpen ? 0 : Math.min(0.17, Math.min(0.14, lip.jawOpen * 0.30) * lipScale));
      const validAa = Math.min(0.68, Math.min(0.54, lip.AA * 0.62) * lipScale * openScale);
      const validE = Math.min(0.60, Math.min(0.48, lip.E * 0.56) * lipScale * openScale);
      const validI = Math.min(0.54, Math.min(0.44, lip.I * 0.50) * lipScale * openScale);
      const validO = Math.min(0.64, Math.min(0.52, lip.O * 0.58) * lipScale * openScale);
      const validU = Math.min(0.60, Math.min(0.48, lip.U * 0.54) * lipScale * openScale);
      const validMpb = Math.min(0.92, Math.max(lip.PP * 0.94, isSpeaking && lip.sil > 0.52 ? 0.32 : 0));
      const validFv = Math.min(0.64, lip.FF * 0.68);
      const validS = Math.min(0.62, (lip.SS + lip.TH * 0.45) * 0.65);
      const validCh = Math.min(0.56, lip.CH * 0.6);
      const validKg = Math.min(0.5, (lip.KK + lip.DD * 0.35) * 0.54);
      const validEst = Math.min(0.44, lip.DD * 0.46);
      const validAo = Math.min(0.50, Math.min(0.42, lip.RR * 0.44) * lipScale * openScale);

      setVisemePair(dict, inf, 'h_expressions.MouthOpen_h', null, validOpen, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 't_MouthOpen_h', 'h_teeth.t_MouthOpen_h', validOpen, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 'h_expressions.AE_AA_h', null, validAa, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 't_AE_AA_h', 'h_teeth.t_AE_AA_h', validAa, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 'h_expressions.AO_a_h', null, validAo, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 't_AO_a_h', 'h_teeth.t_AO_a_h', validAo, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 'h_expressions.Ax_E_h', null, validE, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 't_Ax_E_h', 'h_teeth.t_Ax_E_h', validE, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 'h_expressions.TD_I_h', null, validI, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 't_TD_I_h', 'h_teeth.t_TD_I_h', validI, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 'h_expressions.UH_OO_h', null, validO, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 't_UH_OO_h', 'h_teeth.t_UH_OO_h', validO, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 'h_expressions.UW_U_h', null, validU, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 't_UW_U_h', 'h_teeth.t_UW_U_h', validU, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 'h_expressions.MPB_Up_h', null, validMpb, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 'h_expressions.MPB_Down_h', null, validMpb, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 't_MPB_h', 'h_teeth.t_MPB_h', validMpb, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 'h_expressions.FV_h', null, validFv, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 't_FV_h', 'h_teeth.t_FV_h', validFv, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 'h_expressions.S_h', null, validS, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 't_S_h', 'h_teeth.t_S_h', validS, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 'h_expressions.SH_CH_h', null, validCh, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 't_SH_CH_h', 'h_teeth.t_SH_CH_h', validCh, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 'h_expressions.KG_h', null, validKg, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 't_KG_h', 'h_teeth.t_KG_h', validKg, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 'h_expressions.H_EST_h', null, validEst, visemeAlpha, visemeCloseAlpha);
      setVisemePair(dict, inf, 't_H_EST_h', 'h_teeth.t_H_EST_h', validEst, visemeAlpha, visemeCloseAlpha);
    } else {
      const validOpen = Math.max(isSpeaking ? talkValue * 0.22 : 0, exprMouthOpen);
      const validAa = isSpeaking ? talkValue * 0.5 * (0.6 + 0.4 * Math.abs(Math.sin(t * 8.0))) : 0;
      const validE = isSpeaking ? Math.max(0, Math.cos(t * 10.5)) * talkValue * 0.34 : 0;
      const validI = isSpeaking ? Math.max(0, Math.sin(t * 13.0)) * talkValue * 0.26 : 0;
      const validO = isSpeaking ? Math.max(0, Math.sin(t * 9.0 + 1.2)) * talkValue * 0.36 : 0;
      const validU = isSpeaking ? Math.max(0, Math.cos(t * 7.5)) * talkValue * 0.3 : 0;

      setMorphPair(dict, inf, 'h_expressions.MouthOpen_h', null, validOpen, isSpeaking ? 0.38 : alpha);
      setMorphPair(dict, inf, 't_MouthOpen_h', 'h_teeth.t_MouthOpen_h', validOpen, isSpeaking ? 0.38 : alpha);
      setMorphPair(dict, inf, 'h_expressions.AE_AA_h', null, validAa, 0.35);
      setMorphPair(dict, inf, 't_AE_AA_h', 'h_teeth.t_AE_AA_h', validAa, 0.35);
      setMorphPair(dict, inf, 'h_expressions.Ax_E_h', null, validE, 0.32);
      setMorphPair(dict, inf, 't_Ax_E_h', 'h_teeth.t_Ax_E_h', validE, 0.32);
      setMorphPair(dict, inf, 'h_expressions.TD_I_h', null, validI, 0.32);
      setMorphPair(dict, inf, 't_TD_I_h', 'h_teeth.t_TD_I_h', validI, 0.32);
      setMorphPair(dict, inf, 'h_expressions.UH_OO_h', null, validO, 0.32);
      setMorphPair(dict, inf, 't_UH_OO_h', 'h_teeth.t_UH_OO_h', validO, 0.32);
      setMorphPair(dict, inf, 'h_expressions.UW_U_h', null, validU, 0.32);
      setMorphPair(dict, inf, 't_UW_U_h', 'h_teeth.t_UW_U_h', validU, 0.32);
    }

    setMorphPair(dict, inf, 'h_expressions.LeyeClose_h', null, blinkVal, 1.0);
    setMorphPair(dict, inf, 'h_expressions.ReyeClose_h', null, winkRightEye ? 1.0 : blinkVal, 1.0);
  }
}

/**
 * Applies facial expressions & viseme lip-sync to a @pixiv/three-vrm VRM instance.
 */
export function applyFacialExpressionToVrm(
  vrm: any,
  rawEmotion: string | undefined,
  options: VrmExpressionFrameOptions
): void {
  const em = vrm?.expressionManager;
  if (!em) return;

  const expr = normalizeExpressionId(rawEmotion);
  const lip = options.lipSync || null;
  const isSpeaking = Boolean(options.isSpeaking);
  const talkValue = options.talkValue || 0;
  const blinkVal = options.blinkVal || 0;
  const smileStrength = options.smileStrength ?? 0.3;
  const t = options.time ?? 0;
  const gWeight = options.gestureWeight ?? 0;
  const activeGesture = options.activeGesture ?? null;
  const dt = Number.isFinite(options.dt) && (options.dt as number) > 0 ? Math.min(options.dt as number, 0.05) : 0;
  const rawAlpha = options.lerpAlpha ?? (dt > 0 ? 1 - Math.exp(-22 * dt) : 0.42);
  const alpha = options.immediateBoost ? Math.max(rawAlpha, 0.62) : rawAlpha;

  let targetHappy = smileStrength;
  let targetSurprised = 0;
  let targetRelaxed = 0;
  let targetSad = 0;
  let targetAngry = 0;
  let targetOu = 0;
  let targetOh = 0;
  let targetIh = 0;
  let targetAa = 0;

  switch (expr) {
    case 'happy':
      targetHappy = 0.78;
      break;
    case 'laughing':
      targetHappy = 1.0;
      targetAa = 0.36;
      targetIh = 0.22;
      break;
    case 'surprised':
      targetSurprised = 0.85;
      targetOh = 0.45;
      break;
    case 'thinking':
      targetRelaxed = 0.55;
      targetAngry = 0.14;
      break;
    case 'empathetic':
      targetRelaxed = 0.65;
      targetHappy = 0.25;
      break;
    case 'sad':
      targetSad = 0.88;
      targetHappy = 0;
      break;
    case 'angry':
      targetAngry = 0.92;
      targetHappy = 0;
      break;
    case 'wink':
      targetHappy = 0.65;
      targetRelaxed = 0.25;
      break;
    case 'kiss':
      targetOu = 0.85;
      targetRelaxed = 0.35;
      targetHappy = 0.2;
      break;
    case 'disgusted':
      targetAngry = 0.55;
      targetSad = 0.45;
      targetHappy = 0;
      break;
    case 'playful':
      targetHappy = 0.72;
      targetSurprised = 0.28;
      targetAa = 0.26;
      break;
    case 'flirty':
      targetHappy = 0.6;
      targetRelaxed = 0.42;
      break;
    case 'blushing':
      targetHappy = 0.76;
      targetRelaxed = 0.34;
      break;
    case 'dreamy':
      targetRelaxed = 0.78;
      targetHappy = 0.36;
      break;
    case 'smirk':
      targetHappy = 0.52;
      targetAngry = 0.12;
      break;
    case 'curious':
      targetSurprised = 0.46;
      targetRelaxed = 0.22;
      break;
    case 'relieved':
      targetRelaxed = 0.74;
      targetHappy = 0.48;
      break;
    case 'proud':
      targetHappy = 0.72;
      targetRelaxed = 0.32;
      break;
    case 'shy':
      targetRelaxed = 0.58;
      targetHappy = 0.34;
      targetSad = 0.12;
      break;
    case 'starstruck':
      targetHappy = 0.92;
      targetSurprised = 0.64;
      targetOh = 0.22;
      break;
    case 'adore':
      targetHappy = 0.84;
      targetRelaxed = 0.46;
      break;
    case 'smitten':
      targetHappy = 0.86;
      targetRelaxed = 0.4;
      targetOu = 0.24;
      break;
    case 'cheeks_puffed':
      targetOu = 0.66;
      targetRelaxed = 0.32;
      break;
    case 'giggle':
      targetHappy = 0.88;
      targetIh = 0.26;
      break;
    case 'serene':
      targetRelaxed = 0.9;
      targetHappy = 0.34;
      break;
    case 'mischievous':
      targetHappy = 0.62;
      targetAngry = 0.28;
      break;
    case 'butterflies':
      targetHappy = 0.68;
      targetSurprised = 0.38;
      break;
    case 'melt':
      targetHappy = 0.78;
      targetRelaxed = 0.62;
      break;
    case 'soulful_gaze':
      targetRelaxed = 0.56;
      targetSurprised = 0.22;
      targetHappy = 0.3;
      break;
    case 'neutral':
    default:
      targetHappy = smileStrength;
      targetRelaxed = 0.12;
      break;
  }

  const vrmSculpt = vrm?.scene?.userData?.__vrmSculptBaseline;
  if (expr === 'neutral' && vrmSculpt) {
    if (vrmSculpt.browIntensity > 0.15) {
      targetAngry = Math.max(targetAngry, Math.min(0.32, vrmSculpt.browIntensity * 0.28));
    }
    if (vrmSculpt.browIntensity < -0.15 || vrmSculpt.eyeSize > 1.06) {
      targetSurprised = Math.max(
        targetSurprised,
        Math.min(
          0.36,
          Math.max(0, -vrmSculpt.browIntensity) * 0.2 + Math.max(0, vrmSculpt.eyeSize - 1) * 0.55
        )
      );
    }
    if (vrmSculpt.cheekFullness > 0.2) {
      targetRelaxed = Math.max(targetRelaxed, Math.min(0.35, vrmSculpt.cheekFullness * 0.25));
    }
  }

  if (gWeight > 0.05) {
    if (activeGesture === 'wave' || activeGesture === 'nod' || activeGesture === 'hands_on_hips') {
      targetHappy = THREE.MathUtils.lerp(targetHappy, 0.85, gWeight);
    } else if (activeGesture === 'thinking' || activeGesture === 'adjust_glasses') {
      targetRelaxed = THREE.MathUtils.lerp(targetRelaxed, 0.8, gWeight);
    } else if (activeGesture === 'namaste_bow') {
      targetRelaxed = THREE.MathUtils.lerp(targetRelaxed, 0.85, gWeight);
      targetHappy = THREE.MathUtils.lerp(targetHappy, 0.4, gWeight);
    }
  }

  const vrmBrowBoost = Math.max(0, Math.min(0.45, options.vocalBrowBoost ?? 0));
  const vrmCheekWarmth = Math.max(0, Math.min(0.45, options.cheekWarmth ?? 0));
  if (expr !== 'angry' && expr !== 'disgusted' && expr !== 'sad') {
    targetHappy = Math.min(1, targetHappy + vrmCheekWarmth * 0.55);
    targetSurprised = Math.min(0.85, targetSurprised + vrmBrowBoost * 0.32);
  }
  if (isSpeaking && lip && (expr === 'happy' || expr === 'neutral')) {
    const vrmSmileDamp = Math.max(
      0.22,
      1 - Math.min(1, (lip.energy || 0) * 1.15 + (lip.O || 0) * 0.65 + (lip.U || 0) * 0.65 + (lip.PP || 0) * 0.85) * 0.78
    );
    targetHappy *= vrmSmileDamp;
  }

  em.setValue('happy', THREE.MathUtils.lerp(em.getValue('happy') || 0, targetHappy, alpha));
  em.setValue('surprised', THREE.MathUtils.lerp(em.getValue('surprised') || 0, targetSurprised, alpha));
  em.setValue('relaxed', THREE.MathUtils.lerp(em.getValue('relaxed') || 0, targetRelaxed, alpha));
  em.setValue('sad', THREE.MathUtils.lerp(em.getValue('sad') || 0, targetSad, alpha));
  em.setValue('angry', THREE.MathUtils.lerp(em.getValue('angry') || 0, targetAngry, alpha));

  const winkRight = expr === 'wink' || expr === 'playful';
  const hasSeparateBlinks =
    em.expressionMap?.blinkLeft !== undefined || em.expressionMap?.blinkRight !== undefined;
  if (hasSeparateBlinks) {
    em.setValue('blinkLeft', blinkVal);
    em.setValue('blinkRight', winkRight ? 1.0 : blinkVal);
    em.setValue('blink', 0);
  } else {
    em.setValue('blink', winkRight ? 0.5 : blinkVal);
  }

  const eyeGazeX = Math.max(-1, Math.min(1, options.eyeGazeX ?? 0));
  const eyeGazeY = Math.max(-1, Math.min(1, options.eyeGazeY ?? 0));
  const leftEye = vrm?.humanoid?.getNormalizedBoneNode?.('leftEye');
  const rightEye = vrm?.humanoid?.getNormalizedBoneNode?.('rightEye');
  if (leftEye || rightEye) {
    const eyeYaw = -eyeGazeX * 0.14;
    const eyePitch = -eyeGazeY * 0.09;
    const eyeLerp = alpha >= 1 ? 1 : 0.26;
    if (leftEye) {
      leftEye.rotation.y = THREE.MathUtils.lerp(leftEye.rotation.y, eyeYaw, eyeLerp);
      leftEye.rotation.x = THREE.MathUtils.lerp(leftEye.rotation.x, eyePitch, eyeLerp);
    }
    if (rightEye) {
      rightEye.rotation.y = THREE.MathUtils.lerp(rightEye.rotation.y, eyeYaw, eyeLerp);
      rightEye.rotation.x = THREE.MathUtils.lerp(rightEye.rotation.x, eyePitch, eyeLerp);
    }
  }

  const vrmLipScale = Number.isFinite(options.lipSyncScale)
    ? Math.max(0.4, Math.min(1.35, options.lipSyncScale as number))
    : getLipSyncIntensityScale(options.lipSyncIntensity);
  if (lip) {
    const ppSuppress = !isSpeaking || lip.PP > 0.24 || lip.sil > 0.42 ? 0 : 1;
    const vAlpha = alpha >= 1 ? 1 : Math.max(alpha, 0.46);
    const vCloseAlpha = alpha >= 1 ? 1 : 0.72;
    const setVrmViseme = (name: string, nextTarget: number) => {
      const curr = em.getValue(name) || 0;
      const a = nextTarget < curr ? vCloseAlpha : vAlpha;
      const val = a >= 1 ? nextTarget : THREE.MathUtils.lerp(curr, nextTarget, a);
      em.setValue(name, val < 0.006 ? 0 : val);
    };
    const vAa = Math.min(0.58, Math.min(0.46, lip.AA * 0.54 + lip.E * 0.10) * vrmLipScale * ppSuppress);
    const vIh = Math.min(0.46, Math.min(0.36, lip.I * 0.42 + lip.E * 0.15 + lip.SS * 0.18) * vrmLipScale * ppSuppress);
    const vOu = Math.min(0.52, Math.max(targetOu, Math.min(0.42, lip.U * 0.48 + lip.FF * 0.14) * vrmLipScale * ppSuppress));
    const vOh = Math.min(0.56, Math.max(targetOh, Math.min(0.44, lip.O * 0.52) * vrmLipScale * ppSuppress));
    const vEe = Math.min(0.46, Math.min(0.36, lip.E * 0.42) * vrmLipScale * ppSuppress);
    setVrmViseme('aa', Math.max(targetAa, vAa));
    setVrmViseme('ih', Math.max(targetIh, vIh));
    setVrmViseme('ou', vOu);
    setVrmViseme('oh', vOh);
    if (em.expressionMap?.ee !== undefined) {
      setVrmViseme('ee', vEe);
    }
  } else if (talkValue > 0.015) {
    em.setValue('aa', Math.min(talkValue * 0.45, 0.48));
    em.setValue('ih', talkValue * 0.28 * Math.max(0, Math.cos(t * 10.0)));
    em.setValue('ou', Math.max(targetOu, talkValue * 0.24 * Math.max(0, Math.sin(t * 8.0))));
    em.setValue('oh', Math.max(targetOh, talkValue * 0.22 * Math.max(0, Math.sin(t * 12.0))));
  } else {
    em.setValue('aa', THREE.MathUtils.lerp(em.getValue('aa') || 0, targetAa, 0.25));
    em.setValue('ih', THREE.MathUtils.lerp(em.getValue('ih') || 0, targetIh, 0.25));
    em.setValue('ou', THREE.MathUtils.lerp(em.getValue('ou') || 0, targetOu, 0.25));
    em.setValue('oh', THREE.MathUtils.lerp(em.getValue('oh') || 0, targetOh, 0.25));
  }
}
