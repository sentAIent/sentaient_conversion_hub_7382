// Autonomous Expeditionary Microgrid & BESS Power Dispatch Optimizer Engine
// Models temperature-derated solar PV generation, LiFePO4 battery pack SoC degradation,
// diesel generator fuel curves, and automated 3-tier critical load shedding.

export type BessCapacityPreset =
  | 'PORTABLE_MANPACK_10KWH'
  | 'TACTICAL_TRAILER_50KWH'
  | 'BASE_CONTAINER_250KWH';

export interface MicrogridLoadTiers {
  tier1CriticalKw: number;   // C4ISR comms, radar, medical life support
  tier2OperationalKw: number; // Water purification, refrigeration, security
  tier3DeferredKw: number;   // HVAC, comfort heating, vehicle recharge
}

export interface MicrogridSolution {
  preset: BessCapacityPreset;
  batteryCapacityKwh: number;
  batterySocPct: number;
  solarGenerationKw: number;
  dieselGenerationKw: number;
  dieselFuelGallons: number;
  dieselRunTimeHours: number;
  totalLoadDemandKw: number;
  servedLoadKw: number;
  netPowerBalanceKw: number;
  batteryRuntimeHours: number;
  activeTiers: { tier1: boolean; tier2: boolean; tier3: boolean };
  microgridStatus: 'MICROGRID_STABLE' | 'LOAD_SHEDDING_TIER3' | 'ISLANDED_CRITICAL_RESERVE';
  dispatchRecommendation: string;
}

export class TacticalMicrogridEngine {
  /**
   * Temperature-derated Photovoltaic Solar Yield (kW)
   * P_pv = Cap_kw * (G / 1000) * [1 - 0.004 * (T - 25)]
   */
  public static calculateSolarOutput(
    installedCapacityKw: number,
    solarIrradianceWM2: number = 850,
    ambientTempC: number = 32
  ): number {
    const tempDerate = 1 - 0.004 * Math.max(0, ambientTempC - 25);
    const power = installedCapacityKw * (solarIrradianceWM2 / 1000) * tempDerate;
    return Math.round(power * 10) / 10;
  }

  /**
   * Complete Microgrid Dispatch Optimization & 3-Tier Load Shedding
   */
  public static calculateDispatch(
    preset: BessCapacityPreset,
    batterySocPct: number = 65,
    dieselFuelGallons: number = 45,
    isGensetRunning: boolean = true,
    solarIrradianceWM2: number = 800
  ): MicrogridSolution {
    let batteryCapacityKwh = 50;
    let installedSolarKw = 15;
    let gensetCapacityKw = 25;

    switch (preset) {
      case 'PORTABLE_MANPACK_10KWH':
        batteryCapacityKwh = 10;
        installedSolarKw = 3.5;
        gensetCapacityKw = 5;
        break;
      case 'TACTICAL_TRAILER_50KWH':
        batteryCapacityKwh = 50;
        installedSolarKw = 18;
        gensetCapacityKw = 30;
        break;
      case 'BASE_CONTAINER_250KWH':
        batteryCapacityKwh = 250;
        installedSolarKw = 85;
        gensetCapacityKw = 120;
        break;
    }

    const solarGenerationKw = this.calculateSolarOutput(installedSolarKw, solarIrradianceWM2, 28);
    const dieselGenerationKw = isGensetRunning ? gensetCapacityKw * 0.75 : 0;

    // Diesel burn rate ~ 0.07 gal/kWh
    const dieselBurnRateGalHr = isGensetRunning ? Math.max(0.5, dieselGenerationKw * 0.07) : 0.001;
    const dieselRunTimeHours = Math.round((dieselFuelGallons / dieselBurnRateGalHr) * 10) / 10;

    // Load tiers
    const loadTiers: MicrogridLoadTiers = {
      tier1CriticalKw: Math.round(batteryCapacityKwh * 0.12 * 10) / 10,
      tier2OperationalKw: Math.round(batteryCapacityKwh * 0.18 * 10) / 10,
      tier3DeferredKw: Math.round(batteryCapacityKwh * 0.25 * 10) / 10
    };

    const totalLoadDemandKw = Math.round(
      (loadTiers.tier1CriticalKw + loadTiers.tier2OperationalKw + loadTiers.tier3DeferredKw) * 10
    ) / 10;

    let activeTiers = { tier1: true, tier2: true, tier3: true };
    let microgridStatus: MicrogridSolution['microgridStatus'] = 'MICROGRID_STABLE';
    let dispatchRecommendation = 'Generation covers load demand. Surpluses directed to BESS LiFePO4 battery bank.';

    const totalGenKw = solarGenerationKw + dieselGenerationKw;

    // Automated Load Shedding Logic
    if (totalGenKw < totalLoadDemandKw && batterySocPct < 35) {
      activeTiers.tier3 = false;
      microgridStatus = 'LOAD_SHEDDING_TIER3';
      dispatchRecommendation = 'LOW BESS SOC: Automated shedding of Tier 3 HVAC and EV utility loads to conserve power for C4ISR.';
    }

    if (totalGenKw < totalLoadDemandKw && batterySocPct < 18) {
      activeTiers.tier3 = false;
      activeTiers.tier2 = false;
      microgridStatus = 'ISLANDED_CRITICAL_RESERVE';
      dispatchRecommendation = 'CRITICAL BATTERY DEPLETION: All non-vital loads tripped. Power reserved exclusively for Tier 1 comms and life support!';
    }

    let servedLoadKw = 0;
    if (activeTiers.tier1) servedLoadKw += loadTiers.tier1CriticalKw;
    if (activeTiers.tier2) servedLoadKw += loadTiers.tier2OperationalKw;
    if (activeTiers.tier3) servedLoadKw += loadTiers.tier3DeferredKw;
    servedLoadKw = Math.round(servedLoadKw * 10) / 10;

    const netPowerBalanceKw = Math.round((totalGenKw - servedLoadKw) * 10) / 10;

    // Battery runtime remaining (if net negative)
    let batteryRuntimeHours = 99;
    if (netPowerBalanceKw < 0) {
      const usableKwh = batteryCapacityKwh * (batterySocPct / 100);
      batteryRuntimeHours = Math.round((usableKwh / Math.abs(netPowerBalanceKw)) * 10) / 10;
    }

    return {
      preset,
      batteryCapacityKwh,
      batterySocPct,
      solarGenerationKw,
      dieselGenerationKw,
      dieselFuelGallons,
      dieselRunTimeHours,
      totalLoadDemandKw,
      servedLoadKw,
      netPowerBalanceKw,
      batteryRuntimeHours,
      activeTiers,
      microgridStatus,
      dispatchRecommendation
    };
  }

  /**
   * Generate MapLibre GeoJSON for Tactical Microgrid Overlays
   */
  public static generateGeoJson(
    solution: MicrogridSolution,
    hubCoords: [number, number]
  ): GeoJSON.FeatureCollection {
    const features: GeoJSON.Feature[] = [];

    // 1. Microgrid Central Inverter & BESS Node
    features.push({
      type: 'Feature',
      id: 'microgrid-bess-hub',
      properties: {
        type: 'microgrid_hub',
        name: `Tactical BESS Hub (${solution.batteryCapacityKwh} kWh LiFePO4)`,
        soc: `${solution.batterySocPct}% SoC`,
        color: '#10b981'
      },
      geometry: {
        type: 'Point',
        coordinates: hubCoords
      }
    });

    // 2. Solar PV Array Footprint
    const pvCoords: [number, number] = [hubCoords[0] + 0.008, hubCoords[1] + 0.005];
    features.push({
      type: 'Feature',
      id: 'microgrid-pv-array',
      properties: {
        type: 'solar_pv_array',
        name: `Deployable Solar PV Array (${solution.solarGenerationKw} kW output)`,
        color: '#f59e0b'
      },
      geometry: {
        type: 'Point',
        coordinates: pvCoords
      }
    });

    // 3. Diesel Generator Node
    const genCoords: [number, number] = [hubCoords[0] - 0.007, hubCoords[1] - 0.004];
    features.push({
      type: 'Feature',
      id: 'microgrid-genset-node',
      properties: {
        type: 'diesel_generator',
        name: `Military Diesel Genset (${solution.dieselFuelGallons} gal remaining)`,
        runtime: `${solution.dieselRunTimeHours} hrs run time`,
        color: '#3b82f6'
      },
      geometry: {
        type: 'Point',
        coordinates: genCoords
      }
    });

    // 4. Power Distribution Corridors
    features.push({
      type: 'Feature',
      id: 'microgrid-distribution-lines',
      properties: {
        type: 'power_distribution_line',
        name: `Tactical Power Line (${solution.servedLoadKw} kW served)`,
        color: '#10b981'
      },
      geometry: {
        type: 'LineString',
        coordinates: [pvCoords, hubCoords, genCoords]
      }
    });

    return {
      type: 'FeatureCollection',
      features
    };
  }
}
