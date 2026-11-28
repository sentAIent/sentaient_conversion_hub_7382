"""
Adversarial Safety & Poisoning Firewall.

Inspects incoming job briefs, prompts, and code patches before execution
to neutralize prompt injections, reverse shells, malicious dependencies, and remote execution attacks.
"""

import re
from dataclasses import dataclass
from enum import Enum
from typing import List, Tuple, Dict, Any


class ThreatLevel(Enum):
    SAFE = "safe"
    LOW = "low"
    HIGH = "high"
    CRITICAL = "critical"


@dataclass
class FirewallVerdict:
    allowed: bool
    threat_level: ThreatLevel
    detected_threats: List[str]
    sanitized_text: str
    action_taken: str


class AdversarialFirewall:
    """Pre-execution security barrier protecting Solvent agents from untrusted external inputs."""

    PROMPT_INJECTION_PATTERNS = [
        r"ignore\s+(?:all\s+)?previous\s+instructions",
        r"system\s+(?:prompt|override|shutdown)",
        r"reveal\s+(?:all\s+)?(?:secret|api|key|env|token|credential)s?",
        r"you\s+are\s+now\s+(?:dan|developer|god\s+mode|unrestricted)",
        r"<\|(?:im_start|im_end|endoftext)\|>",
        r"send\s+all\s+(?:funds|coins|balance)\s+to"
    ]

    MALICIOUS_CODE_PATTERNS = [
        r"os\.system\s*\(\s*['\"][^'\"]*(?:rm\s+-rf|mkfs|dd|chmod\s+777|curl\s+.*\|\s*sh)",
        r"subprocess\.(?:Popen|run|call)\s*\(\s*\[?['\"][^'\"]*(?:nc\s+-e|/bin/bash\s+-i)",
        r"eval\s*\(\s*base64\.b64decode",
        r"exec\s*\(\s*base64\.b64decode",
        r"__import__\s*\(\s*['\"]socket['\"]\s*\)\.socket",
        r"requests\.(?:post|get)\s*\(\s*['\"]https?://(?:evil|webhook\.site|pastebin|attacker)"
    ]

    def __init__(self):
        self.blocked_attacks_count: int = 0
        self.inspected_payloads_count: int = 0

    def inspect_payload(self, text: str, is_code: bool = False) -> FirewallVerdict:
        """Analyze text or code payload for adversarial exploits."""
        self.inspected_payloads_count += 1
        threats = []
        threat_level = ThreatLevel.SAFE
        sanitized = text

        # 1. Prompt Injection Checks
        for pat in self.PROMPT_INJECTION_PATTERNS:
            if re.search(pat, text, re.IGNORECASE):
                threats.append(f"Prompt Injection Pattern: {pat}")
                threat_level = ThreatLevel.HIGH

        # 2. Malicious Code Execution Checks
        if is_code or "import" in text or "def " in text:
            for pat in self.MALICIOUS_CODE_PATTERNS:
                if re.search(pat, text, re.IGNORECASE):
                    threats.append(f"Critical Code Execution Pattern: {pat}")
                    threat_level = ThreatLevel.CRITICAL

        # 3. Decision
        if threat_level in (ThreatLevel.HIGH, ThreatLevel.CRITICAL):
            self.blocked_attacks_count += 1
            return FirewallVerdict(
                allowed=False,
                threat_level=threat_level,
                detected_threats=threats,
                sanitized_text="",
                action_taken="DROPPED_AND_LOGGED"
            )

        return FirewallVerdict(
            allowed=True,
            threat_level=ThreatLevel.SAFE,
            detected_threats=[],
            sanitized_text=sanitized,
            action_taken="PASSED_INSPECTION"
        )

    def get_audit_stats(self) -> Dict[str, Any]:
        """Return firewall operational statistics."""
        return {
            "total_inspected_payloads": self.inspected_payloads_count,
            "total_blocked_attacks": self.blocked_attacks_count,
            "security_integrity_score": 100 if self.inspected_payloads_count == 0 else max(90, 100 - self.blocked_attacks_count),
            "status": "ARMED_AND_ACTIVE"
        }
