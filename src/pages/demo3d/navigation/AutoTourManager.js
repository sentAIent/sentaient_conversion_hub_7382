// AutoTourManager.js
// Autonomous Tour Engine for SentAIent Quantum Wormhole 3D Experience
// Guides users sequentially through all 16 worlds and their connecting wormholes
// with configurable pause durations, live countdowns, and instant manual forward progression.

import {
  STATIONS,
  TOROIDAL_SHOWCASE_P,
  flyToToroidalShowcase,
  flyFromToroidalToMindWave,
  flyToSentaientToroidal,
  flyBackToSentaientWide,
  goToStation,
} from './WaypointNavigator';
import { clearActiveWorldPause } from './WorldPauseManager';
import { getOrCreateAbAssignment } from '../../../services/abExperiments';
import analytics from '../../../services/ComprehensiveAnalytics';

const STORAGE_KEY = 'sentient_tour_seconds';
const DEFAULT_SECONDS = 8;
const MIN_SECONDS = 3;
const MAX_SECONDS = 60;

class AutoTourEngine {
  constructor() {
    this.isActive = false;
    this.isPaused = false;
    this.isTransit = false;
    this.isToroidalShowcase = false;
    this.isSentaientToroidalShowcase = false;
    this.assignedPauseSeconds = getOrCreateAbAssignment().autoTourPauseSeconds || DEFAULT_SECONDS;
    this.seconds = this.loadSavedSeconds();
    this.remainingSeconds = this.seconds;
    this.currentStationIndex = 0;
    this.timerId = null;
    this.subscribers = new Set();
    this._tourRunStartTs = null;
    this._tourWorldsVisited = new Set();
    this._tourManualSkips = 0;
    this._tourManualPrevs = 0;
    this._tourPauseCount = 0;
  }

  loadSavedSeconds() {
    const abPause = this.assignedPauseSeconds || getOrCreateAbAssignment().autoTourPauseSeconds || DEFAULT_SECONDS;
    if (typeof window === 'undefined') return abPause;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed >= MIN_SECONDS && parsed <= MAX_SECONDS) {
          return parsed;
        }
      }
    } catch (e) {
      // Fallback
    }
    return abPause;
  }

  saveSeconds(val) {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, String(val));
    } catch (e) {
      // Fallback
    }
  }

  getState() {
    return {
      isActive: this.isActive,
      isPaused: this.isPaused,
      isTransit: this.isTransit,
      isToroidalShowcase: this.isToroidalShowcase,
      isSentaientToroidalShowcase: this.isSentaientToroidalShowcase,
      seconds: this.seconds,
      remainingSeconds: this.remainingSeconds,
      currentStationIndex: this.currentStationIndex,
      totalStations: STATIONS.length - 1, // 16 worlds (excluding Hub at 0)
      station: STATIONS[this.currentStationIndex] || null
    };
  }

  notify() {
    const state = this.getState();
    this.subscribers.forEach(cb => {
      try { cb(state); } catch (e) { console.error(e); }
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('autotour:update', { detail: state }));
      window._isAutoTourActive = this.isActive;
      window._autoTourSeconds = this.seconds;
      window._autoTourRemaining = this.remainingSeconds;
    }
  }

  subscribe(callback) {
    this.subscribers.add(callback);
    callback(this.getState());
    return () => this.subscribers.delete(callback);
  }

  setSeconds(sec) {
    const prevSec = this.seconds;
    const clamped = Math.max(MIN_SECONDS, Math.min(MAX_SECONDS, Math.round(sec)));
    const diff = clamped - this.seconds;
    this.seconds = clamped;
    this.saveSeconds(clamped);
    if (clamped !== prevSec) {
      analytics.trackExperimentOverride('autoTourPauseSeconds', prevSec, clamped);
      analytics.trackAutoTourEvent('auto_tour_seconds_changed', {
        fromSeconds: prevSec,
        toSeconds: clamped,
        assignedPauseSeconds: this.assignedPauseSeconds,
      });
    }
    if (this.isActive && !this.isTransit) {
      this.remainingSeconds = Math.max(1, Math.min(clamped, this.remainingSeconds + diff));
      if (typeof this.remainingMs === 'number') {
        this.remainingMs = Math.max(1000, Math.min(clamped * 1000, this.remainingMs + diff * 1000));
      }
    } else {
      this.remainingSeconds = clamped;
      this.remainingMs = clamped * 1000;
    }
    this.notify();
  }

  adjustSeconds(delta) {
    this.setSeconds(this.seconds + delta);
  }

  startTour(startIndex = null) {
    this.clearTimer();
    this.isActive = true;
    this.isPaused = false;
    this._tourRunStartTs = Date.now();
    this._tourWorldsVisited = new Set();
    this._tourManualSkips = 0;
    this._tourManualPrevs = 0;
    this._tourPauseCount = 0;
    
    // Determine start station
    let startIdx = 1;
    if (startIndex !== null && startIndex >= 1 && startIndex < STATIONS.length) {
      startIdx = startIndex;
    } else if (window._currentStationIndex && window._currentStationIndex >= 1 && window._currentStationIndex < STATIONS.length) {
      startIdx = window._currentStationIndex;
    }

    analytics.trackAutoTourEvent('auto_tour_started', {
      pauseSeconds: this.seconds,
      assignedPauseSeconds: this.assignedPauseSeconds,
      startIndex: startIdx,
    });

    // Check distance to target station
    const curP = (window._isTransitActive && window._warpProgress !== undefined)
      ? window._warpProgress 
      : (window._currentProgress !== undefined ? window._currentProgress : 0);

    // First auto-tour stop when launching from Home Hub: slow zoom directly in front of the Toroidal Field
    if (startIdx === 1 && curP < 0.012) {
      this.isToroidalShowcase = true;
      this.isTransit = true;
      this.currentStationIndex = 0;
      this.remainingSeconds = this.seconds;
      this.notify();

      flyToToroidalShowcase(() => {
        if (!this.isActive) return;
        this.isTransit = false;
        this.currentStationIndex = 0;
        this.remainingSeconds = this.seconds;
        this.notify();
        this.startCountdown();
      });
      return;
    }

    this.isToroidalShowcase = false;
    this.isSentaientToroidalShowcase = false;
    this.currentStationIndex = startIdx;
    this.remainingSeconds = this.seconds;
    this.notify();

    const targetStation = STATIONS[startIdx];
    if (Math.abs(curP - targetStation.p) > 0.015) {
      this.flyToStation(startIdx);
    } else {
      this.startCountdown();
    }
  }

  stopTour(completed = false) {
    const wasActive = this.isActive;
    const isCompleted = completed === true;
    if (wasActive && !isCompleted) {
      analytics.trackAutoTourEvent('auto_tour_stopped', {
        pauseSeconds: this.seconds,
        assignedPauseSeconds: this.assignedPauseSeconds,
        worldsViewed: this._tourWorldsVisited.size,
        elapsedSeconds: this._tourRunStartTs ? Math.round((Date.now() - this._tourRunStartTs) / 1000) : 0,
        manualSkips: this._tourManualSkips,
        manualPrevs: this._tourManualPrevs,
        pauses: this._tourPauseCount,
      });
    }
    this._tourRunStartTs = null;
    this.clearTimer();
    this.isActive = false;
    this.isPaused = false;
    this.isTransit = false;
    this.isToroidalShowcase = false;
    this.isSentaientToroidalShowcase = false;
    this.notify();
  }

  togglePause() {
    if (!this.isActive) return;
    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      this._tourPauseCount += 1;
      analytics.trackAutoTourEvent('auto_tour_paused', {
        pauseSeconds: this.seconds,
        assignedPauseSeconds: this.assignedPauseSeconds,
        stationIndex: this.currentStationIndex,
      });
    } else {
      this.lastTickTs = Date.now();
    }
    this.notify();
  }

  clearTimer() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  flyToStation(stationIndex) {
    this.clearTimer();
    this.isSentaientToroidalShowcase = false;
    this.isTransit = true;
    this.currentStationIndex = stationIndex;
    this.remainingSeconds = this.seconds;
    this.notify();

    // Use forceSequential = true with distance-scaled duration for seamless, consistent wormhole speed
    goToStation(stationIndex, null, () => {
      this.isTransit = false;
      this.currentStationIndex = stationIndex;
      this._tourWorldsVisited.add(stationIndex);
      this.remainingSeconds = this.seconds;
      this.notify();

      if (stationIndex === 2 && window._icebreakerMeltState !== 'completed') {
        // Wait for the ice cave to thaw into the island before starting the world dwell countdown
        const checkMelt = setInterval(() => {
          if (!this.isActive || this.currentStationIndex !== 2) {
            clearInterval(checkMelt);
            return;
          }
          if (window._icebreakerMeltState === 'completed') {
            clearInterval(checkMelt);
            window._currentProgress = STATIONS[2].p;
            if (window._scrollObj) window._scrollObj.offset = STATIONS[2].p;
            this.startCountdown();
          }
        }, 150);
      } else {
        this.startCountdown();
      }
    }, true);
  }

  startCountdown() {
    this.clearTimer();
    this.remainingSeconds = this.seconds;
    this.remainingMs = this.seconds * 1000;
    this.lastTickTs = Date.now();
    this.notify();

    this.timerId = setInterval(() => {
      const now = Date.now();
      if (!this.isActive) {
        this.clearTimer();
        return;
      }
      if (this.isPaused) {
        this.lastTickTs = now;
        return;
      }

      const dt = now - (this.lastTickTs || now);
      this.lastTickTs = now;
      this.remainingMs = Math.max(0, this.remainingMs - dt);
      const leftSec = Math.ceil(this.remainingMs / 1000);

      if (leftSec !== this.remainingSeconds) {
        this.remainingSeconds = leftSec;
        this.notify();
      }

      if (this.remainingMs <= 0) {
        this.clearTimer();
        this.nextWorld(true);
      }
    }, 200);
  }

  nextWorld(isAuto = false) {
    const isAutoAdvance = isAuto === true;
    this.clearTimer();
    clearActiveWorldPause();

    if (this.isActive && !isAutoAdvance) {
      this._tourManualSkips += 1;
      analytics.trackAutoTourEvent('auto_tour_manual_skip', {
        pauseSeconds: this.seconds,
        assignedPauseSeconds: this.assignedPauseSeconds,
        remainingSeconds: this.remainingSeconds,
        stationIndex: this.currentStationIndex,
      });
    }

    if (this.isActive && this.isToroidalShowcase) {
      this.isToroidalShowcase = false;
      this.isTransit = true;
      this.currentStationIndex = 1;
      this.remainingSeconds = this.seconds;
      this.notify();

      flyFromToroidalToMindWave(() => {
        if (!this.isActive) return;
        this.isTransit = false;
        this.currentStationIndex = 1;
        this.remainingSeconds = this.seconds;
        this.notify();
        this.startCountdown();
      });
      return;
    }

    if (this.isActive && this.isSentaientToroidalShowcase) {
      this.isSentaientToroidalShowcase = false;
      this.isTransit = true;
      this.notify();
      goToStation(0, 1400, () => {
        analytics.trackAutoTourEvent('auto_tour_completed', {
          pauseSeconds: this.seconds,
          assignedPauseSeconds: this.assignedPauseSeconds,
          worldsViewed: this._tourWorldsVisited.size,
          elapsedSeconds: this._tourRunStartTs ? Math.round((Date.now() - this._tourRunStartTs) / 1000) : 0,
          manualSkips: this._tourManualSkips,
          manualPrevs: this._tourManualPrevs,
          pauses: this._tourPauseCount,
        });
        this.stopTour(true);
        window._currentStationIndex = 0;
        window._snapCamera = true;
      });
      return;
    }

    if (!this.isActive) {
      // If tour was not active, start it and advance to next world
      const currentIdx = window._currentStationIndex || 0;
      const curP = window._currentProgress ?? 0;
      if (currentIdx === STATIONS.length - 1 && curP < 0.986) {
        flyToSentaientToroidal();
        return;
      }
      const nextIdx = currentIdx < STATIONS.length - 1 ? currentIdx + 1 : 1;
      this.startTour(nextIdx);
      return;
    }

    const nextIdx = this.currentStationIndex + 1;
    if (nextIdx < STATIONS.length) {
      // Fly to next world
      this.flyToStation(nextIdx);
    } else {
      // Zoom into SentAIent's Toroidal Field close-up stop before returning to Home Hub
      this.isSentaientToroidalShowcase = true;
      this.isTransit = true;
      this.notify();
      flyToSentaientToroidal(() => {
        if (!this.isActive) return;
        this.isTransit = false;
        this.remainingSeconds = this.seconds;
        this.notify();
        this.startCountdown();
      });
    }
  }

  prevWorld() {
    this.clearTimer();
    clearActiveWorldPause();

    if (this.isActive) {
      this._tourManualPrevs += 1;
      analytics.trackAutoTourEvent('auto_tour_manual_prev', {
        pauseSeconds: this.seconds,
        assignedPauseSeconds: this.assignedPauseSeconds,
        stationIndex: this.currentStationIndex,
      });
    }

    if (this.isActive && this.isToroidalShowcase) {
      this.isToroidalShowcase = false;
      this.isTransit = true;
      this.notify();
      goToStation(0, 1400, () => {
        this.stopTour();
        window._currentStationIndex = 0;
        window._snapCamera = true;
      });
      return;
    }

    if (this.isActive && this.isSentaientToroidalShowcase) {
      this.isSentaientToroidalShowcase = false;
      this.isTransit = true;
      this.notify();
      flyBackToSentaientWide(() => {
        if (!this.isActive) return;
        this.isTransit = false;
        this.remainingSeconds = this.seconds;
        this.notify();
        this.startCountdown();
      });
      return;
    }

    if (!this.isActive) {
      const currentIdx = window._currentStationIndex || 0;
      if (currentIdx > 1) {
        this.startTour(currentIdx - 1);
      } else {
        goToStation(0, 1400, () => {
          window._currentStationIndex = 0;
          window._snapCamera = true;
        });
      }
      return;
    }

    if (this.currentStationIndex > 1) {
      this.flyToStation(this.currentStationIndex - 1);
    } else {
      this.isTransit = true;
      this.notify();
      goToStation(0, 1400, () => {
        this.stopTour();
        window._currentStationIndex = 0;
        window._snapCamera = true;
      });
    }
  }
}

export const AutoTourManager = new AutoTourEngine();

if (typeof window !== 'undefined') {
  window.AutoTourManager = AutoTourManager;
  window._isAutoTourActive = false;
  window._autoTourNext = () => AutoTourManager.nextWorld();
  window._autoTourStop = () => AutoTourManager.stopTour();
  window._autoTourStart = (idx) => AutoTourManager.startTour(idx);
}

export default AutoTourManager;
