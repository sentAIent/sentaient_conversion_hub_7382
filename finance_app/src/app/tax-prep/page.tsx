'use client';

import React from 'react';
import TaxReturnPrepView from '@/components/TaxReturnPrepView';

export default function TaxPrepPage() {
  return (
    <div className="min-h-screen bg-slate-950 p-6 md:p-10">
      <div className="max-w-7xl mx-auto">
        <TaxReturnPrepView />
      </div>
    </div>
  );
}
