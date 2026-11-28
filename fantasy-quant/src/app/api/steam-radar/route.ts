import { NextResponse } from 'next/server';

export interface SteamAlert {
  id: string;
  player: string;
  team: string;
  market: string; // e.g. "Rushing Yards"
  retailBookLine: number; // e.g. 64.5 (DraftKings/FanDuel)
  sharpSteamedLine: number; // e.g. 74.5 (Circa/Pinnacle)
  lineDriftDelta: number; // +10.0 yds
  steamVelocityRating: 'EXTREME STEAM (URGENT <90s)' | 'HIGH VELOCITY' | 'MODERATE DRIFT';
  retailSportsbookLagging: string; // "DraftKings, Underdog"
  triggerReason: string; // "Backup RB ruled out with hamstring stiffness"
  recommendedAction: 'SMASH OVER BEFORE BOOK CLOSES' | 'SMASH UNDER';
  edgePct: number;
}

const STEAM_DATA: SteamAlert[] = [
  {
    id: 'steam-1',
    player: 'Kenneth Walker III',
    team: 'SEA',
    market: 'Rushing Yards',
    retailBookLine: 64.5,
    sharpSteamedLine: 74.5,
    lineDriftDelta: +10.0,
    steamVelocityRating: 'EXTREME STEAM (URGENT <90s)',
    retailSportsbookLagging: 'DraftKings & Underdog Fantasy',
    triggerReason: 'Local beat confirms backup Zach Charbonnet will be limited to third downs only. Circa/Pinnacle steamed up 10 yards instantly.',
    recommendedAction: 'SMASH OVER BEFORE BOOK CLOSES',
    edgePct: 24.5
  },
  {
    id: 'steam-2',
    player: 'Noah Fant',
    team: 'NO',
    market: 'Receiving Yards',
    retailBookLine: 28.5,
    sharpSteamedLine: 18.5,
    lineDriftDelta: -10.0,
    steamVelocityRating: 'HIGH VELOCITY',
    retailSportsbookLagging: 'FanDuel & PrizePicks',
    triggerReason: 'Saints pre-game drills show Juwan Johnson running with 1st-team 11-personnel group. Sharp syndicates pounding the Under.',
    recommendedAction: 'SMASH UNDER',
    edgePct: 31.0
  },
  {
    id: 'steam-3',
    player: 'Russell Wilson',
    team: 'PIT',
    market: 'Passing Completions',
    retailBookLine: 19.5,
    sharpSteamedLine: 16.5,
    lineDriftDelta: -3.0,
    steamVelocityRating: 'HIGH VELOCITY',
    retailSportsbookLagging: 'DraftKings & Caesars',
    triggerReason: '21mph sustained wind gusts confirmed at Huntington Bank Field. Heavy ground-game script locked.',
    recommendedAction: 'SMASH UNDER',
    edgePct: 18.2
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    engine: 'Real-Time Sportsbook Steam Velocity & Latency Radar v3.4',
    timestamp: new Date().toISOString(),
    activeSteamAlertsCount: STEAM_DATA.length,
    alerts: STEAM_DATA
  });
}
