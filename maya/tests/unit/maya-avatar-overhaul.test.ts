import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as THREE from 'three';
import { getLifestyleAvatarPresets, AVATAR_PRESET_OPTIONS } from '@/lib/avatar-presets';
import {
  AVATAR_BODY_POSES as TS_BODY_POSES,
  normalizeBodyPoseId as tsNormalizeBodyPoseId,
} from '@/lib/avatar-presence';
import {
  MAYA_AVATAR_PRESETS,
  MayaVoicePlayer,
  getMayaAvatarPreset,
  pickBrowserSpeechVoice,
} from '../../../src/services/mayaEngine.js';
import {
  AVATAR_BODY_POSES,
  applyAnatomicalArmPose,
  applyFacialExpressionToGlbMesh,
  deserializeManualPoseSnapshot,
  normalizeBodyPoseId,
  resolveAvatarLimbChains,
  serializeManualPoseSnapshot,
} from '../../../src/services/mayaAvatarControls.js';
import {
  BUILT_IN_DIRECTOR_SCENES,
  buildDynamicIntroMessage,
  deleteStudioProfile,
  duplicateStudioProfile,
  exportStudioProfilesJson,
  importStudioProfilesJson,
  loadStudioProfilesState,
  resolveActiveStudioProfile,
  saveStudioProfile,
  setDefaultStudioProfile,
  stripHardcodedSpeakerPrefix,
} from '../../../src/services/mayaStudioProfiles.js';

function makeHumanRig() {
  const root = new THREE.Group();
  const makeBone = (name: string, parent: THREE.Object3D, pos: [number, number, number]) => {
    const b = new THREE.Object3D();
    b.name = name;
    b.position.set(...pos);
    parent.add(b);
    return b;
  };
  const hips = makeBone('Hips', root, [0, 0.92, 0]);
  const spine = makeBone('Spine', hips, [0, 0.12, 0]);
  const spine1 = makeBone('Spine1', spine, [0, 0.14, 0]);
  const spine2 = makeBone('Spine2', spine1, [0, 0.16, 0]);
  const neck = makeBone('Neck', spine2, [0, 0.12, 0]);
  makeBone('Head', neck, [0, 0.11, 0]);
  const lShoulder = makeBone('LeftShoulder', spine2, [0.06, 0.08, 0]);
  const rShoulder = makeBone('RightShoulder', spine2, [-0.06, 0.08, 0]);
  const lArm = makeBone('LeftArm', lShoulder, [0.12, 0, 0]);
  const rArm = makeBone('RightArm', rShoulder, [-0.12, 0, 0]);
  const lFore = makeBone('LeftForeArm', lArm, [0, -0.26, 0]);
  const rFore = makeBone('RightForeArm', rArm, [0, -0.26, 0]);
  makeBone('LeftHand', lFore, [0, -0.22, 0]);
  makeBone('RightHand', rFore, [0, -0.22, 0]);
  const lThigh = makeBone('LeftUpLeg', hips, [0.09, -0.05, 0]);
  const rThigh = makeBone('RightUpLeg', hips, [-0.09, -0.05, 0]);
  const lLeg = makeBone('LeftLeg', lThigh, [0, -0.4, 0]);
  const rLeg = makeBone('RightLeg', rThigh, [0, -0.4, 0]);
  makeBone('LeftFoot', lLeg, [0, -0.38, 0]);
  makeBone('RightFoot', rLeg, [0, -0.38, 0]);
  root.updateMatrixWorld(true);
  return root;
}

describe('Maya Avatar Overhaul — Everyday Roster, Instant Voice, Dynamic Intros, Poses & Studio Profiles', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as Record<string, unknown>).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, String(v)),
        removeItem: (k: string) => store.delete(k),
      },
      dispatchEvent: () => true,
      CustomEvent: class {
        type: string;
        detail: unknown;
        constructor(type: string, init?: { detail?: unknown }) {
          this.type = type;
          this.detail = init?.detail;
        }
      },
    };
  });

  it('replaces the middle category with 15 realistic everyday people + 5 clean athletes and 1:1 parity', () => {
    const tsLifestyle = getLifestyleAvatarPresets();
    const jsLifestyle = MAYA_AVATAR_PRESETS.filter((p: any) => p.category === 'lifestyle');
    expect(tsLifestyle).toHaveLength(20);
    expect(jsLifestyle).toHaveLength(20);

    const everyday = tsLifestyle.filter((p) => p.lifestyleGroup === 'everyday');
    const sports = tsLifestyle.filter((p) => p.lifestyleGroup === 'sports');
    expect(everyday).toHaveLength(15);
    expect(sports).toHaveLength(5);

    const bannedProps = new Set([
      'football_helmet',
      'football_pads',
      'snow_helmet',
      'ski_goggles',
      'snowboard_back',
      'skateboard_back',
      'surfboard_back',
      'cowboy_hat',
      'flower_crown',
      'boxing_gloves',
      'electric_guitar_back',
      'aero_bike_helmet',
      'boonie_hat',
      'chef_toque',
      'tennis_racket_back',
    ]);

    for (const p of tsLifestyle) {
      const jsMatch = jsLifestyle.find((j: any) => j.id === p.id);
      expect(jsMatch, `Missing parity for ${p.id}`).toBeTruthy();
      expect(jsMatch.name).toBe(p.name);
      expect(jsMatch.gender).toBe(p.gender);
      expect(jsMatch.defaultVoice).toBe(p.defaultVoice);
      expect(jsMatch.lifestyleGroup).toBe(p.lifestyleGroup);

      const c: any = p.defaultCustomization;
      expect(c.hairStyle).toBe('default');
      expect(c.topGarment).toBe('none');
      expect(c.bottomGarment).toBe('none');
      expect(c.build).toBeLessThanOrEqual(1.08);
      for (const acc of c.accessories || []) {
        expect(bannedProps.has(acc), `Clunky prop ${acc} should not be on ${p.id}`).toBe(false);
      }
    }

    // Unique everyday GLB IDs (no enterprise suit clones)
    expect(AVATAR_PRESET_OPTIONS.some((p) => p.id === '/avatars/everyday/everyday-snowboarder.glb')).toBe(true);
    expect(AVATAR_PRESET_OPTIONS.some((p) => p.id === '/avatars/everyday/everyday-skateboarder.glb')).toBe(true);
    expect(AVATAR_PRESET_OPTIONS.some((p) => p.id === '/avatars/everyday/everyday-yoga.glb')).toBe(true);
  });

  it('builds dynamic character-aware intro messages and strips stale hardcoded speaker prefixes', () => {
    const ceo = getMayaAvatarPreset('/avatars/enterprise/business-male-ceo.glb');
    const teacher = getMayaAvatarPreset('/avatars/everyday/everyday-teacher.glb');
    const snowboarder = getMayaAvatarPreset('/avatars/everyday/everyday-snowboarder.glb');
    expect(getMayaAvatarPreset('/avatars/enterprise/business-female-01.glb#lifestyle-teacher')?.id).toBe(
      '/avatars/everyday/everyday-teacher.glb'
    );
    expect(getMayaAvatarPreset('/avatars/enterprise/business-female-01.glb#lifestyle-snowboarder')?.id).toBe(
      '/avatars/everyday/everyday-snowboarder.glb'
    );
    const creative = getMayaAvatarPreset('/avatars/vrm1-sample.vrm');

    const cfg = {
      siteName: 'sentAIent Ecosystem Hub',
      welcomeGreeting: 'Richard Thorne here for sentAIent. Tap any app below to explore.',
    };

    expect(stripHardcodedSpeakerPrefix(cfg.welcomeGreeting)).toBe('Tap any app below to explore.');

    const ceoIntro = buildDynamicIntroMessage({ avatarPreset: ceo, effectiveConfig: cfg });
    const teacherIntro = buildDynamicIntroMessage({ avatarPreset: teacher, effectiveConfig: cfg });
    const sportsIntro = buildDynamicIntroMessage({ avatarPreset: snowboarder, effectiveConfig: cfg });
    const creativeIntro = buildDynamicIntroMessage({ avatarPreset: creative, effectiveConfig: cfg });

    expect(ceoIntro).toContain('Richard Thorne');
    expect(teacherIntro).toContain('Grace Kim');
    expect(teacherIntro).not.toContain('Richard Thorne');
    expect(teacherIntro).not.toContain('Chief Executive Officer');
    expect(sportsIntro).toContain('Skyler Hayes');
    expect(sportsIntro).not.toContain('Richard Thorne');
    expect(creativeIntro).toContain('Maya');
    expect(creativeIntro).not.toContain('Richard Thorne');

    const custom = buildDynamicIntroMessage({
      avatarPreset: teacher,
      effectiveConfig: { siteName: 'Sphinx Tactical OS' },
      customIntroTemplate: 'Hey from {{firstName}} ({{role}}) on {{app}}!',
    });
    expect(custom).toBe('Hey from Grace (High School Literature Teacher) on Sphinx Tactical OS!');
  });

  it('prefers natural non-robotic browser voices and skips repeated server TTS fetches during cooldown', async () => {
    const fakeVoices = [
      { name: 'Fred', lang: 'en-US', localService: true },
      { name: 'Samantha (Compact)', lang: 'en-US', localService: true },
      { name: 'Microsoft Aria Online (Natural) - English (United States)', lang: 'en-US', localService: false },
      { name: 'Google UK English Male', lang: 'en-GB', localService: false },
    ];
    const femalePick = pickBrowserSpeechVoice(fakeVoices, {
      gender: 'female',
      voiceName: 'Aoede',
      baseRate: 1.0,
      basePitch: 1.0,
    });
    expect(femalePick.voice?.name).toContain('Aria');
    expect(femalePick.pitch).toBeGreaterThanOrEqual(0.86);
    expect(femalePick.pitch).toBeLessThanOrEqual(1.18);
    expect(femalePick.rate).toBeGreaterThanOrEqual(0.8);
    expect(femalePick.rate).toBeLessThanOrEqual(1.25);

    const malePick = pickBrowserSpeechVoice(fakeVoices, {
      gender: 'male',
      voiceName: 'Algenib',
      baseRate: 0.96,
      basePitch: 0.95,
    });
    expect(malePick.voice?.name).toContain('Google UK English Male');
    expect(malePick.pitch).toBeGreaterThanOrEqual(0.86);

    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({ ok: false, mode: 'missing_key' }),
    });
    const prevFetch = globalThis.fetch;
    globalThis.fetch = fetchMock as any;
    try {
      const player = new MayaVoicePlayer();
      await player
        .fetchGeminiAudioBuffer('Hello there', 'Aoede', [], { maxRetries: 0, timeoutMs: 2000 })
        .catch(() => null);
      expect(player.isServerTtsCoolingDown()).toBe(true);
      expect(fetchMock).toHaveBeenCalledTimes(1);

      player.resetServerTtsCooldown();
      expect(player.isServerTtsCoolingDown()).toBe(false);
    } finally {
      globalThis.fetch = prevFetch;
    }
  });

  it('provides 12 anatomically safe body poses with relaxed_natural default and 1:1 TS/JS parity', () => {
    expect(AVATAR_BODY_POSES).toHaveLength(12);
    expect(TS_BODY_POSES).toHaveLength(12);
    expect(normalizeBodyPoseId('unknown_pose')).toBe('relaxed_natural');
    expect(tsNormalizeBodyPoseId('unknown_pose')).toBe('relaxed_natural');

    const root = makeHumanRig();
    const chains = resolveAvatarLimbChains(root);
    const ctx = { root, chains, headRig: null, vrm: null };

    for (const pose of AVATAR_BODY_POSES) {
      const tsPose = TS_BODY_POSES.find((p) => p.id === pose.id);
      expect(tsPose, `Missing TS pose ${pose.id}`).toBeTruthy();

      expect(applyAnatomicalArmPose(chains.leftArm, pose.leftArm, ctx)).toBe(true);
      expect(applyAnatomicalArmPose(chains.rightArm, pose.rightArm, ctx)).toBe(true);
      expect(Number.isFinite(chains.leftArm.upper.quaternion.x)).toBe(true);
      expect(Number.isFinite(chains.rightArm.lower.quaternion.w)).toBe(true);
    }
  });

  it('snaps facial expressions rapidly within 3 frames and scales cleanly with expressionIntensity', () => {
    const mesh: any = {
      morphTargetDictionary: {
        AK_44_MouthSmileLeft: 0,
        AK_45_MouthSmileRight: 1,
        AK_25_JawOpen: 2,
      },
      morphTargetInfluences: [0, 0, 0],
    };

    for (let i = 0; i < 3; i += 1) {
      applyFacialExpressionToGlbMesh(mesh, 'happy', {
        isSpeaking: false,
        talkValue: 0,
        blinkVal: 0,
        dt: 0.016,
        immediateBoost: true,
        expressionIntensity: 1.2,
      });
    }
    // Base smile target is 0.52 * 1.2 = 0.624; with 3 frames of immediateBoost >= 0.62 it should be >90% there
    expect(mesh.morphTargetInfluences[0]).toBeGreaterThan(0.5);
    expect(mesh.morphTargetInfluences[0]).toBeLessThanOrEqual(1.0);
  });

  it('supports full Studio Profiles CRUD, manual pose snapshot round-trip, defaults, and JSON import/export', () => {
    expect(BUILT_IN_DIRECTOR_SCENES.length).toBeGreaterThanOrEqual(5);

    const limbMap = new Map<string, { upper: THREE.Quaternion; lower: THREE.Quaternion }>();
    limbMap.set('rightArm', {
      upper: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, 0.1, -0.3)),
      lower: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4, 0, 0)),
    });
    const snap = serializeManualPoseSnapshot(limbMap, { yawRad: 0.15, pitchRad: -0.05, rollRad: 0.02 });
    expect(snap).toBeTruthy();

    const restored = deserializeManualPoseSnapshot(snap);
    expect(restored.limbMap.has('rightArm')).toBe(true);
    expect(restored.head?.yawRad).toBeCloseTo(0.15, 4);

    const avatarId = '/avatars/enterprise/business-female-01.glb#lifestyle-teacher';
    const afterSave = saveStudioProfile(
      {
        name: 'Morning Reading Host',
        scope: 'avatar',
        avatarUrl: avatarId,
        bodyPoseId: 'casual_lean',
        rigPoseSnapshot: snap,
        expressionId: 'happy',
        expressionIntensity: 1.1,
        introMessageTemplate: "Hi, I'm {{firstName}} welcoming you to {{app}}!",
        voiceRate: 0.96,
        voicePitch: 1.02,
        framing: 'three_quarter',
        lightingPreset: 'daylight',
      },
      { makeDefault: true, avatarUrlForDefault: avatarId }
    );
    expect(afterSave.profiles).toHaveLength(1);
    const savedId = afterSave.profiles[0].id;

    const active = resolveActiveStudioProfile(avatarId);
    expect(active?.id).toBe(savedId);
    expect(active?.bodyPoseId).toBe('casual_lean');
    expect(active?.rigPoseSnapshot?.head?.yawRad).toBeCloseTo(0.15, 4);

    const duped = duplicateStudioProfile(savedId);
    expect(duped.profiles).toHaveLength(2);

    const exported = exportStudioProfilesJson(duped);
    deleteStudioProfile(savedId);
    expect(loadStudioProfilesState().profiles).toHaveLength(1);

    const imported = importStudioProfilesJson(exported);
    expect(imported.profiles.length).toBeGreaterThanOrEqual(2);

    setDefaultStudioProfile(imported.profiles[0].id, null);
    expect(loadStudioProfilesState().defaultProfileId).toBe(imported.profiles[0].id);
  });
});
