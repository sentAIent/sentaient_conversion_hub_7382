// Full-factorial multivariate A/B experimentation engine for sentAIent Hub.
// Assigns orthogonal deterministic variants per visitor across:
//   1. Page Tint (10 variants: Off, Rainbow Cycle with varied start hue, 8 preset hex swatches)
//   2. Ring Rotation ('paused', 'cw', 'ccw')
//   3. Hub Background (11 variants: 5 animated modes x static/auto-cycle + void static)
//   4. Auto-Tour Pause Length (5 variants: 4s, 6s, 8s, 12s, 16s)
// Zero internal imports to prevent circular dependencies.

export const AB_EXPERIMENT_VERSION = 'v1';
export const AB_ASSIGNMENT_STORAGE_KEY = 'sentaient_ab_assignment_v1';
export const AB_VISITOR_ID_STORAGE_KEY = 'sentaient_analytics_visitor_id';

export const AB_TINT_VARIANTS = Object.freeze([
  Object.freeze({ id: 'off', label: 'No Tint (Off)', enabled: false, rainbow: true, color: '#60A9FF' }),
  Object.freeze({ id: 'rainbow', label: 'Rainbow Cycle', enabled: true, rainbow: true, color: '#60A9FF' }),
  Object.freeze({ id: '#60A9FF', label: 'sentAIent Blue', enabled: true, rainbow: false, color: '#60A9FF' }),
  Object.freeze({ id: '#A855F7', label: 'Electric Purple', enabled: true, rainbow: false, color: '#A855F7' }),
  Object.freeze({ id: '#D8B4FE', label: 'Soft Lavender', enabled: true, rainbow: false, color: '#D8B4FE' }),
  Object.freeze({ id: '#00E5FF', label: 'Cyber Cyan', enabled: true, rainbow: false, color: '#00E5FF' }),
  Object.freeze({ id: '#10B981', label: 'Emerald', enabled: true, rainbow: false, color: '#10B981' }),
  Object.freeze({ id: '#FF5E1A', label: 'Solar Orange', enabled: true, rainbow: false, color: '#FF5E1A' }),
  Object.freeze({ id: '#FB7185', label: 'Coral Rose', enabled: true, rainbow: false, color: '#FB7185' }),
  Object.freeze({ id: '#FFD700', label: 'Pure Gold', enabled: true, rainbow: false, color: '#FFD700' }),
]);

export const AB_RAINBOW_START_HUES = Object.freeze([0, 35, 55, 150, 185, 212.5, 270, 330]);

export const AB_RING_VARIANTS = Object.freeze(['paused', 'cw', 'ccw']);

export const AB_RING_LABELS = Object.freeze({
  paused: 'Paused (Fixed)',
  cw: 'Clockwise',
  ccw: 'Counterclockwise',
});

export const AB_BACKGROUND_VARIANTS = Object.freeze([
  Object.freeze({ id: 'warp:static', mode: 'warp', autoScroll: false, label: 'Warp (Static)' }),
  Object.freeze({ id: 'warp:cycle', mode: 'warp', autoScroll: true, label: 'Warp (Auto-Cycle)' }),
  Object.freeze({ id: 'vortex:static', mode: 'vortex', autoScroll: false, label: 'Vortex (Static)' }),
  Object.freeze({ id: 'vortex:cycle', mode: 'vortex', autoScroll: true, label: 'Vortex (Auto-Cycle)' }),
  Object.freeze({ id: 'nebula:static', mode: 'nebula', autoScroll: false, label: 'Nebula (Static)' }),
  Object.freeze({ id: 'nebula:cycle', mode: 'nebula', autoScroll: true, label: 'Nebula (Auto-Cycle)' }),
  Object.freeze({ id: 'prism:static', mode: 'prism', autoScroll: false, label: 'Prism (Static)' }),
  Object.freeze({ id: 'prism:cycle', mode: 'prism', autoScroll: true, label: 'Prism (Auto-Cycle)' }),
  Object.freeze({ id: 'plasma:static', mode: 'plasma', autoScroll: false, label: 'Plasma (Static)' }),
  Object.freeze({ id: 'plasma:cycle', mode: 'plasma', autoScroll: true, label: 'Plasma (Auto-Cycle)' }),
  Object.freeze({ id: 'void:static', mode: 'void', autoScroll: false, label: 'Void (Static)' }),
]);

export const AB_BACKGROUND_MODE_LABELS = Object.freeze({
  warp: 'Warp',
  vortex: 'Vortex',
  nebula: 'Nebula',
  prism: 'Prism',
  plasma: 'Plasma',
  void: 'Void',
});

export const AB_AUTO_TOUR_PAUSE_VARIANTS = Object.freeze([4, 6, 8, 12, 16]);

const VALID_TINT_MAP = new Map(AB_TINT_VARIANTS.map((v) => [v.id.toLowerCase(), v]));
const VALID_RING_SET = new Set(AB_RING_VARIANTS);
const VALID_BG_MODE_SET = new Set(AB_BACKGROUND_VARIANTS.map((v) => v.mode));
const VALID_BG_VARIANT_MAP = new Map(AB_BACKGROUND_VARIANTS.map((v) => [v.id, v]));
const VALID_TOUR_PAUSE_SET = new Set(AB_AUTO_TOUR_PAUSE_VARIANTS);

export function fnv1aHash(str) {
  let hash = 0x811c9dc5;
  const input = String(str ?? '');
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function pickByHash(seed, salt, list) {
  if (!Array.isArray(list) || list.length === 0) return null;
  const idx = fnv1aHash(`${seed}::${salt}`) % list.length;
  return list[idx];
}

export function assignAbVariantsForVisitor(visitorId = 'ssr_default') {
  const seed = String(visitorId || 'ssr_default');
  const tintObj = pickByHash(seed, 'tint_v1', AB_TINT_VARIANTS);
  const rainbowStartHue = pickByHash(seed, 'rainbow_hue_v1', AB_RAINBOW_START_HUES);
  const ringRotation = pickByHash(seed, 'ring_v1', AB_RING_VARIANTS);
  const bgObj = pickByHash(seed, 'bg_v1', AB_BACKGROUND_VARIANTS);
  const autoTourPauseSeconds = pickByHash(seed, 'tour_pause_v1', AB_AUTO_TOUR_PAUSE_VARIANTS);

  return {
    version: AB_EXPERIMENT_VERSION,
    visitorId: seed,
    tint: tintObj.id,
    tintLabel: tintObj.label,
    rainbowStartHue,
    ringRotation,
    backgroundMode: bgObj.mode,
    backgroundAutoScroll: bgObj.autoScroll,
    backgroundVariant: bgObj.id,
    backgroundLabel: bgObj.label,
    autoTourPauseSeconds,
    comboKey: `${tintObj.id} | ${ringRotation} | ${bgObj.id}`,
    assignedAt: new Date().toISOString(),
  };
}

function getOrCreateVisitorIdSafe() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return 'ssr_default';
  }
  try {
    let vid = window.localStorage.getItem(AB_VISITOR_ID_STORAGE_KEY);
    if (!vid) {
      vid = 'v_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
      window.localStorage.setItem(AB_VISITOR_ID_STORAGE_KEY, vid);
    }
    return vid;
  } catch {
    return 'v_temp_' + Date.now().toString(36);
  }
}

function applyQaOverrides(baseAssignment) {
  if (typeof window === 'undefined' || !window.location?.search) {
    return { assignment: baseAssignment, overridden: false, resetRequested: false };
  }
  try {
    const params = new URLSearchParams(window.location.search);
    const resetRequested = params.get('ab_reset') === '1';
    const next = { ...baseAssignment };
    let overridden = false;

    const tintParam = params.get('ab_tint');
    if (tintParam) {
      const normalized = tintParam.startsWith('#') ? tintParam : (VALID_TINT_MAP.has(`#${tintParam.toLowerCase()}`) ? `#${tintParam}` : tintParam);
      const matched = VALID_TINT_MAP.get(normalized.toLowerCase());
      if (matched) {
        next.tint = matched.id;
        next.tintLabel = matched.label;
        overridden = true;
      }
    }

    const ringParam = params.get('ab_ring')?.toLowerCase();
    if (ringParam && VALID_RING_SET.has(ringParam)) {
      next.ringRotation = ringParam;
      overridden = true;
    }

    const bgParam = params.get('ab_bg')?.toLowerCase();
    const bgCycleParam = params.get('ab_bg_cycle');
    if (bgParam && VALID_BG_MODE_SET.has(bgParam)) {
      const wantCycle = bgParam === 'void'
        ? false
        : (bgCycleParam === '1' ? true : (bgCycleParam === '0' ? false : next.backgroundAutoScroll));
      const matchedBg = VALID_BG_VARIANT_MAP.get(`${bgParam}:${wantCycle ? 'cycle' : 'static'}`);
      if (matchedBg) {
        next.backgroundMode = matchedBg.mode;
        next.backgroundAutoScroll = matchedBg.autoScroll;
        next.backgroundVariant = matchedBg.id;
        next.backgroundLabel = matchedBg.label;
        overridden = true;
      }
    } else if (bgCycleParam === '0' || bgCycleParam === '1') {
      const wantCycle = next.backgroundMode === 'void' ? false : bgCycleParam === '1';
      const matchedBg = VALID_BG_VARIANT_MAP.get(`${next.backgroundMode}:${wantCycle ? 'cycle' : 'static'}`);
      if (matchedBg) {
        next.backgroundAutoScroll = matchedBg.autoScroll;
        next.backgroundVariant = matchedBg.id;
        next.backgroundLabel = matchedBg.label;
        overridden = true;
      }
    }

    const tourSecParam = Number(params.get('ab_tour_sec'));
    if (Number.isFinite(tourSecParam) && VALID_TOUR_PAUSE_SET.has(tourSecParam)) {
      next.autoTourPauseSeconds = tourSecParam;
      overridden = true;
    }

    if (overridden) {
      next.comboKey = `${next.tint} | ${next.ringRotation} | ${next.backgroundVariant}`;
      next.assignedAt = new Date().toISOString();
    }
    return { assignment: next, overridden, resetRequested };
  } catch {
    return { assignment: baseAssignment, overridden: false, resetRequested: false };
  }
}

export function getOrCreateAbAssignment() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return assignAbVariantsForVisitor('ssr_default');
  }
  const visitorId = getOrCreateVisitorIdSafe();
  let cached = null;
  try {
    const raw = window.localStorage.getItem(AB_ASSIGNMENT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        parsed.version === AB_EXPERIMENT_VERSION &&
        parsed.visitorId === visitorId &&
        VALID_TINT_MAP.has(String(parsed.tint || '').toLowerCase()) &&
        VALID_RING_SET.has(parsed.ringRotation) &&
        VALID_BG_VARIANT_MAP.has(parsed.backgroundVariant) &&
        VALID_TOUR_PAUSE_SET.has(Number(parsed.autoTourPauseSeconds))
      ) {
        cached = parsed;
      }
    }
  } catch {
    cached = null;
  }

  const qa = applyQaOverrides(cached || assignAbVariantsForVisitor(visitorId));
  let finalAssignment = qa.assignment;

  if (qa.resetRequested) {
    const fresh = assignAbVariantsForVisitor(visitorId);
    finalAssignment = applyQaOverrides(fresh).assignment;
  }

  if (!cached || qa.overridden || qa.resetRequested) {
    try {
      window.localStorage.setItem(AB_ASSIGNMENT_STORAGE_KEY, JSON.stringify(finalAssignment));
    } catch {
      // ignore storage quota restrictions
    }
  }

  return finalAssignment;
}

export function resolveExperimentPageTint(assignment, schemaVersion = 2) {
  const tintId = String(assignment?.tint || 'off').toLowerCase();
  const variant = VALID_TINT_MAP.get(tintId) || AB_TINT_VARIANTS[0];
  return {
    enabled: Boolean(variant.enabled),
    color: variant.color,
    rainbow: Boolean(variant.rainbow),
    intensity: 1.0,
    mode: 'color',
    version: schemaVersion,
  };
}

function getConfidenceLabel(sessionCount) {
  if (sessionCount >= 30) return 'High';
  if (sessionCount >= 10) return 'Medium';
  return 'Low';
}

function computeCompositeScore({ avgEngagementScore, avgSecondsOnSite, keepRatePct, avgIntentScore }) {
  return Math.round(
    avgEngagementScore * 0.45 +
    Math.min(100, (avgSecondsOnSite / 180) * 100) * 0.25 +
    keepRatePct * 0.2 +
    avgIntentScore * 0.1
  );
}

function buildFactorRows(map, isTourFactor = false) {
  const rows = [];
  for (const [key, bucket] of map.entries()) {
    const count = bucket.sessionIds.size;
    const avgSecondsOnSite = count > 0 ? Math.round(bucket.totalSeconds / count) : 0;
    const avgEngagementScore = count > 0 ? Math.round(bucket.totalEngagement / count) : 0;
    const avgIntentScore = count > 0 ? Math.round(bucket.totalIntent / count) : 0;
    const overriddenCount = bucket.overriddenSessions.size;
    const keepRatePct = count > 0 ? Math.round(((count - overriddenCount) / count) * 100) : 100;
    const avgCsat = bucket.feedbackCount > 0
      ? Number((bucket.feedbackSum / bucket.feedbackCount).toFixed(1))
      : null;

    const row = {
      key,
      label: bucket.label || key,
      sessions: count,
      avgSecondsOnSite,
      avgEngagementScore,
      avgIntentScore,
      overrideCount: overriddenCount,
      keepRatePct,
      avgCsat,
      feedbackCount: bucket.feedbackCount,
      compositeScore: computeCompositeScore({
        avgEngagementScore,
        avgSecondsOnSite,
        keepRatePct,
        avgIntentScore,
      }),
      confidence: getConfidenceLabel(count),
      isLeader: false,
    };

    if (isTourFactor) {
      const tourStarts = bucket.tourStarts;
      const tourCompletions = bucket.tourCompletions;
      row.tourStarts = tourStarts;
      row.tourCompletions = tourCompletions;
      row.completionRatePct = tourStarts > 0 ? Math.round((tourCompletions / tourStarts) * 100) : 0;
      row.avgWorldsViewed = bucket.tourRunsEnded > 0
        ? Number((bucket.totalWorldsViewed / bucket.tourRunsEnded).toFixed(1))
        : 0;
      row.manualSkips = bucket.manualSkips;
      row.pauses = bucket.pauses;
      row.avgAdjustedSeconds = bucket.adjustedCount > 0
        ? Number((bucket.adjustedTotalSeconds / bucket.adjustedCount).toFixed(1))
        : null;
    }

    rows.push(row);
  }

  rows.sort((a, b) => {
    if (b.compositeScore !== a.compositeScore) return b.compositeScore - a.compositeScore;
    if (b.sessions !== a.sessions) return b.sessions - a.sessions;
    return String(a.key).localeCompare(String(b.key));
  });

  if (rows.length > 0 && rows[0].sessions > 0) {
    rows[0].isLeader = true;
  }

  return rows;
}

function getOrCreateBucket(map, key, label) {
  let bucket = map.get(key);
  if (!bucket) {
    bucket = {
      label: label || key,
      sessionIds: new Set(),
      overriddenSessions: new Set(),
      totalSeconds: 0,
      totalEngagement: 0,
      totalIntent: 0,
      feedbackCount: 0,
      feedbackSum: 0,
      tourStarts: 0,
      tourCompletions: 0,
      tourRunsEnded: 0,
      totalWorldsViewed: 0,
      manualSkips: 0,
      pauses: 0,
      adjustedCount: 0,
      adjustedTotalSeconds: 0,
    };
    map.set(key, bucket);
  }
  return bucket;
}

export function aggregateAbExperiments(sessions = [], abEvents = [], feedback = []) {
  const byTint = new Map();
  const byRingRotation = new Map();
  const byBackgroundMode = new Map();
  const byBackgroundFlow = new Map();
  const byBackgroundVariant = new Map();
  const byAutoTourPause = new Map();
  const byCombo = new Map();

  const sessionExpMap = new Map();
  let totalExperimentSessions = 0;

  for (const s of Array.isArray(sessions) ? sessions : []) {
    const exp = s?.behavioral?.experiments || s?.experiments;
    if (!exp || !s?.sessionId) continue;

    totalExperimentSessions += 1;
    sessionExpMap.set(s.sessionId, exp);

    const dur = Math.max(0, Number(s.totalDurationSeconds) || 0);
    const eng = Math.max(0, Number(s.engagementScore) || 0);
    const intent = Math.max(0, Number(s.behavioral?.intentScore) || 20);

    const tintKey = String(exp.tint || 'off');
    const tintLabel = exp.tintLabel || VALID_TINT_MAP.get(tintKey.toLowerCase())?.label || tintKey;
    const ringKey = String(exp.ringRotation || 'paused');
    const ringLabel = AB_RING_LABELS[ringKey] || ringKey;
    const bgModeKey = String(exp.backgroundMode || 'warp');
    const bgModeLabel = AB_BACKGROUND_MODE_LABELS[bgModeKey] || bgModeKey;
    const bgFlowKey = exp.backgroundAutoScroll ? 'Auto-Cycle' : 'Static';
    const bgVarKey = String(exp.backgroundVariant || `${bgModeKey}:${exp.backgroundAutoScroll ? 'cycle' : 'static'}`);
    const bgVarLabel = exp.backgroundLabel || VALID_BG_VARIANT_MAP.get(bgVarKey)?.label || bgVarKey;
    const tourSec = Number(exp.autoTourPauseSeconds);
    const tourKey = Number.isFinite(tourSec) ? `${tourSec}s` : '8s';
    const tourLabel = Number.isFinite(tourSec) ? `${tourSec}s Pause` : '8s Pause';
    const comboKey = exp.comboKey || `${tintKey} | ${ringKey} | ${bgVarKey}`;

    const targets = [
      getOrCreateBucket(byTint, tintKey, tintLabel),
      getOrCreateBucket(byRingRotation, ringKey, ringLabel),
      getOrCreateBucket(byBackgroundMode, bgModeKey, bgModeLabel),
      getOrCreateBucket(byBackgroundFlow, bgFlowKey, bgFlowKey),
      getOrCreateBucket(byBackgroundVariant, bgVarKey, bgVarLabel),
      getOrCreateBucket(byAutoTourPause, tourKey, tourLabel),
      getOrCreateBucket(byCombo, comboKey, comboKey),
    ];

    for (const bucket of targets) {
      if (!bucket.sessionIds.has(s.sessionId)) {
        bucket.sessionIds.add(s.sessionId);
        bucket.totalSeconds += dur;
        bucket.totalEngagement += eng;
        bucket.totalIntent += intent;
      }
    }
  }

  // Attribute explicit user overrides & auto-tour telemetry events
  for (const rawEv of Array.isArray(abEvents) ? abEvents : []) {
    const ev = rawEv?.payload || rawEv;
    if (!ev) continue;
    const evType = rawEv?.event_type || ev.type;
    const sid = ev.sessionId || rawEv?.session_id;
    const exp = sessionExpMap.get(sid) || ev.experiments;
    if (!exp) continue;

    if (evType === 'experiment_override' && sid) {
      const factor = ev.factor;
      const tintKey = String(exp.tint || 'off');
      const ringKey = String(exp.ringRotation || 'paused');
      const bgModeKey = String(exp.backgroundMode || 'warp');
      const bgFlowKey = exp.backgroundAutoScroll ? 'Auto-Cycle' : 'Static';
      const bgVarKey = String(exp.backgroundVariant || `${bgModeKey}:${exp.backgroundAutoScroll ? 'cycle' : 'static'}`);
      const tourKey = `${Number(exp.autoTourPauseSeconds) || 8}s`;
      const comboKey = exp.comboKey || `${tintKey} | ${ringKey} | ${bgVarKey}`;

      if (factor === 'tint') {
        byTint.get(tintKey)?.overriddenSessions.add(sid);
        byCombo.get(comboKey)?.overriddenSessions.add(sid);
      } else if (factor === 'ringRotation') {
        byRingRotation.get(ringKey)?.overriddenSessions.add(sid);
        byCombo.get(comboKey)?.overriddenSessions.add(sid);
      } else if (factor === 'backgroundMode') {
        byBackgroundMode.get(bgModeKey)?.overriddenSessions.add(sid);
        byBackgroundVariant.get(bgVarKey)?.overriddenSessions.add(sid);
        byCombo.get(comboKey)?.overriddenSessions.add(sid);
      } else if (factor === 'backgroundAutoScroll') {
        byBackgroundFlow.get(bgFlowKey)?.overriddenSessions.add(sid);
        byBackgroundVariant.get(bgVarKey)?.overriddenSessions.add(sid);
        byCombo.get(comboKey)?.overriddenSessions.add(sid);
      } else if (factor === 'autoTourPauseSeconds') {
        byAutoTourPause.get(tourKey)?.overriddenSessions.add(sid);
      }
    } else if (evType === 'auto_tour_metric') {
      const assignedSec = Number(ev.assignedPauseSeconds ?? exp.autoTourPauseSeconds);
      const tourKey = Number.isFinite(assignedSec) ? `${assignedSec}s` : '8s';
      const bucket = getOrCreateBucket(byAutoTourPause, tourKey, `${Number.isFinite(assignedSec) ? assignedSec : 8}s Pause`);
      const name = ev.eventName;

      if (name === 'auto_tour_started') {
        bucket.tourStarts += 1;
      } else if (name === 'auto_tour_completed') {
        bucket.tourCompletions += 1;
        bucket.tourRunsEnded += 1;
        bucket.totalWorldsViewed += Math.max(0, Number(ev.worldsViewed) || 0);
      } else if (name === 'auto_tour_stopped') {
        bucket.tourRunsEnded += 1;
        bucket.totalWorldsViewed += Math.max(0, Number(ev.worldsViewed) || 0);
      } else if (name === 'auto_tour_manual_skip') {
        bucket.manualSkips += 1;
      } else if (name === 'auto_tour_paused') {
        bucket.pauses += 1;
      } else if (name === 'auto_tour_seconds_changed') {
        const toSec = Number(ev.toSeconds);
        if (Number.isFinite(toSec) && toSec > 0) {
          bucket.adjustedCount += 1;
          bucket.adjustedTotalSeconds += toSec;
        }
      }
    }
  }

  // Attribute CSAT feedback ratings back to session's assigned arms
  for (const fb of Array.isArray(feedback) ? feedback : []) {
    const sid = fb?.sessionId;
    const exp = sid ? sessionExpMap.get(sid) : null;
    const rating = Number(fb?.rating);
    if (!exp || !Number.isFinite(rating) || rating < 1 || rating > 5) continue;

    const tintKey = String(exp.tint || 'off');
    const ringKey = String(exp.ringRotation || 'paused');
    const bgModeKey = String(exp.backgroundMode || 'warp');
    const bgFlowKey = exp.backgroundAutoScroll ? 'Auto-Cycle' : 'Static';
    const bgVarKey = String(exp.backgroundVariant || `${bgModeKey}:${exp.backgroundAutoScroll ? 'cycle' : 'static'}`);
    const tourKey = `${Number(exp.autoTourPauseSeconds) || 8}s`;
    const comboKey = exp.comboKey || `${tintKey} | ${ringKey} | ${bgVarKey}`;

    const fbTargets = [
      byTint.get(tintKey),
      byRingRotation.get(ringKey),
      byBackgroundMode.get(bgModeKey),
      byBackgroundFlow.get(bgFlowKey),
      byBackgroundVariant.get(bgVarKey),
      byAutoTourPause.get(tourKey),
      byCombo.get(comboKey),
    ];

    for (const bucket of fbTargets) {
      if (bucket) {
        bucket.feedbackCount += 1;
        bucket.feedbackSum += rating;
      }
    }
  }

  const tintRows = buildFactorRows(byTint);
  const ringRows = buildFactorRows(byRingRotation);
  const bgModeRows = buildFactorRows(byBackgroundMode);
  const bgFlowRows = buildFactorRows(byBackgroundFlow);
  const bgVarRows = buildFactorRows(byBackgroundVariant);
  const tourRows = buildFactorRows(byAutoTourPause, true);
  const comboRows = buildFactorRows(byCombo).slice(0, 20);

  return {
    version: AB_EXPERIMENT_VERSION,
    totalExperimentSessions,
    byTint: tintRows,
    byRingRotation: ringRows,
    byBackgroundMode: bgModeRows,
    byBackgroundFlow: bgFlowRows,
    byBackgroundVariant: bgVarRows,
    byAutoTourPause: tourRows,
    topCombinations: comboRows,
    leaders: {
      tint: tintRows.find((r) => r.isLeader) || null,
      ringRotation: ringRows.find((r) => r.isLeader) || null,
      backgroundMode: bgModeRows.find((r) => r.isLeader) || null,
      backgroundFlow: bgFlowRows.find((r) => r.isLeader) || null,
      backgroundVariant: bgVarRows.find((r) => r.isLeader) || null,
      autoTourPause: tourRows.find((r) => r.isLeader) || null,
    },
  };
}
