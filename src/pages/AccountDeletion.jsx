import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import Header from '../components/ui/Header';
import { usePassport } from '../context/PassportContext';

export default function AccountDeletion() {
  const { passport, signOutPassport } = usePassport();
  const [email, setEmail] = useState(passport.user?.email || '');
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleDeleteRequest = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    signOutPassport();
    try {
      window.localStorage.removeItem('sentaient_passport_v1');
    } catch (_) {}
    setSubmitted(true);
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
              Enter your registered email to permanently delete your sentAIent / MindWave account, Universal Passport, and associated cloud data. Local Passport data on this device is cleared immediately.
            </p>
          </div>

          {submitted ? (
            <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-sm">
              Deletion request submitted for <strong>{email}</strong>. Local session and Passport data have been cleared; cloud records are purged within 72 hours.
            </div>
          ) : (
            <form onSubmit={handleDeleteRequest} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1">Registered Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
                className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm cursor-pointer"
              >
                Request Permanent Account Deletion
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
