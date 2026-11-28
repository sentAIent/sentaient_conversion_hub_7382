"""
Self-Driving Multi-Strategy Capital Allocator (AI Pod Meta-Allocator)
Dynamically rotates capital across quantitative alpha pods based on live VPIN toxicity
and Macro Regime, producing auditable explainability logs.
"""

from typing import Dict, List, Any, Optional
import vpin_toxicity_engine


def compute_pod_allocations(
    regime: str = "RISK_ON_EXPANSION",
    vpin_override: Optional[float] = None,
    total_capital_usd: float = 5000000.0,
) -> Dict[str, Any]:
    """
    Computes regime-adaptive capital weights summing to 100.0% across 6 institutional pods.
    """
    vpin_res = vpin_toxicity_engine.calculate_vpin("SPY")
    vpin = float(vpin_override) if vpin_override is not None else float(vpin_res["current_vpin"])
    vpin = max(0.0, min(1.0, vpin))
    reg = regime.upper()

    # Base weights (%)
    weights = {
        "basis_carry": 22.0,
        "stat_arb": 20.0,
        "earnings_iv_crush": 16.0,
        "demark_exhaustion": 12.0,
        "macro_trend": 18.0,
        "vol_gamma_arb": 12.0,
    }
    reasons: List[str] = []

    if reg in ("HIGH_VOL_CRISIS", "INFLATION_SHOCK"):
        weights["basis_carry"] += 12.0
        weights["vol_gamma_arb"] += 10.0
        weights["stat_arb"] += 4.0
        weights["macro_trend"] -= 12.0
        weights["earnings_iv_crush"] -= 8.0
        weights["demark_exhaustion"] -= 6.0
        reasons.append(f"Regime={reg}: Rotated +22% into Delta-Neutral Basis Carry & Long Vol Gamma.")
    elif reg == "CALIBRATED_EASING":
        weights["macro_trend"] += 8.0
        weights["earnings_iv_crush"] += 4.0
        weights["basis_carry"] -= 6.0
        weights["demark_exhaustion"] -= 6.0
        reasons.append("Regime=CALIBRATED_EASING: Overweighted Macro Trend & Premium Selling.")
    else:
        reasons.append("Regime=RISK_ON_EXPANSION: Balanced multi-strategy risk parity posture.")

    if vpin >= 0.55:
        shift = min(10.0, round((vpin - 0.50) * 30.0, 1))
        weights["basis_carry"] += shift
        weights["earnings_iv_crush"] -= shift * 0.5
        weights["macro_trend"] -= shift * 0.5
        reasons.append(f"Elevated VPIN ({vpin:.2f}): Throttled directional/short-vol pods by -{shift:.1f}% into market-neutral carry.")
    else:
        reasons.append(f"Benign Order Flow VPIN ({vpin:.2f}): Full liquidity budget unlocked for active alpha pods.")

    # Clamp >= 2% and normalize strictly to 100.0%
    clamped = {k: max(2.0, v) for k, v in weights.items()}
    total_w = sum(clamped.values())
    norm_weights = {k: round((v / total_w) * 100.0, 2) for k, v in clamped.items()}
    # Fix rounding residual on largest pod
    diff = round(100.0 - sum(norm_weights.values()), 2)
    top_pod = max(norm_weights, key=lambda k: norm_weights[k])
    norm_weights[top_pod] = round(norm_weights[top_pod] + diff, 2)

    pod_meta = [
        ("basis_carry", "Delta-Neutral Basis & Funding Carry", "Market-Neutral", 18.4, 2.85),
        ("stat_arb", "Engle-Granger Stat-Arb Pairs", "Relative Value", 15.2, 2.31),
        ("earnings_iv_crush", "Earnings IV Crush Straddles", "Short Volatility", 24.6, 1.94),
        ("demark_exhaustion", "DeMark TD9/13 Mean Reversion", "Tactical", 14.1, 1.78),
        ("macro_trend", "Cross-Asset Lead-Lag & Macro", "Directional", 19.8, 1.88),
        ("vol_gamma_arb", "Convertible & 3D SVI Gamma", "Convexity", 16.5, 2.15),
    ]

    pods = []
    for key, name, style, est_apy, sharpe in pod_meta:
        w = norm_weights[key]
        pods.append({
            "pod_id": key,
            "name": name,
            "style": style,
            "weight_pct": w,
            "allocated_capital_usd": round((w / 100.0) * total_capital_usd, 2),
            "expected_apy_pct": est_apy,
            "trailing_sharpe": sharpe,
        })

    blended_sharpe = round(sum((p["weight_pct"] / 100.0) * p["trailing_sharpe"] for p in pods), 2)
    blended_apy = round(sum((p["weight_pct"] / 100.0) * p["expected_apy_pct"] for p in pods), 2)

    return {
        "regime": reg,
        "observed_vpin": round(vpin, 3),
        "total_capital_usd": total_capital_usd,
        "blended_expected_apy_pct": blended_apy,
        "blended_sharpe": blended_sharpe,
        "pods": pods,
        "explainability_log": reasons,
    }
