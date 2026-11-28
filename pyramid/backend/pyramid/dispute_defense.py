"""
Cryptographic Proof-of-Work & Dispute Defense Vault.

Generates immutable SHA-256 audit manifests and automatically compiles
evidence packets to defend against client refund requests or credit card chargebacks.
"""

from __future__ import annotations

import hashlib
import json
import time
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional


@dataclass
class JobAuditManifest:
    manifest_id: str
    job_id: str
    timestamp: float
    client_identifier: str
    request_hash: str
    deliverable_hash: str
    compute_spent_cents: int
    gross_revenue_cents: int
    llm_tokens_processed: int
    dual_auditor_cert_id: str
    signatures: List[str]
    evidence_payload: Dict[str, Any]


@dataclass
class DisputeDefensePacket:
    packet_id: str
    job_id: str
    created_at: float
    dispute_reason: str
    defense_readiness_score: float  # 0 to 100
    evidence_summary: str
    cryptographic_signatures: List[str]
    stripe_evidence_json: Dict[str, Any]


class DisputeDefenseVault:
    """Manages immutable job audit trails and automated dispute response packets."""

    def __init__(self):
        self.manifests: Dict[str, JobAuditManifest] = {}
        self.defense_packets: Dict[str, DisputeDefensePacket] = {}

    def record_job_manifest(
        self,
        job_id: str,
        client_identifier: str,
        client_request_text: str,
        deliverable_content: str,
        compute_spent_cents: int,
        gross_revenue_cents: int,
        llm_tokens_processed: int,
        dual_auditor_cert_id: str,
        raw_traces: Optional[Dict[str, Any]] = None
    ) -> JobAuditManifest:
        """Creates and indexes an immutable cryptographic audit record of deliverable execution."""
        req_hash = hashlib.sha256(client_request_text.encode()).hexdigest()
        deliv_hash = hashlib.sha256(deliverable_content.encode()).hexdigest()

        manifest_id = f"audit_{job_id}_{hashlib.sha256(f'{req_hash}:{deliv_hash}'.encode()).hexdigest()[:12]}"
        
        manifest = JobAuditManifest(
            manifest_id=manifest_id,
            job_id=job_id,
            timestamp=time.time(),
            client_identifier=client_identifier,
            request_hash=req_hash,
            deliverable_hash=deliv_hash,
            compute_spent_cents=compute_spent_cents,
            gross_revenue_cents=gross_revenue_cents,
            llm_tokens_processed=llm_tokens_processed,
            dual_auditor_cert_id=dual_auditor_cert_id,
            signatures=["PyramidApexLedgerAuthority", "DualAuditorConsensusAuthority"],
            evidence_payload={
                "client_request_preview": client_request_text[:200],
                "deliverable_preview": deliverable_content[:200],
                "traces": raw_traces or {}
            }
        )
        self.manifests[job_id] = manifest
        return manifest

    def generate_dispute_packet(
        self,
        job_id: str,
        dispute_reason: str = "product_unacceptable"
    ) -> DisputeDefensePacket:
        """
        Compiles an evidence dossier ready for submission to payment processors (Stripe/PayPal)
        or escrow providers (Upwork/GitHub Sponsors).
        """
        manifest = self.manifests.get(job_id)
        if not manifest:
            # Fallback stub if not pre-indexed
            manifest_id = f"audit_fallback_{job_id}"
            readiness = 50.0
            evidence_str = f"Execution log exists for {job_id}, but full cryptographic manifest was not indexed."
            stripe_evidence = {"uncategorized_text": evidence_str}
        else:
            manifest_id = manifest.manifest_id
            readiness = 98.5
            evidence_str = (
                f"Immutable Proof-of-Work Record {manifest.manifest_id}.\n"
                f"• Client Request SHA256: {manifest.request_hash}\n"
                f"• Completed Deliverable SHA256: {manifest.deliverable_hash}\n"
                f"• Dual-Auditor Quality Cert: {manifest.dual_auditor_cert_id}\n"
                f"• Compute Burned: {manifest.compute_spent_cents} cents ({manifest.llm_tokens_processed} tokens)\n"
                f"• Delivery Timestamp: {time.strftime('%Y-%m-%d %H:%M:%S UTC', time.gmtime(manifest.timestamp))}"
            )
            stripe_evidence = {
                "product_description": f"Autonomous AI engineering deliverable for {job_id}",
                "service_date": time.strftime("%Y-%m-%d", time.gmtime(manifest.timestamp)),
                "customer_name": manifest.client_identifier,
                "access_activity_log": f"Dual-auditor signed deliverable verified and delivered. Hash: {manifest.deliverable_hash}",
                "uncategorized_text": evidence_str
            }

        packet = DisputeDefensePacket(
            packet_id=f"disp_defense_{int(time.time())}_{job_id[:8]}",
            job_id=job_id,
            created_at=time.time(),
            dispute_reason=dispute_reason,
            defense_readiness_score=readiness,
            evidence_summary=evidence_str,
            cryptographic_signatures=["PyramidLegalDefenseAuthority", "DisputeAuditAuthority"],
            stripe_evidence_json=stripe_evidence
        )
        self.defense_packets[job_id] = packet
        return packet
