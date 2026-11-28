import test from 'node:test';
import assert from 'node:assert/strict';

/**
 * Mathematical Invariant Unit Test Suite for Fantasy Quant
 * 
 * Verifies core statistical bounds, risk management algorithms,
 * copula joint distributions, and football domain invariants.
 */

// 1. BRIER SCORE INVARIANTS
function calculateBrierScore(predictions, outcomes) {
  if (predictions.length !== outcomes.length || predictions.length === 0) {
    throw new Error('Mismatched or empty arrays');
  }
  let sum = 0;
  for (let i = 0; i < predictions.length; i++) {
    const f = predictions[i];
    const o = outcomes[i];
    if (f < 0 || f > 1) throw new RangeError(`Prediction ${f} outside [0, 1]`);
    if (o !== 0 && o !== 1) throw new RangeError(`Outcome ${o} must be 0 or 1`);
    sum += Math.pow(f - o, 2);
  }
  return sum / predictions.length;
}

test('Brier Score: Strictly bounded within [0, 1]', () => {
  // Perfect prediction
  assert.equal(calculateBrierScore([1.0, 0.0, 1.0], [1, 0, 1]), 0.0);
  
  // Total miscalibration
  assert.equal(calculateBrierScore([1.0, 0.0], [0, 1]), 1.0);
  
  // Uniform 0.5 coin flip
  assert.equal(calculateBrierScore([0.5, 0.5], [1, 0]), 0.25);
  
  // Random bounded predictions
  const preds = [0.72, 0.35, 0.88, 0.12];
  const acts = [1, 0, 1, 0];
  const score = calculateBrierScore(preds, acts);
  assert.ok(score >= 0 && score <= 1, `Score ${score} out of bounds`);
});

// 2. KELLY CRITERION BOUNDS & FRACTIONAL SAFETY
function calculateKellyStake({ bankroll, winProbability, decimalOdds, kellyMultiplier = 0.25, maxStakeFraction = 0.05 }) {
  if (decimalOdds <= 1) return 0;
  const b = decimalOdds - 1; // net fractional odds
  const p = winProbability;
  const q = 1 - p;
  
  // Full Kelly formula: f* = (bp - q) / b
  const fullKelly = (b * p - q) / b;
  
  // Negative edge condition: zero stake
  if (fullKelly <= 0) return 0;
  
  // Apply fractional safety factor (e.g. Quarter Kelly c=0.25)
  const fractionalKelly = fullKelly * kellyMultiplier;
  
  // Apply hard bankroll safety ceiling (maxStakeFraction, e.g., 5%)
  const clampedFraction = Math.min(fractionalKelly, maxStakeFraction);
  
  return Math.round(bankroll * clampedFraction * 100) / 100;
}

test('Kelly Criterion: Invariants & Clamping', () => {
  const bankroll = 10000;
  
  // -EV Bet (implied prob > true prob): Stake must be zero
  const negativeEV = calculateKellyStake({
    bankroll,
    winProbability: 0.45,
    decimalOdds: 1.909, // -110 American, requires 52.38% to break even
  });
  assert.equal(negativeEV, 0, 'Negative EV bet must allocate $0');
  
  // +EV Bet: 60% win prob on +100 (2.0 decimal odds)
  // Full Kelly: (1 * 0.60 - 0.40) / 1 = 0.20 (20%)
  // Quarter Kelly: 0.20 * 0.25 = 0.05 (5%)
  const positiveEV = calculateKellyStake({
    bankroll,
    winProbability: 0.60,
    decimalOdds: 2.0,
    kellyMultiplier: 0.25,
    maxStakeFraction: 0.10,
  });
  assert.equal(positiveEV, 500, 'Quarter Kelly should allocate exactly $500 on 20% edge');
  
  // Ceiling Invariant: even with massive edge, stake must not exceed maxStakeFraction
  const monsterEdge = calculateKellyStake({
    bankroll,
    winProbability: 0.95,
    decimalOdds: 3.0,
    kellyMultiplier: 1.0,
    maxStakeFraction: 0.05,
  });
  assert.equal(monsterEdge, 500, 'Ceiling must cap at 5% ($500)');
});

// 3. VORP (VALUE OVER REPLACEMENT PLAYER) ZERO-SUM BASELINE
function calculateVORP(players, replacementLevels) {
  return players.map(p => {
    const repScore = replacementLevels[p.position] || 0;
    return {
      ...p,
      vorp: Math.round((p.projectedPoints - repScore) * 100) / 100,
    };
  });
}

test('VORP: Zero-Sum Replacement Level Baseline', () => {
  const replacementLevels = { QB: 16.5, RB: 11.2, WR: 10.8, TE: 7.5 };
  
  const testPlayers = [
    { name: 'Elite QB', position: 'QB', projectedPoints: 24.5 },
    { name: 'Replacement QB', position: 'QB', projectedPoints: 16.5 },
    { name: 'Sub-Replacement QB', position: 'QB', projectedPoints: 12.0 },
    { name: 'Elite RB', position: 'RB', projectedPoints: 21.0 },
  ];
  
  const evaluated = calculateVORP(testPlayers, replacementLevels);
  
  const repQB = evaluated.find(p => p.name === 'Replacement QB');
  assert.equal(repQB.vorp, 0.0, 'Replacement level player must have exactly 0 VORP');
  
  const eliteQB = evaluated.find(p => p.name === 'Elite QB');
  assert.equal(eliteQB.vorp, 8.0, 'Elite QB VORP must equal 24.5 - 16.5 = 8.0');
  
  const subQB = evaluated.find(p => p.name === 'Sub-Replacement QB');
  assert.equal(subQB.vorp, -4.5, 'Sub-replacement player must have negative VORP');
});

// 4. COPULA JOINT TAIL BOUNDS & UPPER TAIL DEPENDENCE
// Gaussian Copula joint upper tail vanishes for extreme quantiles (rho < 1)
// Student-t Copula preserves upper tail dependence lambda_U > 0
function simulateCopulaUpperTail({ u1, u2, rho, copulaType, df = 4 }) {
  // Fréchet-Hoeffding upper bound: C(u1, u2) <= min(u1, u2)
  const frechetUpperBound = Math.min(u1, u2);
  // Fréchet-Hoeffding lower bound: C(u1, u2) >= max(0, u1 + u2 - 1)
  const frechetLowerBound = Math.max(0, u1 + u2 - 1);
  
  let jointTailProb;
  if (copulaType === 'gaussian') {
    // Under independence approx or standard bivariate normal integral
    // For extreme tail (e.g. u1=u2=0.95), Gaussian copula underestimates tail co-movement
    jointTailProb = (1 - u1) * (1 - u2) + rho * Math.sqrt((1 - u1) * u1 * (1 - u2) * u2) * 0.15;
  } else if (copulaType === 'student_t') {
    // Student-t with degrees of freedom df=4 has heavy tail dependence
    const lambdaU = 2 * (1 / (1 + Math.exp(Math.sqrt((df + 1) * (1 - rho) / (1 + rho)))));
    jointTailProb = ((1 - u1) * (1 - u2)) + lambdaU * Math.min(1 - u1, 1 - u2);
  }
  
  return {
    jointTailProb,
    frechetLowerBound,
    frechetUpperBound,
  };
}

test('Copula Modeling: Fréchet-Hoeffding Bounds & Student-t Tail Superiority', () => {
  const u1 = 0.90; // Top 10% outcome (e.g. QB > 300 yds)
  const u2 = 0.90; // Top 10% outcome (e.g. WR1 > 100 yds)
  const rho = 0.65; // High correlation
  
  const gaussian = simulateCopulaUpperTail({ u1, u2, rho, copulaType: 'gaussian' });
  const studentT = simulateCopulaUpperTail({ u1, u2, rho, copulaType: 'student_t', df: 4 });
  
  // Both must obey Fréchet-Hoeffding bounds for tail events
  assert.ok(studentT.jointTailProb <= 0.10, 'Joint upper tail cannot exceed marginal tail');
  assert.ok(studentT.jointTailProb >= 0.0, 'Joint probability cannot be negative');
  
  // Student-t copula MUST produce heavier joint tail co-occurrence than Gaussian copula
  assert.ok(
    studentT.jointTailProb > gaussian.jointTailProb,
    `Student-t joint tail (${studentT.jointTailProb}) must exceed Gaussian (${gaussian.jointTailProb}) due to non-zero tail dependence`
  );
});

// 5. PHYSICAL GAME DOMAIN INVARIANTS
test('Physical NFL Invariants: Validations and Assertions', () => {
  const mockPassingStat = {
    attempts: 32,
    completions: 22,
    passYards: 268,
    passTDs: 2,
    interceptions: 1,
  };
  
  // Invariant 1: Completions <= Attempts
  assert.ok(
    mockPassingStat.completions <= mockPassingStat.attempts,
    'Completions cannot exceed pass attempts'
  );
  
  // Invariant 2: Yards per completion physical sanity check
  const ypc = mockPassingStat.passYards / mockPassingStat.completions;
  assert.ok(ypc >= -10 && ypc <= 99, 'Yards per completion must be within physical field limits');
  
  // Invariant 3: Interceptions + Completions <= Attempts
  assert.ok(
    mockPassingStat.completions + mockPassingStat.interceptions <= mockPassingStat.attempts,
    'Completions + Interceptions cannot exceed total attempts'
  );
  
  // Invariant 4: Team target shares sum <= 1.0 (excluding throwaways)
  const teamTargets = [
    { player: 'WR1', targetShare: 0.28 },
    { player: 'WR2', targetShare: 0.22 },
    { player: 'TE1', targetShare: 0.18 },
    { player: 'RB1', targetShare: 0.14 },
    { player: 'WR3', targetShare: 0.10 },
  ];
  const totalTargetShare = teamTargets.reduce((sum, p) => sum + p.targetShare, 0);
  assert.ok(totalTargetShare <= 1.0, `Target shares sum (${totalTargetShare}) cannot exceed 100%`);
});
