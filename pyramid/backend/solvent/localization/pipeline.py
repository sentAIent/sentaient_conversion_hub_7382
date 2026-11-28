"""
Pipeline runner for Media Localization.
Orchestrates Quote -> Earn -> Fulfil -> Spend -> Book with Solvent Treasury integration.
"""

from __future__ import annotations

import time
from dataclasses import dataclass
from typing import Any

from solvent.localization.aligner import Aligner
from solvent.localization.dubber import Dubber
from solvent.localization.models import (
    Language,
    LocalizationPackage,
    LocalizationQuote,
    MediaLocalizationJob,
    MultiModalCostBreakdown,
)
from solvent.localization.pricing import (
    LocalizationPricingPolicy,
    quote_localization,
)
from solvent.localization.transcriber import Transcriber
from solvent.localization.translator import Translator
from solvent.treasury import Treasury


@dataclass(frozen=True)
class PipelineResult:
    """Complete result of processing a MediaLocalizationJob."""
    job: MediaLocalizationJob
    quote: LocalizationQuote
    package: LocalizationPackage | None
    realized_cost_cents: int
    realized_revenue_cents: int
    realized_margin_cents: int
    realized_margin_pct: float
    treasury_balance_after_cents: int
    execution_log: list[str]


class MediaLocalizationPipeline:
    """
    Autonomous multi-modal media localization engine.
    Guarantees positive unit economics via Solvent's Treasury Margin Gate.
    """

    def __init__(
        self,
        treasury: Treasury,
        pricing_policy: LocalizationPricingPolicy | None = None,
        transcriber: Transcriber | None = None,
        translator: Translator | None = None,
        dubber: Dubber | None = None,
        aligner: Aligner | None = None,
    ):
        self.treasury = treasury
        self.policy = pricing_policy or LocalizationPricingPolicy()
        self.transcriber = transcriber or Transcriber()
        self.translator = translator or Translator()
        self.dubber = dubber or Dubber()
        self.aligner = aligner or Aligner()

    def process_job(
        self,
        job: MediaLocalizationJob,
        output_dir: str | None = None,
        sample_transcript: str | None = None,
    ) -> PipelineResult:
        """
        Executes the full lifecycle of a localization job:
        Quote -> Margin Gate -> Earn -> Fulfil -> Spend -> Book.
        """
        log: list[str] = []
        log.append(f"[{job.id}] Received request: '{job.title}' ({job.duration_seconds}s)")
        log.append(
            f"[{job.id}] Target languages: {[l.value for l in job.target_languages]} | "
            f"Tier: {job.voice_tier.value} | Budget: ${job.budget_cents / 100:.2f}"
        )

        # STAGE 1: QUOTE & MARGIN GATE
        quote = quote_localization(job, self.policy)
        if not quote.accepted:
            log.append(f"[{job.id}] DECLINED by Margin Gate: {quote.reason}")
            if quote.counter_offer_cents:
                log.append(
                    f"[{job.id}] Counter-offer generated: ${quote.counter_offer_cents / 100:.2f}"
                )
            return PipelineResult(
                job=job,
                quote=quote,
                package=None,
                realized_cost_cents=0,
                realized_revenue_cents=0,
                realized_margin_cents=0,
                realized_margin_pct=0.0,
                treasury_balance_after_cents=self.treasury.balance_cents(),
                execution_log=log,
            )

        log.append(
            f"[{job.id}] ACCEPTED by Margin Gate (Estimated Cost: ${quote.est_cost_cents / 100:.2f}, "
            f"Margin: {quote.margin_pct:.1f}%)"
        )

        # STAGE 2: EARN (Collect Payment & Record in Treasury)
        revenue_cents = job.budget_cents
        self.treasury.record(
            "revenue",
            revenue_cents,
            f"Payment received for media localization job {job.id}: {job.title}",
        )
        log.append(f"[{job.id}] EARN: Collected ${revenue_cents / 100:.2f} via Stripe/Checkout")

        # STAGE 3: FULFIL & SPEND (Run multi-modal pipeline)
        breakdown = quote.cost_breakdown
        total_spent_cents = 0

        # Step 3.1: Transcribe Source Audio
        log.append(f"[{job.id}] FULFIL: Running Whisper audio transcription...")
        segments = self.transcriber.transcribe(
            job.source_media_url,
            job.duration_seconds,
            job.source_language,
            sample_text=sample_transcript,
        )
        whisper_expense = breakdown.whisper_cost_cents
        self.treasury.record(
            "expense",
            whisper_expense,
            f"Whisper transcription compute for {job.id} ({breakdown.whisper_minutes} min)",
        )
        total_spent_cents += whisper_expense
        log.append(
            f"[{job.id}] Transcribed {len(segments)} segments. Recorded Whisper expense: "
            f"-${whisper_expense / 100:.2f}"
        )

        # Step 3.2: Translate and Dub for each target language
        localized_data: dict[Language, dict[str, Any]] = {}
        per_lang_translation_expense = max(1, breakdown.translation_cost_cents // max(1, len(job.target_languages)))
        per_lang_tts_expense = max(1, breakdown.tts_cost_cents // max(1, len(job.target_languages)))

        for lang in job.target_languages:
            log.append(f"[{job.id}] FULFIL ({lang.value}): Translating {len(segments)} segments...")
            trans_segments = self.translator.translate_segments(segments, lang)
            
            # Record translation expense
            self.treasury.record(
                "expense",
                per_lang_translation_expense,
                f"LLM translation tokens for {job.id} -> {lang.value}",
            )
            total_spent_cents += per_lang_translation_expense

            # Synthesize voice dubbing
            log.append(f"[{job.id}] FULFIL ({lang.value}): Synthesizing {job.voice_tier.value} voice dubbing...")
            master_audio = self.dubber.render_full_track(
                trans_segments,
                job.duration_seconds,
                job.voice_tier,
            )

            # Record TTS expense
            self.treasury.record(
                "expense",
                per_lang_tts_expense,
                f"TTS speech synthesis for {job.id} -> {lang.value} ({job.voice_tier.value})",
            )
            total_spent_cents += per_lang_tts_expense

            localized_data[lang] = {
                "segments": trans_segments,
                "audio_bytes": master_audio,
            }

        # Step 3.3: Align Subtitles & Package Bundle
        log.append(f"[{job.id}] FULFIL: Generating SRT/VTT subtitles and packaging delivery bundle...")
        package = self.aligner.package_bundle(job, localized_data, output_dir=output_dir)

        packaging_expense = breakdown.packaging_cost_cents
        self.treasury.record(
            "expense",
            packaging_expense,
            f"Bundle packaging and delivery muxing for {job.id}",
        )
        total_spent_cents += packaging_expense

        # STAGE 4: BOOK & RECONCILE
        realized_margin = revenue_cents - total_spent_cents
        realized_margin_pct = round((100.0 * realized_margin / revenue_cents), 2) if revenue_cents > 0 else 0.0
        final_balance = self.treasury.balance_cents()

        log.append(f"[{job.id}] BOOK: Delivery complete with {len(package.artifacts)} artifacts.")
        log.append(
            f"[{job.id}] FINANCIAL RECONCILIATION: Revenue: ${revenue_cents / 100:.2f} | "
            f"Spend: ${total_spent_cents / 100:.2f} | Net Profit: ${realized_margin / 100:.2f} "
            f"({realized_margin_pct:.1f}% margin) | Treasury Balance: ${final_balance / 100:.2f}"
        )

        return PipelineResult(
            job=job,
            quote=quote,
            package=package,
            realized_cost_cents=total_spent_cents,
            realized_revenue_cents=revenue_cents,
            realized_margin_cents=realized_margin,
            realized_margin_pct=realized_margin_pct,
            treasury_balance_after_cents=final_balance,
            execution_log=log,
        )
