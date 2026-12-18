import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

async function loadMayaBrainModules() {
  const govSrc = fs.readFileSync(path.join(rootDir, 'src/lib/quant/modelGovernanceEngine.ts'), 'utf8');
  const govUrl = `data:text/javascript;base64,${Buffer.from(
    ts.transpileModule(govSrc, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    'utf8'
  ).toString('base64')}`;

  const slateSrc = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/nflSlateLedgerEngine.ts'), 'utf8')
    .replace('./modelGovernanceEngine', govUrl);
  const slateUrl = `data:text/javascript;base64,${Buffer.from(
    ts.transpileModule(slateSrc, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    'utf8'
  ).toString('base64')}`;

  const compSrc = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/adminComparisonLedgerEngine.ts'), 'utf8')
    .replace('./modelGovernanceEngine', govUrl)
    .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '');
  const compUrl = `data:text/javascript;base64,${Buffer.from(
    ts.transpileModule(compSrc, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    'utf8'
  ).toString('base64')}`;

  const verifySrc = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/preGameVerificationEngine.ts'), 'utf8')
    .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
    .replace('./adminComparisonLedgerEngine', compUrl);
  const verifyUrl = `data:text/javascript;base64,${Buffer.from(
    ts.transpileModule(verifySrc, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    'utf8'
  ).toString('base64')}`;

  const wfSrc = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/blindWalkForwardEngine.ts'), 'utf8')
    .replace('./modelGovernanceEngine', govUrl);
  const wfUrl = `data:text/javascript;base64,${Buffer.from(
    ts.transpileModule(wfSrc, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    'utf8'
  ).toString('base64')}`;

  const faSrc = fs.readFileSync(path.join(rootDir, 'src/lib/quant/footballAnalyticsEngine.ts'), 'utf8');
  const faUrl = `data:text/javascript;base64,${Buffer.from(
    ts.transpileModule(faSrc, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    'utf8'
  ).toString('base64')}`;

  const fhSrc = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/footballHistoricalEngine.ts'), 'utf8')
    .replace(/import type \{[^}]+\} from '\.\/footballAnalyticsEngine';/s, '');
  const fhUrl = `data:text/javascript;base64,${Buffer.from(
    ts.transpileModule(fhSrc, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    'utf8'
  ).toString('base64')}`;

  const dossierSrc = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/playerMatchupDossierEngine.ts'), 'utf8')
    .replace(/import type \{[^}]+\} from '\.\/footballAnalyticsEngine';/s, '')
    .replace(/import type \{[^}]+\} from '\.\/footballHistoricalEngine';/s, '')
    .replace('./adminComparisonLedgerEngine', compUrl)
    .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
    .replace(/import type \{[^}]+\} from '\.\/week15MultiModelEngine';/s, '');
  const dossierUrl = `data:text/javascript;base64,${Buffer.from(
    ts.transpileModule(dossierSrc, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    'utf8'
  ).toString('base64')}`;

  const mayaSrc = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/mayaQuantBrain.ts'), 'utf8')
    .replace(/import type \{[^}]+\} from '\.\/footballAnalyticsEngine';/s, '')
    .replace(/import type \{[^}]+\} from '\.\/footballHistoricalEngine';/s, '')
    .replace("import type { QuantLedgerRuntimeState } from './quantLedgerStore';", '')
    .replace('./playerMatchupDossierEngine', dossierUrl);
  const mayaUrl = `data:text/javascript;base64,${Buffer.from(
    ts.transpileModule(mayaSrc, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    'utf8'
  ).toString('base64')}`;

  return {
    gov: await import(govUrl),
    slate: await import(slateUrl),
    verify: await import(verifyUrl),
    wf: await import(wfUrl),
    fa: await import(faUrl),
    fh: await import(fhUrl),
    maya: await import(mayaUrl),
  };
}

test('Maya Quant Multi-Avatar Registry & Voice Profiles Complete', async () => {
  const { maya } = await loadMayaBrainModules();
  assert.equal(maya.MAYA_QUANT_AVATARS.length, 4);
  const ids = new Set(maya.MAYA_QUANT_AVATARS.map((a) => a.id));
  assert.deepEqual(ids, new Set(['maya', 'marcus', 'elena', 'viktor']));
  const voices = new Set(maya.MAYA_QUANT_AVATARS.map((a) => a.voiceName));
  assert.equal(voices.size, 4, 'Each avatar must carry a unique neural voice profile');
});

test('Maya Brain Grounds Charts, Tables & 4-Voice Council Across All 6 Quant Engines', async () => {
  const { gov, slate, verify, wf, fa, fh, maya } = await loadMayaBrainModules();

  const schedule = slate.buildWeek14Schedule();
  const bets = slate.buildWeek14FormulatedBets(schedule, gov.INITIAL_CHAMPION_MODEL.version);
  const fantasy = slate.buildWeek14FantasyProjections(gov.INITIAL_CHAMPION_MODEL.version);
  const verificationReport = verify.runSlateQuintupleCheck(schedule, bets, fantasy);
  const walkForwardReport = wf.runFullBlindWalkForwardReplay();
  const footballPayload = fa.getFootballAnalyticsPayload();
  const historicalBundle = fh.buildHistoricalAnalyticsBundle(footballPayload);

  const store = {
    schedule,
    bets,
    fantasy,
    historicalWeeks: slate.HISTORICAL_SEASON_PERFORMANCE,
    reviews: slate.INITIAL_WEEK13_REVIEWS,
    championModel: gov.INITIAL_CHAMPION_MODEL,
    shadowChallenger: gov.INITIAL_SHADOW_CHALLENGER,
    changeLogs: gov.INITIAL_MODEL_CHANGE_LOGS,
    verificationReport,
    walkForwardReport,
    lastUpdatedAt: '2026-12-09T22:20:00.000Z',
  };

  const cases = [
    ['Analyze Justin Jefferson vs New England projection', 'PLAYER_MATCHUP_DEEP_DIVE', 'maya'],
    ['Show top +EV Week 14 spreads, totals & props', 'TOP_EV_BETS_AND_LINES', 'maya'],
    ['Rank Week 14 multi-format PPR & TEP fantasy leaders', 'FANTASY_SCORING_RANKINGS', 'maya'],
    ['Show OL YBC and QB WR/TE/RB CPOE accuracy splits', 'ADVANCED_FOOTBALL_TELEMETRY', 'marcus'],
    ['Audit 5-pass pre-game offensive and defensive injury cascades', 'PREGAME_INJURY_CASCADES', 'elena'],
    ['Show Weeks 1-13 blind walk-forward calibration results', 'BLIND_WALKFORWARD_GOVERNANCE', 'viktor'],
  ];

  for (const [prompt, expectedIntent, avatarId] of cases) {
    const res = maya.answerMayaQuantQuery({
      prompt,
      avatarId,
      councilMode: true,
      accessTier: 'premium',
      store,
      footballPayload,
      historicalBundle,
    });
    assert.equal(res.intent, expectedIntent, `Unexpected intent for "${prompt}"`);
    assert.ok(res.kpis.length >= 2);
    assert.ok(res.charts.length >= 1 && res.charts[0].data.length >= 2);
    assert.ok(res.tables.length >= 1 && res.tables[0].rows.length >= 2);
    assert.equal(res.councilDebate.length, 4, 'Council mode must include all 4 avatars');
    assert.ok(res.voiceScript.length > 20);
  }

  // Verify Player Matchup Deep-Dive embeds full 6-section / 5-chart / 4-table Dossier cleanly for Premium (zero admin leaks)
  const playerRes = maya.answerMayaQuantQuery({
    prompt: 'Analyze Justin Jefferson vs New England projection',
    avatarId: 'maya',
    councilMode: true,
    accessTier: 'premium',
    store,
    footballPayload,
    historicalBundle,
  });
  assert.ok(playerRes.dossier, 'Maya PLAYER_MATCHUP_DEEP_DIVE must attach full dossier');
  assert.equal(playerRes.dossier.sections.length, 6);
  assert.equal(playerRes.dossier.charts.length, 5);
  assert.equal(playerRes.dossier.tables.length, 4);
  assert.equal(playerRes.dossier.adminOverlay, undefined, 'Premium Maya dossier must exclude adminOverlay');
  assert.ok(
    playerRes.charts.some((c) => c.chartType === 'radar'),
    'Maya dossier charts must include 6-axis Radar visualization'
  );
});
