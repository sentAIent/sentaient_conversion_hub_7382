import React, { useMemo } from 'react';
import { IcebreakerWidgetPanel } from '../components/ecosystem/IcebreakerEmbedWidget';

export default function IcebreakerEmbedPage() {
  const { venueId, defaultTab, accentColor } = useMemo(() => {
    if (typeof window === 'undefined') {
      return { venueId: 'neon-underground', defaultTab: 'roulette', accentColor: '#00ffcc' };
    }
    const params = new URLSearchParams(window.location.search || '');
    return {
      venueId: String(params.get('venue') || 'neon-underground').slice(0, 64),
      defaultTab: String(params.get('tab') || 'roulette').slice(0, 32),
      accentColor: String(params.get('color') || '#00ffcc').slice(0, 24),
    };
  }, []);

  return (
    <IcebreakerWidgetPanel
      venueId={venueId}
      defaultTab={defaultTab}
      accentColor={accentColor}
      embeddedStandalone
    />
  );
}
