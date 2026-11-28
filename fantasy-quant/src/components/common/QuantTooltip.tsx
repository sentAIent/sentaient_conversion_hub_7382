'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { QUANT_DICTIONARY, TerminologyEntry } from '@/data/quantDictionary';
import { HelpCircle, ExternalLink, Sparkles, BookOpen } from 'lucide-react';

interface QuantTooltipProps {
  termKey?: string;
  term?: string;
  children?: React.ReactNode;
  showIcon?: boolean;
}

export function resolveDictionaryEntry(rawQuery?: string): TerminologyEntry | undefined {
  if (!rawQuery) return undefined;
  const trimmed = rawQuery.trim().toLowerCase();
  const normalized = trimmed.replace(/%/g, '').trim().replace(/[\s-]+/g, '_');

  if (QUANT_DICTIONARY[trimmed]) return QUANT_DICTIONARY[trimmed];
  if (QUANT_DICTIONARY[normalized]) return QUANT_DICTIONARY[normalized];

  return Object.values(QUANT_DICTIONARY).find((item) => {
    const acronymLower = item.acronym.toLowerCase();
    const termLower = item.term.toLowerCase();
    return (
      acronymLower === trimmed ||
      termLower === trimmed ||
      acronymLower.replace(/%/g, '').trim() === trimmed.replace(/%/g, '').trim()
    );
  });
}

export function QuantTooltip({ termKey, term, children, showIcon = true }: QuantTooltipProps) {
  const [isVisible, setIsVisible] = useState(false);
  const entry = resolveDictionaryEntry(termKey || term);

  if (!entry) {
    return <>{children || termKey || term}</>;
  }

  return (
    <span
      className="relative inline-flex items-center gap-1 cursor-help group"
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
      onFocus={() => setIsVisible(true)}
      onBlur={() => setIsVisible(false)}
    >
      <span className="border-b border-dotted border-cyan-400/70 text-slate-100 group-hover:text-cyan-300 font-medium transition-colors">
        {children || entry.acronym}
      </span>
      {showIcon && (
        <HelpCircle
          size={11}
          className="text-cyan-400/60 group-hover:text-cyan-300 transition-colors shrink-0"
        />
      )}

      {/* Floating Tooltip Card */}
      {isVisible && (
        <span
          className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 sm:w-84 p-4 rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl shadow-cyan-950/50 text-left text-slate-100 font-sans backdrop-blur-md animate-in fade-in zoom-in-95 duration-150 pointer-events-auto block"
        >
          {/* Header */}
          <span className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2 mb-2">
            <span className="font-extrabold text-white text-sm flex items-center gap-1.5 truncate">
              <Sparkles size={13} className="text-cyan-400 shrink-0" />
              <span>{entry.term}</span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700">
                {entry.acronym}
              </span>
            </span>
            <span className="text-[9px] font-mono uppercase tracking-wider text-slate-400 shrink-0">
              {entry.category}
            </span>
          </span>

          {/* Beginner Explanation */}
          <span className="text-xs text-slate-300 leading-snug block mb-2 font-normal">
            {entry.beginnerExplanation}
          </span>

          {/* Advanced Formula Box */}
          <span className="p-2 rounded-lg bg-slate-950/80 border border-slate-800 font-mono text-[11px] text-cyan-300 block mb-2 overflow-x-auto select-all">
            {entry.advancedFormula}
          </span>

          {/* Strategy Tabs / Utility Strip */}
          <span className="grid grid-cols-2 gap-1.5 text-[10px] font-mono mb-2">
            <span className="p-1.5 rounded bg-emerald-950/40 border border-emerald-800/30 text-emerald-300 block">
              <strong className="text-emerald-400 block text-[9px]">FANTASY EDGE:</strong>
              <span className="line-clamp-2">{entry.fantasyUsefulness}</span>
            </span>
            <span className="p-1.5 rounded bg-blue-950/40 border border-blue-800/30 text-blue-300 block">
              <strong className="text-blue-400 block text-[9px]">BETTING EDGE:</strong>
              <span className="line-clamp-2">{entry.bettingUsefulness}</span>
            </span>
          </span>

          {/* Footer Link */}
          <span className="flex items-center justify-end text-[10px] font-mono text-cyan-400 hover:text-cyan-300 pt-1 border-t border-slate-800/60">
            <Link
              href={`/dictionary#${entry.id}`}
              className="inline-flex items-center gap-1 hover:underline"
            >
              <span>View Full Quant Deep Dive</span>
              <ExternalLink size={10} />
            </Link>
          </span>

          {/* Pointer Triangle */}
          <span className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-slate-900 block w-0 h-0" />
        </span>
      )}
    </span>
  );
}

export default QuantTooltip;
