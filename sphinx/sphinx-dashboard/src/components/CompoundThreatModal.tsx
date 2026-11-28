// src/components/CompoundThreatModal.tsx
// SPHINX Tactical OS // Cross-Domain Compound Threat Correlation Modal
// Visualizes multi-hazard convergence: Weather, Cyber Warfare, Power Grid, Telecom, and Space Weather.
// Strictly adheres to the 100% Zero-Slider Rule (chips, buttons, and steppers only).

import React, { useState, useMemo } from 'react';
import {
  AlertTriangle, ShieldAlert, Zap, Radio, CloudRain,
  Navigation, Crosshair, ChevronRight, X, Sparkles, Check,
  Activity, Globe, Flame, Shield, ArrowUpRight
} from 'lucide-react';
import {
  CompoundThreatEngine,
  CompoundThreatZone,
  CompoundSeverity,
  ThreatDomainVector
} from '../lib/intelligence/compoundThreatEngine';

interface CompoundThreatModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToLocation?: (coords: [number, number], zoom?: number) => void;
  onFlyTo?: (lon: number, lat: number) => void;
}

export const CompoundThreatModal: React.FC<CompoundThreatModalProps> = ({
  isOpen,
  onClose,
  onFlyToLocation,
  onFlyTo
}) => {
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'critical' | 'severe' | 'elevated'>('all');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('zone-houston-gulf');

  const zones = useMemo(() => CompoundThreatEngine.getCompoundZones(), []);
  const summary = useMemo(() => CompoundThreatEngine.getSummary(), []);

  const filteredZones = useMemo(() => {
    if (selectedFilter === 'all') return zones;
    if (selectedFilter === 'critical') return zones.filter(z => z.severity === 'CRITICAL');
    if (selectedFilter === 'severe') return zones.filter(z => z.severity === 'SEVERE');
    if (selectedFilter === 'elevated') return zones.filter(z => z.severity === 'ELEVATED');
    return zones;
  }, [zones, selectedFilter]);

  const selectedZone = useMemo(() => {
    return zones.find(z => z.id === selectedZoneId) || zones[0];
  }, [zones, selectedZoneId]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md"
      data-testid="compound-threat-modal"
    >
      <div className="relative w-full max-w-6xl max-h-[92vh] flex flex-col bg-slate-950 border border-red-500/40 rounded-2xl shadow-[0_0_50px_rgba(239,68,68,0.25)] overflow-hidden">
        {/* HEADER BAR */}
        <div className="shrink-0 px-4 py-3 bg-gradient-to-r from-red-950/60 via-slate-900 to-slate-950 border-b border-red-500/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-500/20 border border-red-500/40 rounded-xl text-red-400 shadow-[0_0_12px_rgba(239,68,68,0.3)]">
              <ShieldAlert size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-mono text-sm sm:text-base font-bold text-slate-100 tracking-wide uppercase">
                  Cross-Domain Compound Threat Matrix
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-red-950 border border-red-500/50 text-red-300">
                  {summary.nationalAlertLevel}
                </span>
              </div>
              <p className="text-[11px] font-mono text-slate-400">
                Multi-Hazard Convergence Engine • Correlating Weather, Cyber Warfare, Power Grid & Space Weather
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
              data-testid="compound-threat-modal-close"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* TOP KPI BANNER */}
        <div className="shrink-0 grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 bg-slate-900/60 border-b border-slate-800 font-mono text-xs">
          <div className="p-2.5 bg-slate-950/80 border border-red-500/30 rounded-xl">
            <span className="text-[10px] text-slate-400 block uppercase">Peak Threat Score:</span>
            <div className="text-xl font-bold text-red-400 flex items-center gap-1.5">
              <span>{summary.highestScore} / 100</span>
              <span className="text-xs text-red-300 font-normal">CRITICAL</span>
            </div>
          </div>

          <div className="p-2.5 bg-slate-950/80 border border-amber-500/30 rounded-xl">
            <span className="text-[10px] text-slate-400 block uppercase">Active Compound Zones:</span>
            <div className="text-xl font-bold text-amber-300">
              {summary.totalActiveZones} <span className="text-xs text-slate-400 font-normal">({summary.criticalZonesCount} Critical)</span>
            </div>
          </div>

          <div className="p-2.5 bg-slate-950/80 border border-cyan-500/30 rounded-xl">
            <span className="text-[10px] text-slate-400 block uppercase">Systemic Grid Integrity:</span>
            <div className="text-xl font-bold text-cyan-300">
              {summary.systemicIntegrityScore}% <span className="text-xs text-slate-400 font-normal">Resilient</span>
            </div>
          </div>

          <div className="p-2.5 bg-slate-950/80 border border-purple-500/30 rounded-xl">
            <span className="text-[10px] text-slate-400 block uppercase">Space Weather Vector:</span>
            <div className="text-sm font-bold text-purple-300 truncate">
              {summary.spaceWeatherCondition}
            </div>
          </div>
        </div>

        {/* FILTER BAR (100% Zero-Slider Rule) */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-2 bg-slate-900/90 border-b border-slate-800 font-mono text-xs">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <span className="text-slate-400 text-[10px] uppercase font-bold shrink-0">Severity Filter:</span>
            {(['all', 'critical', 'severe', 'elevated'] as const).map(f => (
              <button
                key={f}
                type="button"
                onClick={() => setSelectedFilter(f)}
                className={`px-3 py-1 rounded-lg font-bold uppercase transition-all ${
                  selectedFilter === f
                    ? 'bg-red-500 text-black shadow-[0_0_8px_rgba(239,68,68,0.4)]'
                    : 'bg-slate-800 text-slate-300 hover:text-white'
                }`}
                data-testid={`compound-filter-${f}`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="text-[11px] text-slate-400 hidden sm:block">
            {filteredZones.length} Strategic Convergence Zones Monitored
          </div>
        </div>

        {/* MAIN BODY: TWO COLUMNS */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 font-mono text-xs">
          {/* LEFT COLUMN: ZONE SELECTOR LIST */}
          <div className="lg:col-span-5 space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
            {filteredZones.map(zone => {
              const isSelected = zone.id === selectedZone.id;
              let badgeColor = 'bg-slate-800 text-slate-300 border-slate-700';
              if (zone.severity === 'CRITICAL') {
                badgeColor = 'bg-red-950/80 text-red-300 border-red-500/50 shadow-[0_0_8px_rgba(239,68,68,0.3)]';
              } else if (zone.severity === 'SEVERE') {
                badgeColor = 'bg-orange-950/80 text-orange-300 border-orange-500/50';
              } else if (zone.severity === 'ELEVATED') {
                badgeColor = 'bg-amber-950/80 text-amber-300 border-amber-500/50';
              }

              return (
                <div
                  key={zone.id}
                  onClick={() => setSelectedZoneId(zone.id)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-red-950/30 border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.2)]'
                      : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                  }`}
                  data-testid={`compound-zone-card-${zone.id}`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${badgeColor}`}>
                      {zone.severity} ({zone.compoundScore}/100)
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {(zone.affectedPopulationEst / 1000000).toFixed(1)}M At-Risk
                    </span>
                  </div>

                  <div className="font-bold text-slate-100 text-sm mb-1">{zone.name}</div>
                  <div className="text-slate-400 text-[11px] mb-2">{zone.stateCountry}</div>

                  {/* Active Vectors Pill Grid */}
                  <div className="flex flex-wrap gap-1 mb-2">
                    {zone.activeVectors.map(vec => (
                      <span
                        key={vec}
                        className="px-1.5 py-0.5 bg-slate-950 border border-slate-800 rounded text-[9px] font-bold text-cyan-300 uppercase"
                      >
                        {vec.replace('_', ' ')}
                      </span>
                    ))}
                  </div>

                  {/* Visual Score Meter (Strict CSS width, zero sliders) */}
                  <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className={`h-full ${
                        zone.compoundScore >= 90
                          ? 'bg-red-500'
                          : zone.compoundScore >= 80
                            ? 'bg-orange-500'
                            : 'bg-amber-500'
                      }`}
                      style={{ width: `${zone.compoundScore}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* RIGHT COLUMN: DETAILED DOSSIER & CASCADE TIMELINE */}
          <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-4">
            <div>
              {/* Header */}
              <div className="flex items-start justify-between border-b border-slate-800 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-500/20 text-red-300 border border-red-500/40">
                      COMPOUND INDEX: {selectedZone.compoundScore} / 100
                    </span>
                    <span className="text-xs text-slate-400">
                      Radius: {selectedZone.radiusMiles} Miles
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-100 mt-1">{selectedZone.name}</h3>
                  <p className="text-xs text-cyan-300">{selectedZone.stateCountry}</p>
                </div>

                {(onFlyToLocation || onFlyTo) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onFlyToLocation) onFlyToLocation(selectedZone.coords, 8);
                      if (onFlyTo) onFlyTo(selectedZone.coords[0], selectedZone.coords[1]);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/20 border border-red-500/50 text-red-300 rounded-lg hover:bg-red-500/30 transition-colors text-xs font-bold"
                    data-testid="compound-btn-fly-to-zone"
                  >
                    <Navigation size={13} />
                    <span>Fly Map to Epicenter</span>
                  </button>
                )}
              </div>

              {/* Multi-Domain Attack Vectors Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 my-3">
                <div className="p-2.5 bg-slate-950/80 border border-blue-500/30 rounded-lg">
                  <span className="text-[10px] text-blue-400 block font-bold uppercase flex items-center gap-1">
                    <CloudRain size={12} />
                    <span>Atmospheric Threat:</span>
                  </span>
                  <p className="text-slate-300 text-[11px] mt-1 leading-relaxed">{selectedZone.weatherHazardDesc}</p>
                </div>

                <div className="p-2.5 bg-slate-950/80 border border-red-500/30 rounded-lg">
                  <span className="text-[10px] text-red-400 block font-bold uppercase flex items-center gap-1">
                    <Zap size={12} />
                    <span>Cyber Attack Vector:</span>
                  </span>
                  <p className="text-slate-300 text-[11px] mt-1 leading-relaxed">{selectedZone.cyberThreatDesc}</p>
                </div>

                <div className="p-2.5 bg-slate-950/80 border border-amber-500/30 rounded-lg">
                  <span className="text-[10px] text-amber-400 block font-bold uppercase flex items-center gap-1">
                    <Activity size={12} />
                    <span>Infrastructure & Grid Drop:</span>
                  </span>
                  <p className="text-slate-300 text-[11px] mt-1 leading-relaxed">{selectedZone.infrastructureOutageDesc}</p>
                </div>

                <div className="p-2.5 bg-slate-950/80 border border-purple-500/30 rounded-lg">
                  <span className="text-[10px] text-purple-400 block font-bold uppercase flex items-center gap-1">
                    <Radio size={12} />
                    <span>Space Weather & Comms Flux:</span>
                  </span>
                  <p className="text-slate-300 text-[11px] mt-1 leading-relaxed">{selectedZone.spaceWeatherImpactDesc}</p>
                </div>
              </div>

              {/* Cascading Failure Progression Timeline */}
              <div className="space-y-2 mt-3 pt-3 border-t border-slate-800">
                <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wide flex items-center gap-1.5">
                  <AlertTriangle size={13} className="text-amber-400" />
                  <span>Cascading Failure Progression Sequence:</span>
                </div>

                <div className="space-y-2">
                  {selectedZone.cascadingPhases.map(phase => (
                    <div
                      key={phase.phase}
                      className="p-2.5 bg-slate-950/60 border border-slate-800 rounded-lg text-[11px] space-y-1"
                    >
                      <div className="flex items-center justify-between text-slate-400">
                        <span className="font-bold text-amber-300">PHASE {phase.phase}</span>
                        <span className="text-[10px]">{phase.timeframe}</span>
                      </div>
                      <div className="text-slate-300">
                        <strong className="text-red-300">Trigger:</strong> {phase.trigger}
                      </div>
                      <div className="text-slate-400">
                        <strong className="text-orange-300">Cascade:</strong> {phase.consequence}
                      </div>
                      <div className="text-emerald-300 pt-0.5 border-t border-slate-900">
                        <strong>Mitigation Directive:</strong> {phase.mitigation}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recommended Tactical Counter-Measures */}
              <div className="mt-3 pt-3 border-t border-slate-800 space-y-1.5">
                <div className="text-[11px] font-bold text-emerald-400 uppercase tracking-wide flex items-center gap-1.5">
                  <Shield size={13} />
                  <span>Tactical Counter-Measures & Hardening Directives:</span>
                </div>
                <div className="space-y-1">
                  {selectedZone.tacticalMitigations.map((mit, i) => (
                    <div key={i} className="flex items-start gap-1.5 text-[11px] text-slate-300">
                      <Check size={13} className="text-emerald-400 shrink-0 mt-0.5" />
                      <span>{mit}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Tactical Footer */}
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
              <span>Co-ordinates: ({selectedZone.coords[1].toFixed(4)}°, {selectedZone.coords[0].toFixed(4)}°)</span>
              <span className="text-slate-500 font-bold uppercase">Multi-Hazard Threat Correlation Engine</span>
            </div>
          </div>
        </div>

        {/* MODAL FOOTER */}
        <div className="shrink-0 px-4 py-2 bg-slate-900/90 border-t border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-400">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
              <span>ACTIVE CORRELATION DAEMON</span>
            </span>
            <span className="hidden sm:inline">100% Zero-Slider Rule Compliant</span>
          </div>
          <span className="text-red-400 font-bold">SPHINX TACTICAL OS</span>
        </div>
      </div>
    </div>
  );
};
