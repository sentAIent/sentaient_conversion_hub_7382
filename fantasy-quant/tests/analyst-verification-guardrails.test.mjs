import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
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

async function loadModules() {
  const govUrl = compileToDataUrl(
    fs.readFileSync(path.join(rootDir, 'src/lib/quant/modelGovernanceEngine.ts'), 'utf8')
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
  const weatherUrl = compileToDataUrl(
    fs.readFileSync(path.join(rootDir, 'src/lib/quant/stadiumWeatherEngine.ts'), 'utf8')
  );
  const autoUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/autonomousWeeklyEngine.ts'), 'utf8')
      .replace('./modelGovernanceEngine', govUrl)
      .replace('./adminComparisonLedgerEngine', compUrl)
      .replace('./stadiumWeatherEngine', weatherUrl)
      .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
  );
  const effUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(rootDir, 'src/lib/quant/effectiveMatchupEngine.ts'), 'utf8')
      .replace('./adminComparisonLedgerEngine', compUrl)
      .replace('./stadiumWeatherEngine', weatherUrl)
      .replace(/import type \{[^}]+\} from '\.\/autonomousWeeklyEngine';/s, '')
  );
  return {
    verify: await import(verifyUrl),
    auto: await import(autoUrl),
    eff: await import(effUrl),
  };
}

test('verifyAnalystChecklistGate hard-blocks missing Front-7/OL checks or stale receipts (>72h)', async () => {
  const { eff } = await loadModules();
  const baseReceipt = {
    playerName: 'Blake Corum',
    team: 'LAR',
    opponent: 'TB',
    week: 17,
    verifiedAtIso: '2026-12-30T18:00:00-08:00',
    playerHealthVerified: true,
    ownOlInjuriesChecked: true,
    ownTeammateCascadeChecked: true,
    oppFront7InjuriesChecked: true,
    oppSecondaryInjuriesChecked: true,
    gameScriptAndWeatherChecked: true,
    backupHotHandAndSnapShareChecked: true,
  };

  assert.equal(
    eff.verifyAnalystChecklistGate(baseReceipt, '2026-12-30T19:00:00-08:00').status,
    'APPROVED'
  );

  const missingHotHand = eff.verifyAnalystChecklistGate({
    ...baseReceipt,
    backupHotHandAndSnapShareChecked: false,
  });
  assert.equal(missingHotHand.status, 'BLOCKED_INCOMPLETE_AUDIT');
  assert.ok(missingHotHand.missingChecks.includes('backupHotHandAndSnapShareChecked'));

  const missingFront7 = eff.verifyAnalystChecklistGate({
    ...baseReceipt,
    oppFront7InjuriesChecked: false,
  });
  assert.equal(missingFront7.status, 'BLOCKED_INCOMPLETE_AUDIT');
  assert.ok(missingFront7.missingChecks.includes('oppFront7InjuriesChecked'));

  const missingOl = eff.verifyAnalystChecklistGate({
    ...baseReceipt,
    ownOlInjuriesChecked: false,
  });
  assert.equal(missingOl.status, 'BLOCKED_INCOMPLETE_AUDIT');
  assert.ok(missingOl.missingChecks.includes('ownOlInjuriesChecked'));

  const stale = eff.verifyAnalystChecklistGate(
    baseReceipt,
    '2027-01-03T18:00:00-08:00'
  );
  assert.equal(stale.status, 'BLOCKED_INCOMPLETE_AUDIT');
  assert.ok(stale.missingChecks.some((m) => m.startsWith('staleAuditReceipt')));
});

test('TB defensive spine IRs (Vita Vea, Josiah Trotter, Antoine Winfield Jr.) degrade TB from #5 to >= #20 effective run D and lift Blake Corum', async () => {
  const { eff, auto } = await loadModules();
  const tb = eff.computeEffectiveWeekDefense('TB');

  assert.equal(tb.seasonRunDefRank, 5);
  assert.ok(tb.effectiveRunDefRank >= 20, `Expected TB effectiveRunDefRank >= 20, got ${tb.effectiveRunDefRank}`);
  assert.ok(tb.keyDefensiveAbsences.some((a) => a.includes('Vita Vea') && a.includes('IR')));
  assert.ok(tb.keyDefensiveAbsences.some((a) => a.includes('Josiah Trotter') && a.includes('IR')));
  assert.ok(tb.keyDefensiveAbsences.some((a) => a.includes('Antoine Winfield Jr.') && a.includes('IR')));
  assert.ok(tb.effectiveRushFactor >= 1.05, `Expected TB effectiveRushFactor >= 1.05, got ${tb.effectiveRushFactor}`);

  const slate = auto.buildVerifiedWeek17LiveSlate();
  const bundle = eff.buildVerifiedWeek17SkillProjections(slate);
  const corum = bundle.rbs.find((r) => r.playerName === 'Blake Corum');
  const brown = bundle.rbs.find((r) => r.playerName === 'Chase Brown');
  assert.ok(corum && brown);
  assert.equal(corum.auditStatus, 'APPROVED');
  assert.equal(corum.seasonOppRank, 5);
  assert.ok(corum.effectiveOppRank >= 20);
  assert.ok(corum.ppr >= 15.8, `Expected Blake Corum >= 15.8 PPR with TB spine IRs, got ${corum.ppr}`);
  assert.ok(
    corum.ppr > brown.ppr,
    `Expected Blake Corum (${corum.ppr}) > Chase Brown (${brown.ppr}) after Perine W16 breakout haircut`
  );
  assert.ok(brown.ownOlOrTeammateFlags.some((f) => f.includes('Samaje Perine')));
});

test('BAL secondary OUTs degrade pass D by >= +12 ranks and NE 3x LB DNPs degrade NE run D', async () => {
  const { eff } = await loadModules();
  const bal = eff.computeEffectiveWeekDefense('BAL');
  assert.ok(
    bal.effectivePassDefRank - bal.seasonPassDefRank >= 12,
    `Expected BAL pass rank degradation >= +12, got ${bal.seasonPassDefRank} -> ${bal.effectivePassDefRank}`
  );
  assert.ok(bal.keyDefensiveAbsences.some((a) => a.includes('Kyle Hamilton')));
  assert.ok(bal.keyDefensiveAbsences.some((a) => a.includes('Marlon Humphrey')));
  assert.ok(bal.keyDefensiveAbsences.some((a) => a.includes('Chidobe Awuzie')));

  const ne = eff.computeEffectiveWeekDefense('NE');
  assert.ok(
    ne.effectiveRunDefRank >= ne.seasonRunDefRank + 7,
    `Expected NE run rank degradation >= +7 with 3 LBs DNP, got ${ne.seasonRunDefRank} -> ${ne.effectiveRunDefRank}`
  );
});

test('buildVerifiedWeek17SkillProjections audits all 8 RBs & 5 WRs and picks Pat Bryant + Parker Washington as top 2 WRs', async () => {
  const { eff, auto } = await loadModules();
  const slate = auto.buildVerifiedWeek17LiveSlate();
  const bundle = eff.buildVerifiedWeek17SkillProjections(slate);

  assert.equal(bundle.rbs.length, 8);
  assert.equal(bundle.wrs.length, 5);
  for (const row of [...bundle.rbs, ...bundle.wrs]) {
    assert.equal(row.auditStatus, 'APPROVED');
    assert.equal(eff.verifyAnalystChecklistGate(row.auditReceipt).status, 'APPROVED');
  }
  assert.deepEqual(bundle.top2Wrs, ['Pat Bryant', 'Parker Washington']);

  const pub = eff.buildPublicWeek17SkillProjections(slate);
  assert.equal('auditReceipt' in pub.rbs[0], false, 'Public skill projections must strip internal audit receipts');
  assert.equal('effectiveFactor' in pub.rbs[0], false, 'Public skill projections must strip internal effectiveFactor');
});

test('Updated 2026 RB/WR/TE roster truths persist cleanly with zero cross-team duplicates', async () => {
  const { verify } = await loadModules();
  const w17 = verify.CURRENT_WEEK_TEAM_LINEUPS;

  assert.equal(w17.KC.rb1, 'Kenneth Walker III');
  assert.ok(!w17.SEA.rb1.includes('Kenneth Walker III'));
  assert.equal(w17.DET.rbBackup, 'Isiah Pacheco');
  assert.ok(!w17.KC.rb1.includes('Isiah Pacheco'));
  assert.equal(w17.JAX.wr2, 'Jakobi Meyers');
  assert.ok(!w17.LV.wr1.includes('Jakobi Meyers'));
  assert.ok(w17.ATL.rbBackup.includes('Brian Robinson Jr.'));
  assert.equal(verify.CURRENT_WEEK_ROSTER_TRUTH_OVERRIDES['brian robinson jr.'].rosterStatus, 'ACTIVE');
  assert.equal(verify.CURRENT_WEEK_ROSTER_TRUTH_OVERRIDES['jake ferguson'].rosterStatus, 'IR');
  assert.equal(verify.CURRENT_WEEK_ROSTER_TRUTH_OVERRIDES['vita vea'].rosterStatus, 'IR');
});
