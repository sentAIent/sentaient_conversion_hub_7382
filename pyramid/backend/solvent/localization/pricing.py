"""
Multi-modal pricing and margin gating for media localization.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any

from solvent.localization.models import (
    Language,
    LocalizationQuote,
    MediaLocalizationJob,
    MultiModalCostBreakdown,
    VoiceTier,
)


@dataclass(frozen=True)
class LocalizationPricingPolicy:
    """Pricing rules and margin constraints for media localization."""
    margin_floor_pct: float = 40.0       # Minimum gross margin percentage
    min_price_cents: int = 1_500         # $15.00 minimum order size
    whisper_cents_per_minute: float = 0.6  # $0.006 / min ($0.36 / hr)
    
    # LLM translation costs ($ per 1,000 tokens in cents)
    translation_input_cents_per_1k: float = 0.15   # $0.0015 / 1k tokens
    translation_output_cents_per_1k: float = 0.20  # $0.0020 / 1k tokens

    # TTS costs in cents per 1,000 characters
    tts_cents_per_1k_chars: dict[VoiceTier, float] = None
    
    # Packaging overhead per target language in cents
    packaging_cents_per_lang: int = 15

    def __post_init__(self):
        if self.tts_cents_per_1k_chars is None:
            # Default TTS rates per 1,000 characters in cents
            object.__setattr__(
                self,
                "tts_cents_per_1k_chars",
                {
                    VoiceTier.STANDARD: 1.5,   # $0.015 / 1k chars
                    VoiceTier.CLONED: 18.0,    # $0.180 / 1k chars (ElevenLabs scale)
                    VoiceTier.STUDIO: 30.0,    # $0.300 / 1k chars (Multi-speaker / expressive)
                },
            )


def estimate_localization_cost(
    job: MediaLocalizationJob,
    policy: LocalizationPricingPolicy | None = None,
) -> MultiModalCostBreakdown:
    """
    Computes an exact, granular cost breakdown for running Whisper,
    translation, voice synthesis, and packaging.
    """
    p = policy or LocalizationPricingPolicy()
    
    duration_minutes = max(1.0, job.duration_seconds / 60.0)
    num_languages = len(job.target_languages)

    # 1. Whisper Transcription (runs once on the source audio)
    whisper_cost_cents = math.ceil(duration_minutes * p.whisper_cents_per_minute)

    # Approximate speech characteristics:
    # 150 words per minute, ~5 characters per word = 750 characters per minute
    # ~200 speech tokens + 400 prompt context tokens = 600 input tokens per min per lang
    # ~250 translated output tokens per min per lang
    chars_per_min = 750
    input_tokens_per_min = 600
    output_tokens_per_min = 250

    total_chars_per_lang = int(duration_minutes * chars_per_min)
    total_tts_chars = total_chars_per_lang * num_languages

    total_input_tokens = int(duration_minutes * input_tokens_per_min * num_languages)
    total_output_tokens = int(duration_minutes * output_tokens_per_min * num_languages)

    # 2. Translation LLM cost
    input_cost = (total_input_tokens / 1000.0) * p.translation_input_cents_per_1k
    output_cost = (total_output_tokens / 1000.0) * p.translation_output_cents_per_1k
    translation_cost_cents = math.ceil(input_cost + output_cost)

    # 3. Voice Synthesis cost
    tts_rate = p.tts_cents_per_1k_chars.get(job.voice_tier, 1.5)
    tts_cost_cents = math.ceil((total_tts_chars / 1000.0) * tts_rate)

    # 4. Packaging / Muxing overhead
    packaging_cost_cents = p.packaging_cents_per_lang * num_languages

    # Per language breakdown
    per_lang_breakdown: dict[str, int] = {}
    for lang in job.target_languages:
        lang_trans_cost = (translation_cost_cents / num_languages) if num_languages else 0
        lang_tts_cost = (tts_cost_cents / num_languages) if num_languages else 0
        per_lang_breakdown[lang.value] = math.ceil(
            lang_trans_cost + lang_tts_cost + p.packaging_cents_per_lang
        )

    total_cost_cents = (
        whisper_cost_cents
        + translation_cost_cents
        + tts_cost_cents
        + packaging_cost_cents
    )

    return MultiModalCostBreakdown(
        whisper_minutes=round(duration_minutes, 2),
        whisper_cost_cents=whisper_cost_cents,
        translation_input_tokens=total_input_tokens,
        translation_output_tokens=total_output_tokens,
        translation_cost_cents=translation_cost_cents,
        tts_characters=total_tts_chars,
        tts_cost_cents=tts_cost_cents,
        packaging_cost_cents=packaging_cost_cents,
        total_cost_cents=total_cost_cents,
        per_language_breakdown=per_lang_breakdown,
    )


def calculate_counter_offer(
    est_cost_cents: int,
    policy: LocalizationPricingPolicy,
) -> int:
    """
    Computes a profitable counter-offer that hits the target margin floor
    and satisfies the minimum price constraint.
    """
    target_margin_ratio = policy.margin_floor_pct / 100.0
    if target_margin_ratio >= 1.0:
        target_margin_ratio = 0.99

    required_for_margin = math.ceil(est_cost_cents / (1.0 - target_margin_ratio))
    return max(policy.min_price_cents, required_for_margin)


def quote_localization(
    job: MediaLocalizationJob,
    policy: LocalizationPricingPolicy | None = None,
) -> LocalizationQuote:
    """
    Evaluates an inbound localization request against Solvent's margin gate.
    """
    p = policy or LocalizationPricingPolicy()
    breakdown = estimate_localization_cost(job, p)
    est_cost = breakdown.total_cost_cents
    budget = job.budget_cents
    price = budget

    margin = price - est_cost
    margin_pct = round((100.0 * margin / price), 2) if price > 0 else -100.0

    # Gate 1: Check minimum price requirement
    if budget < p.min_price_cents:
        counter = calculate_counter_offer(est_cost, p)
        return LocalizationQuote(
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
        return LocalizationQuote(
            price_cents=price,
            est_cost_cents=est_cost,
            margin_cents=margin,
            margin_pct=margin_pct,
            accepted=False,
            reason=(
                f"Margin {margin_pct:.1f}% is below required floor "
                f"{p.margin_floor_pct:.1f}%. Estimated multi-modal API cost is "
                f"${est_cost / 100:.2f}."
            ),
            cost_breakdown=breakdown,
            counter_offer_cents=counter,
        )

    # Approved
    return LocalizationQuote(
        price_cents=price,
        est_cost_cents=est_cost,
        margin_cents=margin,
        margin_pct=margin_pct,
        accepted=True,
        reason=f"Approved with {margin_pct:.1f}% gross margin.",
        cost_breakdown=breakdown,
        counter_offer_cents=None,
    )
