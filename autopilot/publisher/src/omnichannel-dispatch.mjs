import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { REPO_ROOT } from './env.mjs';

async function sendEmailViaResend({ apiKey, to, subject, html, from = 'Maya AI at sentAIent <autopilot@sentaient.com>' }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to, subject, html }),
  });
  const data = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data };
}

async function sendEmailViaSendGrid({ apiKey, to, subject, html, fromEmail = 'autopilot@sentaient.com' }) {
  const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      personalizations: [{ to: to.map((email) => ({ email })) }],
      from: { email: fromEmail, name: 'Maya AI at sentAIent' },
      subject,
      content: [{ type: 'text/html', value: html }],
    }),
  });
  return { ok: res.ok, status: res.status };
}

/**
 * Publishes secondary channels from the Maya Omnichannel Export Kit:
 * 1) Icebreaker native feed (`icebreaker_autopilot_feed` Supabase table)
 * 2) On-site Maya daily briefing (`maya_daily_briefings` table + `public/data/latest-maya-briefing.json`)
 * 3) Optional HTML email digest via Resend or SendGrid (`--send-email`)
 */
export async function dispatchOmnichannelExtras({
  runId,
  brand,
  angle,
  format,
  avatar,
  copy,
  media,
  channelKit,
  lang = 'en',
  dryRun = false,
  sendEmail = false,
  syncSiteBriefing = false,
  env = process.env,
}) {
  const kit =
    channelKit ||
    (media?.channelKitPath && fs.existsSync(media.channelKitPath)
      ? JSON.parse(fs.readFileSync(media.channelKitPath, 'utf-8'))
      : null);

  const summary = {
    icebreakerFeed: 'skipped',
    mayaBriefingSync: 'skipped',
    siteBriefingFile: null,
    emailDigest: 'skipped',
  };

  const briefingPayload = {
    id: runId,
    updatedAt: new Date().toISOString(),
    brandId: brand.id,
    brandName: brand.name,
    angleId: angle?.id || 'web_launch',
    formatId: format?.id || 'vertical_avatar_reel',
    formatLabel: format?.label || 'Maya Avatar Reel',
    avatarId: avatar?.id || null,
    avatarName: avatar?.shortName || 'Maya AI',
    avatarRole: avatar?.roleTitle || 'AI Presenter',
    lang,
    hook: copy.hook,
    script: copy.voiceoverScript,
    mayaHandoffUrl: copy.mayaHandoffUrl || null,
    webAppHandoffUrl: copy.webAppHandoffUrl || brand.webUrl,
    signupUrl: copy.primarySignupUrl || brand.signupUrl,
    durationSec: media?.durationSec || 15,
    highlights: brand.valueProps || [],
  };

  if (syncSiteBriefing || !dryRun) {
    const outPath = path.join(REPO_ROOT, 'public', 'data', 'latest-maya-briefing.json');
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(briefingPayload, null, 2), 'utf-8');
    summary.siteBriefingFile = outPath;
    summary.mayaBriefingSync = dryRun ? 'synced_local_preview' : 'synced_local';
  }

  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL || env.VITE_SUPABASE_URL || env.SUPABASE_URL;
  const supabaseKey =
    env.SUPABASE_SECRET_KEY ||
    env.SUPABASE_SERVICE_ROLE_KEY ||
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    env.SUPABASE_PUBLISHABLE_KEY ||
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    env.VITE_SUPABASE_ANON_KEY;

  if (dryRun) {
    summary.icebreakerFeed = kit?.icebreakerFeedPayload ? 'dry_run_ready' : 'skipped';
    summary.emailDigest = sendEmail ? 'dry_run_preview' : 'skipped_flag_off';
    return summary;
  }

  if (supabaseUrl && supabaseKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);

      if (kit?.icebreakerFeedPayload) {
        const { error: iceErr } = await supabase.from('icebreaker_autopilot_feed').upsert(
          {
            id: runId,
            brand_id: brand.id,
            brand_name: brand.name,
            format_id: format?.id || 'vertical_avatar_reel',
            avatar_name: avatar?.shortName || 'Maya AI',
            title: copy.hook,
            script: copy.voiceoverScript,
            cta_url: kit.icebreakerFeedPayload.ctaUrl,
            signup_url: kit.icebreakerFeedPayload.signupUrl,
            maya_handoff_url: copy.mayaHandoffUrl || null,
            duration_sec: Math.round(media?.durationSec || 15),
            lang,
            payload: kit.icebreakerFeedPayload,
          },
          { onConflict: 'id' }
        );
        summary.icebreakerFeed = iceErr ? `error:${iceErr.message}` : 'published';
      }

      const { error: briefErr } = await supabase.from('maya_daily_briefings').upsert(
        {
          id: runId,
          brand_id: brand.id,
          brand_name: brand.name,
          format_id: format?.id || 'vertical_avatar_reel',
          avatar_id: avatar?.id || null,
          avatar_name: avatar?.shortName || 'Maya AI',
          hook: copy.hook,
          script: copy.voiceoverScript,
          web_url: briefingPayload.webAppHandoffUrl,
          maya_handoff_url: briefingPayload.mayaHandoffUrl,
          lang,
          payload: briefingPayload,
        },
        { onConflict: 'id' }
      );
      summary.mayaBriefingSync = briefErr
        ? `${summary.mayaBriefingSync}:supabase_err:${briefErr.message}`
        : 'published';
    } catch (err) {
      summary.icebreakerFeed = `error:${err.message}`;
    }
  }

  if (sendEmail && kit?.emailHtml) {
    const recipients = String(env.AUTOPILOT_EMAIL_RECIPIENTS || env.ANALYTICS_RECIPIENT || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (recipients.length === 0) {
      summary.emailDigest = 'skipped_no_recipients';
    } else if (env.RESEND_API_KEY) {
      const res = await sendEmailViaResend({
        apiKey: env.RESEND_API_KEY,
        to: recipients,
        subject: kit.emailSubject || `${brand.name} — ${copy.hook}`,
        html: kit.emailHtml,
      });
      summary.emailDigest = res.ok ? 'sent_resend' : `failed_resend_${res.status}`;
    } else if (env.SENDGRID_API_KEY) {
      const res = await sendEmailViaSendGrid({
        apiKey: env.SENDGRID_API_KEY,
        to: recipients,
        subject: kit.emailSubject || `${brand.name} — ${copy.hook}`,
        html: kit.emailHtml,
      });
      summary.emailDigest = res.ok ? 'sent_sendgrid' : `failed_sendgrid_${res.status}`;
    } else {
      summary.emailDigest = 'skipped_no_provider';
    }
  }

  return summary;
}
