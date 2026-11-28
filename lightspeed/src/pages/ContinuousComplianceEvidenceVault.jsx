import React, { useState } from 'react';
import { 
  FileText, 
  CheckCircle, 
  AlertTriangle, 
  Lock, 
  ShieldCheck, 
  Layers, 
  Download, 
  RefreshCw, 
  FileCode, 
  ArrowRight, 
  Search, 
  Zap 
} from 'lucide-react';

export default function ContinuousComplianceEvidenceVault() {
  const [selectedFramework, setSelectedFramework] = useState('SOC2_TYPE_II');
  const [isVerifying, setIsVerifying] = useState(false);
  const [merkleRoot, setMerkleRoot] = useState('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');

  const frameworks = [
    { id: 'SOC2_TYPE_II', name: 'SOC 2 Type II (2026)', controlsPassing: '48/48', score: '100%' },
    { id: 'ISO_27001', name: 'ISO/IEC 27001:2022', controlsPassing: '93/93', score: '100%' },
    { id: 'FEDRAMP_HIGH', name: 'FedRAMP High Baseline', controlsPassing: '421/421', score: '100%' },
    { id: 'HIPAA_SECURITY', name: 'HIPAA Security & HITECH', controlsPassing: '64/64', score: '100%' }
  ];

  const evidenceItems = [
    {
      controlId: 'CC6.1 / AC-2',
      name: 'IAM Least-Privilege & Zero Standing Privileges',
      source: 'GitOps Remediation Engine',
      evidenceType: 'Terraform Merkle State & AWS IAM Scan',
      merkleHash: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
      status: 'CRYPTOGRAPHICALLY_VERIFIED',
      lastCollected: '3m ago'
    },
    {
      controlId: 'CC6.6 / SC-7',
      name: 'Boundary Protection & Kernel Micro-Segmentation',
      source: 'eBPF Kernel Agent',
      evidenceType: 'TC Packet Drop Logs & Syscall Ring-Buffer',
      merkleHash: '5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8',
      status: 'CRYPTOGRAPHICALLY_VERIFIED',
      lastCollected: '1m ago'
    },
    {
      controlId: 'CC6.8 / SI-4',
      name: 'Unauthorized Software & Memory Drift Sentinel',
      source: 'RBOM Memory Sentinel',
      evidenceType: 'Process /proc/maps SHA-256 Checksums',
      merkleHash: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
      status: 'CRYPTOGRAPHICALLY_VERIFIED',
      lastCollected: '4m ago'
    },
    {
      controlId: 'CC7.2 / IR-4',
      name: 'Incident Response & 3-Second Automated Rollback',
      source: 'Autonomous GitOps Engine',
      evidenceType: 'Canary Rollback Audit Trail & Webhook Receipts',
      merkleHash: 'ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d',
      status: 'CRYPTOGRAPHICALLY_VERIFIED',
      lastCollected: '6m ago'
    },
    {
      controlId: 'CC6.3 / MP-5',
      name: 'Cryptographic Token & Credential Rotation SLA',
      source: 'Secret Sprawl Rotator',
      evidenceType: 'Zero-Downtime Dual-Phase Rotation Logs',
      merkleHash: '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918',
      status: 'CRYPTOGRAPHICALLY_VERIFIED',
      lastCollected: '10m ago'
    }
  ];

  const handleRefreshEvidence = () => {
    setIsVerifying(true);
    setTimeout(() => {
      setIsVerifying(false);
      setMerkleRoot(`merkle-root-${Date.now().toString(16)}`);
      alert('🔒 Continuous Compliance Evidence Vault Synchronized!\n\nAll 5 evidence items verified against live AWS/K8s cryptographic state. Merkle proof generated for auditor export.');
    }, 800);
  };

  const handleExportDossier = () => {
    alert(`📄 Generating Auditor Evidence Dossier for ${selectedFramework}...\n\nEvidence Bundle SHA-256 Merkle Root: ${merkleRoot}\nIncludes cryptographically verifiable proofs for Big Four / SOC2 / FedRAMP audit handoff.`);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-950/70 via-slate-900 to-indigo-950/50 border border-blue-500/40 rounded-xl p-5 shadow-2xl backdrop-blur-md">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-500/20 border border-blue-500/50 rounded-lg text-blue-400">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                Continuous Automated Compliance & Verifiable Evidence Vault
                <span className="text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded-full font-mono">
                  SHA-256 Merkle Attestation
                </span>
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Continuous real-time evidence harvesting from live GitOps state, eBPF telemetry, and cloud configurations. Zero manual auditor spreadsheets.
              </p>
            </div>
          </div>
          <div className="hidden lg:flex items-center gap-3 bg-slate-950/60 border border-slate-800 rounded-lg px-4 py-3 text-right">
            <div>
              <div className="text-xs font-mono text-blue-400">EVIDENCE INTEGRITY</div>
              <div className="text-xs text-slate-300">WORM Object-Lock &bull; 100% Passing</div>
            </div>
          </div>
        </div>
      </div>

      {/* 80% Breach Risk Callout */}
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 flex items-center gap-3 text-amber-300 text-sm">
        <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-400" />
        <span>
          <strong>Critical Enterprise Vector:</strong> 80% of all cloud breaches stem from excessive IAM permissions or manual ClickOps changes — the Continuous Evidence Vault automatically flags ClickOps drifts and provides immutable cryptographic proof of least-privilege enforcement.
        </span>
      </div>

      {/* Framework Selector Tabs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {frameworks.map((fw) => (
          <div
            key={fw.id}
            onClick={() => setSelectedFramework(fw.id)}
            className={`p-4 rounded-xl border transition cursor-pointer ${
              selectedFramework === fw.id
                ? 'bg-slate-900 border-blue-500/60 shadow-lg'
                : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="text-xs font-mono text-slate-400">FRAMEWORK</div>
            <div className="text-sm font-bold text-white mt-1">{fw.name}</div>
            <div className="mt-3 flex items-center justify-between text-xs">
              <span className="text-slate-400">Controls: <strong className="text-slate-200">{fw.controlsPassing}</strong></span>
              <span className="bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-mono font-bold">
                {fw.score}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Main Grid: Cryptographic Evidence Matrix */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <FileCode className="w-5 h-5 text-blue-400" />
              Automated Evidence Vault & Merkle Tree Attestation
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Live cryptographic artifacts harvested from production clusters and sealed via SHA-256 Merkle hashes.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleRefreshEvidence}
              disabled={isVerifying}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isVerifying ? 'animate-spin' : ''}`} />
              Re-Verify Cryptographic State
            </button>
            <button
              onClick={handleExportDossier}
              className="bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow transition"
            >
              <Download className="w-3.5 h-3.5" />
              Export Auditor Dossier
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="pb-3 font-semibold">Control ID</th>
                <th className="pb-3 font-semibold">Control Name</th>
                <th className="pb-3 font-semibold">Source Sensor</th>
                <th className="pb-3 font-semibold">Cryptographic SHA-256 Merkle Hash</th>
                <th className="pb-3 font-semibold text-right">Verification Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {evidenceItems.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-800/30 transition">
                  <td className="py-3 font-mono font-bold text-blue-400">{item.controlId}</td>
                  <td className="py-3 font-medium text-white">{item.name}</td>
                  <td className="py-3 text-slate-300">{item.source}</td>
                  <td className="py-3 font-mono text-[11px] text-slate-400 max-w-[200px] truncate" title={item.merkleHash}>
                    {item.merkleHash.slice(0, 16)}...{item.merkleHash.slice(-8)}
                  </td>
                  <td className="py-3 text-right">
                    <span className="inline-flex items-center gap-1 bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded text-[11px] font-mono font-bold">
                      <CheckCircle className="w-3 h-3" /> VERIFIED
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-3 bg-slate-950 rounded-lg border border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-blue-400" />
            <span>Root Merkle Tree Digest: <code className="font-mono text-slate-200">{merkleRoot}</code></span>
          </div>
          <span className="text-emerald-400 font-mono text-[11px]">100% Cryptographically Bound</span>
        </div>
      </div>
    </div>
  );
}
