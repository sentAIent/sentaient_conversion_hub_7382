import { NextResponse } from 'next/server';

export interface BustAutopsyCase {
  id: string;
  playerName: string;
  team: string;
  position: string;
  fantasyOutputRecorded: number; // e.g. 4.2 pts
  projectedBaseline: number; // e.g. 15.8 pts
  processScore: number; // 0 - 100 (100 = flawless opportunity, 0 = bench role)
  luckScore: number; // 0 - 100 (100 = extreme bad luck casualty)
  
  autopsyFindings: {
    snapShareRecordedPct: number;
    routeParticipationPct: number;
    targetsOrCarries: number;
    lostTouchdownsCasualties: string[]; // e.g. "Called back by offensive holding", "Inaccurate QB overthrow"
  };

  forensicVerdict: 'BAD LUCK CASUALTY (STRONG BUY-LOW)' | 'STRUCTURAL PROCESS COLLAPSE (SELL/DROP)' | 'HEALTHY HOLD';
  forensicPathologySummary: string;
}

const BUST_CASES: BustAutopsyCase[] = [
  {
    id: 'bust-1',
    playerName: 'Kenneth Walker III',
    team: 'SEA',
    position: 'RB',
    fantasyOutputRecorded: 5.4,
    projectedBaseline: 16.2,
    processScore: 88,
    luckScore: 94,
    autopsyFindings: {
      snapShareRecordedPct: 74.2,
      routeParticipationPct: 58.0,
      targetsOrCarries: 19,
      lostTouchdownsCasualties: [
        '18-yard rushing touchdown nullified by illegal shift penalty',
        'Tackled at the 1-inch line on 1st & goal before QB sneak TD'
      ]
    },
    forensicVerdict: 'BAD LUCK CASUALTY (STRONG BUY-LOW)',
    forensicPathologySummary: 'High-volume process was pristine. Walker dominated 74% of snaps and 19 opportunities. Two fluky goal-line sequences erased 12+ fantasy points. Do not bench; aggressive buy-low window.'
  },
  {
    id: 'bust-2',
    playerName: 'Noah Fant',
    team: 'NO',
    position: 'TE',
    fantasyOutputRecorded: 2.1,
    projectedBaseline: 9.8,
    processScore: 22,
    luckScore: 18,
    autopsyFindings: {
      snapShareRecordedPct: 34.0,
      routeParticipationPct: 29.5,
      targetsOrCarries: 2,
      lostTouchdownsCasualties: [
        'Demoted behind Juwan Johnson in 11-personnel',
        'Pulled from pass-catching downs due to groin tightness'
      ]
    },
    forensicVerdict: 'STRUCTURAL PROCESS COLLAPSE (SELL/DROP)',
    forensicPathologySummary: 'This was not bad luck. Fant suffered a severe structural role collapse, running routes on less than 30% of dropbacks while Juwan Johnson absorbed high-value red zone snaps. Safe to drop or trade away.'
  },
  {
    id: 'bust-3',
    playerName: 'Roman Wilson',
    team: 'PIT',
    position: 'WR',
    fantasyOutputRecorded: 3.6,
    projectedBaseline: 11.4,
    processScore: 82,
    luckScore: 89,
    autopsyFindings: {
      snapShareRecordedPct: 81.0,
      routeParticipationPct: 84.5,
      targetsOrCarries: 7,
      lostTouchdownsCasualties: [
        '42-yard deep post overthrow by Russell Wilson',
        'End-zone pass broken up on defensive pass interference (no fantasy points awarded)'
      ]
    },
    forensicVerdict: 'BAD LUCK CASUALTY (STRONG BUY-LOW)',
    forensicPathologySummary: 'Ran routes on 84.5% of dropbacks and created 3.8 yards of separation. Drew a 36-yard pass interference penalty in the end zone that set up a 1-yard plunge. Underlying role is that of a weekly WR2.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    engine: 'Tuesday Morning Post-Game Forensic Autopsy Engine v2.4',
    totalAutopsies: BUST_CASES.length,
    autopsies: BUST_CASES
  });
}
