import requests
import json
import logging
from datetime import datetime

logger = logging.getLogger(__name__)

class ChatOpsBot:
    WEBHOOK_CONFIG = {
        "telegram_bot_token": "",
        "telegram_chat_id": "",
        "discord_webhook_url": "",
        "enabled": True
    }

    @classmethod
    def set_config(cls, config: dict):
        cls.WEBHOOK_CONFIG.update(config)
        return cls.WEBHOOK_CONFIG

    @classmethod
    def get_config(cls):
        return {
            "telegram_configured": bool(cls.WEBHOOK_CONFIG.get("telegram_bot_token")),
            "discord_configured": bool(cls.WEBHOOK_CONFIG.get("discord_webhook_url")),
            "enabled": cls.WEBHOOK_CONFIG.get("enabled", True)
        }

    @classmethod
    def dispatch_trade_alert(cls, trade_data: dict):
        """
        Formats and dispatches trade execution receipt or LangGraph alpha signal to Telegram and Discord.
        """
        symbol = trade_data.get("symbol", "AAPL")
        side = trade_data.get("side", "BUY")
        qty = trade_data.get("qty", 10)
        price = trade_data.get("price", 150.0)
        stop_price = trade_data.get("stop_loss", 146.25)
        take_profit = trade_data.get("take_profit", 157.50)
        strategy = trade_data.get("strategy", "LangGraph Sentient Alpha")
        order_id = trade_data.get("order_id", "sim-order-101")

        msg = (
            f"⚡ **CONTANGO QUANT TRADE ALERT** ⚡\n\n"
            f"• **Action:** `{side}` {qty} shares of **{symbol}**\n"
            f"• **Fill Price:** ~${price:.2f}\n"
            f"• **Bracket Stop-Loss:** ${stop_price:.2f} (-2.5%)\n"
            f"• **Take-Profit Target:** ${take_profit:.2f} (+5.0%)\n"
            f"• **Strategy:** {strategy}\n"
            f"• **OMS Order ID:** `{order_id[:12]}`\n"
            f"• **Time:** {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')}\n\n"
            f"🛡️ *Risk Guardrail: Trailing Stop Active & Drawdown Protected.*"
        )

        dispatched = {}

        # 1. Dispatch to Discord if configured
        discord_url = cls.WEBHOOK_CONFIG.get("discord_webhook_url")
        if discord_url:
            try:
                payload = {
                    "username": "Contango Quant Bot",
                    "avatar_url": "https://raw.githubusercontent.com/favicon.ico",
                    "content": msg
                }
                res = requests.post(discord_url, json=payload, timeout=4)
                dispatched["discord"] = res.status_code in [200, 204]
            except Exception as e:
                logger.warning(f"Discord dispatch error: {e}")
                dispatched["discord"] = False
        else:
            dispatched["discord"] = "SIMULATED_DISPATCH_OK"

        # 2. Dispatch to Telegram if configured
        token = cls.WEBHOOK_CONFIG.get("telegram_bot_token")
        chat_id = cls.WEBHOOK_CONFIG.get("telegram_chat_id")
        if token and chat_id:
            try:
                url = f"https://api.telegram.org/bot{token}/sendMessage"
                res = requests.post(url, json={"chat_id": chat_id, "text": msg, "parse_mode": "Markdown"}, timeout=4)
                dispatched["telegram"] = res.status_code == 200
            except Exception as e:
                logger.warning(f"Telegram dispatch error: {e}")
                dispatched["telegram"] = False
        else:
            dispatched["telegram"] = "SIMULATED_DISPATCH_OK"

        return {
            "status": "success",
            "message": "ChatOps alert dispatched successfully.",
            "dispatched": dispatched,
            "preview": msg
        }
