'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { trackEvent } from '@/lib/analytics/tracker';

export default function AnalyticsRouteTracker() {
  const pathname = usePathname();

  useEffect(() => {
    const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    if (typeof window !== 'undefined' && gaId && !document.getElementById('fq-gtag-script')) {
      const script = document.createElement('script');
      script.id = 'fq-gtag-script';
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
      document.head.appendChild(script);

      const win = window as any;
      win.dataLayer = win.dataLayer || [];
      win.gtag = win.gtag || function gtag(...args: unknown[]) {
        win.dataLayer.push(args);
      };
      win.gtag('js', new Date());
      win.gtag('config', gaId, { send_page_view: false });
    }
  }, []);

  useEffect(() => {
    if (pathname) {
      trackEvent('page_view', { page_path: pathname });
    }
  }, [pathname]);

  return null;
}
