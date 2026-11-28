"""
Data models for the Autonomous Marketing Agency & Content Cluster Studio.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class CampaignType(str, Enum):
    """Types of marketing campaigns."""
    SEO_TOPIC_CLUSTER = "seo_topic_cluster"          # 1 Pillar + N Spokes + Link Matrix
    COMPETITOR_TEARDOWN = "competitor_teardown"      # Deep positioning & keyword vulnerability audit
    OMNICHANNEL_LAUNCH = "omnichannel_launch"        # Articles + Social Threads + Email Nurture Sequence


class SearchIntent(str, Enum):
    """Target search engine query intent."""
    INFORMATIONAL = "informational"
    COMMERCIAL = "commercial"
    TRANSACTIONAL = "transactional"
    NAVIGATIONAL = "navigational"


class ContentTier(str, Enum):
    """Tier of content within a topic cluster."""
    PILLAR = "pillar"                               # 2,500+ words broad foundational guide
    SPOKE = "spoke"                                 # 1,200-1,800 words specific long-tail article
    SOCIAL_POST = "social_post"                     # LinkedIn post or X thread
    EMAIL_SEQUENCE = "email_sequence"               # Nurture / sales email


@dataclass(frozen=True)
class KeywordTarget:
    """Keyword target with search intent and metrics."""
    keyword: str
    search_volume: int
    difficulty: int          # 0 to 100
    intent: SearchIntent = SearchIntent.INFORMATIONAL


@dataclass(frozen=True)
class MarketingArticle:
    """A publication-ready SEO article with embedded Schema.org JSON-LD."""
    slug: str
    title: str
    target_keyword: str
    secondary_keywords: tuple[str, ...]
    meta_description: str
    reading_time_min: int
    word_count: int
    markdown_body: str
    schema_json_ld: dict[str, Any]
    content_tier: ContentTier = ContentTier.SPOKE


@dataclass(frozen=True)
class CompetitorTeardown:
    """Comprehensive teardown of a competitor's organic strategy and vulnerabilities."""
    competitor_name: str
    domain: str
    value_prop_gap: str
    pricing_model_critique: str
    organic_keyword_vulnerabilities: tuple[str, ...]
    recommended_counter_strategy: str


@dataclass(frozen=True)
class DistributionAsset:
    """Omni-channel social or email distribution asset."""
    channel: str              # e.g. "linkedin", "twitter_thread", "email_drip"
    title: str
    content: str
    target_audience: str


@dataclass(frozen=True)
class MarketingJob:
    """Inbound customer request for a marketing campaign."""
    id: str
    title: str
    campaign_type: CampaignType
    primary_keyword_or_domain: str
    requested_article_count: int
    budget_cents: int
    customer_email: str
    target_audience: str = "B2B SaaS Founders & Product Teams"
    generate_social: bool = True
    generate_email_sequence: bool = True
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class MarketingCostBreakdown:
    """Granular cost accounting for multi-modal marketing execution."""
    serp_analysis_calls: int
    serp_cost_cents: int
    competitor_scrape_calls: int
    scrape_cost_cents: int
    llm_input_tokens: int
    llm_input_cost_cents: int
    llm_output_tokens: int
    llm_output_cost_cents: int
    packaging_overhead_cents: int
    total_cost_cents: int


@dataclass(frozen=True)
class MarketingQuote:
    """Margin gate decision for a marketing job."""
    price_cents: int
    est_cost_cents: int
    margin_cents: int
    margin_pct: float
    accepted: bool
    reason: str
    cost_breakdown: MarketingCostBreakdown
    counter_offer_cents: int | None = None


@dataclass(frozen=True)
class MarketingArtifact:
    """A delivered file in the marketing package."""
    filename: str
    media_type: str
    content_str: str | None = None
    file_path: str | None = None
    size_bytes: int = 0


@dataclass(frozen=True)
class MarketingPackage:
    """Final delivery package containing all marketing assets."""
    job_id: str
    title: str
    campaign_type: CampaignType
    artifacts: tuple[MarketingArtifact, ...]
    manifest: dict[str, Any]
    article_count: int
    total_word_count: int
    total_processing_time_ms: int
