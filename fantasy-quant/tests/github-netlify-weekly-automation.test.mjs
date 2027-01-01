import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const appRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(appRoot, '..');
const require = createRequire(import.meta.url);

test('root GitHub Actions workflow exists at repo root with safe schedule-only triggers', () => {
  const workflowPath = path.join(repoRoot, '.github/workflows/fantasy-quant-weekly-autopilot.yml');
  assert.ok(fs.existsSync(workflowPath), 'Root workflow file must exist');
  const yml = fs.readFileSync(workflowPath, 'utf8');

  assert.ok(yml.includes('schedule:'), 'Workflow must define cron schedule');
  assert.ok(yml.includes('workflow_dispatch:'), 'Workflow must support workflow_dispatch');
  assert.ok(!/^\s*push:/m.test(yml), 'Workflow must NOT trigger on push');
  assert.ok(!/^\s*pull_request:/m.test(yml), 'Workflow must NOT trigger on pull_request');
  assert.ok(
    yml.includes('node fantasy-quant/scripts/run-weekly-nfl-autopilot.mjs'),
    'Workflow must run standalone autopilot script'
  );
  assert.ok(yml.includes('[skip ci]'), 'Automated snapshot commits must include [skip ci]');

  const requiredCrons = [
    '0 11 * * 1',
    '30 5 * * 2',
    '0 12 * * 2',
    '0 15 * * 2',
    '0 15 * * 0,1,3,4,5,6',
    '30 21 * * 0,1,3,4,5,6',
    '30 16,19 * * 0',
    '45 23 * * 0,1,4,6',
  ];
  for (const cron of requiredCrons) {
    assert.ok(yml.includes(cron), `Workflow must include cron schedule: ${cron}`);
  }
});

test('root netlify.toml registers fantasy-quant-weekly-cron scheduled function', () => {
  const netlifyToml = fs.readFileSync(path.join(repoRoot, 'netlify.toml'), 'utf8');
  assert.ok(
    netlifyToml.includes('[functions."fantasy-quant-weekly-cron"]'),
    'netlify.toml must register [functions."fantasy-quant-weekly-cron"]'
  );
  assert.ok(
    netlifyToml.includes('schedule = "*/30 * * * *"'),
    'netlify.toml must configure 30-minute schedule'
  );
});

test('resolveFantasyQuantDispatchWindow maps all 6 ET windows and skips off-window times', () => {
  const { resolveFantasyQuantDispatchWindow } = require(
    path.join(repoRoot, 'netlify/functions/fantasy-quant-weekly-cron.js')
  );

  // December 2026 is EST (UTC-5)
  const cases = [
    { iso: '2026-12-28T11:00:00Z', dispatch: true, mode: 'post_game_sunday', label: 'Mon 06:00 ET' },
    { iso: '2026-12-29T05:30:00Z', dispatch: true, mode: 'post_game_mnf_final', label: 'Tue 00:30 ET' },
    { iso: '2026-12-29T12:00:00Z', dispatch: true, mode: 'post_game_mnf_final', label: 'Tue 07:00 ET' },
    { iso: '2026-12-29T15:00:00Z', dispatch: true, mode: 'upcoming_week_formulate', label: 'Tue 10:00 ET' },
    { iso: '2026-12-30T15:00:00Z', dispatch: true, mode: 'daily_delta_refresh', label: 'Wed 10:00 ET' },
    { iso: '2026-12-30T21:30:00Z', dispatch: true, mode: 'daily_delta_refresh', label: 'Wed 16:30 ET' },
    { iso: '2026-12-27T16:30:00Z', dispatch: true, mode: 'pre_kickoff_refresh', label: 'Sun 11:30 ET' },
    { iso: '2026-12-24T23:30:00Z', dispatch: true, mode: 'pre_kickoff_refresh', label: 'Thu 18:30 ET' },
    { iso: '2026-12-30T08:00:00Z', dispatch: false, mode: null, label: 'Wed 03:00 ET off-window' },
  ];

  for (const tc of cases) {
    const res = resolveFantasyQuantDispatchWindow(new Date(tc.iso));
    assert.equal(res.dispatch, tc.dispatch, `${tc.label}: unexpected dispatch=${res.dispatch}`);
    assert.equal(res.mode, tc.mode, `${tc.label}: unexpected mode=${res.mode}`);
  }
});

test('run-weekly-nfl-autopilot.mjs runs cleanly in --dry-run --offline mode', () => {
  const scriptPath = path.join(appRoot, 'scripts/run-weekly-nfl-autopilot.mjs');
  const raw = execFileSync(
    process.execPath,
    [scriptPath, '--mode=daily_delta_refresh', '--dry-run', '--offline'],
    { encoding: 'utf8' }
  );
  const parsed = JSON.parse(raw);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.dryRun, true);
  assert.equal(parsed.offline, true);
  assert.equal(parsed.wroteSnapshot, false);
  assert.equal(typeof parsed.sealedPreGameHash, 'string');
  assert.ok(parsed.sealedPreGameHash.length >= 8);
  assert.equal(typeof parsed.deltaCounts.injuryAndRoster, 'number');
  assert.equal(typeof parsed.deltaCounts.vegasLines, 'number');
  assert.equal(typeof parsed.deltaCounts.fantasyPlatforms, 'number');
  assert.equal(typeof parsed.deltaCounts.internalProjections, 'number');
});
