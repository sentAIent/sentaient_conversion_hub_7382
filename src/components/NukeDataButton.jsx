import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { notify } from '../utils/notify';
import { MODAL_BACKDROP_CLASS, useModalOverlaySync } from '../hooks/useModalOverlaySync';

const NukeDataButton = () => {
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [isNuking, setIsNuking] = useState(false);

    useModalOverlaySync(confirmOpen);

    useEffect(() => {
        if (!confirmOpen) return undefined;
        const onKeyDown = (e) => {
            if (e.key === 'Escape' && !isNuking) setConfirmOpen(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [confirmOpen, isNuking]);

    const handleNukeData = async () => {
        setIsNuking(true);

        try {
            // 1. Clear LocalStorage
            window.localStorage.clear();

            // 2. Clear SessionStorage
            window.sessionStorage.clear();

            // 3. Clear IndexedDB
            if (window.indexedDB && window.indexedDB.databases) {
                const databases = await window.indexedDB.databases();
                for (const db of databases) {
                    if (db.name) {
                        window.indexedDB.deleteDatabase(db.name);
                    }
                }
            } else {
                window.indexedDB.deleteDatabase('LocalRAGDB');
            }

            // 4. Force Reload to clear memory and React states
            window.location.reload();
        } catch (error) {
            console.error("Failed to delete all data", error);
            notify({
                title: 'Data Wipe Error',
                message: 'An error occurred while wiping data. Please clear your browser cache manually.',
                tone: 'error',
            });
            setIsNuking(false);
            setConfirmOpen(false);
        }
    };

    return (
        <>
            <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                disabled={isNuking}
                className="flex items-center gap-2 px-4 py-2 bg-rose-600/90 hover:bg-rose-500 text-white rounded-xl shadow-sm border border-rose-400/50 text-sm font-semibold transition-all disabled:opacity-50 cursor-pointer"
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 6h18"></path>
                    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                    <line x1="10" y1="11" x2="10" y2="17"></line>
                    <line x1="14" y1="11" x2="14" y2="17"></line>
                </svg>
                {isNuking ? 'Wiping Data...' : 'Nuke My Data'}
            </button>

            {confirmOpen && typeof document !== 'undefined' && createPortal(
                <div
                    onClick={(e) => {
                        if (e.target === e.currentTarget && !isNuking) setConfirmOpen(false);
                    }}
                    className={`fixed inset-0 z-[999999] flex items-center justify-center p-4 ${MODAL_BACKDROP_CLASS} transition-colors duration-200`}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-md rounded-2xl bg-[#070d1b]/95 border border-rose-400/35 shadow-[0_28px_80px_rgba(0,0,0,0.88),0_0_40px_rgba(251,113,133,0.18)] text-white p-5 space-y-4"
                    >
                        <div className="space-y-1.5">
                            <div className="text-[10px] font-mono uppercase tracking-widest text-rose-300">
                                Permanent Local Reset
                            </div>
                            <h3 className="text-base font-bold text-white">Erase All Local Data?</h3>
                            <p className="text-xs text-slate-300 leading-relaxed">
                                This permanently clears imported GDPR archives, semantic embeddings, Universal Passport state, and local settings on this browser. This action cannot be undone.
                            </p>
                        </div>
                        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
                            <button
                                type="button"
                                disabled={isNuking}
                                onClick={() => setConfirmOpen(false)}
                                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-slate-200 cursor-pointer disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={isNuking}
                                onClick={handleNukeData}
                                className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold shadow-[0_0_20px_rgba(244,63,94,0.35)] cursor-pointer disabled:opacity-50"
                            >
                                {isNuking ? 'Wiping...' : 'Confirm Wipe'}
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </>
    );
};

export default NukeDataButton;
