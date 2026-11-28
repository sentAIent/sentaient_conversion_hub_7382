import { NextResponse } from 'next/server';

export interface DeadweightRosterItem {
  id: string;
  playerName: string;
  team: string;
  position: string;
  rosterPct: number;
  draftRoundDrafted: string; // e.g. "Round 8 Draft Pick"
  deadweightScore: number; // 0 - 100 (100 = completely dead roster spot)
  collapsingRouteSharePct: number; // e.g. 26.4%
  highValueTouchesLast3Weeks: number; // e.g. 0
  benchSlotOpportunityCostUsd: number; // e.g. $18.50 burned in waiver equity
  endowmentBiasPsychologyAlert: string;
  recommendedAction: 'CUT IMMEDIATELY' | 'FIRM STASH' | 'TRADE SWEETENER';
  topWaiverSurgeonUpgrade: {
    freeAgentTarget: string;
    targetTeam: string;
    contingentUpsideSurge: string;
  };
}

const ROSTER_SURGEON_DATA: DeadweightRosterItem[] = [
  {
    id: 'surg-1',
    playerName: 'Noah Fant',
    team: 'NO',
    position: 'TE',
    rosterPct: 38.5,
    draftRoundDrafted: 'Round 10 Draft Pick',
    deadweightScore: 92,
    collapsingRouteSharePct: 29.5,
    highValueTouchesLast3Weeks: 0,
    benchSlotOpportunityCostUsd: 22.40,
    endowmentBiasPsychologyAlert: 'You are clinging to his 3 early season touchdowns and 10th round draft pedigree. His role has been completely overtaken by Juwan Johnson.',
    recommendedAction: 'CUT IMMEDIATELY',
    topWaiverSurgeonUpgrade: {
      freeAgentTarget: 'AJ Barner',
      targetTeam: 'SEA',
      contingentUpsideSurge: '77.1% route participation + 5 targets on MNF; immediate top-12 TE floor.'
    }
  },
  {
    id: 'surg-2',
    playerName: 'Demarcus Robinson',
    team: 'LAR',
    position: 'WR',
    rosterPct: 34.0,
    draftRoundDrafted: 'Waiver Wire Add',
    deadweightScore: 84,
    collapsingRouteSharePct: 38.0,
    highValueTouchesLast3Weeks: 1,
    benchSlotOpportunityCostUsd: 16.50,
    endowmentBiasPsychologyAlert: 'Held due to his 2-touchdown game 4 weeks ago. Puka Nacua and Cooper Kupp full health relegates him to 3rd/4th read.',
    recommendedAction: 'CUT IMMEDIATELY',
    topWaiverSurgeonUpgrade: {
      freeAgentTarget: 'Tory Horton',
      targetTeam: 'CAR',
      contingentUpsideSurge: 'Rookie breakout logged 82% snaps with 3.95 yds separation.'
    }
  },
  {
    id: 'surg-3',
    playerName: 'Isaac Guerendo',
    team: 'SF',
    position: 'RB',
    rosterPct: 22.4,
    draftRoundDrafted: 'Waiver Wire Stash',
    deadweightScore: 12,
    collapsingRouteSharePct: 44.0,
    highValueTouchesLast3Weeks: 6,
    benchSlotOpportunityCostUsd: 0.0,
    endowmentBiasPsychologyAlert: 'Low standalone output masks astronomical contingent value. Christian McCaffrey Achilles issue makes Guerendo a must-hold league winner.',
    recommendedAction: 'FIRM STASH',
    topWaiverSurgeonUpgrade: {
      freeAgentTarget: 'Already Optimal',
      targetTeam: 'SF',
      contingentUpsideSurge: 'Holds +13.8 contingent PPG if starter is rested.'
    }
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    engine: 'Autonomous Roster Surgeon & Endowment Audit v2.4',
    totalBenchAudited: ROSTER_SURGEON_DATA.length,
    rosterItems: ROSTER_SURGEON_DATA
  });
}
