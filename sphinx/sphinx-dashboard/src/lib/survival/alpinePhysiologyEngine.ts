// Alpine High-Altitude Physiology & Acute Mountain Sickness (AMS) Acclimatization Engine
// Models barometric pressure lapse rate, alveolar oxygen equation (PAO2),
// Lake Louise Scoring System (LLSS), HAPE/HACE risk stratification, and supplemental O2 duration.

export type AscentProfile =
  | 'RAPID_AIRBORNE_DROP'
  | 'FAST_TACTICAL_MARCH'
  | 'STAGED_EXPEDITION_ACCLIMATIZED';

export type OxygenCylinderType =
  | 'ALUMINUM_D_TANK'
  | 'ALUMINUM_E_TANK'
  | 'CARBON_JUMBO_D';

export interface OxygenCylinderSpecs {
  type: OxygenCylinderType;
  name: string;
  nominalPressurePsi: number;
  tankFactor: number; // Conversion factor (Liters per psi)
  weightLbs: number;
}

export interface AlpinePhysiologySolution {
  elevationFt: number;
  elevationMeters: number;
  barometricPressureMmHg: number;
  alveolarPaO2MmHg: number;
  estimatedSpO2Pct: number;
  lakeLouiseAmsScore: number; // 0 - 12 scale
  amsRiskLevel: 'NOMINAL_NORMAL' | 'MILD_AMS' | 'SEVERE_HAPE_HACE_RISK';
  oxygenDurationHours: number;
  recommendedAscentCeilingMeters: number;
  clinicalTriageAdvice: string;
}

export const OXYGEN_CYLINDERS: Record<OxygenCylinderType, OxygenCylinderSpecs> = {
  ALUMINUM_D_TANK: {
    type: 'ALUMINUM_D_TANK',
    name: 'Aluminum D-Tank (425 Liters O2)',
    nominalPressurePsi: 2000,
    tankFactor: 0.16,
    weightLbs: 5.3
  },
  ALUMINUM_E_TANK: {
    type: 'ALUMINUM_E_TANK',
    name: 'Aluminum E-Tank (680 Liters O2)',
    nominalPressurePsi: 2000,
    tankFactor: 0.28,
    weightLbs: 7.9
  },
  CARBON_JUMBO_D: {
    type: 'CARBON_JUMBO_D',
    name: 'Carbon-Fiber Ultra-Light Jumbo D (640 Liters O2)',
    nominalPressurePsi: 3000,
    tankFactor: 0.21,
    weightLbs: 4.1
  }
};

export class AlpinePhysiologyEngine {
  /**
   * Barometric Pressure Lapse Equation (mmHg)
   * P_B = 760 * [1 - 6.875e-6 * h_ft]^5.256
   */
  public static calculateBarometricPressure(elevationFt: number): number {
    const rawPb = 760 * Math.pow(Math.max(0.1, 1 - 6.875e-6 * elevationFt), 5.256);
    return Math.round(rawPb * 10) / 10;
  }

  /**
   * Alveolar Oxygen Equation (PAO2 mmHg)
   * PAO2 = (PB - 47) * FiO2 - (PaCO2 / R)
   * FiO2 = 0.209, Water vapor = 47 mmHg, PaCO2 ~ 40, R ~ 0.8
   */
  public static calculateAlveolarOxygen(barometricPressureMmHg: number): number {
    const pAO2 = (barometricPressureMmHg - 47) * 0.209 - (35 / 0.8);
    return Math.round(Math.max(0, pAO2) * 10) / 10;
  }

  /**
   * Complete High-Altitude Physiology & AMS Triage
   */
  public static calculatePhysiology(
    elevationFt: number = 14411, // Mt Rainier summit default
    profile: AscentProfile = 'FAST_TACTICAL_MARCH',
    cylinderType: OxygenCylinderType = 'ALUMINUM_D_TANK',
    flowRateLpm: number = 2.0
  ): AlpinePhysiologySolution {
    const elevationMeters = Math.round(elevationFt * 0.3048);
    const barometricPressureMmHg = this.calculateBarometricPressure(elevationFt);
    const alveolarPaO2MmHg = this.calculateAlveolarOxygen(barometricPressureMmHg);

    // Arterial SpO2 estimate curve
    // Normal sea-level 98%, drops to ~88% at 10,000 ft, ~75% at 14,000 ft, ~62% at 18,000 ft
    let baseSpO2 = 98 - (elevationFt / 1000) * 1.8;
    if (elevationFt > 10000) {
      baseSpO2 -= ((elevationFt - 10000) / 1000) * 1.2;
    }
    const estimatedSpO2Pct = Math.round(Math.max(50, Math.min(99, baseSpO2)));

    // Lake Louise AMS Score calculation
    let lakeLouiseAmsScore = 0;
    if (elevationFt >= 8000) {
      const altDelta = (elevationFt - 8000) / 1000;
      let profileFactor = 1.0;
      if (profile === 'RAPID_AIRBORNE_DROP') profileFactor = 2.0;
      else if (profile === 'STAGED_EXPEDITION_ACCLIMATIZED') profileFactor = 0.45;

      lakeLouiseAmsScore = Math.min(12, Math.round(altDelta * 0.85 * profileFactor));
    }

    let amsRiskLevel: AlpinePhysiologySolution['amsRiskLevel'] = 'NOMINAL_NORMAL';
    let clinicalTriageAdvice = 'Vital parameters within acceptable military mountain operational norms. Maintain 4L/day hydration.';

    if (lakeLouiseAmsScore >= 6 || estimatedSpO2Pct < 70 || elevationFt >= 16000) {
      amsRiskLevel = 'SEVERE_HAPE_HACE_RISK';
      clinicalTriageAdvice = 'CRITICAL HAPE/HACE EMERGENCY: Immediate descent >1,000 meters mandatory! Deploy Gamow hyperbaric bag (2 psi) and start Dexamethasone 8mg + Nifedipine.';
    } else if (lakeLouiseAmsScore >= 3 || estimatedSpO2Pct < 85 || elevationFt >= 10000) {
      amsRiskLevel = 'MILD_AMS';
      clinicalTriageAdvice = 'MODERATE AMS DETECTED: Cease vertical ascent. Rest 24 hours at current contour. Administer Acetazolamide (Diamox) 250mg q12h.';
    }

    // Oxygen Cylinder Duration:
    // t_min = (Pressure_psi - 200_reserve) * TankFactor / FlowRate_Lpm
    const cylinder = OXYGEN_CYLINDERS[cylinderType];
    const usablePressure = Math.max(0, cylinder.nominalPressurePsi - 200);
    const oxygenDurationHours = Math.round(((usablePressure * cylinder.tankFactor) / Math.max(0.5, flowRateLpm) / 60) * 10) / 10;

    const recommendedAscentCeilingMeters = profile === 'STAGED_EXPEDITION_ACCLIMATIZED' ? elevationMeters + 300 : elevationMeters;

    return {
      elevationFt,
      elevationMeters,
      barometricPressureMmHg,
      alveolarPaO2MmHg,
      estimatedSpO2Pct,
      lakeLouiseAmsScore,
      amsRiskLevel,
      oxygenDurationHours,
      recommendedAscentCeilingMeters,
      clinicalTriageAdvice
    };
  }

  /**
   * Generate MapLibre GeoJSON for Alpine Staging Overlays
   */
  public static generateGeoJson(
    solution: AlpinePhysiologySolution,
    baseCoords: [number, number]
  ): GeoJSON.FeatureCollection {
    const features: GeoJSON.Feature[] = [];

    // 1. Current High-Altitude Alpine Waypoint Marker
    features.push({
      type: 'Feature',
      id: 'alpine-current-checkpoint',
      properties: {
        type: 'alpine_waypoint',
        name: `Current Elevation: ${solution.elevationFt} ft (${solution.elevationMeters}m)`,
        spo2: `${solution.estimatedSpO2Pct}% SpO2`,
        llss: `LLSS Score ${solution.lakeLouiseAmsScore}/12`,
        color: solution.amsRiskLevel === 'SEVERE_HAPE_HACE_RISK' ? '#ef4444' : '#10b981'
      },
      geometry: {
        type: 'Point',
        coordinates: baseCoords
      }
    });

    // 2. High-Altitude Staging Shelter / Gamow Bag Depot (offset 1.5 km west)
    const shelterCoords: [number, number] = [baseCoords[0] - 0.015, baseCoords[1] + 0.01];
    features.push({
      type: 'Feature',
      id: 'alpine-gamow-shelter',
      properties: {
        type: 'gamow_bag_shelter',
        name: 'Camp III Emergency Hyperbaric Gamow Shelter (O2 Cache)',
        color: '#06b6d4'
      },
      geometry: {
        type: 'Point',
        coordinates: shelterCoords
      }
    });

    // 3. Staged Acclimatization Ascent Ridge Line
    const ridgeLineCoords: [number, number][] = [
      [baseCoords[0] - 0.03, baseCoords[1] - 0.02],
      shelterCoords,
      baseCoords,
      [baseCoords[0] + 0.015, baseCoords[1] + 0.02]
    ];

    features.push({
      type: 'Feature',
      id: 'alpine-ascent-ridge-trail',
      properties: {
        type: 'alpine_ridge_trail',
        name: `Acclimatization Ascent Vector (<300m/day)`,
        color: '#f59e0b'
      },
      geometry: {
        type: 'LineString',
        coordinates: ridgeLineCoords
      }
    });

    return {
      type: 'FeatureCollection',
      features
    };
  }
}
