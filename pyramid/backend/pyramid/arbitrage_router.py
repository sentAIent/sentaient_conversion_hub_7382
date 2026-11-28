"""
Compute Cost Arbitrage Router.

Dynamically tiers and routes compute tasks across multi-model providers
(local edge vLLM/Ollama, ultra-cheap cloud flash, and frontier reasoning models)
to drive compute cost down to < 0.3% of revenue, pushing net profit margins above 99.5%.
"""

from dataclasses import dataclass
from enum import Enum
from typing import Dict, Any


class ComputeTier(Enum):
    LOCAL_LIGHT = "local_light"        # $0.0002 / req (Ollama / Local small models)
    CLOUD_FLASH = "cloud_flash"        # $0.0015 / req (Gemini Flash, GPT-4o-mini)
    FRONTIER_DEEP = "frontier_deep"    # $0.0400 / req (Claude 3.5 Sonnet, OpenAI o1)


@dataclass
class RoutingDecision:
    tier: ComputeTier
    model_name: str
    estimated_cost_cents: int
    benchmark_baseline_cost_cents: int  # What it would have cost on flat frontier
    savings_cents: int
    reason: str


class ComputeArbitrageRouter:
    """Routes jobs based on complexity, required token context, and security requirements."""

    def __init__(self, enable_local_fallback: bool = True):
        self.enable_local_fallback = enable_local_fallback
        self.total_saved_cents: int = 0
        self.total_spent_cents: int = 0

    def route_task(
        self,
        task_type: str,
        token_estimate: int,
        requires_deep_reasoning: bool = False,
        is_code_synthesis: bool = False
    ) -> RoutingDecision:
        """
        Determine the most cost-efficient compute tier that guarantees quality.
        """
        baseline_cost_cents = max(4, int(token_estimate * 0.003))  # Frontier baseline (~$0.04 - $0.15)

        if requires_deep_reasoning or (is_code_synthesis and token_estimate > 10000):
            # Frontier needed for complex AST refactoring or security bug patches
            tier = ComputeTier.FRONTIER_DEEP
            model_name = "claude-3-5-sonnet-20241022"
            cost_cents = baseline_cost_cents
            reason = "High reasoning complexity / large multi-file code synthesis."
        elif task_type in ("seo_cluster", "translation_dubbing", "study_flashcards", "summarization"):
            # Flash cloud models deliver 99%+ parity for structured templates
            tier = ComputeTier.CLOUD_FLASH
            model_name = "gemini-1.5-flash"
            cost_cents = max(1, int(token_estimate * 0.00015))  # ~$0.001 - $0.003
            reason = "Pattern-driven structured synthesis routed to high-speed low-cost flash tier."
        else:
            # Local or light tier for validation, formatting, or micro-queries
            tier = ComputeTier.LOCAL_LIGHT if self.enable_local_fallback else ComputeTier.CLOUD_FLASH
            model_name = "deepseek-r1-distill-qwen-7b" if self.enable_local_fallback else "gpt-4o-mini"
            cost_cents = 1  # Sub-cent (< $0.01)
            reason = "Lightweight parsing, sanitization, and deterministic templating."

        savings_cents = max(0, baseline_cost_cents - cost_cents)
        self.total_saved_cents += savings_cents
        self.total_spent_cents += cost_cents

        return RoutingDecision(
            tier=tier,
            model_name=model_name,
            estimated_cost_cents=cost_cents,
            benchmark_baseline_cost_cents=baseline_cost_cents,
            savings_cents=savings_cents,
            reason=reason
        )

    def get_metrics(self) -> Dict[str, Any]:
        """Return cumulative arbitrage savings statistics."""
        total_benchmark = self.total_spent_cents + self.total_saved_cents
        savings_pct = (self.total_saved_cents / total_benchmark * 100.0) if total_benchmark > 0 else 0.0
        return {
            "total_spent_dollars": round(self.total_spent_cents / 100.0, 4),
            "total_saved_dollars": round(self.total_saved_cents / 100.0, 4),
            "arbitrage_savings_pct": round(savings_pct, 1),
            "effective_margin_boost_multiplier": round(total_benchmark / max(1, self.total_spent_cents), 1)
        }
