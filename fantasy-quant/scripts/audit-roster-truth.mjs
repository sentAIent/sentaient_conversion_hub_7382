#!/usr/bin/env node
/**
 * FantasyQuant — Automated Roster-Truth Integrity Gate
 * Verifies 32/32 NFL teams exist in both CURRENT_WEEK_TEAM_LINEUPS, WEEK14_TEAM_LINEUPS,
 * and DEFENSIVE_SYSTEM_PROFILES, with zero cross-team duplicate starters and zero unflagged
 * wrong-team / IR / Practice Squad / Free Agent starters.
 *
 * Usage:
 *   node fantasy-quant/scripts/audit-roster-truth.mjs          # Offline canonical registry audit
 *   node fantasy-quant/scripts/audit-roster-truth.mjs --live   # Also cross-check live Sleeper NFL API
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const APP_ROOT = path.resolve(__dirname, '..');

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
    fs.readFileSync(path.join(APP_ROOT, 'src/lib/quant/modelGovernanceEngine.ts'), 'utf8')
  );
  const compUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(APP_ROOT, 'src/lib/quant/adminComparisonLedgerEngine.ts'), 'utf8')
      .replace('./modelGovernanceEngine', govUrl)
      .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
  );
  const verifyUrl = compileToDataUrl(
    fs
      .readFileSync(path.join(APP_ROOT, 'src/lib/quant/preGameVerificationEngine.ts'), 'utf8')
      .replace(/import type \{[^}]+\} from '\.\/nflSlateLedgerEngine';/s, '')
      .replace('./adminComparisonLedgerEngine', compUrl)
  );
  return {
    comp: await import(compUrl),
    verify: await import(verifyUrl),
  };
}

async function runLiveSleeperAudit(verify) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch('https://api.sleeper.app/v1/players/nfl', {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      return { ok: false, error: `Sleeper HTTP ${res.status}`, mismatches: [] };
    }
    const raw = await res.json();
    const byName = new Map();
    for (const p of Object.values(raw || {})) {
      if (!p || typeof p !== 'object') continue;
      const pos = String(p.position || '').toUpperCase();
      if (!['QB', 'RB', 'WR', 'TE'].includes(pos)) continue;
      const name = (p.full_name || `${p.first_name || ''} ${p.last_name || ''}`.trim()).toLowerCase();
      if (!name) continue;
      byName.set(name, {
        team: p.team ? String(p.team).toUpperCase() : null,
        status: String(p.status || 'Active'),
        injuryStatus: p.injury_status ? String(p.injury_status).toUpperCase() : null,
      });
    }

    const mismatches = [];
    const starterSlots = ['qb1', 'rb1', 'wr1', 'wr2', 'te1'];
    for (const [teamCode, lineup] of Object.entries(verify.CURRENT_WEEK_TEAM_LINEUPS)) {
      for (const slot of starterSlots) {
        const names = verify.extractPrimaryPlayerNames(lineup[slot] || '');
        for (const name of names) {
          const live = byName.get(name.toLowerCase());
          if (!live) continue;
          if (live.team && live.team !== teamCode) {
            mismatches.push({
              team: teamCode,
              slot: slot.toUpperCase(),
              player: name,
              reason: `Sleeper live WRONG_TEAM: listed on ${teamCode}, Sleeper has ${live.team}`,
            });
          }
          if (live.injuryStatus === 'IR' || live.injuryStatus === 'PUP') {
            mismatches.push({
              team: teamCode,
              slot: slot.toUpperCase(),
              player: name,
              reason: `Sleeper live INJURED_STARTER_UNFLAGGED: ${live.injuryStatus}`,
            });
          }
        }
      }
    }
    return { ok: true, error: null, mismatches };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
      mismatches: [],
    };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const isLive = process.argv.includes('--live');
  const { comp, verify } = await loadModules();
  const dcTeams = Object.keys(comp.DEFENSIVE_SYSTEM_PROFILES);

  const currentAudit = verify.auditRosterRegistryIntegrity(
    verify.CURRENT_WEEK_TEAM_LINEUPS,
    dcTeams,
    verify.CURRENT_WEEK_ROSTER_TRUTH_OVERRIDES
  );
  const week14Audit = verify.auditRosterRegistryIntegrity(
    verify.WEEK14_TEAM_LINEUPS,
    dcTeams,
    verify.VERIFIED_ROSTER_GUARD_REGISTRY
  );

  // Check DC rank uniqueness (1..32)
  const dcRanks = Object.values(comp.DEFENSIVE_SYSTEM_PROFILES).map((d) => d.nflRank);
  const uniqueDcRanks = new Set(dcRanks);
  const dcRanksUnique = dcRanks.length === 32 && uniqueDcRanks.size === 32;

  let liveSleeper = { checked: false, ok: false, error: null, mismatches: [] };
  if (isLive) {
    const res = await runLiveSleeperAudit(verify);
    liveSleeper = { checked: true, ...res };
  }

  const passed =
    currentAudit.passed &&
    week14Audit.passed &&
    dcRanksUnique &&
    (!isLive || (liveSleeper.ok && liveSleeper.mismatches.length === 0));

  const report = {
    passed,
    dcProfileCount: dcTeams.length,
    dcRanksUnique,
    currentWeekAudit: currentAudit,
    week14Audit,
    liveSleeper,
  };

  console.log(JSON.stringify(report, null, 2));
  if (!passed) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('[audit-roster-truth] ERROR:', err);
  process.exit(1);
});
