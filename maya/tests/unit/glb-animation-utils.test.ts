import { describe, expect, it } from 'vitest';
import { getAnimatedQuaternionBoneNames } from '@/lib/glb-animation-utils';

describe('getAnimatedQuaternionBoneNames', () => {
  it('returns an empty set for null or empty clips (e.g. Elena with no idle clip)', () => {
    expect(getAnimatedQuaternionBoneNames(null).size).toBe(0);
    expect(getAnimatedQuaternionBoneNames(undefined).size).toBe(0);
    expect(getAnimatedQuaternionBoneNames({ tracks: [] }).size).toBe(0);
  });

  it('excludes morph, position, and scale tracks while detecting eye-only clips (e.g. Marcus idle_eyes)', () => {
    const marcusIdleEyesClip = {
      tracks: [
        { name: 'EyeLeft.quaternion' },
        { name: 'EyeRight.quaternion' },
        { name: 'Wolf3D_Head.morphTargetInfluences' },
        { name: 'Head.position' },
        { name: 'Head.scale' },
      ],
    };

    const animated = getAnimatedQuaternionBoneNames(marcusIdleEyesClip);
    expect(animated.has('EyeLeft')).toBe(true);
    expect(animated.has('EyeRight')).toBe(true);
    expect(animated.has('Head')).toBe(false);
    expect(animated.has('Wolf3D_Head')).toBe(false);
  });

  it('extracts both full path and short node names for quaternion and rotation tracks', () => {
    const clip = {
      tracks: [
        { name: 'mixamorig:Head.quaternion' },
        { name: '/Armature/mixamorig:RightArm.rotation' },
      ],
    };

    const animated = getAnimatedQuaternionBoneNames(clip);
    expect(animated.has('mixamorig:Head')).toBe(true);
    expect(animated.has('/Armature/mixamorig:RightArm')).toBe(true);
    expect(animated.has('mixamorig:RightArm')).toBe(true);
  });
});
