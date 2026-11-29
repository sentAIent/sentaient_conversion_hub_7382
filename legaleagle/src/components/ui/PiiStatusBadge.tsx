import React, { useMemo } from 'react';
import { ShieldCheck, Lock, EyeOff } from 'lucide-react';
import { scanPIIEntities } from '@/utils/piiRedactor';

interface PiiStatusBadgeProps {
    text: string;
    className?: string;
    minimal?: boolean;
}

export const PiiStatusBadge: React.FC<PiiStatusBadgeProps> = ({
    text,
    className = '',
    minimal = false
}) => {
    const scanResult = useMemo(() => scanPIIEntities(text), [text]);

    if (minimal) {
        return (
            <div
                title={
                    scanResult.totalEntities > 0
                        ? `Client-side PII Masking Active: ${scanResult.categoriesFound.join(', ')} protected`
                        : 'Client-side PII Masking: Zero personal data detected'
                }
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border transition-colors ${
                    scanResult.totalEntities > 0
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-slate-800/60 text-slate-400 border-slate-700/50'
                } ${className}`}
            >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="font-mono text-[11px]">
                    {scanResult.totalEntities > 0
                        ? `${scanResult.totalEntities} PII Masked`
                        : 'Zero-Leakage Active'}
                </span>
            </div>
        );
    }

    return (
        <div
            className={`flex items-center justify-between px-3 py-1.5 rounded-xl border bg-slate-900/80 border-emerald-500/30 text-xs backdrop-blur-sm ${className}`}
        >
            <div className="flex items-center gap-2">
                <div className="p-1 rounded-lg bg-emerald-500/20 text-emerald-400">
                    <Lock className="w-3.5 h-3.5" />
                </div>
                <div>
                    <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                        <span>Zero-Leakage Sanitizer</span>
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    </div>
                    <div className="text-[10px] text-slate-400">
                        {scanResult.totalEntities > 0
                            ? `Auto-masking: ${scanResult.categoriesFound.join(', ')}`
                            : 'All sensitive entities verified clean before AI call'}
                    </div>
                </div>
            </div>
            <div className="flex items-center gap-1 text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                <EyeOff className="w-3 h-3" />
                <span>{scanResult.totalEntities} Redacted</span>
            </div>
        </div>
    );
};
