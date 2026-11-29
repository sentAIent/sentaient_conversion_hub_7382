import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, Image, Trash2, Plus, Sparkles, Loader2, ArrowRight } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { preprocessImageForOcr, extractTextFromImage, stitchMultiPageOcr, type ScannedPage } from '@/services/ocrService';
import toast from 'react-hot-toast';

interface CameraScanModalProps {
    isOpen: boolean;
    onClose: () => void;
    onOcrComplete: (contractText: string, documentTitle?: string) => void;
}

export const CameraScanModal: React.FC<CameraScanModalProps> = ({
    isOpen,
    onClose,
    onOcrComplete
}) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [stream, setStream] = useState<MediaStream | null>(null);
    const [cameraActive, setCameraActive] = useState(false);
    const [cameraError, setCameraError] = useState<string | null>(null);

    const [pages, setPages] = useState<ScannedPage[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [processingStep, setProcessingStep] = useState<string>('');

    // Start video camera stream when modal opens
    const startCamera = useCallback(async () => {
        setCameraError(null);
        try {
            if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
                const mediaStream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        facingMode: { ideal: 'environment' },
                        width: { ideal: 1920 },
                        height: { ideal: 1080 }
                    }
                });
                setStream(mediaStream);
                if (videoRef.current) {
                    videoRef.current.srcObject = mediaStream;
                }
                setCameraActive(true);
            } else {
                setCameraError('Camera API not supported on this browser. Please use file upload.');
            }
        } catch (err: any) {
            console.warn('getUserMedia camera error:', err);
            setCameraError('Camera access unavailable or denied. Use file upload to snap or choose photos.');
            setCameraActive(false);
        }
    }, []);

    // Stop video stream
    const stopCamera = useCallback(() => {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            setStream(null);
        }
        setCameraActive(false);
    }, [stream]);

    useEffect(() => {
        if (isOpen) {
            startCamera();
        } else {
            stopCamera();
            setPages([]);
            setIsProcessing(false);
        }
        return () => {
            stopCamera();
        };
    }, [isOpen, startCamera, stopCamera]);

    // Capture current video frame into a scanned page
    const handleCaptureFrame = () => {
        if (!videoRef.current) return;
        const video = videoRef.current;
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 1280;
        canvas.height = video.videoHeight || 720;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const rawDataUrl = canvas.toDataURL('image/jpeg', 0.95);

        // Preprocess contrast
        const img = document.createElement('img');
        img.src = rawDataUrl;
        img.onload = () => {
            const processedDataUrl = preprocessImageForOcr(img);
            const newPage: ScannedPage = {
                id: `page_${Date.now()}_${pages.length + 1}`,
                pageNumber: pages.length + 1,
                imageDataUrl: processedDataUrl,
                status: 'idle'
            };
            setPages(prev => [...prev, newPage]);
            toast.success(`Captured Page ${pages.length + 1}`);
        };
    };

    // File input fallback (for mobile camera picker or manual image selection)
    const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        Array.from(files).forEach((file, index) => {
            const reader = new FileReader();
            reader.onload = (event) => {
                const rawDataUrl = event.target?.result as string;
                if (!rawDataUrl) return;

                const img = document.createElement('img');
                img.src = rawDataUrl;
                img.onload = () => {
                    const processedDataUrl = preprocessImageForOcr(img);
                    const newPage: ScannedPage = {
                        id: `page_${Date.now()}_${index}`,
                        pageNumber: pages.length + index + 1,
                        imageDataUrl: processedDataUrl,
                        status: 'idle'
                    };
                    setPages(prev => [...prev, newPage]);
                };
            };
            reader.readAsDataURL(file);
        });
        toast.success(`Added ${files.length} photo(s)`);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleDeletePage = (id: string) => {
        setPages(prev => prev.filter(p => p.id !== id).map((p, idx) => ({ ...p, pageNumber: idx + 1 })));
    };

    // Run OCR across all captured pages
    const handleProcessAllPages = async () => {
        if (pages.length === 0) {
            toast.error('Please snap or upload at least one page first.');
            return;
        }

        setIsProcessing(true);
        const processedPages: ScannedPage[] = [...pages];

        try {
            for (let i = 0; i < processedPages.length; i++) {
                setProcessingStep(`Transcribing Page ${i + 1} of ${processedPages.length} with Gemini Vision...`);
                processedPages[i].status = 'processing';
                setPages([...processedPages]);

                const text = await extractTextFromImage(processedPages[i].imageDataUrl);
                processedPages[i].extractedText = text;
                processedPages[i].status = 'done';
                setPages([...processedPages]);
            }

            setProcessingStep('Stitching contract sections...');
            const fullContract = stitchMultiPageOcr(processedPages);

            if (!fullContract.trim()) {
                throw new Error('OCR returned empty text. Please try taking a clearer photo.');
            }

            toast.success(`Successfully transcribed ${processedPages.length} page(s)!`);
            onOcrComplete(fullContract, `Scanned_Contract_${Date.now().toString().slice(-4)}.txt`);
            onClose();
        } catch (error: any) {
            console.error('OCR Processing error:', error);
            toast.error(error.message || 'Failed to process document photos.');
        } finally {
            setIsProcessing(false);
            setProcessingStep('');
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Mobile Camera OCR Scanner" size="xl">
            <div className="space-y-4">
                {/* Viewfinder or Fallback Card */}
                <div className="relative aspect-video bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 flex items-center justify-center shadow-inner">
                    {cameraActive ? (
                        <>
                            <video
                                ref={videoRef}
                                autoPlay
                                playsInline
                                muted
                                className="w-full h-full object-cover"
                            />
                            {/* Document Alignment Overlay Box */}
                            <div className="absolute inset-8 border-2 border-dashed border-indigo-400/60 rounded-xl pointer-events-none flex flex-col justify-between p-3">
                                <div className="text-[11px] font-mono text-indigo-300 bg-indigo-950/80 px-2 py-0.5 rounded self-start border border-indigo-500/30">
                                    Align Physical Document Inside Frame
                                </div>
                                <div className="text-[10px] text-slate-400 text-center">
                                    Ensure adequate lighting & tap Snap to capture
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="text-center p-6 space-y-3">
                            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mx-auto border border-indigo-500/20">
                                <Camera className="w-6 h-6" />
                            </div>
                            <div className="space-y-1">
                                <p className="text-sm font-bold text-white">
                                    Physical Document Capture
                                </p>
                                <p className="text-xs text-slate-400 max-w-sm">
                                    {cameraError || 'Use your device camera or select photos of each physical contract page.'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs inline-flex items-center gap-2 shadow-lg shadow-indigo-600/20"
                            >
                                <Image className="w-4 h-4" />
                                <span>Take Photo / Choose Image</span>
                            </button>
                        </div>
                    )}
                </div>

                {/* Hidden File Input for Native / Gallery fallback */}
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    multiple
                    className="hidden"
                    onChange={handleFileSelected}
                />

                {/* Shutter & File Actions */}
                <div className="flex items-center justify-between px-2">
                    <div className="flex items-center gap-2">
                        {cameraActive && (
                            <button
                                type="button"
                                onClick={handleCaptureFrame}
                                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-indigo-600/20"
                            >
                                <Camera className="w-4 h-4" />
                                <span>Snap Page ({pages.length + 1})</span>
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-2 border border-slate-700"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Add Photo From Device</span>
                        </button>
                    </div>

                    <span className="text-xs font-mono text-slate-400">
                        {pages.length} page{pages.length === 1 ? '' : 's'} queued
                    </span>
                </div>

                {/* Multi-Page Gallery Tray */}
                {pages.length > 0 && (
                    <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                            <span>Captured Document Pages</span>
                            <span className="text-[11px] text-slate-400">Order: Top to Bottom</span>
                        </div>
                        <div className="flex items-center gap-3 overflow-x-auto pb-1">
                            {pages.map((p) => (
                                <div
                                    key={p.id}
                                    className="relative group shrink-0 w-24 aspect-[3/4] rounded-xl overflow-hidden border border-slate-700 bg-black shadow-md"
                                >
                                    <img
                                        src={p.imageDataUrl}
                                        alt={`Page ${p.pageNumber}`}
                                        className="w-full h-full object-cover"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-between p-1.5">
                                        <button
                                            type="button"
                                            onClick={() => handleDeletePage(p.id)}
                                            className="self-end p-1 rounded-md bg-red-600/80 text-white hover:bg-red-600 transition-colors"
                                            title="Remove Page"
                                        >
                                            <Trash2 className="w-3 h-3" />
                                        </button>
                                        <span className="text-[10px] font-mono font-bold text-white bg-slate-900/90 px-1.5 py-0.5 rounded self-start">
                                            Page {p.pageNumber}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Progress Spinner */}
                {isProcessing && (
                    <div className="p-3.5 rounded-xl bg-indigo-950/40 border border-indigo-500/30 flex items-center gap-3">
                        <Loader2 className="w-5 h-5 text-indigo-400 animate-spin shrink-0" />
                        <div className="text-xs text-indigo-200">
                            <span className="font-bold block">Processing Optical Character Recognition</span>
                            <span className="text-[11px] text-slate-400">{processingStep}</span>
                        </div>
                    </div>
                )}

                {/* Final Audit Action */}
                <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl text-slate-400 hover:text-white text-xs font-semibold"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleProcessAllPages}
                        disabled={pages.length === 0 || isProcessing}
                        className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/20"
                    >
                        {isProcessing ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Transcribing Document...</span>
                            </>
                        ) : (
                            <>
                                <Sparkles className="w-4 h-4" />
                                <span>Run OCR & Audit Contract</span>
                                <ArrowRight className="w-4 h-4" />
                            </>
                        )}
                    </button>
                </div>
            </div>
        </Modal>
    );
};
