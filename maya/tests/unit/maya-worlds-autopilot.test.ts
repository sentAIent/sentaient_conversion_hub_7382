import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { HABIT_TARGET_APPS, MAYA_HABIT_TEMPLATES } from '../../../src/services/mayaHabits.js';
import {
  HABIT_TARGET_APPS as TS_HABIT_TARGET_APPS,
  MAYA_HABIT_TEMPLATES as TS_MAYA_HABIT_TEMPLATES,
} from '../../src/lib/maya-habits';
import { FLOW_TRIGGER_PRESETS, FLOW_RECIPE_PRESETS } from '../../../src/services/mayaFlowEngine.js';
import {
  FLOW_TRIGGER_PRESETS as TS_FLOW_TRIGGER_PRESETS,
  FLOW_RECIPE_PRESETS as TS_FLOW_RECIPE_PRESETS,
} from '../../src/lib/maya-flow-engine';
import {
  getSentaientAppSdkBinding,
  listAllSdkBoundAppIds,
} from '../../../src/services/sentaientAppSdkBridge.js';
import {
  addPersonToWorld,
  buildAutopilotCastPayloadFromWorldPerson,
  compileWorldPersonSystemPrompt,
  compileWorldPersonVoicePrompt,
  compileWorldRoundtablePrompt,
  consumeAutopilotPendingWorldCast,
  createStarterWorldsState,
  createWorld,
  deletePersonFromWorld,
  deleteWorld,
  getAllWorldPeople,
  peekAutopilotPendingWorldCast,
  recordWorldCall,
  stageWorldCastForAutopilot,
  updatePersonInWorld,
} from '../../../src/services/mayaWorlds.js';
import {
  createStarterWorldsState as tsCreateStarterWorldsState,
  compileWorldPersonSystemPrompt as tsCompileWorldPersonSystemPrompt,
  HUMAN_ACTION_CHOREOGRAPHY_PRESETS as TS_HUMAN_ACTIONS,
} from '../../src/lib/maya-worlds';
import { AVATAR_TALENT_ROLES } from '../../../src/services/clipStudioLibrary.js';
import { AVATAR_TALENT_ROLES as TS_AVATAR_TALENT_ROLES } from '../../src/lib/clip-studio-library';
import worldsHandler from '../../../netlify/functions/maya-worlds.js';
import backendSec from '../../../netlify/functions/_security.js';

const ALL_14_SENTAIENT_APPS = [
  'sphinx',
  'contango',
  'liquid',
  'pyramid',
  'autopilot',
  'maya',
  'matrix',
  'lightspeed',
  'legal',
  'mindwave',
  'elevate',
  'icebreaker',
  'interstellar',
  'fantasy',
];

const REQUIRED_HUMAN_ROLES = [
  'ugc_creator',
  'influencer',
  'founder_ceo',
  'company_employee',
  'specific_company_role',
  'friend_peer',
  'educator_mentor',
];

const storageMap = new Map<string, string>();
const memStorage = {
  getItem: (k: string) => (storageMap.has(k) ? storageMap.get(k)! : null),
  setItem: (k: string, v: string) => {
    storageMap.set(k, String(v));
  },
  removeItem: (k: string) => {
    storageMap.delete(k);
  },
  clear: () => storageMap.clear(),
  get length() {
    return storageMap.size;
  },
  key: (i: number) => Array.from(storageMap.keys())[i] ?? null,
};

describe('14-App Full Integration, Maya Worlds & Deep Autopilot Casting', () => {
  beforeEach(() => {
    storageMap.clear();
    (globalThis as Record<string, unknown>).window = { localStorage: memStorage };
    (globalThis as Record<string, unknown>).localStorage = memStorage;
    backendSec.resetRateLimiterForTests();
  });

  it('includes all 14 active sentAIent apps (and excludes cloveh2o) in HABIT_TARGET_APPS in 1:1 JS/TS parity', () => {
    const jsIds = HABIT_TARGET_APPS.map((a) => a.id);
    const tsIds = TS_HABIT_TARGET_APPS.map((a) => a.id);
    expect(jsIds).toEqual(tsIds);
    expect(jsIds).not.toContain('cloveh2o');
    for (const id of ALL_14_SENTAIENT_APPS) {
      expect(jsIds, `Missing ${id} in HABIT_TARGET_APPS`).toContain(id);
    }
    expect(MAYA_HABIT_TEMPLATES.length).toBe(TS_MAYA_HABIT_TEMPLATES.length);
    for (const id of ['tpl_pyramid_margin_pulse', 'tpl_matrix_lightspeed_ship', 'tpl_icebreaker_venue_drop', 'tpl_elevate_readiness_check']) {
      expect(MAYA_HABIT_TEMPLATES.some((t) => t.id === id)).toBe(true);
    }
  });

  it('wires internal sentAIent ecosystem triggers and multi-app recipes into Maya Flow with zero banned terms', () => {
    expect(FLOW_TRIGGER_PRESETS.length).toBe(TS_FLOW_TRIGGER_PRESETS.length);
    expect(FLOW_RECIPE_PRESETS.length).toBe(TS_FLOW_RECIPE_PRESETS.length);

    const internalTriggers = FLOW_TRIGGER_PRESETS.filter((t: any) => t.sourceType === 'sentaient_app');
    expect(internalTriggers.length).toBeGreaterThanOrEqual(6);

    for (const id of ['rec_sentaient_deal_room', 'rec_sentaient_growth_cast', 'rec_sentaient_sec_ship']) {
      expect(FLOW_RECIPE_PRESETS.some((r) => r.id === id)).toBe(true);
    }

    const combined = JSON.stringify({
      FLOW_TRIGGER_PRESETS,
      FLOW_RECIPE_PRESETS,
      TS_FLOW_TRIGGER_PRESETS,
      TS_FLOW_RECIPE_PRESETS,
    }).toLowerCase();
    for (const banned of ['muse', 'solana', 'phantom', 'nft', 'web3', 'cloveh2o']) {
      expect(combined).not.toContain(banned);
    }
  });

  it('binds live SPA SDK context and actions for all 14 active apps + hub', () => {
    const ids = listAllSdkBoundAppIds();
    for (const appId of [...ALL_14_SENTAIENT_APPS, 'sentaient']) {
      expect(ids).toContain(appId);
      const binding = getSentaientAppSdkBinding(appId, `/${appId}`);
      expect(binding.context.appId).toBe(appId);
      expect(binding.actions.length).toBeGreaterThanOrEqual(8);
      let navigatedTo = '';
      const res = binding.executeAction('open_autopilot_studio', {}, { navigate: (u: string) => { navigatedTo = u; } });
      expect(res.ok).toBe(true);
      expect(navigatedTo).toContain('/autopilot/studio');
    }
    const blocked = getSentaientAppSdkBinding('sentaient', '/').executeAction('navigate_to_app', { appId: 'cloveh2o' });
    expect(blocked.ok).toBe(false);
  });

  it('ships 4 starter Maya Worlds in 1:1 parity with all avatar GLB/VRM assets existing on disk', () => {
    const jsState = createStarterWorldsState();
    const tsState = tsCreateStarterWorldsState();
    expect(jsState.worlds.length).toBe(4);
    expect(tsState.worlds.length).toBe(4);

    const jsPeople = getAllWorldPeople(jsState);
    expect(jsPeople.length).toBeGreaterThanOrEqual(12);
    for (const p of jsPeople) {
      const rel = String(p.avatarUrl).replace(/^\//, '');
      expect(
        fs.existsSync(path.resolve(process.cwd(), '../public', rel)),
        `Missing starter avatar asset public/${rel} for ${p.name}`
      ).toBe(true);
    }
    expect(TS_HUMAN_ACTIONS.length).toBe(6);

    const serializedWorlds = JSON.stringify({ jsState, tsState, TS_HUMAN_ACTIONS }).toLowerCase();
    for (const banned of ['solana', 'phantom', 'nft', 'web3', 'cloveh2o']) {
      expect(serializedWorlds).not.toContain(banned);
    }
  });

  it('supports immutable CRUD, psychological prompt compilation, roundtable, and Autopilot cast round-trip', () => {
    const initial = createStarterWorldsState();
    const withWorld = createWorld(initial, { name: 'Acme Launch Squad', category: 'company_team', emoji: '🚀' });
    expect(withWorld.worlds.length).toBe(initial.worlds.length + 1);
    expect(initial.worlds.length).toBe(4);

    const newWorldId = withWorld.activeWorldId;
    const withPerson = addPersonToWorld(withWorld, newWorldId, {
      name: 'Jordan Reyes',
      roleTitle: 'VP of Product Growth',
      companyName: 'Acme Corp',
      department: 'Growth',
      roleArchetype: 'specific_company_role',
      avatarUrl: '/avatars/everyday/everyday-designer.glb',
      knowledgeDomains: ['Product-Led Growth', 'Pricing Psychology'],
      teachingMethod: 'first_principles',
      psychology: { primaryMode: 'teach', cognitiveStyle: 'strategic_systems', warmth: 84, directness: 78, humor: 62, energy: 75, pacing: 'conversational' },
    });
    const person = withPerson.worlds.find((w) => w.id === newWorldId)!.people[0];

    const updated = updatePersonInWorld(withPerson, newWorldId, person.id, { roleTitle: 'SVP of Growth' });
    expect(updated.worlds.find((w) => w.id === newWorldId)!.people[0].roleTitle).toBe('SVP of Growth');
    expect(withPerson.worlds.find((w) => w.id === newWorldId)!.people[0].roleTitle).toBe('VP of Product Growth');

    const prompt = compileWorldPersonSystemPrompt(
      updated.worlds.find((w) => w.id === newWorldId)!.people[0],
      updated.worlds.find((w) => w.id === newWorldId)!
    );
    const tsPrompt = tsCompileWorldPersonSystemPrompt(
      updated.worlds.find((w) => w.id === newWorldId)!.people[0] as any,
      updated.worlds.find((w) => w.id === newWorldId)! as any
    );
    expect(prompt).toBe(tsPrompt);
    expect(prompt).toContain('Jordan Reyes');
    expect(prompt).toContain('SVP of Growth');
    expect(prompt).toContain('Acme Corp');
    expect(prompt).toContain('Product-Led Growth');
    expect(prompt).toContain('First Principles');
    expect(prompt).toContain('Warmth=84/100');

    const voicePrompt = compileWorldPersonVoicePrompt(person);
    expect(voicePrompt).toContain('Jordan Reyes');

    const rt = compileWorldRoundtablePrompt(initial.worlds[0], initial.worlds[0].people.slice(0, 3), 'Should we expand globally?');
    expect(rt).toContain('Richard Thorne');
    expect(rt).toContain('Elena Rostova');
    expect(rt).toContain('Marcus Cole');

    const called = recordWorldCall(updated, newWorldId, person.id);
    expect(called.worlds.find((w) => w.id === newWorldId)!.people[0].callCount).toBe(1);

    const cast = buildAutopilotCastPayloadFromWorldPerson(
      updated.worlds.find((w) => w.id === newWorldId)!.people[0],
      updated.worlds.find((w) => w.id === newWorldId)!
    );
    expect(cast.roleId).toBe('specific_company_role');
    expect(cast.lowerThirdSubtitle).toContain('Acme Corp');
    stageWorldCastForAutopilot(cast);
    expect(peekAutopilotPendingWorldCast()?.personId).toBe(person.id);
    expect(consumeAutopilotPendingWorldCast()?.avatarName).toBe('Jordan Reyes');
    expect(peekAutopilotPendingWorldCast()).toBeNull();

    const afterDeletePerson = deletePersonFromWorld(called, newWorldId, person.id);
    expect(afterDeletePerson.worlds.find((w) => w.id === newWorldId)!.people.length).toBe(0);
    const afterDeleteWorld = deleteWorld(afterDeletePerson, newWorldId);
    expect(afterDeleteWorld.worlds.length).toBe(4);
  });

  it('expands AVATAR_TALENT_ROLES in 1:1 JS/TS parity with founder, employee, specific role, friend & educator', () => {
    const jsRoleIds = AVATAR_TALENT_ROLES.map((r) => r.id);
    const tsRoleIds = TS_AVATAR_TALENT_ROLES.map((r) => r.id);
    expect(jsRoleIds).toEqual(tsRoleIds);
    for (const id of REQUIRED_HUMAN_ROLES) {
      expect(jsRoleIds, `Missing role ${id}`).toContain(id);
    }
  });

  it('serves GET and POST on /api/maya-worlds cleanly and enforces auth when providers exist', async () => {
    const savedEnv = {
      SUPABASE_URL: process.env.SUPABASE_URL,
      VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL,
      FIREBASE_WEB_API_KEY: process.env.FIREBASE_WEB_API_KEY,
      VITE_FIREBASE_API_KEY: process.env.VITE_FIREBASE_API_KEY,
    };
    try {
      // With auth provider set, unauthenticated calls are rejected with 401
      process.env.SUPABASE_URL = 'https://example.supabase.co';
      const unauthRes = await worldsHandler.handler({
        httpMethod: 'GET',
        headers: { origin: 'https://sentaient.com' },
        queryStringParameters: { userId: 'qa_tester' },
      });
      expect(unauthRes.statusCode).toBe(401);

      // In local/no-provider mode, GET & POST round-trip cleanly
      delete process.env.SUPABASE_URL;
      delete process.env.VITE_SUPABASE_URL;
      delete process.env.FIREBASE_WEB_API_KEY;
      delete process.env.VITE_FIREBASE_API_KEY;

      const postRes = await worldsHandler.handler({
        httpMethod: 'POST',
        headers: { origin: 'https://sentaient.com' },
        body: JSON.stringify({
          userId: 'qa_tester',
          activeWorldId: 'w_1',
          worlds: [{ id: 'w_1', name: 'Test World', category: 'custom', people: [{ id: 'p_1', name: 'Alex', roleTitle: 'Coach' }] }],
        }),
      });
      expect(postRes.statusCode).toBe(200);
      const postBody = JSON.parse(postRes.body);
      expect(postBody.ok).toBe(true);
      expect(postBody.worlds[0].people[0].name).toBe('Alex');

      const getRes = await worldsHandler.handler({
        httpMethod: 'GET',
        headers: { origin: 'https://sentaient.com' },
        queryStringParameters: { userId: 'qa_tester' },
      });
      expect(getRes.statusCode).toBe(200);
      const getBody = JSON.parse(getRes.body);
      expect(getBody.worlds[0].name).toBe('Test World');
    } finally {
      for (const [k, v] of Object.entries(savedEnv)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    }
  });
});
