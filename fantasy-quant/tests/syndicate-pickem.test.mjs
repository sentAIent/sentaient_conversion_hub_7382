import test from 'node:test';
import assert from 'node:assert/strict';

/**
 * Syndicate, Pick'em & MLOps Mathematical Invariant Test Suite
 */

// 1. Pick'em Multiplier & Expected Value Invariant
test('Pick\'em EV Invariant: EV = (P_win * Multiplier) - 1', () => {
  const pWin = 0.22; // 22% true win prob
  const multiplier = 6.0; // 3-pick power play pays 6x
  
  const expectedEV = (pWin * multiplier) - 1; // 0.22 * 6 - 1 = +0.32 (+32% EV)
  assert.equal(Math.round(expectedEV * 100), 32);

  // Negative EV case: 15% win prob on 6x multiplier
  const negPWin = 0.15;
  const negEV = (negPWin * multiplier) - 1; // 0.15 * 6 - 1 = -0.10 (-10% EV)
  assert.equal(Math.round(negEV * 100), -10);
});

// 2. Correlation Synergy Boost Invariant
test('Pick\'em Correlation Boost: P_correlated >= P_independent', () => {
  const pQB = 0.58;
  const pWR = 0.57;
  const naiveProb = pQB * pWR; // 0.3306

  const correlationBonus = 1.14; // +14% joint upper tail co-movement
  const correlatedProb = naiveProb * correlationBonus;

  assert.ok(
    correlatedProb > naiveProb,
    `Correlated probability (${correlatedProb}) must strictly exceed naive independent product (${naiveProb})`
  );
  assert.ok(correlatedProb <= 1.0, 'Probability cannot exceed 1.0');
});

// 3. Portfolio Exposure Cap Enforcement
test('Syndicate Exposure: Guardrails enforce max portfolio caps', () => {
  const maxCap = 35.0; // 35% max cap
  const testExposures = [
    { player: 'Bijan Robinson', aggregateExp: 34.2 },
    { player: 'George Pickens', aggregateExp: 39.5 },
  ];

  const audited = testExposures.map(p => ({
    ...p,
    isOverExposed: p.aggregateExp > maxCap,
    clampedExp: Math.min(p.aggregateExp, maxCap),
  }));

  const pickens = audited.find(p => p.player === 'George Pickens');
  assert.equal(pickens.isOverExposed, true, 'Pickens at 39.5% must trigger over-exposure flag');
  assert.equal(pickens.clampedExp, 35.0, 'Clamped exposure must not exceed 35.0%');

  const bijan = audited.find(p => p.player === 'Bijan Robinson');
  assert.equal(bijan.isOverExposed, false, 'Bijan at 34.2% must be within tolerance');
});

// 4. Population Stability Index (PSI) Mathematical Invariant
function calculatePSI(expected, actual) {
  let psi = 0;
  for (let i = 0; i < expected.length; i++) {
    const e = expected[i];
    const a = actual[i];
    if (e <= 0 || a <= 0) continue;
    psi += (a - e) * Math.log(a / e);
  }
  return psi;
}

test('PSI Invariant: Identical distributions produce exactly 0.0 drift', () => {
  const distA = [0.20, 0.30, 0.30, 0.20];
  const distB = [0.20, 0.30, 0.30, 0.20];
  const psiZero = calculatePSI(distA, distB);
  assert.equal(psiZero, 0.0, 'PSI of identical distributions must equal 0.0');

  // Divergent distribution
  const distDivergent = [0.10, 0.40, 0.35, 0.15];
  const psiDivergent = calculatePSI(distA, distDivergent);
  assert.ok(psiDivergent > 0.0, 'PSI of divergent distributions must be strictly positive');
});
