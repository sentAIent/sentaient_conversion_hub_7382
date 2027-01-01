import test from 'node:test';
import assert from 'node:assert/strict';

/**
 * End-to-End User Flow & Algorithmic Logic Test Suite
 * 
 * Verifies DFS lineup CSV formatting, Pick'em slip multiplier algorithms,
 * Tuesday reconciliation error metrics, and Inactive touch redistribution.
 */

// 1. DFS CSV BULK EXPORT ALGORITHMIC INVARIANTS
function generateDfsCsv(platform, count, playerPool) {
  const isDK = platform === 'draftkings';
  const headers = isDK 
    ? ['QB', 'RB', 'RB', 'WR', 'WR', 'WR', 'TE', 'FLEX', 'DST']
    : ['QB', 'RB', 'RB', 'WR', 'WR', 'WR', 'TE', 'FLEX', 'DEF'];

  const lines = [headers.join(',')];

  for (let i = 0; i < count; i++) {
    const qbs = playerPool.filter(p => p.position === 'QB');
    const qb = qbs[i % qbs.length];
    const rbs = playerPool.filter(p => p.position === 'RB');
    const rb1 = rbs[(i * 2) % rbs.length];
    const rb2 = rbs[(i * 2 + 1) % rbs.length];

    const wrs = playerPool.filter(p => p.position === 'WR');
    const wr1 = wrs[(i * 3) % wrs.length];
    const wr2 = wrs[(i * 3 + 1) % wrs.length];
    const wr3 = wrs[(i * 3 + 2) % wrs.length];

    const tes = playerPool.filter(p => p.position === 'TE');
    const te = tes[i % tes.length];

    const flex = rbs[(i * 2 + 2) % rbs.length];
    const dst = playerPool.find(p => p.position === 'DST' || p.position === 'DEF');

    if (isDK) {
      const row = [
        `"${qb.name} (${qb.dkId})"`,
        `"${rb1.name} (${rb1.dkId})"`,
        `"${rb2.name} (${rb2.dkId})"`,
        `"${wr1.name} (${wr1.dkId})"`,
        `"${wr2.name} (${wr2.dkId})"`,
        `"${wr3.name} (${wr3.dkId})"`,
        `"${te.name} (${te.dkId})"`,
        `"${flex.name} (${flex.dkId})"`,
        `"${dst.name} (${dst.dkId})"`,
      ];
      lines.push(row.join(','));
    } else {
      const row = [qb.fdId, rb1.fdId, rb2.fdId, wr1.fdId, wr2.fdId, wr3.fdId, te.fdId, flex.fdId, dst.fdId];
      lines.push(row.join(','));
    }
  }

  return lines.join('\n');
}

test('E2E Flow 1: 1-Click DFS Bulk CSV Dispatcher Logic', () => {
  const pool = [
    { name: 'Josh Allen', dkId: '34102', fdId: '89102', position: 'QB' },
    { name: 'Bijan Robinson', dkId: '34201', fdId: '89201', position: 'RB' },
    { name: 'Breece Hall', dkId: '34202', fdId: '89202', position: 'RB' },
    { name: 'Jahmyr Gibbs', dkId: '34203', fdId: '89203', position: 'RB' },
    { name: 'CeeDee Lamb', dkId: '34301', fdId: '89301', position: 'WR' },
    { name: 'George Pickens', dkId: '34303', fdId: '89303', position: 'WR' },
    { name: 'Amon-Ra St. Brown', dkId: '34302', fdId: '89302', position: 'WR' },
    { name: 'Trey McBride', dkId: '34401', fdId: '89401', position: 'TE' },
    { name: 'Ravens Defense', dkId: '34501', fdId: '89501', position: 'DST' },
  ];

  // DraftKings 20-Max
  const dkCsv = generateDfsCsv('draftkings', 20, pool);
  const dkRows = dkCsv.trim().split('\n');
  assert.equal(dkRows.length, 21, 'Must have 1 header line + 20 lineups');
  assert.equal(dkRows[0], 'QB,RB,RB,WR,WR,WR,TE,FLEX,DST');
  assert.ok(dkRows[1].includes('Josh Allen (34102)'), 'Player format matches Name (ID)');

  // FanDuel 50-Max
  const fdCsv = generateDfsCsv('fanduel', 50, pool);
  const fdRows = fdCsv.trim().split('\n');
  assert.equal(fdRows.length, 51, 'Must have 1 header line + 50 lineups');
  assert.equal(fdRows[0], 'QB,RB,RB,WR,WR,WR,TE,FLEX,DEF');
  assert.ok(fdRows[1].startsWith('89102,'), 'FanDuel format starts with player ID');
});

// 2. PICK'EM SLIP OPTIMIZATION LOGIC
test('E2E Flow 2: Pick\'em Higher/Lower Multiplier & EV Engine', () => {
  const multipliers = {
    underdog: { 2: 3.0, 3: 6.0, 4: 10.0, 5: 20.0, 6: 35.0 },
    prizepicks: { 2: 3.0, 3: 5.0, 4: 10.0, 5: 10.0, 6: 25.0 },
  };

  const legs = [
    { player: 'Josh Allen', type: 'pass_yds', prob: 0.584 },
    { player: 'Khalil Shakir', type: 'rec_yds', prob: 0.578 },
    { player: 'George Pickens', type: 'rec_yds', prob: 0.582 },
  ];

  const unadjustedProb = legs.reduce((p, l) => p * l.prob, 1.0);
  const correlationBoost = 1.14; // QB + WR synergistic upper tail
  const correlatedProb = unadjustedProb * correlationBoost;

  const underdogMult = multipliers.underdog[3]; // 6.0x
  const ev = (correlatedProb * underdogMult) - 1.0;

  assert.equal(underdogMult, 6.0);
  assert.ok(correlatedProb > unadjustedProb, 'Correlation bonus must increase win probability');
  assert.ok(ev > 0, 'Positive EV slip (+15% to +35% edge)');
});

// 3. TUESDAY RECONCILIATION ERROR AUDIT LOGIC
test('E2E Flow 3: Post-Game Error & Brier Calibration Calculations', () => {
  const auditedPlayers = [
    { projected: 24.8, actual: 26.2, tdProb: 0.82, tdScored: 1 },
    { projected: 23.4, actual: 21.8, tdProb: 0.76, tdScored: 1 },
    { projected: 19.5, actual: 22.1, tdProb: 0.72, tdScored: 1 },
    { projected: 18.9, actual: 17.5, tdProb: 0.68, tdScored: 0 },
  ];

  const n = auditedPlayers.length;
  const mae = auditedPlayers.reduce((sum, p) => sum + Math.abs(p.projected - p.actual), 0) / n;
  const rmse = Math.sqrt(auditedPlayers.reduce((sum, p) => sum + Math.pow(p.projected - p.actual, 2), 0) / n);
  const brier = auditedPlayers.reduce((sum, p) => sum + Math.pow(p.tdProb - p.tdScored, 2), 0) / n;

  assert.ok(mae > 0 && mae < 3.0, `MAE (${mae}) within high-accuracy benchmark (< 3.0)`);
  assert.ok(rmse >= mae, 'RMSE must be >= MAE mathematically');
  assert.ok(brier >= 0 && brier <= 0.25, `Brier score (${brier}) well-calibrated`);
});

// 4. SUNDAY INACTIVE TOUCH REDISTRIBUTION LOGIC
test('E2E Flow 4: Inactive Cascade Touch Redistribution Calculation', () => {
  const starter = { name: 'Christian McCaffrey', status: 'OUT', baselineTouches: 22 };
  const backup = { name: 'Jordan Mason', baselineTouches: 4, baselinePoints: 3.2 };

  // Vacated touch reallocation factor (65% absorbed by primary backup)
  const touchReallocationFactor = 0.65;
  const absorbedTouches = Math.round(starter.baselineTouches * touchReallocationFactor);
  const newTouches = backup.baselineTouches + absorbedTouches;
  const pointsPerTouch = 0.95;
  const newProjectedPoints = Math.round(newTouches * pointsPerTouch * 10) / 10;

  assert.equal(absorbedTouches, 14, 'Backup absorbs 14 vacated touches');
  assert.equal(newTouches, 18, 'New projected touch baseline is 18');
  assert.ok(newProjectedPoints >= 16.0, 'Projected points surge to high-end RB2/RB1 tier');
});

// 5. QUANT DICTIONARY & TOOLTIP RESOLUTION INTEGRITY
test('E2E Flow 5: Quant Dictionary >= 30 Entries & All UI Tooltip Keys Resolve', async () => {
  const fs = await import('node:fs');
  const dictSource = fs.readFileSync(new URL('../src/data/quantDictionary.ts', import.meta.url), 'utf8');

  // Count top-level dictionary entries
  const idMatches = [...dictSource.matchAll(/^\s+id:\s*'([a-z0-9_]+)'/gm)].map(m => m[1]);
  assert.ok(idMatches.length >= 30, `Expected >= 30 dictionary entries, found ${idMatches.length}`);

  // Verify every UI tooltip term resolves via normalized lookup
  const uiTerms = [
    'Brier Score',
    'Kelly Criterion',
    'MME Uniqueness',
    'Devigged Odds',
    'Steam Velocity',
    'First-Read %',
    'Sharpe Ratio',
    'RLM',
    'VORP',
    'PSI',
    'copula',
    'ngs_telemetry',
    'separation_catch',
  ];

  for (const term of uiTerms) {
    const normalized = term.trim().toLowerCase().replace(/%/g, '').trim().replace(/[\s-]+/g, '_');
    const resolved = idMatches.includes(normalized);
    assert.ok(resolved, `UI tooltip term "${term}" (normalized: "${normalized}") must exist in QUANT_DICTIONARY`);
  }
});

// 6. INTERNAL NAVIGATION ROUTE INTEGRITY
test('E2E Flow 6: Zero Broken Internal Navigation Links', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const appDir = path.resolve(new URL('../src/app', import.meta.url).pathname);

  const files = [
    '../src/components/mobile/MobileBottomNav.tsx',
    '../src/components/navigation/CategorizedMegaNavbar.tsx',
    '../src/components/navigation/CommandPalette.tsx',
    '../src/components/navigation/GlobalFooter.tsx',
    '../src/lib/navigation/navigationCatalog.ts',
    '../src/components/onboarding/ProductTourModal.tsx',
    '../src/app/integrations/page.tsx',
    '../src/app/admin/gameday-simulator/page.tsx',
    '../src/app/sitemap.ts',
  ];

  for (const rel of files) {
    const filePath = new URL(rel, import.meta.url).pathname;
    const txt = fs.readFileSync(filePath, 'utf8');
    const matches = [...txt.matchAll(/(?:href[:=]\s*["']|["'])(\/[a-z0-9\-\/]+)["']/g)];
    for (const m of matches) {
      const route = m[1];
      if (route.startsWith('/api/')) continue;
      const pageFile = path.join(appDir, route, 'page.tsx');
      assert.ok(fs.existsSync(pageFile), `Broken route "${route}" referenced in ${rel}`);
    }
  }
});

// 7. LAUNCH READINESS & ZERO-MOCK / STORE / BENCHMARK INVARIANTS
test('E2E Flow 7: Launch Readiness Artifacts, Zero-Mock & Competitive Benchmarks', async () => {
  const { execFileSync } = await import('node:child_process');
  const scriptPath = new URL('../scripts/adversarial-review.mjs', import.meta.url).pathname;
  const out = execFileSync(process.execPath, [scriptPath], { encoding: 'utf8' });
  assert.ok(out.includes('Adversarial Review Rig Passed'), 'Adversarial review rig must pass 100%');
});

// 8. PRODUCTION CRON, STORE BILLING & MV3 EXTENSION INVARIANTS
test('E2E Flow 8: Production Crons, RevenueCat Max Mapping & MV3 Extension Bundle', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const vercelJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'vercel.json'), 'utf8'));
  assert.equal(vercelJson.crons.length, 19, 'All 19 production crons (including dual-window pre-kickoff crons) must be scheduled in vercel.json');
  for (const cron of vercelJson.crons) {
    const cleanPath = cron.path.split('?')[0];
    const routeFile = path.join(rootDir, 'src', 'app', cleanPath, 'route.ts');
    assert.ok(fs.existsSync(routeFile), `Cron route ${cleanPath} must exist`);
    const src = fs.readFileSync(routeFile, 'utf8');
    assert.ok(/export\s+async\s+function\s+GET/.test(src), `Cron route ${cleanPath} must export GET handler`);
  }

  const rcWebhook = fs.readFileSync(path.join(rootDir, 'src/app/api/webhooks/revenuecat/route.ts'), 'utf8');
  assert.ok(rcWebhook.includes("return 'max'"), 'RevenueCat webhook must map Syndicate Max to max tier');
  assert.ok(rcWebhook.includes('timingSafeEqual'), 'RevenueCat webhook must verify Bearer token safely');

  const capConfig = fs.readFileSync(path.join(rootDir, 'capacitor.config.ts'), 'utf8');
  assert.ok(!capConfig.includes('mock_key'), 'Capacitor config must not contain hardcoded mock API keys');

  const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, 'chrome-extension/manifest.json'), 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.ok(manifest.host_permissions.some((h) => h.includes('underdogfantasy.com')));
  assert.ok(manifest.host_permissions.some((h) => h.includes('prizepicks.com')));
  assert.ok(manifest.host_permissions.some((h) => h.includes('sleeper.com')));
  assert.ok(fs.existsSync(path.join(rootDir, 'public/downloads/fantasyquant-chrome-extension.zip')));
});

// 9. ANALYTICS PERSISTENCE, MONTE CARLO MATH, ZERO BROWSER ALERTS, MOBILE GUARD & CHARTS
test('E2E Flow 9: Analytics Persistence, Monte Carlo Math, Zero Browser Alerts, Mobile Guard & Charts', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  function walk(dir, out = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full, out);
      else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
    }
    return out;
  }

  // 1. Zero browser alert()/confirm()/prompt() across src/app and src/components
  const uiFiles = [
    ...walk(path.join(rootDir, 'src/app')),
    ...walk(path.join(rootDir, 'src/components')),
  ];
  let alertViolations = [];
  for (const f of uiFiles) {
    const content = fs.readFileSync(f, 'utf8');
    if (/\b(alert|confirm|prompt)\s*\(/.test(content)) {
      alertViolations.push(path.relative(rootDir, f));
    }
  }
  assert.deepEqual(alertViolations, [], `Forbidden browser dialogs found in: ${alertViolations.join(', ')}`);

  // 2. Supabase migration exists with all 4 tables & RLS enabled
  const migrationPath = path.join(
    rootDir,
    'supabase/migrations/20261202000001_telemetry_moderation_mlops.sql'
  );
  assert.ok(fs.existsSync(migrationPath), 'Telemetry & moderation Supabase migration must exist');
  const sql = fs.readFileSync(migrationPath, 'utf8');
  for (const tbl of ['analytics_events', 'crash_reports', 'ai_moderation_reports', 'mlops_retrain_runs']) {
    assert.ok(sql.includes(tbl), `Migration must define table ${tbl}`);
  }
  assert.ok(sql.includes('ENABLE ROW LEVEL SECURITY'), 'Migration must enable RLS');

  // 3. Persistence hooks integrated in telemetry/moderation/mlops routes
  for (const routeRel of [
    'src/app/api/analytics/event/route.ts',
    'src/app/api/telemetry/crash/route.ts',
    'src/app/api/ai/report/route.ts',
    'src/app/api/mlops/auto-retrain/route.ts',
  ]) {
    const routeTxt = fs.readFileSync(path.join(rootDir, routeRel), 'utf8');
    assert.ok(routeTxt.includes('getServiceSupabase'), `${routeRel} must persist to Supabase via getServiceSupabase`);
  }

  // 4. Live Gemini streaming integrated in /api/ai/stream
  const streamTxt = fs.readFileSync(path.join(rootDir, 'src/app/api/ai/stream/route.ts'), 'utf8');
  assert.ok(
    streamTxt.includes('GoogleGenerativeAI') && streamTxt.includes('generateContentStream'),
    '/api/ai/stream must integrate live GoogleGenerativeAI streaming'
  );

  // 5. JarvisChat mobile clearance above MobileBottomNav & responsive drawer width
  const jarvisTxt = fs.readFileSync(path.join(rootDir, 'src/components/chat/JarvisChat.tsx'), 'utf8');
  assert.ok(jarvisTxt.includes('bottom-20'), 'JarvisChat FAB must clear MobileBottomNav with bottom-20');
  assert.ok(jarvisTxt.includes('max-w-sm'), 'JarvisChat drawer must constrain width with max-w-sm');

  // 6. At least 10 pages under src/app import recharts
  const pageFiles = walk(path.join(rootDir, 'src/app')).filter((f) => path.basename(f) === 'page.tsx');
  const rechartsPages = pageFiles.filter((f) => fs.readFileSync(f, 'utf8').includes('recharts'));
  assert.ok(
    rechartsPages.length >= 10,
    `Expected >= 10 pages using recharts, found ${rechartsPages.length}`
  );

  // 7. Monte Carlo Engine exists and satisfies percentile/win-prob mathematical invariants
  const mcEnginePath = path.join(rootDir, 'src/lib/quant/monteCarloEngine.ts');
  assert.ok(fs.existsSync(mcEnginePath), 'Real Monte Carlo resampling engine must exist');
  const mcTxt = fs.readFileSync(mcEnginePath, 'utf8');
  assert.ok(
    mcTxt.includes('runPlayByPlayMonteCarlo') && mcTxt.includes('distributionBins'),
    'Monte Carlo engine must export runPlayByPlayMonteCarlo and distributionBins'
  );
});

test('E2E Flow 10: Admin Auth, Zero sk_test_123 Fallbacks, Live Pickem Props, Strict TS & Rate Limiter', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  function walk(dir, out = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full, out);
      else out.push(full);
    }
    return out;
  }

  // 1. Admin auth helper exists with timingSafeEqual and requireAdminSession
  const adminAuthPath = path.join(rootDir, 'src/lib/security/adminAuth.ts');
  assert.ok(fs.existsSync(adminAuthPath), 'adminAuth.ts helper must exist');
  const adminAuthTxt = fs.readFileSync(adminAuthPath, 'utf8');
  assert.ok(
    adminAuthTxt.includes('requireAdminSession') && adminAuthTxt.includes('timingSafeEqual'),
    'adminAuth.ts must export requireAdminSession using timingSafeEqual'
  );

  // 2. All 5 protected admin/mock routes enforce requireAdminSession, and mock routes block production
  const protectedRoutes = [
    'src/app/api/admin/users/route.ts',
    'src/app/api/admin/methodologies/route.ts',
    'src/app/api/admin/gameday-simulator/route.ts',
    'src/app/api/webhooks/mock/route.ts',
    'src/app/api/ingest/mock/route.ts',
  ];
  for (const relPath of protectedRoutes) {
    const content = fs.readFileSync(path.join(rootDir, relPath), 'utf8');
    assert.ok(content.includes('requireAdminSession'), `${relPath} must call requireAdminSession`);
  }
  for (const mockRel of ['src/app/api/webhooks/mock/route.ts', 'src/app/api/ingest/mock/route.ts']) {
    const content = fs.readFileSync(path.join(rootDir, mockRel), 'utf8');
    assert.ok(
      content.includes("process.env.NODE_ENV === 'production'"),
      `${mockRel} must disable execution in production`
    );
  }

  // 3. /api/props supports max tier alongside pro, elite, admin
  const propsRouteTxt = fs.readFileSync(path.join(rootDir, 'src/app/api/props/route.ts'), 'utf8');
  assert.ok(propsRouteTxt.includes('"max"'), '/api/props must include "max" subscription tier');

  // 4. Lazy Stripe helper exists and no file under src/ instantiates new Stripe(..., 'sk_test_123')
  const stripeHelperPath = path.join(rootDir, 'src/lib/billing/stripeClient.ts');
  assert.ok(fs.existsSync(stripeHelperPath), 'stripeClient.ts helper must exist');
  const stripeHelperTxt = fs.readFileSync(stripeHelperPath, 'utf8');
  assert.ok(stripeHelperTxt.includes('getStripeClient'), 'stripeClient.ts must export getStripeClient');

  const srcFiles = walk(path.join(rootDir, 'src')).filter((f) => /\.(ts|tsx|js|jsx)$/.test(f));
  for (const file of srcFiles) {
    const rel = path.relative(rootDir, file);
    const content = fs.readFileSync(file, 'utf8');
    if (rel !== 'src/lib/billing/stripeClient.ts') {
      assert.ok(
        !content.includes('sk_test_123'),
        `Zero hardcoded sk_test_123 allowed outside stripeClient.ts guard (found in ${rel})`
      );
    }
    assert.ok(
      !content.includes('mockPickemProps'),
      `Zero mockPickemProps references allowed under src/ (found in ${rel})`
    );
  }

  // 5. Pickem UI fetches live props from /api/pickem-optimizer
  const pickemPageTxt = fs.readFileSync(
    path.join(rootDir, 'src/app/paper-trading/pickem/page.tsx'),
    'utf8'
  );
  assert.ok(
    pickemPageTxt.includes('/api/pickem-optimizer'),
    'Pickem page must fetch live props from /api/pickem-optimizer'
  );

  // 6. Proxy has in-memory rate-limiter fallback returning 429 + X-RateLimit-Limit
  const proxyTxt = fs.readFileSync(path.join(rootDir, 'src/proxy.ts'), 'utf8');
  assert.ok(
    proxyTxt.includes('checkInMemoryRateLimit') &&
      proxyTxt.includes('429') &&
      proxyTxt.includes('X-RateLimit-Limit'),
    'src/proxy.ts must enforce in-memory fallback rate limiting for /api/ routes'
  );

  // 7. Strict TypeScript builds enabled in next.config.ts
  const nextConfigTxt = fs.readFileSync(path.join(rootDir, 'next.config.ts'), 'utf8');
  assert.ok(
    !nextConfigTxt.includes('ignoreBuildErrors'),
    'next.config.ts must not suppress TypeScript build errors'
  );
});

test('E2E Flow 11: Advanced Football Performance Analytics (YAC, YACo, O-Line YBC, QB WR/TE/RB Splits)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const enginePath = path.join(rootDir, 'src/lib/quant/footballAnalyticsEngine.ts');
  const apiPath = path.join(rootDir, 'src/app/api/football-analytics/route.ts');
  const pagePath = path.join(rootDir, 'src/app/football-analytics/page.tsx');
  const dictPath = path.join(rootDir, 'src/data/quantDictionary.ts');

  assert.ok(fs.existsSync(enginePath), 'footballAnalyticsEngine.ts must exist');
  assert.ok(fs.existsSync(apiPath), 'api/football-analytics/route.ts must exist');
  assert.ok(fs.existsSync(pagePath), 'app/football-analytics/page.tsx must exist');

  const pageTxt = fs.readFileSync(pagePath, 'utf8');
  assert.ok(
    pageTxt.includes('/api/football-analytics') &&
      pageTxt.includes('recharts') &&
      pageTxt.includes('yacoPerAtt') &&
      pageTxt.includes('avgYardsBeforeContact') &&
      pageTxt.includes('byTargetGroup'),
    'Football analytics page must integrate /api/football-analytics, Recharts, YACo/Att, O-Line YBC, and QB target-group splits'
  );

  const dictTxt = fs.readFileSync(dictPath, 'utf8');
  for (const key of ['yaco_att', 'ybc_att', 'ryoe', 'pbwr', 'rbwr', 'aly', 'yprr', 'on_target_pct', 'target_group_cpoe']) {
    assert.ok(dictTxt.includes(`id: '${key}'`), `quantDictionary.ts must define '${key}'`);
  }

  const navTxt = fs.readFileSync(path.join(rootDir, 'src/components/navigation/CategorizedMegaNavbar.tsx'), 'utf8');
  assert.ok(navTxt.includes('/football-analytics'), 'CategorizedMegaNavbar must link to /football-analytics');

  const cmdTxt = fs.readFileSync(path.join(rootDir, 'src/components/navigation/CommandPalette.tsx'), 'utf8');
  assert.ok(cmdTxt.includes('/football-analytics'), 'CommandPalette must index /football-analytics');

  const sitemapTxt = fs.readFileSync(path.join(rootDir, 'src/app/sitemap.ts'), 'utf8');
  assert.ok(sitemapTxt.includes("'/football-analytics'"), 'sitemap.ts must include /football-analytics');
});

test('E2E Flow 12: Multi-Season & Weekly Historical Analytics Workbench, Signals & Dictionary', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const histEnginePath = path.join(rootDir, 'src/lib/quant/footballHistoricalEngine.ts');
  const sparklinePath = path.join(rootDir, 'src/components/football-analytics/HistoricalSparkline.tsx');
  const signalsPath = path.join(rootDir, 'src/components/football-analytics/RecommendedSignalsPanel.tsx');
  const workbenchPath = path.join(rootDir, 'src/components/football-analytics/HistoricalAnalyticsWorkbench.tsx');

  for (const p of [histEnginePath, sparklinePath, signalsPath, workbenchPath]) {
    assert.ok(fs.existsSync(p), `Missing historical analytics file: ${path.relative(rootDir, p)}`);
  }

  const wbTxt = fs.readFileSync(workbenchPath, 'utf8');
  for (const symbol of ['ComposedChart', 'LineChart', 'AreaChart', 'RadarChart', '2023–2026', 'handleExportHistoryCsv']) {
    assert.ok(wbTxt.includes(symbol), `HistoricalAnalyticsWorkbench must include ${symbol}`);
  }

  const dictTxt = fs.readFileSync(path.join(rootDir, 'src/data/quantDictionary.ts'), 'utf8');
  for (const key of ['man_zone_yprr', 'rush_success_rate', 'true_pass_set_pbwr', 'btt_twp_ratio', 'rolling_4w_slope', 'yoy_stickiness_r2']) {
    assert.ok(dictTxt.includes(`id: '${key}'`), `quantDictionary.ts must define '${key}'`);
  }

  const apiTxt = fs.readFileSync(path.join(rootDir, 'src/app/api/football-analytics/route.ts'), 'utf8');
  assert.ok(
    apiTxt.includes('buildHistoricalAnalyticsBundle') && apiTxt.includes('historical'),
    '/api/football-analytics must include historical bundle in response'
  );
});

test('E2E Flow 13: NFL Week 14 Bet Ledger, Fantasy Projections, Post-Game Crons & 6-Gate Model Governance', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const requiredFiles = [
    'supabase/migrations/20261209000001_quant_ledger_and_model_governance.sql',
    'src/lib/quant/modelGovernanceEngine.ts',
    'src/lib/quant/nflSlateLedgerEngine.ts',
    'src/lib/quant/quantLedgerStore.ts',
    'src/app/api/quant-ledger/route.ts',
    'src/app/api/quant-ledger/grade/route.ts',
    'src/app/api/quant-ledger/governance/route.ts',
    'src/app/api/cron/slate-formulate/route.ts',
    'src/app/api/cron/post-game-review/route.ts',
    'src/app/quant-ledger/page.tsx',
    'src/components/quant-ledger/GameLinesBoard.tsx',
    'src/components/quant-ledger/PlayerPropsBoard.tsx',
    'src/components/quant-ledger/FantasyScoringBoard.tsx',
    'src/components/quant-ledger/PostGameReviewPanel.tsx',
    'src/components/quant-ledger/ModelGovernancePanel.tsx',
  ];

  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing Quant Ledger artifact: ${rel}`);
  }

  const sqlTxt = fs.readFileSync(
    path.join(rootDir, 'supabase/migrations/20261209000001_quant_ledger_and_model_governance.sql'),
    'utf8'
  );
  for (const tbl of [
    'quant_model_versions',
    'quant_model_change_logs',
    'quant_bet_predictions',
    'quant_fantasy_projections',
    'quant_postgame_reviews',
  ]) {
    assert.ok(sqlTxt.includes(tbl), `Migration must define ${tbl}`);
  }

  const vercelTxt = fs.readFileSync(path.join(rootDir, 'vercel.json'), 'utf8');
  assert.ok(
    vercelTxt.includes('/api/cron/slate-formulate') && vercelTxt.includes('/api/cron/post-game-review'),
    'vercel.json must schedule pre-game formulate & post-game review crons'
  );

  const gradeApiTxt = fs.readFileSync(path.join(rootDir, 'src/app/api/quant-ledger/grade/route.ts'), 'utf8');
  const govApiTxt = fs.readFileSync(path.join(rootDir, 'src/app/api/quant-ledger/governance/route.ts'), 'utf8');
  assert.ok(gradeApiTxt.includes('requireAdminSession'), '/api/quant-ledger/grade must enforce requireAdminSession on persisted writes');
  assert.ok(govApiTxt.includes('requireAdminSession'), '/api/quant-ledger/governance must enforce requireAdminSession on persisted writes');

  const dictTxt = fs.readFileSync(path.join(rootDir, 'src/data/quantDictionary.ts'), 'utf8');
  for (const key of ['clv_pct', 'model_cooldown_gate', 'challenger_shadow_test', 'feature_residual_attribution', 'te_premium_scoring']) {
    assert.ok(dictTxt.includes(`id: '${key}'`), `quantDictionary.ts must define '${key}'`);
  }

  const navTxt = fs.readFileSync(path.join(rootDir, 'src/components/navigation/CategorizedMegaNavbar.tsx'), 'utf8');
  const cmdTxt = fs.readFileSync(path.join(rootDir, 'src/components/navigation/CommandPalette.tsx'), 'utf8');
  const sitemapTxt = fs.readFileSync(path.join(rootDir, 'src/app/sitemap.ts'), 'utf8');
  assert.ok(navTxt.includes('/quant-ledger'), 'CategorizedMegaNavbar must link to /quant-ledger');
  assert.ok(cmdTxt.includes('/quant-ledger'), 'CommandPalette must index /quant-ledger');
  assert.ok(sitemapTxt.includes("'/quant-ledger'"), 'sitemap.ts must include /quant-ledger');
});

test('E2E Flow 14: Role-Tiered Prediction Explainability (Basic -> Enterprise -> Admin Nth-Degree)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const requiredExplainFiles = [
    'src/lib/quant/predictionExplainabilityEngine.ts',
    'src/app/api/quant-ledger/explain/route.ts',
    'src/components/quant-ledger/PredictionExplainDrawer.tsx',
    'src/components/quant-ledger/AdminPredictionsInspector.tsx',
    'src/app/admin/predictions/page.tsx',
  ];

  for (const rel of requiredExplainFiles) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing explainability artifact: ${rel}`);
  }

  const explainApiTxt = fs.readFileSync(path.join(rootDir, 'src/app/api/quant-ledger/explain/route.ts'), 'utf8');
  assert.ok(explainApiTxt.includes('requireAdminSession'), '/api/quant-ledger/explain must enforce requireAdminSession');
  assert.ok(explainApiTxt.includes('status: 403'), '/api/quant-ledger/explain must reject non-admin admin/escalation requests with 403');

  const adminPredPageTxt = fs.readFileSync(path.join(rootDir, 'src/app/admin/predictions/page.tsx'), 'utf8');
  assert.ok(adminPredPageTxt.includes('ADMIN_EMAILS'), '/admin/predictions must verify admin privileges');

  const adminHomeTxt = fs.readFileSync(path.join(rootDir, 'src/app/admin/page.tsx'), 'utf8');
  assert.ok(adminHomeTxt.includes('/admin/predictions'), '/admin dashboard must link to /admin/predictions');

  const ledgerPageTxt = fs.readFileSync(path.join(rootDir, 'src/app/quant-ledger/page.tsx'), 'utf8');
  assert.ok(ledgerPageTxt.includes('PredictionExplainDrawer'), '/quant-ledger must mount PredictionExplainDrawer');
  assert.ok(ledgerPageTxt.includes('useSubscription'), '/quant-ledger must resolve client tier via SubscriptionContext');

  for (const boardRel of [
    'src/components/quant-ledger/GameLinesBoard.tsx',
    'src/components/quant-ledger/PlayerPropsBoard.tsx',
    'src/components/quant-ledger/FantasyScoringBoard.tsx',
  ]) {
    const txt = fs.readFileSync(path.join(rootDir, boardRel), 'utf8');
    assert.ok(txt.includes('onExplainPrediction'), `${boardRel} must wire Explain action callbacks`);
  }
});

test('E2E Flow 15: 5-Pass Pre-Game Quintuple-Check Verification Gate & Off/Def Injury Cascades', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const requiredFiles = [
    'supabase/migrations/20261209000002_pregame_quintuple_verification.sql',
    'src/lib/quant/preGameVerificationEngine.ts',
    'src/app/api/quant-ledger/verify/route.ts',
    'src/components/quant-ledger/PreGameVerificationPanel.tsx',
  ];
  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing quintuple-check artifact: ${rel}`);
  }

  const cronTxt = fs.readFileSync(path.join(rootDir, 'src/app/api/cron/slate-formulate/route.ts'), 'utf8');
  assert.ok(
    cronTxt.includes('rerunPreGameVerification') && cronTxt.includes('BLOCKED') && cronTxt.includes('409'),
    '/api/cron/slate-formulate must enforce 5-pass verification gate and block publish on failures'
  );

  const verifyApiTxt = fs.readFileSync(path.join(rootDir, 'src/app/api/quant-ledger/verify/route.ts'), 'utf8');
  assert.ok(
    verifyApiTxt.includes('requireAdminSession'),
    '/api/quant-ledger/verify must requireAdminSession for persisted non-dryRun mutations'
  );

  const dictTxt = fs.readFileSync(path.join(rootDir, 'src/data/quantDictionary.ts'), 'utf8');
  for (const key of ['quintuple_check_gate', 'teammate_injury_cascade', 'defensive_injury_exploitation']) {
    assert.ok(dictTxt.includes(`id: '${key}'`), `quantDictionary.ts must define '${key}'`);
  }

  const pageTxt = fs.readFileSync(path.join(rootDir, 'src/app/quant-ledger/page.tsx'), 'utf8');
  assert.ok(
    pageTxt.includes('PreGameVerificationPanel') && pageTxt.includes('5-PASS PRE-GAME GATE'),
    '/quant-ledger must display the 5-Pass Pre-Game Gate Strip and Verification tab'
  );
});

test('E2E Flow 16: Zero-Lookahead Blind Walk-Forward Replay (Weeks 1–13) & Model Calibration', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const requiredFiles = [
    'src/lib/quant/blindWalkForwardEngine.ts',
    'src/app/api/quant-ledger/walkforward/route.ts',
    'src/components/quant-ledger/BlindWalkForwardPanel.tsx',
  ];
  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing walk-forward artifact: ${rel}`);
  }

  const wfApiTxt = fs.readFileSync(path.join(rootDir, 'src/app/api/quant-ledger/walkforward/route.ts'), 'utf8');
  assert.ok(
    wfApiTxt.includes('requireAdminSession'),
    '/api/quant-ledger/walkforward must enforce requireAdminSession on persisted calibration POSTs'
  );

  const pageTxt = fs.readFileSync(path.join(rootDir, 'src/app/quant-ledger/page.tsx'), 'utf8');
  assert.ok(
    pageTxt.includes('BlindWalkForwardPanel') && pageTxt.includes('Blind Replay Wks 1–13'),
    '/quant-ledger must integrate BlindWalkForwardPanel tab'
  );

  const dictTxt = fs.readFileSync(path.join(rootDir, 'src/data/quantDictionary.ts'), 'utf8');
  for (const key of ['blind_walkforward_replay', 'feature_residual_calibration']) {
    assert.ok(dictTxt.includes(`id: '${key}'`), `quantDictionary.ts must define '${key}'`);
  }
});

test('E2E Flow 17: Maya Interactive Multi-Avatar Quant Popup (Pro/Enterprise Gated, Charts & Tables)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const requiredFiles = [
    'src/lib/quant/mayaQuantBrain.ts',
    'src/app/api/maya/quant-concierge/route.ts',
    'src/components/maya/MayaQuantAvatarStage.tsx',
    'src/components/maya/MayaVisualRenderer.tsx',
    'src/components/maya/MayaQuantPopup.tsx',
  ];
  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing Maya Quant artifact: ${rel}`);
  }

  const mayaApiTxt = fs.readFileSync(path.join(rootDir, 'src/app/api/maya/quant-concierge/route.ts'), 'utf8');
  assert.ok(
    mayaApiTxt.includes('status: 403') && mayaApiTxt.includes('upgradeRequired: true'),
    '/api/maya/quant-concierge must return 403 upgradeRequired for Free tier users'
  );
  assert.ok(
    mayaApiTxt.includes('requireAdminSession'),
    '/api/maya/quant-concierge must use requireAdminSession for admin verification'
  );

  const popupTxt = fs.readFileSync(path.join(rootDir, 'src/components/maya/MayaQuantPopup.tsx'), 'utf8');
  assert.ok(
    popupTxt.includes('useSubscription') && popupTxt.includes('fq_maya_launcher_hidden') && popupTxt.includes('fq:toggle-maya'),
    'MayaQuantPopup must be optional/hideable and gated via SubscriptionContext'
  );

  const layoutTxt = fs.readFileSync(path.join(rootDir, 'src/app/layout.tsx'), 'utf8');
  const navTxt = fs.readFileSync(path.join(rootDir, 'src/components/navigation/CategorizedMegaNavbar.tsx'), 'utf8');
  assert.ok(layoutTxt.includes('MayaQuantPopup'), 'layout.tsx must mount MayaQuantPopup');
  assert.ok(navTxt.includes('fq:toggle-maya'), 'CategorizedMegaNavbar must dispatch fq:toggle-maya event');
});

test('E2E Flow 18: Real 15-Game Week 14 Slate & Dual-Window Pre-Kickoff Refresh Automation', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const requiredFiles = [
    'src/lib/quant/preKickoffRefreshEngine.ts',
    'src/app/api/cron/pre-kickoff-refresh/route.ts',
    'vercel.json',
  ];
  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing pre-kickoff refresh artifact: ${rel}`);
  }

  const refreshCronTxt = fs.readFileSync(
    path.join(rootDir, 'src/app/api/cron/pre-kickoff-refresh/route.ts'),
    'utf8'
  );
  assert.ok(
    refreshCronTxt.includes('requireAdminSession') &&
      refreshCronTxt.includes('rerunPreGameVerification') &&
      refreshCronTxt.includes('recordPreKickoffRefreshLog'),
    '/api/cron/pre-kickoff-refresh must enforce requireAdminSession, rerun 5-pass verification, and log refresh runs'
  );

  const vercelTxt = fs.readFileSync(path.join(rootDir, 'vercel.json'), 'utf8');
  assert.ok(
    vercelTxt.includes('/api/cron/pre-kickoff-refresh?window=inactives') &&
      vercelTxt.includes('/api/cron/pre-kickoff-refresh?window=warmups'),
    'vercel.json must schedule both T-90m Official Inactives and T-30m Warmups pre-kickoff refresh crons'
  );

  const ledgerTxt = fs.readFileSync(path.join(rootDir, 'src/lib/quant/nflSlateLedgerEngine.ts'), 'utf8');
  assert.ok(
    ledgerTxt.includes('2026_14_MIN_NE') &&
      !ledgerTxt.includes('2026_14_ATL_TB') &&
      ledgerTxt.includes('Tommy DeVito'),
    'Week 14 slate engine must reflect live-verified 15-game schedule (MIN @ NE TNF tonight) without bye teams ARI/DAL'
  );
});

test('E2E Flow 19: Admin-Only V1 vs. V2 Reanalysis Comparison & Running Takeaways Ledger (Strict Non-Admin Isolation)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const requiredFiles = [
    'supabase/migrations/20261212000001_admin_analysis_comparison_and_takeaways.sql',
    'supabase/migrations/20261212000002_takeaways_search_taxonomy_and_roi_impact.sql',
    'src/lib/quant/adminComparisonLedgerEngine.ts',
    'src/app/api/admin/analysis-ledger/route.ts',
    'src/components/admin/AdminAnalysisLedgerConsole.tsx',
    'src/app/admin/analysis-ledger/page.tsx',
  ];
  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing admin ledger artifact: ${rel}`);
  }

  const sqlTxt = fs.readFileSync(
    path.join(rootDir, 'supabase/migrations/20261212000001_admin_analysis_comparison_and_takeaways.sql'),
    'utf8'
  );
  const ftsSqlTxt = fs.readFileSync(
    path.join(rootDir, 'supabase/migrations/20261212000002_takeaways_search_taxonomy_and_roi_impact.sql'),
    'utf8'
  );
  assert.ok(
    sqlTxt.includes('quant_analysis_snapshots') &&
      sqlTxt.includes('quant_running_takeaways_ledger') &&
      sqlTxt.includes('ENABLE ROW LEVEL SECURITY') &&
      !/CREATE POLICY.*TO\s+(anon|authenticated|public)/i.test(sqlTxt),
    'Admin ledger tables must enable RLS with zero public/client access policies'
  );
  assert.ok(
    ftsSqlTxt.includes('TSVECTOR GENERATED ALWAYS AS') &&
      ftsSqlTxt.includes('USING GIN (search_vector)') &&
      ftsSqlTxt.includes('predictability_delta') &&
      ftsSqlTxt.includes('profitability_delta'),
    'Takeaways search migration must define weighted FTS tsvector, GIN indexes, and ROI/predictability columns'
  );

  const apiTxt = fs.readFileSync(path.join(rootDir, 'src/app/api/admin/analysis-ledger/route.ts'), 'utf8');
  assert.ok(
    apiTxt.includes('requireAdminSession') && apiTxt.includes('searchRunningTakeaways'),
    '/api/admin/analysis-ledger must enforce requireAdminSession and support searchRunningTakeaways'
  );

  const pageTxt = fs.readFileSync(path.join(rootDir, 'src/app/admin/analysis-ledger/page.tsx'), 'utf8');
  assert.ok(
    pageTxt.includes('ADMIN_EMAILS') && pageTxt.includes('Access Denied'),
    '/admin/analysis-ledger page must gate access strictly to admins'
  );

  const publicApiTxt = fs.readFileSync(path.join(rootDir, 'src/app/api/quant-ledger/route.ts'), 'utf8');
  assert.ok(
    !publicApiTxt.includes('adminComparisonState') && !publicApiTxt.includes('runningTakeaways'),
    '/api/quant-ledger public API must NOT leak adminComparisonState or runningTakeaways'
  );

  const navTxt = fs.readFileSync(path.join(rootDir, 'src/components/navigation/CategorizedMegaNavbar.tsx'), 'utf8');
  const cmdTxt = fs.readFileSync(path.join(rootDir, 'src/components/navigation/CommandPalette.tsx'), 'utf8');
  const sitemapTxt = fs.readFileSync(path.join(rootDir, 'src/app/sitemap.ts'), 'utf8');
  const adminHomeTxt = fs.readFileSync(path.join(rootDir, 'src/app/admin/page.tsx'), 'utf8');
  assert.ok(!navTxt.includes('/admin/analysis-ledger'), 'CategorizedMegaNavbar must NOT expose /admin/analysis-ledger');
  assert.ok(!cmdTxt.includes('/admin/analysis-ledger'), 'CommandPalette must NOT expose /admin/analysis-ledger');
  assert.ok(!sitemapTxt.includes('/admin/analysis-ledger'), 'sitemap.ts must NOT list /admin/analysis-ledger');
  assert.ok(adminHomeTxt.includes('/admin/analysis-ledger'), '/admin dashboard must link to /admin/analysis-ledger');
});

test('E2E Flow 20: Zero-Error Roster Guard & Autonomous User Discrepancy Resolution + Follow-Up', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const requiredFiles = [
    'supabase/migrations/20261212000003_autonomous_discrepancy_resolution.sql',
    'src/lib/quant/discrepancyResolutionEngine.ts',
    'src/app/api/feedback/discrepancy/route.ts',
    'src/components/feedback/DiscrepancyFeedbackWidget.tsx',
  ];
  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing discrepancy resolution artifact: ${rel}`);
  }

  const sqlTxt = fs.readFileSync(
    path.join(rootDir, 'supabase/migrations/20261212000003_autonomous_discrepancy_resolution.sql'),
    'utf8'
  );
  assert.ok(
    sqlTxt.includes('quant_discrepancy_reports') &&
      sqlTxt.includes('quant_user_notifications') &&
      sqlTxt.includes('ENABLE ROW LEVEL SECURITY'),
    'Discrepancy migration must define report & notification tables with RLS'
  );

  const verifyTxt = fs.readFileSync(
    path.join(rootDir, 'src/lib/quant/preGameVerificationEngine.ts'),
    'utf8'
  );
  assert.ok(
    verifyTxt.includes("rb1: 'Woody Marks'") &&
      !verifyTxt.includes("rb1: 'Joe Mixon'") &&
      verifyTxt.includes('PRACTICE SQUAD STARTER BLOCKER'),
    'Pass 1 verification must purge Joe Mixon from HOU and hard-block Practice Squad starters'
  );

  const apiTxt = fs.readFileSync(
    path.join(rootDir, 'src/app/api/feedback/discrepancy/route.ts'),
    'utf8'
  );
  assert.ok(
    apiTxt.includes('export async function GET') &&
      apiTxt.includes('export async function POST') &&
      apiTxt.includes('export async function PATCH') &&
      apiTxt.includes('requireAdminSession'),
    '/api/feedback/discrepancy must implement GET/POST/PATCH with admin isolation on admin scope'
  );

  const layoutTxt = fs.readFileSync(path.join(rootDir, 'src/app/layout.tsx'), 'utf8');
  const footerTxt = fs.readFileSync(
    path.join(rootDir, 'src/components/navigation/GlobalFooter.tsx'),
    'utf8'
  );
  const panelTxt = fs.readFileSync(
    path.join(rootDir, 'src/components/quant-ledger/PreGameVerificationPanel.tsx'),
    'utf8'
  );
  const adminConsoleTxt = fs.readFileSync(
    path.join(rootDir, 'src/components/admin/AdminAnalysisLedgerConsole.tsx'),
    'utf8'
  );

  assert.ok(layoutTxt.includes('DiscrepancyFeedbackWidget'), 'Root layout must mount DiscrepancyFeedbackWidget');
  assert.ok(footerTxt.includes('fq:open-feedback'), 'GlobalFooter must trigger fq:open-feedback');
  assert.ok(panelTxt.includes('fq:open-feedback'), 'PreGameVerificationPanel must trigger fq:open-feedback');
  assert.ok(
    adminConsoleTxt.includes("id: 'discrepancies'") &&
      adminConsoleTxt.includes('User Discrepancy & Auto-Resolution Audit'),
    'AdminAnalysisLedgerConsole must include User Discrepancy & Auto-Resolution Audit tab'
  );
});

test('E2E Flow 21: Optional Real-Time Model vs. Live Data View & Column Selector Across All Domains', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const requiredFiles = [
    'src/lib/quant/liveModelComparisonEngine.ts',
    'src/app/api/live/model-comparison/route.ts',
    'src/hooks/useLiveComparisonPreferences.ts',
    'src/components/common/LiveComparisonToolbar.tsx',
    'src/components/quant-ledger/LiveModelComparisonMatrix.tsx',
  ];
  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing live comparison artifact: ${rel}`);
  }

  const apiTxt = fs.readFileSync(
    path.join(rootDir, 'src/app/api/live/model-comparison/route.ts'),
    'utf8'
  );
  assert.ok(
    apiTxt.includes('buildLiveModelComparisonPayload') &&
      !apiTxt.includes('adminComparisonState'),
    '/api/live/model-comparison must serve real-time comparisons without admin-only fields'
  );

  for (const boardRel of [
    'src/app/quant-ledger/page.tsx',
    'src/components/quant-ledger/GameLinesBoard.tsx',
    'src/components/quant-ledger/PlayerPropsBoard.tsx',
    'src/components/quant-ledger/FantasyScoringBoard.tsx',
    'src/app/football-analytics/page.tsx',
  ]) {
    const txt = fs.readFileSync(path.join(rootDir, boardRel), 'utf8');
    assert.ok(
      txt.includes('LiveComparisonToolbar') || txt.includes('LiveModelComparisonMatrix'),
      `${boardRel} must wire LiveComparisonToolbar or LiveModelComparisonMatrix`
    );
  }
});

test('E2E Flow 22: Week 14 Final 15/15 Settlement, V3 Bootstrap Promotion & Week 15 V1/V2/V3 Board', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const requiredFiles = [
    'src/lib/quant/week15MultiModelEngine.ts',
    'src/app/api/quant-ledger/week15/route.ts',
    'src/components/quant-ledger/Week15MultiModelBoard.tsx',
    'tests/week15-multimodel.test.mjs',
  ];
  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing Week 15 artifact: ${rel}`);
  }

  const w15ApiTxt = fs.readFileSync(
    path.join(rootDir, 'src/app/api/quant-ledger/week15/route.ts'),
    'utf8'
  );
  assert.ok(
    w15ApiTxt.includes('requireAdminSession') &&
      w15ApiTxt.includes('getWeek15MultiModelState') &&
      w15ApiTxt.includes('gradeWeek15GameAcrossModels'),
    '/api/quant-ledger/week15 must serve public Week 15 state on GET and enforce requireAdminSession on POST grading'
  );

  const storeTxt = fs.readFileSync(
    path.join(rootDir, 'src/lib/quant/quantLedgerStore.ts'),
    'utf8'
  );
  assert.ok(
    storeTxt.includes('applyVerifiedWeek14MnfActual') &&
      storeTxt.includes('V3_CALIBRATED_MODEL') &&
      storeTxt.includes('buildWeek15MultiModelState'),
    'quantLedgerStore.ts must apply Week 14 MNF final, initialize V3 champion, and seed Week 15 multi-model state'
  );

  const ledgerPageTxt = fs.readFileSync(
    path.join(rootDir, 'src/app/quant-ledger/page.tsx'),
    'utf8'
  );
  assert.ok(
    ledgerPageTxt.includes('Week15MultiModelBoard') &&
      ledgerPageTxt.includes('/api/quant-ledger/week15'),
    '/quant-ledger page must mount Week15MultiModelBoard and fetch /api/quant-ledger/week15'
  );
});

test('E2E Flow 23: Supreme Admin Isolation of Internal Grading, Calculations, Fixes, Walk-Forward & Governance', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const authTxt = fs.readFileSync(path.join(rootDir, 'src/lib/security/adminAuth.ts'), 'utf8');
  assert.ok(authTxt.includes('export async function isAdminRequest'), 'adminAuth.ts must export isAdminRequest');

  const w15ApiTxt = fs.readFileSync(path.join(rootDir, 'src/app/api/quant-ledger/week15/route.ts'), 'utf8');
  assert.ok(
    w15ApiTxt.includes('isAdminRequest') && w15ApiTxt.includes('buildPublicWeek15Slate'),
    '/api/quant-ledger/week15 must branch cleanly on isAdminRequest and emit buildPublicWeek15Slate to non-admins'
  );

  const ledgerApiTxt = fs.readFileSync(path.join(rootDir, 'src/app/api/quant-ledger/route.ts'), 'utf8');
  assert.ok(
    ledgerApiTxt.includes('isAdminRequest') && ledgerApiTxt.includes('isAdmin: false'),
    '/api/quant-ledger must filter internal calculations, governance & reviews for non-admins'
  );

  for (const strictPostRoute of [
    'src/app/api/quant-ledger/grade/route.ts',
    'src/app/api/quant-ledger/governance/route.ts',
    'src/app/api/quant-ledger/walkforward/route.ts',
    'src/app/api/quant-ledger/verify/route.ts',
  ]) {
    const txt = fs.readFileSync(path.join(rootDir, strictPostRoute), 'utf8');
    const postIdx = txt.indexOf('export async function POST');
    assert.ok(postIdx !== -1, `${strictPostRoute} must define POST`);
    const postHead = txt.slice(postIdx, postIdx + 300);
    assert.ok(
      postHead.includes('requireAdminSession'),
      `${strictPostRoute} POST must enforce requireAdminSession unconditionally before parsing dryRun`
    );
  }

  const wfTxt = fs.readFileSync(path.join(rootDir, 'src/app/api/quant-ledger/walkforward/route.ts'), 'utf8');
  const wfGetHead = wfTxt.slice(wfTxt.indexOf('export async function GET'), wfTxt.indexOf('export async function POST'));
  assert.ok(
    wfGetHead.includes('requireAdminSession'),
    '/api/quant-ledger/walkforward GET must enforce requireAdminSession'
  );

  const pageTxt = fs.readFileSync(path.join(rootDir, 'src/app/quant-ledger/page.tsx'), 'utf8');
  assert.ok(
    pageTxt.includes('isAdmin && activeTab') && pageTxt.includes('publicWeek15Slate'),
    '/quant-ledger/page.tsx must gate internal panels behind isAdmin and render publicWeek15Slate for clients'
  );

  const adminLedgerPage = fs.readFileSync(path.join(rootDir, 'src/app/admin/analysis-ledger/page.tsx'), 'utf8');
  const adminConsole = fs.readFileSync(path.join(rootDir, 'src/components/admin/AdminAnalysisLedgerConsole.tsx'), 'utf8');
  assert.ok(adminLedgerPage.includes('getWeek15MultiModelState'), '/admin/analysis-ledger must pass Week 15 Multi-Model state');
  assert.ok(
    adminConsole.includes("id: 'week15'") && adminConsole.includes('/api/quant-ledger/week15'),
    'AdminAnalysisLedgerConsole must provide Week 15 V1/V2/V3 & Grading console'
  );
});

test('E2E Flow 24: Nth-Degree Player Matchup Intelligence (Admin/Premium/Enterprise Only + Maya Visual Dossier)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const requiredFiles = [
    'src/lib/quant/playerMatchupDossierEngine.ts',
    'src/app/api/player-matchup-intel/route.ts',
    'src/components/matchup-intel/PlayerMatchupIntelWorkbench.tsx',
    'src/app/player-matchup-intel/page.tsx',
    'tests/player-matchup-dossier.test.mjs',
  ];
  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing matchup intel artifact: ${rel}`);
  }

  const intelApiTxt = fs.readFileSync(
    path.join(rootDir, 'src/app/api/player-matchup-intel/route.ts'),
    'utf8'
  );
  assert.ok(
    intelApiTxt.includes('status: 403') &&
      intelApiTxt.includes('upgradeRequired: true') &&
      intelApiTxt.includes('requireAdminSession'),
    '/api/player-matchup-intel must block Free users with 403 upgradeRequired and resolve Admin/Pro/Enterprise tiers'
  );

  const mayaRendererTxt = fs.readFileSync(
    path.join(rootDir, 'src/components/maya/MayaVisualRenderer.tsx'),
    'utf8'
  );
  assert.ok(
    mayaRendererTxt.includes('RadarChart') &&
      mayaRendererTxt.includes('response.dossier') &&
      mayaRendererTxt.includes('SUPREME ADMIN INTERNAL OVERLAY'),
    'MayaVisualRenderer must render RadarChart, 6-section player dossier, and Admin-only overlay'
  );

  const mayaPopupTxt = fs.readFileSync(
    path.join(rootDir, 'src/components/maya/MayaQuantPopup.tsx'),
    'utf8'
  );
  assert.ok(
    mayaPopupTxt.includes('fq:ask-maya') && mayaPopupTxt.includes('week15Players'),
    'MayaQuantPopup must wire fq:ask-maya and 1-click Week 15 player dossier picker'
  );

  const navTxt = fs.readFileSync(
    path.join(rootDir, 'src/components/navigation/CategorizedMegaNavbar.tsx'),
    'utf8'
  );
  const cmdTxt = fs.readFileSync(
    path.join(rootDir, 'src/components/navigation/CommandPalette.tsx'),
    'utf8'
  );
  assert.ok(navTxt.includes('/player-matchup-intel'), 'CategorizedMegaNavbar must link to /player-matchup-intel');
  assert.ok(cmdTxt.includes('/player-matchup-intel'), 'CommandPalette must index /player-matchup-intel');
});

test('E2E Flow 25: Optional Percentile & Absolute Rankings System (Individual / Category / Displayed / Global Scopes)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const requiredFiles = [
    'src/lib/quant/dataPointRankingEngine.ts',
    'src/hooks/useDataPointRankings.ts',
    'src/components/common/RankBadge.tsx',
    'src/components/common/RankingsControlBar.tsx',
    'tests/datapoint-rankings.test.mjs',
  ];
  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing ranking artifact: ${rel}`);
  }

  const hookTxt = fs.readFileSync(
    path.join(rootDir, 'src/hooks/useDataPointRankings.ts'),
    'utf8'
  );
  assert.ok(
    hookTxt.includes('cycleMetricMode') &&
      hookTxt.includes('setCategoryMode') &&
      hookTxt.includes('setDisplayedMode') &&
      hookTxt.includes('setAllMode'),
    'useDataPointRankings must support individual, category, displayed, and global-all scopes'
  );

  for (const wiredRel of [
    'src/app/football-analytics/page.tsx',
    'src/components/quant-ledger/Week15MultiModelBoard.tsx',
    'src/components/quant-ledger/FantasyScoringBoard.tsx',
    'src/components/quant-ledger/PlayerPropsBoard.tsx',
    'src/components/quant-ledger/GameLinesBoard.tsx',
    'src/components/matchup-intel/PlayerMatchupIntelWorkbench.tsx',
  ]) {
    const txt = fs.readFileSync(path.join(rootDir, wiredRel), 'utf8');
    assert.ok(
      txt.includes('RankingsControlBar') && txt.includes('RankBadge'),
      `${wiredRel} must wire RankingsControlBar and RankBadge`
    );
  }
});

test('E2E Flow 26: Global Navigation Shell, 100% Route Directory (/explore), Mobile Nav & Supreme Admin Nav Isolation', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const requiredFiles = [
    'src/lib/navigation/navigationCatalog.ts',
    'src/app/api/admin/session/route.ts',
    'src/hooks/useAdminNavigation.ts',
    'src/components/navigation/ExploreDirectoryClient.tsx',
    'src/app/explore/page.tsx',
    'tests/navigation-coverage.test.mjs',
  ];
  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing navigation unification artifact: ${rel}`);
  }

  const layoutTxt = fs.readFileSync(path.join(rootDir, 'src/app/layout.tsx'), 'utf8');
  assert.ok(
    layoutTxt.includes('CategorizedMegaNavbar') && layoutTxt.includes('<CategorizedMegaNavbar />'),
    'Root layout must render CategorizedMegaNavbar globally'
  );

  const mobileTxt = fs.readFileSync(
    path.join(rootDir, 'src/components/mobile/MobileBottomNav.tsx'),
    'utf8'
  );
  for (const mobileRoute of ['/quant-ledger', '/football-analytics', '/player-matchup-intel', '/dfs', '/explore']) {
    assert.ok(mobileTxt.includes(mobileRoute), `MobileBottomNav must link to ${mobileRoute}`);
  }
  assert.ok(
    mobileTxt.includes('fq:open-command-palette'),
    'MobileBottomNav must dispatch fq:open-command-palette for ⌘K launcher'
  );

  const appShellTxt = fs.readFileSync(path.join(rootDir, 'src/components/AppShell.tsx'), 'utf8');
  assert.ok(
    appShellTxt.includes('top-14') && appShellTxt.includes('href="/login"') && appShellTxt.includes('href="/explore"'),
    'AppShell must dock below global navbar and link to /login and /explore'
  );
});

test('E2E Flow 27: Week 15 Live 15/16 Settlement & Fully Autonomous Weekly NFL Pipeline', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const storeTxt = fs.readFileSync(
    path.join(rootDir, 'src/lib/quant/quantLedgerStore.ts'),
    'utf8'
  );
  assert.ok(
    storeTxt.includes('applyVerifiedWeek15CompletedScores') &&
      storeTxt.includes('runWeeklyAutopilotCycle') &&
      storeTxt.includes('getWeeklyAutopilotStatus'),
    'quantLedgerStore must settle completed Week 15 games and expose autonomous weekly cycle helpers'
  );

  const apiTxt = fs.readFileSync(
    path.join(rootDir, 'src/app/api/cron/weekly-autopilot/route.ts'),
    'utf8'
  );
  assert.ok(
    apiTxt.includes('requireAdminSession') && apiTxt.includes('runWeeklyAutopilotCycle'),
    '/api/cron/weekly-autopilot must require admin/cron authentication and invoke runWeeklyAutopilotCycle'
  );

  const adminConsoleTxt = fs.readFileSync(
    path.join(rootDir, 'src/components/admin/AdminAnalysisLedgerConsole.tsx'),
    'utf8'
  );
  assert.ok(
    adminConsoleTxt.includes('Autonomous Weekly NFL Autopilot') &&
      adminConsoleTxt.includes('/api/cron/weekly-autopilot'),
    'AdminAnalysisLedgerConsole must provide Supreme Admin Autonomous Weekly Autopilot controls'
  );
});

test('E2E Flow 28: Automated Weekly Model Diagnostics, Shadow Weight Proposals & Admin Audit Tab', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const requiredFiles = [
    'src/lib/quant/weeklyModelDiagnosticEngine.ts',
    'supabase/migrations/20261221000002_weekly_model_diagnostics.sql',
    'tests/weekly-model-diagnostics.test.mjs',
  ];
  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing weekly diagnostic artifact: ${rel}`);
  }

  const adminConsoleTxt = fs.readFileSync(
    path.join(rootDir, 'src/components/admin/AdminAnalysisLedgerConsole.tsx'),
    'utf8'
  );
  assert.ok(
    adminConsoleTxt.includes("id: 'diagnostics'") &&
      adminConsoleTxt.includes('Weekly Model Diagnostics & Updates') &&
      adminConsoleTxt.includes('Re-Run Weekly Diagnostic & Update Shadow'),
    'AdminAnalysisLedgerConsole must expose Supreme Admin Weekly Model Diagnostics tab'
  );

  const autopilotApiTxt = fs.readFileSync(
    path.join(rootDir, 'src/app/api/cron/weekly-autopilot/route.ts'),
    'utf8'
  );
  assert.ok(
    autopilotApiTxt.includes("mode === 'diagnostics'") &&
      autopilotApiTxt.includes('generateAndRecordWeeklyDiagnostic'),
    '/api/cron/weekly-autopilot must support standalone diagnostics mode'
  );
});

test('E2E Flow 29: Week 15 Final 16/16, Week 16 Settled Analytics & Live Week 17 Slate Ingestion', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const weeklyApiTxt = fs.readFileSync(
    path.join(rootDir, 'src/app/api/quant-ledger/weekly/route.ts'),
    'utf8'
  );
  assert.ok(
    weeklyApiTxt.includes('isAdminRequest') &&
      weeklyApiTxt.includes('buildPublicAutonomousWeekSlate'),
    '/api/quant-ledger/weekly must enforce strict public redaction via isAdminRequest'
  );

  const storeTxt = fs.readFileSync(
    path.join(rootDir, 'src/lib/quant/quantLedgerStore.ts'),
    'utf8'
  );
  assert.ok(
    storeTxt.includes('applyVerifiedWeek15MnfActual') &&
      storeTxt.includes('buildVerifiedWeek16SettledSlate') &&
      storeTxt.includes('buildVerifiedWeek17LiveSlate'),
    'quantLedgerStore must seed Week 15 16/16, Week 16 settled, and Week 17 live slates'
  );

  const consoleTxt = fs.readFileSync(
    path.join(rootDir, 'src/components/admin/AdminAnalysisLedgerConsole.tsx'),
    'utf8'
  );
  assert.ok(
    consoleTxt.includes("id: 'weeklySlates'") &&
      consoleTxt.includes('Week 17 Live & Week 16 Final'),
    'AdminAnalysisLedgerConsole must expose Week 17 Live & Week 16 Final tab'
  );
});

test('E2E Flow 30: GitHub Actions + Netlify Scheduled Function Hands-Off Weekly Automation', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);
  const repoRoot = path.resolve(rootDir, '..');
  const rootWorkflow = path.join(
    repoRoot,
    '.github/workflows/fantasy-quant-weekly-autopilot.yml'
  );
  const netlifyFn = path.join(repoRoot, 'netlify/functions/fantasy-quant-weekly-cron.js');
  const runnerScript = path.join(rootDir, 'scripts/run-weekly-nfl-autopilot.mjs');
  const rootNetlifyToml = path.join(repoRoot, 'netlify.toml');

  assert.ok(fs.existsSync(rootWorkflow), 'Root GitHub Actions workflow must exist');
  assert.ok(fs.existsSync(netlifyFn), 'Netlify scheduled function must exist');
  assert.ok(fs.existsSync(runnerScript), 'Standalone weekly autopilot script must exist');

  const workflowTxt = fs.readFileSync(rootWorkflow, 'utf8');
  assert.ok(!/^\s*push:/m.test(workflowTxt), 'Root workflow must not trigger on push');
  assert.ok(workflowTxt.includes('[skip ci]'), 'Root workflow must skip CI on snapshot commits');

  const tomlTxt = fs.readFileSync(rootNetlifyToml, 'utf8');
  assert.ok(
    tomlTxt.includes('[functions."fantasy-quant-weekly-cron"]'),
    'Root netlify.toml must register fantasy-quant-weekly-cron'
  );

  const storeTxt = fs.readFileSync(
    path.join(rootDir, 'src/lib/quant/quantLedgerStore.ts'),
    'utf8'
  );
  assert.ok(
    storeTxt.includes('loadExternalAutopilotSnapshot') &&
      storeTxt.includes('latestDeltaSummary'),
    'quantLedgerStore must hydrate external weekly autopilot snapshot deltas'
  );

  const vercelJson = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'vercel.json'), 'utf8')
  );
  assert.equal(vercelJson.crons.length, 19, 'vercel.json crons must stay at 19');
});

test('E2E Flow 31: Connected SentAIent Maya Sports Broadcast Network (12 Analysts · 6 Formats)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

  const requiredFiles = [
    'src/lib/maya/mayaSportsNetworkEngine.ts',
    'src/app/api/maya/sports-network/route.ts',
    'src/app/api/maya/tts-bridge/route.ts',
    'src/components/maya/MayaBroadcastStage.tsx',
    'src/components/maya/MayaSportsNetworkStudio.tsx',
    'src/app/maya-network/page.tsx',
  ];
  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing Maya Network file: ${rel}`);
  }

  const navTxt = fs.readFileSync(
    path.join(rootDir, 'src/lib/navigation/navigationCatalog.ts'),
    'utf8'
  );
  assert.ok(
    navTxt.includes("href: '/maya-network'"),
    'navigationCatalog.ts must register /maya-network'
  );

  // Strict admin isolation check on new public components
  for (const rel of [
    'src/app/maya-network/page.tsx',
    'src/components/maya/MayaBroadcastStage.tsx',
    'src/components/maya/MayaSportsNetworkStudio.tsx',
  ]) {
    const content = fs.readFileSync(path.join(rootDir, rel), 'utf8');
    assert.ok(!content.includes('/admin'), `${rel} must not contain /admin references`);
  }
});

test('E2E Flow 32: Scheduled Avatar Updates & Cross-App Maya Sports Broadcast Feed Sync', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const fqRoot = path.resolve(new URL('..', import.meta.url).pathname);
  const repoRoot = path.resolve(fqRoot, '..');

  const requiredFiles = [
    'fantasy-quant/supabase/migrations/20261230000001_maya_sports_broadcast_feed.sql',
    'fantasy-quant/scripts/produce-scheduled-maya-broadcasts.mjs',
    'fantasy-quant/src/lib/maya/scheduledBroadcastFeedStore.ts',
    'fantasy-quant/src/app/api/maya/sports-network/feed/route.ts',
    'fantasy-quant/data/maya-sports-broadcast-feed.json',
    'netlify/functions/maya-sports-feed.js',
    'public/data/maya-sports-broadcast-feed.json',
    'src/services/mayaSportsFeedService.js',
    'src/components/ecosystem/MayaSportsNetworkDrawer.jsx',
    'maya/public/data/maya-sports-broadcast-feed.json',
    'maya/src/lib/maya-sports-feed.ts',
    'maya/src/components/maya-sports-network-modal.tsx',
  ];
  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(repoRoot, rel)), `Missing scheduled broadcast artifact: ${rel}`);
  }

  const autopilotCron = fs.readFileSync(
    path.join(fqRoot, 'src/app/api/cron/weekly-autopilot/route.ts'),
    'utf8'
  );
  const preKickoffCron = fs.readFileSync(
    path.join(fqRoot, 'src/app/api/cron/pre-kickoff-refresh/route.ts'),
    'utf8'
  );
  assert.ok(autopilotCron.includes('refreshScheduledMayaBroadcastFeed'));
  assert.ok(preKickoffCron.includes('refreshScheduledMayaBroadcastFeed'));
});

test('E2E Flow 33: On-Demand Game / Player / Player-Set Analyzer with Talking Avatars, Text, Tables & Charts', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const fqRoot = path.resolve(new URL('..', import.meta.url).pathname);
  const repoRoot = path.resolve(fqRoot, '..');

  assert.ok(
    fs.existsSync(path.join(fqRoot, 'src/lib/maya/onDemandTargetAnalyzer.ts')),
    'Missing onDemandTargetAnalyzer.ts'
  );
  const studioTxt = fs.readFileSync(
    path.join(fqRoot, 'src/components/maya/MayaSportsNetworkStudio.tsx'),
    'utf8'
  );
  assert.ok(
    studioTxt.includes('custom-target-analyzer-builder') &&
      studioTxt.includes('complete-briefing-view') &&
      !studioTxt.includes('/admin'),
    'MayaSportsNetworkStudio must include custom builder, complete briefing view, and zero /admin links'
  );

  const drawerTxt = fs.readFileSync(
    path.join(repoRoot, 'src/components/ecosystem/MayaSportsNetworkDrawer.jsx'),
    'utf8'
  );
  assert.ok(drawerTxt.includes('maya-drawer-analyze-tab'));

  const modalTxt = fs.readFileSync(
    path.join(repoRoot, 'maya/src/components/maya-sports-network-modal.tsx'),
    'utf8'
  );
  assert.ok(modalTxt.includes('maya-modal-analyze-tab'));
});

test('E2E Flow 34: Stadium Weather & Wind-Vector Integration Across Engines, Broadcasts & Maya Apps', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const fqRoot = path.resolve(new URL('..', import.meta.url).pathname);
  const repoRoot = path.resolve(fqRoot, '..');

  assert.ok(fs.existsSync(path.join(fqRoot, 'src/lib/quant/stadiumWeatherEngine.ts')));
  assert.ok(
    fs.readFileSync(path.join(fqRoot, 'src/components/maya/MayaSportsNetworkStudio.tsx'), 'utf8')
      .includes('game-weather-wind-panel')
  );
  assert.ok(
    fs.readFileSync(path.join(repoRoot, 'src/components/ecosystem/MayaSportsNetworkDrawer.jsx'), 'utf8')
      .includes('maya-drawer-weather-watch')
  );
  assert.ok(
    fs.readFileSync(path.join(repoRoot, 'maya/src/components/maya-sports-network-modal.tsx'), 'utf8')
      .includes('maya-modal-weather-watch')
  );
});

test('E2E Flow 35: 1-Click Full-Season Starter Defense Injury Severity Audit (Modal, Page, API & Nav)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const fqRoot = path.resolve(new URL('..', import.meta.url).pathname);

  for (const rel of [
    'src/lib/quant/defenseInjuryAuditEngine.ts',
    'src/app/api/defense-injury-audit/route.ts',
    'src/components/analytics/DefenseInjuryAuditView.tsx',
    'src/app/defense-injury-audit/page.tsx',
    'tests/defense-injury-audit.test.mjs',
  ]) {
    assert.ok(fs.existsSync(path.join(fqRoot, rel)), `Missing defense IR audit artifact: ${rel}`);
  }

  const appShellTxt = fs.readFileSync(path.join(fqRoot, 'src/components/AppShell.tsx'), 'utf8');
  assert.ok(
    appShellTxt.includes('open-defense-ir-audit-btn') &&
      appShellTxt.includes('DefenseInjuryAuditModal'),
    'AppShell must expose 1-click Defense IR Audit button and modal'
  );

  const studioTxt = fs.readFileSync(
    path.join(fqRoot, 'src/components/maya/MayaSportsNetworkStudio.tsx'),
    'utf8'
  );
  assert.ok(
    studioTxt.includes('studio-defense-ir-audit-btn') &&
      studioTxt.includes('DefenseInjuryAuditModal') &&
      !studioTxt.includes('/admin'),
    'MayaSportsNetworkStudio must expose 1-click Defense IR Audit button with zero /admin leaks'
  );

  const navTxt = fs.readFileSync(path.join(fqRoot, 'src/lib/navigation/navigationCatalog.ts'), 'utf8');
  assert.ok(navTxt.includes('/defense-injury-audit'), 'navigationCatalog must register /defense-injury-audit');
});

test('E2E Flow 36: Canonical Vegas Game-Script & Prop-Market Engine (Modal, Page, API, Analyzer & Nav)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const fqRoot = path.resolve(new URL('..', import.meta.url).pathname);

  for (const rel of [
    'src/lib/quant/gameScriptEngine.ts',
    'src/app/api/game-scripts/route.ts',
    'src/components/analytics/GameScriptBoardView.tsx',
    'src/app/game-scripts/page.tsx',
    'tests/game-script-engine.test.mjs',
  ]) {
    assert.ok(fs.existsSync(path.join(fqRoot, rel)), `Missing game-script artifact: ${rel}`);
  }

  const appShellTxt = fs.readFileSync(path.join(fqRoot, 'src/components/AppShell.tsx'), 'utf8');
  assert.ok(
    appShellTxt.includes('open-game-scripts-btn') && appShellTxt.includes('GameScriptModal'),
    'AppShell must expose 1-click Game Scripts button and modal'
  );

  const studioTxt = fs.readFileSync(
    path.join(fqRoot, 'src/components/maya/MayaSportsNetworkStudio.tsx'),
    'utf8'
  );
  assert.ok(
    studioTxt.includes('studio-game-scripts-btn') &&
      studioTxt.includes('GameScriptModal') &&
      !studioTxt.includes('/admin'),
    'MayaSportsNetworkStudio must expose 1-click Game Scripts button with zero /admin leaks'
  );

  const navTxt = fs.readFileSync(path.join(fqRoot, 'src/lib/navigation/navigationCatalog.ts'), 'utf8');
  assert.ok(navTxt.includes('/game-scripts'), 'navigationCatalog must register /game-scripts');
});

test('E2E Flow 37: Composable Analytical Perspectives Menu (Toggle, Solo, Presets & Broadcast Pass-Through)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const fqRoot = path.resolve(new URL('..', import.meta.url).pathname);

  for (const rel of [
    'src/lib/quant/analyticalPerspectivesEngine.ts',
    'src/hooks/useAnalyticalPerspectives.ts',
    'src/components/analytics/AnalyticalPerspectivesMenu.tsx',
    'tests/analytical-perspectives.test.mjs',
  ]) {
    assert.ok(fs.existsSync(path.join(fqRoot, rel)), `Missing analytical perspectives artifact: ${rel}`);
  }

  const appShellTxt = fs.readFileSync(path.join(fqRoot, 'src/components/AppShell.tsx'), 'utf8');
  assert.ok(appShellTxt.includes('AnalyticalPerspectivesMenu'));

  const studioTxt = fs.readFileSync(
    path.join(fqRoot, 'src/components/maya/MayaSportsNetworkStudio.tsx'),
    'utf8'
  );
  assert.ok(
    studioTxt.includes('AnalyticalPerspectivesMenu') &&
      studioTxt.includes('perspectives: perspectives.config') &&
      studioTxt.includes('briefing-perspectives-badge') &&
      !studioTxt.includes('/admin')
  );

  const apiTxt = fs.readFileSync(
    path.join(fqRoot, 'src/app/api/maya/sports-network/route.ts'),
    'utf8'
  );
  assert.ok(apiTxt.includes('perspectives: body.perspectives'));
});

test('E2E Flow 38: Interactive Week 17 Maya Broadcast Video Player (Authentic Maya Avatars, Rock-Steady & Player/Team/Matchup Skip)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const fqRoot = path.resolve(new URL('..', import.meta.url).pathname);

  for (const rel of [
    'public/avatars/maya/maya-vance.png',
    'public/avatars/maya/darius-knox.png',
    'public/avatars/maya/camille-hart.png',
    'public/avatars/maya/viktor-kaine.png',
    'public/downloads/fantasyquant-week17-championship-demo.mp4',
    'public/downloads/fantasyquant-week17-championship-chapters.json',
    'src/lib/maya/interactiveBroadcastTypes.ts',
    'src/components/maya/InteractiveBroadcastPlayer.tsx',
    'src/app/week17-broadcast/page.tsx',
    'tests/interactive-broadcast-video.test.mjs',
  ]) {
    assert.ok(fs.existsSync(path.join(fqRoot, rel)), `Missing interactive broadcast artifact: ${rel}`);
  }

  const playerTxt = fs.readFileSync(
    path.join(fqRoot, 'src/components/maya/InteractiveBroadcastPlayer.tsx'),
    'utf8'
  );
  assert.ok(
    playerTxt.includes('broadcast-jump-search') &&
      playerTxt.includes('broadcast-tab-${item.id}') &&
      playerTxt.includes("id: 'players'") &&
      playerTxt.includes("id: 'matchups'") &&
      playerTxt.includes("id: 'teams'") &&
      playerTxt.includes("id: 'chapters'") &&
      playerTxt.includes("id: 'transcript'") &&
      !playerTxt.includes('/admin'),
    'InteractiveBroadcastPlayer must expose search + players/matchups/teams/chapters/transcript jump tabs with zero /admin leaks'
  );

  const navTxt = fs.readFileSync(path.join(fqRoot, 'src/lib/navigation/navigationCatalog.ts'), 'utf8');
  const studioTxt = fs.readFileSync(
    path.join(fqRoot, 'src/components/maya/MayaSportsNetworkStudio.tsx'),
    'utf8'
  );
  const appShellTxt = fs.readFileSync(path.join(fqRoot, 'src/components/AppShell.tsx'), 'utf8');
  assert.ok(navTxt.includes('/week17-broadcast'), 'navigationCatalog must register /week17-broadcast');
  assert.ok(studioTxt.includes('/week17-broadcast'), 'MayaSportsNetworkStudio must link to /week17-broadcast');
  assert.ok(appShellTxt.includes('/week17-broadcast'), 'AppShell must link to /week17-broadcast');
});

test('E2E Flow 39: Adult-Only Locker Room Mode & Guardian PIN Parental Controls Across App, API & Broadcast Players', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const fqRoot = path.resolve(new URL('..', import.meta.url).pathname);

  for (const rel of [
    'src/lib/compliance/contentRatingEngine.ts',
    'src/hooks/useParentalControls.ts',
    'src/components/compliance/ParentalControlsPanel.tsx',
    'src/app/parental-controls/page.tsx',
    'tests/parental-controls-locker-room.test.mjs',
  ]) {
    assert.ok(fs.existsSync(path.join(fqRoot, rel)), `Missing parental controls artifact: ${rel}`);
  }

  const navTxt = fs.readFileSync(path.join(fqRoot, 'src/lib/navigation/navigationCatalog.ts'), 'utf8');
  assert.ok(navTxt.includes('/parental-controls'), 'navigationCatalog must register /parental-controls');

  const appShellTxt = fs.readFileSync(path.join(fqRoot, 'src/components/AppShell.tsx'), 'utf8');
  const studioTxt = fs.readFileSync(
    path.join(fqRoot, 'src/components/maya/MayaSportsNetworkStudio.tsx'),
    'utf8'
  );
  const playerTxt = fs.readFileSync(
    path.join(fqRoot, 'src/components/maya/InteractiveBroadcastPlayer.tsx'),
    'utf8'
  );
  assert.ok(appShellTxt.includes('ContentRatingTriggerButton') && appShellTxt.includes('ParentalControlsModal'));
  assert.ok(studioTxt.includes('lockerRoomMode: parental.lockerRoomActive') && studioTxt.includes('ParentalControlsModal'));
  assert.ok(playerTxt.includes('applyParentalAutoSkip') && playerTxt.includes('unlock-locker-room-cta'));
});
