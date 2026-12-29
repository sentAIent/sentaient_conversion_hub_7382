// WaypointNavigator.js
// Discrete waypoint transit engine for controlled cinematic 3D navigation
import { useEffect } from 'react';
import { WORLD_PAUSE_STATIONS, startWorldPause, clearActiveWorldPause } from './WorldPauseManager';
import {
  isInteractiveOrScrollableTarget,
  resolveTouchAxis,
  resolveTouchSwipeDirection,
  normalizeWheelDeltaY,
} from './touchNavigation';

export const STATIONS = [
  { id: 'hub', name: 'Home Hub', p: 0.000, entryP: 0.000, duration: 3200, color: '#60A9FF' },
  { id: 'mindwave', name: 'MindWave', p: 0.038, entryP: 0.016, duration: 4600, color: '#FFFFFF' },
  { id: 'icebreaker', name: 'Icebreaker', p: 0.135, entryP: 0.113, duration: 4000, color: '#A5F3FC' },
  { id: 'interstellar', name: 'Interstellar', p: 0.200, entryP: 0.178, duration: 3600, color: '#00D2FF' },
  { id: 'legal', name: 'Legal Eagle', p: 0.248, entryP: 0.226, duration: 3600, color: '#7C3AED' },
  { id: 'autopilot', name: 'Autopilot', p: 0.293, entryP: 0.271, duration: 3600, color: '#10B981' },
  { id: 'fantasy', name: 'FantasyQuant', p: 0.413, entryP: 0.391, duration: 4400, color: '#00FF88' },
  { id: 'contango', name: 'Contango', p: 0.463, entryP: 0.432, duration: 3600, color: '#CBD5E1' },
  { id: 'elevate', name: 'Elevate', p: 0.518, entryP: 0.496, duration: 3600, color: '#FFFFFF' },
  { id: 'sphinx', name: 'Sphinx', p: 0.582, entryP: 0.560, duration: 3600, color: '#F59E0B' },
  { id: 'liquid', name: 'Liquid', p: 0.648, entryP: 0.626, duration: 3600, color: '#00FF88' },
  { id: 'maya', name: 'Maya', p: 0.712, entryP: 0.690, duration: 3600, color: '#D8B4FE' },
  { id: 'pyramid', name: 'Pyramid', p: 0.778, entryP: 0.756, duration: 3600, color: '#A855F7' },
  { id: 'matrix', name: 'Matrix', p: 0.842, entryP: 0.820, duration: 3600, color: '#00FF44' },
  { id: 'lightspeed', name: 'LightSpeed', p: 0.893, entryP: 0.871, duration: 3600, color: '#0080FF' },
  { id: 'clove', name: 'CloveH2O', p: 0.939, entryP: 0.917, duration: 3600, color: '#00D2FF' },
  { id: 'sentaient', name: 'Sentaient', p: 0.979, entryP: 0.957, duration: 4000, color: '#60A9FF' }
];

export const TOROIDAL_SHOWCASE_P = 0.014;
export const SENTAIENT_TOROIDAL_P = 0.992;

const HUB_CAMERA_Z = 1120;
const HUB_SHOWCASE_Z = 775;
const HUB_THROAT_Z = 610;
const HUB_ZOOM_RANGE_Z = 415; // 1120 -> 705

function mapHubCameraZToProgress(zVal) {
  if (!Number.isFinite(zVal) || zVal >= HUB_CAMERA_Z) return 0;
  if (zVal >= HUB_SHOWCASE_Z) {
    return ((HUB_CAMERA_Z - zVal) / (HUB_CAMERA_Z - HUB_SHOWCASE_Z)) * TOROIDAL_SHOWCASE_P;
  }
  if (zVal >= HUB_THROAT_Z) {
    return TOROIDAL_SHOWCASE_P + ((HUB_SHOWCASE_Z - zVal) / (HUB_SHOWCASE_Z - HUB_THROAT_Z)) * (0.019 - TOROIDAL_SHOWCASE_P);
  }
  return 0.019;
}

let activeAnimId = null;
let programmaticScrollClearTimer = null;

if (typeof window !== 'undefined' && !window._toroidalZoom) {
  window._toroidalZoom = {
    mode: null,
    target: 0,
    current: 0,
    overscrollDown: 0,
    overscrollUp: 0,
    lastWheelTs: 0,
  };
}

export const resetToroidalZoom = () => {
  if (typeof window === 'undefined') return;
  if (!window._toroidalZoom) {
    window._toroidalZoom = {
      mode: null,
      target: 0,
      current: 0,
      overscrollDown: 0,
      overscrollUp: 0,
      lastWheelTs: 0,
    };
    return;
  }
  window._toroidalZoom.mode = null;
  window._toroidalZoom.target = 0;
  window._toroidalZoom.current = 0;
  window._toroidalZoom.overscrollDown = 0;
  window._toroidalZoom.overscrollUp = 0;
};

function releaseProgrammaticScroll() {
  if (typeof window === 'undefined') return;
  if (programmaticScrollClearTimer) {
    clearTimeout(programmaticScrollClearTimer);
  }
  programmaticScrollClearTimer = setTimeout(() => {
    window._isProgrammaticScroll = false;
    programmaticScrollClearTimer = null;
  }, 80);
}

function syncScrollProgress(p) {
  if (typeof window === 'undefined') return;
  if (programmaticScrollClearTimer) {
    clearTimeout(programmaticScrollClearTimer);
    programmaticScrollClearTimer = null;
  }
  window._isProgrammaticScroll = true;
  if (window._scrollObj) {
    window._scrollObj.offset = p;
    if (window._scrollObj.scroll && typeof window._scrollObj.scroll.current === 'number') {
      window._scrollObj.scroll.current = p;
    }
  }
  if (window._scrollEl) {
    const maxScroll = window._scrollEl.scrollHeight - window._scrollEl.clientHeight;
    if (maxScroll > 0) {
      window._scrollEl.scrollTop = p * maxScroll;
    }
    window._scrollEl.style.overflow = 'auto';
  }
}

function resetIcebreakerStateForStation(clampedIndex) {
  if (typeof window === 'undefined') return;
  if (clampedIndex === 2) {
    window.icebreakerThaw = 0.0;
    window._icebreakerMeltState = 'idle';
    window._icebreakerCam = null;
    window._icebreakerLockCamera = false;
    window.icebreakerThawLocked = false;
  } else if (clampedIndex > 2) {
    window.icebreakerThaw = 1.0;
    window._icebreakerMeltState = 'completed';
    if (window._icebreakerCam) {
      window._icebreakerCam.active = false;
      window._icebreakerCam = null;
    }
    window._icebreakerLockCamera = false;
    window.icebreakerThawLocked = false;
    window._isWorldActionActive = false;
  } else if (clampedIndex < 2) {
    window.icebreakerThaw = 0.0;
    window._icebreakerMeltState = 'idle';
    window._icebreakerCam = null;
    window._icebreakerLockCamera = false;
    window.icebreakerThawLocked = false;
  }
}

/**
 * Builds a uniform 3D arc-length parameterization between startP and endP
 * using window._scrollTimeline. Any flat pause plateaus (0 distance) are
 * skipped instantaneously so camera motion is continuous and constant-speed.
 */
function buildArcLengthMapper(startP, endP) {
  const tl = typeof window !== 'undefined' ? window._scrollTimeline : null;
  if (!tl || tl.length < 2 || Math.abs(endP - startP) < 1e-6) {
    return {
      totalDist: 0,
      mapTToP: (t) => startP + (endP - startP) * t,
    };
  }

  const forward = endP >= startP;
  const lo = forward ? startP : endP;
  const hi = forward ? endP : startP;

  const evalKey = (p) => {
    if (p <= tl[0].p) return tl[0];
    if (p >= tl[tl.length - 1].p) return tl[tl.length - 1];
    for (let i = 0; i < tl.length - 1; i++) {
      const a = tl[i];
      const b = tl[i + 1];
      if (p >= a.p && p <= b.p) {
        const u = (p - a.p) / Math.max(1e-9, b.p - a.p);
        return {
          p,
          x: a.x + (b.x - a.x) * u,
          y: a.y + (b.y - a.y) * u,
          z: a.z + (b.z - a.z) * u,
          rx: a.rx + (b.rx - a.rx) * u,
          ry: a.ry + (b.ry - a.ry) * u,
        };
      }
    }
    return tl[0];
  };

  // Collect ordered knots from lo to hi
  const knots = [evalKey(lo)];
  for (let i = 0; i < tl.length; i++) {
    if (tl[i].p > lo + 1e-7 && tl[i].p < hi - 1e-7) {
      knots.push(tl[i]);
    }
  }
  knots.push(evalKey(hi));

  const cumDist = [0];
  for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[i];
    const b = knots[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;
    const spatial = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const angular = (Math.abs(b.rx - a.rx) + Math.abs(b.ry - a.ry)) * 450;
    cumDist.push(cumDist[i] + spatial + angular);
  }

  const totalDist = cumDist[cumDist.length - 1];
  if (totalDist < 1e-4) {
    return {
      totalDist: 0,
      mapTToP: (t) => startP + (endP - startP) * t,
    };
  }

  const mapForward = (u) => {
    const target = Math.max(0, Math.min(1, u)) * totalDist;
    for (let i = 0; i < cumDist.length - 1; i++) {
      const d0 = cumDist[i];
      const d1 = cumDist[i + 1];
      if (d1 > d0 && target <= d1 + 1e-6) {
        const segU = (target - d0) / (d1 - d0);
        return knots[i].p + (knots[i + 1].p - knots[i].p) * Math.max(0, Math.min(1, segU));
      }
    }
    return hi;
  };

  return {
    totalDist,
    mapTToP: (t) => (forward ? mapForward(t) : mapForward(1 - t)),
  };
}

export const directTeleportTo = (targetIndex, customDuration = 2700, onComplete = null) => {
  const clampedIndex = Math.max(0, Math.min(STATIONS.length - 1, targetIndex));
  const targetStation = STATIONS[clampedIndex];
  const currentIdx = window._currentStationIndex !== undefined ? window._currentStationIndex : 0;
  const curP = window._currentProgress ?? 0;

  if (clampedIndex === 1 && (currentIdx === 0 || curP < 0.022)) {
    return flyFromToroidalToMindWave(onComplete, Math.max(customDuration || 0, 5200));
  }
  if (clampedIndex === 0 && (currentIdx === 1 || curP <= 0.055)) {
    return flyBackToHub(onComplete, curP < 0.019 ? 1900 : 3400);
  }
  
  if (activeAnimId) {
    cancelAnimationFrame(activeAnimId);
    activeAnimId = null;
  }
  clearActiveWorldPause();
  resetToroidalZoom();
  
  if (clampedIndex === 2) {
    window.icebreakerThaw = 0.0;
    window._icebreakerMeltState = 'idle';
    window._icebreakerCam = null;
    window._icebreakerLockCamera = false;
    window.icebreakerThawLocked = false;
  } else if (clampedIndex > 2) {
    window.icebreakerThaw = 1.0;
    window._icebreakerMeltState = 'completed';
    if (window._icebreakerCam) {
      window._icebreakerCam.active = false;
      window._icebreakerCam = null;
    }
    window._icebreakerLockCamera = false;
    window.icebreakerThawLocked = false;
    window._isWorldActionActive = false;
  } else if (clampedIndex < 2) {
    window.icebreakerThaw = 0.0;
    window._icebreakerMeltState = 'idle';
    window._icebreakerCam = null;
    window._icebreakerLockCamera = false;
    window.icebreakerThawLocked = false;
  }
  
  window._cancelWarp = false;
  window._isTransitActive = true;
  window._isDirectTeleportActive = true;
  window._isProgrammaticScroll = true;
  
  const startIdx = window._currentStationIndex !== undefined ? window._currentStationIndex : 0;
  const startStation = STATIONS[startIdx] || STATIONS[0];
  
  // Direct Teleport Warp visual configuration
  window._teleportWarp = {
    active: true,
    opacity: 0.0,
    progress: 0.0,
    color: targetStation.color || '#00E5FF',
    targetStationId: targetStation.id,
    startStationId: startStation.id
  };
  
  window._teleportActiveWorldId = startStation.id;
  window._teleportTargetWorldId = targetStation.id;
  
  const arrivalP = (clampedIndex === 2 && window._icebreakerMeltState !== 'completed')
    ? 0.120
    : targetStation.p;
  const switchT = targetStation.id === 'hub' ? 0.50 : 0.30;
  const entryStart = targetStation.entryP !== undefined ? targetStation.entryP : Math.max(0, arrivalP - 0.022);
  const entryMapper = targetStation.id === 'hub' ? null : buildArcLengthMapper(entryStart, arrivalP);
  const duration = customDuration || (entryMapper && entryMapper.totalDist > 0
    ? Math.round(Math.max(2600, Math.min(6500, 1800 + entryMapper.totalDist * 0.22)))
    : 2700);
  const startTime = performance.now();
  let switchedWorld = false;
  
  const step = (now) => {
    if (window._cancelWarp) {
      window._isTransitActive = false;
      window._isDirectTeleportActive = false;
      if (window._teleportWarp) window._teleportWarp.active = false;
      window._teleportActiveWorldId = null;
      window._teleportTargetWorldId = null;
      window._warpProgress = undefined;
      window._isProgrammaticScroll = false;
      window._teleportFovBoost = 0;
      activeAnimId = null;
      return;
    }
    
    const elapsed = now - startTime;
    const t = Math.min(1.0, elapsed / duration);
    
    // Hyper-speed warp tunnel opacity envelope:
    // Masks the instant world switch at switchT, then fades out cleanly by t=0.48
    // so the destination's unique wormhole is 100% visible for the rest of the flight.
    let warpOpacity = 0.0;
    if (targetStation.id === 'hub') {
      if (t < 0.28) warpOpacity = t / 0.28;
      else if (t < 0.65) warpOpacity = 1.0;
      else warpOpacity = Math.max(0, 1.0 - (t - 0.65) / 0.30);
    } else {
      if (t < 0.20) warpOpacity = t / 0.20;
      else if (t < 0.34) warpOpacity = 1.0;
      else if (t < 0.48) warpOpacity = Math.max(0, 1.0 - (t - 0.34) / 0.14);
      else warpOpacity = 0.0;
    }
    window._teleportWarp.opacity = warpOpacity;
    window._teleportWarp.progress = t;
    
    // Dynamic Warp FOV dilation: peaks at t = 0.32 (+14 degrees)
    window._teleportFovBoost = Math.sin(t * Math.PI) * 14.0;

    // Quantum world switch into destination's unique entry wormhole:
    if (t >= switchT && !switchedWorld) {
      switchedWorld = true;
      window._teleportActiveWorldId = targetStation.id;
      window._snapCamera = true;
      if (window._scrollObj) {
        window._scrollObj.offset = arrivalP;
      }
      if (window._scrollEl) {
        const maxScroll = window._scrollEl.scrollHeight - window._scrollEl.clientHeight;
        if (maxScroll > 0) {
          window._scrollEl.scrollTop = arrivalP * maxScroll;
        }
      }
    }
    
    // Continuous, consistent-speed trajectory calculation:
    if (t < switchT) {
      const p1 = t / switchT;
      window._warpProgress = Math.min(0.999, startStation.p + 0.012 * p1);
    } else if (targetStation.id === 'hub') {
      const p2 = (t - switchT) / (1.0 - switchT);
      window._warpProgress = 0.022 * (1.0 - p2);
    } else {
      const p2 = (t - switchT) / (1.0 - switchT);
      window._warpProgress = entryMapper.mapTToP(p2);
    }
    
    if (t < 1.0) {
      activeAnimId = requestAnimationFrame(step);
    } else {
      window._isTransitActive = false;
      window._isDirectTeleportActive = false;
      if (window._teleportWarp) window._teleportWarp.active = false;
      window._teleportActiveWorldId = null;
      window._teleportTargetWorldId = null;
      window._teleportFovBoost = 0;
      window._warpProgress = undefined;
      window._isProgrammaticScroll = false;
      window._currentStationIndex = clampedIndex;
      window._currentProgress = arrivalP;
      const pauseStation = WORLD_PAUSE_STATIONS.find(s => s.id === targetStation.id);
      if (pauseStation) {
        startWorldPause(pauseStation);
      }
      if (targetStation.id === 'hub') {
        window._snapCamera = true;
      }
      activeAnimId = null;
      
      if (window._scrollObj) {
        window._scrollObj.offset = arrivalP;
      }
      if (window._scrollEl) {
        const maxScroll = window._scrollEl.scrollHeight - window._scrollEl.clientHeight;
        if (maxScroll > 0) {
          window._scrollEl.scrollTop = arrivalP * maxScroll;
        }
        window._scrollEl.style.overflow = 'auto';
      }
      
      if (typeof onComplete === 'function') onComplete();
    }
  };
  
  activeAnimId = requestAnimationFrame(step);
};

export const goToStation = (targetIndex, customDuration = null, onComplete = null, forceSequential = false) => {
  const clampedIndex = Math.max(0, Math.min(STATIONS.length - 1, targetIndex));
  const currentIdx = window._currentStationIndex !== undefined ? window._currentStationIndex : 0;
  
  // Route Hub <-> MindWave along the real smooth 3D corridor (no forward lurch / white flash / snap)
  if (!forceSequential && clampedIndex === 1 && currentIdx === 0) {
    return flyFromToroidalToMindWave(onComplete, Math.max(customDuration || 0, 5200));
  }
  if (!forceSequential && clampedIndex === 0 && (currentIdx === 1 || (window._currentProgress ?? 0) <= 0.055)) {
    return flyBackToHub(onComplete, Math.max(customDuration || 0, 3400));
  }

  // If moving across non-adjacent worlds (e.g. from Hub into any world, or between distant worlds):
  // Engage DIRECT WORMHOLE TELEPORTATION so intermediate worlds are never traversed!
  // Unless forceSequential is explicitly enabled (e.g. during Auto Tour)
  const isAdjacent = Math.abs(clampedIndex - currentIdx) <= 1;
  const isHubTransition = currentIdx === 0 || clampedIndex === 0;
  if (!forceSequential && (!isAdjacent || isHubTransition)) {
    return directTeleportTo(clampedIndex, customDuration || 2700, onComplete);
  }
  
  const targetStation = STATIONS[clampedIndex];
  
  if (activeAnimId) {
    cancelAnimationFrame(activeAnimId);
    activeAnimId = null;
  }
  clearActiveWorldPause();
  resetToroidalZoom();
  
  // When warping away from or to Icebreaker, reset ice cave so it is frozen solid before entering
  if (clampedIndex === 2) {
    window.icebreakerThaw = 0.0;
    window._icebreakerMeltState = 'idle';
    window._icebreakerCam = null;
    window._icebreakerLockCamera = false;
    window.icebreakerThawLocked = false;
  } else if (clampedIndex > 2) {
    window.icebreakerThaw = 1.0;
    window._icebreakerMeltState = 'completed';
    if (window._icebreakerCam) {
      window._icebreakerCam.active = false;
      window._icebreakerCam = null;
    }
    window._icebreakerLockCamera = false;
    window.icebreakerThawLocked = false;
    window._isWorldActionActive = false;
  } else if (clampedIndex < 2) {
    window.icebreakerThaw = 0.0;
    window._icebreakerMeltState = 'idle';
    window._icebreakerCam = null;
    window._icebreakerLockCamera = false;
    window.icebreakerThawLocked = false;
  }
  
  window._cancelWarp = false;
  window._isTransitActive = true;
  window._isProgrammaticScroll = true;
  
  const startP = window._warpProgress !== undefined 
    ? window._warpProgress 
    : (window._currentProgress !== undefined ? window._currentProgress : 0);
  
  // For Icebreaker: if not yet thawed, arrive at cave entrance 0.120 to trigger melt; if completed, land on island 0.135
  const endP = (clampedIndex === 2 && window._icebreakerMeltState !== 'completed')
    ? 0.120 
    : targetStation.p;
  
  const arcMapper = buildArcLengthMapper(startP, endP);
  // Sequential transit between worlds: smooth, consistent speed scaled by 3D distance
  const duration = customDuration || (arcMapper.totalDist > 0
    ? Math.round(Math.max(3600, Math.min(8500, 2600 + arcMapper.totalDist * 0.28)))
    : (targetStation?.duration || 4000));
  const startTime = performance.now();

  // Engage universal relativistic warp speed conduit & FOV dilation
  window._teleportWarp = {
    active: true,
    opacity: 0.0,
    progress: 0.0,
    color: targetStation.color || '#00E5FF',
    targetStationId: targetStation.id,
    startStationId: (STATIONS[currentIdx] || STATIONS[0]).id
  };
  
  const step = (now) => {
    if (window._cancelWarp) {
      window._isTransitActive = false;
      window._warpProgress = undefined;
      window._isProgrammaticScroll = false;
      window._teleportFovBoost = 0;
      if (window._teleportWarp) window._teleportWarp.active = false;
      activeAnimId = null;
      return;
    }
    
    const elapsed = now - startTime;
    const t = Math.min(1.0, elapsed / duration);
    
    // Continuous, consistent 3D speed through the connecting wormhole (no plateau stalls)
    const currentP = arcMapper.mapTToP(t);
    window._warpProgress = currentP;
    syncScrollProgress(currentP);

    // Dynamic FOV warp speed dilation (+12 deg at peak speed)
    window._teleportFovBoost = Math.sin(t * Math.PI) * 12.0;

    // Relativistic warp energy conduit envelope
    if (window._teleportWarp) {
      window._teleportWarp.opacity = Math.sin(t * Math.PI) * 0.82;
      window._teleportWarp.progress = t;
    }
    
    if (t < 1.0) {
      activeAnimId = requestAnimationFrame(step);
    } else {
      window._teleportFovBoost = 0;
      if (window._teleportWarp) {
        window._teleportWarp.active = false;
      }

      syncScrollProgress(endP);
      window._currentStationIndex = clampedIndex;
      window._currentProgress = endP;
      const pauseStation = WORLD_PAUSE_STATIONS.find(s => s.id === targetStation.id);
      if (pauseStation && (!window._isAutoTourActive || pauseStation.isIcebreaker)) {
        startWorldPause(pauseStation);
      }
      if (targetStation.id === 'hub') {
        window._snapCamera = true;
      }
      activeAnimId = null;
      window._warpProgress = undefined;
      window._isTransitActive = false;
      releaseProgrammaticScroll();
      if (typeof onComplete === 'function') onComplete();
    }
  };
  
  activeAnimId = requestAnimationFrame(step);
};

export const flyToToroidalShowcase = (onComplete = null, customDuration = 4800) => {
  if (activeAnimId) {
    cancelAnimationFrame(activeAnimId);
    activeAnimId = null;
  }
  clearActiveWorldPause();
  resetToroidalZoom();
  resetIcebreakerStateForStation(0);

  window._cancelWarp = false;
  window._isTransitActive = true;
  window._isDirectTeleportActive = false;
  window._isProgrammaticScroll = true;
  window._teleportFovBoost = 0;
  window._teleportWarp = {
    active: false,
    opacity: 0.0,
    progress: 0.0,
    color: '#60A9FF',
    targetStationId: 'hub',
    startStationId: 'hub',
  };

  const startP = window._warpProgress !== undefined
    ? window._warpProgress
    : (window._currentProgress !== undefined ? window._currentProgress : 0);
  const arcMapper = buildArcLengthMapper(startP, TOROIDAL_SHOWCASE_P);
  const duration = customDuration || 4800;
  const startTime = performance.now();

  const step = (now) => {
    if (window._cancelWarp) {
      window._isTransitActive = false;
      window._warpProgress = undefined;
      window._isProgrammaticScroll = false;
      window._teleportFovBoost = 0;
      if (window._teleportWarp) window._teleportWarp.active = false;
      activeAnimId = null;
      return;
    }

    const elapsed = now - startTime;
    const t = Math.min(1.0, elapsed / duration);
    const s = t * t * (3 - 2 * t);
    const currentP = arcMapper.mapTToP(s);
    window._warpProgress = currentP;
    syncScrollProgress(currentP);

    if (t < 1.0) {
      activeAnimId = requestAnimationFrame(step);
    } else {
      syncScrollProgress(TOROIDAL_SHOWCASE_P);
      window._currentStationIndex = 0;
      window._currentProgress = TOROIDAL_SHOWCASE_P;
      activeAnimId = null;
      window._warpProgress = undefined;
      window._isTransitActive = false;
      releaseProgrammaticScroll();
      if (typeof onComplete === 'function') onComplete();
    }
  };

  activeAnimId = requestAnimationFrame(step);
};

export const flyFromToroidalToMindWave = (onComplete = null, customDuration = 5800) => {
  if (activeAnimId) {
    cancelAnimationFrame(activeAnimId);
    activeAnimId = null;
  }
  const targetStation = STATIONS[1];
  const endP = targetStation.p;
  const liveZ = typeof window !== 'undefined' && typeof window._cameraWorldZ === 'number'
    ? window._cameraWorldZ
    : null;
  const zoomStartP = liveZ !== null && liveZ < HUB_CAMERA_Z && liveZ > HUB_THROAT_Z - 40
    ? mapHubCameraZToProgress(liveZ)
    : 0;
  const baseStartP = window._warpProgress !== undefined
    ? window._warpProgress
    : (window._currentProgress !== undefined ? window._currentProgress : TOROIDAL_SHOWCASE_P);
  const startP = Math.min(endP, Math.max(baseStartP, zoomStartP));

  clearActiveWorldPause();
  window._currentProgress = startP;
  syncScrollProgress(startP);
  resetToroidalZoom();
  resetIcebreakerStateForStation(1);

  window._cancelWarp = false;
  window._isTransitActive = true;
  window._isDirectTeleportActive = false;
  window._isProgrammaticScroll = true;
  window._teleportFovBoost = 0;
  window._teleportWarp = {
    active: true,
    opacity: 0.0,
    progress: 0.0,
    color: targetStation.color || '#FFFFFF',
    targetStationId: targetStation.id,
    startStationId: 'hub',
  };

  const arcMapper = buildArcLengthMapper(startP, endP);
  const duration = customDuration || 5800;
  const startTime = performance.now();

  const step = (now) => {
    if (window._cancelWarp) {
      window._isTransitActive = false;
      window._warpProgress = undefined;
      window._isProgrammaticScroll = false;
      window._teleportFovBoost = 0;
      if (window._teleportWarp) window._teleportWarp.active = false;
      activeAnimId = null;
      return;
    }

    const elapsed = now - startTime;
    const t = Math.min(1.0, elapsed / duration);
    const eased = startP < 0.008
      ? t * t * (3 - 2 * t)
      : (() => {
          const u = Math.pow(t, 1.15);
          return u * u * (3 - 2 * u);
        })();
    const currentP = arcMapper.mapTToP(eased);
    window._warpProgress = currentP;
    syncScrollProgress(currentP);

    // Gentle warp streak only while actually traversing the Toroidal->MindWave wormhole
    const wormholeU = currentP <= 0.019 || currentP >= 0.0315
      ? 0
      : (currentP - 0.019) / (0.0315 - 0.019);
    const wormholeBell = Math.sin(wormholeU * Math.PI);
    window._teleportFovBoost = wormholeBell * 10.0;
    if (window._teleportWarp) {
      window._teleportWarp.opacity = wormholeBell * 0.24;
      window._teleportWarp.progress = wormholeU;
    }

    if (t < 1.0) {
      activeAnimId = requestAnimationFrame(step);
    } else {
      window._teleportFovBoost = 0;
      if (window._teleportWarp) {
        window._teleportWarp.active = false;
      }
      syncScrollProgress(endP);
      window._currentStationIndex = 1;
      window._currentProgress = endP;
      const pauseStation = WORLD_PAUSE_STATIONS.find(s => s.id === targetStation.id);
      if (pauseStation && !window._isAutoTourActive) {
        startWorldPause(pauseStation);
      }
      activeAnimId = null;
      window._warpProgress = undefined;
      window._isTransitActive = false;
      releaseProgrammaticScroll();
      if (typeof onComplete === 'function') onComplete();
    }
  };

  activeAnimId = requestAnimationFrame(step);
};

export const flyBackToHub = (onComplete = null, customDuration = null) => {
  if (activeAnimId) {
    cancelAnimationFrame(activeAnimId);
    activeAnimId = null;
  }
  clearActiveWorldPause();
  resetToroidalZoom();
  resetIcebreakerStateForStation(0);

  const startP = window._warpProgress !== undefined
    ? window._warpProgress
    : (window._currentProgress !== undefined ? window._currentProgress : 0);
  const endP = 0.0;

  window._cancelWarp = false;
  window._isTransitActive = true;
  window._isDirectTeleportActive = false;
  window._isProgrammaticScroll = true;
  window._teleportFovBoost = 0;
  window._teleportWarp = {
    active: false,
    opacity: 0.0,
    progress: 0.0,
    color: '#60A9FF',
    targetStationId: 'hub',
    startStationId: startP >= 0.022 ? 'mindwave' : 'hub',
  };

  const arcMapper = buildArcLengthMapper(startP, endP);
  const duration = customDuration || (startP < 0.022 ? 1900 : 3400);
  const fovPeak = startP >= 0.022 ? 6.0 : 0.0;
  const startTime = performance.now();

  const step = (now) => {
    if (window._cancelWarp) {
      window._isTransitActive = false;
      window._warpProgress = undefined;
      window._isProgrammaticScroll = false;
      window._teleportFovBoost = 0;
      if (window._teleportWarp) window._teleportWarp.active = false;
      activeAnimId = null;
      return;
    }

    const elapsed = now - startTime;
    const t = Math.min(1.0, elapsed / duration);
    const s = t * t * (3 - 2 * t);
    const currentP = arcMapper.mapTToP(s);
    window._warpProgress = currentP;
    syncScrollProgress(currentP);
    window._teleportFovBoost = Math.sin(t * Math.PI) * fovPeak;

    if (t < 1.0) {
      activeAnimId = requestAnimationFrame(step);
    } else {
      window._teleportFovBoost = 0;
      syncScrollProgress(endP);
      window._currentStationIndex = 0;
      window._currentProgress = endP;
      activeAnimId = null;
      window._warpProgress = undefined;
      window._isTransitActive = false;
      releaseProgrammaticScroll();
      if (typeof onComplete === 'function') onComplete();
    }
  };

  activeAnimId = requestAnimationFrame(step);
};

export const flyToSentaientToroidal = (onComplete = null, customDuration = 3800) => {
  if (activeAnimId) {
    cancelAnimationFrame(activeAnimId);
    activeAnimId = null;
  }
  clearActiveWorldPause();
  resetToroidalZoom();
  resetIcebreakerStateForStation(STATIONS.length - 1);

  const startP = window._warpProgress !== undefined
    ? window._warpProgress
    : (window._currentProgress !== undefined ? window._currentProgress : STATIONS[STATIONS.length - 1].p);

  window._cancelWarp = false;
  window._isTransitActive = true;
  window._isDirectTeleportActive = false;
  window._isProgrammaticScroll = true;
  window._teleportFovBoost = 0;
  window._teleportWarp = {
    active: false,
    opacity: 0.0,
    progress: 0.0,
    color: '#60A9FF',
    targetStationId: 'sentaient',
    startStationId: 'sentaient',
  };

  const arcMapper = buildArcLengthMapper(startP, SENTAIENT_TOROIDAL_P);
  const duration = customDuration || 3800;
  const startTime = performance.now();

  const step = (now) => {
    if (window._cancelWarp) {
      window._isTransitActive = false;
      window._warpProgress = undefined;
      window._isProgrammaticScroll = false;
      window._teleportFovBoost = 0;
      if (window._teleportWarp) window._teleportWarp.active = false;
      activeAnimId = null;
      return;
    }

    const elapsed = now - startTime;
    const t = Math.min(1.0, elapsed / duration);
    const s = t * t * (3 - 2 * t);
    const currentP = arcMapper.mapTToP(s);
    window._warpProgress = currentP;
    syncScrollProgress(currentP);

    if (t < 1.0) {
      activeAnimId = requestAnimationFrame(step);
    } else {
      syncScrollProgress(SENTAIENT_TOROIDAL_P);
      window._currentStationIndex = STATIONS.length - 1;
      window._currentProgress = SENTAIENT_TOROIDAL_P;
      activeAnimId = null;
      window._warpProgress = undefined;
      window._isTransitActive = false;
      releaseProgrammaticScroll();
      if (typeof onComplete === 'function') onComplete();
    }
  };

  activeAnimId = requestAnimationFrame(step);
};

export const flyBackToSentaientWide = (onComplete = null, customDuration = 2600) => {
  if (activeAnimId) {
    cancelAnimationFrame(activeAnimId);
    activeAnimId = null;
  }
  clearActiveWorldPause();
  resetToroidalZoom();
  resetIcebreakerStateForStation(STATIONS.length - 1);

  const wideP = STATIONS[STATIONS.length - 1].p;
  const startP = window._warpProgress !== undefined
    ? window._warpProgress
    : (window._currentProgress !== undefined ? window._currentProgress : SENTAIENT_TOROIDAL_P);

  window._cancelWarp = false;
  window._isTransitActive = true;
  window._isDirectTeleportActive = false;
  window._isProgrammaticScroll = true;
  window._teleportFovBoost = 0;
  window._teleportWarp = {
    active: false,
    opacity: 0.0,
    progress: 0.0,
    color: '#60A9FF',
    targetStationId: 'sentaient',
    startStationId: 'sentaient',
  };

  const arcMapper = buildArcLengthMapper(startP, wideP);
  const duration = customDuration || 2600;
  const startTime = performance.now();

  const step = (now) => {
    if (window._cancelWarp) {
      window._isTransitActive = false;
      window._warpProgress = undefined;
      window._isProgrammaticScroll = false;
      window._teleportFovBoost = 0;
      if (window._teleportWarp) window._teleportWarp.active = false;
      activeAnimId = null;
      return;
    }

    const elapsed = now - startTime;
    const t = Math.min(1.0, elapsed / duration);
    const s = t * t * (3 - 2 * t);
    const currentP = arcMapper.mapTToP(s);
    window._warpProgress = currentP;
    syncScrollProgress(currentP);

    if (t < 1.0) {
      activeAnimId = requestAnimationFrame(step);
    } else {
      syncScrollProgress(wideP);
      window._currentStationIndex = STATIONS.length - 1;
      window._currentProgress = wideP;
      activeAnimId = null;
      window._warpProgress = undefined;
      window._isTransitActive = false;
      releaseProgrammaticScroll();
      if (typeof onComplete === 'function') onComplete();
    }
  };

  activeAnimId = requestAnimationFrame(step);
};

export const stepStation = (direction) => {
  if (window._isTransitActive || window._isWorldActionActive) return;
  
  const curP = (window._isTransitActive && window._warpProgress !== undefined)
    ? window._warpProgress 
    : (window._currentProgress !== undefined ? window._currentProgress : 0);

  if (direction > 0 && curP < 0.008) {
    return flyToToroidalShowcase();
  }
  if (direction > 0 && curP >= 0.008 && curP < 0.022) {
    return flyFromToroidalToMindWave();
  }
  if (direction < 0 && curP >= 0.008 && curP < 0.022) {
    return flyBackToHub(null, 1900);
  }
  if (direction < 0 && curP >= 0.022 && curP <= 0.052) {
    return flyBackToHub(null, 3400);
  }
  if (direction > 0 && curP >= 0.970 && curP < 0.986) {
    return flyToSentaientToroidal();
  }
  if (direction < 0 && curP >= 0.986) {
    return flyBackToSentaientWide();
  }
  if (direction > 0 && curP >= 0.986) {
    return goToStation(0);
  }
    
  let closestDist = Infinity;
  let closestIdx = 0;
  STATIONS.forEach((s, idx) => {
    const dist = Math.abs(s.p - curP);
    if (dist < closestDist) {
      closestDist = dist;
      closestIdx = idx;
    }
  });

  let nextIdx = closestIdx;
  if (direction > 0) {
    nextIdx = curP >= STATIONS[closestIdx].p - 0.008 ? closestIdx + 1 : closestIdx;
  } else {
    nextIdx = curP <= STATIONS[closestIdx].p + 0.008 ? closestIdx - 1 : closestIdx;
  }
  nextIdx = Math.max(0, Math.min(STATIONS.length - 1, nextIdx));
  goToStation(nextIdx);
};

// Register globals for seamless cross-component communication
if (typeof window !== 'undefined') {
  window._goToStation = goToStation;
  window.directTeleportTo = directTeleportTo;
  window._flyToToroidalShowcase = flyToToroidalShowcase;
  window._flyFromToroidalToMindWave = flyFromToroidalToMindWave;
  window._flyBackToHub = flyBackToHub;
  window._flyToSentaientToroidal = flyToSentaientToroidal;
  window._flyBackToSentaientWide = flyBackToSentaientWide;
  window._resetToroidalZoom = resetToroidalZoom;
  window._stepStation = stepStation;
  window.STATIONS = STATIONS;
  if (window._currentStationIndex === undefined) {
    window._currentStationIndex = 0;
  }
}

export const useWaypointControls = (scroll) => {
  useEffect(() => {
    if (scroll?.el) {
      window._scrollEl = scroll.el;
      window._scrollObj = scroll;
    }
    const prevOverscroll = scroll?.el ? scroll.el.style.overscrollBehavior : '';
    const prevTouchAction = scroll?.el ? scroll.el.style.touchAction : '';
    if (scroll?.el) {
      scroll.el.style.overscrollBehavior = 'none';
      scroll.el.style.touchAction = 'pan-x pinch-zoom';
    }
    let lastWheelTime = 0;
    let lastTouchStepTime = 0;
    let touchState = null;

    const isWheelTargetBlocked = (target) => {
      if (!target || typeof target.closest !== 'function') return false;
      return Boolean(
        target.closest(
          'input, textarea, select, [role="dialog"], [role="menu"], [role="listbox"], .scrollable-modal, .demo3d-side-dossier-card, .mini-world-card, [data-tint-exempt], [data-no-3d-swipe="true"]'
        )
      );
    };

    const onWheel = (e) => {
      if (!window._isProgrammaticScroll && window._warpProgress !== undefined) {
        window._warpProgress = undefined;
        window._isTransitActive = false;
        if (activeAnimId) {
          cancelAnimationFrame(activeAnimId);
          activeAnimId = null;
        }
      }
      if (isWheelTargetBlocked(e.target)) return;

      const normalizedDelta = normalizeWheelDeltaY(
        e.deltaY,
        e.deltaMode,
        typeof window !== 'undefined' ? window.innerHeight : 800
      );

      const curP = (window._isTransitActive && window._warpProgress !== undefined)
        ? window._warpProgress
        : (window._currentProgress !== undefined ? window._currentProgress : (scroll?.offset || 0));
      const inHubZone = !window._isTransitActive && !window._isAutoTourActive && curP < 0.018;
      const inSentaientZone = !window._isTransitActive && !window._isAutoTourActive && curP >= 0.968 && curP <= 0.996;

      if (inHubZone || inSentaientZone) {
        e.preventDefault();
        if (window._isWorldActionActive) {
          clearActiveWorldPause();
        }
        const zoomDelta = e.ctrlKey ? -normalizedDelta : normalizedDelta;
        if (Math.abs(zoomDelta) < 0.5) return;

        const now = performance.now();
        const zoom = window._toroidalZoom || (window._toroidalZoom = {
          mode: null,
          target: 0,
          current: 0,
          overscrollDown: 0,
          overscrollUp: 0,
          lastWheelTs: 0,
        });
        const desiredMode = inHubZone ? 'hub' : 'sentaient';
        if (zoom.mode !== desiredMode) {
          if (desiredMode === 'hub') {
            const zVal = typeof window._cameraWorldZ === 'number' ? window._cameraWorldZ : HUB_CAMERA_Z;
            const initNorm = zVal <= HUB_CAMERA_Z
              ? Math.min(1, (HUB_CAMERA_Z - zVal) / HUB_ZOOM_RANGE_Z)
              : -Math.min(0.12, (zVal - HUB_CAMERA_Z) / (55 / 0.12));
            const matchedP = mapHubCameraZToProgress(zVal);
            zoom.mode = 'hub';
            zoom.current = initNorm;
            zoom.target = initNorm;
            syncScrollProgress(matchedP);
            releaseProgrammaticScroll();
            window._currentProgress = matchedP;
            window._currentStationIndex = 0;
          } else {
            const zVal = typeof window._cameraWorldZ === 'number' ? window._cameraWorldZ : -60450;
            const initNorm = zVal <= -60450
              ? Math.min(1, (-60450 - zVal) / 1070)
              : -Math.min(0.12, (zVal - (-60450)) / (180 / 0.12));
            zoom.mode = 'sentaient';
            zoom.current = initNorm;
            zoom.target = initNorm;
            const sentaientP = STATIONS[STATIONS.length - 1].p;
            syncScrollProgress(sentaientP);
            releaseProgrammaticScroll();
            window._currentProgress = sentaientP;
            window._currentStationIndex = STATIONS.length - 1;
          }
          zoom.overscrollDown = 0;
          zoom.overscrollUp = 0;
        }

        if (now - zoom.lastWheelTs > 500) {
          zoom.overscrollDown = 0;
          zoom.overscrollUp = 0;
        }
        zoom.lastWheelTs = now;

        const sensitivity = e.ctrlKey ? 0.0045 : 0.00145;
        zoom.target = Math.max(-0.12, Math.min(1.0, zoom.target + zoomDelta * sensitivity));

        if (!e.ctrlKey) {
          if (zoom.target < 0.995 || zoomDelta <= 0) {
            zoom.overscrollDown = 0;
          }
          if (zoom.target > -0.115 || zoomDelta >= 0) {
            zoom.overscrollUp = 0;
          }

          if (desiredMode === 'hub' && zoom.target >= 0.995 && zoomDelta > 0) {
            zoom.overscrollDown += zoomDelta;
            if (zoom.overscrollDown > 220) {
              const liveZ = typeof window._cameraWorldZ === 'number' ? window._cameraWorldZ : 705;
              const seamlessStartP = Math.max(TOROIDAL_SHOWCASE_P, mapHubCameraZToProgress(liveZ));
              window._currentProgress = seamlessStartP;
              syncScrollProgress(seamlessStartP);
              resetToroidalZoom();
              flyFromToroidalToMindWave();
            }
          } else if (desiredMode === 'sentaient' && zoom.target <= -0.115 && zoomDelta < 0) {
            zoom.overscrollUp += -zoomDelta;
            if (zoom.overscrollUp > 220) {
              resetToroidalZoom();
              goToStation(STATIONS.length - 2);
            }
          } else if (desiredMode === 'sentaient' && zoom.target >= 0.995 && zoomDelta > 0) {
            zoom.overscrollDown += zoomDelta;
            if (zoom.overscrollDown > 220) {
              resetToroidalZoom();
              goToStation(0);
            }
          }
        }
        return;
      }

      if (Math.abs(normalizedDelta) < 12) return;
      e.preventDefault();
      const now = performance.now();
      if (now - lastWheelTime < 320) return;
      lastWheelTime = now;
      if (window._stepStation) window._stepStation(normalizedDelta > 0 ? 1 : -1);
    };

    const onTouchStart = (e) => {
      if (!e.touches || e.touches.length !== 1) {
        touchState = null;
        return;
      }
      if (isInteractiveOrScrollableTarget(e.target)) {
        touchState = { blocked: true };
        return;
      }
      const touch = e.touches[0];
      touchState = {
        startX: touch.clientX,
        startY: touch.clientY,
        lockedAxis: null,
        blocked: false,
        ts: performance.now(),
      };
    };

    const onTouchMove = (e) => {
      if (!touchState || touchState.blocked) return;
      if (!e.touches || e.touches.length !== 1) {
        touchState.blocked = true;
        return;
      }
      const touch = e.touches[0];
      if (!touchState.lockedAxis) {
        touchState.lockedAxis = resolveTouchAxis(
          touchState.startX,
          touchState.startY,
          touch.clientX,
          touch.clientY,
          8
        );
      }
      if (touchState.lockedAxis === 'y' && e.cancelable) {
        e.preventDefault();
      }
    };

    const onTouchEnd = (e) => {
      const state = touchState;
      touchState = null;
      if (!state || state.blocked) return;
      if (!e.changedTouches || e.changedTouches.length < 1) return;

      const touch = e.changedTouches[0];
      const dir = resolveTouchSwipeDirection(
        state.startY,
        touch.clientY,
        state.startX,
        touch.clientX,
        32
      );
      if (dir === 0) return;

      const now = performance.now();
      if (now - lastTouchStepTime < 320) return;
      if (window._isTransitActive || window._isWorldActionActive) return;

      lastTouchStepTime = now;

      const curP = window._currentProgress !== undefined ? window._currentProgress : (scroll?.offset || 0);
      if (curP < 0.022 || curP >= 0.968) {
        resetToroidalZoom();
      }

      if (window._stepStation) {
        window._stepStation(dir);
      }
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new CustomEvent('sentaient:touch-step', { detail: { direction: dir } }));
      }
    };

    const onTouchCancel = () => {
      touchState = null;
    };

    const onScroll = () => {
      if (!window._isProgrammaticScroll) {
        if (window._warpProgress !== undefined) {
          window._warpProgress = undefined;
          window._isTransitActive = false;
          if (activeAnimId) {
            cancelAnimationFrame(activeAnimId);
            activeAnimId = null;
          }
        }
      }
    };

    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (['ArrowDown', 'KeyS', 'PageDown'].includes(e.code)) {
        e.preventDefault();
        if (window._stepStation) window._stepStation(1);
      } else if (['ArrowUp', 'KeyW', 'PageUp'].includes(e.code)) {
        e.preventDefault();
        if (window._stepStation) window._stepStation(-1);
      }
    };
    const el = scroll?.el || window;
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchCancel, { passive: true });
    if (scroll?.el) {
      scroll.el.addEventListener('scroll', onScroll, { passive: true });
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchCancel);
      if (scroll?.el) {
        scroll.el.removeEventListener('scroll', onScroll);
        scroll.el.style.overscrollBehavior = prevOverscroll;
        scroll.el.style.touchAction = prevTouchAction;
      }
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [scroll]);
};
