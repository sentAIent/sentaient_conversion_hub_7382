import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

import * as tsConn from '../../src/lib/maya-connected-apps';
import * as jsConn from '../../../src/services/mayaConnectedApps.js';
import * as tsHabits from '../../src/lib/maya-habits';

const require = createRequire(import.meta.url);
const connectionsApi = require('../../../netlify/functions/maya-connections.js');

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

describe('Maya Connected Apps & Institutions Hub', () => {
  beforeEach(() => {
    installMockLocalStorage();
    connectionsApi._test.reset();
  });

  it('keeps 1:1 JS/TS parity across all 50 apps, categories, bundles, and contains ZERO crypto/Web3/NFT terms', () => {
    expect(tsConn.MAYA_CONNECTED_APPS_STORAGE_KEY).toBe(jsConn.MAYA_CONNECTED_APPS_STORAGE_KEY);
    expect(tsConn.MAYA_CONNECTED_APPS_CHANGE_EVENT).toBe(jsConn.MAYA_CONNECTED_APPS_CHANGE_EVENT);
    expect(tsConn.MAYA_CONNECTED_APP_CATALOG).toHaveLength(50);
    expect(jsConn.MAYA_CONNECTED_APP_CATALOG).toHaveLength(50);
    expect(tsConn.MAYA_CONNECTED_APP_CATALOG.map((a) => a.id)).toEqual(
      jsConn.MAYA_CONNECTED_APP_CATALOG.map((a) => a.id)
    );
    expect(tsConn.CONNECTED_APP_CATEGORIES.map((c) => c.id)).toEqual(
      jsConn.CONNECTED_APP_CATEGORIES.map((c) => c.id)
    );
    expect(tsConn.MAYA_CONNECTION_BUNDLES).toHaveLength(4);
    expect(tsConn.MAYA_CONNECTION_BUNDLES.map((b) => b.id)).toEqual(
      jsConn.MAYA_CONNECTION_BUNDLES.map((b) => b.id)
    );

    const serialized = JSON.stringify(tsConn.MAYA_CONNECTED_APP_CATALOG).toLowerCase();
    for (const banned of ['coinbase', 'kraken', 'metamask', 'solana', 'bitcoin', 'ethereum', 'web3', 'nft']) {
      expect(serialized).not.toContain(banned);
    }
  });

  it('connects apps, syncs overlapping legacy admin credentials, activates bundles, and disconnects cleanly', () => {
    let state = tsConn.createEmptyConnectedAppsState();
    state = tsConn.connectApp(state, 'charles_schwab', {
      mode: 'live',
      accountLabel: 'Main Schwab IRA',
      credentials: { plaidAccessToken: 'access-production-secret-123' },
      readOnly: true,
    });
    expect(state.connections.charles_schwab.mode).toBe('live');
    expect(state.connections.charles_schwab.readOnly).toBe(true);

    // Legacy sync check for overlapping connector ID
    state = tsConn.connectApp(state, 'google_calendar', {
      mode: 'live',
      accountLabel: 'alex@company.com',
      credentials: { accessToken: 'ya29.supersecret' },
    });
    const legacyRaw = JSON.parse(localStorage.getItem(tsConn.LEGACY_ADMIN_CONNECTOR_KEY) || '{}');
    expect(legacyRaw.google_calendar?.accountLabel).toBe('alex@company.com');

    // Bundle activation
    state = tsConn.connectBundleSandbox(state, 'bundle_executive_day');
    expect(state.connections.gmail?.mode).toBe('sandbox');
    expect(state.connections.slack?.mode).toBe('sandbox');
    expect(state.connections.notion?.mode).toBe('sandbox');
    expect(state.connections.google_drive?.mode).toBe('sandbox');
    // Existing live google_calendar should remain live!
    expect(state.connections.google_calendar?.mode).toBe('live');

    // Permission toggle
    state = tsConn.updateAppPermissions(state, 'gmail', { allowInHabits: false });
    expect(tsConn.getHabitEligibleApps(state).some((a) => a.appId === 'gmail')).toBe(false);

    // Disconnect clears legacy store too
    state = tsConn.disconnectApp(state, 'google_calendar');
    expect(state.connections.google_calendar).toBeUndefined();
    const afterLegacy = JSON.parse(localStorage.getItem(tsConn.LEGACY_ADMIN_CONNECTOR_KEY) || '{}');
    expect(afterLegacy.google_calendar).toBeUndefined();
  });

  it('never leaks secrets in Maya chat context, sanitized JSON export, or cloud metadata sync', () => {
    let state = tsConn.createEmptyConnectedAppsState();
    state = tsConn.connectApp(state, 'alpaca_markets', {
      mode: 'live',
      accountLabel: 'Paper Trading',
      credentials: {
        apiKey: 'PK_SECRET_ALPACA_KEY_999',
        apiSecret: 'SK_SECRET_ALPACA_VALUE_888',
      },
    });
    state = tsConn.connectApp(state, 'slack', {
      mode: 'live',
      accountLabel: '#ops',
      credentials: {
        webhookUrl: 'https://hooks.slack.com/services/T000/B000/SUPERSECRET',
      },
    });

    const ctx = tsConn.buildSafeConnectionsContextForMaya(state);
    const ctxText = JSON.stringify(ctx);
    expect(ctxText).toContain('Alpaca');
    expect(ctxText).not.toContain('PK_SECRET_ALPACA_KEY_999');
    expect(ctxText).not.toContain('SK_SECRET_ALPACA_VALUE_888');
    expect(ctxText).not.toContain('SUPERSECRET');

    const exported = tsConn.exportConnectedAppsSanitizedJson(state);
    expect(exported).toContain('"secretsStripped": true');
    expect(exported).not.toContain('PK_SECRET_ALPACA_KEY_999');
    expect(exported).not.toContain('SK_SECRET_ALPACA_VALUE_888');
    expect(exported).not.toContain('SUPERSECRET');
  });

  it('enforces approval_required on writes and returns transparent sandbox preview data on reads', async () => {
    let state = tsConn.createEmptyConnectedAppsState();
    state = tsConn.connectApp(state, 'charles_schwab', { mode: 'sandbox' });
    state = tsConn.connectApp(state, 'alpaca_markets', { mode: 'sandbox' });

    const readRes = await tsConn.executeConnectedAppAction({
      appId: 'charles_schwab',
      operation: 'get_holdings',
      state,
    });
    expect(readRes.ok).toBe(true);
    expect(readRes.status).toBe('sandbox_preview');
    expect(readRes.summary).toContain('[SANDBOX PREVIEW]');

    const blockedWrite = await tsConn.executeConnectedAppAction({
      appId: 'alpaca_markets',
      operation: 'stage_order',
      approved: false,
      state,
    });
    expect(blockedWrite.status).toBe('approval_required');
    expect(blockedWrite.riskLevel).toBe('financial_sensitive');
  });

  it('tests Netlify maya-connections API: catalog_status, secret stripping on sync, SSRF webhook blocking, and live provider mocks', async () => {
    const getRes = await connectionsApi.handler({
      httpMethod: 'GET',
      headers: {},
      queryStringParameters: { action: 'catalog_status', userId: 'u_test' },
    });
    expect(getRes.statusCode).toBe(200);
    const getBody = JSON.parse(getRes.body);
    expect(getBody.ok).toBe(true);
    expect(typeof getBody.providers.plaid).toBe('boolean');

    // Sync strips any accidentally sent secret keys
    const syncRes = await connectionsApi.handler({
      httpMethod: 'POST',
      headers: {},
      body: JSON.stringify({
        action: 'sync',
        userId: 'u_test',
        connections: {
          chase_bank: {
            appId: 'chase_bank',
            mode: 'live',
            accountLabel: 'Chase Checking',
            plaidAccessToken: 'access-production-should-strip',
            credentials: { apiKey: 'should-also-strip' },
          },
        },
      }),
    });
    expect(syncRes.statusCode).toBe(200);
    const syncStr = syncRes.body;
    expect(syncStr).toContain('Chase Checking');
    expect(syncStr).not.toContain('access-production-should-strip');
    expect(syncStr).not.toContain('should-also-strip');

    // SSRF webhook blocking
    const ssrfRes = await connectionsApi.handler({
      httpMethod: 'POST',
      headers: {},
      body: JSON.stringify({
        action: 'test_connection',
        appId: 'zapier_make_n8n',
        credentials: { webhookUrl: 'https://169.254.169.254/latest/meta-data/' },
      }),
    });
    expect(ssrfRes.statusCode).toBe(400);
    expect(JSON.parse(ssrfRes.body).blocked).toBe(true);

    const httpHook = await connectionsApi._test.dispatchSafeWebhook('http://hooks.zapier.com/x', {}, { resolveDns: false });
    expect(httpHook.blocked).toBe(true);

    // Mocked live provider calls (Plaid Investments, Alpaca, Mercury, Google Calendar, Oura)
    const mockFetch = async (url: string) => {
      if (url.includes('/investments/holdings/get')) {
        return { ok: true, status: 200, json: async () => ({ accounts: [{ id: 'a1' }], holdings: [{ security_id: 's1' }, { security_id: 's2' }] }) };
      }
      if (url.includes('/v2/account')) {
        return { ok: true, status: 200, json: async () => ({ equity: '25000.00', buying_power: '10000.00' }) };
      }
      if (url.includes('/v2/positions')) {
        return { ok: true, status: 200, json: async () => ([{ symbol: 'VTI', qty: '50' }]) };
      }
      if (url.includes('api.mercury.com')) {
        return { ok: true, status: 200, json: async () => ({ accounts: [{ id: 'm1', name: 'Ops', currentBalance: 120000 }] }) };
      }
      if (url.includes('googleapis.com/calendar')) {
        return { ok: true, status: 200, json: async () => ({ items: [{ summary: 'Board Call', start: { dateTime: '2026-12-29T15:00:00Z' } }] }) };
      }
      if (url.includes('api.ouraring.com')) {
        return { ok: true, status: 200, json: async () => ({ data: [{ day: '2026-12-28', score: 87 }] }) };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    };

    const plaid = await connectionsApi._test.runLiveProviderCall(
      'charles_schwab', 'get_holdings', {}, { clientId: 'cid', secret: 'sec', plaidAccessToken: 'tok' }, { fetchFn: mockFetch }
    );
    expect(plaid.ok).toBe(true);
    expect(plaid.summary).toContain('2 live holding(s)');

    const alpaca = await connectionsApi._test.runLiveProviderCall(
      'alpaca_markets', 'get_holdings', {}, { apiKey: 'ak', apiSecret: 'as', environment: 'paper' }, { fetchFn: mockFetch }
    );
    expect(alpaca.ok).toBe(true);
    expect(alpaca.summary).toContain('25000.00');

    const mercury = await connectionsApi._test.runLiveProviderCall(
      'mercury_banking', 'get_balances', {}, { apiKey: 'mtok' }, { fetchFn: mockFetch }
    );
    expect(mercury.ok).toBe(true);
    expect(mercury.summary).toContain('120,000');

    const gcal = await connectionsApi._test.runLiveProviderCall(
      'google_calendar', 'list_events', {}, { accessToken: 'gtok' }, { fetchFn: mockFetch }
    );
    expect(gcal.ok).toBe(true);
    expect(gcal.summary).toContain('1 upcoming Google Calendar event');

    const oura = await connectionsApi._test.runLiveProviderCall(
      'oura_ring', 'get_readiness', {}, { apiKey: 'otok' }, { fetchFn: mockFetch }
    );
    expect(oura.ok).toBe(true);
    expect(oura.summary).toContain('87/100');
  });

  it('integrates external connected apps into Maya Habits NL parser, templates, UI, and Netlify redirect', () => {
    const parsed = tsHabits.parseNaturalLanguageHabit(
      'Every weekday at 7:30 AM summarize my Schwab, Chase, Google Calendar, and Oura readiness'
    );
    expect(parsed.connectedAppIds).toEqual(
      expect.arrayContaining(['charles_schwab', 'chase_bank', 'google_calendar', 'oura_ring'])
    );
    expect(tsHabits.MAYA_HABIT_TEMPLATES.length).toBeGreaterThanOrEqual(20);
    expect(tsHabits.MAYA_HABIT_TEMPLATES.some((t) => t.id === 'tpl_daily_portfolio_market_brief')).toBe(true);
    expect(tsHabits.MAYA_HABIT_TEMPLATES.some((t) => t.id === 'tpl_daily_calendar_inbox_prep')).toBe(true);
    expect(tsHabits.MAYA_HABIT_TEMPLATES.some((t) => t.id === 'tpl_weekly_cashflow_card_audit')).toBe(true);
    expect(tsHabits.MAYA_HABIT_TEMPLATES.some((t) => t.id === 'tpl_morning_biometric_readiness')).toBe(true);

    const askMaya = fs.readFileSync(path.join(ROOT, 'src/components/ecosystem/AskMayaConcierge.jsx'), 'utf8');
    expect(askMaya).toContain('MayaConnectionsPanel');
    expect(askMaya).toContain('data-testid="maya-connections-btn"');
    expect(askMaya).toContain("activePanel === 'connections'");

    const header = fs.readFileSync(path.join(ROOT, 'maya/src/components/maya-header.tsx'), 'utf8');
    expect(header).toContain('data-testid="maya-studio-connections-btn"');

    const core = fs.readFileSync(path.join(ROOT, 'maya/src/components/maya-core.tsx'), 'utf8');
    expect(core).toContain('MayaConnectionsModal');

    const toml = fs.readFileSync(path.join(ROOT, 'netlify.toml'), 'utf8');
    expect(toml).toContain('from = "/api/maya-connections"');
    expect(toml).toContain('to = "/.netlify/functions/maya-connections"');
  });
});
