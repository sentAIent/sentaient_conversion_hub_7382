// src/lib/intelligence/compoundThreatEngine.ts
// SPHINX Tactical OS // Cross-Domain Compound Threat Correlation Engine
// Synthesizes multi-domain telemetry (Weather, Cyber Attacks, Grid Outages, Space Weather)
// to detect concurrent systemic failure vectors and cascading collapse risks.

import { LiveCyberAttack } from './cyberAttackEngine';
import { OUTAGE_REGIONAL_EPICENTERS, OutageEpicenter } from './outageSentinelEngine';
import { SpaceWeatherEngine, SpaceWeatherTelemetry } from '../space/spaceWeatherEngine';

export type CompoundSeverity = 'CRITICAL' | 'SEVERE' | 'ELEVATED' | 'MODERATE';

export type ThreatDomainVector = 'WEATHER' | 'CYBER' | 'POWER_GRID' | 'TELECOM' | 'SPACE_WEATHER';

export interface CascadingFailurePhase {
  phase: number;
  timeframe: string;
  trigger: string;
  consequence: string;
  mitigation: string;
}

export interface CompoundThreatZone {
  id: string;
  name: string;
  stateCountry: string;
  coords: [number, number]; // [lon, lat]
  radiusMiles: number;
  compoundScore: number; // 0 - 100
  severity: CompoundSeverity;
  activeVectors: ThreatDomainVector[];
  weatherHazardDesc: string;
  cyberThreatDesc: string;
  infrastructureOutageDesc: string;
  spaceWeatherImpactDesc: string;
  affectedPopulationEst: number;
  cascadingPhases: CascadingFailurePhase[];
  tacticalMitigations: string[];
}

export interface CompoundThreatSummary {
  highestScore: number;
  totalActiveZones: number;
  criticalZonesCount: number;
  spaceWeatherCondition: string;
  dominantFailureVector: string;
  systemicIntegrityScore: number; // 0 (catastrophic) to 100 (resilient)
  nationalAlertLevel: 'DEFCON 3' | 'DEFCON 2' | 'DEFCON 1' | 'TACTICAL CAUTION';
}

// Regional strategic zones where multi-vector risks concentrate
export const STRATEGIC_COMPOUND_ZONES: CompoundThreatZone[] = [
  {
    id: 'zone-houston-gulf',
    name: 'Houston & Gulf Energy Corridor',
    stateCountry: 'Texas, USA',
    coords: [-95.3698, 29.7604],
    radiusMiles: 55,
    compoundScore: 94,
    severity: 'CRITICAL',
    activeVectors: ['WEATHER', 'CYBER', 'POWER_GRID', 'TELECOM'],
    weatherHazardDesc: 'Tropical Deluge / Atmospheric River incursion with localized soil saturation overflow.',
    cyberThreatDesc: 'ICS/SCADA brute-force targeting petrochemical refinery pipelines and water telemetry.',
    infrastructureOutageDesc: 'ERCOT Gulf Coast substations tripped; carrier backhaul fiber degradation.',
    spaceWeatherImpactDesc: 'Moderate ionospheric absorption inducing HF marine & emergency radio flutter.',
    affectedPopulationEst: 4200000,
    cascadingPhases: [
      {
        phase: 1,
        timeframe: 'T+0 to T+2 Hours',
        trigger: 'Flash flood inundation submerges grade-level transformer substations.',
        consequence: 'Local grid tripping cascade; 340,000 meters lose phase synchronization.',
        mitigation: 'Transfer vital load circuits to autonomous microgrids and backup diesel generation.'
      },
      {
        phase: 2,
        timeframe: 'T+2 to T+6 Hours',
        trigger: 'Cellular macro-towers exhaust battery buffers as commercial power remains severed.',
        consequence: 'Cellular carrier 911 call drops exceed 68%; FirstNet capacity overloaded.',
        mitigation: 'Deploy simplex VHF/UHF tactical repeaters and Meshtastic LoRa node corridors.'
      },
      {
        phase: 3,
        timeframe: 'T+6 to T+24 Hours',
        trigger: 'Opportunistic DDoS targeting regional municipal SCADA water treatment SCADA consoles.',
        consequence: 'Water pressure drops in medical districts; emergency boil-water decrees issued.',
        mitigation: 'Enforce physical air-gap isolation on all pump controllers and municipal PLCs.'
      }
    ],
    tacticalMitigations: [
      'Activate dual-redundant Starlink LEO satellite uplinks at all EOCs.',
      'Enforce zero-trust credential rotation on pipeline SCADA gateways.',
      'Pre-position high-axle mobile pumping assets along I-45 corridor.',
      'Switch municipal dispatch to 146.520 MHz / 462.675 MHz simplex fallback.'
    ]
  },
  {
    id: 'zone-nyc-metro',
    name: 'New York Megalopolis & Financial Core',
    stateCountry: 'NY / NJ, USA',
    coords: [-74.0060, 40.7128],
    radiusMiles: 42,
    compoundScore: 88,
    severity: 'SEVERE',
    activeVectors: ['CYBER', 'WEATHER', 'TELECOM', 'SPACE_WEATHER'],
    weatherHazardDesc: 'Coastal Nor’easter gale force gusts to 58 mph with transit corridor storm surge.',
    cyberThreatDesc: 'Distributed denial-of-service barrage targeting DTCC clearing and financial settlement APIs.',
    infrastructureOutageDesc: 'Transit authority signals experiencing power flickers; fiber conduit water seepage.',
    spaceWeatherImpactDesc: 'Elevated geomagnetically induced currents (GIC) detected on long-haul power lines.',
    affectedPopulationEst: 8500000,
    cascadingPhases: [
      {
        phase: 1,
        timeframe: 'T+0 to T+3 Hours',
        trigger: 'Nor’easter tidal push floods low-lying subway signal relay rooms.',
        consequence: 'Multiple commuter transit corridors halted; above-ground congestion surges 240%.',
        mitigation: 'Reroute critical personnel via elevated and pre-designated egress arteries.'
      },
      {
        phase: 2,
        timeframe: 'T+3 to T+8 Hours',
        trigger: 'Financial settlement API gateway DDoS hits coinciding with cloud fiber switchover.',
        consequence: 'Automated debit & merchant payment rails experience 35% transaction rejection.',
        mitigation: 'Engage local cash / physical asset exchange and offline cryptographic Ledgers.'
      }
    ],
    tacticalMitigations: [
      'Lock down BGP route advertisements on critical carrier peering exchanges.',
      'Activate flood barriers at Lower Manhattan sub-surface telecommunications vaults.',
      'Engage secondary satellite backhaul for financial clearing nodes.'
    ]
  },
  {
    id: 'zone-chicago-lakes',
    name: 'Chicago Great Lakes Logistics Hub',
    stateCountry: 'Illinois, USA',
    coords: [-87.6298, 41.8781],
    radiusMiles: 48,
    compoundScore: 82,
    severity: 'SEVERE',
    activeVectors: ['WEATHER', 'POWER_GRID', 'CYBER'],
    weatherHazardDesc: 'Polar Vortex arctic plunge with wind chill to -28°F and blowing lake-effect snow.',
    cyberThreatDesc: 'Ransomware deployment on regional freight railroad switching control systems.',
    infrastructureOutageDesc: 'Frozen natural gas wellheads constrain peaker generation; regional rolling curtailments.',
    spaceWeatherImpactDesc: 'High-latitude auroral electrojet causing minor voltage harmonics on Northern grid.',
    affectedPopulationEst: 2700000,
    cascadingPhases: [
      {
        phase: 1,
        timeframe: 'T+0 to T+4 Hours',
        trigger: 'Extreme sub-zero freeze locks switch tracks as freight dispatch network is ransomware-encrypted.',
        consequence: 'Supply chain intermodal freight rail gridlocked across Midwest interchange yards.',
        mitigation: 'Manual track throw protocol activated; priority food/fuel trains routed manually.'
      },
      {
        phase: 2,
        timeframe: 'T+4 to T+12 Hours',
        trigger: 'Electric space heating surge strains regional distribution transformers past thermal limit.',
        consequence: 'Rotational 45-minute blackouts affect 185,000 residential and commercial circuits.',
        mitigation: 'Deploy mobile warming shelters and dispatch emergency fuel tankers to critical facilities.'
      }
    ],
    tacticalMitigations: [
      'Pre-warm and exercise all backup diesel generators with anti-gel fuel additives.',
      'Isolate OT rail switches from enterprise corporate IT networks.',
      'Maintain continuous VHF train-to-train radio comms (AAR channels 007-097).'
    ]
  },
  {
    id: 'zone-pacific-northwest',
    name: 'Pacific Northwest & Puget Sound',
    stateCountry: 'Washington, USA',
    coords: [-122.3321, 47.6062],
    radiusMiles: 45,
    compoundScore: 76,
    severity: 'ELEVATED',
    activeVectors: ['WEATHER', 'POWER_GRID', 'TELECOM'],
    weatherHazardDesc: 'Category 4 Atmospheric River bringing sustained 4.2" rainfall and mountain mudslides.',
    cyberThreatDesc: 'Targeted credential stuffing against hydroelectric dam supervisory systems.',
    infrastructureOutageDesc: 'Mudslide damages primary transmission towers along highway corridor; 82,000 without power.',
    spaceWeatherImpactDesc: 'Nominal space weather; slight satellite GPS drift in deep fjord terrain.',
    affectedPopulationEst: 3400000,
    cascadingPhases: [
      {
        phase: 1,
        timeframe: 'T+0 to T+6 Hours',
        trigger: 'Heavy orographic rain saturates hillsides triggering slide into electrical substation.',
        consequence: 'Immediate isolation of East King County sub-grid; arterial roadway severed.',
        mitigation: 'Engage micro-hydro emergency black-start procedures.'
      }
    ],
    tacticalMitigations: [
      'Inspect spillway automated gates; engage manual override locks.',
      'Monitor slope stability telemetry using real-time tiltmeter networks.'
    ]
  },
  {
    id: 'zone-socal-basin',
    name: 'Southern California & Trans-Border Core',
    stateCountry: 'California, USA',
    coords: [-118.2437, 34.0522],
    radiusMiles: 50,
    compoundScore: 71,
    severity: 'ELEVATED',
    activeVectors: ['CYBER', 'TELECOM', 'POWER_GRID'],
    weatherHazardDesc: 'Santa Ana offshore gale winds with extreme wildfire Red Flag warnings.',
    cyberThreatDesc: 'State-sponsored cyber reconnaissance scanning port logistics and container cranes.',
    infrastructureOutageDesc: 'Public Safety Power Shutoffs (PSPS) de-energizing mountain circuits; fiber cuts.',
    spaceWeatherImpactDesc: 'Nominal.',
    affectedPopulationEst: 9800000,
    cascadingPhases: [
      {
        phase: 1,
        timeframe: 'T+0 to T+5 Hours',
        trigger: 'High winds trigger pre-emptive PSPS de-energization across 3 mountain counties.',
        consequence: 'Water booster pumps lose grid power; cellular towers switch to limited 8h batteries.',
        mitigation: 'Stage portable diesel gensets at critical municipal water reservoirs.'
      }
    ],
    tacticalMitigations: [
      'Enforce zero-trust MFA on port container terminal remote operations.',
      'Establish simplex GMRS/Ham radio emergency repeater links.'
    ]
  }
];

export class CompoundThreatEngine {
  public static getCompoundZones(): CompoundThreatZone[] {
    return STRATEGIC_COMPOUND_ZONES;
  }

  public static getSummary(): CompoundThreatSummary {
    const zones = STRATEGIC_COMPOUND_ZONES;
    const highestScore = Math.max(...zones.map(z => z.compoundScore));
    const criticalZonesCount = zones.filter(z => z.severity === 'CRITICAL').length;
    const spaceWeather = SpaceWeatherEngine.getCurrentTelemetry();

    // Calculate overall systemic integrity score (100 - average of top 3 threats)
    const sortedScores = [...zones.map(z => z.compoundScore)].sort((a, b) => b - a);
    const topAvg = sortedScores.slice(0, 3).reduce((sum, s) => sum + s, 0) / 3;
    const systemicIntegrityScore = Math.max(10, Math.round(100 - topAvg));

    let alertLevel: CompoundThreatSummary['nationalAlertLevel'] = 'DEFCON 3';
    if (highestScore >= 90) alertLevel = 'DEFCON 1';
    else if (highestScore >= 80) alertLevel = 'DEFCON 2';
    else if (highestScore >= 65) alertLevel = 'DEFCON 3';
    else alertLevel = 'TACTICAL CAUTION';

    return {
      highestScore,
      totalActiveZones: zones.length,
      criticalZonesCount,
      spaceWeatherCondition: `${spaceWeather.stormLevel.replace('_', ' ')} (Kp ${spaceWeather.kpIndex})`,
      dominantFailureVector: 'Grid Tripping + SCADA Cyber Convergence',
      systemicIntegrityScore,
      nationalAlertLevel: alertLevel
    };
  }

  // Convert zones to MapLibre GeoJSON FeatureCollection (Circle Polygons & Points)
  public static getThreatZonesGeoJSON(): GeoJSON.FeatureCollection {
    const features: GeoJSON.Feature[] = [];

    for (const zone of STRATEGIC_COMPOUND_ZONES) {
      const color = zone.severity === 'CRITICAL' ? '#ef4444' : zone.severity === 'SEVERE' ? '#f97316' : '#eab308';
      const points = 32;
      const coords: [number, number][] = [];
      const km = zone.radiusMiles * 1.60934;
      const centerLon = zone.coords[0];
      const centerLat = zone.coords[1];

      for (let i = 0; i <= points; i++) {
        const angle = (i * 360) / points;
        const rad = (angle * Math.PI) / 180;
        const dLat = (km / 6371) * (180 / Math.PI);
        const dLon = ((km / 6371) * (180 / Math.PI)) / Math.cos((centerLat * Math.PI) / 180);
        coords.push([centerLon + dLon * Math.cos(rad), centerLat + dLat * Math.sin(rad)]);
      }

      features.push({
        type: 'Feature',
        id: zone.id,
        geometry: {
          type: 'Polygon',
          coordinates: [coords]
        },
        properties: {
          id: zone.id,
          name: zone.name,
          stateCountry: zone.stateCountry,
          compoundThreatScore: zone.compoundScore,
          compoundScore: zone.compoundScore,
          severity: zone.severity,
          radiusMiles: zone.radiusMiles,
          activeVectors: zone.activeVectors.join(', '),
          weatherHazardDesc: zone.weatherHazardDesc,
          cyberThreatDesc: zone.cyberThreatDesc,
          infrastructureOutageDesc: zone.infrastructureOutageDesc,
          affectedPopulationEst: zone.affectedPopulationEst,
          color
        }
      });
    }

    return {
      type: 'FeatureCollection',
      features
    };
  }

  public static getGeoJSON(): GeoJSON.FeatureCollection {
    return this.getThreatZonesGeoJSON();
  }
}
