import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export interface PropNode {
  id: string;
  label: string;
  fairProb: number;
  retailAmerican: number;
}

const PROPS: PropNode[] = [
  { id: 'dak_pass', label: 'Dak Prescott Over 268.5 Pass Yds', fairProb: 0.54, retailAmerican: -112 },
  { id: 'pickens_rec', label: 'George Pickens Over 72.5 Rec Yds', fairProb: 0.56, retailAmerican: -110 },
  { id: 'lamb_rec', label: 'CeeDee Lamb Over 84.5 Rec Yds', fairProb: 0.55, retailAmerican: -115 },
  { id: 'opp_wr', label: 'Terry McLaurin Over 64.5 Rec Yds (Bring-Back)', fairProb: 0.53, retailAmerican: -110 },
  { id: 'dal_rb', label: 'DAL RB1 Over 62.5 Rush Yds', fairProb: 0.51, retailAmerican: -110 },
];

// Symmetric pairwise correlation matrix rho_ij
const CORR_MATRIX: Record<string, Record<string, number>> = {
  dak_pass: { dak_pass: 1.0, pickens_rec: 0.74, lamb_rec: 0.71, opp_wr: 0.34, dal_rb: -0.22 },
  pickens_rec: { dak_pass: 0.74, pickens_rec: 1.0, lamb_rec: 0.12, opp_wr: 0.28, dal_rb: -0.18 },
  lamb_rec: { dak_pass: 0.71, pickens_rec: 0.12, lamb_rec: 1.0, opp_wr: 0.26, dal_rb: -0.16 },
  opp_wr: { dak_pass: 0.34, pickens_rec: 0.28, lamb_rec: 0.26, opp_wr: 1.0, dal_rb: -0.14 },
  dal_rb: { dak_pass: -0.22, pickens_rec: -0.18, lamb_rec: -0.16, opp_wr: -0.14, dal_rb: 1.0 },
};

function probToAmerican(p: number): number {
  const clamped = Math.min(0.95, Math.max(0.02, p));
  if (clamped >= 0.5) return -Math.round((clamped / (1 - clamped)) * 100);
  return Math.round(((1 - clamped) / clamped) * 100);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const selectedIds = (searchParams.get('legs') || 'dak_pass,pickens_rec,opp_wr')
    .split(',')
    .filter((id) => PROPS.some((p) => p.id === id));

  const legs = PROPS.filter((p) => selectedIds.includes(p.id));
  const independentProb = legs.reduce((acc, l) => acc * l.fairProb, 1);

  // Pairwise covariance + Student-t tail adjustment
  let avgPairwiseCorr = 0;
  let pairCount = 0;
  for (let i = 0; i < legs.length; i++) {
    for (let j = i + 1; j < legs.length; j++) {
      avgPairwiseCorr += CORR_MATRIX[legs[i].id]?.[legs[j].id] ?? 0;
      pairCount++;
    }
  }
  const meanRho = pairCount > 0 ? avgPairwiseCorr / pairCount : 0;
  const copulaMultiplier = Math.max(0.65, 1 + meanRho * 0.42);
  const trueJointProb = Math.min(0.88, +(independentProb * copulaMultiplier).toFixed(4));
  const trueFairDecimal = +(1 / trueJointProb).toFixed(2);
  const trueFairAmerican = probToAmerican(trueJointProb);

  // Typical sportsbook SGP payout under-prices positive correlation less than Student-t tail
  const sportsbookDecimal = +(Math.max(1.5, (1 / independentProb) * (1 - meanRho * 0.18))).toFixed(2);
  const sportsbookAmerican = probToAmerican(1 / sportsbookDecimal);
  const evPct = +(((trueJointProb * sportsbookDecimal - 1) * 100)).toFixed(1);

  return NextResponse.json({
    game: 'Dallas Cowboys @ Washington Commanders',
    props: PROPS,
    covarianceMatrix: CORR_MATRIX,
    selectedLegs: legs,
    pricing: {
      independentProbPct: +(independentProb * 100).toFixed(2),
      meanPairwiseCorrelation: +meanRho.toFixed(3),
      trueJointProbPct: +(trueJointProb * 100).toFixed(2),
      trueFairDecimal,
      trueFairAmerican,
      sportsbookOfferDecimal: sportsbookDecimal,
      sportsbookOfferAmerican: sportsbookAmerican,
      expectedValuePct: evPct,
    },
  });
}
