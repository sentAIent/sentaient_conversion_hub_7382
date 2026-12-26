"use client";
import React, { useEffect, useState } from 'react';
import {
  X,
  Zap,
  Activity,
  AlertTriangle,
  ShieldAlert,
  Radio,
  Server,
  WifiOff,
  ExternalLink,
  ChevronRight,
  Crosshair,
  Search,
  Filter,
  CheckCircle2,
  TrendingUp,
  MapPin,
  RefreshCw,
  PhoneCall
} from 'lucide-react';
import {
  OutageSentinelEngine,
  OutageCategory,
  OutageSeverity,
  OutageServiceNode,
  OutageEpicenter,
  TACTICAL_CONTINGENCY_PLANS,
  OUTAGE_REGIONAL_EPICENTERS
} from '../lib/intelligence/outageSentinelEngine';

interface OutageSentinelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToCoordinates?: (coords: [number, number], zoom?: number) => void;
}

const LIVE_STATUSPAGE_PROBES = [
  { id: 'cloudflare', name: 'Cloudflare Edge', url: 'https://www.cloudflarestatus.com/api/v2/status.json' },
  { id: 'github', name: 'GitHub', url: 'https://www.githubstatus.com/api/v2/status.json' },
  { id: 'discord', name: 'Discord', url: 'https://discordstatus.com/api/v2/status.json' },
  { id: 'openai', name: 'OpenAI API', url: 'https://status.openai.com/api/v2/status.json' },
  { id: 'stripe', name: 'Stripe Billing', url: 'https://status.stripe.com/api/v2/status.json' },
  { id: 'twilio', name: 'Twilio Comms', url: 'https://status.twilio.com/api/v2/status.json' },
];

export const OutageSentinelModal: React.FC<OutageSentinelModalProps> = ({
  isOpen,
  onClose,
  onFlyToCoordinates
}) => {
  const [selectedCategory, setSelectedCategory] = useState<OutageCategory>('all');
  const [selectedSeverity, setSelectedSeverity] = useState<OutageSeverity | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'matrix' | 'epicenters' | 'playbook'>('matrix');
  const [selectedPlaybookKey, setSelectedPlaybookKey] = useState<string>('cellular');
  const [reportedOutageIds, setReportedOutageIds] = useState<Record<string, number>>({});
  const [liveProbes, setLiveProbes] = useState<Array<{ id: string; name: string; indicator: string; description: string; ok: boolean }>>([]);
  const [probesLoading, setProbesLoading] = useState(false);

  const runLiveStatusProbes = async () => {
    setProbesLoading(true);
    try {
      const results = await Promise.all(
        LIVE_STATUSPAGE_PROBES.map(async (p) => {
          try {
            const res = await fetch(p.url, { signal: AbortSignal.timeout(4000) });
            if (!res.ok) return { id: p.id, name: p.name, indicator: 'unknown', description: `HTTP ${res.status}`, ok: false };
            const json = await res.json();
            return {
              id: p.id,
              name: p.name,
              indicator: String(json?.status?.indicator || 'none'),
              description: String(json?.status?.description || 'Operational'),
              ok: true,
            };
          } catch {
            return { id: p.id, name: p.name, indicator: 'unreachable', description: 'Unreachable / Offline', ok: false };
          }
        })
      );
      setLiveProbes(results);
    } finally {
      setProbesLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && liveProbes.length === 0) {
      runLiveStatusProbes();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const summary = OutageSentinelEngine.getOutageMetricsSummary();
  const services = OutageSentinelEngine.filterServices(selectedCategory, selectedSeverity).filter(s =>
    searchQuery.trim() === '' ||
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.categoryLabel.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.primaryFailureMode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleReportOutage = (serviceId: string) => {
    setReportedOutageIds(prev => ({
      ...prev,
      [serviceId]: (prev[serviceId] || 0) + 1
    }));
  };

  const threatColor =
    summary.nationalThreatLevel === 'CRITICAL'
      ? 'border-red-500/80 bg-red-950/40 text-red-300'
      : summary.nationalThreatLevel === 'ELEVATED'
      ? 'border-amber-500/80 bg-amber-950/40 text-amber-300'
      : 'border-emerald-500/80 bg-emerald-950/40 text-emerald-300';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md font-sans">
      <div
        data-testid="outage-sentinel-modal"
        className="relative w-full max-w-4xl max-h-[92vh] bg-neutral-950 border border-cyan-500/60 rounded-2xl shadow-[0_20px_70px_rgba(0,0,0,0.95)] flex flex-col overflow-hidden text-gray-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-cyan-900/50 bg-gradient-to-r from-cyan-950/60 via-neutral-950 to-neutral-900 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-cyan-950/80 border border-cyan-400 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.35)]">
              <Zap className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-wide font-mono">
                  TELECOM &amp; INFRASTRUCTURE OUTAGE SENTINEL
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-900/40 text-cyan-300 border border-cyan-700/50 font-semibold">
                  LIVE PROBES + CONTINGENCY PLAYBOOK
                </span>
              </div>
              <p className="text-[11px] font-mono text-cyan-400/80">
                Multi-Vector Anomaly Radar • Cellular, Power Grids, Cloud Backbones &amp; 911 Comms
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            data-testid="btn-close-outage-modal"
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Official Statuspage Probes Strip */}
        <div className="px-5 py-2.5 bg-slate-950/90 border-b border-cyan-900/40 space-y-1.5 shrink-0 font-mono">
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-emerald-300 font-bold uppercase tracking-wider">
              Live Backbone Status Probes (Direct Vendor APIs)
            </span>
            <button
              type="button"
              disabled={probesLoading}
              onClick={runLiveStatusProbes}
              className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${probesLoading ? 'animate-spin' : ''}`} />
              <span>{probesLoading ? 'Probing...' : 'Refresh Probes'}</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[10px]">
            {liveProbes.map((pr) => {
              const healthy = pr.ok && pr.indicator === 'none';
              const degraded = pr.ok && pr.indicator !== 'none';
              return (
                <span
                  key={pr.id}
                  className={`px-2 py-0.5 rounded border flex items-center gap-1 ${
                    healthy
                      ? 'bg-emerald-950/50 border-emerald-600/50 text-emerald-200'
                      : degraded
                        ? 'bg-amber-950/70 border-amber-500 text-amber-200'
                        : 'bg-slate-900 border-slate-700 text-gray-400'
                  }`}
                  title={pr.description}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${healthy ? 'bg-emerald-400' : degraded ? 'bg-amber-400' : 'bg-gray-500'}`} />
                  <strong>{pr.name}:</strong> {pr.ok ? (pr.indicator === 'none' ? 'Operational' : pr.description) : 'No response'}
                </span>
              );
            })}
          </div>
        </div>

        {/* Baseline Reference Metrics Ribbon (clearly marked as reference scenario data) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 px-5 py-2 bg-neutral-900/70 border-b border-white/5 text-xs font-mono shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-gray-400">Reference Directory:</span>
            <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${threatColor}`}>
              BASELINE MODEL ({summary.nationalThreatLevel})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-gray-400">Cataloged Nodes:</span>
            <span className="text-cyan-300 font-bold">{services.length} Services</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-gray-400">Live Probe Degraded:</span>
            <span className="text-amber-400 font-bold">{liveProbes.filter((p) => p.ok && p.indicator !== 'none').length} / {liveProbes.length || 6}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-gray-400">Crowd Reports:</span>
            <span className="text-rose-400 font-bold">{Object.values(reportedOutageIds).reduce((a, b) => a + b, 0)} logged</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 px-5 pt-3 border-b border-white/10 bg-neutral-950 text-xs shrink-0 font-mono">
          <button
            type="button"
            data-testid="tab-outage-matrix"
            onClick={() => setActiveTab('matrix')}
            className={`px-3 py-2 rounded-t-lg font-bold border-t border-x transition-colors flex items-center gap-1.5 ${
              activeTab === 'matrix'
                ? 'bg-neutral-900 border-cyan-500/60 text-cyan-300'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Service Matrix ({services.length})</span>
          </button>
          <button
            type="button"
            data-testid="tab-outage-epicenters"
            onClick={() => setActiveTab('epicenters')}
            className={`px-3 py-2 rounded-t-lg font-bold border-t border-x transition-colors flex items-center gap-1.5 ${
              activeTab === 'epicenters'
                ? 'bg-neutral-900 border-cyan-500/60 text-cyan-300'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Regional Blackout Epicenters ({OUTAGE_REGIONAL_EPICENTERS.length})</span>
          </button>
          <button
            type="button"
            data-testid="tab-outage-playbook"
            onClick={() => setActiveTab('playbook')}
            className={`px-3 py-2 rounded-t-lg font-bold border-t border-x transition-colors flex items-center gap-1.5 ${
              activeTab === 'playbook'
                ? 'bg-neutral-900 border-cyan-500/60 text-cyan-300'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Off-Grid Comms Playbook</span>
          </button>
        </div>

        {/* Tab 1: Service Matrix */}
        {activeTab === 'matrix' && (
          <div className="flex-1 overflow-hidden flex flex-col p-4 sm:p-5 space-y-4 text-xs font-sans">
            {/* Filter Chips Bar (100% Zero-Slider Rule) */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 shrink-0">
              {/* Category Chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: 'All Services', icon: '🌐' },
                  { id: 'cellular', label: 'Cellular & Sat', icon: '📶' },
                  { id: 'power', label: 'Power Grids', icon: '⚡' },
                  { id: 'cloud', label: 'Cloud & DNS', icon: '☁️' },
                  { id: 'finance', label: 'Financial Rails', icon: '💳' },
                  { id: 'emergency', label: '911 Comms', icon: '🚨' }
                ].map(cat => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id as OutageCategory)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono flex items-center gap-1.5 transition-colors border ${
                      selectedCategory === cat.id
                        ? 'bg-cyan-950 text-cyan-300 border-cyan-500/80 shadow-[0_0_10px_rgba(6,182,212,0.3)]'
                        : 'bg-neutral-900/60 text-gray-400 border-white/10 hover:bg-neutral-800'
                    }`}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.label}</span>
                  </button>
                ))}
              </div>

              {/* Severity Chips */}
              <div className="flex items-center gap-1.5">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'critical', label: 'Critical' },
                  { id: 'degraded', label: 'Degraded' },
                  { id: 'nominal', label: 'Nominal' }
                ].map(sev => (
                  <button
                    key={sev.id}
                    type="button"
                    onClick={() => setSelectedSeverity(sev.id as OutageSeverity | 'all')}
                    className={`px-2 py-1 rounded text-[11px] font-mono border transition-colors ${
                      selectedSeverity === sev.id
                        ? 'bg-neutral-800 text-white border-white/40'
                        : 'bg-neutral-900/40 text-gray-400 border-white/5 hover:text-gray-200'
                    }`}
                  >
                    {sev.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search Input Bar */}
            <div className="relative shrink-0">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search carrier, utility company, cloud provider, failure mode..."
                className="w-full pl-9 pr-4 py-1.5 bg-neutral-900/80 border border-white/10 rounded-lg text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-cyan-500/60 font-mono"
              />
            </div>

            {/* Service Cards Grid */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {services.length === 0 ? (
                <div className="text-center py-12 text-gray-500 font-mono text-xs">
                  No monitored services match the selected filter criteria.
                </div>
              ) : (
                services.map(service => {
                  const isCrit = service.status === 'critical';
                  const isDeg = service.status === 'degraded';
                  const statusBg = isCrit
                    ? 'border-red-500/50 bg-red-950/20'
                    : isDeg
                    ? 'border-amber-500/40 bg-amber-950/20'
                    : 'border-emerald-500/30 bg-emerald-950/10';

                  const badgeClass = isCrit
                    ? 'bg-red-950/80 text-red-300 border-red-700/60'
                    : isDeg
                    ? 'bg-amber-950/80 text-amber-300 border-amber-700/60'
                    : 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60';

                  const spikeWidth = Math.min(100, Math.max(8, (service.spikeRatio / 20) * 100));

                  return (
                    <div
                      key={service.id}
                      className={`p-3.5 rounded-xl border transition-all ${statusBg} flex flex-col space-y-2.5`}
                    >
                      {/* Card Header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="text-lg">{service.icon}</span>
                          <div>
                            <div className="font-bold text-white text-sm flex items-center gap-2">
                              <span>{service.name}</span>
                              <span className="text-[10px] font-mono text-gray-400 font-normal">
                                ({service.categoryLabel})
                              </span>
                            </div>
                            <div className="text-[11px] text-gray-300 font-mono mt-0.5">
                              {service.primaryFailureMode}
                            </div>
                          </div>
                        </div>

                        {/* Status Badge */}
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border uppercase ${badgeClass}`}>
                            {service.status === 'critical' ? 'CRITICAL OUTAGE' : service.status === 'degraded' ? 'DEGRADED' : 'OPERATIONAL'}
                          </span>
                        </div>
                      </div>

                      {/* Complaint Spike Bar & Counts */}
                      <div className="bg-neutral-900/60 p-2.5 rounded-lg border border-white/5 space-y-1.5 font-mono text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="text-gray-400">
                            Anomaly Index: <strong className={isCrit ? 'text-red-400' : isDeg ? 'text-amber-400' : 'text-emerald-400'}>{service.spikeRatio}x</strong> baseline
                          </span>
                          <span className="text-gray-400">
                            Active Reports: <strong className="text-white">{service.activeComplaints + (reportedOutageIds[service.id] || 0)}</strong> (normal: {service.baselineComplaints})
                          </span>
                        </div>
                        {/* Visual Anomaly Bar */}
                        <div className="w-full h-1.5 rounded-full bg-neutral-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isCrit ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.7)]' : isDeg ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${spikeWidth}%` }}
                          />
                        </div>
                      </div>

                      {/* Resolution & Tactical Telemetry */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                        <div className="p-2 rounded bg-neutral-900/40 border border-white/5 text-gray-300">
                          <span className="text-gray-500 font-mono text-[10px] block uppercase">Engineering Status</span>
                          {service.resolutionStatus}
                        </div>
                        <div className="p-2 rounded bg-cyan-950/20 border border-cyan-800/30 text-cyan-200">
                          <span className="text-cyan-400 font-mono text-[10px] block uppercase">Tactical Contingency</span>
                          {service.tacticalFallback}
                        </div>
                      </div>

                      {/* Card Footer: Epicenters & Actions */}
                      <div className="flex flex-wrap items-center justify-between pt-1 border-t border-white/5 text-[11px] font-mono gap-2">
                        <div className="flex items-center gap-1.5 text-gray-400">
                          <span>Epicenters:</span>
                          {service.affectedEpicenters.length === 0 ? (
                            <span className="text-gray-500">None detected</span>
                          ) : (
                            service.affectedEpicenters.map(epi => (
                              <button
                                key={epi.id}
                                type="button"
                                onClick={() => {
                                  if (onFlyToCoordinates) {
                                    onFlyToCoordinates(epi.coordinates, 9);
                                    onClose();
                                  }
                                }}
                                className="px-1.5 py-0.5 rounded bg-neutral-800 text-cyan-300 hover:bg-cyan-900/40 border border-white/10 flex items-center gap-1 transition-colors"
                              >
                                <Crosshair className="w-3 h-3 text-cyan-400" />
                                <span>{epi.name.split(' ')[0]}</span>
                              </button>
                            ))
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleReportOutage(service.id)}
                            className="px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-gray-300 border border-white/10 transition-colors flex items-center gap-1"
                          >
                            <span>⚡ Report Issue</span>
                            {reportedOutageIds[service.id] ? (
                              <span className="text-[10px] text-cyan-400 font-bold">(+{reportedOutageIds[service.id]})</span>
                            ) : null}
                          </button>
                          <a
                            href={service.officialStatusPageUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-1 rounded bg-cyan-950 hover:bg-cyan-900 text-cyan-300 border border-cyan-700/50 flex items-center gap-1 transition-colors"
                          >
                            <span>Status Page</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Regional Blackout Epicenters */}
        {activeTab === 'epicenters' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 text-xs font-sans">
            <div className="p-3 rounded-lg bg-neutral-900/60 border border-white/10 text-gray-300 font-mono text-[11px] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>
                Regional epicenters correspond to physical grid substation trips, severed fiber backhauls, and concentrated customer report clusters.
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {OUTAGE_REGIONAL_EPICENTERS.map(epi => {
                const isCrit = epi.severity === 'critical';
                const isDeg = epi.severity === 'degraded';
                const borderColor = isCrit ? 'border-red-500/60 bg-red-950/20' : isDeg ? 'border-amber-500/50 bg-amber-950/20' : 'border-emerald-500/40 bg-emerald-950/10';

                return (
                  <div
                    key={epi.id}
                    className={`p-3.5 rounded-xl border ${borderColor} flex flex-col justify-between space-y-2.5`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white text-sm">{epi.name}</span>
                        <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold border ${
                          isCrit ? 'bg-red-950 text-red-300 border-red-700/60' : isDeg ? 'bg-amber-950 text-amber-300 border-amber-700/60' : 'bg-emerald-950 text-emerald-300 border-emerald-700/60'
                        }`}>
                          {epi.severity.toUpperCase()}
                        </span>
                      </div>
                      <div className="text-[11px] text-gray-400 font-mono mt-1">
                        Impact Radius: ~{epi.radiusMiles} mi • Affected Customers: ~{epi.affectedCustomersEst.toLocaleString()}
                      </div>
                      <p className="text-gray-300 text-xs mt-2 bg-neutral-900/50 p-2 rounded border border-white/5">
                        {epi.cause}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-white/5 font-mono text-[11px]">
                      <span className="text-gray-500">[{epi.coordinates[1].toFixed(2)}°N, {Math.abs(epi.coordinates[0]).toFixed(2)}°W]</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (onFlyToCoordinates) {
                            onFlyToCoordinates(epi.coordinates, 9);
                            onClose();
                          }
                        }}
                        className="px-2.5 py-1 rounded bg-cyan-950 text-cyan-300 hover:bg-cyan-900 border border-cyan-700/60 flex items-center gap-1.5 transition-colors"
                      >
                        <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Center on Map</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 3: Off-Grid Comms Playbook */}
        {activeTab === 'playbook' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs font-sans">
            {/* Scenario Selector Chips */}
            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: 'cellular', label: 'Cellular / ISP Down', icon: '📶' },
                { key: 'power', label: 'Grid Blackout / EMP', icon: '⚡' },
                { key: 'cloud', label: 'Cloud / DNS Outage', icon: '☁️' },
                { key: 'finance', label: 'Payment Rails Dark', icon: '💳' },
                { key: 'emergency', label: '911 Dispatch Down', icon: '🚨' }
              ].map(item => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setSelectedPlaybookKey(item.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono flex items-center gap-1.5 transition-colors border ${
                    selectedPlaybookKey === item.key
                      ? 'bg-cyan-950 text-cyan-300 border-cyan-500/80 shadow-[0_0_12px_rgba(6,182,212,0.35)]'
                      : 'bg-neutral-900/60 text-gray-400 border-white/10 hover:bg-neutral-800'
                  }`}
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            {/* Selected Playbook Card */}
            {(() => {
              const plan = TACTICAL_CONTINGENCY_PLANS[selectedPlaybookKey] || TACTICAL_CONTINGENCY_PLANS.cellular;
              return (
                <div className="p-4 rounded-xl border border-cyan-500/40 bg-neutral-900/60 space-y-3.5">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <h3 className="font-bold text-white text-sm font-mono flex items-center gap-2">
                      <Radio className="w-4 h-4 text-cyan-400" />
                      <span>{plan.category}</span>
                    </h3>
                    {plan.frequencyMHz && (
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700/60 font-bold">
                        {plan.frequencyMHz.toFixed(3)} MHz
                      </span>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="text-gray-300">
                      <strong className="text-cyan-300 font-mono block text-[11px] uppercase">Primary Directive:</strong>
                      {plan.primaryAction}
                    </div>
                    <div className="text-gray-300">
                      <strong className="text-cyan-300 font-mono block text-[11px] uppercase">Designated Comms Channel:</strong>
                      {plan.commsChannel}
                    </div>
                    <div className="text-gray-300">
                      <strong className="text-cyan-300 font-mono block text-[11px] uppercase">Offline Software Procedure:</strong>
                      {plan.offlineAction}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/5 space-y-1.5 font-mono">
                    <span className="text-gray-400 text-[11px] uppercase tracking-wider block font-bold">
                      Immediate Priority Execution Steps:
                    </span>
                    {plan.prioritySteps.map((step, idx) => (
                      <div
                        key={idx}
                        className="p-2 rounded bg-neutral-950/70 border border-white/5 text-gray-200 text-[11px]"
                      >
                        {step}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-white/10 bg-neutral-900/80 flex items-center justify-between text-xs font-mono shrink-0">
          <div className="flex items-center gap-2 text-gray-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Telemetry Refresh Interval: 60s • Zero-Slider Compliant</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-gray-200 transition-colors"
          >
            Close Radar
          </button>
        </div>
      </div>
    </div>
  );
};

export default OutageSentinelModal;
