"""
Interactive Options Payoff & IV-Crush Flight Simulator
Computes real-time Black-Scholes payoff curves across spot price grids with dynamic DTE and IV crush shocks.
"""

from typing import Dict, List, Any
import math


def _norm_cdf(x: float) -> float:
    return 0.5 * (1.0 + math.erf(x / math.sqrt(2.0)))


def _bs_price(opt_type: str, S: float, K: float, T: float, r: float, sigma: float) -> float:
    if T <= 1e-5:
        return max(0.0, S - K) if opt_type == "call" else max(0.0, K - S)
    sigma = max(0.01, sigma)
    d1 = (math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * math.sqrt(T))
    d2 = d1 - sigma * math.sqrt(T)
    if opt_type == "call":
        return S * _norm_cdf(d1) - K * math.exp(-r * T) * _norm_cdf(d2)
    return K * math.exp(-r * T) * _norm_cdf(-d2) - S * _norm_cdf(-d1)


def simulate_options_payoff(
    strategy: str = "IRON_CONDOR",
    spot: float = 140.0,
    base_iv_pct: float = 65.0,
    dte_days: int = 14,
    iv_shift_pct: float = -25.0,
    contracts: int = 10,
) -> Dict[str, Any]:
    """
    Simulates multi-leg option P&L across [-25%, +25%] spot range at current vs simulated DTE & IV shock.
    """
    strat = strategy.upper()
    r = 0.045
    base_T = max(1, 30) / 365.0
    sim_T = max(0, dte_days) / 365.0
    base_sigma = max(0.05, base_iv_pct / 100.0)
    sim_sigma = max(0.05, (base_iv_pct + iv_shift_pct) / 100.0)

    # Define legs: (type, strike, qty_mult: +1 long / -1 short)
    if strat == "LONG_STRADDLE":
        legs = [("call", spot, 1), ("put", spot, 1)]
    elif strat == "SHORT_STRANGLE":
        legs = [("call", round(spot * 1.08, 1), -1), ("put", round(spot * 0.92, 1), -1)]
    elif strat == "BULL_CALL_SPREAD":
        legs = [("call", round(spot * 0.98, 1), 1), ("call", round(spot * 1.06, 1), -1)]
    else:  # IRON_CONDOR
        legs = [
            ("put", round(spot * 0.88, 1), 1),
            ("put", round(spot * 0.93, 1), -1),
            ("call", round(spot * 1.07, 1), -1),
            ("call", round(spot * 1.12, 1), 1),
        ]

    entry_cost_per_share = sum(mult * _bs_price(t, spot, k, base_T, r, base_sigma) for t, k, mult in legs)
    multiplier = 100 * max(1, contracts)

    curve: List[Dict[str, Any]] = []
    profitable_points = 0
    for step in range(-25, 26, 2):
        s_px = round(spot * (1.0 + step / 100.0), 2)
        sim_val = sum(mult * _bs_price(t, s_px, k, sim_T, r, sim_sigma) for t, k, mult in legs)
        exp_val = sum(mult * _bs_price(t, s_px, k, 0.0, r, sim_sigma) for t, k, mult in legs)
        sim_pnl = round((sim_val - entry_cost_per_share) * multiplier, 2)
        exp_pnl = round((exp_val - entry_cost_per_share) * multiplier, 2)
        if sim_pnl > 0:
            profitable_points += 1
        curve.append({
            "spot_price": s_px,
            "pct_move": step,
            "simulated_pnl_usd": sim_pnl,
            "expiration_pnl_usd": exp_pnl,
        })

    sim_pnls = [pt["simulated_pnl_usd"] for pt in curve]
    pop_pct = round((profitable_points / len(curve)) * 100.0, 1)

    return {
        "strategy": strat,
        "spot_price": spot,
        "contracts": contracts,
        "entry_net_debit_credit_usd": round(entry_cost_per_share * multiplier, 2),
        "simulated_dte_days": dte_days,
        "simulated_iv_pct": round(sim_sigma * 100.0, 1),
        "max_simulated_profit_usd": max(sim_pnls),
        "max_simulated_loss_usd": min(sim_pnls),
        "probability_of_profit_pct": pop_pct,
        "legs": [{"type": t.upper(), "strike": k, "side": "LONG" if m > 0 else "SHORT"} for t, k, m in legs],
        "payoff_curve": curve,
    }
