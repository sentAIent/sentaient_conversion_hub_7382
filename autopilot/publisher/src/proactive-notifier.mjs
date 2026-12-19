import { createClient } from '@supabase/supabase-js';

function cleanList(raw) {
  return String(raw || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Builds channel-ready Email HTML, concise SMS copy, and Mobile Push deep-link
 * payloads pointing straight to /autopilot/planner.
 */
export function buildCheckinMessages({
  checkinId,
  horizon = 'week',
  snapshot,
  baseUrl = 'https://sentaient.com',
}) {
  const cleanBase = String(baseUrl || 'https://sentaient.com').replace(/\/+$/, '');
  const deepLink = `${cleanBase}/autopilot/planner?checkin=${encodeURIComponent(checkinId)}&horizon=${encodeURIComponent(horizon)}`;
  const recs = Array.isArray(snapshot?.recommendations) ? snapshot.recommendations.slice(0, 3) : [];
  const t7 = snapshot?.trailing7d || { totalRuns: 0, livePublished: 0, focusSummary: '' };
  const t30 = snapshot?.trailing30d || { totalRuns: 0, livePublished: 0, focusSummary: '' };

  const horizonLabel = horizon === 'day' ? 'Next Day' : horizon === 'month' ? 'Next Month' : 'Next Week';
  const topLine = recs[0]
    ? `${recs[0].brandName} (${recs[0].formatLabel}, score ${recs[0].potentialScore}/99)`
    : 'SentAIent Web Ecosystem Spotlight';

  const emailSubject = `Autopilot Check-In: Plan Your ${horizonLabel} (${recs.length} Top High-Potential Options)`;

  const recsHtml = recs
    .map(
      (r, idx) =>
        `<li style="margin-bottom:10px;">
          <strong>#${idx + 1} ${r.brandName}</strong> — ${r.formatLabel} (Potential: <strong>${r.potentialScore}/99</strong>)<br/>
          <span style="color:#475569;">Hook: "${r.suggestedHook}" • Why: ${(r.reasons || []).join(' • ')}</span>
        </li>`
    )
    .join('');

  const emailHtml = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:640px;margin:0 auto;padding:24px;background:#0f172a;color:#e2e8f0;border-radius:16px;">
      <p style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#38bdf8;margin:0 0 8px;">SentAIent Autopilot Proactive Check-In</p>
      <h2 style="margin:0 0 12px;color:#ffffff;">Ready to approve your ${horizonLabel} content plan?</h2>
      <p style="color:#cbd5e1;font-size:14px;line-height:1.5;">
        <strong>Trailing 7d:</strong> ${t7.focusSummary}<br/>
        <strong>Trailing 30d:</strong> ${t30.focusSummary}
      </p>
      <h3 style="color:#38bdf8;margin:18px 0 8px;">Top Pre-Selected Content Options</h3>
      <ol style="padding-left:20px;font-size:14px;line-height:1.5;">${recsHtml}</ol>
      <p style="margin-top:20px;">
        <a href="${deepLink}" style="display:inline-block;padding:12px 22px;background:#06b6d4;color:#0f172a;font-weight:700;border-radius:10px;text-decoration:none;">
          Open Content Planner &amp; Calendar →
        </a>
      </p>
    </div>
  `.trim();

  const smsBody = `SentAIent Autopilot Check-In (${horizonLabel}): Top pick: ${topLine}. 7d: ${t7.livePublished} live / ${t7.totalRuns} runs. Review options & set your Day/Week/Month plan: ${deepLink}`;

  const pushTitle = `Autopilot Check-In: Plan Your ${horizonLabel}`;
  const pushBody = `Top pick: ${topLine}. Tap to approve your next Day/Week/Month plan & inspect calendar history.`;

  return {
    deepLink,
    emailSubject,
    emailHtml,
    smsBody,
    pushTitle,
    pushBody,
    pushData: {
      route: '/autopilot/planner',
      checkinId,
      horizon,
      url: deepLink,
    },
  };
}

/**
 * Dispatches proactive Autopilot check-in notifications across Email, SMS (Twilio),
 * and Mobile App Push + In-App Supabase prompt records. Never mocks live delivery.
 */
export async function dispatchProactiveCheckin({
  snapshot,
  horizon = 'week',
  channels = ['email', 'sms', 'mobile'],
  dryRun = false,
  baseUrl = 'https://sentaient.com',
  env = process.env,
} = {}) {
  const checkinId = `chk_${Date.now().toString(36)}`;
  const activeChannels = Array.from(
    new Set((channels || []).map((c) => String(c).trim().toLowerCase()).filter(Boolean))
  );
  const messages = buildCheckinMessages({ checkinId, horizon, snapshot, baseUrl });

  const checkinRecord = {
    id: checkinId,
    createdAt: new Date().toISOString(),
    horizon,
    status: 'pending',
    deepLink: messages.deepLink,
    title: messages.pushTitle,
    summary: messages.pushBody,
    topRecommendationIds: (snapshot?.recommendations || []).slice(0, 5).map((r) => r.id),
    channelsAttempted: activeChannels,
  };

  const results = {};

  if (activeChannels.includes('email')) {
    const recipients = cleanList(env.AUTOPILOT_NOTIFY_EMAIL || env.AUTOPILOT_EMAIL_RECIPIENTS);
    if (dryRun) {
      results.email = {
        status: 'dry_run_ready',
        provider: env.RESEND_API_KEY ? 'resend' : env.SENDGRID_API_KEY ? 'sendgrid' : 'unconfigured',
        recipients: recipients.length,
        subject: messages.emailSubject,
      };
    } else if (!recipients.length || (!env.RESEND_API_KEY && !env.SENDGRID_API_KEY)) {
      results.email = {
        status: 'not_configured',
        provider: null,
        detail: 'Set RESEND_API_KEY (or SENDGRID_API_KEY) and AUTOPILOT_NOTIFY_EMAIL.',
      };
    } else if (env.RESEND_API_KEY) {
      try {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: 'SentAIent Autopilot <autopilot@sentaient.com>',
            to: recipients,
            subject: messages.emailSubject,
            html: messages.emailHtml,
          }),
        });
        const data = await res.json().catch(() => null);
        results.email = {
          status: res.ok ? 'sent' : 'error',
          provider: 'resend',
          httpStatus: res.status,
          id: data?.id || null,
        };
      } catch (err) {
        results.email = { status: 'error', provider: 'resend', detail: err.message };
      }
    } else {
      try {
        const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
          method: 'POST',
          headers: { Authorization: `Bearer ${env.SENDGRID_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            personalizations: [{ to: recipients.map((email) => ({ email })) }],
            from: { email: 'autopilot@sentaient.com', name: 'SentAIent Autopilot' },
            subject: messages.emailSubject,
            content: [{ type: 'text/html', value: messages.emailHtml }],
          }),
        });
        results.email = {
          status: res.ok ? 'sent' : 'error',
          provider: 'sendgrid',
          httpStatus: res.status,
        };
      } catch (err) {
        results.email = { status: 'error', provider: 'sendgrid', detail: err.message };
      }
    }
  }

  if (activeChannels.includes('sms')) {
    const phones = cleanList(env.AUTOPILOT_NOTIFY_PHONE);
    const hasTwilio = Boolean(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM_NUMBER);
    if (dryRun) {
      results.sms = {
        status: 'dry_run_ready',
        provider: hasTwilio ? 'twilio' : 'unconfigured',
        recipients: phones.length,
        preview: messages.smsBody,
      };
    } else if (!hasTwilio || phones.length === 0) {
      results.sms = {
        status: 'not_configured',
        provider: null,
        detail: 'Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER, and AUTOPILOT_NOTIFY_PHONE.',
      };
    } else {
      const auth = Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString('base64');
      let sentCount = 0;
      let lastErr = null;
      for (const toPhone of phones) {
        try {
          const body = new URLSearchParams({
            From: env.TWILIO_FROM_NUMBER,
            To: toPhone,
            Body: messages.smsBody,
          });
          const res = await fetch(
            `https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`,
            {
              method: 'POST',
              headers: {
                Authorization: `Basic ${auth}`,
                'Content-Type': 'application/x-www-form-urlencoded',
              },
              body,
            }
          );
          if (res.ok) sentCount += 1;
          else lastErr = `HTTP ${res.status}`;
        } catch (err) {
          lastErr = err.message;
        }
      }
      results.sms = {
        status: sentCount > 0 ? 'sent' : 'error',
        provider: 'twilio',
        sentCount,
        detail: lastErr,
      };
    }
  }

  if (activeChannels.includes('mobile')) {
    const sbUrl = env.NEXT_PUBLIC_SUPABASE_URL || env.VITE_SUPABASE_URL;
    const sbKey =
      env.SUPABASE_SECRET_KEY ||
      env.SUPABASE_SERVICE_ROLE_KEY ||
      env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      env.SUPABASE_PUBLISHABLE_KEY ||
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      env.VITE_SUPABASE_ANON_KEY;
    let inAppSaved = false;
    const tokenSet = new Set(cleanList(env.AUTOPILOT_FCM_TOKENS));

    if (sbUrl && sbKey && !dryRun) {
      try {
        const sb = createClient(sbUrl, sbKey);
        const { error: upsertErr } = await sb.from('autopilot_checkin_prompts').upsert(
          {
            id: checkinId,
            horizon,
            title: messages.pushTitle,
            summary: messages.pushBody,
            deep_link: messages.deepLink,
            status: 'pending',
            recommendations: (snapshot?.recommendations || []).slice(0, 6),
            trailing_summary: {
              trailing7d: snapshot?.trailing7d?.focusSummary || '',
              trailing30d: snapshot?.trailing30d?.focusSummary || '',
            },
          },
          { onConflict: 'id' }
        );
        inAppSaved = !upsertErr;

        const { data: prefRows } = await sb
          .from('autopilot_notification_prefs')
          .select('fcm_token')
          .not('fcm_token', 'is', null)
          .limit(20);
        if (Array.isArray(prefRows)) {
          for (const row of prefRows) {
            if (row?.fcm_token) tokenSet.add(row.fcm_token);
          }
        }
      } catch {
        // Supabase offline
      }
    }

    const tokens = Array.from(tokenSet);
    if (dryRun) {
      results.mobile = {
        status: 'dry_run_ready',
        inAppFeed: 'ready',
        fcmTokensDetected: tokens.length,
        title: messages.pushTitle,
        deepLink: messages.deepLink,
      };
    } else if (tokens.length > 0 && env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      try {
        const { initializeApp, cert, getApps } = await import('firebase-admin/app');
        const { getMessaging } = await import('firebase-admin/messaging');
        const cred = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON);
        const app = getApps().find((a) => a.name === 'autopilotPush') || initializeApp({ credential: cert(cred) }, 'autopilotPush');
        const messaging = getMessaging(app);
        const pushRes = await messaging.sendEachForMulticast({
          tokens,
          notification: { title: messages.pushTitle, body: messages.pushBody },
          data: messages.pushData,
        });
        results.mobile = {
          status: pushRes.successCount > 0 ? 'sent' : inAppSaved ? 'in_app_saved' : 'error',
          provider: 'fcm',
          successCount: pushRes.successCount,
          failureCount: pushRes.failureCount,
          inAppSaved,
        };
      } catch (err) {
        results.mobile = {
          status: inAppSaved ? 'in_app_saved' : 'error',
          provider: 'fcm',
          inAppSaved,
          detail: err.message,
        };
      }
    } else {
      results.mobile = {
        status: inAppSaved ? 'in_app_saved' : 'not_configured',
        provider: inAppSaved ? 'supabase_in_app' : null,
        inAppSaved,
        fcmTokensDetected: tokens.length,
        detail:
          tokens.length === 0
            ? 'No registered mobile FCM token yet (in-app check-in banner still updates via snapshot/Supabase).'
            : 'Set FIREBASE_SERVICE_ACCOUNT_JSON for native APNs/FCM push.',
      };
    }
  }

  return { checkinRecord, messages, results };
}
