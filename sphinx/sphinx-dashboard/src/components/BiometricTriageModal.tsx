// src/components/BiometricTriageModal.tsx
// SPHINX Tactical OS // Biometric Operator Telemetry & Team Triage Mesh
// 100% ZERO-SLIDER RULE ENFORCED: Discrete status chips, drill triggers, and reset buttons.

"use client";
import React, { useState, useEffect } from 'react';
import {
  Heart, Activity, Shield, AlertTriangle, Bluetooth,
  X, Check, Flame, Radio, User, RefreshCw, Zap
} from 'lucide-react';
import {
  BiometricTriageEngine,
  OperatorVitals,
  TcccCasualtyStatus
} from '../lib/survival/biometricTriageEngine';

interface BiometricTriageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToCasualty?: (lon: number, lat: number) => void;
}

const STATUS_CONFIG: Record<TcccCasualtyStatus, { label: string; bg: string; text: string; border: string }> = {
  GREEN: { label: 'COMBAT EFFECTIVE', bg: 'bg-emerald-950/60', text: 'text-emerald-300', border: 'border-emerald-600/50' },
  AMBER: { label: 'DEGRADED / FATIGUE', bg: 'bg-amber-950/60', text: 'text-amber-300', border: 'border-amber-600/50' },
  RED: { label: 'CRITICAL CASUALTY', bg: 'bg-red-950/80', text: 'text-red-300', border: 'border-red-600/70' },
  BLACK: { label: 'EXPECTANT / ARREST', bg: 'bg-neutral-900', text: 'text-gray-400', border: 'border-gray-700' }
};

export function BiometricTriageModal({
  isOpen,
  onClose,
  onFlyToCasualty
}: BiometricTriageModalProps) {
  const [squad, setSquad] = useState<OperatorVitals[]>(BiometricTriageEngine.getSquadVitals());
  const [hasBle, setHasBle] = useState(false);
  const [cotBroadcasted, setCotBroadcasted] = useState(false);

  useEffect(() => {
    setHasBle(BiometricTriageEngine.checkBluetoothSupport());
    if (isOpen) {
      setSquad(BiometricTriageEngine.getSquadVitals());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSimulateCasualty = () => {
    BiometricTriageEngine.simulateCasualtyEvent('GHOST-3');
    setSquad(BiometricTriageEngine.getSquadVitals());
    setCotBroadcasted(true);
    setTimeout(() => setCotBroadcasted(false), 3000);
  };

  const handleResetVitals = () => {
    BiometricTriageEngine.resetVitals();
    setSquad(BiometricTriageEngine.getSquadVitals());
  };

  const renderEcgSparkline = (samples: number[], isCritical: boolean) => {
    const width = 140;
    const height = 32;
    const midY = height / 2;
    const step = width / (samples.length - 1);

    const points = samples.map((val, idx) => {
      const x = idx * step;
      const y = midY - (val * 1.2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');

    return (
      <svg width={width} height={height} className="overflow-visible">
        <polyline
          fill="none"
          stroke={isCritical ? '#ef4444' : '#10b981'}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />
      </svg>
    );
  };

  return (
    <div
      data-testid="biometric-triage-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md font-sans"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[92vh] bg-neutral-950 border border-red-500/40 rounded-xl shadow-[0_0_50px_rgba(239,68,68,0.2)] flex flex-col overflow-hidden text-gray-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="px-5 py-3.5 border-b border-red-500/30 bg-neutral-900/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 shadow-[0_0_12px_rgba(239,68,68,0.25)]">
              <Heart size={22} className="animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-wider text-white font-mono uppercase">
                  Biometric Operator Telemetry // Triage Mesh
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-red-950 text-red-300 border border-red-500/60">
                  TCCC M.A.R.C.H. PROTOCOL
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-500/60">
                  {hasBle ? 'BLE SENSORS ACTIVE' : 'SQUAD TELEMETRY MESH'}
                </span>
              </div>
              <p className="text-xs text-gray-400 font-mono">
                Squad Heart Rate & SpO2 Monitoring • Real-Time ECG Rhythm • Automated Casualty Detection
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="btn-close-biometric-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tactical Control Bar: Drills & Reset (100% Zero-Slider Rule) */}
        <div className="p-4 bg-neutral-900/60 border-b border-white/5 flex items-center justify-between flex-wrap gap-3 shrink-0 font-mono">
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-gray-400 uppercase font-bold">ACTIONS & DRILLS:</span>
            <button
              type="button"
              data-testid="btn-biometric-casualty-drill"
              onClick={handleSimulateCasualty}
              className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-[0_0_12px_rgba(239,68,68,0.4)] transition-all"
            >
              <AlertTriangle size={14} />
              <span>SIMULATE OPERATOR CASUALTY</span>
            </button>
            <button
              type="button"
              data-testid="btn-biometric-reset"
              onClick={handleResetVitals}
              className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-gray-300 font-bold text-xs flex items-center gap-1.5 border border-white/10 transition-colors"
            >
              <RefreshCw size={14} />
              <span>RESET VITALS</span>
            </button>
          </div>

          {cotBroadcasted && (
            <div className="px-3 py-1 rounded-lg bg-red-950 text-red-300 border border-red-500 text-xs font-bold flex items-center gap-2 animate-bounce">
              <Radio size={14} />
              <span>EMERGENCY TCCC COT PACKET BROADCAST VIA LORA MESH</span>
            </div>
          )}
        </div>

        {/* Content Body: Squad Vitals Grid */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 font-mono">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {squad.map(op => {
              const cfg = STATUS_CONFIG[op.status];
              const isCritical = op.status === 'RED' || op.status === 'BLACK';

              return (
                <div
                  key={op.callsign}
                  className={`p-4 rounded-xl border bg-black/60 transition-all space-y-3 ${
                    isCritical
                      ? 'border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.3)] bg-red-950/20'
                      : 'border-white/10 hover:border-emerald-500/40'
                  }`}
                >
                  {/* Operator Header */}
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-sm text-white tracking-wider">{op.callsign}</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-neutral-800 text-gray-300 border border-gray-700">
                          {op.role}
                        </span>
                      </div>
                      <span className="text-[10px] text-gray-500">
                        GPS [{op.coordinates[0].toFixed(3)}, {op.coordinates[1].toFixed(3)}]
                      </span>
                    </div>

                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
                      {cfg.label}
                    </span>
                  </div>

                  {/* ECG Sparkline Display */}
                  <div className="bg-black/90 p-2.5 rounded-lg border border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Activity size={16} className={isCritical ? 'text-red-400 animate-pulse' : 'text-emerald-400'} />
                      <span className="text-xs font-bold text-gray-300">LEAD II ECG:</span>
                    </div>
                    {renderEcgSparkline(op.ecgSamples, isCritical)}
                  </div>

                  {/* Vitals Telemetry Matrix */}
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2 rounded bg-neutral-900/60 border border-white/5 space-y-0.5">
                      <span className="text-[10px] text-gray-400">HEART RATE</span>
                      <div className={`font-black text-sm flex items-center gap-1 ${isCritical ? 'text-red-400' : 'text-emerald-300'}`}>
                        <Heart size={12} fill="currentColor" />
                        <span>{op.heartRateBpm} BPM</span>
                      </div>
                    </div>

                    <div className="p-2 rounded bg-neutral-900/60 border border-white/5 space-y-0.5">
                      <span className="text-[10px] text-gray-400">OXYGEN (SPO2)</span>
                      <div className={`font-black text-sm ${op.spo2Pct < 92 ? 'text-red-400' : 'text-cyan-300'}`}>
                        {op.spo2Pct}%
                      </div>
                    </div>

                    <div className="p-2 rounded bg-neutral-900/60 border border-white/5 space-y-0.5">
                      <span className="text-[10px] text-gray-400">SHOCK INDEX</span>
                      <div className={`font-black text-sm ${op.shockIndex > 0.9 ? 'text-red-400' : 'text-gray-300'}`}>
                        {op.shockIndex.toFixed(2)}
                      </div>
                    </div>
                  </div>

                  {/* Secondary Metrics */}
                  <div className="flex items-center justify-between text-[11px] text-gray-400 pt-1">
                    <span>CORE TEMP: <strong className="text-white">{op.coreTempF}°F</strong></span>
                    <span>HRV: <strong className="text-white">{op.hrvRmssdMs} ms</strong></span>
                    <span>HEAT STRAIN: <strong className={op.heatStrainIndex === 'EXTREME' ? 'text-red-400' : 'text-amber-400'}>{op.heatStrainIndex}</strong></span>
                  </div>

                  {/* Fly To Button if critical */}
                  {isCritical && onFlyToCasualty && (
                    <button
                      type="button"
                      onClick={() => onFlyToCasualty(op.coordinates[0], op.coordinates[1])}
                      className="w-full py-1.5 rounded-lg bg-red-900/60 hover:bg-red-800 text-red-200 text-xs font-bold border border-red-500/50 flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Zap size={12} />
                      <span>FLY TO CASUALTY COORDINATES</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
