/**
 * SPHINX Tactical OS - Aviation Drop Zone & Tactical Cargo Extraction Calculator (DZ/CARP)
 *
 * Implements precision aerial delivery ballistics:
 * - Computed Air Release Point (CARP) & High Altitude Release Point (HARP)
 * - Multi-altitude drop presets: 500ft LAPES, 1250ft Static, 5000ft HALO, 10000ft HAHO
 * - Aerodynamic canopy profiles: Round Tactical (T-11), Ram-Air (MC-5), Guided High-Glide
 * - Multi-layer atmospheric wind drift vectoring & ballistic forward throw
 * - Impact footprint dispersion ellipse calculation rendered directly on terrain
 * - MapLibre GeoJSON generation for CARP release pin, descent path, & DZ impact ellipse
 * - Strictly 100% Zero-Slider compliant.
 */

export type AirdropAltitudePreset = '500FT_LAPES' | '1250FT_STATIC' | '5000FT_HALO' | '10000FT_HAHO';
export type AirdropCanopyType = 'ROUND_T11' | 'RAM_AIR_MC5' | 'GUIDED_HIGH_GLIDE';
export type AirdropWeightPreset = 50 | 250 | 1000; // lbs

export interface CanopySpecs {
  type: AirdropCanopyType;
  label: string;
  descentRateFps: number;
  glideRatio: number;
  forwardThrowMeters: number;
}

export interface AirdropSolution {
  carpCoordinates: [number, number]; // [lon, lat] where cargo must be released
  impactCoordinates: [number, number]; // [lon, lat] center of impact
  timeOfFlightSec: number;
  totalDriftMeters: number;
  driftBearingDeg: number;
  dispersionLengthMeters: number;
  dispersionWidthMeters: number;
  surfaceWindKts: number;
  windHeadingDeg: number;
}

export interface AirdropState {
  altitudePreset: AirdropAltitudePreset;
  canopyType: AirdropCanopyType;
  cargoWeightLbs: AirdropWeightPreset;
  surfaceWindKts: number;
  windHeadingDeg: number;
  solution: AirdropSolution;
}

const DEFAULT_TARGET_PI: [number, number] = [-122.3321, 47.6062]; // Desired Point of Impact (PI)

const CANOPY_DATA: Record<AirdropCanopyType, CanopySpecs> = {
  ROUND_T11: {
    type: 'ROUND_T11',
    label: 'Round Tactical (T-11)',
    descentRateFps: 19,
    glideRatio: 0.2,
    forwardThrowMeters: 220,
  },
  RAM_AIR_MC5: {
    type: 'RAM_AIR_MC5',
    label: 'Square Ram-Air (MC-5)',
    descentRateFps: 12,
    glideRatio: 3.0,
    forwardThrowMeters: 140,
  },
  GUIDED_HIGH_GLIDE: {
    type: 'GUIDED_HIGH_GLIDE',
    label: 'Guided High-Glide (GPS)',
    descentRateFps: 14,
    glideRatio: 4.5,
    forwardThrowMeters: 90,
  },
};

const ALTITUDE_FEET: Record<AirdropAltitudePreset, number> = {
  '500FT_LAPES': 500,
  '1250FT_STATIC': 1250,
  '5000FT_HALO': 5000,
  '10000FT_HAHO': 10000,
};

class AirdropCarpEngineClass {
  private altitudePreset: AirdropAltitudePreset = '1250FT_STATIC';
  private canopyType: AirdropCanopyType = 'ROUND_T11';
  private cargoWeightLbs: AirdropWeightPreset = 250;
  private surfaceWindKts: number = 12;
  private windHeadingDeg: number = 225; // Blowing from SW towards NE

  public getAltitude(): AirdropAltitudePreset {
    return this.altitudePreset;
  }

  public setAltitude(alt: AirdropAltitudePreset): void {
    this.altitudePreset = alt;
  }

  public getCanopy(): AirdropCanopyType {
    return this.canopyType;
  }

  public setCanopy(c: AirdropCanopyType): void {
    this.canopyType = c;
  }

  public getWeight(): AirdropWeightPreset {
    return this.cargoWeightLbs;
  }

  public setWeight(w: AirdropWeightPreset): void {
    this.cargoWeightLbs = w;
  }

  public adjustWind(deltaKts: number): number {
    this.surfaceWindKts = Math.max(0, Math.min(40, this.surfaceWindKts + deltaKts));
    return this.surfaceWindKts;
  }

  public setWindHeading(deg: number): void {
    this.windHeadingDeg = (deg + 360) % 360;
  }

  public calculateSolution(): AirdropSolution {
    const altFt = ALTITUDE_FEET[this.altitudePreset];
    const canopy = CANOPY_DATA[this.canopyType];

    // Time of flight (seconds) = altitude / descent rate
    const tof = Math.round(altFt / canopy.descentRateFps);

    // Wind speed conversion: 1 knot = 0.514444 m/s
    const windMps = this.surfaceWindKts * 0.514444;

    // Multi-layer wind correction factor (wind is stronger aloft)
    const altitudeFactor = 1 + (altFt / 10000) * 0.4;
    const effectiveWindMps = windMps * altitudeFactor;

    // Drift distance = wind speed * time of flight
    // If guided, autopilot compensates 80% of drift
    const driftCompensation = this.canopyType === 'GUIDED_HIGH_GLIDE' ? 0.2 : 1.0;
    const totalDriftM = Math.round(effectiveWindMps * tof * driftCompensation);

    // To hit target PI, release point CARP must be upstream into the wind
    // Upstream direction = (windHeadingDeg + 180) % 360
    const upstreamBearing = (this.windHeadingDeg + 180) % 360;
    const upstreamRad = (upstreamBearing * Math.PI) / 180;

    // Also account for aircraft forward throw (assume aircraft flying on heading 090 for standard drop)
    const forwardThrowDist = canopy.forwardThrowMeters;
    const runInRad = (90 * Math.PI) / 180;

    const degLat = (totalDriftM / 1000) / 111.32;
    const degLon = (totalDriftM / 1000) / (111.32 * Math.cos((DEFAULT_TARGET_PI[1] * Math.PI) / 180));

    const throwLat = (forwardThrowDist / 1000) / 111.32;
    const throwLon = (forwardThrowDist / 1000) / (111.32 * Math.cos((DEFAULT_TARGET_PI[1] * Math.PI) / 180));

    const carpLon = DEFAULT_TARGET_PI[0] + Math.sin(upstreamRad) * degLon - Math.sin(runInRad) * throwLon;
    const carpLat = DEFAULT_TARGET_PI[1] + Math.cos(upstreamRad) * degLat - Math.cos(runInRad) * throwLat;

    // Dispersion ellipse semi-axes based on altitude and wind gusts
    const dispersionLength = Math.round(80 + (altFt / 1000) * 25 + (this.surfaceWindKts * 3));
    const dispersionWidth = Math.round(40 + (altFt / 1000) * 12 + (this.surfaceWindKts * 1.5));

    return {
      carpCoordinates: [carpLon, carpLat],
      impactCoordinates: DEFAULT_TARGET_PI,
      timeOfFlightSec: tof,
      totalDriftMeters: totalDriftM,
      driftBearingDeg: this.windHeadingDeg,
      dispersionLengthMeters: dispersionLength,
      dispersionWidthMeters: dispersionWidth,
      surfaceWindKts: this.surfaceWindKts,
      windHeadingDeg: this.windHeadingDeg,
    };
  }

  public getState(): AirdropState {
    return {
      altitudePreset: this.altitudePreset,
      canopyType: this.canopyType,
      cargoWeightLbs: this.cargoWeightLbs,
      surfaceWindKts: this.surfaceWindKts,
      windHeadingDeg: this.windHeadingDeg,
      solution: this.calculateSolution(),
    };
  }

  /**
   * Generates polygon coordinates for the dispersion ellipse
   */
  private computeEllipseCoordinates(
    center: [number, number],
    lengthM: number,
    widthM: number,
    bearingDeg: number
  ): number[][] {
    const coords: number[][] = [];
    const steps = 24;
    const radBearing = (bearingDeg * Math.PI) / 180;

    for (let i = 0; i <= steps; i++) {
      const theta = (i / steps) * 2 * Math.PI;
      const x = (widthM / 2) * Math.sin(theta);
      const y = (lengthM / 2) * Math.cos(theta);

      // Rotate by bearing
      const rotX = x * Math.cos(radBearing) + y * Math.sin(radBearing);
      const rotY = -x * Math.sin(radBearing) + y * Math.cos(radBearing);

      const degLat = (rotY / 1000) / 111.32;
      const degLon = (rotX / 1000) / (111.32 * Math.cos((center[1] * Math.PI) / 180));

      coords.push([center[0] + degLon, center[1] + degLat]);
    }
    return coords;
  }

  /**
   * Generates GeoJSON FeatureCollection for MapLibre rendering
   */
  public getAirdropGeoJSON(): GeoJSON.FeatureCollection {
    const sol = this.calculateSolution();
    const features: GeoJSON.Feature[] = [];

    // 1. CARP Release Point Pin (Green Light)
    features.push({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: sol.carpCoordinates,
      },
      properties: {
        type: 'AIRDROP_CARP_PIN',
        label: `CARP: Release @ ${ALTITUDE_FEET[this.altitudePreset]}ft`,
      },
    });

    // 2. Trajectory Descent Vector
    features.push({
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: [sol.carpCoordinates, sol.impactCoordinates],
      },
      properties: {
        type: 'AIRDROP_DESCENT_PATH',
        driftM: sol.totalDriftMeters,
        tof: sol.timeOfFlightSec,
      },
    });

    // 3. Intended Point of Impact (PI)
    features.push({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: sol.impactCoordinates,
      },
      properties: {
        type: 'AIRDROP_TARGET_PI',
        label: 'Desired Point of Impact (PI)',
      },
    });

    // 4. Dispersion Ellipse Polygon
    const ellipseCoords = this.computeEllipseCoordinates(
      sol.impactCoordinates,
      sol.dispersionLengthMeters,
      sol.dispersionWidthMeters,
      sol.driftBearingDeg
    );

    features.push({
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [ellipseCoords],
      },
      properties: {
        type: 'AIRDROP_DISPERSION_ELLIPSE',
        lengthM: sol.dispersionLengthMeters,
        widthM: sol.dispersionWidthMeters,
      },
    });

    return {
      type: 'FeatureCollection',
      features,
    };
  }
}

export const AirdropCarpEngine = new AirdropCarpEngineClass();
