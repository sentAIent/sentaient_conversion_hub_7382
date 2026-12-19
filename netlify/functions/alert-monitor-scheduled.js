const {
  getFirebaseAdmin,
  getSupabaseConfig,
  verifySyncToken,
  validateProfileId,
  pruneMonitorState,
  COLLECTION_NAME,
} = require('./alert-profile');
const { evaluateProfileInBackground } = require('./lib/alertMonitorEngine');

function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Sync-Token, X-Internal-Key',
    },
    body: JSON.stringify(payload),
  };
}

async function listActiveSupabaseProfiles(sb) {
  const res = await fetch(
    `${sb.url}/rest/v1/${COLLECTION_NAME}?background_monitoring_enabled=eq.true&select=*`,
    {
      headers: {
        apikey: sb.serviceKey,
        Authorization: `Bearer ${sb.serviceKey}`,
      },
    }
  );
  if (!res.ok) {
    throw new Error(`Supabase list failed (${res.status})`);
  }
  const rows = await res.json();
  return (Array.isArray(rows) ? rows : [])
    .map((r) => (r.payload && typeof r.payload === 'object' ? r.payload : r))
    .filter((p) => p && p.backgroundMonitoringEnabled === true && p.prefs?.enabled !== false);
}

async function fetchSupabaseProfile(sb, profileId) {
  const res = await fetch(
    `${sb.url}/rest/v1/${COLLECTION_NAME}?profile_id=eq.${encodeURIComponent(profileId)}&select=*`,
    {
      headers: {
        apikey: sb.serviceKey,
        Authorization: `Bearer ${sb.serviceKey}`,
      },
    }
  );
  if (!res.ok) return null;
  const rows = await res.json();
  if (!Array.isArray(rows) || rows.length === 0) return null;
  return rows[0].payload && typeof rows[0].payload === 'object' ? rows[0].payload : rows[0];
}

async function saveSupabaseMonitorState(sb, profile, nextMonitorState) {
  const updated = {
    ...profile,
    monitorState: pruneMonitorState(nextMonitorState, profile.timezone || 'UTC'),
  };
  await fetch(`${sb.url}/rest/v1/${COLLECTION_NAME}`, {
    method: 'POST',
    headers: {
      apikey: sb.serviceKey,
      Authorization: `Bearer ${sb.serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({
      profile_id: updated.profileId,
      background_monitoring_enabled: updated.backgroundMonitoringEnabled,
      updated_at: updated.updatedAt,
      payload: updated,
    }),
  });
}

async function runSweepAllProfiles(fbAdmin, sb) {
  let activeProfiles = [];
  let storageBackend = 'none';

  if (fbAdmin) {
    storageBackend = 'firestore';
    const db = fbAdmin.firestore();
    const snap = await db
      .collection(COLLECTION_NAME)
      .where('backgroundMonitoringEnabled', '==', true)
      .limit(200)
      .get();
    activeProfiles = snap.docs
      .map((d) => d.data())
      .filter((p) => p && p.prefs?.enabled !== false);
  } else if (sb) {
    storageBackend = 'supabase';
    activeProfiles = await listActiveSupabaseProfiles(sb);
  } else {
    return {
      ok: false,
      unconfigured: true,
      storageBackend: 'none',
      profilesEvaluated: 0,
      alertsTriggered: 0,
      error: 'No cloud storage backend configured for scheduled alert sweeps.',
    };
  }

  let totalAlertsTriggered = 0;
  let totalFeedsChecked = 0;

  for (const prof of activeProfiles) {
    const result = await evaluateProfileInBackground(prof, { env: process.env });
    totalAlertsTriggered += result.alertsTriggered || 0;
    totalFeedsChecked += result.feedsChecked || 0;

    const pruned = pruneMonitorState(result.nextMonitorState, prof.timezone || 'UTC');
    if (fbAdmin) {
      await fbAdmin
        .firestore()
        .collection(COLLECTION_NAME)
        .doc(prof.profileId)
        .set({ monitorState: pruned }, { merge: true });
    } else if (sb) {
      await saveSupabaseMonitorState(sb, prof, pruned);
    }
  }

  return {
    ok: true,
    mode: 'netlify_scheduled',
    storageBackend,
    evaluatedAt: new Date().toISOString(),
    profilesEvaluated: activeProfiles.length,
    totalFeedsChecked,
    alertsTriggered: totalAlertsTriggered,
  };
}

exports.handler = async (event) => {
  if (event?.httpMethod === 'OPTIONS') {
    return jsonResponse(204, {});
  }

  const fbAdmin = getFirebaseAdmin();
  const sb = fbAdmin ? null : getSupabaseConfig();

  // Scheduled cron invocation from Netlify (no httpMethod or body.next_run)
  let parsedBody = {};
  if (event?.body) {
    try {
      parsedBody = JSON.parse(event.body);
    } catch {}
  }

  if (!event?.httpMethod || parsedBody?.next_run) {
    try {
      const summary = await runSweepAllProfiles(fbAdmin, sb);
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(summary),
      };
    } catch (err) {
      return {
        statusCode: 500,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ok: false, error: err?.message || 'Scheduled monitor error' }),
      };
    }
  }

  if (event.httpMethod === 'GET') {
    let activeProfiles = null;
    try {
      if (fbAdmin) {
        const snap = await fbAdmin
          .firestore()
          .collection(COLLECTION_NAME)
          .where('backgroundMonitoringEnabled', '==', true)
          .limit(200)
          .get();
        activeProfiles = snap.size;
      } else if (sb) {
        const list = await listActiveSupabaseProfiles(sb);
        activeProfiles = list.length;
      }
    } catch {}

    return jsonResponse(200, {
      ok: true,
      mode: 'netlify_scheduled',
      schedule: '*/5 * * * *',
      intervalMs: 300_000,
      storageConfigured: Boolean(fbAdmin || sb),
      storageBackend: fbAdmin ? 'firestore' : sb ? 'supabase' : 'none',
      activeProfiles,
    });
  }

  if (event.httpMethod === 'POST') {
    const internalKey = String(event.headers?.['x-internal-key'] || event.headers?.['X-Internal-Key'] || '').trim();
    const configuredKey = String(process.env.AUTOPILOT_INTERNAL_API_KEY || '').trim();

    if (parsedBody.all === true || (internalKey && configuredKey && internalKey === configuredKey)) {
      if (!configuredKey || internalKey !== configuredKey) {
        return jsonResponse(401, { ok: false, error: 'Invalid X-Internal-Key header.' });
      }
      try {
        const summary = await runSweepAllProfiles(fbAdmin, sb);
        return jsonResponse(summary.ok ? 200 : 503, summary);
      } catch (err) {
        return jsonResponse(500, { ok: false, error: err?.message || 'Sweep failed.' });
      }
    }

    if (!fbAdmin && !sb) {
      return jsonResponse(503, {
        ok: false,
        unconfigured: true,
        error: 'Cloud profile storage is not configured in Netlify env.',
      });
    }

    const authHeader = event.headers?.authorization || event.headers?.Authorization || '';
    let uid = null;
    let profileId = String(parsedBody.profileId || event.queryStringParameters?.profileId || '').trim();
    const syncToken = String(
      event.headers?.['x-sync-token'] || event.headers?.['X-Sync-Token'] || parsedBody.syncToken || ''
    ).trim();

    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ') && fbAdmin) {
      try {
        const decoded = await fbAdmin.auth().verifyIdToken(authHeader.slice(7).trim());
        uid = decoded.uid;
        profileId = `uid_${decoded.uid}`;
      } catch {
        return jsonResponse(401, { ok: false, error: 'Invalid Firebase auth token.' });
      }
    }

    if (!validateProfileId(profileId)) {
      return jsonResponse(400, { ok: false, error: 'Valid profileId is required.' });
    }

    try {
      const existing = fbAdmin
        ? (await fbAdmin.firestore().collection(COLLECTION_NAME).doc(profileId).get()).data()
        : await fetchSupabaseProfile(sb, profileId);

      if (!existing) {
        return jsonResponse(404, { ok: false, error: 'Alert profile not found.' });
      }
      const isAuthorized = (uid && existing.uid === uid) || verifySyncToken(existing.tokenHash, syncToken);
      if (!isAuthorized) {
        return jsonResponse(401, { ok: false, error: 'Invalid sync token for this profile.' });
      }

      const evalProfile = {
        ...existing,
        backgroundMonitoringEnabled:
          parsedBody.force === true ? true : existing.backgroundMonitoringEnabled,
      };
      const result = await evaluateProfileInBackground(evalProfile, { env: process.env });
      const pruned = pruneMonitorState(result.nextMonitorState, existing.timezone || 'UTC');

      if (fbAdmin) {
        await fbAdmin.firestore().collection(COLLECTION_NAME).doc(profileId).set({ monitorState: pruned }, { merge: true });
      } else if (sb) {
        await saveSupabaseMonitorState(sb, existing, pruned);
      }

      return jsonResponse(200, {
        ok: true,
        profileId,
        skipped: result.skipped,
        reason: result.reason || null,
        evaluatedAt: result.evaluatedAt,
        feedsChecked: result.feedsChecked,
        candidatesFound: result.candidatesFound || 0,
        alertsTriggered: result.alertsTriggered,
        dispatchedRecords: result.dispatchedRecords,
      });
    } catch (err) {
      return jsonResponse(500, { ok: false, error: err?.message || 'Monitor run error.' });
    }
  }

  return jsonResponse(405, { ok: false, error: 'Method Not Allowed' });
};
