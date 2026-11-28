'use client';

import React, { useState, useEffect } from 'react';
import { ShieldCheck, Flag, CheckCircle2, X } from 'lucide-react';

interface AiConsentProps {
  onConsentChange?: (granted: boolean) => void;
}

export function AiConsentBanner({ onConsentChange }: AiConsentProps) {
  const [consentGranted, setConsentGranted] = useState<boolean>(false);
  const [showModal, setShowModal] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('fq_ai_third_party_consent') === 'true';
      setConsentGranted(saved);
      onConsentChange?.(saved);
    }
  }, [onConsentChange]);

  const handleGrant = () => {
    localStorage.setItem('fq_ai_third_party_consent', 'true');
    setConsentGranted(true);
    setShowModal(false);
    onConsentChange?.(true);
  };

  if (consentGranted && !showModal) {
    return (
      <div className="flex items-center justify-between text-[11px] text-emerald-400 bg-emerald-950/30 border border-emerald-500/20 rounded-xl px-3 py-1.5">
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5" /> Third-Party AI Consent Active (Gemini / OpenAI)
        </span>
        <button
          type="button"
          onClick={() => {
            localStorage.removeItem('fq_ai_third_party_consent');
            setConsentGranted(false);
            onConsentChange?.(false);
          }}
          className="underline text-slate-400 hover:text-white"
        >
          Revoke
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 bg-slate-900 border border-amber-500/40 rounded-xl space-y-3 text-xs">
      <div className="font-bold text-white flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-amber-400" />
        Third-Party AI Data Sharing Consent (App Store Guideline 5.1.2(i))
      </div>
      <p className="text-slate-300 leading-relaxed">
        Your chat queries and roster context are sent to third-party LLM providers (Google Gemini / OpenAI) to generate analytics. No passwords or payment details are ever shared.
      </p>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleGrant}
          className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg transition-all"
        >
          I Consent &amp; Enable AI
        </button>
      </div>
    </div>
  );
}

export function ReportAiContentButton({ contentSnippet }: { contentSnippet: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('Inaccurate stats or hallucination');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/ai/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contentSnippet, reason }),
    });
    if (res.ok) {
      setSubmitted(true);
      setTimeout(() => {
        setOpen(false);
        setSubmitted(false);
      }, 1500);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Report AI generated content"
        className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-red-400 transition-colors"
      >
        <Flag className="w-3 h-3" /> Report AI Output
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
          <form
            onSubmit={handleSubmit}
            className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Report AI-Generated Content</h3>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close modal">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <p className="text-slate-400">Flag unsafe, abusive, or hallucinated AI output for moderation review.</p>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
            >
              <option>Inaccurate stats or hallucination</option>
              <option>Harmful or inappropriate content</option>
              <option>Gambling guarantee / compliance violation</option>
            </select>
            {submitted ? (
              <div className="text-emerald-400 flex items-center gap-1.5 font-bold">
                <CheckCircle2 className="w-4 h-4" /> Report submitted for review.
              </div>
            ) : (
              <button
                type="submit"
                className="w-full py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded-lg"
              >
                Submit Report
              </button>
            )}
          </form>
        </div>
      )}
    </>
  );
}
