import { NextResponse } from 'next/server';

export interface AirYardsPlayerRecord {
  id: string;
  name: string;
  position: 'WR' | 'TE';
  team: string;
  opponent: string;
  targetShare: number; // %
  airYards: number;
  airYardsShare: number; // %
  wopr: number; // Weighted Opportunity Rating
  actualRecYards: number;
  actualFantasyPoints: number;
  unrealizedAirYards: number;
  drawnDpiYards: number;
  catchableAirYardsRate: number; // % of air yards deemed catchable
  racr: number; // Receiver Air Conversion Ratio = actualRecYards / airYards
  tracr: number; // True RACR = (actualRecYards + dpiYards) / catchableAirYards
  phantomDpiFantasyPoints: number; // Fantasy points credited if DPI were receptions
  expectedPprPerGame: number;
  pprDelta: number; // expected - actual (positive = due for positive regression)
  regressionSignal: 'Massive Buy-Low (Positive Regression)' | 'Moderate Positive Delta' | 'Fairly Valued' | 'Overperforming (Negative Regression Risk)';
  tacticalVerdict: string;
}

export interface AirYardsRegressionResponse {
  slateWeek: number;
  leagueAverageRacr: number;
  leagueAverageCatchableAirYardsRate: number;
  totalPhantomDpiYardsSlate: number;
  players: AirYardsPlayerRecord[];
}

export async function GET() {
  const data: AirYardsRegressionResponse = {
    slateWeek: 10,
    leagueAverageRacr: 0.72,
    leagueAverageCatchableAirYardsRate: 64.5,
    totalPhantomDpiYardsSlate: 482,
    players: [
      {
        id: 'wr-harrison',
        name: 'Marvin Harrison Jr.',
        position: 'WR',
        team: 'ARI',
        opponent: 'NYJ',
        targetShare: 25.2,
        airYards: 148,
        airYardsShare: 44.8,
        wopr: 0.68,
        actualRecYards: 54,
        actualFantasyPoints: 9.4,
        unrealizedAirYards: 94,
        drawnDpiYards: 42,
        catchableAirYardsRate: 58.2,
        racr: 0.36,
        tracr: 1.11,
        phantomDpiFantasyPoints: +5.2,
        expectedPprPerGame: 17.8,
        pprDelta: +8.4,
        regressionSignal: 'Massive Buy-Low (Positive Regression)',
        tacticalVerdict: 'Nuclear positive regression candidate: commanded 148 air yards and drew 42 yards of DPI. When Kyler Murray connects on 1-on-1 boundary shots, a 25+ point ceiling game is imminent.',
      },
      {
        id: 'wr-olave',
        name: 'Chris Olave',
        position: 'WR',
        team: 'NO',
        opponent: 'ATL',
        targetShare: 27.8,
        airYards: 136,
        airYardsShare: 46.2,
        wopr: 0.71,
        actualRecYards: 48,
        actualFantasyPoints: 8.8,
        unrealizedAirYards: 88,
        drawnDpiYards: 35,
        catchableAirYardsRate: 54.0,
        racr: 0.35,
        tracr: 1.13,
        phantomDpiFantasyPoints: +4.5,
        expectedPprPerGame: 16.5,
        pprDelta: +7.7,
        regressionSignal: 'Massive Buy-Low (Positive Regression)',
        tacticalVerdict: 'Elite separation wasted by erratic deep placement. With 88 unrealized air yards and multiple phantom DPI penalties, buy aggressively in trades.',
      },
      {
        id: 'wr-nabers',
        name: 'Malik Nabers',
        position: 'WR',
        team: 'NYG',
        opponent: 'CAR',
        targetShare: 33.5,
        airYards: 162,
        airYardsShare: 51.0,
        wopr: 0.79,
        actualRecYards: 71,
        actualFantasyPoints: 14.1,
        unrealizedAirYards: 91,
        drawnDpiYards: 28,
        catchableAirYardsRate: 62.0,
        racr: 0.44,
        tracr: 0.98,
        phantomDpiFantasyPoints: +3.8,
        expectedPprPerGame: 21.4,
        pprDelta: +7.3,
        regressionSignal: 'Massive Buy-Low (Positive Regression)',
        tacticalVerdict: 'Alpha target vacuum: 51% air-yard share against Carolina sieve secondary. Uncatchable off-target passes suppressed his true 30-point ceiling.',
      },
      {
        id: 'wr-pickens',
        name: 'George Pickens',
        position: 'WR',
        team: 'DAL',
        opponent: 'PHI',
        targetShare: 28.0,
        airYards: 142,
        airYardsShare: 48.0,
        wopr: 0.72,
        actualRecYards: 74,
        actualFantasyPoints: 15.4,
        unrealizedAirYards: 68,
        drawnDpiYards: 38,
        catchableAirYardsRate: 66.0,
        racr: 0.52,
        tracr: 1.20,
        phantomDpiFantasyPoints: +4.8,
        expectedPprPerGame: 19.8,
        pprDelta: +4.4,
        regressionSignal: 'Moderate Positive Delta',
        tacticalVerdict: 'Dak Prescott deep boundary isolation creates unmatched downfield leverage. Pickens is drawing DPI at top-3 rates in the NFL opposite CeeDee Lamb.',
      },
      {
        id: 'wr-reed',
        name: 'Jayden Reed',
        position: 'WR',
        team: 'GB',
        opponent: 'CHI',
        targetShare: 22.4,
        airYards: 88,
        airYardsShare: 29.5,
        wopr: 0.52,
        actualRecYards: 96,
        actualFantasyPoints: 19.6,
        unrealizedAirYards: 14,
        drawnDpiYards: 0,
        catchableAirYardsRate: 82.0,
        racr: 1.09,
        tracr: 1.33,
        phantomDpiFantasyPoints: 0,
        expectedPprPerGame: 14.8,
        pprDelta: -4.8,
        regressionSignal: 'Overperforming (Negative Regression Risk)',
        tacticalVerdict: 'Hyper-efficient YAC machine outperforming expected air conversion: 1.09 RACR is unsustainable over long samples without sustained target volume expansion.',
      },
      {
        id: 'te-kittle',
        name: 'George Kittle',
        position: 'TE',
        team: 'SF',
        opponent: 'TB',
        targetShare: 24.0,
        airYards: 82,
        airYardsShare: 28.0,
        wopr: 0.53,
        actualRecYards: 68,
        actualFantasyPoints: 16.8,
        unrealizedAirYards: 24,
        drawnDpiYards: 18,
        catchableAirYardsRate: 75.0,
        racr: 0.83,
        tracr: 1.40,
        phantomDpiFantasyPoints: +2.8,
        expectedPprPerGame: 15.2,
        pprDelta: -1.6,
        regressionSignal: 'Fairly Valued',
        tacticalVerdict: 'Consistent middle-of-field mismatch. High catchability rate and steady red-zone conversion align closely with expected baselines.',
      },
    ],
  };

  return NextResponse.json(data);
}
