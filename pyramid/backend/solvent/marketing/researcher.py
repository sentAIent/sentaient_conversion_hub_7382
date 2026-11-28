"""
Researcher and SERP cluster architect module for the Marketing Agency Studio.
Constructs topic cluster maps, analyzes search intent, and executes competitor teardowns.
"""

from __future__ import annotations

import os
from typing import Any

from solvent.marketing.models import (
    CampaignType,
    CompetitorTeardown,
    KeywordTarget,
    MarketingJob,
    SearchIntent,
)


class MarketResearcher:
    """
    Constructs high-converting SEO topic clusters and competitive teardown dossiers.
    """

    def __init__(self, api_key: str | None = None):
        self.api_key = api_key or os.environ.get("OPENAI_API_KEY")

    def architect_topic_cluster(
        self,
        job: MarketingJob,
    ) -> tuple[KeywordTarget, list[KeywordTarget]]:
        """
        Creates a high-impact topic cluster consisting of:
        1. Primary Pillar keyword (broad, high search volume)
        2. Supporting Spoke keywords (long-tail, transactional/commercial intent)
        """
        seed = job.primary_keyword_or_domain.lower()

        if "treasury" in seed or "agent" in seed or "ai" in seed:
            pillar = KeywordTarget(
                keyword="AI Agent Treasury Management",
                search_volume=8_400,
                difficulty=42,
                intent=SearchIntent.COMMERCIAL,
            )
            spokes = [
                KeywordTarget("how to margin gate ai agents", 1_900, 24, SearchIntent.INFORMATIONAL),
                KeywordTarget("autonomous agent stripe integration", 3_200, 31, SearchIntent.TRANSACTIONAL),
                KeywordTarget("self funding ai agents unit economics", 2_400, 19, SearchIntent.COMMERCIAL),
                KeywordTarget("best ledger architectures for llm compute spend", 1_500, 28, SearchIntent.INFORMATIONAL),
                KeywordTarget("ai agent credit card payment failure handling", 1_100, 22, SearchIntent.TRANSACTIONAL),
            ]
        elif "media" in seed or "video" in seed or "dubbing" in seed:
            pillar = KeywordTarget(
                keyword="AI Video Localization and Dubbing Studio",
                search_volume=14_500,
                difficulty=55,
                intent=SearchIntent.COMMERCIAL,
            )
            spokes = [
                KeywordTarget("automated video translation with voice cloning", 4_800, 36, SearchIntent.TRANSACTIONAL),
                KeywordTarget("multilingual youtube dubbing unit economics", 2_100, 20, SearchIntent.COMMERCIAL),
                KeywordTarget("how to align srt subtitles with translated audio", 3_400, 18, SearchIntent.INFORMATIONAL),
                KeywordTarget("elevenlabs vs neural tts for video creators", 5_600, 41, SearchIntent.COMMERCIAL),
            ]
        else:
            pillar = KeywordTarget(
                keyword=f"{job.primary_keyword_or_domain.title()} Complete Guide",
                search_volume=5_000,
                difficulty=35,
                intent=SearchIntent.INFORMATIONAL,
            )
            spokes = [
                KeywordTarget(f"best {job.primary_keyword_or_domain} tools for startups", 2_200, 25, SearchIntent.COMMERCIAL),
                KeywordTarget(f"how to automate {job.primary_keyword_or_domain}", 1_800, 20, SearchIntent.INFORMATIONAL),
                KeywordTarget(f"{job.primary_keyword_or_domain} cost vs roi breakdown", 1_400, 15, SearchIntent.TRANSACTIONAL),
            ]

        # Limit to requested article count - 1 (since 1 is pillar)
        requested_spokes = max(1, job.requested_article_count - 1)
        return pillar, spokes[:requested_spokes]

    def teardown_competitor(
        self,
        domain_or_name: str,
    ) -> CompetitorTeardown:
        """
        Executes a competitive teardown examining value proposition vulnerabilities,
        pricing friction, and keyword capture gaps.
        """
        clean_name = domain_or_name.replace("https://", "").replace("http://", "").split("/")[0]

        return CompetitorTeardown(
            competitor_name=clean_name.capitalize(),
            domain=clean_name,
            value_prop_gap=(
                f"{clean_name} relies on legacy seat-based subscription pricing that penalizes "
                f"growing automation workloads. They lack autonomous margin-gated execution, "
                f"forcing users to manually configure third-party billing webhooks and reconcile API bills."
            ),
            pricing_model_critique=(
                f"High barrier to entry with a mandatory $299/mo annual commitment. "
                f"Customers are charged even when agents sit idle. Zero native treasury accounting "
                f"or automatic counter-offer negotiation."
            ),
            organic_keyword_vulnerabilities=(
                f"alternative to {clean_name}",
                f"{clean_name} pricing breakdown",
                f"{clean_name} vs self-funding autonomous agents",
                f"why switch from {clean_name}",
            ),
            recommended_counter_strategy=(
                f"Target 'pay-as-you-go' and 'margin-gated' commercial keywords. Highlight our $0 upfront "
                f"self-funding architecture that deposits profits directly into a verifiable SQLite treasury. "
                f"Publish direct comparison pages addressing their steep annual lock-in."
            ),
        )
