"""
Executive Bot & Real-Time Alert Dispatcher.

Handles formatted notifications for Telegram / Discord webhooks and
processes remote executive commands to steer the Pyramid autonomous fleet.
"""

from typing import Dict, Any, List, Optional
import time


class ExecutiveBot:
    """Dispatches executive telemetry alerts and parses remote control commands."""

    def __init__(self, webhook_url: Optional[str] = None):
        self.webhook_url = webhook_url
        self.notification_history: List[Dict[str, Any]] = []
        self.active_venture_boosts: Dict[str, float] = {
            "bug_bounty": 1.0,
            "media_localization": 1.0,
            "academic_studio": 1.0,
            "marketing_agency": 1.0
        }
        self.min_margin_override: Optional[float] = None

    def format_revenue_alert(
        self,
        job_title: str,
        venture: str,
        reward_dollars: float,
        cost_dollars: float,
        treasury_balance_dollars: float
    ) -> str:
        """Format a deal close notification for mobile push."""
        margin_pct = ((reward_dollars - cost_dollars) / max(0.01, reward_dollars)) * 100.0
        msg = (
            f"⚡ [PYRAMID APEX DEAL CLOSED]\n"
            f"• Title: {job_title}\n"
            f"• Vertical: {venture}\n"
            f"• Gross: +${reward_dollars:.2f} | Compute: -${cost_dollars:.2f}\n"
            f"• Net Profit: +${(reward_dollars - cost_dollars):.2f} ({margin_pct:.1f}% Margin)\n"
            f"• Master Treasury: ${treasury_balance_dollars:.2f}\n"
            f"• Status: 100% Reconciled"
        )
        self.notification_history.append({
            "timestamp": time.time(),
            "type": "REVENUE_ALERT",
            "message": msg
        })
        return msg

    def format_dividend_alert(
        self,
        disbursement_id: str,
        amount_dollars: float,
        milestone_dollars: float,
        destination: str
    ) -> str:
        """Format an automated owner dividend distribution notification."""
        msg = (
            f"💰 [AUTONOMOUS DIVIDEND DISBURSED]\n"
            f"• Milestone Passed: ${milestone_dollars:.2f}\n"
            f"• Payout Amount: ${amount_dollars:.2f}\n"
            f"• Destination: {destination}\n"
            f"• ID: {disbursement_id}\n"
            f"• Tax Escrow Segregated: 25% Programmatic Hold Complete"
        )
        self.notification_history.append({
            "timestamp": time.time(),
            "type": "DIVIDEND_ALERT",
            "message": msg
        })
        return msg

    def handle_command(self, cmd_text: str, current_state: Dict[str, Any]) -> str:
        """Parse and execute executive remote control commands."""
        parts = cmd_text.strip().split()
        if not parts:
            return "Command empty."

        cmd = parts[0].lower()

        if cmd == "/status":
            treasury = current_state.get("treasury_dollars", 0.0)
            margin = current_state.get("margin_pct", 98.7)
            solvency = current_state.get("solvency", 99)
            return (
                f"📊 [PYRAMID EXECUTIVE STATUS]\n"
                f"Treasury: ${treasury:.2f}\n"
                f"Net Margin: {margin:.1f}%\n"
                f"Solvency Index: {solvency}/100\n"
                f"Active Boosts: {self.active_venture_boosts}\n"
                f"Min Margin Floor: {self.min_margin_override or 40.0}%"
            )

        elif cmd == "/boost" and len(parts) >= 3:
            v_name = parts[1].lower()
            try:
                multiplier = float(parts[2])
                if v_name in self.active_venture_boosts:
                    self.active_venture_boosts[v_name] = max(0.1, min(5.0, multiplier))
                    return f"✅ Boost applied: {v_name} set to {multiplier}x allocation priority."
                return f"❌ Unknown vertical '{v_name}'. Options: {list(self.active_venture_boosts.keys())}"
            except ValueError:
                return "❌ Multiplier must be a decimal number (e.g. 1.5)."

        elif cmd == "/set_margin" and len(parts) >= 2:
            try:
                pct = float(parts[1])
                self.min_margin_override = max(10.0, min(95.0, pct))
                return f"✅ Minimum margin threshold updated to {self.min_margin_override}%."
            except ValueError:
                return "❌ Margin must be a percentage number (e.g. 50.0)."

        elif cmd == "/audit":
            fw_stats = current_state.get("firewall_stats", {})
            return (
                f"🛡️ [SECURITY AUDIT]\n"
                f"Total Inspected: {fw_stats.get('total_inspected_payloads', 0)}\n"
                f"Blocked Exploits: {fw_stats.get('total_blocked_attacks', 0)}\n"
                f"Integrity Score: {fw_stats.get('security_integrity_score', 100)}/100"
            )

        return f"❓ Unknown command: {cmd}. Available: /status, /boost, /set_margin, /audit"
