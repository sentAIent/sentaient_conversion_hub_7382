import React, { useState, useEffect, lazy, Suspense } from 'react';
import './index.css';

import { supabase } from './lib/supabase';
import { useAuth } from './contexts/AuthContext';
import { I18nProvider, useI18n } from './contexts/I18nContext';
import SkeletonLoader from './components/SkeletonLoader';
import ChatOpsSidebar from './components/ChatOpsSidebar';

// Route-level code splitting with React.lazy
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Cybersecurity = lazy(() => import('./pages/Cybersecurity'));
const Performance = lazy(() => import('./pages/Performance'));
const Incidents = lazy(() => import('./pages/Incidents'));
const ErrorReference = lazy(() => import('./pages/ErrorReference'));
const AppDirectory = lazy(() => import('./pages/AppDirectory'));
const Settings = lazy(() => import('./pages/Settings'));
const Analytics = lazy(() => import('./pages/Analytics'));
const AppRegistry = lazy(() => import('./pages/AppRegistry'));
const ClientPortal = lazy(() => import('./pages/ClientPortal'));
const AIHardware = lazy(() => import('./pages/AIHardware'));
const AccessLogs = lazy(() => import('./pages/AccessLogs'));
const ThreatMap = lazy(() => import('./pages/ThreatMap'));
const Login = lazy(() => import('./pages/Login'));
const MobileAdminDashboard = lazy(() => import('./pages/MobileAdminDashboard'));
const PhishingSimulator = lazy(() => import('./pages/PhishingSimulator'));
const WalletDashboard = lazy(() => import('./pages/WalletDashboard'));
const VendorCRM = lazy(() => import('./pages/VendorCRM'));
const ComplianceBoard = lazy(() => import('./pages/ComplianceBoard'));
const BlastRadiusSimulator = lazy(() => import('./pages/BlastRadiusSimulator'));
const MCPAgentFirewall = lazy(() => import('./pages/MCPAgentFirewall'));
const RBOMMemoryDrift = lazy(() => import('./pages/RBOMMemoryDrift'));
const SecretSprawlRotator = lazy(() => import('./pages/SecretSprawlRotator'));
const ForensicsFlightRecorder = lazy(() => import('./pages/ForensicsFlightRecorder'));
const CanaryTokensHoneynet = lazy(() => import('./pages/CanaryTokensHoneynet'));
const DPSyntheticDataFoundry = lazy(() => import('./pages/DPSyntheticDataFoundry'));
const RuntimeObservabilityOTel = lazy(() => import('./pages/RuntimeObservabilityOTel'));
const GitOpsRemediation = lazy(() => import('./pages/GitOpsRemediation'));
const ZeroTrustBrowserShield = lazy(() => import('./pages/ZeroTrustBrowserShield'));
const EBPFKernelMicrosegmentation = lazy(() => import('./pages/EBPFKernelMicrosegmentation'));
const CISOWarRoomKillChain = lazy(() => import('./pages/CISOWarRoomKillChain'));
const ContinuousComplianceEvidenceVault = lazy(() => import('./pages/ContinuousComplianceEvidenceVault'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./pages/TermsOfService'));
const InteractiveTrustHub = lazy(() => import('./pages/InteractiveTrustHub'));
const AutonomousIncidentRCA = lazy(() => import('./pages/AutonomousIncidentRCA'));
const FinOpsRightSizing = lazy(() => import('./pages/FinOpsRightSizing'));
const EdgeTrafficCanary = lazy(() => import('./pages/EdgeTrafficCanary'));
const DatabaseBranchingPITR = lazy(() => import('./pages/DatabaseBranchingPITR'));

function AppContent() {
  const { user, role, loading, logout } = useAuth();
  const { locale, setLocale, t } = useI18n();
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [errors, setErrors] = useState([]);
  const [clientToken, setClientToken] = useState(null);

  useEffect(() => {
    // Check for client portal route
    const path = window.location.pathname;
    if (path.startsWith('/client/')) {
      const token = path.split('/client/')[1];
      if (token) {
        setClientToken(token);
        return; // Skip other setup for client portal
      }
    }
    
    // Check for mobile route
    if (path.startsWith('/mobile')) {
      setCurrentPage('mobile-dashboard');
    }

    // Direct routing via hash or path
    const handleRouteSync = () => {
      const hash = window.location.hash.replace(/^#/, '');
      if (hash) {
        setCurrentPage(hash);
        return;
      }
      const p = window.location.pathname;
      if (p.includes('/privacy')) setCurrentPage('privacy-policy');
      else if (p.includes('/terms')) setCurrentPage('terms-of-service');
      else if (p.includes('/trust-hub')) setCurrentPage('trust-hub');
    };
    handleRouteSync();
    window.addEventListener('hashchange', handleRouteSync);

    // 1. Fetch initial incidents
    const fetchIncidents = async () => {
      const { data, error } = await supabase
        .from('incidents')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) {
        console.error('Error fetching incidents:', error);
      } else if (data) {
        // Map database fields to the frontend state structure
        const mappedErrors = data.map(inc => ({
          id: inc.id,
          title: inc.title,
          explanation: inc.explanation,
          fixAction: inc.fix_action,
          fixed: inc.is_fixed
        }));
        setErrors(mappedErrors);
      }
    };

    fetchIncidents();

    // 2. Set up Realtime Subscription
    const channel = supabase
      .channel('public:incidents')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'incidents' }, payload => {
        console.log('Realtime update received!', payload);
        fetchIncidents(); // Quick and easy way to sync state on any change
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener('hashchange', handleRouteSync);
    };
  }, []);

  const handleFixError = async (id) => {
    // Optimistic UI update
    setErrors(errors.map(err => 
      err.id === id ? { ...err, fixed: true } : err
    ));

    // Persist to Supabase
    const { error } = await supabase
      .from('incidents')
      .update({ is_fixed: true })
      .eq('id', id);

    if (error) {
      console.error('Error fixing incident:', error);
    }
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard errors={errors} onFix={handleFixError} />;
      case 'directory':
        return <AppDirectory errors={errors} onFix={handleFixError} />;
      case 'cybersecurity':
        return <Cybersecurity />;
      case 'compliance':
        return <ComplianceBoard />;
      case 'phishing':
        return <PhishingSimulator />;
      case 'wallet':
        return <WalletDashboard />;
      case 'vendor':
        return <VendorCRM />;
      case 'registry':
        return <AppRegistry />;
      case 'performance':
        return <Performance />;
      case 'incidents':
        return <Incidents />;
      case 'errors':
        return <ErrorReference errors={errors} onFix={handleFixError} />;
      case 'analytics':
        return <Analytics />;
      case 'ai-hardware':
        return <AIHardware />;
      case 'settings':
        return <Settings />;
      case 'mobile-dashboard':
        return <MobileAdminDashboard />;
      case 'blast-radius':
        return <BlastRadiusSimulator />;
      case 'mcp-firewall':
        return <MCPAgentFirewall />;
      case 'rbom-drift':
        return <RBOMMemoryDrift />;
      case 'secret-rotator':
        return <SecretSprawlRotator />;
      case 'forensics-recorder':
        return <ForensicsFlightRecorder />;
      case 'canary-honeynet':
        return <CanaryTokensHoneynet />;
      case 'dp-foundry':
        return <DPSyntheticDataFoundry />;
      case 'runtime-otel':
        return <RuntimeObservabilityOTel />;
      case 'gitops-remediation':
        return <GitOpsRemediation />;
      case 'zerotrust-shield':
        return <ZeroTrustBrowserShield />;
      case 'ebpf-microsegmentation':
        return <EBPFKernelMicrosegmentation />;
      case 'ciso-war-room':
        return <CISOWarRoomKillChain />;
      case 'compliance-evidence-vault':
        return <ContinuousComplianceEvidenceVault />;
      case 'access-logs':
        return <AccessLogs />;
      case 'threat-map':
        return <ThreatMap />;
      case 'privacy-policy':
        return <PrivacyPolicy onBack={() => setCurrentPage('dashboard')} />;
      case 'terms-of-service':
        return <TermsOfService onBack={() => setCurrentPage('dashboard')} />;
      case 'trust-hub':
        return <InteractiveTrustHub onBack={() => setCurrentPage('dashboard')} />;
      case 'autonomous-rca':
        return <AutonomousIncidentRCA />;
      case 'finops-rightsizing':
        return <FinOpsRightSizing />;
      case 'edge-traffic-canary':
        return <EdgeTrafficCanary />;
      case 'database-branching':
        return <DatabaseBranchingPITR />;
      default:
        return <Dashboard errors={errors} onFix={handleFixError} />;
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: 'white' }}>
        <SkeletonLoader count={4} height="28px" width="300px" />
      </div>
    );
  }

  if (!user && !clientToken) {
    if (currentPage === 'privacy-policy' || currentPage === 'terms-of-service' || currentPage === 'trust-hub') {
      return (
        <Suspense fallback={<div style={{ padding: '2rem' }}><SkeletonLoader count={10} height="24px" /></div>}>
          {renderPage()}
        </Suspense>
      );
    }
    return (
      <Suspense fallback={<div style={{ padding: '2rem' }}><SkeletonLoader count={8} height="28px" /></div>}>
        <Login onNavigate={(p) => setCurrentPage(p)} />
      </Suspense>
    );
  }

  if (clientToken) {
    // Render ClientPortal without sidebar and header
    return (
      <div className="app-container" style={{ display: 'block' }}>
        <ClientPortal token={clientToken} />
      </div>
    );
  }

  return (
    <div className="app-container">
      {currentPage !== 'mobile-dashboard' && (
        <header className="top-nav" role="banner">
          <div className="logo" style={{ cursor: 'pointer' }} onClick={() => setCurrentPage('dashboard')}>LightSpeed</div>
          <div className="nav-actions" style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', flexWrap: 'wrap' }}>
            <span style={{ background: 'rgba(0, 255, 204, 0.12)', border: '1px solid rgba(0, 255, 204, 0.3)', color: '#00ffcc', padding: '0.2rem 0.5rem', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600 }}>
              ⚡ Sovereign Tier
            </span>
            <select
              value={locale}
              onChange={(e) => setLocale(e.target.value)}
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '6px',
                color: '#fff',
                padding: '0.2rem 0.4rem',
                fontSize: '0.75rem',
                cursor: 'pointer',
                outline: 'none'
              }}
              title="Select Interface Language"
            >
              <option value="en" style={{ background: '#111' }}>🌐 English (US)</option>
              <option value="es" style={{ background: '#111' }}>🌐 Español</option>
              <option value="de" style={{ background: '#111' }}>🌐 Deutsch</option>
              <option value="ja" style={{ background: '#111' }}>🌐 日本語</option>
              <option value="ar" style={{ background: '#111' }}>🌐 العربية (RTL)</option>
            </select>
            <div className="status-indicator safe"></div>
            <span>{t('systemHealthy')}</span>
            {user && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginLeft: '0.5rem', paddingLeft: '0.5rem', borderLeft: '1px solid rgba(255,255,255,0.1)' }}>
                <span style={{ color: 'var(--text-muted)' }}>{user.email} ({role || 'Guest'})</span>
                <button onClick={logout} className="glass-button" style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }}>{t('logout')}</button>
              </div>
            )}
          </div>
        </header>
      )}
      
      <div className="main-content">
        {currentPage !== 'mobile-dashboard' && (
          <aside className="sidebar">
            <nav aria-label="Main Navigation">
              {(!role || role === 'ciso') && (
                <a href="#dashboard" className={currentPage === 'dashboard' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('dashboard'); }}>
                  Dashboard
                </a>
              )}
              
              {(!role || role === 'devops') && (
                <a href="#directory" className={currentPage === 'directory' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('directory'); }}>
                  App Directory
                </a>
              )}

              {(!role || role === 'ciso' || role === 'secops') && (
                <a href="#cybersecurity" className={currentPage === 'cybersecurity' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('cybersecurity'); }}>
                  Cybersecurity
                </a>
              )}

              {(!role || role === 'ciso' || role === 'secops') && (
                <a href="#compliance" className={currentPage === 'compliance' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('compliance'); }}>
                  Compliance
                </a>
              )}

              {(!role || role === 'ciso' || role === 'secops') && (
                <a href="#phishing" className={currentPage === 'phishing' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('phishing'); }}>
                  Phishing Simulator
                </a>
              )}

              {(!role || role === 'ciso') && (
                <a href="#wallet" className={currentPage === 'wallet' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('wallet'); }}>
                  Solvent Wallet
                </a>
              )}

              {(!role || role === 'ciso' || role === 'secops') && (
                <a href="#vendor" className={currentPage === 'vendor' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('vendor'); }}>
                  Vendor CRM
                </a>
              )}

              {(!role || role === 'devops') && (
                <a href="#performance" className={currentPage === 'performance' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('performance'); }}>
                  Performance
                </a>
              )}

              {(!role || role === 'ciso' || role === 'devops') && (
                <a href="#registry" className={currentPage === 'registry' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('registry'); }}>
                  App Registry
                </a>
              )}

              {(!role || role === 'secops') && (
                <a href="#incidents" className={currentPage === 'incidents' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('incidents'); }}>
                  Incidents
                </a>
              )}

              {(!role || role === 'secops') && (
                <a href="#errors" className={currentPage === 'errors' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('errors'); }}>
                  Error Reference
                </a>
              )}

              {(!role || role === 'devops') && (
                <a href="#analytics" className={currentPage === 'analytics' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('analytics'); }}>
                  Analytics
                </a>
              )}

              {(!role || role === 'ciso' || role === 'devops') && (
                <a href="#settings" className={currentPage === 'settings' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('settings'); }}>
                  Settings
                </a>
              )}

              {(!role || role === 'ciso' || role === 'secops') && (
                <a href="#blast-radius" className={currentPage === 'blast-radius' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('blast-radius'); }}>
                  Blast Radius Simulator
                </a>
              )}

              {(!role || role === 'ciso' || role === 'devops') && (
                <a href="#mcp-firewall" className={currentPage === 'mcp-firewall' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('mcp-firewall'); }}>
                  MCP Agent Firewall
                </a>
              )}

              {(!role || role === 'ciso' || role === 'secops') && (
                <a href="#rbom-drift" className={currentPage === 'rbom-drift' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('rbom-drift'); }}>
                  RBOM & Memory Drift
                </a>
              )}

              {(!role || role === 'ciso' || role === 'secops') && (
                <a href="#secret-rotator" className={currentPage === 'secret-rotator' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('secret-rotator'); }}>
                  Secret Sprawl & Rotator
                </a>
              )}

              {(!role || role === 'ciso' || role === 'secops') && (
                <a href="#forensics-recorder" className={currentPage === 'forensics-recorder' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('forensics-recorder'); }}>
                  Forensics Flight Recorder
                </a>
              )}

              {(!role || role === 'ciso' || role === 'secops') && (
                <a href="#canary-honeynet" className={currentPage === 'canary-honeynet' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('canary-honeynet'); }}>
                  Canary Honeynet
                </a>
              )}

              {(!role || role === 'ciso' || role === 'secops') && (
                <a href="#dp-foundry" className={currentPage === 'dp-foundry' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('dp-foundry'); }}>
                  DP Synthetic Data
                </a>
              )}

              {(!role || role === 'devops' || role === 'secops') && (
                <a href="#runtime-otel" className={currentPage === 'runtime-otel' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('runtime-otel'); }}>
                  Runtime & OTel
                </a>
              )}

              {(!role || role === 'devops' || role === 'ciso') && (
                <a href="#gitops-remediation" className={currentPage === 'gitops-remediation' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('gitops-remediation'); }}>
                  GitOps Remediation
                </a>
              )}

              {(!role || role === 'ciso' || role === 'secops') && (
                <a href="#zerotrust-shield" className={currentPage === 'zerotrust-shield' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('zerotrust-shield'); }}>
                  Zero-Trust Shield
                </a>
              )}

              {(!role || role === 'devops' || role === 'secops') && (
                <a href="#ebpf-microsegmentation" className={currentPage === 'ebpf-microsegmentation' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('ebpf-microsegmentation'); }}>
                  eBPF Micro-Segmentation
                </a>
              )}

              {(!role || role === 'ciso' || role === 'secops') && (
                <a href="#ciso-war-room" className={currentPage === 'ciso-war-room' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('ciso-war-room'); }}>
                  CISO War Room & Kill-Chain
                </a>
              )}

              {(!role || role === 'ciso' || role === 'devops' || role === 'secops') && (
                <a href="#compliance-evidence-vault" className={currentPage === 'compliance-evidence-vault' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('compliance-evidence-vault'); }}>
                  Compliance Evidence Vault
                </a>
              )}

              {(!role || role === 'devops' || role === 'secops') && (
                <a href="#access-logs" className={currentPage === 'access-logs' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('access-logs'); }}>
                  Access Logs
                </a>
              )}

              {(!role || role === 'ciso' || role === 'secops') && (
                <a href="#threat-map" className={currentPage === 'threat-map' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('threat-map'); }}>
                  Global Threat Map
                </a>
              )}

              <div style={{ margin: '1rem 0.5rem 0.5rem', padding: '0.5rem 0 0', borderTop: '1px solid rgba(255,255,255,0.1)', fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em' }}>
                AI CTO & Cloud Ops
              </div>
              <a href="#autonomous-rca" className={currentPage === 'autonomous-rca' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('autonomous-rca'); }}>
                ⚡ Incident RCA & Rollback
              </a>
              <a href="#finops-rightsizing" className={currentPage === 'finops-rightsizing' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('finops-rightsizing'); }}>
                💰 FinOps & GPU Right-Sizing
              </a>
              <a href="#edge-traffic-canary" className={currentPage === 'edge-traffic-canary' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('edge-traffic-canary'); }}>
                🔀 Edge Traffic & Canary
              </a>
              <a href="#database-branching" className={currentPage === 'database-branching' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('database-branching'); }}>
                🌿 DB Branching & PITR
              </a>

              <div style={{ margin: '1rem 0.5rem 0.5rem', padding: '0.5rem 0 0', borderTop: '1px solid rgba(255,255,255,0.1)', fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em' }}>
                Trust & Compliance
              </div>
              <a href="#trust-hub" className={currentPage === 'trust-hub' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('trust-hub'); }}>
                🛡️ Trust Hub & Simulator
              </a>
              <a href="#privacy-policy" className={currentPage === 'privacy-policy' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('privacy-policy'); }}>
                🔒 Privacy Policy
              </a>
              <a href="#terms-of-service" className={currentPage === 'terms-of-service' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setCurrentPage('terms-of-service'); }}>
                📜 Terms of Service
              </a>
              <a href="/account-deletion.html" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-muted)' }}>
                🗑️ Account Deletion
              </a>
            </nav>
          </aside>
        )}
        
        <main id="main-content" role="main" className={currentPage === 'mobile-dashboard' ? "mobile-main-override" : "dashboard"}>
          <Suspense fallback={<div style={{ padding: '2rem' }}><SkeletonLoader count={8} height="28px" /></div>}>
            {renderPage()}
          </Suspense>
        </main>
        
        {currentPage !== 'mobile-dashboard' && <ChatOpsSidebar />}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <AppContent />
    </I18nProvider>
  );
}
