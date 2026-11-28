"""
Unit Tests for Pyramid Apex Expansion (Phase 8)
==============================================
Validates:
1. DaemonOrchestrator: service supervision, health probes, self-healing restarts.
2. FinanceAppBridge: double-entry ledger integrity, consolidated P&L, 13-week forecast.
3. AcquisitionFlywheel: cross-sell bundles, referral link generation, conversion attribution, proposal synthesis.
4. PyramidApiRouter: expansion endpoints (/api/orchestrator/*, /api/finance/*, /api/flywheel/*).
"""

import unittest
import time
import tempfile
from pathlib import Path
from solvent.treasury import Treasury
from solvent.pyramid.orchestrator import DaemonOrchestrator, ServiceSpec
from solvent.pyramid.finance_bridge import FinanceAppBridge, LedgerEntry
from solvent.pyramid.flywheel import AcquisitionFlywheel
from solvent.pyramid.coordinator import PyramidApexCoordinator
from solvent.pyramid.server import PyramidApiRouter


class TestPyramidExpansion(unittest.TestCase):

    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.temp_dir.name) / "expansion_treasury.db"
        self.treasury = Treasury(path=self.db_path)
        self.orchestrator = DaemonOrchestrator()
        self.finance_bridge = FinanceAppBridge()
        self.flywheel = AcquisitionFlywheel()
        self.coordinator = PyramidApexCoordinator(treasury=self.treasury)
        self.router = PyramidApiRouter(self.coordinator)

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_daemon_orchestrator_initialization_and_telemetry(self):
        telemetry = self.orchestrator.get_fleet_telemetry()
        self.assertGreaterEqual(telemetry["total_services"], 5)
        service_ids = [s["service_id"] for s in telemetry["fleet"]]
        self.assertIn("lim_quant_backend", service_ids)
        self.assertIn("icebreaker_api", service_ids)
        self.assertIn("autopilot_worker", service_ids)

    def test_daemon_orchestrator_start_and_health_check(self):
        res = self.orchestrator.start_service("lim_quant_backend", dry_run=True)
        self.assertTrue(res["success"])
        self.assertIn("pid", res)

        health = self.orchestrator.health_check("lim_quant_backend")
        self.assertTrue(health["healthy"])
        self.assertIn(health["status"], ("RUNNING", "HEALTHY"))

    def test_daemon_orchestrator_self_healing_restart(self):
        # Force a service into UNHEALTHY state
        state = self.orchestrator.services["autopilot_worker"]
        state.status = "UNHEALTHY"
        restarted = self.orchestrator.restart_crashed_services()
        self.assertIn("autopilot_worker", restarted)
        self.assertEqual(state.restarts, 1)

    def test_finance_bridge_double_entry_recording(self):
        rev_entry = self.finance_bridge.record_job_revenue(
            order_id="ORD-TEST-1",
            app_id="legaleagle",
            gross_dollars=250.0,
            description="NDA rapid redline"
        )
        self.assertEqual(rev_entry.amount_cents, 25000)
        self.assertEqual(rev_entry.credit_account, "Revenue:LEGALEAGLE")
        self.assertTrue(len(rev_entry.entry_hash) > 0)

        exp_entry = self.finance_bridge.record_compute_expense(
            order_id="ORD-TEST-1",
            app_id="legaleagle",
            expense_dollars=0.45,
            compute_model="gpt-4o-mini"
        )
        self.assertEqual(exp_entry.amount_cents, 45)
        self.assertEqual(exp_entry.debit_account, "Expense:Compute_LLM")

    def test_finance_bridge_consolidated_pl(self):
        pl = self.finance_bridge.get_consolidated_pl()
        self.assertIn("gross_revenue_dollars", pl)
        self.assertIn("net_profit_dollars", pl)
        self.assertIn("operating_margin_pct", pl)
        self.assertIn("revenue_by_app", pl)
        self.assertGreater(pl["gross_revenue_dollars"], 0)
        self.assertGreater(pl["operating_margin_pct"], 80.0)

    def test_finance_bridge_13_week_cash_flow(self):
        forecast = self.finance_bridge.get_13_week_cash_flow()
        self.assertEqual(len(forecast), 13)
        self.assertEqual(forecast[0]["week_number"], 1)
        self.assertEqual(forecast[12]["week_number"], 13)
        self.assertGreater(forecast[12]["ending_cash_balance"], 10000.0)

    def test_acquisition_flywheel_bundles(self):
        bundles = self.flywheel.bundles
        self.assertIn("startup_fortress", bundles)
        self.assertIn("quant_treasury_shield", bundles)
        self.assertIn("executive_longevity_flow", bundles)
        
        b = bundles["startup_fortress"]
        self.assertGreater(b.bundle_price_dollars, 0)
        self.assertLess(b.bundle_price_dollars, b.individual_total_dollars)
        self.assertGreater(b.savings_pct, 15.0)

    def test_acquisition_flywheel_referral_and_attribution(self):
        ref = self.flywheel.generate_referral_link("autopilot", "legaleagle", "launch_promo")
        self.assertTrue(ref.code.startswith("REF-"))
        
        # Click
        clicked = self.flywheel.record_referral_click(ref.code)
        self.assertTrue(clicked)
        self.assertEqual(ref.clicks, 1)

        # Conversion
        attr = self.flywheel.record_referral_conversion(ref.code, 400.0)
        self.assertIsNotNone(attr)
        self.assertEqual(attr["commission_earned"], 60.0)
        self.assertEqual(ref.conversions, 1)

    def test_acquisition_flywheel_lead_proposal(self):
        prop = self.flywheel.generate_proposal_for_lead(
            client_name="Acme Corp",
            client_needs="Need full legal review and security penetration audit",
            budget_dollars=700.0
        )
        self.assertEqual(prop["client_name"], "Acme Corp")
        self.assertEqual(prop["bundle_id"], "startup_fortress")
        self.assertIn("instant_checkout_url", prop)

    def test_server_expansion_endpoints(self):
        # 1. Orchestrator status
        status, resp = self.router.handle_request("GET", "/api/orchestrator/status", {})
        self.assertEqual(status, 200)
        self.assertTrue(resp["success"])
        self.assertIn("telemetry", resp)

        # 2. Finance consolidated P&L
        status, resp = self.router.handle_request("GET", "/api/finance/consolidated_pl", {})
        self.assertEqual(status, 200)
        self.assertTrue(resp["success"])
        self.assertIn("pl", resp)

        # 3. Finance 13-week cash flow
        status, resp = self.router.handle_request("GET", "/api/finance/cash_flow", {})
        self.assertEqual(status, 200)
        self.assertTrue(resp["success"])
        self.assertEqual(len(resp["cash_flow_forecast"]), 13)

        # 4. Flywheel bundles
        status, resp = self.router.handle_request("GET", "/api/flywheel/bundles", {})
        self.assertEqual(status, 200)
        self.assertTrue(resp["success"])
        self.assertGreaterEqual(len(resp["bundles"]), 3)

        # 5. Flywheel lead proposal
        status, resp = self.router.handle_request("POST", "/api/flywheel/lead_proposal", {
            "client_name": "Globex",
            "client_needs": "Quant portfolio yield and tax loss harvesting"
        })
        self.assertEqual(status, 200)
        self.assertTrue(resp["success"])
        self.assertEqual(resp["proposal"]["bundle_id"], "quant_treasury_shield")


if __name__ == "__main__":
    unittest.main()
