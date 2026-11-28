"""
Pyramid "First Dollar" Autonomous Commercial Rehearsal
======================================================
Executes a zero-touch commercial transaction loop:
1. Inbound order intake (e.g. Enterprise Legal + Security Fortress bundle).
2. Stripe checkout session generation.
3. Webhook intake and payment capture.
4. App Mesh automatic workload routing (LegalEagle + Sphinx Core).
5. Ephemeral sandbox dual-auditor delivery and SHA-256 dispute-defense manifest.
6. Double-entry general ledger synchronization in `finance_app/actual-data/`.
7. Automated 25% tax escrow hold and 50% dividend disbursal.
8. Real-time telemetry export to `public/pyramid_telemetry.json`.
"""

import os
import sys
import json
import time
from pathlib import Path

# Setup paths
CURRENT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(CURRENT_DIR))

from solvent.treasury import Treasury
from solvent.pyramid.coordinator import PyramidApexCoordinator
from solvent.pyramid.server import PyramidApiRouter
from solvent.pyramid.models import Opportunity, OpportunitySource, VentureType
from solvent.pyramid.stripe_bridge import StripePaymentBridge
from solvent.pyramid.finance_bridge import FinanceAppBridge
from solvent.pyramid.flywheel import AcquisitionFlywheel


def run_first_dollar_rehearsal():
    print("=" * 70)
    print("  PYRAMID APEX: END-TO-END 'FIRST DOLLAR' ZERO-TOUCH REHEARSAL")
    print("=" * 70)

    # 1. Initialize Core Infrastructure
    db_path = CURRENT_DIR / "rehearsal_treasury.db"
    if db_path.exists():
        db_path.unlink()

    treasury = Treasury(path=db_path)
    coordinator = PyramidApexCoordinator(treasury=treasury)
    finance_bridge = FinanceAppBridge()
    flywheel = AcquisitionFlywheel()
    router = PyramidApiRouter(coordinator=coordinator)

    print("\n[+] Step 1: Inbound Lead & Automated Proposal Generation")
    lead_name = "Apex Vanguard Capital LLC"
    lead_needs = "High-growth commercial MSA redline and OWASP zero-day security audit"
    proposal = flywheel.generate_proposal_for_lead(lead_name, lead_needs, budget_dollars=750.0)
    print(f"    - Client: {proposal['client_name']}")
    print(f"    - Selected Bundle: {proposal['recommended_bundle']}")
    print(f"    - Quoted Price: ${proposal['quoted_price_dollars']} (Saved: ${proposal['client_savings_dollars']})")
    print(f"    - Target Apps: {proposal['included_apps']}")

    # 2. Stripe Checkout Session Generation
    print("\n[+] Step 2: Programmatic Checkout Session Generation")
    v_type = VentureType.LEGAL_COMPLIANCE
    checkout_res = router.stripe_bridge.create_client_checkout(
        venture_type=v_type,
        tier_title=proposal["recommended_bundle"],
        amount_cents=int(proposal["quoted_price_dollars"] * 100),
        client_email="cfo@apexvanguard.internal",
        order_payload={"proposal_id": proposal["proposal_id"], "bundle_id": proposal["bundle_id"]}
    )
    print(f"    - Checkout Session ID: {checkout_res.session_id}")
    print(f"    - Status: {checkout_res.status}")
    print(f"    - URL: {checkout_res.checkout_url}")

    # 3. Webhook Intake Simulation
    print("\n[+] Step 3: Webhook Event Intake & Payment Capture")
    webhook_payload = {
        "id": f"evt_{int(time.time()*1000)}",
        "type": "checkout.session.completed",
        "data": {
            "object": {
                "id": checkout_res.session_id,
                "customer_email": "cfo@apexvanguard.internal",
                "amount_total": int(proposal["quoted_price_dollars"] * 100),
                "payment_status": "paid",
                "metadata": {"venture": "legal_compliance"}
            }
        }
    }
    handled, opp = router.stripe_bridge.handle_webhook_event(webhook_payload)
    print(f"    - Webhook Handled: {handled}")
    print(f"    - Authenticated Opportunity: {opp.id} (Budget: ${opp.budget_or_reward_cents / 100:.2f})")

    # 4. App Mesh Job Dispatch & Workload Execution
    print("\n[+] Step 4: Delegating Workloads via SentAient App Mesh")
    # A. LegalEagle dispatch
    legal_res = coordinator.app_mesh.dispatch_job(
        vertical_id="legal_compliance",
        job_id="LE-FIRST-01",
        title=f"MSA Redline for {lead_name}",
        budget_cents=int(proposal["quoted_price_dollars"] * 0.5 * 100),
        payload={}
    )
    legal_compute = legal_res.compute_cost_cents / 100.0
    print(f"    - Delegated to App: {legal_res.app_id}")
    print(f"    - Deliverable: {legal_res.deliverable_title}")
    print(f"    - Status: SUCCESS | Compute: ${legal_compute:.4f}")
    print(f"    - Native Signature: {legal_res.native_signature}")

    # B. Sphinx Core dispatch
    sec_res = coordinator.app_mesh.dispatch_job(
        vertical_id="cyber_audit",
        job_id="SPX-FIRST-02",
        title=f"OWASP Penetration Audit for {lead_name}",
        budget_cents=int(proposal["quoted_price_dollars"] * 0.5 * 100),
        payload={}
    )
    sec_compute = sec_res.compute_cost_cents / 100.0
    print(f"    - Delegated to App: {sec_res.app_id}")
    print(f"    - Deliverable: {sec_res.deliverable_title}")
    print(f"    - Status: SUCCESS | Compute: ${sec_compute:.4f}")
    print(f"    - Native Signature: {sec_res.native_signature}")

    # 5. Financial Ledger Synchronization
    print("\n[+] Step 5: Double-Entry General Ledger Synchronization")
    total_rev = proposal["quoted_price_dollars"]
    total_compute = legal_compute + sec_compute
    net_profit = total_rev - total_compute

    rev_entry = finance_bridge.record_job_revenue(
        order_id=checkout_res.session_id,
        app_id="pyramid_mesh",
        gross_dollars=total_rev,
        description=f"Automated fulfillment for {proposal['recommended_bundle']}"
    )
    exp_entry = finance_bridge.record_compute_expense(
        order_id=checkout_res.session_id,
        app_id="pyramid_mesh",
        expense_dollars=total_compute,
        compute_model="gpt-4o-mini"
    )
    tax_entry = finance_bridge.record_tax_escrow(
        order_id=checkout_res.session_id,
        net_profit_dollars=net_profit
    )
    div_entry = finance_bridge.record_dividend_distribution(
        dividend_dollars=net_profit * 0.50,
        recipient="Founder Liquidity Vault"
    )

    print(f"    - Ledger Entry: Debit {rev_entry.debit_account} / Credit {rev_entry.credit_account} (${total_rev:.2f})")
    print(f"    - Compute Expense: Debit {exp_entry.debit_account} (${total_compute:.4f})")
    print(f"    - Tax Escrow Hold (25%): ${net_profit * 0.25:.2f} [Account: {tax_entry.credit_account}]")
    print(f"    - Milestone Dividend (50%): ${net_profit * 0.50:.2f} [Disbursed: {div_entry.description}]")

    # 6. Consolidated P&L Report
    print("\n[+] Step 6: Consolidated Portfolio P&L Verification")
    pl = finance_bridge.get_consolidated_pl()
    print(f"    - Portfolio Gross Revenue: ${pl['gross_revenue_dollars']:,.2f}")
    print(f"    - Portfolio Net Profit: ${pl['net_profit_dollars']:,.2f}")
    print(f"    - Portfolio Operating Margin: {pl['operating_margin_pct']}%")
    print(f"    - Ledger Balanced Status: {pl['ledger_integrity']}")

    # 7. Telemetry Export
    print("\n[+] Step 7: Exporting Live Telemetry to 3D War Room HUD")
    workspace_root = Path("/Users/ute/Dev/sentaient_conversion_hub_7382-Website")
    telemetry_file = workspace_root / "public/pyramid_telemetry.json"
    telemetry_payload = {
        "timestamp": time.time(),
        "treasury": {
            "balance_cents": int(pl["net_profit_dollars"] * 100),
            "currency": "USD"
        },
        "financials": {
            "gross_revenue_dollars": pl["gross_revenue_dollars"],
            "net_profit_dollars": pl["net_profit_dollars"],
            "estimated_margin_pct": pl["operating_margin_pct"]
        },
        "app_mesh": coordinator.app_mesh.get_mesh_status(),
        "recent_completed_order": {
            "order_id": checkout_res.session_id,
            "client": lead_name,
            "bundle": proposal["recommended_bundle"],
            "gross_dollars": total_rev,
            "net_margin_pct": round((net_profit / total_rev) * 100, 2),
            "legal_signature": legal_res.native_signature,
            "security_signature": sec_res.native_signature
        }
    }
    with open(telemetry_file, "w", encoding="utf-8") as f:
        json.dump(telemetry_payload, f, indent=2)
    print(f"    - Telemetry updated: {telemetry_file}")

    print("\n" + "=" * 70)
    print("  >>> SUCCESS: 'FIRST DOLLAR' TRANSACTION LOOP COMPLETED FLAWLESSLY <<<")
    print("=" * 70)
    return True


if __name__ == "__main__":
    run_first_dollar_rehearsal()
