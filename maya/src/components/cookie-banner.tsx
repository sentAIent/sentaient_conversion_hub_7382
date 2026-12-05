'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';

export function CookieBanner() {
  const [showBanner, setShowBanner] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);
  const [marketingEnabled, setMarketingEnabled] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('maya-consent') || localStorage.getItem('sentaient-consent');
    if (!consent) {
      setShowBanner(true);
    }
  }, []);

  const handleAcceptAll = () => {
    localStorage.setItem('maya-consent', 'accepted');
    localStorage.setItem('maya-analytics', 'true');
    localStorage.setItem('maya-marketing', 'true');
    setShowBanner(false);
  };

  const handleSavePreferences = () => {
    localStorage.setItem('maya-consent', 'custom');
    localStorage.setItem('maya-analytics', analyticsEnabled.toString());
    localStorage.setItem('maya-marketing', marketingEnabled.toString());
    setShowBanner(false);
  };

  if (!showBanner) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 p-4 bg-background/95 backdrop-blur-md border-t z-50">
      <div className="max-w-7xl mx-auto flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-sm text-muted-foreground flex-1">
            <p className="font-semibold text-foreground mb-1">Your Privacy & Consent</p>
            We use local storage for your 3D avatars and microphone/camera streams for real-time interaction. Your personal insights are securely stored and you can request full deletion at any time in the settings.
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowOptions(!showOptions)}>
              Customize Options
            </Button>
            <Button variant="default" onClick={handleAcceptAll}>
              Accept All
            </Button>
          </div>
        </div>
        
        {showOptions && (
          <div className="mt-4 p-4 border rounded-md bg-muted/50 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold">Strictly Necessary</h4>
                <p className="text-xs text-muted-foreground">Required for the core application to function. Cannot be disabled.</p>
              </div>
              <input type="checkbox" checked disabled className="h-4 w-4" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold">Analytics & Telemetry</h4>
                <p className="text-xs text-muted-foreground">Helps us understand how the AI is used so we can improve latency and memory.</p>
              </div>
              <input type="checkbox" checked={analyticsEnabled} onChange={(e) => setAnalyticsEnabled(e.target.checked)} className="h-4 w-4" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold">Marketing & Personalization</h4>
                <p className="text-xs text-muted-foreground">Used for targeted improvements and promotional communications.</p>
              </div>
              <input type="checkbox" checked={marketingEnabled} onChange={(e) => setMarketingEnabled(e.target.checked)} className="h-4 w-4" />
            </div>
            <div className="flex justify-end pt-2">
              <Button size="sm" onClick={handleSavePreferences}>Save Preferences</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
