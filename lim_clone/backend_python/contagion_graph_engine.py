"""
Systemic Contagion & Minimum-Spanning-Tree (MST) Shock-Propagation Engine.
Models cross-asset correlation topology and simulates 1st- and 2nd-order shock ripples.
"""

from __future__ import annotations

from collections import deque
from typing import Any, Dict, List


NODES: List[Dict[str, Any]] = [
    {"id": "SPY", "cluster": "EQUITY_CORE", "x": 500, "y": 230, "beta_weight": 0.25},
    {"id": "QQQ", "cluster": "EQUITY_TECH", "x": 380, "y": 145, "beta_weight": 0.20},
    {"id": "NVDA", "cluster": "EQUITY_TECH", "x": 230, "y": 95, "beta_weight": 0.14},
    {"id": "AAPL", "cluster": "EQUITY_TECH", "x": 270, "y": 205, "beta_weight": 0.10},
    {"id": "VIX", "cluster": "VOLATILITY", "x": 640, "y": 135, "beta_weight": 0.05},
    {"id": "US10Y", "cluster": "RATES", "x": 660, "y": 280, "beta_weight": 0.06},
    {"id": "TLT", "cluster": "RATES", "x": 800, "y": 240, "beta_weight": 0.05},
    {"id": "DXY", "cluster": "FX_MACRO", "x": 560, "y": 370, "beta_weight": 0.04},
    {"id": "GLD", "cluster": "COMMODITY", "x": 740, "y": 385, "beta_weight": 0.04},
    {"id": "USO", "cluster": "COMMODITY", "x": 420, "y": 375, "beta_weight": 0.03},
    {"id": "BTC", "cluster": "CRYPTO", "x": 210, "y": 325, "beta_weight": 0.03},
    {"id": "ETH", "cluster": "CRYPTO", "x": 115, "y": 395, "beta_weight": 0.01},
]

EDGES: List[Dict[str, Any]] = [
    {"source": "SPY", "target": "QQQ", "corr": 0.91, "mst": True},
    {"source": "QQQ", "target": "NVDA", "corr": 0.84, "mst": True},
    {"source": "QQQ", "target": "AAPL", "corr": 0.82, "mst": True},
    {"source": "SPY", "target": "VIX", "corr": -0.83, "mst": True},
    {"source": "SPY", "target": "US10Y", "corr": -0.58, "mst": True},
    {"source": "US10Y", "target": "TLT", "corr": -0.94, "mst": True},
    {"source": "US10Y", "target": "DXY", "corr": 0.67, "mst": True},
    {"source": "DXY", "target": "GLD", "corr": -0.71, "mst": True},
    {"source": "DXY", "target": "USO", "corr": -0.49, "mst": True},
    {"source": "QQQ", "target": "BTC", "corr": 0.62, "mst": True},
    {"source": "BTC", "target": "ETH", "corr": 0.92, "mst": True},
    {"source": "NVDA", "target": "BTC", "corr": 0.56, "mst": False},
    {"source": "VIX", "target": "TLT", "corr": 0.44, "mst": False},
]


def simulate_contagion(shock_node: str = "US10Y", shock_pct: float = 8.0) -> Dict[str, Any]:
    origin = (shock_node or "US10Y").strip().upper()
    valid_ids = {n["id"] for n in NODES}
    if origin not in valid_ids:
        origin = "US10Y"

    adj: Dict[str, List[tuple[str, float]]] = {n["id"]: [] for n in NODES}
    for e in EDGES:
        adj[e["source"]].append((e["target"], e["corr"]))
        adj[e["target"]].append((e["source"], e["corr"]))

    impacts: Dict[str, float] = {origin: float(shock_pct)}
    hop_depth: Dict[str, int] = {origin: 0}
    queue = deque([origin])

    while queue:
        curr = queue.popleft()
        curr_depth = hop_depth[curr]
        if curr_depth >= 3:
            continue
        for nxt, corr in adj[curr]:
            if nxt not in impacts:
                # 1st-order and 2nd/3rd-order damped shock propagation
                damping = 0.78 if curr_depth == 0 else 0.65
                impacts[nxt] = round(impacts[curr] * corr * damping, 2)
                hop_depth[nxt] = curr_depth + 1
                queue.append(nxt)

    enriched_nodes = []
    portfolio_impact_pct = 0.0
    for n in NODES:
        nid = n["id"]
        imp = impacts.get(nid, 0.0)
        portfolio_impact_pct += imp * n["beta_weight"]
        enriched_nodes.append({
            **n,
            "degree": len(adj[nid]),
            "shock_impact_pct": imp,
            "hop": hop_depth.get(nid, -1),
        })

    # Identify top systemic hedge (node moving opposite to portfolio impact or VIX/TLT/GLD)
    sorted_by_abs = sorted(enriched_nodes, key=lambda x: abs(x["shock_impact_pct"]), reverse=True)
    return {
        "shock_origin": origin,
        "shock_pct": float(shock_pct),
        "portfolio_impact_pct": round(portfolio_impact_pct, 2),
        "nodes": enriched_nodes,
        "edges": EDGES,
        "top_affected": sorted_by_abs[:5],
    }
