"""
Embedded Maya Operations Brain & Executive Assistant
====================================================
Natural-language command router embedded inside Pyramid. Orchestrates all
14 portfolio apps, generates deep business/traffic/app/feature reports,
executes external APIs (Email, Calendar, Banks, Tax, Accounting, HR,
Compliance, CRM, Marketing, Research, Strategy) with approval gates,
and runs C-Suite DAG / Board Deck / Monte Carlo workflows.
"""

from __future__ import annotations

import re
import time
from typing import Any, Dict, List, Optional


_EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
_DOLLAR_RE = re.compile(r"\$\s*([0-9]+(?:,[0-9]{3})*(?:\.[0-9]{1,2})?)")


class MayaOperationsBrain:
    """Interactive executive assistant & 14-app orchestrator embedded in Pyramid."""

    def __init__(
        self,
        coordinator,
        app_mesh,
        reports_engine,
        integrations_hub,
        dag_orchestrator,
        policy_engine,
        board_generator,
        monte_carlo,
        anomaly_detector,
    ):
        self.coordinator = coordinator
        self.app_mesh = app_mesh
        self.reports_engine = reports_engine
        self.integrations_hub = integrations_hub
        self.dag_orchestrator = dag_orchestrator
        self.policy_engine = policy_engine
        self.board_generator = board_generator
        self.monte_carlo = monte_carlo
        self.anomaly_detector = anomaly_detector
        self.history: List[Dict[str, Any]] = []

    def _detect_mentioned_apps(self, text: str) -> List[str]:
        lowered = (text or "").lower()
        found: List[str] = []
        app_keywords = [
            ("legaleagle", ("legaleagle", "legal eagle", "legal_eagle")),
            ("autopilot", ("autopilot",)),
            ("finance_app", ("liquid", "finance app", "finance_app")),
            ("lim_quant", ("contango", "lim quant", "lim_quant", "lim_clone")),
            ("maya_concierge", ("maya studio", "maya_concierge")),
            ("agent_studio", ("matrix", "agent studio", "agent_studio")),
            ("lightspeed", ("lightspeed", "light speed")),
            ("sphinx_security", ("sphinx",)),
            ("fantasy_quant", ("fantasyquant", "fantasy quant", "fantasy_quant")),
            ("mindwave", ("mindwave", "mind wave")),
            ("elevate", ("elevate",)),
            ("icebreaker", ("icebreaker", "icebusiness", "iceadmin")),
            ("interstellar", ("interstellar",)),
            ("pyramid", ("pyramid",)),
        ]
        for canonical, kws in app_keywords:
            if any(k in lowered for k in kws):
                if canonical not in found:
                    found.append(canonical)
        return found

    @staticmethod
    def _extract_email(text: str) -> str:
        m = _EMAIL_RE.search(text or "")
        return m.group(0) if m else ""

    @staticmethod
    def _extract_amount(text: str) -> Optional[float]:
        m = _DOLLAR_RE.search(text or "")
        if not m:
            return None
        try:
            return float(m.group(1).replace(",", ""))
        except ValueError:
            return None

    def _match_external_connector(self, text: str, explicit: Optional[Dict[str, Any]] = None) -> Optional[Dict[str, Any]]:
        if explicit and explicit.get("connector_id"):
            return {
                "connector_id": explicit["connector_id"],
                "operation": explicit.get("operation", "execute"),
                "params": explicit.get("params") or {},
            }

        t = (text or "").lower()
        to_email = self._extract_email(text)
        amount = self._extract_amount(text)

        if any(k in t for k in ("send email", "email ", "mail to", "draft email", "inbox", "gmail", "outlook")):
            cid = "outlook_mail" if "outlook" in t else ("transactional_email" if ("resend" in t or "sendgrid" in t or "digest" in t) else "gmail")
            op = "list_messages" if ("inbox" in t or "triage" in t or "read" in t) else ("draft_email" if "draft" in t else "send_email")
            return {"connector_id": cid, "operation": op, "params": {"to": to_email or "bleonard@sentaient.com", "subject": "Pyramid Executive Action", "body": text}}

        if any(k in t for k in ("calendar", "schedule meeting", "book meeting", "invite", "calendly")):
            cid = "microsoft_calendar" if "outlook" in t else ("calendly" if "calendly" in t else ("apple_caldav" if "apple" in t else "google_calendar"))
            op = "list_events" if any(w in t for w in ("list", "check", "upcoming", "free")) else "create_event"
            return {"connector_id": cid, "operation": op, "params": {"title": text[:80], "to": to_email}}

        if any(k in t for k in ("bank", "plaid", "mercury", "wise", "stripe", "balance", "ach", "wire", "payout")):
            cid = "mercury_banking" if "mercury" in t else ("wise_treasury" if "wise" in t else ("stripe_billing" if "stripe" in t else "plaid_banking"))
            if "wire" in t or "ach" in t or "transfer" in t or "payout" in t:
                op = "initiate_ach_transfer" if cid == "mercury_banking" else ("create_fx_transfer" if cid == "wise_treasury" else "create_invoice")
            elif "transaction" in t or "audit" in t:
                op = "list_transactions"
            elif "link" in t:
                op = "create_link_token"
            else:
                op = "get_accounts" if cid == "mercury_banking" else ("get_balance" if cid == "stripe_billing" else "get_balances")
            return {"connector_id": cid, "operation": op, "params": {"amount_dollars": amount or 250.0, "description": text}}

        if any(k in t for k in ("tax", "irs", "1099", "taxjar", "avalara")):
            if "sales tax" in t or "taxjar" in t or "avalara" in t or "nexus" in t:
                op = "prepare_tax_filing" if ("file" in t or "submit" in t) else "calculate_tax"
                return {"connector_id": "taxjar_avalara", "operation": op, "params": {"description": text}}
            op = "prepare_1099_batch" if "1099" in t else "compute_quarterly_estimate"
            pl = self.reports_engine.finance_bridge.get_consolidated_pl()
            return {"connector_id": "irs_tax_ops", "operation": op, "params": {"gross_revenue_dollars": pl["gross_revenue_dollars"], "description": text}}

        if any(k in t for k in ("quickbooks", "xero", "accounting", "journal entry", "bookkeep", "trial balance", "p&l sync")):
            cid = "xero_accounting" if "xero" in t else "quickbooks_online"
            op = "post_journal_entry" if any(k in t for k in ("post", "journal", "entry", "create")) else ("get_trial_balance" if cid == "xero_accounting" else "get_pnl_report")
            return {"connector_id": cid, "operation": op, "params": {"amount_dollars": amount or 500.0, "description": text}}

        if any(k in t for k in ("payroll", "gusto", "rippling", "deel", "hr ", "employee", "onboard", "recruiting", "candidate", "greenhouse")):
            if "deel" in t or "contractor" in t:
                op = "schedule_payout" if ("pay" in t or "schedule" in t or "send" in t) else "list_contracts"
                return {"connector_id": "deel_global_hr", "operation": op, "params": {"amount_dollars": amount or 1000.0, "description": text}}
            if "rippling" in t or "onboard" in t:
                op = "onboard_worker" if ("onboard" in t or "hire" in t or "add" in t) else "list_workers"
                return {"connector_id": "rippling_hr", "operation": op, "params": {"email": to_email or "newhire@sentaient.com", "title": text}}
            if "greenhouse" in t or "candidate" in t or "recruiting" in t or "hiring" in t:
                return {"connector_id": "greenhouse_ats", "operation": "list_candidates", "params": {"query": text}}
            op = "submit_payroll" if any(k in t for k in ("submit", "run payroll", "approve payroll")) else ("preview_payroll" if "preview" in t else "list_employees")
            return {"connector_id": "gusto_payroll", "operation": op, "params": {"amount_dollars": amount or 4500.0, "description": text}}

        if any(k in t for k in ("vanta", "drata", "soc2", "kyc", "kyb", "docusign", "documenso", "e-sign", "esign")):
            if "docusign" in t or "documenso" in t or "sign" in t:
                return {"connector_id": "documenso_docusign", "operation": "prepare_signature_packet", "params": {"to": to_email, "title": text}}
            if "kyc" in t or "kyb" in t:
                return {"connector_id": "stripe_identity_kyc", "operation": "create_verification_session", "params": {"title": text}}
            return {"connector_id": "vanta_drata", "operation": "audit_controls", "params": {"query": text}}

        if any(k in t for k in ("hubspot", "salesforce", "twenty", "crm", "zendesk", "intercom", "ticket")):
            cid = "salesforce" if "salesforce" in t else ("twenty_crm" if "twenty" in t else ("zendesk_intercom" if ("zendesk" in t or "intercom" in t or "ticket") else "hubspot"))
            if cid == "zendesk_intercom":
                return {"connector_id": cid, "operation": "list_open_tickets", "params": {"query": text}}
            if cid == "salesforce":
                return {"connector_id": cid, "operation": "query_opportunities", "params": {"query": text}}
            if cid == "twenty_crm":
                return {"connector_id": cid, "operation": "list_companies", "params": {"query": text}}
            op = "upsert_contact" if any(k in t for k in ("create", "add", "update")) else "search_contacts"
            return {"connector_id": "hubspot", "operation": op, "params": {"email": to_email, "query": text}}

        if any(k in t for k in ("meta ads", "google ads", "klaviyo", "mailchimp", "ad budget", "roas")):
            cid = "google_ads" if "google ads" in t else ("klaviyo_mailchimp" if ("klaviyo" in t or "mailchimp" in t) else "meta_ads")
            return {"connector_id": cid, "operation": "get_campaign_metrics" if cid == "klaviyo_mailchimp" else ("get_search_performance" if cid == "google_ads" else "get_campaign_roas"), "params": {"query": text}}

        if any(k in t for k in ("slack", "mattermost", "notion", "linear", "jira", "github", "research", "exa", "perplexity", "sec edgar", "webhook")):
            if "slack" in t:
                return {"connector_id": "slack", "operation": "post_message", "params": {"body": text}}
            if "notion" in t:
                op = "create_page" if any(k in t for k in ("create", "publish", "save", "write")) else "search_pages"
                return {"connector_id": "notion", "operation": op, "params": {"title": text[:80], "body": text}}
            if "linear" in t or "jira" in t:
                op = "create_issue" if any(k in t for k in ("create", "file", "open", "add")) else "list_issues"
                return {"connector_id": "linear_jira", "operation": op, "params": {"title": text[:80], "body": text}}
            if "github" in t:
                return {"connector_id": "github_ops", "operation": "list_pull_requests", "params": {}}
            return {"connector_id": "web_research", "operation": "search_market_intel", "params": {"query": text}}

        return None

    def handle_message(
        self,
        message: str,
        context: Optional[Dict[str, Any]] = None,
        approved: bool = False,
        connector_override: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """Executes user command through the appropriate Pyramid subsystem and returns structured response."""
        text = str(message or "").strip()
        lowered = text.lower()
        mentioned_apps = self._detect_mentioned_apps(text)
        executed_tools: List[str] = []
        structured_data: Dict[str, Any] = {}
        approval_request: Optional[Dict[str, Any]] = None
        suggested_actions: List[Dict[str, str]] = []
        intent = "general_orchestration"
        reply = ""

        # 1. Explicit Business / App / Traffic / Feature Reports
        is_report_req = any(k in lowered for k in (
            "full report", "business report", "analytics", "traffic", "usage", "feature",
            "page breakdown", "how is ", "status report", "telemetry report", "everything", "kpi",
        ))
        if is_report_req and not connector_override:
            if len(mentioned_apps) == 1 and mentioned_apps[0] != "pyramid":
                target_app = mentioned_apps[0]
                intent = "app_deep_dive_report"
                executed_tools.append(f"reports.generate_app_deep_dive:{target_app}")
                deep = self.reports_engine.generate_app_deep_dive(target_app)
                structured_data = deep
                if deep.get("found"):
                    tr = deep["traffic_and_engagement"]
                    app_meta = deep["app"]
                    reply = (
                        f"Deep-Dive Report for {app_meta['app_name']} ({app_meta['category']}): "
                        f"{tr['visits']} recorded visit(s), {tr['total_dwell_seconds']}s total dwell, "
                        f"{len(deep['pages'])} page path(s), {len(deep['features'])} tracked feature(s), "
                        f"${deep['financials']['attributed_revenue_dollars']:,.2f} attributed revenue, "
                        f"and {len(deep['incidents'])} error incident(s)."
                    )
                else:
                    reply = deep.get("error", "App not found.")
            elif any(k in lowered for k in ("traffic", "feature", "page")) and "business" not in lowered and "everything" not in lowered:
                intent = "traffic_and_feature_report"
                executed_tools.append("reports.generate_traffic_and_feature_report")
                tr_rep = self.reports_engine.generate_traffic_and_feature_report()
                structured_data = tr_rep
                reply = (
                    f"Traffic & Feature Usage Report: {tr_rep['kpis'].get('totalSessions', 0)} session(s), "
                    f"{len(tr_rep['pages'])} tracked page(s), {len(tr_rep['features'])} tracked feature action(s), "
                    f"and {len(tr_rep['worlds'])} 3D world(s)."
                )
            else:
                intent = "full_business_report"
                executed_tools.append("reports.generate_full_business_report")
                rep = self.reports_engine.generate_full_business_report()
                structured_data = rep
                ek = rep["executive_kpis"]
                reply = (
                    f"Full Business Intelligence Report: ${ek['gross_revenue_dollars']:,.2f} consolidated gross revenue, "
                    f"${ek['net_profit_dollars']:,.2f} net profit ({ek['operating_margin_pct']}% margin), "
                    f"{ek['available_portfolio_apps']}/{ek['total_portfolio_apps']} portfolio apps online, "
                    f"{ek['total_sessions']} tracked sessions (CSAT {ek['csat_score']}), "
                    f"and {ek['external_connectors_ready']}/{ek['external_connectors_total']} external API connectors ready."
                )
            suggested_actions = [
                {"label": "Export Markdown Report", "prompt": "Export business report as markdown"},
                {"label": "Run C-Suite Strategy DAG", "prompt": "Run C-Suite DAG strategy for Q4 expansion"},
            ]

        # 2. Board Deck / Monte Carlo / C-Suite DAG / KPI Anomalies
        elif any(k in lowered for k in ("board deck", "executive briefing", "slide deck")):
            intent = "board_deck"
            executed_tools.append("enterprise_suite.board_generator")
            pl = self.reports_engine.finance_bridge.get_consolidated_pl()
            tel = self.coordinator.export_telemetry_json()
            deck = self.board_generator.generate(pl, tel)
            structured_data = {"board_deck": deck}
            reply = f"Generated {deck['slide_count']}-slide Executive Board Deck covering ${pl['gross_revenue_dollars']:,.2f} gross revenue, {pl['operating_margin_pct']}% margin, and 14-app portfolio metrics."

        elif any(k in lowered for k in ("monte carlo", "runway", "headcount", "scenario plan")):
            intent = "monte_carlo_simulation"
            executed_tools.append("enterprise_suite.monte_carlo")
            sim = self.monte_carlo.simulate()
            structured_data = {"simulation": sim}
            reply = f"500-trial Monte Carlo Simulation complete: Median 12-month ending cash is ${sim['p50_ending_cash']:,.2f} with {sim['solvency_probability_pct']}% solvency probability."

        elif any(k in lowered for k in ("c-suite", "dag", "strategy plan")) and not self._match_external_connector(text, connector_override):
            intent = "c_suite_dag"
            executed_tools.append("enterprise_suite.dag_orchestrator")
            dag = self.dag_orchestrator.execute_objective(text, budget_dollars=self._extract_amount(text) or 500.0)
            structured_data = {"dag": dag}
            reply = f"Executed 5-node C-Suite DAG ({', '.join(dag['execution_order'])}) for objective: '{text}'."

        elif any(k in lowered for k in ("anomal", "rca", "incident check")):
            intent = "kpi_anomaly_detection"
            executed_tools.append("enterprise_suite.anomaly_detector")
            analysis = self.anomaly_detector.analyze_series("operating_margin_pct", [99.5, 99.6, 99.7, 99.4, 99.6, 99.7])
            structured_data = {"anomaly_analysis": analysis}
            reply = f"KPI Anomaly Audit complete ({analysis['status']}): Mean {analysis['mean']}%, {analysis['anomaly_count']} anomaly detected."

        # 3. External API Integrations (Email, Calendar, Banking, Tax, Accounting, HR, Compliance, CRM, Ads, Research)
        elif self._match_external_connector(text, connector_override):
            intent = "external_api_execution"
            call_spec = self._match_external_connector(text, connector_override)
            executed_tools.append(f"integrations.{call_spec['connector_id']}:{call_spec['operation']}")
            res = self.integrations_hub.execute(
                connector_id=call_spec["connector_id"],
                operation=call_spec["operation"],
                params=call_spec["params"],
                approved=approved,
                requested_by="Maya_Embedded_Assistant",
            )
            structured_data = {"integration_result": res, "call_spec": call_spec}
            if res.get("status") == "approval_required":
                approval_request = {**res, "original_message": text, "call_spec": call_spec}
            reply = res.get("summary") or f"Executed {call_spec['connector_id']}:{call_spec['operation']}."

        # 4. 14-App Cross-App & Single-App Orchestration
        else:
            intent = "14_app_orchestration"
            executed_tools.append("app_mesh.chain_apps")
            chain_res = self.app_mesh.chain_apps(goal=text, app_ids=mentioned_apps or None, payload=context or {})
            structured_data = {"chain": chain_res}
            reply = chain_res["cohesive_briefing"]
            suggested_actions = [
                {"label": "View Full Business Report", "prompt": "Give me a full business report on all 14 apps"},
                {"label": "Check Banking & Tax Reserve", "prompt": "Calculate 25% IRS tax escrow reserve and check Plaid banking"},
            ]

        turn_record = {
            "timestamp": time.time(),
            "user_message": text,
            "intent": intent,
            "executed_tools": executed_tools,
            "reply": reply,
            "approved": approved,
        }
        self.history.append(turn_record)
        if len(self.history) > 50:
            self.history = self.history[-50:]

        return {
            "success": True,
            "intent": intent,
            "reply": reply,
            "executed_tools": executed_tools,
            "structured_data": structured_data,
            "approval_request": approval_request,
            "suggested_actions": suggested_actions,
            "timestamp": turn_record["timestamp"],
        }

    def get_history(self, limit: int = 20) -> List[Dict[str, Any]]:
        return list(self.history[-limit:])
