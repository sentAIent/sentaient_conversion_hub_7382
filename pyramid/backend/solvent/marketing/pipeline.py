"""
Pipeline runner for the Autonomous Marketing Agency Studio.
Orchestrates Quote -> Margin Gate -> Earn -> Fulfil -> Spend -> Book with Solvent Treasury integration.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from solvent.marketing.models import (
    CampaignType,
    ContentTier,
    MarketingCostBreakdown,
    MarketingJob,
    MarketingPackage,
    MarketingQuote,
)
from solvent.marketing.packager import MarketingPackager
from solvent.marketing.pricing import (
    MarketingPricingPolicy,
    quote_marketing,
)
from solvent.marketing.researcher import MarketResearcher
from solvent.marketing.writer import ContentWriter
from solvent.treasury import Treasury


@dataclass(frozen=True)
class MarketingPipelineResult:
    """Complete result of processing a MarketingJob."""
    job: MarketingJob
    quote: MarketingQuote
    package: MarketingPackage | None
    realized_cost_cents: int
    realized_revenue_cents: int
    realized_margin_cents: int
    realized_margin_pct: float
    treasury_balance_after_cents: int
    execution_log: list[str]


class MarketingPipeline:
    """
    Autonomous marketing agency pipeline.
    Guarantees positive unit economics via Solvent's Treasury Margin Gate.
    """

    def __init__(
        self,
        treasury: Treasury,
        pricing_policy: MarketingPricingPolicy | None = None,
        researcher: MarketResearcher | None = None,
        writer: ContentWriter | None = None,
        packager: MarketingPackager | None = None,
    ):
        self.treasury = treasury
        self.policy = pricing_policy or MarketingPricingPolicy()
        self.researcher = researcher or MarketResearcher()
        self.writer = writer or ContentWriter()
        self.packager = packager or MarketingPackager()

    def process_job(
        self,
        job: MarketingJob,
        output_dir: str | None = None,
    ) -> MarketingPipelineResult:
        """
        Executes the full lifecycle of a marketing campaign job.
        """
        log: list[str] = []
        log.append(f"[{job.id}] Received marketing request: '{job.title}' ({job.campaign_type.value})")
        log.append(
            f"[{job.id}] Seed Target: '{job.primary_keyword_or_domain}' | Requested Articles: {job.requested_article_count} | "
            f"Budget: ${job.budget_cents / 100:.2f}"
        )

        # STAGE 1: QUOTE & MARGIN GATE
        quote = quote_marketing(job, self.policy)
        if not quote.accepted:
            log.append(f"[{job.id}] DECLINED by Margin Gate: {quote.reason}")
            if quote.counter_offer_cents:
                log.append(
                    f"[{job.id}] Counter-offer generated: ${quote.counter_offer_cents / 100:.2f}"
                )
            return MarketingPipelineResult(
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
            f"Payment received for marketing campaign {job.id}: {job.title}",
        )
        log.append(f"[{job.id}] EARN: Collected ${revenue_cents / 100:.2f} via Stripe/Checkout")

        # STAGE 3: FULFIL & SPEND (Run research, writing, and packaging)
        breakdown = quote.cost_breakdown
        total_spent_cents = 0

        # Step 3.1: SERP Keyword Analysis
        serp_expense = breakdown.serp_cost_cents
        self.treasury.record(
            "expense",
            serp_expense,
            f"SERP API query calls for {job.id} ({breakdown.serp_analysis_calls} queries)",
        )
        total_spent_cents += serp_expense
        log.append(
            f"[{job.id}] Executed {breakdown.serp_analysis_calls} SERP lookups. Recorded expense: "
            f"-${serp_expense / 100:.2f}"
        )

        # Step 3.2: Competitor Page Scraping
        scrape_expense = breakdown.scrape_cost_cents
        self.treasury.record(
            "expense",
            scrape_expense,
            f"Headless competitor scraping for {job.id} ({breakdown.competitor_scrape_calls} pages)",
        )
        total_spent_cents += scrape_expense
        log.append(
            f"[{job.id}] Scraped & parsed {breakdown.competitor_scrape_calls} pages. Recorded expense: "
            f"-${scrape_expense / 100:.2f}"
        )

        # Step 3.3: Architect Topic Cluster and Teardown
        log.append(f"[{job.id}] FULFIL: Architecting topic cluster and competitor teardown...")
        pillar_kw, spoke_kws = self.researcher.architect_topic_cluster(job)

        teardown = None
        if job.campaign_type in (CampaignType.COMPETITOR_TEARDOWN, CampaignType.OMNICHANNEL_LAUNCH):
            teardown = self.researcher.teardown_competitor(job.primary_keyword_or_domain)
            log.append(f"[{job.id}] Completed competitive teardown on: {teardown.domain}")

        # Step 3.4: Generate Pillar and Spoke Articles
        log.append(f"[{job.id}] FULFIL: Generating Pillar article: '{pillar_kw.keyword}'...")
        pillar_article = self.writer.generate_article(
            keyword=pillar_kw,
            job=job,
            tier=ContentTier.PILLAR,
        )
        articles = [pillar_article]

        for spoke_kw in spoke_kws:
            log.append(f"[{job.id}] FULFIL: Generating Spoke article: '{spoke_kw.keyword}'...")
            spoke_art = self.writer.generate_article(
                keyword=spoke_kw,
                job=job,
                tier=ContentTier.SPOKE,
                pillar_slug=pillar_article.slug,
            )
            articles.append(spoke_art)

        # Record LLM Copywriting Expense
        llm_expense = breakdown.llm_input_cost_cents + breakdown.llm_output_cost_cents
        self.treasury.record(
            "expense",
            llm_expense,
            f"LLM content cluster copywriting for {job.id} ({breakdown.llm_output_tokens} output tokens)",
        )
        total_spent_cents += llm_expense
        log.append(
            f"[{job.id}] Wrote {len(articles)} long-form articles with Schema JSON-LD. "
            f"Recorded LLM expense: -${llm_expense / 100:.2f}"
        )

        # Step 3.5: Omni-Channel Social & Email Sequence
        distribution_assets = []
        if job.generate_social or job.generate_email_sequence:
            log.append(f"[{job.id}] FULFIL: Generating omni-channel social posts & nurture email drip...")
            distribution_assets = self.writer.generate_distribution_assets(job, pillar_article)

        # Step 3.6: Packaging & Linking Matrix Compilation
        log.append(f"[{job.id}] FULFIL: Compiling internal linking matrix and packaging bundle...")
        package = self.packager.package_bundle(
            job=job,
            articles=articles,
            distribution_assets=distribution_assets,
            teardown=teardown,
            output_dir=output_dir,
        )
        packaging_expense = breakdown.packaging_overhead_cents
        self.treasury.record(
            "expense",
            packaging_expense,
            f"Packaging and linking matrix compilation overhead for {job.id}",
        )
        total_spent_cents += packaging_expense

        # STAGE 4: BOOK & RECONCILE
        realized_margin = revenue_cents - total_spent_cents
        realized_margin_pct = round((100.0 * realized_margin / revenue_cents), 2) if revenue_cents > 0 else 0.0
        final_balance = self.treasury.balance_cents()

        log.append(f"[{job.id}] BOOK: Delivery complete with {len(package.artifacts)} artifacts ({package.total_word_count:,} words).")
        log.append(
            f"[{job.id}] FINANCIAL RECONCILIATION: Revenue: ${revenue_cents / 100:.2f} | "
            f"Spend: ${total_spent_cents / 100:.2f} | Net Profit: ${realized_margin / 100:.2f} "
            f"({realized_margin_pct:.1f}% margin) | Treasury Balance: ${final_balance / 100:.2f}"
        )

        return MarketingPipelineResult(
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
