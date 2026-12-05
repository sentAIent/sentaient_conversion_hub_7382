'use client';

import React, { useState } from 'react';
import { Monitor, Mic, Sparkles, X, CheckCircle, Terminal, FileSpreadsheet, Code2, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  analyzeScreenContext,
  executeHandsFreeVoiceCommand,
  type ScreenInspectionTarget,
  type ScreenInsight,
  type DesktopVoiceAction,
} from '@/lib/desktop-vision';

interface DesktopVisionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSpeak?: (text: string) => void;
}

export default function DesktopVisionModal({
  isOpen,
  onClose,
  onSpeak,
}: DesktopVisionModalProps) {
  const [activeApp, setActiveApp] = useState<'vscode' | 'spreadsheet' | 'design_figma'>('vscode');
  const [voiceInput, setVoiceInput] = useState('');
  const [recentAction, setRecentAction] = useState<DesktopVoiceAction | null>(null);

  if (!isOpen) return null;

  const currentTarget: ScreenInspectionTarget = {
    activeApplication: activeApp,
    windowTitle: activeApp === 'vscode' ? 'MayaStudio.tsx — VS Code' : activeApp === 'spreadsheet' ? 'Q4_Financial_Model.xlsx — Excel' : 'Design_System_v2 — Figma',
    detectedCodeSnippet: activeApp === 'vscode' ? 'useEffect(() => {\n  fetchUserData();\n})' : undefined,
  };

  const insights: ScreenInsight[] = analyzeScreenContext(currentTarget);

  const handleVoiceCommand = (cmd: string) => {
    const action = executeHandsFreeVoiceCommand(cmd, currentTarget);
    setRecentAction(action);
    setVoiceInput('');
    if (onSpeak) {
      onSpeak(action.payloadSummary);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="relative flex flex-col w-full max-w-4xl max-h-[90vh] bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400">
              <Monitor className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Hands-Free Desktop Vision & Workflow OS</h2>
              <p className="text-xs text-zinc-400">Visual code bug detection, spreadsheet formula fixes, & voice command execution</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Active Application Switcher */}
          <div>
            <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">
              Active Screen Workspace
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'vscode', name: 'VS Code IDE', icon: Code2, desc: 'Real-time syntax & bug hunter' },
                { id: 'spreadsheet', name: 'Excel / Sheets', icon: FileSpreadsheet, desc: 'Formula optimization (XLOOKUP)' },
                { id: 'design_figma', name: 'Figma Canvas', icon: Monitor, desc: 'WCAG contrast & spacing' },
              ].map((app) => {
                const Icon = app.icon;
                return (
                  <button
                    key={app.id}
                    onClick={() => {
                      setActiveApp(app.id as any);
                      setRecentAction(null);
                    }}
                    className={cn(
                      'p-3.5 rounded-xl border text-left transition flex items-start gap-3',
                      activeApp === app.id
                        ? 'bg-sky-500/10 border-sky-500/40 text-white'
                        : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                    )}
                  >
                    <Icon className="w-4 h-4 text-sky-400 mt-0.5" />
                    <div>
                      <div className="text-xs font-bold text-white">{app.name}</div>
                      <div className="text-[10px] text-zinc-400 mt-0.5">{app.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Screen Inspection Telemetry */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                Vision Inspection Highlights
              </span>
              <span className="text-[10px] font-mono text-sky-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping" /> Scanning Active
              </span>
            </div>

            <div className="space-y-2">
              {insights.map((ins, i) => (
                <div
                  key={i}
                  className={cn(
                    'p-4 rounded-xl border text-xs space-y-1',
                    ins.priority === 'high'
                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-200'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      {ins.priority === 'high' && <AlertCircle className="w-3.5 h-3.5 text-rose-400" />}
                      {ins.title}
                    </span>
                    <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-400">
                      {ins.priority}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">{ins.explanation}</p>
                  <div className="text-[11px] font-mono text-sky-300 pt-1">
                    💡 Suggested: {ins.suggestedFix}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Log Result */}
          {recentAction && (
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl space-y-1 text-xs text-emerald-200">
              <span className="font-bold flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-emerald-400" /> Hands-Free Voice Action Executed
              </span>
              <p className="text-[11px]">{recentAction.payloadSummary}</p>
            </div>
          )}

          {/* Hands-Free Voice Command Bar */}
          <div className="p-4 bg-zinc-900/80 border border-zinc-800 rounded-xl space-y-3">
            <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <Mic className="w-3.5 h-3.5 text-sky-400" /> Hands-Free Voice Trigger Simulator
            </span>
            <div className="flex flex-wrap gap-2 text-xs">
              {[
                'Maya, debug this error on screen',
                'Maya, fix this formula in Excel',
                'Maya, create a commit message',
              ].map((cmd, idx) => (
                <button
                  key={idx}
                  onClick={() => handleVoiceCommand(cmd)}
                  className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg transition"
                >
                  &quot;{cmd}&quot;
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
