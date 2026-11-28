import React from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import CorrelationMatrix from '@/components/analytics/CorrelationMatrix';

export const metadata = {
  title: 'Correlation & SGP Synergy Matrix | FantasyQuant',
  description: 'Quantifying hidden statistical correlations, defensive blitz splits, and mispriced Same-Game Parlays.',
};

export default function CorrelationPage() {
  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-7xl mx-auto p-6 md:p-10">
        <CorrelationMatrix />
      </main>
    </div>
  );
}
