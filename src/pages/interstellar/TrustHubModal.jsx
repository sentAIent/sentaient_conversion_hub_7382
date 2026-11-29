import React, { useState } from 'react';
import { getInterstellarI18n, reportContent } from './interstellarAIRouter';
import { supabase } from '../../lib/supabase';

/**
 * TrustHubModal
 * Interactive Trust & Safety Hub for AI disclosure, moderation reporting,
 * Sign in with Apple parity, and multi-locale accessibility.
 */
export const TrustHubModal = ({ isOpen, onClose, locale = 'en' }) => {
  const [reportReason, setReportReason] = useState('');
  const [reportStatus, setReportStatus] = useState('');
  const { dir, strings } = getInterstellarI18n(locale);

  if (!isOpen) return null;

  const handleReportSubmit = (e) => {
    e.preventDefault();
    const record = reportContent(`hub-${Date.now()}`, reportReason || 'Flagged AI transmission');
    setReportStatus(`Logged report ${record.id}`);
    setReportReason('');
  };

  const handleSignInWithApple = async () => {
    try {
      await supabase.auth.signInWithOAuth({ provider: 'apple' });
    } catch {
      // Handled by Supabase auth flow
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={strings.trustHub}
      dir={dir}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-2xl border border-cyan-500/30 bg-slate-950 p-6 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="text-lg font-bold text-cyan-300">{strings.trustHub}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Trust Hub"
            className="rounded-lg border border-slate-700 px-3 py-1 text-xs text-slate-300 hover:bg-slate-800"
          >
            Close
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm text-slate-300">
          <p>
            Interstellar uses multi-provider AI routing with prior explicit consent (Guideline 5.1.2(i))
            and zero-cost local WebGPU fallback.
          </p>

          <button
            type="button"
            onClick={handleSignInWithApple}
            aria-label="Sign in with Apple"
            className="w-full rounded-lg bg-white px-4 py-2 text-sm font-semibold text-black hover:bg-slate-200"
          >
            Sign in with Apple
          </button>

          <form onSubmit={handleReportSubmit} className="space-y-2 border-t border-slate-800 pt-3">
            <label htmlFor="trusthub-report-input" className="block text-xs font-semibold text-amber-300">
              {strings.reportBtn}
            </label>
            <input
              id="trusthub-report-input"
              type="text"
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Describe inappropriate or inaccurate AI output..."
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
            >
              Submit Report
            </button>
            {reportStatus && (
              <p aria-live="polite" className="text-xs text-emerald-400">
                {reportStatus}
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};

export default TrustHubModal;
