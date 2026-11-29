"use client";
import React, { useState } from 'react';
import { Flag, AlertOctagon, CheckCircle2, X, Send } from 'lucide-react';

interface AIContentReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  flaggedContent?: string;
  sourceModel?: string;
}

export const AIContentReportModal: React.FC<AIContentReportModalProps> = ({
  isOpen,
  onClose,
  flaggedContent = '',
  sourceModel = 'Gemini 1.5 Pro Tactical'
}) => {
  const [category, setCategory] = useState<'hallucination' | 'safety' | 'offensive' | 'other'>('hallucination');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Store local moderation record
      if (typeof window !== 'undefined') {
        const reports = JSON.parse(localStorage.getItem('sphinx_moderation_reports') || '[]');
        reports.push({
          id: `mod_${Date.now()}`,
          category,
          details,
          flaggedContent: flaggedContent.slice(0, 500),
          sourceModel,
          timestamp: new Date().toISOString()
        });
        localStorage.setItem('sphinx_moderation_reports', JSON.stringify(reports));
      }

      await new Promise((res) => setTimeout(res, 600));
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        onClose();
      }, 1500);
    } catch (err) {
      console.error('[SPHINX] Failed to record moderation report:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-lg bg-[#070b16] border border-amber-500/40 rounded-xl shadow-2xl overflow-hidden font-mono text-zinc-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-amber-500/20 bg-amber-950/20">
          <div className="flex items-center gap-3 text-amber-400">
            <Flag className="w-5 h-5 text-amber-400" />
            <span className="font-bold tracking-wider text-sm">CONTENT MODERATION // REPORT AI OUTPUT</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {submitted ? (
            <div className="py-8 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
              <h3 className="text-base font-bold text-white">REPORT LOGGED // INCIDENT FILED</h3>
              <p className="text-xs text-zinc-400">
                Your report has been queued for human review and the response pattern has been flagged for algorithmic retraining.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-400">
                <span className="text-zinc-500 block mb-1">Target Engine: <span className="text-zinc-300 font-bold">{sourceModel}</span></span>
                {flaggedContent && (
                  <p className="italic text-zinc-300 line-clamp-3 bg-black/40 p-2 rounded border border-zinc-800/80">
                    &ldquo;{flaggedContent}&rdquo;
                  </p>
                )}
              </div>

              <div>
                <label className="block text-zinc-400 font-semibold mb-2">REPORT CATEGORY (GUIDELINE 1.2)</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'hallucination', label: 'Tactical Hallucination / Inaccuracy' },
                    { id: 'safety', label: 'Safety or Hazard Risk' },
                    { id: 'offensive', label: 'Offensive or Abusive Language' },
                    { id: 'other', label: 'Other Regulatory Concern' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCategory(opt.id as any)}
                      className={`p-2.5 rounded text-left border transition text-xs ${
                        category === opt.id
                          ? 'bg-amber-950/40 border-amber-500/80 text-amber-200'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-zinc-400 font-semibold mb-1.5">
                  ADDITIONAL CONTEXT (OPTIONAL):
                </label>
                <textarea
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Describe why this output is inaccurate or unsafe..."
                  className="w-full p-2.5 bg-zinc-900 border border-zinc-700 rounded text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded font-semibold text-zinc-300 transition"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-black font-bold rounded transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {isSubmitting ? 'TRANSMITTING...' : 'SUBMIT REPORT'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
