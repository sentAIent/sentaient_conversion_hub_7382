"use client";
import React, { useState } from 'react';
import { X, ShieldAlert, Cpu, CheckCircle2, Clock, PlayCircle, AlertOctagon, Terminal } from 'lucide-react';
import { KillChainCorrelationEngine, CorrelatedIncident } from '../lib/intel/killChainCorrelationEngine';

interface KillChainTriageModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const KillChainTriageModal: React.FC<KillChainTriageModalProps> = ({ isOpen, onClose }) => {
  const [incidents, setIncidents] = useState<CorrelatedIncident[]>(KillChainCorrelationEngine.getIncidents());
  const [selectedIncident, setSelectedIncident] = useState<CorrelatedIncident | null>(incidents[0] || null);
  const metrics = KillChainCorrelationEngine.getTriageMetrics();

  if (!isOpen) return null;

  const handleUpdateStatus = (incidentId: string, status: 'ACTIVE_TRIAGE' | 'CONTAINING' | 'RESOLVED') => {
    KillChainCorrelationEngine.updateIncidentStatus(incidentId, status);
    const updated = KillChainCorrelationEngine.getIncidents();
    setIncidents(updated);
    if (selectedIncident?.incidentId === incidentId) {
      setSelectedIncident(updated.find(i => i.incidentId === incidentId) || null);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 backdrop-blur-md p-2 sm:p-4 font-mono text-gray-200">
      <div className="relative w-full max-w-5xl bg-gray-950/95 border border-red-500/40 rounded-xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-red-950/40 border-b border-red-500/30">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-red-400 animate-pulse" />
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white tracking-wider flex items-center gap-2">
                AI KILL-CHAIN CORRELATION & INCIDENT TRIAGE
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-900/60 text-red-300 border border-red-500/40">CROWDSTRIKE CHARLOTTE AI BENCHMARK</span>
              </h2>
              <p className="text-[11px] text-gray-400">Bayesian alert deduplication, MITRE ATT&CK kill-chain mapping & automated triage scoring</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Metrics Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-black/40 border-b border-gray-800 text-xs">
          <div className="p-2 rounded bg-gray-900/60 border border-gray-800">
            <span className="text-gray-500 text-[10px] uppercase">Active Incidents</span>
            <p className="font-bold text-base text-white">{metrics.totalActiveIncidents}</p>
          </div>
          <div className="p-2 rounded bg-gray-900/60 border border-gray-800">
            <span className="text-gray-500 text-[10px] uppercase">P1 Critical Threats</span>
            <p className="font-bold text-base text-red-400">{metrics.criticalCount}</p>
          </div>
          <div className="p-2 rounded bg-gray-900/60 border border-gray-800">
            <span className="text-gray-500 text-[10px] uppercase">Deduplicated Signals</span>
            <p className="font-bold text-base text-amber-300">{metrics.totalDeduplicatedAlerts}</p>
          </div>
          <div className="p-2 rounded bg-gray-900/60 border border-gray-800">
            <span className="text-gray-500 text-[10px] uppercase">Noise Reduction Ratio</span>
            <p className="font-bold text-base text-cyan-400">{metrics.aiDeduplicationRatio}</p>
          </div>
        </div>

        {/* Content Body */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 p-4 overflow-y-auto">
          {/* Incidents Queue */}
          <div className="lg:col-span-2 space-y-2">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Correlated Threat Queue ({incidents.length})</span>
            <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
              {incidents.map(inc => (
                <div
                  key={inc.incidentId}
                  onClick={() => setSelectedIncident(inc)}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${
                    selectedIncident?.incidentId === inc.incidentId 
                      ? 'bg-red-950/60 border-red-500 shadow-[0_0_12px_rgba(239,68,68,0.3)]' 
                      : 'bg-gray-900/60 border-gray-800 hover:border-gray-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-white">{inc.incidentId} // {inc.threatGroup}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                      inc.triagePriority === 'P1_CRITICAL' ? 'bg-red-950 text-red-300 border border-red-700' :
                      inc.triagePriority === 'P2_HIGH' ? 'bg-amber-950 text-amber-300 border border-amber-700' :
                      'bg-blue-950 text-blue-300 border border-blue-700'
                    }`}>
                      {inc.triagePriority}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] text-gray-300">
                    <span className="text-cyan-300 font-bold">Stage: {inc.stage}</span>
                    <span className="text-gray-500">•</span>
                    <span className="text-amber-400">{inc.mitreTacticId}</span>
                    <span className="text-gray-500">•</span>
                    <span className="text-gray-400">Dedup: {inc.deduplicatedEventsCount} signals</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Incident Triage Detail */}
          <div className="bg-gray-900/80 border border-gray-800 rounded-xl p-3.5 flex flex-col justify-between">
            {selectedIncident ? (
              <div className="space-y-3 text-xs">
                <div className="border-b border-gray-800 pb-2">
                  <span className="text-gray-500 text-[10px] uppercase">Incident Profile</span>
                  <h4 className="font-bold text-white text-sm">{selectedIncident.incidentId}</h4>
                  <p className="text-red-400 font-bold">{selectedIncident.threatGroup}</p>
                </div>

                <div>
                  <span className="text-gray-500 text-[10px] uppercase">MITRE ATT&CK Stage</span>
                  <p className="text-cyan-300 font-bold">{selectedIncident.stage} ({selectedIncident.mitreTacticId})</p>
                </div>

                <div>
                  <span className="text-gray-500 text-[10px] uppercase">Bayesian Threat Probability</span>
                  <div className="w-full bg-gray-800 h-2 rounded mt-1 overflow-hidden">
                    <div className="bg-red-500 h-full rounded" style={{ width: `${selectedIncident.confidenceScore * 100}%` }} />
                  </div>
                  <span className="text-[10px] text-gray-400">Confidence: {(selectedIncident.confidenceScore * 100).toFixed(0)}%</span>
                </div>

                <div>
                  <span className="text-gray-500 text-[10px] uppercase">Correlated Indicators</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selectedIncident.indicators.map((ind, i) => (
                      <span key={i} className="text-[10px] bg-black/60 px-1.5 py-0.5 rounded border border-gray-700 text-gray-300">
                        {ind}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-gray-500 text-[10px] uppercase">Recommended SOAR Playbook</span>
                  <p className="text-amber-300 text-[11px] font-bold p-1.5 bg-amber-950/40 rounded border border-amber-800 mt-1">
                    {selectedIncident.recommendedPlaybook}
                  </p>
                </div>

                {/* Triage Action Buttons */}
                <div className="pt-2 border-t border-gray-800 space-y-1.5">
                  <span className="text-gray-500 text-[10px] uppercase">Triage State Control</span>
                  <div className="grid grid-cols-3 gap-1">
                    {(['ACTIVE_TRIAGE', 'CONTAINING', 'RESOLVED'] as const).map(st => (
                      <button
                        key={st}
                        onClick={() => handleUpdateStatus(selectedIncident.incidentId, st)}
                        className={`py-1 rounded text-[10px] font-bold border transition-colors ${
                          selectedIncident.status === st
                            ? 'bg-red-950 text-red-300 border-red-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]'
                            : 'bg-black/40 text-gray-400 border-gray-800 hover:text-white'
                        }`}
                      >
                        {st.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500 text-xs">
                Select an incident from the queue to review Charlotte AI triage dossier.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
