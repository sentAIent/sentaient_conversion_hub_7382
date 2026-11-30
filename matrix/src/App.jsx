import React, { Suspense, lazy, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { DeleteAccountPage, LegalDocPage } from './pages/AccountAndLegal';
import './styles/tailwind.css';
import './styles/index.css';

const AgentStudio = lazy(() => import('./pages/AgentStudio'));

class StudioErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#030712] text-red-400 p-6 font-mono text-xs">
          <div className="max-w-xl w-full bg-slate-900 border border-red-500/30 rounded-xl p-5 space-y-2">
            <div className="font-bold text-sm text-red-300">Matrix UI Runtime Error</div>
            <div className="text-slate-300 break-words">{this.state.error?.message || String(this.state.error)}</div>
            <button
              onClick={() => window.location.reload()}
              className="mt-3 px-3 py-1.5 rounded bg-red-600 text-white font-sans font-semibold"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function ThirdPartyAIConsentBanner() {
  const [consented, setConsented] = useState(() => {
    try { return localStorage.getItem('matrix_ai_consent_v1') === 'true'; } catch { return false; }
  });
  if (consented) return null;

  return (
    <div role="region" aria-label="Third-Party AI Data Consent" className="fixed top-16 right-4 z-50 max-w-sm bg-slate-900/95 backdrop-blur border border-cyan-500/40 rounded-xl p-3.5 shadow-2xl text-xs space-y-2">
      <div className="font-bold text-cyan-300">Third-Party AI Disclosure (Guideline 5.1.2(i))</div>
      <p className="text-slate-300 text-[11px] leading-relaxed">
        Cloud AI reviews send prompts to Gemini/OpenAI only with your consent. Local WebGPU mode stays 100% on-device.
      </p>
      <button
        onClick={() => {
          try { localStorage.setItem('matrix_ai_consent_v1', 'true'); } catch {}
          setConsented(true);
        }}
        className="w-full py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-[11px]"
      >
        Acknowledge &amp; Enable Cloud AI
      </button>
    </div>
  );
}

const PageLoader = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-[#030712] text-cyan-400 font-mono">
    <div className="w-12 h-12 border-2 border-cyan-500/30 border-t-cyan-400 rounded-full animate-spin mb-4 shadow-[0_0_20px_rgba(6,182,212,0.4)]"></div>
    <div className="tracking-widest text-xs uppercase animate-pulse">Initializing Matrix Lab Core...</div>
  </div>
);

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <StudioErrorBoundary>
          <ThirdPartyAIConsentBanner />
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<AgentStudio />} />
              <Route path="/studio" element={<AgentStudio />} />
              <Route path="/competitive" element={<AgentStudio initialSection="competitive_analysis" />} />
              <Route path="/privacy" element={<LegalDocPage mode="privacy" />} />
              <Route path="/tos" element={<LegalDocPage mode="tos" />} />
              <Route path="/delete-account" element={<DeleteAccountPage />} />
              <Route path="/matrix" element={<Navigate to="/" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </StudioErrorBoundary>
      </AuthProvider>
    </BrowserRouter>
  );
}
