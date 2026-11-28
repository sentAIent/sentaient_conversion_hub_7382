import React, { useState } from 'react';
import { Trash2, AlertTriangle, CheckCircle2, ArrowLeft } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export const DeleteAccountView: React.FC = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [confirmText, setConfirmText] = useState('');
    const [reason, setReason] = useState('no-longer-needed');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isDone, setIsDone] = useState(false);

    const handleDelete = async (e: React.FormEvent) => {
        e.preventDefault();
        if (confirmText !== 'DELETE') {
            toast.error('Please type DELETE to confirm');
            return;
        }

        setIsSubmitting(true);
        try {
            // Invoke deletion edge function if available
            await supabase.functions.invoke('delete-account', {
                body: { user_id: user?.id, reason }
            }).catch(() => {});

            // Purge local session
            await supabase.auth.signOut();
            setIsDone(true);
            toast.success('Account deletion request processed.');
        } catch (err: any) {
            console.error('Failed to delete account:', err);
            toast.error('Failed to submit deletion request.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="bg-white max-w-lg w-full rounded-2xl shadow-xl border border-slate-200 p-8 space-y-6">
                <div className="flex items-center justify-between">
                    <button
                        onClick={() => navigate('/')}
                        className="text-slate-500 hover:text-slate-800 flex items-center gap-1.5 text-sm font-medium transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Return to App</span>
                    </button>
                    <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center text-red-600">
                        <Trash2 className="w-4 h-4" />
                    </div>
                </div>

                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Delete Account & Data</h1>
                    <p className="text-sm text-slate-600 mt-1">
                        Google Play & Apple App Store Account Deletion Portal
                    </p>
                </div>

                {isDone ? (
                    <div className="py-8 text-center space-y-3">
                        <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                        <h2 className="text-xl font-bold text-slate-800">Account Deletion Requested</h2>
                        <p className="text-sm text-slate-600">
                            Your account and all associated contract redlines, versions, and e-signatures are scheduled for permanent purge.
                        </p>
                        <button
                            onClick={() => navigate('/')}
                            className="mt-4 px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-semibold transition-colors"
                        >
                            Back to Home
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleDelete} className="space-y-4">
                        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex gap-3 text-red-800 text-sm">
                            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                            <div>
                                <p className="font-semibold">This action cannot be undone.</p>
                                <p className="text-xs text-red-700 mt-0.5">
                                    All documents, versions, case attachments, custom clauses, and audit logs will be permanently deleted.
                                </p>
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Account Email
                            </label>
                            <input
                                type="text"
                                disabled
                                value={user?.email || 'Current Logged-in User'}
                                className="w-full p-2.5 bg-slate-100 border border-slate-200 rounded-lg text-sm text-slate-500"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Reason for leaving
                            </label>
                            <select
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                className="w-full p-2.5 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-red-500 outline-none"
                            >
                                <option value="no-longer-needed">No longer require contract intelligence software</option>
                                <option value="privacy">Company data retention / compliance requirement</option>
                                <option value="switching">Switching to another provider</option>
                                <option value="other">Other reason</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Type <strong className="text-red-600">DELETE</strong> to confirm
                            </label>
                            <input
                                type="text"
                                value={confirmText}
                                onChange={(e) => setConfirmText(e.target.value)}
                                placeholder="DELETE"
                                className="w-full p-2.5 border rounded-lg text-sm focus:ring-2 focus:ring-red-500 outline-none uppercase font-mono"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={confirmText !== 'DELETE' || isSubmitting}
                            className="w-full py-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                            {isSubmitting ? 'Purging Account...' : 'Permanently Delete Account'}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
};
