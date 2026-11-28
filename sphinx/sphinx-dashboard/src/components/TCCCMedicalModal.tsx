// src/components/TCCCMedicalModal.tsx
"use client";
import React, { useState, useEffect } from 'react';
import {
  HeartPulse, Activity, ShieldAlert, Crosshair, Clock, AlertTriangle,
  ChevronRight, X, Check, Droplets, Wind, Thermometer, ShieldCheck
} from 'lucide-react';
import {
  TcccMedicalEngine, TCCC_MARCH_STEPS, MarchStep, TourniquetLog, BALLISTICS_CALIBERS, DopePoint
} from '../lib/survival/tcccMedicalEngine';

interface TCCCMedicalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function TCCCMedicalModal({ isOpen, onClose }: TCCCMedicalModalProps) {
  const [activeTab, setActiveTab] = useState<'MARCH' | 'TOURNIQUET' | 'SHOCK' | 'DOPE'>('MARCH');
  const [selectedStep, setSelectedStep] = useState<MarchStep>(TCCC_MARCH_STEPS[0]);
  const [tourniquets, setTourniquets] = useState<TourniquetLog[]>(TcccMedicalEngine.getTourniquets());
  
  // Shock Index Steppers (100% Zero-Slider Rule)
  const [heartRate, setHeartRate] = useState<number>(110);
  const [systolicBp, setSystolicBp] = useState<number>(95);

  // Ballistics DOPE Selector & Stepper
  const [selectedCaliber, setSelectedCaliber] = useState<string>('308_WIN');
  const [maxDopeRange, setMaxDopeRange] = useState<number>(800);
  const [dopeTable, setDopeTable] = useState<DopePoint[]>(TcccMedicalEngine.calculateDopeTable('308_WIN', 800));

  useEffect(() => {
    if (!isOpen) return;
    setTourniquets(TcccMedicalEngine.getTourniquets());
    setDopeTable(TcccMedicalEngine.calculateDopeTable(selectedCaliber, maxDopeRange));
  }, [isOpen, selectedCaliber, maxDopeRange]);

  if (!isOpen) return null;

  const handleAddTourniquet = (limb: TourniquetLog['limbLocation']) => {
    TcccMedicalEngine.addTourniquet(limb);
    setTourniquets(TcccMedicalEngine.getTourniquets());
  };

  const handleRemoveTourniquet = (id: string) => {
    TcccMedicalEngine.removeTourniquet(id);
    setTourniquets(TcccMedicalEngine.getTourniquets());
  };

  const shock = TcccMedicalEngine.calculateShockIndex(heartRate, systolicBp);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-5xl max-h-[92vh] bg-neutral-950 border border-red-500/30 rounded-xl shadow-[0_0_50px_rgba(239,68,68,0.2)] flex flex-col overflow-hidden text-gray-200 font-sans">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-red-500/20 bg-neutral-900/80 shrink-0">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-lg bg-red-500/10 text-red-400 border border-red-500/30 shadow-[0_0_12px_rgba(239,68,68,0.2)]">
              <HeartPulse className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-wider text-white font-mono uppercase">
                  TCCC Field Medicine & Ballistics DOPE
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase bg-red-950 text-red-300 border border-red-500/50">
                  Combat Life Saver
                </span>
              </div>
              <p className="text-xs text-gray-400 font-mono">
                M-A-R-C-H Protocols • Ischemia Timers • Shock Index • Drop Tables
              </p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection (100% Zero-Slider Rule) */}
        <div className="px-5 py-2.5 bg-neutral-900/40 border-b border-white/5 flex items-center gap-2 overflow-x-auto shrink-0 text-xs font-mono">
          <button
            type="button"
            onClick={() => setActiveTab('MARCH')}
            className={`px-3 py-1.5 rounded-md font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'MARCH'
                ? 'bg-red-950 text-red-300 border border-red-500/50 shadow-sm'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5 text-red-400" />
            <span>TCCC M-A-R-C-H Wizard</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('TOURNIQUET')}
            className={`px-3 py-1.5 rounded-md font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'TOURNIQUET'
                ? 'bg-red-950 text-red-300 border border-red-500/50 shadow-sm'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>Tourniquet Timers ({tourniquets.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('SHOCK')}
            className={`px-3 py-1.5 rounded-md font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'SHOCK'
                ? 'bg-red-950 text-red-300 border border-red-500/50 shadow-sm'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <HeartPulse className="w-3.5 h-3.5 text-pink-400" />
            <span>Shock Index Triage</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('DOPE')}
            className={`px-3 py-1.5 rounded-md font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'DOPE'
                ? 'bg-red-950 text-red-300 border border-red-500/50 shadow-sm'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
            <span>Ballistics DOPE Cards</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">

          {/* TAB 1: TCCC MARCH WIZARD */}
          {activeTab === 'MARCH' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              
              {/* Left Column: MARCH Step Chips */}
              <div className="md:col-span-4 space-y-2">
                {TCCC_MARCH_STEPS.map(step => (
                  <button
                    key={step.letter}
                    type="button"
                    onClick={() => setSelectedStep(step)}
                    className={`w-full p-3 rounded-xl border text-left font-mono transition-all flex items-center justify-between ${
                      selectedStep.letter === step.letter
                        ? 'bg-red-950/60 border-red-500 text-white shadow-[0_0_15px_rgba(239,68,68,0.2)]'
                        : 'bg-black/40 border-white/10 text-gray-400 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-lg bg-red-900/60 text-red-300 font-black text-sm flex items-center justify-center border border-red-500/40">
                        {step.letter}
                      </span>
                      <div>
                        <div className="font-bold text-xs">{step.title}</div>
                        <div className="text-[10px] text-gray-500">{step.urgency}</div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-500" />
                  </button>
                ))}
              </div>

              {/* Right Column: Active Directive Panel */}
              <div className="md:col-span-8 p-5 rounded-xl bg-black/50 border border-white/10 space-y-4 font-mono text-xs">
                <div className="border-b border-white/10 pb-3">
                  <div className="text-[10px] text-red-400 font-bold uppercase">{selectedStep.urgency}</div>
                  <h3 className="text-lg font-black text-white">{selectedStep.letter} — {selectedStep.title}</h3>
                  <p className="text-gray-400 mt-1">{selectedStep.focus}</p>
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-bold text-amber-300 uppercase">Field Directives:</div>
                  <ul className="space-y-1.5 pl-2">
                    {selectedStep.directives.map((dir, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-gray-200">
                        <span className="text-red-400 font-bold">•</span>
                        <span>{dir}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-3 rounded-lg bg-neutral-900/60 border border-white/5 space-y-1">
                    <div className="text-[10px] font-bold text-cyan-300 uppercase">Recommended Equipment:</div>
                    {selectedStep.equipmentNeeded.map((eq, i) => (
                      <div key={i} className="text-gray-300 text-[10px]">• {eq}</div>
                    ))}
                  </div>

                  <div className="p-3 rounded-lg bg-neutral-900/60 border border-red-500/20 space-y-1">
                    <div className="text-[10px] font-bold text-red-400 uppercase">Contraindications:</div>
                    {selectedStep.contraindications.map((ci, i) => (
                      <div key={i} className="text-red-200 text-[10px]">• {ci}</div>
                    ))}
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: TOURNIQUET LOG & ISCHEMIA TIMERS */}
          {activeTab === 'TOURNIQUET' && (
            <div className="space-y-4 font-mono">
              <div className="p-4 rounded-xl bg-neutral-900/40 border border-white/10 space-y-2 text-xs">
                <div className="text-white font-bold uppercase text-[11px]">Log New Tourniquet Placement (1-Click Buttons):</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['Right Arm (High & Tight)', 'Left Arm (High & Tight)', 'Right Leg (High & Tight)', 'Left Leg (High & Tight)'] as TourniquetLog['limbLocation'][]).map(limb => (
                    <button
                      key={limb}
                      type="button"
                      onClick={() => handleAddTourniquet(limb)}
                      className="p-2.5 rounded-lg bg-red-950/60 hover:bg-red-900 border border-red-500/50 text-red-200 font-bold text-[11px] text-center transition-colors"
                    >
                      + {limb}
                    </button>
                  ))}
                </div>
              </div>

              {/* Active Tourniquets */}
              <div className="space-y-2">
                <div className="text-[11px] text-gray-400 uppercase font-bold">Active Tourniquet Timers ({tourniquets.length}):</div>
                {tourniquets.length === 0 ? (
                  <div className="p-8 text-center text-gray-500 text-xs bg-black/30 rounded-xl border border-white/5">
                    No active tourniquets recorded. Use buttons above to log placement.
                  </div>
                ) : (
                  tourniquets.map(tq => {
                    const elapsedMin = Math.floor((Date.now() - tq.placedTimestamp) / 60000);
                    const isOverTwoHours = elapsedMin >= 120;
                    return (
                      <div 
                        key={tq.id} 
                        className={`p-4 rounded-xl border flex items-center justify-between text-xs ${
                          isOverTwoHours 
                            ? 'bg-red-950 border-red-500 text-red-100 animate-pulse' 
                            : 'bg-black/50 border-white/10 text-gray-200'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="font-bold text-sm text-white">{tq.limbLocation}</div>
                          <div className="text-[10px] text-gray-400">
                            Logged: {new Date(tq.placedTimestamp).toLocaleTimeString()} by {tq.initials}
                          </div>
                          {isOverTwoHours && (
                            <div className="text-red-300 font-bold text-[10px] flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              WARNING: &gt;2 HOURS ISCHEMIA RISK. EVAC PROVIDER NOTIFICATION REQUIRED.
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <div className="text-2xl font-black text-amber-300">{elapsedMin}m</div>
                            <div className="text-[10px] text-gray-500">Elapsed</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveTourniquet(tq.id)}
                            className="px-3 py-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-gray-300 text-[10px] font-bold border border-white/10"
                          >
                            Discharge
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 3: SHOCK INDEX TRIAGE */}
          {activeTab === 'SHOCK' && (
            <div className="space-y-4 font-mono">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Heart Rate Stepper */}
                <div className="p-4 rounded-xl bg-black/50 border border-white/10 space-y-2 text-xs">
                  <div className="text-gray-400 uppercase text-[10px]">Casualty Heart Rate (BPM):</div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setHeartRate(prev => Math.max(40, prev - 5))}
                      className="px-3 py-2 rounded bg-neutral-800 hover:bg-neutral-700 text-white font-bold border border-white/10"
                    >
                      -5 BPM
                    </button>
                    <span className="flex-1 text-center font-black text-2xl text-red-400">{heartRate}</span>
                    <button
                      type="button"
                      onClick={() => setHeartRate(prev => Math.min(220, prev + 5))}
                      className="px-3 py-2 rounded bg-neutral-800 hover:bg-neutral-700 text-white font-bold border border-white/10"
                    >
                      +5 BPM
                    </button>
                  </div>
                </div>

                {/* Systolic BP Stepper */}
                <div className="p-4 rounded-xl bg-black/50 border border-white/10 space-y-2 text-xs">
                  <div className="text-gray-400 uppercase text-[10px]">Systolic Blood Pressure (mmHg):</div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSystolicBp(prev => Math.max(50, prev - 5))}
                      className="px-3 py-2 rounded bg-neutral-800 hover:bg-neutral-700 text-white font-bold border border-white/10"
                    >
                      -5 mmHg
                    </button>
                    <span className="flex-1 text-center font-black text-2xl text-cyan-300">{systolicBp}</span>
                    <button
                      type="button"
                      onClick={() => setSystolicBp(prev => Math.min(200, prev + 5))}
                      className="px-3 py-2 rounded bg-neutral-800 hover:bg-neutral-700 text-white font-bold border border-white/10"
                    >
                      +5 mmHg
                    </button>
                  </div>
                </div>
              </div>

              {/* Calculated Shock Score */}
              <div className="p-5 rounded-xl bg-neutral-900/60 border border-white/10 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 uppercase text-[11px]">Calculated Shock Index (HR / SBP):</span>
                  <span className="text-2xl font-black text-white">{shock.score}</span>
                </div>
                <div className={`p-2.5 rounded-lg border font-bold text-xs uppercase ${
                  shock.severity.includes('CRITICAL')
                    ? 'bg-red-950 border-red-500 text-red-300'
                    : shock.severity.includes('ELEVATED')
                      ? 'bg-amber-950 border-amber-500 text-amber-300'
                      : 'bg-emerald-950 border-emerald-500 text-emerald-300'
                }`}>
                  Classification: {shock.severity}
                </div>
                <p className="text-gray-300 text-xs leading-relaxed pt-1">
                  <strong>Protocol Directives:</strong> {shock.recommendation}
                </p>
              </div>
            </div>
          )}

          {/* TAB 4: BALLISTICS DOPE CARDS */}
          {activeTab === 'DOPE' && (
            <div className="space-y-4 font-mono">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-gray-400 uppercase text-[10px] font-bold">Caliber:</span>
                {Object.keys(BALLISTICS_CALIBERS).map(k => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setSelectedCaliber(k)}
                    className={`px-3 py-1 rounded text-xs border transition-colors ${
                      selectedCaliber === k
                        ? 'bg-cyan-950 border-cyan-400 text-cyan-300 font-bold'
                        : 'bg-black/30 border-gray-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    {BALLISTICS_CALIBERS[k].caliber}
                  </button>
                ))}
              </div>

              {/* DOPE Table */}
              <div className="rounded-xl border border-white/10 overflow-hidden bg-black/40 text-xs">
                <div className="grid grid-cols-6 p-2.5 bg-neutral-900/80 border-b border-white/10 text-[10px] uppercase font-bold text-gray-400">
                  <div>Range (Yds)</div>
                  <div>Drop (Inches)</div>
                  <div>Elevation (Mrad)</div>
                  <div>Elevation (MOA)</div>
                  <div>Wind 10mph (Mrad)</div>
                  <div>Energy (Ft-Lbs)</div>
                </div>
                <div className="divide-y divide-white/5">
                  {dopeTable.map(d => (
                    <div key={d.rangeYards} className="grid grid-cols-6 p-2.5 items-center hover:bg-white/5 text-gray-200">
                      <div className="font-bold text-cyan-300">{d.rangeYards} yds</div>
                      <div>{d.dropInches}&quot;</div>
                      <div className="text-amber-400 font-bold">{d.dropMrad} mil</div>
                      <div>{d.dropMoa} MOA</div>
                      <div className="text-gray-400">{d.windDrift10MphMrad} mil</div>
                      <div className="text-emerald-400">{d.energyFtLbs}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-white/10 bg-neutral-900/60 flex items-center justify-between shrink-0 font-mono text-xs">
          <span className="text-gray-400 text-[11px]">
            TCCC Guidelines (CoTCCC Edition) • Trajectory Math Point-Mass Model
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold transition-colors"
          >
            Acknowledge & Close
          </button>
        </div>

      </div>
    </div>
  );
}
