"use client";

import React, { useState, useEffect } from 'react';
import { ShieldAlert, Sparkles, Check, X, Lock } from 'lucide-react';

interface AiDataConsentModalProps {
  isOpen: boolean;
  onConsentChange: (consented: boolean) => void;
  onClose?: () => void;
}

export const AI_DATA_CONSENT_KEY = 'liquid_ai_third_party_consent_v1';

export default function AiDataConsentModal({ isOpen, onConsentChange, onClose }: AiDataConsentModalProps) {
  const [agreed, setAgreed] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const existing = localStorage.getItem(AI_DATA_CONSENT_KEY);
      if (existing === 'granted') {
        setAgreed(true);
      }
    }
  }, []);

  if (!isOpen) return null;

  const handleAccept = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(AI_DATA_CONSENT_KEY, 'granted');
    }
    setAgreed(true);
    onConsentChange(true);
    if (onClose) onClose();
  };

  const handleDecline = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(AI_DATA_CONSENT_KEY, 'denied');
    }
    setAgreed(false);
    onConsentChange(false);
    if (onClose) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-gray-900 border border-gray-750 max-w-lg w-full rounded-2xl shadow-2xl p-6 text-white relative animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-3 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Third-Party AI Data Disclosure</h3>
            <span className="text-xs text-blue-400 font-medium">Apple Guideline 5.1.2(i) & GDPR Privacy Consent</span>
          </div>
        </div>

        <div className="space-y-3 text-sm text-gray-300 leading-relaxed mb-6">
          <p>
            Liquid leverages advanced foundation AI inference services (Google Gemini & OpenAI Enterprise) to deliver autonomous CFO strategic briefings, multi-lingual ledger queries, and receipt OCR data extraction.
          </p>
          <div className="bg-gray-850 p-3.5 rounded-xl border border-gray-750 space-y-2 text-xs">
            <div className="flex items-start space-x-2 text-gray-300">
              <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span><strong>Zero Foundation Training:</strong> Your private financial transactions, bank data, and queries are never retained or used to train public AI models.</span>
            </div>
            <div className="flex items-start space-x-2 text-gray-300">
              <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span><strong>End-to-End TLS Encryption:</strong> All inference requests are transmitted with TLS 1.3 enterprise encryption and zero-knowledge client redaction.</span>
            </div>
          </div>
          <p className="text-xs text-gray-400">
            You may revoke this consent anytime under <em>Compliance & Privacy Settings</em>. Declining will switch Liquid to local rule-based heuristics.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={handleAccept}
            className="flex-1 flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white font-medium py-2.5 px-4 rounded-xl transition-colors shadow-lg shadow-blue-600/20 text-sm"
          >
            <Check className="w-4 h-4" />
            <span>Accept & Enable AI Features</span>
          </button>
          <button
            onClick={handleDecline}
            className="flex items-center justify-center space-x-2 bg-gray-800 hover:bg-gray-750 text-gray-300 font-medium py-2.5 px-4 rounded-xl transition-colors border border-gray-700 text-sm"
          >
            <X className="w-4 h-4" />
            <span>Decline (Local Only)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
