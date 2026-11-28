"""
Multi-modal marketing cost estimator and margin gating for the Marketing Agency Studio.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any

from solvent.marketing.models import (
    MarketingCostBreakdown,
    MarketingJob,
    MarketingQuote,
)


@dataclass(frozen=True)
class MarketingPricingPolicy:
    """Pricing rules and margin constraints for the marketing studio."""
    margin_floor_pct: float = 40.0         # Minimum gross margin percentage
    min_price_cents: int = 2_500           # $25.00 minimum order size
    
    # SERP API cost in cents per query ($0.005 / query = 0.5 cents)
    serp_cents_per_call: float = 0.5

    # Competitor scraping cost in cents per page ($0.002 / page = 0.2 cents)
    scrape_cents_per_page: float = 0.2

    # LLM input tokens cost in cents per 1,000 tokens ($0.0015 / 1k tokens)
    input_cents_per_1k: float = 0.15

    # LLM copywriting output cost in cents per 1,000 tokens ($0.0040 / 1k tokens)
    output_cents_per_1k: float = 0.40

    # Tokens per content asset
    input_tokens_per_article: int = 1_500
    output_tokens_per_article: int = 2_200
    output_tokens_social: int = 1_500
    output_tokens_email_sequence: int = 2_000

    # Packaging, link matrix compilation, and Schema JSON-LD validation overhead in cents
    packaging_overhead_cents: int = 20


def estimate_marketing_cost(
    job: MarketingJob,
    policy: MarketingPricingPolicy | None = None,
) -> MarketingCostBreakdown:
    """
    Computes an exact, granular cost breakdown for running SERP analysis,
    competitor scraping, and LLM copy generation.
    """
    p = policy or MarketingPricingPolicy()
    articles_count = max(1, job.requested_article_count)

    # 1. SERP Analysis Calls (2 queries per article: keyword volume + competitor SERP)
    serp_calls = articles_count * 2
    serp_cost_cents = math.ceil(serp_calls * p.serp_cents_per_call)

    # 2. Competitor Page Scraping (1 top ranking page analyzed per article)
    scrape_calls = articles_count
    scrape_cost_cents = math.ceil(scrape_calls * p.scrape_cents_per_page)

    # 3. LLM Tokens
    total_input_tokens = articles_count * p.input_tokens_per_article
    input_cost_cents = math.ceil((total_input_tokens / 1000.0) * p.input_cents_per_1k)

    total_output_tokens = articles_count * p.output_tokens_per_article
    if job.generate_social:
        total_output_tokens += p.output_tokens_social
    if job.generate_email_sequence:
        total_output_tokens += p.output_tokens_email_sequence

    output_cost_cents = math.ceil((total_output_tokens / 1000.0) * p.output_cents_per_1k)

    # 4. Total Cost
    total_cost_cents = (
        serp_cost_cents
        + scrape_cost_cents
        + input_cost_cents
        + output_cost_cents
        + p.packaging_overhead_cents
    )

    return MarketingCostBreakdown(
        serp_analysis_calls=serp_calls,
        serp_cost_cents=serp_cost_cents,
        competitor_scrape_calls=scrape_calls,
        scrape_cost_cents=scrape_cost_cents,
        llm_input_tokens=total_input_tokens,
        llm_input_cost_cents=input_cost_cents,
        llm_output_tokens=total_output_tokens,
        llm_output_cost_cents=output_cost_cents,
        packaging_overhead_cents=p.packaging_overhead_cents,
        total_cost_cents=total_cost_cents,
    )


def calculate_counter_offer(
    est_cost_cents: int,
    policy: MarketingPricingPolicy,
) -> int:
    """Computes a profitable counter-offer hitting target margin and min order size."""
    margin_ratio = policy.margin_floor_pct / 100.0
    if margin_ratio >= 1.0:
        margin_ratio = 0.99
    required_for_margin = math.ceil(est_cost_cents / (1.0 - margin_ratio))
    return max(policy.min_price_cents, required_for_margin)


def quote_marketing(
    job: MarketingJob,
    policy: MarketingPricingPolicy | None = None,
) -> MarketingQuote:
    """
    Evaluates an inbound marketing campaign request against Solvent's Margin Gate.
    """
    p = policy or MarketingPricingPolicy()
    breakdown = estimate_marketing_cost(job, p)
    est_cost = breakdown.total_cost_cents
    budget = job.budget_cents
    price = budget

    margin = price - est_cost
    margin_pct = round((100.0 * margin / price), 2) if price > 0 else -100.0

    # Gate 1: Check minimum price requirement
    if budget < p.min_price_cents:
        counter = calculate_counter_offer(est_cost, p)
        return MarketingQuote(
            price_cents=price,
            est_cost_cents=est_cost,
            margin_cents=margin,
            margin_pct=margin_pct,
            accepted=False,
            reason=(
                f"Budget ${budget / 100:.2f} is below minimum order size "
                f"${p.min_price_cents / 100:.2f}."
            ),
            cost_breakdown=breakdown,
            counter_offer_cents=counter,
        )

    # Gate 2: Check margin floor
    if margin_pct < p.margin_floor_pct:
        counter = calculate_counter_offer(est_cost, p)
        return MarketingQuote(
            price_cents=price,
            est_cost_cents=est_cost,
            margin_cents=margin,
            margin_pct=margin_pct,
            accepted=False,
            reason=(
                f"Margin {margin_pct:.1f}% is below required floor "
                f"{p.margin_floor_pct:.1f}%. Estimated multi-modal marketing cost is "
                f"${est_cost / 100:.2f}."
            ),
            cost_breakdown=breakdown,
            counter_offer_cents=counter,
        )

    # Approved
    return MarketingQuote(
        price_cents=price,
        est_cost_cents=est_cost,
        margin_cents=margin,
        margin_pct=margin_pct,
        accepted=True,
        reason=f"Approved with {margin_pct:.1f}% gross margin.",
        cost_breakdown=breakdown,
        counter_offer_cents=None,
    )
