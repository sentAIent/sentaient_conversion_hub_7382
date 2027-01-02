import React from 'react';
import GameScriptBoardView from '@/components/analytics/GameScriptBoardView';

export const metadata = {
  title: 'Week 17 Vegas Game-Script & Prop Matrix | FantasyQuant',
  description:
    'Live consensus Vegas spreads, over/unders, implied team totals, quarter-by-quarter score scripts, PROE shifts, and player prop-market alignment.',
};

export default function GameScriptsPage() {
  return (
    <main className="min-h-screen bg-[#050811] text-white">
      <GameScriptBoardView />
    </main>
  );
}
