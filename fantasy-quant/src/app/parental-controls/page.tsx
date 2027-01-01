import type { Metadata } from 'next';
import Link from 'next/link';
import { ParentalControlsPanel } from '@/components/compliance/ParentalControlsPanel';

export const metadata: Metadata = {
  title: 'Parental Controls & Locker Room Mode | FantasyQuant',
  description:
    'Manage age-appropriate content ratings, Guardian PIN locks, and 18+ adult verification for Locker Room Mode.',
};

export default function ParentalControlsPage() {
  return (
    <div className="min-h-screen bg-[#050a16] text-slate-100 py-8 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-emerald-400">
              Trust &amp; Family Safety
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              Content Ratings &amp; Parental Controls
            </h1>
          </div>
          <div className="flex gap-2">
            <Link
              href="/week17-broadcast"
              className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              Week 17 Broadcast
            </Link>
            <Link
              href="/maya-network"
              className="rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
            >
              Maya Studio
            </Link>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-6 shadow-2xl">
          <ParentalControlsPanel />
        </div>
      </div>
    </div>
  );
}
