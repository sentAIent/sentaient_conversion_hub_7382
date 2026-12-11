'use client';

import React from 'react';

interface HistoricalSparklineProps {
  values: number[];
  slope?: number;
  width?: number;
  height?: number;
  positiveIsGood?: boolean;
}

export function HistoricalSparkline({
  values,
  slope,
  width = 76,
  height = 22,
  positiveIsGood = true,
}: HistoricalSparklineProps) {
  if (!values || values.length < 2) {
    return <span className="text-[10px] font-mono text-slate-500">—</span>;
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = 2;

  const coords = values.map((val, idx) => {
    const x = pad + (idx / (values.length - 1)) * (width - pad * 2);
    const y = height - pad - ((val - min) / span) * (height - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const delta = values[values.length - 1] - values[0];
  const effectiveSlope = slope ?? delta;
  const isUp = effectiveSlope >= 0;
  const isFavorable = positiveIsGood ? isUp : !isUp;
  const strokeColor =
    Math.abs(effectiveSlope) < 1e-4
      ? '#94a3b8'
      : isFavorable
        ? '#34d399'
        : '#fb7185';

  return (
    <div className="inline-flex items-center gap-1.5">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="overflow-visible"
        aria-label="12-week historical sparkline"
      >
        <polyline
          fill="none"
          stroke={strokeColor}
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          points={coords.join(' ')}
        />
        {coords.length > 0 && (
          <circle
            cx={coords[coords.length - 1].split(',')[0]}
            cy={coords[coords.length - 1].split(',')[1]}
            r={2.2}
            fill={strokeColor}
          />
        )}
      </svg>
      <span
        className={`text-[10px] font-mono font-bold ${
          Math.abs(effectiveSlope) < 1e-4
            ? 'text-slate-400'
            : isFavorable
              ? 'text-emerald-400'
              : 'text-rose-400'
        }`}
      >
        {isUp ? '▲' : '▼'}
      </span>
    </div>
  );
}
