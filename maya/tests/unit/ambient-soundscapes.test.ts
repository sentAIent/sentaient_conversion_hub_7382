import { describe, it, expect } from 'vitest';
import { ambientSoundscapes, AMBIENT_SOUNDSCAPES } from '@/lib/ambient-soundscapes';

describe('Spatial Ambient Soundscapes Generator', () => {
  it('exposes soothing curated ambient modes', () => {
    expect(AMBIENT_SOUNDSCAPES.length).toBeGreaterThanOrEqual(4);
    const rain = AMBIENT_SOUNDSCAPES.find((s) => s.id === 'rain');
    expect(rain).toBeDefined();
    expect(rain?.label).toContain('Rain');
  });

  it('manages soundscape state transitions cleanly without throwing in node/ssr environments', () => {
    expect(ambientSoundscapes.getCurrentMode()).toBe('off');
    ambientSoundscapes.setSoundscape('rain');
    expect(ambientSoundscapes.getCurrentMode()).toBe('rain');
    ambientSoundscapes.stop();
    expect(ambientSoundscapes.getCurrentMode()).toBe('off');
  });
});
