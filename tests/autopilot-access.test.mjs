import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const plannerFn = require('../netlify/functions/autopilot-planner.js');
const dispatchFn = require('../netlify/functions/autopilot-dispatch.js');
const socialFn = require('../netlify/functions/social-publish.js');

// Dynamic import for ESM client access module (strip React hook import cleanly)
import fs from 'node:fs';
import path from 'node:path';

const accessSrc = fs.readFileSync(path.resolve('src/utils/autopilotAccess.js'), 'utf8');
const pureAccessSrc = accessSrc
  .replace(/^import\s+\{\s*useMemo\s*\}\s+from\s+['"]react['"];?\n/m, '')
  .replace(/^import\s+\{\s*useAuth\s*\}\s+from\s+['"]\.\.\/contexts\/AuthContext['"];?\n/m, '')
  .replace(/export function useAutopilotAccess\(\)[\s\S]*?\n\}\n/, '');
const pureAccessMod = await import(`data:text/javascript;base64,${Buffer.from(pureAccessSrc).toString('base64')}`);
const { isAutopilotAdmin, isInternalSentaientBrand, canManageBrand } = pureAccessMod;

test('isAutopilotAdmin allows SentAIent staff and blocks review-demo, external, and anonymous users', () => {
  assert.equal(isAutopilotAdmin(null), false);
  assert.equal(isAutopilotAdmin({ email: 'founder@sentaient.com', isAdmin: false }), true);
  assert.equal(isAutopilotAdmin({ email: 'ops@sentaient.ai', isAdmin: false }), true);
  assert.equal(isAutopilotAdmin({ email: 'custom@example.com', isAdmin: true }), true);
  assert.equal(isAutopilotAdmin({ email: 'review-demo@sentaient.com', isAdmin: true }), false);
  assert.equal(isAutopilotAdmin({ email: 'review-demo@sentaient.com', isAdmin: false }), false);
  assert.equal(isAutopilotAdmin({ email: 'user@sentaient.com', previewOnly: true }), false);
  assert.equal(isAutopilotAdmin({ email: 'client@acme.com', isAdmin: false }), false);
});

test('isInternalSentaientBrand blocks all 15 internal brands and spoofed clientType overrides', () => {
  const internalIds = [
    'sentaient', 'sphinx', 'contangoquant', 'liquid', 'pyramid',
    'autopilot', 'maya', 'matrix', 'lightspeed', 'legaleagle',
    'mindwave', 'elevate', 'icebreaker', 'interstellar', 'fantasyquant',
  ];
  for (const id of internalIds) {
    assert.equal(isInternalSentaientBrand(id), true, `${id} must be internal`);
    assert.equal(isInternalSentaientBrand({ id, name: id, clientType: 'client' }), true, `spoofed ${id} must stay internal`);
  }
  assert.equal(isInternalSentaientBrand({ id: 'client_acme', name: 'Acme Studio', clientType: 'client' }), false);
  assert.equal(isInternalSentaientBrand('Acme Studio'), false);
  assert.equal(isInternalSentaientBrand(null), true);

  assert.equal(canManageBrand(null, 'sentaient'), false);
  assert.equal(canManageBrand({ email: 'client@acme.com' }, 'elevate'), false);
  assert.equal(canManageBrand({ email: 'client@acme.com' }, { id: 'client_acme', name: 'Acme Studio', clientType: 'client' }), true);
  assert.equal(canManageBrand({ email: 'admin@sentaient.com' }, 'elevate'), true);
});

test('autopilot-planner.js returns 403 for unauthenticated SentAIent mutations and masks owner prefs on GET', async () => {
  const getRes = await plannerFn.handler({ httpMethod: 'GET', headers: {} });
  assert.equal(getRes.statusCode, 200);
  const getJson = JSON.parse(getRes.body);
  assert.equal(getJson.isAdmin, false);
  assert.equal(getJson.demoMode, true);
  assert.equal(getJson.prefs, null);

  const lockedActions = [
    'save_plan',
    'save_prefs',
    'send_checkin_prompt',
    'dismiss_checkin',
    'save_rules',
    'save_brand_profile',
    'decide_approval',
    'discover_meta_accounts',
    'save_brand_accounts',
    'save_schedule_config',
    'trigger_publish_now',
    'save_brand_profile_kit',
    'sync_social_profile',
    'update_content_item_meta',
    'run_analytics_sync',
  ];
  for (const action of lockedActions) {
    const res = await plannerFn.handler({
      httpMethod: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    assert.equal(res.statusCode, 403, `Expected 403 for unauthenticated ${action}, got ${res.statusCode}`);
    const body = JSON.parse(res.body);
    assert.equal(body.adminRequired, true);
  }

  const schedRes = await plannerFn.handler({
    httpMethod: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'get_schedule_config' }),
  });
  assert.equal(schedRes.statusCode, 200);
  assert.equal(JSON.parse(schedRes.body).readOnly, true);
});

test('autopilot-dispatch.js & social-publish.js return 403 for unauthenticated SentAIent brands', async () => {
  const dispSent = await dispatchFn.handler({
    httpMethod: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      campaignTitle: 'Test Launch',
      brandName: 'sentAIent',
      variants: [{ title: 'V1' }],
    }),
  });
  assert.equal(dispSent.statusCode, 403);
  assert.equal(JSON.parse(dispSent.body).adminRequired, true);

  const dispClient = await dispatchFn.handler({
    httpMethod: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      campaignTitle: 'Acme Promo',
      brandName: 'Acme Corp',
      variants: [{ title: 'V1' }],
    }),
  });
  assert.equal(dispClient.statusCode, 200);
  assert.equal(JSON.parse(dispClient.body).dispatchedMode, 'client_local_workspace');

  const pubSent = await socialFn.handler({
    httpMethod: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      platforms: ['x'],
      brandName: 'Elevate',
      title: 'Test Post',
    }),
  });
  assert.equal(pubSent.statusCode, 403);
  assert.equal(JSON.parse(pubSent.body).adminRequired, true);
});
