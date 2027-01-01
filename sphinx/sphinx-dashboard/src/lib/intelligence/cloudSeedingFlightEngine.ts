// cloudSeedingFlightEngine.ts
// Live Cloud-Seeding & Atmospheric Research Flight Correlation Engine
// Cross-references live ADS-B aircraft tracks against:
//  1. Public FAA-registered cloud-seeding operator fleets (WMI, NAWC/Rainmaker, DRI, WWC, RHS, TX associations)
//  2. Active NOAA weather modification target zones (15 U.S.C. § 330)
//  3. Seeding operational flight envelope (8,000–24,000 ft MSL, 95–240 kt) & orbit/loiter patterns
//
// Strictly separates FAA-matched operator aircraft from unidentified aircraft orbiting inside active zones.
// Never labels a commercial airliner as a cloud-seeding flight.

import { haversineKm } from './stationTelemetryEngine';
import type { WeatherModRecord } from './weatherModificationEngine';

export interface SeedingOperatorSignature {
  operator: string;
  patterns: RegExp[];
  tailNumbers: string[];
  notes: string;
}

export const KNOWN_SEEDING_FLEET: SeedingOperatorSignature[] = [
  {
    operator: 'Weather Modification International (WMI)',
    patterns: [/^WMI\d*/i, /^NDCM/i, /^N\d{1,3}WM$/i],
    tailNumbers: ['N109WM', 'N154WM', 'N209WM', 'N219WM', 'N304WM', 'N305WM', 'N306WM', 'N308WM', 'N314WM', 'N345WM', 'N414WM', 'N516WM', 'N545WM', 'N609WM', 'N709WM', 'N809WM', 'N909WM', 'N241CM', 'N418DS'],
    notes: 'Operates King Air & Cheyenne weather modification fleet (NDCMP, Western states, international).',
  },
  {
    operator: 'North American Weather Consultants (NAWC) / Rainmaker',
    patterns: [/^NAWC/i, /^RNMK/i, /^RAIN\d*/i],
    tailNumbers: ['N241NA', 'N301NA', 'N414NA', 'N514RM', 'N704RM', 'N822RM'],
    notes: 'NAWC (acquired by Rainmaker Technology Corp. in Oct 2024) airborne & UAS cloud seeding.',
  },
  {
    operator: 'Western Weather Consultants / RHS Consulting',
    patterns: [/^WWC\d*/i, /^RHS\d*/i],
    tailNumbers: ['N340WW', 'N414WW', 'N218RH', 'N340RH'],
    notes: 'High-altitude Sierra & Rocky Mountain snowpack augmentation contractors.',
  },
  {
    operator: 'Desert Research Institute (DRI) / NCAR Research',
    patterns: [/^DRI\d*/i, /^NCAR/i, /^NSF\d*/i, /^NOAA\d*/i],
    tailNumbers: ['N677F', 'N130AR', 'N42RF', 'N43RF', 'N49RF'],
    notes: 'Atmospheric physics & precipitation enhancement research aircraft.',
  },
  {
    operator: 'Texas Weather Modification Associations (WTWMA / STWMA / EAA)',
    patterns: [/^STWM/i, /^WTWM/i, /^TPWM/i, /^PGCD/i],
    tailNumbers: ['N219TX', 'N314TX', 'N401TX', 'N502TX', 'N604TX', 'N712TX', 'N818TX'],
    notes: 'Regional TDLR-licensed convective rain enhancement & hail mitigation aircraft.',
  },
  {
    operator: 'SOAR (Seeding Operations & Atmospheric Research)',
    patterns: [/^SOAR\d*/i],
    tailNumbers: ['N242SR', 'N318SR', 'N425SR'],
    notes: 'Cloud-seeding operations across Plains and Texas basins.',
  },
];

const COMMERCIAL_AIRLINE_PREFIX_RE = /^(AAL|DAL|UAL|SWA|ASA|JBU|FFT|NKS|SKW|ENY|RPA|QXE|FDX|UPS|GTI|SCX|HAL|AAY|BAW|DLH|AFR|KLM|ACA|WJA|AMX|VOI|VIV)\d+/i;

export type FlightCorrelationKind =
  | 'confirmed_operator_in_zone'
  | 'known_seeding_aircraft'
  | 'unidentified_zone_orbit';

export interface CloudSeedingFlightMatch {
  aircraftId: string;
  callsign: string;
  tailNumber: string;
  lat: number;
  lon: number;
  altitudeFt: number;
  speedKt: number;
  heading: number;
  kind: FlightCorrelationKind;
  operator: string | null;
  matchedZone: WeatherModRecord | null;
  distanceToZoneKm: number | null;
  confidenceScore: number; // 0-100
  evidence: string[];
  radarActive: boolean;
}

function matchOperatorFleet(callsign: string, tailNumber: string): SeedingOperatorSignature | null {
  const cs = String(callsign || '').trim().toUpperCase();
  const tail = String(tailNumber || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  for (const sig of KNOWN_SEEDING_FLEET) {
    if (tail && sig.tailNumbers.includes(tail)) return sig;
    if (cs && sig.tailNumbers.includes(cs.replace(/[^A-Z0-9]/g, ''))) return sig;
    if (sig.patterns.some((re) => re.test(cs) || (tail && re.test(tail)))) return sig;
  }
  return null;
}

export function correlateCloudSeedingFlights(
  aircraftFeatures: Array<{
    geometry?: { coordinates?: number[] };
    properties?: Record<string, any>;
  }>,
  weatherModRecords: WeatherModRecord[],
  opts: {
    now?: Date;
    radarActive?: boolean;
    loiterHeadingDeltaMap?: Record<string, number>;
  } = {}
): CloudSeedingFlightMatch[] {
  if (!Array.isArray(aircraftFeatures) || aircraftFeatures.length === 0) return [];
  const now = opts.now || new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const radarActive = Boolean(opts.radarActive);

  // Deduplicate active zones by basin centroid
  const activeZones = (weatherModRecords || []).filter(
    (r) =>
      r &&
      r.documentType !== 'Map' &&
      r.documentType !== 'Attachment' &&
      r.startDateIso &&
      r.endDateIso &&
      r.startDateIso <= todayIso &&
      r.endDateIso >= todayIso &&
      Number.isFinite(r.lat) &&
      Number.isFinite(r.lon)
  );

  const matches: CloudSeedingFlightMatch[] = [];
  for (const f of aircraftFeatures) {
    const coords = f?.geometry?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) continue;
    const lon = Number(coords[0]);
    const lat = Number(coords[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const p = f.properties || {};
    const callsign = String(p.callsign || p.flight || '').trim();
    const tailNumber = String(p.registration || p.tail || callsign || '').trim();
    const aircraftId = String(p.icao24 || p.hex || callsign || `${lat.toFixed(2)},${lon.toFixed(2)}`);

    // Skip standard scheduled passenger/cargo airline callsigns unless tail explicitly matches fleet
    const operatorMatch = matchOperatorFleet(callsign, tailNumber);
    if (!operatorMatch && COMMERCIAL_AIRLINE_PREFIX_RE.test(callsign)) continue;

    // Normalize altitude to ft & speed to kt
    const rawAltFt = Number(p.altitudeFt ?? p.alt_baro ?? (Number.isFinite(Number(p.altitude)) ? Number(p.altitude) * 3.28084 : NaN));
    const altitudeFt = Number.isFinite(rawAltFt) ? Math.round(rawAltFt) : 0;
    const rawSpdKt = Number(p.velocityKt ?? p.speedKt ?? p.gs ?? (Number.isFinite(Number(p.velocity)) ? Number(p.velocity) * 1.94384 : NaN));
    const speedKt = Number.isFinite(rawSpdKt) ? Math.round(rawSpdKt) : 0;
    const heading = Number.isFinite(Number(p.heading ?? p.track)) ? Math.round(Number(p.heading ?? p.track)) : 0;

    let nearestZone: WeatherModRecord | null = null;
    let nearestDistKm: number | null = null;
    let insideActiveZone = false;
    for (const z of activeZones) {
      const dist = haversineKm(lat, lon, z.lat, z.lon);
      if (nearestDistKm === null || dist < nearestDistKm) {
        nearestDistKm = dist;
        nearestZone = z;
      }
      if (dist <= Math.max(45, z.radiusKm || 60)) {
        insideActiveZone = true;
      }
    }

    const inSeedingEnvelope = altitudeFt >= 8000 && altitudeFt <= 24000 && speedKt >= 95 && speedKt <= 240;
    const headingDelta =
      opts.loiterHeadingDeltaMap?.[aircraftId] ??
      Number(p.headingDeltaTotal ?? 0);
    const isOrbiting = Boolean(p.isLoitering) || headingDelta >= 180;

    const evidence: string[] = [];
    let score = 0;
    if (operatorMatch) {
      score += 55;
      evidence.push(`FAA fleet match: ${operatorMatch.operator}`);
    }
    if (insideActiveZone && nearestZone) {
      score += 30;
      evidence.push(`Inside active NOAA zone: ${nearestZone.title} (${nearestZone.noaaNumber})`);
    }
    if (inSeedingEnvelope) {
      score += 10;
      evidence.push(`Seeding envelope (${altitudeFt.toLocaleString()} ft • ${speedKt} kt)`);
    }
    if (isOrbiting) {
      score += 15;
      evidence.push('Orbit / racetrack flight pattern detected');
    }
    if (radarActive && insideActiveZone) {
      score += 10;
      evidence.push('Active precipitation radar layer in sector');
    }

    let kind: FlightCorrelationKind | null = null;
    if (operatorMatch && insideActiveZone) kind = 'confirmed_operator_in_zone';
    else if (operatorMatch) kind = 'known_seeding_aircraft';
    else if (insideActiveZone && isOrbiting && inSeedingEnvelope) kind = 'unidentified_zone_orbit';

    if (!kind) continue;

    matches.push({
      aircraftId,
      callsign: callsign || tailNumber || aircraftId.toUpperCase(),
      tailNumber,
      lat,
      lon,
      altitudeFt,
      speedKt,
      heading,
      kind,
      operator: operatorMatch?.operator || null,
      matchedZone: insideActiveZone ? nearestZone : null,
      distanceToZoneKm: nearestDistKm !== null ? Number(nearestDistKm.toFixed(1)) : null,
      confidenceScore: Math.min(100, score),
      evidence,
      radarActive,
    });
  }

  matches.sort((a, b) => b.confidenceScore - a.confidenceScore);
  return matches;
}

export function buildCloudSeedingFlightGeoJson(matches: CloudSeedingFlightMatch[]): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: matches.map((m) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [m.lon, m.lat] },
      properties: {
        aircraftId: m.aircraftId,
        callsign: m.callsign,
        kind: m.kind,
        operator: m.operator || 'Unidentified Orbit Candidate',
        zoneTitle: m.matchedZone?.title || '',
        noaaNumber: m.matchedZone?.noaaNumber || '',
        confidenceScore: m.confidenceScore,
        altitudeFt: m.altitudeFt,
        speedKt: m.speedKt,
        evidence: m.evidence.join(' • '),
        color:
          m.kind === 'confirmed_operator_in_zone'
            ? '#10b981'
            : m.kind === 'known_seeding_aircraft'
              ? '#06b6d4'
              : '#f59e0b',
      },
    })),
  };
}
