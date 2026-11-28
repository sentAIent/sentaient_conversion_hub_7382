'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Trash2, Download, ShieldAlert, CheckCircle2 } from 'lucide-react';
import GlobalNavbar from '@/components/GlobalNavbar';

export default function AccountDeletionPage() {
  const [confirmText, setConfirmText] = useState('');
  const [status, setStatus] = useState<'idle' | 'deleting' | 'deleted' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleExportData = async () => {
    window.open('/api/user/export', '_blank', 'noopener,noreferrer');
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmText !== 'DELETE') return;
    setStatus('deleting');
    try {
      const res = await fetch('/api/user/delete', { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatus('deleted');
        setMessage('Your account and all associated analytics, synced rosters, and API keys have been permanently deleted.');
      } else {
        setStatus('error');
        setMessage(data.error || 'Please sign in first to delete your account.');
      }
    } catch {
      setStatus('error');
      setMessage('Unable to process deletion request right now.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 md:pb-10 font-sans">
      <GlobalNavbar />
      <main className="max-w-2xl mx-auto p-6 lg:p-10 space-y-8">
        <div className="border-b border-slate-800 pb-6">
          <span className="px-2.5 py-1 text-xs font-mono font-bold rounded bg-red-500/10 text-red-400 border border-red-500/30">
            APPLE GUIDELINE 5.1.1(v) &amp; GOOGLE PLAY DATA DELETION
          </span>
          <h1 className="text-3xl font-extrabold text-white mt-3">
            Account Deletion &amp; GDPR Data Portability
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Export a full copy of your personal data or permanently delete your FantasyQuant account and all associated records.
          </p>
        </div>

        {/* GDPR Export */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Download className="w-4 h-4 text-cyan-400" /> Export Your Data (GDPR Portability)
          </h2>
          <p className="text-xs text-slate-400">
            Download a JSON archive of your account profile, saved settings, paper trading history, and API usage logs.
          </p>
          <button
            type="button"
            onClick={handleExportData}
            className="py-2 px-4 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl transition-all"
          >
            Download Personal Data Archive
          </button>
        </div>

        {/* Permanent Deletion */}
        <form onSubmit={handleDeleteAccount} className="bg-slate-900 border border-red-500/30 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-red-400 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4" /> Permanently Delete Account
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            This action is irreversible. It immediately deletes your authentication record, synced league tokens, API keys, and custom alert rules.
          </p>
          <div>
            <label htmlFor="delete-confirm" className="text-xs text-slate-400 block mb-1">
              Type <strong className="text-white font-mono">DELETE</strong> to confirm
            </label>
            <input
              id="delete-confirm"
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-white"
            />
          </div>

          {status === 'deleted' && (
            <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> {message}
            </div>
          )}
          {status === 'error' && (
            <div className="p-3 rounded-xl bg-red-950/50 border border-red-500/40 text-xs text-red-300">
              {message}{' '}
              <Link href="/login" className="underline text-white font-bold">
                Sign in
              </Link>
            </div>
          )}

          <button
            type="submit"
            disabled={confirmText !== 'DELETE' || status === 'deleting'}
            className="w-full py-2.5 bg-red-600 hover:bg-red-500 disabled:opacity-40 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            {status === 'deleting' ? 'Deleting Account...' : 'Permanently Delete My Account'}
          </button>
        </form>
      </main>
    </div>
  );
}
