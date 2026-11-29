'use client';

import React, { useState, useMemo } from 'react';
import {
  WaterSourceType,
  ExertionLevel,
  WATER_SOURCE_PROFILES,
  waterSecurityEngine
} from '../lib/survival/waterSecurityEngine';

interface WaterSecurityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToWaterSource?: (coords: [number, number]) => void;
  sourceCoords?: [number, number];
}

const EXERTION_LEVELS: { id: ExertionLevel; label: string; desc: string }[] = [
  { id: 'REST_SHELTER', label: 'REST / BASE', desc: '2.8 L / Operator / Day' },
  { id: 'PATROL_TACTICAL', label: 'PATROL EXERTION', desc: '5.2 L / Operator / Day' },
  { id: 'COMBAT_LOAD_HEAT', label: 'COMBAT / HIGH HEAT', desc: '8.5 L / Operator / Day' },
];

export default function WaterSecurityModal({
  isOpen,
  onClose,
  onFlyToWaterSource,
  sourceCoords = [-122.3321, 47.6062]
}: WaterSecurityModalProps) {
  const [selectedSource, setSelectedSource] = useState<WaterSourceType>('ALPINE_STREAM');
  const [teamSize, setTeamSize] = useState<number>(6);
  const [exertion, setExertion] = useState<ExertionLevel>('PATROL_TACTICAL');
  const [stages, setStages] = useState({
    flocculation: false,
    hollowFiber: true,
    activatedCarbon: true,
    uvOrHalogen: true
  });

  const result = useMemo(() => {
    return waterSecurityEngine.calculateWaterLogistics({
      sourceId: selectedSource,
      teamSize,
      exertion,
      stages
    });
  }, [selectedSource, teamSize, exertion, stages]);

  const activeSourceProfile = WATER_SOURCE_PROFILES[selectedSource];

  if (!isOpen) return null;

  return (
    <div
      data-testid="water-security-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
    >
      <div className="relative w-full max-w-4xl bg-gray-950 border border-teal-500/50 rounded-xl shadow-[0_0_50px_rgba(20,184,166,0.35)] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-teal-500/30 bg-teal-950/20">
          <div className="flex items-center gap-3">
            <span className="text-2xl animate-pulse">💧</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black tracking-wider text-teal-100 uppercase font-mono">
                  Expeditionary Water Security // CBRN Purification Triage
                </h2>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-bold ${
                    result.potabilityStatus === 'POTABLE_SAFE'
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                      : result.potabilityStatus === 'TREATED_USABLE'
                      ? 'bg-amber-950 text-amber-300 border-amber-600'
                      : 'bg-rose-950 text-rose-300 border-rose-600'
                  }`}
                >
                  {result.potabilityStatus.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="text-xs text-teal-400 font-mono">
                Stream hydrology flow yield, multi-barrier purification, and squad metabolic hydration
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="water-modal-close-btn"
            onClick={onClose}
            className="text-gray-400 hover:text-white transition text-xl font-mono p-1"
            title="Close"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 font-mono text-xs">
          {/* 1. Raw Water Source Selection Chips */}
          <div>
            <label className="text-gray-400 text-[11px] uppercase tracking-wider block mb-2 font-bold">
              Raw Water Hydrological Source Profile:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
              {(Object.keys(WATER_SOURCE_PROFILES) as WaterSourceType[]).map((srcKey) => {
                const profile = WATER_SOURCE_PROFILES[srcKey];
                const isSelected = selectedSource === srcKey;
                return (
                  <button
                    key={srcKey}
                    type="button"
                    onClick={() => setSelectedSource(srcKey)}
                    className={`p-2.5 rounded-lg border text-left transition flex flex-col justify-between ${
                      isSelected
                        ? 'bg-teal-900/60 border-teal-400 text-white shadow-[0_0_12px_rgba(20,184,166,0.5)]'
                        : 'bg-gray-900/60 border-gray-800 text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                    }`}
                  >
                    <span className="font-bold text-[11px] truncate">{profile.name}</span>
                    <span className="text-[10px] text-gray-500 mt-1">
                      TDS: {profile.tdsPpm} ppm • {profile.turbidityNtu} NTU
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Team Size Stepper & Metabolic Exertion Chips */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Team Size Stepper */}
            <div className="bg-gray-900/50 p-3.5 rounded-lg border border-gray-800 flex flex-col justify-between">
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-400 text-[11px] uppercase font-bold">
                  Squad Size / Operator Headcount:
                </span>
                <span className="text-teal-300 font-bold text-sm">{teamSize} OPERATORS</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setTeamSize((s) => Math.max(1, s - 2))}
                  className="py-1 px-2 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 text-center font-bold"
                >
                  -2
                </button>
                <button
                  type="button"
                  onClick={() => setTeamSize((s) => Math.max(1, s - 1))}
                  className="py-1 px-2 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 text-center font-bold"
                >
                  -1
                </button>
                <button
                  type="button"
                  onClick={() => setTeamSize((s) => Math.min(24, s + 1))}
                  className="py-1 px-2 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 text-center font-bold"
                >
                  +1
                </button>
                <button
                  type="button"
                  onClick={() => setTeamSize((s) => Math.min(24, s + 2))}
                  className="py-1 px-2 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 text-center font-bold"
                >
                  +2
                </button>
              </div>
            </div>

            {/* Exertion Level Chips */}
            <div className="bg-gray-900/50 p-3.5 rounded-lg border border-gray-800">
              <span className="text-gray-400 text-[11px] uppercase block mb-2 font-bold">
                Metabolic Heat / Exertion Level:
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {EXERTION_LEVELS.map((ex) => {
                  const isSelected = exertion === ex.id;
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => setExertion(ex.id)}
                      className={`p-2 rounded border text-left transition flex flex-col justify-between ${
                        isSelected
                          ? 'bg-teal-950/80 border-teal-400 text-teal-200 shadow-[0_0_8px_rgba(20,184,166,0.3)]'
                          : 'bg-gray-800/80 border-gray-700 text-gray-400 hover:text-white'
                      }`}
                    >
                      <span className="font-bold text-[10px] truncate">{ex.label}</span>
                      <span className="text-[9px] text-gray-500 mt-0.5 truncate">{ex.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. Multi-Barrier Purification Stage Toggles */}
          <div>
            <label className="text-gray-400 text-[11px] uppercase tracking-wider block mb-2 font-bold">
              Multi-Stage Water Purification Train:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setStages({ ...stages, flocculation: !stages.flocculation })}
                className={`p-2.5 rounded-lg border text-left transition flex flex-col justify-between ${
                  stages.flocculation
                    ? 'bg-teal-900/60 border-teal-400 text-white shadow-[0_0_10px_rgba(20,184,166,0.4)]'
                    : 'bg-gray-900/50 border-gray-800 text-gray-400 hover:bg-gray-800'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-[11px]">1. Flocculation</span>
                  <span className="text-[10px]">{stages.flocculation ? '✓ ON' : '○ OFF'}</span>
                </div>
                <span className="text-[9px] text-gray-400">Coagulant Particle Settlement</span>
              </button>

              <button
                type="button"
                onClick={() => setStages({ ...stages, hollowFiber: !stages.hollowFiber })}
                className={`p-2.5 rounded-lg border text-left transition flex flex-col justify-between ${
                  stages.hollowFiber
                    ? 'bg-teal-900/60 border-teal-400 text-white shadow-[0_0_10px_rgba(20,184,166,0.4)]'
                    : 'bg-gray-900/50 border-gray-800 text-gray-400 hover:bg-gray-800'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-[11px]">2. 0.1μm Membrane</span>
                  <span className="text-[10px]">{stages.hollowFiber ? '✓ ON' : '○ OFF'}</span>
                </div>
                <span className="text-[9px] text-gray-400">Bacteria & Cyst Physical Barrier</span>
              </button>

              <button
                type="button"
                onClick={() => setStages({ ...stages, activatedCarbon: !stages.activatedCarbon })}
                className={`p-2.5 rounded-lg border text-left transition flex flex-col justify-between ${
                  stages.activatedCarbon
                    ? 'bg-teal-900/60 border-teal-400 text-white shadow-[0_0_10px_rgba(20,184,166,0.4)]'
                    : 'bg-gray-900/50 border-gray-800 text-gray-400 hover:bg-gray-800'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-[11px]">3. Active Carbon</span>
                  <span className="text-[10px]">{stages.activatedCarbon ? '✓ ON' : '○ OFF'}</span>
                </div>
                <span className="text-[9px] text-gray-400">Chemical Adsorption & Heavy Metals</span>
              </button>

              <button
                type="button"
                onClick={() => setStages({ ...stages, uvOrHalogen: !stages.uvOrHalogen })}
                className={`p-2.5 rounded-lg border text-left transition flex flex-col justify-between ${
                  stages.uvOrHalogen
                    ? 'bg-teal-900/60 border-teal-400 text-white shadow-[0_0_10px_rgba(20,184,166,0.4)]'
                    : 'bg-gray-900/50 border-gray-800 text-gray-400 hover:bg-gray-800'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-[11px]">4. UV-C / ClO2</span>
                  <span className="text-[10px]">{stages.uvOrHalogen ? '✓ ON' : '○ OFF'}</span>
                </div>
                <span className="text-[9px] text-gray-400">Viral Inactivation & Sterilization</span>
              </button>
            </div>
          </div>

          {/* 4. Hydration Logistics & Potability Telemetry HUD */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-teal-950/40 via-cyan-950/20 to-gray-900/60 border border-teal-500/40">
            <div className="flex items-center justify-between mb-3">
              <span className="text-teal-300 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5">
                <span>💧</span> EXPEDITIONARY WATER BUDGET & PURIFICATION HUD
              </span>
              <span className="text-[10px] text-gray-400">
                PRIMARY RISK: <strong className="text-amber-400">{activeSourceProfile.primaryHazard}</strong>
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-black/50 p-2.5 rounded border border-teal-800/80">
                <div className="text-teal-400 text-[10px] uppercase">DAILY SQUAD NEED</div>
                <div className="text-teal-300 text-lg font-bold">{result.dailyNeedLiters} Liters</div>
                <div className="text-gray-500 text-[10px]">{teamSize} Operators Total</div>
              </div>

              <div className="bg-black/50 p-2.5 rounded border border-cyan-800/80">
                <div className="text-cyan-400 text-[10px] uppercase">STREAM FLOW YIELD</div>
                <div className="text-cyan-300 text-lg font-bold">{result.streamYieldLpm} L/min</div>
                <div className="text-gray-500 text-[10px]">{result.streamYieldGpm} Gallons/min</div>
              </div>

              <div className="bg-black/50 p-2.5 rounded border border-emerald-800/80">
                <div className="text-emerald-400 text-[10px] uppercase">TREATMENT RATE</div>
                <div className="text-emerald-300 text-lg font-bold">{result.treatmentRateLph} L/hr</div>
                <div className="text-gray-500 text-[10px]">Active Media Flow</div>
              </div>

              <div className="bg-black/50 p-2.5 rounded border border-amber-800/80">
                <div className="text-amber-400 text-[10px] uppercase">PUMP TIME REQ</div>
                <div className="text-amber-300 text-lg font-bold">{result.treatmentHoursRequired} Hours</div>
                <div className="text-gray-500 text-[10px]">To Satisfy 24h Quota</div>
              </div>
            </div>

            {/* Quick Action Fly-To */}
            {onFlyToWaterSource && (
              <div className="mt-4 flex items-center justify-between pt-3 border-t border-teal-900/40">
                <div className="text-gray-400 text-[11px]">
                  <span>Recommended Treatment: </span>
                  <span className="text-teal-300 font-bold">{activeSourceProfile.recommendedTreatment}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onFlyToWaterSource(sourceCoords)}
                  className="px-3 py-1.5 rounded bg-teal-900/60 border border-teal-500 text-teal-200 hover:bg-teal-800 text-[11px] font-bold transition flex items-center gap-1.5"
                >
                  <span>📍</span> LOCATE WATER INTAKE ON MAP →
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-gray-800 bg-gray-950 flex items-center justify-between">
          <div className="text-gray-500 text-[11px] flex items-center gap-2">
            <span>WATER SECURITY PROTOCOL: EPA / US MIL-HDBK-1164</span>
            <span>•</span>
            <span className="text-teal-400">ZERO-SLIDER VERIFIED</span>
          </div>
          <button
            type="button"
            data-testid="water-modal-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-teal-950 text-teal-300 border border-teal-600 hover:bg-teal-900 font-bold transition"
          >
            DISMISS OVERLAY
          </button>
        </div>
      </div>
    </div>
  );
}
