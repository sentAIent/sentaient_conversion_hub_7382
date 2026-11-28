import { NextResponse } from 'next/server';

export interface MotionPlayerTelemetry {
  id: string;
  name: string;
  team: string;
  position: string;
  opponent: string;
  snapCount: number;
  motionRate: number; // % of snaps sent in motion
  yprrMotion: number; // Yards per route run when in motion
  yprrStatic: number; // Yards per route run when static
  mamScore: number; // Motion Advantage Multiplier
  losBurstMph: number; // Average speed at line of scrimmage snap in mph
  cushionGainYds: number; // Extra separation cushion gained via motion
  manZoneTellRate: number; // % of pre-snap motions that force defensive coverage reveal
  oppDefMotionVulnerability: number; // 0-100 score (higher = defense struggles vs motion)
  roleArchetype: 'Cheat Motion Weapon' | 'Jet/Orbit Threat' | 'Dual Separator' | 'Static Possession Anchor';
  verdict: string;
  keyStats: {
    targetShareInMotion: number;
    adotInMotion: number;
    epaPerTargetInMotion: number;
  };
}

export interface MotionTelemetryResponse {
  slateWeek: number;
  slateAverageMotionRate: number;
  topMotionSeparators: MotionPlayerTelemetry[];
  teamMotionRankings: {
    team: string;
    motionSnapRate: number;
    epaPerPlayMotion: number;
    playcaller: string;
    motionTendency: 'League Leader (Cheat Motion)' | 'High Tempo' | 'Average' | 'Static Pro-Style';
  }[];
  defensiveDisciplineRankings: {
    team: string;
    motionAllowedYpa: number;
    blownCoverageRateOnMotion: number;
    vulnerabilityGrade: 'Extreme Liability' | 'Vulnerable' | 'Disciplined' | 'Lockdown';
  }[];
}

export async function GET() {
  const telemetryData: MotionTelemetryResponse = {
    slateWeek: 10,
    slateAverageMotionRate: 46.8,
    topMotionSeparators: [
      {
        id: 'p1',
        name: 'Deebo Samuel',
        team: 'SF',
        position: 'WR',
        opponent: 'TB',
        snapCount: 54,
        motionRate: 64.2,
        yprrMotion: 3.42,
        yprrStatic: 1.88,
        mamScore: 1.82,
        losBurstMph: 12.8,
        cushionGainYds: 2.4,
        manZoneTellRate: 88.5,
        oppDefMotionVulnerability: 74.2,
        roleArchetype: 'Cheat Motion Weapon',
        verdict: 'Elite Smash Spot: Buccaneers second-level linebackers struggle with eye discipline against Shanahan orbit motions.',
        keyStats: {
          targetShareInMotion: 32.4,
          adotInMotion: 6.8,
          epaPerTargetInMotion: 0.58,
        },
      },
      {
        id: 'p2',
        name: 'Tyreek Hill',
        team: 'MIA',
        position: 'WR',
        opponent: 'LAR',
        snapCount: 58,
        motionRate: 68.9,
        yprrMotion: 3.86,
        yprrStatic: 2.12,
        mamScore: 1.82,
        losBurstMph: 14.1,
        cushionGainYds: 3.1,
        manZoneTellRate: 91.2,
        oppDefMotionVulnerability: 82.5,
        roleArchetype: 'Cheat Motion Weapon',
        verdict: 'God-Tier Free Release: McDaniel cheat motion negates press coverage, giving Hill top-end acceleration into open field.',
        keyStats: {
          targetShareInMotion: 36.8,
          adotInMotion: 12.4,
          epaPerTargetInMotion: 0.64,
        },
      },
      {
        id: 'p3',
        name: 'Amon-Ra St. Brown',
        team: 'DET',
        position: 'WR',
        opponent: 'HOU',
        snapCount: 61,
        motionRate: 52.4,
        yprrMotion: 2.94,
        yprrStatic: 2.48,
        mamScore: 1.19,
        losBurstMph: 9.6,
        cushionGainYds: 1.8,
        manZoneTellRate: 84.1,
        oppDefMotionVulnerability: 62.0,
        roleArchetype: 'Dual Separator',
        verdict: 'High-floor master: Ben Johnson shifts St. Brown to reveal bracket coverage, converting short drag routes on 3rd down.',
        keyStats: {
          targetShareInMotion: 28.5,
          adotInMotion: 7.9,
          epaPerTargetInMotion: 0.44,
        },
      },
      {
        id: 'p4',
        name: 'Rashee Rice',
        team: 'KC',
        position: 'WR',
        opponent: 'DEN',
        snapCount: 56,
        motionRate: 58.1,
        yprrMotion: 3.15,
        yprrStatic: 1.95,
        mamScore: 1.62,
        losBurstMph: 11.2,
        cushionGainYds: 2.2,
        manZoneTellRate: 86.8,
        oppDefMotionVulnerability: 58.4,
        roleArchetype: 'Cheat Motion Weapon',
        verdict: 'Reid Motion Masterclass: Motion shifts Rice away from Patrick Surtain II shadow into the slot for YAC opportunities.',
        keyStats: {
          targetShareInMotion: 31.0,
          adotInMotion: 5.6,
          epaPerTargetInMotion: 0.52,
        },
      },
      {
        id: 'p5',
        name: 'Christian McCaffrey',
        team: 'SF',
        position: 'RB',
        opponent: 'TB',
        snapCount: 48,
        motionRate: 44.5,
        yprrMotion: 2.76,
        yprrStatic: 1.54,
        mamScore: 1.79,
        losBurstMph: 10.4,
        cushionGainYds: 2.6,
        manZoneTellRate: 94.0,
        oppDefMotionVulnerability: 74.2,
        roleArchetype: 'Dual Separator',
        verdict: 'Ultimate Coverage Dictator: Pre-snap empty motion forces defense to tip whether an LB or safety has man-match responsibility.',
        keyStats: {
          targetShareInMotion: 24.2,
          adotInMotion: 4.1,
          epaPerTargetInMotion: 0.49,
        },
      },
      {
        id: 'p6',
        name: 'Jayden Reed',
        team: 'GB',
        position: 'WR',
        opponent: 'CHI',
        snapCount: 46,
        motionRate: 61.4,
        yprrMotion: 3.28,
        yprrStatic: 1.74,
        mamScore: 1.89,
        losBurstMph: 13.4,
        cushionGainYds: 2.7,
        manZoneTellRate: 81.3,
        oppDefMotionVulnerability: 68.0,
        roleArchetype: 'Jet/Orbit Threat',
        verdict: 'Matt LaFleur Jet Engine: 60%+ of explosive plays originate from orbital backfield motion creating edge leverage.',
        keyStats: {
          targetShareInMotion: 34.6,
          adotInMotion: 9.2,
          epaPerTargetInMotion: 0.61,
        },
      },
      {
        id: 'p7',
        name: 'George Kittle',
        team: 'SF',
        position: 'TE',
        opponent: 'TB',
        snapCount: 52,
        motionRate: 48.7,
        yprrMotion: 2.88,
        yprrStatic: 1.82,
        mamScore: 1.58,
        losBurstMph: 9.1,
        cushionGainYds: 1.9,
        manZoneTellRate: 85.0,
        oppDefMotionVulnerability: 74.2,
        roleArchetype: 'Dual Separator',
        verdict: 'Mismatch Nightmare: Shift from inline Y to slot creates immediate leverage against Tampa Cover-3 seams.',
        keyStats: {
          targetShareInMotion: 26.5,
          adotInMotion: 8.4,
          epaPerTargetInMotion: 0.51,
        },
      },
      {
        id: 'p8',
        name: 'Tank Dell',
        team: 'HOU',
        position: 'WR',
        opponent: 'DET',
        snapCount: 50,
        motionRate: 46.2,
        yprrMotion: 2.62,
        yprrStatic: 1.85,
        mamScore: 1.42,
        losBurstMph: 11.8,
        cushionGainYds: 2.1,
        manZoneTellRate: 79.5,
        oppDefMotionVulnerability: 66.8,
        roleArchetype: 'Jet/Orbit Threat',
        verdict: 'Perimeter Release Savior: Motion bypasses physical boundary jam, allowing Dell to stack defensive backs on intermediate crosses.',
        keyStats: {
          targetShareInMotion: 25.8,
          adotInMotion: 11.2,
          epaPerTargetInMotion: 0.46,
        },
      },
      {
        id: 'p9',
        name: 'Mike Evans',
        team: 'TB',
        position: 'WR',
        opponent: 'SF',
        snapCount: 55,
        motionRate: 14.2,
        yprrMotion: 1.92,
        yprrStatic: 2.24,
        mamScore: 0.86,
        losBurstMph: 6.2,
        cushionGainYds: 0.4,
        manZoneTellRate: 51.0,
        oppDefMotionVulnerability: 42.1,
        roleArchetype: 'Static Possession Anchor',
        verdict: 'Static Perimeter Heavyweight: Relies on size, box-out contested catches and boundary positioning rather than pre-snap motion.',
        keyStats: {
          targetShareInMotion: 12.0,
          adotInMotion: 13.8,
          epaPerTargetInMotion: 0.32,
        },
      },
    ],
    teamMotionRankings: [
      { team: 'MIA', motionSnapRate: 78.4, epaPerPlayMotion: +0.22, playcaller: 'Mike McDaniel', motionTendency: 'League Leader (Cheat Motion)' },
      { team: 'SF', motionSnapRate: 73.8, epaPerPlayMotion: +0.26, playcaller: 'Kyle Shanahan', motionTendency: 'League Leader (Cheat Motion)' },
      { team: 'DET', motionSnapRate: 67.2, epaPerPlayMotion: +0.21, playcaller: 'Ben Johnson', motionTendency: 'High Tempo' },
      { team: 'LAR', motionSnapRate: 65.0, epaPerPlayMotion: +0.18, playcaller: 'Sean McVay', motionTendency: 'High Tempo' },
      { team: 'GB', motionSnapRate: 64.1, epaPerPlayMotion: +0.19, playcaller: 'Matt LaFleur', motionTendency: 'High Tempo' },
      { team: 'KC', motionSnapRate: 61.5, epaPerPlayMotion: +0.17, playcaller: 'Andy Reid', motionTendency: 'High Tempo' },
      { team: 'PHI', motionSnapRate: 41.2, epaPerPlayMotion: +0.08, playcaller: 'Kellen Moore', motionTendency: 'Average' },
      { team: 'NYG', motionSnapRate: 28.5, epaPerPlayMotion: -0.06, playcaller: 'Brian Daboll', motionTendency: 'Static Pro-Style' },
    ],
    defensiveDisciplineRankings: [
      { team: 'TB', motionAllowedYpa: 8.8, blownCoverageRateOnMotion: 14.6, vulnerabilityGrade: 'Extreme Liability' },
      { team: 'LAR', motionAllowedYpa: 8.4, blownCoverageRateOnMotion: 13.2, vulnerabilityGrade: 'Extreme Liability' },
      { team: 'CHI', motionAllowedYpa: 7.9, blownCoverageRateOnMotion: 10.8, vulnerabilityGrade: 'Vulnerable' },
      { team: 'DET', motionAllowedYpa: 7.6, blownCoverageRateOnMotion: 9.4, vulnerabilityGrade: 'Vulnerable' },
      { team: 'SF', motionAllowedYpa: 6.4, blownCoverageRateOnMotion: 5.8, vulnerabilityGrade: 'Disciplined' },
      { team: 'BAL', motionAllowedYpa: 6.1, blownCoverageRateOnMotion: 4.9, vulnerabilityGrade: 'Lockdown' },
      { team: 'KC', motionAllowedYpa: 5.8, blownCoverageRateOnMotion: 4.2, vulnerabilityGrade: 'Lockdown' },
    ],
  };

  return NextResponse.json(telemetryData);
}
