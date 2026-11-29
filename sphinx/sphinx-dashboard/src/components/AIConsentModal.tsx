"use client";
import React, { useState, useEffect } from 'react';
import { Cpu, ShieldCheck, ExternalLink, X, Check, Lock } from 'lucide-react';

interface AIConsentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConsentGranted: () => void;
  providerName?: string;
}

export const AIConsentModal: React.FC<AIConsentModalProps> = ({
  isOpen,
  onClose,
  onConsentGranted,
  providerName = 'Google Gemini & Anthropic Claude'
}) => {
  const [consentStored, setConsentStored] = useState(false);
  const [allowTelemetryContext, setAllowTelemetryContext] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('sphinx_ai_consent_granted');
      if (stored === 'true') {
        setConsentStored(true);
      }
    }
  }, []);

  if (!isOpen) return null;

  const handleGrantConsent = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('sphinx_ai_consent_granted', 'true');
      localStorage.setItem('sphinx_ai_consent_telemetry', allowTelemetryContext ? 'true' : 'false');
      localStorage.setItem('sphinx_ai_consent_timestamp', new Date().toISOString());
    }
    setConsentStored(true);
    onConsentGranted();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-lg bg-[#070b16] border border-cyan-500/40 rounded-xl shadow-2xl overflow-hidden font-mono text-zinc-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-cyan-500/20 bg-cyan-950/20">
          <div className="flex items-center gap-3 text-cyan-400">
            <Cpu className="w-5 h-5 text-cyan-400" />
            <span className="font-bold tracking-wider text-sm">AI SYSTEM // DATA CONSENT (GUIDELINE 5.1.2)</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <p className="text-xs text-zinc-300 leading-relaxed">
            SPHINX Tactical OS integrates secure frontier inference engines ({providerName}) to assist with tactical geospatial synthesis, RF corridor calculation, and emergency routing analysis.
          </p>

          <div className="p-3 bg-zinc-900/80 border border-zinc-800 rounded-lg space-y-2 text-xs">
            <div className="flex items-center gap-2 text-cyan-400 font-semibold">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <span>Data Protection Safeguards</span>
            </div>
            <ul className="list-disc pl-5 space-y-1 text-zinc-400">
              <li>Zero Data Retention: Prompts are ephemeral and never used for LLM foundation model training.</li>
              <li>PII Sanitization: GPS exact latitude/longitude are truncated before transmission.</li>
              <li>Local-First Fallback: You can operate fully offline with local ONNX models at any time.</li>
            </ul>
          </div>

          <div className="space-y-2 pt-2">
            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={allowTelemetryContext}
                onChange={(e) => setAllowTelemetryContext(e.target.checked)}
                className="mt-0.5 rounded bg-zinc-900 border-zinc-700 text-cyan-500 focus:ring-0"
              />
              <span>
                Include anonymized bounding box coordinates in AI tactical queries to contextualize regional hazard maps.
              </span>
            </label>
          </div>

          <div className="text-[11px] text-zinc-500 flex items-center justify-between pt-1">
            <span>By proceeding, you grant explicit consent for AI query transmission.</span>
            <a
              href="/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-400 hover:underline flex items-center gap-1"
            >
              Privacy Policy <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded text-xs font-semibold text-zinc-300 transition"
            >
              DECLINE (OFFLINE ONLY)
            </button>
            <button
              type="button"
              onClick={handleGrantConsent}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-black font-bold rounded text-xs transition shadow-lg shadow-cyan-950/50 cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              GRANT CONSENT & ENABLE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
