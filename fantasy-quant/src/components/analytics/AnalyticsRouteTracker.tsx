'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { trackEvent } from '@/lib/analytics/tracker';

export default function AnalyticsRouteTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname) {
      trackEvent('page_view', { page_path: pathname });
    }
  }, [pathname]);

  return null;
}
