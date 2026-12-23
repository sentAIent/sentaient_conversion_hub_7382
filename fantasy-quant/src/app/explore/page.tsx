import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import ExploreDirectoryClient from '@/components/navigation/ExploreDirectoryClient';

export const metadata: Metadata = {
  title: 'All Views Directory | FantasyQuant',
  description:
    'Browse, search, and launch every NFL analytics engine, Week 15 ledger, DFS optimizer, Monte Carlo simulator, and league tool in FantasyQuant.',
};

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#060913] text-slate-300 flex items-center justify-center p-8 font-mono text-xs">
          Loading FantasyQuant Directory...
        </div>
      }
    >
      <ExploreDirectoryClient />
    </Suspense>
  );
}
