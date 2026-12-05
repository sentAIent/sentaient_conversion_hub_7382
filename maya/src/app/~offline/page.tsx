'use client';

import React from 'react';
import { WifiOff } from 'lucide-react';

export default function OfflineFallback() {
  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-8 text-center font-sans">
      <div className="w-24 h-24 bg-red-500/20 rounded-full flex items-center justify-center mb-6 shadow-[0_0_40px_rgba(239,68,68,0.3)]">
        <WifiOff size={48} className="text-red-500" />
      </div>
      <h1 className="text-4xl font-bold tracking-tight mb-4 text-white">You're Offline</h1>
      <p className="text-gray-400 text-lg max-w-md mb-8">
        It looks like you've lost your internet connection. Maya requires an active network to synthesize voice and generate responses in real time.
      </p>
      <button 
        onClick={() => window.location.reload()} 
        className="px-6 py-3 bg-white text-black font-medium rounded-full hover:bg-gray-200 transition-colors"
      >
        Try Again
      </button>
    </div>
  );
}
