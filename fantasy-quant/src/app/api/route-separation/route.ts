import { NextResponse } from 'next/server';

export interface SeparationMetric {
  id: string;
  playerName: string;
  team: string;
  position: 'WR' | 'TE';
  avgSeparationAtCatchPointYds: number; // e.g. 3.92 yds (league avg 2.85)
  routeWinRatePressManPct: number; // e.g. 62.4%
  firstReadTargetSharePct: number; // e.g. 29.5%
  openTargetRateIgnoredPct: number; // % of routes open >3.0 yds where QB threw elsewhere / took sack
  contestedCatchRatePct: number; // % of targets contested
  archetypeTag: 'OPEN BUT IGNORED (BREAKOUT IMMINENT)' | 'CONTESTED FRAUD (REGRESSION RISK)' | 'ELITE SEPARATOR' | 'STABLE CHAIN MOVER';
  trackingInsight: string;
}

const SEPARATION_DATA: SeparationMetric[] = [
  {
    id: 'sep-1',
    playerName: 'Roman Wilson',
    team: 'PIT',
    position: 'WR',
    avgSeparationAtCatchPointYds: 3.84,
    routeWinRatePressManPct: 58.2,
    firstReadTargetSharePct: 18.5,
    openTargetRateIgnoredPct: 34.2,
    contestedCatchRatePct: 11.0,
    archetypeTag: 'OPEN BUT IGNORED (BREAKOUT IMMINENT)',
    trackingInsight: 'Creating a staggering 3.84 yards of average separation on intermediate dig and corner routes, but Russell Wilson has taken sacks or dumped to TEs on 34% of these reps. Target volume explosion is primed when play-action timing clicks.'
  },
  {
    id: 'sep-2',
    playerName: 'George Pickens',
    team: 'DAL',
    position: 'WR',
    avgSeparationAtCatchPointYds: 2.12,
    routeWinRatePressManPct: 44.0,
    firstReadTargetSharePct: 31.0,
    openTargetRateIgnoredPct: 12.0,
    contestedCatchRatePct: 42.5,
    archetypeTag: 'CONTESTED FRAUD (REGRESSION RISK)',
    trackingInsight: 'Averaging only 2.12 yards of separation with an unsustainable 42.5% contested catch rate on the boundary for Dallas. While thriving alongside CeeDee Lamb under the franchise tag, reliance on acrobatic boundary snatches leaves him vulnerable to single-game bust floors against press-bail corners.'
  },
  {
    id: 'sep-3',
    playerName: 'AJ Barner',
    team: 'SEA',
    position: 'TE',
    avgSeparationAtCatchPointYds: 3.65,
    routeWinRatePressManPct: 61.0,
    firstReadTargetSharePct: 22.4,
    openTargetRateIgnoredPct: 18.0,
    contestedCatchRatePct: 14.5,
    archetypeTag: 'ELITE SEPARATOR',
    trackingInsight: 'Dominating seam and flat routes with 3.65 yards of separation against linebackers and nickel safeties. High separation ensures dependable PPR catch conversion for Sam Darnold.'
  },
  {
    id: 'sep-4',
    playerName: 'Tory Horton',
    team: 'CAR',
    position: 'WR',
    avgSeparationAtCatchPointYds: 3.95,
    routeWinRatePressManPct: 64.8,
    firstReadTargetSharePct: 24.0,
    openTargetRateIgnoredPct: 29.0,
    contestedCatchRatePct: 12.2,
    archetypeTag: 'OPEN BUT IGNORED (BREAKOUT IMMINENT)',
    trackingInsight: 'Elite burst off the line with 64.8% win rate vs press. Bryce Young is missing him on deep go-balls by an average of 2.1 air yards. Cheap high-ceiling stash before public catches up.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    engine: 'NextGen Computer-Vision Route Geometry & Separation Model v4.0',
    totalReceiversTracked: SEPARATION_DATA.length,
    receivers: SEPARATION_DATA
  });
}
