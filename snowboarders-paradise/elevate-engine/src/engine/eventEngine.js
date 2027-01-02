// Pure Extreme Pro Events & Ghost Racing Recorder (Zero DOM/Three deps — Node-safe)
// Supports: FREERIDE, EXTREME_RUN (slalom gates + countdown), SUPERPIPE_JAM (Aspen pipe timer + crowd hype).

export const EVENT_MODES = {
  FREERIDE: {
    id: 'FREERIDE',
    label: 'FREERIDE',
    shortLabel: 'EVENT',
    timeLimit: 0,
  },
  EXTREME_RUN: {
    id: 'EXTREME_RUN',
    label: 'EXTREME RUN',
    shortLabel: 'EXTREME',
    timeLimit: 75,
  },
  SUPERPIPE_JAM: {
    id: 'SUPERPIPE_JAM',
    label: 'SUPERPIPE JAM',
    shortLabel: 'PIPE JAM',
    timeLimit: 60,
  },
  AVALANCHE: {
    id: 'AVALANCHE',
    label: 'AVALANCHE ESCAPE',
    shortLabel: 'AVALANCHE',
    timeLimit: 90,
  },
};

export const EVENT_ORDER = ['FREERIDE', 'EXTREME_RUN', 'SUPERPIPE_JAM', 'AVALANCHE'];

export const EXTREME_GATES = [
  { id: 1, x: -4, z: 760, radius: 13 },
  { id: 2, x: 10, z: 500, radius: 13 },
  { id: 3, x: -12, z: 220, radius: 13 },
  { id: 4, x: 8, z: -80, radius: 13 },
  { id: 5, x: -10, z: -400, radius: 13 },
  { id: 6, x: 0, z: -720, radius: 13 },
];

export function getNextEventMode(currentId = 'FREERIDE') {
  const idx = EVENT_ORDER.indexOf(String(currentId || 'FREERIDE').toUpperCase());
  return EVENT_ORDER[(idx + 1) % EVENT_ORDER.length];
}

export function createEventState(mode = 'FREERIDE') {
  const m = EVENT_MODES[String(mode || 'FREERIDE').toUpperCase()] ? String(mode).toUpperCase() : 'FREERIDE';
  return {
    mode: m,
    active: false,
    timeLeft: 0,
    elapsed: 0,
    gateIndex: 0,
    gatesPassed: 0,
    totalGates: m === 'EXTREME_RUN' ? EXTREME_GATES.length : 0,
    runScore: 0,
    bestTrick: 0,
    crowdHype: 0,
    finished: false,
    summary: null,
  };
}

export function startEvent(mode = 'EXTREME_RUN') {
  const m = EVENT_MODES[String(mode || '').toUpperCase()] ? String(mode).toUpperCase() : 'FREERIDE';
  if (m === 'FREERIDE') return createEventState('FREERIDE');
  return {
    mode: m,
    active: true,
    timeLeft: EVENT_MODES[m].timeLimit,
    elapsed: 0,
    gateIndex: 0,
    gatesPassed: 0,
    totalGates: m === 'EXTREME_RUN' ? EXTREME_GATES.length : 0,
    runScore: 0,
    bestTrick: 0,
    crowdHype: 0,
    finished: false,
    summary: null,
  };
}

export function stepEvent(state, playerPos, scoreDelta = 0, dtRaw = 0.016, trickPoints = 0) {
  if (!state || !state.active || state.finished) {
    return { state, event: null };
  }
  const dt = Math.max(0, Math.min(0.2, dtRaw));
  const next = { ...state };
  let ev = null;

  next.elapsed = +(next.elapsed + dt).toFixed(4);
  next.timeLeft = Math.max(0, +(next.timeLeft - dt).toFixed(4));

  const delta = Math.max(0, Math.round(scoreDelta || 0));
  if (delta > 0) {
    const hypeBoost = next.mode === 'SUPERPIPE_JAM' && next.crowdHype >= 60 ? 1.5 : 1.0;
    next.runScore += Math.round(delta * hypeBoost);
    next.crowdHype = Math.min(100, +(next.crowdHype + Math.min(28, delta / 35)).toFixed(1));
  } else {
    next.crowdHype = Math.max(0, +(next.crowdHype - dt * 2.5).toFixed(1));
  }
  if (trickPoints > next.bestTrick) next.bestTrick = Math.round(trickPoints);

  if (next.mode === 'EXTREME_RUN' && playerPos) {
    const g = EXTREME_GATES[next.gateIndex];
    if (g) {
      const dist = Math.hypot(playerPos.x - g.x, playerPos.z - g.z);
      const passedBy = playerPos.z < g.z - 8;
      if (dist <= g.radius || (passedBy && Math.abs(playerPos.x - g.x) <= g.radius)) {
        next.gatesPassed += 1;
        next.gateIndex += 1;
        next.runScore += 500;
        next.crowdHype = Math.min(100, next.crowdHype + 20);
        ev = { type: 'GATE_PASS', gateNum: g.id, bonus: 500 };
      } else if (passedBy) {
        // Missed gate — advance marker so rider keeps flowing downhill
        next.gateIndex += 1;
        ev = { type: 'GATE_MISS', gateNum: g.id };
      }
    }

    if (next.gateIndex >= EXTREME_GATES.length || playerPos.z <= -730) {
      const timeBonus = Math.round(next.timeLeft * 35);
      next.runScore += timeBonus;
      next.finished = true;
      next.active = false;
      next.summary = {
        mode: next.mode,
        finalScore: next.runScore,
        timeBonus,
        gatesPassed: next.gatesPassed,
        totalGates: next.totalGates,
        bestTrick: next.bestTrick,
        elapsed: next.elapsed,
      };
      ev = { type: 'EVENT_FINISH', finalScore: next.runScore, timeBonus, gatesPassed: next.gatesPassed };
      return { state: next, event: ev };
    }
  }

  if (next.timeLeft <= 0) {
    next.finished = true;
    next.active = false;
    next.summary = {
      mode: next.mode,
      finalScore: next.runScore,
      timeBonus: 0,
      gatesPassed: next.gatesPassed,
      totalGates: next.totalGates,
      bestTrick: next.bestTrick,
      elapsed: next.elapsed,
    };
    ev = { type: 'EVENT_FINISH', finalScore: next.runScore, timeBonus: 0, gatesPassed: next.gatesPassed };
  }

  return { state: next, event: ev };
}

export function createGhostRecorder(sampleInterval = 0.1) {
  const interval = Math.max(0.03, sampleInterval);
  const maxFrames = 900;
  let frames = [];
  let lastT = -Infinity;

  function reset() {
    frames = [];
    lastT = -Infinity;
  }

  function sample(elapsed, pose) {
    if (!pose || frames.length >= maxFrames) return false;
    if (elapsed - lastT < interval && frames.length > 0) return false;
    lastT = elapsed;
    frames.push({
      t: +elapsed.toFixed(3),
      x: +pose.x.toFixed(2),
      y: +pose.y.toFixed(2),
      z: +pose.z.toFixed(2),
      heading: +(pose.heading || Math.PI).toFixed(3),
      pitch: +(pose.pitch || 0).toFixed(3),
    });
    return true;
  }

  function getFrames() {
    return frames.slice();
  }

  function evaluateAt(list, t) {
    if (!Array.isArray(list) || list.length === 0) return null;
    if (list.length === 1 || t <= list[0].t) return { ...list[0] };
    const last = list[list.length - 1];
    if (t >= last.t) return { ...last };
    for (let i = 0; i < list.length - 1; i++) {
      const a = list[i];
      const b = list[i + 1];
      if (t >= a.t && t <= b.t) {
        const span = Math.max(0.0001, b.t - a.t);
        const f = (t - a.t) / span;
        return {
          t,
          x: a.x + (b.x - a.x) * f,
          y: a.y + (b.y - a.y) * f,
          z: a.z + (b.z - a.z) * f,
          heading: a.heading + (b.heading - a.heading) * f,
          pitch: a.pitch + (b.pitch - a.pitch) * f,
        };
      }
    }
    return { ...last };
  }

  return { reset, sample, getFrames, evaluateAt };
}
