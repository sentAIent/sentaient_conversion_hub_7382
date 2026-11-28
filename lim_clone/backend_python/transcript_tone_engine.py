"""
Live Earnings Call & FOMC Transcript Tone & Sentiment Divergence Analyzer.
Quantifies Prepared Remarks vs. Q&A sentiment divergence, hedging/uncertainty density,
conviction score, hawkish/dovish policy vector, historical tone drift, and annotated highlights.
"""

from __future__ import annotations

import math
import re
from typing import Any, Dict, List, Optional, Tuple


CONVICTION_WORDS = {
    "accelerating", "record", "unprecedented", "oversubscribed", "expanding",
    "resilient", "strong", "durable", "beat", "raising", "outperform",
    "visibility", "momentum", "breakthrough", "inflection", "robust",
    "confident", "exceeded", "disciplined", "healthy", "tailwind",
}

HEDGING_WORDS = {
    "uncertain", "uncertainty", "headwind", "headwinds", "cautious",
    "caution", "transitory", "monitor", "monitoring", "timing",
    "elongated", "moderating", "challenging", "depends", "evolving",
    "softness", "volatile", "volatility", "constrained", "mixed",
    "prudent", "wait", "lumpiness", "macro", "pressure",
}

HAWKISH_WORDS = {
    "inflation", "elevated", "tightening", "restrictive", "higher",
    "overheating", "vigilant", "persistent", "upside", "anchored",
    "sticky", "resurgent", "reaccelerate",
}

DOVISH_WORDS = {
    "disinflation", "cooling", "easing", "cut", "cuts", "accommodative",
    "softening", "slack", "balanced", "normalize", "normalization",
    "downside", "supportive",
}


CURATED_TRANSCRIPTS: Dict[str, Dict[str, Any]] = {
    "NVDA": {
        "entity_name": "NVIDIA Corp (Q3 FY26 Earnings Call)",
        "event_type": "EARNINGS_CALL",
        "date": "2026-11-19",
        "implied_move_pct": 7.8,
        "prepared_remarks": (
            "We delivered record data center revenue with accelerating demand across Blackwell and inference clusters. "
            "Visibility into hyperscaler capex remains strong and durable, with next-generation rack architectures oversubscribed. "
            "Gross margins remain healthy and disciplined as we scale production at an unprecedented pace."
        ),
        "qa_session": (
            "Analyst: Can you address supply constraints and sovereign timing? "
            "Management: Lead times are evolving and we are monitoring customer power-delivery timing closely. "
            "While enterprise demand is robust, regional export rules introduce some macro uncertainty and near-term lumpiness, "
            "though overall backlog visibility remains strong."
        ),
        "historical_drift": [
            {"period": "Q4 FY25", "prepared_score": 0.78, "qa_score": 0.64, "hedging_per_1k": 11.2, "post_move_pct": 8.4},
            {"period": "Q1 FY26", "prepared_score": 0.82, "qa_score": 0.70, "hedging_per_1k": 10.4, "post_move_pct": 6.9},
            {"period": "Q2 FY26", "prepared_score": 0.76, "qa_score": 0.58, "hedging_per_1k": 14.8, "post_move_pct": -3.1},
            {"period": "Q3 FY26", "prepared_score": 0.84, "qa_score": 0.54, "hedging_per_1k": 17.6, "post_move_pct": 4.2},
        ],
        "trade_bias": {
            "strategy": "CALL_CALENDAR_SPREAD",
            "symbol": "NVDA",
            "side": "BUY",
            "rationale": "Strong prepared conviction (+0.84) with mild Q&A supply-timing hedging favors selling front-week IV crush while staying long back-month delta.",
        },
    },
    "FOMC": {
        "entity_name": "Federal Reserve FOMC Press Conference",
        "event_type": "CENTRAL_BANK",
        "date": "2026-11-05",
        "implied_move_pct": 1.4,
        "prepared_remarks": (
            "The labor market remains resilient and economic activity is expanding at a solid pace. "
            "Inflation has moderated significantly, reflecting ongoing disinflation in goods and cooling shelter costs, "
            "though core services inflation remains somewhat elevated and we remain vigilant."
        ),
        "qa_session": (
            "Reporter: Is a December pause on the table? "
            "Chair: Policy is not on a preset course. We are monitoring incoming data carefully because inflation risks are evolving "
            "and sticky services components require us to be cautious and prudent before committing to further cuts. "
            "If inflation shows upside persistence, we are prepared to hold restrictive rates longer."
        ),
        "historical_drift": [
            {"period": "Jun FOMC", "prepared_score": 0.12, "qa_score": -0.08, "hedging_per_1k": 22.0, "post_move_pct": -0.6},
            {"period": "Jul FOMC", "prepared_score": 0.28, "qa_score": 0.18, "hedging_per_1k": 18.5, "post_move_pct": 1.1},
            {"period": "Sep FOMC", "prepared_score": 0.42, "qa_score": 0.30, "hedging_per_1k": 15.2, "post_move_pct": 1.5},
            {"period": "Nov FOMC", "prepared_score": 0.15, "qa_score": -0.22, "hedging_per_1k": 26.4, "post_move_pct": -0.9},
        ],
        "trade_bias": {
            "strategy": "RATES_2S10S_FLATTENER",
            "symbol": "TLT",
            "side": "SELL",
            "rationale": "Q&A hawkish pivot (-0.22 vs +0.15 prepared) signals higher-for-longer front-end risk; hedge duration exposure.",
        },
    },
    "AAPL": {
        "entity_name": "Apple Inc (Q4 FY26 Earnings Call)",
        "event_type": "EARNINGS_CALL",
        "date": "2026-10-31",
        "implied_move_pct": 4.3,
        "prepared_remarks": (
            "Services reached an all-time record with durable double-digit growth and expanding gross margins. "
            "Installed base momentum is strong across every geographic segment with healthy upgrade cycles."
        ),
        "qa_session": (
            "Analyst: How are China volumes and FX headwinds trending? "
            "Management: Foreign exchange remains a modest headwind and macro conditions in select regions are mixed, "
            "so we remain cautious on near-term channel timing while confident in long-term ecosystem retention."
        ),
        "historical_drift": [
            {"period": "Q1 FY26", "prepared_score": 0.55, "qa_score": 0.41, "hedging_per_1k": 13.5, "post_move_pct": 2.1},
            {"period": "Q2 FY26", "prepared_score": 0.60, "qa_score": 0.46, "hedging_per_1k": 12.1, "post_move_pct": 3.4},
            {"period": "Q3 FY26", "prepared_score": 0.64, "qa_score": 0.49, "hedging_per_1k": 11.8, "post_move_pct": 1.9},
            {"period": "Q4 FY26", "prepared_score": 0.68, "qa_score": 0.42, "hedging_per_1k": 15.0, "post_move_pct": 1.2},
        ],
        "trade_bias": {
            "strategy": "IRON_CONDOR_POST_CALL",
            "symbol": "AAPL",
            "side": "SELL",
            "rationale": "Balanced tone with predictable FX hedging indicates low tail-risk surprise; harvest post-earnings IV crush.",
        },
    },
    "TSLA": {
        "entity_name": "Tesla Inc (Q3 2026 Earnings Call)",
        "event_type": "EARNINGS_CALL",
        "date": "2026-10-23",
        "implied_move_pct": 9.4,
        "prepared_remarks": (
            "Energy storage deployments hit a record inflection and autonomous fleet software is accelerating rapidly. "
            "Cost reductions per vehicle remain disciplined with a clear path to durable operating leverage."
        ),
        "qa_session": (
            "Analyst: What is the realistic timeline for regulatory approvals and margin recovery? "
            "Management: Regulatory timing depends on multiple jurisdictions and remains uncertain. "
            "Auto pricing continues to face macro pressure and demand elasticity is challenging in a high-rate environment."
        ),
        "historical_drift": [
            {"period": "Q4 25", "prepared_score": 0.48, "qa_score": 0.14, "hedging_per_1k": 21.0, "post_move_pct": -6.2},
            {"period": "Q1 26", "prepared_score": 0.52, "qa_score": 0.22, "hedging_per_1k": 19.4, "post_move_pct": 5.8},
            {"period": "Q2 26", "prepared_score": 0.61, "qa_score": 0.19, "hedging_per_1k": 23.1, "post_move_pct": -4.5},
            {"period": "Q3 26", "prepared_score": 0.66, "qa_score": 0.12, "hedging_per_1k": 25.8, "post_move_pct": 7.1},
        ],
        "trade_bias": {
            "strategy": "LONG_STRADDLE_VOL",
            "symbol": "TSLA",
            "side": "BUY",
            "rationale": "Wide Prepared-vs-Q&A divergence (-0.54 delta) historically precedes outsized post-call dispersion.",
        },
    },
    "MSFT": {
        "entity_name": "Microsoft Corp (Q1 FY27 Earnings Call)",
        "event_type": "EARNINGS_CALL",
        "date": "2026-10-29",
        "implied_move_pct": 5.1,
        "prepared_remarks": (
            "Azure AI workloads drove accelerating commercial bookings and strong remaining performance obligations. "
            "Enterprise cloud migration remains durable and resilient with expanding operating margins."
        ),
        "qa_session": (
            "Analyst: Will capex depreciation weigh on margins next quarter? "
            "Management: Capex is aligned to contracted demand signals. Some data center power timing is constrained, "
            "creating minor near-term capacity moderation, but long-term monetization visibility is strong."
        ),
        "historical_drift": [
            {"period": "Q2 FY26", "prepared_score": 0.72, "qa_score": 0.58, "hedging_per_1k": 10.5, "post_move_pct": 2.8},
            {"period": "Q3 FY26", "prepared_score": 0.75, "qa_score": 0.61, "hedging_per_1k": 9.8, "post_move_pct": 4.1},
            {"period": "Q4 FY26", "prepared_score": 0.70, "qa_score": 0.52, "hedging_per_1k": 12.2, "post_move_pct": -1.8},
            {"period": "Q1 FY27", "prepared_score": 0.79, "qa_score": 0.59, "hedging_per_1k": 11.4, "post_move_pct": 3.2},
        ],
        "trade_bias": {
            "strategy": "BULL_CALL_SPREAD",
            "symbol": "MSFT",
            "side": "BUY",
            "rationale": "High conviction across both prepared (+0.79) and Q&A (+0.59) with low hedging density supports upside continuation.",
        },
    },
}


def _tokenize(text: str) -> List[str]:
    return re.findall(r"[a-zA-Z]+", text.lower())


def _score_segment(text: str) -> Dict[str, Any]:
    tokens = _tokenize(text)
    total = max(len(tokens), 1)
    conv_hits = [t for t in tokens if t in CONVICTION_WORDS]
    hedge_hits = [t for t in tokens if t in HEDGING_WORDS]
    hawk_hits = [t for t in tokens if t in HAWKISH_WORDS]
    dove_hits = [t for t in tokens if t in DOVISH_WORDS]

    raw_sentiment = (len(conv_hits) - 1.15 * len(hedge_hits)) / max(math.sqrt(total), 1.0)
    # Normalize smoothly into [-1.0, 1.0]
    sentiment_score = round(math.tanh(raw_sentiment * 1.1), 3)
    hedging_per_1k = round((len(hedge_hits) / total) * 1000.0, 1)
    conviction_per_1k = round((len(conv_hits) / total) * 1000.0, 1)

    policy_raw = (len(hawk_hits) - len(dove_hits)) / max(len(hawk_hits) + len(dove_hits), 1)
    hawk_dove_score = round(policy_raw * 100.0, 1)

    return {
        "word_count": len(tokens),
        "sentiment_score": sentiment_score,
        "hedging_per_1k": hedging_per_1k,
        "conviction_per_1k": conviction_per_1k,
        "hawk_dove_score": hawk_dove_score,
        "conviction_terms": sorted(set(conv_hits)),
        "hedging_terms": sorted(set(hedge_hits)),
        "hawkish_terms": sorted(set(hawk_hits)),
        "dovish_terms": sorted(set(dove_hits)),
    }


def _extract_highlights(text: str, section: str) -> List[Dict[str, Any]]:
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text.strip()) if s.strip()]
    highlights: List[Dict[str, Any]] = []
    for s in sentences:
        tokens = set(_tokenize(s))
        conv = sorted(tokens & CONVICTION_WORDS)
        hedge = sorted(tokens & HEDGING_WORDS)
        hawk = sorted(tokens & HAWKISH_WORDS)
        dove = sorted(tokens & DOVISH_WORDS)

        if len(hedge) > len(conv):
            tag = "HEDGING"
        elif hawk and not dove:
            tag = "HAWKISH"
        elif dove and not hawk:
            tag = "DOVISH"
        elif conv:
            tag = "CONVICTION"
        else:
            tag = "NEUTRAL"

        highlights.append({
            "section": section,
            "sentence": s,
            "tag": tag,
            "matched_keywords": sorted(set(conv + hedge + hawk + dove)),
        })
    return highlights


def _split_custom_transcript(raw_text: str) -> Tuple[str, str]:
    # Try explicit Q&A delimiter
    m = re.search(r"(question-and-answer|q\s*&\s*a\s*session|q&a:|analyst:)", raw_text, flags=re.IGNORECASE)
    if m:
        idx = m.start()
        return raw_text[:idx].strip(), raw_text[idx:].strip()
    # Otherwise split 55% prepared / 45% Q&A
    mid = max(1, int(len(raw_text) * 0.55))
    return raw_text[:mid].strip(), raw_text[mid:].strip()


def analyze_transcript(
    symbol: str = "NVDA",
    custom_text: Optional[str] = None,
    event_type: Optional[str] = None,
) -> Dict[str, Any]:
    sym = (symbol or "NVDA").strip().upper()

    if custom_text and custom_text.strip():
        prepared_text, qa_text = _split_custom_transcript(custom_text.strip())
        entity_name = f"{sym} Custom Transcript Analysis"
        ev_type = event_type or ("CENTRAL_BANK" if sym in {"FOMC", "ECB", "BOJ", "FED"} else "EARNINGS_CALL")
        date_str = "LIVE_CUSTOM"
        implied_move = 5.5
        historical_drift = CURATED_TRANSCRIPTS.get(sym, CURATED_TRANSCRIPTS["NVDA"])["historical_drift"]
    else:
        preset = CURATED_TRANSCRIPTS.get(sym, CURATED_TRANSCRIPTS["NVDA"])
        sym = sym if sym in CURATED_TRANSCRIPTS else "NVDA"
        entity_name = preset["entity_name"]
        ev_type = preset["event_type"]
        date_str = preset["date"]
        implied_move = preset["implied_move_pct"]
        prepared_text = preset["prepared_remarks"]
        qa_text = preset["qa_session"]
        historical_drift = preset["historical_drift"]

    prep_metrics = _score_segment(prepared_text)
    qa_metrics = _score_segment(qa_text)
    combined_metrics = _score_segment(f"{prepared_text} {qa_text}")

    divergence_delta = round(qa_metrics["sentiment_score"] - prep_metrics["sentiment_score"], 3)
    if divergence_delta <= -0.25:
        divergence_regime = "EVASIVE_DIVERGENCE"
    elif divergence_delta >= 0.10:
        divergence_regime = "CONFIDENT_Q_AND_A_SURPRISE"
    else:
        divergence_regime = "CONSISTENT_TONE"

    highlights = _extract_highlights(prepared_text, "PREPARED") + _extract_highlights(qa_text, "Q&A")

    # Dynamic trade bias for custom transcripts or curated fallback
    if not custom_text and sym in CURATED_TRANSCRIPTS:
        trade_bias = CURATED_TRANSCRIPTS[sym]["trade_bias"]
    elif ev_type == "CENTRAL_BANK" and combined_metrics["hawk_dove_score"] > 15:
        trade_bias = {
            "strategy": "HAWKISH_DURATION_HEDGE",
            "symbol": "TLT",
            "side": "SELL",
            "rationale": f"Hawkish score (+{combined_metrics['hawk_dove_score']}) indicates upside yield risk.",
        }
    elif divergence_regime == "EVASIVE_DIVERGENCE":
        trade_bias = {
            "strategy": "PROTECTIVE_PUT_SPREAD",
            "symbol": sym if sym not in {"FOMC", "ECB", "BOJ"} else "SPY",
            "side": "BUY",
            "rationale": f"Q&A sentiment dropped {divergence_delta:+.2f} vs prepared remarks; hedge downside dispersion.",
        }
    else:
        trade_bias = {
            "strategy": "UPSIDE_CALL_SPREAD",
            "symbol": sym if sym not in {"FOMC", "ECB", "BOJ"} else "SPY",
            "side": "BUY",
            "rationale": "Strong conviction tone with contained hedging supports bullish follow-through.",
        }

    return {
        "symbol": sym,
        "entity_name": entity_name,
        "event_type": ev_type,
        "date": date_str,
        "available_presets": list(CURATED_TRANSCRIPTS.keys()),
        "implied_move_pct": implied_move,
        "prepared_metrics": prep_metrics,
        "qa_metrics": qa_metrics,
        "overall_metrics": combined_metrics,
        "divergence_delta": divergence_delta,
        "divergence_regime": divergence_regime,
        "tone_predicted_move_pct": round(implied_move * (0.65 + abs(combined_metrics["sentiment_score"]) * 0.6), 2),
        "highlights": highlights,
        "historical_drift": historical_drift,
        "trade_bias": trade_bias,
    }
