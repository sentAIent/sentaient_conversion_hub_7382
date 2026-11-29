import React, { useState, useRef } from 'react';
import { Box, Upload, Zap, Download, AlertCircle } from 'lucide-react';
import { gltfOptimizer } from '../services/GLTFOptimizer';

export default function AssetOptimizer3D() {
    const [status, setStatus] = useState('idle'); // idle, optimizing, complete, error
    const [stats, setStats] = useState(null);
    const [errorMsg, setErrorMsg] = useState(null);
    const [downloadUrl, setDownloadUrl] = useState(null);
    const [fileName, setFileName] = useState('');
    const fileInputRef = useRef(null);

    const handleFileSelected = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setStatus('optimizing');
        setErrorMsg(null);
        setFileName(file.name);

        try {
            const arrayBuffer = await file.arrayBuffer();
            const optimizedBuffer = await gltfOptimizer.optimizeModelBuffer(arrayBuffer);

            const originalKb = arrayBuffer.byteLength / 1024;
            const newKb = optimizedBuffer.byteLength / 1024;
            const reductionPct = originalKb > 0 ? Math.max(0, ((originalKb - newKb) / originalKb) * 100) : 0;

            if (downloadUrl) URL.revokeObjectURL(downloadUrl);
            const blob = new Blob([optimizedBuffer], { type: 'model/gltf-binary' });
            const url = URL.createObjectURL(blob);
            setDownloadUrl(url);

            setStats({
                originalSize: originalKb >= 1024 ? `${(originalKb / 1024).toFixed(2)} MB` : `${originalKb.toFixed(1)} KB`,
                newSize: newKb >= 1024 ? `${(newKb / 1024).toFixed(2)} MB` : `${newKb.toFixed(1)} KB`,
                reduction: `${reductionPct.toFixed(1)}%`,
                bytesSaved: `${Math.max(0, Math.round(originalKb - newKb))} KB saved`,
            });
            setStatus('complete');
        } catch (err) {
            setErrorMsg(err?.message || 'Failed to parse or optimize 3D binary. Ensure a valid .glb file is selected.');
            setStatus('error');
        }
    };

    const handleDownload = () => {
        if (!downloadUrl) return;
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = fileName ? fileName.replace(/\.(glb|gltf)$/i, '.optimized.glb') : 'model.optimized.glb';
        a.click();
    };

    return (
        <div className="w-full h-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200">
            <input
                ref={fileInputRef}
                type="file"
                accept=".glb,.gltf"
                className="hidden"
                onChange={handleFileSelected}
            />

            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-800 bg-slate-900 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Box size={18} className="text-amber-400" />
                    <h3 className="font-bold text-sm">glTF-Transform 3D Optimizer</h3>
                </div>
                <span className="text-[10px] font-mono bg-amber-500/10 text-amber-400 px-2 py-1 rounded border border-amber-500/20">
                    Real In-Browser glTF-Transform
                </span>
            </div>

            {/* Content Area */}
            <div className="flex-1 p-5 flex flex-col gap-4 bg-[#0b0c10]">
                <p className="text-xs text-slate-400 leading-relaxed">
                    Select a real <code>.glb</code> 3D model to run <code>weld</code>, <code>dedup</code>, and <code>center</code> geometry compression directly in the browser via <code>@gltf-transform/core</code>.
                </p>

                {status === 'idle' && (
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="flex-1 border-2 border-dashed border-slate-700 hover:border-amber-500/50 bg-slate-900/50 rounded-xl flex flex-col items-center justify-center gap-3 transition-colors group"
                    >
                        <div className="p-3 bg-slate-800 group-hover:bg-amber-500/20 rounded-full transition-colors">
                            <Upload size={24} className="text-slate-400 group-hover:text-amber-400 transition-colors" />
                        </div>
                        <div className="text-center">
                            <p className="text-sm font-semibold text-slate-300">Click to select a .GLB 3D Model</p>
                            <p className="text-xs text-slate-500 mt-1">Runs real @gltf-transform/core binary compression locally</p>
                        </div>
                    </button>
                )}

                {status === 'optimizing' && (
                    <div className="flex-1 border border-slate-800 bg-slate-900/50 rounded-xl flex flex-col items-center justify-center gap-4">
                        <Zap size={32} className="text-amber-400 animate-pulse" />
                        <div className="text-center space-y-2">
                            <p className="text-sm font-semibold text-amber-400">Optimizing {fileName}...</p>
                            <p className="text-xs font-mono text-slate-500">Running weld, dedup &amp; center transforms</p>
                        </div>
                    </div>
                )}

                {status === 'error' && (
                    <div className="flex-1 border border-red-500/30 bg-red-500/10 rounded-xl p-5 flex flex-col items-center justify-center text-center gap-3">
                        <AlertCircle size={28} className="text-red-400" />
                        <p className="text-xs text-red-300">{errorMsg}</p>
                        <button
                            onClick={() => setStatus('idle')}
                            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                        >
                            Try Another File
                        </button>
                    </div>
                )}

                {status === 'complete' && stats && (
                    <div className="flex-1 flex flex-col gap-4">
                        <div className="text-xs font-mono text-slate-400 truncate">File: {fileName}</div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col items-center justify-center text-center">
                                <span className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Original</span>
                                <span className="text-xl font-mono text-slate-300 line-through opacity-50">{stats.originalSize}</span>
                            </div>
                            <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl flex flex-col items-center justify-center text-center">
                                <span className="text-[10px] text-amber-400 uppercase tracking-wider mb-1">Optimized</span>
                                <span className="text-xl font-mono text-amber-400 font-bold">{stats.newSize}</span>
                            </div>
                        </div>

                        <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl space-y-2 text-xs font-mono">
                            <div className="flex justify-between">
                                <span className="text-slate-500">Reduction:</span>
                                <span className="text-emerald-400 font-bold">{stats.reduction}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Delta:</span>
                                <span className="text-slate-300">{stats.bytesSaved}</span>
                            </div>
                        </div>

                        <div className="flex gap-2 mt-auto">
                            <button
                                onClick={handleDownload}
                                className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 text-xs transition-colors"
                            >
                                <Download size={14} /> Download Optimized .GLB
                            </button>
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 rounded-xl text-xs transition-colors"
                            >
                                New File
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
