import React, { useState } from 'react';
import { Smartphone, Tablet, Monitor, QrCode, Download, RotateCw, Sparkles, CheckCircle2, Apple, Globe } from 'lucide-react';

export default function InteractiveDeviceSimulator() {
    const [deviceType, setDeviceType] = useState('iphone16'); // 'iphone16' | 'pixel9' | 'ipad' | 'desktop'
    const [orientation, setOrientation] = useState('portrait');
    const [isGeneratingScreenshots, setIsGeneratingScreenshots] = useState(false);
    const [screenshotsReady, setScreenshotsReady] = useState(false);

    const devices = {
        iphone16: { name: 'iPhone 16 Pro Max', screen: '430 x 932 px', ratio: '6.9" Super Retina XDR', hasDynamicIsland: true },
        pixel9: { name: 'Google Pixel 9 Pro', screen: '412 x 915 px', ratio: '6.7" OLED 120Hz', hasDynamicIsland: false },
        ipad: { name: 'iPad Pro 13" (M4)', screen: '1024 x 1366 px', ratio: 'Liquid Retina XDR', hasDynamicIsland: false },
        desktop: { name: 'MacBook Pro 16"', screen: '1728 x 1117 px', ratio: 'Liquid Retina M3 Max', hasDynamicIsland: false }
    };

    const currentDevice = devices[deviceType];

    const handleExportScreenshots = () => {
        setIsGeneratingScreenshots(true);
        setTimeout(() => {
            setIsGeneratingScreenshots(false);
            setScreenshotsReady(true);
            setTimeout(() => setScreenshotsReady(false), 4000);
        }, 1800);
    };

    return (
        <div className="w-full h-full flex flex-col bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden font-sans text-slate-200 shadow-2xl">
            {/* Header */}
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                        <Smartphone size={16} />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                            Interactive Multi-Device Simulator
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                                Dynamic Island & QR Sync
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-400">Real-Time Responsive Viewports • Automated App Store Screenshot Exporter</p>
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
                        disabled={isGeneratingScreenshots}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 transition-colors shadow-lg shadow-indigo-500/20"
                    >
                        <Download size={12} />
                        {isGeneratingScreenshots ? 'Capturing...' : 'Export Store Assets'}
                    </button>
                </div>
            </div>

            {/* Content Area */}
            <div className="flex flex-1 overflow-hidden">
                {/* Left: Device Simulator Canvas */}
                <div className="flex-1 bg-[#07090e] p-6 flex items-center justify-center relative overflow-hidden">
                    {/* Device Frame */}
                    <div className="relative border-4 border-slate-800 bg-slate-950 rounded-[38px] shadow-2xl p-2.5 flex flex-col items-center max-w-[280px] w-full aspect-[9/19] overflow-hidden">
                        {/* Dynamic Island on iPhone */}
                        {currentDevice.hasDynamicIsland && (
                            <div className="w-20 h-5 bg-black rounded-full mb-2 flex items-center justify-between px-2 text-[8px] font-mono text-slate-500">
                                <span className="w-2 h-2 rounded-full bg-slate-900 border border-slate-800" />
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/80" />
                            </div>
                        )}

                        {/* Simulated Storefront Content inside Device */}
                        <div className="flex-1 w-full bg-slate-900 rounded-[24px] overflow-hidden flex flex-col p-3 space-y-2 text-[10px]">
                            <div className="flex justify-between items-center text-slate-400 text-[8px] font-mono">
                                <span>9:41</span>
                                <span>5G • 100%</span>
                            </div>

                            <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                                <span className="text-[8px] font-bold text-indigo-400 uppercase">Sentaient Concierge</span>
                                <p className="font-bold text-slate-100 text-[10px]">Tuscan Weekender Duffle</p>
                                <p className="text-[9px] text-slate-400">$1,450.00 • In Stock</p>
                            </div>

                            <div className="flex-1 bg-slate-950/60 rounded-xl border border-slate-800/80 p-2 flex flex-col justify-end space-y-2">
                                <button className="w-full py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[9px] flex items-center justify-center gap-1 shadow">
                                    <Apple size={9} /> Pay with Apple Pay
                                </button>
                                <span className="text-[7px] text-center text-slate-500 block">Instant StoreKit 2 Express Checkout</span>
                            </div>
                        </div>

                        {/* Home indicator bar */}
                        <div className="w-28 h-1 bg-slate-700 rounded-full mt-2" />
                    </div>
                </div>

                {/* Right: Consumer Device Sync & QR Codes */}
                <div className="w-72 border-l border-slate-800 bg-slate-900/40 p-5 flex flex-col justify-between overflow-y-auto">
                    <div className="space-y-4">
                        <div>
                            <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-wider">Device Hardware Profile</span>
                            <h4 className="text-sm font-bold text-slate-100 mt-0.5">{currentDevice.name}</h4>
                            <p className="text-[11px] text-slate-400">{currentDevice.screen} • {currentDevice.ratio}</p>
                        </div>

                        {/* QR Code for Instant Physical Phone Testing */}
                        <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2.5 text-center">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Live Camera QR Sync</span>
                            <div className="w-28 h-28 mx-auto bg-white p-2 rounded-lg flex items-center justify-center shadow-inner">
                                <QrCode size={92} className="text-slate-950" />
                            </div>
                            <p className="text-[10px] text-slate-400 leading-tight">
                                Scan with your physical phone camera to run live app on iOS / Android.
                            </p>
                        </div>

                        {screenshotsReady && (
                            <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-400 text-xs font-semibold flex items-center gap-1.5 animate-in fade-in">
                                <CheckCircle2 size={13} />
                                <span>3x Framed App Store Screenshots Ready</span>
                            </div>
                        )}
                    </div>

                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-[10px] text-slate-400">
                        <span className="flex items-center gap-1.5 text-indigo-300 font-semibold mb-1">
                            <Sparkles size={11} /> Consumer Zero-Code Preview
                        </span>
                        Changes rendered on this canvas sync instantly to connected mobile devices.
                    </div>
                </div>
            </div>
        </div>
    );
}
