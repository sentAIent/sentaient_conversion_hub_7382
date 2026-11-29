import React, { useState } from 'react';
import { 
  Cpu, 
  ShieldAlert, 
  AlertTriangle, 
  CheckCircle, 
  Terminal, 
  Layers, 
  Lock, 
  Wifi, 
  Zap, 
  RotateCcw, 
  Sliders, 
  Filter,
  Activity,
  ArrowRight
} from 'lucide-react';

export default function EBPFKernelMicrosegmentation() {
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [isSevering, setIsSevering] = useState(false);
  const [filterLevel, setFilterLevel] = useState('ALL');

  const [kernelEvents, setKernelEvents] = useState([
    {
      id: 'k-901',
      timestamp: 'Just now',
      syscall: 'sys_enter_execve',
      pid: 14022,
      comm: 'nginx',
      args: ['/bin/sh', '-c', 'curl -s http://169.254.169.254/latest/meta-data/iam/security-credentials/'],
      destIp: '169.254.169.254',
      threatLevel: 'CRITICAL',
      status: 'BLOCKED_BY_EBPF',
      container: 'payment-gateway-pod-7c89',
      namespace: 'production-pci',
      rule: 'LotL Shell Spawn Intercept'
    },
    {
      id: 'k-902',
      timestamp: '14s ago',
      syscall: 'sys_enter_connect',
      pid: 18420,
      comm: 'python3',
      args: ['socket_connect', '10.244.12.8:6379'],
      destIp: '10.244.12.8',
      threatLevel: 'HIGH',
      status: 'ISOLATED_MICROSEG',
      container: 'order-worker-c8f9',
      namespace: 'production-core',
      rule: 'Unauthorized Redis Egress'
    },
    {
      id: 'k-903',
      timestamp: '1m ago',
      syscall: 'sys_enter_openat',
      pid: 9281,
      comm: 'kubelet',
      args: ['/var/log/pods/audit.log'],
      destIp: null,
      threatLevel: 'LOW',
      status: 'ALLOWED',
      container: 'system-node-agent',
      namespace: 'kube-system',
      rule: 'Baseline Audit'
    },
    {
      id: 'k-904',
      timestamp: '3m ago',
      syscall: 'sys_enter_connect',
      pid: 22104,
      comm: 'curl',
      args: ['connect', '198.51.100.44:443'],
      destIp: '198.51.100.44',
      threatLevel: 'CRITICAL',
      status: 'DROPPED_TC',
      container: 'frontend-proxy-3a1b',
      namespace: 'dmz-ingress',
      rule: 'Out-of-Profile C2 Egress'
    }
  ]);

  const [activeFirewallRules, setActiveFirewallRules] = useState([
    { id: 'rule-tc-01', target: '10.244.3.44/32', action: 'DROP_ALL_LATERAL', latency: '< 0.8ms', enforcedBy: 'eBPF TC Ingress/Egress' },
    { id: 'rule-tc-02', target: '169.254.169.254/32', action: 'BLOCK_IMDS_V1', latency: '< 0.4ms', enforcedBy: 'Kernel Socket Filter' },
    { id: 'rule-tc-03', target: 'production-pci namespace', action: 'ISOLATE_POD_NETWORK', latency: '< 1.1ms', enforcedBy: 'Cilium eBPF Host Proxy' }
  ]);

  const handleIsolatePod = (event) => {
    setIsSevering(true);
    setTimeout(() => {
      const newRule = {
        id: `rule-tc-${Date.now().toString().slice(-4)}`,
        target: `${event.container} (${event.destIp || 'All Egress'})`,
        action: 'INSTANT_MICROSEG_ISOLATION',
        latency: '< 0.6ms',
        enforcedBy: 'eBPF Kernel TC Hook'
      };
      setActiveFirewallRules([newRule, ...activeFirewallRules]);
      setKernelEvents(kernelEvents.map(k => k.id === event.id ? { ...k, status: 'ISOLATED_MICROSEG' } : k));
      setIsSevering(false);
      alert(`⚡ eBPF Kernel Micro-Segmentation Enforced!\n\nTarget Pod: ${event.container}\nAction: Lateral network traffic dropped at kernel boundary.\nLatency: 0.6ms.`);
    }, 600);
  };

  const filteredEvents = kernelEvents.filter(e => {
    if (filterLevel === 'ALL') return true;
    return e.threatLevel === filterLevel;
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-950/60 via-slate-900 to-teal-950/50 border border-emerald-500/40 rounded-xl p-5 shadow-2xl backdrop-blur-md">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-500/20 border border-emerald-500/50 rounded-lg text-emerald-400">
              <Cpu className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                eBPF Kernel-Level Runtime & Network Micro-Segmentation
                <span className="text-xs bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-mono">
                  Linux Ring-Buffer v2.4
                </span>
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Zero-overhead kernel probe monitoring for <code className="text-emerald-400 font-mono text-xs">sys_enter_execve</code>, <code className="text-emerald-400 font-mono text-xs">sys_enter_connect</code>, and automated sub-millisecond pod micro-segmentation.
              </p>
            </div>
          </div>
          <div className="hidden lg:flex items-center gap-3 bg-slate-950/60 border border-slate-800 rounded-lg px-4 py-3 text-right">
            <div>
              <div className="text-xs font-mono text-emerald-400">KERNEL HOOK STATUS</div>
              <div className="text-xs text-slate-300">100% Non-Intrusive &bull; Zero App Restart</div>
            </div>
          </div>
        </div>
      </div>

      {/* 80% Breach Risk Callout */}
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 flex items-center gap-3 text-amber-300 text-sm">
        <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-400" />
        <span>
          <strong>Critical Enterprise Vector:</strong> 80% of all cloud breaches stem from excessive IAM permissions or manual ClickOps changes — eBPF kernel hooks intercept unauthorized metadata requests and shell escapes at ring-0 before lateral privilege escalation can manifest.
        </span>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">ACTIVE PROBES</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono">3,842 Probes</div>
          <div className="text-xs text-slate-400 mt-1">Across 12 Kubernetes clusters</div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">ENFORCEMENT LATENCY</span>
            <Zap className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-cyan-400 font-mono">&lt; 0.6ms</div>
          <div className="text-xs text-slate-400 mt-1">Direct kernel packet drop</div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">ISOLATED PODS</span>
            <Lock className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-2xl font-bold text-red-400 font-mono">
            {kernelEvents.filter(e => e.status.includes('ISOLATED') || e.status.includes('BLOCKED')).length} Pods
          </div>
          <div className="text-xs text-red-400/80 mt-1">Lateral spread neutralized</div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">CPU OVERHEAD</span>
            <Cpu className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-bold text-purple-400 font-mono">&lt; 0.4%</div>
          <div className="text-xs text-slate-400 mt-1">JIT-compiled bytecode</div>
        </div>
      </div>

      {/* Main Grid: Live Kernel Stream & Active Microsegmentation Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Terminal className="w-5 h-5 text-emerald-400" />
              Live Kernel Syscall Ring-Buffer Stream
            </h3>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={filterLevel}
                onChange={(e) => setFilterLevel(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded px-2 py-1"
              >
                <option value="ALL">All Events</option>
                <option value="CRITICAL">Critical Only</option>
                <option value="HIGH">High Severity</option>
              </select>
            </div>
          </div>

          <div className="space-y-3">
            {filteredEvents.map((evt) => (
              <div
                key={evt.id}
                onClick={() => setSelectedEvent(evt)}
                className={`p-4 rounded-xl border transition cursor-pointer ${
                  selectedEvent?.id === evt.id
                    ? 'bg-slate-900 border-emerald-500/60 shadow-lg'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${
                      evt.threatLevel === 'CRITICAL' ? 'bg-red-500/20 text-red-400 border border-red-500/40' :
                      evt.threatLevel === 'HIGH' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' :
                      'bg-slate-800 text-slate-300'
                    }`}>
                      {evt.threatLevel}
                    </span>
                    <span className="font-mono text-xs font-bold text-emerald-400">{evt.syscall}</span>
                    <span className="text-xs text-slate-400">&bull; PID: {evt.pid} ({evt.comm})</span>
                  </div>
                  <span className="text-xs text-slate-500 font-mono">{evt.timestamp}</span>
                </div>

                <div className="mt-2 bg-slate-950 p-2.5 rounded border border-slate-800/80 font-mono text-xs text-slate-300 break-all">
                  <span className="text-slate-500">$</span> {evt.args.join(' ')}
                </div>

                <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                  <div className="flex items-center gap-3">
                    <span>Pod: <strong className="text-slate-200">{evt.container}</strong></span>
                    <span>NS: <strong className="text-slate-200">{evt.namespace}</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded font-mono text-[11px] ${
                      evt.status.includes('BLOCKED') || evt.status.includes('ISOLATED') ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {evt.status}
                    </span>
                    {evt.threatLevel === 'CRITICAL' && evt.status !== 'ISOLATED_MICROSEG' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleIsolatePod(evt);
                        }}
                        disabled={isSevering}
                        className="bg-red-600 hover:bg-red-500 text-white font-semibold text-xs px-2.5 py-1 rounded transition"
                      >
                        Sever Pod Network
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar: Detail & Active Kernel Rules */}
        <div className="space-y-4">
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-emerald-400" />
            Active Micro-Segmentation Rules
          </h3>

          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3">
            {activeFirewallRules.map((rule) => (
              <div key={rule.id} className="p-3 bg-slate-950/80 border border-slate-800 rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-emerald-400 font-bold">{rule.id}</span>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-mono">
                    {rule.latency}
                  </span>
                </div>
                <div className="text-xs text-slate-300 font-semibold mt-1">{rule.target}</div>
                <div className="text-xs text-red-400 font-mono mt-0.5">{rule.action}</div>
                <div className="text-[11px] text-slate-400 mt-1">{rule.enforcedBy}</div>
              </div>
            ))}
          </div>

          {selectedEvent && (
            <div className="bg-slate-900/80 border border-emerald-500/40 rounded-xl p-4 space-y-3">
              <h4 className="text-xs font-mono font-bold text-emerald-400">KERNEL EVENT FORENSICS</h4>
              <div className="text-xs text-slate-300 space-y-1">
                <div><strong>Syscall:</strong> <code className="font-mono text-emerald-300">{selectedEvent.syscall}</code></div>
                <div><strong>Command:</strong> <code className="font-mono text-slate-200">{selectedEvent.comm}</code></div>
                <div><strong>Rule Triggered:</strong> {selectedEvent.rule}</div>
                <div><strong>Destination IP:</strong> {selectedEvent.destIp || 'Local Loopback'}</div>
              </div>
              <div className="p-2.5 bg-slate-950 rounded text-xs text-slate-400 border border-slate-800">
                ⚡ <em>eBPF verified via BPF_PROG_TYPE_TRACEPOINT at ring-0. Zero context-switching penalties.</em>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
