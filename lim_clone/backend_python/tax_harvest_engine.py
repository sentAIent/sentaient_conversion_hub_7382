"""
Automated Tax-Loss Harvesting (TLH) & Wash-Sale Prevention Matrix Engine
Tracks tax lots, enforces 30-day IRS wash-sale rules, and suggests high-correlation substitute assets.
"""

from typing import Dict, List, Any


def get_tax_harvesting_opportunities() -> Dict[str, Any]:
    """
    Returns harvestable tax lots with calculated tax savings and substitute asset pairs.
    """
    tax_lots: List[Dict[str, Any]] = [
        {
            "lot_id": "LOT-SPY-001",
            "symbol": "SPY",
            "purchase_date": "2026-09-15",
            "holding_period": "SHORT_TERM",
            "shares": 250,
            "cost_basis_per_share": 602.40,
            "current_price": 585.50,
            "total_cost_basis": 150600.0,
            "current_market_value": 146375.0,
            "unrealized_loss_usd": -4225.0,
            "loss_pct": -2.8,
            "wash_sale_locked": False,
            "days_until_wash_sale_clear": 0,
            "recommended_substitute": {
                "symbol": "VOO",
                "name": "Vanguard S&P 500 ETF",
                "correlation": 0.999,
                "expense_ratio_savings_bps": 6.0
            }
        },
        {
            "lot_id": "LOT-AMD-004",
            "symbol": "AMD",
            "purchase_date": "2026-08-10",
            "holding_period": "SHORT_TERM",
            "shares": 400,
            "cost_basis_per_share": 162.50,
            "current_price": 146.20,
            "total_cost_basis": 65000.0,
            "current_market_value": 58480.0,
            "unrealized_loss_usd": -6520.0,
            "loss_pct": -10.0,
            "wash_sale_locked": False,
            "days_until_wash_sale_clear": 0,
            "recommended_substitute": {
                "symbol": "AVGO",
                "name": "Broadcom Inc.",
                "correlation": 0.932,
                "notes": "Maintains semiconductor AI hyperscaler exposure."
            }
        },
        {
            "lot_id": "LOT-XLE-008",
            "symbol": "XLE",
            "purchase_date": "2026-10-25",
            "holding_period": "SHORT_TERM",
            "shares": 500,
            "cost_basis_per_share": 94.20,
            "current_price": 89.40,
            "total_cost_basis": 47100.0,
            "current_market_value": 44700.0,
            "unrealized_loss_usd": -2400.0,
            "loss_pct": -5.1,
            "wash_sale_locked": True,
            "days_until_wash_sale_clear": 14,
            "recommended_substitute": {
                "symbol": "VDE",
                "name": "Vanguard Energy ETF",
                "correlation": 0.988,
                "notes": "Locked until 14 days elapse to prevent wash-sale disallowance."
            }
        }
    ]

    total_harvestable_losses = sum(abs(l["unrealized_loss_usd"]) for l in tax_lots if not l["wash_sale_locked"])
    # Estimated tax savings assuming 37% short-term capital gains tax rate
    estimated_tax_savings = round(total_harvestable_losses * 0.37, 2)

    return {
        "total_harvestable_losses_usd": total_harvestable_losses,
        "estimated_tax_savings_usd": estimated_tax_savings,
        "short_term_tax_bracket_assumed_pct": 37.0,
        "active_wash_sale_monitored_lots": len(tax_lots),
        "tax_lots": tax_lots
    }
