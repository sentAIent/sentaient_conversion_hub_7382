import { NextResponse } from 'next/server';

export interface KickerProfile {
  id: string;
  kickerName: string;
  team: string;
  opponent: string;
  headCoach: string;
  coachFourthDownGoRatePct: number; // e.g. 38% (High go rate hurts kicker)
  redZoneStallRatePct: number; // e.g. 58.4% (stalls between 20-38 yard line = FG spike)
  stadiumElevationFt: number; // e.g. 5,280 ft (Denver) vs 20 ft
  projectedFieldGoalAttempts: number; // e.g. 2.8 FGA
  projectedExtraPoints: number;
  projectedKickerPPG: number;
  fgomGrade: 'SMASH START (TIER 1)' | 'FAVORABLE VOLUME' | 'FADE (COACH 4TH DOWN BIAS)';
  quantKickerVerdict: string;
}

const KICKER_DATA: KickerProfile[] = [
  {
    id: 'kicker-1',
    kickerName: 'Brandon Aubrey',
    team: 'DAL',
    opponent: 'PHI',
    headCoach: 'Mike McCarthy',
    coachFourthDownGoRatePct: 18.2, // Conservative, relies heavily on Aubrey 55+ yard leg
    redZoneStallRatePct: 62.4, // Cowboys move ball between the 20s then stall
    stadiumElevationFt: 430,
    projectedFieldGoalAttempts: 3.1,
    projectedExtraPoints: 2.2,
    projectedKickerPPG: 12.4,
    fgomGrade: 'SMASH START (TIER 1)',
    quantKickerVerdict: 'Elite 60+ yard range combined with a conservative head coach who takes 3 points rather than rolling the dice on 4th down. Offense stalls inside the 35 constantly.'
  },
  {
    id: 'kicker-2',
    kickerName: 'Jake Bates',
    team: 'DET',
    opponent: 'HOU',
    headCoach: 'Dan Campbell',
    coachFourthDownGoRatePct: 44.0, // Campbell notoriously goes for it on 4th & short in FG range
    redZoneStallRatePct: 34.0, // Lions convert touchdowns at 66% clip
    stadiumElevationFt: 50,
    projectedFieldGoalAttempts: 1.2,
    projectedExtraPoints: 4.5,
    projectedKickerPPG: 7.8,
    fgomGrade: 'FADE (COACH 4TH DOWN BIAS)',
    quantKickerVerdict: 'Despite Detroit explosive offense, Dan Campbell leads the NFL in 4th-down conversion attempts inside the opponent 35-yard line. Touchdown efficiency caps field goal attempts.'
  },
  {
    id: 'kicker-3',
    kickerName: 'Wil Lutz',
    team: 'DEN',
    opponent: 'KC',
    headCoach: 'Sean Payton',
    coachFourthDownGoRatePct: 19.5,
    redZoneStallRatePct: 64.0,
    stadiumElevationFt: 5280, // Denver Mile High altitude
    projectedFieldGoalAttempts: 2.9,
    projectedExtraPoints: 1.8,
    projectedKickerPPG: 11.2,
    fgomGrade: 'SMASH START (TIER 1)',
    quantKickerVerdict: 'Mile High thin air adds +4.8 yards of true ball carry. Bo Nix offense stalls frequently in the fringe red zone; Payton dials up 50+ yard attempts with high confidence.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    engine: 'Kicker Field Goal Opportunity Model (FGOM) v2.5',
    kickersTracked: KICKER_DATA.length,
    kickers: KICKER_DATA
  });
}
