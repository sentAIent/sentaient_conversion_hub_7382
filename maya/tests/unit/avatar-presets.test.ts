import { describe, it, expect } from 'vitest';
import { AVATAR_PRESET_OPTIONS, getAvatarPresetById } from '@/lib/avatar-presets';

describe('Avatar Presets Configuration', () => {
  it('should include all standard avatar presets', () => {
    const ids = AVATAR_PRESET_OPTIONS.map(p => p.id);
    expect(ids).toContain('/avatars/realistic-male.glb');
    expect(ids).toContain('/avatars/cyber-xbot.glb');
    expect(ids).toContain('/avatars/vrm1-sample.vrm');
    expect(ids).toContain('/avatars/robot-expressive.glb');
    expect(ids).toContain('/avatars/sculpt-bust.glb');
    expect(ids).toContain('procedural://neural-orb');
    expect(ids).toContain('/avatars/avatar-sample-c.vrm');
    expect(ids).toContain('/avatars/alicia-solid.vrm');
    expect(ids).toContain('/avatars/avatar-sample-b.vrm');
    expect(ids).toContain('procedural://quantum-chronos');
  });

  it('should configure Kael, Alicia, Kuro, and Chronos correctly', () => {
    const kael = AVATAR_PRESET_OPTIONS.find(p => p.id === '/avatars/avatar-sample-c.vrm');
    expect(kael).toBeDefined();
    expect(kael?.name).toContain('Kael');
    expect(kael?.gender).toBe('male');

    const alicia = AVATAR_PRESET_OPTIONS.find(p => p.id === '/avatars/alicia-solid.vrm');
    expect(alicia).toBeDefined();
    expect(alicia?.name).toContain('Alicia');
    expect(alicia?.gender).toBe('female');

    const kuro = AVATAR_PRESET_OPTIONS.find(p => p.id === '/avatars/avatar-sample-b.vrm');
    expect(kuro).toBeDefined();
    expect(kuro?.name).toContain('Kuro');

    const chronos = AVATAR_PRESET_OPTIONS.find(p => p.id === 'procedural://quantum-chronos');
    expect(chronos).toBeDefined();
    expect(chronos?.name).toContain('Chronos');
    expect(chronos?.styleCategory).toBe('hologram-orb');
  });

  it('should configure Marcus with blonde executive styling and male voice', () => {
    const marcus = AVATAR_PRESET_OPTIONS.find(p => p.id === '/avatars/realistic-male.glb');
    expect(marcus).toBeDefined();
    expect(marcus?.name).toContain('Marcus');
    expect(marcus?.gender).toBe('male');
    expect(marcus?.defaultVoice).toBe('Puck');
    expect(marcus?.description.toLowerCase()).toContain('blonde');
    expect(marcus?.vrmPath).toContain('blonde');
  });

  it('should configure Nexus-X with ceramic off-white and cyber style', () => {
    const nexus = AVATAR_PRESET_OPTIONS.find(p => p.id === '/avatars/cyber-xbot.glb');
    expect(nexus).toBeDefined();
    expect(nexus?.name).toContain('Nexus');
    expect(nexus?.styleCategory).toBe('cyber');
    expect(nexus?.description.toLowerCase()).toContain('off-white');
    expect(nexus?.defaultVoice).toBe('Zephyr');
  });

  it('should resolve preset by id even with query parameters', () => {
    const resolved = getAvatarPresetById('/avatars/realistic-male.glb?v=blonde2');
    expect(resolved).toBeDefined();
    expect(resolved?.name).toContain('Marcus');
  });

  it('should resolve default preset when url is undefined or empty', () => {
    const resolved = getAvatarPresetById(undefined);
    expect(resolved).toBeDefined();
    expect(resolved?.id).toBe(AVATAR_PRESET_OPTIONS[0].id);
  });

  it('should resolve preset with /maya/ basePath prefix', () => {
    const resolved = getAvatarPresetById('/maya/avatars/avatar-sample-a.vrm');
    expect(resolved).toBeDefined();
    expect(resolved?.name).toContain('Maya');
  });

  it('should resolve companion.vrm to Maya Anime preset', () => {
    const resolved = getAvatarPresetById('/avatars/companion.vrm');
    expect(resolved).toBeDefined();
    expect(resolved?.name).toContain('Maya');
  });

  it('should return undefined for unrecognized custom paths', () => {
    const resolved = getAvatarPresetById('/unknown/model.glb');
    expect(resolved).toBeUndefined();
  });
});
