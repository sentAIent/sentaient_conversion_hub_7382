import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

import * as tsFlow from '../../src/lib/maya-flow-engine';
import * as jsFlow from '../../../src/services/mayaFlowEngine.js';

const require = createRequire(import.meta.url);
const cronApi = require('../../../netlify/functions/maya-habits-cron.js');
const oauthApi = require('../../../netlify/functions/maya-oauth.js');
const inboundApi = require('../../../netlify/functions/maya-inbound.js');

const ROOT = path.resolve(process.cwd(), '..');

function installMockLocalStorage() {
  const store = new Map<string, string>();
  const mock = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => { store.set(k, String(v)); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => { store.clear(); },
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() { return store.size; },
  };
  Object.defineProperty(globalThis, 'localStorage', { value: mock, configurable: true, writable: true });
  return mock;
}

describe('Maya Flow 10-Feature Command Suite', () => {
  beforeEach(() => {
    installMockLocalStorage();
    cronApi._test.reset();
    oauthApi._test.reset();
    inboundApi._test.reset();
  });

  it('keeps 1:1 JS/TS parity across keys, triggers, recipes, missions, and contains ZERO crypto/Web3/NFT terms', () => {
    expect(tsFlow.MAYA_FLOW_STORAGE_KEY).toBe(jsFlow.MAYA_FLOW_STORAGE_KEY);
    expect(tsFlow.MAYA_FLOW_CHANGE_EVENT).toBe(jsFlow.MAYA_FLOW_CHANGE_EVENT);
    expect(tsFlow.FLOW_TRIGGER_PRESETS).toHaveLength(11);
    expect(tsFlow.FLOW_TRIGGER_PRESETS.map((t) => t.id)).toEqual(jsFlow.FLOW_TRIGGER_PRESETS.map((t) => t.id));
    expect(tsFlow.FLOW_RECIPE_PRESETS).toHaveLength(7);
    expect(tsFlow.FLOW_RECIPE_PRESETS.map((r) => r.id)).toEqual(jsFlow.FLOW_RECIPE_PRESETS.map((r) => r.id));
    expect(tsFlow.FLOW_MISSION_STARTERS).toHaveLength(3);
    expect(tsFlow.FLOW_MISSION_STARTERS.map((m) => m.id)).toEqual(jsFlow.FLOW_MISSION_STARTERS.map((m) => m.id));

    const serialized = JSON.stringify(tsFlow.createDefaultFlowState()).toLowerCase();
    for (const banned of ['solana', 'bitcoin', 'ethereum', 'web3', 'nft', 'metamask', 'muse']) {
      expect(serialized).not.toContain(banned);
    }
  });

  it('#1 Server cron executes due habits, respects Master Kill Switch, and blocks unsafe SSRF webhooks', async () => {
    const now = new Date('2026-12-28T16:00:00.000Z');
    const sweep = await cronApi._test.runScheduledSweep({
      nowDate: now,
      resolveDns: false,
      rows: [
        {
          user_id: 'active_user',
          payload: {
            habits: [
              { id: 'h1', title: 'Due Pulse', enabled: true, nextRunAt: '2026-12-28T15:30:00.000Z' },
              { id: 'h2', title: 'SSRF Hook', enabled: true, nextRunAt: '2026-12-28T15:30:00.000Z', webhookUrl: 'https://127.0.0.1/bad' },
            ],
          },
        },
        {
          user_id: 'paused_user',
          payload: {
            habits: [{ id: 'h3', title: 'Paused Habit', enabled: true, nextRunAt: '2026-12-28T15:30:00.000Z' }],
          },
        },
      ],
      privacyByUser: {
        active_user: { masterKillSwitch: false },
        paused_user: { masterKillSwitch: true },
      },
    });
    expect(sweep.ok).toBe(true);
    expect(sweep.executedCount).toBe(1);
    expect(sweep.executed[0].habitId).toBe('h1');
    expect(sweep.skippedPaused).toContain('paused_user');
    expect(sweep.blockedWebhooks).toHaveLength(1);
  });

  it('#2 Today Digest & Audio Commute script omit markdown symbols cleanly', () => {
    let state = tsFlow.createDefaultFlowState();
    state = tsFlow.enqueueApproval(state, { title: 'Send board update', appId: 'gmail', draftText: 'Ready.' });
    const digest = tsFlow.buildTodayDigest({
      habitsState: { habits: [{ enabled: true, title: 'Morning Pulse' }] },
      connectionsState: { connections: { charles_schwab: { mode: 'sandbox' } } },
      flowState: state,
    });
    expect(digest.cards).toHaveLength(2);
    expect(digest.anomalies.some((a) => a.id === 'anom_approvals')).toBe(true);
    expect(digest.audioScript).toContain('Maya Flow briefing');
    expect(digest.audioScript).not.toMatch(/[*#_`]/);
  });

  it('#3 & #4 Approval Queue & Event Triggers fire alerts and stage editable approvals', () => {
    let state = tsFlow.createDefaultFlowState();
    const res = tsFlow.evaluateTriggerNow(state, 'trig_portfolio_move', 5.2);
    expect(res.fired).toBe(true);
    state = res.state;
    expect(tsFlow.getPendingApprovalsCount(state)).toBe(1);
    expect(state.feedItems[0].title).toContain('Portfolio Swing Alert');

    const aprId = state.approvals[0].id;
    state = tsFlow.updateApprovalDraft(state, aprId, 'Updated memo text');
    expect(state.approvals[0].draftText).toBe('Updated memo text');

    state = tsFlow.resolveApproval(state, aprId, 'approved', 'Executed cleanly');
    expect(tsFlow.getPendingApprovalsCount(state)).toBe(0);
    expect(state.approvals[0].status).toBe('approved');
  });

  it('#5 OAuth & Plaid Link encrypts token bundles with AES-256-GCM and handles PKCE/env setup cleanly', async () => {
    const encrypted = oauthApi._test.encryptTokenBundle({ access_token: 'tok_abc', refresh_token: 'ref_xyz' }, 'unit-test-key');
    expect(encrypted).not.toContain('tok_abc');
    const decrypted = oauthApi._test.decryptTokenBundle(encrypted, 'unit-test-key');
    expect(decrypted.access_token).toBe('tok_abc');
    expect(decrypted.refresh_token).toBe('ref_xyz');

    const { challenge } = oauthApi._test.buildPkcePair();
    const url = oauthApi._test.buildOAuthUrl('google_calendar', {
      clientId: 'cid123',
      redirectUri: 'https://sentaient.com/api/maya-oauth',
      state: 'st1',
      codeChallenge: challenge,
    });
    expect(url).toContain('code_challenge_method=S256');
    expect(url).toContain('client_id=cid123');

    const oauthRes = await oauthApi.handler({
      httpMethod: 'POST',
      headers: {},
      body: JSON.stringify({ action: 'start_oauth', provider: 'google_calendar' }),
    });
    expect(oauthRes.statusCode).toBe(200);
    expect(JSON.parse(oauthRes.body).ok).toBe(true);

    const plaidRes = await oauthApi.handler({
      httpMethod: 'POST',
      headers: {},
      body: JSON.stringify({ action: 'plaid_link_start', userId: 'u1' }),
    });
    expect(plaidRes.statusCode).toBe(200);
    expect(JSON.parse(plaidRes.body).ok).toBe(true);
  });

  it('#6 Multi-Step Recipes & #7 Long-Term Missions track execution and progress accurately', async () => {
    let state = tsFlow.createDefaultFlowState();
    const runRes = await tsFlow.runRecipeExecution(state, 'rec_friday_finance_close', {
      executeAppFn: async ({ appId }) => ({ summary: `[OK] ${appId}` }),
    });
    expect(runRes.ok).toBe(true);
    state = runRes.state;
    expect(state.recipes.find((r) => r.id === 'rec_friday_finance_close')?.runCount).toBe(1);
    expect(tsFlow.getPendingApprovalsCount(state)).toBeGreaterThanOrEqual(1);

    const beforePct = tsFlow.computeMissionPercent(state.missions[0]);
    state = tsFlow.toggleMissionMilestone(state, state.missions[0].id, state.missions[0].milestones[1].id);
    const afterPct = tsFlow.computeMissionPercent(state.missions[0]);
    expect(afterPct).toBeGreaterThan(beforePct);
  });

  it('#8 Structured Memory Graph isolates private_local facts and auto-extracts commitments', () => {
    const loops = tsFlow.extractCommitmentsFromText("I promised Sarah I'd send the investor deck by Thursday.");
    expect(loops.length).toBeGreaterThan(0);

    let state = tsFlow.createDefaultFlowState();
    state = tsFlow.upsertMemoryFact(state, { label: 'Tax Pin', value: 'ULTRA_PRIVATE_8899', silo: 'private_local' });
    state = tsFlow.upsertMemoryFact(state, { label: 'Desk City', value: 'Seattle', silo: 'work' });

    const ctx = tsFlow.buildSafeFlowContextForMaya(state, 'all');
    expect(ctx.summary).toContain('Seattle');
    expect(ctx.summary).not.toContain('ULTRA_PRIVATE_8899');

    const exported = tsFlow.exportSanitizedFlowJson(state);
    expect(exported).toContain('Seattle');
    expect(exported).not.toContain('ULTRA_PRIVATE_8899');
  });

  it('#9 Inbound Forwarding classifies receipts/travel/contracts & #10 Privacy Vault purges cache cleanly', async () => {
    let state = tsFlow.createDefaultFlowState();
    const ing = tsFlow.ingestInboundMessage(state, {
      channel: 'email',
      sender: 'Delta Airlines',
      subject: 'Flight Confirmation ABC123',
      body: 'Receipt from Delta Airlines $642.50 flight confirmation ABC123 on Jan 14',
    });
    expect(ing.classified.category).toBe('travel');
    expect(ing.classified.extracted.amount).toBe('$642.50');
    expect(ing.state.inboundItems).toHaveLength(1);
    expect(tsFlow.getPendingApprovalsCount(ing.state)).toBe(1);

    const apiRes = await inboundApi.handler({
      httpMethod: 'POST',
      headers: {},
      body: JSON.stringify({ userId: 'u_inb', sender: 'Stripe', subject: 'Receipt', body: 'Invoice charged $199.00 on Dec 28' }),
    });
    expect(apiRes.statusCode).toBe(200);
    expect(JSON.parse(apiRes.body).item.category).toBe('receipt');

    let privState = tsFlow.toggleMasterKillSwitch(ing.state);
    expect(privState.privacy.masterKillSwitch).toBe(true);
    privState = tsFlow.purgeExternalCache(privState);
    expect(privState.feedItems).toHaveLength(0);
    expect(privState.inboundItems).toHaveLength(0);
    expect(privState.privacy.lastPurgedAt).toBeTruthy();
  });

  it('verifies Ask Maya, Maya Studio, OAuth/Plaid UI, and Netlify cron/redirect wiring', () => {
    const askMaya = fs.readFileSync(path.join(ROOT, 'src/components/ecosystem/AskMayaConcierge.jsx'), 'utf8');
    expect(askMaya).toContain('MayaFlowPanel');
    expect(askMaya).toContain('data-testid="maya-flow-btn"');
    expect(askMaya).toContain("activePanel === 'flow'");
    expect(askMaya).toContain('masterKillSwitch');

    const connPanel = fs.readFileSync(path.join(ROOT, 'src/components/ecosystem/MayaConnectionsPanel.jsx'), 'utf8');
    expect(connPanel).toContain('data-testid="connection-oauth-btn"');
    expect(connPanel).toContain('data-testid="connection-plaid-link-btn"');

    const header = fs.readFileSync(path.join(ROOT, 'maya/src/components/maya-header.tsx'), 'utf8');
    expect(header).toContain('data-testid="maya-studio-flow-btn"');

    const core = fs.readFileSync(path.join(ROOT, 'maya/src/components/maya-core.tsx'), 'utf8');
    expect(core).toContain('MayaFlowModal');
    expect(core).toContain('masterKillSwitch');

    const toml = fs.readFileSync(path.join(ROOT, 'netlify.toml'), 'utf8');
    expect(toml).toContain('from = "/api/maya-habits-cron"');
    expect(toml).toContain('from = "/api/maya-oauth"');
    expect(toml).toContain('from = "/api/maya-inbound"');
    expect(toml).toContain('[functions."maya-habits-cron"]');
  });
});
