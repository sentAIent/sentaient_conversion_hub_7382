"""
Apex Master Coordinator for Pyramid.
Orchestrates opportunity scanning, capital deployment, execution across the 4 engines,
and exports live telemetry for the Sentient 3D Cyber-Pyramid.
"""

from __future__ import annotations

import json
import os
import time
from pathlib import Path
from typing import Any

from solvent.education import AcademicDomain, EducationJob, EducationPipeline, ExamDifficulty
from solvent.localization import Language, MediaLocalizationJob, MediaLocalizationPipeline, VoiceTier
from solvent.marketing import CampaignType, MarketingJob, MarketingPipeline
from solvent.pyramid.allocator import CapitalAllocator
from solvent.pyramid.arbitrage_router import ComputeArbitrageRouter
from solvent.pyramid.cross_pollination import SentAientCrossPollinator
from solvent.pyramid.executive_bot import ExecutiveBot
from solvent.pyramid.firewall import AdversarialFirewall
from solvent.pyramid.models import (
    Opportunity,
    PyramidTelemetry,
    VentureType,
)
from solvent.pyramid.negotiator import AutomatedNegotiator
from solvent.pyramid.scanner import MarketScanner
from solvent.pyramid.synergy import MultiAgentSynergyCoordinator
from solvent.pyramid.app_mesh import SentAientAppMesh
from solvent.pyramid.vault import MilestoneVault
from solvent.pyramid.vertical_registry import VerticalRegistry
from solvent.treasury import Treasury


class PyramidApexCoordinator:
    """
    Central operating system of Pyramid: The Autonomous Profit Engine.
    Coordinates the agent fleet and streams real-time financial telemetry to the 3D world.
    """

    def __init__(
        self,
        treasury: Treasury,
        telemetry_export_path: str | Path | None = None,
    ):
        self.treasury = treasury
        self.vertical_registry = VerticalRegistry()
        self.allocator = CapitalAllocator(treasury=treasury, registry=self.vertical_registry)
        self.scanner = MarketScanner()
        self.negotiator = AutomatedNegotiator()
        self.synergy = MultiAgentSynergyCoordinator()
        self.app_mesh = SentAientAppMesh()

        # Advanced Autonomous Subsystems
        self.arbitrage_router = ComputeArbitrageRouter()
        self.vault = MilestoneVault()
        self.cross_pollinator = SentAientCrossPollinator()
        self.firewall = AdversarialFirewall()
        self.executive_bot = ExecutiveBot()

        # Engine pipelines
        self.localization_pipeline = MediaLocalizationPipeline(treasury=treasury)
        self.education_pipeline = EducationPipeline(treasury=treasury)
        self.marketing_pipeline = MarketingPipeline(treasury=treasury)

        self.telemetry_export_path = Path(telemetry_export_path) if telemetry_export_path else None
        self.event_log: list[dict[str, Any]] = []

        # Per-vertical lifetime tracking for 3D Obelisk stations (dynamic)
        self.vertical_stats: dict[str, dict[str, Any]] = {
            v.id: {"name": v.name, "jobs": 0, "revenue_dollars": 0.0, "profit_dollars": 0.0}
            for v in self.vertical_registry.list_all()
        }

    def log_event(self, event_type: str, message: str, meta: dict[str, Any] | None = None) -> None:
        """Records an operational event for streaming."""
        entry = {
            "ts": time.time(),
            "type": event_type,
            "message": message,
            "meta": meta or {},
        }
        self.event_log.append(entry)
        if len(self.event_log) > 50:
            self.event_log = self.event_log[-50:]

    def get_telemetry(self) -> PyramidTelemetry:
        """Computes current real-time financial and operational state."""
        balance = self.treasury.balance_cents()
        revenue = self.treasury.revenue_cents()
        spend = self.treasury.expense_cents()
        net_profit = revenue - spend
        margin_pct = round((net_profit / revenue) * 100.0, 1) if revenue > 0 else 0.0

        solvency = self.allocator.calculate_solvency_score()

        # Synaptic pulse intensity is high right after revenue bookings
        pulse_intensity = min(1.0, max(0.2, (revenue % 5000) / 5000.0))

        active_ventures = tuple(
            v.name for v in self.vertical_registry.list_all(active_only=True)
        )

        return PyramidTelemetry(
            timestamp=time.time(),
            total_treasury_balance_cents=balance,
            gross_revenue_cents=revenue,
            total_spend_cents=spend,
            net_profit_cents=net_profit,
            aggregate_margin_pct=margin_pct,
            active_ventures=active_ventures,
            synaptic_pulse_intensity=pulse_intensity,
            solvency_health_score=solvency,
            recent_events=tuple(self.event_log[-10:]),
        )

    def export_telemetry_json(self) -> dict[str, Any]:
        """Dumps telemetry state to disk for the 3D HUD."""
        telemetry = self.get_telemetry()
        vault_summary = self.vault.get_vault_summary()
        arbitrage_metrics = self.arbitrage_router.get_metrics()
        firewall_stats = self.firewall.get_audit_stats()
        cross_metrics = self.cross_pollinator.get_metrics()

        data = {
            "timestamp": telemetry.timestamp,
            "total_treasury_balance_dollars": telemetry.total_treasury_balance_cents / 100.0,
            "gross_revenue_dollars": telemetry.gross_revenue_cents / 100.0,
            "total_spend_dollars": telemetry.total_spend_cents / 100.0,
            "net_profit_dollars": telemetry.net_profit_cents / 100.0,
            "aggregate_margin_pct": telemetry.aggregate_margin_pct,
            "solvency_health_score": telemetry.solvency_health_score,
            "synaptic_pulse_intensity": telemetry.synaptic_pulse_intensity,
            "active_ventures": list(telemetry.active_ventures),
            "vault": vault_summary,
            "arbitrage": arbitrage_metrics,
            "security": firewall_stats,
            "cross_pollination": cross_metrics,
            "app_mesh": self.app_mesh.get_mesh_status(),
            "obelisks": {
                "north": self.vertical_stats["marketing_agency"],
                "east": self.vertical_stats["academic_studio"],
                "south": self.vertical_stats["media_localization"],
                "west": self.vertical_stats["bug_bounty"],
            },
            "recent_events": [
                {
                    "time": time.strftime("%H:%M:%S", time.localtime(e["ts"])),
                    "type": e["type"],
                    "message": e["message"],
                }
                for e in telemetry.recent_events
            ],
        }

        if self.telemetry_export_path:
            self.telemetry_export_path.parent.mkdir(parents=True, exist_ok=True)
            with open(self.telemetry_export_path, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2)

        return data

    def run_cycle(self) -> dict[str, Any]:
        """
        Executes an autonomous Pyramid cycle:
        1. Scan market radar + capture SentAient internal cross-pollinated jobs.
        2. Pre-screen through Adversarial Safety Firewall.
        3. Partition deployable capital with yield routing.
        4. Optimize compute costs via ComputeArbitrageRouter.
        5. Execute viable jobs and allocate net profits to Tax & Dividend Vault.
        6. Check and disburse milestone dividends.
        7. Export telemetry for 3D HUD & mobile alerts.
        """
        self.log_event("SCAN_START", "Scanning market radar and internal SentAient portfolio demand...")
        external_opps = self.scanner.scan_opportunities()

        # Capture SentAient internal portfolio jobs ($0 CAC)
        internal_opps = self.cross_pollinator.scan_portfolio_demand()
        all_opportunities = external_opps + internal_opps

        self.log_event(
            "SCAN_COMPLETE",
            f"Discovered {len(all_opportunities)} opportunities ({len(internal_opps)} internal $0 CAC, {len(external_opps)} external).",
        )

        # Capital allocations
        allocations = self.allocator.allocate_capital()

        executed_jobs = []
        negotiated_jobs = []

        for opp in all_opportunities:
            # 1. Adversarial Safety Firewall Pre-Screen
            desc = getattr(opp, "description", "") or (opp.raw_payload.get("title", "") if opp.raw_payload else "")
            fw_verdict = self.firewall.inspect_payload(f"{opp.title} {desc}", is_code="matrix" in opp.id)
            if not fw_verdict.allowed:
                self.log_event("FIREWALL_BLOCK", f"Neutralized threat in '{opp.title}': {fw_verdict.detected_threats}")
                continue

            # 2. Margin filter (with executive override if configured)
            min_margin = self.executive_bot.min_margin_override or 40.0
            margin_pct = opp.margin_pct if hasattr(opp, "margin_pct") else 90.0

            if not opp.viable or margin_pct < min_margin:
                proposal = self.negotiator.generate_negotiation_proposal(opp)
                negotiated_jobs.append(proposal)
                self.log_event(
                    "MARGIN_DECLINE",
                    f"Declined '{opp.title}'. Auto-generated counter-offer of ${proposal.counter_offer_cents / 100:.2f}",
                )
                continue

            # 3. Compute Arbitrage Optimization
            routing = self.arbitrage_router.route_task(
                task_type="code_synthesis" if opp.venture_type == VentureType.BUG_BOUNTY else "structured",
                token_estimate=5000,
                requires_deep_reasoning=(opp.venture_type == VentureType.BUG_BOUNTY),
                is_code_synthesis=(opp.venture_type == VentureType.BUG_BOUNTY),
            )

            # Execute viable job through appropriate engine
            self.log_event(
                "JOB_ACCEPTED",
                f"Accepted '{opp.title}' (Venture: {opp.venture_type.value}, Reward: ${opp.budget_or_reward_cents / 100:.2f})",
            )

            profit_cents = 0

            if opp.venture_type == VentureType.MEDIA_LOCALIZATION:
                payload = opp.raw_payload or {
                    "id": opp.id,
                    "title": opp.title,
                    "duration_seconds": 360,
                    "source_language": Language.EN,
                    "target_languages": [Language.ES, Language.DE],
                    "voice_tier": VoiceTier.STANDARD,
                    "budget_cents": opp.budget_or_reward_cents,
                }
                raw_targets = payload.get("target_languages", [Language.ES, Language.DE])
                target_langs = tuple(
                    lang if isinstance(lang, Language) else (Language(lang) if lang in [l.value for l in Language] else Language.ES)
                    for lang in raw_targets
                )
                source_lang = payload.get("source_language", Language.EN)
                if not isinstance(source_lang, Language):
                    source_lang = Language.EN
                vt = payload.get("voice_tier", VoiceTier.STANDARD)
                if not isinstance(vt, VoiceTier):
                    vt = VoiceTier.STANDARD

                job = MediaLocalizationJob(
                    id=payload["id"],
                    title=payload["title"],
                    source_media_url="mock://video.mp4",
                    duration_seconds=payload.get("duration_seconds", 360),
                    source_language=source_lang,
                    target_languages=target_langs,
                    voice_tier=vt,
                    budget_cents=payload["budget_cents"],
                    customer_email="creator@example.com",
                )
                res = self.localization_pipeline.process_job(job)
                profit_cents = res.realized_margin_cents
                executed_jobs.append({"id": opp.id, "venture": "media", "profit_cents": profit_cents})
                self.vertical_stats["media_localization"]["jobs"] += 1
                self.vertical_stats["media_localization"]["revenue_dollars"] += opp.budget_or_reward_cents / 100.0
                self.vertical_stats["media_localization"]["profit_dollars"] += profit_cents / 100.0
                self.log_event("JOB_DELIVERED", f"Delivered localized package for '{opp.title}'. Profit: +${profit_cents / 100:.2f}")

            elif opp.venture_type == VentureType.ACADEMIC_STUDIO:
                payload = opp.raw_payload or {
                    "id": opp.id,
                    "title": opp.title,
                    "domain": "Law & Medicine",
                    "difficulty": "advanced",
                    "source_tokens": 8000,
                    "target_exam": "General",
                    "budget_cents": opp.budget_or_reward_cents,
                    "requested_questions_count": 10,
                    "requested_flashcards_count": 20,
                }
                raw_dom = payload.get("domain", AcademicDomain.LAW)
                dom = raw_dom if isinstance(raw_dom, AcademicDomain) else AcademicDomain.LAW
                raw_diff = payload.get("difficulty", ExamDifficulty.GRADUATE)
                diff = raw_diff if isinstance(raw_diff, ExamDifficulty) else ExamDifficulty.GRADUATE

                job = EducationJob(
                    id=payload["id"],
                    title=payload["title"],
                    domain=dom,
                    difficulty=diff,
                    source_tokens=payload.get("source_tokens", 8000),
                    target_exam=payload.get("target_exam", "General"),
                    budget_cents=payload["budget_cents"],
                    customer_email="student@example.com",
                    requested_questions_count=payload.get("requested_questions_count", 10),
                    requested_flashcards_count=payload.get("requested_flashcards_count", 20),
                )
                res = self.education_pipeline.process_job(job)
                profit_cents = res.realized_margin_cents
                executed_jobs.append({"id": opp.id, "venture": "academic", "profit_cents": profit_cents})
                self.vertical_stats["academic_studio"]["jobs"] += 1
                self.vertical_stats["academic_studio"]["revenue_dollars"] += opp.budget_or_reward_cents / 100.0
                self.vertical_stats["academic_studio"]["profit_dollars"] += profit_cents / 100.0
                self.log_event("JOB_DELIVERED", f"Delivered study package for '{opp.title}'. Profit: +${profit_cents / 100:.2f}")

            elif opp.venture_type == VentureType.MARKETING_AGENCY:
                payload = opp.raw_payload or {
                    "id": opp.id,
                    "title": opp.title,
                    "campaign_type": "seo_cluster",
                    "primary_keyword_or_domain": "autonomous-conversion",
                    "requested_article_count": 5,
                    "budget_cents": opp.budget_or_reward_cents,
                }
                raw_camp = payload.get("campaign_type", CampaignType.SEO_TOPIC_CLUSTER)
                camp = raw_camp if isinstance(raw_camp, CampaignType) else CampaignType.SEO_TOPIC_CLUSTER

                job = MarketingJob(
                    id=payload["id"],
                    title=payload["title"],
                    campaign_type=camp,
                    primary_keyword_or_domain=payload.get("primary_keyword_or_domain", "autonomous-growth"),
                    requested_article_count=payload.get("requested_article_count", 5),
                    budget_cents=payload["budget_cents"],
                    customer_email="client@example.com",
                )
                res = self.marketing_pipeline.process_job(job)
                profit_cents = res.realized_margin_cents
                executed_jobs.append({"id": opp.id, "venture": "marketing", "profit_cents": profit_cents})
                self.vertical_stats["marketing_agency"]["jobs"] += 1
                self.vertical_stats["marketing_agency"]["revenue_dollars"] += opp.budget_or_reward_cents / 100.0
                self.vertical_stats["marketing_agency"]["profit_dollars"] += profit_cents / 100.0
                self.log_event("JOB_DELIVERED", f"Delivered SEO topic cluster for '{opp.title}'. Profit: +${profit_cents / 100:.2f}")

            elif opp.venture_type == VentureType.BUG_BOUNTY:
                reward = opp.budget_or_reward_cents
                cost = routing.estimated_cost_cents
                self.treasury.record("expense", cost, f"Compute spend for {opp.id} ({routing.model_name})")
                self.treasury.record("revenue", reward, f"Bounty reward payout for {opp.id}")
                profit_cents = reward - cost
                executed_jobs.append({"id": opp.id, "venture": "bounty", "profit_cents": profit_cents})
                self.vertical_stats["bug_bounty"]["jobs"] += 1
                self.vertical_stats["bug_bounty"]["revenue_dollars"] += reward / 100.0
                self.vertical_stats["bug_bounty"]["profit_dollars"] += profit_cents / 100.0
                self.log_event("JOB_DELIVERED", f"Merged PR fix for '{opp.title}'. Bounty collected: +${profit_cents / 100:.2f}")

            else:
                v_key = opp.venture_type.value if hasattr(opp.venture_type, "value") else str(opp.venture_type)
                v_def = self.vertical_registry.get(v_key)
                name = v_def.name if v_def else v_key.replace("_", " ").title()
                reward = opp.budget_or_reward_cents
                mesh_res = self.app_mesh.dispatch_job(
                    vertical_id=v_key,
                    job_id=opp.id,
                    title=opp.title,
                    budget_cents=reward,
                    payload=opp.raw_payload or {}
                )
                cost = mesh_res.compute_cost_cents
                self.treasury.record("expense", cost, f"Compute spend for {opp.id} via {mesh_res.app_id} ({routing.model_name})")
                self.treasury.record("revenue", reward, f"Service revenue for {opp.id} [{name}]")
                profit_cents = reward - cost
                executed_jobs.append({"id": opp.id, "venture": v_key, "profit_cents": profit_cents, "app_id": mesh_res.app_id})
                if v_key not in self.vertical_stats:
                    self.vertical_stats[v_key] = {"name": name, "jobs": 0, "revenue_dollars": 0.0, "profit_dollars": 0.0}
                self.vertical_stats[v_key]["jobs"] += 1
                self.vertical_stats[v_key]["revenue_dollars"] += reward / 100.0
                self.vertical_stats[v_key]["profit_dollars"] += profit_cents / 100.0
                self.log_event("JOB_DELIVERED", f"Delivered {name} package for '{opp.title}'. Profit: +${profit_cents / 100:.2f}")

            # 4. Allocate Net Profit into Segregated Vault (25% Tax Escrow, 50% Dividend Pool, 25% Growth)
            if profit_cents > 0:
                self.vault.allocate_profit(profit_cents)
                # Dispatch mobile executive alert
                self.executive_bot.format_revenue_alert(
                    job_title=opp.title,
                    venture=opp.venture_type.value,
                    reward_dollars=opp.budget_or_reward_cents / 100.0,
                    cost_dollars=(opp.budget_or_reward_cents - profit_cents) / 100.0,
                    treasury_balance_dollars=self.treasury.balance_cents() / 100.0,
                )

        # 5. Check and Disburse Milestone Dividends
        disbursements = self.vault.check_milestones_and_disburse(self.treasury.balance_cents())
        for disb in disbursements:
            self.executive_bot.format_dividend_alert(
                disbursement_id=disb.disbursement_id,
                amount_dollars=disb.amount_dollars,
                milestone_dollars=disb.milestone_trigger_dollars,
                destination=disb.destination,
            )
            self.log_event(
                "DIVIDEND_DISBURSED",
                f"Milestone ${disb.milestone_trigger_dollars:.0f} hit! Auto-disbursed ${disb.amount_dollars:.2f} dividend to {disb.destination}.",
            )

        # Update and export telemetry
        telemetry_dict = self.export_telemetry_json()

        return {
            "opportunities_scanned": len(all_opportunities),
            "executed_jobs_count": len(executed_jobs),
            "negotiated_jobs_count": len(negotiated_jobs),
            "disbursements_count": len(disbursements),
            "executed_jobs": executed_jobs,
            "telemetry": telemetry_dict,
        }
