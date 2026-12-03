'use client';

import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export function QuantLoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading quantitative telemetry" className="space-y-4 my-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="h-32 rounded-2xl bg-slate-900/80 border border-slate-800 p-5 animate-pulse flex flex-col justify-between"
          >
            <div className="h-3 w-28 bg-slate-800 rounded" />
            <div className="h-6 w-20 bg-slate-800 rounded" />
            <div className="h-2.5 w-full bg-slate-800/70 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function QuantErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="my-4 p-4 rounded-2xl bg-red-950/40 border border-red-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
    >
      <div className="flex items-center gap-2.5 text-red-200">
        <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600/80 hover:bg-red-500 text-white font-bold transition-colors shrink-0 self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </button>
      )}
    </div>
  );
}
