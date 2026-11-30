// Unified Ecosystem Bridge: Single source of truth for active apps, cross-app workflows,
// role-based stacks, and live telemetry across the 3D Hub and 14+ standalone platforms.
// Note: Sphinx is Real Estate & Geospatial Intelligence; CloveH2O is excluded until launch-ready.

export const ECOSYSTEM_CATEGORIES = [
  'All',
  'Real Estate & Geospatial',
  'Finance & Quant',
  'Autonomous Ops & Growth',
  'Engineering & Security',
  'Performance, Gaming & Social',
];

export const ECOSYSTEM_APPS = [
  {
    id: 'sphinx',
    name: 'Sphinx',
    stationIndex: 9,
    category: 'Real Estate & Geospatial',
    tagline: 'Real Estate Intelligence, Parcel Recon & Geospatial Analytics',
    color: '#F59E0B',
    appUrl: '/sphinx/',
    sandboxType: 'real-estate',
    bridges: ['Legal Eagle (Deed & Lease Audit)', 'Liquid (Property GAAP & Cap-Ex)', 'Maya (Buyer/Tenant Concierge)'],
  },
  {
    id: 'contango',
    name: 'Contango',
    stationIndex: 7,
    category: 'Finance & Quant',
    tagline: 'Algorithmic Trading & High-Frequency Market Intelligence',
    color: '#22C55E',
    appUrl: '/contango/',
    sandboxType: 'contango-liquid',
    bridges: ['Liquid (Auto-Sync Fills to GAAP/Tax)', 'FantasyQuant (Risk & Kelly Modeling)'],
  },
  {
    id: 'liquid',
    name: 'Liquid',
    stationIndex: 10,
    category: 'Finance & Quant',
    tagline: 'Financial Intelligence, Autonomous Accounting, Tax & Token Minting',
    color: '#00FF88',
    appUrl: '/liquid',
    sandboxType: 'contango-liquid',
    bridges: ['Contango (Live Trade Ingestion)', 'Sphinx (Real Estate Portfolio P&L)', 'Pyramid (Profit Attribution)'],
  },
  {
    id: 'fantasy',
    name: 'FantasyQuant',
    stationIndex: 6,
    category: 'Finance & Quant',
    tagline: 'Quantitative Sports Analytics, Odds & Syndicate Modeling',
    color: '#00FF88',
    appUrl: '/fantasyquant',
    sandboxType: 'fantasy-quant',
    bridges: ['Contango (Volatility & Kelly Sizing)', 'Liquid (Bankroll Accounting)'],
  },
  {
    id: 'pyramid',
    name: 'Pyramid',
    stationIndex: 12,
    category: 'Autonomous Ops & Growth',
    tagline: 'Autonomous Profit Engine, AI Dubbing Studio & Strategic Execution',
    color: '#00E5FF',
    appUrl: '/pyramid',
    sandboxType: 'revenue-loop',
    bridges: ['Autopilot (Campaign Launch)', 'Maya (Inbound Lead Closing)', 'Liquid (Revenue Ledger)'],
  },
  {
    id: 'autopilot',
    name: 'Autopilot',
    stationIndex: 5,
    category: 'Autonomous Ops & Growth',
    tagline: 'Autonomous Marketing Engine & Omnichannel Conversion Campaigns',
    color: '#10B981',
    appUrl: '/autopilot',
    sandboxType: 'revenue-loop',
    bridges: ['Pyramid (Opportunity Selection)', 'Maya (24/7 Follow-Up)', 'Sphinx (Local Geo-Targeting)'],
  },
  {
    id: 'maya',
    name: 'Maya',
    stationIndex: 11,
    category: 'Autonomous Ops & Growth',
    tagline: 'Empathetic 3D/Holographic AI Representative for Sales & Support',
    color: '#818CF8',
    appUrl: '/maya/index.html',
    sandboxType: 'maya-concierge',
    bridges: ['Autopilot (Lead Qualification)', 'Pyramid (Revenue Execution)', 'Sphinx (Property Tours)'],
  },
  {
    id: 'matrix',
    name: 'Matrix',
    stationIndex: 13,
    category: 'Engineering & Security',
    tagline: 'Autonomous Production Code Generation & Deep Technical Research',
    color: '#00FF44',
    appUrl: '/matrix',
    sandboxType: 'matrix-lightspeed',
    bridges: ['LightSpeed (Zero-Trust Deployment)', 'Legal Eagle (License & IP Check)'],
  },
  {
    id: 'lightspeed',
    name: 'LightSpeed',
    stationIndex: 14,
    category: 'Engineering & Security',
    tagline: 'Autonomous AI CTO, Zero-Trust Cyber-Defense & Sub-10ms Edge',
    color: '#00A3FF',
    appUrl: '/lightspeed/',
    sandboxType: 'matrix-lightspeed',
    bridges: ['Matrix (CI/CD Architecture)', 'Legal Eagle (Compliance & SLA)'],
  },
  {
    id: 'legal',
    name: 'Legal Eagle',
    stationIndex: 4,
    category: 'Engineering & Security',
    tagline: 'Autonomous Contract Audit, Bouvier/Black Law & Legal Defense',
    color: '#D4AF37',
    appUrl: '/legaleagle/',
    sandboxType: 'legal-audit',
    bridges: ['Sphinx (Real Estate Deeds & Leases)', 'Liquid (Entity & Tax Compliance)', 'Matrix (IP Review)'],
  },
  {
    id: 'mindwave',
    name: 'MindWave',
    stationIndex: 1,
    category: 'Performance, Gaming & Social',
    tagline: 'Cognitive Audio, Binaural Neuro-Acoustic Focus & Flow States',
    color: '#38BDF8',
    appUrl: '/mindwave-friday.html',
    sandboxType: 'mindwave-audio',
    bridges: ['Elevate (Peak Performance Protocol)', 'Interstellar (Immersive Spatial Audio)'],
  },
  {
    id: 'elevate',
    name: 'Elevate',
    stationIndex: 8,
    category: 'Performance, Gaming & Social',
    tagline: 'High-Altitude Personal Performance & Resilience Intelligence',
    color: '#00FFFF',
    appUrl: null,
    sandboxType: 'mindwave-audio',
    bridges: ['MindWave (Neuro-Acoustic Recovery)', 'Icebreaker (Real-World Community)'],
  },
  {
    id: 'icebreaker',
    name: 'Icebreaker',
    stationIndex: 2,
    category: 'Performance, Gaming & Social',
    tagline: 'Real-World Venue Discovery & Live Human Connections',
    color: '#FF6600',
    appUrl: '/icebreaker/',
    sandboxType: 'social-game',
    bridges: ['Maya (Host Concierge)', 'Autopilot (Venue Growth)'],
  },
  {
    id: 'interstellar',
    name: 'Interstellar',
    stationIndex: 3,
    category: 'Performance, Gaming & Social',
    tagline: '3D Spatial Strategy & Autonomous Fleet Simulation',
    color: '#00D2FF',
    appUrl: '/interstellar-game/',
    sandboxType: 'social-game',
    bridges: ['MindWave (Adaptive Soundscape)', 'Matrix (Procedural Simulation)'],
  },
  {
    id: 'sentaient',
    name: 'sentAIent',
    stationIndex: 16,
    category: 'Autonomous Ops & Growth',
    tagline: 'Unified AI Venture Lab & Ecosystem Command Hub',
    color: '#60A9FF',
    appUrl: '/landing',
    sandboxType: 'revenue-loop',
    bridges: ['All 14 Active Platforms'],
  },
];

export const ROLE_STACKS = [
  {
    id: 'real-estate',
    name: 'Real Estate & Asset Suite (4 Apps)',
    badge: '4 APPS • SAVE 25%',
    description: 'Parcel recon, zoning & cap-rate intelligence bridged directly with lease/deed legal audits, portfolio GAAP accounting, and 24/7 buyer concierge.',
    appIds: ['sphinx', 'legal', 'liquid', 'maya'],
    monthlyPrice: 185,
    stripeProductKey: 'stack_real_estate',
    accent: '#F59E0B',
  },
  {
    id: 'quant-finance',
    name: 'Alpha, Quant & Treasury Suite (3 Apps)',
    badge: '3 APPS • SAVE 24%',
    description: 'High-frequency market execution bridged automatically into real-time GAAP accounting, tax-loss harvesting, and quantitative Kelly-criterion sizing.',
    appIds: ['contango', 'liquid', 'fantasy'],
    monthlyPrice: 149,
    stripeProductKey: 'stack_quant_finance',
    accent: '#22C55E',
  },
  {
    id: 'autonomous-founder',
    name: 'Autonomous Revenue & Ops Suite (4 Apps)',
    badge: '4 APPS • SAVE 26%',
    description: 'End-to-end revenue loop: Pyramid models P&L strategy, Autopilot launches campaigns, Maya closes leads, and Legal Eagle redlines contracts.',
    appIds: ['autopilot', 'maya', 'pyramid', 'legal'],
    monthlyPrice: 219,
    stripeProductKey: 'stack_autonomous_founder',
    accent: '#38BDF8',
  },
  {
    id: 'enterprise-infra',
    name: 'AI CTO & Zero-Trust Suite (4 Apps)',
    badge: '4 APPS • SAVE 25%',
    description: 'Autonomous full-stack code generation paired with zero-ops cloud FinOps, cyber/OSINT threat posture, and automated IP/legal compliance.',
    appIds: ['matrix', 'lightspeed', 'sphinx', 'legal'],
    monthlyPrice: 259,
    stripeProductKey: 'stack_enterprise_infra',
    accent: '#00A3FF',
  },
  {
    id: 'peak-human',
    name: 'Peak Human, Social & Play Suite (4 Apps)',
    badge: '4 APPS • SAVE 28%',
    description: 'Neuro-acoustic focus protocols, alpine telemetry coaching, real-world venue perks, and 3D galactic strategy.',
    appIds: ['mindwave', 'elevate', 'icebreaker', 'interstellar'],
    monthlyPrice: 32.99,
    stripeProductKey: 'stack_peak_human',
    accent: '#A855F7',
  },
];

export function findEcosystemApp(nameOrId) {
  if (!nameOrId) return ECOSYSTEM_APPS[0];
  const norm = String(nameOrId).trim().toLowerCase();
  return (
    ECOSYSTEM_APPS.find(
      (a) =>
        a.id === norm ||
        a.name.toLowerCase() === norm ||
        (norm === 'pyramid' && a.id === 'pyramid') ||
        (norm === 'legal eagle' && a.id === 'legal')
    ) || ECOSYSTEM_APPS[0]
  );
}

export function navigateToWorldByApp(appOrId) {
  const app = typeof appOrId === 'string' ? findEcosystemApp(appOrId) : appOrId;
  if (!app || typeof window === 'undefined') return false;
  if (typeof window.directTeleportTo === 'function') {
    window.directTeleportTo(app.stationIndex);
    return true;
  }
  if (typeof window._goToStation === 'function') {
    window._goToStation(app.stationIndex, 1350);
    return true;
  }
  return false;
}

export async function fetchEcosystemTelemetry() {
  let pyramidTotal = 40058.19;
  let pyramidStreams = 4;
  try {
    const res = await fetch('/pyramid_telemetry.json', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.pillars)) {
        pyramidStreams = data.pillars.length;
        const sum = data.pillars.reduce((acc, p) => {
          const val = parseFloat(String(p.profit || '0').replace(/[^0-9.-]/g, ''));
          return acc + (Number.isFinite(val) ? val : 0);
        }, 0);
        if (sum > 0) pyramidTotal = sum;
      }
    }
  } catch (_) {
    // Fallback to baseline telemetry if offline
  }

  return {
    updatedAt: new Date().toISOString(),
    pyramidProfit: pyramidTotal,
    pyramidStreams,
    contangoLiquidSync: {
      status: 'SYNCED',
      fillsBridged24h: 142,
      netRealizedPnl: '+$18,420.50',
      taxLotsReconciled: '100%',
    },
    realEstateIntel: {
      app: 'Sphinx',
      parcelsIndexed: '14,820',
      avgCapRateAlert: '7.4%',
      deedsAuditedViaLegalEagle: 38,
    },
    edgeDefense: {
      app: 'LightSpeed',
      slaUptime: '99.999%',
      p95LatencyMs: 8.4,
      threatsBlocked24h: 1294,
    },
  };
}

/**
 * Executes a cross-app ecosystem action against `/api/ecosystem/:action` when available,
 * falling back cleanly to a deterministic local preview when running standalone/offline.
 */
export async function runEcosystemBridgeAction(action, payload, localFallbackFn) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`/api/ecosystem/${encodeURIComponent(action)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {}),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const json = await res.json();
      if (json && typeof json === 'object') {
        return { ...json, source: 'live-api' };
      }
    }
  } catch (_) {
    // Graceful offline/local fallback
  }
  return { ...(localFallbackFn ? localFallbackFn(payload) : {}), source: 'local-preview' };
}
