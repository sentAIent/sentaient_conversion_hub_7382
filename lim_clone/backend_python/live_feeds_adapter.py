"""
Live External Market & Fundamental Data Feeds Adapter
Connects to public SEC EDGAR XBRL, Treasury/Yahoo yields, and Hyperliquid perp funding/OI APIs
with a 120s TTL cache, strict timeouts, and deterministic institutional fallback.
"""

import json
import os
import time
import urllib.request
from typing import Dict, Any, Optional

_CACHE: Dict[str, Dict[str, Any]] = {}
CACHE_TTL_SECONDS = 120.0
LIVE_FEEDS_ENABLED = os.getenv("CONTANGO_LIVE_FEEDS", "true").lower() == "true"

SEC_CIK_MAP = {
    "NVDA": "0001045810",
    "AAPL": "0000320193",
    "MSFT": "0000789019",
    "TSLA": "0001318605",
    "AMZN": "0001018724",
}


def _get_cached(key: str) -> Optional[Any]:
    entry = _CACHE.get(key)
    if entry and (time.time() - entry["ts"]) < CACHE_TTL_SECONDS:
        return entry["data"]
    return None


def _set_cached(key: str, data: Any) -> Any:
    _CACHE[key] = {"ts": time.time(), "data": data}
    return data


def fetch_live_treasury_anchors() -> Dict[str, Any]:
    """
    Fetches live US Treasury benchmark yields via yfinance (^IRX, ^FVX, ^TNX, ^TYX)
    with deterministic fallback when offline.
    """
    cached = _get_cached("treasury_anchors")
    if cached:
        return cached

    fallback = {
        "source": "CURATED_BENCHMARK_CURVE",
        "yields": {"3M": 4.75, "5Y": 4.12, "10Y": 4.25, "30Y": 4.58},
    }
    if not LIVE_FEEDS_ENABLED:
        return _set_cached("treasury_anchors", fallback)

    try:
        import yfinance as yf
        mapping = {"3M": "^IRX", "5Y": "^FVX", "10Y": "^TNX", "30Y": "^TYX"}
        live_yields = {}
        for tenor, ticker in mapping.items():
            hist = yf.Ticker(ticker).history(period="5d")
            if not hist.empty:
                live_yields[tenor] = round(float(hist["Close"].iloc[-1]), 3)
        if len(live_yields) == 4:
            return _set_cached("treasury_anchors", {"source": "LIVE_YAHOO_TREASURY", "yields": live_yields})
    except Exception:
        pass

    return _set_cached("treasury_anchors", fallback)


def fetch_live_hyperliquid_perps() -> Dict[str, Any]:
    """
    Fetches live perpetual funding rates & open interest from Hyperliquid public info API.
    """
    cached = _get_cached("hyperliquid_perps")
    if cached:
        return cached

    fallback = {
        "source": "CURATED_PERP_SNAPSHOT",
        "assets": {
            "BTC": {"funding_8h_pct": 0.0112, "open_interest_usd_b": 18.4, "mark_price": 92450.0},
            "ETH": {"funding_8h_pct": 0.0098, "open_interest_usd_b": 8.2, "mark_price": 3420.0},
            "SOL": {"funding_8h_pct": 0.0285, "open_interest_usd_b": 3.1, "mark_price": 188.5},
        },
    }
    if not LIVE_FEEDS_ENABLED:
        return _set_cached("hyperliquid_perps", fallback)

    try:
        req = urllib.request.Request(
            "https://api.hyperliquid.xyz/info",
            data=json.dumps({"type": "metaAndAssetCtxs"}).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=1.5) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
            if isinstance(payload, list) and len(payload) >= 2:
                universe = payload[0].get("universe", [])
                ctxs = payload[1]
                parsed = {}
                for meta, ctx in zip(universe, ctxs):
                    name = meta.get("name")
                    if name in ("BTC", "ETH", "SOL"):
                        funding_1h = float(ctx.get("funding", 0.0))
                        mark_px = float(ctx.get("markPx", 0.0))
                        oi_coins = float(ctx.get("openInterest", 0.0))
                        parsed[name] = {
                            "funding_8h_pct": round(funding_1h * 8 * 100, 4),
                            "open_interest_usd_b": round((oi_coins * mark_px) / 1e9, 3),
                            "mark_price": round(mark_px, 2),
                        }
                if len(parsed) >= 2:
                    return _set_cached("hyperliquid_perps", {"source": "LIVE_HYPERLIQUID_API", "assets": parsed})
    except Exception:
        pass

    return _set_cached("hyperliquid_perps", fallback)


def fetch_sec_edgar_revenue(symbol: str) -> Dict[str, Any]:
    """
    Fetches latest SEC EDGAR XBRL company facts revenue & cash snapshot for supported tickers.
    """
    sym = symbol.upper()
    cache_key = f"sec_{sym}"
    cached = _get_cached(cache_key)
    if cached:
        return cached

    cik = SEC_CIK_MAP.get(sym)
    fallback = {"source": "CURATED_XBRL_BASELINE", "cik": cik or "UNKNOWN", "latest_revenue_b": None}
    if not LIVE_FEEDS_ENABLED or not cik:
        return _set_cached(cache_key, fallback)


def fetch_live_fx_rates() -> Dict[str, Any]:
    """
    Fetches live FX spot rates via yfinance (EURUSD=X, GBPUSD=X) with deterministic fallback.
    """
    cached = _get_cached("fx_rates")
    if cached:
        return cached

    fallback = {"source": "CURATED_FX_SNAPSHOT", "EURUSD": 1.0842, "GBPUSD": 1.2715}
    if not LIVE_FEEDS_ENABLED:
        return _set_cached("fx_rates", fallback)

    try:
        import yfinance as yf
        eur = yf.Ticker("EURUSD=X").history(period="2d")
        gbp = yf.Ticker("GBPUSD=X").history(period="2d")
        if not eur.empty and not gbp.empty:
            return _set_cached("fx_rates", {
                "source": "LIVE_YAHOO_FX",
                "EURUSD": round(float(eur["Close"].iloc[-1]), 4),
                "GBPUSD": round(float(gbp["Close"].iloc[-1]), 4),
            })
    except Exception:
        pass

    return _set_cached("fx_rates", fallback)


    try:
        url = f"https://data.sec.gov/api/xbrl/companyfacts/CIK{cik}.json"
        req = urllib.request.Request(url, headers={"User-Agent": "ContangoQuantResearch/1.0 (ops@sentaient.ai)"})
        with urllib.request.urlopen(req, timeout=1.8) as resp:
            facts = json.loads(resp.read().decode("utf-8"))
            us_gaap = facts.get("facts", {}).get("us-gaap", {})
            rev_node = us_gaap.get("Revenues") or us_gaap.get("RevenueFromContractWithCustomerExcludingAssessedTax")
            if rev_node:
                usd_units = rev_node.get("units", {}).get("USD", [])
                annual_vals = [x for x in usd_units if x.get("form") == "10-K" and x.get("val")]
                if annual_vals:
                    latest = sorted(annual_vals, key=lambda x: x.get("end", ""))[-1]
                    return _set_cached(cache_key, {
                        "source": "LIVE_SEC_EDGAR_XBRL",
                        "cik": cik,
                        "latest_revenue_b": round(float(latest["val"]) / 1e9, 2),
                        "filing_end": latest.get("end"),
                    })
    except Exception:
        pass

    return _set_cached(cache_key, fallback)


def fetch_live_fx_rates() -> Dict[str, Any]:
    """
    Fetches live FX spot rates via yfinance (EURUSD=X, GBPUSD=X) with deterministic fallback.
    """
    cached = _get_cached("fx_rates")
    if cached:
        return cached

    fallback = {"source": "CURATED_FX_SNAPSHOT", "EURUSD": 1.0842, "GBPUSD": 1.2715}
    if not LIVE_FEEDS_ENABLED:
        return _set_cached("fx_rates", fallback)

    try:
        import yfinance as yf
        eur = yf.Ticker("EURUSD=X").history(period="2d")
        gbp = yf.Ticker("GBPUSD=X").history(period="2d")
        if not eur.empty and not gbp.empty:
            return _set_cached("fx_rates", {
                "source": "LIVE_YAHOO_FX",
                "EURUSD": round(float(eur["Close"].iloc[-1]), 4),
                "GBPUSD": round(float(gbp["Close"].iloc[-1]), 4),
            })
    except Exception:
        pass

    return _set_cached("fx_rates", fallback)

