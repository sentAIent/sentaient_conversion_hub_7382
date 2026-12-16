import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const rootDir = path.resolve(new URL('..', import.meta.url).pathname);

function transpileToDataUrl(filePath, replacements = []) {
  let src = fs.readFileSync(filePath, 'utf8');
  for (const [pattern, target] of replacements) {
    src = src.replace(pattern, target);
  }
  const compiled = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  return `data:text/javascript;base64,${Buffer.from(compiled, 'utf8').toString('base64')}`;
}

async function loadModules() {
  const govUrl = transpileToDataUrl(
    path.join(rootDir, 'src/lib/quant/modelGovernanceEngine.ts')
  );
  const slateUrl = transpileToDataUrl(
    path.join(rootDir, 'src/lib/quant/nflSlateLedgerEngine.ts'),
    [['./modelGovernanceEngine', govUrl]]
  );
  const compUrl = transpileToDataUrl(
    path.join(rootDir, 'src/lib/quant/adminComparisonLedgerEngine.ts'),
    [
      ['./modelGovernanceEngine', govUrl],
      [/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, ''],
    ]
  );
  const verifyUrl = transpileToDataUrl(
    path.join(rootDir, 'src/lib/quant/preGameVerificationEngine.ts'),
    [
      [/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, ''],
      ['./adminComparisonLedgerEngine', compUrl],
    ]
  );
  const discUrl = transpileToDataUrl(
    path.join(rootDir, 'src/lib/quant/discrepancyResolutionEngine.ts'),
    [
      [/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, ''],
      ['./preGameVerificationEngine', verifyUrl],
      [/import type \{[^}]+\} from '\.\/adminComparisonLedgerEngine';/s, ''],
    ]
  );

  return {
    gov: await import(govUrl),
    slate: await import(slateUrl),
    comp: await import(compUrl),
    verify: await import(verifyUrl),
    disc: await import(discUrl),
  };
}

test('Zero-Error Roster Alignment Removes Joe Mixon from HOU & Updates Stale Starters', async () => {
  const { verify } = await loadModules();
  const lineups = verify.WEEK14_TEAM_LINEUPS;

  assert.equal(lineups.HOU.rb1, 'Woody Marks');
  assert.ok(!lineups.HOU.rb1.includes('Joe Mixon'));
  assert.ok(!lineups.HOU.rbBackup.includes('Joe Mixon'));
  assert.ok(!lineups.HOU.olKeyAbsenceNote.includes('Joe Mixon'));
  assert.ok(lineups.SEA.olKeyAbsenceNote.includes('Joe Mixon on SEA practice squad'));

  assert.equal(lineups.PIT.qb1, 'Mason Rudolph');
  assert.ok(!lineups.PIT.qb1.includes('Aaron Rodgers'));
  assert.equal(lineups.NYJ.qb1, 'Geno Smith');
  assert.equal(lineups.LV.qb1, 'Fernando Mendoza');
  assert.equal(lineups.NYG.qb1, 'J.J. McCarthy');
  assert.equal(lineups.WAS.rb1, 'Jacory Croskey-Merritt');
  assert.equal(lineups.WAS.wr1, 'Stefon Diggs');
});

test('Pass 1 Hard-Blocks Practice Squad, Free Agent, or Wrong-Team Depth Chart Starters', async () => {
  const { gov, slate, verify } = await loadModules();
  const schedule = slate.buildWeek14Schedule();
  const bets = slate.buildWeek14FormulatedBets(schedule, gov.INITIAL_CHAMPION_MODEL.version);
  const fantasy = slate.buildWeek14FantasyProjections(gov.INITIAL_CHAMPION_MODEL.version);

  // Inject synthetic Sleeper registry marking HOU WR1 Nico Collins on Practice Squad temporarily
  const telemetry = {
    espnScoreboardChecked: true,
    espnEventsFound: 15,
    sleeperPlayersChecked: true,
    rosterMismatchesFlagged: 0,
    sleeperRosterRegistry: {
      'nico collins': {
        team: 'SEA',
        rosterStatus: 'PRACTICE_SQUAD',
        injuryStatus: 'PRACTICE_SQUAD',
      },
      'dak prescott': {
        team: null,
        rosterStatus: 'FREE_AGENT',
        injuryStatus: 'FREE_AGENT',
      },
    },
  };

  const blockedReport = verify.runSlateQuintupleCheck(schedule, bets, fantasy, {
    liveFeedTelemetry: telemetry,
  });

  const houGame = blockedReport.games.find((g) => g.gameId === '2026_14_HOU_WAS');
  assert.ok(houGame);
  const pass1 = houGame.passes.find((p) => p.passId === 'PASS_1_LINEUPS_DEPTH_CHARTS');
  assert.equal(pass1.status, 'FAIL');
  assert.equal(houGame.overallStatus, 'BLOCKED_HOLD');
  assert.equal(blockedReport.publishGate, 'BLOCKED');
  assert.ok(
    pass1.discrepancies.some((d) => d.includes('PRACTICE_SQUAD') && d.includes('Nico Collins'))
  );
});

test('Autonomous Discrepancy Engine Detects Stale Roster Bug, Self-Heals, Logs Takeaway & Follows Up', async () => {
  const { gov, slate, comp, verify, disc } = await loadModules();
  const schedule = slate.buildWeek14Schedule();
  const bets = slate.buildWeek14FormulatedBets(schedule, gov.INITIAL_CHAMPION_MODEL.version);
  const fantasy = slate.buildWeek14FantasyProjections(gov.INITIAL_CHAMPION_MODEL.version);
  const adminState = comp.buildWeek14AdminComparisonState(schedule, bets, fantasy);

  const originalHouRb1 = verify.WEEK14_TEAM_LINEUPS.HOU.rb1;
  const originalHouRbBackup = verify.WEEK14_TEAM_LINEUPS.HOU.rbBackup;

  try {
    // Simulate stale bug where Joe Mixon was put back on HOU RB1
    verify.applyConfirmedLineupPatch('HOU', {
      rb1: 'Joe Mixon',
      rbBackup: 'Woody Marks',
    });

    const staleVerification = verify.runSlateQuintupleCheck(schedule, bets, fantasy);

    const outcome = await disc.investigateAndResolveDiscrepancy(
      {
        userEmail: 'client@example.com',
        userName: 'Jordan',
        sessionToken: 'sess-test-auto-heal',
        pagePath: '/quant-ledger',
        gameId: '2026_14_HOU_WAS',
        category: 'ROSTER_TEAM_MISMATCH',
        description:
          'You have Joe Mixon on the Texans, but he is on the Seahawks practice squad.',
      },
      {
        schedule,
        bets,
        fantasy,
        verificationReport: staleVerification,
        skipLiveNetwork: true,
        applyLineupPatch: (team, patch) => verify.applyConfirmedLineupPatch(team, patch),
        zeroOutPlayerInRuntime: () => ({ zeroedFantasyCount: 0, voidedPropCount: 0 }),
        rerunVerification: () => verify.runSlateQuintupleCheck(schedule, bets, fantasy),
        recordTakeaway: (tk) => comp.addRunningTakeaway(adminState, tk),
      }
    );

    assert.equal(outcome.report.status, 'AUTO_RESOLVED');
    assert.equal(outcome.report.playerName, 'Joe Mixon');
    assert.equal(verify.WEEK14_TEAM_LINEUPS.HOU.rb1, 'Woody Marks');
    assert.ok(outcome.report.adminTakeawayId);
    assert.equal(outcome.notification.read, false);
    assert.ok(outcome.notification.body.includes(outcome.report.reportId));
    assert.ok(outcome.notification.body.includes('PRACTICE_SQUAD'));
    assert.equal(outcome.verificationReport.publishGate, 'APPROVED_WITH_MONITORING');
  } finally {
    verify.applyConfirmedLineupPatch('HOU', {
      rb1: originalHouRb1,
      rbBackup: originalHouRbBackup,
    });
  }
});

test('Autonomous Discrepancy Engine Verifies Clean Data (VERIFIED_ACCURATE) & Escalates General Feedback', async () => {
  const { gov, slate, comp, verify, disc } = await loadModules();
  const schedule = slate.buildWeek14Schedule();
  const bets = slate.buildWeek14FormulatedBets(schedule, gov.INITIAL_CHAMPION_MODEL.version);
  const fantasy = slate.buildWeek14FantasyProjections(gov.INITIAL_CHAMPION_MODEL.version);
  const adminState = comp.buildWeek14AdminComparisonState(schedule, bets, fantasy);
  const verification = verify.runSlateQuintupleCheck(schedule, bets, fantasy);

  // Clean slate query about Joe Mixon on Texans -> VERIFIED_ACCURATE
  const cleanCheck = await disc.investigateAndResolveDiscrepancy(
    {
      sessionToken: 'sess-clean-verify',
      category: 'ROSTER_TEAM_MISMATCH',
      playerName: 'Joe Mixon',
      teamClaimedWrong: 'HOU',
      description: 'Checking if Joe Mixon is still shown on HOU RB1.',
    },
    {
      schedule,
      bets,
      fantasy,
      verificationReport: verification,
      skipLiveNetwork: true,
      applyLineupPatch: (team, patch) => verify.applyConfirmedLineupPatch(team, patch),
      zeroOutPlayerInRuntime: () => ({ zeroedFantasyCount: 0, voidedPropCount: 0 }),
      rerunVerification: () => verify.runSlateQuintupleCheck(schedule, bets, fantasy),
      recordTakeaway: (tk) => comp.addRunningTakeaway(adminState, tk),
    }
  );

  assert.equal(cleanCheck.report.status, 'VERIFIED_ACCURATE');
  assert.ok(cleanCheck.report.resolutionAction.includes('Woody Marks'));
  assert.ok(cleanCheck.notification.body.includes('Woody Marks'));

  // General product feedback -> ESCALATED_TO_ADMIN
  const feedbackCheck = await disc.investigateAndResolveDiscrepancy(
    {
      sessionToken: 'sess-general-feedback',
      category: 'GENERAL_FEEDBACK',
      description: 'Please add keyboard shortcuts to switch quickly between Sunday games.',
    },
    {
      schedule,
      bets,
      fantasy,
      verificationReport: verification,
      skipLiveNetwork: true,
      applyLineupPatch: (team, patch) => verify.applyConfirmedLineupPatch(team, patch),
      zeroOutPlayerInRuntime: () => ({ zeroedFantasyCount: 0, voidedPropCount: 0 }),
      rerunVerification: () => verify.runSlateQuintupleCheck(schedule, bets, fantasy),
      recordTakeaway: (tk) => comp.addRunningTakeaway(adminState, tk),
    }
  );

  assert.equal(feedbackCheck.report.status, 'ESCALATED_TO_ADMIN');
  assert.ok(feedbackCheck.report.adminTakeawayId);
  assert.ok(feedbackCheck.notification.body.includes('Quant Data Operations'));
});
