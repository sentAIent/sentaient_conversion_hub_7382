"use client";
import React, { useState } from 'react';
import { X, Play, Shield, Terminal, CheckCircle2, AlertTriangle, Send, Loader2 } from 'lucide-react';
import { SoarContainmentEngine, SoarPlaybook, WebhookDispatchRecord } from '../lib/intel/soarContainmentEngine';

interface SoarPlaybooksModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SoarPlaybooksModal: React.FC<SoarPlaybooksModalProps> = ({ isOpen, onClose }) => {
  const [playbooks, setPlaybooks] = useState<SoarPlaybook[]>(SoarContainmentEngine.getPlaybooks());
  const [history, setHistory] = useState<WebhookDispatchRecord[]>(SoarContainmentEngine.getDispatchHistory());
  const [executingId, setExecutingId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleExecute = async (playbookId: string) => {
    setExecutingId(playbookId);
    await SoarContainmentEngine.executePlaybook(playbookId);
    setPlaybooks(SoarContainmentEngine.getPlaybooks());
    setHistory(SoarContainmentEngine.getDispatchHistory());
    setExecutingId(null);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 backdrop-blur-md p-2 sm:p-4 font-mono text-gray-200">
      <div className="relative w-full max-w-5xl bg-gray-950/95 border border-purple-500/40 rounded-xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-purple-950/40 border-b border-purple-500/30">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-5 h-5 text-purple-400" />
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white tracking-wider flex items-center gap-2">
                AUTOMATED SOAR CONTAINMENT & SIGNED WEBHOOK DISPATCH
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-900/60 text-purple-300 border border-purple-500/40">PALO ALTO XSOAR BENCHMARK</span>
              </h2>
              <p className="text-[11px] text-gray-400">Autonomous breach containment, edge firewall null-routes & HMAC-SHA256 SIEM webhook relay</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 p-4 overflow-y-auto">
          {/* Playbooks Execution Matrix */}
          <div className="space-y-3">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Executable SOAR Playbooks ({playbooks.length})</span>
            <div className="space-y-2.5">
              {playbooks.map(pb => (
                <div key={pb.id} className="p-3 rounded-lg border border-gray-800 bg-gray-900/70 hover:border-gray-700 transition-all flex flex-col justify-between gap-2">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-white flex items-center gap-2">
                        <span className="text-purple-400">{pb.id}</span> // {pb.name}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/60 border border-gray-700 text-gray-300">
                        {pb.type}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-400 mt-1">{pb.description}</p>
                    <p className="text-[10px] text-cyan-400 mt-1">Target: {pb.targetSystem}</p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-gray-800/80">
                    <span className="text-[10px] text-gray-500">
                      {pb.lastExecuted ? `Last executed: ${pb.lastExecuted}` : 'Status: Ready to trigger'}
                    </span>
                    <button
                      onClick={() => handleExecute(pb.id)}
                      disabled={executingId === pb.id}
                      className="px-3 py-1 rounded text-xs font-bold bg-purple-950 text-purple-300 border border-purple-500 hover:bg-purple-900 transition-colors flex items-center gap-1.5 shadow-[0_0_8px_rgba(168,85,247,0.3)] disabled:opacity-50"
                    >
                      {executingId === pb.id ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Executing...
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-purple-300" /> Trigger Playbook
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Signed Webhook Dispatch Log */}
          <div className="bg-gray-900/80 border border-gray-800 rounded-xl p-3.5 flex flex-col">
            <span className="text-xs font-bold text-gray-300 uppercase tracking-wider border-b border-gray-800 pb-2 mb-3 flex items-center gap-2">
              <Send className="w-4 h-4 text-purple-400" />
              HMAC-SHA256 Signed SIEM & TAK Dispatches ({history.length})
            </span>

            <div className="space-y-2 overflow-y-auto max-h-[460px] pr-1">
              {history.map(record => (
                <div key={record.id} className="p-2.5 rounded bg-black/60 border border-gray-800 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-purple-300">{record.id}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700">
                      {record.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-white truncate">Endpoint: {record.destinationEndpoint}</p>
                  <p className="text-[10px] text-gray-400">Type: {record.payloadType} • {record.timestamp}</p>
                  <div>
                    <span className="text-[9px] text-gray-500 uppercase">HMAC Signature</span>
                    <p className="text-[9px] text-cyan-400 font-mono break-all">{record.signatureHmacSha256}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
