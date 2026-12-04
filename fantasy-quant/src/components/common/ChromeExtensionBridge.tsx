'use client';

import React, { useState, useEffect } from 'react';
import { Zap, CheckCircle2, Download, ExternalLink } from 'lucide-react';

interface ChromeExtensionBridgeProps {
  platform: 'draftkings' | 'fanduel';
  lineupCount: number;
}

export function ChromeExtensionBridge({ platform, lineupCount }: ChromeExtensionBridgeProps) {
  const [hasExtension, setHasExtension] = useState<boolean>(false);
  const [injected, setInjected] = useState<boolean>(false);

  useEffect(() => {
    // Check if extension data attribute is present on html/body
    const checkExt = () => {
      if (document.documentElement.getAttribute('data-fantasyquant-extension') === 'installed') {
        setHasExtension(true);
      }
    };

    checkExt();

    // Listen for extension pong
    const handlePong = (e: MessageEvent) => {
      if (e.data?.type === 'FQ_EXTENSION_PONG') {
        setHasExtension(true);
      }
    };

    window.addEventListener('message', handlePong);
    window.postMessage({ type: 'FQ_EXTENSION_PING' }, '*');

    return () => window.removeEventListener('message', handlePong);
  }, []);

  const handleInject = async () => {
    let csvText = '';
    try {
      const res = await fetch(`/api/dfs-export?site=${platform}&count=${lineupCount}`);
      if (res.ok) csvText = await res.text();
    } catch {
      // fallback without csvText
    }
    window.postMessage(
      {
        type: 'FQ_INJECT_DFS_LINEUPS',
        platform,
        count: lineupCount,
        csvText,
      },
      '*'
    );
    setInjected(true);
    setTimeout(() => setInjected(false), 3000);
  };

  if (!hasExtension) {
    return (
      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300 font-mono bg-slate-950/60 px-3 py-1.5 rounded-lg border border-slate-800">
        <span>MV3 Companion (DK / FD / Underdog / PrizePicks / Sleeper)</span>
        <a
          href="/downloads/fantasyquant-chrome-extension.zip"
          download
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 font-bold transition-colors shrink-0"
        >
          <Download className="w-3 h-3" /> Get .zip
        </a>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={handleInject}
      className="py-2.5 px-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs rounded-lg flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/20 active:scale-95"
    >
      {injected ? (
        <>
          <CheckCircle2 className="w-4 h-4" />
          {lineupCount} Lineups Injected to {platform.toUpperCase()}!
        </>
      ) : (
        <>
          <Zap className="w-4 h-4 fill-slate-950" />
          1-Click Auto-Inject to {platform === 'draftkings' ? 'DraftKings' : 'FanDuel'}
        </>
      )}
    </button>
  );
}
