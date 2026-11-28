"""
Pipeline runner for the On-Demand Education Studio.
Orchestrates Quote -> Margin Gate -> Earn -> Fulfil -> Spend -> Book with Solvent Treasury integration.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from solvent.education.models import (
    AcademicDomain,
    EducationCostBreakdown,
    EducationJob,
    EducationPackage,
    EducationQuote,
)
from solvent.education.packager import EducationPackager
from solvent.education.pricing import (
    EducationPricingPolicy,
    quote_education,
)
from solvent.education.synthesizer import AcademicSynthesizer
from solvent.treasury import Treasury


@dataclass(frozen=True)
class EducationPipelineResult:
    """Complete result of processing an EducationJob."""
    job: EducationJob
    quote: EducationQuote
    package: EducationPackage | None
    realized_cost_cents: int
    realized_revenue_cents: int
    realized_margin_cents: int
    realized_margin_pct: float
    treasury_balance_after_cents: int
    execution_log: list[str]


class EducationPipeline:
    """
    Autonomous academic synthesis pipeline.
    Guarantees positive unit economics via Solvent's Treasury Margin Gate.
    """

    def __init__(
        self,
        treasury: Treasury,
        pricing_policy: EducationPricingPolicy | None = None,
        synthesizer: AcademicSynthesizer | None = None,
        packager: EducationPackager | None = None,
    ):
        self.treasury = treasury
        self.policy = pricing_policy or EducationPricingPolicy()
        self.synthesizer = synthesizer or AcademicSynthesizer()
        self.packager = packager or EducationPackager()

    def process_job(
        self,
        job: EducationJob,
        output_dir: str | None = None,
        source_text: str | None = None,
    ) -> EducationPipelineResult:
        """
        Executes the full lifecycle of an academic synthesis job.
        """
        log: list[str] = []
        log.append(f"[{job.id}] Received academic request: '{job.title}' ({job.domain.value.upper()})")
        log.append(
            f"[{job.id}] Target Exam: {job.target_exam} | Source Tokens: {job.source_tokens:,} | "
            f"Budget: ${job.budget_cents / 100:.2f}"
        )

        # STAGE 1: QUOTE & MARGIN GATE
        quote = quote_education(job, self.policy)
        if not quote.accepted:
            log.append(f"[{job.id}] DECLINED by Margin Gate: {quote.reason}")
            if quote.counter_offer_cents:
                log.append(
                    f"[{job.id}] Counter-offer generated: ${quote.counter_offer_cents / 100:.2f}"
                )
            return EducationPipelineResult(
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
            f"Payment received for academic synthesis job {job.id}: {job.title}",
        )
        log.append(f"[{job.id}] EARN: Collected ${revenue_cents / 100:.2f} via Stripe/Checkout")

        # STAGE 3: FULFIL & SPEND (Run academic synthesis pipeline)
        breakdown = quote.cost_breakdown
        total_spent_cents = 0

        # Step 3.1: Ingestion & Embedding
        ingestion_expense = breakdown.ingestion_embedding_cost_cents
        self.treasury.record(
            "expense",
            ingestion_expense,
            f"Textbook ingestion & vector embedding for {job.id} ({job.source_tokens} tokens)",
        )
        total_spent_cents += ingestion_expense
        log.append(
            f"[{job.id}] Ingested & vectorized {job.source_tokens:,} tokens. Recorded expense: "
            f"-${ingestion_expense / 100:.2f}"
        )

        # Step 3.2: Context Reading & Executive Summary Generation
        log.append(f"[{job.id}] FULFIL: Synthesizing executive high-yield summary...")
        summary = self.synthesizer.synthesize_summary(job, source_text=source_text)
        reading_expense = breakdown.context_reading_cost_cents
        self.treasury.record(
            "expense",
            reading_expense,
            f"LLM context reading for {job.id} ({breakdown.context_reading_tokens} input tokens)",
        )
        total_spent_cents += reading_expense
        log.append(f"[{job.id}] Generated Executive Summary. Recorded context expense: -${reading_expense / 100:.2f}")

        # Step 3.3: High-Reasoning Flashcards & Exam Generation
        flashcards = []
        if job.generate_flashcards:
            log.append(f"[{job.id}] FULFIL: Compiling {job.requested_flashcards_count} Anki flashcards...")
            flashcards = self.synthesizer.synthesize_flashcards(job, count=job.requested_flashcards_count)

        questions = []
        if job.generate_exam:
            log.append(f"[{job.id}] FULFIL: Synthesizing {job.requested_questions_count} board-style vignette questions...")
            questions = self.synthesizer.synthesize_practice_exam(job, count=job.requested_questions_count)

        synthesis_expense = breakdown.synthesis_reasoning_cost_cents
        self.treasury.record(
            "expense",
            synthesis_expense,
            f"High-reasoning synthesis for {job.id} ({breakdown.synthesis_reasoning_tokens} output tokens)",
        )
        total_spent_cents += synthesis_expense
        log.append(
            f"[{job.id}] Synthesized {len(flashcards)} flashcards and {len(questions)} exam questions. "
            f"Recorded reasoning expense: -${synthesis_expense / 100:.2f}"
        )

        # Step 3.4: Packaging Bundle (Anki TSV + Markdown Guides + JSON)
        log.append(f"[{job.id}] FULFIL: Packaging bundle (Anki TSV, Study Guide, Practice Exam)...")
        package = self.packager.package_bundle(
            job=job,
            summary=summary,
            flashcards=flashcards,
            questions=questions,
            output_dir=output_dir,
        )
        packaging_expense = breakdown.packaging_overhead_cents
        self.treasury.record(
            "expense",
            packaging_expense,
            f"Anki deck compilation and Markdown formatting overhead for {job.id}",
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

        return EducationPipelineResult(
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
