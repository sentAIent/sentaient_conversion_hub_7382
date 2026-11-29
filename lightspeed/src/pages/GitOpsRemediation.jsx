import React, { useState } from 'react';
import { 
  GitPullRequest, 
  ShieldAlert, 
  AlertTriangle, 
  CheckCircle, 
  GitBranch, 
  RefreshCw, 
  Layers, 
  RotateCcw, 
  Lock, 
  Check, 
  FileCode, 
  Cpu, 
  ArrowRight,
  TrendingDown,
  ExternalLink 
} from 'lucide-react';

export default function GitOpsRemediation() {
  const [selectedPR, setSelectedPR] = useState(null);
  const [isDeploying, setIsDeploying] = useState(false);
  const [isRollingBack, setIsRollingBack] = useState(false);

  const [remediations, setRemediations] = useState([
    {
      id: 'pr-gitops-412',
      title: 'chore(iam): sever lateral traversal role-bridge & enforce least privilege',
      repo: 'sentinel-infra/terraform-aws-production',
      branch: 'fix/least-privilege-sever-role-devopsadmin',
      targetResource: 'aws_iam_role.devops_admin_bridge',
      status: 'AWAITING_CANARY_APPROVAL',
      errorRateCanary: '0.00% Error Delta',
      rollbackLatency: '2.4s Automated SLA',
      merkleSealHash: '0x88b7194c20184b901a829104bc829104c9182',
      diffSnippet: `--- a/iam/roles.tf
+++ b/iam/roles.tf
-  Action = ["iam:*", "s3:*", "kms:*"]
+  Action = [
+    "s3:GetObject",
+    "kms:Decrypt"
+  ]
+  Condition = {
+    StringEquals = { "aws:PrincipalTag/Department": "Platform" }
+  }`,
      justification: 'Remediates critical blast radius path: Eliminates 84 reachable downstream attack routes.'
    },
    {
      id: 'pr-gitops-413',
      title: 'fix(cicd): pin mutable GitHub Action tags to immutable commit SHAs',
      repo: 'sentinel-core/infrastructure-workflows',
      branch: 'fix/pin-action-hashes-slsa3',
      targetResource: '.github/workflows/production-deploy.yml',
      status: 'CANARY_VERIFIED_MERGED',
      errorRateCanary: '0.00% (5,000 builds passed)',
      rollbackLatency: '1.8s Automated SLA',
      merkleSealHash: '0x33a1029c11824b0192847c901842bc018274',
      diffSnippet: `--- a/.github/workflows/production-deploy.yml
+++ b/.github/workflows/production-deploy.yml
-      - uses: actions/checkout@v3
+      - uses: actions/checkout@b4ffde65f46336ab88eb53be808477a3936bae11
-      - uses: aws-actions/configure-aws-credentials@v2
+      - uses: aws-actions/configure-aws-credentials@010d0da01d0b5a38af31e9c3470dbfdabde70346`,
      justification: 'Eliminates upstream supply chain repo-jacking vulnerability. SLSA Level 3 enforced.'
    },
    {
      id: 'pr-gitops-414',
      title: 'security(k8s): clamp zero-ingress security group on unattached RDS instance',
      repo: 'sentinel-cloud/k8s-terraform-modules',
      branch: 'fix/isolate-unmonitored-rds-port',
      targetResource: 'aws_security_group_rule.rds_postgres_ingress',
      status: 'AWAITING_CANARY_APPROVAL',
      errorRateCanary: 'Pending 1% Canary',
      rollbackLatency: '2.1s Automated SLA',
      merkleSealHash: '0x9924bc019284c102847b019284bc01829471',
      diffSnippet: `--- a/network/security_groups.tf
+++ b/network/security_groups.tf
-  cidr_blocks = ["0.0.0.0/0"]
+  cidr_blocks = ["10.0.128.0/20"]`,
      justification: 'Closes publicly exposed Postgres port 5432 to stop brute-force credential stuffing.'
    }
  ]);

  const handleStartCanary = (prId) => {
    setIsDeploying(true);
    setTimeout(() => {
      setRemediations(prev => prev.map(p => {
        if (p.id === prId) {
          return {
            ...p,
            status: 'CANARY_ACTIVE_1_PERCENT',
            errorRateCanary: '0.00% Delta (Zero Crashes)'
          };
        }
        return p;
      }));
      setIsDeploying(false);
      alert(`Canary 1% Traffic Verification Activated for ${prId}!\n\nAutomated guardrail active: Error rate delta monitored across external microservices. If 5xx errors rise > 0.1%, automated 3-second rollback triggers immediately.`);
    }, 800);
  };

  const handleTriggerRollback = (prId) => {
    setIsRollingBack(true);
    setTimeout(() => {
      setRemediations(prev => prev.map(p => {
        if (p.id === prId) {
          return {
            ...p,
            status: 'ROLLED_BACK_CANARY_SAFE',
            errorRateCanary: '0.00% Reverted'
          };
        }
        return p;
      }));
      setIsRollingBack(false);
      alert(`Automated Rollback Executed in 1.9s!\n\nCanary traffic reverted instantly to previous known-good git commit. Zero production downtime or customer transaction drops.`);
    }, 700);
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner / Core Risk Stat */}
      <div className="bg-gradient-to-r from-emerald-950/60 via-slate-900 to-indigo-950/50 border border-emerald-500/40 rounded-xl p-5 shadow-2xl backdrop-blur-md">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-500/20 border border-emerald-500/50 rounded-lg text-emerald-400">
              <GitPullRequest className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                Autonomous GitOps Self-Healing & Remediation Engine
                <span className="text-xs bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-mono">
                  Closed-Loop Auto-PR & Rollback
                </span>
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Convert discovered attack paths and overly permissive cloud IAM roles into mergeable Terraform & K8s pull requests, protected by 1% canary verification and 3-second automated rollbacks.
              </p>
            </div>
          </div>
          <div className="hidden lg:flex items-center gap-4 bg-slate-950/60 border border-slate-800 rounded-lg p-3 text-right">
            <div>
              <div className="text-xs font-mono text-slate-400">CORE BREACH PREVENTION</div>
              <div className="text-sm font-semibold text-amber-300">
                80% of all cloud breaches stem from excessive IAM permissions or manual ClickOps changes.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">AUTONOMOUS PRS CREATED</span>
            <GitPullRequest className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono">18 Pull Requests</div>
          <div className="text-xs text-slate-400 mt-1">Across 6 infrastructure repositories</div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">CANARY TRAFFIC SLA</span>
            <CheckCircle className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-cyan-400 font-mono">1% Staged Rollout</div>
          <div className="text-xs text-emerald-400 mt-1 flex items-center gap-1">
            <Check className="w-3 h-3" /> 0.00% Error Rate Delta
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">AUTOMATED ROLLBACK</span>
            <RotateCcw className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400 font-mono">&lt; 3.0 Seconds</div>
          <div className="text-xs text-slate-400 mt-1">Instant revert on error spike &gt;0.1%</div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">AUDIT TRAIL INTEGRITY</span>
            <Lock className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-sm font-bold text-indigo-400 font-mono mt-1">Merkle-Tree Sealed</div>
          <div className="text-xs text-slate-400 mt-1">SOC 2 / ISO 27001 Cryptographic Proof</div>
        </div>
      </div>

      {/* Main Grid: Auto-Generated PRs & Diff Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <GitBranch className="w-5 h-5 text-emerald-400" />
              Automated GitOps Pull Requests Queue
            </h3>
            <span className="text-xs text-slate-400 font-mono">Generated from Security Detections</span>
          </div>

          <div className="space-y-3">
            {remediations.map((pr) => (
              <div 
                key={pr.id}
                onClick={() => setSelectedPR(pr)}
                className={`p-4 rounded-xl border transition-all cursor-pointer backdrop-blur-sm ${
                  selectedPR?.id === pr.id 
                    ? 'bg-slate-800/80 border-emerald-500 shadow-lg shadow-emerald-500/10' 
                    : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white font-mono text-sm">{pr.title}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded font-mono ${
                        pr.status === 'CANARY_VERIFIED_MERGED'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : pr.status === 'CANARY_ACTIVE_1_PERCENT'
                          ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 animate-pulse'
                          : pr.status === 'ROLLED_BACK_CANARY_SAFE'
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          : 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                      }`}>
                        {pr.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1 font-mono">
                      Repo: <span className="text-slate-200">{pr.repo}</span> &bull; Branch: <span className="text-emerald-300">{pr.branch}</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5 font-mono">
                      Target: <span className="text-amber-300">{pr.targetResource}</span>
                    </div>
                  </div>

                  <div className="text-right">
                    {pr.status === 'AWAITING_CANARY_APPROVAL' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartCanary(pr.id);
                        }}
                        disabled={isDeploying}
                        className="px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
                      >
                        <PlayIcon className="w-3.5 h-3.5" />
                        Deploy 1% Canary
                      </button>
                    )}
                    {pr.status === 'CANARY_ACTIVE_1_PERCENT' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTriggerRollback(pr.id);
                        }}
                        disabled={isRollingBack}
                        className="px-3 py-1.5 bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-red-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Rollback Canary
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-800/80 text-xs">
                  <div className="text-slate-400 font-medium">Security Justification:</div>
                  <div className="text-emerald-300/90 font-mono mt-0.5">{pr.justification}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Code Diff & Merkle Verification */}
        <div className="space-y-4">
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <FileCode className="w-5 h-5 text-indigo-400" />
            Infrastructure Diff & Cryptographic Seal
          </h3>

          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4 backdrop-blur-sm">
            {selectedPR ? (
              <>
                <div className="pb-3 border-b border-slate-800">
                  <h4 className="font-semibold text-white font-mono text-xs">{selectedPR.title}</h4>
                  <div className="text-[10px] text-slate-400 font-mono mt-0.5">{selectedPR.repo}</div>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-slate-400 block mb-1">Git Unified Diff:</span>
                    <pre className="p-3 bg-slate-950/90 rounded border border-slate-800 text-emerald-300 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap">
                      {selectedPR.diffSnippet}
                    </pre>
                  </div>

                  <div>
                    <span className="text-slate-400 block mb-1">Cryptographic Merkle Seal Hash:</span>
                    <div className="p-2.5 bg-slate-950/80 rounded border border-slate-800 text-indigo-300 font-mono text-[10px] truncate">
                      {selectedPR.merkleSealHash}
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  {selectedPR.status === 'AWAITING_CANARY_APPROVAL' && (
                    <button
                      onClick={() => handleStartCanary(selectedPR.id)}
                      disabled={isDeploying}
                      className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-lg font-semibold text-xs transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-1.5"
                    >
                      <GitPullRequest className="w-4 h-4" />
                      Approve & Dispatch 1% Canary Rollout
                    </button>
                  )}
                  {selectedPR.status === 'CANARY_ACTIVE_1_PERCENT' && (
                    <button
                      onClick={() => handleTriggerRollback(selectedPR.id)}
                      disabled={isRollingBack}
                      className="w-full py-2.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white rounded-lg font-semibold text-xs transition-all shadow-lg shadow-red-500/20 flex items-center justify-center gap-1.5"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Trigger Instant Automated Rollback (&lt;3s)
                    </button>
                  )}
                  {selectedPR.status === 'CANARY_VERIFIED_MERGED' && (
                    <div className="w-full py-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-lg text-center font-semibold text-xs flex items-center justify-center gap-1.5">
                      <CheckCircle className="w-4 h-4" />
                      Canary Verified & Merged to Production
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="text-center py-12 text-slate-500 text-sm">
                <GitPullRequest className="w-10 h-10 mx-auto mb-2 text-slate-600" />
                Select a pull request from the queue to inspect the unified Terraform/K8s diff and monitor 1% canary error delta rates.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function PlayIcon(props) {
  return (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="5 3 19 12 5 21 5 3"></polygon>
    </svg>
  );
}
