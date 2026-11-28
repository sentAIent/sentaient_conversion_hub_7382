import { NextResponse } from 'next/server';

export interface DefensiveDisguiseProfile {
  id: string;
  defenseTeam: string;
  defensiveCoordinator: string;
  opponentTeam: string;
  opponentQB: string;
  postSnapRotationRatePct: number; // e.g. 44.8% of snaps rotate post-snap
  primaryDisguiseLook: string; // e.g. "Pre-Snap 2-High Shell rotating to Inverted Cover-3 Buzz"
  qbEpaDropVsDisguise: number; // e.g. -0.42 EPA/play
  qbTurnoverWorthyPlayRateVsDisguisePct: number; // e.g. 6.8%
  preSnapMotionResponse: {
    offenseMotionRatePct: number;
    motionSeparationBoostYds: number; // e.g. +0.82 yds
    defenseExposesSchemePct: number; // 78% reveals man vs zone
    primaryMotionBeneficiary: string;
  };
  tacticalVerdict: string;
}

const DISGUISE_DATA: DefensiveDisguiseProfile[] = [
  {
    id: 'disguise-1',
    defenseTeam: 'CLE',
    defensiveCoordinator: 'Jim Schwartz',
    opponentTeam: 'PIT',
    opponentQB: 'Russell Wilson',
    postSnapRotationRatePct: 46.2,
    primaryDisguiseLook: 'Two-High Safety Shell rotating to Single-High Cover-1 Blitz at Snap',
    qbEpaDropVsDisguise: -0.48,
    qbTurnoverWorthyPlayRateVsDisguisePct: 7.4,
    preSnapMotionResponse: {
      offenseMotionRatePct: 41.0,
      motionSeparationBoostYds: 0.65,
      defenseExposesSchemePct: 62.0,
      primaryMotionBeneficiary: 'Roman Wilson (Slot motion creates leverage against nickel safety)'
    },
    tacticalVerdict: 'Schwartz disguise disguises safety blitzes effectively. Wilson historically holds the ball 3.1+ seconds vs rotating shells, increasing sack and strip-sack probability significantly.'
  },
  {
    id: 'disguise-2',
    defenseTeam: 'SEA',
    defensiveCoordinator: 'Mike Macdonald',
    opponentTeam: 'ARI',
    opponentQB: 'Kyler Murray',
    postSnapRotationRatePct: 52.4,
    primaryDisguiseLook: 'Showing Cover-0 blitz mug front, dropping into Cover-6 Quarters/Half',
    qbEpaDropVsDisguise: -0.36,
    qbTurnoverWorthyPlayRateVsDisguisePct: 6.1,
    preSnapMotionResponse: {
      offenseMotionRatePct: 58.0,
      motionSeparationBoostYds: 0.94,
      defenseExposesSchemePct: 84.0,
      primaryMotionBeneficiary: 'Trey McBride (Motion clears underneath linebackers)'
    },
    tacticalVerdict: 'Macdonald runs the NFL highest rotation rate. Murray struggled in prior meetings reading delayed second-level drops. Underneath tight end targets are the primary release valve.'
  },
  {
    id: 'disguise-3',
    defenseTeam: 'HOU',
    defensiveCoordinator: 'DeMeco Ryans',
    opponentTeam: 'DET',
    opponentQB: 'Jared Goff',
    postSnapRotationRatePct: 38.0,
    primaryDisguiseLook: 'Static Cover-3 with late cornerback bail',
    qbEpaDropVsDisguise: -0.18,
    qbTurnoverWorthyPlayRateVsDisguisePct: 3.2,
    preSnapMotionResponse: {
      offenseMotionRatePct: 68.5,
      motionSeparationBoostYds: 1.15,
      defenseExposesSchemePct: 91.0,
      primaryMotionBeneficiary: 'Amon-Ra St. Brown & Jahmyr Gibbs (Ben Johnson pre-snap shifts)'
    },
    tacticalVerdict: 'Lions elite pre-snap motion rate (68.5%) forces Texans into showing coverage cards early. Goff processes static rotations with +0.24 EPA/play.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    engine: 'Defensive Disguise & Pre-Snap Motion Rotation Decoder v2.8',
    profiles: DISGUISE_DATA
  });
}
