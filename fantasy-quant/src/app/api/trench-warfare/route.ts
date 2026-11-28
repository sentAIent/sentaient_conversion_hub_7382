import { NextResponse } from 'next/server';

export interface TrenchMatchup {
  id: string;
  matchup: string; // e.g. "PIT @ CLE"
  teamOffense: string;
  teamDefense: string;
  qbName: string;
  rbName: string;
  
  // Pass protection metrics
  passBlockWinRate: number; // PBWR %
  passRushWinRate: number; // PRWR %
  quickPressureRate: number; // < 2.5s pressure probability %
  qbPressureImpact: {
    epaDropUnderPressure: number; // e.g. -0.48 EPA/play
    checkdownTargetSpikePct: number; // +34% to TE/RB
    deepBallAttemptDropPct: number; // -42%
    beneficiaryPlayer: string;
  };

  // Run blocking metrics
  adjustedLineYards: number; // ALY (e.g. 4.62)
  stuffedRunRate: number; // % runs stopped at or behind LOS
  yardsBeforeContact: number; // YBC avg
  runBlockingGrade: 'ELITE' | 'FAVORABLE' | 'NEUTRAL' | 'SEVERE MISMATCH';
  
  tacticalVerdict: string;
}

const TRENCH_DATA: TrenchMatchup[] = [
  {
    id: 'trench-1',
    matchup: 'PIT @ CLE',
    teamOffense: 'PIT',
    teamDefense: 'CLE',
    qbName: 'Russell Wilson',
    rbName: 'Najee Harris / Jaylen Warren',
    passBlockWinRate: 54.2,
    passRushWinRate: 68.9,
    quickPressureRate: 36.8,
    qbPressureImpact: {
      epaDropUnderPressure: -0.52,
      checkdownTargetSpikePct: 38.5,
      deepBallAttemptDropPct: 41.0,
      beneficiaryPlayer: 'Pat Freiermuth & Jaylen Warren (Short Area Outlets)'
    },
    adjustedLineYards: 3.42,
    stuffedRunRate: 23.4,
    yardsBeforeContact: 1.12,
    runBlockingGrade: 'SEVERE MISMATCH',
    tacticalVerdict: 'Myles Garrett & Browns interior DL have a 14.7% win-rate edge against Pittsburgh RT. Expect Wilson to take 3+ sacks and dump off heavily to tight ends.'
  },
  {
    id: 'trench-2',
    matchup: 'SEA @ ARI',
    teamOffense: 'SEA',
    teamDefense: 'ARI',
    qbName: 'Sam Darnold',
    rbName: 'Kenneth Walker III',
    passBlockWinRate: 62.4,
    passRushWinRate: 46.1,
    quickPressureRate: 21.2,
    qbPressureImpact: {
      epaDropUnderPressure: -0.38,
      checkdownTargetSpikePct: 24.0,
      deepBallAttemptDropPct: 18.0,
      beneficiaryPlayer: 'AJ Barner (Seahawks TE1 in 12-Personnel)'
    },
    adjustedLineYards: 4.88,
    stuffedRunRate: 14.1,
    yardsBeforeContact: 2.34,
    runBlockingGrade: 'ELITE',
    tacticalVerdict: 'Seattle O-line has a massive trench edge over Arizona’s depleted front four. Expect Kenneth Walker III to see clean 2nd-level rushing lanes and Sam Darnold clean pockets.'
  },
  {
    id: 'trench-3',
    matchup: 'PHI @ DAL',
    teamOffense: 'PHI',
    teamDefense: 'DAL',
    qbName: 'Jalen Hurts',
    rbName: 'Saquon Barkley',
    passBlockWinRate: 66.8,
    passRushWinRate: 51.4,
    quickPressureRate: 19.5,
    qbPressureImpact: {
      epaDropUnderPressure: -0.29,
      checkdownTargetSpikePct: 19.2,
      deepBallAttemptDropPct: 12.5,
      beneficiaryPlayer: 'Dallas Goedert (Intermediate Seam Routes)'
    },
    adjustedLineYards: 5.14,
    stuffedRunRate: 11.2,
    yardsBeforeContact: 2.82,
    runBlockingGrade: 'ELITE',
    tacticalVerdict: 'Eagles offensive line maintains the highest Adjusted Line Yards in the NFL. Barkley projected for 2.8+ yards before contact; smash game script against Dallas light fronts.'
  },
  {
    id: 'trench-4',
    matchup: 'DET @ HOU',
    teamOffense: 'DET',
    teamDefense: 'HOU',
    qbName: 'Jared Goff',
    rbName: 'Jahmyr Gibbs / David Montgomery',
    passBlockWinRate: 65.1,
    passRushWinRate: 61.2,
    quickPressureRate: 27.4,
    qbPressureImpact: {
      epaDropUnderPressure: -0.61,
      checkdownTargetSpikePct: 31.0,
      deepBallAttemptDropPct: 35.0,
      beneficiaryPlayer: 'Sam LaPorta & Jahmyr Gibbs (Screen Game)'
    },
    adjustedLineYards: 4.45,
    stuffedRunRate: 16.8,
    yardsBeforeContact: 1.95,
    runBlockingGrade: 'FAVORABLE',
    tacticalVerdict: 'Will Anderson Jr. vs Penei Sewell is a heavyweight bout. Lions interior combo holds the advantage, keeping Goff clean on standard play-action dropbacks.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    season: 2026,
    engine: 'NFL Trench Warfare & Pressure Mismatch Matrix v4.1',
    totalMatchupsAnalyzed: TRENCH_DATA.length,
    matchups: TRENCH_DATA
  });
}
