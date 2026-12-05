'use client';

import React, { useState } from 'react';
import { Flame, ShieldAlert, Award, X, Send, RefreshCw, CheckCircle, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  CRISIS_SCENARIOS,
  evaluateNegotiationTurn,
  finalizeNegotiationVerdict,
  type NegotiationScenario,
  type NegotiationTurnAnalysis,
  type NegotiationFinalVerdict,
  type ResistanceLevel,
} from '@/lib/crisis-negotiation';

interface CrisisSimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSpeak?: (text: string) => void;
}

export default function CrisisSimulatorModal({
  isOpen,
  onClose,
  onSpeak,
}: CrisisSimulatorModalProps) {
  const [selectedScenario, setSelectedScenario] = useState<NegotiationScenario>(CRISIS_SCENARIOS[0]);
  const [resistance, setResistance] = useState<ResistanceLevel>('assertive');
  const [turnHistory, setTurnHistory] = useState<NegotiationTurnAnalysis[]>([]);
  const [userSpeech, setUserSpeech] = useState('');
  const [finalVerdict, setFinalVerdict] = useState<NegotiationFinalVerdict | null>(null);

  if (!isOpen) return null;

  const handleSendTurn = () => {
    if (!userSpeech.trim()) return;
    const turn = evaluateNegotiationTurn(selectedScenario, userSpeech, turnHistory.length + 1, resistance);
    const updated = [...turnHistory, turn];
    setTurnHistory(updated);
    setUserSpeech('');

    if (onSpeak) {
      onSpeak(turn.opponentCounterStatement);
    }

    if (updated.length >= 3) {
      const verdict = finalizeNegotiationVerdict(selectedScenario.id, updated);
      setFinalVerdict(verdict);
    }
  };

  const handleReset = () => {
    setTurnHistory([]);
    setFinalVerdict(null);
    setUserSpeech('');
  };

  const latestTurn = turnHistory.length > 0 ? turnHistory[turnHistory.length - 1] : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="relative flex flex-col w-full max-w-5xl max-h-[90vh] bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">High-Stakes Crisis & Negotiation Simulator</h2>
              <p className="text-xs text-zinc-400">Test composure and assertiveness against ruthless executives & hostile press</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-y-auto">
          {/* Scenario Selector & Telemetry Column */}
          <div className="lg:col-span-5 p-6 border-b lg:border-b-0 lg:border-r border-zinc-800 space-y-6 overflow-y-auto">
            {/* Scenario Picker */}
            <div>
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">Scenario</label>
              <div className="space-y-2">
                {CRISIS_SCENARIOS.map((sc) => (
                  <button
                    key={sc.id}
                    onClick={() => {
                      setSelectedScenario(sc);
                      handleReset();
                    }}
                    className={cn(
                      'w-full p-3 rounded-xl border text-left transition',
                      selectedScenario.id === sc.id
                        ? 'bg-amber-500/10 border-amber-500/40 text-white'
                        : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                    )}
                  >
                    <div className="font-bold text-xs text-white">{sc.title}</div>
                    <div className="text-[10px] text-zinc-400 mt-0.5">{sc.opponentPersona}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Resistance Level */}
            <div>
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">Opponent Resistance</label>
              <div className="grid grid-cols-3 gap-2">
                {(['diplomatic', 'assertive', 'ruthless'] as ResistanceLevel[]).map((r) => (
                  <button
                    key={r}
                    onClick={() => setResistance(r)}
                    className={cn(
                      'py-1.5 text-xs font-semibold rounded-lg capitalize border transition',
                      resistance === r
                        ? 'bg-amber-600 text-white border-amber-500'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    )}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Telemetry Gauges */}
            {latestTurn && (
              <div className="p-4 bg-zinc-900/80 border border-zinc-800 rounded-xl space-y-3">
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block">Live Telemetry Analysis</span>
                <div className="space-y-2 text-xs">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-zinc-300">Emotional Composure</span>
                      <span className="font-bold text-emerald-400">{latestTurn.emotionalComposure}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${latestTurn.emotionalComposure}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-zinc-300">Closing Assertiveness</span>
                      <span className="font-bold text-amber-400">{latestTurn.assertivenessIndex}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-500 rounded-full" style={{ width: `${latestTurn.assertivenessIndex}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-zinc-300">Legal Liability Exposure</span>
                      <span className="font-bold text-rose-400">{latestTurn.legalLiabilityRisk}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                      <div className="h-full bg-rose-500 rounded-full" style={{ width: `${latestTurn.legalLiabilityRisk}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Interactive Arena Column */}
          <div className="lg:col-span-7 p-6 flex flex-col justify-between h-[520px]">
            {/* Dialogue Viewport */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-xs">
              {/* Scenario Initial Opening */}
              <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 block mb-1">
                  {selectedScenario.opponentRole} Opening Statement:
                </span>
                <p className="leading-relaxed">{selectedScenario.initialPrompt}</p>
              </div>

              {/* Turn Rounds */}
              {turnHistory.map((turn, idx) => (
                <div key={idx} className="space-y-2">
                  <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl text-zinc-200 ml-6">
                    <span className="text-[10px] text-zinc-500 uppercase block font-bold">Your Response (Round {idx + 1}):</span>
                    <p className="mt-0.5">{turnHistory[idx].actionableFeedback ? 'Statement submitted' : ''}</p>
                  </div>
                  <div className="p-3 bg-zinc-950 border border-amber-500/30 rounded-xl text-zinc-100 mr-6">
                    <div className="flex items-center justify-between text-[10px] mb-1">
                      <span className="font-bold text-amber-300 uppercase">{selectedScenario.opponentRole}:</span>
                      <span className="px-1.5 py-0.5 bg-zinc-800 rounded uppercase font-bold text-zinc-400">
                        {turn.opponentSentiment}
                      </span>
                    </div>
                    <p className="leading-relaxed">{turn.opponentCounterStatement}</p>
                    <div className="mt-2 pt-2 border-t border-zinc-800 text-[11px] text-amber-300/80">
                      💡 Coach: {turn.actionableFeedback}
                    </div>
                  </div>
                </div>
              ))}

              {/* Final Verdict Card */}
              {finalVerdict && (
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-300 uppercase flex items-center gap-1.5">
                      <Award className="w-4 h-4" /> Final Agreement Verdict
                    </span>
                    <span className="px-2 py-0.5 bg-emerald-950 text-emerald-400 rounded-full font-mono font-bold">
                      Score: {finalVerdict.overallScore}/100
                    </span>
                  </div>
                  <div className="text-sm font-bold text-white capitalize">{finalVerdict.outcome.replace('_', ' ')}</div>
                  <div className="text-zinc-300">
                    <strong>Key Strengths:</strong> {finalVerdict.keyStrengths.join(' ')}
                  </div>
                </div>
              )}
            </div>

            {/* Speech Input Box */}
            <div className="pt-3 border-t border-zinc-800 flex items-center gap-2">
              <input
                type="text"
                value={userSpeech}
                onChange={(e) => setUserSpeech(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendTurn()}
                placeholder="State your counter-offer or crisis defense..."
                className="flex-1 px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-amber-500"
              />
              <button
                onClick={handleSendTurn}
                className="px-3.5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" /> Respond
              </button>
              <button onClick={handleReset} className="p-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 rounded-xl transition">
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
