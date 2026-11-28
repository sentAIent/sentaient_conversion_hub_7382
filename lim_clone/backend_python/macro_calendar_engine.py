"""
Global Macroeconomic Calendar & Central Bank Policy Radar
Tracks tier-1 economic prints, FOMC FedWatch target rate probabilities, and central bank statement NLP sentiment.
"""

from typing import Dict, List, Any


def get_macro_calendar() -> Dict[str, Any]:
    """
    Returns global macro events, consensus vs actual prints, FOMC rate probability curves, and central bank posture.
    """
    events = [
        {
            "event": "US Consumer Price Index (CPI YoY)",
            "impact": "CRITICAL",
            "date": "2026-11-20",
            "time_utc": "13:30",
            "consensus": "2.4%",
            "previous": "2.6%",
            "forecast": "2.3%",
            "trading_bias": "Lower print accelerates rate cut pace -> Bullish Equities, Bullish 10Y Treasuries"
        },
        {
            "event": "US Non-Farm Payrolls (NFP)",
            "impact": "CRITICAL",
            "date": "2026-12-04",
            "time_utc": "13:30",
            "consensus": "165K",
            "previous": "180K",
            "forecast": "150K",
            "trading_bias": "Soft labor print solidifies dovish pivot; Watch wage growth (AHE)"
        },
        {
            "event": "FOMC Interest Rate Decision & Press Conference",
            "impact": "CRITICAL",
            "date": "2026-12-16",
            "time_utc": "19:00",
            "consensus": "4.25% - 4.50%",
            "previous": "4.50% - 4.75%",
            "forecast": "-25 bps cut",
            "trading_bias": "Chairman speech tone and Summary of Economic Projections (Dot Plot)"
        },
        {
            "event": "US Core PCE Price Index (MoM)",
            "impact": "HIGH",
            "date": "2026-11-27",
            "time_utc": "13:30",
            "consensus": "0.2%",
            "previous": "0.3%",
            "forecast": "0.2%",
            "trading_bias": "Fed's preferred inflation gauge; sticky print sparks intraday dollar rally"
        }
    ]

    fomc_meetings = [
        {
            "meeting_date": "Dec 16, 2026",
            "probabilities": [
                {"rate_bracket": "4.25% - 4.50% (25 bps Cut)", "prob_pct": 78.4, "dominant": True},
                {"rate_bracket": "4.50% - 4.75% (Pause)", "prob_pct": 21.6, "dominant": False},
                {"rate_bracket": "4.00% - 4.25% (50 bps Cut)", "prob_pct": 0.0, "dominant": False}
            ]
        },
        {
            "meeting_date": "Jan 28, 2027",
            "probabilities": [
                {"rate_bracket": "4.00% - 4.25% (Additional 25 bps Cut)", "prob_pct": 64.2, "dominant": True},
                {"rate_bracket": "4.25% - 4.50% (Pause)", "prob_pct": 32.5, "dominant": False},
                {"rate_bracket": "4.50% - 4.75%", "prob_pct": 3.3, "dominant": False}
            ]
        }
    ]

    return {
        "regime": "CALIBRATED_EASING_CYCLE",
        "current_fed_funds_target": "4.50% - 4.75%",
        "central_bank_nlp_posture": {
            "federal_reserve": {"stance": "MODERATELY_DOVISH", "sentiment_score": 0.62, "key_phrase": "Risks to employment and inflation goals are moving into balance"},
            "ecb": {"stance": "NEUTRAL_EASING", "sentiment_score": 0.54, "key_phrase": "Disinflation process is well on track"},
            "bank_of_japan": {"stance": "HAWKISH_NORMALIZATION", "sentiment_score": -0.48, "key_phrase": "Real interest rates remain significantly low; will hike if outlook realized"}
        },
        "upcoming_catalysts": events,
        "fomc_rate_probability_curves": fomc_meetings
    }
