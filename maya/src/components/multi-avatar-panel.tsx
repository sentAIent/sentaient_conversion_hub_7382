'use client';

import React, { useState } from 'react';
import {
  Users,
  Shield,
  Sparkles,
  Award,
  ChevronRight,
  X,
  Play,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  PANEL_SCENARIOS,
  type PanelScenario,
  type PanelJudge,
} from '@/lib/multi-avatar-panel';

interface MultiAvatarPanelProps {
  isOpen: boolean;
  onClose: () => void;
  activeScenario: PanelScenario | null;
  onSelectScenario: (scenario: PanelScenario) => void;
  onEndPanel: () => void;
}

export default function MultiAvatarPanel({
  isOpen,
  onClose,
  activeScenario,
  onSelectScenario,
  onEndPanel,
}: MultiAvatarPanelProps) {
  const [selectedScenario, setSelectedScenario] = useState<PanelScenario>(PANEL_SCENARIOS[0]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-xl animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-slate-900/95 border border-purple-500/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-purple-500/20 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-500/15 border border-purple-400/30 text-purple-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide flex items-center gap-2">
                Multi-Avatar Simultaneous Panel ("Shark Tank" & 3-Judge Panels)
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-400/30">
                  Simultaneous 3D
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Pitch, debate, and defend your ideas simultaneously before 3 live 3D avatars.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {activeScenario ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-purple-950/30 border border-purple-500/30 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-mono text-purple-400 uppercase font-bold">
                    Active Session:
                  </span>
                  <h3 className="text-base font-bold text-white">{activeScenario.title}</h3>
                  <p className="text-xs text-slate-300 mt-0.5">{activeScenario.objective}</p>
                </div>
                <button
                  onClick={onEndPanel}
                  className="px-3.5 py-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white text-xs font-bold transition-all shadow-md shadow-rose-600/20"
                >
                  End Panel Session
                </button>
              </div>

              {/* 3 Judges Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {activeScenario.judges.map((judge) => (
                  <div
                    key={judge.id}
                    className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-700/80 space-y-2 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 font-bold border border-purple-500/30">
                          {judge.attitude}
                        </span>
                        <span className="text-[10px] font-mono text-cyan-400 capitalize">
                          ● {judge.currentReaction}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white mt-1.5">{judge.name}</h4>
                      <p className="text-[11px] text-slate-400">{judge.role}</p>
                    </div>
                    <p className="text-[10px] text-slate-300/80 leading-relaxed italic border-t border-slate-800 pt-1.5">
                      "{judge.personality}"
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PANEL_SCENARIOS.map((sc) => {
                  const isSel = selectedScenario.id === sc.id;
                  return (
                    <div
                      key={sc.id}
                      onClick={() => setSelectedScenario(sc)}
                      className={cn(
                        'p-4 rounded-xl border text-left cursor-pointer transition-all duration-200 flex flex-col justify-between space-y-2',
                        isSel
                          ? 'bg-purple-950/30 border-purple-400 shadow-lg shadow-purple-500/10'
                          : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                      )}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-bold text-white">{sc.title}</span>
                          <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300">
                            {sc.category}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">{sc.summary}</p>
                      </div>

                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                        <span className="text-slate-400 font-mono">
                          {sc.judges.length} Simultaneous Judges
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-purple-400" />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Selected Scenario Preview */}
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400 font-mono">
                    Panel Composition & Opening Cue
                  </h3>
                  <button
                    onClick={() => {
                      onSelectScenario(selectedScenario);
                      onClose();
                    }}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold transition-all shadow-lg shadow-purple-600/30 flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Launch 3D Panel Stage
                  </button>
                </div>

                <p className="text-xs text-slate-300 italic bg-purple-950/20 border border-purple-500/20 p-2.5 rounded-lg">
                  "{selectedScenario.openingStatementPrompt}"
                </p>

                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-slate-400 uppercase font-bold">
                    Scoring Benchmarks:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedScenario.scoringCriteria.map((c, i) => (
                      <span
                        key={i}
                        className="text-[10px] font-medium bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full border border-slate-700"
                      >
                        ✓ {c}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
