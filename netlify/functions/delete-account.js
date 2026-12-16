const crypto = require('crypto');
const admin = require('firebase-admin');
const {
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  getSupabaseServiceConfig,
  parseJsonBody,
  verifyBearerAuth,
} = require('./_security');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function getFirebaseAdmin() {
  try {
    if (!admin.apps.length) {
      const projectId = process.env.FIREBASE_PROJECT_ID;
      const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
      const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
      if (!projectId || !clientEmail || !privateKey) return null;
      admin.initializeApp({
        credential: admin.credential.cert({ projectId, clientEmail, privateKey }),
      });
    }
    return admin;
  } catch {
    return null;
  }
}

async function deleteSupabaseUserRows(cfg, { uid, email }) {
  if (!cfg.enabled) return [];
  const headers = {
    apikey: cfg.key,
    Authorization: `Bearer ${cfg.key}`,
  };
  const purged = [];
  const tasks = [];

  if (uid) {
    tasks.push(
      fetch(`${cfg.url}/rest/v1/maya_user_sync_state?user_id=eq.${encodeURIComponent(uid)}`, {
        method: 'DELETE',
        headers,
      }).then((r) => { if (r.ok) purged.push('supabase:maya_user_sync_state'); })
    );
  }

  if (email) {
    const enc = encodeURIComponent(email);
    tasks.push(
      fetch(`${cfg.url}/rest/v1/passport_accounts?email=eq.${enc}`, {
        method: 'DELETE',
        headers,
      }).then((r) => { if (r.ok) purged.push('supabase:passport_accounts'); }),
      fetch(`${cfg.url}/rest/v1/passport_credit_ledger?email=eq.${enc}`, {
        method: 'DELETE',
        headers,
      }).then((r) => { if (r.ok) purged.push('supabase:passport_credit_ledger'); }),
      fetch(`${cfg.url}/rest/v1/passport_referrals?or=(referrer_email.eq.${enc},referee_email.eq.${enc})`, {
        method: 'DELETE',
        headers,
      }).then((r) => { if (r.ok) purged.push('supabase:passport_referrals'); }),
      fetch(`${cfg.url}/rest/v1/assessment_leads?email=eq.${enc}`, {
        method: 'DELETE',
        headers,
      }).then((r) => { if (r.ok) purged.push('supabase:assessment_leads'); }),
      fetch(`${cfg.url}/rest/v1/autopilot_campaigns?email=eq.${enc}`, {
        method: 'DELETE',
        headers,
      }).then((r) => { if (r.ok) purged.push('supabase:autopilot_campaigns'); })
    );
  }

  await Promise.allSettled(tasks);
  return purged;
}

async function deleteFirebaseUserRecords({ uid }) {
  if (!uid) return [];
  const fb = getFirebaseAdmin();
  if (!fb) return [];
  const purged = [];
  try {
    const db = fb.firestore();
    await Promise.allSettled([
      db.collection('users').doc(uid).delete().then(() => purged.push('firestore:users')),
      db.collection('subscriptions').doc(uid).delete().then(() => purged.push('firestore:subscriptions')),
    ]);
    await fb.auth().deleteUser(uid);
    purged.push('firebase:auth_user');
  } catch (err) {
    console.warn('[DeleteAccount] Firebase purge warning:', err?.message || err);
  }
  return purged;
}

async function notifyDeletionSupport({ referenceId, email, notes, mode, purgedTargets }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;
  const supportEmail = process.env.CONTACT_RECIPIENT_EMAIL || 'support@sentaient.com';
  const fromEmail = process.env.CONTACT_FROM_EMAIL || 'sentAIent Privacy <support@sentaient.com>';
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [email, supportEmail],
        reply_to: supportEmail,
        subject: `Account Deletion ${mode === 'immediate_purge' ? 'Completed' : 'Request'} — ${referenceId}`,
        text: [
          `Reference ID: ${referenceId}`,
          `Email: ${email}`,
          `Status: ${mode}`,
          purgedTargets.length ? `Purged stores: ${purgedTargets.join(', ')}` : 'Pending 72h privacy queue verification.',
          notes ? `Notes: ${notes}` : null,
        ]
          .filter(Boolean)
          .join('\n'),
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, { methods: 'POST, OPTIONS' });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ ok: false, error: 'Method Not Allowed' }) };
  }

  const rl = checkRateLimit(`delete-account:${getClientIp(event)}`, 5, 300_000);
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ ok: false, error: 'Too many requests. Please wait before retrying.' }),
    };
  }

  const parsed = parseJsonBody(event, 16_384);
  if (!parsed.ok) {
    return { statusCode: parsed.statusCode, headers, body: JSON.stringify({ ok: false, error: parsed.error }) };
  }

  const auth = await verifyBearerAuth(event);
  const requestedUserId = String(parsed.data.userId || '').trim();
  const hasAuthHeader = Boolean(event.headers?.authorization || event.headers?.Authorization);
  if (!auth.authenticated && (hasAuthHeader || requestedUserId)) {
    return {
      statusCode: 401,
      headers,
      body: JSON.stringify({ ok: false, error: 'Unauthorized - Valid authentication token required.' }),
    };
  }
  const cleanEmail = String(parsed.data.email || auth.email || '').trim().toLowerCase();
  const notes = String(parsed.data.notes || '').trim().slice(0, 1000);

  if (!auth.authenticated && (!cleanEmail || !EMAIL_REGEX.test(cleanEmail))) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ ok: false, error: 'Provide a valid email address or sign in to delete your account.' }),
    };
  }

  if (auth.authenticated && requestedUserId && requestedUserId !== auth.uid && !auth.isAdmin) {
    return {
      statusCode: 403,
      headers,
      body: JSON.stringify({ ok: false, error: 'Forbidden - Cannot delete another user account' }),
    };
  }

  const cfg = getSupabaseServiceConfig();
  const referenceId = `DEL-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  if (auth.authenticated && auth.uid) {
    const targetUid = requestedUserId && auth.isAdmin ? requestedUserId : auth.uid;
    const targetEmail = (auth.isAdmin && EMAIL_REGEX.test(cleanEmail)) ? cleanEmail : auth.email || cleanEmail;

    const [sbPurged, fbPurged] = await Promise.all([
      deleteSupabaseUserRows(cfg, { uid: targetUid, email: targetEmail }),
      deleteFirebaseUserRecords({ uid: targetUid }),
    ]);
    const purgedTargets = [...sbPurged, ...fbPurged];

    if (cfg.enabled) {
      await fetch(`${cfg.url}/rest/v1/account_deletion_requests`, {
        method: 'POST',
        headers: {
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          reference_id: referenceId,
          email: targetEmail || 'authenticated-uid',
          user_id: targetUid,
          notes,
          status: 'completed',
          purged_targets: purgedTargets,
        }),
      }).catch(() => {});
    }

    const emailed = targetEmail
      ? await notifyDeletionSupport({
          referenceId,
          email: targetEmail,
          notes,
          mode: 'immediate_purge',
          purgedTargets,
        })
      : false;

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        mode: 'immediate_purge',
        referenceId,
        userId: targetUid,
        purgedTargets,
        emailed,
        message: 'Verified cloud account data has been permanently purged.',
      }),
    };
  }

  // Unauthenticated deletion request: record verification ticket in Supabase + notify privacy desk
  let persisted = false;
  if (cfg.enabled) {
    const res = await fetch(`${cfg.url}/rest/v1/account_deletion_requests`, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        reference_id: referenceId,
        email: cleanEmail,
        user_id: null,
        notes,
        status: 'pending_verification',
        purged_targets: [],
      }),
    }).catch(() => null);
    persisted = Boolean(res?.ok);
  }

  const emailed = await notifyDeletionSupport({
    referenceId,
    email: cleanEmail,
    notes,
    mode: 'ticket_recorded',
    purgedTargets: [],
  });

  if (!persisted && !emailed) {
    return {
      statusCode: 503,
      headers,
      body: JSON.stringify({
        ok: false,
        error: 'Cloud deletion queue is temporarily unavailable. Please email support@sentaient.com directly.',
      }),
    };
  }

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      ok: true,
      mode: 'ticket_recorded',
      referenceId,
      persisted,
      emailed,
      message: `Deletion ticket ${referenceId} logged for ${cleanEmail}. Verification & cloud purge complete within 72 hours.`,
    }),
  };
};
