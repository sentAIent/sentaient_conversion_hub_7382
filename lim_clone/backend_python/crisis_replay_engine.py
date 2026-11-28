"""
Time-Travel Historical Crisis Sandbox Engine
Generates bar-by-bar crisis replay trajectories (2020 COVID, 2022 Rate Shock, 2023 SVB, 2024 Yen Unwind)
with synchronized VIX, VPIN toxicity, spread widening, and price paths.
"""

from typing import Dict, List, Any
import math


def get_crisis_replay(scenario: str = "2020_COVID") -> Dict[str, Any]:
    """
    Returns bar-by-bar replay frames for major historical market dislocations.
    """
    scenarios = {
        "2020_COVID": {"title": "Feb–Mar 2020 COVID Liquidity Shock", "symbol": "SPY", "start_px": 338.0, "drop_pct": -32.0, "peak_vix": 82.7, "peak_vpin": 0.89},
        "2022_RATES": {"title": "2022 Aggressive Fed Rate Hike Bear", "symbol": "QQQ", "start_px": 401.0, "drop_pct": -28.0, "peak_vix": 36.4, "peak_vpin": 0.68},
        "2023_SVB": {"title": "Mar 2023 Regional Bank Run (SVB)", "symbol": "KRE", "start_px": 62.5, "drop_pct": -34.0, "peak_vix": 30.8, "peak_vpin": 0.82},
        "2024_YEN_CARRY": {"title": "Aug 2024 Yen Carry Trade Unwind", "symbol": "NVDA", "start_px": 135.0, "drop_pct": -22.0, "peak_vix": 65.7, "peak_vpin": 0.86},
    }

    sc = scenarios.get(scenario.upper(), scenarios["2020_COVID"])
    frames: List[Dict[str, Any]] = []
    num_bars = 40

    for i in range(num_bars):
        progress = i / (num_bars - 1)
        # V-shaped shock trough around bar 26, partial recovery by bar 39
        shock_curve = math.sin(progress * math.pi * 1.15) if progress < 0.7 else (1.0 - (progress - 0.7) * 1.4)
        shock_curve = max(0.0, min(1.0, shock_curve))
        px = round(sc["start_px"] * (1.0 + (sc["drop_pct"] / 100.0) * shock_curve), 2)
        vix = round(14.5 + (sc["peak_vix"] - 14.5) * shock_curve, 2)
        vpin = round(0.24 + (sc["peak_vpin"] - 0.24) * shock_curve, 3)
        spread_bps = round(1.2 + 18.0 * (shock_curve ** 2), 2)

        frames.append({
            "bar_index": i + 1,
            "label": f"T+{i + 1}",
            "price": px,
            "vix": vix,
            "vpin": vpin,
            "bid_ask_spread_bps": spread_bps,
            "liquidity_alert": "TOXIC_BOOK_PULL" if vpin > 0.65 else "NORMAL",
        })

    return {
        "scenario_id": scenario.upper(),
        "title": sc["title"],
        "symbol": sc["symbol"],
        "total_frames": len(frames),
        "frames": frames,
    }
