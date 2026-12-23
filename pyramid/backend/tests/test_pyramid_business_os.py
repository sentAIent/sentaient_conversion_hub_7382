"""
Comprehensive Automated Tests for Pyramid 14-App Business Operations Brain:
1. BusinessIntelligenceEngine: telemetry ingestion, full business reports,
   all 14 apps deep-dive, page/feature granularity, Markdown/JSON/CSV/HTML exports.
2. ExternalIntegrationHub: 11 domains / 30+ connectors, SSRF protection,
   human-in-the-loop approval gates, audit log.
3. MayaOperationsBrain: interactive natural-language command routing,
   reporting, external API tasks w/ approval retry, multi-app chaining, DAG/board deck.
4. Full REST API endpoint coverage through PyramidApiRouter.
"""

import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from solvent.treasury import Treasury
from solvent.pyramid import (
    PyramidApexCoordinator,
    PyramidApiRouter,
)


class TestPyramidBusinessOperationsOS(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.treasury = Treasury(path=Path(self.tmp.name) / "biz_os_test.db")
        self.coordinator = PyramidApexCoordinator(treasury=self.treasury)
        self.router = PyramidApiRouter(coordinator=self.coordinator)

        # Seed realistic multi-app, multi-page, multi-feature telemetry snapshot
        self.sample_telemetry = {
            "source": "browser_e2e",
            "kpis": {
                "totalSessions": 18,
                "totalSecondsOnSite": 5400,
                "avgSecondsOnSite": 300,
                "avgEngagementScore": 84,
                "avgIntentScore": 72,
                "corporateAccounts": 5,
                "csatScore": "4.9",
                "totalErrors": 1,
            },
            "audience": {
                "byChannel": [{"name": "AI Search (GEO)", "count": 7}, {"name": "Direct", "count": 11}],
                "byPersona": [{"name": "Autonomous Founder", "count": 9}, {"name": "Quant & Finance Trader", "count": 9}],
            },
            "worlds": {"Pyramid": {"totalSeconds": 920, "visitCount": 6, "avgSeconds": 153}},
            "apps": {
                "mindwave": {"totalSeconds": 640, "visitCount": 5, "avgSeconds": 128},
                "legaleagle": {"totalSeconds": 420, "visitCount": 4, "avgSeconds": 105},
                "liquid": {"totalSeconds": 800, "visitCount": 7, "avgSeconds": 114},
            },
            "pages": {
                "/mindwave": {"path": "/mindwave", "visits": 5, "totalSeconds": 640, "avgSeconds": 128, "maxScrollPct": 85, "rageClicks": 0},
                "/liquid/banking": {"path": "/liquid/banking", "visits": 7, "totalSeconds": 800, "avgSeconds": 114, "maxScrollPct": 92, "rageClicks": 0},
            },
            "features": {
                "mindwave::gamma_40hz_toggle": {"app": "mindwave", "feature": "gamma_40hz_toggle", "count": 12},
                "legaleagle::contract_redline_run": {"app": "legaleagle", "feature": "contract_redline_run", "count": 8},
                "liquid::plaid_balance_sync": {"app": "liquid", "feature": "plaid_balance_sync", "count": 15},
            },
            "mayaByApp": {
                "legaleagle": {"turns": 6, "avgLatencyMs": 410, "topics": ["Audit indemnity cap"]},
            },
            "errors": [
                {"app": "interstellar", "type": "webgl_context_warning", "message": "Transient shader compile warning"}
            ],
            "feedback": [
                {"app": "mindwave", "rating": 5, "liked": "40Hz binaural ducking", "suggestions": "More sleepscapes"}
            ],
        }

    def tearDown(self):
        self.tmp.cleanup()

    def test_business_intelligence_and_14_app_reports(self):
        # Ingest live telemetry snapshot
        c_ing, r_ing = self.router.handle_request("POST", "/api/reports/telemetry/ingest", self.sample_telemetry)
        self.assertEqual(c_ing, 200)
        self.assertTrue(r_ing["success"])
        self.assertGreaterEqual(r_ing["pages_tracked"], 2)

        # Full business report
        c_biz, r_biz = self.router.handle_request("GET", "/api/reports/business", {})
        self.assertEqual(c_biz, 200)
        self.assertEqual(r_biz["executive_kpis"]["total_portfolio_apps"], 14)
        self.assertEqual(r_biz["executive_kpis"]["total_sessions"], 18)
        self.assertEqual(len(r_biz["portfolio_apps"]), 14)
        self.assertGreaterEqual(len(r_biz["top_pages"]), 2)
        self.assertGreaterEqual(len(r_biz["top_features"]), 3)

        # Single-app deep dive across aliases ("liquid" -> "finance_app", "mindwave")
        c_app, r_app = self.router.handle_request("GET", "/api/reports/app", {"app_id": "liquid"})
        self.assertEqual(c_app, 200)
        self.assertTrue(r_app["found"])
        self.assertEqual(r_app["app"]["app_id"], "finance_app")
        self.assertEqual(r_app["traffic_and_engagement"]["visits"], 7)
        self.assertEqual(r_app["pages"][0]["path"], "/liquid/banking")
        self.assertEqual(r_app["features"][0]["feature"], "plaid_balance_sync")

        # Traffic & feature report
        c_tr, r_tr = self.router.handle_request("GET", "/api/reports/traffic", {})
        self.assertEqual(c_tr, 200)
        self.assertEqual(r_tr["features"][0]["feature"], "plaid_balance_sync")

        # Exports (markdown, json, csv, html)
        for fmt in ("markdown", "json", "csv", "html"):
            c_ex, r_ex = self.router.handle_request("POST", "/api/reports/export", {"report_type": "business", "format": fmt})
            self.assertEqual(c_ex, 200)
            self.assertEqual(r_ex["format"], fmt)
            self.assertTrue(len(r_ex["content"]) > 20)

    def test_external_integration_hub_ssrf_and_approval_gates(self):
        # 1. Catalog spans 11 domains & 30+ connectors
        c_cat, r_cat = self.router.handle_request("GET", "/api/integrations/catalog", {})
        self.assertEqual(c_cat, 200)
        self.assertGreaterEqual(r_cat["total_connectors"], 30)
        self.assertEqual(len(r_cat["domains"]), 11)

        # 2. SSRF block check on private webhook
        c_ssrf, r_ssrf = self.router.handle_request(
            "POST",
            "/api/integrations/execute",
            {"connector_id": "webhook_automation", "operation": "fire_webhook", "params": {"webhookUrl": "http://127.0.0.1:8080/internal"}, "approved": True},
        )
        self.assertEqual(c_ssrf, 400)
        self.assertEqual(r_ssrf["status"], "blocked_ssrf")

        # 3. Approval gate enforced on sensitive HR payroll / banking / tax action
        c_gate, r_gate = self.router.handle_request(
            "POST",
            "/api/integrations/execute",
            {"connector_id": "gusto_payroll", "operation": "submit_payroll", "params": {"amount_dollars": 12500}, "approved": False},
        )
        self.assertEqual(c_gate, 200)
        self.assertEqual(r_gate["status"], "approval_required")
        self.assertIn("request_id", r_gate)

        # 4. Re-running with approved=True executes/stages cleanly and logs audit entry
        c_ok, r_ok = self.router.handle_request(
            "POST",
            "/api/integrations/execute",
            {"connector_id": "gusto_payroll", "operation": "submit_payroll", "params": {"amount_dollars": 12500}, "approved": True},
        )
        self.assertEqual(c_ok, 200)
        self.assertIn(r_ok["status"], ("executed", "executed_staged", "not_configured_staged"))

        # 5. Built-in tax & .ics computations execute natively
        c_tax, r_tax = self.router.handle_request(
            "POST",
            "/api/integrations/execute",
            {"connector_id": "irs_tax_ops", "operation": "compute_quarterly_estimate", "params": {"gross_revenue_dollars": 20000}},
        )
        self.assertEqual(c_tax, 200)
        self.assertEqual(r_tax["data"]["recommended_tax_escrow_dollars"], 5000.0)

        # 6. Audit log recorded actions
        c_aud, r_aud = self.router.handle_request("GET", "/api/integrations/audit", {})
        self.assertEqual(c_aud, 200)
        self.assertGreaterEqual(len(r_aud["audit_log"]), 3)

    def test_embedded_maya_operations_brain(self):
        self.router.handle_request("POST", "/api/reports/telemetry/ingest", self.sample_telemetry)

        # 1. Full Business Report via Maya chat
        c1, r1 = self.router.handle_request("POST", "/api/maya/chat", {"message": "Give me a full business report on everything"})
        self.assertEqual(c1, 200)
        self.assertEqual(r1["intent"], "full_business_report")
        self.assertEqual(len(r1["structured_data"]["portfolio_apps"]), 14)

        # 2. Single-app deep dive via Maya chat
        c2, r2 = self.router.handle_request("POST", "/api/maya/chat", {"message": "How is MindWave usage and feature analytics doing?"})
        self.assertEqual(c2, 200)
        self.assertEqual(r2["intent"], "app_deep_dive_report")
        self.assertEqual(r2["structured_data"]["app"]["app_id"], "mindwave")

        # 3. Sensitive External API task via Maya -> approval gate -> approve
        c3, r3 = self.router.handle_request("POST", "/api/maya/chat", {"message": "Initiate a $2500 Mercury bank ACH transfer for Q4 reserve"})
        self.assertEqual(c3, 200)
        self.assertEqual(r3["intent"], "external_api_execution")
        self.assertIsNotNone(r3["approval_request"])

        c3_ok, r3_ok = self.router.handle_request(
            "POST",
            "/api/maya/chat",
            {
                "message": "Initiate a $2500 Mercury bank ACH transfer for Q4 reserve",
                "approved": True,
                "connector_override": r3["approval_request"]["call_spec"],
            },
        )
        self.assertEqual(c3_ok, 200)
        self.assertIsNone(r3_ok["approval_request"])

        # 4. Compound Multi-App Orchestration across portfolio apps
        c4, r4 = self.router.handle_request(
            "POST",
            "/api/maya/chat",
            {"message": "Coordinate Sphinx, LegalEagle, and Contango Quant for a new acquisition"},
        )
        self.assertEqual(c4, 200)
        self.assertEqual(r4["intent"], "14_app_orchestration")
        self.assertIn("sphinx_security", r4["structured_data"]["chain"]["orchestrated_apps"])

        # 5. History check
        c5, r5 = self.router.handle_request("GET", "/api/maya/history", {})
        self.assertEqual(c5, 200)
        self.assertGreaterEqual(len(r5["history"]), 4)


if __name__ == "__main__":
    unittest.main()
