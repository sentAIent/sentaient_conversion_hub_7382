import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

function compileToDataUrl(source) {
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  return `data:text/javascript;base64,${Buffer.from(js, 'utf8').toString('base64')}`;
}

async function loadDossierStack() {
  const govUrl = compileToDataUrl(
    fs.readFileSync(path.join(rootDir, 'src/lib/quant/modelGovernanceEngine.ts'), 'utf8')
  );
  const slateUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/nflSlateLedgerEngine.ts'), 'utf8')
      .replace('./modelGovernanceEngine', govUrl)
  );
  const compUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/adminComparisonLedgerEngine.ts'), 'utf8')
      .replace('./modelGovernanceEngine', govUrl)
      .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
  );
  const verifyUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/preGameVerificationEngine.ts'), 'utf8')
      .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
      .replace('./adminComparisonLedgerEngine', compUrl)
  );
  const wfUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/blindWalkForwardEngine.ts'), 'utf8')
      .replace('./modelGovernanceEngine', govUrl)
  );
  const w15Url = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/week15MultiModelEngine.ts'), 'utf8')
      .replace('./modelGovernanceEngine', govUrl)
      .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
      .replace(/from '\.\/adminComparisonLedgerEngine';/, `from '${compUrl}';`)
  );
  const faUrl = compileToDataUrl(
    fs.readFileSync(path.join(rootDir, 'src/lib/quant/footballAnalyticsEngine.ts'), 'utf8')
  );
  const fhUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/footballHistoricalEngine.ts'), 'utf8')
      .replace(/import type \{[^}]+\} from '\.\/footballAnalyticsEngine';/s, '')
  );
  const dossierUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/playerMatchupDossierEngine.ts'), 'utf8')
      .replace(/import type \{[^}]+\} from '\.\/footballAnalyticsEngine';/s, '')
      .replace(/import type \{[^}]+\} from '\.\/footballHistoricalEngine';/s, '')
      .replace('./adminComparisonLedgerEngine', compUrl)
      .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
      .replace(/import type \{[^}]+\} from '\.\/week15MultiModelEngine';/s, '')
  );
  const mayaUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/mayaQuantBrain.ts'), 'utf8')
      .replace(/import type \{[^}]+\} from '\.\/footballAnalyticsEngine';/s, '')
      .replace(/import type \{[^}]+\} from '\.\/footballHistoricalEngine';/s, '')
      .replace("import type { QuantLedgerRuntimeState } from './quantLedgerStore';", '')
      .replace('./playerMatchupDossierEngine', dossierUrl)
  );

  return {
    gov: await import(govUrl),
    slate: await import(slateUrl),
    verify: await import(verifyUrl),
    wf: await import(wfUrl),
    w15: await import(w15Url),
    fa: await import(faUrl),
    fh: await import(fhUrl),
    dossier: await import(dossierUrl),
    maya: await import(mayaUrl),
  };
}

test('All 48 Week 15 Players Generate Full Nth-Degree Dossiers (6 Sections, 5 Charts incl Radar, 4 Tables)', async () => {
  const { gov, slate, verify, wf, w15, fa, fh, dossier } = await loadDossierStack();
  const schedule = slate.buildWeek14Schedule();
  const bets = slate.buildWeek14FormulatedBets(schedule, gov.V3_CALIBRATED_MODEL.version);
  const fantasy = slate.buildWeek14FantasyProjections(gov.V3_CALIBRATED_MODEL.version);
  const verificationReport = verify.runSlateQuintupleCheck(schedule, bets, fantasy);
  const walkForwardReport = wf.runFullBlindWalkForwardReplay();
  const week15MultiModelState = w15.buildWeek15MultiModelState();
  const footballPayload = fa.getFootballAnalyticsPayload();
  const historicalBundle = fh.buildHistoricalAnalyticsBundle(footballPayload);

  const store = {
    schedule,
    bets,
    fantasy,
    championModel: gov.V3_CALIBRATED_MODEL,
    verificationReport,
    walkForwardReport,
    week15MultiModelState,
  };

  const directory = dossier.listAvailableMatchupPlayers(store);
  assert.equal(directory.length, 48, 'All 48 active Week 15 players must be listed');

  for (const entry of directory) {
    const d = dossier.buildPlayerMatchupDossier({
      playerQuery: entry.playerName,
      accessTier: 'premium',
      store,
      footballPayload,
      historicalBundle,
    });
    assert.equal(d.playerName, entry.playerName);
    assert.equal(d.week, 15);
    assert.equal(d.sections.length, 6, `${entry.playerName} must have 6 detail sections`);
    assert.equal(d.charts.length, 5, `${entry.playerName} must have 5 visual charts`);
    assert.equal(d.tables.length, 4, `${entry.playerName} must have 4 data tables`);
    assert.equal(d.kpis.length, 6);
    assert.ok(d.charts.some((c) => c.chartType === 'radar'));
    assert.ok(d.exploitabilityScore >= 0 && d.exploitabilityScore <= 100);
    assert.ok(d.fantasyFormats.ppr > 0 && d.fantasyFormats.floorP10 < d.fantasyFormats.ceilingP90);
  }
});

test('Nth-Degree Dossier Enforces Strict Premium vs Supreme Admin Isolation', async () => {
  const { gov, slate, verify, wf, w15, fa, fh, dossier, maya } = await loadDossierStack();
  const schedule = slate.buildWeek14Schedule();
  const bets = slate.buildWeek14FormulatedBets(schedule, gov.V3_CALIBRATED_MODEL.version);
  const fantasy = slate.buildWeek14FantasyProjections(gov.V3_CALIBRATED_MODEL.version);
  const store = {
    schedule,
    bets,
    fantasy,
    championModel: gov.V3_CALIBRATED_MODEL,
    verificationReport: verify.runSlateQuintupleCheck(schedule, bets, fantasy),
    walkForwardReport: wf.runFullBlindWalkForwardReplay(),
    week15MultiModelState: w15.buildWeek15MultiModelState(),
  };
  const footballPayload = fa.getFootballAnalyticsPayload();
  const historicalBundle = fh.buildHistoricalAnalyticsBundle(footballPayload);

  const premiumDossier = dossier.buildPlayerMatchupDossier({
    playerQuery: 'Jahmyr Gibbs',
    accessTier: 'premium',
    store,
    footballPayload,
    historicalBundle,
  });
  assert.equal(premiumDossier.adminOverlay, undefined);
  const premiumJson = JSON.stringify(premiumDossier);
  for (const forbidden of [
    'v1PropMean',
    'v2PropMean',
    'v3AdjustmentTags',
    'MEDIAN_SHRINK',
    'Q_TAG_12PCT_DISCOUNT',
    'featureWeights',
    'brierError',
    'deadzone',
  ]) {
    assert.ok(
      !premiumJson.includes(forbidden),
      `Premium dossier leaked forbidden internal marker: ${forbidden}`
    );
  }

  const adminDossier = dossier.buildPlayerMatchupDossier({
    playerQuery: 'Jahmyr Gibbs',
    accessTier: 'admin',
    store,
    footballPayload,
    historicalBundle,
  });
  assert.ok(adminDossier.adminOverlay, 'Supreme Admin dossier must include adminOverlay');
  assert.ok(adminDossier.adminOverlay.featureWeights.length >= 5);
  assert.ok(adminDossier.adminOverlay.adjustmentTags.includes('Q_TAG_12PCT_DISCOUNT'));

  // Maya integration across Week 15 TNF/SNF/MNF stars
  for (const star of ['Christian McCaffrey', 'Justin Herbert', 'Patrick Mahomes']) {
    const mAdmin = maya.answerMayaQuantQuery({
      prompt: `Full Nth-degree matchup dossier on ${star}`,
      avatarId: 'maya',
      councilMode: true,
      accessTier: 'admin',
      store,
      footballPayload,
      historicalBundle,
    });
    assert.equal(mAdmin.intent, 'PLAYER_MATCHUP_DEEP_DIVE');
    assert.equal(mAdmin.dossier?.playerName, star);
    assert.equal(mAdmin.tables.length, 5, 'Admin Maya deep-dive adds 5th internal overlay table');
    assert.ok(mAdmin.dossier?.adminOverlay);
  }
});
