import React, { useState } from 'react';
import { 
  Activity, 
  ShieldAlert, 
  AlertTriangle, 
  CheckCircle, 
  Zap, 
  Globe, 
  Clock, 
  Server, 
  ArrowRight, 
  Eye, 
  Layers, 
  Cpu, 
  Filter, 
  Wifi, 
  BarChart2 
} from 'lucide-react';

export default function RuntimeObservabilityOTel() {
  const [selectedTrace, setSelectedTrace] = useState(null);
  const [isCorrelating, setIsCorrelating] = useState(false);

  const [traces, setTraces] = useState([
    {
      id: 'trace-otel-8192a01',
      serviceName: 'checkout-service (Node.js)',
      endpoint: 'POST /v2/checkout/process-payment',
      durationMs: 1482,
      httpStatus: 500,
      timestamp: '2 mins ago',
      status: 'SECURITY_INCIDENT_CORRELATED',
      correlatedEvent: {
        eventType: 'eBPF Kernel Memory Drift & Rogue LD_PRELOAD',
        resource: 'pod/payment-gateway-prod-789c-x2',
        exactTimestampOffset: '+1.4ms from HTTP 500 trigger',
        severity: 'CRITICAL',
        rootCause: 'Injected Cobalt Strike beacon hijacked libc.so connect() hook, causing socket timeout.'
      },
      spans: [
        { name: 'ingress-nginx: proxy_pass', duration: '12ms', status: 'OK' },
        { name: 'checkout-service: auth_validate_jwt', duration: '24ms', status: 'OK' },
        { name: 'checkout-service: stripe_sdk_charge', duration: '1440ms', status: 'CRASH_TIMEOUT' },
        { name: 'checkout-service: db_save_receipt', duration: '6ms', status: 'ABORTED' }
      ]
    },
    {
      id: 'trace-otel-4102b88',
      serviceName: 'inventory-api (Go 1.22)',
      endpoint: 'GET /v1/inventory/items/sku-9921',
      durationMs: 4.2,
      httpStatus: 200,
      timestamp: '5 mins ago',
      status: 'HEALTHY_NORMAL',
      correlatedEvent: null,
      spans: [
        { name: 'ingress-nginx: proxy_pass', duration: '0.8ms', status: 'OK' },
        { name: 'inventory-api: redis_mget', duration: '1.4ms', status: 'OK' },
        { name: 'inventory-api: json_encode', duration: '2.0ms', status: 'OK' }
      ]
    },
    {
      id: 'trace-otel-9910c24',
      serviceName: 'user-profile-worker (Python/FastAPI)',
      endpoint: 'PUT /v1/users/profile/update-avatar',
      durationMs: 820,
      httpStatus: 403,
      timestamp: '14 mins ago',
      status: 'SECURITY_INCIDENT_CORRELATED',
      correlatedEvent: {
        eventType: 'Excessive IAM Permission Abuse & S3 PutObject Deny',
        resource: 'role/UserProfileWorkerLambdaRole',
        exactTimestampOffset: '-0.8ms from HTTP 403 trigger',
        severity: 'HIGH',
        rootCause: 'Policy drift removed s3:PutObject on user-avatars-public bucket.'
      },
      spans: [
        { name: 'api-gateway: authorizer', duration: '18ms', status: 'OK' },
        { name: 'user-profile: s3_put_object', duration: '790ms', status: 'FORBIDDEN_403' },
        { name: 'user-profile: error_formatter', duration: '12ms', status: 'OK' }
      ]
    }
  ]);

  const [edgeRegions] = useState([
    { region: 'us-east-1 (N. Virginia)', latency: '12ms', status: 'OPTIMAL', packetLoss: '0.0%' },
    { region: 'us-west-2 (Oregon)', latency: '38ms', status: 'OPTIMAL', packetLoss: '0.0%' },
    { region: 'eu-central-1 (Frankfurt)', latency: '82ms', status: 'OPTIMAL', packetLoss: '0.0%' },
    { region: 'ap-southeast-1 (Singapore)', latency: '140ms', status: 'ELEVATED_LATENCY', packetLoss: '0.1%' },
    { region: 'sa-east-1 (São Paulo)', latency: '115ms', status: 'OPTIMAL', packetLoss: '0.0%' }
  ]);

  const handleCorrelateTrace = (traceId) => {
    setIsCorrelating(true);
    setTimeout(() => {
      setIsCorrelating(false);
      alert(`OpenTelemetry Trace ${traceId} Correlated with Live Security Telemetry!\n\nTrace-to-Security Synthesis: Zero latency drift. Infrastructure kernel eBPF tracepoints and IAM CloudTrail audit events bound directly to span ID.`);
    }, 700);
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner / Core Security Stat */}
      <div className="bg-gradient-to-r from-blue-950/60 via-slate-900 to-indigo-950/50 border border-blue-500/40 rounded-xl p-5 shadow-2xl backdrop-blur-md">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-500/20 border border-blue-500/50 rounded-lg text-blue-400">
              <Activity className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                External App Runtime Intelligence & OTel Hub
                <span className="text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded-full font-mono">
                  OpenTelemetry Collector
                </span>
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Ingest distributed traces, HTTP spans, and runtime memory metrics from external microservices, with real-time correlation to kernel eBPF and IAM security breaches.
              </p>
            </div>
          </div>
          <div className="hidden lg:flex items-center gap-4 bg-slate-950/60 border border-slate-800 rounded-lg p-3 text-right">
            <div>
              <div className="text-xs font-mono text-slate-400">ROOT CAUSE FACT</div>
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
            <span className="text-xs font-mono">INGESTED OTEL SPANS</span>
            <Activity className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono">1.48M Spans</div>
          <div className="text-xs text-emerald-400 mt-1 flex items-center gap-1">
            <CheckCircle className="w-3 h-3" /> Ingestion SLA &lt; 0.6ms
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">CORRELATED CRASHES</span>
            <AlertTriangle className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-2xl font-bold text-red-400 font-mono">
            {traces.filter(t => t.status === 'SECURITY_INCIDENT_CORRELATED').length} Correlated
          </div>
          <div className="text-xs text-red-400/80 mt-1">Application crashes tied to active attacks</div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">GLOBAL SYNTHETIC MESH</span>
            <Globe className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-cyan-400 font-mono">20 Edge Regions</div>
          <div className="text-xs text-slate-400 mt-1">Continuous sub-second synthetic pings</div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">INGESTION ENDPOINT</span>
            <Zap className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-sm font-bold text-indigo-400 font-mono mt-1">gRPC / OTLP HTTP</div>
          <div className="text-xs text-slate-400 mt-1">LightSpeed OTel Collector v1.0.0</div>
        </div>
      </div>

      {/* Honeycomb-Competitive SLO Burn-Rate Alerts & Latency Quantiles */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-indigo-400" />
            <h3 className="font-semibold text-white text-sm">SLO Multi-Window Burn-Rate Alerts & Quantiles (vs. Honeycomb)</h3>
          </div>
          <span className="text-xs bg-amber-500/20 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded font-mono font-bold">
            SLO Target: 99.9% (Error Budget: 82.4% Remaining)
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs font-mono">
          <div className="p-3 bg-slate-950/80 rounded border border-slate-800">
            <div className="text-slate-400 mb-1">p95 LATENCY</div>
            <div className="text-lg font-bold text-emerald-400">28.4 ms</div>
            <div className="text-[10px] text-slate-500">Target &lt; 50ms (Normal)</div>
          </div>
          <div className="p-3 bg-slate-950/80 rounded border border-slate-800">
            <div className="text-slate-400 mb-1">p99 LATENCY</div>
            <div className="text-lg font-bold text-amber-400">142.0 ms</div>
            <div className="text-[10px] text-slate-500">Elevated on payment route</div>
          </div>
          <div className="p-3 bg-red-950/20 rounded border border-red-500/40">
            <div className="text-red-400 mb-1 font-bold">1-HOUR BURN RATE</div>
            <div className="text-lg font-bold text-red-400">14.4x (CRITICAL)</div>
            <div className="text-[10px] text-red-300">Fast burn trigger: Paging on-call</div>
          </div>
          <div className="p-3 bg-slate-950/80 rounded border border-slate-800">
            <div className="text-slate-400 mb-1">6-HOUR BURN RATE</div>
            <div className="text-lg font-bold text-amber-400">3.2x (WARNING)</div>
            <div className="text-[10px] text-slate-500">Slow burn alert threshold: 3.0x</div>
          </div>
        </div>
      </div>

      {/* Main Grid: Live Distributed Traces & Correlation Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-blue-400" />
              Live Distributed Spans & HTTP Error Stream
            </h3>
            <span className="text-xs text-slate-400 font-mono">OTLP Stream: :4317 / :4318</span>
          </div>

          <div className="space-y-3">
            {traces.map((trace) => (
              <div 
                key={trace.id}
                onClick={() => setSelectedTrace(trace)}
                className={`p-4 rounded-xl border transition-all cursor-pointer backdrop-blur-sm ${
                  selectedTrace?.id === trace.id 
                    ? 'bg-slate-800/80 border-blue-500 shadow-lg shadow-blue-500/10' 
                    : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white font-mono">{trace.endpoint}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded font-mono ${
                        trace.httpStatus >= 500
                          ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                          : trace.httpStatus >= 400
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      }`}>
                        HTTP {trace.httpStatus}
                      </span>
                      <span className="text-xs text-slate-400 font-mono">({trace.durationMs}ms)</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1 font-mono">
                      Service: <span className="text-slate-200">{trace.serviceName}</span> &bull; Trace: <span className="text-blue-300">{trace.id}</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-xs text-slate-500 font-mono">{trace.timestamp}</span>
                    {trace.status === 'SECURITY_INCIDENT_CORRELATED' && (
                      <div className="text-[11px] text-red-400 font-bold font-mono mt-1 flex items-center justify-end gap-1">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Attack Correlated
                      </div>
                    )}
                  </div>
                </div>

                {trace.correlatedEvent && (
                  <div className="mt-3 pt-3 border-t border-slate-800/80 text-xs">
                    <div className="text-slate-400 font-medium">Correlated Security Incident:</div>
                    <div className="text-red-300/90 font-mono mt-0.5">
                      {trace.correlatedEvent.eventType} on {trace.correlatedEvent.resource} ({trace.correlatedEvent.exactTimestampOffset})
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Global Synthetic Edge Latency Mesh */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3 backdrop-blur-sm">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Globe className="w-5 h-5 text-cyan-400" />
              Global Synthetic Edge Latency Mesh (Anycast Probes)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {edgeRegions.map((r, idx) => (
                <div key={idx} className="p-2.5 bg-slate-950/80 rounded border border-slate-800 flex items-center justify-between text-xs font-mono">
                  <div>
                    <span className="text-slate-200 block text-[11px]">{r.region}</span>
                    <span className="text-slate-500 text-[10px]">Loss: {r.packetLoss}</span>
                  </div>
                  <div className="text-right">
                    <span className={`text-[11px] font-bold ${
                      r.status === 'OPTIMAL' ? 'text-emerald-400' : 'text-amber-400'
                    }`}>
                      {r.latency}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Span Waterfall & Security Correlation Deep-Dive */}
        <div className="space-y-4">
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <Eye className="w-5 h-5 text-indigo-400" />
            Distributed Span Waterfall & Correlation
          </h3>

          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4 backdrop-blur-sm">
            {selectedTrace ? (
              <>
                <div className="pb-3 border-b border-slate-800">
                  <h4 className="font-semibold text-white font-mono text-sm">{selectedTrace.endpoint}</h4>
                  <div className="text-xs text-slate-400 font-mono mt-0.5">{selectedTrace.serviceName}</div>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-slate-400 block mb-1">Execution Span Waterfall:</span>
                    <div className="space-y-1.5">
                      {selectedTrace.spans.map((span, idx) => (
                        <div key={idx} className="p-2 bg-slate-950/80 rounded border border-slate-800 space-y-1">
                          <div className="flex justify-between font-mono text-[11px]">
                            <span className="text-slate-200 truncate">{span.name}</span>
                            <span className="text-blue-300">{span.duration}</span>
                          </div>
                          <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden">
                            <div 
                              className={`h-full ${span.status === 'OK' ? 'bg-blue-500' : 'bg-red-500'}`} 
                              style={{ width: span.status === 'OK' ? '40%' : '100%' }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {selectedTrace.correlatedEvent && (
                    <div>
                      <span className="text-slate-400 block mb-1">Security Incident Root Cause:</span>
                      <div className="p-3 bg-red-950/30 border border-red-500/40 rounded text-red-300 font-mono text-[11px] space-y-1">
                        <div className="font-bold">{selectedTrace.correlatedEvent.eventType}</div>
                        <div className="text-slate-300">{selectedTrace.correlatedEvent.rootCause}</div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => handleCorrelateTrace(selectedTrace.id)}
                    disabled={isCorrelating}
                    className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-lg font-semibold text-xs transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-1.5"
                  >
                    <Zap className="w-4 h-4" />
                    Deep-Correlate with eBPF & IAM Logs
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center py-12 text-slate-500 text-sm">
                <Activity className="w-10 h-10 mx-auto mb-2 text-slate-600" />
                Select a distributed trace from the stream to inspect the OpenTelemetry span waterfall and correlated security incident root causes.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
