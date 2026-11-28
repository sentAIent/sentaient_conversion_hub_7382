"""
Pyramid Acquisition & Referral Flywheel
=======================================
Orchestrates autonomous cross-selling bundles, multi-app attribution links,
and high-conversion proposals for Maya 3D and Icebreaker leads.
Turns the 9 SentAient portfolio apps into a viral, self-feeding commercial flywheel ($0 CAC).
"""

import time
import hashlib
from typing import Dict, List, Optional, Any
from dataclasses import dataclass, field


@dataclass
class ServiceBundle:
    bundle_id: str
    title: str
    target_audience: str
    included_apps: List[str]
    individual_total_dollars: float
    bundle_price_dollars: float
    savings_pct: float
    tagline: str
    features: List[str]


@dataclass
class ReferralLink:
    code: str
    source_app: str
    target_app: str
    campaign: str
    discount_pct: float
    reward_revshare_pct: float
    created_at: float
    clicks: int = 0
    conversions: int = 0
    attributed_revenue_dollars: float = 0.0


class AcquisitionFlywheel:
    """
    Manages multi-app bundle packaging, referral links, and automated proposal generation.
    """

    def __init__(self):
        self.bundles: Dict[str, ServiceBundle] = {}
        self.referrals: Dict[str, ReferralLink] = {}
        self._init_standard_bundles()

    def _init_standard_bundles(self) -> None:
        """Seed high-converting multi-app cross-sell bundles."""
        b1 = ServiceBundle(
            bundle_id="startup_fortress",
            title="Startup Fortress & Launch Suite",
            target_audience="High-Growth Tech Startups",
            included_apps=["legaleagle", "sphinx", "autopilot"],
            individual_total_dollars=890.0,
            bundle_price_dollars=680.0,
            savings_pct=23.6,
            tagline="Enterprise Legal Redlines + Zero-Day Security Scan + Launch Video Campaign",
            features=[
                "LegalEagle: Complete MSA, NDA & Privacy Policy Redline",
                "Sphinx Core: Full OWASP Top-10 AST Penetration Audit",
                "Autopilot: 3 High-Fidelity Remotion Launch Videos + 15 SEO Pillars",
                "Guaranteed 3-Hour Delivery SLA",
                "Cryptographic Proof-of-Remediation Defense Manifest",
            ],
        )
        b2 = ServiceBundle(
            bundle_id="quant_treasury_shield",
            title="Institutional Quant & Treasury Yield",
            target_audience="Family Offices, Founders & Treasuries",
            included_apps=["lim_clone", "finance_app", "maya_avatar"],
            individual_total_dollars=950.0,
            bundle_price_dollars=750.0,
            savings_pct=21.0,
            tagline="Automated Contango Roll Yield + 13-Week Cash-Flow Forecast + VIP 3D Concierge",
            features=[
                "Lim Quant: Real-Time Contango Roll Yield & Tax-Loss Harvesting",
                "Finance Hub: 13-Week Scenario Stress-Testing & GAAP Reconcile",
                "Maya 3D: Dedicated 24/7 Voice & Chat Concierge for Executive Team",
                "Zero Custody: Non-custodial programmatic trade recommendations",
                "Automated Quarterly Dividend & Distribution Ledger",
            ],
        )
        b3 = ServiceBundle(
            bundle_id="executive_longevity_flow",
            title="Executive Longevity & Deep Focus System",
            target_audience="Founders, Executives & Researchers",
            included_apps=["mindwave", "academic_studio", "customer_retention"],
            individual_total_dollars=480.0,
            bundle_price_dollars=360.0,
            savings_pct=25.0,
            tagline="Neuroacoustic Cymatic Soundscapes + Board Exam Synthesis + 24/7 AI Concierge",
            features=[
                "MindWave: Personalized 432Hz/Gamma Neuroacoustic Focus Protocols",
                "Academic Synthesis: Board-Level Research Digests & Concept Cheat Sheets",
                "Concierge: Automated Calendar & Cognitive Load Triage",
                "Binaural Beats Offline PWA Mobile Access",
            ],
        )
        for b in [b1, b2, b3]:
            self.bundles[b.bundle_id] = b

    def generate_referral_link(self, source_app: str, target_app: str, campaign: str = "cross_sell") -> ReferralLink:
        """Create a trackable cryptographic referral link."""
        payload = f"{source_app}->{target_app}:{campaign}:{time.time()}"
        code = f"REF-{hashlib.sha256(payload.encode()).hexdigest()[:8].upper()}"
        ref = ReferralLink(
            code=code,
            source_app=source_app,
            target_app=target_app,
            campaign=campaign,
            discount_pct=10.0,
            reward_revshare_pct=15.0,
            created_at=time.time(),
        )
        self.referrals[code] = ref
        return ref

    def record_referral_click(self, code: str) -> bool:
        """Increment click count for referral link."""
        if code in self.referrals:
            self.referrals[code].clicks += 1
            return True
        return False

    def record_referral_conversion(self, code: str, sale_amount_dollars: float) -> Optional[Dict[str, Any]]:
        """Record sale attributed to referral code and allocate 15% partner rev-share."""
        if code not in self.referrals:
            return None
        ref = self.referrals[code]
        ref.conversions += 1
        ref.attributed_revenue_dollars += sale_amount_dollars
        commission = round(sale_amount_dollars * (ref.reward_revshare_pct / 100.0), 2)
        return {
            "referral_code": code,
            "source_app": ref.source_app,
            "target_app": ref.target_app,
            "gross_sale": sale_amount_dollars,
            "commission_earned": commission,
            "attribution_verified": True
        }

    def generate_proposal_for_lead(self, client_name: str, client_needs: str, budget_dollars: float = 500.0) -> Dict[str, Any]:
        """
        Synthesize a tailored proposal package for inbound leads from Maya 3D or Icebreaker.
        """
        needs_lower = client_needs.lower()
        if "legal" in needs_lower or "contract" in needs_lower or "security" in needs_lower:
            selected_bundle = self.bundles["startup_fortress"]
        elif "invest" in needs_lower or "quant" in needs_lower or "cash" in needs_lower:
            selected_bundle = self.bundles["quant_treasury_shield"]
        elif "health" in needs_lower or "sound" in needs_lower or "focus" in needs_lower:
            selected_bundle = self.bundles["executive_longevity_flow"]
        else:
            selected_bundle = self.bundles["startup_fortress"]

        proposal_id = f"PROP-{int(time.time()*1000)}"
        return {
            "proposal_id": proposal_id,
            "client_name": client_name,
            "recommended_bundle": selected_bundle.title,
            "bundle_id": selected_bundle.bundle_id,
            "included_apps": selected_bundle.included_apps,
            "quoted_price_dollars": selected_bundle.bundle_price_dollars,
            "regular_price_dollars": selected_bundle.individual_total_dollars,
            "client_savings_dollars": round(selected_bundle.individual_total_dollars - selected_bundle.bundle_price_dollars, 2),
            "features": selected_bundle.features,
            "instant_checkout_url": f"/pyramid/order?bundle={selected_bundle.bundle_id}&proposal={proposal_id}",
            "expires_in_hours": 48
        }

    def get_flywheel_metrics(self) -> Dict[str, Any]:
        """Return viral metrics and cross-app attribution telemetry."""
        total_clicks = sum(r.clicks for r in self.referrals.values())
        total_convs = sum(r.conversions for r in self.referrals.values())
        total_rev = sum(r.attributed_revenue_dollars for r in self.referrals.values())
        k_factor = (total_convs / max(1, len(self.referrals))) * 1.15

        return {
            "active_bundles_count": len(self.bundles),
            "total_referral_links": len(self.referrals),
            "total_clicks": total_clicks,
            "total_conversions": total_convs,
            "conversion_rate_pct": round((total_convs / max(1, total_clicks)) * 100.0, 2),
            "total_attributed_revenue_dollars": round(total_rev, 2),
            "estimated_k_factor": round(k_factor, 2),
            "viral_status": "EXPONENTIAL" if k_factor > 1.0 else "SUSTAINABLE"
        }
