"use client";

import { useState, useEffect } from 'react';

export function useActiveVenueId(): string {
  const [venueId, setVenueId] = useState('venue-1');

  useEffect(() => {
    const sync = () => {
      const stored = localStorage.getItem('icebreaker_venue_id');
      if (stored && stored.trim()) setVenueId(stored.trim());
    };
    sync();
    window.addEventListener('icebreaker_venue_changed', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('icebreaker_venue_changed', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return venueId;
}

export function useVenueSSE(venueId: string, onEvent?: () => void) {
  useEffect(() => {
    if (!venueId || typeof window === 'undefined' || typeof EventSource === 'undefined') return;
    const baseUrl =
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        ? 'http://localhost:4000'
        : 'https://api.sentaient.com';
    const es = new EventSource(`${baseUrl}/api/events/venue/${encodeURIComponent(venueId)}`);
    es.onmessage = () => {
      onEvent?.();
    };
    return () => es.close();
  }, [venueId, onEvent]);
}
