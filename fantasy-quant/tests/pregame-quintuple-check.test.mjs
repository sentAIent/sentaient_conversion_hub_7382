import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

async function loadModules() {
  const govSrc = fs.readFileSync(path.join(rootDir, 'src/lib/quant/modelGovernanceEngine.ts'), 'utf8');
  const govJs = ts.transpileModule(govSrc, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const govUrl = `data:text/javascript;base64,${Buffer.from(govJs, 'utf8').toString('base64')}`;

  const slateSrc = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/nflSlateLedgerEngine.ts'), 'utf8')
    .replace('./modelGovernanceEngine', govUrl);
  const slateJs = ts.transpileModule(slateSrc, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const slateUrl = `data:text/javascript;base64,${Buffer.from(slateJs, 'utf8').toString('base64')}`;

  const compSrc = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/adminComparisonLedgerEngine.ts'), 'utf8')
    .replace('./modelGovernanceEngine', govUrl)
    .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '');
  const compJs = ts.transpileModule(compSrc, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const compUrl = `data:text/javascript;base64,${Buffer.from(compJs, 'utf8').toString('base64')}`;

  const verifySrc = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/preGameVerificationEngine.ts'), 'utf8')
    .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
    .replace('./adminComparisonLedgerEngine', compUrl);
  const verifyJs = ts.transpileModule(verifySrc, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const verifyUrl = `data:text/javascript;base64,${Buffer.from(verifyJs, 'utf8').toString('base64')}`;

  const explainSrc = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/predictionExplainabilityEngine.ts'), 'utf8')
    .replace('./modelGovernanceEngine', govUrl)
    .replace('./nflSlateLedgerEngine', slateUrl)
    .replace("import type { QuantLedgerRuntimeState } from './quantLedgerStore';", '')
    .replace(/import type \{[^}]+\} from '\.\/preGameVerificationEngine';/s, '');
  const explainJs = ts.transpileModule(explainSrc, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const explainUrl = `data:text/javascript;base64,${Buffer.from(explainJs, 'utf8').toString('base64')}`;

  const refreshSrc = fs
    .readFileSync(path.join(rootDir, 'src/lib/quant/preKickoffRefreshEngine.ts'), 'utf8')
    .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
    .replace(/import type \{[^}]+\} from '\.\/preGameVerificationEngine';/s, '');
  const refreshJs = ts.transpileModule(refreshSrc, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const refreshUrl = `data:text/javascript;base64,${Buffer.from(refreshJs, 'utf8').toString('base64')}`;

  return {
    gov: await import(govUrl),
    slate: await import(slateUrl),
    verify: await import(verifyUrl),
    explain: await import(explainUrl),
    refresh: await import(refreshUrl),
  };
}

test('5-Pass Pre-Game Quintuple-Check Verifies All 15 Active Week 14 Games Before Publishing', async () => {
  const { gov, slate, verify } = await loadModules();
  const schedule = slate.buildWeek14Schedule();
  const bets = slate.buildWeek14FormulatedBets(schedule, gov.INITIAL_CHAMPION_MODEL.version);
  const fantasy = slate.buildWeek14FantasyProjections(gov.INITIAL_CHAMPION_MODEL.version);

  const report = verify.runSlateQuintupleCheck(schedule, bets, fantasy);

  assert.equal(report.totalGames, 15);
  assert.equal(report.totalPassesExecuted, 75);
  assert.equal(report.totalPassesPassed, 75);
  assert.equal(report.blockedHoldCount, 0);
  assert.notEqual(report.publishGate, 'BLOCKED');
  assert.ok(report.totalOffensiveInjuriesAudited >= 8);
  assert.ok(report.totalDefensiveInjuriesAudited >= 10);
  assert.ok(report.totalPlayerCascadesComputed >= 15);

  for (const gameReport of report.games) {
    assert.equal(gameReport.passes.length, 5, `${gameReport.gameId} must run 5 passes`);
    assert.ok(gameReport.confirmedLineups.away.qb1.length > 0);
    assert.ok(gameReport.confirmedLineups.home.qb1.length > 0);
  }
});

test('Offensive OL & WR1 / Defensive CB1 & DT Injuries Propagate Multi-Order Cascades', async () => {
  const { gov, slate, verify } = await loadModules();
  const schedule = slate.buildWeek14Schedule();
  const bets = slate.buildWeek14FormulatedBets(schedule, gov.INITIAL_CHAMPION_MODEL.version);
  const fantasy = slate.buildWeek14FantasyProjections(gov.INITIAL_CHAMPION_MODEL.version);

  const tenDetFantasy = fantasy.filter((f) => f.gameId === '2026_14_TEN_DET');

  // 1. Offensive OL starter OUT -> negative OL YBC & PBWR on RB + QB
  const olImpacts = verify.computeInjuryCascadeImpacts(
    {
      gameId: '2026_14_TEN_DET',
      team: 'DET',
      opponent: 'TEN',
      side: 'OFFENSE',
      playerName: 'Penei Sewell',
      position: 'LT',
      roleTier: 'STARTER',
      status: 'OUT',
      injury: 'MCL',
      practiceLog: 'DNP',
    },
    tenDetFantasy
  );
  const gibbsOl = olImpacts.find((i) => i.targetName === 'Jahmyr Gibbs');
  const goffOl = olImpacts.find((i) => i.targetName === 'Jared Goff');
  assert.ok(gibbsOl && gibbsOl.olYbcDelta < 0 && gibbsOl.fantasyPprDelta < 0);
  assert.ok(goffOl && goffOl.olPbwrDeltaPct < 0 && goffOl.fantasyPprDelta < 0);

  // 2. Offensive WR OUT -> teammate WR/TE gets positive target share & PPR boost
  const wrImpacts = verify.computeInjuryCascadeImpacts(
    {
      gameId: '2026_14_TEN_DET',
      team: 'DET',
      opponent: 'TEN',
      side: 'OFFENSE',
      playerName: 'Jameson Williams',
      position: 'WR',
      roleTier: 'STARTER',
      status: 'OUT',
      injury: 'Ankle',
      practiceLog: 'DNP',
    },
    tenDetFantasy
  );
  const arsbLift = wrImpacts.find((i) => i.targetName === 'Amon-Ra St. Brown');
  assert.ok(arsbLift && arsbLift.fantasyPprDelta > 0 && arsbLift.targetShareDeltaPct > 0);

  // 3. Defensive CB1 OUT -> opposing WR & QB get positive exploitation lift
  const defCbImpacts = verify.computeInjuryCascadeImpacts(
    {
      gameId: '2026_14_TEN_DET',
      team: 'TEN',
      opponent: 'DET',
      side: 'DEFENSE',
      playerName: 'TEN CB1',
      position: 'CB1',
      roleTier: 'STARTER',
      status: 'OUT',
      injury: 'Hamstring',
      practiceLog: 'DNP',
    },
    tenDetFantasy
  );
  const oppWr = defCbImpacts.find((i) => i.relation === 'OPPOSING_OFFENSE' && i.targetPosition === 'WR');
  assert.ok(oppWr && oppWr.fantasyPprDelta > 0 && oppWr.propUnitDelta > 0);
});

test('Publish Gate Blocks Unreconciled OUT Starter and Clears Once Cascade Reconciles', async () => {
  const { gov, slate, verify } = await loadModules();
  const schedule = slate.buildWeek14Schedule();
  const bets = slate.buildWeek14FormulatedBets(schedule, gov.INITIAL_CHAMPION_MODEL.version);
  const fantasy = slate.buildWeek14FantasyProjections(gov.INITIAL_CHAMPION_MODEL.version);

  const override = [
    {
      gameId: '2026_14_TEN_DET',
      playerName: 'Jahmyr Gibbs',
      team: 'DET',
      side: 'OFFENSE',
      position: 'RB',
      status: 'OUT',
      injury: 'Late Ankle Scratch',
    },
  ];

  // Without reconciling active projections -> MUST BLOCK!
  const blocked = verify.runSlateQuintupleCheck(schedule, bets, fantasy, { overrides: override });
  assert.equal(blocked.publishGate, 'BLOCKED');
  assert.ok(blocked.blockedHoldCount >= 1);
  const blockedGame = blocked.games.find((g) => g.gameId === '2026_14_TEN_DET');
  assert.equal(blockedGame.overallStatus, 'BLOCKED_HOLD');

  // With reconcileOutPlayers = true -> zeroes Gibbs, boosts St. Brown, and CLEARS BLOCK!
  const adjusted = verify.applyOverridesToSlateCopy(schedule, bets, fantasy, override, true);
  const zeroedGibbs = adjusted.fantasy.find((f) => f.playerName === 'Jahmyr Gibbs');
  const boostedArsb = adjusted.fantasy.find((f) => f.playerName === 'Amon-Ra St. Brown');
  const origArsb = fantasy.find((f) => f.playerName === 'Amon-Ra St. Brown');
  assert.equal(zeroedGibbs.pprProj, 0);
  assert.ok(boostedArsb.pprProj > origArsb.pprProj, 'Teammate Amon-Ra St. Brown must rise when Gibbs sits');

  const cleared = verify.runSlateQuintupleCheck(
    adjusted.schedule,
    adjusted.bets,
    adjusted.fantasy,
    { overrides: override }
  );
  const clearedGame = cleared.games.find((g) => g.gameId === '2026_14_TEN_DET');
  assert.notEqual(clearedGame.overallStatus, 'BLOCKED_HOLD');
  assert.notEqual(cleared.publishGate, 'BLOCKED');
});

test('Explainability Engine Attaches Verification Receipt Across All 5 Targets & Tiers', async () => {
  const { gov, slate, verify, explain } = await loadModules();
  const schedule = slate.buildWeek14Schedule();
  const bets = slate.buildWeek14FormulatedBets(schedule, gov.INITIAL_CHAMPION_MODEL.version);
  const fantasy = slate.buildWeek14FantasyProjections(gov.INITIAL_CHAMPION_MODEL.version);
  const verificationReport = verify.runSlateQuintupleCheck(schedule, bets, fantasy);

  const state = {
    schedule,
    bets,
    fantasy,
    historicalWeeks: slate.HISTORICAL_SEASON_PERFORMANCE,
    reviews: slate.INITIAL_WEEK13_REVIEWS,
    championModel: gov.INITIAL_CHAMPION_MODEL,
    shadowChallenger: gov.INITIAL_SHADOW_CHALLENGER,
    changeLogs: gov.INITIAL_MODEL_CHANGE_LOGS,
    verificationReport,
    lastUpdatedAt: '2026-12-10T18:00:00.000Z',
  };

  const propTarget = bets.find((b) => b.category === 'PLAYER_PROP' && b.gameId === '2026_14_TB_BAL');
  assert.ok(propTarget);
  const basic = explain.buildPredictionExplanation(propTarget.betId, 'PLAYER_PROP', state, 'basic');
  assert.ok(basic.verificationReceipt);
  assert.equal(basic.verificationReceipt.passesTotal, 5);
  assert.ok(basic.verificationReceipt.relevantInjuries.length >= 1);
  assert.equal(basic.premiumSummary, undefined);
  assert.equal(basic.adminDeepDive, undefined);
});

test('Dual-Window Pre-Kickoff Scheduler Covers All 9 NFL Day Slots & Evaluates T-90m / T-30m Windows', async () => {
  const { slate, refresh } = await loadModules();
  const schedule = slate.buildWeek14Schedule();

  assert.equal(refresh.ALL_NFL_DAY_SLOTS.length, 9);
  assert.deepEqual(
    refresh.ALL_NFL_DAY_SLOTS.map((s) => s.slot),
    ['WED', 'TNF', 'FRI', 'SAT', 'SUN_INTL', 'SUN_EARLY', 'SUN_LATE', 'SNF', 'MNF']
  );

  const tnfGame = schedule.find((g) => g.gameId === '2026_14_MIN_NE');
  assert.ok(tnfGame);
  const kickoffMs = Date.parse(tnfGame.kickoffIso);

  // T-75 min -> T90_OFFICIAL_INACTIVES_LIVE
  const tMinus75 = new Date(kickoffMs - 75 * 60000).toISOString();
  const inactivesDue = refresh.getGamesDueForPreKickoffRefresh(schedule, 'inactives', tMinus75);
  assert.equal(inactivesDue.length, 1);
  assert.equal(inactivesDue[0].gameId, '2026_14_MIN_NE');
  assert.equal(inactivesDue[0].windowState, 'T90_OFFICIAL_INACTIVES_LIVE');

  // T-15 min -> T30_WARMUPS_FINAL_CHECK_LIVE
  const tMinus15 = new Date(kickoffMs - 15 * 60000).toISOString();
  const warmupsDue = refresh.getGamesDueForPreKickoffRefresh(schedule, 'warmups', tMinus15);
  assert.equal(warmupsDue.length, 1);
  assert.equal(warmupsDue[0].gameId, '2026_14_MIN_NE');
  assert.equal(warmupsDue[0].windowState, 'T30_WARMUPS_FINAL_CHECK_LIVE');

  // T+2 min -> KICKOFF_LOCKED
  const tPlus2 = new Date(kickoffMs + 2 * 60000).toISOString();
  const postKick = refresh.evaluatePreKickoffWindows(schedule, tPlus2).find((r) => r.gameId === '2026_14_MIN_NE');
  assert.equal(postKick.windowState, 'KICKOFF_LOCKED');
  assert.equal(postKick.activeWindowDue, null);
});

test('Confirmed IR & Traded Players Purged From Active Slate and Live IR/Team Mismatch Hard-Gates Block Publish', async () => {
  const { gov, slate, verify } = await loadModules();
  const schedule = slate.buildWeek14Schedule();
  const bets = slate.buildWeek14FormulatedBets(schedule, gov.INITIAL_CHAMPION_MODEL.version);
  const fantasy = slate.buildWeek14FantasyProjections(gov.INITIAL_CHAMPION_MODEL.version);

  // 1. Confirmed Week 14 IR / traded players must NOT appear in active Week 14 fantasy projections or props
  const purgedNames = ['Puka Nacua', "De'Von Achane", 'Lamar Jackson', 'A.J. Brown'];
  for (const name of purgedNames) {
    assert.equal(
      fantasy.some((f) => f.playerName === name && f.pprProj > 0),
      false,
      `${name} is IR/out/traded and must not carry active Week 14 fantasy projection`
    );
    assert.equal(
      bets.some((b) => b.category === 'PLAYER_PROP' && b.playerName === name && b.kellyUnits > 0),
      false,
      `${name} is IR/out/traded and must not carry active Week 14 prop pick`
    );
  }

  // All 4 must be explicitly audited as IR with reserve replacements in the 5-pass verification report
  const baselineReport = verify.runSlateQuintupleCheck(schedule, bets, fantasy);
  const allInjuries = baselineReport.games.flatMap((g) => g.injuryReports);
  for (const name of purgedNames) {
    const entry = allInjuries.find((i) => i.playerName === name);
    assert.ok(entry && entry.status === 'IR', `${name} must be audited as IR in injury report`);
    assert.ok(entry.reserveReplacement && entry.reserveReplacement.length > 0, `${name} must map reserveReplacement`);
  }

  // 2. Simulated live Sleeper IR signal on active player triggers Pass 2 FAIL and BLOCKED publishGate
  const blockedByLiveIr = verify.runSlateQuintupleCheck(schedule, bets, fantasy, {
    liveFeedTelemetry: {
      espnScoreboardChecked: true,
      espnEventsFound: 15,
      sleeperPlayersChecked: true,
      rosterMismatchesFlagged: 0,
      sleeperInjuryMap: { 'justin jefferson': 'IR' },
    },
  });
  assert.equal(blockedByLiveIr.publishGate, 'BLOCKED');
  const minNeIr = blockedByLiveIr.games.find((g) => g.gameId === '2026_14_MIN_NE');
  assert.equal(minNeIr.overallStatus, 'BLOCKED_HOLD');
  assert.equal(minNeIr.passes[1].status, 'FAIL');

  // 3. Simulated live Sleeper team mismatch triggers Pass 1 FAIL and BLOCKED publishGate
  const blockedByTeamMismatch = verify.runSlateQuintupleCheck(schedule, bets, fantasy, {
    liveFeedTelemetry: {
      espnScoreboardChecked: true,
      espnEventsFound: 15,
      sleeperPlayersChecked: true,
      rosterMismatchesFlagged: 0,
      sleeperTeamMap: { 'devonta smith': 'NE' },
    },
  });
  assert.equal(blockedByTeamMismatch.publishGate, 'BLOCKED');
  const indPhiMismatch = blockedByTeamMismatch.games.find((g) => g.gameId === '2026_14_IND_PHI');
  assert.equal(indPhiMismatch.overallStatus, 'BLOCKED_HOLD');
  assert.equal(indPhiMismatch.passes[0].status, 'FAIL');
});
