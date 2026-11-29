import React, { useMemo } from 'react';
import { X, Calendar, Clock, Bell, Download, ExternalLink, AlertCircle } from 'lucide-react';
import { extractContractObligations, downloadICS, getGoogleCalendarUrl } from '@/services/calendarService';
import toast from 'react-hot-toast';

interface ObligationsModalProps {
    isOpen: boolean;
    onClose: () => void;
    contractText: string;
    contractTitle?: string;
}

export const ObligationsModal: React.FC<ObligationsModalProps> = ({
    isOpen,
    onClose,
    contractText,
    contractTitle = 'Commercial Agreement'
}) => {
    const obligations = useMemo(() => {
        return extractContractObligations(contractText);
    }, [contractText]);

    if (!isOpen) return null;

    const handleDownloadAllICS = () => {
        obligations.forEach((ob, idx) => {
            setTimeout(() => {
                downloadICS(ob, contractTitle);
            }, idx * 250);
        });
        toast.success(`Downloaded ${obligations.length} iCalendar (.ics) files!`);
    };

    return (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-700 text-white rounded-2xl max-w-2xl w-full p-8 shadow-2xl relative overflow-hidden max-h-[90vh] flex flex-col">
                <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />

                <button 
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
                >
                    <X className="w-5 h-5" />
                </button>

                {/* Header */}
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded-xl">
                        <Calendar className="w-8 h-8" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold flex items-center gap-2">
                            Contract Deadlines & Obligations Calendar
                        </h2>
                        <p className="text-xs text-slate-400">
                            Automated tracking of notice periods, auto-renewal deadlines, and milestones.
                        </p>
                    </div>
                </div>

                {/* Deadlines Timeline */}
                <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                    {obligations.length === 0 ? (
                        <div className="p-8 text-center text-slate-400 text-sm">
                            No contractual dates detected in the active document.
                        </div>
                    ) : (
                        obligations.map((ob) => (
                            <div 
                                key={ob.id}
                                className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-slate-700 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
                            >
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${ob.type === 'RENEWAL_DEADLINE' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'}`}>
                                            {ob.type.replace('_', ' ')}
                                        </span>
                                        <span className="text-xs font-mono text-slate-400 flex items-center gap-1">
                                            <Clock className="w-3 h-3" />
                                            {ob.date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                                        </span>
                                    </div>
                                    <h4 className="font-semibold text-sm text-slate-200">
                                        {ob.title}
                                    </h4>
                                    <p className="text-xs text-slate-400">
                                        {ob.description}
                                    </p>
                                    <div className="text-[11px] text-amber-300/90 flex items-center gap-1 pt-1">
                                        <AlertCircle className="w-3 h-3" />
                                        <span>Action: {ob.actionRequired}</span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                    <a
                                        href={getGoogleCalendarUrl(ob, contractTitle)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg shadow transition"
                                    >
                                        <ExternalLink className="w-3 h-3" /> Google Cal
                                    </a>
                                    <button
                                        onClick={() => {
                                            downloadICS(ob, contractTitle);
                                            toast.success('Downloaded Apple/Outlook .ics reminder');
                                        }}
                                        className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition"
                                    >
                                        <Download className="w-3 h-3" /> .ICS
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Footer Actions */}
                <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-800">
                    <div className="text-xs text-slate-400 flex items-center gap-1.5">
                        <Bell className="w-4 h-4 text-indigo-400" />
                        <span>Pre-configured with 30-day and 7-day advance notification alarms.</span>
                    </div>

                    <button
                        onClick={handleDownloadAllICS}
                        disabled={obligations.length === 0}
                        className="flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold border border-slate-700 transition disabled:opacity-50"
                    >
                        <Download className="w-4 h-4" /> Sync All to Calendar (.ics)
                    </button>
                </div>
            </div>
        </div>
    );
};
