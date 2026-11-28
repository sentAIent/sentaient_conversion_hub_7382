import { NextResponse } from 'next/server';

export interface ShortWeekFatigueMatchup {
  id: string;
  game: string;
  roadTeam: string;
  homeTeam: string;
  daysRestRoadTeam: number; // e.g. 3 (Thursday short week)
  daysRestHomeTeam: number; // e.g. 4
  timeZoneChangeHours: number; // e.g. 3 hours (West to East)
  roadTeamEpaDeclinePct: number; // -14.2% EPA
  softTissueReInjuryRiskMultiplier: string; // "2.1x elevated hamstring/calf flare-up risk"
  fatigueRiskLevel: 'CRITICAL SHORT-WEEK FATIGUE' | 'MODERATE TRAVEL SQUEEZE' | 'RESTED ADVANTAGE';
  quantDirective: string;
}

const FATIGUE_DATA: ShortWeekFatigueMatchup[] = [
  {
    id: 'fatigue-1',
    game: 'SEA @ ARI (Thursday Night Football)',
    roadTeam: 'SEA',
    homeTeam: 'ARI',
    daysRestRoadTeam: 3,
    daysRestHomeTeam: 4,
    timeZoneChangeHours: 1,
    roadTeamEpaDeclinePct: -14.2,
    softTissueReInjuryRiskMultiplier: '2.1x Risk on 72-hour turnaround',
    fatigueRiskLevel: 'CRITICAL SHORT-WEEK FATIGUE',
    quantDirective: 'Playing on 3 days rest severely deflates offensive pacing. Running back snap rotation will be expanded; expect Kenneth Walker to share touches with backup in 2nd half.'
  },
  {
    id: 'fatigue-2',
    game: 'DET @ HOU (Sunday Night - 7 Days Rest)',
    roadTeam: 'DET',
    homeTeam: 'HOU',
    daysRestRoadTeam: 7,
    daysRestHomeTeam: 10, // Texans off Thursday mini-bye
    timeZoneChangeHours: 1,
    roadTeamEpaDeclinePct: -3.0,
    softTissueReInjuryRiskMultiplier: 'Baseline 1.0x',
    fatigueRiskLevel: 'RESTED ADVANTAGE',
    quantDirective: 'Texans hold a 3-day rest advantage from their mini-bye, giving pass rushers fresh legs to challenge Detroit offensive front.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    engine: 'NFL Circadian Travel Lag & Short-Week Fatigue Engine v2.0',
    matchups: FATIGUE_DATA
  });
}
