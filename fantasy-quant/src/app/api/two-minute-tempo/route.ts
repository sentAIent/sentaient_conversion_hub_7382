import { NextResponse } from 'next/server';

export interface TwoMinutePlayerSpike {
  id: string;
  name: string;
  position: 'WR' | 'RB' | 'TE';
  team: string;
  opponent: string;
  baseDownTargetShare: number;
  twoMinuteTargetShare: number;
  targetShareDelta: number; // e.g. +14.2%
  twoMinutePaceSecondsPerSnap: number; // e.g. 18.2s vs 28.5s base
  preventShellCushionYardsAllowed: number; // e.g. 7.8 yds soft zone cushion
  catchRateIn2Minute: number; // %
  trailingGameScriptProbability: number; // % chance team is in 2-minute drill late
  projectedTwoMinuteTargets: number;
  tacticalRole: 'Checkdown Escape Valve' | 'Middle Seam Settle' | 'Quick-Out Boundary' | 'Slot Cushion Vacuum';
  verdict: string;
}

export interface TwoMinuteTempoResponse {
  slateWeek: number;
  fastestTwoMinuteOffenses: {
    team: string;
    secondsPerPlayIn2Min: number;
    passRateIn2Min: number;
    pointsPerTwoMinuteDrive: number;
  }[];
  twoMinuteSpikeLeaders: TwoMinutePlayerSpike[];
}

export async function GET() {
  const data: TwoMinuteTempoResponse = {
    slateWeek: 10,
    fastestTwoMinuteOffenses: [
      { team: 'MIA', secondsPerPlayIn2Min: 16.8, passRateIn2Min: 88.0, pointsPerTwoMinuteDrive: 2.82 },
      { team: 'DET', secondsPerPlayIn2Min: 17.5, passRateIn2Min: 84.5, pointsPerTwoMinuteDrive: 3.10 },
      { team: 'KC', secondsPerPlayIn2Min: 18.0, passRateIn2Min: 86.0, pointsPerTwoMinuteDrive: 2.94 },
      { team: 'CIN', secondsPerPlayIn2Min: 18.4, passRateIn2Min: 89.2, pointsPerTwoMinuteDrive: 2.65 },
      { team: 'BUF', secondsPerPlayIn2Min: 19.1, passRateIn2Min: 82.0, pointsPerTwoMinuteDrive: 3.02 },
    ],
    twoMinuteSpikeLeaders: [
      {
        id: 'tm-kamara',
        name: 'Alvin Kamara',
        position: 'RB',
        team: 'NO',
        opponent: 'ATL',
        baseDownTargetShare: 21.0,
        twoMinuteTargetShare: 38.5,
        targetShareDelta: +17.5,
        twoMinutePaceSecondsPerSnap: 17.8,
        preventShellCushionYardsAllowed: 8.4,
        catchRateIn2Minute: 88.0,
        trailingGameScriptProbability: 62.0,
        projectedTwoMinuteTargets: 4.8,
        tacticalRole: 'Checkdown Escape Valve',
        verdict: 'The ultimate 2-minute PPR cheat code: defenses play 2-high shell preventing deep bombs, leaving Kamara completely uncovered in the flat for 4-5 free dump-offs.',
      },
      {
        id: 'tm-downs',
        name: 'Josh Downs',
        position: 'WR',
        team: 'IND',
        opponent: 'BUF',
        baseDownTargetShare: 22.0,
        twoMinuteTargetShare: 36.0,
        targetShareDelta: +14.0,
        twoMinutePaceSecondsPerSnap: 18.0,
        preventShellCushionYardsAllowed: 7.6,
        catchRateIn2Minute: 82.5,
        trailingGameScriptProbability: 68.0,
        projectedTwoMinuteTargets: 4.2,
        tacticalRole: 'Slot Cushion Vacuum',
        verdict: 'Flacco runs hyper-tempo 2-minute drill; Downs operates in the soft intermediate underbelly of Buffalo Cover-4 prevent shell.',
      },
      {
        id: 'tm-shakir',
        name: 'Khalil Shakir',
        position: 'WR',
        team: 'BUF',
        opponent: 'IND',
        baseDownTargetShare: 20.5,
        twoMinuteTargetShare: 34.0,
        targetShareDelta: +13.5,
        twoMinutePaceSecondsPerSnap: 19.1,
        preventShellCushionYardsAllowed: 7.2,
        catchRateIn2Minute: 92.0,
        trailingGameScriptProbability: 45.0,
        projectedTwoMinuteTargets: 3.5,
        tacticalRole: 'Slot Cushion Vacuum',
        verdict: 'Near 100% catch rate on hurry-up crossers. Allen trust in Shakir hands late in halves yields rapid PPR point accumulation.',
      },
      {
        id: 'tm-kittle',
        name: 'George Kittle',
        position: 'TE',
        team: 'SF',
        opponent: 'TB',
        baseDownTargetShare: 23.0,
        twoMinuteTargetShare: 35.5,
        targetShareDelta: +12.5,
        twoMinutePaceSecondsPerSnap: 18.5,
        preventShellCushionYardsAllowed: 8.0,
        catchRateIn2Minute: 84.0,
        trailingGameScriptProbability: 42.0,
        projectedTwoMinuteTargets: 3.2,
        tacticalRole: 'Middle Seam Settle',
        verdict: 'Bowles exotic prevent looks leave the middle void unprotected; Purdy defaults to Kittle sitting in zone seams.',
      },
      {
        id: 'tm-achane',
        name: "De'Von Achane",
        position: 'RB',
        team: 'MIA',
        opponent: 'LAR',
        baseDownTargetShare: 18.5,
        twoMinuteTargetShare: 31.0,
        targetShareDelta: +12.5,
        twoMinutePaceSecondsPerSnap: 16.8,
        preventShellCushionYardsAllowed: 8.8,
        catchRateIn2Minute: 86.0,
        trailingGameScriptProbability: 55.0,
        projectedTwoMinuteTargets: 3.8,
        tacticalRole: 'Checkdown Escape Valve',
        verdict: 'Miami top-ranked 16.8s hurry-up tempo creates defensive communication breakdowns, allowing Achane space on wheel routes.',
      },
    ],
  };

  return NextResponse.json(data);
}
