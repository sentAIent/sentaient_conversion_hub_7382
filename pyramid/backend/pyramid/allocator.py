"""
Capital Allocator and Yield Router for Pyramid.
Manages aggregate liquidity, solvency reserves, and risk-adjusted capital deployment.
"""

from __future__ import annotations

import math
from typing import Any

from solvent.pyramid.models import CapitalAllocation, VentureType
from solvent.treasury import Treasury


class CapitalAllocator:
    """
    Central holding company treasurer for the autonomous agent fleet.
    Enforces cold liquidity reserves and dynamically routes capital to maximize aggregate yield.
    """

    def __init__(
        self,
        treasury: Treasury,
        min_reserve_ratio: float = 0.20,  # 20% untouchable liquidity reserve
        min_operating_capital_cents: int = 5_000, # $50.00
        registry: Any = None,
    ):
        self.treasury = treasury
        self.min_reserve_ratio = min_reserve_ratio
        self.min_operating_capital_cents = min_operating_capital_cents
        self.registry = registry

    def calculate_solvency_score(self) -> int:
        """
        Computes a 0-100 Solvency & Capital Health Index.
        Factors in current balance, expense-to-revenue ratio, and margin stability.
        """
        balance = self.treasury.balance_cents()
        revenue = self.treasury.revenue_cents()
        expense = self.treasury.expense_cents()

        if balance <= 0:
            return 10

        # Base score from capital cushion
        capital_score = min(50, int((balance / 10_000) * 50))  # 50 points if balance >= $100

        # Efficiency score from revenue-to-expense ratio
        efficiency_score = 0
        if revenue > 0:
            margin = (revenue - expense) / revenue
            efficiency_score = int(max(0.0, min(1.0, margin)) * 50)  # 50 points if 100% margin
        else:
            efficiency_score = 25

        return min(100, capital_score + efficiency_score)

    def allocate_capital(self, active_vertical_ids: list[str] | None = None) -> dict[VentureType, CapitalAllocation]:
        """
        Allocates active deployable treasury capital dynamically across active autonomous ventures.
        """
        total_balance = self.treasury.balance_cents()
        reserve_cents = int(total_balance * self.min_reserve_ratio)
        deployable_cents = max(0, total_balance - reserve_cents)

        if self.registry or active_vertical_ids:
            raw_v = active_vertical_ids or [v.id for v in self.registry.list_all(active_only=True)]
            verts = raw_v if raw_v else [VentureType.MARKETING_AGENCY.value, VentureType.MEDIA_LOCALIZATION.value, VentureType.ACADEMIC_STUDIO.value, VentureType.BUG_BOUNTY.value]
            equal_w = round(1.0 / len(verts), 4)
            weights = {VentureType(vid): (equal_w, 2.5) for vid in verts}
        else:
            weights = {
                VentureType.MARKETING_AGENCY: (0.30, 2.5),
                VentureType.MEDIA_LOCALIZATION: (0.30, 2.8),
                VentureType.ACADEMIC_STUDIO: (0.25, 2.2),
                VentureType.BUG_BOUNTY: (0.15, 4.0),
            }

        allocations: dict[VentureType, CapitalAllocation] = {}
        for v_type, (weight, roi) in weights.items():
            allocated_cents = int(deployable_cents * weight)
            allocations[v_type] = CapitalAllocation(
                venture_type=v_type,
                allocated_cents=allocated_cents,
                reserve_cents=int(reserve_cents * weight),
                expected_roi_multiplier=roi,
                allocation_ratio=weight,
            )

        return allocations
