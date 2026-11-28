"use client";

import React, { useState } from 'react';
import { AlertTriangle, Flag, CheckCircle2, X } from 'lucide-react';
import toast from 'react-hot-toast';

interface AiContentReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  query: string;
  aiResponse: string;
}

export default function AiContentReportModal({ isOpen, onClose, query, aiResponse }: AiContentReportModalProps) {
  const [reason, setReason] = useState<string>('INACCURATE_TAX_ADVICE');
  const [details, setDetails] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/ai-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          aiResponse,
          reason,
          details,
          timestamp: new Date().toISOString()
        })
      });

      if (!res.ok) throw new Error('Submission failed');

      setSubmitted(true);
      toast.success('Report submitted to AI safety review');
      setTimeout(() => {
        setSubmitted(false);
        onClose();
      }, 1500);
    } catch (err: any) {
      toast.error('Failed to submit report. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-gray-900 border border-gray-750 max-w-md w-full rounded-2xl shadow-2xl p-6 text-white relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
        >
          <X size={18} />
        </button>

        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl">
            <Flag size={20} />
          </div>
          <div>
            <h3 className="font-bold text-white text-base">Report AI Output</h3>
            <span className="text-xs text-gray-400">Apple Guideline 1.2 & Google Play AI Safety</span>
          </div>
        </div>

        {submitted ? (
          <div className="py-8 text-center space-y-2">
            <CheckCircle2 size={40} className="text-emerald-400 mx-auto" />
            <p className="font-semibold text-white">Thank you for reporting</p>
            <p className="text-xs text-gray-400">Our safety and CPA auditing teams will review this generation.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-1.5">
                Primary Issue
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full bg-gray-850 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-rose-500"
              >
                <option value="INACCURATE_TAX_ADVICE">Inaccurate Statutory Tax / Accounting Rule</option>
                <option value="HALLUCINATED_DATA">Hallucinated Financial Figure or Transaction</option>
                <option value="HARMFUL_UNSAFE">Harmful, Offensive, or Inappropriate Content</option>
                <option value="VIOLATES_PRIVACY">Confidentiality / Privacy Leakage Concern</option>
                <option value="OTHER">Other Compliance Feedback</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-1.5">
                Additional Context (Optional)
              </label>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Explain what was inaccurate or expected..."
                rows={3}
                className="w-full bg-gray-850 border border-gray-700 rounded-lg p-2.5 text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="bg-gray-850 p-2.5 rounded-lg border border-gray-800 text-xs text-gray-400 max-h-24 overflow-y-auto">
              <span className="font-semibold text-gray-300 block mb-0.5">Reported snippet:</span>
              <p className="line-clamp-3 text-gray-400 italic font-mono">{aiResponse}</p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 bg-rose-600 hover:bg-rose-500 text-white font-medium py-2 rounded-lg text-xs transition-colors shadow-lg shadow-rose-600/20 disabled:opacity-50"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Report'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 bg-gray-800 hover:bg-gray-750 text-gray-300 font-medium py-2 rounded-lg text-xs transition-colors border border-gray-700"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
