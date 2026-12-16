'use client';

import React, { useMemo, useState } from 'react';
import { BarChart3, Clapperboard, Image as ImageIcon, Table2 } from 'lucide-react';
import {
  formatMetricValue,
  inferChartFromTable,
  parseRichMessageBlocks,
  type ConvoVisualAsset,
  type RichChartPayload,
  type RichTablePayload,
} from '@/lib/rich-visuals';

const CHART_PALETTE = ['#22d3ee', '#818cf8', '#34d399', '#f472b6', '#fbbf24', '#38bdf8'];

function renderInlineSpans(text: string, isLightTheme: boolean) {
  const tokens = String(text || '').split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return (
        <strong key={i} className={isLightTheme ? 'font-bold text-slate-900' : 'font-bold text-white'}>
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return (
        <code
          key={i}
          className={`px-1 py-0.5 rounded text-[11px] font-mono ${
            isLightTheme ? 'bg-slate-200/80 text-indigo-800' : 'bg-white/10 text-cyan-200'
          }`}
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

function SvgRichChart({
  chart,
  isLightTheme,
  onClipVisual,
}: {
  chart: RichChartPayload;
  isLightTheme: boolean;
  onClipVisual?: (asset: Partial<ConvoVisualAsset>) => void;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const data = chart?.data || [];
  const maxVal = Math.max(1e-6, ...data.map((d) => Math.abs(d.value)));

  return (
    <div
      data-testid="maya-rich-chart-card"
      className={`my-2 rounded-xl border p-2.5 ${
        isLightTheme
          ? 'bg-white border-slate-200 text-slate-900 shadow-sm'
          : 'bg-slate-950/80 border-cyan-400/25 text-slate-100'
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <BarChart3 className={`w-3.5 h-3.5 shrink-0 ${isLightTheme ? 'text-cyan-700' : 'text-cyan-300'}`} />
            <span className="text-xs font-bold truncate">{chart.title}</span>
          </div>
          {chart.subtitle && (
            <p className={`text-[10px] mt-0.5 ${isLightTheme ? 'text-slate-500' : 'text-slate-400'}`}>
              {chart.subtitle}
            </p>
          )}
        </div>
        {onClipVisual && (
          <button
            type="button"
            onClick={() => onClipVisual({ kind: 'chart', title: chart.title, payload: chart })}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer shrink-0 ${
              isLightTheme
                ? 'bg-cyan-50 text-cyan-800 hover:bg-cyan-100 border border-cyan-200'
                : 'bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 border border-cyan-400/30'
            }`}
          >
            <Clapperboard className="w-2.5 h-2.5" /> Clip Chart
          </button>
        )}
      </div>

      {chart.chartType === 'kpi' ? (
        <div className="grid grid-cols-2 gap-1.5">
          {data.slice(0, 4).map((d, idx) => (
            <div
              key={`${d.label}_${idx}`}
              className={`p-2 rounded-lg border ${
                isLightTheme ? 'bg-slate-50 border-slate-200' : 'bg-white/[0.04] border-white/10'
              }`}
            >
              <div className={`text-[10px] truncate ${isLightTheme ? 'text-slate-500' : 'text-slate-400'}`}>
                {d.label}
              </div>
              <div
                className="text-sm font-extrabold mt-0.5"
                style={{ color: d.color || CHART_PALETTE[idx % CHART_PALETTE.length] }}
              >
                {formatMetricValue(d.value, chart.unit)}
              </div>
              {d.delta && (
                <div className={`text-[10px] font-semibold ${d.delta.startsWith('-') ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {d.delta}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : chart.chartType === 'donut' ? (
        <div className="flex items-center gap-3">
          {(() => {
            const total = data.reduce((s, d) => s + Math.max(0.01, Math.abs(d.value)), 0);
            let offsetAcc = 0;
            const radius = 32;
            const circ = 2 * Math.PI * radius;
            return (
              <svg viewBox="0 0 90 90" className="w-20 h-20 shrink-0" role="img" aria-label={chart.title}>
                {data.map((d, idx) => {
                  const frac = Math.max(0.01, Math.abs(d.value)) / total;
                  const dash = frac * circ;
                  const seg = (
                    <circle
                      key={idx}
                      cx="45"
                      cy="45"
                      r={radius}
                      fill="transparent"
                      stroke={d.color || CHART_PALETTE[idx % CHART_PALETTE.length]}
                      strokeWidth="12"
                      strokeDasharray={`${dash} ${circ - dash}`}
                      strokeDashoffset={-offsetAcc}
                      transform="rotate(-90 45 45)"
                    />
                  );
                  offsetAcc += dash;
                  return seg;
                })}
                <text
                  x="45"
                  y="47"
                  textAnchor="middle"
                  className="text-[10px] font-bold"
                  fill={isLightTheme ? '#0f172a' : '#f8fafc'}
                >
                  {formatMetricValue(total, chart.unit)}
                </text>
              </svg>
            );
          })()}
          <div className="flex-1 min-w-0 space-y-1">
            {data.slice(0, 6).map((d, idx) => (
              <div key={idx} className="flex items-center justify-between text-[11px] gap-2">
                <span className="flex items-center gap-1.5 truncate">
                  <span
                    className="w-2 h-2 rounded-sm shrink-0"
                    style={{ backgroundColor: d.color || CHART_PALETTE[idx % CHART_PALETTE.length] }}
                  />
                  <span className="truncate">{d.label}</span>
                </span>
                <span className="font-mono font-semibold shrink-0">{formatMetricValue(d.value, chart.unit)}</span>
              </div>
            ))}
          </div>
        </div>
      ) : chart.chartType === 'line' ? (
        <div className="relative">
          <svg viewBox="0 0 300 120" className="w-full h-28 overflow-visible" role="img" aria-label={chart.title}>
            {[0.25, 0.5, 0.75].map((g) => (
              <line
                key={g}
                x1="12"
                x2="288"
                y1={14 + g * 78}
                y2={14 + g * 78}
                stroke={isLightTheme ? 'rgba(15,23,42,0.1)' : 'rgba(255,255,255,0.1)'}
                strokeDasharray="3 3"
              />
            ))}
            {data.length >= 2 && (
              <polyline
                fill="none"
                stroke="#22d3ee"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={data
                  .map((d, idx) => {
                    const x = 18 + (idx / Math.max(1, data.length - 1)) * 264;
                    const y = 92 - (Math.abs(d.value) / maxVal) * 74;
                    return `${x},${y}`;
                  })
                  .join(' ')}
              />
            )}
            {data.map((d, idx) => {
              const x = data.length <= 1 ? 150 : 18 + (idx / (data.length - 1)) * 264;
              const y = 92 - (Math.abs(d.value) / maxVal) * 74;
              return (
                <g
                  key={idx}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <circle cx={x} cy={y} r={hoveredIdx === idx ? 5.5 : 4} fill={d.color || CHART_PALETTE[idx % CHART_PALETTE.length]} />
                  <text
                    x={x}
                    y={112}
                    textAnchor="middle"
                    fill={isLightTheme ? '#475569' : '#94a3b8'}
                    fontSize="9"
                  >
                    {d.label.slice(0, 9)}
                  </text>
                  {(hoveredIdx === idx || data.length <= 5) && (
                    <text
                      x={x}
                      y={y - 7}
                      textAnchor="middle"
                      fill={isLightTheme ? '#0f172a' : '#f8fafc'}
                      fontSize="9.5"
                      fontWeight="700"
                    >
                      {formatMetricValue(d.value, chart.unit)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      ) : (
        <div className="space-y-1.5">
          {data.slice(0, 8).map((d, idx) => {
            const pct = Math.max(4, Math.round((Math.abs(d.value) / maxVal) * 100));
            return (
              <div
                key={`${d.label}_${idx}`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="space-y-0.5"
              >
                <div className="flex items-center justify-between text-[11px] gap-2">
                  <span className="truncate font-medium">{d.label}</span>
                  <span className="font-mono font-bold shrink-0">
                    {formatMetricValue(d.value, chart.unit)}
                    {d.delta ? <span className="ml-1 text-[10px] text-emerald-400">{d.delta}</span> : null}
                  </span>
                </div>
                <div className={`w-full h-2 rounded-full overflow-hidden ${isLightTheme ? 'bg-slate-100' : 'bg-white/10'}`}>
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: d.color || CHART_PALETTE[idx % CHART_PALETTE.length],
                      opacity: hoveredIdx === null || hoveredIdx === idx ? 1 : 0.65,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function RichTableCard({
  table,
  isLightTheme,
  onClipVisual,
}: {
  table: RichTablePayload;
  isLightTheme: boolean;
  onClipVisual?: (asset: Partial<ConvoVisualAsset>) => void;
}) {
  const derivedChart = useMemo(() => inferChartFromTable(table), [table]);
  const [viewMode, setViewMode] = useState<'table' | 'chart'>('table');

  if (viewMode === 'chart' && derivedChart) {
    return (
      <div>
        <div className="flex justify-end -mb-1">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
              isLightTheme ? 'bg-slate-200 text-slate-800' : 'bg-white/10 text-cyan-200'
            }`}
          >
            <Table2 className="w-2.5 h-2.5" /> Show Table
          </button>
        </div>
        <SvgRichChart chart={derivedChart} isLightTheme={isLightTheme} onClipVisual={onClipVisual} />
      </div>
    );
  }

  return (
    <div
      data-testid="maya-rich-table-card"
      className={`my-2 rounded-xl border overflow-hidden ${
        isLightTheme
          ? 'bg-white border-slate-200 text-slate-900 shadow-sm'
          : 'bg-slate-950/80 border-cyan-400/25 text-slate-100'
      }`}
    >
      <div
        className={`flex items-center justify-between gap-2 px-2.5 py-1.5 border-b ${
          isLightTheme ? 'bg-slate-50 border-slate-200' : 'bg-white/[0.04] border-white/10'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Table2 className={`w-3.5 h-3.5 shrink-0 ${isLightTheme ? 'text-cyan-700' : 'text-cyan-300'}`} />
          <span className="text-[11px] font-bold truncate">{table.title || 'Comparison Table'}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {derivedChart && (
            <button
              type="button"
              onClick={() => setViewMode('chart')}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                isLightTheme
                  ? 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                  : 'bg-indigo-500/20 text-indigo-200 hover:bg-indigo-500/30'
              }`}
            >
              <BarChart3 className="w-2.5 h-2.5" /> Chart
            </button>
          )}
          {onClipVisual && (
            <button
              type="button"
              onClick={() => onClipVisual({ kind: 'table', title: table.title || 'Data Table', payload: table })}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                isLightTheme
                  ? 'bg-cyan-50 text-cyan-800 hover:bg-cyan-100'
                  : 'bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
              }`}
            >
              <Clapperboard className="w-2.5 h-2.5" /> Clip
            </button>
          )}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[11px] border-collapse">
          <thead>
            <tr className={isLightTheme ? 'bg-slate-100/70 text-slate-700' : 'bg-white/[0.03] text-cyan-200'}>
              {table.headers.map((h, i) => (
                <th key={i} className="text-left font-bold px-2.5 py-1.5 whitespace-nowrap border-b border-white/10">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, rIdx) => (
              <tr
                key={rIdx}
                className={
                  rIdx % 2 === 1
                    ? isLightTheme
                      ? 'bg-slate-50/60'
                      : 'bg-white/[0.02]'
                    : undefined
                }
              >
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className={`px-2.5 py-1.5 border-t ${
                      isLightTheme ? 'border-slate-100 text-slate-700' : 'border-white/5 text-slate-200'
                    }`}
                  >
                    {renderInlineSpans(cell, isLightTheme)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function RichMessageContent({
  text = '',
  attachments = [],
  imageDataUri = null,
  isLightTheme = false,
  onClipVisual,
}: {
  text?: string;
  attachments?: Array<{ name?: string; mimeType?: string; dataUrl?: string; dataUri?: string; url?: string }>;
  imageDataUri?: string | null;
  isLightTheme?: boolean;
  onClipVisual?: (asset: Partial<ConvoVisualAsset>) => void;
}) {
  const blocks = useMemo(
    () => parseRichMessageBlocks(text, attachments, imageDataUri),
    [text, attachments, imageDataUri]
  );

  if (blocks.length === 0) return null;

  return (
    <div className="space-y-1.5">
      {blocks.map((block, idx) => {
        if (block.type === 'chart') {
          return (
            <SvgRichChart
              key={idx}
              chart={block.chart}
              isLightTheme={isLightTheme}
              onClipVisual={onClipVisual}
            />
          );
        }
        if (block.type === 'table') {
          return (
            <RichTableCard
              key={idx}
              table={block.table}
              isLightTheme={isLightTheme}
              onClipVisual={onClipVisual}
            />
          );
        }
        if (block.type === 'screenshot') {
          return (
            <div
              key={idx}
              data-testid="maya-rich-screenshot-card"
              className={`my-2 rounded-xl border overflow-hidden ${
                isLightTheme ? 'bg-white border-slate-200' : 'bg-slate-950/80 border-white/15'
              }`}
            >
              <div className="flex items-center justify-between gap-2 px-2.5 py-1 border-b border-white/10">
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold truncate">
                  <ImageIcon className="w-3 h-3 text-cyan-400 shrink-0" />
                  {block.screenshot.title}
                </span>
                {onClipVisual && (
                  <button
                    type="button"
                    onClick={() =>
                      onClipVisual({
                        kind: 'screenshot',
                        title: block.screenshot.title,
                        payload: block.screenshot,
                      })
                    }
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 text-[10px] font-semibold cursor-pointer"
                  >
                    <Clapperboard className="w-2.5 h-2.5" /> Clip
                  </button>
                )}
              </div>
              <img
                src={block.screenshot.src}
                alt={block.screenshot.title}
                className="w-full max-h-48 object-contain bg-black/30"
              />
            </div>
          );
        }
        if (block.type === 'quote') {
          return (
            <blockquote
              key={idx}
              className={`pl-2.5 py-1 border-l-2 italic text-xs ${
                isLightTheme ? 'border-cyan-600 text-slate-700 bg-cyan-50/50' : 'border-cyan-400 text-cyan-100 bg-cyan-500/10'
              } rounded-r-md`}
            >
              {renderInlineSpans(block.text, isLightTheme)}
            </blockquote>
          );
        }
        if (block.type === 'code') {
          return (
            <pre
              key={idx}
              className={`p-2 rounded-lg text-[11px] font-mono overflow-x-auto ${
                isLightTheme ? 'bg-slate-900 text-slate-100' : 'bg-black/45 text-cyan-100 border border-white/10'
              }`}
            >
              <code>{block.code}</code>
            </pre>
          );
        }
        return (
          <div key={idx} className="whitespace-pre-line leading-relaxed">
            {renderInlineSpans(block.text, isLightTheme)}
          </div>
        );
      })}
    </div>
  );
}
