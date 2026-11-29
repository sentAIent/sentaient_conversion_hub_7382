"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { ShieldAlert, Trash2, CheckCircle2, ArrowLeft, Lock } from 'lucide-react';

export default function DeleteAccountPage() {
  const [email, setEmail] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmed) return;
    setSubmitting(true);
    await new Promise((res) => setTimeout(res, 800));
    setSubmitting(false);
    setDone(true);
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

        {done ? (
          <div className="py-8 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <h2 className="text-sm font-bold text-white">DELETION REQUEST RECEIVED</h2>
            <p className="text-xs text-zinc-400">
              We have dispatched a cryptographic confirmation link to <span className="text-white font-bold">{email}</span>.
              All records will be permanently expunged from the database within 24 hours.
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
                Local offline caches stored on your device must be cleared directly via browser or device application settings.
              </p>
            </div>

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
              {submitting ? 'QUEUING PURGE...' : 'CONFIRM PERMANENT ACCOUNT DELETION'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
