// src/components/LocalTacticalSlmModal.tsx
// SPHINX Tactical OS // Embedded Local Tactical AI / SLM (Zero-Cloud Offline Overwatch)
// 100% ZERO-SLIDER RULE ENFORCED: Discrete persona chips, defcon selectors, and preset chips.

"use client";
import React, { useState, useEffect } from 'react';
import {
  Cpu, Shield, Terminal, Copy, Check, Radio,
  Send, AlertTriangle, X, Sparkles, BookOpen, Layers
} from 'lucide-react';
import {
  LocalTacticalSlmEngine,
  TacticalOpord,
  TacticalPersona,
  SlmThreatDefcon,
  TACTICAL_PROMPTS,
  TacticalPromptPreset
} from '../lib/intelligence/localTacticalSlmEngine';

interface LocalTacticalSlmModalProps {
  isOpen: boolean;
  onClose: () => void;
  theaterName?: string;
}

const PERSONA_CONFIG: Record<TacticalPersona, { label: string; badge: string; color: string }> = {
  commander: { label: 'TASK FORCE COMMANDER', badge: 'OPORD S-3', color: 'text-amber-400 border-amber-500/50 bg-amber-950/40' },
  surgeon: { label: 'TCCC FLIGHT SURGEON', badge: 'MEDICAL', color: 'text-emerald-400 border-emerald-500/50 bg-emerald-950/40' },
  intel: { label: 'SIGINT / EW ANALYST', badge: 'INTEL S-2', color: 'text-cyan-400 border-cyan-500/50 bg-cyan-950/40' },
  comms: { label: 'COMMUNICATIONS NCO', badge: 'PACE S-6', color: 'text-purple-400 border-purple-500/50 bg-purple-950/40' }
};

const DEFCON_CONFIG: Record<SlmThreatDefcon, { label: string; bg: string; text: string; border: string }> = {
  defcon4: { label: 'DEFCON 4 (PEACETIME)', bg: 'bg-emerald-950/60', text: 'text-emerald-300', border: 'border-emerald-600/50' },
  defcon3: { label: 'DEFCON 3 (STANDBY)', bg: 'bg-blue-950/60', text: 'text-blue-300', border: 'border-blue-600/50' },
  defcon2: { label: 'DEFCON 2 (ARMED / SENTRY)', bg: 'bg-amber-950/60', text: 'text-amber-300', border: 'border-amber-600/50' },
  defcon1: { label: 'DEFCON 1 (MAX COMBAT)', bg: 'bg-red-950/60', text: 'text-red-300', border: 'border-red-600/50' }
};

export function LocalTacticalSlmModal({
  isOpen,
  onClose,
  theaterName = 'PACIFIC NORTHWEST DEFENSE SECTOR'
}: LocalTacticalSlmModalProps) {
  const [persona, setPersona] = useState<TacticalPersona>('commander');
  const [defcon, setDefcon] = useState<SlmThreatDefcon>('defcon2');
  const [inputPrompt, setInputText] = useState(TACTICAL_PROMPTS[0].prompt);
  const [activeOpord, setActiveOpord] = useState<TacticalOpord | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [hasWebGpu, setHasWebGpu] = useState(false);
  const [copied, setCopied] = useState(false);
  const [meshBroadcasted, setMeshBroadcasted] = useState(false);

  useEffect(() => {
    LocalTacticalSlmEngine.checkWebGpuSupport().then(supported => {
      setHasWebGpu(supported);
    });
    // Auto-synthesize baseline opord on open if empty
    if (!activeOpord) {
      const initial = LocalTacticalSlmEngine.generateTacticalAssessment(
        TACTICAL_PROMPTS[0].prompt,
        'commander',
        'defcon2',
        theaterName
      );
      setActiveOpord(initial);
    }
  }, [theaterName]);

  if (!isOpen) return null;

  const handleGenerate = () => {
    setIsGenerating(true);
    setTimeout(() => {
      const generated = LocalTacticalSlmEngine.generateTacticalAssessment(
        inputPrompt,
        persona,
        defcon,
        theaterName
      );
      setActiveOpord(generated);
      setIsGenerating(false);
    }, 450);
  };

  const handleApplyPreset = (preset: TacticalPromptPreset) => {
    setInputText(preset.prompt);
    setPersona(preset.recommendedPersona);
    setDefcon(preset.suggestedDefcon);
  };

  const handleCopy = () => {
    if (!activeOpord) return;
    const text = `${activeOpord.operationName} (${activeOpord.defcon.toUpperCase()})\n` +
      `Timestamp: ${activeOpord.timestamp}\n\n` +
      `${activeOpord.paragraphs.situation}\n\n` +
      `${activeOpord.paragraphs.mission}\n\n` +
      `${activeOpord.paragraphs.execution}\n\n` +
      `${activeOpord.paragraphs.sustainment}\n\n` +
      `${activeOpord.paragraphs.commandSignal}`;
    
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleBroadcastMesh = () => {
    setMeshBroadcasted(true);
    setTimeout(() => setMeshBroadcasted(false), 2500);
  };

  return (
    <div
      data-testid="local-tactical-slm-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md font-sans"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[92vh] bg-neutral-950 border border-amber-500/40 rounded-xl shadow-[0_0_50px_rgba(245,158,11,0.2)] flex flex-col overflow-hidden text-gray-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="px-5 py-3.5 border-b border-amber-500/30 bg-neutral-900/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.25)]">
              <Cpu size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-wider text-white font-mono uppercase">
                  Local Tactical AI // Overwatch SLM
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-amber-950 text-amber-300 border border-amber-500/60">
                  {hasWebGpu ? 'WEBGPU ACCELERATED' : 'CLIENT-SIDE RUNTIME'}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-500/60">
                  100% AIR-GAPPED
                </span>
              </div>
              <p className="text-xs text-gray-400 font-mono">
                Zero-Cloud Tactical Reasoning • MIL-STD 5-Paragraph OPORD Generator • Triage Overwatch
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="btn-close-slm-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tactical Control Bar: Persona, Defcon, Presets (100% Zero-Slider Rule) */}
        <div className="p-4 bg-neutral-900/60 border-b border-white/5 space-y-3 shrink-0">
          {/* Persona Chips */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-mono text-gray-400 uppercase font-bold">TACTICAL PERSONA:</span>
            {(['commander', 'surgeon', 'intel', 'comms'] as TacticalPersona[]).map(p => {
              const cfg = PERSONA_CONFIG[p];
              const isSelected = persona === p;
              return (
                <button
                  key={p}
                  type="button"
                  data-testid={`persona-chip-${p}`}
                  onClick={() => setPersona(p)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono font-bold border transition-all ${
                    isSelected
                      ? `${cfg.color} border-current shadow-[0_0_12px_rgba(245,158,11,0.3)]`
                      : 'bg-black/40 text-gray-400 border-white/10 hover:text-white'
                  }`}
                >
                  {cfg.label}
                </button>
              );
            })}
          </div>

          {/* Defcon Threat Tier Chips */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-mono text-gray-400 uppercase font-bold">THREAT LEVEL:</span>
            {(['defcon4', 'defcon3', 'defcon2', 'defcon1'] as SlmThreatDefcon[]).map(d => {
              const cfg = DEFCON_CONFIG[d];
              const isSelected = defcon === d;
              return (
                <button
                  key={d}
                  type="button"
                  data-testid={`defcon-chip-${d}`}
                  onClick={() => setDefcon(d)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-all ${
                    isSelected
                      ? `${cfg.bg} ${cfg.text} ${cfg.border} shadow-[0_0_10px_rgba(239,68,68,0.3)]`
                      : 'bg-black/40 text-gray-400 border-white/10 hover:text-white'
                  }`}
                >
                  {cfg.label}
                </button>
              );
            })}
          </div>

          {/* Preset Chips */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-mono text-gray-400 uppercase font-bold">TACTICAL TEMPLATES:</span>
            {TACTICAL_PROMPTS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className="px-2.5 py-0.5 rounded text-[11px] font-mono bg-black/60 hover:bg-neutral-800 text-gray-300 border border-white/10 hover:border-amber-500/50 transition-colors"
              >
                + {preset.title}
              </button>
            ))}
          </div>
        </div>

        {/* Content Body: Prompt Editor & OPORD Output */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 font-mono">
          {/* Prompt Entry & Synthesis Action */}
          <div className="bg-neutral-900/40 border border-white/10 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-amber-300 flex items-center gap-2">
                <Terminal size={14} />
                <span>MISSION PARAMETERS // SITUATIONAL INGESTION:</span>
              </label>
              <span className="text-[10px] text-gray-500">OPERATING 100% AIR-GAPPED IN BROWSER VRAM</span>
            </div>
            <textarea
              data-testid="textarea-slm-prompt"
              value={inputPrompt}
              onChange={(e) => setInputText(e.target.value)}
              rows={2}
              className="w-full bg-black/80 border border-white/10 rounded-lg p-2.5 text-xs text-gray-200 focus:outline-none focus:border-amber-500/60 font-mono resize-none"
              placeholder="Describe tactical threat, unit assets, hazard obstacles, and strategic objectives..."
            />
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-gray-400">
                Theater: <strong className="text-white">{theaterName}</strong>
              </span>
              <button
                type="button"
                data-testid="btn-slm-generate"
                onClick={handleGenerate}
                disabled={isGenerating}
                className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black font-bold text-xs flex items-center gap-2 shadow-[0_0_15px_rgba(245,158,11,0.4)] transition-all"
              >
                <Sparkles size={14} />
                <span>{isGenerating ? 'SYNTHESIZING OPORD...' : 'SYNTHESIZE TACTICAL OPORD'}</span>
              </button>
            </div>
          </div>

          {/* Active 5-Paragraph OPORD Output */}
          {activeOpord && (
            <div className="bg-black/90 border border-amber-500/30 rounded-xl p-4 space-y-3.5 shadow-[inset_0_0_30px_rgba(0,0,0,0.8)]">
              {/* Header Info Banner */}
              <div className="flex items-center justify-between border-b border-amber-500/20 pb-3 flex-wrap gap-2">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-black text-amber-300 tracking-wider">
                    {activeOpord.operationName}
                  </span>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold border ${DEFCON_CONFIG[activeOpord.defcon].border} ${DEFCON_CONFIG[activeOpord.defcon].text} ${DEFCON_CONFIG[activeOpord.defcon].bg}`}>
                    {activeOpord.defcon.toUpperCase()}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-neutral-800 text-gray-400 border border-gray-700">
                    AUTHOR: {PERSONA_CONFIG[activeOpord.authorPersona].label}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="btn-slm-copy"
                    onClick={handleCopy}
                    className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-gray-300 text-xs font-bold flex items-center gap-1.5 border border-white/10 transition-colors"
                  >
                    {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                    <span>{copied ? 'COPIED' : 'COPY OPORD'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="btn-slm-broadcast"
                    onClick={handleBroadcastMesh}
                    className="px-2.5 py-1 rounded bg-cyan-950 hover:bg-cyan-900 text-cyan-300 text-xs font-bold flex items-center gap-1.5 border border-cyan-600/50 transition-colors"
                  >
                    <Radio size={12} />
                    <span>{meshBroadcasted ? 'TRANSMITTED TO LORA' : 'BROADCAST TO MESH'}</span>
                  </button>
                </div>
              </div>

              {/* 5 Formal Paragraphs */}
              <div className="space-y-3 text-xs leading-relaxed text-gray-300">
                <div className="p-2.5 rounded bg-neutral-900/50 border border-white/5 space-y-1">
                  <h5 className="font-bold text-amber-400 uppercase tracking-wider text-[11px]">PARAGRAPH 1: SITUATION</h5>
                  <p className="text-gray-300 whitespace-pre-line">{activeOpord.paragraphs.situation}</p>
                </div>

                <div className="p-2.5 rounded bg-neutral-900/50 border border-white/5 space-y-1">
                  <h5 className="font-bold text-amber-400 uppercase tracking-wider text-[11px]">PARAGRAPH 2: MISSION</h5>
                  <p className="text-gray-300 whitespace-pre-line">{activeOpord.paragraphs.mission}</p>
                </div>

                <div className="p-2.5 rounded bg-neutral-900/50 border border-white/5 space-y-1">
                  <h5 className="font-bold text-amber-400 uppercase tracking-wider text-[11px]">PARAGRAPH 3: EXECUTION</h5>
                  <p className="text-gray-300 whitespace-pre-line">{activeOpord.paragraphs.execution}</p>
                </div>

                <div className="p-2.5 rounded bg-neutral-900/50 border border-white/5 space-y-1">
                  <h5 className="font-bold text-amber-400 uppercase tracking-wider text-[11px]">PARAGRAPH 4: SUSTAINMENT</h5>
                  <p className="text-gray-300 whitespace-pre-line">{activeOpord.paragraphs.sustainment}</p>
                </div>

                <div className="p-2.5 rounded bg-neutral-900/50 border border-white/5 space-y-1">
                  <h5 className="font-bold text-amber-400 uppercase tracking-wider text-[11px]">PARAGRAPH 5: COMMAND AND SIGNAL</h5>
                  <p className="text-gray-300 whitespace-pre-line">{activeOpord.paragraphs.commandSignal}</p>
                </div>
              </div>

              {/* Critical Directives Pill List */}
              <div className="p-3 rounded-lg bg-amber-950/20 border border-amber-500/20 space-y-1.5">
                <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">
                  COMMANDER'S CRITICAL INFORMATION REQUIREMENTS (CCIR):
                </span>
                <ul className="list-disc list-inside space-y-1 text-[11px] text-gray-300">
                  {activeOpord.keyTakeaways.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
