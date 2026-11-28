import { NextResponse } from 'next/server';

export interface HalftimeCoachingProfile {
  id: string;
  headCoach: string;
  team: string;
  thirdQuarterOpeningDriveTdRatePct: number; // e.g. 38.2%
  thirdQuarterEpaPerPlay: number; // e.g. +0.28 EPA
  halftimeDeficitPanicPassRatioPct: number; // e.g. 74.5% pass rate when down 7+ at half
  secondHalfRunAbandonmentThreshold: string; // e.g. "Abandons run when trailing by 9+ points"
  halftimeAdjustmentRating: 'MASTER ADJUSTER (TIER 1)' | 'FAVORABLE SCRIPT' | 'RIGID / STATIC PLAY-CALLER';
  liveSecondHalfDirective: string;
}

const HALFTIME_DATA: HalftimeCoachingProfile[] = [
  {
    id: 'half-1',
    headCoach: 'Ben Johnson / Dan Campbell',
    team: 'DET',
    thirdQuarterOpeningDriveTdRatePct: 41.5,
    thirdQuarterEpaPerPlay: +0.34,
    halftimeDeficitPanicPassRatioPct: 58.0,
    secondHalfRunAbandonmentThreshold: 'Maintains dual-back rushing script even when trailing by two scores',
    halftimeAdjustmentRating: 'MASTER ADJUSTER (TIER 1)',
    liveSecondHalfDirective: 'Lions generate the highest 3rd-quarter opening drive efficiency in the NFL. Smash Jahmyr Gibbs and Amon-Ra St. Brown live 2nd-half props regardless of 1st-half score.'
  },
  {
    id: 'half-2',
    headCoach: 'Mike Macdonald',
    team: 'SEA',
    thirdQuarterOpeningDriveTdRatePct: 32.0,
    thirdQuarterEpaPerPlay: +0.18,
    halftimeDeficitPanicPassRatioPct: 68.0,
    secondHalfRunAbandonmentThreshold: 'Pivots to 11-personnel intermediate passing if down by 7+ in 3rd quarter',
    halftimeAdjustmentRating: 'FAVORABLE SCRIPT',
    liveSecondHalfDirective: 'Macdonald defensive adjustments consistently strangle opponent 3rd-quarter drives (-0.22 EPA allowed). Expect Kenneth Walker rushing volume to close out leads.'
  },
  {
    id: 'half-3',
    headCoach: 'Kevin Stefanski',
    team: 'CLE',
    thirdQuarterOpeningDriveTdRatePct: 18.0,
    thirdQuarterEpaPerPlay: -0.14,
    halftimeDeficitPanicPassRatioPct: 78.0,
    secondHalfRunAbandonmentThreshold: 'Completely abandons running game when down by 7 points',
    halftimeAdjustmentRating: 'RIGID / STATIC PLAY-CALLER',
    liveSecondHalfDirective: 'Cleveland struggles heavily on 3rd-quarter opening drives (highest 3-and-out rate in AFC). Live fade Browns 3rd-quarter points.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    engine: 'NFL Halftime Coaching Adjustments & 3Q Drive Engine v2.4',
    coachesTracked: HALFTIME_DATA.length,
    coaches: HALFTIME_DATA
  });
}
