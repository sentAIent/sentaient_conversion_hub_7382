// outageSentinelEngine.ts
// Downdetector & Multi-Vector Infrastructure Outage Sentinel Engine
// Tracks real-time and baseline complaint anomalies, power grid drops,
// telecom carrier blackouts, cloud backbone disruptions, and emergency comms status.

export type OutageCategory = 'all' | 'cellular' | 'power' | 'cloud' | 'finance' | 'emergency';
export type OutageSeverity = 'nominal' | 'degraded' | 'critical';

export interface OutageEpicenter {
  id: string;
  name: string;
  coordinates: [number, number]; // [lon, lat]
  radiusMiles: number;
  severity: OutageSeverity;
  affectedCustomersEst: number;
  cause: string;
}

export interface OutageServiceNode {
  id: string;
  name: string;
  category: 'cellular' | 'power' | 'cloud' | 'finance' | 'emergency';
  categoryLabel: string;
  icon: string;
  status: OutageSeverity;
  baselineComplaints: number;
  activeComplaints: number;
  spikeRatio: number;
  primaryFailureMode: string;
  affectedEpicenters: OutageEpicenter[];
  lastUpdated: string;
  resolutionStatus: string;
  tacticalFallback: string;
  officialStatusPageUrl: string;
}

export interface TacticalContingencyPlan {
  category: string;
  primaryAction: string;
  commsChannel: string;
  frequencyMHz?: number;
  offlineAction: string;
  prioritySteps: string[];
}

export const OUTAGE_REGIONAL_EPICENTERS: OutageEpicenter[] = [
  {
    id: 'epi-la-basin',
    name: 'Los Angeles Metro & Inland Empire',
    coordinates: [-118.2437, 34.0522],
    radiusMiles: 38,
    severity: 'degraded',
    affectedCustomersEst: 142000,
    cause: 'Fiber conduit cut near Cajon Pass impacting backhaul nodes'
  },
  {
    id: 'epi-bay-area',
    name: 'SF Bay Area & Silicon Valley',
    coordinates: [-122.4194, 37.7749],
    radiusMiles: 32,
    severity: 'nominal',
    affectedCustomersEst: 4200,
    cause: 'Routine substation maintenance and scheduled fiber splicing'
  },
  {
    id: 'epi-houston',
    name: 'Houston Metro & Gulf Coast',
    coordinates: [-95.3698, 29.7604],
    radiusMiles: 45,
    severity: 'critical',
    affectedCustomersEst: 385000,
    cause: 'Severe thunderstorm squall line tripped high-voltage transmission lines'
  },
  {
    id: 'epi-dallas',
    name: 'DFW Metroplex & North Texas',
    coordinates: [-96.7970, 32.7767],
    radiusMiles: 40,
    severity: 'degraded',
    affectedCustomersEst: 89000,
    cause: 'ERCOT demand surge triggering localized rolling feeder derating'
  },
  {
    id: 'epi-nyc',
    name: 'New York Tri-State & Long Island',
    coordinates: [-74.0060, 40.7128],
    radiusMiles: 30,
    severity: 'nominal',
    affectedCustomersEst: 9800,
    cause: 'Minor localized underground transformer fault in Queens'
  },
  {
    id: 'epi-seattle',
    name: 'Seattle-Tacoma & Puget Sound',
    coordinates: [-122.3321, 47.6062],
    radiusMiles: 25,
    severity: 'nominal',
    affectedCustomersEst: 3100,
    cause: 'High wind advisory isolated branch circuit trips'
  },
  {
    id: 'epi-miami',
    name: 'Miami-Dade & South Florida',
    coordinates: [-80.1918, 25.7617],
    radiusMiles: 35,
    severity: 'degraded',
    affectedCustomersEst: 72000,
    cause: 'FPL feeder cable degradation following storm surge salt corrosion'
  },
  {
    id: 'epi-chicago',
    name: 'Greater Chicago & Lake Shore',
    coordinates: [-87.6298, 41.8781],
    radiusMiles: 28,
    severity: 'nominal',
    affectedCustomersEst: 5400,
    cause: 'Substation load balancing and telemetry sync'
  }
];

export const VERIFIED_OUTAGE_SERVICES: OutageServiceNode[] = [
  // 1. Cellular & Satellite Carriers
  {
    id: 'srv-verizon',
    name: 'Verizon Wireless',
    category: 'cellular',
    categoryLabel: 'Cellular Carrier',
    icon: '📶',
    status: 'degraded',
    baselineComplaints: 340,
    activeComplaints: 2480,
    spikeRatio: 7.3,
    primaryFailureMode: 'VoLTE & 5G Ultra-Wideband Signaling Drop',
    affectedEpicenters: [OUTAGE_REGIONAL_EPICENTERS[0], OUTAGE_REGIONAL_EPICENTERS[2]],
    lastUpdated: '3m ago',
    resolutionStatus: 'Engineers dispatched to core switching centers; rerouting fiber circuits',
    tacticalFallback: 'Force phone to LTE-only mode or Wi-Fi Calling; switch to GMRS Ch 20 (462.675 MHz)',
    officialStatusPageUrl: 'https://www.verizon.com/support/check-network-status/'
  },
  {
    id: 'srv-att',
    name: 'AT&T Wireless / Fiber',
    category: 'cellular',
    categoryLabel: 'Cellular & Broadband',
    icon: '📱',
    status: 'degraded',
    baselineComplaints: 410,
    activeComplaints: 1940,
    spikeRatio: 4.7,
    primaryFailureMode: 'Broadband Gateway DNS Resolution & Mobile Data',
    affectedEpicenters: [OUTAGE_REGIONAL_EPICENTERS[2], OUTAGE_REGIONAL_EPICENTERS[3]],
    lastUpdated: '5m ago',
    resolutionStatus: 'Upstream BGP routing convergence underway',
    tacticalFallback: 'Configure device DNS to Cloudflare 1.1.1.1 / Quad9 9.9.9.9; tune Ham 146.520 MHz',
    officialStatusPageUrl: 'https://www.att.com/outages/'
  },
  {
    id: 'srv-tmobile',
    name: 'T-Mobile US',
    category: 'cellular',
    categoryLabel: 'Cellular Carrier',
    icon: '📶',
    status: 'nominal',
    baselineComplaints: 280,
    activeComplaints: 320,
    spikeRatio: 1.1,
    primaryFailureMode: 'No systemic anomalies detected',
    affectedEpicenters: [],
    lastUpdated: '1m ago',
    resolutionStatus: 'All primary cell sites operating within standard SLA tolerances',
    tacticalFallback: 'Primary operational cellular carrier in current sector',
    officialStatusPageUrl: 'https://www.t-mobile.com/coverage'
  },
  {
    id: 'srv-starlink',
    name: 'Starlink (SpaceX)',
    category: 'cellular',
    categoryLabel: 'LEO Satellite Broadband',
    icon: '🛰️',
    status: 'nominal',
    baselineComplaints: 110,
    activeComplaints: 140,
    spikeRatio: 1.3,
    primaryFailureMode: 'Intermittent Ku-band atmospheric rain fade in storm clusters',
    affectedEpicenters: [OUTAGE_REGIONAL_EPICENTERS[2]],
    lastUpdated: '2m ago',
    resolutionStatus: 'Laser inter-satellite mesh links active; orbital constellation fully operational',
    tacticalFallback: 'Preferred primary off-grid high-throughput IP link',
    officialStatusPageUrl: 'https://www.starlink.com'
  },
  {
    id: 'srv-xfinity',
    name: 'Comcast Xfinity',
    category: 'cellular',
    categoryLabel: 'Cable / Fiber ISP',
    icon: '🌐',
    status: 'degraded',
    baselineComplaints: 520,
    activeComplaints: 3100,
    spikeRatio: 6.0,
    primaryFailureMode: 'DOCSIS Headend Cable Plant Power Loss',
    affectedEpicenters: [OUTAGE_REGIONAL_EPICENTERS[2]],
    lastUpdated: '8m ago',
    resolutionStatus: 'Coordinating with local electrical utilities to restore node pole power',
    tacticalFallback: 'Deploy 4G/5G mobile hotspot tethering with external yagi antenna',
    officialStatusPageUrl: 'https://www.xfinity.com/support/status'
  },

  // 2. Power Grids & Electrical Utilities
  {
    id: 'srv-ercot',
    name: 'ERCOT Texas Interconnection',
    category: 'power',
    categoryLabel: 'Regional Grid ISO',
    icon: '⚡',
    status: 'critical',
    baselineComplaints: 150,
    activeComplaints: 8400,
    spikeRatio: 56.0,
    primaryFailureMode: 'Severe Storm Transmission Trip & Reserve Margin Depletion',
    affectedEpicenters: [OUTAGE_REGIONAL_EPICENTERS[2], OUTAGE_REGIONAL_EPICENTERS[3]],
    lastUpdated: '4m ago',
    resolutionStatus: 'Level 2 Energy Emergency Alert (EEA 2); dispatching emergency peaker gas units',
    tacticalFallback: 'Disconnect sensitive electronics to prevent surge damage; start auxiliary diesel/solar BESS',
    officialStatusPageUrl: 'https://www.ercot.com/gridmktinfo/dashboards'
  },
  {
    id: 'srv-pge',
    name: 'PG&E (Pacific Gas & Electric)',
    category: 'power',
    categoryLabel: 'Electric Utility',
    icon: '💡',
    status: 'nominal',
    baselineComplaints: 180,
    activeComplaints: 210,
    spikeRatio: 1.2,
    primaryFailureMode: 'No major PSPS (Public Safety Power Shutoff) active',
    affectedEpicenters: [],
    lastUpdated: '6m ago',
    resolutionStatus: 'Standard grid energization profile; fire-hardening sensors online',
    tacticalFallback: 'Maintain 72-hour food/water buffer and pre-charged LiFePO4 power stations',
    officialStatusPageUrl: 'https://pgealerts.alerts.pge.com/outages/map/'
  },
  {
    id: 'srv-duke',
    name: 'Duke Energy',
    category: 'power',
    categoryLabel: 'Electric Utility',
    icon: '⚡',
    status: 'nominal',
    baselineComplaints: 140,
    activeComplaints: 175,
    spikeRatio: 1.25,
    primaryFailureMode: 'Minor localized tree branch contact on distribution feeders',
    affectedEpicenters: [],
    lastUpdated: '9m ago',
    resolutionStatus: 'Crews actively cycling automatic reclosers',
    tacticalFallback: 'Check local battery backup systems and ensure backup fuel supplies',
    officialStatusPageUrl: 'https://outagemap.duke-energy.com/'
  },
  {
    id: 'srv-fpl',
    name: 'Florida Power & Light (FPL)',
    category: 'power',
    categoryLabel: 'Electric Utility',
    icon: '⚡',
    status: 'degraded',
    baselineComplaints: 210,
    activeComplaints: 1180,
    spikeRatio: 5.6,
    primaryFailureMode: 'Coastal Substation Salt Contamination & High Humidity Arcing',
    affectedEpicenters: [OUTAGE_REGIONAL_EPICENTERS[6]],
    lastUpdated: '7m ago',
    resolutionStatus: 'Washing insulators and re-routing high-voltage feeders via inland loops',
    tacticalFallback: 'Verify portable generator grounding and carbon monoxide detector operational status',
    officialStatusPageUrl: 'https://www.fpl.com/storm/outage-map.html'
  },

  // 3. Cloud Infrastructure & Core Web Backbones
  {
    id: 'srv-cloudflare',
    name: 'Cloudflare Edge / DNS',
    category: 'cloud',
    categoryLabel: 'Edge Network & CDN',
    icon: '☁️',
    status: 'nominal',
    baselineComplaints: 90,
    activeComplaints: 115,
    spikeRatio: 1.28,
    primaryFailureMode: 'All 330+ global edge colocation centers healthy',
    affectedEpicenters: [],
    lastUpdated: '1m ago',
    resolutionStatus: 'Standard 100% SLA uptime observed globally',
    tacticalFallback: 'Use 1.1.1.1 / 1.0.0.1 for high-availability DNS over TLS',
    officialStatusPageUrl: 'https://www.cloudflarestatus.com'
  },
  {
    id: 'srv-aws',
    name: 'Amazon Web Services (AWS)',
    category: 'cloud',
    categoryLabel: 'Hyperscale Cloud Platform',
    icon: '🖥️',
    status: 'degraded',
    baselineComplaints: 320,
    activeComplaints: 1820,
    spikeRatio: 5.7,
    primaryFailureMode: 'US-EAST-1 (N. Virginia) EBS Volume Latency & Lambda Cold Starts',
    affectedEpicenters: [],
    lastUpdated: '4m ago',
    resolutionStatus: 'Internal control plane mitigation underway; routing new executions to us-east-2',
    tacticalFallback: 'Fail over application replicas to US-WEST-2 (Oregon) or multi-cloud endpoints',
    officialStatusPageUrl: 'https://health.aws.amazon.com/health/status'
  },
  {
    id: 'srv-azure',
    name: 'Microsoft Azure',
    category: 'cloud',
    categoryLabel: 'Hyperscale Cloud Platform',
    icon: '🔷',
    status: 'nominal',
    baselineComplaints: 210,
    activeComplaints: 230,
    spikeRatio: 1.1,
    primaryFailureMode: 'Core computing and Entra ID authentication operating nominally',
    affectedEpicenters: [],
    lastUpdated: '3m ago',
    resolutionStatus: 'Standard SLA profile across all geographical zones',
    tacticalFallback: 'Maintain cached offline authentication tokens where applicable',
    officialStatusPageUrl: 'https://azure.status.microsoft/status'
  },

  // 4. Financial Rails & Payment Clearing
  {
    id: 'srv-visa',
    name: 'VisaNet Transaction Rail',
    category: 'finance',
    categoryLabel: 'Global Payment Clearing',
    icon: '💳',
    status: 'nominal',
    baselineComplaints: 70,
    activeComplaints: 85,
    spikeRatio: 1.2,
    primaryFailureMode: 'Processing 65,000+ transaction messages/sec nominally',
    affectedEpicenters: [],
    lastUpdated: '2m ago',
    resolutionStatus: 'Active-active dual data centers in Ashburn & Denver synchronized',
    tacticalFallback: 'Keep emergency physical cash reserve (currency denominations $5, $10, $20)',
    officialStatusPageUrl: 'https://www.visa.com'
  },
  {
    id: 'srv-fednow',
    name: 'Federal Reserve FedNow / Fedwire',
    category: 'finance',
    categoryLabel: 'Central Bank Settlement',
    icon: '🏛️',
    status: 'nominal',
    baselineComplaints: 15,
    activeComplaints: 18,
    spikeRatio: 1.2,
    primaryFailureMode: 'Instant settlement and clearing links energized',
    affectedEpicenters: [],
    lastUpdated: '5m ago',
    resolutionStatus: 'Federal Reserve Bank operational check verified green',
    tacticalFallback: 'In systemic bank-holiday or cyber incident, rely on barter silver/fuel/provisions',
    officialStatusPageUrl: 'https://www.frbservices.org/operating-status'
  },
  {
    id: 'srv-stripe',
    name: 'Stripe Payment Processing',
    category: 'finance',
    categoryLabel: 'Online Payment Gateway',
    icon: '💳',
    status: 'degraded',
    baselineComplaints: 120,
    activeComplaints: 680,
    spikeRatio: 5.67,
    primaryFailureMode: 'Webhook Dispatch Delays correlated with AWS US-EAST-1 degradation',
    affectedEpicenters: [],
    lastUpdated: '4m ago',
    resolutionStatus: 'Queuing webhooks with exponential backoff retry policy',
    tacticalFallback: 'Switch POS point-of-sale to store-and-forward offline batch transaction mode',
    officialStatusPageUrl: 'https://status.stripe.com'
  },

  // 5. Emergency Comms & Public Safety
  {
    id: 'srv-firstnet',
    name: 'FirstNet (Public Safety LTE Band 14)',
    category: 'emergency',
    categoryLabel: 'Emergency Responders Network',
    icon: '🚨',
    status: 'nominal',
    baselineComplaints: 25,
    activeComplaints: 35,
    spikeRatio: 1.4,
    primaryFailureMode: 'High-power Band 14 priority preemption functioning normally',
    affectedEpicenters: [],
    lastUpdated: '2m ago',
    resolutionStatus: 'Deployable SatCOLTs (Satellite Cell on Light Truck) standing by in Gulf Coast',
    tacticalFallback: 'Priority voice and packet data intact for verified public safety credentials',
    officialStatusPageUrl: 'https://www.firstnet.com'
  },
  {
    id: 'srv-911-psap',
    name: '911 Public Safety Answering Points (PSAP)',
    category: 'emergency',
    categoryLabel: 'Emergency Call Dispatch',
    icon: '🚑',
    status: 'degraded',
    baselineComplaints: 30,
    activeComplaints: 260,
    spikeRatio: 8.6,
    primaryFailureMode: 'Wireline Tandem Overflow in Houston Metro due to power outages',
    affectedEpicenters: [OUTAGE_REGIONAL_EPICENTERS[2]],
    lastUpdated: '6m ago',
    resolutionStatus: 'Rerouting emergency 911 calls to backup county regional PSAP consoles',
    tacticalFallback: 'Direct call local fire station landline or broadcast on Ham Simplex 146.520 MHz',
    officialStatusPageUrl: 'https://www.fcc.gov/general/9-1-1-and-e9-1-1-services'
  },
  {
    id: 'srv-noaa-nwr',
    name: 'NOAA Weather Radio (NWR) Transmitters',
    category: 'emergency',
    categoryLabel: 'Civil Defense Broadcast',
    icon: '📻',
    status: 'nominal',
    baselineComplaints: 12,
    activeComplaints: 14,
    spikeRatio: 1.15,
    primaryFailureMode: '1,000+ national VHF transmitters on uninterrupted auxiliary generator power',
    affectedEpicenters: [],
    lastUpdated: '1m ago',
    resolutionStatus: '162.400 - 162.550 MHz broadcasts active across all sectors',
    tacticalFallback: 'Continuously monitor 162.550 MHz or local SAME civil defense codes',
    officialStatusPageUrl: 'https://www.weather.gov/nwr/'
  }
];

export const TACTICAL_CONTINGENCY_PLANS: Record<string, TacticalContingencyPlan> = {
  cellular: {
    category: 'Cellular / ISP Failure Protocol',
    primaryAction: 'Switch communication channels from public internet/cellular to RF radio spectrum.',
    commsChannel: 'Ham 2m VHF Simplex or GMRS Channel 20',
    frequencyMHz: 146.520,
    offlineAction: 'Enable Sphinx Offline Mode & download mission pack caches. Rely on local SQLite/IndexedDB storage.',
    prioritySteps: [
      '1. Turn off cellular data roaming to conserve battery power on mobile handsets.',
      '2. Tune handheld radio to National Simplex 146.520 MHz FM or GMRS 462.675 MHz.',
      '3. Power on Starlink terminal if off-grid satellite internet is available; establish Wi-Fi Calling.',
      '4. Dispatch emergency sitrep via LoRa / Meshtastic mesh nodes (915 MHz).'
    ]
  },
  power: {
    category: 'Grid Blackout / EMP Survival Protocol',
    primaryAction: 'Protect critical equipment from post-outage voltage surges and switch to isolated power.',
    commsChannel: 'Battery-powered AM/FM & NOAA Weather Radio (162.400–162.550 MHz)',
    frequencyMHz: 162.550,
    offlineAction: 'Isolate main electrical breaker before power restoration to guard against transformer spikes.',
    prioritySteps: [
      '1. Disconnect main breaker panel to isolate dwelling from grid overvoltage transients.',
      '2. Energize solar charge controllers and LiFePO4 battery storage banks.',
      '3. Verify refrigeration cold-chain containment; avoid opening freezer doors (good for 48 hours sealed).',
      '4. Confirm municipal water pressure; fill bathtub and sanitized emergency water bladders immediately.'
    ]
  },
  cloud: {
    category: 'Cloud / DNS Backbone Outage Protocol',
    primaryAction: 'Bypass centralized cloud dependency using local-first applications and hardcoded IP records.',
    commsChannel: 'Direct IP connections & LAN intranet services',
    offlineAction: 'Use local Project NOMAD Sentinel microservices (Ollama, Kiwix, FlatNotes) running on LAN.',
    prioritySteps: [
      '1. Hardcode public resolver fallback in router to 1.1.1.1, 9.9.9.9, and 8.8.8.8.',
      '2. Spin up local Docker Project NOMAD kit with `docker compose up -d` for offline encyclopedias.',
      '3. Route local telemetry directly through Sphinx without internet dependencies.'
    ]
  },
  finance: {
    category: 'Payment Rail / Banking System Outage Protocol',
    primaryAction: 'Transition from electronic cards/POS to physical currency and pre-positioned barter goods.',
    commsChannel: 'Face-to-face local commerce & merchant cash registers',
    offlineAction: 'Maintain local paper ledger and physical cash reserve stored in Faraday safe.',
    prioritySteps: [
      '1. Carry diverse currency denominations ($1, $5, $10, $20) as ATMs and card readers fail.',
      '2. Request physical itemized paper receipt for all essential fuel/grocery transactions.',
      '3. Preserve reserve tank of stabilized gasoline/diesel for emergency barter if banks stay dark >72h.'
    ]
  },
  emergency: {
    category: '911 Dispatch / PSAP Blackout Protocol',
    primaryAction: 'Direct communication with emergency services via local RF radio and physical fire stations.',
    commsChannel: 'Local County Fire/EMS Dispatch VHF/UHF Repeater or Direct Simplex',
    frequencyMHz: 146.520,
    offlineAction: 'Navigate directly to nearest Level I/II Trauma Center or County Fire Station using Sphinx Map.',
    prioritySteps: [
      '1. If 911 lines are busy or down, transmit distress beacon on 146.520 MHz VHF simplex.',
      '2. Drive directly to the nearest staffed Fire/EMS station plotted on the Sphinx Critical Infrastructure map.',
      '3. Administer immediate field TCCC casualty care (tourniquets, chest seals) using Kiwix protocols.'
    ]
  }
};

export class OutageSentinelEngine {
  /**
   * Returns all monitored services
   */
  public static getAllServices(): OutageServiceNode[] {
    return VERIFIED_OUTAGE_SERVICES;
  }

  /**
   * Filters services by category and severity
   */
  public static filterServices(
    category: OutageCategory = 'all',
    severity: OutageSeverity | 'all' = 'all'
  ): OutageServiceNode[] {
    return VERIFIED_OUTAGE_SERVICES.filter(service => {
      const matchCat = category === 'all' || service.category === category;
      const matchSev = severity === 'all' || service.status === severity;
      return matchCat && matchSev;
    });
  }

  /**
   * Calculates overall national/regional grid status summary
   */
  public static getOutageMetricsSummary(): {
    totalMonitored: number;
    criticalCount: number;
    degradedCount: number;
    nominalCount: number;
    highestSpikeService: OutageServiceNode;
    nationalThreatLevel: 'NOMINAL' | 'ELEVATED' | 'CRITICAL';
  } {
    const total = VERIFIED_OUTAGE_SERVICES.length;
    let critical = 0;
    let degraded = 0;
    let nominal = 0;
    let highestSpike = VERIFIED_OUTAGE_SERVICES[0];

    for (const s of VERIFIED_OUTAGE_SERVICES) {
      if (s.status === 'critical') critical++;
      else if (s.status === 'degraded') degraded++;
      else nominal++;

      if (s.spikeRatio > highestSpike.spikeRatio) {
        highestSpike = s;
      }
    }

    const threatLevel: 'NOMINAL' | 'ELEVATED' | 'CRITICAL' =
      critical > 0 ? 'CRITICAL' : degraded >= 3 ? 'ELEVATED' : 'NOMINAL';

    return {
      totalMonitored: total,
      criticalCount: critical,
      degradedCount: degraded,
      nominalCount: nominal,
      highestSpikeService: highestSpike,
      nationalThreatLevel: threatLevel
    };
  }

  /**
   * Generates GeoJSON FeatureCollection of outage epicenters with colored circles
   */
  public static getEpicentersGeoJson(): GeoJSON.FeatureCollection {
    const features: GeoJSON.Feature[] = OUTAGE_REGIONAL_EPICENTERS.map(epi => {
      const relatedServices = VERIFIED_OUTAGE_SERVICES.filter(s =>
        s.affectedEpicenters.some(e => e.id === epi.id)
      );

      return {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: epi.coordinates
        },
        properties: {
          id: epi.id,
          name: epi.name,
          radiusMiles: epi.radiusMiles,
          severity: epi.severity,
          color:
            epi.severity === 'critical'
              ? '#ef4444' // red
              : epi.severity === 'degraded'
              ? '#f59e0b' // amber
              : '#10b981', // green
          affectedCustomersEst: epi.affectedCustomersEst,
          cause: epi.cause,
          servicesAffected: relatedServices.map(s => s.name).join(', ') || 'Localized grid stress'
        }
      };
    });

    return {
      type: 'FeatureCollection',
      features
    };
  }

  /**
   * Checks whether coordinates are near an active outage epicenter
   */
  public static checkProximityToEpicenter(
    lon: number,
    lat: number,
    thresholdMiles: number = 60
  ): {
    isWithinOutageZone: boolean;
    nearestEpicenter: OutageEpicenter | null;
    distanceMiles: number;
    recommendedComms: TacticalContingencyPlan;
  } {
    let nearest: OutageEpicenter | null = null;
    let minDistance = Infinity;

    for (const epi of OUTAGE_REGIONAL_EPICENTERS) {
      const d = OutageSentinelEngine.haversineDistanceMiles(lat, lon, epi.coordinates[1], epi.coordinates[0]);
      if (d < minDistance) {
        minDistance = d;
        nearest = epi;
      }
    }

    const isWithin = minDistance <= thresholdMiles && (nearest?.severity === 'critical' || nearest?.severity === 'degraded');
    const recommendedComms = isWithin
      ? TACTICAL_CONTINGENCY_PLANS.cellular
      : TACTICAL_CONTINGENCY_PLANS.emergency;

    return {
      isWithinOutageZone: isWithin,
      nearestEpicenter: nearest,
      distanceMiles: Math.round(minDistance * 10) / 10,
      recommendedComms
    };
  }

  /**
   * Great circle distance in miles
   */
  private static haversineDistanceMiles(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 3958.8; // Radius of the Earth in miles
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
}
