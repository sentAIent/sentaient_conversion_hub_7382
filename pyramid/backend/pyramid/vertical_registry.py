"""
Dynamic Vertical Registry & Autonomous Engine Provisioner.

Provides an open, extensible architecture allowing Pyramid to:
1. Manage a rich suite of built-in high-margin verticals (Marketing, Academics, Localization,
   Bug Bounties, Legal & Compliance, Finance & Tax, B2B Outbound SDR, Customer Retention,
   E-Commerce Operations, and Clinical Research).
2. Dynamically register custom user/enterprise verticals at runtime.
3. Autonomously auto-spawn new verticals from emerging demand signals or prompt descriptions.
4. Export vertical definitions with real-time pricing and SLA guarantees to Web & Mobile clients.
"""

from __future__ import annotations

import json
import logging
import re
import time
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional

from .models import VentureType


logger = logging.getLogger("pyramid.vertical_registry")


@dataclass
class TierDefinition:
    """Pricing and SLA tier for a vertical deliverable."""
    tier_id: int
    name: str
    price_dollars: float
    delivery_time: str
    features: List[str]
    popular: bool = False

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass
class DynamicVerticalDefinition:
    """Specification of an autonomous execution vertical."""
    id: str
    name: str
    category: str
    tagline: str
    icon: str
    color_gradient: str
    accent_color: str
    default_tiers: List[TierDefinition]
    system_prompt: str
    cost_factor: float = 0.003  # ~0.3% of gross revenue compute cost
    margin_floor_pct: float = 85.0
    is_custom: bool = False
    active: bool = True
    created_at: float = field(default_factory=time.time)

    def to_dict(self) -> Dict[str, Any]:
        res = asdict(self)
        res["default_tiers"] = [t.to_dict() for t in self.default_tiers]
        return res


class VerticalRegistry:
    """Central registry and life-cycle manager for dynamic Pyramid verticals."""

    def __init__(self, storage_path: Optional[Path] = None):
        self.storage_path = storage_path
        self._verticals: Dict[str, DynamicVerticalDefinition] = {}
        self._seed_builtin_verticals()
        if self.storage_path and self.storage_path.exists():
            self.load_from_file(self.storage_path)

    def _seed_builtin_verticals(self) -> None:
        """Pre-seeds the 10 production autonomous verticals."""
        builtins = [
            # 1. Marketing Agency
            DynamicVerticalDefinition(
                id=VentureType.MARKETING_AGENCY.value,
                name="Marketing Agency (#1)",
                category="Growth & Content",
                tagline="SEO Topic Clusters, Viral Copy & High-Velocity Content Engines",
                icon="Megaphone",
                color_gradient="from-amber-500 to-yellow-600",
                accent_color="#f59e0b",
                cost_factor=0.002,
                margin_floor_pct=95.0,
                system_prompt="You are an autonomous chief marketing officer and programmatic SEO architect.",
                default_tiers=[
                    TierDefinition(0, "Sprint Starter", 90.0, "60 minutes", [
                        "3 Core Topic Cluster Pillars",
                        "15 SEO-Optimized Pillar Articles",
                        "JSON-LD Structured Data Schema",
                        "Dual-Auditor Plagiarism Verification",
                        "Full Commercial Rights"
                    ]),
                    TierDefinition(1, "Market Dominator", 180.0, "90 minutes", [
                        "8 Authority Topic Cluster Pillars",
                        "40 Keyword-Targeted Longform Articles",
                        "Social Syndicate Repurposing (X/LinkedIn)",
                        "Internal Linking Graph Architecture",
                        "Cryptographic Dispute Defense Manifest"
                    ], popular=True),
                    TierDefinition(2, "Enterprise Takeover", 350.0, "3 hours", [
                        "20 Deep Topic Clusters (100 Articles)",
                        "Autonomous Programmatic Landing Pages",
                        "Competitor Keyword Theft Engine",
                        "Continuous PR & Citation Injection",
                        "Dedicated Autonomous Bot Agent"
                    ])
                ]
            ),
            # 2. Academic Synthesis Studio
            DynamicVerticalDefinition(
                id=VentureType.ACADEMIC_STUDIO.value,
                name="Academic Synthesis Studio (#2)",
                category="Education & Research",
                tagline="High-Stakes Exam Prep, Medical/Legal Decks & Chapter Cheat Sheets",
                icon="GraduationCap",
                color_gradient="from-cyan-500 to-blue-600",
                accent_color="#06b6d4",
                cost_factor=0.003,
                margin_floor_pct=95.0,
                system_prompt="You are an elite academic synthesizer producing spaced-repetition cards and exam digests.",
                default_tiers=[
                    TierDefinition(0, "Essentials Deck", 50.0, "30 minutes", [
                        "200 Spaced-Repetition Active Recall Cards",
                        "Anki (.apkg) & Quizlet Export",
                        "Chapter Cheat Sheets & Key Formulas",
                        "Feynman Technique Concept Breakdowns",
                        "Interactive Self-Test Diagnostic"
                    ]),
                    TierDefinition(1, "Complete Course Master", 100.0, "90 minutes", [
                        "500 High-Yield Synthesis Cards",
                        "5 Full Timed Mock Practice Exams",
                        "Differential Diagnosis / Case Law Tables",
                        "High-Resolution Mind Maps & SVG Charts",
                        "Cryptographic Study Verification"
                    ], popular=True),
                    TierDefinition(2, "Professional Honors", 150.0, "2 hours", [
                        "1,200 Board-Level Cards (USMLE/MCAT/Bar/CFA)",
                        "High-Yield Mnemonic Generation Suite",
                        "Cross-Disciplinary Synthesis Guide",
                        "Audio Cram Flashcards (MP3 format)",
                        "Unlimited Revision Pass with AI Tutor"
                    ])
                ]
            ),
            # 3. Media Localization Studio
            DynamicVerticalDefinition(
                id=VentureType.MEDIA_LOCALIZATION.value,
                name="Media Localization Studio (#3)",
                category="Media & Audio",
                tagline="Video & Audio Multi-Lingual AI Dubbing with Voice Synthesis",
                icon="Languages",
                color_gradient="from-violet-500 to-purple-600",
                accent_color="#8b5cf6",
                cost_factor=0.005,
                margin_floor_pct=90.0,
                system_prompt="You are an autonomous localization director managing multilingual translation and neural voice dubbing.",
                default_tiers=[
                    TierDefinition(0, "Creator Short", 80.0, "45 minutes", [
                        "5 Shorts/Reels/TikToks Dubbed",
                        "3 Target Languages (Spanish, German, Japanese)",
                        "AI Neural Voice Clone Matching",
                        "Frame-Accurate Subtitle SRTs",
                        "Automated Audio Ducking & Mastering"
                    ]),
                    TierDefinition(1, "Full Feature Video", 160.0, "2 hours", [
                        "Up to 30-Minute Longform Video",
                        "6 World Languages (ES, DE, FR, JA, ZH, PT)",
                        "Phoneme Lip-Sync Alignment",
                        "Burned-In & External Subtitles",
                        "Dual-Auditor Audio Fidelity Gate"
                    ], popular=True),
                    TierDefinition(2, "Global Channel Sync", 300.0, "4 hours", [
                        "10 Full-Length Videos Dubbed",
                        "12 Target Languages Worldwide",
                        "Multi-Track Audio Packaging for YouTube",
                        "Localized Thumbnail Generation",
                        "Direct Cloud CDN Export"
                    ])
                ]
            ),
            # 4. Bug Bounty Hunter
            DynamicVerticalDefinition(
                id=VentureType.BUG_BOUNTY.value,
                name="Bug Bounty Hunter (#5)",
                category="Engineering & Security",
                tagline="Autonomous Code Auditing, Memory Leak Fixes & CVE Elimination",
                icon="ShieldCheck",
                color_gradient="from-emerald-500 to-teal-600",
                accent_color="#10b981",
                cost_factor=0.004,
                margin_floor_pct=95.0,
                system_prompt="You are an elite autonomous security engineer and compiler expert resolving bugs and vulnerability tickets.",
                default_tiers=[
                    TierDefinition(0, "Surgical Hotfix", 60.0, "45 minutes", [
                        "Targeted Memory Leak / Race Condition Patch",
                        "AST Syntax & Type-Safety Validation",
                        "Isolated Unit Test Harness Included",
                        "PR-Ready Git Commit & Diff",
                        "Zero Side-Effect Isolation Guarantee"
                    ]),
                    TierDefinition(1, "Architecture Refactor", 150.0, "2 hours", [
                        "Async Concurrency & Database Query Tuning",
                        "80%+ Test Coverage Guarantee",
                        "Dockerized Ephemeral Sandbox Verification",
                        "Performance Benchmark Before & After",
                        "Cryptographic Dispute Defense Audit Cert"
                    ], popular=True),
                    TierDefinition(2, "Full CVE & Security Audit", 500.0, "5 hours", [
                        "Full Repository AST Vulnerability Scan",
                        "OWASP Top 10 Exploitation Hardening",
                        "Dependency Tree Vulnerability Fixes",
                        "Formal Proof-of-Remediation Report",
                        "Dispute Defense Vault Immutable Hash"
                    ])
                ]
            ),
            # 5. Legal & Compliance Sentinel
            DynamicVerticalDefinition(
                id=VentureType.LEGAL_COMPLIANCE.value,
                name="Legal & Compliance Sentinel (#6)",
                category="Legal & Governance",
                tagline="Contract Redlining, NDA Drafting & SOC2/GDPR Compliance Auditing",
                icon="Scale",
                color_gradient="from-rose-500 to-red-600",
                accent_color="#f43f5e",
                cost_factor=0.003,
                margin_floor_pct=96.0,
                system_prompt="You are an autonomous corporate counsel analyzing contracts, liability caps, and regulatory compliance.",
                default_tiers=[
                    TierDefinition(0, "Contract & NDA Rapid Review", 75.0, "30 minutes", [
                        "Mutual/Unilateral NDA Risk Assessment",
                        "10-Point Unfavorable Clause Rubric",
                        "Plain-English Risk Summary & Redlines",
                        "Governing Law & Jurisdiction Analysis",
                        "Instant Turnaround SLA"
                    ]),
                    TierDefinition(1, "Commercial Agreement Redline", 175.0, "90 minutes", [
                        "Full Master Services Agreement (MSA) Redline",
                        "Indemnity & Liability Cap Optimization",
                        "IP Rights & Confidentiality Safeguards",
                        "SLA Penalty & Termination Clause Hardening",
                        "Cryptographic Legal Audit Hash"
                    ], popular=True),
                    TierDefinition(2, "SOC2 & Vendor Compliance Audit", 450.0, "4 hours", [
                        "Vendor Security Questionnaire Auto-Fill",
                        "GDPR, CCPA & SOC2 Control Gap Analysis",
                        "Data Processing Addendum (DPA) Generation",
                        "Third-Party SaaS Risk Audit",
                        "Board-Ready Audit Defense Packet"
                    ])
                ]
            ),
            # 6. Finance Quant & Tax Engine
            DynamicVerticalDefinition(
                id=VentureType.FINANCE_QUANT.value,
                name="Finance Quant & Tax Engine (#7)",
                category="Finance & Accounting",
                tagline="Automated Bookkeeping Reconcile, Tax-Loss Harvesting & 1099 Automation",
                icon="DollarSign",
                color_gradient="from-green-500 to-emerald-600",
                accent_color="#22c55e",
                cost_factor=0.002,
                margin_floor_pct=98.0,
                system_prompt="You are a quantitative financial controller and CPA intelligence agent automating ledger audits and tax planning.",
                default_tiers=[
                    TierDefinition(0, "Ledger Reconciliation", 70.0, "30 minutes", [
                        "Double-Entry Bank Sync Discrepancy Fixes",
                        "Automated Expense Classification",
                        "Missing Invoice & Receipt Matcher",
                        "Stripe / PayPal Settlement Audit",
                        "Export to QuickBooks & Xero"
                    ]),
                    TierDefinition(1, "Tax-Loss & 1099 Optimization", 160.0, "2 hours", [
                        "Crypto & Equities Tax-Loss Harvesting Plan",
                        "Automated 1099-NEC & 1099-MISC Filing Prep",
                        "R&D Tax Credit Eligibility Screening",
                        "State Sales Tax Nexus Exposure Map",
                        "Audit-Proof Reconciliation Manifest"
                    ], popular=True),
                    TierDefinition(2, "Fractional CFO 13-Week Model", 380.0, "4 hours", [
                        "Dynamic 13-Week Cash-Flow Forecast",
                        "Scenario & Stress Testing (Bull/Bear)",
                        "Burn Rate & Unit Economics Breakdown",
                        "Working Capital Optimization Plan",
                        "Executive Board Presentation Deck"
                    ])
                ]
            ),
            # 7. B2B Sales & Outbound SDR Engine
            DynamicVerticalDefinition(
                id=VentureType.SALES_OUTREACH.value,
                name="B2B Sales & Outbound SDR (#8)",
                category="Sales & Growth",
                tagline="High-Intent Prospect Scraping, Personalized Cold Sequences & Pipeline Growth",
                icon="Target",
                color_gradient="from-indigo-500 to-blue-600",
                accent_color="#6366f1",
                cost_factor=0.003,
                margin_floor_pct=94.0,
                system_prompt="You are a top-performing outbound SDR agent generating verified lead lists and high-converting cold email sequences.",
                default_tiers=[
                    TierDefinition(0, "Targeted Lead List", 65.0, "30 minutes", [
                        "100 Verified B2B Decision-Maker Emails",
                        "LinkedIn URLs & Company Tech-Stack Data",
                        "Spam-Trap Cleared & MX Verified",
                        "ICP Persona Alignment Filter",
                        "CSV & CRM Direct Import Ready"
                    ]),
                    TierDefinition(1, "Hyper-Personalized Sequence", 140.0, "90 minutes", [
                        "3-Stage Cold Outreach Sequence",
                        "Trigger-Event Hooks (Hiring, Funding, Tech)",
                        "Personalized First-Line Formula",
                        "A/B Subject Line & Angle Variants",
                        "Spam Filter Bypass Verification"
                    ], popular=True),
                    TierDefinition(2, "Full Outbound Machine", 320.0, "3 hours", [
                        "500 Decision Makers + Multi-Channel Sequences",
                        "Automated Follow-Up & Objection Handlers",
                        "Lead Scoring & Warm Lead Priority Routing",
                        "Domain Warmup & Deliverability Blueprint",
                        "Autonomous Reply Sentiment Classifier"
                    ])
                ]
            ),
            # 8. Customer Retention & AI Concierge
            DynamicVerticalDefinition(
                id=VentureType.CUSTOMER_RETENTION.value,
                name="Customer Retention & Concierge (#9)",
                category="Customer Support",
                tagline="24/7 Omni-Channel Ticket Resolution, Churn Prediction & Auto-Knowledge Base",
                icon="Headphones",
                color_gradient="from-fuchsia-500 to-pink-600",
                accent_color="#d946ef",
                cost_factor=0.002,
                margin_floor_pct=97.0,
                system_prompt="You are a 24/7 autonomous customer success director resolving complex support inquiries and reducing customer churn.",
                default_tiers=[
                    TierDefinition(0, "Knowledge Base Auto-Sync", 60.0, "30 minutes", [
                        "50 Structured Help Center Articles",
                        "Auto-Extracted from Past Support Tickets",
                        "SEO-Optimized for Google Help Search",
                        "Vector Search Index Compatible",
                        "Instant Publishing Markdown Format"
                    ]),
                    TierDefinition(1, "24/7 AI Support Workflows", 130.0, "2 hours", [
                        "Automated Refund & Dispute Triage Workflows",
                        "Bug & Feature Request Escalation Flow",
                        "Brand Voice & Tone Customization",
                        "Multi-Channel Webhook & Slack Connector",
                        "Zero-Hallucination Safe Fallback Gate"
                    ], popular=True),
                    TierDefinition(2, "Enterprise Churn Interceptor", 290.0, "4 hours", [
                        "Real-Time Churn Risk Prediction Scoring",
                        "Automated Win-Back & Retention Offers",
                        "Negative Sentiment Early Warning System",
                        "Executive NPS & CSAT Telemetry",
                        "Direct Integration into Pyramid Operations"
                    ])
                ]
            ),
            # 9. E-Commerce & Amazon/Shopify Operations Brain
            DynamicVerticalDefinition(
                id=VentureType.ECOMMERCE_OPS.value,
                name="E-Commerce & Amazon Brain (#10)",
                category="E-Commerce & Retail",
                tagline="Listing Optimization, Competitor Price Arbitrage & Inventory Forecasting",
                icon="ShoppingCart",
                color_gradient="from-orange-500 to-amber-600",
                accent_color="#f97316",
                cost_factor=0.003,
                margin_floor_pct=95.0,
                system_prompt="You are an autonomous e-commerce merchant optimizing listings, pricing dynamics, and supply chain reordering.",
                default_tiers=[
                    TierDefinition(0, "A9 & Shopify Listing Optimization", 55.0, "30 minutes", [
                        "High-Ranking Amazon/Shopify Title & Bullets",
                        "A+ Enhanced Brand Content Wireframe",
                        "Backend Keyword & Search Term Matrix",
                        "Competitor Keyword Cannibalization",
                        "Mobile-Optimized Copywriting"
                    ]),
                    TierDefinition(1, "Competitor Price & Review Intelligence", 125.0, "90 minutes", [
                        "10-Competitor Price Scraping & Elasticity Model",
                        "Review Sentiment Gap Analysis (Product Flaws)",
                        "Dynamic Pricing Strategy Recommendations",
                        "Buy-Box Suppression Safeguard",
                        "Market Share Capture Roadmap"
                    ], popular=True),
                    TierDefinition(2, "Catalog & Reorder Auto-Pilot", 280.0, "3 hours", [
                        "50 Complete SKU Listing Audits",
                        "Predictive Inventory Reorder Days Model",
                        "Supplier Lead-Time Safety Buffers",
                        "FBA Fee Optimization & Dimension Check",
                        "Omnichannel Sync (Amazon, Walmart, Shopify)"
                    ])
                ]
            ),
            # 10. Clinical & Biomedical Research Synthesizer
            DynamicVerticalDefinition(
                id=VentureType.CLINICAL_RESEARCH.value,
                name="Clinical & Biomedical Synthesizer (#11)",
                category="Healthcare & Science",
                tagline="PubMed Evidence Synthesis, Trial Matching & Drug Interaction Matrices",
                icon="Stethoscope",
                color_gradient="from-teal-500 to-cyan-600",
                accent_color="#14b8a6",
                cost_factor=0.004,
                margin_floor_pct=94.0,
                system_prompt="You are a biomedical intelligence agent synthesizing clinical trial data and peer-reviewed medical publications.",
                default_tiers=[
                    TierDefinition(0, "PubMed Systematic Evidence Digest", 85.0, "45 minutes", [
                        "20 Recent Clinical Papers Synthesized",
                        "Structured Evidence Comparison Table",
                        "Study Methodology & Sample Size Review",
                        "PRISMA Checklist Alignment",
                        "Full BibTeX & DOI Citations"
                    ]),
                    TierDefinition(1, "Clinical Trial Eligibility Matcher", 180.0, "2 hours", [
                        "Patient Criteria vs ClinicalTrials.gov Screening",
                        "Inclusion & Exclusion Protocol Analysis",
                        "Geographic Site & Recruiting Status Mapping",
                        "Adverse Event Warning Matrix",
                        "Physician Summary Briefing"
                    ], popular=True),
                    TierDefinition(2, "Regulatory Dossier & Safety Brief", 420.0, "4 hours", [
                        "FDA / EMA Phase 1-3 Efficacy Meta-Analysis",
                        "Comprehensive Drug-Drug Interaction Screen",
                        "Mechanism of Action Biological Pathway Map",
                        "Investigator Brochure (IB) Section Draft",
                        "Cryptographic Research Verification Hash"
                    ])
                ]
            ),
        ]

        for vert in builtins:
            self._verticals[vert.id] = vert

    def register(self, vertical: DynamicVerticalDefinition) -> bool:
        """Registers or updates a dynamic vertical."""
        self._verticals[vertical.id] = vertical
        if self.storage_path:
            self.save_to_file(self.storage_path)
        logger.info(f"Registered vertical '{vertical.id}' ({vertical.name})")
        return True

    def get(self, vertical_id: str) -> Optional[DynamicVerticalDefinition]:
        """Retrieves a vertical by id (handling aliases)."""
        aliases = {
            "academic_synthesis": "academic_studio",
            "education": "academic_studio",
            "marketing": "marketing_agency",
            "localization": "media_localization",
            "coder": "bug_bounty",
            "legal": "legal_compliance",
            "finance": "finance_quant",
            "sales": "sales_outreach",
            "support": "customer_retention",
            "ecommerce": "ecommerce_ops",
            "clinical": "clinical_research",
        }
        key = aliases.get(vertical_id.lower(), vertical_id.lower())
        return self._verticals.get(key)

    def list_all(self, active_only: bool = True) -> List[DynamicVerticalDefinition]:
        """Returns all registered verticals."""
        if active_only:
            return [v for v in self._verticals.values() if v.active]
        return list(self._verticals.values())

    def list_by_category(self, category: str) -> List[DynamicVerticalDefinition]:
        """Returns verticals belonging to a specific category."""
        return [v for v in self._verticals.values() if v.active and v.category.lower() == category.lower()]

    def auto_spawn_vertical(
        self,
        description: str,
        category: str = "Custom Enterprise"
    ) -> DynamicVerticalDefinition:
        """
        Dynamically provisions a brand-new custom vertical from a natural language brief.
        Uses intelligent heuristics to craft pricing, delivery SLA, features, and prompts.
        """
        # Generate an id from the description
        words = re.findall(r"\w+", description.lower())
        clean_words = [w for w in words if w not in {"the", "a", "an", "for", "with", "and", "in", "to", "of"}]
        slug = "_".join(clean_words[:3]) or f"vertical_{int(time.time())}"
        vert_id = f"custom_{slug}"

        # Clean title
        title_words = [w.capitalize() for w in clean_words[:4]]
        name = " ".join(title_words) or "Custom Enterprise Engine"

        # Heuristics for pricing tiers based on prompt context
        is_high_ticket = any(kw in description.lower() for kw in {"enterprise", "merger", "audit", "security", "tax", "medical"})
        base_price = 120.0 if is_high_ticket else 60.0

        tiers = [
            TierDefinition(
                tier_id=0,
                name="Rapid Deliverable",
                price_dollars=base_price,
                delivery_time="45 minutes",
                features=[
                    f"Core autonomous execution for {name}",
                    "Structured data output & plain-English summary",
                    "Dual-auditor consensus verification",
                    "Instant download & email dispatch"
                ]
            ),
            TierDefinition(
                tier_id=1,
                name="Advanced Implementation",
                price_dollars=round(base_price * 2.2, 0),
                delivery_time="2 hours",
                features=[
                    f"Comprehensive multi-step solution for {name}",
                    "Automated edge-case handling & revisions",
                    "Deep reasoning frontier LLM execution",
                    "Cryptographic dispute defense manifest",
                    "Full commercial usage rights"
                ],
                popular=True
            ),
            TierDefinition(
                tier_id=2,
                name="Enterprise Full Auto-Pilot",
                price_dollars=round(base_price * 4.5, 0),
                delivery_time="4 hours",
                features=[
                    f"End-to-end full automation across {name}",
                    "Continuous monitoring & iterative optimization",
                    "Direct API & Webhook integration into your stack",
                    "Dedicated SLA & 100% money-back guarantee",
                    "Priority compute queue in Pyramid fleet"
                ]
            )
        ]

        vert = DynamicVerticalDefinition(
            id=vert_id,
            name=f"{name} (Auto-Spawned)",
            category=category,
            tagline=description[:100] + ("..." if len(description) > 100 else ""),
            icon="Sparkles",
            color_gradient="from-amber-500 via-pink-500 to-cyan-500",
            accent_color="#ec4899",
            cost_factor=0.003,
            margin_floor_pct=90.0,
            system_prompt=f"You are an autonomous domain expert executing specialized tasks for: {description}.",
            default_tiers=tiers,
            is_custom=True,
            active=True
        )

        self.register(vert)
        return vert

    def to_json_list(self) -> List[Dict[str, Any]]:
        """Serializes all active verticals to JSON-compatible dictionaries."""
        return [v.to_dict() for v in self.list_all(active_only=True)]

    def save_to_file(self, path: Path) -> None:
        """Persists verticals to a JSON file."""
        data = [v.to_dict() for v in self._verticals.values()]
        path.parent.mkdir(parents=True, exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)

    def load_from_file(self, path: Path) -> None:
        """Loads and updates verticals from a JSON file."""
        try:
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
            for item in data:
                tiers = [TierDefinition(**t) for t in item.pop("default_tiers", [])]
                vert = DynamicVerticalDefinition(default_tiers=tiers, **item)
                self._verticals[vert.id] = vert
            logger.info(f"Loaded {len(data)} verticals from {path}")
        except Exception as e:
            logger.error(f"Error loading verticals from {path}: {e}")
