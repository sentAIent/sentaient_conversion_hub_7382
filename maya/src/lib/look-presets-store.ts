/**
 * Per-Avatar Saved Look & Pose Presets + Unlockable Progression Milestones
 */

import type { AvatarBodyPose } from './types';

export interface SavedLookPosePreset {
  id: string;
  name: string;
  avatarId?: string;
  chronosLineColor?: string;
  chronosCoreColor?: string;
  hairColor?: string;
  clothingColor?: string;
  eyeColor?: string;
  smileStrength?: number;
  bodyPose?: AvatarBodyPose;
}

export const BUILT_IN_LOOK_PRESETS: SavedLookPosePreset[] = [
  {
    id: 'preset-examiner',
    name: 'IELTS Examiner',
    clothingColor: '#1e293b',
    smileStrength: 0.25,
    bodyPose: { stance: 'sit', headPitch: -0.02, headYaw: 0, leftArmRaise: 0, rightArmRaise: 0 },
  },
  {
    id: 'preset-cafe',
    name: 'Seated Study',
    clothingColor: '#7c2d12',
    smileStrength: 0.65,
    bodyPose: { stance: 'sit', headPitch: 0.04, headYaw: 0.08, rightArmRaise: 0.35 },
  },
  {
    id: 'preset-neon-chronos',
    name: 'Neon Chronos',
    chronosLineColor: '#22d3ee',
    chronosCoreColor: '#ec4899',
    smileStrength: 0.5,
    bodyPose: { stance: 'stand' },
  },
];

const LOOK_PRESETS_KEY = 'maya_saved_look_pose_presets_v1';

export function loadLookPosePresets(): SavedLookPosePreset[] {
  if (typeof window === 'undefined') return BUILT_IN_LOOK_PRESETS;
  try {
    const raw = window.localStorage.getItem(LOOK_PRESETS_KEY);
    const custom = raw ? (JSON.parse(raw) as SavedLookPosePreset[]) : [];
    return [...BUILT_IN_LOOK_PRESETS, ...custom];
  } catch {
    return BUILT_IN_LOOK_PRESETS;
  }
}

export function saveLookPosePreset(preset: SavedLookPosePreset): SavedLookPosePreset[] {
  const existing = loadLookPosePresets().filter(
    (p) => !BUILT_IN_LOOK_PRESETS.some((b) => b.id === p.id)
  );
  const nextCustom = [preset, ...existing.filter((p) => p.id !== preset.id)].slice(0, 12);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOOK_PRESETS_KEY, JSON.stringify(nextCustom));
    } catch {}
  }
  return [...BUILT_IN_LOOK_PRESETS, ...nextCustom];
}

export interface ProgressionBadge {
  id: string;
  title: string;
  unlocked: boolean;
  requirement: string;
}

export function getUnlockedProgressionBadges(params: {
  xp: number;
  streakDays: number;
  savedMocksCount: number;
  bestBand?: number;
}): ProgressionBadge[] {
  return [
    {
      id: 'badge-first-steps',
      title: 'Bronze Scholar',
      unlocked: params.xp >= 50 || params.streakDays >= 1,
      requirement: '50+ XP or 1-day streak',
    },
    {
      id: 'badge-ielts-mock',
      title: 'Mock Finisher',
      unlocked: params.savedMocksCount >= 1,
      requirement: 'Save 1st IELTS composite mock',
    },
    {
      id: 'badge-band-7',
      title: 'Band 7.0+ Gold',
      unlocked: (params.bestBand || 0) >= 7.0,
      requirement: 'Achieve Band 7.0+ composite',
    },
  ];
}
