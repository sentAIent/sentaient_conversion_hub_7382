import { NextResponse } from 'next/server';

export interface LeagueAllPlayTeam {
  teamId: string;
  teamName: string;
  actualRecord: string; // e.g. "6-3"
  actualStandingSeed: number; // e.g. 2
  allPlayRecord: string; // e.g. "72-27 (72.7%)"
  allPlayRank: number; // e.g. 1
  pointsScoredFor: number;
  pointsScoredAgainst: number;
  scheduleLuckScorePct: number; // e.g. -24.5% (Very Unlucky) or +38.2% (Lucky Fraud)
  trueSkillPowerRating: number; // 0 - 100
  tierClassification: 'TRUE TITLE FAVORITE' | 'UNLUCKY SLEEPER' | 'PAPER TIGER (FRAUD)' | 'REBUILDING LOTTERY';
  forensicSummary: string;
}

const ALL_PLAY_DATA: LeagueAllPlayTeam[] = [
  {
    teamId: 'team-1',
    teamName: 'My Fantasy Squad',
    actualRecord: '6-3',
    actualStandingSeed: 2,
    allPlayRecord: '74-25 (74.7%)',
    allPlayRank: 1,
    pointsScoredFor: 1245.8,
    pointsScoredAgainst: 1120.4,
    scheduleLuckScorePct: +4.2,
    trueSkillPowerRating: 92.4,
    tierClassification: 'TRUE TITLE FAVORITE',
    forensicSummary: 'Ranks #1 in true all-play winning percentage and starting lineup depth. Dominance is statistically authentic.'
  },
  {
    teamId: 'team-2',
    teamName: 'Gridiron Ghost (Team 7)',
    actualRecord: '4-5',
    actualStandingSeed: 8,
    allPlayRecord: '62-37 (62.6%)',
    allPlayRank: 3,
    pointsScoredFor: 1210.2,
    pointsScoredAgainst: 1298.5,
    scheduleLuckScorePct: -34.8,
    trueSkillPowerRating: 84.1,
    tierClassification: 'UNLUCKY SLEEPER',
    forensicSummary: 'Ranks #3 in true all-play wins but suffered through the league most brutal schedule (highest points against). Dangerous dark horse if they squeeze into Seed 6.'
  },
  {
    teamId: 'team-3',
    teamName: 'Apex Predator (Team 4)',
    actualRecord: '7-2',
    actualStandingSeed: 1,
    allPlayRecord: '44-55 (44.4%)',
    allPlayRank: 9,
    pointsScoredFor: 1042.0,
    pointsScoredAgainst: 912.4,
    scheduleLuckScorePct: +68.4,
    trueSkillPowerRating: 61.2,
    tierClassification: 'PAPER TIGER (FRAUD)',
    forensicSummary: 'Sitting in 1st place purely on schedule variance (+68% luck score) with the lowest points against in league history. All-play record is under .500; primed for an immediate first-round playoff exit.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    engine: 'True Skill All-Play Matrix & Schedule Luck Evaluator v2.8',
    totalTeamsEvaluated: ALL_PLAY_DATA.length,
    standings: ALL_PLAY_DATA
  });
}
