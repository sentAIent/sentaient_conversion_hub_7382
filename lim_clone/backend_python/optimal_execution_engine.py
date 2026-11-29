"""
Almgren-Chriss Optimal Execution & Market Impact Cost Engine
Computes optimal trade liquidation trajectory balancing market impact against timing risk.
"""

import math
from typing import Dict, List, Any


def compute_almgren_chriss_trajectory(
    symbol: str = "AAPL",
    total_shares: int = 50000,
    duration_minutes: int = 60,
    slices: int = 10,
    risk_aversion: float = 1e-5,  # lambda
    spot_price: float = 230.00
) -> Dict[str, Any]:
    """
    Computes the Almgren-Chriss (2000) optimal execution trajectory.
    """
    if slices <= 1:
        slices = 5
    if total_shares <= 0:
        total_shares = 1000

    # Market microstructure parameters for large-cap US equities
    daily_volume = 45000000  # ADV 45M shares
    sigma = 0.015  # 1.5% daily volatility
    gamma = 2.5e-7  # Permanent price impact parameter
    eta = 5.0e-6    # Temporary price impact parameter

    # Time discretization
    T = duration_minutes / 390.0  # normalized trading day fraction
    tau = T / slices

    # Characteristic decay rate: kappa
    # kappa^2 ~ (lambda * sigma^2) / eta
    kappa_sq = max(1e-6, (risk_aversion * (sigma ** 2)) / eta)
    kappa = math.sqrt(kappa_sq)

    schedule: List[Dict[str, Any]] = []
    prev_x = float(total_shares)
    total_temp_impact = 0.0

    sinh_kappa_T = math.sinh(kappa * T) if (kappa * T) < 50 else 1e10
    if sinh_kappa_T == 0:
        sinh_kappa_T = 1e-4

    variance_accum = 0.0

    for j in range(1, slices + 1):
        t_j = j * tau
        # Almgren-Chriss hyperbolic sine closed-form trajectory
        sinh_term = math.sinh(kappa * (T - t_j)) if kappa * (T - t_j) < 50 else 0.0
        remaining_shares = (sinh_term / sinh_kappa_T) * total_shares if j < slices else 0.0
        remaining_shares = max(0.0, remaining_shares)

        slice_size = round(prev_x - remaining_shares)
        slice_size = max(0, slice_size)

        # Temporary impact cost for this slice ($): eta * (n_j / tau) * n_j
        slice_temp_cost = eta * ((slice_size / tau) ** 1.0) * slice_size
        total_temp_impact += slice_temp_cost

        variance_accum += tau * (remaining_shares ** 2)

        pct_of_adv = round((slice_size / (daily_volume * (tau))) * 100, 3)

        schedule.append({
            "tranche": j,
            "minute": int((j - 1) * (duration_minutes / slices)),
            "slice_size": slice_size,
            "remaining_shares": round(remaining_shares),
            "estimated_impact_bps": round((slice_temp_cost / (slice_size * spot_price)) * 10000, 2) if slice_size > 0 else 0.0,
            "participation_rate_adv_pct": pct_of_adv
        })

        prev_x = remaining_shares

    # Permanent impact ($) = 0.5 * gamma * X_0^2
    permanent_impact_dollars = 0.5 * gamma * (total_shares ** 2) * spot_price
    total_expected_cost_dollars = round(permanent_impact_dollars + total_temp_impact, 2)
    timing_risk_std_dollars = round(math.sqrt(max(0.0, variance_accum)) * sigma * spot_price, 2)

    return {
        "symbol": symbol.upper(),
        "total_shares": total_shares,
        "notional_value_usd": round(total_shares * spot_price, 2),
        "duration_minutes": duration_minutes,
        "slices_count": slices,
        "half_life_minutes": round((math.log(2.0) / max(0.001, kappa)) * 390.0, 1),
        "total_expected_cost_usd": total_expected_cost_dollars,
        "expected_slippage_bps": round((total_expected_cost_dollars / (total_shares * spot_price)) * 10000, 2),
        "timing_risk_std_usd": timing_risk_std_dollars,
        "permanent_impact_usd": round(permanent_impact_dollars, 2),
        "temporary_impact_usd": round(total_temp_impact, 2),
        "optimal_schedule": schedule
    }
