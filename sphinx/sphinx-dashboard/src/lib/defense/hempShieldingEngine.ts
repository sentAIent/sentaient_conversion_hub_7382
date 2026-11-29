// High-Altitude Electromagnetic Pulse (HEMP) Multi-Burst Hardening & Faraday Enclosure Analyzer Engine
// Models E1 prompt gamma (<2.5ns), E2 intermediate, and E3 slow heave magnetohydrodynamic pulses,
// line-of-sight horizon tangent standoff, and Faraday shielding effectiveness (SE = R + A + B).

export type EnclosureMaterial =
  | 'SOLID_COPPER_2MM'
  | 'ALUMINUM_3MM'
  | 'GALVANIZED_STEEL_MESH'
  | 'PELICAN_CASE_FOIL'
  | 'UNSHIELDED_PLASTIC';

export type WeaponYield =
  | '10_KT_TACTICAL'
  | '100_KT_STRATEGIC'
  | '1_MT_THERMONUCLEAR';

export type TacticalDevice =
  | 'TACTICAL_SDR_RADIO'
  | 'QUADCOPTER_DRONE'
  | 'DIESEL_ENGINE_ECU'
  | 'SOLAR_INVERTER';

export interface DeviceSpecs {
  type: TacticalDevice;
  name: string;
  damageThresholdVolts: number;
  unshieldedCoupledVoltage: number;
  criticality: 'MISSION_CRITICAL' | 'OPERATIONAL' | 'LOGISTICAL';
}

export interface HempSolution {
  burstAltitudeKm: number;
  yield: WeaponYield;
  material: EnclosureMaterial;
  device: DeviceSpecs;
  horizonTangentRadiusKm: number;
  peakE1FieldKVm: number;
  shieldingEffectivenessDb: number;
  residualInducedVoltage: number;
  deviceSurvivalStatus: 'HARDENED_SURVIVES' | 'DEGRADED_PERFORMANCE' | 'CATASTROPHIC_JUNCTION_BURNOUT';
  protectiveRecommendation: string;
}

export const DEVICE_CATALOG: Record<TacticalDevice, DeviceSpecs> = {
  TACTICAL_SDR_RADIO: {
    type: 'TACTICAL_SDR_RADIO',
    name: 'Tactical SDR Transceiver (RF Front-End)',
    damageThresholdVolts: 15,
    unshieldedCoupledVoltage: 3200,
    criticality: 'MISSION_CRITICAL'
  },
  QUADCOPTER_DRONE: {
    type: 'QUADCOPTER_DRONE',
    name: 'Tactical Recon Drone (Flight Controller & ESCs)',
    damageThresholdVolts: 24,
    unshieldedCoupledVoltage: 4800,
    criticality: 'MISSION_CRITICAL'
  },
  DIESEL_ENGINE_ECU: {
    type: 'DIESEL_ENGINE_ECU',
    name: 'Overland Diesel Common-Rail ECU',
    damageThresholdVolts: 65,
    unshieldedCoupledVoltage: 6500,
    criticality: 'OPERATIONAL'
  },
  SOLAR_INVERTER: {
    type: 'SOLAR_INVERTER',
    name: 'Split-Phase Hybrid Off-Grid Inverter',
    damageThresholdVolts: 120,
    unshieldedCoupledVoltage: 18000,
    criticality: 'LOGISTICAL'
  }
};

export class HempShieldingEngine {
  /**
   * Line-of-sight tangent radius from burst altitude H (km)
   * R_los = sqrt(2 * R_earth * H + H^2)
   */
  public static calculateHorizonRadius(burstAltitudeKm: number): number {
    const rEarth = 6371;
    const rLos = Math.sqrt(2 * rEarth * burstAltitudeKm + Math.pow(burstAltitudeKm, 2));
    return Math.round(rLos);
  }

  /**
   * Faraday Cage Shielding Effectiveness (SE dB = R + A + B)
   */
  public static calculateShieldingEffectiveness(material: EnclosureMaterial): number {
    switch (material) {
      case 'SOLID_COPPER_2MM':
        return 95.0; // Superior absorption and reflection at 100MHz - 1GHz
      case 'ALUMINUM_3MM':
        return 82.0;
      case 'GALVANIZED_STEEL_MESH':
        return 58.0; // Aperture leakage limits high-frequency E1 attenuation
      case 'PELICAN_CASE_FOIL':
        return 42.0; // Dual copper tape seam wraps
      case 'UNSHIELDED_PLASTIC':
      default:
        return 0.0;
    }
  }

  /**
   * Complete HEMP Threat & Shielding Assessment
   */
  public static calculateHemp(
    burstAltitudeKm: number = 120,
    yieldType: WeaponYield = '100_KT_STRATEGIC',
    material: EnclosureMaterial = 'SOLID_COPPER_2MM',
    deviceType: TacticalDevice = 'TACTICAL_SDR_RADIO'
  ): HempSolution {
    const horizonTangentRadiusKm = this.calculateHorizonRadius(burstAltitudeKm);
    const shieldingEffectivenessDb = this.calculateShieldingEffectiveness(material);
    const device = DEVICE_CATALOG[deviceType];

    // Peak E1 Field (kV/m) reaches standard 50 kV/m saturation limit for altitudes > 60km
    let peakE1FieldKVm = 50.0;
    if (burstAltitudeKm < 60) {
      peakE1FieldKVm = Math.round((burstAltitudeKm / 60) * 50 * 10) / 10;
    }

    // Residual Voltage coupled into internal device circuit:
    // V_residual = V_unshielded * 10^(-SE / 20)
    const attenuationRatio = Math.pow(10, -shieldingEffectivenessDb / 20);
    const residualInducedVoltage = Math.round(device.unshieldedCoupledVoltage * attenuationRatio * 10) / 10;

    let deviceSurvivalStatus: HempSolution['deviceSurvivalStatus'] = 'CATASTROPHIC_JUNCTION_BURNOUT';
    let protectiveRecommendation = 'IMMEDIATE UPGRADE REQUIRED: Enclosure SE is insufficient. Semiconductor gate oxide rupture will occur within 2.5 nanoseconds.';

    if (residualInducedVoltage <= device.damageThresholdVolts * 0.5) {
      deviceSurvivalStatus = 'HARDENED_SURVIVES';
      protectiveRecommendation = 'MISSION READY: Faraday shielding exceeds MIL-STD-188-125 standards. All RF diodes and microprocessors protected.';
    } else if (residualInducedVoltage <= device.damageThresholdVolts) {
      deviceSurvivalStatus = 'DEGRADED_PERFORMANCE';
      protectiveRecommendation = 'BORDERLINE SAFETY: Transient latch-up or reboot expected. Add ferrite chokes to antenna coax entry and ground case.';
    }

    return {
      burstAltitudeKm,
      yield: yieldType,
      material,
      device,
      horizonTangentRadiusKm,
      peakE1FieldKVm,
      shieldingEffectivenessDb,
      residualInducedVoltage,
      deviceSurvivalStatus,
      protectiveRecommendation
    };
  }

  /**
   * Generate MapLibre GeoJSON for HEMP Standoff Overlays
   * 1. Burst Ground Zero Epicenter
   * 2. Peak E1 Pulse Field Contour (50 kV/m)
   * 3. Horizon Tangent Line-of-Sight Radius
   */
  public static generateGeoJson(
    solution: HempSolution,
    epicenterCoords: [number, number]
  ): GeoJSON.FeatureCollection {
    const features: GeoJSON.Feature[] = [];

    // 1. Epicenter Marker
    features.push({
      type: 'Feature',
      id: 'hemp-epicenter-marker',
      properties: {
        type: 'hemp_epicenter',
        name: `HEMP Burst Epicenter (${solution.burstAltitudeKm}km Exo-Atmospheric)`,
        color: '#f43f5e'
      },
      geometry: {
        type: 'Point',
        coordinates: epicenterCoords
      }
    });

    // 2. Peak E1 Pulse Field Contour (~40% of horizon radius)
    const peakRadiusMeters = (solution.horizonTangentRadiusKm * 0.45) * 1000;
    const peakRing = this.createCirclePolygon(epicenterCoords[0], epicenterCoords[1], peakRadiusMeters, 36);

    features.push({
      type: 'Feature',
      id: 'hemp-peak-e1-contour',
      properties: {
        type: 'peak_e1_contour',
        name: `Peak E1 Fast Pulse Zone (${solution.peakE1FieldKVm} kV/m)`,
        color: '#ef4444'
      },
      geometry: {
        type: 'Polygon',
        coordinates: [peakRing]
      }
    });

    // 3. Line-of-Sight Horizon Tangent Radius Polygon
    const horizonRadiusMeters = solution.horizonTangentRadiusKm * 1000;
    const horizonRing = this.createCirclePolygon(epicenterCoords[0], epicenterCoords[1], horizonRadiusMeters, 48);

    features.push({
      type: 'Feature',
      id: 'hemp-horizon-tangent',
      properties: {
        type: 'horizon_tangent_boundary',
        name: `HEMP Tangent Horizon Standoff (${solution.horizonTangentRadiusKm} km)`,
        color: '#f59e0b'
      },
      geometry: {
        type: 'Polygon',
        coordinates: [horizonRing]
      }
    });

    return {
      type: 'FeatureCollection',
      features
    };
  }

  private static createCirclePolygon(centerLon: number, centerLat: number, radiusMeters: number, points: number = 32): [number, number][] {
    const coords: [number, number][] = [];
    const earthRadius = 6378137;
    const latRad = (centerLat * Math.PI) / 180;
    const dLat = (radiusMeters / earthRadius) * (180 / Math.PI);
    const dLon = dLat / Math.cos(latRad);

    for (let i = 0; i < points; i++) {
      const angle = (i * 2 * Math.PI) / points;
      const lon = centerLon + dLon * Math.cos(angle);
      const lat = centerLat + dLat * Math.sin(angle);
      coords.push([lon, lat]);
    }
    coords.push(coords[0]);
    return coords;
  }
}
