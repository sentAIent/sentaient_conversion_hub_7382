import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MATRIX_ROOT = path.resolve(__dirname, '..');

test('Matrix required store & web files exist', () => {
  const required = [
    'package.json',
    'index.html',
    'capacitor.config.json',
    'ios/App/App/Info.plist',
    'ios/App/App/PrivacyInfo.xcprivacy',
    'android/variables.gradle',
    'android/app/build.gradle',
    'android/app/src/main/AndroidManifest.xml',
    'fastlane/Fastfile',
    'public/manifest.json',
    'public/robots.txt',
    'public/sitemap.xml',
    'public/llms.txt',
    'public/privacy.html',
    'public/tos.html',
    'public/.well-known/apple-app-site-association',
    'public/.well-known/assetlinks.json',
    'supabase/migrations/001_matrix_schema.sql',
  ];
  for (const rel of required) {
    assert.equal(fs.existsSync(path.join(MATRIX_ROOT, rel)), true, `Missing ${rel}`);
  }
});

test('Android variables.gradle targets SDK 36 and 16KB page alignment is enabled', () => {
  const vars = fs.readFileSync(path.join(MATRIX_ROOT, 'android/variables.gradle'), 'utf8');
  assert.match(vars, /targetSdkVersion\s*=\s*36/);
  const buildGradle = fs.readFileSync(path.join(MATRIX_ROOT, 'android/app/build.gradle'), 'utf8');
  assert.match(buildGradle, /useLegacyPackaging\s*=\s*false/);
  assert.match(buildGradle, /minifyEnabled\s+true/);
});

test('Competitive Category Benchmark covers all 15 targets with top competitors and 10 SOTA checks each', async () => {
  const { CATEGORY_BENCHMARKS, evaluateCategoryBenchmark } = await import('../server/categoryBenchmarks.mjs');
  const expectedIds = [
    'sentaient-web', 'matrix', 'autopilot', 'fantasy-quant', 'pyramid',
    'liquid', 'contango', 'icebreaker', 'maya', 'legaleagle',
    'lightspeed', 'sphinx', 'elevate', 'mindwave', 'interstellar',
  ];
  for (const id of expectedIds) {
    assert.ok(CATEGORY_BENCHMARKS[id], `Missing benchmark definition for ${id}`);
    assert.ok(CATEGORY_BENCHMARKS[id].competitors.length >= 4, `${id} should list >= 4 top category competitors`);
    assert.equal(CATEGORY_BENCHMARKS[id].checks.length, 10, `${id} should have 10 competitive benchmark checks`);
  }

  const matrixPkg = JSON.parse(fs.readFileSync(path.join(MATRIX_ROOT, 'package.json'), 'utf8'));
  const matrixDeps = { ...matrixPkg.dependencies, ...matrixPkg.devDependencies };
  const section = evaluateCategoryBenchmark({
    targetId: 'matrix',
    baseDir: [MATRIX_ROOT],
    srcDir: [path.join(MATRIX_ROOT, 'src')],
    pubDir: [path.join(MATRIX_ROOT, 'public')],
    deps: matrixDeps,
    scanDirText: (dirs, pattern) => {
      for (const dir of dirs) {
        const stack = [dir];
        while (stack.length) {
          const cur = stack.pop();
          for (const ent of fs.readdirSync(cur, { withFileTypes: true })) {
            const full = path.join(cur, ent.name);
            if (ent.isDirectory() && ent.name !== 'node_modules' && ent.name !== 'dist') stack.push(full);
            else if (ent.isFile() && /\.(jsx?|tsx?|json|md|sql)$/.test(ent.name)) {
              if (pattern.test(fs.readFileSync(full, 'utf8'))) return path.relative(MATRIX_ROOT, full);
            }
          }
        }
      }
      return false;
    },
    findFirstExisting: (dirs, rels) => {
      for (const d of dirs) {
        for (const r of rels) {
          const full = path.join(d, r);
          if (fs.existsSync(full)) return { rel: r, full };
        }
      }
      return null;
    },
  });

  assert.equal(section.id, 'competitive_benchmark');
  assert.equal(section.items.length, 10);
  const failed = section.items.filter((i) => !i.done);
  assert.equal(failed.length, 0, `Matrix failed competitive checks: ${failed.map((f) => f.label).join(', ')}`);
});

test('Stripe Price & Checkout Manager maintains full catalog, persists price updates, and builds valid Stripe Checkout payloads', async () => {
  const { getDefaultCatalog, buildCheckoutSessionPayload } = await import('../server/stripeManager.mjs');
  const catalog = getDefaultCatalog();

  // Must cover consulting plans, role stacks, credit packs, subscriptions, and all 14 apps
  for (const requiredKey of [
    'aiReadinessAudit', 'aiImplementationStarter', 'aiImplementationPro', 'enterpriseMonthly',
    'stack_real_estate', 'stack_quant_finance', 'stack_autonomous_founder', 'stack_enterprise_infra', 'stack_peak_human',
    'thruster', 'antigravity', 'warp', 'hyperdrive', 'lightspeed', 'eventHorizon', 'singularity',
    'proPilotMonthly', 'aiCompanionMonthly', 'app_matrix_pro', 'app_fantasy_quant_pro', 'app_pyramid_pro', 'app_liquid_pro',
  ]) {
    assert.ok(catalog[requiredKey], `Missing SKU ${requiredKey} in Stripe catalog`);
    assert.equal(typeof catalog[requiredKey].price, 'number');
    assert.ok(catalog[requiredKey].price > 0);
  }

  // Unsynced SKU uses inline Stripe price_data with exact cents
  const payload1 = buildCheckoutSessionPayload(
    { productKey: 'aiReadinessAudit', clientReferenceId: 'user_123', metadata: { source: 'test' } },
    catalog,
    'https://sentaient.com'
  );
  assert.equal(payload1.mode, 'payment');
  assert.equal(payload1.line_items[0].price_data.unit_amount, 99700);
  assert.ok(payload1.success_url.includes('{CHECKOUT_SESSION_ID}'));

  // Synced SKU with stripePriceId and needsStripeSync=false uses stripePriceId directly
  const syncedCatalog = {
    ...catalog,
    enterpriseMonthly: {
      ...catalog.enterpriseMonthly,
      stripePriceId: 'price_1RealSyncedTestId',
      needsStripeSync: false,
    },
  };
  const payload2 = buildCheckoutSessionPayload(
    { productKey: 'enterpriseMonthly' },
    syncedCatalog,
    'https://sentaient.com'
  );
  assert.equal(payload2.mode, 'subscription');
  assert.equal(payload2.line_items[0].price, 'price_1RealSyncedTestId');

  // Dynamic custom amount (e.g., StackBuilder team-size multiplier or Pyramid Order tier)
  const payload3 = buildCheckoutSessionPayload(
    { name: 'Custom Stack Bundle', amountDollars: 2390, mode: 'subscription', interval: 'month' },
    catalog,
    'https://sentaient.com'
  );
  assert.equal(payload3.mode, 'subscription');
  assert.equal(payload3.line_items[0].price_data.unit_amount, 239000);
  assert.equal(payload3.line_items[0].price_data.recurring.interval, 'month');
});

test('Multi-client portfolio registry & selective targetIds subset rescan work accurately', async () => {
  const { getDefaultClients } = await import('../server/clientWorkspaces.mjs');
  const { evaluatePortfolio } = await import('../server/index.mjs');

  const clients = getDefaultClients();
  assert.ok(clients.sentaient);
  assert.equal(clients.sentaient.name, 'sentAIent');
  assert.equal(clients.sentaient.targets.length, 15);

  // Selective subset scan: only scan matrix and fantasy-quant
  const subset = await evaluatePortfolio({
    clientId: 'sentaient',
    targetIds: ['matrix', 'fantasy-quant'],
    scanSource: 'local',
  });
  assert.equal(subset.clientId, 'sentaient');
  assert.equal(subset.clientName, 'sentAIent');
  assert.equal(subset.scanSource, 'local');
  assert.equal(subset.apps.length, 2);
  assert.deepEqual(subset.apps.map((a) => a.id), ['matrix', 'fantasy-quant']);
  assert.equal(subset.availableTargets.length, 15);
});

test('GitHub Scanner parses repo URLs, maps sentAIent repos, and exposes dual-mode GitHub/Local target configs', async () => {
  const { parseGitHubSlug, matchRepoNameToTargetId } = await import('../server/githubScanner.mjs');
  const { getDefaultClients } = await import('../server/clientWorkspaces.mjs');

  assert.deepEqual(parseGitHubSlug('https://github.com/sentAIent/sentaient_conversion_hub_7382.git'), {
    owner: 'sentAIent',
    repo: 'sentaient_conversion_hub_7382',
  });
  assert.deepEqual(parseGitHubSlug('git@github.com:sentAIent/snowboarders-paradise.git'), {
    owner: 'sentAIent',
    repo: 'snowboarders-paradise',
  });
  assert.deepEqual(parseGitHubSlug('sentAIent/sphinx'), {
    owner: 'sentAIent',
    repo: 'sphinx',
  });

  assert.equal(matchRepoNameToTargetId('snowboarders-paradise'), 'elevate');
  assert.equal(matchRepoNameToTargetId('finance_app'), 'liquid');
  assert.equal(matchRepoNameToTargetId('autopilot'), 'autopilot');
  assert.equal(matchRepoNameToTargetId('legaleagle'), 'legaleagle');

  const clients = getDefaultClients();
  for (const t of clients.sentaient.targets) {
    assert.ok(t.githubRepo, `Target ${t.id} should include a default githubRepo`);
  }
});

test('Git Forensics & Self-Healing Engineering Agent audits commit history, verifies collision shield, and passes hygiene checks', async () => {
  const workspaceRoot = path.resolve(MATRIX_ROOT, '..');
  const { analyzeGitForensics } = await import('../server/gitForensicsAgent.mjs');
  const report = analyzeGitForensics(workspaceRoot, { depth: 12 });

  assert.equal(report.ok, true);
  assert.ok(report.scannedCommits >= 5);
  assert.equal(report.totalPendingFiles, 0, `Expected 0 un-restored clobbered files, got ${report.totalPendingFiles}`);
  assert.equal(report.engineeringChecks.length, 6);
  for (const chk of report.engineeringChecks) {
    assert.equal(chk.passed, true, `Engineering check failed: ${chk.label} — ${chk.detail}`);
  }
});

test('Competitive Intelligence covers all 15 verticals with full pricing tiers, TCO models, and 16-row feature matrices', async () => {
  const { getCompetitiveIntelligence } = await import('../server/competitiveIntelligence.mjs');
  const intel = getCompetitiveIntelligence();

  assert.equal(intel.totalVerticals, 15);
  assert.ok(intel.totalTrackedCompetitors >= 50, `Expected >=50 tracked rivals, got ${intel.totalTrackedCompetitors}`);

  for (const v of intel.verticals) {
    assert.ok(v.proMonthlyPrice > 0, `Vertical ${v.id} missing live Pro price`);
    assert.ok(v.premiumMonthlyPrice > v.proMonthlyPrice, `Vertical ${v.id} Premium must exceed Pro`);
    assert.ok(v.enterpriseMonthlyPrice > v.premiumMonthlyPrice, `Vertical ${v.id} Enterprise must exceed Premium`);
    assert.equal(v.ourTiers.length, 4, `Vertical ${v.id} should expose 4 standalone single-app tiers (Free, Pro, Premium, Enterprise)`);
    assert.equal(v.ourBundles.length, 2, `Vertical ${v.id} should expose 2 separate bundle options`);
    assert.ok(v.ourBundles[0].appCount >= 2 && v.ourBundles[0].appCount <= 3, `Bundle 1 on ${v.id} must have 2-3 apps`);
    assert.ok(v.ourBundles[1].appCount >= 3 && v.ourBundles[1].appCount <= 4, `Bundle 2 on ${v.id} must have 3-4 apps`);
    assert.ok(v.ourBundles[0].rawPrice < v.ourBundles[0].standaloneSum, `Bundle 1 on ${v.id} must discount standalone sum`);
    assert.ok(v.ourBundles[1].rawPrice < v.ourBundles[1].standaloneSum, `Bundle 2 on ${v.id} must discount standalone sum`);
    assert.ok(v.competitors.length >= 3, `Vertical ${v.id} should include >=3 competitors`);
    assert.equal(v.featureRows.length, 16, `Vertical ${v.id} should expose 16 feature matrix rows`);

    for (const c of v.competitors) {
      assert.ok(Array.isArray(c.tiers) && c.tiers.length >= 1, `Competitor ${c.name} missing pricing tiers`);
      assert.ok(c.winWedge, `Competitor ${c.name} missing winWedge`);
    }
  }
});

test('Deep Store Compliance (Mirza 18 checks + .app-review-readiness.json) and Intelligence Radar load cleanly', async () => {
  const { evaluatePortfolio } = await import('../server/index.mjs');
  const { ATTESTATION_DEFS } = await import('../server/storeComplianceDeepChecks.mjs');
  const { loadRadarState } = await import('../server/intelligenceRadar.mjs');

  assert.equal(ATTESTATION_DEFS.length, 9);
  const subset = await evaluatePortfolio({
    clientId: 'sentaient',
    targetIds: ['matrix'],
    scanSource: 'local',
  });
  const sec11 = subset.apps[0].sections.find((s) => s.id === 'mirza_deep_compliance');
  assert.ok(sec11, 'Expected Section 11 mirza_deep_compliance in evaluated app sections');
  assert.equal(sec11.items.length, 18, 'Section 11 should contain 9 code-scannable + 9 console attestation checks');
  assert.equal(subset.apps[0].totalCount, 99, 'Total checks per app should now be 99 (81 + 18)');
  assert.ok(subset.apps[0].doneCount >= 90, `Expected Matrix to pass >=90/99 checks, got ${subset.apps[0].doneCount}`);

  const radar = loadRadarState();
  assert.ok(Array.isArray(radar.deadlines) && radar.deadlines.length >= 10, 'Radar should track 2026-2027 regulatory deadlines');
});

test('Tier A Auto-Fix deterministically creates missing configs and upgrades Android SDK cleanly', async () => {
  const os = await import('node:os');
  const { runTierAAutoFix } = await import('../server/readinessAutoFixer.mjs');
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'matrix-autofix-'));
  try {
    const appDir = path.join(tmpRoot, 'demo-app');
    fs.mkdirSync(path.join(appDir, 'android'), { recursive: true });
    fs.mkdirSync(path.join(appDir, 'ios/App/App'), { recursive: true });
    fs.writeFileSync(path.join(appDir, 'package.json'), '{"name":"demo-app"}\n', 'utf8');
    fs.writeFileSync(
      path.join(appDir, 'android/variables.gradle'),
      'ext {\n  compileSdkVersion = 34\n  targetSdkVersion = 34\n}\n',
      'utf8'
    );

    const target = { id: 'demo-app', name: 'Demo App', dir: 'demo-app', url: 'https://demo.sentaient.com' };
    const first = runTierAAutoFix(target, tmpRoot);
    assert.equal(first.ok, true);
    assert.equal(first.summary.fixed, 9);
    assert.equal(fs.existsSync(path.join(appDir, 'public/robots.txt')), true);
    assert.equal(fs.existsSync(path.join(appDir, 'public/sitemap.xml')), true);
    assert.equal(fs.existsSync(path.join(appDir, 'public/llms.txt')), true);
    assert.equal(fs.existsSync(path.join(appDir, 'public/_headers')), true);
    assert.equal(fs.existsSync(path.join(appDir, 'public/.well-known/apple-app-site-association')), true);
    assert.equal(fs.existsSync(path.join(appDir, 'ios/App/App/PrivacyInfo.xcprivacy')), true);
    assert.equal(fs.existsSync(path.join(appDir, 'APP_STORE_REVIEW_NOTES.md')), true);
    assert.equal(fs.existsSync(path.join(appDir, '.app-review-readiness.json')), true);

    const gradleAfter = fs.readFileSync(path.join(appDir, 'android/variables.gradle'), 'utf8');
    assert.match(gradleAfter, /targetSdkVersion = 36/);
    assert.match(gradleAfter, /compileSdkVersion = 36/);

    const second = runTierAAutoFix(target, tmpRoot);
    assert.equal(second.ok, true);
    assert.equal(second.summary.fixed, 0, 'Second run should be idempotent');
    assert.equal(second.summary.alreadyOk, 9);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('Live HTTP API endpoints serve health, radar, competitive intelligence, and Tier A autofix dry-runs', async () => {
  const { PassThrough } = await import('node:stream');
  const { server } = await import('../server/index.mjs');

  async function invokeServer(method, urlPath, bodyObj = null) {
    const req = new PassThrough();
    req.method = method;
    req.url = urlPath;
    req.headers = { 'content-type': 'application/json', host: 'localhost:5176' };
    if (bodyObj !== null) {
      req.end(JSON.stringify(bodyObj));
    } else {
      req.end();
    }

    return new Promise((resolve) => {
      const chunks = [];
      const res = {
        statusCode: 200,
        headers: {},
        writeHead(code, hdrs = {}) {
          this.statusCode = code;
          Object.assign(this.headers, hdrs);
        },
        setHeader(k, v) {
          this.headers[k] = v;
        },
        end(data) {
          if (data) chunks.push(Buffer.isBuffer(data) ? data : Buffer.from(String(data)));
          const text = Buffer.concat(chunks).toString('utf8');
          resolve({ status: this.statusCode, json: () => JSON.parse(text), text });
        },
      };
      server.emit('request', req, res);
    });
  }

  const healthRes = await invokeServer('GET', '/api/matrix/health');
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.json().ok, true);

  const radarRes = await invokeServer('GET', '/api/matrix/radar');
  assert.equal(radarRes.status, 200);
  const radarJson = radarRes.json();
  assert.ok(Array.isArray(radarJson.deadlines) && radarJson.deadlines.length >= 10);

  const compRes = await invokeServer('GET', '/api/matrix/competitive-analysis');
  assert.equal(compRes.status, 200);
  assert.equal(compRes.json().totalVerticals, 15);

  const autofixRes = await invokeServer('POST', '/api/matrix/readiness/autofix', {
    clientId: 'sentaient',
    targetId: 'matrix',
    dryRun: true,
  });
  assert.equal(autofixRes.status, 200);
  const autofixJson = autofixRes.json();
  assert.equal(autofixJson.ok, true);
  assert.equal(autofixJson.dryRun, true);

  const batchRes = await invokeServer('POST', '/api/matrix/readiness/autofix-batch', {
    clientId: 'sentaient',
    targetIds: ['matrix'],
    dryRun: true,
  });
  assert.equal(batchRes.status, 200);
  const batchJson = batchRes.json();
  assert.equal(batchJson.ok, true);
  assert.equal(batchJson.dryRun, true);
  assert.equal(batchJson.summary.targetsProcessed, 1);

  const searchRes = await invokeServer('POST', '/api/matrix/workspace-search', {
    query: 'runTierAAutoFix',
    maxResults: 5,
  });
  assert.equal(searchRes.status, 200);
  const searchJson = searchRes.json();
  assert.equal(searchJson.ok, true);
  assert.ok(searchJson.totalMatches >= 1);

  const prPreviewRes = await invokeServer('POST', '/api/matrix/readiness/autofix-pr', {
    clientId: 'sentaient',
    targetId: 'matrix',
    dryRun: true,
  });
  assert.equal(prPreviewRes.status, 200);
  const prPreviewJson = prPreviewRes.json();
  assert.equal(prPreviewJson.ok, true);
  assert.equal(prPreviewJson.dryRun, true);
  assert.ok(Array.isArray(prPreviewJson.files) && prPreviewJson.files.length >= 6);
});

test('Remote GitHub PR Tier A mode supports dry-run planning and PR creation', async () => {
  const { createTierAGitHubPR } = await import('../server/readinessAutoFixer.mjs');
  const target = {
    id: 'demo-remote',
    name: 'Demo Remote',
    shortName: 'Demo',
    githubRepo: 'sentAIent/demo-remote',
    githubSubdir: '.',
    url: 'https://demo.sentaient.com',
  };

  const dry = await createTierAGitHubPR(target, { dryRun: true });
  assert.equal(dry.ok, true);
  assert.equal(dry.dryRun, true);
  assert.equal(dry.repo, 'sentAIent/demo-remote');
  assert.ok(dry.files.length >= 6);

  const calls = [];
  const mockFetch = async (url, opts = {}) => {
    calls.push({ url, method: opts.method || 'GET' });
    if (url.endsWith('/repos/sentAIent/demo-remote')) {
      return new Response(JSON.stringify({ default_branch: 'main' }), { status: 200 });
    }
    if (url.includes('/git/ref/heads/main')) {
      return new Response(JSON.stringify({ object: { sha: 'abc123' } }), { status: 200 });
    }
    if (url.endsWith('/git/refs') && opts.method === 'POST') {
      return new Response(JSON.stringify({ ref: 'refs/heads/matrix/tier-a' }), { status: 201 });
    }
    if (opts.method === 'PUT' && url.includes('/contents/')) {
      return new Response(JSON.stringify({ content: { sha: 'file123' } }), { status: 201 });
    }
    if (url.endsWith('/pulls') && opts.method === 'POST') {
      return new Response(JSON.stringify({ number: 42, html_url: 'https://github.com/sentAIent/demo-remote/pull/42' }), { status: 201 });
    }
    return new Response('{}', { status: 404 });
  };

  const created = await createTierAGitHubPR(target, { token: 'ghp_testtoken123', dryRun: false, fetchImpl: mockFetch });
  assert.equal(created.ok, true);
  assert.equal(created.prNumber, 42);
  assert.equal(created.prUrl, 'https://github.com/sentAIent/demo-remote/pull/42');
  assert.ok(created.filesCommitted.length >= 6);
  assert.ok(calls.some((c) => c.method === 'POST' && c.url.endsWith('/pulls')));
});
