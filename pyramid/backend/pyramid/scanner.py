"""
Market Opportunity Radar & Scanner for Pyramid.
Continuously scans external platforms and evaluates instant viability across agent ventures.
"""

from __future__ import annotations

from typing import Any

from solvent.education.pricing import estimate_education_cost
from solvent.education.models import AcademicDomain, EducationJob, ExamDifficulty
from solvent.localization.pricing import estimate_localization_cost
from solvent.localization.models import Language, MediaLocalizationJob, VoiceTier
from solvent.marketing.pricing import estimate_marketing_cost
from solvent.marketing.models import CampaignType, MarketingJob
from solvent.pyramid.models import Opportunity, OpportunitySource, VentureType


class MarketScanner:
    """
    Cross-platform opportunity radar.
    Discovers, cost-models, and priority-ranks tasks across all 4 agent verticals.
    """

    def __init__(self):
        self.injected_opportunities: list[Opportunity] = []

    def scan_opportunities(self) -> list[Opportunity]:
        """
        Polls market sources and evaluates viability and margin potential.
        """
        raw_opportunities = [
            # 1. Bug Bounty Opportunity
            {
                "id": "OPP_BB_1",
                "venture_type": VentureType.BUG_BOUNTY,
                "source": OpportunitySource.GITHUB_BOUNTIES,
                "title": "Fix SQLite Concurrent Transaction Contention",
                "reward_cents": 6_000,  # $60.00
                "est_tokens": 12_000,
                "est_sandbox_minutes": 8,
            },
            # 2. Media Localization Opportunity
            {
                "id": "OPP_MEDIA_1",
                "venture_type": VentureType.MEDIA_LOCALIZATION,
                "source": OpportunitySource.YOUTUBE_CREATORS,
                "title": "Dub 8-minute AI Tutorial to Spanish and German",
                "budget_cents": 8_000,  # $80.00
                "duration_seconds": 480,
                "source_language": Language.EN,
                "target_languages": (Language.ES, Language.DE),
                "voice_tier": VoiceTier.STANDARD,
            },
            # 3. Academic Synthesis Opportunity
            {
                "id": "OPP_EDU_1",
                "venture_type": VentureType.ACADEMIC_STUDIO,
                "source": OpportunitySource.ACADEMIC_STUDENTS,
                "title": "USMLE Pharmacology 40k-token Chapter Synthesis",
                "budget_cents": 5_000,  # $50.00
                "domain": AcademicDomain.MEDICINE,
                "difficulty": ExamDifficulty.BOARD_EXAM,
                "source_tokens": 40_000,
                "target_exam": "USMLE Step 1",
                "requested_questions_count": 8,
                "requested_flashcards_count": 16,
            },
            # 4. Marketing Agency Opportunity
            {
                "id": "OPP_MKT_1",
                "venture_type": VentureType.MARKETING_AGENCY,
                "source": OpportunitySource.B2B_SAAS,
                "title": "Autonomous Billing Agent SEO Topic Cluster",
                "budget_cents": 9_000,  # $90.00
                "campaign_type": CampaignType.SEO_TOPIC_CLUSTER,
                "primary_keyword_or_domain": "autonomous billing agent",
                "requested_article_count": 4,
            },
            # 5. Underpriced Trap Opportunity (Should be flagged not viable)
            {
                "id": "OPP_TRAP_1",
                "venture_type": VentureType.MEDIA_LOCALIZATION,
                "source": OpportunitySource.YOUTUBE_CREATORS,
                "title": "Dub 60-minute documentary for $5",
                "budget_cents": 500,  # $5.00
                "duration_seconds": 3600,
                "source_language": Language.EN,
                "target_languages": (Language.ES, Language.DE, Language.JA),
                "voice_tier": VoiceTier.CLONED,
            },
        ]

        evaluated: list[Opportunity] = []
        for raw in raw_opportunities:
            v_type = raw["venture_type"]
            budget = raw.get("reward_cents", raw.get("budget_cents", 0))

            est_cost = 0
            if v_type == VentureType.BUG_BOUNTY:
                # Estimate tokens + sandbox compute
                est_cost = int((raw["est_tokens"] / 1000.0) * 0.40) + raw["est_sandbox_minutes"] * 5
            elif v_type == VentureType.MEDIA_LOCALIZATION:
                job = MediaLocalizationJob(
                    id=raw["id"],
                    title=raw["title"],
                    source_media_url="mock://video.mp4",
                    duration_seconds=raw["duration_seconds"],
                    source_language=raw["source_language"],
                    target_languages=raw["target_languages"],
                    voice_tier=raw["voice_tier"],
                    budget_cents=budget,
                    customer_email="creator@example.com",
                )
                breakdown = estimate_localization_cost(job)
                est_cost = breakdown.total_cost_cents
            elif v_type == VentureType.ACADEMIC_STUDIO:
                job = EducationJob(
                    id=raw["id"],
                    title=raw["title"],
                    domain=raw["domain"],
                    difficulty=raw["difficulty"],
                    source_tokens=raw["source_tokens"],
                    target_exam=raw["target_exam"],
                    budget_cents=budget,
                    customer_email="student@example.com",
                    requested_questions_count=raw["requested_questions_count"],
                    requested_flashcards_count=raw["requested_flashcards_count"],
                )
                breakdown = estimate_education_cost(job)
                est_cost = breakdown.total_cost_cents
            elif v_type == VentureType.MARKETING_AGENCY:
                job = MarketingJob(
                    id=raw["id"],
                    title=raw["title"],
                    campaign_type=raw["campaign_type"],
                    primary_keyword_or_domain=raw["primary_keyword_or_domain"],
                    requested_article_count=raw["requested_article_count"],
                    budget_cents=budget,
                    customer_email="client@example.com",
                )
                breakdown = estimate_marketing_cost(job)
                est_cost = breakdown.total_cost_cents

            margin = budget - est_cost
            margin_pct = round((margin / budget) * 100.0, 1) if budget > 0 else -100.0
            viable = margin_pct >= 40.0 and budget >= 1_500  # 40% margin floor & minimum order size

            # Priority score ranks by absolute expected profit weighted by margin efficiency
            priority = (margin / 100.0) * (margin_pct / 100.0) if viable else 0.0

            evaluated.append(
                Opportunity(
                    id=raw["id"],
                    venture_type=v_type,
                    source=raw["source"],
                    title=raw["title"],
                    budget_or_reward_cents=budget,
                    estimated_cost_cents=est_cost,
                    estimated_margin_pct=margin_pct,
                    viable=viable,
                    priority_score=round(priority, 2),
                    raw_payload=raw,
                )
            )

        if self.injected_opportunities:
            evaluated.extend(self.injected_opportunities)
            self.injected_opportunities = []

        # Sort opportunities by highest priority first
        evaluated.sort(key=lambda x: x.priority_score, reverse=True)
        return evaluated
