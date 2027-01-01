import React, { useState } from 'react';
import { BrowserRouter, Routes as RouterRoutes, Route, Navigate, useLocation } from 'react-router-dom';
import ScrollToTop from './components/ScrollToTop';
import ErrorBoundary from './components/ErrorBoundary';
import NotFound from './pages/NotFound';
import { AuthProvider } from './contexts/AuthContext';
import AdminRoute from './components/AdminRoute';
import AskMayaConcierge, { MayaLauncherButton } from './components/ecosystem/AskMayaConcierge';
import MiniSandboxDrawer from './components/ecosystem/MiniSandboxDrawer';
import GlobalPageTint from './components/ui/GlobalPageTint';
import analytics from './services/ComprehensiveAnalytics';
import {
  detectAppIdFromPathname,
  resolveFirstPartyAppConfig,
} from './services/sentaientAppPresets';
import { MAYA_OPEN_CONCIERGE_EVENT } from './services/mayaEngine';

const Home = React.lazy(() => import('./pages/home'));
const Demo3DHome = React.lazy(() => import('./pages/demo3d'));
const KnowledgeNexusResourceLibrary = React.lazy(() => import('./pages/knowledge-nexus-resource-library'));
const FreeAIAssessmentPortal = React.lazy(() => import('./pages/free-ai-assessment-portal'));
const HomepageAIConsultancyHub = React.lazy(() => import('./pages/homepage-ai-consultancy-hub'));
const AISolutionsExperienceCenter = React.lazy(() => import('./pages/ai-solutions-experience-center'));
const TrustTransparencyHub = React.lazy(() => import('./pages/trust-transparency-hub'));
const AboutOurApproachIntelligenceCenter = React.lazy(() => import('./pages/about-our-approach-intelligence-center'));
const Pricing = React.lazy(() => import('./pages/pricing'));
const CheckoutSuccess = React.lazy(() => import('./pages/checkout-success'));
const ScenerySimulator = React.lazy(() => import('./components/ScenerySimulator'));
const IntegrationsDemo = React.lazy(() => import('./components/IntegrationsDemo'));
const PrivacyTerms = React.lazy(() => import('./pages/PrivacyTerms'));
const AccountDeletion = React.lazy(() => import('./pages/AccountDeletion'));
const Login = React.lazy(() => import('./pages/Login'));
const Register = React.lazy(() => import('./pages/Register'));
const AutopilotPrivacy = React.lazy(() => import('./pages/AutopilotPrivacy'));
const AutopilotTerms = React.lazy(() => import('./pages/AutopilotTerms'));
const AgentStudio = React.lazy(() => import('../matrix/src/pages/AgentStudio'));
const AdminAnalyticsDashboard = React.lazy(() => import('./pages/analytics/AdminAnalyticsDashboard'));
const SportsAnalytics = React.lazy(() => import('./pages/SportsAnalytics'));
const MatrixChatDemo = React.lazy(() => import('./pages/MatrixChatDemo'));
const PyramidOrderPortal = React.lazy(() => import('./pages/PyramidOrderPortal'));
const Interstellar = React.lazy(() => import('./pages/Interstellar'));
const MayaEmbedPage = React.lazy(() => import('./pages/MayaEmbedPage'));
const MindWaveEmbedPage = React.lazy(() => import('./pages/MindWaveEmbedPage'));
const IcebreakerEmbedPage = React.lazy(() => import('./pages/IcebreakerEmbedPage'));
const SentaientMindWaveEmbed = React.lazy(() => import('./components/ecosystem/MindWaveEmbedWidget'));
const SentaientSphinxEmbed = React.lazy(() => import('./components/ecosystem/SphinxEmbedHostWidget'));
const SentaientIcebreakerEmbed = React.lazy(() => import('./components/ecosystem/IcebreakerEmbedWidget'));
const SharedClipPage = React.lazy(() => import('./pages/SharedClipPage'));
const AutopilotAvatarStudioPage = React.lazy(() => import('./pages/AutopilotAvatarStudioPage'));
const AutopilotPlannerPage = React.lazy(() => import('./pages/AutopilotPlannerPage'));
const MiAmorPage = React.lazy(() => import('./pages/MiAmorPage'));

// Loading fallback component
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-[#050505]">
    <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
  </div>
);

const MayaRedirect = () => {
  React.useEffect(() => {
    const query = window.location.search || '';
    window.location.replace(`/maya/index.html${query}`);
  }, []);
  return <PageLoader />;
};

const MindWaveRedirect = () => {
  React.useEffect(() => {
    const query = window.location.search || '';
    const healAndRedirect = async () => {
      try {
        if (!sessionStorage.getItem('mw_sw_heal_attempted')) {
          sessionStorage.setItem('mw_sw_heal_attempted', '1');
          if ('serviceWorker' in navigator) {
            const regs = await navigator.serviceWorker.getRegistrations();
            await Promise.all(regs.map((r) => r.unregister()));
          }
          if ('caches' in window) {
            const names = await caches.keys();
            await Promise.all(names.map((n) => caches.delete(n)));
          }
        }
      } catch {
        // ignore storage/SW cleanup errors
      }
      window.location.replace(`/mindwave${query}`);
    };
    healAndRedirect();
  }, []);
  return <PageLoader />;
};

const GlobalMayaConciergeHost = () => {
  const location = useLocation();
  const [mayaOpen, setMayaOpen] = useState(false);
  const [pendingAppBriefing, setPendingAppBriefing] = useState(null);
  const [pendingPrompt, setPendingPrompt] = useState(null);
  const [sandboxApp, setSandboxApp] = useState(null);
  const path = (location?.pathname || '/').toLowerCase();

  React.useEffect(() => {
    const handleOpen = (rawDetail) => {
      const detail = rawDetail && typeof rawDetail === 'object' ? rawDetail : {};
      setMayaOpen(true);
      if (detail.prompt) {
        setPendingPrompt(String(detail.prompt));
      } else if (detail.appId) {
        setPendingAppBriefing(detail.appId);
      }
    };
    const onOpenEvent = (ev) => handleOpen(ev?.detail);
    window.addEventListener(MAYA_OPEN_CONCIERGE_EVENT, onOpenEvent);
    window._openMayaConcierge = handleOpen;
    return () => {
      window.removeEventListener(MAYA_OPEN_CONCIERGE_EVENT, onOpenEvent);
      if (window._openMayaConcierge === handleOpen) {
        delete window._openMayaConcierge;
      }
    };
  }, []);

  React.useEffect(() => {
    try {
      const params = new URLSearchParams(location?.search || '');
      const mayaApp = params.get('mayaApp');
      const shouldOpen = params.get('mayaOpen') === '1' || Boolean(mayaApp);
      if (shouldOpen) {
        setMayaOpen(true);
        if (mayaApp) setPendingAppBriefing(mayaApp);
        fetch('/.netlify/functions/analytics-ingest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'maya_handoff',
            payload: {
              appName: mayaApp || 'sentaient',
              mayaAvatar: params.get('mayaAvatar') || null,
              mayaTopic: params.get('mayaTopic') || null,
              utm_source: params.get('utm_source') || 'social',
              path: location?.pathname || '/',
            },
          }),
        }).catch(() => {});
      }
    } catch {
      // Non-blocking URL handoff check
    }
  }, [location?.pathname, location?.search]);

  const excludedPrefixes = [
    '/landing',
    '/demo3d',
    '/landing3d',
    '/maya',
    '/mi-amor',
    '/embed',
    '/clip',
    '/admin',
    '/analytics',
    '/account-deletion',
    '/privacy',
    '/tos',
    '/autopilot/privacy',
    '/autopilot/terms',
  ];

  if (path === '/' || excludedPrefixes.some((prefix) => path.startsWith(prefix))) {
    return null;
  }

  const activeAppId = detectAppIdFromPathname(path);
  const firstPartyAppConfig = activeAppId !== 'sentaient' ? resolveFirstPartyAppConfig(activeAppId) : null;

  return (
    <>
      <MayaLauncherButton
        isOpen={mayaOpen}
        onClick={() => setMayaOpen(true)}
        appId={activeAppId}
        launcherConfig={firstPartyAppConfig?.launcher || null}
      />
      <AskMayaConcierge
        isOpen={mayaOpen}
        onClose={() => setMayaOpen(false)}
        appId={activeAppId}
        siteConfig={firstPartyAppConfig}
        hostContext={{ route: path, entityType: activeAppId }}
        pendingAppBriefing={pendingAppBriefing}
        onConsumedAppBriefing={() => setPendingAppBriefing(null)}
        pendingPrompt={pendingPrompt}
        onConsumedPrompt={() => setPendingPrompt(null)}
        onOpenSandbox={(id) => setSandboxApp(id)}
      />
      <MiniSandboxDrawer
        appNameOrId={sandboxApp}
        isOpen={Boolean(sandboxApp)}
        onClose={() => setSandboxApp(null)}
      />
    </>
  );
};

const GlobalMindWaveHost = () => {
  const location = useLocation();
  const path = location?.pathname || '/';
  const [bottomOffset, setBottomOffset] = useState(84);

  const excludedPrefixes = [
    '/mindwave',
    '/embed',
    '/clip',
    '/admin',
    '/analytics',
    '/account-deletion',
    '/privacy',
    '/tos',
    '/autopilot/privacy',
    '/autopilot/terms',
    '/maya',
  ];

  const isExcluded = excludedPrefixes.some((prefix) => path.startsWith(prefix));

  React.useEffect(() => {
    if (isExcluded || typeof window === 'undefined' || typeof document === 'undefined') return undefined;

    const computeOffset = () => {
      try {
        const candidates = document.querySelectorAll(
          'button[aria-label*="Ask Maya"], button[aria-label*="Close Maya"], [data-testid="maya-launcher-minimized-lotus"], [data-testid="maya-launcher-expanded"]'
        );
        let nextOffset = 20;
        const vh = window.innerHeight || 800;
        const vw = window.innerWidth || 1280;
        candidates.forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (
            rect.width > 0 &&
            rect.height > 0 &&
            rect.right > vw * 0.5 &&
            rect.bottom > vh * 0.5 &&
            rect.top < vh
          ) {
            const candidate = Math.max(84, Math.ceil(vh - rect.top) + 12);
            if (candidate > nextOffset) nextOffset = candidate;
          }
        });
        setBottomOffset((prev) => (prev === nextOffset ? prev : nextOffset));
      } catch {
        // Ignore measurement errors during transitions
      }
    };

    computeOffset();
    const rafId = window.requestAnimationFrame(computeOffset);
    const lateTimer = window.setTimeout(computeOffset, 450);

    let mo = null;
    if (typeof MutationObserver !== 'undefined' && document.body) {
      mo = new MutationObserver(() => computeOffset());
      mo.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'class'],
      });
    }

    window.addEventListener('resize', computeOffset);
    window.addEventListener('sentaient:exempt-sync', computeOffset);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(lateTimer);
      if (mo) mo.disconnect();
      window.removeEventListener('resize', computeOffset);
      window.removeEventListener('sentaient:exempt-sync', computeOffset);
    };
  }, [isExcluded, path]);

  const analyticsContext = React.useMemo(
    () => ({
      embedSource: 'sentaient_site',
      hostOrigin: typeof window !== 'undefined' ? window.location.origin : 'https://sentaient.com',
      hostPath: path,
    }),
    [path]
  );

  const handleLocalFeature = React.useCallback((app, feat, meta) => {
    try {
      analytics.trackFeature(app, feat, meta);
    } catch {
      // Non-blocking
    }
  }, []);

  if (isExcluded) return null;

  return (
    <React.Suspense fallback={null}>
      <SentaientMindWaveEmbed
        defaultMode="minimized"
        preset="deep-focus"
        position="bottom-right"
        bottomOffset={bottomOffset}
        analyticsContext={analyticsContext}
        onLocalFeature={handleLocalFeature}
      />
    </React.Suspense>
  );
};

const GlobalSphinxHost = () => {
  const location = useLocation();
  const path = location?.pathname || '/';
  const [bottomOffset, setBottomOffset] = useState(148);

  const excludedPrefixes = [
    '/sphinx',
    '/embed',
    '/clip',
    '/admin',
    '/analytics',
    '/account-deletion',
    '/privacy',
    '/tos',
    '/autopilot/privacy',
    '/autopilot/terms',
    '/maya',
  ];

  const isExcluded = excludedPrefixes.some((prefix) => path.startsWith(prefix));

  React.useEffect(() => {
    if (isExcluded || typeof window === 'undefined' || typeof document === 'undefined') return undefined;

    const computeOffset = () => {
      try {
        const candidates = document.querySelectorAll(
          'button[aria-label*="Open MindWave"], button[aria-label*="Minimize MindWave"], button[aria-label*="Expand MindWave"], [data-testid="mindwave-launcher-minimized"], [data-testid="mindwave-launcher-collapsed-circle"], [data-testid="mindwave-launcher-expanded"], button[aria-label*="Ask Maya"], [data-testid="maya-launcher-minimized-lotus"], [data-testid="maya-launcher-expanded"]'
        );
        let nextOffset = 20;
        const vh = window.innerHeight || 800;
        const vw = window.innerWidth || 1280;
        candidates.forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (
            rect.width > 0 &&
            rect.height > 0 &&
            rect.right > vw * 0.5 &&
            rect.bottom > vh * 0.45 &&
            rect.top < vh
          ) {
            const candidate = Math.max(84, Math.ceil(vh - rect.top) + 12);
            if (candidate > nextOffset) nextOffset = candidate;
          }
        });
        setBottomOffset((prev) => (prev === nextOffset ? prev : nextOffset));
      } catch {
        // Ignore measurement errors during transitions
      }
    };

    computeOffset();
    const rafId = window.requestAnimationFrame(computeOffset);
    const lateTimer = window.setTimeout(computeOffset, 500);

    let mo = null;
    if (typeof MutationObserver !== 'undefined' && document.body) {
      mo = new MutationObserver(() => computeOffset());
      mo.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'class'],
      });
    }

    window.addEventListener('resize', computeOffset);
    window.addEventListener('sentaient:exempt-sync', computeOffset);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(lateTimer);
      if (mo) mo.disconnect();
      window.removeEventListener('resize', computeOffset);
      window.removeEventListener('sentaient:exempt-sync', computeOffset);
    };
  }, [isExcluded, path]);

  const analyticsContext = React.useMemo(
    () => ({
      embedSource: 'sentaient_site',
      hostOrigin: typeof window !== 'undefined' ? window.location.origin : 'https://sentaient.com',
      hostPath: path,
    }),
    [path]
  );

  const handleLocalFeature = React.useCallback((app, feat, meta) => {
    try {
      analytics.trackFeature(app, feat, meta);
    } catch {
      // Non-blocking
    }
  }, []);

  if (isExcluded) return null;

  return (
    <React.Suspense fallback={null}>
      <SentaientSphinxEmbed
        defaultMode="minimized"
        preset="all"
        position="bottom-right"
        bottomOffset={bottomOffset}
        analyticsContext={analyticsContext}
        onLocalFeature={handleLocalFeature}
      />
    </React.Suspense>
  );
};

const GlobalIcebreakerHost = () => {
  const location = useLocation();
  const path = location?.pathname || '/';
  const [bottomOffset, setBottomOffset] = useState(212);

  const excludedPrefixes = [
    '/icebreaker',
    '/embed',
    '/clip',
    '/admin',
    '/analytics',
    '/account-deletion',
    '/privacy',
    '/tos',
    '/autopilot/privacy',
    '/autopilot/terms',
    '/maya',
    '/sphinx',
  ];

  const isExcluded = excludedPrefixes.some((prefix) => path.startsWith(prefix));

  React.useEffect(() => {
    if (isExcluded || typeof window === 'undefined' || typeof document === 'undefined') return undefined;

    const computeOffset = () => {
      try {
        const candidates = document.querySelectorAll(
          '[data-testid="sphinx-launcher-collapsed-circle"], [data-testid="sphinx-launcher-minimized"], [data-testid="sphinx-launcher-root"], [data-testid="mindwave-launcher-minimized"], [data-testid="mindwave-launcher-collapsed-circle"], [data-testid="maya-launcher-minimized-lotus"], button[aria-label*="Ask Maya"]'
        );
        let nextOffset = 20;
        const vh = window.innerHeight || 800;
        const vw = window.innerWidth || 1280;
        candidates.forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (
            rect.width > 0 &&
            rect.height > 0 &&
            rect.right > vw * 0.5 &&
            rect.bottom > vh * 0.4 &&
            rect.top < vh
          ) {
            const candidate = Math.max(148, Math.ceil(vh - rect.top) + 12);
            if (candidate > nextOffset) nextOffset = candidate;
          }
        });
        setBottomOffset((prev) => (prev === nextOffset ? prev : nextOffset));
      } catch {
        // Ignore measurement errors during transitions
      }
    };

    computeOffset();
    const rafId = window.requestAnimationFrame(computeOffset);
    const lateTimer = window.setTimeout(computeOffset, 600);

    let mo = null;
    if (typeof MutationObserver !== 'undefined' && document.body) {
      mo = new MutationObserver(() => computeOffset());
      mo.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'class'],
      });
    }

    window.addEventListener('resize', computeOffset);
    window.addEventListener('sentaient:exempt-sync', computeOffset);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(lateTimer);
      if (mo) mo.disconnect();
      window.removeEventListener('resize', computeOffset);
      window.removeEventListener('sentaient:exempt-sync', computeOffset);
    };
  }, [isExcluded, path]);

  const handleLocalFeature = React.useCallback((app, feat, meta) => {
    try {
      analytics.trackFeature(app, feat, meta);
    } catch {
      // Non-blocking
    }
  }, []);

  if (isExcluded) return null;

  return (
    <React.Suspense fallback={null}>
      <SentaientIcebreakerEmbed
        defaultMode="minimized"
        position="bottom-right"
        bottomOffset={bottomOffset}
        onLocalFeature={handleLocalFeature}
      />
    </React.Suspense>
  );
};

const ProjectRoutes = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
          <ErrorBoundary>
            <ScrollToTop />
            <GlobalMayaConciergeHost />
            <GlobalMindWaveHost />
            <GlobalSphinxHost />
            <GlobalIcebreakerHost />
            <GlobalPageTint />
            <React.Suspense fallback={<PageLoader />}>
            <RouterRoutes>
              <Route path="/" element={<Demo3DHome />} />
              <Route path="/landing" element={<Home />} />
              <Route path="/simulator" element={<ScenerySimulator />} />
              <Route path="/integrations" element={<IntegrationsDemo />} />
              <Route path="/privacy" element={<PrivacyTerms />} />
              <Route path="/tos" element={<PrivacyTerms />} />
              <Route path="/trust-transparency-hub" element={<TrustTransparencyHub />} />
              <Route path="/ai" element={<AboutOurApproachIntelligenceCenter />} />
              <Route path="/knowledge-nexus-resource-library" element={<KnowledgeNexusResourceLibrary />} />
              <Route path="/free-ai-assessment-portal" element={<FreeAIAssessmentPortal />} />
              <Route path="/home-alt" element={<Navigate to="/landing" replace />} />
              <Route path="/homepage-ai-consultancy-hub" element={<HomepageAIConsultancyHub />} />
              <Route path="/demo" element={<Navigate to="/" replace />} />
              <Route path="/landing3d" element={<Navigate to="/" replace />} />
              <Route path="/demo3d" element={<Navigate to="/" replace />} />
              <Route path="/demo3d-backup" element={<Navigate to="/" replace />} />
              <Route path="/ai-solutions-experience-center" element={<AISolutionsExperienceCenter />} />
              <Route path="/about-our-approach-intelligence-center" element={<AboutOurApproachIntelligenceCenter />} />
              <Route path="/pricing" element={<Pricing />} />
              <Route path="/contango-old" element={<Navigate to="/contango/" replace />} />
              <Route path="/agent-studio" element={<AgentStudio />} />
              <Route path="/checkout-success" element={<CheckoutSuccess />} />
              <Route path="/itravel" element={<Navigate to="/" replace />} />
              
              {/* Admin & Telemetry Analytics */}
              <Route
                path="/admin/analytics"
                element={
                  <AdminRoute>
                    <AdminAnalyticsDashboard />
                  </AdminRoute>
                }
              />
              <Route path="/admin" element={<Navigate to="/admin/analytics" replace />} />
              <Route path="/analytics" element={<Navigate to="/admin/analytics" replace />} />
              
              {/* Auth Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              
              {/* App Routes (Public for Marketing Phase) */}
              <Route path="/fantasyquant" element={<SportsAnalytics />} />
              <Route path="/matrix" element={<AgentStudio />} />
              <Route path="/matrix-chat" element={<MatrixChatDemo />} />
              <Route path="/sentaient" element={<Navigate to="/matrix" replace />} />
              <Route path="/maya" element={<MayaRedirect />} />
              <Route path="/maya/*" element={<MayaRedirect />} />
              <Route path="/mindwave" element={<MindWaveRedirect />} />
              <Route path="/mindwave.html" element={<MindWaveRedirect />} />
              <Route path="/embed/maya" element={<MayaEmbedPage />} />
              <Route path="/embed/mindwave" element={<MindWaveEmbedPage />} />
              <Route path="/embed/icebreaker" element={<IcebreakerEmbedPage />} />
              <Route path="/mi-amor" element={<MiAmorPage />} />
              <Route path="/clip" element={<SharedClipPage />} />
              <Route path="/autopilot" element={<AISolutionsExperienceCenter />} />
              <Route path="/autopilot/studio" element={<AutopilotAvatarStudioPage />} />
              <Route path="/autopilot/planner" element={<AutopilotPlannerPage />} />
              <Route path="/autopilot/dashboard" element={<AutopilotPlannerPage />} />
              <Route path="/pyramid" element={<PyramidOrderPortal />} />
              <Route path="/pyramid/order" element={<PyramidOrderPortal />} />
              <Route path="/pyramid-order" element={<PyramidOrderPortal />} />
              <Route path="/interstellar" element={<Interstellar />} />
              {/* Legal Pages */}
              <Route path="/autopilot/privacy" element={<AutopilotPrivacy />} />
              <Route path="/autopilot/terms" element={<AutopilotTerms />} />
              <Route path="/account-deletion" element={<AccountDeletion />} />

              <Route path="/portfolio" element={<Navigate to="/landing" replace />} />
              <Route path="*" element={<NotFound />} />
            </RouterRoutes>
          </React.Suspense>
          </ErrorBoundary>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default ProjectRoutes;

