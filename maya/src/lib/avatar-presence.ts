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
