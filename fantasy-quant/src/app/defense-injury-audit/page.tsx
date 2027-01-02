import React from 'react';
import DefenseInjuryAuditView from '@/components/analytics/DefenseInjuryAuditView';

export const metadata = {
  title: 'Full-Season Defense Injury Severity Audit | FantasyQuant',
  description:
    'One-click 2026 full-season starter IR, PUP, and Week 17 injury severity audit with star-player highlights and opposing defense exploitation summaries.',
};

export default function DefenseInjuryAuditPage() {
  return (
    <main className="min-h-screen bg-[#050811] text-white">
      <DefenseInjuryAuditView />
    </main>
  );
}
