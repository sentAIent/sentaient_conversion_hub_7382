"""
Dual-Audience Operating Modes: Consumer and Business/Enterprise Engines.

Adapts Pyramid's operational posture for:
- Consumers / Prosumers: 1-click autonomous profit with daily safety caps & skill monetization.
- Businesses / Enterprises: Multi-seat RBAC, autonomous SaaS waste hunting, and white-label agency mode.
"""

from __future__ import annotations

import time
from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Dict, List, Optional, Set, Tuple


class ConsumerRiskProfile(str, Enum):
    CONSERVATIVE = "conservative"  # Min 70% margin, max $5 spend/job
    BALANCED = "balanced"          # Min 50% margin, max $15 spend/job
    AGGRESSIVE = "aggressive"      # Min 35% margin, max $50 spend/job


class EnterpriseRole(str, Enum):
    ADMIN = "admin"
    CFO = "cfo"
    ENGINEERING_LEAD = "engineering_lead"
    AUDITOR = "auditor"
    OBSERVER = "observer"


ROLE_PERMISSIONS: Dict[EnterpriseRole, Set[str]] = {
    EnterpriseRole.ADMIN: {"allocate_funds", "modify_margin", "trigger_cycle", "disburse_dividends", "manage_users", "manage_saas"},
    EnterpriseRole.CFO: {"allocate_funds", "modify_margin", "disburse_dividends", "view_financials"},
    EnterpriseRole.ENGINEERING_LEAD: {"trigger_cycle", "configure_repos", "view_financials"},
    EnterpriseRole.AUDITOR: {"view_financials", "view_audit_logs", "export_compliance"},
    EnterpriseRole.OBSERVER: {"view_financials", "view_telemetry"},
}


@dataclass
class ConsumerProfile:
    user_id: str
    daily_spend_cap_dollars: float = 20.0
    current_day_spent_dollars: float = 0.0
    risk_profile: ConsumerRiskProfile = ConsumerRiskProfile.BALANCED
    user_skills: List[str] = field(default_factory=lambda: ["python", "video_editing", "tutoring"])
    autonomous_enabled: bool = True
    connected_payout_method: str = "Apple_Pay_Cash"


@dataclass
class SaasSubscriptionWaste:
    service_name: str
    monthly_cost_dollars: float
    total_seats: int
    inactive_seats_detected: int
    estimated_annual_waste_dollars: float
    recommended_negotiation_counter_offer: str


@dataclass
class EnterpriseOrganization:
    org_id: str
    company_name: str
    white_label_enabled: bool = False
    custom_domain: Optional[str] = None
    members: Dict[str, EnterpriseRole] = field(default_factory=dict)
    saas_audits: List[SaasSubscriptionWaste] = field(default_factory=list)


class AudienceModeManager:
    """Manages consumer and enterprise-specific operational logic."""

    def __init__(self):
        self.consumer_profiles: Dict[str, ConsumerProfile] = {}
        self.enterprises: Dict[str, EnterpriseOrganization] = {}

    # --- Consumer Methods ---
    def get_or_create_consumer(self, user_id: str) -> ConsumerProfile:
        if user_id not in self.consumer_profiles:
            self.consumer_profiles[user_id] = ConsumerProfile(user_id=user_id)
        return self.consumer_profiles[user_id]

    def can_consumer_execute(self, user_id: str, estimated_cost_dollars: float) -> Tuple[bool, str]:
        profile = self.get_or_create_consumer(user_id)
        if not profile.autonomous_enabled:
            return False, "Consumer autonomous mode is paused."

        if profile.current_day_spent_dollars + estimated_cost_dollars > profile.daily_spend_cap_dollars:
            return False, f"Daily spend cap of ${profile.daily_spend_cap_dollars:.2f} reached. Safety pause active."

        # Check risk profile limits
        max_job_cost = {"conservative": 5.0, "balanced": 15.0, "aggressive": 50.0}[profile.risk_profile.value]
        if estimated_cost_dollars > max_job_cost:
            return False, f"Job estimated cost ${estimated_cost_dollars:.2f} exceeds {profile.risk_profile.value} threshold of ${max_job_cost:.2f}."

        return True, "Approved for autonomous execution."

    def record_consumer_spend(self, user_id: str, cost_dollars: float):
        profile = self.get_or_create_consumer(user_id)
        profile.current_day_spent_dollars += cost_dollars

    # --- Enterprise / Business Methods ---
    def create_enterprise_org(self, org_id: str, company_name: str, admin_user_id: str) -> EnterpriseOrganization:
        org = EnterpriseOrganization(org_id=org_id, company_name=company_name)
        org.members[admin_user_id] = EnterpriseRole.ADMIN
        self.enterprises[org_id] = org
        return org

    def check_permission(self, org_id: str, user_id: str, action: str) -> bool:
        org = self.enterprises.get(org_id)
        if not org:
            return False
        role = org.members.get(user_id)
        if not role:
            return False
        return action in ROLE_PERMISSIONS.get(role, set())

    def run_saas_waste_audit(self, org_id: str) -> List[SaasSubscriptionWaste]:
        """Scans enterprise SaaS inventory and identifies idle license waste."""
        org = self.enterprises.get(org_id)
        if not org:
            return []

        # Simulated intelligent SaaS audit finding common enterprise waste
        findings = [
            SaasSubscriptionWaste(
                service_name="GitHub Enterprise Cloud",
                monthly_cost_dollars=2100.0,
                total_seats=100,
                inactive_seats_detected=24,
                estimated_annual_waste_dollars=6048.0,
                recommended_negotiation_counter_offer=(
                    "Downgrade 24 inactive seats and negotiate renewal at $16/seat/mo under 2-year commitment."
                )
            ),
            SaasSubscriptionWaste(
                service_name="Slack Enterprise Grid",
                monthly_cost_dollars=1500.0,
                total_seats=100,
                inactive_seats_detected=18,
                estimated_annual_waste_dollars=3240.0,
                recommended_negotiation_counter_offer=(
                    "De-provision 18 dormant contractor accounts and consolidate to Business+ tier."
                )
            ),
            SaasSubscriptionWaste(
                service_name="AWS CloudWatch & Idle RDS Multi-AZ",
                monthly_cost_dollars=3400.0,
                total_seats=1,
                inactive_seats_detected=3, # 3 staging clusters idle > 30 days
                estimated_annual_waste_dollars=14400.0,
                recommended_negotiation_counter_offer=(
                    "Auto-sleep non-production RDS instances outside work hours and purge unindexed log retention."
                )
            )
        ]
        org.saas_audits = findings
        return findings
