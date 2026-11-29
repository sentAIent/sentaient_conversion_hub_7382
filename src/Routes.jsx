import React from 'react';
import { BrowserRouter, Routes as RouterRoutes, Route, Navigate } from 'react-router-dom';
import ScrollToTop from './components/ScrollToTop';
import ErrorBoundary from './components/ErrorBoundary';
import NotFound from './pages/NotFound';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

const Home = React.lazy(() => import('./pages/home'));
const DemoHome = React.lazy(() => import('./pages/demo'));
const Demo3DHome = React.lazy(() => import('./pages/demo3d'));
const Demo3DBackupHome = React.lazy(() => import('./pages/demo3d-backup'));
const KnowledgeNexusResourceLibrary = React.lazy(() => import('./pages/knowledge-nexus-resource-library'));
const FreeAIAssessmentPortal = React.lazy(() => import('./pages/free-ai-assessment-portal'));
const HomepageAIConsultancyHub = React.lazy(() => import('./pages/homepage-ai-consultancy-hub'));
const AISolutionsExperienceCenter = React.lazy(() => import('./pages/ai-solutions-experience-center'));
const TrustTransparencyHub = React.lazy(() => import('./pages/trust-transparency-hub'));
const AboutOurApproachIntelligenceCenter = React.lazy(() => import('./pages/about-our-approach-intelligence-center'));
const Pricing = React.lazy(() => import('./pages/pricing'));
const CheckoutSuccess = React.lazy(() => import('./pages/checkout-success'));
const ITravel = React.lazy(() => import('./pages/iTravel'));
const ScenerySimulator = React.lazy(() => import('./components/ScenerySimulator'));
const IntegrationsDemo = React.lazy(() => import('./components/IntegrationsDemo'));
const PrivacyTerms = React.lazy(() => import('./pages/PrivacyTerms'));
const AccountDeletion = React.lazy(() => import('./pages/AccountDeletion'));
const Login = React.lazy(() => import('./pages/Login'));
const Register = React.lazy(() => import('./pages/Register'));
const HomeAlt = React.lazy(() => import('./pages/home-alt'));
const AutopilotPrivacy = React.lazy(() => import('./pages/AutopilotPrivacy'));
const AutopilotTerms = React.lazy(() => import('./pages/AutopilotTerms'));
const ContangoOldPage = React.lazy(() => import('./pages/ContangoOldPage'));
const AgentStudio = React.lazy(() => import('../matrix/src/pages/AgentStudio'));
const AdminAnalyticsDashboard = React.lazy(() => import('./pages/analytics/AdminAnalyticsDashboard'));
const SportsAnalytics = React.lazy(() => import('./pages/SportsAnalytics'));
const MatrixChatDemo = React.lazy(() => import('./pages/MatrixChatDemo'));
const PyramidOrderPortal = React.lazy(() => import('./pages/PyramidOrderPortal'));
const Interstellar = React.lazy(() => import('./pages/Interstellar'));

// Loading fallback component
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-[#050505]">
    <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
  </div>
);

const MayaRedirect = () => {
  React.useEffect(() => {
    window.location.replace('/maya/index.html');
  }, []);
  return <PageLoader />;
};

const ProjectRoutes = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
          <ErrorBoundary>
            <ScrollToTop />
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
              <Route path="/home-alt" element={<HomeAlt />} />
              <Route path="/homepage-ai-consultancy-hub" element={<HomepageAIConsultancyHub />} />
              <Route path="/demo" element={<DemoHome />} />
              <Route path="/landing3d" element={<Navigate to="/" replace />} />
              <Route path="/demo3d" element={<Navigate to="/" replace />} />
              <Route path="/demo3d-backup" element={<Demo3DBackupHome />} />
              <Route path="/ai-solutions-experience-center" element={<AISolutionsExperienceCenter />} />
              <Route path="/trust-transparency-hub" element={<TrustTransparencyHub />} />
              <Route path="/about-our-approach-intelligence-center" element={<AboutOurApproachIntelligenceCenter />} />
              <Route path="/pricing" element={<Pricing />} />
              <Route path="/contango-old" element={<ContangoOldPage />} />
              <Route path="/agent-studio" element={<AgentStudio />} />
              <Route path="/checkout-success" element={<CheckoutSuccess />} />
              <Route path="/itravel" element={<ITravel />} />
              
              {/* Admin & Telemetry Analytics */}
              <Route path="/admin/analytics" element={<AdminAnalyticsDashboard />} />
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
              <Route path="/autopilot" element={<AISolutionsExperienceCenter />} />
              <Route path="/pyramid" element={<AdminAnalyticsDashboard />} />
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

