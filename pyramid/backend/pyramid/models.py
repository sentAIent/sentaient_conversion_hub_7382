"""
Data models for the Pyramid Apex Executive Engine.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class VentureType(str, Enum):
    """Autonomous execution verticals in the fleet (extensible & dynamic)."""
    BUG_BOUNTY = "bug_bounty"                      # #5 Autonomous Coder / PR Submitter
    MEDIA_LOCALIZATION = "media_localization"      # #3 Video/Audio Dubbing Studio
    ACADEMIC_STUDIO = "academic_studio"            # #2 Exam Prep & Synthesis Engine
    MARKETING_AGENCY = "marketing_agency"          # #1 Topic Cluster & Content Agency
    LEGAL_COMPLIANCE = "legal_compliance"          # #6 Legal & Compliance Sentinel
    FINANCE_QUANT = "finance_quant"                # #7 Finance Quant & Tax Engine
    SALES_OUTREACH = "sales_outreach"              # #8 B2B Sales & Outbound SDR
    CUSTOMER_RETENTION = "customer_retention"      # #9 Customer Retention & AI Concierge
    ECOMMERCE_OPS = "ecommerce_ops"                # #10 E-Commerce Operations Brain
    CLINICAL_RESEARCH = "clinical_research"        # #11 Clinical & Biomedical Synthesizer
    CUSTOM = "custom"                              # User/Enterprise Defined Vertical

    @classmethod
    def _missing_(cls, value: object):
        if isinstance(value, str):
            pseudo = str.__new__(cls, value)
            pseudo._name_ = value.upper()
            pseudo._value_ = value
            return pseudo
        return None


class OpportunitySource(str, Enum):
    """Market sources where Pyramid scans for paid work."""
    GITHUB_BOUNTIES = "github_bounties"
    REPLIT_BOUNTIES = "replit_bounties"
    YOUTUBE_CREATORS = "youtube_creators"
    ACADEMIC_STUDENTS = "academic_students"
    B2B_SAAS = "b2b_saas"
    SENTAIENT_PORTFOLIO = "sentaient_portfolio"


@dataclass(frozen=True)
class Opportunity:
    """An external or inbound market opportunity evaluated by Pyramid."""
    id: str
    venture_type: VentureType
    source: OpportunitySource
    title: str
    budget_or_reward_cents: int
    estimated_cost_cents: int
    estimated_margin_pct: float
    viable: bool
    priority_score: float
    raw_payload: dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class CapitalAllocation:
    """Strategic capital allocated to a specific venture engine."""
    venture_type: VentureType
    allocated_cents: int
    reserve_cents: int
    expected_roi_multiplier: float
    allocation_ratio: float


@dataclass(frozen=True)
class NegotiationOption:
    """A pricing tier presented to a client whose initial budget was declined."""
    tier_name: str
    price_cents: int
    features: tuple[str, ...]
    margin_pct: float


@dataclass(frozen=True)
class NegotiationProposal:
    """Transparent negotiation reply explaining compute costs and offering upgrades."""
    opportunity_id: str
    original_budget_cents: int
    counter_offer_cents: int
    transparent_cost_breakdown: str
    tier_options: tuple[NegotiationOption, ...]


@dataclass(frozen=True)
class PyramidTelemetry:
    """Real-time financial and operational state streamed to the 3D HUD."""
    timestamp: float
    total_treasury_balance_cents: int
    gross_revenue_cents: int
    total_spend_cents: int
    net_profit_cents: int
    aggregate_margin_pct: float
    active_ventures: tuple[str, ...]
    synaptic_pulse_intensity: float
    solvency_health_score: int         # 0 to 100
    recent_events: tuple[dict[str, Any], ...]
