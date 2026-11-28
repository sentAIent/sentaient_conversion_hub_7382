import React, { useState } from 'react';
import { X, ShieldCheck, DollarSign, Lock, CheckCircle2, ArrowRight, FileCheck, Download } from 'lucide-react';
import { useEscrowStore } from '@/store';
import { jsPDF } from 'jspdf';
import toast from 'react-hot-toast';

interface ContractProtectionModalProps {
    isOpen: boolean;
    onClose: () => void;
    documentName?: string;
    score?: number;
}

export const ContractProtectionModal: React.FC<ContractProtectionModalProps> = ({
    isOpen,
    onClose,
    documentName = 'Commercial Agreement',
    score = 88
}) => {
    const { guaranteeAmount, partnerName } = useEscrowStore();
    const [counterpartyEmail, setCounterpartyEmail] = useState('');
    const [escrowAmount, setEscrowAmount] = useState('5,000');
    const [milestoneDesc, setMilestoneDesc] = useState('Final deliverable signoff & verified mutual performance');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSecured, setIsSecured] = useState(false);

    if (!isOpen) return null;

    const handleCreateEscrow = (e: React.FormEvent) => {
        e.preventDefault();
        if (!counterpartyEmail.trim()) {
            toast.error('Please enter the counterparty email address.');
            return;
        }

        setIsSubmitting(true);
        setTimeout(() => {
            setIsSubmitting(false);
            setIsSecured(true);
            toast.success('Contract Protection Guarantee & Milestone Escrow Activated!');
        }, 800);
    };

    const handleDownloadCertificate = () => {
        const doc = new jsPDF();
        doc.setFillColor(15, 23, 42); // slate-900
        doc.rect(0, 0, 210, 297, 'F');

        doc.setDrawColor(16, 185, 129); // emerald-500
        doc.setLineWidth(2);
        doc.rect(10, 10, 190, 277);

        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(20);
        doc.text('LEGAL EAGLE GUARANTEE CERTIFICATE', 105, 35, { align: 'center' });

        doc.setFontSize(11);
        doc.setTextColor(52, 211, 153); // emerald-400
        doc.text(`Official Protection Coverage: $${guaranteeAmount.toLocaleString()} USD`, 105, 45, { align: 'center' });

        doc.setTextColor(203, 213, 225); // slate-300
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.text(`Document: ${documentName}`, 20, 65);
        doc.text(`Verified Contract Health Score: ${score}/100`, 20, 73);
        doc.text(`Underwriter Partner: ${partnerName}`, 20, 81);
        doc.text(`Certificate ID: LE-${Date.now().toString(36).toUpperCase()}`, 20, 89);
        doc.text(`Date of Verification: ${new Date().toLocaleDateString()}`, 20, 97);

        doc.setFontSize(9);
        const legalDisclaimer = doc.splitTextToSize(
            'This Certificate verifies that the aforementioned contract has been analyzed using Legal Eagle Automated Statutory & Risk Intelligence. Subject to the Terms of Service, this contract is indemnified up to the designated Guarantee Protection Cap against unflagged predatory unilateral liability traps, provided statutory compliance steps were adhered to.',
            170
        );
        doc.text(legalDisclaimer, 20, 115);

        doc.save(`Legal_Eagle_Guarantee_Certificate_${Date.now()}.pdf`);
        toast.success('Downloaded Guarantee Certificate (PDF)');
    };

    return (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-700 text-white rounded-2xl max-w-2xl w-full p-8 shadow-2xl relative overflow-hidden max-h-[90vh] overflow-y-auto">
                <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-blue-500" />

                <button 
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
                >
                    <X className="w-5 h-5" />
                </button>

                {/* Header */}
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl">
                        <ShieldCheck className="w-8 h-8" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold flex items-center gap-2">
                            Legal Eagle Protection Guarantee & Escrow
                        </h2>
                        <p className="text-xs text-slate-400">
                            ${guaranteeAmount.toLocaleString()} backed liability protection and milestone-based dispute prevention.
                        </p>
                    </div>
                </div>

                {!isSecured ? (
                    <form onSubmit={handleCreateEscrow} className="space-y-6">
                        {/* Certificate Card */}
                        <div className="p-5 rounded-xl bg-slate-950/80 border border-emerald-500/30 relative">
                            <div className="flex justify-between items-start">
                                <div>
                                    <span className="text-[10px] font-mono tracking-wider uppercase text-emerald-400 font-bold">
                                        Active Coverage Shield
                                    </span>
                                    <div className="text-2xl font-black text-white mt-0.5">
                                        ${guaranteeAmount.toLocaleString()} USD
                                    </div>
                                    <p className="text-xs text-slate-400 mt-1">
                                        Backing: <strong>{documentName}</strong> (Score: {score}/100)
                                    </p>
                                </div>
                                <span className="inline-flex items-center gap-1 text-[11px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2.5 py-1 rounded-full font-semibold">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Backed
                                </span>
                            </div>
                        </div>

                        {/* Escrow Milestone Setup */}
                        <div className="space-y-4">
                            <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                                <Lock className="w-4 h-4 text-emerald-400" />
                                Create Milestone Escrow Vault (Optional)
                            </h3>

                            <div>
                                <label className="block text-xs font-medium text-slate-300 mb-1">
                                    Counterparty Signer / Contractor Email
                                </label>
                                <input
                                    type="email"
                                    required
                                    value={counterpartyEmail}
                                    onChange={(e) => setCounterpartyEmail(e.target.value)}
                                    placeholder="vendor@partner.com"
                                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-slate-300 mb-1">
                                        Milestone Escrow Amount ($USD)
                                    </label>
                                    <div className="relative">
                                        <DollarSign className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                                        <input
                                            type="text"
                                            value={escrowAmount}
                                            onChange={(e) => setEscrowAmount(e.target.value)}
                                            placeholder="5,000"
                                            className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-300 mb-1">
                                        Release Trigger
                                    </label>
                                    <select className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-emerald-500">
                                        <option>Mutual Written Confirmation</option>
                                        <option>Deliverable Inspection (7 Days)</option>
                                        <option>Court / Arbitration Order</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-300 mb-1">
                                    Milestone Description / Release Criteria
                                </label>
                                <textarea
                                    rows={2}
                                    value={milestoneDesc}
                                    onChange={(e) => setMilestoneDesc(e.target.value)}
                                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 resize-none text-xs"
                                />
                            </div>
                        </div>

                        {/* Submit Actions */}
                        <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                            <button
                                type="button"
                                onClick={handleDownloadCertificate}
                                className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white px-3 py-2 rounded-lg hover:bg-slate-800 transition"
                            >
                                <Download className="w-3.5 h-3.5" /> Download Guarantee Certificate (PDF)
                            </button>

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-emerald-900/40 transition disabled:opacity-50"
                            >
                                {isSubmitting ? 'Securing Agreement...' : 'Lock with Escrow & Guarantee'}
                                <ArrowRight className="w-4 h-4" />
                            </button>
                        </div>
                    </form>
                ) : (
                    /* Success Confirmation */
                    <div className="text-center py-8 space-y-4">
                        <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto">
                            <FileCheck className="w-8 h-8" />
                        </div>
                        <h3 className="text-2xl font-bold">Contract Protection Vault Created</h3>
                        <p className="text-sm text-slate-300 max-w-md mx-auto">
                            We have issued a <strong>${guaranteeAmount.toLocaleString()} Legal Eagle Guarantee</strong> and dispatched a secure escrow invitation to <strong>{counterpartyEmail}</strong>.
                        </p>
                        <div className="pt-4 flex justify-center gap-3">
                            <button
                                onClick={handleDownloadCertificate}
                                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-xl text-xs font-semibold border border-slate-700 transition"
                            >
                                <Download className="w-3.5 h-3.5" /> Download Certificate (PDF)
                            </button>
                            <button
                                onClick={onClose}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2 rounded-xl text-xs font-bold transition"
                            >
                                Return to Contract
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
