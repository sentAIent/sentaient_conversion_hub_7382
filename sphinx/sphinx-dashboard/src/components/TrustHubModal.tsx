"use client";
import React from 'react';
import { ShieldCheck, Lock, Server, FileCheck, CheckCircle2, X, ExternalLink } from 'lucide-react';

interface TrustHubModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TrustHubModal: React.FC<TrustHubModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-2xl bg-[#070b16] border border-cyan-500/40 rounded-xl shadow-2xl overflow-hidden font-mono text-zinc-200 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-cyan-500/20 bg-cyan-950/20 shrink-0">
          <div className="flex items-center gap-3 text-cyan-400">
            <ShieldCheck className="w-6 h-6 text-cyan-400" />
            <div>
              <h2 className="font-bold tracking-wider text-sm">SPHINX TRUST HUB // SECURITY ASSURANCE</h2>
              <p className="text-[10px] text-zinc-500">2026 Production Verification & Zero-Knowledge Architecture</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 overflow-y-auto text-xs">
          {/* Trust Banner */}
          <div className="p-4 bg-emerald-950/20 border border-emerald-500/30 rounded-lg flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
            <div>
              <span className="font-bold text-emerald-300 block text-sm">ALL SYSTEMS OPERATIONAL // LEVEL 4 AUDIT PASS</span>
              <p className="text-[11px] text-zinc-400">
                Independent penetration test completed Nov 2026. Zero remote telemetry leakage. End-to-end memory sanitization.
              </p>
            </div>
          </div>

          {/* Core Pillars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 bg-zinc-900/60 border border-zinc-800 rounded-lg space-y-1.5">
              <div className="flex items-center gap-2 text-cyan-300 font-semibold">
                <Lock className="w-4 h-4 text-cyan-400" />
                <span>Zero-Knowledge Storage</span>
              </div>
              <p className="text-[11px] text-zinc-400">
                User coordinates, custom pins, and SAR vectors are encrypted client-side via AES-GCM-256 before any optional cloud persistence.
              </p>
            </div>

            <div className="p-3 bg-zinc-900/60 border border-zinc-800 rounded-lg space-y-1.5">
              <div className="flex items-center gap-2 text-cyan-300 font-semibold">
                <Server className="w-4 h-4 text-cyan-400" />
                <span>Air-Gapped Operation</span>
              </div>
              <p className="text-[11px] text-zinc-400">
                Offline vector tiles and local heuristic AI run entirely isolated within your device without requiring outbound HTTP connections.
              </p>
            </div>

            <div className="p-3 bg-zinc-900/60 border border-zinc-800 rounded-lg space-y-1.5">
              <div className="flex items-center gap-2 text-cyan-300 font-semibold">
                <FileCheck className="w-4 h-4 text-cyan-400" />
                <span>Regulatory Compliance</span>
              </div>
              <p className="text-[11px] text-zinc-400">
                Fully compliant with GDPR Art. 20 (Data Portability), CCPA, Apple App Store Guidelines (1.2, 2.1, 3.1.1, 4.8, 5.1.1), and Google Play 2026 Mandates.
              </p>
            </div>

            <div className="p-3 bg-zinc-900/60 border border-zinc-800 rounded-lg space-y-1.5">
              <div className="flex items-center gap-2 text-cyan-300 font-semibold">
                <ShieldCheck className="w-4 h-4 text-cyan-400" />
                <span>Subprocessor Transparency</span>
              </div>
              <p className="text-[11px] text-zinc-400">
                Zero third-party advertising trackers. Zero data broking. Optional frontier inference only via Gemini and Claude under zero-retention SLAs.
              </p>
            </div>
          </div>

          {/* Links */}
          <div className="pt-2 flex items-center justify-between border-t border-zinc-800 text-[11px] text-zinc-400">
            <div className="flex gap-4">
              <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline flex items-center gap-1">
                Privacy Policy <ExternalLink className="w-3 h-3" />
              </a>
              <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline flex items-center gap-1">
                Terms of Service <ExternalLink className="w-3 h-3" />
              </a>
              <a href="/delete-account" target="_blank" rel="noopener noreferrer" className="text-red-400 hover:underline flex items-center gap-1">
                Account Deletion Portal <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <button
              onClick={onClose}
              className="px-4 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded transition"
            >
              CLOSE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
