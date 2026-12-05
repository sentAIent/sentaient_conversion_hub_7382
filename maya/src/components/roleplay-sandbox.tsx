'use client';

import React, { useState } from 'react';
import {
  Briefcase,
  Award,
  ChevronRight,
  RotateCcw,
  Sparkles,
  Target,
  Shield,
  MessageSquare,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  X,
  Play,
  Share2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  ROLEPLAY_SCENARIOS,
  evaluateRoleplayPerformance,
  type RoleplayScenario,
  type CommunicationScorecard,
} from '@/lib/roleplay-engine';

interface RoleplaySandboxProps {
  isOpen: boolean;
  onClose: () => void;
  onStartScenario: (scenario: RoleplayScenario) => void;
  onEndSessionAndScore: (scenario: RoleplayScenario) => void;
  activeScenario: RoleplayScenario | null;
  scorecard: CommunicationScorecard | null;
  onClearScorecard: () => void;
}

export default function RoleplaySandbox({
  isOpen,
  onClose,
  onStartScenario,
  onEndSessionAndScore,
  activeScenario,
  scorecard,
  onClearScorecard,
}: RoleplaySandboxProps) {
  const [selectedScenario, setSelectedScenario] = useState<RoleplayScenario>(ROLEPLAY_SCENARIOS[0]);
  const [copiedRewrite, setCopiedRewrite] = useState(false);

  if (!isOpen) return null;

  const handleCopyRewrite = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedRewrite(true);
    setTimeout(() => setCopiedRewrite(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-xl animate-fadeIn font-sans">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-slate-900/95 border border-cyan-400/30 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-white">
        
        {/* Header */}
        <div className="p-4 sm:px-6 bg-slate-950/90 border-b border-cyan-400/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-md shadow-orange-500/30 text-white font-bold">
              🎯
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white tracking-wide">
                  Executive Rehearsal Sandbox
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-400/30">
                  Roleplay &amp; Communication Coach
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Simulate high-stakes negotiations &amp; conflict before having them in real life.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar space-y-6">
          
          {/* View 1: Scorecard View (If evaluation is ready) */}
          {scorecard ? (
            <div className="space-y-6 animate-fadeIn">
              {/* Scorecard Hero */}
              <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border border-cyan-400/40 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-6">
                <div>
                  <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest font-bold">
                    Executive Communication Evaluation
                  </span>
                  <h3 className="text-2xl font-black text-white mt-1">
                    {scorecard.tierRating} Rating
                  </h3>
                  <p className="text-xs text-slate-300 mt-2 max-w-md leading-relaxed">
                    {scorecard.summaryVerdict}
                  </p>
                </div>

                <div className="flex flex-col items-center justify-center w-28 h-28 rounded-3xl bg-slate-900 border-2 border-cyan-400/50 shadow-lg shadow-cyan-500/20 shrink-0">
                  <span className="text-4xl font-black text-cyan-400 font-mono">
                    {scorecard.overallScore}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 uppercase">Score / 100</span>
                </div>
              </div>

              {/* 4 Pillars Breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Clarity & Directness', score: scorecard.metrics.clarity, color: 'from-blue-400 to-cyan-400' },
                  { label: 'Diplomacy & Empathy', score: scorecard.metrics.diplomacy, color: 'from-teal-400 to-emerald-400' },
                  { label: 'Assertiveness', score: scorecard.metrics.assertiveness, color: 'from-amber-400 to-orange-400' },
                  { label: 'Strategic Leverage', score: scorecard.metrics.strategicLeverage, color: 'from-purple-400 to-pink-400' },
                ].map((pillar) => (
                  <div key={pillar.label} className="p-3.5 bg-slate-950 border border-slate-800 rounded-2xl">
                    <span className="text-[10px] font-mono text-slate-400 block mb-1">{pillar.label}</span>
                    <span className="text-2xl font-bold font-mono text-white block mb-2">{pillar.score}%</span>
                    <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div className={cn("h-full bg-gradient-to-r", pillar.color)} style={{ width: `${pillar.score}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Strengths & Blind Spots */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-950/80 border border-emerald-500/30 rounded-2xl">
                  <div className="flex items-center gap-2 mb-3 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Identified Strengths</span>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-300">
                    {scorecard.keyStrengths.map((s, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-emerald-400 font-bold">•</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 bg-slate-950/80 border border-amber-500/30 rounded-2xl">
                  <div className="flex items-center gap-2 mb-3 text-amber-400 text-xs font-bold uppercase tracking-wider">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Key Blind Spots &amp; Vulnerabilities</span>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-300">
                    {scorecard.blindSpots.map((b, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-amber-400 font-bold">•</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Golden Rewrite Box */}
              <div className="p-5 bg-gradient-to-br from-indigo-950/40 via-slate-900 to-slate-950 border border-indigo-400/30 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-indigo-300 text-xs font-bold uppercase tracking-wider">
                    <Sparkles className="w-4 h-4 text-indigo-400" />
                    <span>Executive Golden Re-Write Recommendation</span>
                  </div>
                  <button
                    onClick={() => handleCopyRewrite(scorecard.goldenRewrite.betterAlternative)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 text-xs font-mono transition-all"
                  >
                    {copiedRewrite ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedRewrite ? 'Copied' : 'Copy Draft'}</span>
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-slate-950/90 border border-red-500/20 rounded-xl">
                    <span className="text-[10px] font-mono text-red-400 font-bold uppercase block mb-1">
                      Before (Passive / Uncalibrated)
                    </span>
                    <p className="text-slate-300 italic font-serif">&ldquo;{scorecard.goldenRewrite.originalQuote}&rdquo;</p>
                  </div>
                  <div className="p-3 bg-slate-950/90 border border-emerald-500/30 rounded-xl">
                    <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase block mb-1">
                      After (High-Leverage Executive Phrasing)
                    </span>
                    <p className="text-emerald-100 font-medium font-sans">{scorecard.goldenRewrite.betterAlternative}</p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 font-mono pt-1">
                  💡 <strong>Strategic Rationale:</strong> {scorecard.goldenRewrite.reasoning}
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={onClearScorecard}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 flex items-center gap-2"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Choose Another Scenario</span>
                </button>
              </div>
            </div>
          ) : (
            /* View 2: Scenario Selection & Briefing */
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-mono text-cyan-400 uppercase tracking-widest font-bold mb-3">
                  Select Rehearsal Scenario:
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {ROLEPLAY_SCENARIOS.map((scenario) => {
                    const isSelected = selectedScenario.id === scenario.id;
                    return (
                      <div
                        key={scenario.id}
                        onClick={() => setSelectedScenario(scenario)}
                        className={cn(
                          "p-4 rounded-2xl border transition-all cursor-pointer",
                          isSelected
                            ? "bg-slate-800/90 border-cyan-400 shadow-lg shadow-cyan-500/10 scale-[1.01]"
                            : "bg-slate-900/60 border-slate-800 hover:border-slate-700 opacity-80 hover:opacity-100"
                        )}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-2xl">{scenario.icon}</span>
                          <span
                            className={cn(
                              "text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border",
                              scenario.difficulty === 'Master'
                                ? "bg-red-500/20 text-red-300 border-red-500/30"
                                : scenario.difficulty === 'Intermediate'
                                ? "bg-amber-500/20 text-amber-300 border-amber-500/30"
                                : "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                            )}
                          >
                            {scenario.difficulty}
                          </span>
                        </div>
                        <h4 className="font-bold text-sm text-white mb-1">{scenario.title}</h4>
                        <p className="text-xs text-slate-400 line-clamp-2">{scenario.summary}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Scenario Detail Briefing */}
              <div className="p-5 bg-slate-950 border border-cyan-400/30 rounded-2xl space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div>
                    <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider font-bold">
                      Counterpart Persona:
                    </span>
                    <h4 className="text-base font-bold text-white">
                      {selectedScenario.opponentPersona.name} ({selectedScenario.opponentPersona.role})
                    </h4>
                  </div>
                  <span className="text-xs text-slate-400 font-mono">
                    Voice: {selectedScenario.opponentPersona.voiceName}
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="font-bold text-slate-300 block mb-1">Their Disposition:</span>
                    <p className="text-slate-400">{selectedScenario.opponentPersona.personality}</p>
                  </div>
                  <div>
                    <span className="font-bold text-amber-300 block mb-1">Hidden Obstacle to Overcome:</span>
                    <p className="text-slate-400">{selectedScenario.opponentPersona.hiddenObstacle}</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80">
                  <span className="font-bold text-cyan-300 text-xs block mb-1.5">Suggested Opening Lines:</span>
                  <div className="space-y-1.5">
                    {selectedScenario.suggestedOpeners.map((opener, i) => (
                      <p key={i} className="text-xs italic text-slate-300 font-serif bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                        &ldquo;{opener}&rdquo;
                      </p>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-2">
                <p className="text-xs text-slate-400 font-mono hidden sm:block">
                  Maya will adopt the persona and push back in real time.
                </p>
                <button
                  onClick={() => {
                    onStartScenario(selectedScenario);
                    onClose();
                  }}
                  className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-bold text-sm flex items-center gap-2 shadow-lg shadow-orange-500/20 active:scale-95 transition-all"
                >
                  <Play className="w-4 h-4 fill-slate-950" />
                  <span>Start Roleplay Session</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
