"""
Systematic Commodity Term Structure & Roll Optimizer
Models commodity forward curves, annualized roll yields, and seasonal decennial cycles.
"""

from typing import Dict, List, Any


def get_commodity_term_structure() -> Dict[str, Any]:
    """
    Returns forward curves, roll yield calculations, and seasonal cycle overlays across energy, metals, and ags.
    """
    commodities = [
        {
            "name": "WTI Crude Oil",
            "symbol": "CL",
            "sector": "Energy",
            "unit": "$/bbl",
            "spot": 74.50,
            "curve": [
                {"month": "M1 (Prompt)", "price": 74.50},
                {"month": "M2", "price": 74.15},
                {"month": "M3", "price": 73.80},
                {"month": "M4", "price": 73.40},
                {"month": "M6", "price": 72.85},
                {"month": "M12", "price": 71.50},
            ],
            "seasonal_bias": "Bullish Q2-Q3 (Refinery driving season demand)",
            "seasonal_historical_win_rate_pct": 72.5
        },
        {
            "name": "Natural Gas (Henry Hub)",
            "symbol": "NG",
            "sector": "Energy",
            "unit": "$/MMBtu",
            "spot": 2.85,
            "curve": [
                {"month": "M1 (Prompt)", "price": 2.85},
                {"month": "M2", "price": 3.05},
                {"month": "M3", "price": 3.32},
                {"month": "M4", "price": 3.48},
                {"month": "M6", "price": 3.20},
                {"month": "M12", "price": 2.95},
            ],
            "seasonal_bias": "Peak Winter Injection/Withdrawal Spread (Nov-Jan)",
            "seasonal_historical_win_rate_pct": 81.0
        },
        {
            "name": "Copper (COMEX)",
            "symbol": "HG",
            "sector": "Metals",
            "unit": "$/lb",
            "spot": 4.35,
            "curve": [
                {"month": "M1 (Prompt)", "price": 4.35},
                {"month": "M2", "price": 4.38},
                {"month": "M3", "price": 4.41},
                {"month": "M4", "price": 4.43},
                {"month": "M6", "price": 4.46},
                {"month": "M12", "price": 4.52},
            ],
            "seasonal_bias": "Spring Construction & Grid Buildout Re-stocking",
            "seasonal_historical_win_rate_pct": 68.0
        },
        {
            "name": "Gold",
            "symbol": "GC",
            "sector": "Precious",
            "unit": "$/oz",
            "spot": 2680.0,
            "curve": [
                {"month": "M1 (Prompt)", "price": 2680.0},
                {"month": "M2", "price": 2692.0},
                {"month": "M3", "price": 2704.0},
                {"month": "M4", "price": 2715.0},
                {"month": "M6", "price": 2738.0},
                {"month": "M12", "price": 2795.0},
            ],
            "seasonal_bias": "Q4 Wedding/Diwali & Sovereign Central Bank Gold Tender",
            "seasonal_historical_win_rate_pct": 64.0
        }
    ]

    results: List[Dict[str, Any]] = []

    for comm in commodities:
        m1 = comm["curve"][0]["price"]
        m2 = comm["curve"][1]["price"]
        
        # Roll yield annualized: (P_M1 - P_M2) / P_M1 * 12
        raw_roll_pct = round(((m1 - m2) / m1) * 12 * 100, 2)
        shape = "BACKWARDATION" if raw_roll_pct > 0 else "CONTANGO"
        strategy = "LONG CONTRACT (Positive Roll Yield Capture)" if shape == "BACKWARDATION" else "SHORT FORWARD / CALENDAR SPREAD (Avoid Negative Carry)"

        results.append({
            "name": comm["name"],
            "symbol": comm["symbol"],
            "sector": comm["sector"],
            "unit": comm["unit"],
            "prompt_price": m1,
            "m2_price": m2,
            "annualized_roll_yield_pct": raw_roll_pct,
            "curve_structure": shape,
            "optimal_roll_strategy": strategy,
            "seasonal_cycle": comm["seasonal_bias"],
            "seasonal_win_rate": comm["seasonal_historical_win_rate_pct"],
            "curve": comm["curve"]
        })

    return {
        "benchmark": "Global Commodity Forward Curves",
        "market_regime": "Physical Supply Scarcity vs Storage Financing",
        "commodities": results
    }
