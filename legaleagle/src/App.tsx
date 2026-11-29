import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import MainApp from './MainApp';
import PageAgentCopilot from './components/PageAgentCopilot';

const LandingPageView = React.lazy(() => import('./views/LandingPageView').then(m => ({ default: m.LandingPageView })));
const AcceptInviteView = React.lazy(() => import('./views/AcceptInviteView').then(m => ({ default: m.AcceptInviteView })));
const KnowledgeGraphView = React.lazy(() => import('./views/KnowledgeGraphView').then(m => ({ default: m.KnowledgeGraphView })));
const DeepResearchView = React.lazy(() => import('./views/DeepResearchView').then(m => ({ default: m.DeepResearchView })));
const AdminDashboardView = React.lazy(() => import('./views/AdminDashboardView').then(m => ({ default: m.AdminDashboardView })));
const DueDiligenceView = React.lazy(() => import('./views/DueDiligenceView').then(m => ({ default: m.DueDiligenceView })));
const WebScraperView = React.lazy(() => import('./views/WebScraperView').then(m => ({ default: m.WebScraperView })));
const MultiAgentReviewView = React.lazy(() => import('./views/MultiAgentReviewView').then(m => ({ default: m.MultiAgentReviewView })));
const BillingView = React.lazy(() => import('./views/BillingView').then(m => ({ default: m.BillingView })));
const KnowledgeBaseView = React.lazy(() => import('./views/KnowledgeBaseView').then(m => ({ default: m.KnowledgeBaseView })));
const BenchmarksDashboardView = React.lazy(() => import('./views/BenchmarksDashboardView').then(m => ({ default: m.BenchmarksDashboardView })));
const FreeAuditView = React.lazy(() => import('./views/FreeAuditView').then(m => ({ default: m.FreeAuditView })));
const ContractDiffView = React.lazy(() => import('./views/ContractDiffView').then(m => ({ default: m.ContractDiffView })));
const SharedReviewView = React.lazy(() => import('./views/SharedReviewView').then(m => ({ default: m.SharedReviewView })));
const DeleteAccountView = React.lazy(() => import('./views/DeleteAccountView').then(m => ({ default: m.DeleteAccountView })));
const SimulatorView = React.lazy(() => import('./views/SimulatorView').then(m => ({ default: m.SimulatorView })));

const App: React.FC = () => {
  return (
    <HelmetProvider>
      <PageAgentCopilot />
      <BrowserRouter basename="/legaleagle">
        <React.Suspense fallback={
          <div className="flex h-screen w-screen items-center justify-center bg-slate-900 text-slate-400">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm font-medium">Loading LegalEagle...</span>
            </div>
          </div>
        }>
          <Routes>
            <Route path="/landing/:contractType?" element={<LandingPageView />} />
            <Route path="/accept-invite" element={<AcceptInviteView />} />
            <Route path="/graph" element={<KnowledgeGraphView />} />
            <Route path="/research" element={<DeepResearchView />} />
            <Route path="/admin" element={<AdminDashboardView />} />
            <Route path="/due-diligence" element={<DueDiligenceView />} />
            <Route path="/scraper" element={<WebScraperView />} />
            <Route path="/contract-team" element={<MultiAgentReviewView />} />
            <Route path="/billing" element={<BillingView />} />
            <Route path="/knowledge-base" element={<KnowledgeBaseView />} />
            <Route path="/benchmarks" element={<BenchmarksDashboardView />} />
            <Route path="/free-audit" element={<FreeAuditView />} />
            <Route path="/diff" element={<ContractDiffView />} />
            <Route path="/review/:shareToken" element={<SharedReviewView />} />
            <Route path="/delete-account" element={<DeleteAccountView />} />
            <Route path="/simulator" element={<SimulatorView />} />
            <Route path="/*" element={<MainApp />} />
          </Routes>
        </React.Suspense>
      </BrowserRouter>
    </HelmetProvider>
  );
};

export default App;
