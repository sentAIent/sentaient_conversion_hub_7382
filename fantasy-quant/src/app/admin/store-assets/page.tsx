'use client';

import React, { useState } from 'react';
import {
  Smartphone,
  Download,
} from 'lucide-react';
import GlobalNavbar from '@/components/GlobalNavbar';

interface ScreenshotFrame {
  id: string;
  tagline: string;
  headline: string;
  subtitle: string;
  accentColor: string;
  metrics: { label: string; value: string }[];
}

const FRAMES: ScreenshotFrame[] = [
  {
    id: 'f1',
    tagline: 'NEXT-GEN KINEMATICS',
    headline: '10Hz RFID Telemetry & Burst Vectors',
    subtitle: 'Sub-second scrubbers tracking route speed, acceleration, and catch-point separation.',
    accentColor: 'from-cyan-500 to-blue-600',
    metrics: [
      { label: 'Burst Velocity', value: '21.4 mph' },
      { label: 'Separation', value: '3.8 yds' },
      { label: 'Sample Rate', value: '10 Hz' },
    ],
  },
  {
    id: 'f2',
    tagline: 'CRITICAL TOUCH CASCADES',
    headline: 'Sunday 90-Min Inactive War Room',
    subtitle: 'Official NFL inactive cascades route vacated touches to backups with 1-click swaps.',
    accentColor: 'from-red-500 to-amber-600',
    metrics: [
      { label: 'Lock Window', value: '42:15' },
      { label: 'Touch Delta', value: '+14.0' },
      { label: 'Proj Surge', value: '+11.8 pts' },
    ],
  },
  {
    id: 'f3',
    tagline: 'CORRELATED TOURNAMENTS',
    headline: '1-Click DFS & Pick\'em Optimizer',
    subtitle: 'Push 150-max DraftKings, FanDuel & Underdog slips with Student-t copula tail boosts.',
    accentColor: 'from-emerald-500 to-teal-600',
    metrics: [
      { label: 'Lineups', value: '150 MME' },
      { label: 'Payout', value: '20.0x' },
      { label: 'Edge', value: '+24.5% EV' },
    ],
  },
  {
    id: 'f4',
    tagline: 'INSTITUTIONAL TERMINAL',
    headline: 'Sub-Second Odds & Steam Radar',
    subtitle: 'Real-time devigged fair value and Reverse Line Movement (RLM) velocity alerts.',
    accentColor: 'from-purple-500 to-indigo-600',
    metrics: [
      { label: 'Latency', value: '12ms' },
      { label: 'Fair Odds', value: '-128' },
      { label: 'Kelly Stake', value: '$240' },
    ],
  },
];

const DEVICE_SPECS = {
  'iphone-6.7': {
    label: 'iPhone 6.7" Pro Max',
    resolution: '1290 × 2796',
    aspectClass: 'aspect-[9/19.5]',
    gridClass: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
    svgWidth: 1290,
    svgHeight: 2796,
  },
  'iphone-6.1': {
    label: 'iPhone 6.1" Pro',
    resolution: '1179 × 2556',
    aspectClass: 'aspect-[9/19]',
    gridClass: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
    svgWidth: 1179,
    svgHeight: 2556,
  },
  ipad: {
    label: 'iPad Pro 13"',
    resolution: '2064 × 2752',
    aspectClass: 'aspect-[3/4]',
    gridClass: 'grid-cols-1 md:grid-cols-2',
    svgWidth: 2064,
    svgHeight: 2752,
  },
} as const;

export default function StoreAssetsPage() {
  const [device, setDevice] = useState<'iphone-6.7' | 'iphone-6.1' | 'ipad'>('iphone-6.7');
  const spec = DEVICE_SPECS[device];

  const handleDownloadSvg = (frame: ScreenshotFrame) => {
    const { svgWidth, svgHeight } = spec;
    const escapedHeadline = frame.headline.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const escapedSubtitle = frame.subtitle.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}">
  <rect width="100%" height="100%" fill="#020617"/>
  <rect x="64" y="64" width="${svgWidth - 128}" height="${svgHeight - 128}" rx="48" fill="#0f172a" stroke="#1e293b" stroke-width="4"/>
  <text x="120" y="200" fill="#22d3ee" font-family="monospace" font-size="34" font-weight="bold">${frame.tagline}</text>
  <text x="120" y="300" fill="#ffffff" font-family="sans-serif" font-size="64" font-weight="900">${escapedHeadline}</text>
  <text x="120" y="390" fill="#94a3b8" font-family="sans-serif" font-size="36">${escapedSubtitle}</text>
  <rect x="120" y="520" width="${svgWidth - 240}" height="${svgHeight - 760}" rx="36" fill="#020617" stroke="#334155" stroke-width="3"/>
  ${frame.metrics
    .map(
      (m, idx) => `
  <text x="${180 + idx * 340}" y="660" fill="#64748b" font-family="monospace" font-size="28">${m.label.toUpperCase()}</text>
  <text x="${180 + idx * 340}" y="730" fill="#34d399" font-family="monospace" font-size="52" font-weight="bold">${m.value}</text>`
    )
    .join('')}
  <text x="120" y="${svgHeight - 120}" fill="#64748b" font-family="monospace" font-size="30">FantasyQuant · ${spec.label} (${spec.resolution})</text>
</svg>`;

    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fantasyquant_${device}_${frame.id}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 md:pb-10 font-sans">
      <GlobalNavbar />
      <div className="max-w-7xl mx-auto p-6 lg:p-10 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 flex items-center gap-1.5">
                <Smartphone className="w-3 h-3 text-cyan-400" />
                APP STORE &amp; GOOGLE PLAY ASSETS
              </span>
              <span className="text-xs text-slate-500 font-mono">
                Active Target: {spec.label} ({spec.resolution})
              </span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">
              App Store Screenshot Marketing Generator
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Production-ready App Store and Google Play promotional cards showcasing Fantasy Quant&apos;s institutional dark-mode terminal.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 p-1.5 rounded-xl">
            <button
              type="button"
              onClick={() => setDevice('iphone-6.7')}
              className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all ${
                device === 'iphone-6.7'
                  ? 'bg-cyan-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              iPhone 6.7&quot; (Pro Max)
            </button>
            <button
              type="button"
              onClick={() => setDevice('iphone-6.1')}
              className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all ${
                device === 'iphone-6.1'
                  ? 'bg-cyan-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              iPhone 6.1&quot; (Pro)
            </button>
            <button
              type="button"
              onClick={() => setDevice('ipad')}
              className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all ${
                device === 'ipad'
                  ? 'bg-cyan-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              iPad Pro 13&quot;
            </button>
          </div>
        </div>

        {/* Screenshot Frames Grid */}
        <div className={`grid ${spec.gridClass} gap-6`}>
          {FRAMES.map((frame, index) => (
            <div
              key={frame.id}
              className={`bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl flex flex-col justify-between relative overflow-hidden group hover:border-slate-700 transition-all ${spec.aspectClass}`}
            >
              <div
                className={`absolute -top-20 -right-20 w-52 h-52 bg-gradient-to-br ${frame.accentColor} opacity-20 blur-3xl pointer-events-none`}
              />

              <div className="space-y-3 z-10">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black tracking-widest text-cyan-400 font-mono">
                    {frame.tagline}
                  </span>
                  <span className="text-[10px] font-mono text-slate-600 font-bold">
                    0{index + 1}
                  </span>
                </div>

                <h3 className="text-xl font-black text-white leading-tight">
                  {frame.headline}
                </h3>

                <p className="text-xs text-slate-400 leading-snug">
                  {frame.subtitle}
                </p>
              </div>

              <div className="my-auto z-10 bg-slate-950/90 border border-slate-800/80 rounded-2xl p-4 shadow-xl space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-[10px] font-mono text-slate-300 font-bold">LIVE TELEMETRY</span>
                  </div>
                  <span className="text-[9px] font-mono text-cyan-400">{spec.resolution}</span>
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-center font-mono">
                  {frame.metrics.map(m => (
                    <div key={m.label} className="p-1.5 bg-slate-900 rounded-lg border border-slate-800/60">
                      <div className="text-[8px] text-slate-500 uppercase">{m.label}</div>
                      <div className="text-xs font-black text-white mt-0.5">{m.value}</div>
                    </div>
                  ))}
                </div>

                <div className="h-10 bg-slate-900/60 rounded-lg border border-slate-800/40 p-2 flex items-end gap-1 justify-around">
                  <div className="w-1.5 bg-cyan-500 rounded-t h-4" />
                  <div className="w-1.5 bg-cyan-400 rounded-t h-6" />
                  <div className="w-1.5 bg-emerald-400 rounded-t h-8" />
                  <div className="w-1.5 bg-emerald-500 rounded-t h-5" />
                  <div className="w-1.5 bg-purple-500 rounded-t h-7" />
                  <div className="w-1.5 bg-purple-400 rounded-t h-3" />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-500 font-mono z-10">
                <span>{spec.label}</span>
                <button
                  type="button"
                  onClick={() => handleDownloadSvg(frame)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-bold transition-colors"
                >
                  <Download className="w-3 h-3" /> Export SVG
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
