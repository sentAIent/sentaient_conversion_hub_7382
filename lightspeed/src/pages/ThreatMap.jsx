import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Map as MapIcon, ShieldAlert, Globe, Crosshair, Zap, Filter, RefreshCw, AlertTriangle } from 'lucide-react';

// Representative global coordinates for major regional edge hubs & threat origins
const THREAT_ORIGINS = [
  { name: 'Frankfurt PoP', x: 520, y: 155, lat: 50.11, lon: 8.68, region: 'EU-Central' },
  { name: 'Ashburn Hub (US-East)', x: 260, y: 180, lat: 39.04, lon: -77.48, region: 'US-East' },
  { name: 'Singapore Gateway', x: 740, y: 265, lat: 1.35, lon: 103.82, region: 'AP-Southeast' },
  { name: 'Tokyo Node', x: 830, y: 195, lat: 35.67, lon: 139.65, region: 'AP-Northeast' },
  { name: 'São Paulo Transit', x: 340, y: 340, lat: -23.55, lon: -46.63, region: 'SA-East' },
  { name: 'Sydney Hub', x: 865, y: 360, lat: -33.86, lon: 151.20, region: 'AP-Southeast-2' },
  { name: 'London Edge', x: 495, y: 145, lat: 51.50, lon: -0.12, region: 'EU-West' },
  { name: 'Hong Kong Node', x: 760, y: 220, lat: 22.31, lon: 114.16, region: 'AP-East' }
];

const TARGET_ENTERPRISE_HUB = { x: 260, y: 180, name: 'LightSpeed Sovereign Core (Ashburn VPC)' };

const INITIAL_THREATS = [
  { id: 'TH-901', source: 'Hong Kong Node', type: 'IAM Bruteforce ClickOps Bypass', severity: 'Critical', qps: '14,200', blocked: true, timestamp: '10s ago' },
  { id: 'TH-902', source: 'Frankfurt PoP', type: 'SSRF Cloud Metadata Exfil', severity: 'High', qps: '3,800', blocked: true, timestamp: '24s ago' },
  { id: 'TH-903', source: 'São Paulo Transit', type: 'DDoS SYN Flood Vector', severity: 'Medium', qps: '48,000', blocked: true, timestamp: '45s ago' },
  { id: 'TH-904', source: 'Tokyo Node', type: 'Excessive IAM Privilege Escalation', severity: 'Critical', qps: '890', blocked: true, timestamp: '1m ago' },
  { id: 'TH-905', source: 'London Edge', type: 'Credential Stuffing Botnet', severity: 'High', qps: '8,400', blocked: true, timestamp: '2m ago' }
];

export default function ThreatMap() {
  const { user } = useAuth();
  const [threats, setThreats] = useState(INITIAL_THREATS);
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [activeAnimation, setActiveAnimation] = useState(true);
  const [attackCount, setAttackCount] = useState(72940);
  const [selectedThreat, setSelectedThreat] = useState(null);

  useEffect(() => {
    if (!activeAnimation) return;
    const interval = setInterval(() => {
      setAttackCount(prev => prev + Math.floor(Math.random() * 25) + 5);
    }, 1500);
    return () => clearInterval(interval);
  }, [activeAnimation]);

  const triggerAttackSimulation = () => {
    const randomOrigin = THREAT_ORIGINS[Math.floor(Math.random() * THREAT_ORIGINS.length)];
    const types = [
      'Excessive IAM Role Assume Sprawl',
      'ClickOps Unauthorized VPC Peering',
      'Kubernetes RBAC Secret Scraping',
      'S3 Bucket Permissive ACL Ingress',
      'API Key Exfiltration via Browser'
    ];
    const severities = ['Critical', 'High', 'Medium'];
    const newThreat = {
      id: `TH-${Math.floor(1000 + Math.random() * 9000)}`,
      source: randomOrigin.name,
      type: types[Math.floor(Math.random() * types.length)],
      severity: severities[Math.floor(Math.random() * severities.length)],
      qps: `${(Math.random() * 20 + 2).toFixed(1)}k`,
      blocked: true,
      timestamp: 'Just now'
    };
    setThreats(prev => [newThreat, ...prev.slice(0, 9)]);
    setAttackCount(prev => prev + 1200);
  };

  const filteredThreats = activeFilter === 'ALL' 
    ? threats 
    : threats.filter(t => t.severity.toUpperCase() === activeFilter);

  return (
    <div className="page-content fade-in" style={{ padding: '2rem' }}>
      {/* 80% Cloud Breach Value Metric Banner */}
      <div style={{
        background: 'linear-gradient(90deg, rgba(239, 68, 68, 0.15) 0%, rgba(30, 41, 59, 0.6) 100%)',
        border: '1px solid rgba(239, 68, 68, 0.35)',
        borderRadius: '8px',
        padding: '1rem 1.5rem',
        marginBottom: '1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <AlertTriangle color="#ef4444" size={24} />
          <div>
            <div style={{ fontWeight: 700, color: '#f8fafc', fontSize: '0.95rem' }}>
              Core Value Metric: 80% of all cloud breaches stem from excessive IAM permissions or manual ClickOps changes.
            </div>
            <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
              LightSpeed Global Threat Mesh monitors edge ingress and intercepts automated exploitation of overprivileged roles in sub-millisecond real time.
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Total Mitigated Threats:</span>
          <span style={{ fontFamily: 'monospace', fontWeight: 800, color: '#10b981', fontSize: '1.1rem' }}>
            {attackCount.toLocaleString()}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '1.8rem', color: '#f8fafc', margin: 0 }}>
            <Globe color="#3b82f6" size={28} /> Sovereign Global Threat Vector Map
          </h1>
          <p style={{ color: 'var(--text-muted)', margin: '0.3rem 0 0 0', fontSize: '0.9rem' }}>
            Zero-dependency native SVG canvas rendering active edge ingress paths, DDoS mitigation nodes, and ClickOps reconnaissance vectors.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button 
            onClick={triggerAttackSimulation} 
            className="glass-button" 
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderColor: '#ef4444', color: '#fca5a5' }}
          >
            <Zap size={16} /> Simulate Threat Ingress
          </button>
          <button 
            onClick={() => setActiveAnimation(!activeAnimation)} 
            className="glass-button"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <RefreshCw size={16} /> {activeAnimation ? 'Pause Stream' : 'Resume Stream'}
          </button>
        </div>
      </div>

      {/* SVG Geospatial Threat Map */}
      <div style={{
        position: 'relative',
        width: '100%',
        height: '460px',
        background: 'radial-gradient(ellipse at 50% 50%, #0c1729 0%, #050811 100%)',
        borderRadius: '12px',
        border: '1px solid rgba(59, 130, 246, 0.25)',
        overflow: 'hidden',
        boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.7)'
      }}>
        {/* Ambient Grid overlay */}
        <div style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          pointerEvents: 'none'
        }} />

        <svg viewBox="0 0 1000 500" style={{ width: '100%', height: '100%', display: 'block' }}>
          <defs>
            <radialGradient id="targetGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="attackArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.4" />
            </linearGradient>
          </defs>

          {/* Schematic Continents Outlines */}
          <g fill="rgba(30, 41, 59, 0.35)" stroke="rgba(71, 85, 105, 0.3)" strokeWidth="1">
            {/* North America */}
            <path d="M 120 90 L 260 70 L 320 120 L 290 200 L 210 230 L 190 290 L 140 230 L 90 160 Z" />
            {/* South America */}
            <path d="M 230 260 L 320 270 L 370 330 L 320 440 L 260 440 L 220 340 Z" />
            {/* Europe */}
            <path d="M 460 80 L 580 80 L 600 140 L 530 190 L 460 170 L 440 120 Z" />
            {/* Africa */}
            <path d="M 470 190 L 580 190 L 620 280 L 560 410 L 490 350 L 450 250 Z" />
            {/* Asia */}
            <path d="M 600 80 L 880 70 L 920 160 L 860 260 L 730 270 L 650 220 L 590 130 Z" />
            {/* Australia */}
            <path d="M 780 320 L 890 320 L 890 410 L 800 410 Z" />
          </g>

          {/* Attack Arcs from Origins to Target Enterprise Hub */}
          {THREAT_ORIGINS.map((origin, idx) => {
            const midX = (origin.x + TARGET_ENTERPRISE_HUB.x) / 2;
            const midY = Math.min(origin.y, TARGET_ENTERPRISE_HUB.y) - 60;
            const pathD = `M ${origin.x} ${origin.y} Q ${midX} ${midY} ${TARGET_ENTERPRISE_HUB.x} ${TARGET_ENTERPRISE_HUB.y}`;
            return (
              <g key={`arc-${idx}`}>
                <path
                  d={pathD}
                  fill="none"
                  stroke="url(#attackArcGrad)"
                  strokeWidth="1.5"
                  strokeDasharray="6 4"
                  opacity={activeAnimation ? 0.75 : 0.3}
                >
                  {activeAnimation && (
                    <animate
                      attributeName="stroke-dashoffset"
                      values="100;0"
                      dur={`${2 + (idx % 3)}s`}
                      repeatCount="indefinite"
                    />
                  )}
                </path>
              </g>
            );
          })}

          {/* Regional Threat Origin Nodes */}
          {THREAT_ORIGINS.map((node, i) => (
            <g 
              key={`node-${i}`} 
              onClick={() => setSelectedThreat(node)} 
              style={{ cursor: 'pointer' }}
            >
              <circle cx={node.x} cy={node.y} r="7" fill="rgba(239, 68, 68, 0.3)" />
              <circle cx={node.x} cy={node.y} r="4" fill="#ef4444" stroke="#fca5a5" strokeWidth="1" />
              <text x={node.x + 8} y={node.y + 4} fill="#cbd5e1" fontSize="10" fontFamily="sans-serif">
                {node.name}
              </text>
            </g>
          ))}

          {/* Sovereign Core Target Center */}
          <circle cx={TARGET_ENTERPRISE_HUB.x} cy={TARGET_ENTERPRISE_HUB.y} r="28" fill="url(#targetGlow)" />
          <circle cx={TARGET_ENTERPRISE_HUB.x} cy={TARGET_ENTERPRISE_HUB.y} r="8" fill="#3b82f6" stroke="#93c5fd" strokeWidth="2" />
          <circle cx={TARGET_ENTERPRISE_HUB.x} cy={TARGET_ENTERPRISE_HUB.y} r="14" fill="none" stroke="#60a5fa" strokeWidth="1" opacity="0.6">
            <animate attributeName="r" values="8;24;8" dur="3s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.8;0;0.8" dur="3s" repeatCount="indefinite" />
          </circle>
          <text x={TARGET_ENTERPRISE_HUB.x - 70} y={TARGET_ENTERPRISE_HUB.y - 18} fill="#93c5fd" fontSize="11" fontWeight="bold" fontFamily="sans-serif">
            🛡️ Sovereign VPC Core
          </text>
        </svg>

        {/* Floating Telemetry Badge */}
        <div style={{
          position: 'absolute',
          bottom: '12px',
          left: '16px',
          background: 'rgba(15, 23, 42, 0.85)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '6px',
          padding: '6px 12px',
          fontSize: '11px',
          color: '#cbd5e1',
          display: 'flex',
          gap: '12px'
        }}>
          <div><span style={{ color: '#ef4444' }}>●</span> Active Edge Attack Vectors</div>
          <div><span style={{ color: '#3b82f6' }}>●</span> Sovereign Core Ingress Hub</div>
          <div><span style={{ color: '#10b981' }}>●</span> Autonomous eBPF Filter Active</div>
        </div>
      </div>

      {/* Threats Table and Forensics */}
      <div style={{ marginTop: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
          <h3 style={{ margin: 0, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldAlert size={20} color="#f59e0b" /> Real-Time Intercepted Attack Vectors
          </h3>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM'].map(sev => (
              <button
                key={sev}
                onClick={() => setActiveFilter(sev)}
                className="glass-button"
                style={{
                  fontSize: '0.8rem',
                  padding: '0.3rem 0.8rem',
                  background: activeFilter === sev ? 'rgba(59, 130, 246, 0.3)' : 'transparent',
                  borderColor: activeFilter === sev ? '#3b82f6' : 'rgba(255,255,255,0.1)'
                }}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>

        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Threat ID</th>
                <th>Origin PoP / Node</th>
                <th>Attack Vector / Type</th>
                <th>Severity</th>
                <th>Peak Ingress (QPS)</th>
                <th>Mitigation Status</th>
                <th>Recorded</th>
              </tr>
            </thead>
            <tbody>
              {filteredThreats.map(t => (
                <tr key={t.id}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 700, color: '#93c5fd' }}>{t.id}</td>
                  <td>{t.source}</td>
                  <td style={{ color: '#f8fafc', fontWeight: 500 }}>{t.type}</td>
                  <td>
                    <span className={`status-badge ${
                      t.severity === 'Critical' ? 'status-danger' : 
                      t.severity === 'High' ? 'status-warning' : 'status-safe'
                    }`}>
                      {t.severity}
                    </span>
                  </td>
                  <td style={{ fontFamily: 'monospace' }}>{t.qps}</td>
                  <td>
                    <span style={{ color: '#10b981', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.85rem' }}>
                      <Crosshair size={14} /> Severed by eBPF
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{t.timestamp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
