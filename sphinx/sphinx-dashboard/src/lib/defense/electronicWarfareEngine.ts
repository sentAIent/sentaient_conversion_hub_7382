/**
 * Electronic Warfare (EW) & Counter-UAS (C-UAS) Directional Jammer / RF Interceptor
 * SPHINX Tactical OS - Electronic Attack (EA) & Protection (EP) Subsystem
 *
 * Implements RF power budget, Free-Space Path Loss (FSPL), and Jamming-to-Signal (J/S)
 * ratio calculus across drone telemetry, FPV video, and GNSS satellite navigation bands.
 */

export type EwBand = '433_MHZ' | '868_915_MHZ' | '2_4_GHZ' | '5_8_GHZ' | 'GNSS_L1_L2';
export type JammingMode = 'BARRAGE_OMNI' | 'SMART_SWEPT_DIR' | 'PROTOCOL_TAKEOVER' | 'GNSS_DENIAL';

export interface EwBandProfile {
  id: EwBand;
  name: string;
  centerFreqMhz: number;
  bandwidthMhz: number;
  typicalThreat: string;
  targetLink: string;
}

export const EW_BAND_PROFILES: Record<EwBand, EwBandProfile> = {
  '433_MHZ': {
    id: '433_MHZ',
    name: '433 MHz UHF',
    centerFreqMhz: 433.92,
    bandwidthMhz: 2.0,
    typicalThreat: 'Long-Range Telemetry / LoRa UAV C2',
    targetLink: 'Telemetry Uplink'
  },
  '868_915_MHZ': {
    id: '868_915_MHZ',
    name: '868 / 915 MHz ISM',
    centerFreqMhz: 915.0,
    bandwidthMhz: 10.0,
    typicalThreat: 'Tactical Drone C2 (Crossfire / ELRS)',
    targetLink: 'Control Uplink'
  },
  '2_4_GHZ': {
    id: '2_4_GHZ',
    name: '2.4 GHz S-Band',
    centerFreqMhz: 2440.0,
    bandwidthMhz: 80.0,
    typicalThreat: 'Commercial Drones (DJI OcuSync / Wi-Fi)',
    targetLink: 'Bidirectional C2'
  },
  '5_8_GHZ': {
    id: '5_8_GHZ',
    name: '5.8 GHz C-Band',
    centerFreqMhz: 5800.0,
    bandwidthMhz: 120.0,
    typicalThreat: 'High-Throughput Analog / Digital FPV Video',
    targetLink: 'Video Downlink'
  },
  'GNSS_L1_L2': {
    id: 'GNSS_L1_L2',
    name: 'GNSS L1 / L2 Nav',
    centerFreqMhz: 1575.42,
    bandwidthMhz: 40.0,
    typicalThreat: 'GPS / GLONASS / Galileo Autonomous PNT',
    targetLink: 'Satellite PNT'
  }
};

export interface InterceptedUavTarget {
  id: string;
  callsign: string;
  threatType: string;
  bearingDeg: number;
  rangeMeters: number;
  altitudeMeters: number;
  freqMhz: number;
  rssiDb: number;
  neutralized: boolean;
}

export interface EwJammingSolution {
  band: EwBandProfile;
  mode: JammingMode;
  powerWatts: number;
  azimuthDeg: number;
  beamwidthDeg: number;
  effectiveCutoffRangeM: number;
  jsRatioDb: number;
  eirpDbm: number;
  batteryMinutesLeft: number;
  targets: InterceptedUavTarget[];
}

export class ElectronicWarfareEngineClass {
  private initialTargets: InterceptedUavTarget[] = [
    {
      id: 'TGT-UAV-01',
      callsign: 'ROGUE-MAVIC-3',
      threatType: 'Commercial Quad Recon',
      bearingDeg: 35,
      rangeMeters: 850,
      altitudeMeters: 120,
      freqMhz: 2440,
      rssiDb: -62,
      neutralized: false
    },
    {
      id: 'TGT-UAV-02',
      callsign: 'FPV-KAMIKAZE-07',
      threatType: 'Low-Radar FPV Strike Quad',
      bearingDeg: 55,
      rangeMeters: 420,
      altitudeMeters: 45,
      freqMhz: 5800,
      rssiDb: -48,
      neutralized: false
    },
    {
      id: 'TGT-UAV-03',
      callsign: 'SURVEY-FIXEDWING',
      threatType: 'Autonomous Mapping Plane',
      bearingDeg: 280,
      rangeMeters: 1400,
      altitudeMeters: 250,
      freqMhz: 915,
      rssiDb: -78,
      neutralized: false
    }
  ];

  public calculateEwSolution(params: {
    bandId: EwBand;
    mode: JammingMode;
    powerWatts: number;
    azimuthDeg: number;
    isArmed: boolean;
  }): EwJammingSolution {
    const band = EW_BAND_PROFILES[params.bandId];
    const powerDbw = 10 * Math.log10(params.powerWatts);
    const powerDbm = powerDbw + 30;

    // Antenna gain by mode
    let antennaGainDbi = 3.0; // Omni
    let beamwidth = 360;

    if (params.mode === 'SMART_SWEPT_DIR') {
      antennaGainDbi = 14.5; // High-gain directional horn
      beamwidth = 45;
    } else if (params.mode === 'PROTOCOL_TAKEOVER') {
      antennaGainDbi = 9.0; // Sector panel
      beamwidth = 90;
    } else if (params.mode === 'GNSS_DENIAL') {
      antennaGainDbi = 6.0;
      beamwidth = 120;
    }

    const eirpDbm = powerDbm + antennaGainDbi;

    // Cutoff range where jamming power exceeds drone receiver sensitivity
    // R_cutoff = 10 ^ ((EIRP - receiverThreshold - 20log10(freq) - 32.44) / 20)
    const receiverThresholdDbm = -90; // Typical drone rx sensitivity
    const cutoffExponent = (eirpDbm - receiverThresholdDbm - 20 * Math.log10(band.centerFreqMhz) - 32.44) / 20;
    const baseCutoffMeters = Math.max(100, Math.round(Math.pow(10, cutoffExponent)));
    const effectiveCutoff = Math.min(5000, baseCutoffMeters);

    // Compute J/S ratio at a nominal 500m standoff
    const nominalDroneTxDbm = 20; // 100mW drone controller
    const jsRatio = Math.round(eirpDbm - nominalDroneTxDbm - 6.0);

    // Battery runtime estimate based on output power
    const batteryMinutes = {
      5: 480,
      20: 150,
      50: 65,
      100: 28
    }[params.powerWatts] || 120;

    // Evaluate target drone neutralization state
    const targets = this.initialTargets.map((tgt) => {
      let isHit = false;
      if (params.isArmed) {
        if (params.mode === 'BARRAGE_OMNI') {
          isHit = tgt.rangeMeters <= effectiveCutoff;
        } else {
          // Angle delta
          const angleDelta = Math.abs((tgt.bearingDeg - params.azimuthDeg + 540) % 360 - 180);
          isHit = angleDelta <= beamwidth / 2 && tgt.rangeMeters <= effectiveCutoff;
        }
      }
      return {
        ...tgt,
        neutralized: isHit
      };
    });

    return {
      band,
      mode: params.mode,
      powerWatts: params.powerWatts,
      azimuthDeg: params.azimuthDeg,
      beamwidthDeg: beamwidth,
      effectiveCutoffRangeM: effectiveCutoff,
      jsRatioDb: jsRatio,
      eirpDbm: Math.round(eirpDbm * 10) / 10,
      batteryMinutesLeft: batteryMinutes,
      targets
    };
  }

  public getJammingGeoJSON(origin: [number, number], solution: EwJammingSolution): GeoJSON.FeatureCollection {
    const [lon, lat] = origin;
    const kmToDegLat = 1 / 111.0;
    const kmToDegLon = 1 / (111.0 * Math.cos((lat * Math.PI) / 180));
    const rangeKm = solution.effectiveCutoffRangeM / 1000;

    const features: GeoJSON.Feature[] = [];

    // 1. Conical Jamming Lobe or Omni Ring
    if (solution.beamwidthDeg >= 360) {
      // 360 ring polygon
      const ringCoords: [number, number][] = [];
      for (let i = 0; i <= 32; i++) {
        const rad = (i * 2 * Math.PI) / 32;
        ringCoords.push([
          lon + rangeKm * Math.sin(rad) * kmToDegLon,
          lat + rangeKm * Math.cos(rad) * kmToDegLat
        ]);
      }
      features.push({
        type: 'Feature',
        properties: {
          type: 'JAMMING_LOBE',
          color: '#e11d48',
          label: `Omni Barrage (${solution.effectiveCutoffRangeM}m)`
        },
        geometry: {
          type: 'Polygon',
          coordinates: [ringCoords]
        }
      });
    } else {
      // Directional wedge
      const wedgeCoords: [number, number][] = [[lon, lat]];
      const centerRad = (solution.azimuthDeg * Math.PI) / 180;
      const halfBeamRad = ((solution.beamwidthDeg / 2) * Math.PI) / 180;
      const steps = 16;

      for (let i = 0; i <= steps; i++) {
        const angle = centerRad - halfBeamRad + (2 * halfBeamRad * i) / steps;
        wedgeCoords.push([
          lon + rangeKm * Math.sin(angle) * kmToDegLon,
          lat + rangeKm * Math.cos(angle) * kmToDegLat
        ]);
      }
      wedgeCoords.push([lon, lat]);

      features.push({
        type: 'Feature',
        properties: {
          type: 'JAMMING_LOBE',
          color: '#f43f5e',
          label: `Directional Beam ${solution.azimuthDeg}° (${solution.effectiveCutoffRangeM}m)`
        },
        geometry: {
          type: 'Polygon',
          coordinates: [wedgeCoords]
        }
      });
    }

    // 2. Intercepted Target Drone Points
    solution.targets.forEach((tgt) => {
      const tgtRad = (tgt.bearingDeg * Math.PI) / 180;
      const tgtDistKm = tgt.rangeMeters / 1000;
      const tgtLat = lat + tgtDistKm * Math.cos(tgtRad) * kmToDegLat;
      const tgtLon = lon + tgtDistKm * Math.sin(tgtRad) * kmToDegLon;

      features.push({
        type: 'Feature',
        properties: {
          type: 'UAV_TARGET',
          callsign: tgt.callsign,
          neutralized: tgt.neutralized,
          color: tgt.neutralized ? '#10b981' : '#ef4444',
          label: `${tgt.callsign} [${tgt.neutralized ? 'JAMMED / NEUTRALIZED' : 'ACTIVE INTRUDER'}]`
        },
        geometry: {
          type: 'Point',
          coordinates: [tgtLon, tgtLat]
        }
      });
    });

    // 3. Jammer Base Station Node
    features.push({
      type: 'Feature',
      properties: {
        type: 'EW_EMITTER',
        color: '#fb7185',
        label: `C-UAS EW EMITTER (${solution.powerWatts}W EIRP: ${solution.eirpDbm} dBm)`
      },
      geometry: {
        type: 'Point',
        coordinates: [lon, lat]
      }
    });

    return {
      type: 'FeatureCollection',
      features
    };
  }
}

export const electronicWarfareEngine = new ElectronicWarfareEngineClass();
