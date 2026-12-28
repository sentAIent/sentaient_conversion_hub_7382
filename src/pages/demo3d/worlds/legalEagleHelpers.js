// Pure state-machine helpers for Legal Eagle's Contract Evaluation & Creation 3D animations.

const clamp01 = (v) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0);

const smoothstep = (edge0, edge1, x) => {
  const t = clamp01((x - edge0) / Math.max(1e-6, edge1 - edge0));
  return t * t * (3 - 2 * t);
};

const easeOutCubic = (t) => {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
};

const easeOutBack = (t) => {
  const c = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
};

const normalizePhase = (phase) => {
  if (!Number.isFinite(phase)) return 0;
  const wrapped = phase % 1;
  return wrapped < 0 ? wrapped + 1 : wrapped;
};

export const EVAL_CLAUSES_META = Object.freeze([
  { id: 'c1', label: '§1  SCOPE OF SERVICES', initialStatus: 'pass', rowY: 50 },
  { id: 'c2', label: '§2  INDEMNIFICATION', initialStatus: 'risk', rowY: 16 },
  { id: 'c3', label: '§3  IP OWNERSHIP', initialStatus: 'pass', rowY: -18 },
  { id: 'c4', label: '§4  LIABILITY CAP', initialStatus: 'warn', rowY: -52 },
  { id: 'c5', label: '§5  TERMINATION', initialStatus: 'pass', rowY: -86 },
]);

export const CREATE_CLAUSES_META = Object.freeze([
  { id: 'd1', label: 'PARTIES & EFFECTIVE DATE', rowY: 54 },
  { id: 'd2', label: 'PAYMENT TERMS', rowY: 22 },
  { id: 'd3', label: 'IP ASSIGNMENT', rowY: -10 },
  { id: 'd4', label: 'CONFIDENTIALITY', rowY: -42 },
  { id: 'd5', label: 'GOVERNING LAW', rowY: -74 },
]);

const STATUS_COLORS = Object.freeze({
  pending: '#38bdf8',
  scanning: '#67e8f9',
  pass: '#10b981',
  risk: '#f43f5e',
  warn: '#f59e0b',
});

export function computeEvaluationPhaseState(rawPhase) {
  const p = normalizePhase(rawPhase);

  let stage = 'scanning';
  if (p >= 0.88) stage = 'archiving';
  else if (p >= 0.79) stage = 'approved';
  else if (p >= 0.68) stage = 'remediating';
  else if (p >= 0.42) stage = 'flagging';

  const entryFade = smoothstep(0.0, 0.08, p);
  const exitFade = 1 - smoothstep(0.90, 0.99, p);
  const docOpacity = clamp01(entryFade * exitFade);

  const entryLift = (1 - easeOutCubic(p / 0.09)) * -18;
  const exitLift = smoothstep(0.88, 1.0, p) * 26;
  const docOffsetY = entryLift + exitLift;

  const scanProgress = p < 0.42 ? clamp01(p / 0.40) : 1;
  const remediationProgress = smoothstep(0.68, 0.80, p);
  const pulseWave = 0.5 + 0.5 * Math.sin(p * Math.PI * 22);

  const clauseStates = EVAL_CLAUSES_META.map((clause, index) => {
    const threshold = 0.14 + index * 0.19;
    const isScanned = scanProgress >= threshold;
    const isActiveScan = p < 0.42 && Math.abs(scanProgress - threshold) < 0.09;

    if (!isScanned) {
      return {
        index,
        status: 'pending',
        color: STATUS_COLORS.pending,
        opacity: isActiveScan ? 0.55 : 0.14,
        pulse: isActiveScan ? 0.6 : 0,
        remediated: false,
      };
    }

    if (clause.initialStatus === 'pass') {
      return {
        index,
        status: 'pass',
        color: STATUS_COLORS.pass,
        opacity: 0.42,
        pulse: 0,
        remediated: false,
      };
    }

    // Risk or warning clause transitions to remediated emerald
    if (remediationProgress >= 0.99) {
      return {
        index,
        status: 'pass',
        color: STATUS_COLORS.pass,
        opacity: 0.5,
        pulse: 0,
        remediated: true,
      };
    }

    if (stage === 'remediating') {
      return {
        index,
        status: 'remediating',
        color: remediationProgress > 0.5 ? STATUS_COLORS.pass : STATUS_COLORS[clause.initialStatus],
        opacity: 0.52 + (1 - remediationProgress) * 0.25,
        pulse: (1 - remediationProgress) * pulseWave,
        remediated: remediationProgress > 0.5,
      };
    }

    const isFlagging = stage === 'flagging';
    return {
      index,
      status: clause.initialStatus,
      color: STATUS_COLORS[clause.initialStatus],
      opacity: isFlagging ? 0.56 + pulseWave * 0.34 : 0.62,
      pulse: isFlagging ? pulseWave : 0.4,
      remediated: false,
    };
  });

  // Gauge builds to 72% during initial scan & flagging, then resolves to 100% upon remediation
  const gaugeProgress =
    p < 0.42
      ? clamp01((p / 0.40) * 0.72)
      : p < 0.68
        ? 0.72
        : clamp01(0.72 + remediationProgress * 0.28);

  const sealT = clamp01((p - 0.78) / 0.10);
  const sealOpacity = clamp01(smoothstep(0.78, 0.83, p) * exitFade);
  const sealScale = sealT > 0 ? Math.max(0.01, easeOutBack(sealT)) : 0.01;
  const sealRingT = clamp01((p - 0.79) / 0.12);
  const sealRingScale = 0.75 + sealRingT * 1.45;
  const sealRingOpacity = sealRingT > 0 && sealRingT < 1 ? clamp01((1 - sealRingT) * 0.85 * exitFade) : 0;

  return {
    stage,
    scanProgress,
    docOpacity,
    docOffsetY,
    clauseStates,
    remediationProgress,
    gaugeProgress,
    sealOpacity,
    sealScale,
    sealRingScale,
    sealRingOpacity,
  };
}

export function computeCreationPhaseState(rawPhase) {
  const p = normalizePhase(rawPhase);

  let stage = 'blueprint';
  if (p >= 0.88) stage = 'dispatching';
  else if (p >= 0.77) stage = 'executed';
  else if (p >= 0.64) stage = 'signing';
  else if (p >= 0.16) stage = 'drafting';

  const entryFade = smoothstep(0.0, 0.08, p);
  const exitFade = 1 - smoothstep(0.90, 0.99, p);
  const docOpacity = clamp01(entryFade * exitFade);
  const frameOpacity = clamp01(smoothstep(0.0, 0.14, p) * exitFade);

  const entryLift = (1 - easeOutCubic(p / 0.10)) * -16;
  const exitLift = smoothstep(0.88, 1.0, p) * 28;
  const docOffsetY = entryLift + exitLift;

  const draftSpan = 0.64 - 0.16;
  const slotSpan = draftSpan / CREATE_CLAUSES_META.length;

  let stylusX = -68;
  let stylusY = CREATE_CLAUSES_META[0].rowY;
  let stylusVisible = false;

  const clauses = CREATE_CLAUSES_META.map((clause, index) => {
    const start = 0.16 + index * slotSpan;
    const localT = clamp01((p - start) / slotSpan);
    const flyProgress = easeOutCubic(clamp01(localT / 0.55));
    const revealProgress = clamp01((localT - 0.15) / 0.85);
    const active = p >= start && p < start + slotSpan;

    if (active) {
      stylusVisible = true;
      stylusX = -70 + revealProgress * 140;
      stylusY = clause.rowY;
    }

    return {
      index,
      rowY: clause.rowY,
      flyProgress,
      revealProgress,
      active,
    };
  });

  const signatureProgress = clamp01((p - 0.64) / 0.13);
  if (stage === 'signing') {
    stylusVisible = true;
    stylusX = -56 + signatureProgress * 112;
    stylusY = -102 + Math.sin(signatureProgress * Math.PI * 5) * 4;
  }

  const sealT = clamp01((p - 0.76) / 0.10);
  const sealOpacity = clamp01(smoothstep(0.76, 0.81, p) * exitFade);
  const sealScale = sealT > 0 ? Math.max(0.01, easeOutBack(sealT)) : 0.01;
  const sealRingT = clamp01((p - 0.77) / 0.12);
  const sealRingScale = 0.75 + sealRingT * 1.45;
  const sealRingOpacity = sealRingT > 0 && sealRingT < 1 ? clamp01((1 - sealRingT) * 0.85 * exitFade) : 0;

  return {
    stage,
    frameOpacity,
    docOpacity,
    docOffsetY,
    clauses,
    stylusX,
    stylusY,
    stylusVisible,
    signatureProgress,
    sealOpacity,
    sealScale,
    sealRingScale,
    sealRingOpacity,
  };
}
