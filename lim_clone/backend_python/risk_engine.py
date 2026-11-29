import numpy as np
import pandas as pd
from datetime import datetime
import logging
from scipy.stats import norm

logger = logging.getLogger(__name__)

class RiskEngine:
    MACRO_CRASH_SCENARIOS = {
        "2008_GFC": {
            "name": "2008 Lehman Brothers Liquidity Collapse",
            "sp500_drawdown": -48.2,
            "nasdaq_drawdown": -44.5,
            "vix_spike_pct": 145.0,
            "credit_spread_widening_bps": 650,
            "description": "Systemic banking credit freeze with extreme asset correlation convergence to 1.0."
        },
        "2020_COVID": {
            "name": "2020 COVID Global Lockdown Flash Crash",
            "sp500_drawdown": -34.1,
            "nasdaq_drawdown": -29.8,
            "vix_spike_pct": 210.0,
            "credit_spread_widening_bps": 380,
            "description": "Fastest 30% drop in market history followed by emergency Fed liquidity injection."
        },
        "2022_FED_TIGHTENING": {
            "name": "2022 40-Year High Inflation & Rate Shock",
            "sp500_drawdown": -25.4,
            "nasdaq_drawdown": -35.8,
            "vix_spike_pct": 65.0,
            "credit_spread_widening_bps": 220,
            "description": "Multi-duration bond selloff coupled with simultaneous long-duration tech multiple compression."
        },
        "FLASH_CRASH_2010": {
            "name": "2010 High-Frequency Algorithmic Flash Crash",
            "sp500_drawdown": -9.2,
            "nasdaq_drawdown": -10.5,
            "vix_spike_pct": 72.0,
            "credit_spread_widening_bps": 120,
            "description": "Order book liquidity vacuum triggered by cascade of automated stops within 36 minutes."
        }
    }

    @classmethod
    def run_stress_test(cls, portfolio_value: float = 100000.0, positions: list = None):
        """
        Calculates expected portfolio drawdown across historical Black Swan scenarios.
        """
        if not positions:
            positions = [
                {"symbol": "AAPL", "weight": 0.35, "beta": 1.15},
                {"symbol": "MSFT", "weight": 0.30, "beta": 1.08},
                {"symbol": "NVDA", "weight": 0.20, "beta": 1.72},
                {"symbol": "SPY", "weight": 0.15, "beta": 1.00}
            ]

        portfolio_beta = sum(p.get("weight", 0.25) * p.get("beta", 1.0) for p in positions)

        results = []
        for scenario_id, data in cls.MACRO_CRASH_SCENARIOS.items():
            bench_dd = data["sp500_drawdown"]
            # Apply beta sensitivity and tail risk nonlinearity
            portfolio_loss_pct = round(bench_dd * portfolio_beta * (1.05 if portfolio_beta > 1.2 else 0.95), 2)
            dollar_impact = round(portfolio_value * (portfolio_loss_pct / 100.0), 2)
            post_crash_equity = round(portfolio_value + dollar_impact, 2)

            results.append({
                "scenario_id": scenario_id,
                "name": data["name"],
                "description": data["description"],
                "benchmark_drawdown_pct": bench_dd,
                "portfolio_drawdown_pct": portfolio_loss_pct,
                "portfolio_dollar_impact": dollar_impact,
                "post_crash_value": post_crash_equity,
                "vix_spike": f"+{data['vix_spike_pct']}%",
                "survival_rating": "RESILIENT" if portfolio_loss_pct > -25.0 else ("MODERATE_RISK" if portfolio_loss_pct > -40.0 else "VULNERABLE")
            })

        return {
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "portfolio_value": portfolio_value,
            "portfolio_beta": round(portfolio_beta, 2),
            "scenarios": results
        }

    @classmethod
    def run_monte_carlo(cls, portfolio_value: float = 100000.0, num_simulations: int = 2500, time_horizon_days: int = 30):
        """
        Simulates Monte Carlo paths for portfolio equity to calculate 95% and 99% Value at Risk (VaR).
        """
        np.random.seed(42)
        annual_drift = 0.10 # 10% expected annual return
        annual_volatility = 0.18 # 18% portfolio volatility
        dt = 1.0 / 252.0

        daily_drift = (annual_drift - 0.5 * annual_volatility ** 2) * dt
        daily_vol = annual_volatility * np.sqrt(dt)

        # Generate paths: shape (time_horizon_days, num_simulations)
        random_shocks = np.random.normal(0, 1, (time_horizon_days, num_simulations))
        daily_returns = np.exp(daily_drift + daily_vol * random_shocks)

        price_paths = np.zeros((time_horizon_days + 1, num_simulations))
        price_paths[0] = portfolio_value
        for t in range(1, time_horizon_days + 1):
            price_paths[t] = price_paths[t - 1] * daily_returns[t - 1]

        final_values = price_paths[-1]

        # Calculate Percentiles
        p99 = np.percentile(final_values, 1)
        p95 = np.percentile(final_values, 5)
        p50 = np.percentile(final_values, 50)
        p05 = np.percentile(final_values, 95)
        p01 = np.percentile(final_values, 99)

        var_95_dollar = round(portfolio_value - p95, 2)
        var_99_dollar = round(portfolio_value - p99, 2)
        var_95_pct = round((var_95_dollar / portfolio_value) * 100, 2)
        var_99_pct = round((var_99_dollar / portfolio_value) * 100, 2)

        # Distribution histogram bins
        hist, bin_edges = np.histogram(final_values, bins=25)
        distribution = [
            {"bin_start": round(bin_edges[i], 0), "bin_end": round(bin_edges[i+1], 0), "count": int(hist[i])}
            for i in range(len(hist))
        ]

        # Sample representative paths for UI chart (5 paths: best, worst, median, and 2 intermediate)
        sample_trajectories = []
        path_indices = [
            np.argmin(final_values),
            int(num_simulations * 0.25),
            int(num_simulations * 0.50),
            int(num_simulations * 0.75),
            np.argmax(final_values)
        ]
        labels = ["Worst Case (1st %ile)", "Bearish (25th %ile)", "Median Expectation", "Bullish (75th %ile)", "Best Case (99th %ile)"]
        
        for idx, p_idx in enumerate(path_indices):
            sample_trajectories.append({
                "label": labels[idx],
                "points": [round(val, 2) for val in price_paths[:, p_idx].tolist()]
            })

        return {
            "portfolio_value": portfolio_value,
            "horizon_days": time_horizon_days,
            "simulations_count": num_simulations,
            "var_95_dollar": var_95_dollar,
            "var_95_pct": var_95_pct,
            "var_99_dollar": var_99_dollar,
            "var_99_pct": var_99_pct,
            "expected_median_value": round(float(p50), 2),
            "expected_max_value": round(float(p01), 2),
            "sample_trajectories": sample_trajectories,
            "distribution": distribution
        }
