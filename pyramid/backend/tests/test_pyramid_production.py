"""
Production unit & integration tests for Pyramid enterprise & consumer subsystems:
Dual-Auditor Consensus, Ephemeral Sandbox, Dispute Defense Vault, Audience Modes, and API Router.
"""

import sys
import tempfile
import unittest
from pathlib import Path

# Ensure scratch/solvent-agent is on sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from solvent.pyramid import (
    AudienceModeManager,
    AuditStatus,
    ConsumerRiskProfile,
    DisputeDefenseVault,
    DualAuditorConsensus,
    EnterpriseRole,
    EphemeralSandbox,
    PyramidApexCoordinator,
    PyramidApiRouter,
)
from solvent.treasury import Treasury


class TestDualAuditorConsensus(unittest.TestCase):
    def setUp(self):
        self.auditor = DualAuditorConsensus()

    def test_code_audit_passes_valid_diff(self):
        code_diff = "def calculate_margin(revenue, cost):\n    return ((revenue - cost) / revenue) * 100.0\n"
        cert = self.auditor.audit_code_deliverable(
            job_id="job_code_1",
            code_diff=code_diff,
            test_output="Ran 5 tests in 0.02s: OK"
        )
        self.assertEqual(cert.status, AuditStatus.PASSED)
        self.assertGreaterEqual(cert.quality_score, 75.0)
        self.assertIn("CodeQualityAuditorAgent", cert.auditor_signatures)

    def test_code_audit_rejects_syntax_error_and_failure(self):
        broken_diff = "def invalid_syntax(:"
        cert = self.auditor.audit_code_deliverable(
            job_id="job_code_2",
            code_diff=broken_diff,
            test_output="FAILED (failures=2)"
        )
        self.assertEqual(cert.status, AuditStatus.REJECTED)
        self.assertLess(cert.quality_score, 50.0)

    def test_content_audit_passes(self):
        text = "This is a comprehensive autonomous billing agent topic cluster guide explaining SaaS billing."
        cert = self.auditor.audit_content_deliverable(
            job_id="job_mkt_1",
            content_text=text,
            target_keyword_or_lang="billing",
            min_word_count=5
        )
        self.assertEqual(cert.status, AuditStatus.PASSED)


class TestEphemeralSandbox(unittest.TestCase):
    def test_sandbox_lifecycle(self):
        sandbox = EphemeralSandbox(memory_mb=256, timeout_seconds=15)
        cid = sandbox.spawn_environment("job_sand_1")
        self.assertIn(cid, sandbox.active_containers)
        self.assertEqual(sandbox.active_containers[cid]["memory_limit_mb"], 256)
        destroyed = sandbox.teardown_environment(cid)
        self.assertTrue(destroyed)
        self.assertNotIn(cid, sandbox.active_containers)


class TestDisputeDefenseVault(unittest.TestCase):
    def setUp(self):
        self.vault = DisputeDefenseVault()

    def test_manifest_and_dispute_packet_creation(self):
        manifest = self.vault.record_job_manifest(
            job_id="job_disp_1",
            client_identifier="enterprise_client_abc",
            client_request_text="Refactor WebGL draw call pipeline",
            deliverable_content="WebGL batching module patch",
            compute_spent_cents=15,
            gross_revenue_cents=12000,
            llm_tokens_processed=5200,
            dual_auditor_cert_id="cert_abc_123"
        )
        self.assertIn("job_disp_1", self.vault.manifests)
        self.assertEqual(manifest.compute_spent_cents, 15)

        packet = self.vault.generate_dispute_packet("job_disp_1")
        self.assertGreaterEqual(packet.defense_readiness_score, 90.0)
        self.assertIn("Immutable Proof-of-Work Record", packet.evidence_summary)
        self.assertIn("service_date", packet.stripe_evidence_json)


class TestAudienceModeManager(unittest.TestCase):
    def setUp(self):
        self.mgr = AudienceModeManager()

    def test_consumer_budget_cap_enforcement(self):
        user_id = "consumer_alice"
        profile = self.mgr.get_or_create_consumer(user_id)
        profile.daily_spend_cap_dollars = 10.0
        profile.risk_profile = ConsumerRiskProfile.CONSERVATIVE

        # Under cap and under conservative limit ($5)
        ok, _ = self.mgr.can_consumer_execute(user_id, estimated_cost_dollars=2.50)
        self.assertTrue(ok)

        # Exceeds conservative limit
        ok2, msg2 = self.mgr.can_consumer_execute(user_id, estimated_cost_dollars=7.00)
        self.assertFalse(ok2)
        self.assertIn("conservative threshold", msg2)

        # Record spend to hit daily cap
        self.mgr.record_consumer_spend(user_id, 9.0)
        ok3, msg3 = self.mgr.can_consumer_execute(user_id, estimated_cost_dollars=2.0)
        self.assertFalse(ok3)
        self.assertIn("Daily spend cap", msg3)

    def test_enterprise_rbac_and_saas_waste(self):
        org_id = "acme_ai"
        org = self.mgr.create_enterprise_org(org_id, "Acme AI Corp", "user_cfo")
        org.members["user_eng"] = EnterpriseRole.ENGINEERING_LEAD
        org.members["user_viewer"] = EnterpriseRole.OBSERVER

        self.assertTrue(self.mgr.check_permission(org_id, "user_cfo", "disburse_dividends"))
        self.assertFalse(self.mgr.check_permission(org_id, "user_eng", "disburse_dividends"))
        self.assertTrue(self.mgr.check_permission(org_id, "user_eng", "trigger_cycle"))
        self.assertFalse(self.mgr.check_permission(org_id, "user_viewer", "trigger_cycle"))

        waste = self.mgr.run_saas_waste_audit(org_id)
        self.assertGreaterEqual(len(waste), 3)
        self.assertGreater(waste[0].estimated_annual_waste_dollars, 0)


class TestPyramidApiRouter(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.temp_dir.name) / "test_api.db"
        self.treasury = Treasury(path=self.db_path)
        self.coordinator = PyramidApexCoordinator(treasury=self.treasury)
        self.router = PyramidApiRouter(coordinator=self.coordinator)

    def tearDown(self):
        try:
            self.treasury.close()
        except Exception:
            pass
        self.temp_dir.cleanup()

    def test_health_endpoint(self):
        code, resp = self.router.handle_request("GET", "/health", {})
        self.assertEqual(code, 200)
        self.assertEqual(resp["status"], "healthy")

    def test_telemetry_endpoint(self):
        code, resp = self.router.handle_request("GET", "/api/telemetry", {})
        self.assertEqual(code, 200)
        self.assertIn("aggregate_margin_pct", resp)

    def test_consumer_budget_endpoint(self):
        code, resp = self.router.handle_request("POST", "/api/consumer/budget", {
            "user_id": "test_user_99",
            "daily_spend_cap_dollars": 25.0,
            "risk_profile": "aggressive"
        })
        self.assertEqual(code, 200)
        self.assertTrue(resp["success"])
        self.assertEqual(resp["consumer_profile"]["daily_spend_cap_dollars"], 25.0)

    def test_saas_audit_endpoint(self):
        code, resp = self.router.handle_request("POST", "/api/business/audit_saas", {
            "org_id": "enterprise_corp_1"
        })
        self.assertEqual(code, 200)
        self.assertGreater(resp["total_annual_waste_dollars"], 1000)

    def test_mobile_registrations(self):
        code_apple, resp_apple = self.router.handle_request("POST", "/api/mobile/apple/register_live_activity", {
            "push_token": "apple_live_activity_token_xyz"
        })
        self.assertEqual(code_apple, 200)
        self.assertTrue(resp_apple["apple_live_activity_enabled"])

        code_google, resp_google = self.router.handle_request("POST", "/api/mobile/google/register_fcm", {
            "fcm_token": "android_fcm_token_123"
        })
        self.assertEqual(code_google, 200)
        self.assertTrue(resp_google["google_play_push_enabled"])


if __name__ == "__main__":
    unittest.main()
