import { NextResponse } from 'next/server';

export interface FAABRecommendation {
  id: string;
  playerName: string;
  team: string;
  position: string;
  rosterPct: number;
  projectedRole: string;
  primaryCompetingRivals: {
    managerName: string;
    remainingFaab: number;
    urgencyReason: string;
    estimatedBidRange: string;
  }[];
  recommendedBids: {
    surgicalBid: number; // e.g. $16 (win by $1 over 2nd)
    surgicalWinProb: number; // 78%
    lockBid: number; // e.g. $28 (95% win certainty)
    lockWinProb: number; // 95%
    valuePivot: {
      alternativePlayer: string;
      suggestedBid: number; // e.g. $2
      rationale: string;
    };
  };
  conditionalDropLogic: {
    primaryDrop: string;
    fallbackDropIfClaimed: string;
  };
  expertRationale: string;
}

const FAAB_DATA: FAABRecommendation[] = [
  {
    id: 'faab-1',
    playerName: 'AJ Barner',
    team: 'SEA',
    position: 'TE',
    rosterPct: 18.4,
    projectedRole: 'Seahawks TE1 (77.1% route participation, 5 targets on MNF)',
    primaryCompetingRivals: [
      {
        managerName: 'Apex Predator (Team 4)',
        remainingFaab: 42,
        urgencyReason: 'Streaming TE wasteland (averaging 3.8 PPG at TE)',
        estimatedBidRange: '$12 - $15'
      },
      {
        managerName: 'Gridiron Ghost (Team 7)',
        remainingFaab: 68,
        urgencyReason: 'Has Luke Musgrave on IR',
        estimatedBidRange: '$10 - $14'
      }
    ],
    recommendedBids: {
      surgicalBid: 16,
      surgicalWinProb: 81.4,
      lockBid: 24,
      lockWinProb: 96.0,
      valuePivot: {
        alternativePlayer: 'Tory Horton (WR, CAR)',
        suggestedBid: 3,
        rationale: 'If outbid on Barner, pivot $3 to rookie deep-threat Horton who logged 82% offensive snaps.'
      }
    },
    conditionalDropLogic: {
      primaryDrop: 'Tyler Conklin (TE, NYJ - Route share below 35%)',
      fallbackDropIfClaimed: 'Blake Corum (Bench stash)'
    },
    expertRationale: 'With Barner taking over primary pass-catching duties from Noah Fant, a $16 surgical bid clears Team 4 ($15 cap) by exactly $1 while protecting 84% of your remaining playoff FAAB.'
  },
  {
    id: 'faab-2',
    playerName: 'Keaton Mitchell',
    team: 'BAL',
    position: 'RB',
    rosterPct: 24.6,
    projectedRole: 'Explosive change-of-pace weapon with 18.2 mph top burst',
    primaryCompetingRivals: [
      {
        managerName: 'Touchdown Syndicate (Team 2)',
        remainingFaab: 55,
        urgencyReason: 'Suffered RB2 injury in Week 9',
        estimatedBidRange: '$18 - $22'
      }
    ],
    recommendedBids: {
      surgicalBid: 23,
      surgicalWinProb: 76.5,
      lockBid: 34,
      lockWinProb: 94.2,
      valuePivot: {
        alternativePlayer: 'Audric Estime (RB, DEN)',
        suggestedBid: 4,
        rationale: 'Early-down bruiser available for $4 if you refuse to overpay for explosive RB upside.'
      }
    },
    conditionalDropLogic: {
      primaryDrop: 'Justice Hill (RB, BAL)',
      fallbackDropIfClaimed: 'Demarcus Robinson (WR, LAR)'
    },
    expertRationale: 'Team 2 is desperate for an RB and has bid aggressively in prior weeks. A $23 bid secures Mitchell right at their psychological threshold.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    userRemainingFaab: 74,
    totalLeagueBudget: 100,
    engine: 'Nash Equilibrium FAAB Pricing Engine v2.4',
    recommendations: FAAB_DATA
  });
}
