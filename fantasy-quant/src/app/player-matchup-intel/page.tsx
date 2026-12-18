import React, { Suspense } from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import { PlayerMatchupIntelWorkbench } from '@/components/matchup-intel/PlayerMatchupIntelWorkbench';

export const dynamic = 'force-dynamic';

export default function PlayerMatchupIntelPage() {
  return (
    <div className="min-h-screen bg-[#06090f] text-slate-200">
      <GlobalNavbar />
      <Suspense
        fallback={
          <div className="max-w-7xl mx-auto p-8 text-center font-mono text-xs text-slate-400">
            Loading Nth-Degree Player &amp; Matchup Intelligence...
          </div>
        }
      >
        <PlayerMatchupIntelWorkbench />
      </Suspense>
    </div>
  );
}
