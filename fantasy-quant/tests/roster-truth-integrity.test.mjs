import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import ts from 'typescript';
import { detectRosterDriftAgainstSleeper } from '../scripts/run-weekly-nfl-autopilot.mjs';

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
  return {
    comp: await import(compUrl),
    verify: await import(verifyUrl),
    auto: await import(autoUrl),
  };
}

test('DEFENSIVE_SYSTEM_PROFILES covers all 32 NFL teams with unique ranks 1..32 and explicit DAL/ARI profiles', async () => {
  const { comp, verify } = await loadModules();
  const keys = Object.keys(comp.DEFENSIVE_SYSTEM_PROFILES);
  assert.equal(keys.length, 32, `Expected 32 DC profiles, got ${keys.length}`);
  for (const team of verify.ALL_NFL_TEAMS) {
    assert.ok(comp.DEFENSIVE_SYSTEM_PROFILES[team], `Missing DC profile for ${team}`);
  }
  const ranks = Object.values(comp.DEFENSIVE_SYSTEM_PROFILES).map((d) => d.nflRank);
  assert.equal(new Set(ranks).size, 32, 'All 32 DC profiles must have unique nflRank values');
  assert.equal(Math.min(...ranks), 1);
  assert.equal(Math.max(...ranks), 32);

  const dal = comp.getDefensiveSystemProfile('DAL');
  const ari = comp.getDefensiveSystemProfile('ARI');
  assert.equal(dal.schemeTier, 'VULNERABLE');
  assert.equal(dal.nflRank, 31);
  assert.ok(dal.dcName.includes('Mike Pettine'));
  assert.equal(ari.schemeTier, 'VULNERABLE');
  assert.equal(ari.nflRank, 32);
  assert.ok(ari.dcName.includes('Teryl Austin'));
});

test('CURRENT_WEEK_TEAM_LINEUPS & WEEK14_TEAM_LINEUPS pass 32/32 Roster-Truth Integrity Gate with zero duplicates or mismatches', async () => {
  const { comp, verify } = await loadModules();
  const dcTeams = Object.keys(comp.DEFENSIVE_SYSTEM_PROFILES);

  const currentAudit = verify.auditRosterRegistryIntegrity(
    verify.CURRENT_WEEK_TEAM_LINEUPS,
    dcTeams,
    verify.CURRENT_WEEK_ROSTER_TRUTH_OVERRIDES
  );
  assert.equal(currentAudit.passed, true, `CURRENT_WEEK_TEAM_LINEUPS failed: ${JSON.stringify(currentAudit)}`);
  assert.equal(currentAudit.teamCount, 32);
  assert.equal(currentAudit.duplicatePlayers.length, 0);
  assert.equal(currentAudit.truthMismatches.length, 0);

  const week14Audit = verify.auditRosterRegistryIntegrity(
    verify.WEEK14_TEAM_LINEUPS,
    dcTeams,
    verify.VERIFIED_ROSTER_GUARD_REGISTRY
  );
  assert.equal(week14Audit.passed, true, `WEEK14_TEAM_LINEUPS failed: ${JSON.stringify(week14Audit)}`);
  assert.equal(week14Audit.teamCount, 32);
  assert.equal(week14Audit.duplicatePlayers.length, 0);
  assert.equal(week14Audit.truthMismatches.length, 0);
});

test('All verified Week 17 roster, QB, and weapon corrections are persisted in CURRENT_WEEK_TEAM_LINEUPS', async () => {
  const { verify } = await loadModules();
  const w17 = verify.CURRENT_WEEK_TEAM_LINEUPS;

  assert.ok(w17.NYG.qb1.includes('Jameis Winston'));
  assert.equal(w17.NYG.wr1, 'Malik Nabers');
  assert.equal(w17.NYG.wr2, 'Malachi Fields');
  assert.equal(w17.NYG.te1, 'Isaiah Likely');
  assert.ok(w17.PHI.qb1.includes('Tanner McKee'));
  assert.ok(w17.PHI.olKeyAbsenceNote.includes('Joe Milton III IR'));
  assert.ok(w17.MIA.qb1.includes('Kyle McCord'));
  assert.ok(w17.MIA.olKeyAbsenceNote.includes('Malik Willis OUT'));
  assert.ok(w17.PIT.qb1.includes('Drew Allar'));
  assert.equal(w17.PIT.wr2, 'Michael Pittman Jr.');
  assert.ok(w17.TEN.qb1.includes('Cam Ward'));
  assert.ok(w17.TEN.wr2.includes("Wan'Dale Robinson"));
  assert.ok(w17.ARI.qb1.includes('Carson Beck'));
  assert.equal(w17.ARI.rb1, 'Tyler Allgeier');
  assert.equal(w17.GB.wr1, 'Christian Watson');
  assert.equal(w17.GB.wr2, 'Matthew Golden');
  assert.ok(w17.GB.olKeyAbsenceNote.includes('Jayden Reed (IR)'));
  assert.equal(w17.NE.wr2, 'Romeo Doubs');
  assert.equal(w17.ATL.wr2, 'Jahan Dotson');
  assert.ok(w17.ATL.rbBackup.includes('Khalil Herbert'));
  assert.ok(w17.ATL.rbBackup.includes('Brian Robinson Jr.'));
  assert.equal(w17.DAL.qb1, 'Dak Prescott');
  assert.ok(w17.DAL.wr1.includes('CeeDee Lamb'));
  assert.equal(w17.DAL.wr2, 'George Pickens');
});

test('detectRosterDriftAgainstSleeper catches WRONG_TEAM, INJURED_STARTER_UNFLAGGED, and DUPLICATE_PLAYER_ACROSS_TEAMS', () => {
  const result = detectRosterDriftAgainstSleeper(
    {
      p1: { name: 'Romeo Doubs', team: 'NE', status: 'Active', injuryStatus: null },
      p2: { name: 'Joe Milton III', team: 'PHI', status: 'Active', injuryStatus: 'IR' },
    },
    {
      GB: { wr2: ['Romeo Doubs'] },
      PHI: { qb1: ['Joe Milton III'] },
      NE: { wr2: ['Romeo Doubs'] },
    }
  );
  assert.equal(result.passed, false);
  assert.ok(result.driftErrors.some((e) => e.type === 'WRONG_TEAM' && e.player === 'Romeo Doubs'));
  assert.ok(result.driftErrors.some((e) => e.type === 'INJURED_STARTER_UNFLAGGED' && e.player === 'Joe Milton III'));
  assert.ok(result.driftErrors.some((e) => e.type === 'DUPLICATE_PLAYER_ACROSS_TEAMS' && e.player === 'Romeo Doubs'));
});

test('buildVerifiedWeek17QbProjections uses explicit DAL #31 & ARI #32 DC profiles and ranks Winston #1 of requested QBs', async () => {
  const { auto } = await loadModules();
  const projs = auto.buildVerifiedWeek17QbProjections();
  const byName = new Map(projs.map((p) => [p.playerName, p]));

  const winston = byName.get('Jameis Winston');
  const sanders = byName.get('Shedeur Sanders');
  const ward = byName.get('Cam Ward');
  const herbert = byName.get('Justin Herbert');
  const beck = byName.get('Carson Beck');
  const allar = byName.get('Drew Allar');

  assert.ok(winston && sanders && ward && herbert && beck && allar);
  assert.equal(winston.oppDcRank, 31);
  assert.equal(winston.oppDcSchemeDampener, 0.94);
  assert.ok(winston.weaponHealthNote.includes('Malachi Fields'));
  assert.ok(winston.pts4ptPassTd > sanders.pts4ptPassTd);
  assert.ok(winston.pts4ptPassTd > ward.pts4ptPassTd);
  assert.ok(winston.pts4ptPassTd > herbert.pts4ptPassTd);
  assert.ok(winston.pts4ptPassTd > beck.pts4ptPassTd);
  assert.ok(winston.pts4ptPassTd > allar.pts4ptPassTd);

  const pub = auto.buildPublicWeek17QbProjections();
  assert.equal(pub.length, projs.length);
  assert.equal('oppDcSchemeDampener' in pub[0], false, 'Public QB projections must strip internal DC dampeners');
});
