import { describe, it, expect, beforeEach } from 'vitest';
import { AVATAR_PRESET_OPTIONS, getAvatarPresetById } from '@/lib/avatar-presets';
import { isVoiceGenderMatch } from '@/lib/avatar-voices';
import {
  COUNCIL_AVATARS_STORAGE_KEY,
  COUNCIL_SEATS,
  loadCouncilAvatars,
  normalizeCouncilAvatars,
  parseCouncilSpeechSegments,
  randomizeCouncilAvatars,
  saveCouncilAvatars,
} from '@/lib/council-avatars';

describe('4-Voice Council Roster, 4-Window Normalization & Multi-Voice Parser', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as Record<string, unknown>).window = {
      navigator: { userAgent: 'Mozilla/5.0 (Vitest)' },
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, String(v));
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
    };
  });

  it('maintains 1:1 parity across Maya Studio council-avatars.ts and sentAIent FourVoiceCouncilStage.jsx', async () => {
    const webStage: any = await import('../../../src/components/ecosystem/FourVoiceCouncilStage.jsx');

    expect(webStage.COUNCIL_AVATARS_STORAGE_KEY).toBe(COUNCIL_AVATARS_STORAGE_KEY);
    expect(webStage.COUNCIL_SEATS).toHaveLength(4);
    expect(COUNCIL_SEATS).toHaveLength(4);

    for (let i = 0; i < 4; i += 1) {
      expect(webStage.COUNCIL_SEATS[i].id).toBe(COUNCIL_SEATS[i].id);
      expect(webStage.COUNCIL_SEATS[i].role).toBe(COUNCIL_SEATS[i].role);
      expect(webStage.COUNCIL_SEATS[i].defaultAvatarId).toBe(COUNCIL_SEATS[i].defaultAvatarId);
    }

    const sampleReply = `• 🚀 **The Visionary**: Scale to ten thousand teams in year one.
• 🛠️ **The Realist**: Ship the stable v1 API and onboarding checklist first.
• ⚖️ **The Contrarian (Devil's Advocate)**: Guard against latency spikes under load.
• 💎 **The User Advocate**: Make setup take under sixty seconds.`;

    const mayaSegs = parseCouncilSpeechSegments(sampleReply);
    const webSegs = webStage.parseCouncilSpeechSegments(sampleReply);
    expect(webSegs).toEqual(mayaSegs);

    const sampleRandom = webStage.randomizeCouncilAvatars();
    expect(sampleRandom).toHaveLength(4);
    expect(new Set(sampleRandom).size).toBe(4);
    for (const id of sampleRandom) {
      expect(AVATAR_PRESET_OPTIONS.some((av) => av.id === id)).toBe(true);
    }
  }, 40000);

  it('configures 4 default councilors with valid presets and 4 distinct gender-matched voices', () => {
    const defaultVoices = COUNCIL_SEATS.map((seat) => {
      const preset = getAvatarPresetById(seat.defaultAvatarId);
      expect(preset, `Missing preset for ${seat.role}`).toBeDefined();
      expect(
        isVoiceGenderMatch(preset!.defaultVoice, preset!.gender),
        `Gender mismatch on councilor ${seat.role}`
      ).toBe(true);
      return preset!.defaultVoice;
    });

    expect(defaultVoices).toEqual(['Algenib', 'Erinome', 'Charon', 'Laomedeia']);
    expect(new Set(defaultVoices).size).toBe(4);
  });

  it('normalizes invalid selections, persists 4 avatars to localStorage, and randomizes 4 distinct picks', () => {
    const normalized = normalizeCouncilAvatars([
      '/avatars/enterprise/business-female-01.glb',
      'invalid-avatar-id',
      '',
    ]);
    expect(normalized).toHaveLength(4);
    expect(normalized[0]).toBe('/avatars/enterprise/business-female-01.glb');
    expect(normalized[1]).toBe(COUNCIL_SEATS[1].defaultAvatarId);
    expect(normalized[2]).toBe(COUNCIL_SEATS[2].defaultAvatarId);
    expect(normalized[3]).toBe(COUNCIL_SEATS[3].defaultAvatarId);

    const customRoster = [
      '/avatars/enterprise/business-female-05.glb',
      '/avatars/enterprise/business-male-04.glb',
      '/avatars/vrm1-sample.vrm',
      'procedural://lumi-bot',
    ];
    saveCouncilAvatars(customRoster);
    expect(loadCouncilAvatars()).toEqual(customRoster);

    const randomized = randomizeCouncilAvatars();
    expect(randomized).toHaveLength(4);
    expect(new Set(randomized).size).toBe(4);
    for (const id of randomized) {
      expect(AVATAR_PRESET_OPTIONS.some((av) => av.id === id)).toBe(true);
    }
  });

  it('parses Maya and Website 4-Voice Council responses cleanly and returns [] for standard replies', () => {
    const mayaFormatted = `Here is our council breakdown:

• 🚀 **The Visionary**: Aim for category leadership with autonomous workflows.
• 🛠️ **The Realist**: Prioritize reliability and measurable SLA telemetry.
• ⚖️ **The Contrarian (Devil's Advocate)**: Audit cold-start latency before scaling traffic.
• 💎 **The User Advocate**: Keep onboarding joyful and one-click simple.`;

    const segs1 = parseCouncilSpeechSegments(mayaFormatted);
    expect(segs1).toHaveLength(4);
    expect(segs1.map((s) => s.seatIdx)).toEqual([0, 1, 2, 3]);
    expect(segs1[0].text).toBe('Aim for category leadership with autonomous workflows.');
    expect(segs1[2].role).toBe('Contrarian');
    expect(segs1[2].text).not.toContain('**');

    const websiteFormatted = `- **Visionary**: Expand internationally in Q2.
- **Realist**: Close key enterprise security audits first.
- **Contrarian**: Avoid over-hiring ahead of net retention proof.
- **User Advocate**: Publish clear interactive templates for new users.`;

    const segs2 = parseCouncilSpeechSegments(websiteFormatted);
    expect(segs2).toHaveLength(4);
    expect(segs2.map((s) => s.role)).toEqual(['Visionary', 'Realist', 'Contrarian', 'User Advocate']);

    const standardText = 'Sure! Here is a single concise answer with no council seats.';
    expect(parseCouncilSpeechSegments(standardText)).toEqual([]);
  });
});
