"""
Unit & integration tests for Pyramid Dynamic Vertical Engine:
Vertical Registry, Custom Vertical Registration, Auto-Spawning from Prompts,
Dynamic Capital Allocation, Dynamic Job Execution, and REST Endpoints.
"""

import sys
import tempfile
import unittest
from pathlib import Path

# Ensure scratch/solvent-agent is on sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from solvent.pyramid import (
    CapitalAllocator,
    DynamicVerticalDefinition,
    Opportunity,
    OpportunitySource,
    PyramidApexCoordinator,
    PyramidApiRouter,
    TierDefinition,
    VentureType,
    VerticalRegistry,
)
from solvent.treasury import Treasury


class TestVerticalRegistry(unittest.TestCase):
    def setUp(self):
        self.registry = VerticalRegistry()

    def test_seed_ten_production_verticals(self):
        all_verts = self.registry.list_all()
        self.assertGreaterEqual(len(all_verts), 10)
        vert_ids = [v.id for v in all_verts]
        
        # Verify core legacy verticals
        self.assertIn("marketing_agency", vert_ids)
        self.assertIn("academic_studio", vert_ids)
        self.assertIn("media_localization", vert_ids)
        self.assertIn("bug_bounty", vert_ids)

        # Verify expanded high-value verticals
        self.assertIn("legal_compliance", vert_ids)
        self.assertIn("finance_quant", vert_ids)
        self.assertIn("sales_outreach", vert_ids)
        self.assertIn("customer_retention", vert_ids)
        self.assertIn("ecommerce_ops", vert_ids)
        self.assertIn("clinical_research", vert_ids)

    def test_alias_lookup(self):
        self.assertEqual(self.registry.get("legal").id, "legal_compliance")
        self.assertEqual(self.registry.get("finance").id, "finance_quant")
        self.assertEqual(self.registry.get("sales").id, "sales_outreach")
        self.assertEqual(self.registry.get("support").id, "customer_retention")
        self.assertEqual(self.registry.get("ecommerce").id, "ecommerce_ops")
        self.assertEqual(self.registry.get("clinical").id, "clinical_research")

    def test_custom_vertical_registration(self):
        custom_tiers = [
            TierDefinition(0, "Basic Due Diligence", 80.0, "30m", ["Property Title Search", "Zoning Check"]),
            TierDefinition(1, "Full Underwriting", 200.0, "2h", ["Cash Flow Pro Forma", "Cap Rate Analysis"], popular=True)
        ]
        vert = DynamicVerticalDefinition(
            id="real_estate_underwriter",
            name="Commercial Real Estate Underwriter (#12)",
            category="Real Estate & Finance",
            tagline="Automated Cap Rate Models, Rent Roll Audits & Title Diligence",
            icon="Building",
            color_gradient="from-stone-500 to-amber-700",
            accent_color="#78716c",
            default_tiers=custom_tiers,
            system_prompt="Analyze real estate underwriting spreadsheets and debt coverage ratios.",
            cost_factor=0.003,
            margin_floor_pct=92.0,
            is_custom=True
        )
        self.registry.register(vert)
        retrieved = self.registry.get("real_estate_underwriter")
        self.assertIsNotNone(retrieved)
        self.assertEqual(retrieved.name, "Commercial Real Estate Underwriter (#12)")
        self.assertTrue(retrieved.is_custom)
        self.assertEqual(len(retrieved.default_tiers), 2)

    def test_auto_spawn_vertical(self):
        description = "Autonomous Podcast Audio Mastering and Chapter Show Notes Generator"
        spawned = self.registry.auto_spawn_vertical(description, category="Media Production")
        self.assertIsNotNone(spawned)
        self.assertTrue(spawned.id.startswith("custom_"))
        self.assertIn("Podcast", spawned.name)
        self.assertEqual(len(spawned.default_tiers), 3)
        self.assertTrue(spawned.is_custom)

        # Confirm it's stored and retrievable
        self.assertIsNotNone(self.registry.get(spawned.id))

    def test_persistence_save_and_load(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            file_path = Path(tmpdir) / "verticals.json"
            self.registry.auto_spawn_vertical("BioTech Patent Scanner", category="Healthcare")
            self.registry.save_to_file(file_path)
            self.assertTrue(file_path.exists())

            # Load into fresh registry
            new_reg = VerticalRegistry(storage_path=file_path)
            self.assertGreaterEqual(len(new_reg.list_all()), 11)


class TestDynamicCapitalAllocation(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.temp_dir.name) / "treasury.db"
        self.treasury = Treasury(path=self.db_path)
        self.treasury.record("revenue", 100000, "Initial Seed Capital") # $1,000
        self.registry = VerticalRegistry()
        self.allocator = CapitalAllocator(treasury=self.treasury, registry=self.registry)

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_dynamic_allocation_across_all_active_verticals(self):
        allocations = self.allocator.allocate_capital()
        # Verify capital was allocated across all 10 active verticals
        self.assertGreaterEqual(len(allocations), 10)
        total_allocated = sum(a.allocated_cents for a in allocations.values())
        # Deployable is 80% of 100,000 = 80,000 cents
        self.assertAlmostEqual(total_allocated, 80000, delta=100)


class TestDynamicExecutionInCoordinator(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.temp_dir.name) / "coordinator_dyn.db"
        self.treasury = Treasury(path=self.db_path)
        self.treasury.record("revenue", 50000, "Seed Deposit")
        self.coordinator = PyramidApexCoordinator(treasury=self.treasury)

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_execute_legal_compliance_vertical(self):
        opp = Opportunity(
            id="job_legal_1",
            venture_type=VentureType.LEGAL_COMPLIANCE,
            source=OpportunitySource.B2B_SAAS,
            title="SaaS Enterprise Vendor NDA Redline",
            budget_or_reward_cents=17500, # $175
            estimated_cost_cents=50,
            estimated_margin_pct=99.7,
            viable=True,
            priority_score=0.98
        )
        self.coordinator.scanner.injected_opportunities = [opp]
        res = self.coordinator.run_cycle()
        self.assertGreaterEqual(res["executed_jobs_count"], 1)

        # Verify vertical stats was updated dynamically
        stats = self.coordinator.vertical_stats.get("legal_compliance")
        self.assertIsNotNone(stats)
        self.assertEqual(stats["jobs"], 1)
        self.assertEqual(stats["revenue_dollars"], 175.0)
        self.assertGreater(stats["profit_dollars"], 174.0)

    def test_execute_auto_spawned_custom_vertical(self):
        spawned = self.coordinator.vertical_registry.auto_spawn_vertical(
            "Shopify Store Speed Optimization Agent",
            category="E-Commerce"
        )
        opp = Opportunity(
            id="job_shopify_opt_1",
            venture_type=VentureType(spawned.id),
            source=OpportunitySource.B2B_SAAS,
            title="Optimize Mobile Checkout Core Web Vitals",
            budget_or_reward_cents=13200, # $132
            estimated_cost_cents=40,
            estimated_margin_pct=99.7,
            viable=True,
            priority_score=1.0
        )
        self.coordinator.scanner.injected_opportunities = [opp]
        res = self.coordinator.run_cycle()
        self.assertGreaterEqual(res["executed_jobs_count"], 1)

        # Verify stats tracked custom vertical
        stats = self.coordinator.vertical_stats.get(spawned.id)
        self.assertIsNotNone(stats)
        self.assertEqual(stats["jobs"], 1)
        self.assertEqual(stats["revenue_dollars"], 132.0)


class TestPyramidApiRouterDynamicVerticals(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.temp_dir.name) / "router_dyn.db"
        self.treasury = Treasury(path=self.db_path)
        self.coordinator = PyramidApexCoordinator(treasury=self.treasury)
        self.router = PyramidApiRouter(coordinator=self.coordinator)

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_get_verticals_endpoint(self):
        status, resp = self.router.handle_request("GET", "/api/verticals", {})
        self.assertEqual(status, 200)
        self.assertTrue(resp["success"])
        self.assertGreaterEqual(resp["count"], 10)
        self.assertIn("verticals", resp)

    def test_post_register_vertical_endpoint(self):
        body = {
            "id": "talent_headhunter",
            "name": "AI Executive Recruiter (#13)",
            "category": "HR & Talent",
            "tagline": "Autonomous Senior Engineering Headhunting & Sourcing",
            "price_dollars": 250.0
        }
        status, resp = self.router.handle_request("POST", "/api/verticals", body)
        self.assertEqual(status, 201)
        self.assertTrue(resp["success"])
        self.assertEqual(resp["registered_vertical"]["id"], "talent_headhunter")

        # Confirm registry contains it
        self.assertIsNotNone(self.coordinator.vertical_registry.get("talent_headhunter"))

    def test_post_auto_spawn_endpoint(self):
        body = {
            "description": "Medical Device FDA 510k Clearance Assistant",
            "category": "Healthcare & Regulatory"
        }
        status, resp = self.router.handle_request("POST", "/api/verticals/auto_spawn", body)
        self.assertEqual(status, 201)
        self.assertTrue(resp["success"])
        spawned = resp["auto_spawned_vertical"]
        self.assertTrue(spawned["is_custom"])
        self.assertIn("Medical", spawned["name"])


if __name__ == "__main__":
    unittest.main()
