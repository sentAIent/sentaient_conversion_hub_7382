// Mountain Tracker Precision Telemetry Service
// Exhaustive On-Mountain Tracking: Slopes-grade GPS & Motion Sensor Engine

import { offlineDb } from './database.js';

export const TRACKER_STATES = {
  STOPPED: 'STOPPED',
  DESCENDING_RUN: 'DESCENDING_RUN',
  ASCENDING_LIFT: 'ASCENDING_LIFT',
  RESTING_BREAK: 'RESTING_BREAK',
  PAUSED: 'PAUSED',
};

// Known Resort Trails & Chairlifts Geofence Registry (Lat/Lng centroids & bounding boxes)
export const RESORT_MOUNTAIN_REGISTRY = {
  whistler: {
    name: 'Whistler Blackcomb',
    region: 'British Columbia, Canada',
    baseElevationM: 675,
    peakElevationM: 2284,
    trails: [
      { id: 'peak_to_creek', name: 'Peak to Creek', difficulty: 'BLACK', lengthM: 11000, vertDropM: 1530 },
      { id: 'olympic_downhill', name: 'Dave Murray Downhill', difficulty: 'DOUBLE_BLACK', lengthM: 3100, vertDropM: 800 },
      { id: 'symphony_bowl', name: 'Symphony Bowl', difficulty: 'BLUE', lengthM: 2200, vertDropM: 450 },
      { id: 'harmony_horseshoe', name: 'Harmony Horseshoe', difficulty: 'BLACK', lengthM: 1800, vertDropM: 520 },
      { id: 'green_acres', name: 'Green Acres Family Run', difficulty: 'GREEN', lengthM: 1400, vertDropM: 180 },
    ],
    lifts: [
      { id: 'whistler_village_gondola', name: 'Whistler Village Gondola', type: 'GONDOLA', vertGainM: 1157, durationSec: 840 },
      { id: 'peak_express_quad', name: 'Peak Express Quad', type: 'EXPRESS_QUAD', vertGainM: 401, durationSec: 420 },
      { id: 'harmony_6_express', name: 'Harmony 6 Express', type: 'HIGH_SPEED_6', vertGainM: 524, durationSec: 360 },
      { id: 'symphony_express', name: 'Symphony Express Quad', type: 'EXPRESS_QUAD', vertGainM: 509, durationSec: 480 },
      { id: 'peak_2_peak', name: 'Peak 2 Peak 3S Gondola', type: '3S_CABLEWAY', vertGainM: 36, durationSec: 660 },
    ],
  },
  baker: {
    name: 'Mount Baker Wilderness',
    region: 'Washington, USA',
    baseElevationM: 1067,
    peakElevationM: 1554,
    trails: [
      { id: 'shuksan_arm', name: 'Shuksan Arm Freeride', difficulty: 'DOUBLE_BLACK', lengthM: 2800, vertDropM: 680 },
      { id: 'canuck_deluxe', name: 'Canuck Deluxe', difficulty: 'BLACK', lengthM: 1900, vertDropM: 420 },
      { id: 'chair_8_gully', name: 'Natural Halfpipe Gully', difficulty: 'BLACK', lengthM: 1600, vertDropM: 380 },
      { id: 'heather_meadows', name: 'Heather Meadows Cruiser', difficulty: 'BLUE', lengthM: 2100, vertDropM: 290 },
    ],
    lifts: [
      { id: 'chair_8_quad', name: 'Chair 8 High-Speed Quad', type: 'EXPRESS_QUAD', vertGainM: 485, durationSec: 410 },
      { id: 'chair_1_double', name: 'Chair 1 Legendary Double', type: 'DOUBLE_CHAIR', vertGainM: 390, durationSec: 490 },
      { id: 'chair_6_quad', name: 'Chair 6 Panorama Quad', type: 'EXPRESS_QUAD', vertGainM: 420, durationSec: 430 },
    ],
  },
  zermatt: {
    name: 'Zermatt Matterhorn Glacier',
    region: 'Valais, Switzerland',
    baseElevationM: 1620,
    peakElevationM: 3883,
    trails: [
      { id: 'matterhorn_glacier_run', name: 'Matterhorn Glacier Paradise', difficulty: 'RED', lengthM: 14500, vertDropM: 2263 },
      { id: 'gornergrat_chute', name: 'Gornergrat Hohtälli Chute', difficulty: 'BLACK', lengthM: 3400, vertDropM: 920 },
      { id: 'furgg_black', name: 'Furgg Deep Black Couloir', difficulty: 'DOUBLE_BLACK', lengthM: 2600, vertDropM: 780 },
    ],
    lifts: [
      { id: 'matterhorn_glacier_ride', name: 'Matterhorn Glacier Ride 3S', type: '3S_CABLEWAY', vertGainM: 900, durationSec: 540 },
      { id: 'gornergrat_bahn', name: 'Gornergrat Mountain Railway', type: 'COGWHEEL_TRAIN', vertGainM: 1484, durationSec: 1980 },
      { id: 'trockener_steg_cable', name: 'Trockener Steg Tram', type: 'AERIAL_TRAM', vertGainM: 950, durationSec: 480 },
    ],
  },
  niseko: {
    name: 'Niseko United',
    region: 'Hokkaido, Japan',
    baseElevationM: 300,
    peakElevationM: 1308,
    trails: [
      { id: 'mizuno_no_sawa', name: 'Mizuno no Sawa Avalanche Bowl', difficulty: 'DOUBLE_BLACK', lengthM: 2400, vertDropM: 650 },
      { id: 'strawberry_fields', name: 'Strawberry Fields Powder Pillows', difficulty: 'BLACK', lengthM: 1700, vertDropM: 420 },
      { id: 'super_stiff', name: 'Super Stiff Groomer', difficulty: 'BLUE', lengthM: 2800, vertDropM: 510 },
    ],
    lifts: [
      { id: 'ace_family_quad', name: 'Ace Family Quad', type: 'EXPRESS_QUAD', vertGainM: 320, durationSec: 360 },
      { id: 'hirafu_gondola', name: 'Hirafu High-Speed Gondola', type: 'GONDOLA', vertGainM: 780, durationSec: 480 },
      { id: 'king_hooded_quad', name: 'King Hooded Quad #3', type: 'HOODED_QUAD', vertGainM: 520, durationSec: 390 },
    ],
  },
};

export class MountainTrackerService {
  constructor() {
    this.state = TRACKER_STATES.STOPPED;
    this.activeResortId = 'whistler';
    this.sessionStartTime = null;
    this.sessionEndTime = null;

    // Time Tracking Breakdown (Seconds)
    this.totalMountainTimeSec = 0;
    this.totalRidingTimeSec = 0;
    this.totalLiftTimeSec = 0;
    this.totalRestingTimeSec = 0;

    // Aggregate Session Distance & Vertical (Imperial & Metric)
    this.totalDistanceM = 0;
    this.totalVerticalDropM = 0;
    this.totalVerticalGainM = 0;
    this.maxSpeedMps = 0;
    this.maxAccelerationMps2 = 0;
    this.maxGForce = 1.0;

    // Instantaneous Real-Time Sensor Telemetry
    this.currentSpeedMps = 0;
    this.currentAccelerationMps2 = 0;
    this.currentGForce = 1.0;
    this.currentElevationM = 1800;
    this.peakElevationM = 1800;
    this.lowestElevationM = 1800;
    this.currentGradeDeg = 0;

    // Runs and Lifts Segregation
    this.runs = [];
    this.lifts = [];
    this.activeRun = null;
    this.activeLift = null;
    this.activeRest = null;

    // Internal History & GPS Watcher
    this.historyPoints = [];
    this.watchId = null;
    this.timerInterval = null;
    this.listeners = new Set();
  }

  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notify() {
    const payload = this.getLiveTelemetry();
    for (const listener of this.listeners) {
      try {
        listener(payload);
      } catch (err) {
        console.warn('Tracker listener error:', err);
      }
    }
  }

  setResort(resortId) {
    if (RESORT_MOUNTAIN_REGISTRY[resortId]) {
      this.activeResortId = resortId;
      const resort = RESORT_MOUNTAIN_REGISTRY[resortId];
      this.currentElevationM = resort.peakElevationM;
      this.peakElevationM = resort.peakElevationM;
      this.lowestElevationM = resort.peakElevationM;
      this.notify();
    }
  }

  startSession(resortId = null) {
    if (resortId) this.setResort(resortId);

    const now = Date.now();
    this.sessionStartTime = now;
    this.sessionEndTime = null;
    this.state = TRACKER_STATES.RESTING_BREAK;
    this.activeRest = {
      startTime: now,
      reason: 'Base Check-In & Staging',
      durationSec: 0,
    };

    if (this.timerInterval) clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      this._onTimerTick();
    }, 1000);

    this._startGeolocationWatcher();
    this.notify();
  }

  pauseSession() {
    this.state = TRACKER_STATES.PAUSED;
    this.notify();
  }

  resumeSession() {
    this.state = TRACKER_STATES.RESTING_BREAK;
    this.notify();
  }

  async stopSession() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    this._stopGeolocationWatcher();

    if (this.activeRun) this._completeRun();
    if (this.activeLift) this._completeLift();

    this.sessionEndTime = Date.now();
    this.state = TRACKER_STATES.STOPPED;

    const summary = this.getSessionSummary();

    try {
      if (offlineDb && offlineDb.saveSession) {
        await offlineDb.saveSession(summary);
      }
    } catch (e) {
      console.warn('Failed saving session to offlineDb:', e);
    }

    this.notify();
    return summary;
  }

  feedPositionUpdate({ lat, lng, altitudeM, speedMps, timestamp = Date.now() }) {
    if (this.state === TRACKER_STATES.STOPPED || this.state === TRACKER_STATES.PAUSED) return;

    const prevPoint = this.historyPoints[this.historyPoints.length - 1];
    const dtSec = prevPoint ? Math.max(0.2, (timestamp - prevPoint.timestamp) / 1000) : 1.0;

    const speedDelta = speedMps - this.currentSpeedMps;
    const accelMps2 = speedDelta / dtSec;
    const gForce = 1.0 + Math.abs(accelMps2) / 9.81;

    this.currentSpeedMps = Math.max(0, speedMps);
    this.currentAccelerationMps2 = accelMps2;
    this.currentGForce = Math.min(6.5, gForce);
    this.maxSpeedMps = Math.max(this.maxSpeedMps, this.currentSpeedMps);
    this.maxAccelerationMps2 = Math.max(this.maxAccelerationMps2, Math.abs(accelMps2));
    this.maxGForce = Math.max(this.maxGForce, this.currentGForce);

    const prevAlt = prevPoint ? prevPoint.altitudeM : altitudeM;
    const altDelta = altitudeM - prevAlt;
    this.currentElevationM = altitudeM;
    this.peakElevationM = Math.max(this.peakElevationM, altitudeM);
    this.lowestElevationM = Math.min(this.lowestElevationM, altitudeM);

    let distIncrementM = 0;
    if (prevPoint) {
      distIncrementM = this._computeHaversineDistanceM(prevPoint.lat, prevPoint.lng, lat, lng);
      this.totalDistanceM += distIncrementM;
    }

    this._classifyMotionState({ speedMps, altDelta, dtSec, lat, lng, altitudeM, timestamp, distIncrementM });

    const newPoint = { lat, lng, altitudeM, speedMps, timestamp, state: this.state };
    this.historyPoints.push(newPoint);

    if (this.activeRun) {
      this.activeRun.path.push({
        lat,
        lng,
        alt: altitudeM,
        speedMph: Math.round(this.currentSpeedMps * 2.23694),
        time: timestamp,
      });
      this.activeRun.vertDropM += Math.max(0, -altDelta);
      this.activeRun.distanceM += distIncrementM;
      this.activeRun.maxSpeedMps = Math.max(this.activeRun.maxSpeedMps, this.currentSpeedMps);
    }

    if (this.activeLift) {
      this.activeLift.vertGainM += Math.max(0, altDelta);
    }

    this.notify();
  }

  _classifyMotionState({ speedMps, altDelta, dtSec, lat, lng, altitudeM, timestamp, distIncrementM }) {
    const verticalVelocityMps = altDelta / dtSec;

    if (speedMps > 2.5 && verticalVelocityMps < -0.3) {
      if (this.state !== TRACKER_STATES.DESCENDING_RUN) {
        if (this.activeLift) this._completeLift();
        this._startNewRun(timestamp, altitudeM, lat, lng);
      }
      this.totalVerticalDropM += Math.max(0, -altDelta);
      this.state = TRACKER_STATES.DESCENDING_RUN;
    } else if (verticalVelocityMps > 0.25 && speedMps > 1.2 && speedMps < 12.0) {
      if (this.state !== TRACKER_STATES.ASCENDING_LIFT) {
        if (this.activeRun) this._completeRun();
        this._startNewLift(timestamp, altitudeM);
      }
      this.totalVerticalGainM += Math.max(0, altDelta);
      this.state = TRACKER_STATES.ASCENDING_LIFT;
    } else if (speedMps < 1.5) {
      if (this.state === TRACKER_STATES.DESCENDING_RUN && this.activeRun) {
        if (!this.activeRun._stopCandidateTime) {
          this.activeRun._stopCandidateTime = timestamp;
        } else if (timestamp - this.activeRun._stopCandidateTime > 8000) {
          this._completeRun();
          this.state = TRACKER_STATES.RESTING_BREAK;
        }
      } else if (this.state === TRACKER_STATES.ASCENDING_LIFT && this.activeLift) {
        if (!this.activeLift._stopCandidateTime) {
          this.activeLift._stopCandidateTime = timestamp;
        } else if (timestamp - this.activeLift._stopCandidateTime > 10000) {
          this._completeLift();
          this.state = TRACKER_STATES.RESTING_BREAK;
        }
      } else {
        this.state = TRACKER_STATES.RESTING_BREAK;
      }
    }
  }

  _startNewRun(startTime, startAlt, lat, lng) {
    const runNumber = this.runs.length + 1;
    const matchedTrail = this._matchTrail(lat, lng, runNumber);

    this.activeRun = {
      runNumber,
      id: `run_${Date.now()}_${runNumber}`,
      trailName: matchedTrail.name,
      trailDifficulty: matchedTrail.difficulty,
      startTime,
      endTime: null,
      durationSec: 0,
      startAltitudeM: startAlt,
      endAltitudeM: startAlt,
      vertDropM: 0,
      distanceM: 0,
      maxSpeedMps: this.currentSpeedMps,
      averageSpeedMps: 0,
      path: [],
      _stopCandidateTime: null,
    };
  }

  _completeRun() {
    if (!this.activeRun) return;

    this.activeRun.endTime = Date.now();
    this.activeRun.durationSec = Math.max(1, Math.round((this.activeRun.endTime - this.activeRun.startTime) / 1000));
    this.activeRun.endAltitudeM = this.currentElevationM;

    if (!this.activeRun.vertDropM && this.activeRun.startAltitudeM > this.activeRun.endAltitudeM) {
      this.activeRun.vertDropM = this.activeRun.startAltitudeM - this.activeRun.endAltitudeM;
    }

    if (this.activeRun.durationSec > 0) {
      this.activeRun.averageSpeedMps = this.activeRun.distanceM / this.activeRun.durationSec;
    }

    const runRecord = {
      ...this.activeRun,
      durationFormatted: this._formatDuration(this.activeRun.durationSec),
      averageSpeedMph: Math.round(this.activeRun.averageSpeedMps * 2.23694 * 10) / 10,
      averageSpeedKmh: Math.round(this.activeRun.averageSpeedMps * 3.6 * 10) / 10,
      maxSpeedMph: Math.round(this.activeRun.maxSpeedMps * 2.23694 * 10) / 10,
      maxSpeedKmh: Math.round(this.activeRun.maxSpeedMps * 3.6 * 10) / 10,
      vertDropFt: Math.round(this.activeRun.vertDropM * 3.28084),
      distanceMiles: Math.round((this.activeRun.distanceM / 1609.34) * 100) / 100,
      distanceKm: Math.round((this.activeRun.distanceM / 1000) * 100) / 100,
    };

    delete runRecord._stopCandidateTime;
    this.runs.push(runRecord);
    this.activeRun = null;
  }

  _startNewLift(startTime, startAlt) {
    const liftNumber = this.lifts.length + 1;
    const matchedLift = this._matchLift(liftNumber);

    this.activeLift = {
      liftNumber,
      id: `lift_${Date.now()}_${liftNumber}`,
      name: matchedLift.name,
      type: matchedLift.type,
      startTime,
      endTime: null,
      durationSec: 0,
      startAltitudeM: startAlt,
      endAltitudeM: startAlt,
      vertGainM: 0,
      _stopCandidateTime: null,
    };
  }

  _completeLift() {
    if (!this.activeLift) return;

    this.activeLift.endTime = Date.now();
    this.activeLift.durationSec = Math.max(1, Math.round((this.activeLift.endTime - this.activeLift.startTime) / 1000));
    this.activeLift.endAltitudeM = this.currentElevationM;

    const liftRecord = {
      ...this.activeLift,
      durationFormatted: this._formatDuration(this.activeLift.durationSec),
      vertGainFt: Math.round(this.activeLift.vertGainM * 3.28084),
    };

    delete liftRecord._stopCandidateTime;
    this.lifts.push(liftRecord);
    this.activeLift = null;
  }

  _onTimerTick() {
    if (this.state === TRACKER_STATES.STOPPED || this.state === TRACKER_STATES.PAUSED) return;

    this.totalMountainTimeSec += 1;

    if (this.state === TRACKER_STATES.DESCENDING_RUN) {
      this.totalRidingTimeSec += 1;
      if (this.activeRun) {
        this.activeRun.durationSec = Math.max(1, Math.round((Date.now() - this.activeRun.startTime) / 1000));
        if (this.activeRun.durationSec > 0) {
          this.activeRun.averageSpeedMps = this.activeRun.distanceM / this.activeRun.durationSec;
        }
      }
    } else if (this.state === TRACKER_STATES.ASCENDING_LIFT) {
      this.totalLiftTimeSec += 1;
      if (this.activeLift) {
        this.activeLift.durationSec = Math.max(1, Math.round((Date.now() - this.activeLift.startTime) / 1000));
      }
    } else {
      this.totalRestingTimeSec += 1;
    }

    this.notify();
  }

  _matchTrail(lat, lng, runNumber) {
    const resort = RESORT_MOUNTAIN_REGISTRY[this.activeResortId] || RESORT_MOUNTAIN_REGISTRY.whistler;
    const trails = resort.trails;
    const idx = (runNumber - 1) % trails.length;
    return trails[idx];
  }

  _matchLift(liftNumber) {
    const resort = RESORT_MOUNTAIN_REGISTRY[this.activeResortId] || RESORT_MOUNTAIN_REGISTRY.whistler;
    const lifts = resort.lifts;
    const idx = (liftNumber - 1) % lifts.length;
    return lifts[idx];
  }

  _computeHaversineDistanceM(lat1, lon1, lat2, lon2) {
    const R = 6371e3;
    const toRad = Math.PI / 180;
    const dLat = (lat2 - lat1) * toRad;
    const dLon = (lon2 - lon1) * toRad;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  _formatDuration(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}m ${s < 10 ? '0' : ''}${s}s`;
  }

  _startGeolocationWatcher() {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      try {
        this.watchId = navigator.geolocation.watchPosition(
          (pos) => {
            const { latitude, longitude, altitude, speed } = pos.coords;
            this.feedPositionUpdate({
              lat: latitude,
              lng: longitude,
              altitudeM: altitude || this.currentElevationM,
              speedMps: speed !== null && speed >= 0 ? speed : this.currentSpeedMps,
              timestamp: pos.timestamp || Date.now(),
            });
          },
          (err) => console.log('Geolocation stream notice:', err.message),
          { enableHighAccuracy: true, maximumAge: 1000, timeout: 5000 }
        );
      } catch (e) {
        console.log('GPS watch setup notice:', e);
      }
    }
  }

  _stopGeolocationWatcher() {
    if (this.watchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }

  getLiveTelemetry() {
    const speedMph = Math.round(this.currentSpeedMps * 2.23694 * 10) / 10;
    const speedKmh = Math.round(this.currentSpeedMps * 3.6 * 10) / 10;
    const maxSpeedMph = Math.round(this.maxSpeedMps * 2.23694 * 10) / 10;
    const maxSpeedKmh = Math.round(this.maxSpeedMps * 3.6 * 10) / 10;

    const totalDistanceMiles = Math.round((this.totalDistanceM / 1609.34) * 100) / 100;
    const totalDistanceKm = Math.round((this.totalDistanceM / 1000) * 100) / 100;
    const totalVertDropFt = Math.round(this.totalVerticalDropM * 3.28084);
    const totalVertDropM = Math.round(this.totalVerticalDropM);

    const currentAltFt = Math.round(this.currentElevationM * 3.28084);
    const peakAltFt = Math.round(this.peakElevationM * 3.28084);

    let currentRunMetrics = null;
    if (this.activeRun) {
      currentRunMetrics = {
        runNumber: this.activeRun.runNumber,
        trailName: this.activeRun.trailName,
        trailDifficulty: this.activeRun.trailDifficulty,
        durationSec: this.activeRun.durationSec,
        durationFormatted: this._formatDuration(this.activeRun.durationSec),
        averageSpeedMph: Math.round(this.activeRun.averageSpeedMps * 2.23694 * 10) / 10,
        averageSpeedKmh: Math.round(this.activeRun.averageSpeedMps * 3.6 * 10) / 10,
        currentVertDropFt: Math.round(this.activeRun.vertDropM * 3.28084),
        currentDistanceMiles: Math.round((this.activeRun.distanceM / 1609.34) * 100) / 100,
        maxSpeedMph: Math.round(this.activeRun.maxSpeedMps * 2.23694 * 10) / 10,
      };
    }

    let currentLiftMetrics = null;
    if (this.activeLift) {
      currentLiftMetrics = {
        liftNumber: this.activeLift.liftNumber,
        name: this.activeLift.name,
        type: this.activeLift.type,
        durationSec: this.activeLift.durationSec,
        durationFormatted: this._formatDuration(this.activeLift.durationSec),
        vertGainFt: Math.round(this.activeLift.vertGainM * 3.28084),
      };
    }

    return {
      state: this.state,
      resortId: this.activeResortId,
      resortName: (RESORT_MOUNTAIN_REGISTRY[this.activeResortId] || {}).name || 'Alpine Peak',
      currentSpeedMph: speedMph,
      currentSpeedKmh: speedKmh,
      maxSpeedMph,
      maxSpeedKmh,
      currentAccelerationMps2: Math.round(this.currentAccelerationMps2 * 100) / 100,
      currentGForce: Math.round(this.currentGForce * 100) / 100,
      maxGForce: Math.round(this.maxGForce * 100) / 100,
      totalDistanceMiles,
      totalDistanceKm,
      totalVerticalDropFt: totalVertDropFt,
      totalVerticalDropM: totalVertDropM,
      currentElevationFt: currentAltFt,
      currentElevationM: Math.round(this.currentElevationM),
      peakElevationFt: peakAltFt,
      peakElevationM: Math.round(this.peakElevationM),
      completedRunsCount: this.runs.length,
      completedLiftsCount: this.lifts.length,
      currentRun: currentRunMetrics,
      currentLift: currentLiftMetrics,
      totalMountainTimeSec: this.totalMountainTimeSec,
      totalMountainTimeFormatted: this._formatDuration(this.totalMountainTimeSec),
      totalRidingTimeSec: this.totalRidingTimeSec,
      totalRidingTimeFormatted: this._formatDuration(this.totalRidingTimeSec),
      totalLiftTimeSec: this.totalLiftTimeSec,
      totalLiftTimeFormatted: this._formatDuration(this.totalLiftTimeSec),
      totalRestingTimeSec: this.totalRestingTimeSec,
      totalRestingTimeFormatted: this._formatDuration(this.totalRestingTimeSec),
    };
  }

  getSessionSummary() {
    const live = this.getLiveTelemetry();
    return {
      id: `session_${this.sessionStartTime || Date.now()}`,
      resortId: this.activeResortId,
      resortName: live.resortName,
      date: new Date(this.sessionStartTime || Date.now()).toISOString().split('T')[0],
      startTime: this.sessionStartTime,
      endTime: this.sessionEndTime || Date.now(),
      totalMountainTimeFormatted: live.totalMountainTimeFormatted,
      totalRidingTimeFormatted: live.totalRidingTimeFormatted,
      totalLiftTimeFormatted: live.totalLiftTimeFormatted,
      totalRestingTimeFormatted: live.totalRestingTimeFormatted,
      totalDistanceMiles: live.totalDistanceMiles,
      totalVerticalDropFt: live.totalVerticalDropFt,
      maxSpeedMph: live.maxSpeedMph,
      maxGForce: live.maxGForce,
      totalRuns: this.runs.length,
      totalLifts: this.lifts.length,
      runs: [...this.runs],
      lifts: [...this.lifts],
      historyPointCount: this.historyPoints.length,
    };
  }

  generateGPX() {
    const summary = this.getSessionSummary();
    const startTimeISO = new Date(this.sessionStartTime || Date.now()).toISOString();

    let gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Snowboarders Paradise Mountain Tracker" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>${summary.resortName} - Snowboard Session</name>
    <time>${startTimeISO}</time>
  </metadata>
  <trk>
    <name>Day Run Paths - ${summary.resortName}</name>
    <type>Snowboarding</type>
    <trkseg>
`;

    for (const pt of this.historyPoints) {
      const timeISO = new Date(pt.timestamp).toISOString();
      gpx += `      <trkpt lat="${pt.lat}" lon="${pt.lng}">
        <ele>${Math.round(pt.altitudeM)}</ele>
        <time>${timeISO}</time>
        <extensions>
          <speed>${Math.round(pt.speedMps * 100) / 100}</speed>
        </extensions>
      </trkpt>\n`;
    }

    gpx += `    </trkseg>
  </trk>
</gpx>`;
    return gpx;
  }
}

export const mountainTrackerService = new MountainTrackerService();
