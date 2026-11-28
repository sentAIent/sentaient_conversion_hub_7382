// Geomagnetically Induced Current (GIC) & Power Grid Vulnerability Predictor
// Models extreme solar Coronal Mass Ejection (CME) planetary magnetospheric coupling,
// geoelectric surface induction E(t), bulk high-voltage transformer core saturation, and grid blackout risk.

export type LithosphericGeology =
  | 'APPALACHIAN_GRANITE'
  | 'CANADIAN_SHIELD'
  | 'INTERIOR_PLAINS_BASIN'
  | 'COASTAL_PLAIN_SEDIMENT';

export type CmeStormIntensity =
  | 'G1_MINOR'
  | 'G3_STRONG'
  | 'G4_SEVERE'
  | 'G5_CARRINGTON_EXTREME';

export interface GridSubstation {
  id: string;
  name: string;
  state: string;
  coordinates: [number, number]; // [lon, lat]
  voltageKv: number; // 230, 345, 500, 765
  connectedLineLengthKm: number;
  transformerType: 'SINGLE_PHASE_SHELL' | 'THREE_PHASE_SHELL' | 'THREE_PHASE_CORE';
  groundResistanceOhms: number;
  criticalThresholdAmps: number;
}

export interface GicTelemetrySolution {
  substation: GridSubstation;
  cmeVelocityKmS: number;
  stormDstIndexNt: number;
  inducedElectricFieldVKm: number;
  substationGicAmps: number;
  reactivePowerDeficitMvar: number;
  transformerCoreSaturation: 'NOMINAL' | 'HALF_CYCLE_SATURATION' | 'THERMAL_RUNAWAY_IMMINENT';
  blackoutRiskRadiusKm: number;
  gridStatus: 'GRID_STABLE' | 'VOLTAGE_INSTABILITY' | 'CASCADE_COLLAPSE_WARNING';
  protectiveAction: string;
}

export const SUBSTATION_NETWORK: GridSubstation[] = [
  {
    id: 'sub-keystone',
    name: 'Keystone 500kV Bulk Substation',
    state: 'Pennsylvania',
    coordinates: [-79.3400, 40.6600],
    voltageKv: 500,
    connectedLineLengthKm: 185,
    transformerType: 'SINGLE_PHASE_SHELL',
    groundResistanceOhms: 0.22,
    criticalThresholdAmps: 45
  },
  {
    id: 'sub-rockport',
    name: 'Rockport 765kV Ultra-High-Voltage Hub',
    state: 'Indiana',
    coordinates: [-87.0500, 37.9100],
    voltageKv: 765,
    connectedLineLengthKm: 240,
    transformerType: 'SINGLE_PHASE_SHELL',
    groundResistanceOhms: 0.15,
    criticalThresholdAmps: 60
  },
  {
    id: 'sub-peach-bottom',
    name: 'Peach Bottom 500kV Nuclear Interconnect',
    state: 'Pennsylvania',
    coordinates: [-76.2690, 39.7580],
    voltageKv: 500,
    connectedLineLengthKm: 145,
    transformerType: 'THREE_PHASE_SHELL',
    groundResistanceOhms: 0.18,
    criticalThresholdAmps: 50
  },
  {
    id: 'sub-grand-coulee',
    name: 'Grand Coulee Hydro 500kV Switchyard',
    state: 'Washington',
    coordinates: [-118.9800, 47.9500],
    voltageKv: 500,
    connectedLineLengthKm: 210,
    transformerType: 'THREE_PHASE_CORE',
    groundResistanceOhms: 0.25,
    criticalThresholdAmps: 55
  },
  {
    id: 'sub-four-corners',
    name: 'Four Corners 500kV Transmission Node',
    state: 'New Mexico',
    coordinates: [-108.4800, 36.6800],
    voltageKv: 500,
    connectedLineLengthKm: 280,
    transformerType: 'SINGLE_PHASE_SHELL',
    groundResistanceOhms: 0.19,
    criticalThresholdAmps: 50
  }
];

export class GeomagneticGridEngine {
  /**
   * Geoelectric Field Induction: E = -dA/dt - grad(Phi)
   * Calibrated for deep 1D lithospheric resistivity structures
   */
  public static calculateInducedField(
    storm: CmeStormIntensity,
    geology: LithosphericGeology
  ): { eFieldVKm: number; cmeSpeed: number; dst: number } {
    let baseE = 0.5;
    let cmeSpeed = 700;
    let dst = -85;

    switch (storm) {
      case 'G1_MINOR':
        baseE = 0.6;
        cmeSpeed = 750;
        dst = -90;
        break;
      case 'G3_STRONG':
        baseE = 2.8;
        cmeSpeed = 1250;
        dst = -220;
        break;
      case 'G4_SEVERE':
        baseE = 7.5;
        cmeSpeed = 1750;
        dst = -410;
        break;
      case 'G5_CARRINGTON_EXTREME':
        baseE = 24.0;
        cmeSpeed = 2400;
        dst = -850;
        break;
    }

    // Geology resistivity scalar
    let geoMultiplier = 1.0;
    switch (geology) {
      case 'CANADIAN_SHIELD':
        geoMultiplier = 2.4; // 20,000 ohm-m (Highest GIC)
        break;
      case 'APPALACHIAN_GRANITE':
        geoMultiplier = 1.9; // 10,000 ohm-m
        break;
      case 'INTERIOR_PLAINS_BASIN':
        geoMultiplier = 0.8; // 500 ohm-m
        break;
      case 'COASTAL_PLAIN_SEDIMENT':
        geoMultiplier = 0.35; // 100 ohm-m (Conductive sediment attenuates E)
        break;
    }

    const eFieldVKm = Math.round(baseE * geoMultiplier * 10) / 10;
    return { eFieldVKm, cmeSpeed, dst };
  }

  /**
   * Calculate Substation GIC Amps & Transformer Core Saturation
   * I_gic = (E * L) / (R_sub + R_line)
   */
  public static calculateGicTelemetry(
    substation: GridSubstation,
    storm: CmeStormIntensity,
    geology: LithosphericGeology
  ): GicTelemetrySolution {
    const { eFieldVKm, cmeSpeed, dst } = this.calculateInducedField(storm, geology);

    // DC loop resistance: substation ground resistance + line loop resistance
    // 500kV/765kV bundle conductors have ~0.015 to 0.025 ohms/km DC resistance
    const lineDcResistance = substation.connectedLineLengthKm * 0.022;
    const totalLoopResistance = substation.groundResistanceOhms + lineDcResistance;

    const inducedVoltageVolts = eFieldVKm * substation.connectedLineLengthKm;
    const substationGicAmps = Math.round((inducedVoltageVolts / totalLoopResistance) * 10) / 10;

    // Reactive power absorption: dQ = k * I_gic (MVAR)
    const kFactor = substation.transformerType === 'SINGLE_PHASE_SHELL' ? 1.4 : 0.85;
    const reactivePowerDeficitMvar = Math.round(substationGicAmps * kFactor * 10) / 10;

    let transformerCoreSaturation: GicTelemetrySolution['transformerCoreSaturation'] = 'NOMINAL';
    let gridStatus: GicTelemetrySolution['gridStatus'] = 'GRID_STABLE';
    let protectiveAction = 'Normal operating margins. Monitor neutral ground CT monitors.';

    if (substationGicAmps >= substation.criticalThresholdAmps) {
      transformerCoreSaturation = 'THERMAL_RUNAWAY_IMMINENT';
      gridStatus = 'CASCADE_COLLAPSE_WARNING';
      protectiveAction = 'MANDATORY EMERGENCY LOAD SHEDDING: Insert neutral blocking capacitors or trip transmission line to prevent uncontainable catastrophic transformer core burnout!';
    } else if (substationGicAmps >= substation.criticalThresholdAmps * 0.45) {
      transformerCoreSaturation = 'HALF_CYCLE_SATURATION';
      gridStatus = 'VOLTAGE_INSTABILITY';
      protectiveAction = 'Elevated harmonic distortion (odd/even harmonics). Start synchronous condensers and switch in shunt capacitor banks.';
    }

    const blackoutRiskRadiusKm = Math.round(Math.min(300, (substationGicAmps / 10) * 28));

    return {
      substation,
      cmeVelocityKmS: cmeSpeed,
      stormDstIndexNt: dst,
      inducedElectricFieldVKm: eFieldVKm,
      substationGicAmps,
      reactivePowerDeficitMvar,
      transformerCoreSaturation,
      blackoutRiskRadiusKm,
      gridStatus,
      protectiveAction
    };
  }

  /**
   * Generate MapLibre GeoJSON for Grid Overlays
   * 1. Substation Node Markers (color-coded by GIC level)
   * 2. High-Voltage Transmission Line Vectors
   * 3. Blackout Risk Contour Polygons
   */
  public static generateGeoJson(
    solution: GicTelemetrySolution
  ): GeoJSON.FeatureCollection {
    const features: GeoJSON.Feature[] = [];

    // All substations in network
    SUBSTATION_NETWORK.forEach(sub => {
      const isSelected = sub.id === solution.substation.id;
      const gicLevel = isSelected ? solution.substationGicAmps : 12;

      let color = '#10b981'; // normal
      if (gicLevel >= sub.criticalThresholdAmps) color = '#ef4444'; // critical
      else if (gicLevel >= sub.criticalThresholdAmps * 0.45) color = '#f59e0b'; // warning

      // Substation Node
      features.push({
        type: 'Feature',
        id: `gic-substation-${sub.id}`,
        properties: {
          type: 'substation_node',
          name: sub.name,
          voltageKv: sub.voltageKv,
          state: sub.state,
          gicAmps: isSelected ? solution.substationGicAmps : gicLevel,
          color
        },
        geometry: {
          type: 'Point',
          coordinates: sub.coordinates
        }
      });
    });

    // Transmission Line Corridor Vector from active substation
    const subLon = solution.substation.coordinates[0];
    const subLat = solution.substation.coordinates[1];
    const lineEndCoords: [number, number] = [subLon + 1.2, subLat + 0.6];

    features.push({
      type: 'Feature',
      id: `gic-line-${solution.substation.id}`,
      properties: {
        type: 'transmission_line_corridor',
        name: `${solution.substation.voltageKv}kV Bulk Transmission Corridor (${solution.substation.connectedLineLengthKm} km)`,
        gicAmps: solution.substationGicAmps,
        color: solution.transformerCoreSaturation === 'THERMAL_RUNAWAY_IMMINENT' ? '#ef4444' : '#f59e0b'
      },
      geometry: {
        type: 'LineString',
        coordinates: [solution.substation.coordinates, lineEndCoords]
      }
    });

    // Regional Blackout Cascade Hazard Polygon
    const blackoutRing = this.createCirclePolygon(
      subLon,
      subLat,
      solution.blackoutRiskRadiusKm * 1000,
      32
    );

    features.push({
      type: 'Feature',
      id: 'gic-blackout-hazard-polygon',
      properties: {
        type: 'blackout_risk_hazard_zone',
        name: `Regional Blackout Risk Zone (~${solution.blackoutRiskRadiusKm} km Cascade Radius)`,
        color: solution.gridStatus === 'CASCADE_COLLAPSE_WARNING' ? '#ef4444' : '#f59e0b'
      },
      geometry: {
        type: 'Polygon',
        coordinates: [blackoutRing]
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
