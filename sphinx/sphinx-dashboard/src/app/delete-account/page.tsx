"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { ShieldAlert, Trash2, CheckCircle2, ArrowLeft, AlertTriangle } from 'lucide-react';
import { getAccountDeletionUrl } from '../../lib/apiConfig';

export default function DeleteAccountPage() {
  const [email, setEmail] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [requestId, setRequestId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmed) return;
    setSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch(getAccountDeletionUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          source: 'sphinx_dashboard',
          clearLocalPins: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || `Account deletion request failed (HTTP ${res.status}).`);
      }

      if (typeof window !== 'undefined') {
        try {
          window.localStorage.removeItem('sphinx_user_settings_v1');
        } catch {}
      }
      setRequestId(data.requestId || 'submitted');
    } catch (err: any) {
      setErrorMessage(
        err?.message || 'Unable to submit deletion request right now. Email support@sentaient.com.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050811] text-zinc-200 font-mono flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[#080d19] border border-red-500/40 rounded-xl p-6 shadow-2xl">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white mb-6">
          <ArrowLeft className="w-4 h-4" /> Return to SPHINX Terminal
        </Link>

        <div className="flex items-center gap-3 text-red-400 mb-4">
          <ShieldAlert className="w-7 h-7 shrink-0" />
          <div>
            <h1 className="text-base font-bold tracking-wide">ACCOUNT DELETION // DATA PURGE</h1>
            <p className="text-[11px] text-zinc-500">Google Play Data Safety & Apple Guideline 5.1.1(v) Compliant</p>
          </div>
        </div>

        {requestId ? (
          <div className="py-8 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <h2 className="text-sm font-bold text-white">DELETION REQUEST CONFIRMED</h2>
            <p className="text-xs text-zinc-400">
              Request Reference: <span className="text-emerald-300 font-bold">{requestId}</span>
            </p>
            <p className="text-xs text-zinc-400">
              Local device settings for <span className="text-white font-bold">{email}</span> have been cleared, and cloud records are queued for permanent purge within 24–72 hours.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <p className="text-zinc-400 leading-relaxed">
              Submitting this form initiates permanent deletion of your SPHINX Tactical OS cloud profile,
              custom markers, SAR search tracks, and subscription records.
            </p>

            <div className="p-3 bg-red-950/20 border border-red-500/20 rounded text-red-300 space-y-1">
              <span className="font-bold block text-red-200">Data retention disclaimer:</span>
              <p className="text-[11px] text-red-300/80">
                Local browser storage is cleared immediately upon submission. Cached offline map packs may also be purged in browser site settings.
              </p>
            </div>

            {errorMessage && (
              <div className="p-3 bg-red-950/50 border border-red-500/50 rounded text-red-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p>{errorMessage}</p>
                  <p className="text-[11px] text-red-300 mt-1">
                    Support fallback: <a href="mailto:support@sentaient.com" className="underline text-white">support@sentaient.com</a>
                  </p>
                </div>
              </div>
            )}

            <div>
              <label className="block text-zinc-400 font-semibold mb-1">ACCOUNT EMAIL ADDRESS</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="operator@sentaient.com"
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded text-zinc-200 focus:outline-none focus:border-red-500"
              />
            </div>

            <label className="flex items-start gap-2 text-zinc-400 cursor-pointer pt-1">
              <input
                type="checkbox"
                required
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 rounded bg-zinc-900 border-zinc-700 text-red-500 focus:ring-0"
              />
              <span>
                I understand that this action is irreversible and my cloud-stored tactical records cannot be recovered.
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting || !confirmed}
              className={`w-full py-2.5 px-4 rounded font-bold text-xs flex items-center justify-center gap-2 transition ${
                confirmed && !submitting
                  ? 'bg-red-600 hover:bg-red-500 text-white cursor-pointer shadow-lg shadow-red-950/60'
                  : 'bg-zinc-800 text-zinc-600 cursor-not-allowed border border-zinc-800'
              }`}
            >
              <Trash2 className="w-4 h-4" />
              {submitting ? 'SUBMITTING PURGE REQUEST...' : 'CONFIRM PERMANENT ACCOUNT DELETION'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
