"""
Continuous Analytics QA, Mathematical Invariant & Calibration Drift Monitor
Runs automated mathematical assertions across all quantitative engines, computes NSS calibration RMSE,
Deflated Sharpe Ratio (DSR) overfitting checks, and Transaction Cost Analysis (TCA) slippage audits.
"""

from typing import Dict, List, Any
import math
import time
from datetime import datetime, timezone

import vpin_toxicity_engine
import yield_curve_engine
import kelly_criterion_engine
import convertible_arb_engine
import fundamental_analytics_engine
import lead_lag_engine
import commodity_curve_engine
import l3_microstructure_engine
import macro_calendar_engine


def compute_deflated_sharpe_ratio(observed_sharpe: float, num_trials: int = 20, skewness: float = 0.0, kurtosis: float = 3.0, n_obs: int = 252) -> Dict[str, Any]:
    """
    Computes Bailey & López de Prado Deflated Sharpe Ratio (DSR) to guard against backtest overfitting.
    """
    if num_trials < 1:
        num_trials = 1
    # Expected maximum Sharpe under null hypothesis across N independent trials
    euler_gamma = 0.5772156649
    e_max_sr = ((1 - euler_gamma) * math.sqrt(2 * math.log(max(num_trials, 2)))) if num_trials > 1 else 0.0
    if num_trials == 1:
        sr_benchmark = 0.0
    else:
        sr_benchmark = e_max_sr * 0.35

    denom = math.sqrt(max(1e-6, (1 - skewness * observed_sharpe + ((kurtosis - 1) / 4.0) * (observed_sharpe ** 2)) / max(1, n_obs - 1)))
    z_stat = (observed_sharpe - sr_benchmark) / denom
    # Normal CDF approximation
    dsr_prob = 0.5 * (1.0 + math.erf(z_stat / math.sqrt(2.0)))

    return {
        "observed_sharpe": round(observed_sharpe, 3),
        "num_strategy_trials": num_trials,
        "expected_max_false_sharpe": round(sr_benchmark, 3),
        "deflated_sharpe_prob_pct": round(dsr_prob * 100.0, 2),
        "overfitting_risk": "LOW" if dsr_prob >= 0.90 else ("MODERATE" if dsr_prob >= 0.70 else "HIGH_OVERFIT_RISK")
    }


def evaluate_tca_slippage(symbol: str, side: str, arrival_price: float, fill_price: float, vwap_benchmark: float, qty: float) -> Dict[str, Any]:
    """
    Computes post-trade Transaction Cost Analysis (TCA) implementation shortfall in basis points.
    """
    direction = 1.0 if side.upper() == "BUY" else -1.0
    arrival_slippage_bps = round(direction * ((fill_price - arrival_price) / max(1e-9, arrival_price)) * 10000.0, 2)
    vwap_slippage_bps = round(direction * ((fill_price - vwap_benchmark) / max(1e-9, vwap_benchmark)) * 10000.0, 2)
    dollar_impact = round((arrival_slippage_bps / 10000.0) * arrival_price * qty, 2)

    return {
        "symbol": symbol.upper(),
        "side": side.upper(),
        "quantity": qty,
        "arrival_price": arrival_price,
        "fill_price": fill_price,
        "vwap_benchmark": vwap_benchmark,
        "arrival_shortfall_bps": arrival_slippage_bps,
        "vwap_slippage_bps": vwap_slippage_bps,
        "estimated_dollar_impact": dollar_impact,
        "execution_grade": "EXCELLENT" if arrival_slippage_bps <= 2.0 else ("ACCEPTABLE" if arrival_slippage_bps <= 8.0 else "HIGH_IMPACT_ALERT")
    }


def run_continuous_qa_suite() -> Dict[str, Any]:
    """
    Executes live mathematical invariant and calibration drift checks across all quantitative engines.
    """
    start_ns = time.perf_counter_ns()
    checks: List[Dict[str, Any]] = []

    # 1. VPIN Bounds Check
    vpin_res = vpin_toxicity_engine.calculate_vpin("SPY")
    vpin_val = vpin_res["current_vpin"]
    checks.append({
        "engine": "VPIN Toxicity Radar",
        "assertion": "0.0 <= VPIN <= 1.0 & valid regime",
        "observed": f"VPIN={vpin_val}, regime={vpin_res['regime']}",
        "passed": 0.0 <= vpin_val <= 1.0 and vpin_res["regime"] in ("NORMAL", "ELEVATED_ADVERSE_SELECTION", "CRITICAL_TOXICITY")
    })

    # 2. Nelson-Siegel-Svensson Yield Curve Calibration RMSE
    yc_res = yield_curve_engine.get_sofr_yield_curve()
    residuals = [pt["residual_bps"] for pt in yc_res["curve_points"]]
    rmse_bps = round(math.sqrt(sum(r * r for r in residuals) / max(1, len(residuals))), 2)
    checks.append({
        "engine": "SOFR Yield Curve (NSS 4F)",
        "assertion": "Calibration RMSE < 15.0 bps & DV01 > 0",
        "observed": f"RMSE={rmse_bps} bps across {len(residuals)} tenors",
        "passed": rmse_bps < 15.0 and all(pt["dv01_per_10m"] > 0 for pt in yc_res["curve_points"])
    })

    # 3. Kelly Criterion Monotonicity & Drawdown Scaler
    kelly_res = kelly_criterion_engine.compute_kelly_sizing(0.58, 1.65, 2.4, 8.0)
    tiers = kelly_res["kelly_fractions"]
    full_k = tiers["full_kelly_pct"]
    half_k = tiers["half_kelly_pct"]
    quarter_k = tiers["quarter_kelly_pct"]
    haircut = kelly_res["drawdown_shield"]["haircut_multiplier"]
    checks.append({
        "engine": "Fractional Kelly Sizer",
        "assertion": "Quarter <= Half <= Full Kelly & Haircut in (0, 1]",
        "observed": f"Q={quarter_k}%, H={half_k}%, F={full_k}%",
        "passed": quarter_k <= half_k <= full_k and 0.0 < haircut <= 1.0
    })

    # 4. Convertible Bond Arbitrage Delta & Floor Bounds
    cb_res = convertible_arb_engine.get_convertible_arb_screener()
    cb_ok = all(0.0 < c["delta"] <= 1.0 and c["straight_bond_floor"] > 0 for c in cb_res["convertible_universe"])
    checks.append({
        "engine": "Convertible Arb (Tsiveriotis-Fernandes)",
        "assertion": "0 < Delta <= 1.0 & Positive Bond Floor",
        "observed": f"{len(cb_res['convertible_universe'])} convertibles verified",
        "passed": cb_ok
    })

    # 5. Fundamental Health Z/F/M Bounds
    fund_res = fundamental_analytics_engine.get_fundamental_health("NVDA")
    f_score = fund_res["forensic_scoring"]["piotroski_f_score"]
    checks.append({
        "engine": "Fundamental Quality (Altman/Piotroski/Beneish)",
        "assertion": "0 <= Piotroski F <= 9 & Valid Altman Zone",
        "observed": f"F={f_score}/9, Z={fund_res['forensic_scoring']['altman_z_score']}",
        "passed": 0 <= f_score <= 9 and fund_res["forensic_scoring"]["altman_zone"] in ("SAFE_ZONE", "GREY_ZONE", "DISTRESS_ZONE")
    })

    # 6. Lead-Lag Correlation Matrix Symmetry & Bounds
    ll_res = lead_lag_engine.get_lead_lag_matrix()
    mat = ll_res["correlation_matrix"]
    ll_ok = all(abs(mat[a][a] - 1.0) < 1e-6 for a in ll_res["tracked_universe"])
    ll_bounds = all(-1.0 <= mat[a][b] <= 1.0 for a in mat for b in mat[a])
    checks.append({
        "engine": "Lead-Lag Granger Matrix",
        "assertion": "Unit Diagonal (1.0) & Correlations in [-1, 1]",
        "observed": f"{len(ll_res['tracked_universe'])}x{len(ll_res['tracked_universe'])} matrix verified",
        "passed": ll_ok and ll_bounds
    })

    # 7. Commodity Roll Yield Consistency
    comm_res = commodity_curve_engine.get_commodity_term_structure()
    comm_ok = all(
        (c["curve_structure"] == "BACKWARDATION" and c["annualized_roll_yield_pct"] > 0) or
        (c["curve_structure"] == "CONTANGO" and c["annualized_roll_yield_pct"] <= 0)
        for c in comm_res["commodities"]
    )
    checks.append({
        "engine": "Commodity Term Structure",
        "assertion": "Roll Yield Sign Matches Backwardation/Contango",
        "observed": f"{len(comm_res['commodities'])} forward curves checked",
        "passed": comm_ok
    })

    # 8. L3 Queue Priority Cancellation Invariant
    l3_res = l3_microstructure_engine.simulate_l3_queue_replay("NVDA", "BUY", 200)
    unadj = l3_res["initial_queue_state"]["shares_ahead_unadjusted"]
    adj = l3_res["cancellation_cascade_model"]["net_shares_ahead_after_cancels"]
    checks.append({
        "engine": "L3 Microstructure Replay",
        "assertion": "Post-Cancel Queue <= Unadjusted Queue",
        "observed": f"Adjusted={adj} <= Unadjusted={unadj}",
        "passed": 0 <= adj <= unadj
    })

    # 9. Macro FOMC Probability Sum Check
    macro_res = macro_calendar_engine.get_macro_calendar()
    fomc_ok = all(
        abs(sum(p["prob_pct"] for p in m["probabilities"]) - 100.0) <= 0.5
        for m in macro_res["fomc_rate_probability_curves"]
    )
    checks.append({
        "engine": "Macro & FOMC FedWatch",
        "assertion": "FOMC Probability Distributions Sum to 100%",
        "observed": f"{len(macro_res['fomc_rate_probability_curves'])} meetings verified",
        "passed": fomc_ok
    })

    passed_count = sum(1 for c in checks if c["passed"])
    elapsed_ms = round((time.perf_counter_ns() - start_ns) / 1e6, 2)

    dsr_sample = compute_deflated_sharpe_ratio(observed_sharpe=2.18, num_trials=15)
    tca_sample = evaluate_tca_slippage("SPY", "BUY", 588.40, 588.42, 588.45, 500)

    return {
        "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "overall_status": "ALL_INVARIANTS_PASSED" if passed_count == len(checks) else "INVARIANT_FAILURE_DETECTED",
        "passed_count": passed_count,
        "total_checks": len(checks),
        "execution_time_ms": elapsed_ms,
        "calibration_metrics": {
            "nss_yield_curve_rmse_bps": rmse_bps,
            "vpin_spy_current": vpin_val
        },
        "deflated_sharpe_audit": dsr_sample,
        "tca_benchmark_sample": tca_sample,
        "checks": checks
    }
