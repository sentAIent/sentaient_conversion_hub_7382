import { NextResponse } from 'next/server';

export interface ClockBleedGame {
  id: string;
  game: string;
  favoredTeam: string;
  spread: number;
  blowoutBenchingRisk: 'HIGH' | 'MODERATE' | 'LOW';
  designatedCloserRB: string;
  starterAtRiskOfBenching: string;
  victoryFormationKneelDownDrain: {
    qbKneelDownExpectedYards: number; // e.g. -3.0 yds
    kneelDownBadBeatAlert: string;
  };
  livePropProtectionDirective: string;
}

const CLOCK_BLEED_DATA: ClockBleedGame[] = [
  {
    id: 'bleed-1',
    game: 'PHI @ DAL',
    favoredTeam: 'PHI (-7.0)',
    spread: 7.0,
    blowoutBenchingRisk: 'HIGH',
    designatedCloserRB: 'Kenneth Gainwell / Saquon Barkley rotated out if up 17+',
    starterAtRiskOfBenching: 'Saquon Barkley & Jalen Hurts (4Q early seat risk)',
    victoryFormationKneelDownDrain: {
      qbKneelDownExpectedYards: -3.0,
      kneelDownBadBeatAlert: 'Jalen Hurts rushing prop line (38.5) at risk if Philadelphia kneels 3 times from shotgun (-3 yds).'
    },
    livePropProtectionDirective: 'If betting player props, prefer 1st-Half lines or Alt Over lines that hit early before 4th quarter clock runout.'
  },
  {
    id: 'bleed-2',
    game: 'DET @ HOU',
    favoredTeam: 'HOU (-1.5)',
    spread: 1.5,
    blowoutBenchingRisk: 'LOW',
    designatedCloserRB: 'David Montgomery (Detroit preferred 4-minute drill salt-the-game weapon)',
    starterAtRiskOfBenching: 'None (Tight 60-minute competitive game script)',
    victoryFormationKneelDownDrain: {
      qbKneelDownExpectedYards: -1.0,
      kneelDownBadBeatAlert: 'Tight finish expected; no premature victory formation.'
    },
    livePropProtectionDirective: 'Green light for 4th quarter rushing and receiving volume; starters will play through final gun.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    engine: 'Game-Closing Clock Bleed & Victory Formation Forecaster v2.2',
    gamesTracked: CLOCK_BLEED_DATA.length,
    games: CLOCK_BLEED_DATA
  });
}
