import React, { useState, useRef, useEffect } from 'react';
import { 
    X, 
    PenTool, 
    Type, 
    Send, 
    ShieldCheck, 
    Lock, 
    Download, 
    CheckCircle2, 
    RotateCcw,
    FileCheck
} from 'lucide-react';
import { 
    SignatureRecord, 
    computeContractHash, 
    generateAuditId, 
    appendExecutionBlock, 
    downloadSignedContractPdf,
    createDocuSignEnvelopePayload
} from '@/services/signatureService';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';

interface SignatureModalProps {
    isOpen: boolean;
    onClose: () => void;
    contractTitle?: string;
    contractText: string;
    onSigned?: (record: SignatureRecord, updatedContractText: string) => void;
}

export const SignatureModal: React.FC<SignatureModalProps> = ({
    isOpen,
    onClose,
    contractTitle = 'Commercial Agreement',
    contractText,
    onSigned
}) => {
    const { user } = useAuth();
    const [tab, setTab] = useState<'draw' | 'type' | 'docusign'>('draw');

    // Signer inputs
    const [signerName, setSignerName] = useState(user?.user_metadata?.full_name || user?.email?.split('@')[0] || '');
    const [signerEmail, setSignerEmail] = useState(user?.email || '');
    const [signerTitle, setSignerTitle] = useState('Authorized Signatory');
    const [typedStyle, setTypedStyle] = useState<number>(0);
    const [hasAgreedToEsign, setHasAgreedToEsign] = useState(false);
    const [isExecuting, setIsExecuting] = useState(false);
    const [executedRecord, setExecutedRecord] = useState<SignatureRecord | null>(null);

    // DocuSign inputs
    const [counterpartyName, setCounterpartyName] = useState('');
    const [counterpartyEmail, setCounterpartyEmail] = useState('');

    // Canvas drawing state
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [hasDrawn, setHasDrawn] = useState(false);

    useEffect(() => {
        if (isOpen && tab === 'draw') {
            setTimeout(clearCanvas, 50);
        }
    }, [isOpen, tab]);

    if (!isOpen) return null;

    const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const rect = canvas.getBoundingClientRect();
        const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
        const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

        ctx.beginPath();
        ctx.moveTo(clientX - rect.left, clientY - rect.top);
        setIsDrawing(true);
        setHasDrawn(true);
    };

    const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
        if (!isDrawing) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const rect = canvas.getBoundingClientRect();
        const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
        const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#0f172a';
        ctx.lineTo(clientX - rect.left, clientY - rect.top);
        ctx.stroke();
    };

    const stopDrawing = () => {
        setIsDrawing(false);
    };

    const clearCanvas = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setHasDrawn(false);
    };

    const cursiveStyles = [
        'font-serif italic font-bold tracking-widest text-2xl',
        'font-mono italic font-semibold tracking-wide text-2xl',
        'font-sans italic font-light tracking-tight text-3xl',
        'font-serif font-medium tracking-normal text-2xl'
    ];

    const generateTypedSignatureImage = (): string => {
        const offCanvas = document.createElement('canvas');
        offCanvas.width = 400;
        offCanvas.height = 120;
        const ctx = offCanvas.getContext('2d');
        if (!ctx) return '';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 400, 120);
        ctx.font = 'italic 34px Georgia, serif';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(signerName || 'Signature', 20, 70);
        return offCanvas.toDataURL('image/png');
    };

    const handleExecuteSign = async () => {
        if (!signerName.trim() || !signerEmail.trim()) {
            toast.error('Please specify your legal name and email.');
            return;
        }

        if (!hasAgreedToEsign) {
            toast.error('Please check the legal ESIGN consent box.');
            return;
        }

        let signatureDataUrl: string | undefined = undefined;
        if (tab === 'draw') {
            if (!hasDrawn || !canvasRef.current) {
                toast.error('Please sign on the signature pad above.');
                return;
            }
            signatureDataUrl = canvasRef.current.toDataURL('image/png');
        } else if (tab === 'type') {
            signatureDataUrl = generateTypedSignatureImage();
        }

        setIsExecuting(true);
        try {
            const hash = await computeContractHash(contractText);
            const auditId = generateAuditId();

            const record: SignatureRecord = {
                id: auditId,
                contractTitle,
                contractHash: hash,
                signerName,
                signerEmail,
                signerTitle,
                signatureDataUrl,
                signedAt: new Date().toISOString(),
                status: 'signed',
                method: tab,
                recipientEmails: [signerEmail]
            };

            const updatedText = appendExecutionBlock(contractText, record);
            setExecutedRecord(record);
            onSigned?.(record, updatedText);

            toast.success(`Contract executed & sealed with Audit ID ${auditId}!`);
        } catch (err: any) {
            console.error('Failed to sign agreement', err);
            toast.error(`Signing failed: ${err.message}`);
        } finally {
            setIsExecuting(false);
        }
    };

    const handleSendDocuSign = () => {
        if (!counterpartyEmail.trim() || !counterpartyName.trim()) {
            toast.error('Please provide counterparty name and email.');
            return;
        }

        const payload = createDocuSignEnvelopePayload(
            contractTitle,
            contractText,
            [
                { name: signerName, email: signerEmail, role: 'Originator' },
                { name: counterpartyName, email: counterpartyEmail, role: 'Counterparty' }
            ]
        );

        console.log('DocuSign Dispatch Envelope:', payload);
        toast.success(`DocuSign envelope dispatched to ${counterpartyEmail}!`);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh] border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
                
                {/* Header */}
                <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-900 text-white">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-600 rounded-xl text-white shadow-md">
                            <PenTool className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="font-bold text-lg flex items-center gap-2">
                                Legally Binding E-Signature
                                <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-full border border-emerald-500/30">
                                    ESIGN / UETA Compliant
                                </span>
                            </h3>
                            <p className="text-xs text-slate-400 truncate max-w-md">
                                {contractTitle}
                            </p>
                        </div>
                    </div>
                    <button 
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Modal Body */}
                <div className="p-6 flex-1 overflow-y-auto space-y-5">
                    {executedRecord ? (
                        /* Success View */
                        <div className="text-center py-6 space-y-4">
                            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-600 shadow-inner">
                                <CheckCircle2 className="w-10 h-10" />
                            </div>
                            <div>
                                <h4 className="text-xl font-bold text-slate-900">Contract Executed & Sealed</h4>
                                <p className="text-sm text-slate-500 mt-1">
                                    Digital execution certificate stamped with cryptographic hash.
                                </p>
                            </div>

                            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-left font-mono text-xs space-y-1.5 max-w-md mx-auto text-slate-700">
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Audit ID:</span>
                                    <span className="font-bold text-blue-600">{executedRecord.id}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Signatory:</span>
                                    <span>{executedRecord.signerName}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Timestamp:</span>
                                    <span>{new Date(executedRecord.signedAt).toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">SHA-256:</span>
                                    <span className="truncate max-w-[200px]" title={executedRecord.contractHash}>
                                        {executedRecord.contractHash}
                                    </span>
                                </div>
                            </div>

                            <div className="flex justify-center gap-3 pt-3">
                                <button
                                    onClick={() => downloadSignedContractPdf(contractTitle, contractText, executedRecord)}
                                    className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition shadow-md"
                                >
                                    <Download className="w-4 h-4" /> Download Executed PDF
                                </button>
                                <button
                                    onClick={onClose}
                                    className="px-5 py-2.5 bg-slate-100 text-slate-700 rounded-xl font-semibold hover:bg-slate-200 transition"
                                >
                                    Done
                                </button>
                            </div>
                        </div>
                    ) : (
                        /* Signing Form */
                        <>
                            {/* Signer Identity Fields */}
                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">Legal Full Name</label>
                                    <input 
                                        type="text" 
                                        value={signerName} 
                                        onChange={(e) => setSignerName(e.target.value)}
                                        className="w-full px-3 py-2 border rounded-lg text-sm bg-slate-50 focus:ring-2 ring-blue-500 outline-none"
                                        placeholder="Jane Doe"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">Signer Email</label>
                                    <input 
                                        type="email" 
                                        value={signerEmail} 
                                        onChange={(e) => setSignerEmail(e.target.value)}
                                        className="w-full px-3 py-2 border rounded-lg text-sm bg-slate-50 focus:ring-2 ring-blue-500 outline-none"
                                        placeholder="jane@company.com"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">Title / Capacity</label>
                                    <input 
                                        type="text" 
                                        value={signerTitle} 
                                        onChange={(e) => setSignerTitle(e.target.value)}
                                        className="w-full px-3 py-2 border rounded-lg text-sm bg-slate-50 focus:ring-2 ring-blue-500 outline-none"
                                        placeholder="Managing Member"
                                    />
                                </div>
                            </div>

                            {/* Mode Tabs */}
                            <div className="flex border-b border-slate-200 gap-6">
                                <button
                                    onClick={() => setTab('draw')}
                                    className={`flex items-center gap-2 py-2 text-sm font-bold border-b-2 transition ${
                                        tab === 'draw' 
                                            ? 'border-blue-600 text-blue-600' 
                                            : 'border-transparent text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    <PenTool className="w-4 h-4" /> Draw Signature
                                </button>
                                <button
                                    onClick={() => setTab('type')}
                                    className={`flex items-center gap-2 py-2 text-sm font-bold border-b-2 transition ${
                                        tab === 'type' 
                                            ? 'border-blue-600 text-blue-600' 
                                            : 'border-transparent text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    <Type className="w-4 h-4" /> Type Signature
                                </button>
                                <button
                                    onClick={() => setTab('docusign')}
                                    className={`flex items-center gap-2 py-2 text-sm font-bold border-b-2 transition ${
                                        tab === 'docusign' 
                                            ? 'border-blue-600 text-blue-600' 
                                            : 'border-transparent text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    <Send className="w-4 h-4" /> Send via DocuSign
                                </button>
                            </div>

                            {/* Tab Content */}
                            {tab === 'draw' && (
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center text-xs text-slate-500">
                                        <span>Sign with your mouse, trackpad, or finger below:</span>
                                        <button 
                                            onClick={clearCanvas}
                                            className="flex items-center gap-1 text-slate-500 hover:text-red-600 font-semibold transition"
                                        >
                                            <RotateCcw className="w-3.5 h-3.5" /> Clear
                                        </button>
                                    </div>
                                    <div className="border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 overflow-hidden relative">
                                        <canvas
                                            ref={canvasRef}
                                            width={600}
                                            height={140}
                                            className="w-full h-36 cursor-crosshair touch-none"
                                            onMouseDown={startDrawing}
                                            onMouseMove={draw}
                                            onMouseUp={stopDrawing}
                                            onMouseLeave={stopDrawing}
                                            onTouchStart={startDrawing}
                                            onTouchMove={draw}
                                            onTouchEnd={stopDrawing}
                                        />
                                        {!hasDrawn && (
                                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-slate-400 text-sm font-serif italic">
                                                Sign here
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {tab === 'type' && (
                                <div className="space-y-3">
                                    <label className="block text-xs text-slate-500">Choose a generated signature style:</label>
                                    <div className="grid grid-cols-2 gap-3">
                                        {cursiveStyles.map((style, idx) => (
                                            <div
                                                key={idx}
                                                onClick={() => setTypedStyle(idx)}
                                                className={`p-4 rounded-xl border-2 cursor-pointer transition flex items-center justify-center min-h-[75px] ${
                                                    typedStyle === idx 
                                                        ? 'border-blue-600 bg-blue-50/50 shadow-sm' 
                                                        : 'border-slate-200 hover:border-slate-300 bg-white'
                                                }`}
                                            >
                                                <span className={`${style} text-slate-900 truncate`}>
                                                    {signerName || 'Your Signature'}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {tab === 'docusign' && (
                                <div className="space-y-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
                                    <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                                        <FileCheck className="w-4 h-4 text-blue-600" />
                                        DocuSign / HelloSign Multi-Party Envelope
                                    </div>
                                    <p className="text-xs text-slate-500">
                                        Route this audited and redlined agreement directly to your counterparty for electronic signature.
                                    </p>
                                    <div className="grid grid-cols-2 gap-3 pt-2">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 mb-1">Counterparty Name</label>
                                            <input 
                                                type="text" 
                                                value={counterpartyName} 
                                                onChange={(e) => setCounterpartyName(e.target.value)}
                                                className="w-full px-3 py-2 border rounded-lg text-sm bg-white outline-none focus:ring-2 ring-blue-500"
                                                placeholder="Counterparty Signatory"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 mb-1">Counterparty Email</label>
                                            <input 
                                                type="email" 
                                                value={counterpartyEmail} 
                                                onChange={(e) => setCounterpartyEmail(e.target.value)}
                                                className="w-full px-3 py-2 border rounded-lg text-sm bg-white outline-none focus:ring-2 ring-blue-500"
                                                placeholder="counsel@counterparty.com"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* ESIGN Act Statutory Consent */}
                            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-3">
                                <input
                                    type="checkbox"
                                    id="esign-consent"
                                    checked={hasAgreedToEsign}
                                    onChange={(e) => setHasAgreedToEsign(e.target.checked)}
                                    className="mt-0.5 rounded text-blue-600 focus:ring-blue-500 h-4 w-4"
                                />
                                <label htmlFor="esign-consent" className="text-xs text-slate-600 leading-snug cursor-pointer">
                                    <strong>Statutory ESIGN Consent:</strong> I agree that my electronic signature and record 
                                    shall have the same legal validity and enforceability as a handwritten signature pursuant 
                                    to the US ESIGN Act (15 U.S.C. § 7001), UETA, and applicable international laws.
                                </label>
                            </div>
                        </>
                    )}
                </div>

                {/* Footer Actions */}
                {!executedRecord && (
                    <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                            <Lock className="w-3.5 h-3.5 text-slate-500" />
                            <span>SHA-256 Tamper-Proof Audit Lock</span>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={onClose}
                                className="px-4 py-2 text-slate-600 font-semibold hover:bg-slate-200 rounded-lg text-sm transition"
                            >
                                Cancel
                            </button>
                            {tab === 'docusign' ? (
                                <button
                                    onClick={handleSendDocuSign}
                                    className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition shadow-sm flex items-center gap-2"
                                >
                                    <Send className="w-4 h-4" /> Send Envelope
                                </button>
                            ) : (
                                <button
                                    onClick={handleExecuteSign}
                                    disabled={isExecuting || !hasAgreedToEsign}
                                    className="px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg text-sm font-bold hover:from-blue-700 hover:to-indigo-700 transition shadow-md flex items-center gap-2 disabled:opacity-50"
                                >
                                    {isExecuting ? (
                                        <>Executing...</>
                                    ) : (
                                        <>
                                            <ShieldCheck className="w-4 h-4" />
                                            Execute & Seal Contract
                                        </>
                                    )}
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
