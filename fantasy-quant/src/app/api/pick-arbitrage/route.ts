import { NextResponse } from 'next/server';

export interface DynastyPickAsset {
  pickSlot: string; // e.g. "2027 Early 1st (Proj 1.01-1.04)"
  novemberCurrentValueIndex: number; // e.g. 5,400 pts
  aprilDraftNightProjectedValue: number; // e.g. 7,100 pts
  projectedAppreciationPct: number; // +31.5%
  historicalStarHitRatePct: number; // e.g. 71.4%
  recommendedAction: 'AGGRESSIVE BUY-LOW' | 'HOLD ACCELERATION' | 'SELL AT PEAK';
  comparablePlayerValueNow: string; // e.g. "Kyren Williams or Jaylen Waddle"
  arbitrageStrategyNote: string;
}

export interface PickForPlayerProposal {
  id: string;
  proposalTitle: string;
  packageA_Picks: string[];
  packageB_Players: string[];
  netValueVerdict: 'SMASH ACCEPT PICKS (LONG-TERM ALPHA)' | 'WIN-NOW CONTENDER TRADE (TAKE PLAYERS)' | 'FAIR PARITY';
  valueDifferentialPct: string;
  rationale: string;
}

const PICK_DATA: DynastyPickAsset[] = [
  {
    pickSlot: '2027 Early 1st (Proj 1.01 - 1.03)',
    novemberCurrentValueIndex: 5800,
    aprilDraftNightProjectedValue: 7850,
    projectedAppreciationPct: 35.3,
    historicalStarHitRatePct: 74.2,
    recommendedAction: 'AGGRESSIVE BUY-LOW',
    comparablePlayerValueNow: 'Kyren Williams + 2027 2nd',
    arbitrageStrategyNote: 'Contenders discount future picks in November to win championships today. Buying early 1sts now yields a guaranteed +35% asset inflation by rookie draft season.'
  },
  {
    pickSlot: '2027 Mid 1st (Proj 1.05 - 1.08)',
    novemberCurrentValueIndex: 4200,
    aprilDraftNightProjectedValue: 5350,
    projectedAppreciationPct: 27.4,
    historicalStarHitRatePct: 48.0,
    recommendedAction: 'AGGRESSIVE BUY-LOW',
    comparablePlayerValueNow: 'Kenneth Walker III or Jaylen Warren',
    arbitrageStrategyNote: 'Historically the sweet spot for rookie WR studs. Mid-1st picks appreciate steadily through the NFL Scouting Combine.'
  },
  {
    pickSlot: '2027 Late 1st (Proj 1.09 - 1.12)',
    novemberCurrentValueIndex: 3100,
    aprilDraftNightProjectedValue: 3750,
    projectedAppreciationPct: 21.0,
    historicalStarHitRatePct: 32.5,
    recommendedAction: 'HOLD ACCELERATION',
    comparablePlayerValueNow: 'AJ Barner + 2027 3rd',
    arbitrageStrategyNote: 'Lower historical hit rate than top-8 picks. Ideal package sweetener to flip for an elite starting veteran during the spring hype cycle.'
  }
];

const ARBITRAGE_PROPOSALS: PickForPlayerProposal[] = [
  {
    id: 'prop-1',
    proposalTitle: 'Rebuilding Alpha Move',
    packageA_Picks: ['2027 1st (Early)', '2027 2nd (Mid)'],
    packageB_Players: ['Derrick Henry (Age 32 cliff)', 'Davante Adams'],
    netValueVerdict: 'SMASH ACCEPT PICKS (LONG-TERM ALPHA)',
    valueDifferentialPct: '+38% 3-Year Equity Surplus',
    rationale: 'Selling aging veterans at the November trade deadline for 2027 draft assets transfers massive age-decay risk onto the contender while capturing 35%+ pick inflation.'
  },
  {
    id: 'prop-2',
    proposalTitle: 'Championship Go-For-It Push',
    packageA_Picks: ['2027 Late 1st'],
    packageB_Players: ['Saquon Barkley'],
    netValueVerdict: 'WIN-NOW CONTENDER TRADE (TAKE PLAYERS)',
    valueDifferentialPct: '+4.2 Weekly PPG Advantage',
    rationale: 'If your playoff odds exceed 85%, sacrificing a late 1st (32% historical hit rate) for Saquon Barkley secures immediate championship trophy equity.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    season: 2026,
    engine: 'Dynasty Rookie Pick Liquidity & Draft Capital Arbitrage Engine v2.0',
    picks: PICK_DATA,
    proposals: ARBITRAGE_PROPOSALS
  });
}
