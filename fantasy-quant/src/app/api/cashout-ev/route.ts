import { NextResponse } from 'next/server';

export interface CashOutAnalysis {
  id: string;
  wagerTitle: string;
  originalStakeUsd: number;
  totalPotentialPayoutUsd: number;
  sportsbookCurrentCashOutOfferUsd: number;
  liveWinProbabilityPct: number;
  trueFairValueUsd: number; // payout * winProbability
  cashOutEVDiscrepancyUsd: number; // cashout offer - fair value
  houseVigCutPct: number; // e.g. 18.2% juice taken by book
  recommendedAction: 'SMASH CASH OUT (BOOK OVERPAYING)' | 'HOLD / LET IT RIDE (+EV EQUITY)' | 'FAIR HEDGE WINDOW';
  quantRationale: string;
}

const CASHOUT_SCENARIOS: CashOutAnalysis[] = [
  {
    id: 'cash-1',
    wagerTitle: '3-Leg Parlay: Saquon 70+ Rush Yds (HIT) + Amon-Ra 6+ Receptions (HIT) + Kenneth Walker Anytime TD (PENDING)',
    originalStakeUsd: 50,
    totalPotentialPayoutUsd: 420,
    sportsbookCurrentCashOutOfferUsd: 195,
    liveWinProbabilityPct: 58.4,
    trueFairValueUsd: 245.28,
    cashOutEVDiscrepancyUsd: -50.28,
    houseVigCutPct: 20.5,
    recommendedAction: 'HOLD / LET IT RIDE (+EV EQUITY)',
    quantRationale: 'The sportsbook is offering $195 on an asset mathematically worth $245.28. Accepting the cash-out surrenders $50.28 in pure expected value (20.5% house vig tax). Let it ride.'
  },
  {
    id: 'cash-2',
    wagerTitle: 'AJ Barner Over 28.5 Receiving Yards (Currently at 26 yards, 4th Qtr 3:15 left)',
    originalStakeUsd: 100,
    totalPotentialPayoutUsd: 190,
    sportsbookCurrentCashOutOfferUsd: 168,
    liveWinProbabilityPct: 81.0,
    trueFairValueUsd: 153.90,
    cashOutEVDiscrepancyUsd: +14.10,
    houseVigCutPct: -9.1,
    recommendedAction: 'SMASH CASH OUT (BOOK OVERPAYING)',
    quantRationale: 'Seahawks are now leading by 8 points and entering 4-minute clock bleed script (no pass plays projected). Sportsbook algorithms lagged behind running script. Lock in $168 profit immediately.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    engine: 'Live In-Game Cash-Out EV & Micro-Hedge Calculator v2.6',
    scenarios: CASHOUT_SCENARIOS
  });
}
