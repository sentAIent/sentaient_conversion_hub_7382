/**
 * Shared 3D Avatar Interactive Controls for the sentAIent Website Maya Widget
 * - 12 Emoji Facial Expressions across VRM, Rocketbox (AK_*), VALID (h_expressions.*), ARKit & Robot GLBs
 * - Right-Click Limb Dragging (2-bone CCD IK for arms & legs) with pose capture & reset
 */

import * as THREE from 'three';

export const AVATAR_FACIAL_EXPRESSIONS = [
  { id: 'neutral', emoji: '😐', label: 'Neutral' },
  { id: 'happy', emoji: '😊', label: 'Happy' },
  { id: 'laughing', emoji: '😄', label: 'Joy' },
  { id: 'surprised', emoji: '😮', label: 'Surprised' },
  { id: 'thinking', emoji: '🤔', label: 'Thinking' },
  { id: 'empathetic', emoji: '🥺', label: 'Empathetic' },
  { id: 'sad', emoji: '😢', label: 'Sad' },
  { id: 'angry', emoji: '😠', label: 'Angry' },
  { id: 'wink', emoji: '😉', label: 'Wink' },
  { id: 'kiss', emoji: '😘', label: 'Kiss' },
  { id: 'disgusted', emoji: '🤢', label: 'Disgusted' },
  { id: 'playful', emoji: '😜', label: 'Playful' },
];

const VALID_EXPRESSION_IDS = new Set(AVATAR_FACIAL_EXPRESSIONS.map((e) => e.id));

export function normalizeExpressionId(emotion) {
  const key = String(emotion || '').trim().toLowerCase();
  if (!key || key === 'talking') return 'neutral';
  return VALID_EXPRESSION_IDS.has(key) ? key : 'neutral';
}

function setMorphTarget(dict, inf, key, target, alpha) {
  const idx = dict[key];
  if (idx === undefined) return;
  inf[idx] = alpha >= 1 ? target : THREE.MathUtils.lerp(inf[idx] || 0, target, alpha);
}

function setMorphPair(dict, inf, primaryKey, altKey, target, alpha) {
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
];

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
];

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
];

function buildRocketboxTargets(expr, { isSpeaking, talkValue, smileStrength }) {
  const t = {};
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

function buildValidTargets(expr, { isSpeaking, talkValue, smileStrength }) {
  const t = {};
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

function buildArkitCamelTargets(expr, { isSpeaking, talkValue, smileStrength }) {
  const t = {};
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

export function applyFacialExpressionToGlbMesh(mesh, rawEmotion, options = {}) {
  const dict = mesh?.morphTargetDictionary;
  const inf = mesh?.morphTargetInfluences;
  if (!dict || !inf) return;

  const expr = normalizeExpressionId(rawEmotion);
  const isSpeaking = Boolean(options.isSpeaking);
  const talkValue = options.talkValue || 0;
  const blinkVal = options.blinkVal || 0;
  const smileStrength = options.smileStrength ?? 0.3;
  const t = options.time ?? 0;
  const alpha = options.lerpAlpha ?? 0.22;
  const winkRightEye = expr === 'wink' || expr === 'playful';

  if (dict.Surprised !== undefined || dict.Angry !== undefined || dict.Sad !== undefined) {
    const robotSurprised = isSpeaking
      ? Math.min(talkValue * 0.75, 0.85)
      : expr === 'surprised' || expr === 'laughing' || expr === 'playful'
      ? 0.82
      : 0;
    const robotAngry = expr === 'angry' || expr === 'disgusted' ? 0.85 : 0;
    const robotSad = expr === 'sad' || expr === 'empathetic' || expr === 'thinking' ? 0.72 : 0;
    setMorphTarget(dict, inf, 'Surprised', robotSurprised, Math.max(alpha, 0.24));
    setMorphTarget(dict, inf, 'Angry', robotAngry, Math.max(alpha, 0.24));
    setMorphTarget(dict, inf, 'Sad', robotSad, Math.max(alpha, 0.24));
  }

  if (dict.jawOpen !== undefined || dict.viseme_aa !== undefined || dict.mouthSmile !== undefined) {
    const targets = buildArkitCamelTargets(expr, { isSpeaking, talkValue, smileStrength });
    for (const k of ARKIT_CAMEL_MANAGED_KEYS) {
      setMorphTarget(dict, inf, k, targets[k] ?? 0, alpha);
    }
    setMorphTarget(dict, inf, 'jawOpen', targets.jawOpen ?? 0, isSpeaking ? 0.38 : alpha);
    if (dict.mouthOpen !== undefined) {
      const mOpen = isSpeaking ? Math.min(talkValue * 0.95, 1.0) : expr === 'surprised' ? 0.45 : expr === 'laughing' ? 0.32 : 0;
      setMorphTarget(dict, inf, 'mouthOpen', mOpen, 0.35);
    }
    setMorphTarget(dict, inf, 'viseme_aa', isSpeaking ? Math.min(talkValue * 0.85, 0.9) : 0, 0.35);
    setMorphTarget(dict, inf, 'viseme_O', isSpeaking ? Math.max(0, Math.sin(t * 9.0)) * talkValue * 0.45 : 0, 0.3);
    setMorphTarget(dict, inf, 'viseme_E', isSpeaking ? Math.max(0, Math.cos(t * 11.0)) * talkValue * 0.4 : 0, 0.3);
    if (dict.eyeBlinkLeft !== undefined && dict.eyeBlinkRight !== undefined) {
      inf[dict.eyeBlinkLeft] = blinkVal;
      inf[dict.eyeBlinkRight] = winkRightEye ? 1.0 : blinkVal;
    }
  }

  if (dict.AK_25_JawOpen !== undefined || dict.AA_VI_10_aa !== undefined) {
    const rbTargets = buildRocketboxTargets(expr, { isSpeaking, talkValue, smileStrength });
    for (const k of ROCKETBOX_MANAGED_KEYS) {
      setMorphTarget(dict, inf, k, rbTargets[k] ?? 0, k === 'AK_25_JawOpen' && isSpeaking ? 0.38 : alpha);
    }
    setMorphTarget(
      dict,
      inf,
      'AA_VI_10_aa',
      isSpeaking ? Math.min(talkValue * 0.7, 0.82) * (0.6 + 0.4 * Math.abs(Math.sin(t * 8.0))) : 0,
      0.35
    );
    setMorphTarget(dict, inf, 'AA_VI_11_E', isSpeaking ? Math.max(0, Math.cos(t * 10.5)) * talkValue * 0.42 : 0, 0.32);
    setMorphTarget(dict, inf, 'AA_VI_12_I', isSpeaking ? Math.max(0, Math.sin(t * 13.0)) * talkValue * 0.32 : 0, 0.32);
    setMorphTarget(dict, inf, 'AA_VI_13_O', isSpeaking ? Math.max(0, Math.sin(t * 9.0 + 1.2)) * talkValue * 0.45 : 0, 0.32);
    setMorphTarget(dict, inf, 'AA_VI_14_U', isSpeaking ? Math.max(0, Math.cos(t * 7.5)) * talkValue * 0.35 : 0, 0.32);
    if (dict.AK_09_EyeBlinkLeft !== undefined && dict.AK_10_EyeBlinkRight !== undefined) {
      inf[dict.AK_09_EyeBlinkLeft] = blinkVal;
      inf[dict.AK_10_EyeBlinkRight] = winkRightEye ? 1.0 : blinkVal;
    }
  }

  if (
    dict['h_expressions.MouthOpen_h'] !== undefined ||
    dict['h_expressions.AE_AA_h'] !== undefined ||
    dict.t_MouthOpen_h !== undefined ||
    dict['h_teeth.t_MouthOpen_h'] !== undefined ||
    dict.OutMiddle_tg_h !== undefined
  ) {
    const vTargets = buildValidTargets(expr, { isSpeaking, talkValue, smileStrength });
    for (const k of VALID_MANAGED_KEYS) {
      setMorphTarget(dict, inf, k, vTargets[k] ?? 0, alpha);
    }
    const exprMouthOpen =
      expr === 'surprised' ? 0.42 : expr === 'laughing' ? 0.34 : expr === 'playful' ? 0.28 : 0;
    const validOpen = Math.max(isSpeaking ? talkValue * 0.42 : 0, exprMouthOpen);
    const validAa = isSpeaking ? talkValue * 0.58 * (0.6 + 0.4 * Math.abs(Math.sin(t * 8.0))) : 0;
    const validE = isSpeaking ? Math.max(0, Math.cos(t * 10.5)) * talkValue * 0.36 : 0;
    const validI = isSpeaking ? Math.max(0, Math.sin(t * 13.0)) * talkValue * 0.28 : 0;
    const validO = isSpeaking ? Math.max(0, Math.sin(t * 9.0 + 1.2)) * talkValue * 0.4 : 0;
    const validU = isSpeaking ? Math.max(0, Math.cos(t * 7.5)) * talkValue * 0.32 : 0;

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
    setMorphPair(dict, inf, 'h_expressions.LeyeClose_h', null, blinkVal, 1.0);
    setMorphPair(dict, inf, 'h_expressions.ReyeClose_h', null, winkRightEye ? 1.0 : blinkVal, 1.0);
  }
}

export function applyFacialExpressionToVrm(vrm, rawEmotion, options = {}) {
  const em = vrm?.expressionManager;
  if (!em) return;

  const expr = normalizeExpressionId(rawEmotion);
  const talkValue = options.talkValue || 0;
  const blinkVal = options.blinkVal || 0;
  const smileStrength = options.smileStrength ?? 0.3;
  const t = options.time ?? 0;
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

  if (talkValue > 0.015) {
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

export const LIMB_DISPLAY_LABELS = {
  leftArm: 'Left Arm',
  rightArm: 'Right Arm',
  leftLeg: 'Left Leg',
  rightLeg: 'Right Leg',
};

function normalizeBoneName(name) {
  return String(name || '').toLowerCase().replace(/[\s_:-]/g, '');
}

function findNormalizedBone(root, candidateNames) {
  if (!root || !candidateNames.length) return null;
  for (const name of candidateNames) {
    const exact = root.getObjectByName(name);
    if (exact) return exact;
  }
  const targets = new Set(candidateNames.map(normalizeBoneName).filter(Boolean));
  let matched = null;
  root.traverse((obj) => {
    if (matched) return;
    if (targets.has(normalizeBoneName(obj.name))) {
      matched = obj;
    }
  });
  return matched;
}

const GLB_CHAIN_DEFS = [
  {
    id: 'leftArm',
    upper: ['Bip01 L UpperArm', 'Bip01_L_UpperArm', 'mixamorig:LeftArm', 'mixamorigLeftArm', 'LeftArm'],
    lower: ['Bip01 L Forearm', 'Bip01_L_Forearm', 'mixamorig:LeftForeArm', 'mixamorigLeftForeArm', 'LeftForeArm'],
    end: ['Bip01 L Hand', 'Bip01_L_Hand', 'mixamorig:LeftHand', 'mixamorigLeftHand', 'LeftHand'],
  },
  {
    id: 'rightArm',
    upper: ['Bip01 R UpperArm', 'Bip01_R_UpperArm', 'mixamorig:RightArm', 'mixamorigRightArm', 'RightArm'],
    lower: ['Bip01 R Forearm', 'Bip01_R_Forearm', 'mixamorig:RightForeArm', 'mixamorigRightForeArm', 'RightForeArm'],
    end: ['Bip01 R Hand', 'Bip01_R_Hand', 'mixamorig:RightHand', 'mixamorigRightHand', 'RightHand'],
  },
  {
    id: 'leftLeg',
    upper: ['Bip01 L Thigh', 'Bip01_L_Thigh', 'mixamorig:LeftUpLeg', 'mixamorigLeftUpLeg', 'LeftUpLeg'],
    lower: ['Bip01 L Calf', 'Bip01_L_Calf', 'mixamorig:LeftLeg', 'mixamorigLeftLeg', 'LeftLeg'],
    end: ['Bip01 L Foot', 'Bip01_L_Foot', 'mixamorig:LeftFoot', 'mixamorigLeftFoot', 'LeftFoot'],
  },
  {
    id: 'rightLeg',
    upper: ['Bip01 R Thigh', 'Bip01_R_Thigh', 'mixamorig:RightUpLeg', 'mixamorigRightUpLeg', 'RightUpLeg'],
    lower: ['Bip01 R Calf', 'Bip01_R_Calf', 'mixamorig:RightLeg', 'mixamorigRightLeg', 'RightLeg'],
    end: ['Bip01 R Foot', 'Bip01_R_Foot', 'mixamorig:RightFoot', 'mixamorigRightFoot', 'RightFoot'],
  },
];

const VRM_CHAIN_DEFS = [
  { id: 'leftArm', upper: 'leftUpperArm', lower: 'leftLowerArm', end: 'leftHand' },
  { id: 'rightArm', upper: 'rightUpperArm', lower: 'rightLowerArm', end: 'rightHand' },
  { id: 'leftLeg', upper: 'leftUpperLeg', lower: 'leftLowerLeg', end: 'leftFoot' },
  { id: 'rightLeg', upper: 'rightUpperLeg', lower: 'rightLowerLeg', end: 'rightFoot' },
];

export function resolveAvatarLimbChains(root, vrm) {
  const result = {};
  if (vrm?.humanoid) {
    for (const def of VRM_CHAIN_DEFS) {
      const upper = vrm.humanoid.getNormalizedBoneNode(def.upper);
      const lower = vrm.humanoid.getNormalizedBoneNode(def.lower);
      const end = vrm.humanoid.getNormalizedBoneNode(def.end);
      if (upper && lower && end) {
        result[def.id] = { id: def.id, label: LIMB_DISPLAY_LABELS[def.id], upper, lower, end };
      }
    }
    if (Object.keys(result).length > 0) return result;
  }
  if (!root) return result;
  for (const def of GLB_CHAIN_DEFS) {
    const upper = findNormalizedBone(root, def.upper);
    const lower = findNormalizedBone(root, def.lower);
    const end = findNormalizedBone(root, def.end);
    if (upper && lower && end) {
      result[def.id] = { id: def.id, label: LIMB_DISPLAY_LABELS[def.id], upper, lower, end };
    }
  }
  return result;
}

export function captureLimbRestPoses(chains) {
  const snapshot = {};
  for (const id of Object.keys(chains || {})) {
    const c = chains[id];
    if (!c) continue;
    snapshot[id] = {
      upper: c.upper.quaternion.clone(),
      lower: c.lower.quaternion.clone(),
    };
  }
  return snapshot;
}

export function restoreLimbRestPoses(chains, restPoses) {
  let rootObj = null;
  for (const id of Object.keys(chains || {})) {
    const c = chains[id];
    const pose = restPoses?.[id];
    if (!c || !pose) continue;
    c.upper.quaternion.copy(pose.upper);
    c.lower.quaternion.copy(pose.lower);
    c.upper.updateMatrixWorld(true);
    let p = c.upper;
    while (p?.parent) p = p.parent;
    rootObj = p;
  }
  rootObj?.updateMatrixWorld(true);
}

function pointToSegmentDistance2D(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return { dist: Math.hypot(px - ax, py - ay), t: 0 };
  const t = THREE.MathUtils.clamp(((px - ax) * dx + (py - ay) * dy) / lenSq, 0, 1);
  return { dist: Math.hypot(px - (ax + dx * t), py - (ay + dy * t)), t };
}

export function pickLimbFromNdc(chains, camera, ndcX, ndcY, maxNdcDist = 0.24) {
  if (!camera || !chains) return null;
  camera.updateMatrixWorld();

  let best = null;
  const wUpper = new THREE.Vector3();
  const wLower = new THREE.Vector3();
  const wEnd = new THREE.Vector3();
  const pUpper = new THREE.Vector3();
  const pLower = new THREE.Vector3();
  const pEnd = new THREE.Vector3();

  for (const id of Object.keys(chains)) {
    const chain = chains[id];
    if (!chain) continue;

    chain.upper.updateMatrixWorld(true);
    chain.upper.getWorldPosition(wUpper);
    chain.lower.getWorldPosition(wLower);
    chain.end.getWorldPosition(wEnd);

    pUpper.copy(wUpper).project(camera);
    pLower.copy(wLower).project(camera);
    pEnd.copy(wEnd).project(camera);

    const upperVis = pUpper.z >= -1 && pUpper.z <= 1;
    const lowerVis = pLower.z >= -1 && pLower.z <= 1;
    const endVis = pEnd.z >= -1 && pEnd.z <= 1;

    if (lowerVis && endVis) {
      const seg = pointToSegmentDistance2D(ndcX, ndcY, pLower.x, pLower.y, pEnd.x, pEnd.y);
      const weighted = seg.dist * 0.9;
      if (weighted <= maxNdcDist && (!best || weighted < best.distance)) {
        best = {
          chainId: id,
          part: 'lower',
          anchorWorldPos: wLower.clone().lerp(wEnd, seg.t),
          distance: weighted,
        };
      }
    }

    if (upperVis && lowerVis) {
      const seg = pointToSegmentDistance2D(ndcX, ndcY, pUpper.x, pUpper.y, pLower.x, pLower.y);
      if (seg.dist <= maxNdcDist && (!best || seg.dist < best.distance)) {
        best = {
          chainId: id,
          part: 'upper',
          anchorWorldPos: wUpper.clone().lerp(wLower, seg.t),
          distance: seg.dist,
        };
      }
    }
  }
  return best;
}

export function aimBoneTowardWorldPoint(bone, tip, targetWorldPos, weight = 1.0, maxStepRad = 0.65) {
  if (!bone || !bone.parent || !tip) return false;
  bone.updateMatrixWorld(true);

  const boneWorld = new THREE.Vector3();
  const tipWorld = new THREE.Vector3();
  bone.getWorldPosition(boneWorld);
  tip.getWorldPosition(tipWorld);

  const vCur = tipWorld.clone().sub(boneWorld);
  const vTar = targetWorldPos.clone().sub(boneWorld);
  if (vCur.lengthSq() < 1e-6 || vTar.lengthSq() < 1e-6) return false;

  vCur.normalize();
  vTar.normalize();

  const dot = THREE.MathUtils.clamp(vCur.dot(vTar), -1, 1);
  if (dot > 0.99985) return false;

  const axis = new THREE.Vector3().crossVectors(vCur, vTar);
  if (axis.lengthSq() < 1e-8) {
    axis.set(0, 0, 1);
  } else {
    axis.normalize();
  }

  const angle = Math.min(Math.acos(dot), maxStepRad) * THREE.MathUtils.clamp(weight, 0, 1);
  if (angle < 1e-4) return false;

  const parentWorldQ = new THREE.Quaternion();
  bone.parent.getWorldQuaternion(parentWorldQ);

  const worldDeltaQ = new THREE.Quaternion().setFromAxisAngle(axis, angle);
  const localDeltaQ = parentWorldQ.clone().invert().multiply(worldDeltaQ).multiply(parentWorldQ);
  bone.quaternion.premultiply(localDeltaQ).normalize();
  bone.updateMatrixWorld(true);
  return true;
}

export function solveLimbDragTarget(chain, targetWorldPos, part = 'lower', iterations = 4) {
  if (!chain) return false;
  let moved = false;
  if (part === 'upper') {
    moved = aimBoneTowardWorldPoint(chain.upper, chain.lower, targetWorldPos, 0.9, 0.7) || moved;
    return moved;
  }
  const rounds = Math.max(1, iterations);
  for (let i = 0; i < rounds; i++) {
    moved = aimBoneTowardWorldPoint(chain.lower, chain.end, targetWorldPos, 0.72, 0.65) || moved;
    moved = aimBoneTowardWorldPoint(chain.upper, chain.end, targetWorldPos, 0.58, 0.55) || moved;
  }
  return moved;
}
