"""
Autonomous Marketing Agency & Content Cluster Studio for Solvent.
"""

from solvent.marketing.models import (
    CampaignType,
    CompetitorTeardown,
    ContentTier,
    DistributionAsset,
    KeywordTarget,
    MarketingArticle,
    MarketingArtifact,
    MarketingCostBreakdown,
    MarketingJob,
    MarketingPackage,
    MarketingQuote,
    SearchIntent,
)
from solvent.marketing.packager import MarketingPackager
from solvent.marketing.pipeline import (
    MarketingPipeline,
    MarketingPipelineResult,
)
from solvent.marketing.pricing import (
    MarketingPricingPolicy,
    estimate_marketing_cost,
    quote_marketing,
)
from solvent.marketing.researcher import MarketResearcher
from solvent.marketing.writer import ContentWriter

__all__ = [
    "CampaignType",
    "SearchIntent",
    "ContentTier",
    "KeywordTarget",
    "MarketingArticle",
    "CompetitorTeardown",
    "DistributionAsset",
    "MarketingJob",
    "MarketingCostBreakdown",
    "MarketingQuote",
    "MarketingArtifact",
    "MarketingPackage",
    "MarketingPricingPolicy",
    "estimate_marketing_cost",
    "quote_marketing",
    "MarketResearcher",
    "ContentWriter",
    "MarketingPackager",
    "MarketingPipeline",
    "MarketingPipelineResult",
]
