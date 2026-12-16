'use client';

import { useEffect, useState } from 'react';
import { Wifi, WifiOff } from 'lucide-react';

export function TelemetryMonitor() {
  const [latency, setLatency] = useState<number>(0);
  const [isOnline, setIsOnline] = useState<boolean>(true);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const isStaticMayaExport =
      typeof window !== 'undefined' && window.location.pathname.startsWith('/maya');
    if (isStaticMayaExport) {
      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    }

    const pingInterval = setInterval(async () => {
      if (!navigator.onLine) return;
      const start = Date.now();
      try {
        await fetch('/api/health', { method: 'HEAD', cache: 'no-store' });
        setLatency(Date.now() - start);
      } catch (e) {
        setLatency(-1);
      }
    }, 10000); // ping every 10s

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(pingInterval);
    };
  }, []);

  if (!isOnline || latency === -1) {
    return (
      <div className="fixed bottom-4 right-4 flex items-center space-x-2 bg-red-500 text-white px-3 py-1.5 rounded-full text-xs font-medium shadow-lg z-50">
        <WifiOff className="w-4 h-4" />
        <span>Disconnected</span>
      </div>
    );
  }

  const getLatencyColor = () => {
    if (latency < 100) return 'bg-green-500';
    if (latency < 300) return 'bg-yellow-500';
    return 'bg-orange-500';
  };

  return (
    <div className="fixed bottom-4 right-4 flex items-center space-x-2 bg-black/50 backdrop-blur-md text-white px-3 py-1.5 rounded-full text-xs font-medium shadow-lg z-50">
      <Wifi className="w-4 h-4" />
      <div className="flex items-center space-x-1">
        <span className={`w-2 h-2 rounded-full ${getLatencyColor()}`} />
        <span>{latency > 0 ? `${latency}ms` : '---'}</span>
      </div>
    </div>
  );
}
