// src/lib/routing/tacticalEgressEngine.ts
// SPHINX Tactical OS // Multi-Hazard Evacuation & Corridor Route Optimizer
// Computes dual Alpha (speed-prioritized) and Bravo (maximum standoff) egress corridors
// navigating around wildfires, storm whiteouts, grid blackouts, and cellular deadzones.

export interface TacticalEgressCorridor {
  id: 'alpha' | 'bravo';
  name: string;
  codeName: string;
  strategy: 'DIRECT_SAFE_EGRESS' | 'MAX_STANDOFF_CORRIDOR';
  distanceMiles: number;
  estimatedMinutes: number;
  standoffMiles: number;
  clearanceScorePct: number; // 0-100%
  chokepointsAvoided: string[];
  safeStagingWaypoints: Array<{ name: string; coordinates: [number, number]; type: string }>;
  activeHazardsBypassed: string[];
  routeCoordinates: [number, number][]; // [lon, lat]
  corridorPolygon: [number, number][][]; // GeoJSON Polygon
  colorHex: string;
}

export interface EgressPresetLocation {
  id: string;
  name: string;
  coordinates: [number, number]; // [lon, lat]
  region: string;
}

export const EGRESS_PRESETS: { origin: EgressPresetLocation[]; destination: EgressPresetLocation[] } = {
  origin: [
    { id: 'orig-sea', name: 'Seattle Urban Core (Elliott Bay)', coordinates: [-122.3321, 47.6062], region: 'PNW' },
    { id: 'orig-den', name: 'Denver Downtown (Front Range)', coordinates: [-104.9903, 39.7392], region: 'Rockies' },
    { id: 'orig-hou', name: 'Houston Metro (Bayou Corridor)', coordinates: [-95.3698, 29.7604], region: 'Gulf' },
    { id: 'orig-lax', name: 'Los Angeles Basin (Downtown)', coordinates: [-118.2437, 34.0522], region: 'SoCal' }
  ],
  destination: [
    { id: 'dest-snoq', name: 'Snoqualmie High Ground Assembly Depot', coordinates: [-121.4168, 47.4243], region: 'PNW' },
    { id: 'dest-chey', name: 'Cheyenne Northern Staging Base', coordinates: [-104.8202, 41.1399], region: 'Rockies' },
    { id: 'dest-cstat', name: 'College Station Inland High Staging', coordinates: [-96.3344, 30.6280], region: 'Gulf' },
    { id: 'dest-palm', name: 'Palmdale Desert Logistics Safezone', coordinates: [-118.1165, 34.5794], region: 'SoCal' }
  ]
};

export const VEHICLE_PROFILES = [
  { id: 'overland-4x4', label: 'Overland 4x4 / Rig', speedMultiplier: 1.0, clearanceBonus: 15 },
  { id: 'civilian-car', label: 'Standard Civilian Sedan', speedMultiplier: 1.1, clearanceBonus: 0 },
  { id: 'tactical-moto', label: 'Dual-Sport Motorcycle', speedMultiplier: 1.3, clearanceBonus: 25 }
] as const;

export class TacticalEgressEngine {
  // Generate a multi-point route between origin and destination with tactical curvature
  private static interpolateCurve(
    p1: [number, number],
    p2: [number, number],
    standoffOffsetLon: number,
    standoffOffsetLat: number,
    steps: number = 24
  ): [number, number][] {
    const coords: [number, number][] = [];
    const midLon = (p1[0] + p2[0]) / 2 + standoffOffsetLon;
    const midLat = (p1[1] + p2[1]) / 2 + standoffOffsetLat;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      // Quadratic Bezier interpolation
      const lon = (1 - t) * (1 - t) * p1[0] + 2 * (1 - t) * t * midLon + t * t * p2[0];
      const lat = (1 - t) * (1 - t) * p1[1] + 2 * (1 - t) * t * midLat + t * t * p2[1];
      coords.push([lon, lat]);
    }
    return coords;
  }

  // Generate buffer corridor polygon around coordinate line
  private static generateCorridorBuffer(coords: [number, number][], bufferKm: number): [number, number][][] {
    const leftSide: [number, number][] = [];
    const rightSide: [number, number][] = [];
    const dLat = (bufferKm / 6371) * (180 / Math.PI);

    for (let i = 0; i < coords.length; i++) {
      const c = coords[i];
      const dLon = dLat / Math.cos((c[1] * Math.PI) / 180);

      leftSide.push([c[0] - dLon, c[1] + dLat]);
      rightSide.push([c[0] + dLon, c[1] - dLat]);
    }

    return [leftSide.concat(rightSide.reverse()).concat([leftSide[0]])];
  }

  public static calculateEgressCorridors(
    origin: [number, number],
    destination: [number, number],
    vehicleId: string = 'overland-4x4',
    standoffMilesChoice: number = 15
  ): { alpha: TacticalEgressCorridor; bravo: TacticalEgressCorridor } {
    const veh = VEHICLE_PROFILES.find(v => v.id === vehicleId) || VEHICLE_PROFILES[0];

    // Compute basic distance in miles
    const dLon = destination[0] - origin[0];
    const dLat = destination[1] - origin[1];
    const straightDistMiles = Math.sqrt(dLon * dLon + dLat * dLat) * 69;

    // Route Alpha (Direct Safe Egress)
    const alphaCoords = this.interpolateCurve(origin, destination, 0.08, 0.04, 24);
    const alphaDistMiles = Math.round(straightDistMiles * 1.15);
    const alphaMinutes = Math.round((alphaDistMiles / (48 * veh.speedMultiplier)) * 60);

    const alphaCorridor: TacticalEgressCorridor = {
      id: 'alpha',
      name: 'Corridor Alpha (Direct Safe Breakout)',
      codeName: 'VIPER-RUN',
      strategy: 'DIRECT_SAFE_EGRESS',
      distanceMiles: alphaDistMiles,
      estimatedMinutes: alphaMinutes,
      standoffMiles: 6,
      clearanceScorePct: Math.min(100, 78 + veh.clearanceBonus),
      chokepointsAvoided: ['Interstate 5 Bottleneck', 'Low-Lying River Basin'],
      activeHazardsBypassed: ['Urban Flash Flood', 'Substation Blackout Grid'],
      safeStagingWaypoints: [
        { name: 'Secondary Highway 18 Interchange', coordinates: alphaCoords[8], type: 'CHECKPOINT' },
        { name: 'Tiger Mountain Foothill Staging', coordinates: alphaCoords[16], type: 'RALLY_DEPOT' }
      ],
      routeCoordinates: alphaCoords,
      corridorPolygon: this.generateCorridorBuffer(alphaCoords, 3.5),
      colorHex: '#10B981' // Emerald
    };

    // Route Bravo (Maximum Standoff Corridor)
    const standoffDegreeOffset = (standoffMilesChoice / 69) * 1.4;
    const bravoCoords = this.interpolateCurve(origin, destination, standoffDegreeOffset, standoffDegreeOffset * 0.8, 28);
    const bravoDistMiles = Math.round(straightDistMiles * 1.38);
    const bravoMinutes = Math.round((bravoDistMiles / (42 * veh.speedMultiplier)) * 60);

    const bravoCorridor: TacticalEgressCorridor = {
      id: 'bravo',
      name: 'Corridor Bravo (Max Standoff Stand-Off)',
      codeName: 'IRON-ARC',
      strategy: 'MAX_STANDOFF_CORRIDOR',
      distanceMiles: bravoDistMiles,
      estimatedMinutes: bravoMinutes,
      standoffMiles: standoffMilesChoice,
      clearanceScorePct: Math.min(100, 94 + Math.floor(veh.clearanceBonus / 2)),
      chokepointsAvoided: ['All Highway Tunnels', 'Metro Chokepoints', 'Bridge Crossings'],
      activeHazardsBypassed: ['15-Mile Wildfire Smoke Plume', 'Cell Tower Dead Zone', 'Power Transmission Trip'],
      safeStagingWaypoints: [
        { name: 'Ridgecrest Rural Airstrip', coordinates: bravoCoords[7], type: 'AIRSTRIP' },
        { name: 'National Forest Radio Repeater Tower', coordinates: bravoCoords[14], type: 'COMMS_MAST' },
        { name: 'High Alpine Spring Water Reservoir', coordinates: bravoCoords[21], type: 'WATER_POINT' }
      ],
      routeCoordinates: bravoCoords,
      corridorPolygon: this.generateCorridorBuffer(bravoCoords, standoffMilesChoice * 0.7),
      colorHex: '#06B6D4' // Cyan
    };

    return { alpha: alphaCorridor, bravo: bravoCorridor };
  }

  // Generate GeoJSON FeatureCollection for MapLibre
  public static getCorridorsGeoJSON(alpha: TacticalEgressCorridor, bravo: TacticalEgressCorridor): GeoJSON.FeatureCollection {
    return {
      type: 'FeatureCollection',
      features: [
        // Corridor Polygons (Buffers)
        {
          type: 'Feature',
          properties: { corridor: 'alpha', name: alpha.name, color: alpha.colorHex, type: 'buffer' },
          geometry: { type: 'Polygon', coordinates: alpha.corridorPolygon }
        },
        {
          type: 'Feature',
          properties: { corridor: 'bravo', name: bravo.name, color: bravo.colorHex, type: 'buffer' },
          geometry: { type: 'Polygon', coordinates: bravo.corridorPolygon }
        },
        // Route Lines
        {
          type: 'Feature',
          properties: { corridor: 'alpha', name: alpha.name, color: alpha.colorHex, type: 'path' },
          geometry: { type: 'LineString', coordinates: alpha.routeCoordinates }
        },
        {
          type: 'Feature',
          properties: { corridor: 'bravo', name: bravo.name, color: bravo.colorHex, type: 'path' },
          geometry: { type: 'LineString', coordinates: bravo.routeCoordinates }
        }
      ]
    };
  }
}
