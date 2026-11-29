"use client";
import React, { useState } from 'react';
import { X, Globe2, ShieldAlert, AlertTriangle, CheckCircle, Server, Lock, ExternalLink } from 'lucide-react';
import { AttackSurfaceReconEngine, ExposedAsset } from '../lib/intel/attackSurfaceReconEngine';

interface AttackSurfaceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AttackSurfaceModal: React.FC<AttackSurfaceModalProps> = ({ isOpen, onClose }) => {
  const [assets, setAssets] = useState<ExposedAsset[]>(AttackSurfaceReconEngine.getAssets());
  const [selectedAsset, setSelectedAsset] = useState<ExposedAsset | null>(assets[0] || null);
  const metrics = AttackSurfaceReconEngine.getMetrics();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 backdrop-blur-md p-2 sm:p-4 font-mono text-gray-200">
      <div className="relative w-full max-w-5xl bg-gray-950/95 border border-amber-500/40 rounded-xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-amber-950/40 border-b border-amber-500/30">
          <div className="flex items-center gap-2.5">
            <Globe2 className="w-5 h-5 text-amber-400 animate-spin" style={{ animationDuration: '12s' }} />
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white tracking-wider flex items-center gap-2">
                EXTERNAL ATTACK-SURFACE & CT RECONNAISSANCE
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-900/60 text-amber-300 border border-amber-500/40">CENSYS & WIZ BENCHMARK</span>
              </h2>
              <p className="text-[11px] text-gray-400">Certificate Transparency logs, ASN routing prefix mapping & exposed asset footprinting</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Metrics Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-black/40 border-b border-gray-800 text-xs">
          <div className="p-2 rounded bg-gray-900/60 border border-gray-800">
            <span className="text-gray-500 text-[10px] uppercase">Discovered Assets</span>
            <p className="font-bold text-base text-white">{metrics.totalDiscoveredAssets}</p>
          </div>
          <div className="p-2 rounded bg-gray-900/60 border border-gray-800">
            <span className="text-gray-500 text-[10px] uppercase">High Risk Endpoints</span>
            <p className="font-bold text-base text-red-400">{metrics.criticalExposureCount}</p>
          </div>
          <div className="p-2 rounded bg-gray-900/60 border border-gray-800">
            <span className="text-gray-500 text-[10px] uppercase">TLS / Cert Anomalies</span>
            <p className="font-bold text-base text-amber-300">{metrics.certIssuesCount}</p>
          </div>
          <div className="p-2 rounded bg-gray-900/60 border border-gray-800">
            <span className="text-gray-500 text-[10px] uppercase">Average Risk Score</span>
            <p className="font-bold text-base text-cyan-400">{metrics.averageRiskScore} / 100</p>
          </div>
        </div>

        {/* Assets List */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 p-4 overflow-y-auto">
          <div className="lg:col-span-2 space-y-2">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Perimeter Asset Inventory ({assets.length})</span>
            <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
              {assets.map(asset => (
                <div
                  key={asset.id}
                  onClick={() => setSelectedAsset(asset)}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${
                    selectedAsset?.id === asset.id 
                      ? 'bg-amber-950/60 border-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.3)]' 
                      : 'bg-gray-900/60 border-gray-800 hover:border-gray-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-white truncate max-w-[280px]">{asset.subdomain}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                      asset.riskScore >= 80 ? 'bg-red-950 text-red-300 border border-red-700' :
                      asset.riskScore >= 40 ? 'bg-amber-950 text-amber-300 border border-amber-700' :
                      'bg-emerald-950 text-emerald-300 border border-emerald-700'
                    }`}>
                      RISK: {asset.riskScore}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] text-gray-400">
                    <span className="text-cyan-300 font-bold">{asset.ipv4Address}</span>
                    <span>•</span>
                    <span className="text-gray-300">{asset.asnNumber} ({asset.asnOrganization})</span>
                    <span>•</span>
                    <span className="text-amber-400 font-bold">Ports: {asset.openPorts.join(', ')}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Asset Detail */}
          <div className="bg-gray-900/80 border border-gray-800 rounded-xl p-3.5 flex flex-col justify-between">
            {selectedAsset ? (
              <div className="space-y-3 text-xs">
                <div className="border-b border-gray-800 pb-2">
                  <span className="text-gray-500 text-[10px] uppercase">Target FQDN</span>
                  <h4 className="font-bold text-white text-xs break-all">{selectedAsset.subdomain}</h4>
                  <p className="text-cyan-400 font-bold">{selectedAsset.ipv4Address}</p>
                </div>

                <div>
                  <span className="text-gray-500 text-[10px] uppercase">BGP Routing & ASN</span>
                  <p className="text-white font-bold">{selectedAsset.asnNumber}</p>
                  <p className="text-gray-400 text-[11px]">{selectedAsset.asnOrganization}</p>
                </div>

                <div>
                  <span className="text-gray-500 text-[10px] uppercase">Certificate Transparency Log</span>
                  <p className="text-gray-200">Issuer: <strong className="text-white">{selectedAsset.certIssuer}</strong></p>
                  <p className={`text-[11px] font-bold ${selectedAsset.certExpirationDays < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                    {selectedAsset.certExpirationDays < 0 
                      ? `EXPIRED (${Math.abs(selectedAsset.certExpirationDays)} days ago)` 
                      : `Valid for ${selectedAsset.certExpirationDays} days`}
                  </p>
                </div>

                <div>
                  <span className="text-gray-500 text-[10px] uppercase">Exposure Flags ({selectedAsset.exposureFlags.length})</span>
                  {selectedAsset.exposureFlags.length === 0 ? (
                    <p className="text-emerald-400 text-[11px] font-bold flex items-center gap-1 mt-1">
                      <CheckCircle className="w-3.5 h-3.5" /> No critical misconfigurations detected
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {selectedAsset.exposureFlags.map((flag, idx) => (
                        <span key={idx} className="text-[10px] bg-red-950/80 text-red-300 border border-red-700 px-1.5 py-0.5 rounded font-bold">
                          {flag.replace(/_/g, ' ')}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-2 rounded bg-black/40 border border-gray-800 text-[10px] text-gray-400">
                  <span>Last Censys/Wiz sync: {selectedAsset.lastScanned}</span>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500 text-xs">
                Select an exposed asset to review perimeter reconnaissance telemetry.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
