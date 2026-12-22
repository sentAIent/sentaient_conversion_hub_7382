import fs from 'fs';
import path from 'path';
import { PUBLISHER_ROOT } from './env.mjs';

/**
 * Halts live publishing behind an approval gate, saving a pending manifest and
 * alerting Slack/Discord webhooks with the copy, media preview paths, and approval CLI command.
 */
export async function requestApprovalWebhook({
  runId,
  brand,
  angle,
  format,
  avatar,
  copy,
  media,
  lang = 'en',
  env = process.env,
}) {
  const logsDir = path.join(PUBLISHER_ROOT, 'logs');
  fs.mkdirSync(logsDir, { recursive: true });

  const pendingFile = path.join(logsDir, `pending_${runId}.json`);
  const payload = {
    runId,
    createdAt: new Date().toISOString(),
    status: 'awaiting_approval',
    brandId: brand.id,
    brandName: brand.name,
    angleId: angle?.id || 'web_launch',
    formatId: format?.id || 'vertical_avatar_reel',
    avatarId: avatar?.id || null,
    avatarName: avatar?.shortName || 'Maya AI',
    lang,
    hook: copy.hook,
    youtubeTitle: copy.youtubeTitle,
    xPost: copy.xPost,
    videoPath: media?.videoPath || null,
    landscapeVideoPath: media?.landscapeVideoPath || null,
    cardPath: media?.cardPath || null,
    approveCommand: `node autopilot/publisher/src/run.mjs --brand ${brand.id} --angle ${angle?.id || 'auto'} --format ${format?.id || 'auto'} --avatar ${avatar?.id || 'auto'} --lang ${lang} --approved`,
  };

  fs.writeFileSync(pendingFile, JSON.stringify(payload, null, 2), 'utf-8');

  const webhooksNotified = [];
  const summaryText = `*Autopilot Approval Needed* (${brand.name} • ${format?.label || format?.id} • ${lang.toUpperCase()})\n*Hook:* ${copy.hook}\n*Avatar:* ${payload.avatarName}\n*Approve:* \`${payload.approveCommand}\``;

  if (env.SLACK_WEBHOOK_URL) {
    try {
      const res = await fetch(env.SLACK_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: summaryText }),
      });
      if (res.ok) webhooksNotified.push('slack');
    } catch {
      // Non-fatal if Slack webhook fails
    }
  }

  if (env.DISCORD_WEBHOOK_URL) {
    try {
      const res = await fetch(env.DISCORD_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: `**Autopilot Approval Needed** — **${brand.name}** (${format?.label || format?.id})`,
          embeds: [
            {
              title: copy.hook,
              description: `${copy.shortPost.slice(0, 320)}\n\nRun to approve:\n\`${payload.approveCommand}\``,
              color: 5814783,
            },
          ],
        }),
      });
      if (res.ok) webhooksNotified.push('discord');
    } catch {
      // Non-fatal
    }
  }

  return {
    overallStatus: 'awaiting_approval',
    connectedAccountsReady: false,
    pendingFile,
    webhooksNotified,
    platformsAttempted: [],
  };
}

export async function notifyPublishWebhook({ runId, brand, format, publishResult, env = process.env }) {
  const sent = [];
  const msg = `[Autopilot] ${brand.name} (${format?.id || 'reel'}) status=${publishResult?.overallStatus} platforms=${(publishResult?.platformsAttempted || []).join(',')}`;

  if (env.SLACK_WEBHOOK_URL) {
    try {
      const res = await fetch(env.SLACK_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: msg }),
      });
      if (res.ok) sent.push('slack');
    } catch {}
  }
  if (env.DISCORD_WEBHOOK_URL) {
    try {
      const res = await fetch(env.DISCORD_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: msg }),
      });
      if (res.ok) sent.push('discord');
    } catch {}
  }
  return { runId, notified: sent };
}

/**
 * Sends a one-time approval alert when all >= threshold (default 80%) Autopilot library
 * posts are drained and only lowest-tier (default 70–79%) posts remain queued.
 * Holds those posts until the user explicitly toggles Allow Lowest Tier ON in Settings.
 */
export async function notifyLowestTierReached({
  lowestTierCount = 0,
  topSamples = [],
  threshold = 80,
  floor = 70,
  settingsUrl = 'https://sentaient.com/autopilot/planner',
  env = process.env,
  fetchImpl = fetch,
} = {}) {
  const tierLabel = `${floor}–${threshold - 1}%`;
  const sampleLines = (topSamples || [])
    .slice(0, 3)
    .map((s) => `• [${s.score}%] ${s.brandName || s.brandId}: ${s.title}`)
    .join('\n');

  const message = [
    `⚠️ Autopilot Approval Needed — Lowest Library Tier (${tierLabel})`,
    '',
    `All 90–100% (S-tier) and ${threshold}–89% (A-tier) content library posts are now published!`,
    `${lowestTierCount} posts remain in the lowest tier (${tierLabel}).`,
    sampleLines ? `\nNext in queue:\n${sampleLines}` : '',
    '',
    `Autopilot is HOLDING these ${tierLabel} posts until you approve them.`,
    `Fresh newly generated posts will continue automatically in Hybrid mode.`,
    '',
    `To approve: Open ${settingsUrl} → Schedule & Settings → toggle "Allow Lowest Tier (${tierLabel})" ON and click Save Settings.`,
  ]
    .filter((line, i, arr) => !(line === '' && arr[i - 1] === ''))
    .join('\n');

  const notifiedChannels = [];

  // 1. Telegram (live-verified bot channel)
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    try {
      const res = await fetchImpl(
        `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: env.TELEGRAM_CHAT_ID,
            text: message,
            disable_web_page_preview: true,
          }),
        }
      );
      if (res.ok) notifiedChannels.push('telegram');
    } catch {
      // Non-fatal
    }
  }

  // 2. Email (Resend or SendGrid)
  const emailRecipients = String(env.AUTOPILOT_NOTIFY_EMAIL || env.AUTOPILOT_EMAIL_RECIPIENTS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const subject = `Autopilot Approval Needed: ${lowestTierCount} Lowest-Tier (${tierLabel}) Library Posts Ready`;
  const html = `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#0f172a;color:#e2e8f0;border-radius:14px;">
    <h2 style="color:#fbbf24;margin-top:0;">Autopilot Lowest-Tier Approval Needed (${tierLabel})</h2>
    <p>${message.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br/>')}</p>
    <p style="margin-top:20px;"><a href="${settingsUrl}" style="display:inline-block;padding:12px 20px;background:#22d3ee;color:#0f172a;font-weight:700;border-radius:10px;text-decoration:none;">Review in Schedule &amp; Settings →</a></p>
  </div>`;

  if (emailRecipients.length > 0 && env.RESEND_API_KEY) {
    try {
      const res = await fetchImpl('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'SentAIent Autopilot <autopilot@sentaient.com>',
          to: emailRecipients,
          subject,
          html,
        }),
      });
      if (res.ok) notifiedChannels.push('email_resend');
    } catch {
      // Non-fatal
    }
  } else if (emailRecipients.length > 0 && env.SENDGRID_API_KEY) {
    try {
      const res = await fetchImpl('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.SENDGRID_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [{ to: emailRecipients.map((email) => ({ email })) }],
          from: { email: 'autopilot@sentaient.com', name: 'SentAIent Autopilot' },
          subject,
          content: [{ type: 'text/html', value: html }],
        }),
      });
      if (res.ok) notifiedChannels.push('email_sendgrid');
    } catch {
      // Non-fatal
    }
  }

  // 3. SMS (Twilio)
  if (
    env.TWILIO_ACCOUNT_SID &&
    env.TWILIO_AUTH_TOKEN &&
    env.TWILIO_FROM_NUMBER &&
    env.AUTOPILOT_NOTIFY_PHONE
  ) {
    try {
      const smsBody = `SentAIent Autopilot: All 80-100% library posts done! ${lowestTierCount} posts left in ${tierLabel} (HELD). Approve in Settings: ${settingsUrl}`;
      const auth = Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString('base64');
      const form = new URLSearchParams({
        From: env.TWILIO_FROM_NUMBER,
        To: env.AUTOPILOT_NOTIFY_PHONE,
        Body: smsBody,
      });
      const res = await fetchImpl(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(env.TWILIO_ACCOUNT_SID)}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
        }
      );
      if (res.ok) notifiedChannels.push('sms_twilio');
    } catch {
      // Non-fatal
    }
  }

  // 4. Slack / Discord webhooks
  if (env.SLACK_WEBHOOK_URL) {
    try {
      const res = await fetchImpl(env.SLACK_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: message }),
      });
      if (res.ok) notifiedChannels.push('slack');
    } catch {
      // Non-fatal
    }
  }

  if (env.DISCORD_WEBHOOK_URL) {
    try {
      const res = await fetchImpl(env.DISCORD_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: message }),
      });
      if (res.ok) notifiedChannels.push('discord');
    } catch {
      // Non-fatal
    }
  }

  return { notifiedChannels, lowestTierCount, message };
}
