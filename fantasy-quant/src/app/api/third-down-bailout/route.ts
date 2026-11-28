import { NextResponse } from 'next/server';

export interface BailoutTargetRecord {
  id: string;
  quarterback: string;
  team: string;
  opponent: string;
  bailoutReceiver: string;
  receiverPosition: 'WR' | 'RB' | 'TE';
  receiverArchetype: 'Slot Possession Safety' | 'RB Checkdown Funnel' | 'Contested TE Seam' | 'Quick-Out Specialist';
  blitzTimeToThrowSec: number; // e.g. 1.94s under blitz vs 2.76s normal
  thirdDownBlitzTargetShare: number; // % of 3rd down blitz targets directed to this player
  pressureAdjustedEpa: number; // EPA per play when targeting this player under heat
  firstDownConversionRate: number; // %
  oppDefensiveCoordinator: string;
  oppDef3rdDownBlitzRate: number; // e.g. 44.8% for Brian Flores
  projectedBailoutTargetsWeek10: number; // projected emergency targets
  dfsLeverageGrade: 'Elite Cash Floor' | 'Tournament GPP Leverage' | 'Neutral' | 'Trap';
  analysis: string;
}

export interface ThirdDownBailoutResponse {
  slateWeek: number;
  highestBlitzDefenses: {
    team: string;
    coordinator: string;
    blitzRate3rdDown: number;
    sackPressureRate: number;
    funnelTargetType: 'Underneath Slot' | 'Checkdown RB' | 'Quick Slant';
  }[];
  bailoutLeaders: BailoutTargetRecord[];
}

export async function GET() {
  const data: ThirdDownBailoutResponse = {
    slateWeek: 10,
    highestBlitzDefenses: [
      { team: 'MIN', coordinator: 'Brian Flores', blitzRate3rdDown: 54.2, sackPressureRate: 41.5, funnelTargetType: 'Underneath Slot' },
      { team: 'CLE', coordinator: 'Jim Schwartz', blitzRate3rdDown: 46.8, sackPressureRate: 43.0, funnelTargetType: 'Checkdown RB' },
      { team: 'NYG', coordinator: 'Shane Bowen', blitzRate3rdDown: 44.5, sackPressureRate: 38.2, funnelTargetType: 'Quick Slant' },
      { team: 'TB', coordinator: 'Todd Bowles', blitzRate3rdDown: 42.1, sackPressureRate: 37.4, funnelTargetType: 'Underneath Slot' },
      { team: 'KC', coordinator: 'Steve Spagnuolo', blitzRate3rdDown: 41.0, sackPressureRate: 39.8, funnelTargetType: 'Checkdown RB' },
    ],
    bailoutLeaders: [
      {
        id: 'det-stbrown',
        quarterback: 'Jared Goff',
        team: 'DET',
        opponent: 'HOU',
        bailoutReceiver: 'Amon-Ra St. Brown',
        receiverPosition: 'WR',
        receiverArchetype: 'Slot Possession Safety',
        blitzTimeToThrowSec: 1.88,
        thirdDownBlitzTargetShare: 41.2,
        pressureAdjustedEpa: +0.48,
        firstDownConversionRate: 64.5,
        oppDefensiveCoordinator: 'Matt Burke (HOU)',
        oppDef3rdDownBlitzRate: 36.5,
        projectedBailoutTargetsWeek10: 4.8,
        dfsLeverageGrade: 'Elite Cash Floor',
        analysis: 'When DeMeco Ryans brings delayed simulated LB heat, Goff immediately snaps eyes to St. Brown on 5-yard shallow whip routes.',
      },
      {
        id: 'sf-kittle',
        quarterback: 'Brock Purdy',
        team: 'SF',
        opponent: 'TB',
        bailoutReceiver: 'George Kittle',
        receiverPosition: 'TE',
        receiverArchetype: 'Contested TE Seam',
        blitzTimeToThrowSec: 2.05,
        thirdDownBlitzTargetShare: 37.4,
        pressureAdjustedEpa: +0.52,
        firstDownConversionRate: 68.0,
        oppDefensiveCoordinator: 'Todd Bowles (TB)',
        oppDef3rdDownBlitzRate: 42.1,
        projectedBailoutTargetsWeek10: 4.2,
        dfsLeverageGrade: 'Tournament GPP Leverage',
        analysis: 'Todd Bowles exotic secondary blitzes vacate the middle hook zone, directly feeding Kittle on quick slant-settle routes.',
      },
      {
        id: 'phi-smith',
        quarterback: 'Jalen Hurts',
        team: 'PHI',
        opponent: 'DAL',
        bailoutReceiver: 'DeVonta Smith',
        receiverPosition: 'WR',
        receiverArchetype: 'Quick-Out Specialist',
        blitzTimeToThrowSec: 2.12,
        thirdDownBlitzTargetShare: 34.0,
        pressureAdjustedEpa: +0.38,
        firstDownConversionRate: 58.2,
        oppDefensiveCoordinator: 'Mike Zimmer (DAL)',
        oppDef3rdDownBlitzRate: 38.0,
        projectedBailoutTargetsWeek10: 3.6,
        dfsLeverageGrade: 'Elite Cash Floor',
        analysis: 'Hurts defaults to Smith on quick speed outs when Mike Zimmer brings A-gap blitz looks with Dallas depleted linebacker corps.',
      },
      {
        id: 'kc-kelce',
        quarterback: 'Patrick Mahomes',
        team: 'KC',
        opponent: 'DEN',
        bailoutReceiver: 'Travis Kelce',
        receiverPosition: 'TE',
        receiverArchetype: 'Contested TE Seam',
        blitzTimeToThrowSec: 1.96,
        thirdDownBlitzTargetShare: 39.5,
        pressureAdjustedEpa: +0.44,
        firstDownConversionRate: 62.4,
        oppDefensiveCoordinator: 'Vance Joseph (DEN)',
        oppDef3rdDownBlitzRate: 40.5,
        projectedBailoutTargetsWeek10: 4.5,
        dfsLeverageGrade: 'Tournament GPP Leverage',
        analysis: 'Vance Joseph aggressive cover-0 blitzes force Mahomes into instant psychic connection throws to Kelce sitting between zone voids.',
      },
      {
        id: 'buf-shakir',
        quarterback: 'Josh Allen',
        team: 'BUF',
        opponent: 'IND',
        bailoutReceiver: 'Khalil Shakir',
        receiverPosition: 'WR',
        receiverArchetype: 'Slot Possession Safety',
        blitzTimeToThrowSec: 1.92,
        thirdDownBlitzTargetShare: 36.8,
        pressureAdjustedEpa: +0.46,
        firstDownConversionRate: 71.0,
        oppDefensiveCoordinator: 'Gus Bradley (IND)',
        oppDef3rdDownBlitzRate: 26.0,
        projectedBailoutTargetsWeek10: 3.2,
        dfsLeverageGrade: 'Elite Cash Floor',
        analysis: 'Shakir maintains a near-100% catch rate on hot reads. While Indy blitzes at lower rates, their Cover-3 underneath leaves Shakir wide open.',
      },
      {
        id: 'cin-brown',
        quarterback: 'Joe Burrow',
        team: 'CIN',
        opponent: 'BAL',
        bailoutReceiver: 'Chase Brown',
        receiverPosition: 'RB',
        receiverArchetype: 'RB Checkdown Funnel',
        blitzTimeToThrowSec: 1.84,
        thirdDownBlitzTargetShare: 33.2,
        pressureAdjustedEpa: +0.28,
        firstDownConversionRate: 52.0,
        oppDefensiveCoordinator: 'Zach Orr (BAL)',
        oppDef3rdDownBlitzRate: 39.0,
        projectedBailoutTargetsWeek10: 4.0,
        dfsLeverageGrade: 'Tournament GPP Leverage',
        analysis: 'Zach Orr brings safety rovers down into the box; Burrow dumps quick wheel/swing screens to Brown for immediate open-field YAC.',
      },
    ],
  };

  return NextResponse.json(data);
}
