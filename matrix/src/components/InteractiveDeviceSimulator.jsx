import React, { useState } from 'react';
import { Smartphone, Download, Apple, Globe } from 'lucide-react';

export default function InteractiveDeviceSimulator() {
    const [deviceType, setDeviceType] = useState('iphone16'); // 'iphone16' | 'pixel9' | 'ipad' | 'desktop'
    const [previewUrl, setPreviewUrl] = useState('/');
    const [useLiveIframe, setUseLiveIframe] = useState(true);
    const [exportNotice, setExportNotice] = useState(null);

    const devices = {
        iphone16: {
            name: 'iPhone 16 Pro Max',
            screen: '430 x 932 px',
            ratio: '6.9" Super Retina XDR',
            hasDynamicIsland: true,
            frameClass: 'max-w-[260px] aspect-[9/19] rounded-[36px]',
            width: 1290,
            height: 2796,
        },
        pixel9: {
            name: 'Google Pixel 9 Pro',
            screen: '412 x 915 px',
            ratio: '6.7" OLED 120Hz',
            hasDynamicIsland: false,
            frameClass: 'max-w-[260px] aspect-[9/19] rounded-[28px]',
            width: 1080,
            height: 2400,
        },
        ipad: {
            name: 'iPad Pro 13" (M4)',
            screen: '1024 x 1366 px',
            ratio: 'Liquid Retina XDR',
            hasDynamicIsland: false,
            frameClass: 'max-w-[330px] aspect-[3/4] rounded-[24px]',
            width: 2048,
            height: 2732,
        },
        desktop: {
            name: 'MacBook Pro 16"',
            screen: '1728 x 1117 px',
            ratio: 'Liquid Retina M3 Max',
            hasDynamicIsland: false,
            frameClass: 'max-w-[460px] aspect-[16/10] rounded-xl',
            width: 1728,
            height: 1117,
        },
    };

    const currentDevice = devices[deviceType];

    const handleExportScreenshots = () => {
        const canvas = document.createElement('canvas');
        canvas.width = currentDevice.width;
        canvas.height = currentDevice.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(1, '#020617');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = `bold ${Math.round(canvas.width * 0.05)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('Matrix Autonomous Lab', canvas.width / 2, canvas.height * 0.14);

        ctx.fillStyle = '#38bdf8';
        ctx.font = `${Math.round(canvas.width * 0.03)}px monospace`;
        ctx.fillText(`${currentDevice.name} • ${currentDevice.width}x${currentDevice.height}`, canvas.width / 2, canvas.height * 0.2);

        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 6;
        ctx.strokeRect(canvas.width * 0.08, canvas.height * 0.25, canvas.width * 0.84, canvas.height * 0.65);

        ctx.fillStyle = '#94a3b8';
        ctx.font = `${Math.round(canvas.width * 0.025)}px monospace`;
        ctx.fillText(`Preview Route: ${previewUrl}`, canvas.width / 2, canvas.height * 0.55);

        const url = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = url;
        a.download = `store-asset-${deviceType}-${currentDevice.width}x${currentDevice.height}.png`;
        a.click();

        setExportNotice(`Exported ${currentDevice.width}x${currentDevice.height} PNG for ${currentDevice.name}`);
        setTimeout(() => setExportNotice(null), 3500);
    };

    return (
        <div className="w-full h-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                        <Smartphone size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100">Interactive Multi-Device Simulator</h3>
                        <p className="text-[11px] text-slate-400">Live Responsive Iframe Viewports &amp; PNG Store Asset Exporter</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <div className="flex bg-slate-800/80 p-0.5 rounded-lg border border-slate-700 text-xs">
                        <button
                            onClick={() => setDeviceType('iphone16')}
                            className={`px-2.5 py-1 rounded font-medium flex items-center gap-1 transition-all ${deviceType === 'iphone16' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                        >
                            <Apple size={11} /> iPhone
                        </button>
                        <button
                            onClick={() => setDeviceType('pixel9')}
                            className={`px-2.5 py-1 rounded font-medium transition-all ${deviceType === 'pixel9' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                        >
                            Pixel 9
                        </button>
                        <button
                            onClick={() => setDeviceType('ipad')}
                            className={`px-2.5 py-1 rounded font-medium transition-all ${deviceType === 'ipad' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                        >
                            iPad
                        </button>
                        <button
                            onClick={() => setDeviceType('desktop')}
                            className={`px-2.5 py-1 rounded font-medium transition-all ${deviceType === 'desktop' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                        >
                            Desktop
                        </button>
                    </div>

                    <button
                        onClick={handleExportScreenshots}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 transition-colors shadow-lg shadow-indigo-500/20"
                    >
                        <Download size={12} />
                        Export PNG ({currentDevice.width}x{currentDevice.height})
                    </button>
                </div>
            </div>

            <div className="px-5 py-2 bg-slate-900/50 border-b border-slate-800 flex flex-wrap items-center gap-3 text-xs">
                <Globe size={13} className="text-indigo-400" />
                <input
                    type="text"
                    value={previewUrl}
                    onChange={(e) => setPreviewUrl(e.target.value)}
                    placeholder="Route or URL (e.g. / or /pricing)"
                    className="flex-1 bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                />
                <button
                    onClick={() => setUseLiveIframe((v) => !v)}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px]"
                >
                    {useLiveIframe ? 'Live Iframe: ON' : 'Live Iframe: OFF'}
                </button>
                <span className="font-mono text-[11px] text-slate-400">{currentDevice.screen}</span>
            </div>

            <div className="flex-1 bg-[#07090e] p-5 flex flex-col items-center justify-center relative overflow-auto">
                {exportNotice && (
                    <div className="mb-3 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-xs text-emerald-400">
                        {exportNotice}
                    </div>
                )}

                <div className={`relative border-4 border-slate-800 bg-slate-950 shadow-2xl p-2 flex flex-col items-center w-full overflow-hidden transition-all duration-300 ${currentDevice.frameClass}`}>
                    {currentDevice.hasDynamicIsland && (
                        <div className="w-20 h-4 bg-black rounded-full mb-1.5 flex items-center justify-between px-2 shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-900 border border-slate-800" />
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/80" />
                        </div>
                    )}

                    {useLiveIframe ? (
                        <iframe
                            title={`Simulator-${deviceType}`}
                            src={previewUrl || '/'}
                            className="w-full flex-1 rounded-2xl bg-white border-0"
                        />
                    ) : (
                        <div className="w-full flex-1 rounded-2xl bg-slate-900 flex flex-col items-center justify-center p-4 text-center">
                            <p className="text-xs font-bold text-slate-200">{currentDevice.name}</p>
                            <p className="text-[11px] text-slate-400 mt-1">{currentDevice.ratio}</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
