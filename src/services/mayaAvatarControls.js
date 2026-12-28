/**
 * Shared 3D Avatar Interactive Controls for the sentAIent Website Maya Widget
 * - 12 Emoji Facial Expressions across VRM, Rocketbox (AK_*), VALID (h_expressions.*), ARKit & Robot GLBs
 * - Right-Click Limb Dragging (2-bone CCD IK for arms & legs) with pose capture & reset
 */

import * as THREE from 'three';

export const AVATAR_BODY_POSES = [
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

export const MI_AMOR_ROMANTIC_GESTURES = [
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

export const MI_AMOR_GESTURES = [
  ...AVATAR_BODY_POSES.map((pose, idx) => ({
    ...pose,
    tier: idx < 10 ? 'free' : 'standard',
    goldPrice: idx < 10 ? 0 : 100,
    cashPrice: 0,
  })),
  ...MI_AMOR_ROMANTIC_GESTURES,
];

const BODY_POSE_MAP = new Map([
  ...AVATAR_BODY_POSES.map((p) => [p.id, p]),
  ...MI_AMOR_ROMANTIC_GESTURES.map((p) => [p.id, p]),
]);

export function normalizeBodyPoseId(poseId) {
  const key = String(poseId || '').trim().toLowerCase();
  return BODY_POSE_MAP.has(key) ? key : 'relaxed_natural';
}

export function getAvatarBodyPose(poseId) {
  return BODY_POSE_MAP.get(normalizeBodyPoseId(poseId)) || AVATAR_BODY_POSES[0];
}

export function serializeManualPoseSnapshot(manualLimbPosesMap, manualHeadPose) {
  const limbs = {};
  if (manualLimbPosesMap && typeof manualLimbPosesMap.forEach === 'function') {
    manualLimbPosesMap.forEach((pose, chainId) => {
      if (pose?.upper && pose?.lower) {
        limbs[chainId] = {
          upper: [pose.upper.x, pose.upper.y, pose.upper.z, pose.upper.w],
          lower: [pose.lower.x, pose.lower.y, pose.lower.z, pose.lower.w],
        };
      }
    });
  }
  const head = manualHeadPose
    ? {
        yawRad: Number(manualHeadPose.yawRad) || 0,
        pitchRad: Number(manualHeadPose.pitchRad) || 0,
        rollRad: Number(manualHeadPose.rollRad) || 0,
      }
    : null;
  if (Object.keys(limbs).length === 0 && !head) return null;
  return { limbs, head };
}

export function deserializeManualPoseSnapshot(snapshot) {
  const limbMap = new Map();
  if (snapshot?.limbs && typeof snapshot.limbs === 'object') {
    for (const [chainId, pose] of Object.entries(snapshot.limbs)) {
      if (
        Array.isArray(pose?.upper) &&
        pose.upper.length === 4 &&
        Array.isArray(pose?.lower) &&
        pose.lower.length === 4
      ) {
        limbMap.set(chainId, {
          upper: new THREE.Quaternion(pose.upper[0], pose.upper[1], pose.upper[2], pose.upper[3]).normalize(),
          lower: new THREE.Quaternion(pose.lower[0], pose.lower[1], pose.lower[2], pose.lower[3]).normalize(),
        });
      }
    }
  }
  const head = snapshot?.head && Number.isFinite(Number(snapshot.head.yawRad))
    ? {
        yawRad: Number(snapshot.head.yawRad) || 0,
        pitchRad: Number(snapshot.head.pitchRad) || 0,
        rollRad: Number(snapshot.head.rollRad) || 0,
      }
    : null;
  return { limbMap, head };
}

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

export const MI_AMOR_EXTRA_EXPRESSIONS = [
  // 8 additional standard expressions (12 core + 8 = 20 standard)
  { id: 'flirty', emoji: '😏', label: 'Flirty', tier: 'standard', goldPrice: 0, cashPrice: 0 },
  { id: 'blushing', emoji: '🥰', label: 'Blushing', tier: 'standard', goldPrice: 0, cashPrice: 0 },
  { id: 'dreamy', emoji: '😌', label: 'Dreamy', tier: 'standard', goldPrice: 80, cashPrice: 0 },
  { id: 'smirk', emoji: '😎', label: 'Smirk', tier: 'standard', goldPrice: 80, cashPrice: 0 },
  { id: 'curious', emoji: '🧐', label: 'Curious', tier: 'standard', goldPrice: 80, cashPrice: 0 },
  { id: 'relieved', emoji: '😮‍💨', label: 'Relieved', tier: 'standard', goldPrice: 80, cashPrice: 0 },
  { id: 'proud', emoji: '🥹', label: 'Proud', tier: 'standard', goldPrice: 100, cashPrice: 0 },
  { id: 'shy', emoji: '🙈', label: 'Shy', tier: 'standard', goldPrice: 100, cashPrice: 0 },
  // 10 premium expressions ($2.49 Cash each)
  { id: 'starstruck', emoji: '🤩', label: 'Starstruck', tier: 'premium', goldPrice: 0, cashPrice: 2.49 },
  { id: 'adore', emoji: '😍', label: 'Adore', tier: 'premium', goldPrice: 0, cashPrice: 2.49 },
  { id: 'smitten', emoji: '💘', label: 'Smitten', tier: 'premium', goldPrice: 0, cashPrice: 2.49 },
  { id: 'cheeks_puffed', emoji: '😚', label: 'Pouty Cute', tier: 'premium', goldPrice: 0, cashPrice: 2.49 },
  { id: 'giggle', emoji: '🤭', label: 'Giggle', tier: 'premium', goldPrice: 0, cashPrice: 2.49 },
  { id: 'serene', emoji: '🕊️', label: 'Serene', tier: 'premium', goldPrice: 0, cashPrice: 2.49 },
  { id: 'mischievous', emoji: '😈', label: 'Mischievous', tier: 'premium', goldPrice: 0, cashPrice: 2.49 },
  { id: 'butterflies', emoji: '🦋', label: 'Butterflies', tier: 'premium', goldPrice: 0, cashPrice: 2.49 },
  { id: 'melt', emoji: '🫠', label: 'Melt', tier: 'premium', goldPrice: 0, cashPrice: 2.49 },
  { id: 'soulful_gaze', emoji: '✨', label: 'Soulful Gaze', tier: 'premium', goldPrice: 0, cashPrice: 2.49 },
];

export const MI_AMOR_EXPRESSIONS = [
  ...AVATAR_FACIAL_EXPRESSIONS.map((e) => ({
    ...e,
    tier: 'standard',
    goldPrice: 0,
    cashPrice: 0,
  })),
  ...MI_AMOR_EXTRA_EXPRESSIONS,
];

const VALID_EXPRESSION_IDS = new Set([
  ...AVATAR_FACIAL_EXPRESSIONS.map((e) => e.id),
  ...MI_AMOR_EXTRA_EXPRESSIONS.map((e) => e.id),
]);

export function normalizeExpressionId(emotion) {
  const key = String(emotion || '').trim().toLowerCase();
  if (!key || key === 'talking') return 'neutral';
  return VALID_EXPRESSION_IDS.has(key) ? key : 'neutral';
}

export const LIP_SYNC_INTENSITY_SCALES = {
  subtle: 0.65,
  balanced: 1.0,
  expressive: 1.25,
};

export function normalizeLipSyncIntensity(intensity) {
  const key = String(intensity || '').trim().toLowerCase();
  return key === 'subtle' || key === 'expressive' ? key : 'balanced';
}

export function getLipSyncIntensityScale(intensity) {
  return LIP_SYNC_INTENSITY_SCALES[normalizeLipSyncIntensity(intensity)] ?? 1.0;
}

function setMorphTarget(dict, inf, key, target, alpha) {
  const idx = dict[key];
  if (idx === undefined) return;
  const next = alpha >= 1 ? target : THREE.MathUtils.lerp(inf[idx] || 0, target, alpha);
  inf[idx] = next < 0.006 ? 0 : next;
}

function setMorphPair(dict, inf, primaryKey, altKey, target, alpha) {
  const key = dict[primaryKey] !== undefined ? primaryKey : altKey && dict[altKey] !== undefined ? altKey : null;
  if (!key) return;
  const idx = dict[key];
  const next = alpha >= 1 ? target : THREE.MathUtils.lerp(inf[idx] || 0, target, alpha);
  inf[idx] = next < 0.006 ? 0 : next;
}

function setVisemeMorph(dict, inf, key, target, openAlpha, closeAlpha) {
  const idx = dict[key];
  if (idx === undefined) return;
  const curr = inf[idx] || 0;
  const a = openAlpha >= 1 ? 1 : target < curr ? closeAlpha : openAlpha;
  const next = a >= 1 ? target : THREE.MathUtils.lerp(curr, target, a);
  inf[idx] = next < 0.006 ? 0 : next;
}

function setVisemePair(dict, inf, primaryKey, altKey, target, openAlpha, closeAlpha) {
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

function buildValidTargets(expr, { isSpeaking, talkValue, smileStrength }) {
  const t = {};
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

export function applyFacialExpressionToGlbMesh(mesh, rawEmotion, options = {}) {
  const dict = mesh?.morphTargetDictionary;
  const inf = mesh?.morphTargetInfluences;
  if (!dict || !inf) return;

  const expr = normalizeExpressionId(rawEmotion);
  const lip = options.lipSync || null;
  const isSpeaking = Boolean(options.isSpeaking);
  const talkValue = lip ? lip.energy : (options.talkValue || 0);
  const blinkVal = options.blinkVal || 0;
  const smileStrength = options.smileStrength ?? 0.3;
  const t = options.time ?? 0;
  const dt = Number.isFinite(options.dt) && options.dt > 0 ? Math.min(options.dt, 0.05) : 0;
  const rawAlpha =
    options.lerpAlpha ?? (dt > 0 ? 1 - Math.exp(-22 * dt) : 0.42);
  const alpha = options.immediateBoost ? Math.max(rawAlpha, 0.62) : rawAlpha;
  const exprIntensity = Number.isFinite(options.expressionIntensity)
    ? Math.max(0.5, Math.min(1.35, options.expressionIntensity))
    : 1.0;
  const scaleTargets = (obj) => {
    if (exprIntensity === 1.0) return obj;
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      out[k] = typeof v === 'number' ? Math.min(1.0, v * exprIntensity) : v;
    }
    return out;
  };
  const visemeAlpha = alpha >= 1 ? 1 : lip ? Math.max(alpha, 0.5) : 0.4;
  const visemeCloseAlpha = alpha >= 1 ? 1 : 0.76;
  const lipScale = Number.isFinite(options.lipSyncScale)
    ? Math.max(0.4, Math.min(1.35, options.lipSyncScale))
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
  const sculptBase = mesh.userData?.__sculptBaseKeys || null;
  const withSculpt = (k, val) => {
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

  if (dict.jawOpen !== undefined || dict.viseme_aa !== undefined || dict.mouthSmile !== undefined) {
    const targets = scaleTargets(buildArkitCamelTargets(expr, {
      isSpeaking: lip ? false : isSpeaking,
      talkValue,
      smileStrength,
    }));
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

  if (dict.AK_25_JawOpen !== undefined || dict.AA_VI_10_aa !== undefined) {
    const rbTargets = scaleTargets(buildRocketboxTargets(expr, {
      isSpeaking: lip ? false : isSpeaking,
      talkValue,
      smileStrength,
    }));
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

  if (
    dict['h_expressions.MouthOpen_h'] !== undefined ||
    dict['h_expressions.AE_AA_h'] !== undefined ||
    dict.t_MouthOpen_h !== undefined ||
    dict['h_teeth.t_MouthOpen_h'] !== undefined ||
    dict.OutMiddle_tg_h !== undefined ||
    dict['h_teeth.OutMiddle_tg_h'] !== undefined
  ) {
    const vTargets = scaleTargets(buildValidTargets(expr, { isSpeaking, talkValue, smileStrength }));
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

export function applyFacialExpressionToVrm(vrm, rawEmotion, options = {}) {
  const em = vrm?.expressionManager;
  if (!em) return;

  const expr = normalizeExpressionId(rawEmotion);
  const talkValue = options.talkValue || 0;
  const blinkVal = options.blinkVal || 0;
  const smileStrength = options.smileStrength ?? 0.3;
  const t = options.time ?? 0;
  const dt = Number.isFinite(options.dt) && options.dt > 0 ? Math.min(options.dt, 0.05) : 0;
  const rawAlpha =
    options.lerpAlpha ?? (dt > 0 ? 1 - Math.exp(-22 * dt) : 0.42);
  const alpha = options.immediateBoost ? Math.max(rawAlpha, 0.62) : rawAlpha;
  const exprIntensity = Number.isFinite(options.expressionIntensity)
    ? Math.max(0.5, Math.min(1.35, options.expressionIntensity))
    : 1.0;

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

  if (exprIntensity !== 1.0) {
    targetHappy = Math.min(1, targetHappy * exprIntensity);
    targetSurprised = Math.min(1, targetSurprised * exprIntensity);
    targetRelaxed = Math.min(1, targetRelaxed * exprIntensity);
    targetSad = Math.min(1, targetSad * exprIntensity);
    targetAngry = Math.min(1, targetAngry * exprIntensity);
  }
  const vrmBrowBoost = Math.max(0, Math.min(0.45, options.vocalBrowBoost ?? 0));
  const vrmCheekWarmth = Math.max(0, Math.min(0.45, options.cheekWarmth ?? 0));
  if (expr !== 'angry' && expr !== 'disgusted' && expr !== 'sad') {
    targetHappy = Math.min(1, targetHappy + vrmCheekWarmth * 0.55);
    targetSurprised = Math.min(0.85, targetSurprised + vrmBrowBoost * 0.32);
  }
  const lip = options.lipSync || null;
  const isSpeakingVrm = Boolean(options.isSpeaking);
  if (isSpeakingVrm && lip && (expr === 'happy' || expr === 'neutral')) {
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
    ? Math.max(0.4, Math.min(1.35, options.lipSyncScale))
    : getLipSyncIntensityScale(options.lipSyncIntensity);
  if (lip) {
    const ppSuppress = !isSpeakingVrm || lip.PP > 0.24 || lip.sil > 0.42 ? 0 : 1;
    const vAlpha = alpha >= 1 ? 1 : Math.max(alpha, 0.46);
    const vCloseAlpha = alpha >= 1 ? 1 : 0.72;
    const setVrmViseme = (name, nextTarget) => {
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

export const LIMB_DISPLAY_LABELS = {
  leftArm: 'Left Arm',
  rightArm: 'Right Arm',
  leftLeg: 'Left Leg',
  rightLeg: 'Right Leg',
};

export const HEAD_DISPLAY_LABEL = 'Head';

const DEG = Math.PI / 180;

export const HEAD_ANATOMICAL_LIMITS = {
  maxYawRad: 65 * DEG,
  maxPitchUpRad: 42 * DEG,
  maxPitchDownRad: 38 * DEG,
  maxPitchDownAtMaxYawRad: 28 * DEG,
  maxRollRad: 22 * DEG,
  neckYawShare: 0.35,
  neckPitchShare: 0.35,
  neckRollShare: 0.4,
};

export const LIMB_ANATOMICAL_LIMITS = {
  leg: {
    maxFlexionRad: 95 * DEG,
    maxExtensionRad: 18 * DEG,
    maxAbductionRad: 38 * DEG,
    maxAdductionRad: 4 * DEG,
    maxInternalTwistRad: 2 * DEG,
    maxExternalTwistRad: 6 * DEG,
    minKneeFlexionRad: 0,
    maxKneeFlexionRad: 118 * DEG,
  },
  arm: {
    maxFlexionRad: 160 * DEG,
    maxExtensionRad: 45 * DEG,
    maxAbductionRad: 160 * DEG,
    maxAdductionRad: 22 * DEG,
    maxForwardAdductionRad: 42 * DEG,
    maxInternalTwistRad: 45 * DEG,
    maxExternalTwistRad: 50 * DEG,
    minElbowFlexionRad: 0,
    maxElbowFlexionRad: 145 * DEG,
  },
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

function computeCharacterWorldBasis(chains) {
  const worldUp = new THREE.Vector3(0, 1, 0);
  const worldLeft = new THREE.Vector3(1, 0, 0);

  const leftRef = chains?.leftLeg?.upper || chains?.leftArm?.upper;
  const rightRef = chains?.rightLeg?.upper || chains?.rightArm?.upper;
  if (leftRef && rightRef) {
    const pL = new THREE.Vector3();
    const pR = new THREE.Vector3();
    leftRef.getWorldPosition(pL);
    rightRef.getWorldPosition(pR);
    const diff = pL.sub(pR);
    diff.addScaledVector(worldUp, -diff.dot(worldUp));
    if (diff.lengthSq() > 1e-6) {
      worldLeft.copy(diff.normalize());
    }
  }

  const worldForward = new THREE.Vector3().crossVectors(worldLeft, worldUp);
  if (worldForward.lengthSq() < 1e-6) {
    worldForward.set(0, 0, 1);
  } else {
    worldForward.normalize();
  }

  return { worldLeft, worldUp, worldForward };
}

function buildLimbRestFrame(chain, basis) {
  if (!chain?.upper?.parent) return undefined;
  chain.upper.updateMatrixWorld(true);

  const parentWorldQ = new THREE.Quaternion();
  const upperWorldQ = new THREE.Quaternion();
  chain.upper.parent.getWorldQuaternion(parentWorldQ);
  chain.upper.getWorldQuaternion(upperWorldQ);

  const invParentQ = parentWorldQ.clone().invert();
  const invUpperQ = upperWorldQ.clone().invert();

  const wUpper = new THREE.Vector3();
  const wLower = new THREE.Vector3();
  const wEnd = new THREE.Vector3();
  chain.upper.getWorldPosition(wUpper);
  chain.lower.getWorldPosition(wLower);
  chain.end.getWorldPosition(wEnd);

  const upperDelta = wLower.clone().sub(wUpper);
  const lowerDelta = wEnd.clone().sub(wLower);
  const upperLength = Math.max(1e-4, upperDelta.length());
  const lowerLength = Math.max(1e-4, lowerDelta.length());

  const upperRestDirWorld = upperDelta.divideScalar(upperLength);
  const lowerRestDirWorld = lowerDelta.divideScalar(lowerLength);

  const isLeg = chain.id === 'leftLeg' || chain.id === 'rightLeg';
  const isLeft = chain.id === 'leftLeg' || chain.id === 'leftArm';

  const rawFlexDir = isLeg ? basis.worldForward.clone().negate() : basis.worldForward.clone();
  rawFlexDir.addScaledVector(upperRestDirWorld, -rawFlexDir.dot(upperRestDirWorld));
  if (rawFlexDir.lengthSq() < 1e-8) {
    rawFlexDir.crossVectors(basis.worldLeft, upperRestDirWorld);
  }
  rawFlexDir.normalize();

  const restHingeAxisWorld = new THREE.Vector3().crossVectors(upperRestDirWorld, rawFlexDir);
  if (restHingeAxisWorld.lengthSq() < 1e-8) {
    restHingeAxisWorld.copy(basis.worldLeft);
  } else {
    restHingeAxisWorld.normalize();
  }

  const restLowerFlexionRad = Math.atan2(
    lowerRestDirWorld.dot(rawFlexDir),
    lowerRestDirWorld.dot(upperRestDirWorld)
  );
  const restLowerSideBendRad = Math.asin(
    THREE.MathUtils.clamp(lowerRestDirWorld.dot(restHingeAxisWorld), -1, 1)
  );

  return {
    isLeg,
    isLeft,
    upperRestQuat: chain.upper.quaternion.clone(),
    lowerRestQuat: chain.lower.quaternion.clone(),
    parentLeft: basis.worldLeft.clone().applyQuaternion(invParentQ).normalize(),
    parentUp: basis.worldUp.clone().applyQuaternion(invParentQ).normalize(),
    parentForward: basis.worldForward.clone().applyQuaternion(invParentQ).normalize(),
    upperRestDirInParent: upperRestDirWorld.clone().applyQuaternion(invParentQ).normalize(),
    lowerRestDirInUpper: lowerRestDirWorld.clone().applyQuaternion(invUpperQ).normalize(),
    restLowerFlexionRad,
    restLowerSideBendRad,
    upperLength,
    lowerLength,
  };
}

function attachLimbRestFrames(result, root) {
  root?.updateMatrixWorld(true);
  const basis = computeCharacterWorldBasis(result);
  for (const id of Object.keys(result)) {
    const c = result[id];
    if (!c) continue;
    c.rest = buildLimbRestFrame(c, basis);
  }
}

function ensureLimbRestFrame(chain) {
  if (chain?.rest) return chain.rest;
  const basis = {
    worldLeft: new THREE.Vector3(1, 0, 0),
    worldUp: new THREE.Vector3(0, 1, 0),
    worldForward: new THREE.Vector3(0, 0, 1),
  };
  const rest = buildLimbRestFrame(chain, basis);
  if (chain && rest) chain.rest = rest;
  return rest;
}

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
    if (Object.keys(result).length > 0) {
      attachLimbRestFrames(result, root || vrm.scene);
      return result;
    }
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
  attachLimbRestFrames(result, root);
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

export function pickLimbFromNdc(chains, camera, ndcX, ndcY, maxNdcDist = 0.24, headRig = null) {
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

  if (headRig?.head) {
    headRig.head.updateMatrixWorld(true);
    headRig.anchor.updateMatrixWorld(true);
    const anchorQ = new THREE.Quaternion();
    headRig.anchor.getWorldQuaternion(anchorQ);
    const charUp = headRig.anchorUp.clone().applyQuaternion(anchorQ).normalize();
    const headBase = new THREE.Vector3();
    headRig.head.getWorldPosition(headBase);
    const headCrown = headBase.clone().addScaledVector(charUp, headRig.headRadius * 1.45);
    const pHeadBase = headBase.clone().project(camera);
    const pHeadCrown = headCrown.clone().project(camera);
    if (pHeadBase.z >= -1 && pHeadBase.z <= 1 && pHeadCrown.z >= -1 && pHeadCrown.z <= 1) {
      const seg = pointToSegmentDistance2D(ndcX, ndcY, pHeadBase.x, pHeadBase.y, pHeadCrown.x, pHeadCrown.y);
      const headNdcRadius = Math.max(0.05, Math.hypot(pHeadCrown.x - pHeadBase.x, pHeadCrown.y - pHeadBase.y) * 0.6);
      const effectiveDist = Math.max(0, seg.dist - headNdcRadius * 0.45) * 0.88;
      const headPickMax = Math.max(maxNdcDist, headNdcRadius * 1.35);
      if (seg.dist <= headPickMax && (!best || effectiveDist < best.distance)) {
        best = {
          chainId: 'head',
          part: 'head',
          anchorWorldPos: headBase.clone().lerp(headCrown, seg.t),
          distance: effectiveDist,
        };
      }
    }
  }
  return best;
}

function shortestArcQuaternion(fromUnit, toUnit, fallbackAxis) {
  const dot = THREE.MathUtils.clamp(fromUnit.dot(toUnit), -1, 1);
  if (dot > 0.999999) {
    return new THREE.Quaternion();
  }
  if (dot < -0.999999) {
    const ortho = fallbackAxis.clone().addScaledVector(fromUnit, -fallbackAxis.dot(fromUnit));
    if (ortho.lengthSq() < 1e-8) {
      const alt = Math.abs(fromUnit.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
      ortho.copy(alt).addScaledVector(fromUnit, -alt.dot(fromUnit));
    }
    ortho.normalize();
    return new THREE.Quaternion().setFromAxisAngle(ortho, Math.PI);
  }
  const axis = new THREE.Vector3().crossVectors(fromUnit, toUnit).normalize();
  const angle = Math.acos(dot);
  return new THREE.Quaternion().setFromAxisAngle(axis, angle);
}

function computeEllipticalConeMaxTheta(cFwd, cOut, isLeg) {
  const horizLen = Math.hypot(cFwd, cOut);
  const limits = isLeg ? LIMB_ANATOMICAL_LIMITS.leg : LIMB_ANATOMICAL_LIMITS.arm;
  if (horizLen < 1e-6) {
    return limits.maxFlexionRad;
  }
  const phi = Math.atan2(cOut, cFwd);
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);
  const ax = cosPhi >= 0 ? limits.maxFlexionRad : limits.maxExtensionRad;
  let ay;
  if (sinPhi >= 0) {
    ay = limits.maxAbductionRad;
  } else if (isLeg) {
    ay = limits.maxAdductionRad;
  } else {
    const fwdBlend = THREE.MathUtils.clamp(cosPhi / 0.65, 0, 1);
    ay = THREE.MathUtils.lerp(
      LIMB_ANATOMICAL_LIMITS.arm.maxAdductionRad,
      LIMB_ANATOMICAL_LIMITS.arm.maxForwardAdductionRad,
      fwdBlend
    );
  }
  const invSq = Math.hypot(cosPhi / Math.max(1e-4, ax), sinPhi / Math.max(1e-4, ay));
  return invSq > 1e-6 ? Math.min(Math.PI * 0.99, 1 / invSq) : 0;
}

function clampDirectionToEllipticalCone(dirUnit, charDown, charForward, charOutward, isLeg) {
  const cDown = dirUnit.dot(charDown);
  const cFwd = dirUnit.dot(charForward);
  const cOut = dirUnit.dot(charOutward);
  const theta = Math.acos(THREE.MathUtils.clamp(cDown, -1, 1));
  const horizLen = Math.hypot(cFwd, cOut);

  if (horizLen < 1e-6) {
    if (cDown >= 0) return charDown.clone();
    const maxF = isLeg ? LIMB_ANATOMICAL_LIMITS.leg.maxFlexionRad : LIMB_ANATOMICAL_LIMITS.arm.maxFlexionRad;
    return charDown
      .clone()
      .multiplyScalar(Math.cos(maxF))
      .addScaledVector(charForward, Math.sin(maxF))
      .normalize();
  }

  const phi = Math.atan2(cOut, cFwd);
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);
  const thetaMax = computeEllipticalConeMaxTheta(cFwd, cOut, isLeg);
  const clampedTheta = Math.min(theta, thetaMax);

  const tangent = charForward.clone().multiplyScalar(cosPhi).addScaledVector(charOutward, sinPhi).normalize();
  return charDown
    .clone()
    .multiplyScalar(Math.cos(clampedTheta))
    .addScaledVector(tangent, Math.sin(clampedTheta))
    .normalize();
}

function getLowerFlexRange(isLeg) {
  return isLeg
    ? { min: LIMB_ANATOMICAL_LIMITS.leg.minKneeFlexionRad, max: LIMB_ANATOMICAL_LIMITS.leg.maxKneeFlexionRad }
    : { min: LIMB_ANATOMICAL_LIMITS.arm.minElbowFlexionRad, max: LIMB_ANATOMICAL_LIMITS.arm.maxElbowFlexionRad };
}

function buildZeroTwistAnatomicalSwing(upperRestDirWorld, uDir, charForward, charUp, charLeft) {
  const qSwing = shortestArcQuaternion(upperRestDirWorld, uDir, charLeft);
  const landedFwd = charForward.clone().applyQuaternion(qSwing);
  landedFwd.addScaledVector(uDir, -landedFwd.dot(uDir));
  if (landedFwd.lengthSq() < 1e-8) {
    return qSwing;
  }
  landedFwd.normalize();

  const cFwd = uDir.dot(charForward);
  const baseRef =
    cFwd > 0
      ? charForward
          .clone()
          .multiplyScalar(Math.max(0.05, 1 - 0.7 * Math.max(0, cFwd - 0.3)))
          .addScaledVector(charUp, cFwd * 0.9)
      : charForward.clone();
  baseRef.addScaledVector(uDir, -baseRef.dot(uDir));
  if (baseRef.lengthSq() < 1e-8) {
    return qSwing;
  }
  baseRef.normalize();

  const qCounterRoll = shortestArcQuaternion(landedFwd, baseRef, uDir);
  return qCounterRoll.multiply(qSwing).normalize();
}

function applyUpperAndLowerAnatomicalPose(chain, rest, parentWorldQ, uDir, axialTwistRad, lowerFlexionRad) {
  const invParentQ = parentWorldQ.clone().invert();
  const upperRestDirWorld = rest.upperRestDirInParent.clone().applyQuaternion(parentWorldQ).normalize();
  const charForward = rest.parentForward.clone().applyQuaternion(parentWorldQ).normalize();
  const charUp = rest.parentUp.clone().applyQuaternion(parentWorldQ).normalize();
  const charLeft = rest.parentLeft.clone().applyQuaternion(parentWorldQ).normalize();

  const qSwing = buildZeroTwistAnatomicalSwing(upperRestDirWorld, uDir, charForward, charUp, charLeft);
  const qTwist =
    Math.abs(axialTwistRad) > 1e-6
      ? new THREE.Quaternion().setFromAxisAngle(uDir, axialTwistRad)
      : new THREE.Quaternion();
  const qUpperDeltaWorld = qTwist.clone().multiply(qSwing).normalize();

  const localUpperDelta = invParentQ.clone().multiply(qUpperDeltaWorld).multiply(parentWorldQ);
  chain.upper.quaternion.copy(localUpperDelta).multiply(rest.upperRestQuat).normalize();
  chain.upper.updateMatrixWorld(true);

  const rawFlexDir = (rest.isLeg ? charForward.clone().negate() : charForward.clone()).applyQuaternion(qUpperDeltaWorld);
  rawFlexDir.addScaledVector(uDir, -rawFlexDir.dot(uDir));
  if (rawFlexDir.lengthSq() < 1e-8) {
    rawFlexDir.crossVectors(charLeft, uDir);
  }
  const flexDir = rawFlexDir.normalize();
  const hingeAxisWorld = new THREE.Vector3().crossVectors(uDir, flexDir);
  if (hingeAxisWorld.lengthSq() < 1e-8) {
    hingeAxisWorld.copy(charLeft);
  } else {
    hingeAxisWorld.normalize();
  }

  const range = getLowerFlexRange(rest.isLeg);
  const clampedFlexion = THREE.MathUtils.clamp(lowerFlexionRad, range.min, range.max);
  const deltaBend = clampedFlexion - rest.restLowerFlexionRad;

  const qHingeWorld =
    Math.abs(deltaBend) > 1e-6
      ? new THREE.Quaternion().setFromAxisAngle(hingeAxisWorld, deltaBend)
      : new THREE.Quaternion();

  const upperWorldQ = new THREE.Quaternion();
  chain.upper.getWorldQuaternion(upperWorldQ);
  const invUpperQ = upperWorldQ.clone().invert();
  const localLowerDelta = invUpperQ.multiply(qHingeWorld).multiply(upperWorldQ);
  chain.lower.quaternion.copy(localLowerDelta).multiply(rest.lowerRestQuat).normalize();
  chain.upper.updateMatrixWorld(true);
}

function getCollisionRadiiForChain(chainId, scales) {
  const isLeg = chainId === 'leftLeg' || chainId === 'rightLeg';
  const shoulderHalf = scales.shoulderSpan * 0.5;
  const hipHalf = scales.hipSpan * 0.5;
  if (isLeg) {
    const upperR = THREE.MathUtils.clamp(hipHalf * 0.58, 0.032, scales.torsoHeight * 0.14);
    return { upperR, lowerR: upperR * 0.76, endR: upperR * 0.62 };
  }
  const upperR = THREE.MathUtils.clamp(shoulderHalf * 0.22, 0.02, scales.torsoHeight * 0.085);
  return { upperR, lowerR: upperR * 0.8, endR: upperR * 0.68 };
}

function computeDistalSegmentEnd(chain, wLower, wEnd, basis) {
  const L2 = Math.max(1e-4, wLower.distanceTo(wEnd));
  const isLeg = chain.id === 'leftLeg' || chain.id === 'rightLeg';
  if (isLeg) {
    return wEnd
      .clone()
      .addScaledVector(basis.worldForward, L2 * 0.22)
      .addScaledVector(basis.worldUp, -L2 * 0.08);
  }
  const lowerDir = wEnd.clone().sub(wLower).normalize();
  return wEnd.clone().addScaledVector(lowerDir, L2 * 0.34);
}

function closestPointOnSegment3D(p, a, b) {
  const ab = b.clone().sub(a);
  const lenSq = ab.lengthSq();
  if (lenSq < 1e-10) return a.clone();
  const t = THREE.MathUtils.clamp(p.clone().sub(a).dot(ab) / lenSq, 0, 1);
  return a.clone().addScaledVector(ab, t);
}

function closestPointsBetweenSegments3D(p1, q1, p2, q2) {
  const d1 = q1.clone().sub(p1);
  const d2 = q2.clone().sub(p2);
  const r = p1.clone().sub(p2);
  const a = d1.dot(d1);
  const e = d2.dot(d2);
  const f = d2.dot(r);

  let s = 0;
  let t = 0;
  if (a <= 1e-10 && e <= 1e-10) {
    return { c1: p1.clone(), c2: p2.clone(), distSq: p1.distanceToSquared(p2) };
  }
  if (a <= 1e-10) {
    t = THREE.MathUtils.clamp(f / e, 0, 1);
  } else {
    const c = d1.dot(r);
    if (e <= 1e-10) {
      s = THREE.MathUtils.clamp(-c / a, 0, 1);
    } else {
      const b = d1.dot(d2);
      const denom = a * e - b * b;
      s = denom !== 0 ? THREE.MathUtils.clamp((b * f - c * e) / denom, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = THREE.MathUtils.clamp(-c / a, 0, 1);
      } else if (t > 1) {
        t = 1;
        s = THREE.MathUtils.clamp((b - c) / a, 0, 1);
      }
    }
  }
  const c1 = p1.clone().addScaledVector(d1, s);
  const c2 = p2.clone().addScaledVector(d2, t);
  return { c1, c2, distSq: c1.distanceToSquared(c2) };
}

function getRootAncestor(obj) {
  if (!obj) return null;
  let cur = obj;
  while (cur.parent && !cur.userData?.__isPhysicsRootBoundary) {
    if (cur.parent.isScene) break;
    cur = cur.parent;
  }
  return cur;
}

function isDescendantOf(node, ancestor) {
  let cur = node?.parent;
  while (cur) {
    if (cur === ancestor) return true;
    cur = cur.parent;
  }
  return false;
}

function resolveCollisionContext(chain, explicitContext) {
  const root = explicitContext?.root ?? getRootAncestor(chain.upper);
  if (explicitContext?.chains) {
    return {
      root,
      chains: explicitContext.chains,
      headRig: explicitContext.headRig ?? null,
    };
  }
  if (!root) {
    return {
      root: null,
      chains: { [chain.id]: chain },
      headRig: explicitContext?.headRig ?? null,
    };
  }
  const cache = root.userData?.__avatarPhysicsCache;
  if (cache && cache.chains?.[chain.id]?.upper === chain.upper) {
    return {
      root,
      chains: cache.chains,
      headRig: explicitContext?.headRig ?? cache.headRig ?? null,
    };
  }
  const resolvedChains = resolveAvatarLimbChains(root, explicitContext?.vrm);
  resolvedChains[chain.id] = chain;
  const resolvedHead = explicitContext?.headRig ?? resolveAvatarHeadRig(root, explicitContext?.vrm, resolvedChains);
  if (root.userData) {
    root.userData.__avatarPhysicsCache = { chains: resolvedChains, headRig: resolvedHead };
  }
  return {
    root,
    chains: resolvedChains,
    headRig: resolvedHead,
  };
}

export function resolveAvatarHeadRig(root, vrm, chains) {
  let head = null;
  let neck = null;

  if (vrm?.humanoid) {
    head = vrm.humanoid.getNormalizedBoneNode('head') || null;
    neck = vrm.humanoid.getNormalizedBoneNode('neck') || null;
  }
  if (!head && root) {
    head = findNormalizedBone(root, ['Bip01 Head', 'Bip01_Head', 'mixamorig:Head', 'mixamorigHead', 'Head', 'Head_1']) || null;
  }
  if (!neck && root) {
    neck = findNormalizedBone(root, ['Bip01 Neck', 'Bip01_Neck', 'mixamorig:Neck', 'mixamorigNeck', 'Neck']) || null;
  }
  if (!head || !head.parent) return null;

  if (neck && (neck === head || !neck.parent || !isDescendantOf(head, neck))) {
    neck = null;
  }

  const anchor = neck?.parent || head.parent;
  anchor.updateMatrixWorld(true);
  head.updateMatrixWorld(true);

  const effectiveChains = chains && Object.keys(chains).length > 0 ? chains : root ? resolveAvatarLimbChains(root, vrm) : {};
  const basis = computeCharacterWorldBasis(effectiveChains);

  const anchorWorldQ = new THREE.Quaternion();
  const headWorldQ = new THREE.Quaternion();
  anchor.getWorldQuaternion(anchorWorldQ);
  head.getWorldQuaternion(headWorldQ);
  const invAnchorQ = anchorWorldQ.clone().invert();

  let headRadius = 0.11;
  const lShoulder = effectiveChains.leftArm?.upper;
  const rShoulder = effectiveChains.rightArm?.upper;
  if (lShoulder && rShoulder) {
    const pL = new THREE.Vector3();
    const pR = new THREE.Vector3();
    lShoulder.getWorldPosition(pL);
    rShoulder.getWorldPosition(pR);
    const span = pL.distanceTo(pR);
    if (span > 0.05) {
      headRadius = THREE.MathUtils.clamp(span * 0.28, 0.075, 0.35);
    }
  } else if (neck) {
    const pNeck = new THREE.Vector3();
    const pHead = new THREE.Vector3();
    neck.getWorldPosition(pNeck);
    head.getWorldPosition(pHead);
    const nh = pNeck.distanceTo(pHead);
    if (nh > 0.02) headRadius = THREE.MathUtils.clamp(nh * 1.15, 0.075, 0.35);
  }

  return {
    head,
    neck,
    anchor,
    headRestQuat: head.quaternion.clone().normalize(),
    neckRestQuat: neck ? neck.quaternion.clone().normalize() : null,
    headRestInAnchor: invAnchorQ.clone().multiply(headWorldQ).normalize(),
    anchorLeft: basis.worldLeft.clone().applyQuaternion(invAnchorQ).normalize(),
    anchorUp: basis.worldUp.clone().applyQuaternion(invAnchorQ).normalize(),
    anchorForward: basis.worldForward.clone().applyQuaternion(invAnchorQ).normalize(),
    headRadius,
    currentPose: { yawRad: 0, pitchRad: 0, rollRad: 0 },
  };
}

export function clampHeadPoseAngles(pose) {
  const yawRad = THREE.MathUtils.clamp(
    pose?.yawRad || 0,
    -HEAD_ANATOMICAL_LIMITS.maxYawRad,
    HEAD_ANATOMICAL_LIMITS.maxYawRad
  );
  const yawRatio = Math.min(1, Math.abs(yawRad) / HEAD_ANATOMICAL_LIMITS.maxYawRad);
  const maxDown = THREE.MathUtils.lerp(
    HEAD_ANATOMICAL_LIMITS.maxPitchDownRad,
    HEAD_ANATOMICAL_LIMITS.maxPitchDownAtMaxYawRad,
    yawRatio
  );
  const pitchRad = THREE.MathUtils.clamp(
    pose?.pitchRad || 0,
    -HEAD_ANATOMICAL_LIMITS.maxPitchUpRad,
    maxDown
  );
  const rollRad = THREE.MathUtils.clamp(
    pose?.rollRad || 0,
    -HEAD_ANATOMICAL_LIMITS.maxRollRad,
    HEAD_ANATOMICAL_LIMITS.maxRollRad
  );
  return { yawRad, pitchRad, rollRad };
}

export function applyAnatomicalHeadPose(headRig, pose) {
  if (!headRig || !headRig.head?.parent || !headRig.anchor) return null;
  const clamped = clampHeadPoseAngles(pose);

  headRig.anchor.updateMatrixWorld(true);
  const anchorWorldQ = new THREE.Quaternion();
  headRig.anchor.getWorldQuaternion(anchorWorldQ);
  const invAnchorQ = anchorWorldQ.clone().invert();

  const charLeft = headRig.anchorLeft.clone().applyQuaternion(anchorWorldQ).normalize();
  const charUp = headRig.anchorUp.clone().applyQuaternion(anchorWorldQ).normalize();
  const charForward = headRig.anchorForward.clone().applyQuaternion(anchorWorldQ).normalize();

  const buildWorldYxz = (y, p, r) => {
    const qY = new THREE.Quaternion().setFromAxisAngle(charUp, y);
    const qP = new THREE.Quaternion().setFromAxisAngle(charLeft, p);
    const qR = new THREE.Quaternion().setFromAxisAngle(charForward, r);
    return qY.multiply(qP).multiply(qR).normalize();
  };

  if (headRig.neck && headRig.neckRestQuat && headRig.neck.parent === headRig.anchor) {
    const qNeckWorld = buildWorldYxz(
      clamped.yawRad * HEAD_ANATOMICAL_LIMITS.neckYawShare,
      clamped.pitchRad * HEAD_ANATOMICAL_LIMITS.neckPitchShare,
      clamped.rollRad * HEAD_ANATOMICAL_LIMITS.neckRollShare
    );
    const neckLocalDelta = invAnchorQ.clone().multiply(qNeckWorld).multiply(anchorWorldQ);
    headRig.neck.quaternion.copy(neckLocalDelta).multiply(headRig.neckRestQuat).normalize();
    headRig.neck.updateMatrixWorld(true);
  } else if (headRig.neck && headRig.neckRestQuat) {
    headRig.neck.quaternion.copy(headRig.neckRestQuat);
    headRig.neck.updateMatrixWorld(true);
  }

  const qTotalWorld = buildWorldYxz(clamped.yawRad, clamped.pitchRad, clamped.rollRad);
  const expectedRestWorld = anchorWorldQ.clone().multiply(headRig.headRestInAnchor).normalize();
  const desiredHeadWorld = qTotalWorld.multiply(expectedRestWorld).normalize();

  headRig.head.parent.updateMatrixWorld(true);
  const headParentWorldQ = new THREE.Quaternion();
  headRig.head.parent.getWorldQuaternion(headParentWorldQ);
  headRig.head.quaternion.copy(headParentWorldQ.invert().multiply(desiredHeadWorld)).normalize();
  headRig.head.updateMatrixWorld(true);

  headRig.currentPose = { ...clamped };
  return clamped;
}

export function solveHeadDragPose(headRig, startYawRad, startPitchRad, deltaNdcX, deltaNdcY, sensitivity = 1.85) {
  if (!headRig) return null;
  if (!Number.isFinite(deltaNdcX) || !Number.isFinite(deltaNdcY)) return null;
  const yawRad = startYawRad + deltaNdcX * sensitivity;
  const pitchRad = startPitchRad - deltaNdcY * (sensitivity * 0.85);
  return applyAnatomicalHeadPose(headRig, {
    yawRad,
    pitchRad,
    rollRad: (headRig.currentPose?.rollRad ?? 0) * 0.5,
  });
}

export function restoreHeadRestPose(headRig) {
  if (!headRig) return;
  if (headRig.neck && headRig.neckRestQuat) {
    headRig.neck.quaternion.copy(headRig.neckRestQuat);
    headRig.neck.updateMatrixWorld(true);
  }
  headRig.head.quaternion.copy(headRig.headRestQuat);
  headRig.head.updateMatrixWorld(true);
  headRig.currentPose = { yawRad: 0, pitchRad: 0, rollRad: 0 };
}

export function measureHeadAnatomicalState(headRig) {
  if (!headRig || !headRig.head || !headRig.anchor) return null;
  headRig.anchor.updateMatrixWorld(true);
  headRig.head.updateMatrixWorld(true);

  const anchorWorldQ = new THREE.Quaternion();
  const headWorldQ = new THREE.Quaternion();
  headRig.anchor.getWorldQuaternion(anchorWorldQ);
  headRig.head.getWorldQuaternion(headWorldQ);

  const charLeft = headRig.anchorLeft.clone().applyQuaternion(anchorWorldQ).normalize();
  const charUp = headRig.anchorUp.clone().applyQuaternion(anchorWorldQ).normalize();
  const charForward = headRig.anchorForward.clone().applyQuaternion(anchorWorldQ).normalize();

  const expectedRestWorld = anchorWorldQ.clone().multiply(headRig.headRestInAnchor).normalize();
  const qDeltaWorld = headWorldQ.clone().multiply(expectedRestWorld.invert()).normalize();

  const basisMat = new THREE.Matrix4().makeBasis(charLeft, charUp, charForward);
  const qBasis = new THREE.Quaternion().setFromRotationMatrix(basisMat);
  const qInBasis = qBasis.clone().invert().multiply(qDeltaWorld).multiply(qBasis).normalize();

  const euler = new THREE.Euler().setFromQuaternion(qInBasis, 'YXZ');
  const yawDeg = THREE.MathUtils.radToDeg(euler.y);
  const pitchDeg = THREE.MathUtils.radToDeg(euler.x);
  const rollDeg = THREE.MathUtils.radToDeg(euler.z);

  const maxYawDeg = THREE.MathUtils.radToDeg(HEAD_ANATOMICAL_LIMITS.maxYawRad);
  const yawRatio = Math.min(1, Math.abs(euler.y) / HEAD_ANATOMICAL_LIMITS.maxYawRad);
  const maxDownDegAtYaw = THREE.MathUtils.radToDeg(
    THREE.MathUtils.lerp(
      HEAD_ANATOMICAL_LIMITS.maxPitchDownRad,
      HEAD_ANATOMICAL_LIMITS.maxPitchDownAtMaxYawRad,
      yawRatio
    )
  );
  const maxUpDeg = THREE.MathUtils.radToDeg(HEAD_ANATOMICAL_LIMITS.maxPitchUpRad);
  const maxRollDeg = THREE.MathUtils.radToDeg(HEAD_ANATOMICAL_LIMITS.maxRollRad);

  const withinAnatomicalLimits =
    Math.abs(yawDeg) <= maxYawDeg + 1.5 &&
    pitchDeg >= -(maxUpDeg + 1.5) &&
    pitchDeg <= maxDownDegAtYaw + 1.5 &&
    Math.abs(rollDeg) <= maxRollDeg + 1.5;

  return {
    yawDeg,
    pitchDeg,
    rollDeg,
    maxDownDegAtYaw,
    withinAnatomicalLimits,
  };
}

export function buildAvatarBodyColliders(root, chains, headRig, vrm) {
  root?.updateMatrixWorld(true);
  const basis = computeCharacterWorldBasis(chains);

  const pLShoulder = new THREE.Vector3();
  const pRShoulder = new THREE.Vector3();
  const pLHip = new THREE.Vector3();
  const pRHip = new THREE.Vector3();
  const pLFoot = new THREE.Vector3();
  const pRFoot = new THREE.Vector3();

  const hasShoulders = Boolean(chains?.leftArm?.upper && chains?.rightArm?.upper);
  const hasHips = Boolean(chains?.leftLeg?.upper && chains?.rightLeg?.upper);
  if (hasShoulders) {
    chains.leftArm.upper.getWorldPosition(pLShoulder);
    chains.rightArm.upper.getWorldPosition(pRShoulder);
  }
  if (hasHips) {
    chains.leftLeg.upper.getWorldPosition(pLHip);
    chains.rightLeg.upper.getWorldPosition(pRHip);
  }

  const hipMid = hasHips
    ? pLHip.clone().add(pRHip).multiplyScalar(0.5)
    : hasShoulders
    ? pLShoulder.clone().add(pRShoulder).multiplyScalar(0.5).addScaledVector(basis.worldUp, -0.5)
    : new THREE.Vector3(0, 0.9, 0);

  const shoulderMid = hasShoulders
    ? pLShoulder.clone().add(pRShoulder).multiplyScalar(0.5)
    : hipMid.clone().addScaledVector(basis.worldUp, 0.5);

  const torsoHeight = Math.max(0.28, shoulderMid.distanceTo(hipMid));
  const shoulderSpan = hasShoulders ? Math.max(0.14, pLShoulder.distanceTo(pRShoulder)) : torsoHeight * 0.56;
  const hipSpan = hasHips ? Math.max(0.11, pLHip.distanceTo(pRHip)) : torsoHeight * 0.34;
  const scales = { torsoHeight, shoulderSpan, hipSpan };

  const shoulderHalf = shoulderSpan * 0.5;
  const hipHalf = hipSpan * 0.5;
  const leftArmR = getCollisionRadiiForChain('leftArm', scales).upperR;
  const leftLegR = getCollisionRadiiForChain('leftLeg', scales).upperR;

  const spineRadius = THREE.MathUtils.clamp(
    Math.min(shoulderHalf - leftArmR - 0.015, torsoHeight * 0.24),
    torsoHeight * 0.09,
    torsoHeight * 0.24
  );
  const pelvisRadius = THREE.MathUtils.clamp(
    Math.min(hipHalf * 0.72, torsoHeight * 0.2),
    torsoHeight * 0.08,
    torsoHeight * 0.22
  );

  const chestLower = hipMid.clone().addScaledVector(basis.worldUp, torsoHeight * 0.22);
  const chestUpper = shoulderMid.clone().addScaledVector(basis.worldUp, -torsoHeight * 0.06);
  const chestFrontDepth = Math.min(spineRadius * 0.42, torsoHeight * 0.09);
  const chestBackDepth = Math.min(spineRadius * 0.32, torsoHeight * 0.07);

  const pelvisCenter = hipMid.clone().addScaledVector(basis.worldUp, torsoHeight * 0.07);
  const pelvisSideSpan = Math.max(0.02, hipHalf - pelvisRadius * 0.65);

  const torsoCapsules = [
    { id: 'torso_core', kind: 'torso', a: chestLower.clone(), b: chestUpper.clone(), radius: spineRadius },
    {
      id: 'torso_front',
      kind: 'torso',
      a: chestLower.clone().addScaledVector(basis.worldForward, chestFrontDepth),
      b: chestUpper.clone().addScaledVector(basis.worldForward, chestFrontDepth * 0.9),
      radius: spineRadius * 0.88,
    },
    {
      id: 'torso_back',
      kind: 'torso',
      a: chestLower.clone().addScaledVector(basis.worldForward, -chestBackDepth),
      b: chestUpper.clone().addScaledVector(basis.worldForward, -chestBackDepth * 0.9),
      radius: spineRadius * 0.85,
    },
    {
      id: 'pelvis',
      kind: 'pelvis',
      a: pelvisCenter.clone().addScaledVector(basis.worldLeft, -pelvisSideSpan),
      b: pelvisCenter.clone().addScaledVector(basis.worldLeft, pelvisSideSpan),
      radius: pelvisRadius,
    },
  ];

  const headCapsules = [];
  const headObj =
    headRig?.head ||
    (vrm?.humanoid?.getNormalizedBoneNode?.('head') ??
      findNormalizedBone(root, ['Bip01 Head', 'Bip01_Head', 'mixamorig:Head', 'mixamorigHead', 'Head', 'Head_1']));
  const headRadius = headRig?.headRadius ?? THREE.MathUtils.clamp(shoulderHalf * 0.56, torsoHeight * 0.14, torsoHeight * 0.24);

  if (headObj) {
    const headBase = new THREE.Vector3();
    headObj.getWorldPosition(headBase);
    let headUp = basis.worldUp.clone();
    if (headRig) {
      headRig.anchor.updateMatrixWorld(true);
      const headWorldQ = new THREE.Quaternion();
      const anchorWorldQ = new THREE.Quaternion();
      headObj.getWorldQuaternion(headWorldQ);
      headRig.anchor.getWorldQuaternion(anchorWorldQ);
      const expectedRestWorld = anchorWorldQ.clone().multiply(headRig.headRestInAnchor).normalize();
      const qDelta = headWorldQ.clone().multiply(expectedRestWorld.invert()).normalize();
      headUp = basis.worldUp.clone().applyQuaternion(qDelta).normalize();
    }
    const neckR = THREE.MathUtils.clamp(headRadius * 0.52, torsoHeight * 0.06, headRadius * 0.65);
    headCapsules.push({
      id: 'neck',
      kind: 'neck',
      a: shoulderMid.clone().addScaledVector(basis.worldUp, torsoHeight * 0.03),
      b: headBase.clone(),
      radius: neckR,
    });
    headCapsules.push({
      id: 'head',
      kind: 'head',
      a: headBase.clone().addScaledVector(headUp, headRadius * 0.35),
      b: headBase.clone().addScaledVector(headUp, headRadius * 1.05),
      radius: headRadius,
    });
  }

  let floorY = hipMid.y - torsoHeight * 1.95;
  if (root?.userData && typeof root.userData.__avatarPhysicsFloorLocalY === 'number') {
    const pFloorLocal = new THREE.Vector3(0, root.userData.__avatarPhysicsFloorLocalY, 0);
    pFloorLocal.applyMatrix4(root.matrixWorld);
    floorY = pFloorLocal.y;
  } else {
    let minAnkleY = Infinity;
    let footSoleMargin = leftLegR * 1.1;
    if (chains?.leftLeg?.end) {
      chains.leftLeg.end.getWorldPosition(pLFoot);
      minAnkleY = Math.min(minAnkleY, pLFoot.y);
      footSoleMargin = Math.max(footSoleMargin, (chains.leftLeg.rest?.lowerLength ?? torsoHeight * 0.8) * 0.14);
    }
    if (chains?.rightLeg?.end) {
      chains.rightLeg.end.getWorldPosition(pRFoot);
      minAnkleY = Math.min(minAnkleY, pRFoot.y);
      footSoleMargin = Math.max(footSoleMargin, (chains.rightLeg.rest?.lowerLength ?? torsoHeight * 0.8) * 0.14);
    }
    if (Number.isFinite(minAnkleY)) {
      floorY = minAnkleY - footSoleMargin;
    }
    if (root?.userData) {
      const invRoot = root.matrixWorld.clone().invert();
      const localFloor = new THREE.Vector3(0, floorY, 0).applyMatrix4(invRoot);
      root.userData.__avatarPhysicsFloorLocalY = localFloor.y;
    }
  }

  const limbCapsules = {};
  for (const id of Object.keys(chains || {})) {
    const c = chains[id];
    if (!c) continue;
    c.upper.updateMatrixWorld(true);
    const wUpper = new THREE.Vector3();
    const wLower = new THREE.Vector3();
    const wEnd = new THREE.Vector3();
    c.upper.getWorldPosition(wUpper);
    c.lower.getWorldPosition(wLower);
    c.end.getWorldPosition(wEnd);
    const wTip = computeDistalSegmentEnd(c, wLower, wEnd, basis);
    const r = getCollisionRadiiForChain(id, scales);
    const upperStart = wUpper.clone().lerp(wLower, 0.36);

    limbCapsules[id] = [
      { id: `${id}_upper`, kind: 'limb', chainId: id, a: upperStart, b: wLower.clone(), radius: r.upperR },
      { id: `${id}_lower`, kind: 'limb', chainId: id, a: wLower.clone(), b: wEnd.clone(), radius: r.lowerR },
      { id: `${id}_distal`, kind: 'limb', chainId: id, a: wEnd.clone(), b: wTip, radius: r.endR },
    ];
  }

  return {
    basis,
    torsoCapsules,
    headCapsules,
    limbCapsules,
    floorY,
    scales,
  };
}

function measureLimbAgainstColliders(chain, colliders) {
  chain.upper.updateMatrixWorld(true);
  const wUpper = new THREE.Vector3();
  const wLower = new THREE.Vector3();
  const wEnd = new THREE.Vector3();
  chain.upper.getWorldPosition(wUpper);
  chain.lower.getWorldPosition(wLower);
  chain.end.getWorldPosition(wEnd);
  const wTip = computeDistalSegmentEnd(chain, wLower, wEnd, colliders.basis);
  const radii = getCollisionRadiiForChain(chain.id, colliders.scales);

  const isLeg = chain.id === 'leftLeg' || chain.id === 'rightLeg';
  const isLeft = chain.id === 'leftArm' || chain.id === 'leftLeg';
  const charOutward = isLeft ? colliders.basis.worldLeft : colliders.basis.worldLeft.clone().negate();

  const segments = [
    { name: 'upper', a: wUpper.clone().lerp(wLower, 0.42), b: wLower.clone(), radius: radii.upperR },
    { name: 'lower', a: wLower.clone(), b: wEnd.clone(), radius: radii.lowerR },
    { name: 'distal', a: wEnd.clone(), b: wTip, radius: radii.endR },
  ];

  const targets = [...colliders.torsoCapsules, ...colliders.headCapsules];
  for (const otherId of Object.keys(colliders.limbCapsules)) {
    if (otherId === chain.id) continue;
    const caps = colliders.limbCapsules[otherId];
    if (caps) targets.push(...caps);
  }

  let maxPenetration = 0;
  let worstNormal = charOutward.clone().addScaledVector(colliders.basis.worldForward, 0.5).normalize();
  let worstSegment = 'lower';
  let worstColliderId = null;

  for (const seg of segments) {
    for (const cap of targets) {
      if (isLeg && seg.name === 'upper' && cap.id === 'pelvis') continue;
      if (!isLeg && seg.name === 'upper' && cap.id === 'neck') continue;
      const { c1, c2, distSq } = closestPointsBetweenSegments3D(seg.a, seg.b, cap.a, cap.b);
      const minSep = seg.radius + cap.radius;
      const dist = Math.sqrt(distSq);
      const pen = minSep - dist;
      if (pen > maxPenetration) {
        maxPenetration = pen;
        worstSegment = seg.name;
        worstColliderId = cap.id;
        if (dist > 1e-6) {
          worstNormal = c1.clone().sub(c2).divideScalar(dist);
        } else {
          worstNormal = charOutward.clone().addScaledVector(colliders.basis.worldForward, 0.6).normalize();
        }
      }
    }
  }

  let floorPenetration = 0;
  for (const seg of segments) {
    const minY = Math.min(seg.a.y, seg.b.y) - seg.radius * 0.5;
    const pen = colliders.floorY - minY;
    if (pen > floorPenetration) {
      floorPenetration = pen;
      if (pen > maxPenetration) {
        worstSegment = seg.name;
        worstColliderId = 'floor';
        worstNormal = colliders.basis.worldUp.clone();
      }
    }
  }

  const combinedPen = Math.max(maxPenetration, floorPenetration);
  return {
    maxPenetration,
    floorPenetration,
    worstNormal,
    worstSegment,
    worstColliderId,
    isCollisionFree: combinedPen <= 0.002,
  };
}

export function measureLimbCollisionClearance(chain, collisionContext) {
  if (!chain || !chain.upper?.parent) return null;
  const ctx = resolveCollisionContext(chain, collisionContext);
  const colliders = buildAvatarBodyColliders(ctx.root, ctx.chains, ctx.headRig, collisionContext?.vrm);
  return measureLimbAgainstColliders(chain, colliders);
}

function projectTargetOutsideColliders(targetWorld, chain, colliders) {
  const safe = targetWorld.clone();
  const isLeg = chain.id === 'leftLeg' || chain.id === 'rightLeg';
  const isLeft = chain.id === 'leftArm' || chain.id === 'leftLeg';
  const charOutward = isLeft ? colliders.basis.worldLeft : colliders.basis.worldLeft.clone().negate();
  const charForward = colliders.basis.worldForward;
  const charUp = colliders.basis.worldUp;
  const endR = getCollisionRadiiForChain(chain.id, colliders.scales).endR;

  const wEnd = new THREE.Vector3();
  chain.end.getWorldPosition(wEnd);
  const hipOrShoulder = new THREE.Vector3();
  chain.upper.getWorldPosition(hipOrShoulder);
  const endInFront = wEnd.clone().sub(hipOrShoulder).dot(charForward) >= -0.04;

  const activeCaps = [...colliders.torsoCapsules, ...colliders.headCapsules];
  for (const otherId of Object.keys(colliders.limbCapsules)) {
    if (otherId === chain.id) continue;
    const caps = colliders.limbCapsules[otherId];
    if (caps) activeCaps.push(...caps);
  }

  for (let pass = 0; pass < 4; pass++) {
    for (const cap of activeCaps) {
      const closest = closestPointOnSegment3D(safe, cap.a, cap.b);
      const minSep = cap.radius + endR + 0.008;
      const diff = safe.clone().sub(closest);
      const dist = diff.length();
      if (dist < minSep) {
        let normal =
          dist > 1e-6
            ? diff.divideScalar(dist)
            : charOutward.clone().addScaledVector(charForward, 0.7).normalize();
        if (
          !isLeg &&
          (cap.kind === 'torso' || cap.kind === 'pelvis') &&
          endInFront &&
          normal.dot(charForward) < -0.08
        ) {
          normal = normal
            .clone()
            .addScaledVector(charForward, 1.35 * Math.abs(normal.dot(charForward)) + 0.35)
            .addScaledVector(charOutward, 0.25)
            .normalize();
        }
        safe.copy(closest).addScaledVector(normal, minSep);
      }
    }
    const minWorldY = colliders.floorY + endR * 0.75;
    if (safe.y < minWorldY) {
      safe.addScaledVector(charUp, minWorldY - safe.y);
    }
  }
  return safe;
}

function getLimbCurrentPoseParams(chain) {
  const state = measureLimbAnatomicalState(chain);
  if (!state) return null;
  chain.upper.updateMatrixWorld(true);
  const wUpper = new THREE.Vector3();
  const wLower = new THREE.Vector3();
  chain.upper.getWorldPosition(wUpper);
  chain.lower.getWorldPosition(wLower);
  const uDelta = wLower.clone().sub(wUpper);
  if (uDelta.lengthSq() < 1e-8) return null;
  return {
    uDir: uDelta.normalize(),
    axialTwistRad: state.upperAxialTwistDeg * DEG,
    lowerFlexionRad: state.lowerFlexionDeg * DEG,
  };
}

function solveCollisionFreeCandidatePose(
  chain,
  rest,
  parentWorldQ,
  colliders,
  initialPose,
  safeBaseline,
  targetWorld
) {
  const charLeft = rest.parentLeft.clone().applyQuaternion(parentWorldQ).normalize();
  const charUp = rest.parentUp.clone().applyQuaternion(parentWorldQ).normalize();
  const charForward = rest.parentForward.clone().applyQuaternion(parentWorldQ).normalize();
  const charDown = charUp.clone().negate();
  const charOutward = rest.isLeft ? charLeft.clone() : charLeft.clone().negate();
  const flexRange = getLowerFlexRange(rest.isLeg);
  const limits = rest.isLeg ? LIMB_ANATOMICAL_LIMITS.leg : LIMB_ANATOMICAL_LIMITS.arm;
  const minTwist = rest.isLeft ? -limits.maxExternalTwistRad : -limits.maxInternalTwistRad;
  const maxTwist = rest.isLeft ? limits.maxInternalTwistRad : limits.maxExternalTwistRad;

  const evaluate = (uRaw, twistRaw, flexRaw) => {
    const uClamped = clampDirectionToEllipticalCone(uRaw, charDown, charForward, charOutward, rest.isLeg);
    const twistClamped = THREE.MathUtils.clamp(twistRaw, minTwist, maxTwist);
    const flexClamped = THREE.MathUtils.clamp(flexRaw, flexRange.min, flexRange.max);
    applyUpperAndLowerAnatomicalPose(chain, rest, parentWorldQ, uClamped, twistClamped, flexClamped);
    const report = measureLimbAgainstColliders(chain, colliders);
    const pen = Math.max(report.maxPenetration, report.floorPenetration);
    const endPos = new THREE.Vector3();
    chain.end.getWorldPosition(endPos);
    const targetDist = endPos.distanceTo(targetWorld);
    return {
      uDir: uClamped,
      axialTwistRad: twistClamped,
      lowerFlexionRad: flexClamped,
      report,
      pen,
      targetDist,
    };
  };

  let cur = evaluate(initialPose.uDir, initialPose.axialTwistRad, initialPose.lowerFlexionRad);
  if (cur.pen <= 0.0015) return cur;

  for (let iter = 0; iter < 16 && cur.pen > 0.0015; iter++) {
    const norm = cur.report.worstNormal;
    const pushPerp = norm.clone().addScaledVector(cur.uDir, -norm.dot(cur.uDir));
    if (pushPerp.lengthSq() < 1e-6) {
      pushPerp.copy(charOutward).addScaledVector(cur.uDir, -charOutward.dot(cur.uDir));
    }
    pushPerp.normalize();

    const stepAng = THREE.MathUtils.clamp((cur.pen / Math.max(0.15, rest.upperLength)) * 1.4, 0.06, 0.34);
    const outwardSwing = charOutward.clone().addScaledVector(cur.uDir, -charOutward.dot(cur.uDir)).normalize();
    const forwardSwing = charForward.clone().addScaledVector(cur.uDir, -charForward.dot(cur.uDir)).normalize();
    const upSwing = charUp.clone().addScaledVector(cur.uDir, -charUp.dot(cur.uDir));
    if (upSwing.lengthSq() > 1e-6) upSwing.normalize();

    const uCandidates = [
      cur.uDir,
      cur.uDir.clone().addScaledVector(pushPerp, stepAng).normalize(),
      cur.uDir.clone().addScaledVector(pushPerp, stepAng * 1.8).normalize(),
      cur.uDir.clone().addScaledVector(outwardSwing, stepAng * 1.1).normalize(),
    ];
    if (!rest.isLeg) {
      uCandidates.push(
        cur.uDir.clone().addScaledVector(forwardSwing, stepAng * 1.1).addScaledVector(outwardSwing, stepAng * 0.5).normalize()
      );
    }
    if (cur.report.floorPenetration > 0.0015 && upSwing.lengthSq() > 1e-6) {
      uCandidates.push(cur.uDir.clone().addScaledVector(upSwing, stepAng * 1.6).normalize());
    }

    const flexCandidates = [
      cur.lowerFlexionRad,
      cur.lowerFlexionRad - 0.18,
      cur.lowerFlexionRad + 0.18,
      cur.lowerFlexionRad * 0.6,
    ];
    const twistCandidates = rest.isLeg
      ? [cur.axialTwistRad]
      : [cur.axialTwistRad, cur.axialTwistRad + 0.22, cur.axialTwistRad - 0.22];

    let best = cur;
    let bestScore = cur.pen * 60 + cur.targetDist;

    for (const uc of uCandidates) {
      for (const fc of flexCandidates) {
        const res = evaluate(uc, cur.axialTwistRad, fc);
        const score = res.pen * 60 + res.targetDist;
        if (score + 1e-5 < bestScore) {
          bestScore = score;
          best = res;
        }
      }
    }
    for (const tc of twistCandidates) {
      if (tc === cur.axialTwistRad) continue;
      const res = evaluate(best.uDir, tc, best.lowerFlexionRad);
      const score = res.pen * 60 + res.targetDist;
      if (score + 1e-5 < bestScore) {
        bestScore = score;
        best = res;
      }
    }

    if (best === cur) break;
    cur = best;
  }

  if (cur.pen > 0.002) {
    let low = 0;
    let high = 1;
    let bestSafe = evaluate(safeBaseline.uDir, safeBaseline.axialTwistRad, safeBaseline.lowerFlexionRad);
    for (let step = 0; step < 10; step++) {
      const mid = (low + high) * 0.5;
      const uMid = safeBaseline.uDir.clone().lerp(cur.uDir, mid).normalize();
      const tMid = THREE.MathUtils.lerp(safeBaseline.axialTwistRad, cur.axialTwistRad, mid);
      const fMid = THREE.MathUtils.lerp(safeBaseline.lowerFlexionRad, cur.lowerFlexionRad, mid);
      const probe = evaluate(uMid, tMid, fMid);
      if (probe.pen <= 0.002) {
        bestSafe = probe;
        low = mid;
      } else {
        high = mid;
      }
    }
    return bestSafe;
  }

  return cur;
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

export function solveLimbDragTarget(chain, targetWorldPos, part = 'lower', _iterations = 4, collisionContext = undefined) {
  if (!chain || !chain.upper?.parent) return false;
  if (
    !Number.isFinite(targetWorldPos.x) ||
    !Number.isFinite(targetWorldPos.y) ||
    !Number.isFinite(targetWorldPos.z)
  ) {
    return false;
  }

  const rest = ensureLimbRestFrame(chain);
  if (!rest) return false;

  const prevUpperQ = chain.upper.quaternion.clone();
  const prevLowerQ = chain.lower.quaternion.clone();

  const ctx = resolveCollisionContext(chain, collisionContext);
  const colliders = buildAvatarBodyColliders(ctx.root, ctx.chains, ctx.headRig, collisionContext?.vrm);

  chain.upper.parent.updateMatrixWorld(true);
  chain.upper.updateMatrixWorld(true);

  const parentWorldQ = new THREE.Quaternion();
  chain.upper.parent.getWorldQuaternion(parentWorldQ);

  const charLeft = rest.parentLeft.clone().applyQuaternion(parentWorldQ).normalize();
  const charUp = rest.parentUp.clone().applyQuaternion(parentWorldQ).normalize();
  const charForward = rest.parentForward.clone().applyQuaternion(parentWorldQ).normalize();
  const charDown = charUp.clone().negate();
  const charOutward = rest.isLeft ? charLeft.clone() : charLeft.clone().negate();

  const flexRange = getLowerFlexRange(rest.isLeg);
  const restPoseParams = {
    uDir: rest.upperRestDirInParent.clone().applyQuaternion(parentWorldQ).normalize(),
    axialTwistRad: 0,
    lowerFlexionRad: THREE.MathUtils.clamp(rest.restLowerFlexionRad, flexRange.min, flexRange.max),
  };
  const prevCollision = measureLimbAgainstColliders(chain, colliders);
  const prevParams = getLimbCurrentPoseParams(chain);
  const safeBaseline = prevCollision.isCollisionFree && prevParams ? prevParams : restPoseParams;

  const safeTarget = projectTargetOutsideColliders(targetWorldPos, chain, colliders);

  const wUpper = new THREE.Vector3();
  const wLower = new THREE.Vector3();
  const wEnd = new THREE.Vector3();
  chain.upper.getWorldPosition(wUpper);
  chain.lower.getWorldPosition(wLower);
  chain.end.getWorldPosition(wEnd);

  const L1 = Math.max(1e-4, wUpper.distanceTo(wLower));
  const L2 = Math.max(1e-4, wLower.distanceTo(wEnd));

  const toTarget = safeTarget.clone().sub(wUpper);
  const rawDist = toTarget.length();
  if (rawDist < 1e-5) return false;
  const tDir = toTarget.clone().divideScalar(rawDist);

  if (part === 'upper') {
    const currentState = measureLimbAnatomicalState(chain);
    const preservedFlex = THREE.MathUtils.clamp(
      (currentState?.lowerFlexionDeg ?? 0) * DEG,
      flexRange.min,
      flexRange.max
    );
    const uDir = clampDirectionToEllipticalCone(tDir, charDown, charForward, charOutward, rest.isLeg);
    const solved = solveCollisionFreeCandidatePose(
      chain,
      rest,
      parentWorldQ,
      colliders,
      { uDir, axialTwistRad: 0, lowerFlexionRad: preservedFlex },
      safeBaseline,
      safeTarget
    );
    applyUpperAndLowerAnatomicalPose(chain, rest, parentWorldQ, solved.uDir, solved.axialTwistRad, solved.lowerFlexionRad);
    return (
      chain.upper.quaternion.angleTo(prevUpperQ) > 1e-5 ||
      chain.lower.quaternion.angleTo(prevLowerQ) > 1e-5
    );
  }

  const maxReach = (L1 + L2) * 0.996;
  const minReach = Math.max(Math.abs(L1 - L2) + 0.02 * (L1 + L2), (L1 + L2) * 0.25);
  const d = THREE.MathUtils.clamp(rawDist, minReach, maxReach);

  const cosAlpha = THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / Math.max(1e-6, 2 * L1 * d), -1, 1);
  const alpha = Math.acos(cosAlpha);

  const poleHint = rest.isLeg
    ? charForward
        .clone()
        .addScaledVector(charUp, 0.25 * Math.max(0, tDir.dot(charForward)))
        .addScaledVector(charOutward, 0.08)
    : charForward
        .clone()
        .multiplyScalar(-0.75)
        .addScaledVector(charOutward, 0.55)
        .addScaledVector(charDown, 0.35);

  const polePerp = poleHint.clone().addScaledVector(tDir, -poleHint.dot(tDir));
  if (polePerp.lengthSq() < 1e-6) {
    polePerp.copy(charOutward).addScaledVector(tDir, -charOutward.dot(tDir));
    if (polePerp.lengthSq() < 1e-6) {
      polePerp.copy(charUp).addScaledVector(tDir, -charUp.dot(tDir));
    }
  }
  polePerp.normalize();

  const uDirRaw = tDir
    .clone()
    .multiplyScalar(Math.cos(alpha))
    .addScaledVector(polePerp, Math.sin(alpha))
    .normalize();

  const uDir = clampDirectionToEllipticalCone(uDirRaw, charDown, charForward, charOutward, rest.isLeg);

  const upperRestDirWorld = rest.upperRestDirInParent.clone().applyQuaternion(parentWorldQ).normalize();
  const qSwing = buildZeroTwistAnatomicalSwing(upperRestDirWorld, uDir, charForward, charUp, charLeft);
  const rawFlex0 = (rest.isLeg ? charForward.clone().negate() : charForward.clone()).applyQuaternion(qSwing);
  rawFlex0.addScaledVector(uDir, -rawFlex0.dot(uDir));
  if (rawFlex0.lengthSq() < 1e-8) {
    rawFlex0.crossVectors(charLeft, uDir);
  }
  const flexDir0 = rawFlex0.normalize();

  const jointPos = wUpper.clone().addScaledVector(uDir, L1);
  const jointToTarget = safeTarget.clone().sub(jointPos);
  const targetPerp = jointToTarget.clone().addScaledVector(uDir, -jointToTarget.dot(uDir));

  let axialTwistRad = 0;
  const perpLen = targetPerp.length();
  const uOutward = uDir.dot(charOutward);
  const uForward = uDir.dot(charForward);
  if (perpLen > L2 * 0.12 && (!rest.isLeg || (uOutward > 0.05 && uForward > 0.05))) {
    const targetPerpUnit = targetPerp.clone().divideScalar(perpLen);
    const cosT = THREE.MathUtils.clamp(flexDir0.dot(targetPerpUnit), -1, 1);
    const sinT = uDir.dot(new THREE.Vector3().crossVectors(flexDir0, targetPerpUnit));
    const antiHyperWeight = THREE.MathUtils.smoothstep(cosT, rest.isLeg ? 0.25 : -0.15, rest.isLeg ? 0.65 : 0.25);
    if (antiHyperWeight > 1e-4) {
      const rawTwist = Math.atan2(sinT, cosT) * antiHyperWeight;
      const outwardSign = rest.isLeft ? -1 : 1;
      const limits = rest.isLeg ? LIMB_ANATOMICAL_LIMITS.leg : LIMB_ANATOMICAL_LIMITS.arm;
      if (rawTwist * outwardSign >= 0) {
        const clampedAbs = Math.min(Math.abs(rawTwist), limits.maxExternalTwistRad);
        axialTwistRad = Math.sign(rawTwist) * clampedAbs;
      } else if (!rest.isLeg) {
        const clampedAbs = Math.min(Math.abs(rawTwist), limits.maxInternalTwistRad);
        axialTwistRad = Math.sign(rawTwist) * clampedAbs;
      }
    }
  }

  const flexDir = flexDir0.clone().applyAxisAngle(uDir, axialTwistRad);
  flexDir.addScaledVector(uDir, -flexDir.dot(uDir)).normalize();

  const ikBend = Math.PI - Math.acos(THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - d * d) / Math.max(1e-6, 2 * L1 * L2), -1, 1));
  const sagForward = jointToTarget.dot(flexDir);
  const rawBend = Math.atan2(sagForward, jointToTarget.dot(uDir));
  let lowerFlexionRad = THREE.MathUtils.clamp(rawBend, flexRange.min, flexRange.max);

  if (rest.isLeg) {
    // Prevent lateral over-drag past the hip cone from snapping the knee into deep flexion when leg is extended
    const atFullReach = rawDist >= (L1 + L2) * 0.94;
    if (atFullReach && tDir.dot(charForward) > -0.2) {
      lowerFlexionRad = Math.min(lowerFlexionRad, ikBend);
    }
    // Keep foot from crossing through the opposite leg when thigh is adducted
    if (uOutward < -0.02) {
      lowerFlexionRad = Math.min(lowerFlexionRad, Math.max(ikBend, 25 * DEG));
    }
  }

  const solved = solveCollisionFreeCandidatePose(
    chain,
    rest,
    parentWorldQ,
    colliders,
    { uDir, axialTwistRad, lowerFlexionRad },
    safeBaseline,
    safeTarget
  );
  applyUpperAndLowerAnatomicalPose(chain, rest, parentWorldQ, solved.uDir, solved.axialTwistRad, solved.lowerFlexionRad);
  return (
    chain.upper.quaternion.angleTo(prevUpperQ) > 1e-5 ||
    chain.lower.quaternion.angleTo(prevLowerQ) > 1e-5
  );
}

export function applyAnatomicalLegPose(chain, pose, collisionContext = undefined) {
  if (!chain || !chain.upper?.parent) return false;
  const rest = ensureLimbRestFrame(chain);
  if (!rest || !rest.isLeg) return false;

  chain.upper.parent.updateMatrixWorld(true);
  const parentWorldQ = new THREE.Quaternion();
  chain.upper.parent.getWorldQuaternion(parentWorldQ);

  const charLeft = rest.parentLeft.clone().applyQuaternion(parentWorldQ).normalize();
  const charUp = rest.parentUp.clone().applyQuaternion(parentWorldQ).normalize();
  const charForward = rest.parentForward.clone().applyQuaternion(parentWorldQ).normalize();
  const charDown = charUp.clone().negate();
  const charOutward = rest.isLeft ? charLeft.clone() : charLeft.clone().negate();

  const flexRad = pose?.flexionRad ?? 0;
  const abdRad = pose?.abductionRad ?? 0;
  const kneeRad = THREE.MathUtils.clamp(
    pose?.kneeFlexionRad ?? 0,
    LIMB_ANATOMICAL_LIMITS.leg.minKneeFlexionRad,
    LIMB_ANATOMICAL_LIMITS.leg.maxKneeFlexionRad
  );

  const desiredDir = charDown
    .clone()
    .multiplyScalar(Math.cos(flexRad) * Math.cos(abdRad))
    .addScaledVector(charForward, Math.sin(flexRad) * Math.cos(abdRad))
    .addScaledVector(charOutward, Math.sin(abdRad))
    .normalize();

  const uDir = clampDirectionToEllipticalCone(desiredDir, charDown, charForward, charOutward, true);
  applyUpperAndLowerAnatomicalPose(chain, rest, parentWorldQ, uDir, 0, kneeRad);

  if (collisionContext) {
    const ctx = resolveCollisionContext(chain, collisionContext);
    const colliders = buildAvatarBodyColliders(ctx.root, ctx.chains, ctx.headRig, collisionContext.vrm);
    const check = measureLimbAgainstColliders(chain, colliders);
    if (!check.isCollisionFree) {
      const wEnd = new THREE.Vector3();
      chain.end.getWorldPosition(wEnd);
      const restPose = {
        uDir: rest.upperRestDirInParent.clone().applyQuaternion(parentWorldQ).normalize(),
        axialTwistRad: 0,
        lowerFlexionRad: THREE.MathUtils.clamp(rest.restLowerFlexionRad, 0, LIMB_ANATOMICAL_LIMITS.leg.maxKneeFlexionRad),
      };
      const solved = solveCollisionFreeCandidatePose(
        chain,
        rest,
        parentWorldQ,
        colliders,
        { uDir, axialTwistRad: 0, lowerFlexionRad: kneeRad },
        restPose,
        wEnd
      );
      applyUpperAndLowerAnatomicalPose(chain, rest, parentWorldQ, solved.uDir, solved.axialTwistRad, solved.lowerFlexionRad);
    }
  }
  return true;
}

export function applyAnatomicalArmPose(chain, pose, collisionContext = undefined) {
  if (!chain || !chain.upper?.parent) return false;
  const rest = ensureLimbRestFrame(chain);
  if (!rest || rest.isLeg) return false;

  chain.upper.parent.updateMatrixWorld(true);
  const parentWorldQ = new THREE.Quaternion();
  chain.upper.parent.getWorldQuaternion(parentWorldQ);

  const charLeft = rest.parentLeft.clone().applyQuaternion(parentWorldQ).normalize();
  const charUp = rest.parentUp.clone().applyQuaternion(parentWorldQ).normalize();
  const charForward = rest.parentForward.clone().applyQuaternion(parentWorldQ).normalize();
  const charDown = charUp.clone().negate();
  const charOutward = rest.isLeft ? charLeft.clone() : charLeft.clone().negate();

  const flexRad = pose?.flexionRad ?? 0;
  const abdRad = pose?.abductionRad ?? 0;
  const limits = LIMB_ANATOMICAL_LIMITS.arm;
  const minTwist = rest.isLeft ? -limits.maxExternalTwistRad : -limits.maxInternalTwistRad;
  const maxTwist = rest.isLeft ? limits.maxInternalTwistRad : limits.maxExternalTwistRad;
  const twistRad = THREE.MathUtils.clamp(pose?.axialTwistRad ?? 0, minTwist, maxTwist);
  const elbowRad = THREE.MathUtils.clamp(
    pose?.elbowFlexionRad ?? 0,
    limits.minElbowFlexionRad,
    limits.maxElbowFlexionRad
  );

  const desiredDir = charDown
    .clone()
    .multiplyScalar(Math.cos(flexRad) * Math.cos(abdRad))
    .addScaledVector(charForward, Math.sin(flexRad) * Math.cos(abdRad))
    .addScaledVector(charOutward, Math.sin(abdRad))
    .normalize();

  const uDir = clampDirectionToEllipticalCone(desiredDir, charDown, charForward, charOutward, false);
  applyUpperAndLowerAnatomicalPose(chain, rest, parentWorldQ, uDir, twistRad, elbowRad);

  const ctx = resolveCollisionContext(chain, collisionContext);
  const colliders = buildAvatarBodyColliders(ctx.root, ctx.chains, ctx.headRig, collisionContext?.vrm);
  const check = measureLimbAgainstColliders(chain, colliders);
  if (!check.isCollisionFree) {
    const wEnd = new THREE.Vector3();
    chain.end.getWorldPosition(wEnd);
    const restPose = {
      uDir: rest.upperRestDirInParent.clone().applyQuaternion(parentWorldQ).normalize(),
      axialTwistRad: 0,
      lowerFlexionRad: THREE.MathUtils.clamp(rest.restLowerFlexionRad, 0, limits.maxElbowFlexionRad),
    };
    const solved = solveCollisionFreeCandidatePose(
      chain,
      rest,
      parentWorldQ,
      colliders,
      { uDir, axialTwistRad: twistRad, lowerFlexionRad: elbowRad },
      restPose,
      wEnd
    );
    applyUpperAndLowerAnatomicalPose(chain, rest, parentWorldQ, solved.uDir, solved.axialTwistRad, solved.lowerFlexionRad);
  }
  return true;
}

function wrapSignedAngle(rad) {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function extractTwistDegAroundAxis(deltaQuat, axisUnit) {
  const proj = deltaQuat.x * axisUnit.x + deltaQuat.y * axisUnit.y + deltaQuat.z * axisUnit.z;
  const twistRad = wrapSignedAngle(2 * Math.atan2(proj, deltaQuat.w));
  return THREE.MathUtils.radToDeg(twistRad);
}

export function measureLimbAnatomicalState(chain) {
  if (!chain || !chain.upper?.parent) return null;
  const rest = ensureLimbRestFrame(chain);
  if (!rest) return null;

  chain.upper.parent.updateMatrixWorld(true);
  chain.upper.updateMatrixWorld(true);

  const parentWorldQ = new THREE.Quaternion();
  const upperWorldQ = new THREE.Quaternion();
  const lowerWorldQ = new THREE.Quaternion();
  chain.upper.parent.getWorldQuaternion(parentWorldQ);
  chain.upper.getWorldQuaternion(upperWorldQ);
  chain.lower.getWorldQuaternion(lowerWorldQ);

  const wUpper = new THREE.Vector3();
  const wLower = new THREE.Vector3();
  const wEnd = new THREE.Vector3();
  chain.upper.getWorldPosition(wUpper);
  chain.lower.getWorldPosition(wLower);
  chain.end.getWorldPosition(wEnd);

  const uDelta = wLower.clone().sub(wUpper);
  const lDelta = wEnd.clone().sub(wLower);
  if (uDelta.lengthSq() < 1e-8 || lDelta.lengthSq() < 1e-8) return null;
  const uDir = uDelta.normalize();
  const lDir = lDelta.normalize();

  const charLeft = rest.parentLeft.clone().applyQuaternion(parentWorldQ).normalize();
  const charUp = rest.parentUp.clone().applyQuaternion(parentWorldQ).normalize();
  const charForward = rest.parentForward.clone().applyQuaternion(parentWorldQ).normalize();
  const charDown = charUp.clone().negate();
  const charOutward = rest.isLeft ? charLeft.clone() : charLeft.clone().negate();

  const cDown = uDir.dot(charDown);
  const cFwd = uDir.dot(charForward);
  const cOut = uDir.dot(charOutward);

  const upperFlexionDeg = THREE.MathUtils.radToDeg(Math.atan2(cFwd, cDown));
  const upperAbductionDeg = THREE.MathUtils.radToDeg(Math.atan2(cOut, Math.hypot(cDown, cFwd)));
  const thetaRad = Math.acos(THREE.MathUtils.clamp(cDown, -1, 1));
  const thetaMaxRad = computeEllipticalConeMaxTheta(cFwd, cOut, rest.isLeg);
  const coneViolationDeg = THREE.MathUtils.radToDeg(Math.max(0, thetaRad - thetaMaxRad));

  const upperWorldRestQ = parentWorldQ.clone().multiply(rest.upperRestQuat);
  const qUpperDeltaWorld = upperWorldQ.clone().multiply(upperWorldRestQ.clone().invert()).normalize();

  const upperRestDirWorld = rest.upperRestDirInParent.clone().applyQuaternion(parentWorldQ).normalize();
  const qSwing = buildZeroTwistAnatomicalSwing(upperRestDirWorld, uDir, charForward, charUp, charLeft);
  const qTwistOnly = qUpperDeltaWorld.clone().multiply(qSwing.clone().invert()).normalize();
  const upperAxialTwistDeg = extractTwistDegAroundAxis(qTwistOnly, uDir);

  const rawFlexDir = (rest.isLeg ? charForward.clone().negate() : charForward.clone()).applyQuaternion(qUpperDeltaWorld);
  rawFlexDir.addScaledVector(uDir, -rawFlexDir.dot(uDir));
  if (rawFlexDir.lengthSq() < 1e-8) {
    rawFlexDir.crossVectors(charLeft, uDir);
  }
  const flexDir = rawFlexDir.normalize();
  const hingeAxisWorld = new THREE.Vector3().crossVectors(uDir, flexDir);
  if (hingeAxisWorld.lengthSq() < 1e-8) {
    hingeAxisWorld.copy(charLeft);
  } else {
    hingeAxisWorld.normalize();
  }

  const lowerFlexionDeg = THREE.MathUtils.radToDeg(Math.atan2(lDir.dot(flexDir), lDir.dot(uDir)));
  const lowerSideBendDeg = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(lDir.dot(hingeAxisWorld), -1, 1)));
  const lowerSideBendDeltaDeg = lowerSideBendDeg - THREE.MathUtils.radToDeg(rest.restLowerSideBendRad);

  const lowerWorldBaselineQ = upperWorldQ.clone().multiply(rest.lowerRestQuat);
  const qLowerDeltaWorld = lowerWorldQ.clone().multiply(lowerWorldBaselineQ.clone().invert()).normalize();
  const hingeProj =
    qLowerDeltaWorld.x * hingeAxisWorld.x +
    qLowerDeltaWorld.y * hingeAxisWorld.y +
    qLowerDeltaWorld.z * hingeAxisWorld.z;
  const qPureHinge = new THREE.Quaternion(
    hingeAxisWorld.x * hingeProj,
    hingeAxisWorld.y * hingeProj,
    hingeAxisWorld.z * hingeProj,
    qLowerDeltaWorld.w
  );
  if (qPureHinge.lengthSq() > 1e-8) {
    qPureHinge.normalize();
  } else {
    qPureHinge.identity();
  }
  const qNonHinge = qLowerDeltaWorld.clone().multiply(qPureHinge.clone().invert()).normalize();
  const lowerAxialTwistDeg = extractTwistDegAroundAxis(qNonHinge, lDir);

  const limits = rest.isLeg ? LIMB_ANATOMICAL_LIMITS.leg : LIMB_ANATOMICAL_LIMITS.arm;
  const maxTwistDeg = THREE.MathUtils.radToDeg(Math.max(limits.maxInternalTwistRad, limits.maxExternalTwistRad)) + 2.0;
  const maxFlexDeg = THREE.MathUtils.radToDeg(rest.isLeg ? LIMB_ANATOMICAL_LIMITS.leg.maxKneeFlexionRad : LIMB_ANATOMICAL_LIMITS.arm.maxElbowFlexionRad) + 2.0;

  const withinAnatomicalLimits =
    lowerFlexionDeg >= -1.5 &&
    lowerFlexionDeg <= maxFlexDeg &&
    Math.abs(lowerSideBendDeltaDeg) <= 2.5 &&
    Math.abs(lowerAxialTwistDeg) <= 2.5 &&
    Math.abs(upperAxialTwistDeg) <= maxTwistDeg &&
    coneViolationDeg <= 2.0;

  return {
    upperFlexionDeg,
    upperAbductionDeg,
    upperAxialTwistDeg,
    coneViolationDeg,
    lowerFlexionDeg,
    lowerSideBendDeg,
    lowerSideBendDeltaDeg,
    lowerAxialTwistDeg,
    withinAnatomicalLimits,
  };
}
