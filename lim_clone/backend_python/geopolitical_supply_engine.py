"""
Geopolitical Supply-Chain & Maritime Chokepoint Alpha Engine
Maps physical freight disruptions and semiconductor/energy chokepoints to equity & commodity trades.
"""

from typing import Dict, List, Any


def get_geopolitical_chokepoints() -> Dict[str, Any]:
    """
    Returns global chokepoints, disruption indices, impacted tickers, and hedge trade recipes.
    """
    chokepoints: List[Dict[str, Any]] = [
        {
            "id": "hormuz",
            "name": "Strait of Hormuz",
            "region": "Middle East / Persian Gulf",
            "coords": {"x_pct": 61, "y_pct": 46},
            "global_flow_share": "21% Global Petroleum Liquids",
            "disruption_score": 68,
            "severity": "ELEVATED",
            "impacted_tickers": ["CL=F", "XLE", "OXY", "GC=F"],
            "trade_idea": {"symbol": "USO", "side": "BUY", "rationale": "Crude tanker insurance premium & backwardation spike"},
        },
        {
            "id": "red_sea",
            "name": "Bab el-Mandeb / Suez",
            "region": "Red Sea Corridor",
            "coords": {"x_pct": 56, "y_pct": 50},
            "global_flow_share": "12% Global Seaborne Trade",
            "disruption_score": 82,
            "severity": "CRITICAL",
            "impacted_tickers": ["ZIM", "MAERSK", "FDX"],
            "trade_idea": {"symbol": "ZIM", "side": "BUY", "rationale": "Cape of Good Hope rerouting drives container spot freight rates"},
        },
        {
            "id": "taiwan",
            "name": "Taiwan Strait",
            "region": "East Asia",
            "coords": {"x_pct": 81, "y_pct": 47},
            "global_flow_share": "92% Leading-Edge Logic Fabs",
            "disruption_score": 54,
            "severity": "WATCH",
            "impacted_tickers": ["TSM", "NVDA", "ASML", "INTC"],
            "trade_idea": {"symbol": "SMH", "side": "SELL", "rationale": "Tail-risk hedge via semiconductor put spread / long US onshore fabs"},
        },
        {
            "id": "panama",
            "name": "Panama Canal",
            "region": "Central America",
            "coords": {"x_pct": 25, "y_pct": 54},
            "global_flow_share": "5% Global Maritime / LNG Transit",
            "disruption_score": 41,
            "severity": "MODERATE",
            "impacted_tickers": ["UNG", "LNG", "ADM"],
            "trade_idea": {"symbol": "LNG", "side": "BUY", "rationale": "Draft restrictions lengthen US Gulf to Asia LNG voyage ton-miles"},
        },
        {
            "id": "malacca",
            "name": "Strait of Malacca",
            "region": "Southeast Asia",
            "coords": {"x_pct": 76, "y_pct": 57},
            "global_flow_share": "30% Global Crude & Asian Exports",
            "disruption_score": 32,
            "severity": "NORMAL",
            "impacted_tickers": ["HG=F", "EEM", "FXI"],
            "trade_idea": {"symbol": "COPX", "side": "BUY", "rationale": "Steady industrial metals restocking flows"},
        },
    ]

    return {
        "global_supply_stress_index": round(sum(c["disruption_score"] for c in chokepoints) / len(chokepoints), 1),
        "chokepoints": chokepoints,
    }
