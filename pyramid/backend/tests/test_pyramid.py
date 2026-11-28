"""
Unit and integration tests for Pyramid: Autonomous Profit Engine & Strategic Execution System.
"""

import json
import os
import tempfile
import unittest
from pathlib import Path

from solvent.pyramid import (
    AutomatedNegotiator,
    CapitalAllocation,
    CapitalAllocator,
    MarketScanner,
    MultiAgentSynergyCoordinator,
    Opportunity,
    OpportunitySource,
    PyramidApexCoordinator,
    PyramidTelemetry,
    VentureType,
)
from solvent.treasury import Treasury


class TestPyramidModelsAndAllocator(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.mkdtemp()
        self.db_path = os.path.join(self.temp_dir, "test_treasury.db")
        self.treasury = Treasury(path=Path(self.db_path))
        self.allocator = CapitalAllocator(
            treasury=self.treasury,
            min_reserve_ratio=0.20,
        )

    def tearDown(self):
        import shutil
        shutil.rmtree(self.temp_dir, ignore_errors=True)

    def test_solvency_score_calculation(self):
        # Empty treasury
        score_empty = self.allocator.calculate_solvency_score()
        self.assertGreaterEqual(score_empty, 0)
        self.assertLessEqual(score_empty, 50)

        # Funded treasury with high margin revenue
        self.treasury.record("revenue", 10_000, "Initial client revenue")
        self.treasury.record("expense", 500, "Compute API spend")

        score_funded = self.allocator.calculate_solvency_score()
        self.assertGreater(score_funded, score_empty)
        self.assertGreaterEqual(score_funded, 80)

    def test_capital_allocation_partitions_correctly(self):
        self.treasury.record("revenue", 20_000, "Funding treasury to $200")
        allocations = self.allocator.allocate_capital()

        self.assertIn(VentureType.MARKETING_AGENCY, allocations)
        self.assertIn(VentureType.MEDIA_LOCALIZATION, allocations)
        self.assertIn(VentureType.ACADEMIC_STUDIO, allocations)
        self.assertIn(VentureType.BUG_BOUNTY, allocations)

        total_allocated = sum(a.allocated_cents for a in allocations.values())
        total_reserve = sum(a.reserve_cents for a in allocations.values())

        # Total allocated + reserve should equal treasury balance ($200.00 = 20,000 cents)
        self.assertEqual(total_allocated + total_reserve, 20_000)
        # 20% reserve = 4,000 cents
        self.assertEqual(total_reserve, 4_000)
        # 80% deployable = 16,000 cents
        self.assertEqual(total_allocated, 16_000)


class TestPyramidScannerAndNegotiator(unittest.TestCase):
    def setUp(self):
        self.scanner = MarketScanner()
        self.negotiator = AutomatedNegotiator()

    def test_scanner_evaluates_viability_and_prioritizes(self):
        opportunities = self.scanner.scan_opportunities()
        self.assertGreater(len(opportunities), 0)

        # First opportunity should have highest priority score
        self.assertGreaterEqual(opportunities[0].priority_score, opportunities[-1].priority_score)

        # Viable opportunities must have margin >= 40%
        for opp in opportunities:
            if opp.viable:
                self.assertGreaterEqual(opp.estimated_margin_pct, 40.0)

        # Trap opportunity must be flagged not viable
        traps = [o for o in opportunities if o.id == "OPP_TRAP_1"]
        self.assertTrue(len(traps) == 1)
        self.assertFalse(traps[0].viable)

    def test_negotiator_creates_tiered_proposals_for_declined_jobs(self):
        trap_opp = Opportunity(
            id="TRAP_TEST",
            venture_type=VentureType.MEDIA_LOCALIZATION,
            source=OpportunitySource.YOUTUBE_CREATORS,
            title="Underpriced Video Dubbing",
            budget_or_reward_cents=500,  # $5.00
            estimated_cost_cents=1_800,  # $18.00 cost
            estimated_margin_pct=-260.0,
            viable=False,
            priority_score=0.0,
        )

        proposal = self.negotiator.generate_negotiation_proposal(trap_opp, target_margin_pct=40.0)
        self.assertEqual(proposal.opportunity_id, "TRAP_TEST")
        self.assertGreater(proposal.counter_offer_cents, 1_800)
        self.assertEqual(len(proposal.tier_options), 3)

        # Tiers must increase in price and maintain positive margin
        self.assertLess(proposal.tier_options[0].price_cents, proposal.tier_options[1].price_cents)
        self.assertLess(proposal.tier_options[1].price_cents, proposal.tier_options[2].price_cents)
        for tier in proposal.tier_options:
            self.assertGreater(tier.margin_pct, 0.0)


class TestPyramidSynergyAndCoordinator(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp_dir = tempfile.mkdtemp()
        cls.db_path = os.path.join(cls.temp_dir, "test_treasury.db")
        cls.telemetry_path = os.path.join(cls.temp_dir, "test_telemetry.json")
        cls.treasury = Treasury(path=Path(cls.db_path))
        cls.coordinator = PyramidApexCoordinator(
            treasury=cls.treasury,
            telemetry_export_path=cls.telemetry_path,
        )

    @classmethod
    def tearDownClass(cls):
        import shutil
        shutil.rmtree(cls.temp_dir, ignore_errors=True)

    def setUp(self):
        self.treasury.reset()

    def test_synergy_coordinator_generates_internal_jobs(self):
        synergy = MultiAgentSynergyCoordinator()
        mkt_job = synergy.trigger_self_marketing_flywheel(VentureType.MEDIA_LOCALIZATION)
        self.assertIn("Localization", mkt_job.title)
        self.assertGreater(mkt_job.budget_cents, 0)

        loc_job = synergy.trigger_localization_flywheel("Solvent Launch Video")
        self.assertIn("Global Dubbing", loc_job.title)
        self.assertGreater(len(loc_job.target_languages), 0)

    def test_coordinator_runs_cycle_and_exports_telemetry(self):
        res = self.coordinator.run_cycle()

        self.assertGreater(res["opportunities_scanned"], 0)
        self.assertGreater(res["executed_jobs_count"], 0)
        self.assertGreater(res["negotiated_jobs_count"], 0)

        # Telemetry verification
        telemetry = res["telemetry"]
        self.assertIn("total_treasury_balance_dollars", telemetry)
        self.assertIn("gross_revenue_dollars", telemetry)
        self.assertIn("aggregate_margin_pct", telemetry)
        self.assertIn("solvency_health_score", telemetry)
        self.assertGreater(telemetry["gross_revenue_dollars"], 0)

        # File export verification
        self.assertTrue(os.path.exists(self.telemetry_path))
        with open(self.telemetry_path, "r", encoding="utf-8") as f:
            data = json.load(f)
            self.assertEqual(data["gross_revenue_dollars"], telemetry["gross_revenue_dollars"])


if __name__ == "__main__":
    unittest.main()
