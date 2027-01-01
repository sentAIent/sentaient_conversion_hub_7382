import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  PERSONALITY_BLUEPRINT_PRESETS,
  QUICK_PERSONALITY_TWEAK_CHIPS,
  VERIFIED_NL_AVATAR_POOL,
  architectPersonalityWithAI,
  generateWorldCastFromNaturalLanguage,
  synthesizePersonFromNaturalLanguage,
} from '../../../src/services/mayaPersonalityArchitect.js';
import {
  PERSONALITY_BLUEPRINT_PRESETS as TS_BLUEPRINTS,
  QUICK_PERSONALITY_TWEAK_CHIPS as TS_CHIPS,
  VERIFIED_NL_AVATAR_POOL as TS_AVATAR_POOL,
  synthesizePersonFromNaturalLanguage as tsSynthesize,
} from '../../src/lib/maya-personality-architect';
import {
  compileWorldPersonSystemPrompt,
  compileWorldPersonVoicePrompt,
  createStarterWorldsState,
  restorePersonRevision,
  updatePersonInWorld,
} from '../../../src/services/mayaWorlds.js';
import architectHandler from '../../../netlify/functions/maya-worlds-architect.js';
import backendSec from '../../../netlify/functions/_security.js';

describe('Natural Language Personality & World Architect', () => {
  beforeEach(() => {
    backendSec.resetRateLimiterForTests();
  });

  it('maintains 1:1 JS/TS parity and verifies every auto-selectable avatar exists on disk under public/', () => {
    expect(PERSONALITY_BLUEPRINT_PRESETS).toHaveLength(12);
    expect(TS_BLUEPRINTS.map((b) => b.id)).toEqual(PERSONALITY_BLUEPRINT_PRESETS.map((b) => b.id));
    expect(QUICK_PERSONALITY_TWEAK_CHIPS).toHaveLength(10);
    expect(TS_CHIPS.map((c) => c.id)).toEqual(QUICK_PERSONALITY_TWEAK_CHIPS.map((c) => c.id));
    expect(TS_AVATAR_POOL.map((a) => a.id)).toEqual(VERIFIED_NL_AVATAR_POOL.map((a) => a.id));

    for (const av of VERIFIED_NL_AVATAR_POOL) {
      const rel = av.id.replace(/^\//, '');
      expect(
        fs.existsSync(path.resolve(process.cwd(), '../public', rel)),
        `Missing avatar asset public/${rel}`
      ).toBe(true);
    }

    const serialized = JSON.stringify({
      PERSONALITY_BLUEPRINT_PRESETS,
      QUICK_PERSONALITY_TWEAK_CHIPS,
    }).toLowerCase();
    for (const banned of ['solana', 'phantom', 'nft', 'web3', 'muse', 'cloveh2o']) {
      expect(serialized).not.toContain(banned);
    }
  });

  it('synthesizes complete avatar profiles from plain English in create mode', () => {
    const ugc = synthesizePersonFromNaturalLanguage(
      'Energetic skincare UGC creator named Chloe at GlowLab talking like a best friend with quick hooks and never salesy'
    );
    expect(ugc.person.name).toBe('Chloe');
    expect(ugc.person.companyName).toBe('GlowLab');
    expect(ugc.person.roleArchetype).toBe('ugc_creator');
    expect(ugc.person.humanActionPresetId).toBe('ugc_handheld_energy');
    expect(ugc.person.avoidances.some((a: string) => /salesy/i.test(a))).toBe(true);
    expect(ugc.person.psychology.warmth).toBeGreaterThanOrEqual(85);
    expect(ugc.diffSummary.length).toBeGreaterThanOrEqual(2);
    expect(ugc.samplePreview).toContain('Chloe');

    const cfo = tsSynthesize(
      'Direct veteran CFO at Acme Finance specializing in SaaS pricing, zero corporate jargon'
    );
    expect(cfo.person.companyName).toBe('Acme Finance');
    expect(cfo.person.expertiseLevel).toBe('master');
    expect((cfo.person.avoidances || []).some((a) => /jargon|buzzword/i.test(a))).toBe(true);

    const prof = synthesizePersonFromNaturalLanguage(
      'Calm Socratic professor who challenges assumptions with analogies'
    );
    expect(prof.person.psychology.conflictStyle).toBe('socratic_challenge');
    expect(prof.person.psychology.pacing).toBe('calm');
  });

  it('refines existing profiles incrementally, records revision history, and restores snapshots immutably', () => {
    const starter = createStarterWorldsState();
    const world = starter.worlds[0];
    const original = world.people[0];
    const beforeWarmth = original.psychology.warmth;

    const refined = synthesizePersonFromNaturalLanguage(
      'Make him 25% warmer, less formal, add negotiation skills, teach via analogies, and zero jargon',
      original
    );
    expect(refined.person.id).toBe(original.id);
    expect(refined.person.name).toBe(original.name);
    expect(refined.person.psychology.warmth).toBeGreaterThan(beforeWarmth);
    expect(refined.person.teachingMethod).toBe('story_analogy');
    expect(refined.person.skills.some((s: string) => /negotiation/i.test(s))).toBe(true);
    expect(refined.person.avoidances.length).toBeGreaterThanOrEqual(1);
    expect(refined.person.revisionHistory.length).toBe(1);
    expect(refined.diffSummary.length).toBeGreaterThanOrEqual(3);

    const sysPrompt = compileWorldPersonSystemPrompt(refined.person, world);
    expect(sysPrompt).toContain('Actionable Skills:');
    expect(sysPrompt).toContain('Hard Guardrails — NEVER do:');
    expect(sysPrompt).toContain('Curiosity=');
    expect(sysPrompt).toContain('Formality=');
    expect(compileWorldPersonVoicePrompt(refined.person)).toContain('register');

    const withUpdated = updatePersonInWorld(starter, world.id, original.id, refined.person);
    const revId = refined.person.revisionHistory[0].id;
    const restoredState = restorePersonRevision(withUpdated, world.id, original.id, revId);
    const restored = restoredState.worlds[0].people.find((p: any) => p.id === original.id);
    expect(restored.psychology.warmth).toBe(beforeWarmth);
    expect(withUpdated.worlds[0].people.find((p: any) => p.id === original.id).psychology.warmth).toBe(
      refined.person.psychology.warmth
    );
  });

  it('generates a complete multi-person World cast from a single natural-language prompt', () => {
    const cast = generateWorldCastFromNaturalLanguage(
      'Build a 4-person launch team for PeakCoffee with a CEO, CFO, TikTok UGC creator, and UX designer'
    );
    expect(cast.world.name).toContain('PeakCoffee');
    expect(cast.people.length).toBe(4);
    const avatarSet = new Set(cast.people.map((p: any) => p.avatarUrl));
    expect(avatarSet.size).toBe(4);
    for (const p of cast.people) {
      expect(fs.existsSync(path.resolve(process.cwd(), '../public', p.avatarUrl.replace(/^\//, '')))).toBe(true);
    }
  });

  it('falls back safely when /api/maya-worlds-architect has no key and validates mocked Gemini responses', async () => {
    const savedKeys = {
      GEMINI_API_KEY: process.env.GEMINI_API_KEY,
      GOOGLE_GENAI_API_KEY: process.env.GOOGLE_GENAI_API_KEY,
      GOOGLE_API_KEY: process.env.GOOGLE_API_KEY,
      VITE_GEMINI_API_KEY: process.env.VITE_GEMINI_API_KEY,
    };
    try {
      for (const k of Object.keys(savedKeys)) delete process.env[k];
      const fallbackRes = await architectHandler.handler({
        httpMethod: 'POST',
        headers: { origin: 'https://sentaient.com' },
        body: JSON.stringify({ mode: 'create', description: 'Warm founder mentor' }),
      });
      expect(fallbackRes.statusCode).toBe(200);
      expect(JSON.parse(fallbackRes.body).fallbackToLocal).toBe(true);

      const aiResult = await architectPersonalityWithAI(
        { mode: 'create', description: 'Sharp strategist named Alex' },
        {
          fetchFn: async () =>
            ({
              ok: true,
              json: async () => ({
                ok: true,
                source: 'gemini_architect',
                person: {
                  name: 'Alex Rivera',
                  roleTitle: 'VP of Strategy',
                  avatarUrl: '/avatars/UNVERIFIED-BAD.glb',
                  psychology: { warmth: 72, directness: 91 },
                },
                diffSummary: ['Created Alex Rivera via Gemini'],
              }),
            }) as Response,
        }
      );
      expect(aiResult.source).toBe('gemini_architect');
      expect(aiResult.person.name).toBe('Alex Rivera');
      // Rejects unverified avatar path and keeps verified local asset
      expect(aiResult.person.avatarUrl).not.toContain('UNVERIFIED-BAD');
    } finally {
      for (const [k, v] of Object.entries(savedKeys)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    }
  });
});
