import React from 'react';
import GlobalNavbar from '@/components/GlobalNavbar';
import DynastyCalculator from '@/components/dynasty/DynastyCalculator';

export const metadata = {
  title: 'Dynasty Trade Calculator & Age Decay Curves | FantasyQuant',
  description: 'Actuarial trade evaluation, multi-year asset depreciation, and rookie draft pick models.',
};

export default function DynastyPage() {
  return (
    <div className="min-h-screen bg-[#07090e] text-slate-200">
      <GlobalNavbar />
      <main className="max-w-7xl mx-auto p-6 md:p-10">
        <DynastyCalculator />
      </main>
    </div>
  );
}
