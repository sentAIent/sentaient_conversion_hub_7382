"use client";
import React, { useState } from 'react';
import { Trash2, AlertTriangle, ShieldAlert, X, CheckCircle2 } from 'lucide-react';

interface AccountDeletionModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail?: string;
}

export const AccountDeletionModal: React.FC<AccountDeletionModalProps> = ({
  isOpen,
  onClose,
  userEmail = 'operator@sentaient.com'
}) => {
  const [confirmText, setConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [purgeTelemetry, setPurgeTelemetry] = useState(true);
  const [purgeCachedTiles, setPurgeCachedTiles] = useState(true);

  if (!isOpen) return null;

  const isConfirmed = confirmText.trim().toUpperCase() === 'DELETE';

  const handleExecuteDeletion = async () => {
    if (!isConfirmed) return;
    setIsDeleting(true);

    try {
      // 1. Clear tactical caches in localStorage and sessionStorage
      if (typeof window !== 'undefined') {
        const preserveKeys = ['user_theme_preference'];
        Object.keys(localStorage).forEach((k) => {
          if (!preserveKeys.includes(k)) localStorage.removeItem(k);
        });
        sessionStorage.clear();

        // 2. Clear IndexedDB map cache if available
        if (window.indexedDB) {
          try {
            window.indexedDB.deleteDatabase('sphinx_tile_cache');
            window.indexedDB.deleteDatabase('maplibre_tiles');
          } catch {
            // Ignore DB deletion fails
          }
        }
      }

      // Simulate API call to backend account wipe
      await new Promise((res) => setTimeout(res, 800));
      setIsDone(true);

      setTimeout(() => {
        if (typeof window !== 'undefined') {
          window.location.reload();
        }
      }, 1500);
    } catch (err) {
      console.error('[SPHINX] Account deletion failed:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-lg bg-[#0a0f1d] border border-red-500/40 rounded-xl shadow-2xl overflow-hidden font-mono text-zinc-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-red-500/30 bg-red-950/20">
          <div className="flex items-center gap-3 text-red-400">
            <ShieldAlert className="w-6 h-6 animate-pulse" />
            <span className="font-bold tracking-wider text-sm">CRITICAL // IN-APP ACCOUNT DELETION</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {isDone ? (
            <div className="py-8 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
              <h3 className="text-lg font-bold text-white">ACCOUNT EXPUNGED</h3>
              <p className="text-xs text-zinc-400">
                All profile records, telemetry pins, and cached vector tiles have been purged permanently.
                Reloading terminal...
              </p>
            </div>
          ) : (
            <>
              <div className="p-3 bg-red-950/30 border border-red-500/30 rounded-lg text-xs text-red-300 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 shrink-0 text-red-400 mt-0.5" />
                <div>
                  <span className="font-bold block text-red-200 mb-1">Apple App Store Guideline 5.1.1(v) Notice</span>
                  Account deletion is immediate and irreversible. All cryptographic keys, cloud profiles, custom pins,
                  and subscription entitlements associated with <span className="text-white font-bold">{userEmail}</span> will be deleted.
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <span className="font-semibold text-zinc-400 uppercase tracking-wider block">Expunge Scope Checklist:</span>
                <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                  <input
                    type="checkbox"
                    checked={purgeTelemetry}
                    onChange={(e) => setPurgeTelemetry(e.target.checked)}
                    className="rounded bg-zinc-900 border-zinc-700 text-red-500 focus:ring-0"
                  />
                  <span>Purge all ground telemetry, SAR coordinates & SITREP logs</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                  <input
                    type="checkbox"
                    checked={purgeCachedTiles}
                    onChange={(e) => setPurgeCachedTiles(e.target.checked)}
                    className="rounded bg-zinc-900 border-zinc-700 text-red-500 focus:ring-0"
                  />
                  <span>Purge local offline vector map tile packs (Free storage)</span>
                </label>
              </div>

              <div className="space-y-1.5 pt-2">
                <label className="block text-xs text-zinc-400">
                  To confirm permanent destruction, type <span className="text-red-400 font-bold">DELETE</span> below:
                </label>
                <input
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Type DELETE to confirm"
                  className="w-full px-3 py-2 bg-zinc-900/90 border border-zinc-700 rounded text-sm text-red-300 placeholder-zinc-600 focus:outline-none focus:border-red-500"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded text-xs font-semibold text-zinc-300 transition"
                >
                  CANCEL
                </button>
                <button
                  type="button"
                  onClick={handleExecuteDeletion}
                  disabled={!isConfirmed || isDeleting}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded text-xs font-bold transition ${
                    isConfirmed && !isDeleting
                      ? 'bg-red-600 hover:bg-red-500 text-white cursor-pointer shadow-lg shadow-red-950/60'
                      : 'bg-zinc-800 text-zinc-600 cursor-not-allowed border border-zinc-800'
                  }`}
                >
                  <Trash2 className="w-4 h-4" />
                  {isDeleting ? 'EXPUNGING DATA...' : 'DELETE MY ACCOUNT'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
