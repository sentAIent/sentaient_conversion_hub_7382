import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import Header from '../components/ui/Header';
import { usePassport } from '../context/PassportContext';
import { useAuth } from '../contexts/AuthContext';
import { getAuthHeaders } from '../utils/authToken';
import { notify } from '../utils/notify';

export default function AccountDeletion() {
  const { passport, signOutPassport } = usePassport();
  const { currentUser, logout } = useAuth();
  const [email, setEmail] = useState(currentUser?.email || passport.user?.email || '');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletionReceipt, setDeletionReceipt] = useState(null);

  const handleDeleteRequest = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setError('Please enter the valid registered email address.');
      return;
    }
    setError('');
    setSubmitting(true);

    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/.netlify/functions/delete-account', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          userId: currentUser?.uid || undefined,
          email: cleanEmail,
          notes: notes.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Deletion request failed (HTTP ${res.status}).`);
      }

      signOutPassport();
      if (currentUser && typeof logout === 'function') {
        await logout().catch(() => {});
      }
      try {
        Object.keys(window.localStorage || {}).forEach((k) => {
          if (k.startsWith('sentaient_') || k.startsWith('maya_') || k.startsWith('mindwave_')) {
            window.localStorage.removeItem(k);
          }
        });
      } catch (_) {}

      setDeletionReceipt(data);
      notify({
        title: data.mode === 'immediate_purge' ? 'Account Data Purged' : 'Deletion Ticket Logged',
        message: data.message || `Reference ${data.referenceId || ''} recorded for ${cleanEmail}.`,
        tone: 'info',
      });
    } catch (err) {
      setError(err?.message || 'Unable to reach deletion service. Please try again or email support@sentaient.com.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050811] text-white flex flex-col">
      <Helmet>
        <title>Account &amp; Data Deletion — sentAIent</title>
        <meta name="description" content="Permanently delete your sentAIent or MindWave account and associated cloud data." />
      </Helmet>
      <Header />
      <main className="flex-1 flex items-center justify-center px-4 pt-24 pb-16">
        <div className="w-full max-w-lg rounded-2xl bg-[#0b1326] border border-white/15 p-6 sm:p-8 shadow-2xl space-y-5">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-rose-400">
              GDPR / App Store / Play Store Compliance
            </span>
            <h1 className="text-2xl font-bold mt-1">Account &amp; Data Deletion</h1>
            <p className="text-sm text-slate-300 mt-2">
              Enter your registered email to permanently delete your sentAIent / MindWave account, Universal Passport, and associated cloud data. Signed-in accounts are purged immediately; email-only requests create a tracked compliance ticket.
            </p>
          </div>

          {deletionReceipt ? (
            <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-sm space-y-2">
              <div className="font-bold">
                {deletionReceipt.mode === 'immediate_purge'
                  ? `Cloud Data Purged (${deletionReceipt.referenceId})`
                  : `Deletion Ticket Recorded (${deletionReceipt.referenceId})`}
              </div>
              <p className="text-xs text-emerald-100/90 leading-relaxed">
                {deletionReceipt.message} All local browser storage for <strong>{email}</strong> has been cleared.
              </p>
              {Array.isArray(deletionReceipt.purgedTargets) && deletionReceipt.purgedTargets.length > 0 && (
                <div className="text-[11px] font-mono text-emerald-300">
                  Stores cleared: {deletionReceipt.purgedTargets.join(', ')}
                </div>
              )}
            </div>
          ) : (
            <form noValidate onSubmit={handleDeleteRequest} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1">Registered Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="you@company.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1">Scope / Notes (Optional)</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="All apps or specific workspace..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white font-bold text-sm cursor-pointer"
              >
                {submitting ? 'Processing Deletion Request...' : 'Request Permanent Account Deletion'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
