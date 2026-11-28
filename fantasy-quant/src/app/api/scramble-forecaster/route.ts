import { NextResponse } from 'next/server';

export interface ScrambleProfile {
  id: string;
  qbName: string;
  team: string;
  timeToThrowSeconds: number; // e.g. 3.12s
  offScriptScrambleRatePct: number; // e.g. 18.5%
  scrambleRushingYpg: number; // e.g. 38.4 yds
  manVsZoneRunningBoostPct: number; // +44% rushing vs Man coverage
  scrambleDrillTargetTree: {
    receiverName: string;
    position: string;
    scrambleTargetSharePct: number; // % of off-script throws directed to this player
    scrambleSeparationDeltaYds: number; // +1.4 yds on broken plays
    scrambleArchetypeRole: 'BAILOUT SEAM / SAFETY VALVE' | 'DEEP BACK-OF-ENDZONE CORNER' | 'IMPROV CHECKDOWN';
  }[];
  tacticalVerdict: string;
}

const SCRAMBLE_DATA: ScrambleProfile[] = [
  {
    id: 'scramble-1',
    qbName: 'Russell Wilson',
    team: 'PIT',
    timeToThrowSeconds: 3.18,
    offScriptScrambleRatePct: 21.4,
    scrambleRushingYpg: 22.4,
    manVsZoneRunningBoostPct: +38.0,
    scrambleDrillTargetTree: [
      {
        receiverName: 'Pat Freiermuth',
        position: 'TE',
        scrambleTargetSharePct: 34.0,
        scrambleSeparationDeltaYds: 1.8,
        scrambleArchetypeRole: 'BAILOUT SEAM / SAFETY VALVE'
      },
      {
        receiverName: 'Roman Wilson',
        position: 'WR',
        scrambleTargetSharePct: 28.0,
        scrambleSeparationDeltaYds: 1.5,
        scrambleArchetypeRole: 'DEEP BACK-OF-ENDZONE CORNER'
      },
      {
        receiverName: 'Jaylen Warren',
        position: 'RB',
        scrambleTargetSharePct: 24.0,
        scrambleSeparationDeltaYds: 2.1,
        scrambleArchetypeRole: 'IMPROV CHECKDOWN'
      }
    ],
    tacticalVerdict: 'Wilson holds the ball longer than almost any active starting QB (3.18s). When Myles Garrett flushes him from the pocket, Freiermuth works open along the boundary seam as the #1 scramble target.'
  },
  {
    id: 'scramble-2',
    qbName: 'Sam Darnold',
    team: 'SEA',
    timeToThrowSeconds: 2.88,
    offScriptScrambleRatePct: 14.8,
    scrambleRushingYpg: 18.2,
    manVsZoneRunningBoostPct: +46.0,
    scrambleDrillTargetTree: [
      {
        receiverName: 'AJ Barner',
        position: 'TE',
        scrambleTargetSharePct: 38.5,
        scrambleSeparationDeltaYds: 1.6,
        scrambleArchetypeRole: 'BAILOUT SEAM / SAFETY VALVE'
      },
      {
        receiverName: 'Jaxon Smith-Njigba',
        position: 'WR',
        scrambleTargetSharePct: 32.0,
        scrambleSeparationDeltaYds: 1.4,
        scrambleArchetypeRole: 'DEEP BACK-OF-ENDZONE CORNER'
      }
    ],
    tacticalVerdict: 'Sam Darnold operates with high efficiency on bootlegs and second-reaction rollouts against Arizona single-high looks. Barner is his primary underneath safety net.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    engine: 'NFL QB Scramble-Drill & Off-Script Target Tree Forecaster v2.6',
    profiles: SCRAMBLE_DATA
  });
}
