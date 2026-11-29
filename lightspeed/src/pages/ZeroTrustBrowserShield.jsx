import React, { useState } from 'react';
import { 
  ShieldCheck, 
  ShieldAlert, 
  AlertTriangle, 
  CheckCircle, 
  Lock, 
  Fingerprint, 
  Clipboard, 
  Globe, 
  Laptop, 
  Smartphone, 
  Eye, 
  RefreshCw, 
  Terminal, 
  Zap, 
  Sliders 
} from 'lucide-react';

export default function ZeroTrustBrowserShield() {
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [isPromptingBiometric, setIsPromptingBiometric] = useState(false);

  const [dlpEvents, setDlpEvents] = useState([
    {
      id: 'dlp-evt-9182',
      employee: 'Sarah Jenkins (Full-Stack Engineer)',
      workstation: 'Sarahs-MacBook-Pro.local (macOS Sonoma 14.5)',
      targetDomain: 'untrusted-ai-tool.external (External Web Prompt)',
      clipboardPayload: 'const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...";',
      status: 'BLOCKED_BY_DLP_SHIELD',
      actionTaken: 'Clipboard paste intercepted & cleared; zero secret egress permitted',
      classification: 'CRITICAL_SECRET_LEAKAGE',
      riskScore: 99,
      timestamp: 'Just now'
    },
    {
      id: 'dlp-evt-4910',
      employee: 'David Miller (Finance Lead)',
      workstation: 'Dell-Latitude-7420 (Windows 11 Enterprise)',
      targetDomain: 'online-pdf-compressor-free.org',
      clipboardPayload: 'Q3_Raw_Customer_Bank_Account_Ledger.csv (Contains 4,200 Routing Numbers)',
      status: 'BLOCKED_BY_DLP_SHIELD',
      actionTaken: 'Unencrypted file upload intercepted by Chrome Enterprise Extension',
      classification: 'HIGH_FINANCIAL_PII_LEAKAGE',
      riskScore: 94,
      timestamp: '8 mins ago'
    },
    {
      id: 'dlp-evt-1029',
      employee: 'Alex Chen (SecOps Analyst)',
      workstation: 'Admin-MacStudio (macOS Sequoia 15.1)',
      targetDomain: 'lightspeed.sentaient.com/admin/break-glass',
      clipboardPayload: 'Biometric WebAuthn FIDO2 TouchID Signature Validation',
      status: 'BIOMETRIC_ELEVATION_GRANTED',
      actionTaken: 'Hardware Secure Enclave signature verified. Temporary 15m session unlocked.',
      classification: 'AUTHORIZED_AUDITED_ACCESS',
      riskScore: 10,
      timestamp: '25 mins ago'
    }
  ]);

  const [activePolicies] = useState([
    { name: 'AI Portal DLP Paste Blocker', status: 'ACTIVE_ENFORCED', rule: 'Disallow clipboard paste of strings matching high-entropy regex into unapproved LLM tools' },
    { name: 'Zero-Trust Browser Phishing Interceptor', status: 'ACTIVE_ENFORCED', rule: 'Kill tabs navigating to newly registered domains (<3 days old) with high typo-squatting similarity' },
    { name: 'Hardware Biometric Admin Step-Up', status: 'ACTIVE_ENFORCED', rule: 'Prompt Apple TouchID / Windows Hello FIDO2 hardware key before any IAM role mutation' }
  ]);

  const handleTestBiometricPrompt = () => {
    setIsPromptingBiometric(true);
    setTimeout(() => {
      setIsPromptingBiometric(false);
      alert('Hardware Biometric WebAuthn Verified!\n\nApple TouchID / FIDO2 security token cryptographic challenge verified against local TPM / Secure Enclave. Zero-trust session elevation authorized.');
    }, 900);
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-purple-950/60 via-slate-900 to-indigo-950/50 border border-purple-500/40 rounded-xl p-5 shadow-2xl backdrop-blur-md">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-purple-500/20 border border-purple-500/50 rounded-lg text-purple-400">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                Multi-Platform Zero-Trust Endpoint & Browser Shield
                <span className="text-xs bg-purple-500/20 text-purple-400 border border-purple-500/30 px-2 py-0.5 rounded-full font-mono">
                  Chrome Extension & Native Host Guard
                </span>
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Real-time clipboard Data Loss Prevention (DLP), AI paste interception, phishing tab neutralization, and hardware WebAuthn biometric access elevation across macOS, Windows, and Chrome.
              </p>
            </div>
          </div>
          <div className="hidden lg:flex items-center gap-3 bg-slate-950/60 border border-slate-800 rounded-lg px-4 py-3 text-right">
            <div>
              <div className="text-xs font-mono text-purple-400">MULTI-PLATFORM SHIELD</div>
              <div className="text-xs text-slate-300">Chrome MV3 &bull; Apple macOS & iOS &bull; Android Play Integrity</div>
            </div>
          </div>
        </div>
      </div>

      {/* 80% Breach Risk Callout */}
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 flex items-center gap-3 text-amber-300 text-sm">
        <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-400" />
        <span>
          <strong>Critical Enterprise Vector:</strong> 80% of all cloud breaches stem from excessive IAM permissions or manual ClickOps changes — the Zero-Trust Shield prevents credential exfiltration and unauthorized web admin elevation at runtime.
        </span>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">PROTECTED ENDPOINTS</span>
            <Globe className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono">482 Workstations</div>
          <div className="text-xs text-slate-400 mt-1">Chrome MV3 + macOS Endpoint Security</div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">BLOCKED DLP PASTES</span>
            <Clipboard className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-2xl font-bold text-red-400 font-mono">
            {dlpEvents.filter(e => e.status === 'BLOCKED_BY_DLP_SHIELD').length} Intercepted
          </div>
          <div className="text-xs text-red-400/80 mt-1">Secrets & PII blocked from external web apps</div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">HARDWARE BIOMETRICS</span>
            <Fingerprint className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 font-mono">100% Enforced</div>
          <div className="text-xs text-emerald-400 mt-1 flex items-center gap-1">
            <CheckCircle className="w-3 h-3" /> FIDO2 WebAuthn Hardware Keys
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">POLICY SYNC LATENCY</span>
            <Zap className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-cyan-400 font-mono">&lt; 1.2s</div>
          <div className="text-xs text-slate-400 mt-1">Global fleet policy push</div>
        </div>
      </div>

      {/* Main Grid: Live DLP Stream & Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Clipboard className="w-5 h-5 text-purple-400" />
              Live Browser DLP & Secret Interception Log
            </h3>
            <button
              onClick={handleTestBiometricPrompt}
              disabled={isPromptingBiometric}
              className="px-3 py-1.5 bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Fingerprint className="w-3.5 h-3.5" />
              Test WebAuthn Elevation Gate
            </button>
          </div>

          <div className="space-y-3">
            {dlpEvents.map((event) => (
              <div 
                key={event.id}
                onClick={() => setSelectedIncident(event)}
                className={`p-4 rounded-xl border transition-all cursor-pointer backdrop-blur-sm ${
                  selectedIncident?.id === event.id 
                    ? 'bg-slate-800/80 border-purple-500 shadow-lg shadow-purple-500/10' 
                    : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white">{event.employee}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded font-mono ${
                        event.status === 'BLOCKED_BY_DLP_SHIELD'
                          ? 'bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse font-bold'
                          : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      }`}>
                        {event.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1 font-mono">
                      Target: <span className="text-amber-300">{event.targetDomain}</span> &bull; Workstation: <span className="text-slate-300">{event.workstation}</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-xs text-slate-500 font-mono">{event.timestamp}</span>
                    <div className="text-xs font-bold text-red-400 font-mono mt-0.5">Risk: {event.riskScore}/100</div>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-800/80 text-xs">
                  <div className="text-slate-400 font-medium">Intercepted Content Preview:</div>
                  <div className="text-red-300/90 font-mono mt-0.5 truncate">{event.clipboardPayload}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Active Fleet Policies */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3 backdrop-blur-sm">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Sliders className="w-5 h-5 text-indigo-400" />
              Active Enterprise Zero-Trust Fleet Policies
            </h3>
            <div className="space-y-2">
              {activePolicies.map((pol, idx) => (
                <div key={idx} className="p-3 bg-slate-950/80 rounded border border-slate-800 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-white block">{pol.name}</span>
                    <span className="text-slate-400 text-[11px] mt-0.5 block">{pol.rule}</span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded font-mono">
                    {pol.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Incident Payload & Action Inspector */}
        <div className="space-y-4">
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <Eye className="w-5 h-5 text-purple-400" />
            Clipboard Forensics & Action Detail
          </h3>

          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4 backdrop-blur-sm">
            {selectedIncident ? (
              <>
                <div className="pb-3 border-b border-slate-800">
                  <h4 className="font-semibold text-white text-sm">{selectedIncident.employee}</h4>
                  <div className="text-xs text-slate-400 font-mono mt-0.5">{selectedIncident.id} &bull; {selectedIncident.classification}</div>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-slate-400 block mb-1">Raw Intercepted Clipboard String:</span>
                    <pre className="p-3 bg-slate-950/90 rounded border border-slate-800 text-red-300 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap">
                      {selectedIncident.clipboardPayload}
                    </pre>
                  </div>

                  <div>
                    <span className="text-slate-400 block mb-1">Automated Protective Action:</span>
                    <div className="p-2.5 bg-slate-950/80 rounded border border-slate-800 text-slate-200 font-mono text-[11px]">
                      {selectedIncident.actionTaken}
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => alert(`Zero-Trust lockdown enforced on workstation: ${selectedIncident.workstation}. Browser active sessions suspended until biometric re-attestation.`)}
                    className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-lg font-semibold text-xs transition-all shadow-lg shadow-purple-500/20 flex items-center justify-center gap-1.5"
                  >
                    <Lock className="w-4 h-4" />
                    Lock Down Workstation Browser Session
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center py-12 text-slate-500 text-sm">
                <ShieldCheck className="w-10 h-10 mx-auto mb-2 text-slate-600" />
                Select an intercepted clipboard event on the left to inspect raw secret contents, domain classifications, and workstation isolation actions.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
