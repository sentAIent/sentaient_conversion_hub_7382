import React, { useState } from 'react';
import { 
  ShieldAlert, 
  AlertTriangle, 
  CheckCircle, 
  Zap, 
  RotateCcw, 
  Lock, 
  Sliders, 
  Activity, 
  Terminal, 
  ArrowRight, 
  Eye, 
  Layers, 
  FileCode, 
  RefreshCw, 
  TrendingDown,
  Globe,
  Radio
} from 'lucide-react';

export default function CISOWarRoomKillChain() {
  const [activeIncidentId, setActiveIncidentId] = useState('INC-2026-9042');
  const [isExecutingContainment, setIsExecutingContainment] = useState(false);
  const [containmentComplete, setContainmentComplete] = useState(false);

  const killChainPhases = [
    {
      phase: '1. Initial Access',
      source: 'Zero-Trust Browser Shield',
      indicator: 'Credential Phishing Intercept',
      details: 'Developer browser paste blocked for AWS root secret key on lookalike domain (sentaient-cloud-login.net).',
      status: 'INTERCEPTED',
      timestamp: '14:22:01'
    },
    {
      phase: '2. Reconnaissance',
      source: 'Canary Honeynet',
      indicator: 'Decoy IAM Role Enumeration',
      details: 'Adversary probed honeytoken role "arn:aws:iam::1290384:role/honey-s3-admin" from external ASN 14061.',
      status: 'FLAGGED',
      timestamp: '14:23:44'
    },
    {
      phase: '3. Privilege Escalation',
      source: 'Runtime Observability (OTel)',
      indicator: 'iam:PassRole Anomaly in Trace',
      details: 'Microservice trace "trace-4f91" observed invoking unmapped iam:PassRole to elevate compute privileges.',
      status: 'DETECTED',
      timestamp: '14:25:12'
    },
    {
      phase: '4. Memory Drift',
      source: 'RBOM Dynamic Memory Sentinel',
      indicator: 'Anonymous PROT_EXEC Page',
      details: 'Thread in pod "auth-service-78bf" allocated unlinked executable memory buffer matching Meterpreter shellcode.',
      status: 'FREEZE_READY',
      timestamp: '14:26:05'
    },
    {
      phase: '5. Lateral Blast Radius',
      source: 'Blast Radius Simulator',
      indicator: 'RDS Crown Jewel Traversal',
      details: 'Choke-point path traverses VPC peering connection to "db-customer-master-prod". Traversal risk: 94%.',
      status: 'CHOKEPOINT_ACTIVE',
      timestamp: '14:27:18'
    }
  ];

  const handleExecuteEmergencyContainment = () => {
    setIsExecutingContainment(true);
    setTimeout(() => {
      setIsExecutingContainment(false);
      setContainmentComplete(true);
      alert('🔒 3-SECOND COLLABORATIVE CONTAINMENT COMPLETED!\n\n1. Target cgroup frozen via kernel probe.\n2. Least-privilege Terraform PR dispatched with Merkle signature.\n3. Active IAM & OAuth sessions revoked across all cloud accounts.');
    }, 1200);
  };

  return (
    <div className="space-y-6">
      {/* CISO War Room Header */}
      <div className="bg-gradient-to-r from-red-950/70 via-slate-900 to-amber-950/50 border border-red-500/40 rounded-xl p-5 shadow-2xl backdrop-blur-md">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-400">
              <Radio className="w-8 h-8 animate-pulse" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                Executive CISO Incident War Room & Active Kill-Chain Canvas
                <span className="text-xs bg-red-500/20 text-red-400 border border-red-500/30 px-2 py-0.5 rounded-full font-mono">
                  ACTIVE WAR ROOM: {activeIncidentId}
                </span>
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Multi-vector MITRE ATT&CK kill-chain synthesis correlating signals from Zero-Trust Browser Shield, Canary Honeynets, OTel Traces, and RBOM Memory Drift.
              </p>
            </div>
          </div>
          <div className="hidden lg:flex items-center gap-3 bg-slate-950/60 border border-slate-800 rounded-lg px-4 py-3 text-right">
            <div>
              <div className="text-xs font-mono text-red-400">DEFENSE POSTURE</div>
              <div className="text-xs text-slate-300">DEFCON 2 &bull; Active Containment Engaged</div>
            </div>
          </div>
        </div>
      </div>

      {/* 80% Breach Risk Callout */}
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 flex items-center gap-3 text-amber-300 text-sm">
        <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-400" />
        <span>
          <strong>Critical Enterprise Vector:</strong> 80% of all cloud breaches stem from excessive IAM permissions or manual ClickOps changes — the CISO War Room isolates lateral traversal paths at the choke-point before exfiltration completes.
        </span>
      </div>

      {/* 1-Click Collaborative Containment Bar */}
      <div className="bg-slate-900 border border-red-500/50 rounded-xl p-4 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <div className="text-sm font-bold text-white flex items-center gap-2">
            <Lock className="w-4 h-4 text-red-400" />
            1-Click Multi-Vector Emergency Containment
          </div>
          <p className="text-xs text-slate-300 mt-0.5">
            Synchronously freeze compromised cgroups, dispatch least-privilege GitOps PR, and purge IAM sessions in &lt;3s.
          </p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          {containmentComplete ? (
            <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 rounded-lg">
              <CheckCircle className="w-4 h-4" /> Containment Fully Enforced across Fleet
            </div>
          ) : (
            <button
              onClick={handleExecuteEmergencyContainment}
              disabled={isExecutingContainment}
              className="w-full md:w-auto bg-red-600 hover:bg-red-500 text-white font-bold text-xs px-6 py-2.5 rounded-lg shadow-lg flex items-center justify-center gap-2 transition"
            >
              <Zap className="w-4 h-4" />
              {isExecutingContainment ? 'Executing 3s Containment...' : 'Execute Immediate Containment'}
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Kill Chain Timeline & Cross-Vector Correlation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-red-400" />
            Live MITRE ATT&CK Unified Kill-Chain Timeline
          </h3>

          <div className="relative border-l-2 border-red-500/30 ml-4 pl-6 space-y-6">
            {killChainPhases.map((phase, idx) => (
              <div key={idx} className="relative group">
                {/* Dot */}
                <div className="absolute -left-[31px] top-1.5 w-4 h-4 rounded-full bg-slate-950 border-2 border-red-500 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-red-400"></div>
                </div>

                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 hover:border-red-500/40 transition">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-mono font-bold text-red-400">{phase.phase}</span>
                      <h4 className="text-sm font-semibold text-white mt-0.5">{phase.indicator}</h4>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] font-mono text-slate-500">{phase.timestamp}</span>
                      <div className="text-xs font-mono font-semibold text-emerald-400 mt-0.5">{phase.status}</div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 mt-2 bg-slate-950 p-2.5 rounded border border-slate-800/80">
                    {phase.details}
                  </p>

                  <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                    <span>Source Sensor: <strong className="text-slate-200">{phase.source}</strong></span>
                    <span className="text-slate-500 font-mono text-[11px]">Vector ID: {activeIncidentId}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Incident Summary Card */}
        <div className="space-y-4">
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
            Active Threat Dossier
          </h3>

          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-4">
            <div>
              <div className="text-xs text-slate-400">Target Environment</div>
              <div className="text-sm font-semibold text-white mt-0.5">AWS US-East-1 (PCI Production)</div>
            </div>

            <div>
              <div className="text-xs text-slate-400">Adversary Infrastructure</div>
              <div className="text-sm font-mono text-red-400 mt-0.5">198.51.100.44 (ASN 14061)</div>
            </div>

            <div>
              <div className="text-xs text-slate-400">Blast Radius Exposure</div>
              <div className="text-sm font-semibold text-amber-400 mt-0.5">3 Crown-Jewel S3 Buckets, 1 RDS Master</div>
            </div>

            <div className="pt-2 border-t border-slate-800 space-y-2">
              <div className="text-xs font-bold text-slate-300">Synchronized Containment Protocol:</div>
              <div className="text-xs text-slate-400 space-y-1">
                <div>✓ <strong>Step 1:</strong> Freeze container PID via cgroups v2</div>
                <div>✓ <strong>Step 2:</strong> Invalidate AWS STS temporary session tokens</div>
                <div>✓ <strong>Step 3:</strong> Sever lateral network traffic via eBPF TC hook</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
