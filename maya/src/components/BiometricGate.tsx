'use client';
import { useEffect, useState } from 'react';

export function BiometricGate({ children }: { children: React.ReactNode }) {
  const [isLocked, setIsLocked] = useState(false);

  useEffect(() => {
    let backgroundTime: number | null = null;
    
    // Mocking Capacitor AppState listener
    const handleVisibilityChange = () => {
      if (document.hidden) {
        backgroundTime = Date.now();
      } else if (backgroundTime) {
        const timeAway = Date.now() - backgroundTime;
        // Lock after 5 minutes (300000 ms)
        if (timeAway > 300000) {
          setIsLocked(true);
        }
        backgroundTime = null;
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  if (isLocked) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 text-white">
        <h1 className="text-2xl font-bold mb-4">App Locked</h1>
        <button 
          onClick={() => setIsLocked(false)}
          className="px-6 py-2 bg-blue-600 rounded-lg"
        >
          Unlock with FaceID
        </button>
      </div>
    );
  }

  return <>{children}</>;
}
