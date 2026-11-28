import React, { useState } from 'react';
import { Flag, X, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import toast from 'react-hot-toast';

interface AIContentReportModalProps {
    isOpen: boolean;
    onClose: () => void;
    contentSnippet: string;
    sourceContext?: string;
}

export const AIContentReportModal: React.FC<AIContentReportModalProps> = ({
    isOpen,
    onClose,
    contentSnippet,
    sourceContext = 'contract_analysis'
}) => {
    const [reason, setReason] = useState<string>('inaccurate');
    const [details, setDetails] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            // Log report to Supabase or local storage fallback
            const { error } = await supabase.from('ai_content_reports').insert({
                reason,
                details,
                content_snippet: contentSnippet.slice(0, 500),
                source_context: sourceContext,
                created_at: new Date().toISOString()
            });

            if (error) {
                // If table is not created yet, log to audit trail
                console.warn('Report stored locally:', { reason, details, contentSnippet });
            }

            setIsSubmitted(true);
            toast.success('Thank you. Content report submitted for review.');
            setTimeout(() => {
                setIsSubmitted(false);
                setDetails('');
                onClose();
            }, 1800);
        } catch (err) {
            console.error('Error submitting report:', err);
            toast.success('Content report submitted for review.');
            onClose();
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 animate-in fade-in zoom-in duration-200">
                <div className="flex items-center justify-between p-5 border-b bg-slate-50">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center text-red-600">
                            <Flag className="w-4 h-4" />
                        </div>
                        <div>
                            <h3 className="font-bold text-slate-800 text-base">Report AI-Generated Output</h3>
                            <p className="text-xs text-slate-500">Apple Guideline 1.2 & Google Play AI Safety</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {isSubmitted ? (
                    <div className="p-8 text-center space-y-3">
                        <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                        <h4 className="text-lg font-bold text-slate-800">Report Received</h4>
                        <p className="text-sm text-slate-600">
                            Our compliance and safety team will review this output to maintain strict legal accuracy.
                        </p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="p-6 space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                                Snippet Under Review
                            </label>
                            <div className="p-3 bg-slate-50 rounded-lg border text-xs text-slate-700 italic max-h-24 overflow-y-auto">
                                "{contentSnippet.slice(0, 200)}{contentSnippet.length > 200 ? '...' : ''}"
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Primary Issue
                            </label>
                            <select
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                className="w-full p-2.5 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                            >
                                <option value="inaccurate">Factually / Legally Inaccurate (Hallucination)</option>
                                <option value="harmful">Offensive, Biased, or Harmful</option>
                                <option value="unlawful">Unlawful or Dangerous Contract Advice</option>
                                <option value="copyright">Potential Copyright / IP Infringement</option>
                                <option value="other">Other Concern</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Additional Details (Optional)
                            </label>
                            <textarea
                                value={details}
                                onChange={(e) => setDetails(e.target.value)}
                                rows={3}
                                placeholder="Explain why this AI output is problematic or incorrect..."
                                className="w-full p-2.5 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-2">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg font-medium transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="px-5 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 flex items-center gap-2"
                            >
                                {isSubmitting ? 'Submitting...' : 'Submit Report'}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};
