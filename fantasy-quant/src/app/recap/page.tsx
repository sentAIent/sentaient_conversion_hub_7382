import React from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import LeagueRoast from '@/components/analytics/LeagueRoast';

export const metadata = {
  title: 'Weekly League Roast & AI Recap | FantasyQuant',
  description: 'AI-generated weekly editorial recaps, bench blunders, and group-chat shareable roasts for synced leagues.',
};

export default function RecapPage() {
  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-7xl mx-auto p-6 md:p-10">
        <LeagueRoast />
      </main>
    </div>
  );
}
