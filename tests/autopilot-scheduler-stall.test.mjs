import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const {
  shouldDispatchNow,
  handler: schedulerHandler,
} = require('../netlify/functions/autopilot-scheduler-cron.js');
import { evaluatePublishStall } from '../autopilot/publisher/src/health-watchdog.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('autopilot-library-eval.yml prevents parallel eval race condition and adds scheduled_drip mode', () => {
  const yml = fs.readFileSync(path.join(ROOT, '.github/workflows/autopilot-library-eval.yml'), 'utf8');
  assert.ok(yml.includes('- scheduled_drip'), 'Workflow must expose scheduled_drip choice');
  assert.ok(
    yml.includes('inputs.mode == \'publish_and_eval\'') && yml.includes('inputs.mode == \'scheduled_drip\''),
    'library_drip must run on scheduled_drip'
  );
  assert.ok(
    yml.includes('[ "${{ inputs.mode }}" = "publish_and_eval" ]'),
    'Only manual publish_and_eval may pass --ignore-schedule'
  );

  const evalSection = yml.slice(yml.indexOf('recurring_eval:'), yml.indexOf('daily_analytics_report:'));
  assert.ok(evalSection.includes('needs: [library_drip]'), 'recurring_eval must wait for library_drip');
  assert.ok(evalSection.includes("0 9,17,1 * * *"), 'recurring_eval must only run on eval/report crons');
  assert.equal(evalSection.includes('playwright-core install chromium'), false, 'recurring_eval must not waste time installing Chromium');
});

test('autopilot-scheduler-cron shouldDispatchNow obeys daytime window, overnight slot, quiet hours, and pause flags', () => {
  const cfg = {
    enabled: true,
    timezone: 'America/Los_Angeles',
    daytimeWindow: { enabled: true, startHour: 5, startMinute: 0, endHour: 23, endMinute: 0, intervalMinutes: 30 },
    overnightSlots: ['02:00'],
    activeDays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
  };

  // 10:00 AM PST = 18:00 UTC -> active daytime
  assert.equal(shouldDispatchNow({ now: new Date('2026-12-29T18:00:00Z'), scheduleConfig: cfg }).dispatch, true);
  // 02:00 AM PST = 10:00 UTC -> overnight slot
  assert.equal(shouldDispatchNow({ now: new Date('2026-12-29T10:00:00Z'), scheduleConfig: cfg }).dispatch, true);
  // 03:30 AM PST = 11:30 UTC -> quiet hours
  assert.equal(shouldDispatchNow({ now: new Date('2026-12-29T11:30:00Z'), scheduleConfig: cfg }).dispatch, false);
  // Disabled
  assert.equal(shouldDispatchNow({ now: new Date('2026-12-29T18:00:00Z'), scheduleConfig: { ...cfg, enabled: false } }).dispatch, false);
  // Paused in future
  assert.equal(
    shouldDispatchNow({
      now: new Date('2026-12-29T18:00:00Z'),
      scheduleConfig: { ...cfg, pausedUntil: '2026-12-30T00:00:00Z' },
    }).dispatch,
    false
  );
});

test('autopilot-scheduler-cron handler skips cleanly without token and dispatches scheduled_drip when configured', async () => {
  const noTok = await schedulerHandler({}, {}, { env: {}, now: new Date('2026-12-29T18:00:00Z') });
  assert.equal(noTok.statusCode, 200);
  const noTokBody = JSON.parse(noTok.body);
  assert.equal(noTokBody.skipped, true);
  assert.equal(noTokBody.reason, 'missing_github_dispatch_token');

  const calls = [];
  const res = await schedulerHandler({}, {}, {
    env: { GITHUB_ACTIONS_DISPATCH_TOKEN: 'ghp_test_token_123456' },
    now: new Date('2026-12-29T18:00:00Z'),
    scheduleConfig: {
      enabled: true,
      timezone: 'America/Los_Angeles',
      daytimeWindow: { enabled: true, startHour: 5, startMinute: 0, endHour: 23, endMinute: 0, intervalMinutes: 30 },
      overnightSlots: ['02:00'],
    },
    fetchImpl: async (url, opts = {}) => {
      calls.push({ url: String(url), method: opts.method, body: JSON.parse(opts.body) });
      return { ok: true, status: 204, text: async () => '' };
    },
  });
  assert.equal(res.statusCode, 200);
  assert.equal(JSON.parse(res.body).dispatched, true);
  assert.equal(calls.length, 1);
  assert.ok(calls[0].url.includes('/actions/workflows/autopilot-library-eval.yml/dispatches'));
  assert.deepEqual(calls[0].body, { ref: 'main', inputs: { mode: 'scheduled_drip' } });
});

test('evaluatePublishStall ignores 120m GH cron jitter and still alerts on real 180m outage', () => {
  const scheduleConfig = {
    enabled: true,
    timezone: 'America/Los_Angeles',
    daytimeWindow: { enabled: true, startHour: 5, startMinute: 0, endHour: 23, endMinute: 0, intervalMinutes: 30 },
    activeDays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
    maxPostsPer24h: 24,
  };

  // 120m gap at 2pm PT -> no false alarm under 150m threshold
  const jitter = evaluatePublishStall({
    ledgerEntries: [{ status: 'published', publishedAt: '2026-12-29T20:00:00.000Z' }],
    scheduleConfig,
    now: new Date('2026-12-29T22:00:00.000Z'),
  });
  assert.equal(jitter.stalled, false);
  assert.equal(jitter.thresholdMin, 150);

  // 180m gap at 2pm PT -> real stall detected
  const outage = evaluatePublishStall({
    ledgerEntries: [{ status: 'published', publishedAt: '2026-12-29T19:00:00.000Z' }],
    scheduleConfig,
    now: new Date('2026-12-29T22:00:00.000Z'),
  });
  assert.equal(outage.stalled, true);
  assert.equal(outage.minutesSinceLastPublish, 180);
});
