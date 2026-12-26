export type AvatarLightingPresetId = 'studio' | 'boardroom' | 'daylight' | 'hologram' | 'noir';
export type AvatarCameraShotId = 'face' | 'portrait' | 'three_quarter' | 'full';

export interface AvatarLightingPreset {
  id: AvatarLightingPresetId;
  label: string;
  stageTop: string;
  stageBottom: string;
  keyColor: string;
  keyIntensity: number;
  fillColor: string;
  fillIntensity: number;
  rimColor: string;
  rimIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  exposure: number;
  envIntensity: number;
  auraAccent: string;
}

export interface AvatarCameraShot {
  id: AvatarCameraShotId;
  label: string;
  shortLabel: string;
  yawOffsetRad: number;
  pitchOffsetRad: number;
}

export const AVATAR_STAGE_LIGHTING_PRESETS: Record<AvatarLightingPresetId, AvatarLightingPreset> = {
  studio: {
    id: 'studio',
    label: 'Studio Portrait',
    stageTop: '#111b36',
    stageBottom: '#050814',
    keyColor: '#fff5e8',
    keyIntensity: 1.5,
    fillColor: '#cfe4ff',
    fillIntensity: 0.68,
    rimColor: '#93c5fd',
    rimIntensity: 1.05,
    hemiSky: '#f1f5f9',
    hemiGround: '#1e293b',
    hemiIntensity: 0.62,
    exposure: 1.06,
    envIntensity: 0.92,
    auraAccent: '#38bdf8',
  },
  boardroom: {
    id: 'boardroom',
    label: 'Executive Boardroom',
    stageTop: '#161b2e',
    stageBottom: '#06080f',
    keyColor: '#ffeccf',
    keyIntensity: 1.55,
    fillColor: '#dbeafe',
    fillIntensity: 0.58,
    rimColor: '#fbbf24',
    rimIntensity: 0.95,
    hemiSky: '#f8fafc',
    hemiGround: '#18181b',
    hemiIntensity: 0.58,
    exposure: 1.04,
    envIntensity: 0.96,
    auraAccent: '#fbbf24',
  },
  daylight: {
    id: 'daylight',
    label: 'Natural Daylight',
    stageTop: '#1a2d4a',
    stageBottom: '#0a1426',
    keyColor: '#fffdf7',
    keyIntensity: 1.65,
    fillColor: '#bae6fd',
    fillIntensity: 0.82,
    rimColor: '#fde68a',
    rimIntensity: 0.9,
    hemiSky: '#ffffff',
    hemiGround: '#334155',
    hemiIntensity: 0.78,
    exposure: 1.1,
    envIntensity: 1.05,
    auraAccent: '#22d3ee',
  },
  hologram: {
    id: 'hologram',
    label: 'Cyber Hologram',
    stageTop: '#071b30',
    stageBottom: '#020612',
    keyColor: '#e0f2fe',
    keyIntensity: 1.4,
    fillColor: '#67e8f9',
    fillIntensity: 0.75,
    rimColor: '#22d3ee',
    rimIntensity: 1.35,
    hemiSky: '#cffafe',
    hemiGround: '#082f49',
    hemiIntensity: 0.56,
    exposure: 1.05,
    envIntensity: 1.0,
    auraAccent: '#06b6d4',
  },
  noir: {
    id: 'noir',
    label: 'Dramatic Noir',
    stageTop: '#111827',
    stageBottom: '#030712',
    keyColor: '#fff7ed',
    keyIntensity: 1.75,
    fillColor: '#475569',
    fillIntensity: 0.28,
    rimColor: '#e2e8f0',
    rimIntensity: 1.45,
    hemiSky: '#cbd5e1',
    hemiGround: '#020617',
    hemiIntensity: 0.36,
    exposure: 1.0,
    envIntensity: 0.82,
    auraAccent: '#e2e8f0',
  },
};

export const AVATAR_LIGHTING_ORDER: AvatarLightingPresetId[] = [
  'studio',
  'boardroom',
  'daylight',
  'hologram',
  'noir',
];

export const AVATAR_CAMERA_SHOTS: Record<AvatarCameraShotId, AvatarCameraShot> = {
  face: { id: 'face', label: 'Close-Up', shortLabel: 'CLOSE', yawOffsetRad: 0, pitchOffsetRad: 0 },
  portrait: { id: 'portrait', label: 'Portrait', shortLabel: 'PORTRAIT', yawOffsetRad: 0, pitchOffsetRad: 0.02 },
  three_quarter: { id: 'three_quarter', label: '3/4 Editorial', shortLabel: '3/4 SHOT', yawOffsetRad: 0.27, pitchOffsetRad: 0.03 },
  full: { id: 'full', label: 'Full Body', shortLabel: 'FULL', yawOffsetRad: 0, pitchOffsetRad: 0.04 },
};

export const AVATAR_CAMERA_ORDER: AvatarCameraShotId[] = ['face', 'portrait', 'three_quarter', 'full'];

export const AVATAR_STAGE_GESTURES: Array<{ id: string; label: string; icon: string }> = [
  { id: 'wave', label: 'Wave', icon: '👋' },
  { id: 'nod', label: 'Nod', icon: '👍' },
  { id: 'thinking', label: 'Think', icon: '🤔' },
  { id: 'hands_on_hips', label: 'Hips', icon: '🧍' },
  { id: 'namaste_bow', label: 'Bow', icon: '🙏' },
  { id: 'adjust_glasses', label: 'Adjust', icon: '🤓' },
];

export function normalizeLightingPresetId(raw: unknown): AvatarLightingPresetId {
  const k = String(raw || '').trim().toLowerCase();
  return k in AVATAR_STAGE_LIGHTING_PRESETS ? (k as AvatarLightingPresetId) : 'studio';
}

export function normalizeCameraShotId(raw: unknown): AvatarCameraShotId {
  const k = String(raw || '').trim().toLowerCase();
  return k in AVATAR_CAMERA_SHOTS ? (k as AvatarCameraShotId) : 'face';
}

export interface AvatarPresenceInput {
  time: number;
  dt: number;
  isSpeaking: boolean;
  isListening?: boolean;
  isThinking?: boolean;
  talkValue?: number;
  pointerX?: number;
  pointerY?: number;
  blinkFrequency?: number;
}

export interface AvatarPresenceFrame {
  blinkVal: number;
  eyeGazeX: number;
  eyeGazeY: number;
  vocalBrowBoost: number;
  cheekWarmth: number;
  breathChest: number;
  breathShoulderLift: number;
  hipSwayRoll: number;
  hipSwayX: number;
  spineCounterYaw: number;
  acknowledgeWeight: number;
  convoArmLeft: {
    activeWeight: number;
    flexionRad: number;
    abductionRad: number;
    axialTwistRad: number;
    elbowFlexionRad: number;
    wristPitchRad: number;
  };
  convoArmRight: {
    activeWeight: number;
    flexionRad: number;
    abductionRad: number;
    axialTwistRad: number;
    elbowFlexionRad: number;
    wristPitchRad: number;
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

/**
 * Deterministic human presence engine: asymmetric eyelid blinks, micro-saccadic eye gaze,
 * breathing/weight-shift balance, click-to-acknowledge bursts, and speech-driven hand gestures.
 */
export class AvatarPresenceEngine {
  private nextBlinkAt = 1.9;
  private blinkPhase = -1; // -1 = idle, 0..1 = active blink
  private doubleBlinkQueued = false;
  private wasSpeaking = false;

  private saccadeX = 0;
  private saccadeY = 0;
  private targetSaccadeX = 0;
  private targetSaccadeY = 0;
  private nextSaccadeAt = 0.8;

  private smoothSpeechEnvelope = 0;
  private speechGestureWeight = 0;
  private acknowledgeUntil = -1;
  private randState = 1337;

  private nextRand(): number {
    this.randState = (this.randState * 1664525 + 1013904223) >>> 0;
    return this.randState / 4294967296;
  }

  public triggerAcknowledge(timeSec: number, durationSec = 1.45): void {
    this.acknowledgeUntil = timeSec + Math.max(0.4, durationSec);
  }

  public step(input: AvatarPresenceInput): AvatarPresenceFrame {
    const t = Math.max(0, Number(input.time) || 0);
    const dt = clamp(Number(input.dt) || 0.016, 0.001, 0.08);
    const isSpeaking = Boolean(input.isSpeaking);
    const isListening = Boolean(input.isListening);
    const isThinking = Boolean(input.isThinking);
    const talk = clamp(Number(input.talkValue) || 0, 0, 1.2);
    const pointerX = clamp(Number(input.pointerX) || 0, -1, 1);
    const pointerY = clamp(Number(input.pointerY) || 0, -1, 1);
    const freqScale = clamp(3.0 / Math.max(0.8, Number(input.blinkFrequency) || 3.0), 0.45, 2.2);

    // 1. Asymmetric Blink Curve (fast close, brief hold, smooth ease-out open) + phrase-end blink
    if (this.wasSpeaking && !isSpeaking && this.blinkPhase < 0 && this.nextBlinkAt - t > 0.35) {
      this.nextBlinkAt = t + 0.04;
    }
    this.wasSpeaking = isSpeaking;

    if (this.blinkPhase < 0 && t >= this.nextBlinkAt) {
      this.blinkPhase = 0;
      if (!this.doubleBlinkQueued && this.nextRand() < 0.17) {
        this.doubleBlinkQueued = true;
      }
    }

    let blinkVal = 0;
    if (this.blinkPhase >= 0) {
      const blinkDuration = 0.185;
      this.blinkPhase += dt / blinkDuration;
      if (this.blinkPhase >= 1) {
        this.blinkPhase = -1;
        if (this.doubleBlinkQueued) {
          this.doubleBlinkQueued = false;
          this.nextBlinkAt = t + 0.11;
        } else {
          this.nextBlinkAt = t + (2.4 + this.nextRand() * 2.8) * freqScale;
        }
      } else if (this.blinkPhase < 0.25) {
        // Rapid eyelid closure (0 -> 1 in ~46ms)
        const u = this.blinkPhase / 0.25;
        blinkVal = u * u * (3 - 2 * u);
      } else if (this.blinkPhase < 0.38) {
        blinkVal = 1.0;
      } else {
        // Smooth ease-out opening (~115ms)
        const u = (this.blinkPhase - 0.38) / 0.62;
        blinkVal = Math.pow(1 - u, 1.65);
      }
    }

    // 2. Micro-Saccadic Eye Gaze
    if (t >= this.nextSaccadeAt) {
      if (isThinking) {
        // Cognitive lookup: gentle upward-right retrieval glance
        this.targetSaccadeX = 0.32 + (this.nextRand() - 0.3) * 0.22;
        this.targetSaccadeY = 0.28 + (this.nextRand() - 0.2) * 0.18;
        this.nextSaccadeAt = t + 1.1 + this.nextRand() * 1.4;
      } else if (isListening) {
        // Attentive listener: tight eye lock near center with tiny organic micro-shifts
        this.targetSaccadeX = (this.nextRand() - 0.5) * 0.14;
        this.targetSaccadeY = (this.nextRand() - 0.5) * 0.08;
        this.nextSaccadeAt = t + 1.8 + this.nextRand() * 1.8;
      } else if (isSpeaking) {
        // Engaged conversational eye contact with subtle left/right shifts
        this.targetSaccadeX = (this.nextRand() - 0.5) * 0.34;
        this.targetSaccadeY = (this.nextRand() - 0.45) * 0.18;
        this.nextSaccadeAt = t + 1.2 + this.nextRand() * 1.6;
      } else {
        this.targetSaccadeX = (this.nextRand() - 0.5) * 0.28;
        this.targetSaccadeY = (this.nextRand() - 0.5) * 0.16;
        this.nextSaccadeAt = t + 1.6 + this.nextRand() * 2.2;
      }
    }
    const saccadeAlpha = clamp(dt * 18.0, 0.08, 0.75);
    this.saccadeX = lerp(this.saccadeX, clamp(this.targetSaccadeX + pointerX * 0.42, -0.75, 0.75), saccadeAlpha);
    this.saccadeY = lerp(this.saccadeY, clamp(this.targetSaccadeY + pointerY * 0.35, -0.55, 0.6), saccadeAlpha);

    // 3. Click-to-Acknowledge decay (1.0 -> 0.0 over duration)
    let acknowledgeWeight = 0;
    if (this.acknowledgeUntil > t) {
      const rem = clamp((this.acknowledgeUntil - t) / 1.45, 0, 1);
      acknowledgeWeight = Math.sin(rem * Math.PI);
    }

    // 4. Vocal Upper-Face Emphasis & Breathing/Weight Shift
    this.smoothSpeechEnvelope = lerp(
      this.smoothSpeechEnvelope,
      isSpeaking ? Math.max(0.22, talk) : 0,
      clamp(dt * (isSpeaking ? 9.0 : 4.5), 0.04, 0.5)
    );
    const vocalBrowBoost = clamp(
      this.smoothSpeechEnvelope * (0.14 + 0.12 * Math.max(0, Math.sin(t * 2.3))) +
        (isListening ? 0.08 : 0) +
        acknowledgeWeight * 0.16,
      0,
      0.32
    );
    const cheekWarmth = clamp(
      0.06 + this.smoothSpeechEnvelope * 0.14 + acknowledgeWeight * 0.26,
      0,
      0.34
    );

    const breathCycle = Math.sin(t * 1.38);
    const breathChest = breathCycle * 0.015 + this.smoothSpeechEnvelope * 0.01;
    const breathShoulderLift = (breathCycle + 0.3) * 0.012;
    const hipSwayRoll = Math.sin(t * 0.62) * 0.016;
    const hipSwayX = Math.sin(t * 0.62) * 0.008;
    const spineCounterYaw = Math.sin(t * 0.46) * 0.018;

    // 5. Conversational Hand & Forearm Cadence (restrained, collision-safe angles)
    this.speechGestureWeight = lerp(
      this.speechGestureWeight,
      isSpeaking ? 1 : 0,
      clamp(dt * (isSpeaking ? 3.8 : 2.6), 0.02, 0.25)
    );
    const sw = this.speechGestureWeight;
    const amp = 0.35 + this.smoothSpeechEnvelope * 0.65;
    const rPulse = 0.5 + 0.5 * Math.sin(t * 2.15);
    const lPulse = 0.5 + 0.5 * Math.sin(t * 1.7 + 1.4);

    return {
      blinkVal: clamp(blinkVal, 0, 1),
      eyeGazeX: this.saccadeX,
      eyeGazeY: this.saccadeY,
      vocalBrowBoost,
      cheekWarmth,
      breathChest,
      breathShoulderLift,
      hipSwayRoll,
      hipSwayX,
      spineCounterYaw,
      acknowledgeWeight,
      convoArmRight: {
        activeWeight: sw,
        flexionRad: sw * (0.16 + 0.14 * rPulse * amp),
        abductionRad: sw * (0.08 + 0.08 * rPulse * amp),
        axialTwistRad: sw * (-0.18 + Math.sin(t * 2.6) * 0.12 * amp),
        elbowFlexionRad: sw * (0.58 + 0.34 * rPulse * amp),
        wristPitchRad: sw * (Math.sin(t * 3.4) * 0.16 * amp),
      },
      convoArmLeft: {
        activeWeight: sw,
        flexionRad: sw * (0.12 + 0.11 * lPulse * amp),
        abductionRad: sw * (0.06 + 0.06 * lPulse * amp),
        axialTwistRad: sw * (0.14 + Math.cos(t * 2.1) * 0.1 * amp),
        elbowFlexionRad: sw * (0.44 + 0.28 * lPulse * amp),
        wristPitchRad: sw * (Math.cos(t * 2.9) * 0.14 * amp),
      },
    };
  }
}

export type AvatarBodyPoseId =
  | 'relaxed_natural'
  | 'executive_confident'
  | 'warm_welcome'
  | 'thoughtful_listen'
  | 'arms_crossed'
  | 'hands_on_hips'
  | 'open_presenter'
  | 'casual_lean'
  | 'at_ease'
  | 'friendly_wave'
  | 'gracious_bow'
  | 'celebration';

export interface AvatarArmPoseSpec {
  flexionRad: number;
  abductionRad: number;
  axialTwistRad: number;
  elbowFlexionRad: number;
}

export interface AvatarBodyPoseOption {
  id: AvatarBodyPoseId;
  label: string;
  shortLabel: string;
  icon: string;
  description: string;
  leftArm: AvatarArmPoseSpec;
  rightArm: AvatarArmPoseSpec;
  spineYawRad: number;
  spineRollRad: number;
  spinePitchRad: number;
  headYawRad: number;
  headPitchRad: number;
  headRollRad: number;
}

export const AVATAR_BODY_POSES: AvatarBodyPoseOption[] = [
  {
    id: 'relaxed_natural',
    label: 'Relaxed Natural',
    shortLabel: 'Relaxed',
    icon: '🧍',
    description: 'Easy everyday stance with natural elbow bend and subtle contrapposto.',
    leftArm: { flexionRad: 0.07, abductionRad: 0.1, axialTwistRad: 0.12, elbowFlexionRad: 0.24 },
    rightArm: { flexionRad: 0.09, abductionRad: 0.09, axialTwistRad: -0.14, elbowFlexionRad: 0.34 },
    spineYawRad: 0.032,
    spineRollRad: 0.018,
    spinePitchRad: 0.015,
    headYawRad: 0.025,
    headPitchRad: -0.012,
    headRollRad: 0.018,
  },
  {
    id: 'executive_confident',
    label: 'Executive Confident',
    shortLabel: 'Executive',
    icon: '💼',
    description: 'Upright composed posture with open shoulders and steady poise.',
    leftArm: { flexionRad: 0.05, abductionRad: 0.12, axialTwistRad: 0.08, elbowFlexionRad: 0.28 },
    rightArm: { flexionRad: 0.06, abductionRad: 0.12, axialTwistRad: -0.08, elbowFlexionRad: 0.28 },
    spineYawRad: -0.015,
    spineRollRad: 0,
    spinePitchRad: -0.025,
    headYawRad: 0,
    headPitchRad: -0.02,
    headRollRad: 0,
  },
  {
    id: 'warm_welcome',
    label: 'Warm Welcome',
    shortLabel: 'Welcome',
    icon: '🤗',
    description: 'Open inviting forearms angled forward for friendly greetings.',
    leftArm: { flexionRad: 0.24, abductionRad: 0.22, axialTwistRad: 0.24, elbowFlexionRad: 0.68 },
    rightArm: { flexionRad: 0.28, abductionRad: 0.24, axialTwistRad: -0.26, elbowFlexionRad: 0.74 },
    spineYawRad: 0.02,
    spineRollRad: 0.01,
    spinePitchRad: 0.03,
    headYawRad: 0.02,
    headPitchRad: 0.02,
    headRollRad: 0.03,
  },
  {
    id: 'thoughtful_listen',
    label: 'Thoughtful Listen',
    shortLabel: 'Listening',
    icon: '🤔',
    description: 'Attentive lean with one hand raised thoughtfully near chin.',
    leftArm: { flexionRad: 0.08, abductionRad: 0.09, axialTwistRad: 0.12, elbowFlexionRad: 0.36 },
    rightArm: { flexionRad: 0.88, abductionRad: -0.1, axialTwistRad: -0.32, elbowFlexionRad: 1.88 },
    spineYawRad: 0.04,
    spineRollRad: 0.02,
    spinePitchRad: 0.03,
    headYawRad: 0.08,
    headPitchRad: -0.04,
    headRollRad: 0.06,
  },
  {
    id: 'arms_crossed',
    label: 'Arms Crossed',
    shortLabel: 'Crossed',
    icon: '🙅',
    description: 'Balanced folded-arm stance clamped cleanly outside the torso.',
    leftArm: { flexionRad: 0.38, abductionRad: 0.06, axialTwistRad: 0.55, elbowFlexionRad: 1.56 },
    rightArm: { flexionRad: 0.44, abductionRad: 0.06, axialTwistRad: -0.58, elbowFlexionRad: 1.62 },
    spineYawRad: -0.04,
    spineRollRad: 0.015,
    spinePitchRad: -0.015,
    headYawRad: 0.04,
    headPitchRad: -0.01,
    headRollRad: -0.02,
  },
  {
    id: 'hands_on_hips',
    label: 'Hands on Hips',
    shortLabel: 'On Hips',
    icon: '🦸',
    description: 'Grounded confident stance with elbows flared outward.',
    leftArm: { flexionRad: 0.1, abductionRad: 0.52, axialTwistRad: -0.32, elbowFlexionRad: 1.38 },
    rightArm: { flexionRad: 0.1, abductionRad: 0.52, axialTwistRad: 0.32, elbowFlexionRad: 1.38 },
    spineYawRad: 0.02,
    spineRollRad: 0.01,
    spinePitchRad: -0.02,
    headYawRad: -0.02,
    headPitchRad: -0.02,
    headRollRad: 0.015,
  },
  {
    id: 'open_presenter',
    label: 'Open Presenter',
    shortLabel: 'Presenter',
    icon: '🎤',
    description: 'Engaging spokesperson posture ready for demos and storytelling.',
    leftArm: { flexionRad: 0.22, abductionRad: 0.18, axialTwistRad: 0.18, elbowFlexionRad: 0.88 },
    rightArm: { flexionRad: 0.34, abductionRad: 0.28, axialTwistRad: -0.26, elbowFlexionRad: 1.06 },
    spineYawRad: 0.05,
    spineRollRad: 0.015,
    spinePitchRad: 0.01,
    headYawRad: -0.03,
    headPitchRad: 0.0,
    headRollRad: 0.02,
  },
  {
    id: 'casual_lean',
    label: 'Casual Lean',
    shortLabel: 'Casual',
    icon: '😌',
    description: 'Asymmetrical everyday lean with one relaxed forearm forward.',
    leftArm: { flexionRad: 0.04, abductionRad: 0.08, axialTwistRad: 0.1, elbowFlexionRad: 0.18 },
    rightArm: { flexionRad: 0.18, abductionRad: 0.16, axialTwistRad: -0.2, elbowFlexionRad: 0.58 },
    spineYawRad: 0.065,
    spineRollRad: 0.035,
    spinePitchRad: 0.02,
    headYawRad: -0.05,
    headPitchRad: 0.01,
    headRollRad: -0.035,
  },
  {
    id: 'at_ease',
    label: 'At Ease',
    shortLabel: 'At Ease',
    icon: '🙏',
    description: 'Poised forearms resting comfortably together in front of waist.',
    leftArm: { flexionRad: 0.28, abductionRad: 0.04, axialTwistRad: 0.36, elbowFlexionRad: 0.82 },
    rightArm: { flexionRad: 0.28, abductionRad: 0.04, axialTwistRad: -0.36, elbowFlexionRad: 0.84 },
    spineYawRad: 0,
    spineRollRad: 0,
    spinePitchRad: 0.01,
    headYawRad: 0,
    headPitchRad: 0.01,
    headRollRad: 0.015,
  },
  {
    id: 'friendly_wave',
    label: 'Friendly Wave',
    shortLabel: 'Wave',
    icon: '👋',
    description: 'Upbeat greeting pose with right hand raised warmly.',
    leftArm: { flexionRad: 0.06, abductionRad: 0.1, axialTwistRad: 0.12, elbowFlexionRad: 0.24 },
    rightArm: { flexionRad: 0.68, abductionRad: 1.24, axialTwistRad: 0.42, elbowFlexionRad: 1.46 },
    spineYawRad: -0.04,
    spineRollRad: -0.02,
    spinePitchRad: 0.01,
    headYawRad: 0.04,
    headPitchRad: 0.0,
    headRollRad: 0.04,
  },
  {
    id: 'gracious_bow',
    label: 'Gracious Bow',
    shortLabel: 'Bow',
    icon: '🙇',
    description: 'Warm respectful acknowledgment bow with hands centered.',
    leftArm: { flexionRad: 0.6, abductionRad: -0.14, axialTwistRad: 0.26, elbowFlexionRad: 1.48 },
    rightArm: { flexionRad: 0.6, abductionRad: -0.14, axialTwistRad: -0.26, elbowFlexionRad: 1.48 },
    spineYawRad: 0,
    spineRollRad: 0,
    spinePitchRad: 0.14,
    headYawRad: 0,
    headPitchRad: 0.14,
    headRollRad: 0,
  },
  {
    id: 'celebration',
    label: 'Celebration',
    shortLabel: 'Celebrate',
    icon: '🎉',
    description: 'Energetic celebratory arms lifted within safe anatomical limits.',
    leftArm: { flexionRad: 0.56, abductionRad: 1.22, axialTwistRad: -0.35, elbowFlexionRad: 0.92 },
    rightArm: { flexionRad: 0.56, abductionRad: 1.22, axialTwistRad: 0.35, elbowFlexionRad: 0.92 },
    spineYawRad: 0,
    spineRollRad: 0,
    spinePitchRad: -0.05,
    headYawRad: 0,
    headPitchRad: -0.06,
    headRollRad: 0,
  },
];

export type MiAmorGestureId =
  | AvatarBodyPoseId
  | 'blow_kiss'
  | 'heart_hands'
  | 'shy_fidget'
  | 'open_hug'
  | 'champagne_toast'
  | 'slow_sway'
  | 'flirty_lean'
  | 'hand_on_heart'
  | 'stargaze'
  | 'applause'
  | 'hair_tuck'
  | 'serenade_bow';

export interface MiAmorGestureOption extends Omit<AvatarBodyPoseOption, 'id'> {
  id: MiAmorGestureId;
  tier: 'free' | 'standard' | 'premium';
  goldPrice: number;
  cashPrice: number;
}

export const MI_AMOR_ROMANTIC_GESTURES: MiAmorGestureOption[] = [
  {
    id: 'blow_kiss',
    label: 'Blow Kiss',
    shortLabel: 'Blow Kiss',
    icon: '😘',
    tier: 'standard',
    goldPrice: 100,
    cashPrice: 0,
    description: 'Right hand raised gracefully near lips to blow a warm kiss.',
    leftArm: { flexionRad: 0.08, abductionRad: 0.1, axialTwistRad: 0.12, elbowFlexionRad: 0.3 },
    rightArm: { flexionRad: 1.02, abductionRad: 0.14, axialTwistRad: -0.28, elbowFlexionRad: 1.62 },
    spineYawRad: -0.04,
    spineRollRad: 0.02,
    spinePitchRad: 0.04,
    headYawRad: 0.04,
    headPitchRad: -0.03,
    headRollRad: 0.08,
  },
  {
    id: 'heart_hands',
    label: 'Heart Hands',
    shortLabel: 'Heart',
    icon: '🫶',
    tier: 'standard',
    goldPrice: 100,
    cashPrice: 0,
    description: 'Both hands framed together in front of chest in a warm heart gesture.',
    leftArm: { flexionRad: 0.54, abductionRad: 0.12, axialTwistRad: 0.42, elbowFlexionRad: 1.44 },
    rightArm: { flexionRad: 0.54, abductionRad: 0.12, axialTwistRad: -0.42, elbowFlexionRad: 1.44 },
    spineYawRad: 0,
    spineRollRad: 0,
    spinePitchRad: 0.03,
    headYawRad: 0,
    headPitchRad: 0.02,
    headRollRad: 0.04,
  },
  {
    id: 'shy_fidget',
    label: 'Shy Fidget',
    shortLabel: 'Shy',
    icon: '🙈',
    tier: 'standard',
    goldPrice: 100,
    cashPrice: 0,
    description: 'Sweet bashful lean with hands softly tucked near collarbone.',
    leftArm: { flexionRad: 0.36, abductionRad: 0.06, axialTwistRad: 0.38, elbowFlexionRad: 1.18 },
    rightArm: { flexionRad: 0.42, abductionRad: 0.04, axialTwistRad: -0.42, elbowFlexionRad: 1.24 },
    spineYawRad: 0.07,
    spineRollRad: 0.035,
    spinePitchRad: 0.06,
    headYawRad: -0.1,
    headPitchRad: 0.08,
    headRollRad: 0.09,
  },
  {
    id: 'open_hug',
    label: 'Open Hug',
    shortLabel: 'Hug',
    icon: '🫂',
    tier: 'standard',
    goldPrice: 100,
    cashPrice: 0,
    description: 'Wide welcoming arms open for an affectionate virtual embrace.',
    leftArm: { flexionRad: 0.62, abductionRad: 0.68, axialTwistRad: 0.24, elbowFlexionRad: 0.88 },
    rightArm: { flexionRad: 0.62, abductionRad: 0.68, axialTwistRad: -0.24, elbowFlexionRad: 0.88 },
    spineYawRad: 0,
    spineRollRad: 0,
    spinePitchRad: 0.05,
    headYawRad: 0,
    headPitchRad: -0.02,
    headRollRad: 0.05,
  },
  {
    id: 'champagne_toast',
    label: 'Champagne Toast',
    shortLabel: 'Toast',
    icon: '🥂',
    tier: 'standard',
    goldPrice: 100,
    cashPrice: 0,
    description: 'Right arm raised in an inviting celebratory toast.',
    leftArm: { flexionRad: 0.14, abductionRad: 0.12, axialTwistRad: 0.16, elbowFlexionRad: 0.48 },
    rightArm: { flexionRad: 0.78, abductionRad: 0.24, axialTwistRad: -0.18, elbowFlexionRad: 1.18 },
    spineYawRad: -0.05,
    spineRollRad: -0.02,
    spinePitchRad: -0.02,
    headYawRad: 0.04,
    headPitchRad: -0.04,
    headRollRad: 0.03,
  },
  {
    id: 'slow_sway',
    label: 'Slow Sway',
    shortLabel: 'Sway',
    icon: '💃',
    tier: 'standard',
    goldPrice: 100,
    cashPrice: 0,
    description: 'Gentle dance-floor tilt with poised lifted forearms.',
    leftArm: { flexionRad: 0.34, abductionRad: 0.32, axialTwistRad: 0.2, elbowFlexionRad: 0.94 },
    rightArm: { flexionRad: 0.44, abductionRad: 0.42, axialTwistRad: -0.22, elbowFlexionRad: 1.06 },
    spineYawRad: 0.09,
    spineRollRad: 0.05,
    spinePitchRad: -0.02,
    headYawRad: -0.06,
    headPitchRad: -0.02,
    headRollRad: 0.07,
  },
  {
    id: 'flirty_lean',
    label: 'Flirty Lean',
    shortLabel: 'Flirty',
    icon: '😏',
    tier: 'premium',
    goldPrice: 0,
    cashPrice: 1.99,
    description: 'Confident asymmetrical lean with one hip grounded and playful tilt.',
    leftArm: { flexionRad: 0.12, abductionRad: 0.44, axialTwistRad: -0.28, elbowFlexionRad: 1.3 },
    rightArm: { flexionRad: 0.28, abductionRad: 0.18, axialTwistRad: -0.24, elbowFlexionRad: 0.72 },
    spineYawRad: 0.08,
    spineRollRad: 0.04,
    spinePitchRad: 0.04,
    headYawRad: -0.08,
    headPitchRad: 0.02,
    headRollRad: -0.08,
  },
  {
    id: 'hand_on_heart',
    label: 'Hand on Heart',
    shortLabel: 'Devotion',
    icon: '💖',
    tier: 'premium',
    goldPrice: 0,
    cashPrice: 1.99,
    description: 'Sincere affectionate pose with right hand resting over the heart.',
    leftArm: { flexionRad: 0.08, abductionRad: 0.1, axialTwistRad: 0.12, elbowFlexionRad: 0.26 },
    rightArm: { flexionRad: 0.52, abductionRad: 0.04, axialTwistRad: -0.48, elbowFlexionRad: 1.54 },
    spineYawRad: 0.03,
    spineRollRad: 0.02,
    spinePitchRad: 0.03,
    headYawRad: 0.02,
    headPitchRad: 0.04,
    headRollRad: 0.05,
  },
  {
    id: 'stargaze',
    label: 'Stargaze',
    shortLabel: 'Stargaze',
    icon: '🌌',
    tier: 'premium',
    goldPrice: 0,
    cashPrice: 1.99,
    description: 'Dreamy upward gaze with soft relaxed chest posture.',
    leftArm: { flexionRad: 0.16, abductionRad: 0.16, axialTwistRad: 0.18, elbowFlexionRad: 0.44 },
    rightArm: { flexionRad: 0.18, abductionRad: 0.16, axialTwistRad: -0.18, elbowFlexionRad: 0.48 },
    spineYawRad: -0.03,
    spineRollRad: -0.02,
    spinePitchRad: -0.08,
    headYawRad: 0.08,
    headPitchRad: -0.24,
    headRollRad: 0.06,
  },
  {
    id: 'applause',
    label: 'Warm Applause',
    shortLabel: 'Applause',
    icon: '👏',
    tier: 'premium',
    goldPrice: 0,
    cashPrice: 1.99,
    description: 'Joyful supportive hands gathered in front of chest.',
    leftArm: { flexionRad: 0.46, abductionRad: 0.12, axialTwistRad: 0.34, elbowFlexionRad: 1.24 },
    rightArm: { flexionRad: 0.46, abductionRad: 0.12, axialTwistRad: -0.34, elbowFlexionRad: 1.24 },
    spineYawRad: 0,
    spineRollRad: 0,
    spinePitchRad: 0.02,
    headYawRad: 0,
    headPitchRad: -0.02,
    headRollRad: 0.03,
  },
  {
    id: 'hair_tuck',
    label: 'Hair Tuck',
    shortLabel: 'Hair Tuck',
    icon: '✨',
    tier: 'premium',
    goldPrice: 0,
    cashPrice: 1.99,
    description: 'Subtle charming gesture raising right hand softly near temple.',
    leftArm: { flexionRad: 0.08, abductionRad: 0.08, axialTwistRad: 0.12, elbowFlexionRad: 0.28 },
    rightArm: { flexionRad: 0.96, abductionRad: 0.36, axialTwistRad: -0.22, elbowFlexionRad: 1.72 },
    spineYawRad: 0.04,
    spineRollRad: 0.025,
    spinePitchRad: 0.01,
    headYawRad: -0.06,
    headPitchRad: 0.02,
    headRollRad: 0.08,
  },
  {
    id: 'serenade_bow',
    label: 'Serenade Bow',
    shortLabel: 'Serenade',
    icon: '🌹',
    tier: 'premium',
    goldPrice: 0,
    cashPrice: 1.99,
    description: 'Classic romantic bow with one hand extended and the other over torso.',
    leftArm: { flexionRad: 0.34, abductionRad: 0.28, axialTwistRad: 0.26, elbowFlexionRad: 0.88 },
    rightArm: { flexionRad: 0.56, abductionRad: 0.08, axialTwistRad: -0.42, elbowFlexionRad: 1.48 },
    spineYawRad: 0.05,
    spineRollRad: 0,
    spinePitchRad: 0.18,
    headYawRad: 0,
    headPitchRad: 0.1,
    headRollRad: 0.04,
  },
];

export const MI_AMOR_GESTURES: MiAmorGestureOption[] = [
  ...AVATAR_BODY_POSES.map((pose, idx) => ({
    ...pose,
    tier: (idx < 10 ? 'free' : 'standard') as 'free' | 'standard',
    goldPrice: idx < 10 ? 0 : 100,
    cashPrice: 0,
  })),
  ...MI_AMOR_ROMANTIC_GESTURES,
];

const ALL_BODY_POSES = [...AVATAR_BODY_POSES, ...MI_AMOR_ROMANTIC_GESTURES];

export function normalizeBodyPoseId(poseId?: string | null): MiAmorGestureId {
  const key = String(poseId || '').trim().toLowerCase();
  return ALL_BODY_POSES.some((p) => p.id === key) ? (key as MiAmorGestureId) : 'relaxed_natural';
}

export function getAvatarBodyPose(
  poseId?: string | null
): Omit<AvatarBodyPoseOption, 'id'> & { id: MiAmorGestureId } {
  const id = normalizeBodyPoseId(poseId);
  return ALL_BODY_POSES.find((p) => p.id === id) || AVATAR_BODY_POSES[0];
}
