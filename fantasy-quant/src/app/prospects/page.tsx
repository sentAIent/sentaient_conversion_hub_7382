import React from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import ProspectDNAScout from '@/components/scouting/ProspectDNAScout';

export const metadata = {
  title: 'Prospect DNA: Rookie Translator | FantasyQuant',
  description: 'Projecting college production, breakout age, and speed score into historical NFL archetype comparisons.',
};

export default function ProspectsPage() {
  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-7xl mx-auto p-6 md:p-10">
        <ProspectDNAScout />
      </main>
    </div>
  );
}
