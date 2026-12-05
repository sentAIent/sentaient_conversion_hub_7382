/**
 * Biometric Somatic Breathwork & Stress De-escalation Companion
 * Coordinates 3D visual breathing rhythms, calming color aura shifts,
 * and autonomic stress reduction protocols.
 */

export interface BreathPhase {
  name: 'inhale' | 'hold_full' | 'exhale' | 'hold_empty';
  durationSeconds: number;
  instruction: string;
}

export interface BreathProtocol {
  id: 'box_breathing' | 'relaxing_478' | 'physiological_sigh';
  name: string;
  purpose: string;
  cycleDurationSeconds: number;
  phases: BreathPhase[];
  auraColorHex: string;
  binauralFrequencyHz: number;
}

export const BREATH_PROTOCOLS: BreathProtocol[] = [
  {
    id: 'box_breathing',
    name: 'Box Breathing (4-4-4-4)',
    purpose: 'Autonomic nervous system stabilization & tactical focus',
    cycleDurationSeconds: 16,
    phases: [
      { name: 'inhale', durationSeconds: 4, instruction: 'Inhale smoothly through your nose...' },
      { name: 'hold_full', durationSeconds: 4, instruction: 'Hold your breath gently. Relax your shoulders.' },
      { name: 'exhale', durationSeconds: 4, instruction: 'Exhale steadily through your mouth...' },
      { name: 'hold_empty', durationSeconds: 4, instruction: 'Hold empty. Feel the stillness.' }
    ],
    auraColorHex: '#38bdf8', // Calming cyan
    binauralFrequencyHz: 10 // Alpha 10 Hz
  },
  {
    id: 'relaxing_478',
    name: '4-7-8 Deep Sleep & Calm',
    purpose: 'Deep parasympathetic tone elevation & sleep transition',
    cycleDurationSeconds: 19,
    phases: [
      { name: 'inhale', durationSeconds: 4, instruction: 'Quietly inhale through the nose...' },
      { name: 'hold_full', durationSeconds: 7, instruction: 'Hold breath comfortably...' },
      { name: 'exhale', durationSeconds: 8, instruction: 'Make a whoosh exhale through mouth...' }
    ],
    auraColorHex: '#818cf8', // Lavender Indigo
    binauralFrequencyHz: 4 // Theta 4 Hz
  },
  {
    id: 'physiological_sigh',
    name: 'Physiological Sigh',
    purpose: 'Rapid acute stress relief via alveolar reinflation',
    cycleDurationSeconds: 10,
    phases: [
      { name: 'inhale', durationSeconds: 2.5, instruction: 'Deep inhale through nose...' },
      { name: 'hold_full', durationSeconds: 1.5, instruction: 'Quick top-up sniff to fill lungs...' },
      { name: 'exhale', durationSeconds: 6, instruction: 'Slow, unhurried full exhale...' }
    ],
    auraColorHex: '#34d399', // Restorative Emerald
    binauralFrequencyHz: 6 // Theta 6 Hz
  }
];

/**
 * Calculates the active phase and percentage completed inside the current breath cycle
 */
export function getBreathPhaseAtTime(
  protocol: BreathProtocol,
  elapsedSecondsInCycle: number
): { phase: BreathPhase; phaseIndex: number; progressPct: number } {
  const normTime = elapsedSecondsInCycle % protocol.cycleDurationSeconds;
  let accumulated = 0;

  for (let i = 0; i < protocol.phases.length; i++) {
    const p = protocol.phases[i];
    if (normTime >= accumulated && normTime < accumulated + p.durationSeconds) {
      const phaseElapsed = normTime - accumulated;
      const progressPct = Math.round((phaseElapsed / p.durationSeconds) * 100);
      return { phase: p, phaseIndex: i, progressPct };
    }
    accumulated += p.durationSeconds;
  }

  // Fallback to first phase
  return { phase: protocol.phases[0], phaseIndex: 0, progressPct: 0 };
}

/**
 * Calculates estimated physiological stress reduction percentage based on completed cycles
 */
export function computeSessionStressReduction(cyclesCompleted: number, protocol: BreathProtocol): number {
  if (cyclesCompleted <= 0) return 0;
  // Non-linear diminishing returns curve
  const base = protocol.id === 'physiological_sigh' ? 18 : 12;
  const reduction = Math.min(65, Math.round(base * Math.sqrt(cyclesCompleted)));
  return reduction;
}
