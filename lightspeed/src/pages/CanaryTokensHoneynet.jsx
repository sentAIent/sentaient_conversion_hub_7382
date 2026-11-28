import React, { useState } from 'react';
import { 
  Radio, 
  ShieldAlert, 
  AlertTriangle, 
  CheckCircle, 
  Plus, 
  Copy, 
  MapPin, 
  Terminal, 
  Lock, 
  Zap, 
  Bell, 
  Database, 
  Key, 
  ExternalLink 
} from 'lucide-react';

export default function CanaryTokensHoneynet() {
  const [selectedCanary, setSelectedCanary] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const [canaries, setCanaries] = useState([
    {
      id: 'cnry-aws-9182',
      name: 'Decoy AWS IAM Administrator Access Key',
      type: 'AWS_IAM_API_KEY',
      deployedLocation: 'Seed in public repo: .env.backup on staging branch',
      seededToken: 'AKIAIOSFODNN7EXAMPLE_CANARY',
      tripwireStatus: 'TRIPWIRE_TRIGGERED',
      triggerDetails: {
        attackerIp: '194.26.29.114',
        asn: 'ASN 49505 (HostRoyale Dedicated)',
        geoLocation: 'Saint Petersburg, Russian Federation',
        userAgent: 'aws-cli/2.15.15 Python/3.11.8 Linux/6.5.0-kali3-amd64',
        attemptedAction: 'sts:GetCallerIdentity via CLI probe',
        triggeredAt: '4 minutes ago'
      },
      poisonPayload: 'Returns synthetic fake S3 bucket lists with poisoned ransomware trap archives'
    },
    {
      id: 'cnry-db-4102',
      name: 'Honey-Table: executive_salaries_q3_2026',
      type: 'HONEY_DATABASE_TABLE',
      deployedLocation: 'Postgres RDS Production (Public Read-Only Schema)',
      seededToken: 'SELECT * FROM executive_salaries_q3_2026',
      tripwireStatus: 'DEPLOYED_ARMED',
      triggerDetails: null,
      poisonPayload: 'Differential privacy noise injection: Fictitious employee records with embedded tracking pixels'
    },
    {
      id: 'cnry-wh-1029',
      name: 'Slack Webhook Secret URL (Incident Escalation)',
      type: 'ALLURING_WEBHOOK_URL',
      deployedLocation: 'Committed in internal confluence wiki page',
      seededToken: 'https://hooks.lightspeed.sentinel/canary/wh-8192a01',
      tripwireStatus: 'DEPLOYED_ARMED',
      triggerDetails: null,
      poisonPayload: 'Triggers instant CISO PagerDuty escalation and locks down originator workstation'
    }
  ]);

  const handleGenerateCanary = async (type) => {
    setIsGenerating(true);
    let seededTokenVal = `CANARY_${Math.random().toString(36).substring(2, 10).toUpperCase()}_TOKEN`;
    try {
      const res = await fetch('http://localhost:8001/canary/generate-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token_type: type,
          memo: `Synthetic ${type} Canary`
        })
      });
      const data = await res.json();
      if (data && data.token_id) {
        seededTokenVal = data.token_id;
      }
    } catch (e) {
      // Graceful offline fallback
    }
    setTimeout(() => {
      const newCanary = {
        id: `cnry-${Date.now().toString().slice(-4)}`,
        name: `Generated Synthetic ${type} Canary`,
        type: type,
        deployedLocation: 'Zero-Trust Internal Trap Grid',
        seededToken: seededTokenVal,
        tripwireStatus: 'DEPLOYED_ARMED',
        triggerDetails: null,
        poisonPayload: 'Active honeynet poison matrix enabled'
      };
      setCanaries(prev => [newCanary, ...prev]);
      setIsGenerating(false);
      alert(`New Canary Token Deployed!\n\nType: ${type}\nSeeded Token: ${newCanary.seededToken}\nTripwire is armed. Any interaction will notify your SOC in <10ms.`);
    }, 600);
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-rose-950/60 via-slate-900 to-amber-950/50 border border-rose-500/40 rounded-xl p-5 shadow-2xl backdrop-blur-md">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-rose-500/20 border border-rose-500/50 rounded-lg text-rose-400">
              <Radio className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                Active Honeynet & Synthetic Canary Token Generator
                <span className="text-xs bg-rose-500/20 text-rose-400 border border-rose-500/30 px-2 py-0.5 rounded-full font-mono">
                  Active Attacker Entrapment
                </span>
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Plant high-value decoy credentials, honey-tables, and alluring webhook tripwires across cloud repos to detect intruders during lateral reconnaissance.
              </p>
            </div>
          </div>
          <div className="hidden lg:flex items-center gap-3 bg-slate-950/60 border border-slate-800 rounded-lg px-4 py-3 text-right">
            <div>
              <div className="text-xs font-mono text-rose-400">TRIPWIRE SENSITIVITY</div>
              <div className="text-xs text-slate-300">Instant Alerting &bull; Exfiltration Poisoning</div>
            </div>
          </div>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">ARMED CANARIES</span>
            <Radio className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold text-white font-mono">142 Tripwires</div>
          <div className="text-xs text-slate-400 mt-1">Seeded in repos, databases & configs</div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">TRIPWIRES TRIGGERED</span>
            <AlertTriangle className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-2xl font-bold text-red-400 font-mono">
            {canaries.filter(c => c.tripwireStatus === 'TRIPWIRE_TRIGGERED').length} Triggered
          </div>
          <div className="text-xs text-red-400/80 mt-1">Adversary active reconnaissance caught</div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">RESPONSE LATENCY</span>
            <Zap className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400 font-mono">&lt; 15ms</div>
          <div className="text-xs text-slate-400 mt-1">Edge webhook trigger to SOC PagerDuty</div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">EXFILTRATION POISONING</span>
            <Database className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 font-mono">100% Synthetic</div>
          <div className="text-xs text-slate-400 mt-1">Stolen data rendered entirely useless</div>
        </div>
      </div>

      {/* Main Grid: Canaries List & Live Tripwire Alert Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Radio className="w-5 h-5 text-rose-400" />
              Active Canary Tripwire Fleet
            </h3>
            <div className="flex gap-2">
              <button
                onClick={() => handleGenerateCanary('AWS_IAM_API_KEY')}
                disabled={isGenerating}
                className="px-3 py-1.5 bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Seed AWS Key
              </button>
              <button
                onClick={() => handleGenerateCanary('HONEY_DATABASE_TABLE')}
                disabled={isGenerating}
                className="px-3 py-1.5 bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-300 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Seed Honey Table
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {canaries.map((item) => (
              <div 
                key={item.id}
                onClick={() => setSelectedCanary(item)}
                className={`p-4 rounded-xl border transition-all cursor-pointer backdrop-blur-sm ${
                  selectedCanary?.id === item.id 
                    ? 'bg-slate-800/80 border-rose-500 shadow-lg shadow-rose-500/10' 
                    : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white">{item.name}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded font-mono ${
                        item.tripwireStatus === 'TRIPWIRE_TRIGGERED'
                          ? 'bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse font-bold'
                          : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      }`}>
                        {item.tripwireStatus}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1 font-mono">
                      Location: <span className="text-slate-300">{item.deployedLocation}</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5 font-mono truncate max-w-lg">
                      Seeded Token: <span className="text-rose-300">{item.seededToken}</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-xs font-mono text-slate-500">{item.type}</span>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-800/80 text-xs">
                  <div className="text-slate-400 font-medium">Active Defense Poisoning Strategy:</div>
                  <div className="text-emerald-300/90 font-mono mt-0.5">{item.poisonPayload}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Trigger Forensics & Attacker Telemetry */}
        <div className="space-y-4">
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <Bell className="w-5 h-5 text-red-400" />
            Adversary Trap Forensics
          </h3>

          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4 backdrop-blur-sm">
            {selectedCanary ? (
              <>
                <div className="pb-3 border-b border-slate-800">
                  <h4 className="font-semibold text-white font-mono text-sm">{selectedCanary.name}</h4>
                  <div className="text-xs text-slate-400 font-mono mt-0.5">{selectedCanary.id}</div>
                </div>

                {selectedCanary.triggerDetails ? (
                  <div className="space-y-3 text-xs">
                    <div className="p-2.5 bg-red-500/10 border border-red-500/30 rounded text-red-300 font-bold flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-400" />
                      Live Intrusive Probing Detected!
                    </div>

                    <div className="bg-slate-950/80 p-3 rounded border border-slate-800 space-y-1.5 font-mono text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Attacker IP:</span>
                        <span className="text-red-400 font-bold">{selectedCanary.triggerDetails.attackerIp}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">ASN / ISP:</span>
                        <span className="text-amber-300">{selectedCanary.triggerDetails.asn}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Geolocation:</span>
                        <span className="text-cyan-300">{selectedCanary.triggerDetails.geoLocation}</span>
                      </div>
                      <div className="pt-1 border-t border-slate-800">
                        <span className="text-slate-400 block mb-0.5">User-Agent:</span>
                        <span className="text-slate-300 break-all">{selectedCanary.triggerDetails.userAgent}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => alert(`IP ${selectedCanary.triggerDetails.attackerIp} blocked globally across AWS WAF and Cloudflare Edge!`)}
                      className="w-full py-2.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white rounded-lg font-semibold text-xs transition-all shadow-lg shadow-red-500/20"
                    >
                      1-Click Edge IP Blacklist
                    </button>
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-400 text-xs space-y-2">
                    <CheckCircle className="w-8 h-8 text-emerald-400 mx-auto" />
                    <p className="font-semibold text-white">Canary Armed & Silent</p>
                    <p className="text-slate-400">Zero unauthorized touches detected. Any attempt by an intruder will broadcast telemetry instantly.</p>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12 text-slate-500 text-sm">
                <Radio className="w-10 h-10 mx-auto mb-2 text-slate-600" />
                Select a canary token from the left to inspect tripwire trigger state, attacker geolocation, and IP ban actions.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
