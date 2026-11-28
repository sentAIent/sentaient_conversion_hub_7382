"""
Automated Milestone Dividend & Tax/Legal Escrow Vault.

Maintains programmatic sub-vault segregation for tax compliance,
working capital growth, and automated owner dividend distributions.
"""

import time
from dataclasses import dataclass, field
from typing import List, Dict, Any, Optional


@dataclass
class DividendDisbursement:
    disbursement_id: str
    timestamp: float
    amount_dollars: float
    destination: str
    milestone_trigger_dollars: float
    status: str = "completed"


class MilestoneVault:
    """
    Sub-ledger allocating net profits into:
    - 25% Tax & Legal Escrow (Safe compliance hold)
    - 50% Owner Dividend Pool (Available for payout)
    - 25% High-Growth Working Capital Buffer
    """

    DEFAULT_MILESTONES = [250.0, 500.0, 1000.0, 2500.0, 5000.0, 10000.0]

    def __init__(self, milestones: Optional[List[float]] = None):
        self.milestones = milestones or list(self.DEFAULT_MILESTONES)
        self.tax_escrow_cents: int = 0
        self.dividend_pool_cents: int = 0
        self.growth_buffer_cents: int = 0
        self.cumulative_net_profit_cents: int = 0
        self.cumulative_dividends_paid_cents: int = 0
        self.disbursements: List[DividendDisbursement] = []
        self._milestones_triggered: List[float] = []

    def allocate_profit(self, net_profit_cents: int) -> Dict[str, int]:
        """
        Split net profit across sub-vaults with strict cent conservation.
        """
        if net_profit_cents <= 0:
            return {"tax": 0, "dividend": 0, "growth": 0}

        tax_cents = int(net_profit_cents * 0.25)
        dividend_cents = int(net_profit_cents * 0.50)
        # Remainder to growth buffer to ensure zero rounding leak
        growth_cents = net_profit_cents - (tax_cents + dividend_cents)

        self.tax_escrow_cents += tax_cents
        self.dividend_pool_cents += dividend_cents
        self.growth_buffer_cents += growth_cents
        self.cumulative_net_profit_cents += net_profit_cents

        return {
            "tax": tax_cents,
            "dividend": dividend_cents,
            "growth": growth_cents
        }

    def check_milestones_and_disburse(
        self,
        current_treasury_cents: int,
        destination: str = "Primary_Owner_ACH_Stripe"
    ) -> List[DividendDisbursement]:
        """
        If current treasury balance surpasses an unreached milestone,
        automatically disburse available dividend pool funds.
        """
        treasury_dollars = current_treasury_cents / 100.0
        newly_disbursed = []

        for milestone in self.milestones:
            if milestone not in self._milestones_triggered and treasury_dollars >= milestone:
                self._milestones_triggered.append(milestone)
                if self.dividend_pool_cents > 0:
                    disbursed_cents = self.dividend_pool_cents
                    self.dividend_pool_cents = 0
                    self.cumulative_dividends_paid_cents += disbursed_cents

                    disb = DividendDisbursement(
                        disbursement_id=f"div_{int(time.time())}_{int(milestone)}",
                        timestamp=time.time(),
                        amount_dollars=round(disbursed_cents / 100.0, 2),
                        destination=destination,
                        milestone_trigger_dollars=milestone
                    )
                    self.disbursements.append(disb)
                    newly_disbursed.append(disb)

        return newly_disbursed

    def get_vault_summary(self) -> Dict[str, Any]:
        """Return real-time state of all segregated vault partitions."""
        return {
            "tax_escrow_dollars": round(self.tax_escrow_cents / 100.0, 2),
            "dividend_pool_available_dollars": round(self.dividend_pool_cents / 100.0, 2),
            "growth_buffer_dollars": round(self.growth_buffer_cents / 100.0, 2),
            "cumulative_dividends_paid_dollars": round(self.cumulative_dividends_paid_cents / 100.0, 2),
            "milestones_reached": sorted(self._milestones_triggered),
            "disbursements_count": len(self.disbursements),
            "latest_disbursement": self.disbursements[-1].__dict__ if self.disbursements else None
        }
