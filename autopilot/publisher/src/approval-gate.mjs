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
