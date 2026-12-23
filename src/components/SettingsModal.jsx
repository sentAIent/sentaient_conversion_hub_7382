import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../config/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import NukeDataButton from './NukeDataButton';
import { Purchases } from '@revenuecat/purchases-capacitor';
import { notify } from '../utils/notify';
import { MODAL_BACKDROP_CLASS, useModalOverlaySync } from '../hooks/useModalOverlaySync';

const SettingsModal = ({ isOpen, onClose }) => {
    const { currentUser, logout } = useAuth();
    const navigate = useNavigate();
    const [isDeleting, setIsDeleting] = useState(false);
    const [isRestoring, setIsRestoring] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    useModalOverlaySync(isOpen);

    if (!isOpen || typeof document === 'undefined') return null;

    const handleRestorePurchases = async () => {
        setIsRestoring(true);
        try {
            if (window.Capacitor && window.Capacitor.isNativePlatform()) {
                await Purchases.restorePurchases();
                notify({ title: 'Purchases Restored', message: 'Your native purchases have been restored.', tone: 'success' });
            } else {
                notify({ title: 'Entitlements Synced', message: 'Web entitlements are synced automatically with your account.', tone: 'info' });
            }
        } catch (e) {
            console.error('Restore purchases error:', e);
            notify({ title: 'Restore Unavailable', message: 'Unable to restore purchases right now. Please try again.', tone: 'error' });
        }
        setIsRestoring(false);
    };

    const handleDeleteAccount = async () => {
        setIsDeleting(true);
        try {
            if (currentUser) {
                // Delete the profile data first
                await supabase.from('profiles').delete().eq('id', currentUser.id);
                
                // Call a Supabase Edge Function or RPC to delete the auth user
                // Note: The client cannot delete its own auth.users row directly without an RPC/Function
                const { error } = await supabase.rpc('delete_user');
                if (error) console.error("Error deleting auth user:", error);
                
                await logout();
                notify({ title: 'Account Deleted', message: 'Your account and associated profile have been removed.', tone: 'info' });
                navigate('/');
            }
        } catch (e) {
            console.error("Failed to delete account:", e);
            notify({ title: 'Deletion Error', message: 'Failed to delete account. Please contact support.', tone: 'error' });
        }
        setIsDeleting(false);
    };

    return createPortal(
        <div
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose?.();
            }}
            className={`fixed inset-0 z-[999999] flex items-center justify-center ${MODAL_BACKDROP_CLASS} p-4 transition-colors duration-200`}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="bg-[#10141e] border border-[#5c7a8a]/30 rounded-xl max-w-md w-full p-6 text-white relative overflow-hidden"
            >
                <h2 className="text-3xl font-cinzel text-center text-[#00f3ff] mb-6">Settings</h2>
                
                <div className="space-y-6">
                    {/* Store & Entitlements (Apple Guideline 3.1.1) */}
                    <div className="p-4 bg-cyan-950/20 border border-cyan-500/30 rounded-lg">
                        <h3 className="text-cyan-300 font-bold mb-2">Purchases & Entitlements</h3>
                        <button
                            onClick={handleRestorePurchases}
                            disabled={isRestoring}
                            className="w-full py-2 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-400/50 rounded text-cyan-300 font-bold transition-all disabled:opacity-50"
                        >
                            {isRestoring ? 'Restoring...' : 'Restore Purchases'}
                        </button>
                    </div>

                    {/* Privacy & Data Section */}
                    <div className="p-4 bg-gray-900/40 border border-gray-500/30 rounded-lg space-y-3">
                        <h3 className="text-gray-300 font-bold">Privacy &amp; Data (GDPR)</h3>
                        <p className="text-sm text-gray-400">Manage your local data footprint, semantic embeddings, and portability export.</p>
                        <button
                            onClick={() => {
                                const exportPayload = {
                                    exportedAt: new Date().toISOString(),
                                    userId: currentUser?.uid || 'guest',
                                    email: currentUser?.email || null,
                                    interstellar: {
                                        credits: localStorage.getItem('interstellar_compute_credits'),
                                        loadout: localStorage.getItem('interstellar_loadout'),
                                        aesthetics: localStorage.getItem('interstellar_aesthetics'),
                                        citadel: localStorage.getItem('interstellar_citadel_state'),
                                        charteredStars: localStorage.getItem('interstellar_chartered_stars'),
                                    },
                                };
                                const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = `sentaient-user-data-${Date.now()}.json`;
                                a.click();
                                URL.revokeObjectURL(url);
                            }}
                            className="w-full py-2 bg-white/5 hover:bg-white/10 border border-white/20 rounded text-white text-sm font-bold transition-all"
                        >
                            Export My Data (JSON)
                        </button>
                        <NukeDataButton />
                    </div>

                    <div className="p-4 bg-red-900/20 border border-red-500/30 rounded-lg">
                        <h3 className="text-red-400 font-bold mb-2">Danger Zone</h3>
                        {!showConfirm ? (
                            <button 
                                onClick={() => setShowConfirm(true)}
                                className="w-full py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/50 rounded text-red-400 font-bold transition-all"
                            >
                                Delete Account
                            </button>
                        ) : (
                            <div className="space-y-3">
                                <p className="text-sm text-red-200">Are you sure? This will permanently delete your account, ships, gems, and all data. This action cannot be undone.</p>
                                <div className="flex gap-2">
                                    <button 
                                        onClick={() => setShowConfirm(false)}
                                        className="flex-1 py-2 bg-gray-500/10 border border-gray-500/50 rounded text-gray-300"
                                        disabled={isDeleting}
                                    >
                                        Cancel
                                    </button>
                                    <button 
                                        onClick={handleDeleteAccount}
                                        className="flex-1 py-2 bg-red-600 hover:bg-red-500 rounded text-white font-bold"
                                        disabled={isDeleting}
                                    >
                                        {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <button 
                    onClick={onClose}
                    className="mt-6 w-full py-3 bg-transparent border border-white/20 hover:bg-white/5 rounded text-white transition-colors"
                >
                    Close
                </button>
            </div>
        </div>,
        document.body
    );
};

export default SettingsModal;
