'use client';

import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { terminateAccount } from './actions';

export default function DeleteAccountButton() {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="flex items-center justify-center space-x-2 py-2 px-4 border border-red-700 rounded-lg shadow-sm text-sm font-medium text-white bg-red-600/80 hover:bg-red-600 transition-colors"
      >
        <AlertTriangle className="w-4 h-4" />
        <span>Permanently Delete Account</span>
      </button>
    );
  }

  return (
    <div className="p-4 rounded-xl bg-red-950/60 border border-red-500/40 space-y-3">
      <p className="text-xs text-red-200 font-semibold">
        Are you absolutely sure you want to delete your account? This action cannot be undone.
      </p>
      <div className="flex flex-wrap gap-3">
        <form action={terminateAccount}>
          <button
            type="submit"
            className="flex items-center space-x-2 py-2 px-4 border border-red-600 rounded-lg text-xs font-bold text-white bg-red-600 hover:bg-red-500 transition-colors"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Confirm Permanent Deletion</span>
          </button>
        </form>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="py-2 px-4 border border-slate-700 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
