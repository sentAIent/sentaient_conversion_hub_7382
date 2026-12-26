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
  const feedback = [];
  const mayaByApp = {};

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
    } else if (ev.event_type === 'user_feedback') {
      feedback.push(p);
    } else if (
      ev.event_type === 'feature_usage' ||
      ev.event_type === 'intent_event' ||
      ev.event_type === 'maya_handoff'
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
    errors,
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
        'user_feedback',
        'intent_event',
        'subapp_pageview',
        'subapp_heartbeat',
        'world_dwell',
        'app_dwell',
        'feature_usage',
        'signup_conversion',
        'maya_handoff',
      ]);

      if (eventTypes.has(type)) {
        tasks.push(
          supabaseRequest(cfg, 'analytics_events', {
            method: 'POST',
            headers: { Prefer: 'return=minimal' },
            body: {
              session_id: payload.sessionId || sessionSnapshot?.sessionId || null,
              visitor_id: payload.visitorId || sessionSnapshot?.visitorId || null,
              event_type: type,
              app_name: payload.appName || payload.app || payload.metadata?.appId || null,
              path: payload.path || sessionSnapshot?.entryPath || null,
              payload,
            },
          })
        );
      }

      if (tasks.length > 0) {
        const results = await Promise.all(tasks);
        persisted = results.some((r) => r.ok);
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
