"use client";
import React, { useState } from 'react';
import { Cpu, Check, X, Shield, WifiOff, Zap } from 'lucide-react';
import { AVAILABLE_MODELS, AIModelConfig, multiModelRouter } from '../lib/ai/multiModelRouter';

interface ModelSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onModelSelected?: (model: AIModelConfig) => void;
}

export const ModelSelectorModal: React.FC<ModelSelectorModalProps> = ({
  isOpen,
  onClose,
  onModelSelected
}) => {
  const [selectedId, setSelectedId] = useState<string>(() => multiModelRouter.getActiveModel().id);

  if (!isOpen) return null;

  const handleSelect = (model: AIModelConfig) => {
    setSelectedId(model.id);
    multiModelRouter.setActiveModel(model.id);
    if (onModelSelected) onModelSelected(model);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-lg bg-[#070b16] border border-cyan-500/40 rounded-xl shadow-2xl overflow-hidden font-mono text-zinc-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-cyan-500/20 bg-cyan-950/20">
          <div className="flex items-center gap-3 text-cyan-400">
            <Cpu className="w-5 h-5 text-cyan-400" />
            <span className="font-bold tracking-wider text-sm">TACTICAL AI // MODEL ROUTER</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-3">
          <p className="text-xs text-zinc-400 mb-2">
            Select the inference engine for geospatial telemetry analysis, escape routing, and SAR pattern calculation:
          </p>

          <div className="space-y-2">
            {AVAILABLE_MODELS.map((model) => {
              const isSelected = selectedId === model.id;
              return (
                <div
                  key={model.id}
                  onClick={() => handleSelect(model)}
                  className={`p-3.5 rounded-lg border cursor-pointer transition flex items-start justify-between gap-3 ${
                    isSelected
                      ? 'bg-cyan-950/40 border-cyan-500 shadow-md shadow-cyan-950/40 text-white'
                      : 'bg-zinc-900/60 border-zinc-800 hover:border-zinc-700 text-zinc-300'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-cyan-300">{model.name}</span>
                      {model.offlineCapable ? (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300 flex items-center gap-1 font-bold">
                          <WifiOff className="w-2.5 h-2.5" /> AIR-GAPPED
                        </span>
                      ) : (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-950 border border-blue-500/40 text-blue-300 flex items-center gap-1 font-bold">
                          <Zap className="w-2.5 h-2.5" /> CLOUD ULTRA
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-snug">{model.tacticalSpecialty}</p>
                    <span className="text-[10px] text-zinc-500 block">
                      Context window: {model.contextWindow.toLocaleString()} tokens
                    </span>
                  </div>

                  <div className="pt-1">
                    <div
                      className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                        isSelected
                          ? 'border-cyan-400 bg-cyan-500 text-black'
                          : 'border-zinc-700 bg-zinc-800'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded text-xs font-semibold text-zinc-300 transition"
            >
              CLOSE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
