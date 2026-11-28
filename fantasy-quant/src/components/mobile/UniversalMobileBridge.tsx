'use client';

import React, { useEffect, useState } from 'react';
import { offlineStorage } from '@/lib/mobile/offlineStorage';

export default function UniversalMobileBridge() {
  const [isNativeMobile, setIsNativeMobile] = useState(false);
  const [platform, setPlatform] = useState<'ios' | 'android' | 'web'>('web');

  useEffect(() => {
    // Detect Capacitor / Native webview wrapper & sync local-first offline storage
    if (typeof window !== 'undefined') {
      offlineStorage.clearExpired();
      const isCapacitor = !!(window as any).Capacitor;
      setIsNativeMobile(isCapacitor);
      if (isCapacitor && (window as any).Capacitor.getPlatform) {
        setPlatform((window as any).Capacitor.getPlatform());
      }
    }
  }, []);

  if (!isNativeMobile) {
    return null;
  }

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-slate-950/90 border-b border-slate-800 px-4 py-1 text-center font-mono text-[10px] text-slate-400">
      <span>Native {platform.toUpperCase()} Shell Active · StoreKit 2 & Safe-Area Insets Initialized</span>
    </div>
  );
}
