/**
 * Netlify Serverless Function: Analytics Ingest & Multi-Visitor Query
 * Persists sessions & events to Supabase when configured and returns aggregated multi-visitor telemetry on GET.
 */

const {
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  getSupabaseServiceConfig,
  parseJsonBody,
  verifyBearerAuth,
} = require('./_security');

function getSupabaseConfig() {
  return getSupabaseServiceConfig();
}

async function supabaseRequest(cfg, path, options = {}) {
  const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
    method: options.method || 'GET',
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  return res;
}

function toSessionRow(s) {
  if (!s || !s.sessionId) return null;
  return {
    session_id: String(s.sessionId),
    visitor_id: String(s.visitorId || 'unknown'),
    entry_path: s.entryPath || '/',
    referrer: s.referrer || 'Direct',
    device_type: s.deviceType || 'Desktop',
    screen_resolution: s.screenResolution || 'unknown',
    total_duration_seconds: Math.round(Number(s.totalDurationSeconds) || 0),
    engagement_score: Math.round(Number(s.engagementScore) || 50),
    intent_score: Math.round(Number(s.behavioral?.intentScore) || 20),
    intent_tier: s.behavioral?.intentTier || 'Cold',
    inferred_persona: s.behavioral?.inferredPersona || 'Explorer',
    demographics: s.demographics || {},
    technographics: s.technographics || {},
    firmographics: s.firmographics || {},
    behavioral: s.behavioral || {},
    worlds_visited: s.worldsVisited || {},
    apps_visited: s.appsVisited || {},
    rage_clicks: Math.round(Number(s.rageClicksDetected) || 0),
    updated_at: new Date().toISOString(),
  };
}

function countBy(arr, fn) {
  const map = {};
  for (const item of arr) {
    const k = fn(item) || 'Unknown';
    map[k] = (map[k] || 0) + 1;
  }
  return Object.entries(map)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

const AB_RING_LABELS = {
  paused: 'Paused (Fixed)',
  cw: 'Clockwise',
  ccw: 'Counterclockwise',
};

const AB_BG_MODE_LABELS = {
  warp: 'Warp',
  vortex: 'Vortex',
  nebula: 'Nebula',
  prism: 'Prism',
  plasma: 'Plasma',
  void: 'Void',
};

function getOrCreateAbBucket(map, key, label) {
  let b = map.get(key);
  if (!b) {
    b = {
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
    map.set(key, b);
  }
  return b;
}

function buildAbFactorRows(map, isTourFactor = false) {
  const rows = [];
  for (const [key, b] of map.entries()) {
    const count = b.sessionIds.size;
    const avgSecondsOnSite = count > 0 ? Math.round(b.totalSeconds / count) : 0;
    const avgEngagementScore = count > 0 ? Math.round(b.totalEngagement / count) : 0;
    const avgIntentScore = count > 0 ? Math.round(b.totalIntent / count) : 0;
    const overrideCount = b.overriddenSessions.size;
    const keepRatePct = count > 0 ? Math.round(((count - overrideCount) / count) * 100) : 100;
    const avgCsat = b.feedbackCount > 0 ? Number((b.feedbackSum / b.feedbackCount).toFixed(1)) : null;
    const compositeScore = Math.round(
      avgEngagementScore * 0.45 +
      Math.min(100, (avgSecondsOnSite / 180) * 100) * 0.25 +
      keepRatePct * 0.2 +
      avgIntentScore * 0.1
    );
    const row = {
      key,
      label: b.label || key,
      sessions: count,
      avgSecondsOnSite,
      avgEngagementScore,
      avgIntentScore,
      overrideCount,
      keepRatePct,
      avgCsat,
      feedbackCount: b.feedbackCount,
      compositeScore,
      confidence: count >= 30 ? 'High' : count >= 10 ? 'Medium' : 'Low',
      isLeader: false,
    };
    if (isTourFactor) {
      row.tourStarts = b.tourStarts;
      row.tourCompletions = b.tourCompletions;
      row.completionRatePct = b.tourStarts > 0 ? Math.round((b.tourCompletions / b.tourStarts) * 100) : 0;
      row.avgWorldsViewed = b.tourRunsEnded > 0 ? Number((b.totalWorldsViewed / b.tourRunsEnded).toFixed(1)) : 0;
      row.manualSkips = b.manualSkips;
      row.pauses = b.pauses;
      row.avgAdjustedSeconds = b.adjustedCount > 0 ? Number((b.adjustedTotalSeconds / b.adjustedCount).toFixed(1)) : null;
    }
    rows.push(row);
  }
  rows.sort((a, b) => {
    if (b.compositeScore !== a.compositeScore) return b.compositeScore - a.compositeScore;
    if (b.sessions !== a.sessions) return b.sessions - a.sessions;
    return String(a.key).localeCompare(String(b.key));
  });
  if (rows.length > 0 && rows[0].sessions > 0) rows[0].isLeader = true;
  return rows;
}

function aggregateAbExperiments(sessions = [], eventRows = [], feedback = []) {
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
    const tintLabel = exp.tintLabel || tintKey;
    const ringKey = String(exp.ringRotation || 'paused');
    const ringLabel = AB_RING_LABELS[ringKey] || ringKey;
    const bgModeKey = String(exp.backgroundMode || 'warp');
    const bgModeLabel = AB_BG_MODE_LABELS[bgModeKey] || bgModeKey;
    const bgFlowKey = exp.backgroundAutoScroll ? 'Auto-Cycle' : 'Static';
    const bgVarKey = String(exp.backgroundVariant || `${bgModeKey}:${exp.backgroundAutoScroll ? 'cycle' : 'static'}`);
    const bgVarLabel = exp.backgroundLabel || bgVarKey;
    const tourSec = Number(exp.autoTourPauseSeconds);
    const tourKey = Number.isFinite(tourSec) ? `${tourSec}s` : '8s';
    const tourLabel = `${Number.isFinite(tourSec) ? tourSec : 8}s Pause`;
    const comboKey = exp.comboKey || `${tintKey} | ${ringKey} | ${bgVarKey}`;

    const targets = [
      getOrCreateAbBucket(byTint, tintKey, tintLabel),
      getOrCreateAbBucket(byRingRotation, ringKey, ringLabel),
      getOrCreateAbBucket(byBackgroundMode, bgModeKey, bgModeLabel),
      getOrCreateAbBucket(byBackgroundFlow, bgFlowKey, bgFlowKey),
      getOrCreateAbBucket(byBackgroundVariant, bgVarKey, bgVarLabel),
      getOrCreateAbBucket(byAutoTourPause, tourKey, tourLabel),
      getOrCreateAbBucket(byCombo, comboKey, comboKey),
    ];
    for (const b of targets) {
      if (!b.sessionIds.has(s.sessionId)) {
        b.sessionIds.add(s.sessionId);
        b.totalSeconds += dur;
        b.totalEngagement += eng;
        b.totalIntent += intent;
      }
    }
  }

  for (const rawEv of Array.isArray(eventRows) ? eventRows : []) {
    const ev = rawEv?.payload || rawEv;
    const evType = rawEv?.event_type || ev?.type;
    if (evType !== 'experiment_override' && evType !== 'auto_tour_metric') continue;
    const sid = ev.sessionId || rawEv?.session_id;
    const exp = sessionExpMap.get(sid) || ev.experiments;
    if (!exp) continue;

    if (evType === 'experiment_override' && sid) {
      const tintKey = String(exp.tint || 'off');
      const ringKey = String(exp.ringRotation || 'paused');
      const bgModeKey = String(exp.backgroundMode || 'warp');
      const bgFlowKey = exp.backgroundAutoScroll ? 'Auto-Cycle' : 'Static';
      const bgVarKey = String(exp.backgroundVariant || `${bgModeKey}:${exp.backgroundAutoScroll ? 'cycle' : 'static'}`);
      const tourKey = `${Number(exp.autoTourPauseSeconds) || 8}s`;
      const comboKey = exp.comboKey || `${tintKey} | ${ringKey} | ${bgVarKey}`;

      if (ev.factor === 'tint') {
        byTint.get(tintKey)?.overriddenSessions.add(sid);
        byCombo.get(comboKey)?.overriddenSessions.add(sid);
      } else if (ev.factor === 'ringRotation') {
        byRingRotation.get(ringKey)?.overriddenSessions.add(sid);
        byCombo.get(comboKey)?.overriddenSessions.add(sid);
      } else if (ev.factor === 'backgroundMode') {
        byBackgroundMode.get(bgModeKey)?.overriddenSessions.add(sid);
        byBackgroundVariant.get(bgVarKey)?.overriddenSessions.add(sid);
        byCombo.get(comboKey)?.overriddenSessions.add(sid);
      } else if (ev.factor === 'backgroundAutoScroll') {
        byBackgroundFlow.get(bgFlowKey)?.overriddenSessions.add(sid);
        byBackgroundVariant.get(bgVarKey)?.overriddenSessions.add(sid);
        byCombo.get(comboKey)?.overriddenSessions.add(sid);
      } else if (ev.factor === 'autoTourPauseSeconds') {
        byAutoTourPause.get(tourKey)?.overriddenSessions.add(sid);
      }
    } else if (evType === 'auto_tour_metric') {
      const assignedSec = Number(ev.assignedPauseSeconds ?? exp.autoTourPauseSeconds);
      const tourKey = Number.isFinite(assignedSec) ? `${assignedSec}s` : '8s';
      const b = getOrCreateAbBucket(byAutoTourPause, tourKey, `${Number.isFinite(assignedSec) ? assignedSec : 8}s Pause`);
      if (ev.eventName === 'auto_tour_started') b.tourStarts += 1;
      else if (ev.eventName === 'auto_tour_completed') {
        b.tourCompletions += 1;
        b.tourRunsEnded += 1;
        b.totalWorldsViewed += Math.max(0, Number(ev.worldsViewed) || 0);
      } else if (ev.eventName === 'auto_tour_stopped') {
        b.tourRunsEnded += 1;
        b.totalWorldsViewed += Math.max(0, Number(ev.worldsViewed) || 0);
      } else if (ev.eventName === 'auto_tour_manual_skip') b.manualSkips += 1;
      else if (ev.eventName === 'auto_tour_paused') b.pauses += 1;
      else if (ev.eventName === 'auto_tour_seconds_changed') {
        const toSec = Number(ev.toSeconds);
        if (Number.isFinite(toSec) && toSec > 0) {
          b.adjustedCount += 1;
          b.adjustedTotalSeconds += toSec;
        }
      }
    }
  }

  for (const fb of Array.isArray(feedback) ? feedback : []) {
    const exp = fb?.sessionId ? sessionExpMap.get(fb.sessionId) : null;
    const rating = Number(fb?.rating);
    if (!exp || !Number.isFinite(rating) || rating < 1 || rating > 5) continue;
    const tintKey = String(exp.tint || 'off');
    const ringKey = String(exp.ringRotation || 'paused');
    const bgModeKey = String(exp.backgroundMode || 'warp');
    const bgFlowKey = exp.backgroundAutoScroll ? 'Auto-Cycle' : 'Static';
    const bgVarKey = String(exp.backgroundVariant || `${bgModeKey}:${exp.backgroundAutoScroll ? 'cycle' : 'static'}`);
    const tourKey = `${Number(exp.autoTourPauseSeconds) || 8}s`;
    const comboKey = exp.comboKey || `${tintKey} | ${ringKey} | ${bgVarKey}`;
    for (const b of [
      byTint.get(tintKey),
      byRingRotation.get(ringKey),
      byBackgroundMode.get(bgModeKey),
      byBackgroundFlow.get(bgFlowKey),
      byBackgroundVariant.get(bgVarKey),
      byAutoTourPause.get(tourKey),
      byCombo.get(comboKey),
    ]) {
      if (b) {
        b.feedbackCount += 1;
        b.feedbackSum += rating;
      }
    }
  }

  const tintRows = buildAbFactorRows(byTint);
  const ringRows = buildAbFactorRows(byRingRotation);
  const bgModeRows = buildAbFactorRows(byBackgroundMode);
  const bgFlowRows = buildAbFactorRows(byBackgroundFlow);
  const bgVarRows = buildAbFactorRows(byBackgroundVariant);
  const tourRows = buildAbFactorRows(byAutoTourPause, true);
  const comboRows = buildAbFactorRows(byCombo).slice(0, 20);

  return {
    version: 'v1',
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

function aggregateMayaEmbed(eventRows = []) {
  const hostMap = new Map();
  const appMap = new Map();
  const sourceMap = new Map();
  const avatarMap = new Map();
  const workflowMap = new Map();
  const languageMap = new Map();
  const featureMap = new Map();
  const positionMap = new Map();
  const stateMap = new Map();
  const sessionSet = new Set();

  let totalEvents = 0;
  let totalImpressions = 0;
  let totalOpens = 0;
  let totalCloses = 0;
  let totalMinimizes = 0;
  let totalExpands = 0;
  let totalTurns = 0;
  let totalQueries = 0;
  let totalVoiceTurns = 0;
  let totalVisionTurns = 0;
  let totalActiveSeconds = 0;
  let totalLatencyMs = 0;
  let latencySamples = 0;
  let totalLeads = 0;
  let totalDemoClicks = 0;
  let studioClickthroughs = 0;
  let snippetCopies = 0;

  const parseDomain = (val) => {
    const raw = String(val || '').trim();
    if (!raw || raw === 'unknown') return 'unknown';
    try {
      return new URL(raw).hostname.toLowerCase();
    } catch {
      return raw.replace(/^https?:\/\//i, '').split('/')[0].split(':')[0].toLowerCase() || 'unknown';
    }
  };

  const resolveSourceLabel = (source) => {
    switch (String(source || '').toLowerCase()) {
      case 'sentaient_site': return 'sentAIent.com';
      case 'first_party_embed': return '14-App Ecosystem';
      case 'external_embed': return 'External Client Site';
      case 'standalone_studio': return 'Maya Studio';
      default: return source || 'Unknown';
    }
  };

  const records = [];
  for (const row of Array.isArray(eventRows) ? eventRows : []) {
    if (row?.event_type !== 'maya_embed_event') continue;
    const ev = row.payload || {};
    if (!ev.eventName) continue;
    records.push(ev);
    totalEvents += 1;

    const name = String(ev.eventName);
    const domain = parseDomain(ev.hostDomain || ev.hostOrigin || 'unknown');
    const appId = String(ev.appId || 'sentaient').trim().toLowerCase() || 'sentaient';
    const source = String(ev.embedSource || 'unknown');
    const activeSec = Math.max(0, Math.round(Number(ev.activeSecondsDelta) || 0));
    const latency = Math.max(0, Math.round(Number(ev.latencyMs) || 0));
    const ts = ev.timestamp || row.created_at || null;
    const sid = ev.sessionId || row.session_id;
    if (sid) sessionSet.add(String(sid));

    const hostKey = `${domain}::${appId}`;
    let hostEntry = hostMap.get(hostKey);
    if (!hostEntry) {
      hostEntry = {
        domain,
        appId,
        embedSource: source,
        events: 0,
        impressions: 0,
        opens: 0,
        minimizes: 0,
        expands: 0,
        turns: 0,
        voiceTurns: 0,
        leads: 0,
        activeSeconds: 0,
        lastSeen: ts,
      };
      hostMap.set(hostKey, hostEntry);
    }
    hostEntry.events += 1;
    if (ts && (!hostEntry.lastSeen || new Date(ts).getTime() > new Date(hostEntry.lastSeen).getTime())) {
      hostEntry.lastSeen = ts;
    }

    let appEntry = appMap.get(appId);
    if (!appEntry) {
      appEntry = { appId, events: 0, impressions: 0, opens: 0, turns: 0, leads: 0, activeSeconds: 0 };
      appMap.set(appId, appEntry);
    }
    appEntry.events += 1;

    let srcEntry = sourceMap.get(source);
    if (!srcEntry) {
      srcEntry = { source, label: resolveSourceLabel(source), events: 0, opens: 0, turns: 0, activeSeconds: 0 };
      sourceMap.set(source, srcEntry);
    }
    srcEntry.events += 1;

    featureMap.set(name, (featureMap.get(name) || 0) + 1);
    if (ev.launcherPosition) {
      const pos = String(ev.launcherPosition);
      positionMap.set(pos, (positionMap.get(pos) || 0) + 1);
    }
    if (ev.launcherState) {
      const st = String(ev.launcherState);
      stateMap.set(st, (stateMap.get(st) || 0) + 1);
    }

    if (name === 'maya_embed_impression' || name === 'maya_embed_loaded') {
      totalImpressions += 1;
      hostEntry.impressions += 1;
      appEntry.impressions += 1;
    } else if (name === 'maya_embed_opened' || name === 'maya_launcher_clicked') {
      totalOpens += 1;
      hostEntry.opens += 1;
      appEntry.opens += 1;
      srcEntry.opens += 1;
    } else if (name === 'maya_embed_closed') {
      totalCloses += 1;
    } else if (name === 'maya_launcher_minimized') {
      totalMinimizes += 1;
      hostEntry.minimizes += 1;
    } else if (name === 'maya_launcher_expanded') {
      totalExpands += 1;
      hostEntry.expands += 1;
    } else if (name === 'maya_query') {
      totalQueries += 1;
    } else if (name === 'maya_turn_completed') {
      totalTurns += 1;
      hostEntry.turns += 1;
      appEntry.turns += 1;
      srcEntry.turns += 1;
      if (latency > 0) {
        totalLatencyMs += latency;
        latencySamples += 1;
      }
      if (ev.voiceUsed) {
        totalVoiceTurns += 1;
        hostEntry.voiceTurns += 1;
      }
      if (ev.visionUsed) {
        totalVisionTurns += 1;
      }
    } else if (name === 'maya_voice_call_started') {
      totalVoiceTurns += 1;
      hostEntry.voiceTurns += 1;
    } else if (name === 'maya_lead_captured') {
      totalLeads += 1;
      hostEntry.leads += 1;
      appEntry.leads += 1;
    } else if (name === 'maya_demo_clicked') {
      totalDemoClicks += 1;
    } else if (name === 'maya_studio_link_clicked') {
      studioClickthroughs += 1;
    } else if (name === 'maya_snippet_copied') {
      snippetCopies += 1;
    }

    if ((name === 'maya_session_heartbeat' || name === 'maya_session_flush') && activeSec > 0) {
      totalActiveSeconds += activeSec;
      hostEntry.activeSeconds += activeSec;
      appEntry.activeSeconds += activeSec;
      srcEntry.activeSeconds += activeSec;
    }

    if (
      ev.avatarId &&
      (name === 'maya_avatar_changed' || name === 'maya_turn_completed' || name === 'maya_embed_opened')
    ) {
      const id = String(ev.avatarId);
      avatarMap.set(id, (avatarMap.get(id) || 0) + 1);
    }
    if (
      ev.workflowMode &&
      (name === 'maya_workflow_changed' || name === 'maya_turn_completed' || name === 'maya_query')
    ) {
      const wf = String(ev.workflowMode);
      workflowMap.set(wf, (workflowMap.get(wf) || 0) + 1);
    }
    if (
      ev.language &&
      (name === 'maya_language_changed' || name === 'maya_turn_completed' || name === 'maya_query')
    ) {
      const lang = String(ev.language);
      languageMap.set(lang, (languageMap.get(lang) || 0) + 1);
    }
  }

  const uniqueHostSet = new Set();
  for (const entry of hostMap.values()) {
    if (entry.domain && entry.domain !== 'unknown') uniqueHostSet.add(entry.domain);
  }

  const uniqueSessions = sessionSet.size;
  const avgSessionActiveSeconds = uniqueSessions > 0 ? Math.round(totalActiveSeconds / uniqueSessions) : 0;
  const avgLatencyMs = latencySamples > 0 ? Math.round(totalLatencyMs / latencySamples) : 0;
  const openRatePct =
    totalImpressions > 0 ? Math.min(100, Math.round((totalOpens / totalImpressions) * 1000) / 10) : 0;

  return {
    totalEvents,
    totalImpressions,
    totalOpens,
    totalCloses,
    totalMinimizes,
    totalExpands,
    totalTurns,
    totalQueries,
    totalVoiceTurns,
    totalVisionTurns,
    totalActiveSeconds,
    avgSessionActiveSeconds,
    avgLatencyMs,
    totalLeads,
    totalDemoClicks,
    studioClickthroughs,
    snippetCopies,
    uniqueHosts: uniqueHostSet.size,
    uniqueSessions,
    openRatePct,
    byHostDomain: Array.from(hostMap.values()).sort((a, b) => {
      if (b.turns !== a.turns) return b.turns - a.turns;
      if (b.opens !== a.opens) return b.opens - a.opens;
      if (b.impressions !== a.impressions) return b.impressions - a.impressions;
      return b.activeSeconds - a.activeSeconds;
    }),
    byApp: Array.from(appMap.values()).sort((a, b) => {
      if (b.turns !== a.turns) return b.turns - a.turns;
      if (b.opens !== a.opens) return b.opens - a.opens;
      return b.events - a.events;
    }),
    byEmbedSource: Array.from(sourceMap.values()).sort((a, b) => b.events - a.events),
    byAvatar: Array.from(avatarMap.entries()).map(([avatarId, count]) => ({ avatarId, count })).sort((a, b) => b.count - a.count),
    byWorkflowMode: Array.from(workflowMap.entries()).map(([workflowMode, count]) => ({ workflowMode, count })).sort((a, b) => b.count - a.count),
    byLanguage: Array.from(languageMap.entries()).map(([language, count]) => ({ language, count })).sort((a, b) => b.count - a.count),
    byFeature: Array.from(featureMap.entries()).map(([feature, count]) => ({ feature, count })).sort((a, b) => b.count - a.count),
    byLauncherPosition: Array.from(positionMap.entries()).map(([position, count]) => ({ position, count })).sort((a, b) => b.count - a.count),
    byLauncherState: Array.from(stateMap.entries()).map(([state, count]) => ({ state, count })).sort((a, b) => b.count - a.count),
    recentEvents: records
      .sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime())
      .slice(0, 40)
      .map((ev) => ({
        timestamp: ev.timestamp || null,
        eventName: String(ev.eventName),
        hostDomain: parseDomain(ev.hostDomain || ev.hostOrigin || 'unknown'),
        appId: String(ev.appId || 'sentaient').trim().toLowerCase() || 'sentaient',
        embedSource: String(ev.embedSource || 'unknown'),
        avatarId: ev.avatarId || null,
        workflowMode: ev.workflowMode || null,
        language: ev.language || null,
        launcherPosition: ev.launcherPosition || null,
        launcherState: ev.launcherState || null,
        latencyMs: Math.max(0, Math.round(Number(ev.latencyMs) || 0)),
        activeSecondsDelta: Math.max(0, Math.round(Number(ev.activeSecondsDelta) || 0)),
        detail: ev.detail || ev.trigger || ev.actionName || ev.reason || null,
      })),
  };
}

function aggregateMindWaveEmbed(eventRows = []) {
  const hostMap = new Map();
  const sourceMap = new Map();
  const presetMap = new Map();
  const visualMap = new Map();
  const soundscapeMap = new Map();
  const audioModeMap = new Map();
  const sessionSet = new Set();
  const playSessions = new Set();
  const byWindowMode = { minimized: 0, compact: 0, tall: 0, fullscreen: 0 };

  let totalEvents = 0;
  let totalImpressions = 0;
  let totalOpens = 0;
  let totalFullscreenOpens = 0;
  let totalMinimizes = 0;
  let totalPlays = 0;
  let totalListenSeconds = 0;
  let snippetCopies = 0;
  let studioClickthroughs = 0;

  const parseDomain = (val) => {
    const raw = String(val || '').trim();
    if (!raw || raw === 'unknown') return 'unknown';
    try {
      return new URL(raw).hostname.toLowerCase();
    } catch {
      return raw.replace(/^https?:\/\//i, '').split('/')[0].toLowerCase() || 'unknown';
    }
  };

  const mwEvents = [];
  for (const row of Array.isArray(eventRows) ? eventRows : []) {
    if (row?.event_type !== 'mindwave_embed_event') continue;
    const ev = row.payload || {};
    if (!ev.eventName) continue;
    mwEvents.push(ev);
    totalEvents += 1;

    const name = String(ev.eventName);
    const domain = parseDomain(ev.hostDomain || ev.hostOrigin || 'unknown');
    const source = String(ev.embedSource || 'unknown');
    const listenSec = Math.max(0, Math.round(Number(ev.listenSeconds) || 0));
    const sid = ev.sessionId || row.session_id;
    if (sid) sessionSet.add(String(sid));

    let hostEntry = hostMap.get(domain);
    if (!hostEntry) {
      hostEntry = {
        domain,
        embedSource: source,
        impressions: 0,
        opens: 0,
        fullscreenOpens: 0,
        plays: 0,
        listenSeconds: 0,
      };
      hostMap.set(domain, hostEntry);
    }

    sourceMap.set(source, (sourceMap.get(source) || 0) + 1);
    if (ev.windowMode && Object.prototype.hasOwnProperty.call(byWindowMode, ev.windowMode)) {
      byWindowMode[ev.windowMode] += 1;
    }

    if (name === 'mindwave_embed_impression' || name === 'mindwave_embed_loaded') {
      totalImpressions += 1;
      hostEntry.impressions += 1;
    } else if (name === 'mindwave_mode_changed') {
      if (ev.toMode === 'compact') {
        totalOpens += 1;
        hostEntry.opens += 1;
      } else if (ev.toMode === 'fullscreen') {
        totalOpens += 1;
        totalFullscreenOpens += 1;
        hostEntry.opens += 1;
        hostEntry.fullscreenOpens += 1;
      } else if (ev.toMode === 'minimized') {
        totalMinimizes += 1;
      }
    } else if (name === 'mindwave_play_started') {
      totalPlays += 1;
      hostEntry.plays += 1;
      if (sid) playSessions.add(String(sid));
    } else if (name === 'mindwave_snippet_copied') {
      snippetCopies += 1;
    } else if (name === 'mindwave_studio_link_clicked') {
      studioClickthroughs += 1;
    }

    if (listenSec > 0) {
      totalListenSeconds += listenSec;
      hostEntry.listenSeconds += listenSec;
      if (sid) playSessions.add(String(sid));
    }

    if (ev.presetId && (name === 'mindwave_preset_selected' || name === 'mindwave_play_started')) {
      const id = String(ev.presetId);
      const prev = presetMap.get(id) || { id, label: ev.presetLabel || id, count: 0 };
      prev.count += 1;
      presetMap.set(id, prev);
    }
    if (ev.visualId && (name === 'mindwave_visual_selected' || name === 'mindwave_play_started')) {
      const id = String(ev.visualId);
      const prev = visualMap.get(id) || { id, count: 0 };
      prev.count += 1;
      visualMap.set(id, prev);
    }
    if (name === 'mindwave_soundscape_toggled' && ev.soundscapeId && ev.enabled !== false) {
      const id = String(ev.soundscapeId);
      const prev = soundscapeMap.get(id) || { id, count: 0 };
      prev.count += 1;
      soundscapeMap.set(id, prev);
    } else if (name === 'mindwave_play_started' && Array.isArray(ev.soundscapes)) {
      for (const sc of ev.soundscapes) {
        const id = String(sc);
        const prev = soundscapeMap.get(id) || { id, count: 0 };
        prev.count += 1;
        soundscapeMap.set(id, prev);
      }
    }
    if (ev.audioMode && (name === 'mindwave_audio_mode_changed' || name === 'mindwave_play_started')) {
      const id = String(ev.audioMode);
      const prev = audioModeMap.get(id) || { id, count: 0 };
      prev.count += 1;
      audioModeMap.set(id, prev);
    }
  }

  const byHostDomain = Array.from(hostMap.values()).sort((a, b) => {
    if (b.plays !== a.plays) return b.plays - a.plays;
    if (b.impressions !== a.impressions) return b.impressions - a.impressions;
    return b.listenSeconds - a.listenSeconds;
  });

  const recentEvents = mwEvents
    .sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime())
    .slice(0, 40)
    .map((ev) => ({
      eventName: String(ev.eventName),
      timestamp: ev.timestamp || null,
      hostDomain: parseDomain(ev.hostDomain || ev.hostOrigin || 'unknown'),
      embedSource: String(ev.embedSource || 'unknown'),
      windowMode: ev.windowMode || null,
      toMode: ev.toMode || null,
      presetId: ev.presetId || null,
      visualId: ev.visualId || null,
      audioMode: ev.audioMode || null,
      listenSeconds: Math.max(0, Math.round(Number(ev.listenSeconds) || 0)),
    }));

  const avgSessionListenSeconds =
    playSessions.size > 0
      ? Math.round(totalListenSeconds / playSessions.size)
      : totalPlays > 0
      ? Math.round(totalListenSeconds / totalPlays)
      : 0;

  return {
    totalEvents,
    totalImpressions,
    totalOpens,
    totalFullscreenOpens,
    totalMinimizes,
    totalPlays,
    totalListenSeconds,
    avgSessionListenSeconds,
    uniqueHosts: hostMap.size,
    uniqueSessions: sessionSet.size,
    snippetCopies,
    studioClickthroughs,
    byHostDomain,
    byEmbedSource: Array.from(sourceMap.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count),
    byPreset: Array.from(presetMap.values()).sort((a, b) => b.count - a.count),
    byVisual: Array.from(visualMap.values()).sort((a, b) => b.count - a.count),
    bySoundscape: Array.from(soundscapeMap.values()).sort((a, b) => b.count - a.count),
    byAudioMode: Array.from(audioModeMap.values()).sort((a, b) => b.count - a.count),
    byWindowMode,
    recentEvents,
  };
}

function aggregateSphinxEmbed(eventRows = []) {
  const hostMap = new Map();
  const sourceMap = new Map();
  const tabMap = new Map();
  const sessionSet = new Set();
  const openSessions = new Set();
  const byWindowMode = { minimized: 0, compact: 0, tall: 0, fullscreen: 0 };

  let totalEvents = 0;
  let totalImpressions = 0;
  let totalOpens = 0;
  let totalFullscreenOpens = 0;
  let totalMinimizes = 0;
  let locationUpdates = 0;
  let profileSaves = 0;
  let fullAppClickthroughs = 0;
  let snippetCopies = 0;
  let totalDwellSeconds = 0;

  const parseDomain = (val) => {
    const raw = String(val || '').trim();
    if (!raw || raw === 'unknown') return 'unknown';
    try {
      return new URL(raw).hostname.toLowerCase();
    } catch {
      return raw.replace(/^https?:\/\//i, '').split('/')[0].toLowerCase() || 'unknown';
    }
  };

  const spxEvents = [];
  for (const row of Array.isArray(eventRows) ? eventRows : []) {
    if (row?.event_type !== 'sphinx_embed_event') continue;
    const ev = row.payload || {};
    if (!ev.eventName) continue;
    spxEvents.push(ev);
    totalEvents += 1;

    const name = String(ev.eventName);
    const domain = parseDomain(ev.hostDomain || ev.hostOrigin || 'unknown');
    const source = String(ev.embedSource || 'unknown');
    const dwellSec = Math.max(0, Math.round(Number(ev.dwellSeconds) || 0));
    const sid = ev.sessionId || row.session_id;
    if (sid) sessionSet.add(String(sid));

    let hostEntry = hostMap.get(domain);
    if (!hostEntry) {
      hostEntry = {
        domain,
        embedSource: source,
        impressions: 0,
        opens: 0,
        fullscreenOpens: 0,
        locationUpdates: 0,
        profileSaves: 0,
        dwellSeconds: 0,
      };
      hostMap.set(domain, hostEntry);
    }

    sourceMap.set(source, (sourceMap.get(source) || 0) + 1);
    if (ev.windowMode && Object.prototype.hasOwnProperty.call(byWindowMode, ev.windowMode)) {
      byWindowMode[ev.windowMode] += 1;
    }

    if (name === 'sphinx_embed_impression' || name === 'sphinx_embed_loaded' || name === 'embed_ready') {
      totalImpressions += 1;
      hostEntry.impressions += 1;
    } else if (name === 'sphinx_mode_changed') {
      if (ev.toMode === 'compact' || ev.toMode === 'tall') {
        totalOpens += 1;
        hostEntry.opens += 1;
        if (sid) openSessions.add(String(sid));
      } else if (ev.toMode === 'fullscreen') {
        totalOpens += 1;
        totalFullscreenOpens += 1;
        hostEntry.opens += 1;
        hostEntry.fullscreenOpens += 1;
        if (sid) openSessions.add(String(sid));
      } else if (ev.toMode === 'minimized') {
        totalMinimizes += 1;
      }
    } else if (name === 'sphinx_location_updated' || name === 'embed_location_set') {
      locationUpdates += 1;
      hostEntry.locationUpdates += 1;
    } else if (name === 'sphinx_profile_saved' || name === 'embed_profile_saved') {
      profileSaves += 1;
      hostEntry.profileSaves += 1;
    } else if (name === 'sphinx_open_full' || name === 'embed_full_launch') {
      fullAppClickthroughs += 1;
    } else if (name === 'sphinx_snippet_copied') {
      snippetCopies += 1;
    }

    if (dwellSec > 0) {
      totalDwellSeconds += dwellSec;
      hostEntry.dwellSeconds += dwellSec;
      if (sid) openSessions.add(String(sid));
    }

    const tabId = ev.activeTab || ev.tab;
    if (tabId && (name === 'sphinx_tab_changed' || name === 'embed_tab_change')) {
      const id = String(tabId);
      const prev = tabMap.get(id) || { id, label: id.replace(/_/g, ' '), count: 0 };
      prev.count += 1;
      tabMap.set(id, prev);
    }
  }

  return {
    totalEvents,
    totalImpressions,
    totalOpens,
    totalFullscreenOpens,
    totalMinimizes,
    locationUpdates,
    profileSaves,
    fullAppClickthroughs,
    snippetCopies,
    totalDwellSeconds,
    avgSessionDwellSeconds: openSessions.size > 0 ? Math.round(totalDwellSeconds / openSessions.size) : 0,
    uniqueHosts: hostMap.size,
    uniqueSessions: sessionSet.size,
    byHostDomain: Array.from(hostMap.values()).sort(
      (a, b) => b.opens + b.impressions - (a.opens + a.impressions)
    ),
    byEmbedSource: Array.from(sourceMap.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count),
    byTab: Array.from(tabMap.values()).sort((a, b) => b.count - a.count),
    byWindowMode,
    recentEvents: spxEvents.slice(0, 60),
  };
}

function aggregateRemoteData(sessionRows, eventRows) {
  const sessions = sessionRows.map((r) => ({
    sessionId: r.session_id,
    visitorId: r.visitor_id,
    entryPath: r.entry_path,
    referrer: r.referrer,
    deviceType: r.device_type,
    screenResolution: r.screen_resolution,
    totalDurationSeconds: r.total_duration_seconds || 0,
    engagementScore: r.engagement_score || 50,
    rageClicksDetected: r.rage_clicks || 0,
    demographics: r.demographics || {},
    technographics: r.technographics || {},
    firmographics: r.firmographics || {},
    behavioral: r.behavioral || {
      intentScore: r.intent_score || 20,
      intentTier: r.intent_tier || 'Cold',
      inferredPersona: r.inferred_persona || 'Explorer',
    },
    worldsVisited: r.worlds_visited || {},
    appsVisited: r.apps_visited || {},
    startTime: r.created_at ? Date.parse(r.created_at) : Date.now(),
    lastSeen: r.updated_at ? Date.parse(r.updated_at) : Date.now(),
  }));

  const worlds = {};
  const apps = {};
  for (const s of sessions) {
    for (const [wName, secs] of Object.entries(s.worldsVisited || {})) {
      if (!worlds[wName]) worlds[wName] = { totalSeconds: 0, visitCount: 0, avgSeconds: 0 };
      worlds[wName].totalSeconds += Number(secs) || 0;
      worlds[wName].visitCount += 1;
      worlds[wName].avgSeconds = Math.round(worlds[wName].totalSeconds / worlds[wName].visitCount);
    }
    for (const [aName, secs] of Object.entries(s.appsVisited || {})) {
      if (!apps[aName]) apps[aName] = { totalSeconds: 0, visitCount: 0, avgSeconds: 0 };
      apps[aName].totalSeconds += Number(secs) || 0;
      apps[aName].visitCount += 1;
      apps[aName].avgSeconds = Math.round(apps[aName].totalSeconds / apps[aName].visitCount);
    }
  }

  const features = {};
  const errors = [];
  const securityIncidents = [];
  const feedback = [];
  const mayaByApp = {};
  const favoriteVotes = {
    tintColor: {},
    background: {},
    app: {},
  };

  const CHATBOT_EVENT_NAMES = new Set([
    'maya_turn_completed',
    'maya_query',
    'maya_handoff',
    'chatbot_open',
    'chatbot_close',
    'chatbot_action_executed',
    'chatbot_voice_event',
    'chatbot_prompt_selected',
    'maya_concierge_ready',
  ]);

  const ensureMayaApp = (mApp) => {
    if (!mayaByApp[mApp]) {
      mayaByApp[mApp] = {
        turns: 0,
        totalLatencyMs: 0,
        avgLatencyMs: 0,
        topics: [],
        opens: 0,
        queries: 0,
        completedTurns: 0,
        voiceTurns: 0,
        actionsExecuted: 0,
        errors: 0,
        dwellSeconds: 0,
        byBot: {},
      };
    }
    return mayaByApp[mApp];
  };

  const ensureBotBucket = (appBucket, botId) => {
    if (!appBucket.byBot[botId]) {
      appBucket.byBot[botId] = {
        opens: 0,
        queries: 0,
        turns: 0,
        completedTurns: 0,
        totalLatencyMs: 0,
        avgLatencyMs: 0,
        actionsExecuted: 0,
        voiceTurns: 0,
        errors: 0,
        dwellSeconds: 0,
      };
    }
    return appBucket.byBot[botId];
  };

  for (const ev of eventRows) {
    const p = ev.payload || {};
    const meta = p.metadata && typeof p.metadata === 'object' ? p.metadata : {};
    if (ev.event_type === 'error_incident') {
      errors.push(p);
      const errBotId = String(p.botId || meta.botId || '').trim();
      if (errBotId) {
        const mApp = String(p.appId || meta.appId || p.appName || p.app || ev.app_name || 'sentaient').toLowerCase();
        const appBucket = ensureMayaApp(mApp);
        appBucket.errors += 1;
        ensureBotBucket(appBucket, errBotId).errors += 1;
      }
    } else if (ev.event_type === 'security_incident') {
      securityIncidents.push(p);
    } else if (ev.event_type === 'lightspeed_recovery') {
      securityIncidents.push(p);
      errors.push(p);
    } else if (ev.event_type === 'user_feedback') {
      feedback.push(p);
    } else if (ev.event_type === 'favorite_vote') {
      const cat = p.category;
      const val = p.label || p.value;
      if (cat && val && Object.prototype.hasOwnProperty.call(favoriteVotes, cat)) {
        favoriteVotes[cat][val] = (favoriteVotes[cat][val] || 0) + 1;
      }
    } else if (ev.event_type === 'mindwave_embed_event') {
      const fApp = 'MindWave Embed';
      const fName = p.eventName || 'mindwave_embed_event';
      const key = `${fApp}::${fName}`;
      if (!features[key]) features[key] = { app: fApp, feature: fName, count: 0 };
      features[key].count += 1;
    } else if (ev.event_type === 'sphinx_embed_event') {
      const fApp = 'Sphinx Embed';
      const fName = p.eventName || 'sphinx_embed_event';
      const key = `${fApp}::${fName}`;
      if (!features[key]) features[key] = { app: fApp, feature: fName, count: 0 };
      features[key].count += 1;
    } else if (ev.event_type === 'maya_embed_event') {
      const fApp = 'Maya Embed';
      const fName = p.eventName || 'maya_embed_event';
      const key = `${fApp}::${fName}`;
      if (!features[key]) features[key] = { app: fApp, feature: fName, count: 0 };
      features[key].count += 1;
    } else if (
      ev.event_type === 'feature_usage' ||
      ev.event_type === 'intent_event' ||
      ev.event_type === 'maya_handoff' ||
      ev.event_type === 'chatbot_event'
    ) {
      const fApp = ev.app_name || p.appId || meta.appId || 'Global';
      const fName = p.eventName || p.featureName || ev.event_type;
      const key = `${fApp}::${fName}`;
      if (!features[key]) features[key] = { app: fApp, feature: fName, count: 0 };
      features[key].count += 1;

      if (CHATBOT_EVENT_NAMES.has(fName)) {
        const mApp = String(p.appId || meta.appId || p.appName || fApp || 'sentaient').toLowerCase();
        const botId = String(p.botId || meta.botId || 'default').trim() || 'default';
        const appBucket = ensureMayaApp(mApp);
        const botBucket = ensureBotBucket(appBucket, botId);

        if (fName === 'maya_turn_completed' || fName === 'maya_query' || fName === 'maya_handoff') {
          appBucket.turns += 1;
          botBucket.turns += 1;
        }
        if (fName === 'maya_query') {
          appBucket.queries += 1;
          botBucket.queries += 1;
        } else if (fName === 'maya_turn_completed') {
          appBucket.completedTurns += 1;
          botBucket.completedTurns += 1;
          if (p.voiceSpoken || meta.voiceSpoken) {
            appBucket.voiceTurns += 1;
            botBucket.voiceTurns += 1;
          }
        } else if (fName === 'chatbot_open') {
          appBucket.opens += 1;
          botBucket.opens += 1;
        } else if (fName === 'chatbot_close') {
          const dwell = Math.max(0, Number(p.dwellSeconds ?? meta.dwellSeconds) || 0);
          appBucket.dwellSeconds += dwell;
          botBucket.dwellSeconds += dwell;
        } else if (fName === 'chatbot_action_executed') {
          appBucket.actionsExecuted += 1;
          botBucket.actionsExecuted += 1;
        } else if (fName === 'chatbot_voice_event') {
          const vEvent = p.voiceEvent || meta.voiceEvent;
          if (vEvent === 'tts_start') {
            appBucket.voiceTurns += 1;
            botBucket.voiceTurns += 1;
          }
        }

        const lat = Number(p.latencyMs ?? meta.latencyMs) || 0;
        if (lat > 0) {
          appBucket.totalLatencyMs += lat;
          appBucket.avgLatencyMs = Math.round(appBucket.totalLatencyMs / Math.max(1, appBucket.completedTurns || appBucket.turns));
          botBucket.totalLatencyMs += lat;
          botBucket.avgLatencyMs = Math.round(botBucket.totalLatencyMs / Math.max(1, botBucket.completedTurns || botBucket.turns));
        }
        const topicHint = p.query || meta.query || p.mayaTopic || meta.mayaTopic || '';
        if (topicHint && appBucket.topics.length < 10) {
          appBucket.topics.push(String(topicHint).slice(0, 90));
        }
      }
    }
  }

  const totalVisitors = sessions.length || 1;
  const totalSecondsOnSite = sessions.reduce((acc, s) => acc + (s.totalDurationSeconds || 0), 0);
  const avgSecondsOnSite = Math.round(totalSecondsOnSite / totalVisitors);
  const avgEngagement = Math.round(sessions.reduce((acc, s) => acc + (s.engagementScore || 50), 0) / totalVisitors);
  const avgCsat =
    feedback.length > 0
      ? (feedback.reduce((acc, f) => acc + (Number(f.rating) || 5), 0) / feedback.length).toFixed(1)
      : '5.0';
  const avgIntentScore = Math.round(
    sessions.reduce((acc, s) => acc + (s.behavioral?.intentScore || 20), 0) / totalVisitors
  );
  const highIntentSessions = sessions.filter((s) => (s.behavioral?.intentScore || 0) >= 70).length;
  const corporateAccounts = sessions.filter((s) => s.firmographics?.accountType === 'Corporate').length;

  const mindwaveEmbed = aggregateMindWaveEmbed(eventRows);
  const sphinxEmbed = aggregateSphinxEmbed(eventRows);
  const mayaEmbed = aggregateMayaEmbed(eventRows);

  return {
    source: 'supabase',
    kpis: {
      totalSessions: sessions.length,
      totalSecondsOnSite,
      avgSecondsOnSite,
      avgEngagementScore: avgEngagement,
      csatScore: avgCsat,
      totalErrors: errors.length,
      totalFeedback: feedback.length,
      avgIntentScore,
      highIntentSessions,
      corporateAccounts,
      mindwavePlays: mindwaveEmbed.totalPlays,
      mindwaveListenSeconds: mindwaveEmbed.totalListenSeconds,
      mindwaveActiveHosts: mindwaveEmbed.uniqueHosts,
      sphinxOpens: sphinxEmbed.totalOpens,
      sphinxProfileSaves: sphinxEmbed.profileSaves,
      sphinxActiveHosts: sphinxEmbed.uniqueHosts,
      mayaEmbedImpressions: mayaEmbed.totalImpressions,
      mayaEmbedOpens: mayaEmbed.totalOpens,
      mayaEmbedTurns: mayaEmbed.totalTurns,
      mayaEmbedActiveSeconds: mayaEmbed.totalActiveSeconds,
      mayaEmbedActiveHosts: mayaEmbed.uniqueHosts,
      mayaEmbedLeads: mayaEmbed.totalLeads,
    },
    audience: {
      byChannel: countBy(sessions, (s) => s.demographics?.acquisitionChannel || 'Direct'),
      byTimezone: countBy(sessions, (s) => s.demographics?.timezone || 'Unknown').slice(0, 8),
      byLocale: countBy(sessions, (s) => s.demographics?.locale || 'en-US'),
      byPersona: countBy(sessions, (s) => s.behavioral?.inferredPersona || 'Explorer'),
      byIntentTier: countBy(sessions, (s) => s.behavioral?.intentTier || 'Cold'),
      byIndustry: countBy(sessions.filter((s) => s.firmographics?.industry), (s) => s.firmographics.industry),
      byStack: countBy(sessions.filter((s) => s.firmographics?.selectedStack), (s) => s.firmographics.selectedStack),
      byBrowser: countBy(sessions, (s) => s.technographics?.browser || 'Other'),
      byOS: countBy(sessions, (s) => s.technographics?.os || 'Other'),
      webgpuCount: sessions.filter((s) => s.technographics?.webgpu).length,
      webgl2Count: sessions.filter((s) => s.technographics?.webgl2).length,
    },
    sessions,
    worlds,
    apps,
    features,
    mayaByApp,
    mindwaveEmbed,
    sphinxEmbed,
    mayaEmbed,
    abExperiments: aggregateAbExperiments(sessions, eventRows, feedback),
    favoriteVotes,
    errors,
    securityIncidents: securityIncidents.slice(0, 50),
    feedback,
  };
}

exports.handler = async (event) => {
  const secHeaders = getSecurityHeaders(event, { allowPublicEmbeds: true, methods: 'GET, POST, OPTIONS' });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: secHeaders, body: '' };
  }

  const cfg = getSupabaseConfig();

  if (event.httpMethod === 'GET') {
    const auth = await verifyBearerAuth(event);
    if (!auth.authenticated || !auth.uid) {
      return {
        statusCode: 401,
        headers: secHeaders,
        body: JSON.stringify({ error: 'Unauthorized: Bearer authentication required for analytics telemetry.' }),
      };
    }
    if (!auth.isAdmin) {
      return {
        statusCode: 403,
        headers: secHeaders,
        body: JSON.stringify({ error: 'Forbidden: @sentaient.com Admin role required.' }),
      };
    }

    if (!cfg.enabled) {
      return {
        statusCode: 200,
        headers: secHeaders,
        body: JSON.stringify({ source: 'local-only', sessions: [] }),
      };
    }

    try {
      const [sessRes, evRes] = await Promise.all([
        supabaseRequest(cfg, 'analytics_sessions?order=updated_at.desc&limit=500'),
        supabaseRequest(cfg, 'analytics_events?order=created_at.desc&limit=500'),
      ]);

      if (!sessRes.ok || !evRes.ok) {
        return {
          statusCode: 200,
          headers: secHeaders,
          body: JSON.stringify({ source: 'local-only', sessions: [] }),
        };
      }

      const [sessionRows, eventRows] = await Promise.all([sessRes.json(), evRes.json()]);
      const aggregated = aggregateRemoteData(
        Array.isArray(sessionRows) ? sessionRows : [],
        Array.isArray(eventRows) ? eventRows : []
      );
      return {
        statusCode: 200,
        headers: secHeaders,
        body: JSON.stringify(aggregated),
      };
    } catch (err) {
      console.error('[Analytics Query Error]', err);
      return {
        statusCode: 200,
        headers: secHeaders,
        body: JSON.stringify({ source: 'local-only', sessions: [] }),
      };
    }
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: secHeaders, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  const rl = checkRateLimit(`analytics:${getClientIp(event)}`, 120, 60_000);
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...secHeaders, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ error: 'Rate limit exceeded' }),
    };
  }

  const parsed = parseJsonBody(event, 128_000);
  if (!parsed.ok) {
    return { statusCode: parsed.statusCode, headers: secHeaders, body: JSON.stringify({ error: parsed.error }) };
  }

  try {
    const body = parsed.data;
    const { type, payload = {} } = body;
    let persisted = false;

    if (cfg.enabled) {
      const tasks = [];
      const sessionSnapshot = type === 'session_sync' ? payload : payload.session;
      const sessionRow = toSessionRow(sessionSnapshot);

      if (sessionRow) {
        tasks.push(
          supabaseRequest(cfg, 'analytics_sessions?on_conflict=session_id', {
            method: 'POST',
            headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
            body: sessionRow,
          })
        );
      }

      const eventTypes = new Set([
        'error_incident',
        'security_incident',
        'lightspeed_recovery',
        'user_feedback',
        'intent_event',
        'subapp_pageview',
        'subapp_heartbeat',
        'world_dwell',
        'app_dwell',
        'feature_usage',
        'signup_conversion',
        'pricing_cta_click',
        'checkout_completed',
        'subscription_started',
        'purchase',
        'payment_succeeded',
        'maya_handoff',
        'favorite_vote',
        'experiment_exposure',
        'experiment_override',
        'auto_tour_metric',
        'mindwave_embed_event',
        'sphinx_embed_event',
        'chatbot_event',
        'maya_embed_event',
      ]);

      if (eventTypes.has(type)) {
        const defaultAppName =
          type === 'mindwave_embed_event'
            ? 'MindWave Embed'
            : type === 'sphinx_embed_event'
            ? 'Sphinx Embed'
            : type === 'chatbot_event'
            ? payload.botId || payload.appName || 'Sphinx Chatbot'
            : type === 'maya_embed_event'
            ? (payload.appId ? `Maya Embed:${payload.appId}` : 'Maya Embed')
            : payload.appName || payload.app || payload.metadata?.appId || null;
        const defaultPath =
          type === 'mindwave_embed_event' || type === 'sphinx_embed_event' || type === 'maya_embed_event'
            ? payload.hostPath || payload.path || '/'
            : payload.path || sessionSnapshot?.entryPath || null;
        tasks.push(
          supabaseRequest(cfg, 'analytics_events', {
            method: 'POST',
            headers: { Prefer: 'return=minimal' },
            body: {
              session_id: payload.sessionId || sessionSnapshot?.sessionId || null,
              visitor_id: payload.visitorId || sessionSnapshot?.visitorId || null,
              event_type: type,
              app_name: defaultAppName,
              path: defaultPath,
              payload,
            },
          })
        );
      }

      if (tasks.length > 0) {
        const results = await Promise.allSettled(tasks);
        persisted = results.some((r) => r.status === 'fulfilled' && r.value?.ok);
      }
    }

    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({
        success: true,
        persisted,
        receivedAt: new Date().toISOString(),
      }),
    };
  } catch (err) {
    console.error('[Analytics Ingest Error]', err);
    return {
      statusCode: 400,
      headers: secHeaders,
      body: JSON.stringify({ error: 'Invalid JSON payload' }),
    };
  }
};

exports._test = {
  aggregateMayaEmbed,
  aggregateMindWaveEmbed,
  aggregateSphinxEmbed,
  aggregateRemoteData,
};
