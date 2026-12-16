import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { initAnalytics, trackPageView } from '../utils/analytics';
import { telemetry } from '../services/TelemetryEngine';
import analytics from '../services/ComprehensiveAnalytics';

const SEO_MAP = {
    '/': 'sentAIent | Advanced Intelligent Technology',
    '/ai': 'sentAIent | AI Consultancy Hub',
    '/portfolio': 'sentAIent | Our Work',
    '/pricing': 'sentAIent | Enterprise & Consumer Pricing',
    '/interstellar': 'Interstellar | sentAIent Portfolio',
    '/mindwave': 'MindWave | sentAIent Portfolio',
    '/itravel': 'iTravel | sentAIent Portfolio',
    '/admin/analytics': 'sentAIent | Executive Analytics Dashboard'
};

const AnalyticsTracker = () => {
    const location = useLocation();

    useEffect(() => {
        initAnalytics();
    }, []);

    useEffect(() => {
        // Persist UTM & Maya social handoff attribution for downstream /register conversion logging
        try {
            const params = new URLSearchParams(location.search || '');
            const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'mayaApp', 'mayaAvatar', 'mayaTopic', 'from'];
            const captured = {};
            let hasAny = false;
            for (const key of utmKeys) {
                const val = params.get(key);
                if (val) {
                    captured[key] = val;
                    hasAny = true;
                }
            }
            if (hasAny) {
                const existing = JSON.parse(sessionStorage.getItem('sentaient_utm_attribution') || '{}');
                sessionStorage.setItem(
                    'sentaient_utm_attribution',
                    JSON.stringify({ ...existing, ...captured, landingPath: location.pathname, capturedAt: new Date().toISOString() })
                );
            }
        } catch {
            // Ignore storage issues in private browsing
        }

        // Track page view in legacy services
        trackPageView(location.pathname + location.search);
        telemetry.trackPageView();
        
        // Comprehensive Analytics: Track app/page dwell time
        analytics.startAppDwell(location.pathname);
        
        // Update document title for SEO
        const title = SEO_MAP[location.pathname] || 'sentAIent | Autonomous AI Solutions';
        document.title = title;

        // Explicit GA4 SPA route event
        if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
            window.gtag('event', 'page_view', {
                page_path: location.pathname + location.search,
                page_title: title,
                page_location: window.location.href
            });
        }
        
        return () => {
            analytics.endAppDwell();
        };
    }, [location]);

    return null;
};

export default AnalyticsTracker;
