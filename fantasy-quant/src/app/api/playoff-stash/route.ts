import { NextResponse } from 'next/server';

export interface PlayoffDefensePair {
  id: string;
  defenseA: string;
  defenseB: string;
  rosterPctA: number;
  rosterPctB: number;
  week15Matchup: { team: string; opponent: string; matchupGrade: 'A+' | 'A' | 'B+' };
  week16Matchup: { team: string; opponent: string; matchupGrade: 'A+' | 'A' | 'B+' };
  week17Matchup: { team: string; opponent: string; matchupGrade: 'A+' | 'A' | 'B+' };
  combinedPlayoffProjectedPPG: number;
  pairRationale: string;
}

export interface ChampionshipDomeStack {
  id: string;
  game: string;
  venue: string;
  stadiumType: 'DOME' | 'CONTROLLED CLIMATE';
  projectedTotalOverUnder: number;
  weatherRisk: 'ZERO WEATHER RISK (DOME)';
  keyChampionshipAssets: string[];
  championshipAdvantageNote: string;
}

export interface ScheduleCliffWarning {
  playerName: string;
  team: string;
  position: string;
  currentTradeValue: string;
  playoffGauntletWeeks15to17: string;
  cliffSeverity: 'SEVERE CLIFF (SELL HIGH BEFORE DEADLINE)' | 'MODERATE SQUEEZE';
  quantDirective: string;
}

const DEFENSE_PAIRS: PlayoffDefensePair[] = [
  {
    id: 'dst-1',
    defenseA: 'Cleveland Browns D/ST',
    defenseB: 'Pittsburgh Steelers D/ST',
    rosterPctA: 64.0,
    rosterPctB: 78.0,
    week15Matchup: { team: 'CLE', opponent: 'vs KC (Fade) -> PIT @ PHI (B+)', matchupGrade: 'B+' },
    week16Matchup: { team: 'CLE', opponent: '@ CIN (A)', matchupGrade: 'A' },
    week17Matchup: { team: 'CLE', opponent: 'vs MIA (A+ in cold snow)', matchupGrade: 'A+' },
    combinedPlayoffProjectedPPG: 11.8,
    pairRationale: 'Combining AFC North defenses yields a guaranteed top-4 fantasy defensive matchup in every single playoff round, culminating in a frozen Week 17 matchup against warm-weather Miami.'
  },
  {
    id: 'dst-2',
    defenseA: 'Tennessee Titans D/ST (Free Agent)',
    defenseB: 'Detroit Lions D/ST',
    rosterPctA: 18.0,
    rosterPctB: 58.0,
    week15Matchup: { team: 'TEN', opponent: 'vs CIN (B+)', matchupGrade: 'B+' },
    week16Matchup: { team: 'DET', opponent: '@ CHI (A)', matchupGrade: 'A' },
    week17Matchup: { team: 'DET', opponent: 'vs MIN (A+ in Ford Field Dome)', matchupGrade: 'A+' },
    combinedPlayoffProjectedPPG: 10.9,
    pairRationale: 'Stashing Titans D/ST for $0 now provides an elite bridge into Detroit indoor championship game.'
  }
];

const DOME_STACKS: ChampionshipDomeStack[] = [
  {
    id: 'dome-1',
    game: 'DET @ MIN (Week 17 Championship)',
    venue: 'U.S. Bank Stadium (Minneapolis, MN - Closed Dome)',
    stadiumType: 'DOME',
    projectedTotalOverUnder: 51.5,
    weatherRisk: 'ZERO WEATHER RISK (DOME)',
    keyChampionshipAssets: ['Jared Goff', 'Amon-Ra St. Brown', 'Sam LaPorta', 'Justin Jefferson'],
    championshipAdvantageNote: 'Shields fantasy championship week from late-December polar vortex weather. Pristine fast-track turf conditions for 50+ total point potential.'
  },
  {
    id: 'dome-2',
    game: 'HOU @ IND (Week 17 Championship)',
    venue: 'Lucas Oil Stadium (Indianapolis, IN - Closed Roof)',
    stadiumType: 'DOME',
    projectedTotalOverUnder: 48.5,
    weatherRisk: 'ZERO WEATHER RISK (DOME)',
    keyChampionshipAssets: ['C.J. Stroud', 'Nico Collins', 'Tank Dell', 'Jonathan Taylor'],
    championshipAdvantageNote: 'High-pace AFC South rivalry in controlled climate. Maximum passing efficiency without wind degradation.'
  }
];

const SCHEDULE_CLIFFS: ScheduleCliffWarning[] = [
  {
    playerName: 'Najee Harris',
    team: 'PIT',
    position: 'RB',
    currentTradeValue: 'Peak Sell-High (7 Touchdowns)',
    playoffGauntletWeeks15to17: 'Week 15 @ PHI (#1 Run D), Week 16 @ BAL (#2 Run D), Week 17 vs KC (#4 Run D)',
    cliffSeverity: 'SEVERE CLIFF (SELL HIGH BEFORE DEADLINE)',
    quantDirective: 'Facing three consecutive top-4 run defenses in the fantasy playoffs with negative game scripts. Flip Harris now for 2027 draft capital or a playoff-friendly backfield.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    engine: 'Fantasy Playoff Lookahead & Week 15-17 Stacking Matrix v2.6',
    defensePairs: DEFENSE_PAIRS,
    championshipDomeStacks: DOME_STACKS,
    scheduleCliffs: SCHEDULE_CLIFFS
  });
}
