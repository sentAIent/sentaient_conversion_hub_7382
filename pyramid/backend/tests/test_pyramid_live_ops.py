"""
Unit & integration tests for Pyramid Live Operations:
Stripe Payment Bridge, Live Market Scrapers, 24/7 Autonomous Daemon, and API Commercial Endpoints.
"""

import os
import sys
import tempfile
import unittest
from pathlib import Path

# Ensure scratch/solvent-agent is on sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from solvent.pyramid import (
    LiveMarketScraper,
    PyramidApexCoordinator,
    PyramidApiRouter,
    PyramidAutonomousDaemon,
    StripePaymentBridge,
    VentureType,
)
from solvent.treasury import Treasury


class TestStripePaymentBridge(unittest.TestCase):
    def setUp(self):
        self.bridge = StripePaymentBridge(api_key="mock_test_key", webhook_secret="whsec_test")

    def test_create_client_checkout(self):
        order_payload = {
            "tier_title": "SEO Cluster Dominance",
            "keywords": ["autonomous agents", "profit engineering"],
            "client_name": "Apex Partner"
        }
        res = self.bridge.create_client_checkout(
            venture_type=VentureType.MARKETING_AGENCY,
            tier_title="SEO Cluster Dominance",
            amount_cents=18000,
            client_email="partner@example.com",
            order_payload=order_payload
        )
        self.assertTrue(res.session_id.startswith("cs_marketing_agency_"))
        self.assertIn("checkout.stripe.com", res.checkout_url)
        self.assertEqual(res.amount_cents, 18000)
        self.assertEqual(res.client_email, "partner@example.com")
        self.assertIn(res.session_id, self.bridge.active_sessions)

    def test_handle_webhook_event_success_and_idempotency(self):
        webhook_payload = {
            "id": "evt_test_checkout_12345",
            "type": "checkout.session.completed",
            "data": {
                "object": {
                    "id": "cs_test_session_abc",
                    "amount_total": 9000,
                    "customer_email": "client@growthcorp.com",
                    "metadata": {
                        "venture": "marketing_agency",
                        "job_payload": '{"title": "SEO Launchpad Package", "domain": "fintech"}'
                    }
                }
            }
        }
        success, opp = self.bridge.handle_webhook_event(webhook_payload)
        self.assertTrue(success)
        self.assertIsNotNone(opp)
        self.assertEqual(opp.budget_or_reward_cents, 9000)
        self.assertEqual(opp.venture_type, VentureType.MARKETING_AGENCY)
        self.assertTrue(opp.viable)
        self.assertGreater(opp.estimated_margin_pct, 95.0)

        # Duplicate webhook test (Idempotency)
        dup_success, dup_opp = self.bridge.handle_webhook_event(webhook_payload)
        self.assertFalse(dup_success)
        self.assertIsNone(dup_opp)


class TestLiveMarketScraper(unittest.TestCase):
    def setUp(self):
        self.scraper = LiveMarketScraper()

    def test_scrape_github_bounties(self):
        bounties = self.scraper.scrape_github_bounties()
        self.assertGreater(len(bounties), 0)
        for b in bounties:
            self.assertTrue(b.id.startswith("gh_bounty_"))
            self.assertEqual(b.venture_type, VentureType.BUG_BOUNTY)
            self.assertGreater(b.budget_or_reward_cents, 0)
            self.assertTrue(b.viable)

        # Deduplication check: second scrape should not duplicate already seen jobs
        bounties_second = self.scraper.scrape_github_bounties()
        self.assertEqual(len(bounties_second), 0)

    def test_parse_inbound_client_order(self):
        client_order = {
            "venture_type": "academic_synthesis",
            "title": "Biochemistry USMLE Study Suite",
            "budget_dollars": 100.0,
            "email": "medstudent@university.edu",
            "chapters": ["Krebs Cycle", "Oxidative Phosphorylation"]
        }
        opp = self.scraper.parse_inbound_client_order(client_order)
        self.assertTrue(opp.id.startswith("web_order_"))
        self.assertEqual(opp.venture_type, VentureType.ACADEMIC_STUDIO)
        self.assertEqual(opp.budget_or_reward_cents, 10000)
        self.assertGreaterEqual(opp.estimated_margin_pct, 99.0)
        self.assertEqual(opp.raw_payload["customer_email"], "medstudent@university.edu")


class TestPyramidAutonomousDaemon(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.temp_dir.name) / "daemon_test.db"
        self.treasury = Treasury(path=self.db_path)
        self.coordinator = PyramidApexCoordinator(
            treasury=self.treasury
        )
        self.daemon = PyramidAutonomousDaemon(
            coordinator=self.coordinator,
            cycle_interval_seconds=1
        )

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_queue_and_execute_autonomous_turn(self):
        # 1. Queue inbound order
        order_payload = {
            "venture_type": "media_localization",
            "title": "Spanish AI Dubbing for Tech Keynote",
            "budget_dollars": 80.0,
            "email": "creator@youtube.com"
        }
        job_id = self.daemon.queue_client_order(order_payload)
        self.assertTrue(job_id.startswith("web_order_"))
        self.assertEqual(len(self.daemon.inbound_order_queue), 1)

        # 2. Run single autonomous turn
        turn_result = self.daemon.run_single_autonomous_turn()
        self.assertEqual(turn_result["cycle_number"], 1)
        self.assertEqual(turn_result["orders_processed"], 1)
        self.assertGreaterEqual(turn_result["executed_jobs_count"], 1)
        self.assertGreater(turn_result["treasury_balance_dollars"], 0.0)

        # 3. Verify order queue was emptied
        self.assertEqual(len(self.daemon.inbound_order_queue), 0)

        # 4. Verify cryptographic dispute manifest was registered
        manifests = self.daemon.dispute_vault.manifests
        self.assertGreaterEqual(len(manifests), 1)


class TestPyramidApiRouterCommercialEndpoints(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.temp_dir.name) / "router_test.db"
        self.treasury = Treasury(path=self.db_path)
        self.coordinator = PyramidApexCoordinator(
            treasury=self.treasury
        )
        self.router = PyramidApiRouter(coordinator=self.coordinator)

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_checkout_create_endpoint(self):
        body = {
            "venture_type": "media_localization",
            "tier_title": "Multi-Lingual Global Sync",
            "amount_dollars": 160.0,
            "client_email": "streamer@twitch.tv"
        }
        status, resp = self.router.handle_request("POST", "/api/checkout/create", body)
        self.assertEqual(status, 200)
        self.assertTrue(resp["success"])
        self.assertIn("checkout_session", resp)
        self.assertEqual(resp["checkout_session"]["amount_cents"], 16000)

    def test_stripe_webhook_endpoint(self):
        webhook_body = {
            "id": "evt_live_test_7788",
            "type": "checkout.session.completed",
            "data": {
                "object": {
                    "id": "cs_live_session_99",
                    "amount_total": 8000,
                    "customer_email": "buyer@business.com",
                    "metadata": {
                        "venture": "bug_bounty",
                        "job_payload": '{"title": "Production Memory Leak Hotfix"}'
                    }
                }
            }
        }
        status, resp = self.router.handle_request("POST", "/api/webhooks/stripe", webhook_body)
        self.assertEqual(status, 200)
        self.assertTrue(resp["success"])
        self.assertIn("order_executed", resp)
        self.assertGreaterEqual(resp["cycle_result"]["executed_jobs_count"], 1)

    def test_orders_submit_endpoint(self):
        order_body = {
            "venture_type": "academic_synthesis",
            "title": "Organic Chemistry Synthesis Flashcards",
            "budget_dollars": 50.0,
            "email": "student@college.edu"
        }
        status, resp = self.router.handle_request("POST", "/api/orders/submit", order_body)
        self.assertEqual(status, 200)
        self.assertTrue(resp["success"])
        self.assertIn("order_id", resp)
        self.assertGreaterEqual(resp["cycle_result"]["executed_jobs_count"], 1)

    def test_mobile_registrations(self):
        # Apple Live Activity push token registration
        apple_status, apple_resp = self.router.handle_request(
            "POST",
            "/api/mobile/apple/register_live_activity",
            {"push_token": "apns_mock_push_token_999", "activity_id": "act_live_hud_1"}
        )
        self.assertEqual(apple_status, 200)
        self.assertTrue(apple_resp["apple_live_activity_enabled"])
        self.assertIn("act_live_hud_1", self.router.mobile_apple_tokens)

        # Google FCM token registration
        google_status, google_resp = self.router.handle_request(
            "POST",
            "/api/mobile/google/register_fcm",
            {"fcm_token": "fcm_mock_device_token_888", "device_id": "pixel_9_pro"}
        )
        self.assertEqual(google_status, 200)
        self.assertTrue(google_resp["google_play_push_enabled"])
        self.assertIn("pixel_9_pro", self.router.mobile_google_tokens)


if __name__ == "__main__":
    unittest.main()
