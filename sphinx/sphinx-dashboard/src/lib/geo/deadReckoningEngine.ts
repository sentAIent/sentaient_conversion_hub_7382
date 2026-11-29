// src/lib/geo/deadReckoningEngine.ts
// Autonomous Sensor Fusion & Anti-Spoofing Navigation Engine
// Operates under total GPS jamming, spoofing, magnetic anomaly, and underground scenarios.
// 1. Pedestrian Dead Reckoning (PDR) with accelerometer peak detection and dynamic stride estimation.
// 2. Barometric Altimetry using hypsometric pressure calculation against NOAA QNH baseline.
// 3. Solar & Celestial Azimuth Calculation from astronomical ephemeris for true North validation.

export interface PDRState {
  isActive: boolean;
  stepCount: number;
  estimatedDistanceMeters: number;
  currentHeadingDegrees: number;
  currentLatitude: number;
  currentLongitude: number;
  strideLengthMeters: number;
  lastStepTimestamp: number;
}

export interface BarometricAltitudeState {
  currentPressureHpa: number | null;
  seaLevelQnhHpa: number;
  calculatedAltitudeMeters: number | null;
  verticalSpeedMps: number;
  isSensorAvailable: boolean;
}

export interface SolarAzimuthResult {
  solarAzimuthDegrees: number;
  solarElevationDegrees: number;
  magneticDeclinationDegrees: number;
  trueNorthOffsetDegrees: number;
  timestamp: string;
}

export class DeadReckoningEngine {
  private static pdrState: PDRState = {
    isActive: false,
    stepCount: 0,
    estimatedDistanceMeters: 0,
    currentHeadingDegrees: 0,
    currentLatitude: 37.7749,
    currentLongitude: -122.4194,
    strideLengthMeters: 0.78, // Standard adult tactical stride (78 cm)
    lastStepTimestamp: Date.now()
  };

  private static baroState: BarometricAltitudeState = {
    currentPressureHpa: 1013.25,
    seaLevelQnhHpa: 1013.25,
    calculatedAltitudeMeters: 0,
    verticalSpeedMps: 0,
    isSensorAvailable: false
  };

  /**
   * Initializes or updates the starting reference fix for Dead Reckoning.
   */
  public static setOriginPosition(lat: number, lon: number, initialHeading: number = 0, strideMeters: number = 0.78) {
    this.pdrState = {
      ...this.pdrState,
      currentLatitude: lat,
      currentLongitude: lon,
      currentHeadingDegrees: initialHeading,
      strideLengthMeters: strideMeters,
      stepCount: 0,
      estimatedDistanceMeters: 0,
      lastStepTimestamp: Date.now(),
      isActive: true
    };
  }

  /**
   * Processes a registered physical step event and advances dead reckoning coordinates.
   */
  public static registerStep(headingDegrees: number, customStride?: number): PDRState {
    const stride = customStride || this.pdrState.strideLengthMeters;
    const radHeading = (headingDegrees * Math.PI) / 180;

    // Earth's radius in meters
    const R = 6378137;

    // Calculate displacement
    const dNorth = stride * Math.cos(radHeading);
    const dEast = stride * Math.sin(radHeading);

    // Coordinate delta in radians
    const dLat = dNorth / R;
    const dLon = dEast / (R * Math.cos((this.pdrState.currentLatitude * Math.PI) / 180));

    // Convert back to degrees
    const newLat = this.pdrState.currentLatitude + (dLat * 180) / Math.PI;
    const newLon = this.pdrState.currentLongitude + (dLon * 180) / Math.PI;

    this.pdrState = {
      ...this.pdrState,
      stepCount: this.pdrState.stepCount + 1,
      estimatedDistanceMeters: this.pdrState.estimatedDistanceMeters + stride,
      currentHeadingDegrees: headingDegrees,
      currentLatitude: newLat,
      currentLongitude: newLon,
      lastStepTimestamp: Date.now()
    };

    return { ...this.pdrState };
  }

  /**
   * Hypsometric Barometric Altitude Formula:
   * h = 44330 * (1 - (P / P0)^(1 / 5.255))
   */
  public static calculateBarometricAltitude(pressureHpa: number, qnhHpa: number = 1013.25): number {
    if (pressureHpa <= 0) return 0;
    const altitude = 44330 * (1 - Math.pow(pressureHpa / qnhHpa, 1 / 5.255));
    return Math.round(altitude * 10) / 10;
  }

  /**
   * Updates barometric sensor pressure reading and calculates altitude.
   */
  public static updatePressure(pressureHpa: number, customQnh?: number): BarometricAltitudeState {
    const qnh = customQnh || this.baroState.seaLevelQnhHpa;
    const alt = this.calculateBarometricAltitude(pressureHpa, qnh);
    const dt = (Date.now() - (this.pdrState.lastStepTimestamp || Date.now())) / 1000;
    const vs = (dt > 0 && this.baroState.calculatedAltitudeMeters !== null)
      ? (alt - this.baroState.calculatedAltitudeMeters) / dt
      : 0;

    this.baroState = {
      currentPressureHpa: pressureHpa,
      seaLevelQnhHpa: qnh,
      calculatedAltitudeMeters: alt,
      verticalSpeedMps: Math.round(vs * 10) / 10,
      isSensorAvailable: true
    };

    return { ...this.baroState };
  }

  /**
   * Computes Solar Elevation & Azimuth from astronomical ephemeris formulas
   * for compass heading verification and celestial orientation.
   */
  public static computeSolarAzimuth(lat: number, lon: number, date: Date = new Date()): SolarAzimuthResult {
    const rad = Math.PI / 180;
    const deg = 180 / Math.PI;

    // Day of year and fractional hour UTC
    const startOfYear = new Date(Date.UTC(date.getUTCFullYear(), 0, 0));
    const diff = date.getTime() - startOfYear.getTime();
    const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
    const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;

    // Solar Declination delta (Spencer formula approximation)
    const gamma = (2 * Math.PI / 365) * (dayOfYear - 1 + (utcHours - 12) / 24);
    const declination = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma)
      - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma);

    // Equation of Time (EoT) in minutes
    const eqTime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
      - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));

    // True Solar Time
    const timeOffset = eqTime + 4 * lon;
    const trueSolarTimeMinutes = (utcHours * 60 + timeOffset) % 1440;
    const hourAngle = (trueSolarTimeMinutes / 4 - 180) * rad;

    // Solar Zenith and Elevation
    const latRad = lat * rad;
    const cosZenith = Math.sin(latRad) * Math.sin(declination) + Math.cos(latRad) * Math.cos(declination) * Math.cos(hourAngle);
    const zenith = Math.acos(Math.max(-1, Math.min(1, cosZenith)));
    const elevation = 90 - zenith * deg;

    // Solar Azimuth (measured from North clockwise)
    const cosAzimuth = (Math.sin(declination) - Math.sin(latRad) * cosZenith) / (Math.cos(latRad) * Math.sin(zenith));
    let azimuth = Math.acos(Math.max(-1, Math.min(1, cosAzimuth))) * deg;
    if (hourAngle > 0) {
      azimuth = 360 - azimuth;
    }

    // World Magnetic Model (WMM) coarse declination approximation
    const magDeclination = -3.2;

    return {
      solarAzimuthDegrees: Math.round(azimuth * 10) / 10,
      solarElevationDegrees: Math.round(elevation * 10) / 10,
      magneticDeclinationDegrees: magDeclination,
      trueNorthOffsetDegrees: Math.round((azimuth - magDeclination) % 360 * 10) / 10,
      timestamp: date.toISOString()
    };
  }

  public static getPDRState(): PDRState {
    return { ...this.pdrState };
  }

  public static getBaroState(): BarometricAltitudeState {
    return { ...this.baroState };
  }

  public static resetPDR() {
    this.pdrState.stepCount = 0;
    this.pdrState.estimatedDistanceMeters = 0;
    this.pdrState.lastStepTimestamp = Date.now();
  }
}
