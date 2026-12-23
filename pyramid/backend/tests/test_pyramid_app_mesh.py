"""
Unit & integration tests for SentAient Native App Interoperability Mesh:
App Discovery, LegalEagle, Autopilot, Finance App, Lim Quant Engine,
Maya 3D Avatar Concierge, Agent Studio, MindWave, Sphinx Security,
and REST Mesh Endpoints.
"""

import sys
import tempfile
import unittest
from pathlib import Path

# Ensure scratch/solvent-agent is on sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from solvent.pyramid import (
    Opportunity,
    OpportunitySource,
    PyramidApexCoordinator,
    PyramidApiRouter,
    SentAientAppMesh,
    VentureType,
)
from solvent.treasury import Treasury


class TestSentAientAppMesh(unittest.TestCase):
    def setUp(self):
        self.mesh = SentAientAppMesh()

    def test_discover_fourteen_native_apps(self):
        status = self.mesh.get_mesh_status()
        self.assertEqual(status["total_connected_apps"], 14)
        apps = status["apps"]

        expected_ids = [
            "legaleagle", "autopilot", "finance_app", "lim_quant", "maya_concierge",
            "agent_studio", "lightspeed", "sphinx_security", "fantasy_quant",
            "mindwave", "elevate", "icebreaker", "interstellar", "pyramid",
        ]
        for aid in expected_ids:
            self.assertIn(aid, apps, f"Missing canonical app: {aid}")

        # Verify alias resolution backward compatibility
        self.assertEqual(self.mesh.resolve_app_id("comprehensive_analytics"), "pyramid")
        self.assertEqual(self.mesh.resolve_app_id("liquid"), "finance_app")
        self.assertEqual(self.mesh.resolve_app_id("contango"), "lim_quant")
        self.assertEqual(self.mesh.resolve_app_id("fantasy"), "fantasy_quant")
        self.assertEqual(self.mesh.apps["legaleagle"].app_name, "SentAient LegalEagle")
        self.assertIn("contract_redline", self.mesh.apps["legaleagle"].capabilities)

    def test_dispatch_to_newly_added_apps_and_chaining(self):
        for v_id, expected_app in [
            ("lightspeed", "lightspeed"),
            ("fantasy_quant", "fantasy_quant"),
            ("elevate", "elevate"),
            ("icebreaker", "icebreaker"),
            ("interstellar", "interstellar"),
            ("pyramid", "pyramid"),
        ]:
            res = self.mesh.dispatch_job(v_id, f"job_{expected_app}", f"Run {expected_app} task", 12000, {})
            self.assertTrue(res.success)
            self.assertEqual(res.app_id, expected_app)

        chain = self.mesh.chain_apps("Run LegalEagle contract check, Liquid tax reconciliation, and Autopilot SEO launch")
        self.assertTrue(chain["success"])
        self.assertIn("legaleagle", chain["orchestrated_apps"])
        self.assertIn("finance_app", chain["orchestrated_apps"])
        self.assertIn("autopilot", chain["orchestrated_apps"])

    def test_dispatch_to_legaleagle(self):
        res = self.mesh.dispatch_job(
            vertical_id="legal_compliance",
            job_id="job_legal_99",
            title="Enterprise MSA Contract Audit",
            budget_cents=17500,
            payload={"contract_type": "Vendor Master Services Agreement"}
        )
        self.assertTrue(res.success)
        self.assertEqual(res.app_id, "legaleagle")
        self.assertIn("LegalEagle", res.deliverable_title)
        self.assertIn("SentAient_LegalEagle", res.native_signature)
        self.assertIn("redlines_applied", res.deliverable_payload)
        self.assertEqual(self.mesh.apps["legaleagle"].total_jobs_dispatched, 1)

    def test_dispatch_to_autopilot_marketing(self):
        res = self.mesh.dispatch_job(
            vertical_id="marketing_agency",
            job_id="job_mkt_99",
            title="SaaS Conversion Funnel Growth",
            budget_cents=18000,
            payload={"keywords": ["ai agents", "autonomous finance"]}
        )
        self.assertTrue(res.success)
        self.assertEqual(res.app_id, "autopilot")
        self.assertIn("Autopilot", res.deliverable_title)
        self.assertIn("SentAient_Autopilot", res.native_signature)
        self.assertIn("remotion_video_script", res.deliverable_payload["generated_assets"])

    def test_dispatch_to_lim_quant(self):
        res = self.mesh.dispatch_job(
            vertical_id="quant_finance",
            job_id="job_quant_99",
            title="Contango VIX Term Structure Arbitrage",
            budget_cents=25000,
            payload={"symbol": "^VIX"}
        )
        self.assertTrue(res.success)
        self.assertEqual(res.app_id, "lim_quant")
        self.assertIn("Lim Quant", res.deliverable_title)
        self.assertIn("SentAient_Lim_Institutional_Quant", res.native_signature)
        self.assertIn("contango_regime", res.deliverable_payload)

    def test_dispatch_to_maya_concierge(self):
        res = self.mesh.dispatch_job(
            vertical_id="sales_outreach",
            job_id="job_sales_99",
            title="High-Ticket Enterprise Demo Qualification",
            budget_cents=14000,
            payload={"campaign": "B2B SaaS"}
        )
        self.assertTrue(res.success)
        self.assertEqual(res.app_id, "maya_concierge")
        self.assertIn("Maya", res.deliverable_title)
        self.assertIn("SentAient_Maya", res.native_signature)
        self.assertIn("high_intent_buyers", res.deliverable_payload)

    def test_dispatch_to_mindwave(self):
        res = self.mesh.dispatch_job(
            vertical_id="wellness_mindwave",
            job_id="job_mind_99",
            title="Deep Work Gamma 40Hz Audio Session",
            budget_cents=8000,
            payload={"frequency": "Gamma 40Hz"}
        )
        self.assertTrue(res.success)
        self.assertEqual(res.app_id, "mindwave")
        self.assertIn("MindWave", res.deliverable_title)
        self.assertIn("SentAient_MindWave", res.native_signature)
        self.assertEqual(res.deliverable_payload["carrier_frequency"], "432 Hz Solfeggio Harmonic")

    def test_dispatch_to_sphinx_security(self):
        res = self.mesh.dispatch_job(
            vertical_id="cybersecurity_audit",
            job_id="job_sec_99",
            title="AST Vulnerability and Prompt Injection Scan",
            budget_cents=35000,
            payload={"target": "api_gateway"}
        )
        self.assertTrue(res.success)
        self.assertEqual(res.app_id, "sphinx_security")
        self.assertIn("Sphinx", res.deliverable_title)
        self.assertIn("SentAient_Sphinx", res.native_signature)
        self.assertEqual(res.deliverable_payload["prompt_injection_firewall"], "ACTIVE_AND_ARMED")


class TestCoordinatorAppMeshIntegration(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.temp_dir.name) / "mesh_test.db"
        self.treasury = Treasury(path=self.db_path)
        self.coordinator = PyramidApexCoordinator(treasury=self.treasury)

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_coordinator_routes_legal_through_app_mesh(self):
        opp = Opportunity(
            id="mesh_job_legal",
            venture_type=VentureType.LEGAL_COMPLIANCE,
            source=OpportunitySource.B2B_SAAS,
            title="Audit International Master Services Agreement",
            budget_or_reward_cents=17500,
            estimated_cost_cents=50,
            estimated_margin_pct=99.7,
            viable=True,
            priority_score=1.0,
            raw_payload={"contract_type": "International Commercial Agreement"}
        )
        self.coordinator.scanner.injected_opportunities = [opp]
        res = self.coordinator.run_cycle()
        self.assertGreaterEqual(res["executed_jobs_count"], 1)

        # Confirm dispatch incremented in mesh
        legaleagle = self.coordinator.app_mesh.apps["legaleagle"]
        self.assertGreaterEqual(legaleagle.total_jobs_dispatched, 1)

    def test_telemetry_exports_mesh_status(self):
        telemetry = self.coordinator.export_telemetry_json()
        self.assertIn("app_mesh", telemetry)
        mesh = telemetry["app_mesh"]
        self.assertEqual(mesh["total_connected_apps"], 14)
        self.assertIn("legaleagle", mesh["apps"])
        self.assertIn("lim_quant", mesh["apps"])
        self.assertIn("maya_concierge", mesh["apps"])


class TestApiRouterAppMeshEndpoints(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.temp_dir.name) / "mesh_api_test.db"
        self.treasury = Treasury(path=self.db_path)
        self.coordinator = PyramidApexCoordinator(treasury=self.treasury)
        self.router = PyramidApiRouter(coordinator=self.coordinator)

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_mesh_status_endpoint(self):
        status, resp = self.router.handle_request("GET", "/api/mesh/status", {})
        self.assertEqual(status, 200)
        self.assertTrue(resp["success"])
        self.assertEqual(resp["mesh"]["total_connected_apps"], 14)

    def test_mesh_dispatch_endpoint(self):
        body = {
            "vertical_id": "quant_arbitrage",
            "title": "Quant Alpha Model Run",
            "budget_dollars": 120.0
        }
        status, resp = self.router.handle_request("POST", "/api/mesh/dispatch", body)
        self.assertEqual(status, 200)
        self.assertTrue(resp["success"])
        self.assertEqual(resp["result"]["app_id"], "lim_quant")
        self.assertIn("SentAient_Lim_Institutional_Quant", resp["result"]["native_signature"])


if __name__ == "__main__":
    unittest.main()
