/**
 * Aladdin-Grade Portfolio Value-at-Risk (Parametric & Monte Carlo VaR / CVaR),
 * Ledoit-Wolf Shrinkage Covariance Matrix, and Automated Drawdown Kill-Switch Circuit Breaker.
 */

export interface VaRAndCircuitBreakerReport {
  navUsd: number;
  confidenceLevel: number;
  parametricVaRUsd: number;
  monteCarloVaRUsd: number;
  expectedShortfallCVaRUsd: number;
  portfolioVolatilityAnnualized: number;
  covarianceMatrix: number[][];
  currentDrawdownPct: number;
  killSwitchTripped: boolean;
  circuitBreakerAction: 'NORMAL_ROUTING' | 'HALT_NEW_ORDERS_AND_FLATTEN';
}

export function computeShrinkageCovarianceMatrix(assetReturns: number[][], shrinkage = 0.15): number[][] {
  const nAssets = assetReturns.length;
  if (nAssets === 0) return [];
  const T = Math.max(assetReturns[0].length, 2);
  const means = assetReturns.map((r) => r.reduce((a, b) => a + b, 0) / T);

  const sampleCov: number[][] = Array.from({ length: nAssets }, () => Array(nAssets).fill(0));
  for (let i = 0; i < nAssets; i++) {
    for (let j = i; j < nAssets; j++) {
      let sum = 0;
      for (let t = 0; t < T; t++) {
        sum += (assetReturns[i][t] - means[i]) * (assetReturns[j][t] - means[j]);
      }
      const cov = sum / (T - 1);
      sampleCov[i][j] = cov;
      sampleCov[j][i] = cov;
    }
  }

  // Shrink off-diagonals toward diagonal variance target (Ledoit-Wolf constant shrinkage)
  return sampleCov.map((row, i) =>
    row.map((val, j) => (i === j ? val : val * (1 - shrinkage)))
  );
}

export function evaluatePortfolioVaRAndKillSwitch(params: {
  weights: number[];
  assetReturns: number[][];
  navUsd: number;
  peakNavUsd: number;
  maxDrawdownBreakerPct?: number;
  confidence?: 0.95 | 0.99;
}): VaRAndCircuitBreakerReport {
  const { weights, assetReturns, navUsd, peakNavUsd } = params;
  const confidence = params.confidence || 0.99;
  const maxDd = params.maxDrawdownBreakerPct ?? 5.0;
  const cov = computeShrinkageCovarianceMatrix(assetReturns);

  // Portfolio daily variance w^T * Sigma * w
  let portVarDaily = 0;
  for (let i = 0; i < weights.length; i++) {
    for (let j = 0; j < weights.length; j++) {
      portVarDaily += weights[i] * weights[j] * (cov[i]?.[j] || 0);
    }
  }
  const dailyStd = Math.sqrt(Math.max(portVarDaily, 1e-8));
  const zScore = confidence === 0.99 ? 2.3263 : 1.6449;
  const parametricVaRUsd = Number((navUsd * dailyStd * zScore).toFixed(2));

  // Deterministic Box-Muller Monte Carlo VaR & CVaR (Expected Shortfall) across 2,500 paths
  const simulatedLosses: number[] = [];
  const paths = 2500;
  for (let k = 1; k <= paths; k++) {
    const u1 = ((k * 7919) % 2503) / 2504 + 1e-4;
    const u2 = ((k * 6971) % 2503) / 2504 + 1e-4;
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const simPnl = navUsd * dailyStd * z;
    simulatedLosses.push(-simPnl);
  }
  simulatedLosses.sort((a, b) => a - b);
  const cutoffIdx = Math.min(paths - 1, Math.floor(paths * confidence));
  const monteCarloVaRUsd = Number(Math.max(0, simulatedLosses[cutoffIdx]).toFixed(2));
  const tailSlice = simulatedLosses.slice(cutoffIdx);
  const expectedShortfallCVaRUsd = Number(
    (tailSlice.reduce((a, b) => a + b, 0) / Math.max(tailSlice.length, 1)).toFixed(2)
  );

  const currentDrawdownPct = peakNavUsd > 0 ? Number((((peakNavUsd - navUsd) / peakNavUsd) * 100).toFixed(2)) : 0;
  const killSwitchTripped = currentDrawdownPct >= maxDd;

  return {
    navUsd,
    confidenceLevel: confidence,
    parametricVaRUsd,
    monteCarloVaRUsd,
    expectedShortfallCVaRUsd,
    portfolioVolatilityAnnualized: Number((dailyStd * Math.sqrt(252) * 100).toFixed(2)),
    covarianceMatrix: cov,
    currentDrawdownPct,
    killSwitchTripped,
    circuitBreakerAction: killSwitchTripped ? 'HALT_NEW_ORDERS_AND_FLATTEN' : 'NORMAL_ROUTING',
  };
}
