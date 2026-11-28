"""
Adversarial Zero-Mock Rig & Launch Readiness Verification Suite
"""

import json
import sys
import tempfile
import unittest
from pathlib import Path

CURRENT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = CURRENT_DIR.parent
PYRAMID_ROOT = BACKEND_DIR.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from solvent.treasury import Treasury
from solvent.pyramid.coordinator import PyramidApexCoordinator
from solvent.pyramid.server import PyramidApiRouter
from solvent.pyramid.hybrid_rag import HybridRAGEngine


class TestAdversarialLaunchReadiness(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.treasury = Treasury(path=Path(self.tmp.name) / "launch_test.db")
        self.router = PyramidApiRouter(PyramidApexCoordinator(treasury=self.treasury))

    def tearDown(self):
        self.tmp.cleanup()

    def test_hybrid_rag_bm25_vector_rrf(self):
        rag = HybridRAGEngine()
        rag.index_document("msa_1", "MSA", "Indemnification liability is capped at 12 months fees paid under Delaware law.")
        rag.index_document("fin_1", "Finance", "Automated 25% tax escrow reserve and 50% milestone dividend distribution.")
        hits = rag.search("tax escrow dividend", top_k=2)
        self.assertEqual(len(hits), 2)
        self.assertEqual(hits[0].chunk.doc_id, "fin_1")
        self.assertTrue(hits[0].citation.startswith("[fin_1#"))

    def test_enterprise_suite_endpoints(self):
        # 1. C-Suite DAG
        c1, r1 = self.router.handle_request("POST", "/api/enterprise/dag", {"objective": "Scale Q4 ARR", "budget_dollars": 800})
        self.assertEqual(c1, 200)
        self.assertEqual(r1["dag"]["dag_status"], "ALL_NODES_COMPLETED")
        self.assertEqual(len(r1["dag"]["nodes"]), 5)

        # 2. Policy Gates (Evaluate + Decide)
        c2, r2 = self.router.handle_request("POST", "/api/enterprise/approvals/evaluate", {"amount_dollars": 900, "reason": "GPU Cluster"})
        self.assertEqual(c2, 200)
        self.assertTrue(r2["requires_human"])
        req_id = r2["request"]["request_id"]
        c3, r3 = self.router.handle_request("POST", "/api/enterprise/approvals/decide", {"request_id": req_id, "decision": "approved"})
        self.assertEqual(c3, 200)
        self.assertEqual(r3["request"]["status"], "approved")
        self.assertIsNotNone(r3["request"]["signature_hash"])

        # 3. Matrix RAG, Anomalies, Monte Carlo, Board Deck
        c4, r4 = self.router.handle_request("POST", "/api/enterprise/matrix_rag", {})
        self.assertEqual(c4, 200)
        self.assertGreaterEqual(len(r4["matrix"]["rows"]), 2)

        c5, r5 = self.router.handle_request("POST", "/api/enterprise/anomalies", {})
        self.assertEqual(c5, 200)
        self.assertEqual(r5["analysis"]["status"], "ANOMALIES_DETECTED")

        c6, r6 = self.router.handle_request("POST", "/api/enterprise/monte_carlo", {"headcount": 3, "trials": 200})
        self.assertEqual(c6, 200)
        self.assertIn("solvency_probability_pct", r6["simulation"])

        c7, r7 = self.router.handle_request("POST", "/api/enterprise/board_deck", {})
        self.assertEqual(c7, 200)
        self.assertEqual(r7["board_deck"]["slide_count"], 3)

    def test_store_compliance_and_gdpr_flows(self):
        # Auth parity + Consent + GDPR Export + Moderation + Attest + Delete
        c1, r1 = self.router.handle_request("POST", "/api/auth/session", {"email": "apple@sentaient.com", "provider": "apple"})
        self.assertEqual(c1, 200)
        self.assertEqual(r1["session"]["provider"], "apple")

        c2, r2 = self.router.handle_request("POST", "/api/account/consent", {"email": "apple@sentaient.com"})
        self.assertEqual(c2, 200)
        self.assertTrue(r2["ai_consent_accepted"])

        c3, r3 = self.router.handle_request("POST", "/api/moderation/report", {"job_id": "job_123", "reason": "inaccurate"})
        self.assertEqual(c3, 201)

        c4, r4 = self.router.handle_request("POST", "/api/mobile/attest", {"platform": "android", "integrity_token": "valid_token_12345"})
        self.assertEqual(c4, 200)
        self.assertTrue(r4["attestation_verified"])

        c5, r5 = self.router.handle_request("GET", "/api/account/export", {})
        self.assertEqual(c5, 200)
        self.assertEqual(r5["gdpr_export_version"], "2026.1")

        c6, r6 = self.router.handle_request("POST", "/api/account/delete", {"email": "apple@sentaient.com"})
        self.assertEqual(c6, 200)
        self.assertTrue(r6["deleted"])

    def test_policy_radar_and_distribution_artifacts_exist(self):
        c, r = self.router.handle_request("GET", "/api/compliance/policy_radar", {})
        self.assertEqual(c, 200)
        self.assertEqual(r["compliance_status"], "ALIGNED_2026")

        required_paths = [
            "ios/App/App/Info.plist",
            "ios/App/App/PrivacyInfo.xcprivacy",
            "ios/App/App.xcodeproj/project.pbxproj",
            "android/app/build.gradle",
            "android/app/src/main/AndroidManifest.xml",
            "android/app/proguard-rules.pro",
            "fastlane/Fastfile",
            "database/schema.sql",
            "public/.well-known/apple-app-site-association",
            "public/.well-known/assetlinks.json",
            "public/manifest.webmanifest",
            "public/sw.js",
            "public/robots.txt",
            "public/sitemap.xml",
            "public/llms.txt",
            "public/_headers",
            "public/_redirects",
            "public/privacy.html",
            "public/terms.html",
            "public/account-deletion.html",
            "docs/APP_STORE_REVIEW_NOTES.md",
            "docs/DATA_SAFETY.md",
            ".eslintrc.cjs",
            ".prettierrc",
            ".github/workflows/ci.yml",
            "index.html",
            "netlify.toml",
        ]
        for rel in required_paths:
            self.assertTrue((PYRAMID_ROOT / rel).exists(), f"Missing distribution artifact: {rel}")

        # Verify targetSdk 36 & minifyEnabled true in Android build.gradle
        gradle_text = (PYRAMID_ROOT / "android/app/build.gradle").read_text(encoding="utf-8")
        self.assertIn("targetSdk 36", gradle_text)
        self.assertIn("minifyEnabled true", gradle_text)

        # Verify ITSAppUsesNonExemptEncryption in Info.plist
        plist_text = (PYRAMID_ROOT / "ios/App/App/Info.plist").read_text(encoding="utf-8")
        self.assertIn("ITSAppUsesNonExemptEncryption", plist_text)


if __name__ == "__main__":
    unittest.main()
