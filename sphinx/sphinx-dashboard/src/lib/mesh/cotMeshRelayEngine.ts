// src/lib/mesh/cotMeshRelayEngine.ts
// SPHINX Tactical OS // Meshtastic & ATAK / Cursor-on-Target (CoT) Peer-to-Peer Tactical Relay
// Translates off-grid LoRa mesh nodes and tactical markers into MIL-STD Cursor-on-Target (CoT)
// XML and GeoJSON streams for interoperability with ATAK, WinTAK, and iTAK clients.

export type CotType =
  | 'a-f-G-U-C' // Friendly Ground Unit Combatant / Operator
  | 'b-m-p-w'   // Waypoint / Rally Point
  | 'b-d-n'     // Medical Evacuation / Medevac LZ
  | 'b-a-o-tbl' // SOS Distress / Immediate Emergency
  | 'b-m-p-c';  // Supply Cache / Depot

export interface TacticalSquadNode {
  callsign: string;
  uid: string;
  role: 'RECON' | 'COMMS' | 'MEDIC' | 'COMMAND';
  cotType: CotType;
  coordinates: [number, number]; // [lon, lat]
  altitudeMeters: number;
  batteryPct: number;
  snrDb: number;
  rssiDbm: number;
  lastHeardSecAgo: number;
  status: 'GREEN' | 'AMBER' | 'RED';
}

export interface TacticalCotMarker {
  id: string;
  callsign: string;
  type: CotType;
  label: string;
  coordinates: [number, number]; // [lon, lat]
  timestamp: string;
  createdBy: string;
  notes: string;
}

export const SQUAD_TACTICAL_ROSTER: TacticalSquadNode[] = [
  {
    callsign: 'VIPER-1',
    uid: 'cot-node-viper-01',
    role: 'RECON',
    cotType: 'a-f-G-U-C',
    coordinates: [-122.3350, 47.6101], // Seattle Downtown Sector
    altitudeMeters: 45,
    batteryPct: 92,
    snrDb: 9.8,
    rssiDbm: -78,
    lastHeardSecAgo: 4,
    status: 'GREEN'
  },
  {
    callsign: 'ECHO-2',
    uid: 'cot-node-echo-02',
    role: 'COMMS',
    cotType: 'a-f-G-U-C',
    coordinates: [-122.3280, 47.6020], // First Hill Relay
    altitudeMeters: 110,
    batteryPct: 78,
    snrDb: 6.4,
    rssiDbm: -85,
    lastHeardSecAgo: 12,
    status: 'GREEN'
  },
  {
    callsign: 'GHOST-3',
    uid: 'cot-node-ghost-03',
    role: 'MEDIC',
    cotType: 'a-f-G-U-C',
    coordinates: [-122.3420, 47.6180], // Belltown Forward Aid
    altitudeMeters: 30,
    batteryPct: 64,
    snrDb: 4.1,
    rssiDbm: -92,
    lastHeardSecAgo: 28,
    status: 'AMBER'
  },
  {
    callsign: 'OVERWATCH-4',
    uid: 'cot-node-overwatch-04',
    role: 'COMMAND',
    cotType: 'a-f-G-U-C',
    coordinates: [-122.3150, 47.5950], // Beacon Hill High Point
    altitudeMeters: 140,
    batteryPct: 88,
    snrDb: 11.2,
    rssiDbm: -72,
    lastHeardSecAgo: 8,
    status: 'GREEN'
  }
];

export const INITIAL_COT_MARKERS: TacticalCotMarker[] = [
  {
    id: 'cot-marker-rally-1',
    callsign: 'RALLY-ALPHA',
    type: 'b-m-p-w',
    label: 'Primary Tactical Rally Point',
    coordinates: [-122.3310, 47.6080],
    timestamp: '2026-11-22T08:00:00Z',
    createdBy: 'OVERWATCH-4',
    notes: 'Covered concrete structure with auxiliary generator.'
  },
  {
    id: 'cot-marker-med-1',
    callsign: 'MEDEVAC-LZ-1',
    type: 'b-d-n',
    label: 'Helo Evacuation Touchdown Zone',
    coordinates: [-122.3480, 47.6250],
    timestamp: '2026-11-22T07:45:00Z',
    createdBy: 'GHOST-3',
    notes: 'Clear flat field, 100m diameter, winds NNW 12kt.'
  }
];

export class CotMeshRelayEngine {
  private static squadNodes: TacticalSquadNode[] = [...SQUAD_TACTICAL_ROSTER];
  private static markers: TacticalCotMarker[] = [...INITIAL_COT_MARKERS];

  public static getSquadNodes(): TacticalSquadNode[] {
    return [...this.squadNodes];
  }

  public static getMarkers(): TacticalCotMarker[] {
    return [...this.markers];
  }

  public static addMarker(marker: Omit<TacticalCotMarker, 'id' | 'timestamp'>): TacticalCotMarker {
    const newMarker: TacticalCotMarker = {
      ...marker,
      id: `cot-marker-${Date.now()}`,
      timestamp: new Date().toISOString()
    };
    this.markers.push(newMarker);
    return newMarker;
  }

  public static removeMarker(id: string): void {
    this.markers = this.markers.filter(m => m.id !== id);
  }

  // Generate standard Cursor-on-Target XML for a single node or marker
  public static generateCotXml(
    uid: string,
    callsign: string,
    type: CotType,
    coords: [number, number],
    altitudeMeters: number = 0,
    remarks: string = ''
  ): string {
    const now = new Date();
    const stale = new Date(now.getTime() + 10 * 60 * 1000); // 10 minutes stale
    const timeStr = now.toISOString();
    const staleStr = stale.toISOString();

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<event version="2.0" uid="${uid}" type="${type}" time="${timeStr}" start="${timeStr}" stale="${staleStr}" how="m-g">
  <point lat="${coords[1].toFixed(6)}" lon="${coords[0].toFixed(6)}" hae="${altitudeMeters.toFixed(1)}" ce="10.0" le="10.0"/>
  <detail>
    <contact callsign="${callsign}"/>
    <remarks>${remarks || 'Relayed via SPHINX Meshtastic LoRa Bridge'}</remarks>
    <track speed="0.0" course="0.0"/>
    <precisionlocation geopointsrc="GPS"/>
  </detail>
</event>`.trim();
  }

  // Generate bundled ATAK CoT Mission Package XML
  public static generateMissionPackageXml(): string {
    const events: string[] = [];

    for (const squad of this.squadNodes) {
      events.push(
        this.generateCotXml(
          squad.uid,
          squad.callsign,
          squad.cotType,
          squad.coordinates,
          squad.altitudeMeters,
          `Squad Role: ${squad.role} | Batt: ${squad.batteryPct}% | SNR: ${squad.snrDb}dB`
        )
      );
    }

    for (const marker of this.markers) {
      events.push(
        this.generateCotXml(
          marker.id,
          marker.callsign,
          marker.type,
          marker.coordinates,
          0,
          `${marker.label} - ${marker.notes}`
        )
      );
    }

    return events.join('\n\n');
  }

  // Generate GeoJSON for MapLibre rendering
  public static getSquadAndMarkersGeoJSON(): GeoJSON.FeatureCollection {
    const features: GeoJSON.Feature[] = [];

    // Friendly Squad
    for (const node of this.squadNodes) {
      features.push({
        type: 'Feature',
        properties: {
          id: node.uid,
          callsign: node.callsign,
          role: node.role,
          cotType: node.cotType,
          battery: node.batteryPct,
          snr: node.snrDb,
          rssi: node.rssiDbm,
          status: node.status,
          category: 'squad'
        },
        geometry: {
          type: 'Point',
          coordinates: node.coordinates
        }
      });
    }

    // Tactical Markers
    for (const marker of this.markers) {
      features.push({
        type: 'Feature',
        properties: {
          id: marker.id,
          callsign: marker.callsign,
          cotType: marker.type,
          label: marker.label,
          notes: marker.notes,
          category: 'marker'
        },
        geometry: {
          type: 'Point',
          coordinates: marker.coordinates
        }
      });
    }

    return {
      type: 'FeatureCollection',
      features
    };
  }
}
