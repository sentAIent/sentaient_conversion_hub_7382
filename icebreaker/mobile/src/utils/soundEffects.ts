import { Platform } from 'react-native';
import { triggerHaptic } from './haptics';

export type SoundEffectType =
  | 'wheel_tick'
  | 'wheel_win'
  | 'dice_roll'
  | 'card_deal'
  | 'victory_fanfare'
  | 'defeat_horn'
  | 'taunt_pop'
  | 'chess_move'
  | 'countdown_beep'
  | 'roulette_match';

let soundMuted = false;

export function setSoundMuted(muted: boolean): void {
  soundMuted = muted;
}

export function isSoundMuted(): boolean {
  return soundMuted;
}

interface ToneStep {
  freq: number;
  durationSec: number;
  delaySec: number;
  type: 'sine' | 'triangle' | 'sawtooth' | 'square';
  gain: number;
}

const SOUND_PATTERNS: Record<SoundEffectType, { tones: ToneStep[]; haptic: 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error' }> = {
  wheel_tick: {
    haptic: 'light',
    tones: [{ freq: 880, durationSec: 0.035, delaySec: 0, type: 'triangle', gain: 0.14 }],
  },
  wheel_win: {
    haptic: 'success',
    tones: [
      { freq: 523.25, durationSec: 0.1, delaySec: 0, type: 'triangle', gain: 0.18 },
      { freq: 659.25, durationSec: 0.1, delaySec: 0.09, type: 'triangle', gain: 0.18 },
      { freq: 783.99, durationSec: 0.12, delaySec: 0.18, type: 'triangle', gain: 0.2 },
      { freq: 1046.5, durationSec: 0.25, delaySec: 0.28, type: 'sine', gain: 0.24 },
    ],
  },
  dice_roll: {
    haptic: 'medium',
    tones: [
      { freq: 320, durationSec: 0.04, delaySec: 0, type: 'square', gain: 0.1 },
      { freq: 410, durationSec: 0.04, delaySec: 0.06, type: 'square', gain: 0.1 },
      { freq: 290, durationSec: 0.05, delaySec: 0.12, type: 'square', gain: 0.12 },
    ],
  },
  card_deal: {
    haptic: 'light',
    tones: [{ freq: 640, durationSec: 0.045, delaySec: 0, type: 'sine', gain: 0.12 }],
  },
  victory_fanfare: {
    haptic: 'success',
    tones: [
      { freq: 440, durationSec: 0.09, delaySec: 0, type: 'triangle', gain: 0.18 },
      { freq: 554.37, durationSec: 0.09, delaySec: 0.08, type: 'triangle', gain: 0.18 },
      { freq: 659.25, durationSec: 0.11, delaySec: 0.16, type: 'triangle', gain: 0.2 },
      { freq: 880, durationSec: 0.28, delaySec: 0.25, type: 'sine', gain: 0.24 },
    ],
  },
  defeat_horn: {
    haptic: 'error',
    tones: [
      { freq: 246.94, durationSec: 0.16, delaySec: 0, type: 'sawtooth', gain: 0.12 },
      { freq: 196.0, durationSec: 0.28, delaySec: 0.15, type: 'sawtooth', gain: 0.14 },
    ],
  },
  taunt_pop: {
    haptic: 'medium',
    tones: [
      { freq: 587.33, durationSec: 0.06, delaySec: 0, type: 'sine', gain: 0.16 },
      { freq: 880, durationSec: 0.09, delaySec: 0.05, type: 'sine', gain: 0.18 },
    ],
  },
  chess_move: {
    haptic: 'medium',
    tones: [{ freq: 260, durationSec: 0.06, delaySec: 0, type: 'triangle', gain: 0.18 }],
  },
  countdown_beep: {
    haptic: 'light',
    tones: [{ freq: 740, durationSec: 0.08, delaySec: 0, type: 'sine', gain: 0.15 }],
  },
  roulette_match: {
    haptic: 'heavy',
    tones: [
      { freq: 523.25, durationSec: 0.1, delaySec: 0, type: 'sine', gain: 0.2 },
      { freq: 783.99, durationSec: 0.12, delaySec: 0.1, type: 'sine', gain: 0.2 },
      { freq: 1046.5, durationSec: 0.22, delaySec: 0.2, type: 'triangle', gain: 0.24 },
    ],
  },
};

function getWebAudioContext(): any {
  try {
    if (typeof window === 'undefined') return null;
    const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;
    return new AudioCtx();
  } catch {
    return null;
  }
}

/**
 * Plays a dramatic sound effect (Web Audio API synthesis on web + tailored haptic feedback on mobile).
 */
export function playSoundEffect(effect: SoundEffectType): void {
  const pattern = SOUND_PATTERNS[effect];
  if (!pattern) return;

  try {
    triggerHaptic(pattern.haptic);
  } catch {
    // Ignore haptic fallback in headless environments
  }

  if (soundMuted || Platform.OS !== 'web') {
    return;
  }

  try {
    const ctx = getWebAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime || 0;
    pattern.tones.forEach((step) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = step.type;
      osc.frequency.setValueAtTime(step.freq, now + step.delaySec);
      gainNode.gain.setValueAtTime(step.gain, now + step.delaySec);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + step.delaySec + step.durationSec);
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(now + step.delaySec);
      osc.stop(now + step.delaySec + step.durationSec);
    });
  } catch {
    // Never fail gameplay if Web Audio is blocked
  }
}
