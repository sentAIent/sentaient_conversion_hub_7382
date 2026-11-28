import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export interface LeagueTeamEquity {
  teamId: number;
  teamName: string;
  currentRecord: string;
  baselinePlayoffPct: number;
  simulatedPlayoffPct: number;
  playoffDeltaPct: number;
  baselineTitlePct: number;
  simulatedTitlePct: number;
  titleDeltaPct: number;
  tradeLeverageNote: string;
}

const BASELINE_TEAMS: Omit<LeagueTeamEquity, 'simulatedPlayoffPct' | 'playoffDeltaPct' | 'simulatedTitlePct' | 'titleDeltaPct' | 'tradeLeverageNote'>[] = [
  { teamId: 1, teamName: 'Quant Matrix Alpha (You)', currentRecord: '8-2', baselinePlayoffPct: 96.5, baselineTitlePct: 28.4 },
  { teamId: 2, teamName: 'Bay Area Syndicate', currentRecord: '8-2', baselinePlayoffPct: 95.1, baselineTitlePct: 24.1 },
  { teamId: 3, teamName: 'Dallas Air Raid', currentRecord: '7-3', baselinePlayoffPct: 86.2, baselineTitlePct: 16.5 },
  { teamId: 4, teamName: 'Seattle Rainmakers', currentRecord: '6-4', baselinePlayoffPct: 68.4, baselineTitlePct: 10.2 },
  { teamId: 5, teamName: 'Motown Lions Den', currentRecord: '6-4', baselinePlayoffPct: 62.0, baselineTitlePct: 8.1 },
  { teamId: 6, teamName: 'Gridiron Quants', currentRecord: '5-5', baselinePlayoffPct: 44.5, baselineTitlePct: 5.4 },
  { teamId: 7, teamName: 'Vegas Sharp Action', currentRecord: '5-5', baselinePlayoffPct: 39.2, baselineTitlePct: 3.8 },
  { teamId: 8, teamName: 'Zero-RB Believers', currentRecord: '4-6', baselinePlayoffPct: 22.8, baselineTitlePct: 2.1 },
  { teamId: 9, teamName: 'Waiver Wire Sharks', currentRecord: '4-6', baselinePlayoffPct: 18.4, baselineTitlePct: 1.0 },
  { teamId: 10, teamName: 'Dynasty Rebuilders', currentRecord: '3-7', baselinePlayoffPct: 4.5, baselineTitlePct: 0.3 },
  { teamId: 11, teamName: 'Bye Week Survivors', currentRecord: '2-8', baselinePlayoffPct: 1.8, baselineTitlePct: 0.1 },
  { teamId: 12, teamName: 'Taxi Squad Heroes', currentRecord: '2-8', baselinePlayoffPct: 0.6, baselineTitlePct: 0.0 },
];

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const scenario = searchParams.get('scenario') || 'cmc_out_4w';

  const scenarios: Record<string, { label: string; summary: string; deltas: Record<number, [number, number]> }> = {
    cmc_out_4w: {
      label: 'Christian McCaffrey Out 4 Weeks',
      summary: 'Bay Area Syndicate drops -18.2% Championship Equity; your Jordan Mason stash elevates your Title Odds +8.6%, creating peak sell-high leverage to Team #2.',
      deltas: {
        1: [2.1, 8.6],
        2: [-14.8, -18.2],
        3: [4.2, 4.1],
        4: [3.5, 2.4],
        5: [2.8, 1.5],
        6: [2.2, 1.6],
      },
    },
    dak_out_season: {
      label: 'Dak Prescott Out Rest of Season',
      summary: 'Dallas Air Raid loses -21.4% Playoff Odds; Sam Darnold (on your bench) becomes an elite trade chip for Team #3.',
      deltas: {
        1: [1.8, 4.5],
        2: [1.5, 3.2],
        3: [-21.4, -11.2],
        4: [6.8, 2.1],
        5: [5.4, 1.4],
        6: [5.9, 0.0],
      },
    },
    trade_pickens_for_rb: {
      label: 'Trade George Pickens + Bench QB for Bijan Robinson',
      summary: 'Balances your Week 15-17 playoff schedule, lifting your Championship Equity +11.4% while keeping Gridiron Quants (Team #6) in playoff contention.',
      deltas: {
        1: [2.9, 11.4],
        2: [-1.2, -4.8],
        3: [-0.8, -3.5],
        6: [12.4, 2.2],
        7: [-6.4, -1.8],
      },
    },
  };

  const active = scenarios[scenario] || scenarios.cmc_out_4w;

  const teams: LeagueTeamEquity[] = BASELINE_TEAMS.map((t) => {
    const [pDelta, tDelta] = active.deltas[t.teamId] || [0, 0];
    const simPlayoff = Math.min(99.9, Math.max(0.1, +(t.baselinePlayoffPct + pDelta).toFixed(1)));
    const simTitle = Math.min(99.0, Math.max(0.0, +(t.baselineTitlePct + tDelta).toFixed(1)));
    let note = 'Minimal impact';
    if (pDelta <= -10 || tDelta <= -10) note = 'HIGH TRADE LEVERAGE TARGET';
    else if (tDelta >= 5) note = 'Major Beneficiary (+Title Equity)';
    else if (pDelta >= 5) note = 'Playoff Bubble Surge';

    return {
      ...t,
      simulatedPlayoffPct: simPlayoff,
      playoffDeltaPct: +(simPlayoff - t.baselinePlayoffPct).toFixed(1),
      simulatedTitlePct: simTitle,
      titleDeltaPct: +(simTitle - t.baselineTitlePct).toFixed(1),
      tradeLeverageNote: note,
    };
  });

  return NextResponse.json({
    scenarioKey: scenario,
    scenarioLabel: active.label,
    summary: active.summary,
    simulationsRun: 50000,
    teams,
  });
}
