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

const VALID_EXPRESSION_IDS = new Set<string>(AVATAR_FACIAL_EXPRESSIONS.map((e) => e.id));

export function normalizeExpressionId(emotion?: string | null): AvatarExpressionId {
  const key = String(emotion || '').trim().toLowerCase();
  if (key === 'talking' || !key) return 'neutral';
  if (VALID_EXPRESSION_IDS.has(key)) return key as AvatarExpressionId;
  return 'neutral';
}

export interface GlbExpressionFrameOptions {
  isSpeaking: boolean;
  talkValue: number;
  blinkVal: number;
  smileStrength?: number;
  time?: number;
  lerpAlpha?: number;
  lipSync?: VisemeWeights | null;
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
  inf[idx] = alpha >= 1 ? target : THREE.MathUtils.lerp(inf[idx] || 0, target, alpha);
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
  inf[idx] = alpha >= 1 ? target : THREE.MathUtils.lerp(inf[idx] || 0, target, alpha);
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
  expr: AvatarExpressionId,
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
  expr: AvatarExpressionId,
  { isSpeaking, talkValue, smileStrength }: { isSpeaking: boolean; talkValue: number; smileStrength: number }
): Record<string, number> {
  const t: Record<string, number> = {};
  const speechBrow = isSpeaking ? Math.min(0.16, talkValue * 0.2) : 0.04;
  const baseSmile = Math.max(0.16, smileStrength * 0.38);

  switch (expr) {
    case 'happy':
      t['h_expressions.RsmileClose_h'] = 0.55;
      t['h_expressions.LsmileClose_h'] = 0.55;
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
  expr: AvatarExpressionId,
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
  const alpha = options.lerpAlpha ?? 0.22;
  const visemeAlpha = lip ? Math.max(alpha, 0.42) : 0.35;
  const winkRightEye = expr === 'wink' || expr === 'playful';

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
    for (const k of ARKIT_CAMEL_MANAGED_KEYS) {
      setMorphTarget(dict, inf, k, targets[k] ?? 0, alpha);
    }

    if (lip) {
      const suppressJaw = lip.PP > 0.35 || lip.SS > 0.45 || lip.FF > 0.45 || lip.sil > 0.85;
      const lipJaw = suppressJaw ? 0 : Math.min(0.22, lip.jawOpen * 0.24);
      setMorphTarget(dict, inf, 'jawOpen', Math.max(targets.jawOpen ?? 0, lipJaw), visemeAlpha);
      setMorphTarget(dict, inf, 'mouthClose', lip.PP * 0.55, visemeAlpha);
      if (dict.mouthOpen !== undefined) {
        const exprMOpen = expr === 'surprised' ? 0.45 : expr === 'laughing' ? 0.32 : 0;
        setMorphTarget(dict, inf, 'mouthOpen', Math.max(exprMOpen, suppressJaw ? 0 : Math.min(0.32, lip.jawOpen * 0.36)), visemeAlpha);
      }
      setMorphTarget(dict, inf, 'viseme_sil', isSpeaking ? lip.sil * 0.55 : 0, visemeAlpha);
      setMorphTarget(dict, inf, 'viseme_PP', Math.min(0.85, lip.PP * 0.88), visemeAlpha);
      setMorphTarget(dict, inf, 'viseme_FF', Math.min(0.8, lip.FF * 0.82), visemeAlpha);
      setMorphTarget(dict, inf, 'viseme_TH', Math.min(0.8, lip.TH * 0.8), visemeAlpha);
      setMorphTarget(dict, inf, 'viseme_DD', Math.min(0.8, lip.DD * 0.8), visemeAlpha);
      setMorphTarget(dict, inf, 'viseme_kk', Math.min(0.78, lip.KK * 0.78), visemeAlpha);
      setMorphTarget(dict, inf, 'viseme_CH', Math.min(0.8, lip.CH * 0.8), visemeAlpha);
      setMorphTarget(dict, inf, 'viseme_SS', Math.min(0.8, lip.SS * 0.82), visemeAlpha);
      setMorphTarget(dict, inf, 'viseme_nn', Math.min(0.65, lip.DD * 0.42), visemeAlpha);
      setMorphTarget(dict, inf, 'viseme_RR', Math.min(0.78, lip.RR * 0.78), visemeAlpha);
      setMorphTarget(dict, inf, 'viseme_aa', Math.min(0.84, lip.AA * 0.86), visemeAlpha);
      setMorphTarget(dict, inf, 'viseme_E', Math.min(0.8, lip.E * 0.82), visemeAlpha);
      setMorphTarget(dict, inf, 'viseme_I', Math.min(0.78, lip.I * 0.8), visemeAlpha);
      setMorphTarget(dict, inf, 'viseme_O', Math.min(0.82, lip.O * 0.84), visemeAlpha);
      setMorphTarget(dict, inf, 'viseme_U', Math.min(0.8, lip.U * 0.82), visemeAlpha);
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
  }

  // 3. Microsoft Rocketbox 175 blendshapes (AK_* + AA_VI_* visemes)
  if (dict.AK_25_JawOpen !== undefined || dict.AA_VI_10_aa !== undefined) {
    const rbTargets = buildRocketboxTargets(expr, {
      isSpeaking: lip ? false : isSpeaking,
      talkValue,
      smileStrength,
    });
    for (const k of ROCKETBOX_MANAGED_KEYS) {
      const targetVal = rbTargets[k] ?? 0;
      setMorphTarget(dict, inf, k, targetVal, k === 'AK_25_JawOpen' && isSpeaking ? 0.38 : alpha);
    }

    if (lip) {
      const suppressJaw = lip.PP > 0.35 || lip.SS > 0.45 || lip.FF > 0.45 || lip.sil > 0.85;
      const lipJaw = suppressJaw ? 0 : Math.min(0.24, lip.jawOpen * 0.25);
      setMorphTarget(dict, inf, 'AK_25_JawOpen', Math.max(rbTargets.AK_25_JawOpen ?? 0, lipJaw), visemeAlpha);
      setMorphTarget(dict, inf, 'AK_27_MouthClose', lip.PP * 0.58, visemeAlpha);
      setMorphTarget(dict, inf, 'AA_VI_00_Sil', isSpeaking ? lip.sil * 0.55 : 0, visemeAlpha);
      setMorphTarget(dict, inf, 'AA_VI_01_PP', Math.min(0.82, lip.PP * 0.88), visemeAlpha);
      setMorphTarget(dict, inf, 'AA_VI_02_FF', Math.min(0.75, lip.FF * 0.78), visemeAlpha);
      setMorphTarget(dict, inf, 'AA_VI_03_TH', Math.min(0.74, lip.TH * 0.76), visemeAlpha);
      setMorphTarget(dict, inf, 'AA_VI_04_DD', Math.min(0.74, lip.DD * 0.76), visemeAlpha);
      setMorphTarget(dict, inf, 'AA_VI_05_KK', Math.min(0.74, lip.KK * 0.76), visemeAlpha);
      setMorphTarget(dict, inf, 'AA_VI_06_CH', Math.min(0.74, lip.CH * 0.76), visemeAlpha);
      setMorphTarget(dict, inf, 'AA_VI_07_SS', Math.min(0.75, lip.SS * 0.78), visemeAlpha);
      setMorphTarget(dict, inf, 'AA_VI_08_nn', Math.min(0.65, lip.DD * 0.44), visemeAlpha);
      setMorphTarget(dict, inf, 'AA_VI_09_RR', Math.min(0.74, lip.RR * 0.76), visemeAlpha);
      setMorphTarget(dict, inf, 'AA_VI_10_aa', Math.min(0.76, lip.AA * 0.78), visemeAlpha);
      setMorphTarget(dict, inf, 'AA_VI_11_E', Math.min(0.74, lip.E * 0.76), visemeAlpha);
      setMorphTarget(dict, inf, 'AA_VI_12_I', Math.min(0.72, lip.I * 0.74), visemeAlpha);
      setMorphTarget(dict, inf, 'AA_VI_13_O', Math.min(0.76, lip.O * 0.78), visemeAlpha);
      setMorphTarget(dict, inf, 'AA_VI_14_U', Math.min(0.74, lip.U * 0.76), visemeAlpha);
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
    for (const k of VALID_MANAGED_KEYS) {
      setMorphTarget(dict, inf, k, vTargets[k] ?? 0, alpha);
    }
    setMorphPair(dict, inf, 'OutMiddle_tg_h', 'h_teeth.OutMiddle_tg_h', expr === 'playful' ? 0.85 : 0, alpha);

    const exprMouthOpen =
      expr === 'surprised' ? 0.42 : expr === 'laughing' ? 0.34 : expr === 'playful' ? 0.28 : 0;

    if (lip) {
      const suppressJaw = lip.PP > 0.35 || lip.SS > 0.45 || lip.FF > 0.45 || lip.sil > 0.85;
      const validOpen = Math.max(exprMouthOpen, suppressJaw ? 0 : Math.min(0.2, lip.jawOpen * 0.22));
      const validAa = Math.min(0.68, lip.AA * 0.7);
      const validE = Math.min(0.66, lip.E * 0.68);
      const validI = Math.min(0.64, lip.I * 0.66);
      const validO = Math.min(0.68, lip.O * 0.7);
      const validU = Math.min(0.64, lip.U * 0.66);
      const validMpb = Math.min(0.82, lip.PP * 0.85);
      const validFv = Math.min(0.72, lip.FF * 0.75);
      const validS = Math.min(0.7, (lip.SS + lip.TH * 0.5) * 0.72);
      const validCh = Math.min(0.72, lip.CH * 0.75);
      const validKg = Math.min(0.68, (lip.KK + lip.DD * 0.35) * 0.72);
      const validEst = Math.min(0.62, lip.DD * 0.58);
      const validAo = Math.min(0.68, lip.RR * 0.65);

      setMorphPair(dict, inf, 'h_expressions.MouthOpen_h', null, validOpen, visemeAlpha);
      setMorphPair(dict, inf, 't_MouthOpen_h', 'h_teeth.t_MouthOpen_h', validOpen, visemeAlpha);
      setMorphPair(dict, inf, 'h_expressions.AE_AA_h', null, validAa, visemeAlpha);
      setMorphPair(dict, inf, 't_AE_AA_h', 'h_teeth.t_AE_AA_h', validAa, visemeAlpha);
      setMorphPair(dict, inf, 'h_expressions.AO_a_h', null, validAo, visemeAlpha);
      setMorphPair(dict, inf, 't_AO_a_h', 'h_teeth.t_AO_a_h', validAo, visemeAlpha);
      setMorphPair(dict, inf, 'h_expressions.Ax_E_h', null, validE, visemeAlpha);
      setMorphPair(dict, inf, 't_Ax_E_h', 'h_teeth.t_Ax_E_h', validE, visemeAlpha);
      setMorphPair(dict, inf, 'h_expressions.TD_I_h', null, validI, visemeAlpha);
      setMorphPair(dict, inf, 't_TD_I_h', 'h_teeth.t_TD_I_h', validI, visemeAlpha);
      setMorphPair(dict, inf, 'h_expressions.UH_OO_h', null, validO, visemeAlpha);
      setMorphPair(dict, inf, 't_UH_OO_h', 'h_teeth.t_UH_OO_h', validO, visemeAlpha);
      setMorphPair(dict, inf, 'h_expressions.UW_U_h', null, validU, visemeAlpha);
      setMorphPair(dict, inf, 't_UW_U_h', 'h_teeth.t_UW_U_h', validU, visemeAlpha);
      setMorphPair(dict, inf, 'h_expressions.MPB_Up_h', null, validMpb, visemeAlpha);
      setMorphPair(dict, inf, 'h_expressions.MPB_Down_h', null, validMpb, visemeAlpha);
      setMorphPair(dict, inf, 't_MPB_h', 'h_teeth.t_MPB_h', validMpb, visemeAlpha);
      setMorphPair(dict, inf, 'h_expressions.FV_h', null, validFv, visemeAlpha);
      setMorphPair(dict, inf, 't_FV_h', 'h_teeth.t_FV_h', validFv, visemeAlpha);
      setMorphPair(dict, inf, 'h_expressions.S_h', null, validS, visemeAlpha);
      setMorphPair(dict, inf, 't_S_h', 'h_teeth.t_S_h', validS, visemeAlpha);
      setMorphPair(dict, inf, 'h_expressions.SH_CH_h', null, validCh, visemeAlpha);
      setMorphPair(dict, inf, 't_SH_CH_h', 'h_teeth.t_SH_CH_h', validCh, visemeAlpha);
      setMorphPair(dict, inf, 'h_expressions.KG_h', null, validKg, visemeAlpha);
      setMorphPair(dict, inf, 't_KG_h', 'h_teeth.t_KG_h', validKg, visemeAlpha);
      setMorphPair(dict, inf, 'h_expressions.H_EST_h', null, validEst, visemeAlpha);
      setMorphPair(dict, inf, 't_H_EST_h', 'h_teeth.t_H_EST_h', validEst, visemeAlpha);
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
  const isSpeaking = Boolean(options.isSpeaking);
  const talkValue = options.talkValue || 0;
  const blinkVal = options.blinkVal || 0;
  const smileStrength = options.smileStrength ?? 0.3;
  const t = options.time ?? 0;
  const gWeight = options.gestureWeight ?? 0;
  const activeGesture = options.activeGesture ?? null;
  const alpha = options.lerpAlpha ?? 0.16;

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
    case 'neutral':
    default:
      targetHappy = smileStrength;
      targetRelaxed = 0.12;
      break;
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

  const lip = options.lipSync || null;
  if (lip) {
    const ppSuppress = lip.PP > 0.35 || lip.sil > 0.85 ? 0 : 1;
    const vAlpha = Math.max(alpha, 0.42);
    const vAa = Math.min(0.85, (lip.AA * 0.88 + lip.E * 0.2) * ppSuppress);
    const vIh = Math.min(0.8, (lip.I * 0.78 + lip.E * 0.35 + lip.SS * 0.3) * ppSuppress);
    const vOu = Math.min(0.85, Math.max(targetOu, (lip.U * 0.85 + lip.FF * 0.25) * ppSuppress));
    const vOh = Math.min(0.85, Math.max(targetOh, lip.O * 0.85 * ppSuppress));
    const vEe = Math.min(0.8, lip.E * 0.78 * ppSuppress);
    em.setValue('aa', THREE.MathUtils.lerp(em.getValue('aa') || 0, Math.max(targetAa, vAa), vAlpha));
    em.setValue('ih', THREE.MathUtils.lerp(em.getValue('ih') || 0, Math.max(targetIh, vIh), vAlpha));
    em.setValue('ou', THREE.MathUtils.lerp(em.getValue('ou') || 0, vOu, vAlpha));
    em.setValue('oh', THREE.MathUtils.lerp(em.getValue('oh') || 0, vOh, vAlpha));
    if (em.expressionMap?.ee !== undefined) {
      em.setValue('ee', THREE.MathUtils.lerp(em.getValue('ee') || 0, vEe, vAlpha));
    }
  } else if (talkValue > 0.015) {
    em.setValue('aa', Math.min(talkValue * 1.05, 1.0));
    em.setValue('ih', talkValue * 0.4 * Math.max(0, Math.cos(t * 10.0)));
    em.setValue('ou', Math.max(targetOu, talkValue * 0.35 * Math.max(0, Math.sin(t * 8.0))));
    em.setValue('oh', Math.max(targetOh, talkValue * 0.3 * Math.max(0, Math.sin(t * 12.0))));
  } else {
    em.setValue('aa', THREE.MathUtils.lerp(em.getValue('aa') || 0, targetAa, 0.25));
    em.setValue('ih', THREE.MathUtils.lerp(em.getValue('ih') || 0, targetIh, 0.25));
    em.setValue('ou', THREE.MathUtils.lerp(em.getValue('ou') || 0, targetOu, 0.25));
    em.setValue('oh', THREE.MathUtils.lerp(em.getValue('oh') || 0, targetOh, 0.25));
  }
}
