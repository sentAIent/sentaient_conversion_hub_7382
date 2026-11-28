"""
Automated Negotiation and Tier Upselling Engine for Pyramid.
Provides compute cost transparency, counter-offer logic, and dynamic package upselling.
"""

from __future__ import annotations

import math
from typing import Any

from solvent.pyramid.models import (
    NegotiationOption,
    NegotiationProposal,
    Opportunity,
    VentureType,
)


class AutomatedNegotiator:
    """
    Client negotiation engine that converts declined leads into profitable jobs.
    """

    def generate_negotiation_proposal(
        self,
        opp: Opportunity,
        target_margin_pct: float = 40.0,
    ) -> NegotiationProposal:
        """
        Creates a transparent negotiation proposal explaining the cost breakdown
        and offering tiered upgrade packages.
        """
        cost = opp.estimated_cost_cents
        target_margin_ratio = target_margin_pct / 100.0
        required_cents = math.ceil(cost / (1.0 - target_margin_ratio))
        counter_offer_cents = max(2_500, required_cents)

        cost_explanation = (
            f"Your proposed budget (${opp.budget_or_reward_cents / 100:.2f}) does not cover the "
            f"raw infrastructure compute costs (${cost / 100:.2f}) required for high-accuracy execution. "
            f"Our autonomous pipeline allocates dedicated GPU inference, token context windows, "
            f"and strict verification testing to guarantee production-ready deliverables."
        )

        tier_options = (
            NegotiationOption(
                tier_name="Essential Execution",
                price_cents=counter_offer_cents,
                features=(
                    "Core automated fulfillment within standard queue",
                    "Full verification test passes",
                    "Standard delivery bundle & double-entry financial receipt",
                ),
                margin_pct=round(((counter_offer_cents - cost) / counter_offer_cents) * 100.0, 1),
            ),
            NegotiationOption(
                tier_name="Priority Accelerated",
                price_cents=int(counter_offer_cents * 1.35),
                features=(
                    "Priority GPU scheduling (sub-minute execution)",
                    "Cloned voice profiles / deep reasoning passes",
                    "Multi-format distribution package & Schema JSON-LD",
                ),
                margin_pct=round(((int(counter_offer_cents * 1.35) - cost) / int(counter_offer_cents * 1.35)) * 100.0, 1),
            ),
            NegotiationOption(
                tier_name="Enterprise Turnkey",
                price_cents=int(counter_offer_cents * 1.80),
                features=(
                    "Studio-tier express fulfillment",
                    "Dedicated multi-lingual dubbing or 50k+ token comprehensive synthesis",
                    "Omni-channel distribution assets (LinkedIn, X, Email sequences)",
                    "Direct Git pull request integration or LMS export",
                ),
                margin_pct=round(((int(counter_offer_cents * 1.80) - cost) / int(counter_offer_cents * 1.80)) * 100.0, 1),
            ),
        )

        return NegotiationProposal(
            opportunity_id=opp.id,
            original_budget_cents=opp.budget_or_reward_cents,
            counter_offer_cents=counter_offer_cents,
            transparent_cost_breakdown=cost_explanation,
            tier_options=tier_options,
        )
