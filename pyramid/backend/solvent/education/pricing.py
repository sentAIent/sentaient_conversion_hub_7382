"""
Multi-modal academic token pricing and margin gating for the Education Engine.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any

from solvent.education.models import (
    EducationCostBreakdown,
    EducationJob,
    EducationQuote,
)


@dataclass(frozen=True)
class EducationPricingPolicy:
    """Pricing rules and margin constraints for academic synthesis."""
    margin_floor_pct: float = 40.0         # Minimum gross margin percentage
    min_price_cents: int = 1_500           # $15.00 minimum order size
    
    # Ingestion / embedding cost in cents per 1,000 tokens ($0.0001 / 1k tokens)
    embedding_cents_per_1k: float = 0.01

    # LLM context reading input cost in cents per 1,000 tokens ($0.0015 / 1k tokens)
    input_cents_per_1k: float = 0.15

    # LLM high-reasoning synthesis output cost in cents per 1,000 tokens ($0.0060 / 1k tokens)
    output_cents_per_1k: float = 0.60

    # Tokens generated per item type
    tokens_per_question: int = 400
    tokens_per_flashcard: int = 90
    tokens_per_summary: int = 1_200

    # Packaging and Anki compilation overhead in cents
    packaging_overhead_cents: int = 15


def estimate_education_cost(
    job: EducationJob,
    policy: EducationPricingPolicy | None = None,
) -> EducationCostBreakdown:
    """
    Computes an exact, granular cost breakdown for document ingestion,
    context reading, and high-reasoning synthesis.
    """
    p = policy or EducationPricingPolicy()
    source_k = max(1.0, job.source_tokens / 1000.0)

    # 1. Ingestion & Embedding
    ingestion_cents = math.ceil(source_k * p.embedding_cents_per_1k)

    # 2. Context reading (approx 1.25x source tokens across multiple synthesis passes)
    reading_tokens = int(job.source_tokens * 1.25)
    reading_cents = math.ceil((reading_tokens / 1000.0) * p.input_cents_per_1k)

    # 3. High-reasoning output generation
    output_tokens = p.tokens_per_summary
    if job.generate_exam:
        output_tokens += job.requested_questions_count * p.tokens_per_question
    if job.generate_flashcards:
        output_tokens += job.requested_flashcards_count * p.tokens_per_flashcard

    synthesis_cents = math.ceil((output_tokens / 1000.0) * p.output_cents_per_1k)

    # 4. Total Cost
    total_cost_cents = (
        ingestion_cents
        + reading_cents
        + synthesis_cents
        + p.packaging_overhead_cents
    )

    return EducationCostBreakdown(
        source_tokens=job.source_tokens,
        ingestion_embedding_cost_cents=ingestion_cents,
        context_reading_tokens=reading_tokens,
        context_reading_cost_cents=reading_cents,
        synthesis_reasoning_tokens=output_tokens,
        synthesis_reasoning_cost_cents=synthesis_cents,
        packaging_overhead_cents=p.packaging_overhead_cents,
        total_cost_cents=total_cost_cents,
    )


def calculate_counter_offer(
    est_cost_cents: int,
    policy: EducationPricingPolicy,
) -> int:
    """Computes a profitable counter-offer hitting target margin and min order size."""
    margin_ratio = policy.margin_floor_pct / 100.0
    if margin_ratio >= 1.0:
        margin_ratio = 0.99
    required_for_margin = math.ceil(est_cost_cents / (1.0 - margin_ratio))
    return max(policy.min_price_cents, required_for_margin)


def quote_education(
    job: EducationJob,
    policy: EducationPricingPolicy | None = None,
) -> EducationQuote:
    """
    Evaluates an inbound academic synthesis request against Solvent's Margin Gate.
    """
    p = policy or EducationPricingPolicy()
    breakdown = estimate_education_cost(job, p)
    est_cost = breakdown.total_cost_cents
    budget = job.budget_cents
    price = budget

    margin = price - est_cost
    margin_pct = round((100.0 * margin / price), 2) if price > 0 else -100.0

    # Gate 1: Check minimum price requirement
    if budget < p.min_price_cents:
        counter = calculate_counter_offer(est_cost, p)
        return EducationQuote(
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
        return EducationQuote(
            price_cents=price,
            est_cost_cents=est_cost,
            margin_cents=margin,
            margin_pct=margin_pct,
            accepted=False,
            reason=(
                f"Margin {margin_pct:.1f}% is below required floor "
                f"{p.margin_floor_pct:.1f}%. Estimated token/reasoning cost is "
                f"${est_cost / 100:.2f}."
            ),
            cost_breakdown=breakdown,
            counter_offer_cents=counter,
        )

    # Approved
    return EducationQuote(
        price_cents=price,
        est_cost_cents=est_cost,
        margin_cents=margin,
        margin_pct=margin_pct,
        accepted=True,
        reason=f"Approved with {margin_pct:.1f}% gross margin.",
        cost_breakdown=breakdown,
        counter_offer_cents=None,
    )
