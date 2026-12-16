import fs from 'fs';
import path from 'path';
import { buildMayaHandoffUrl, buildTrackingUrl } from './utm.mjs';

export function formatSrtTimestamp(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const totalMs = Math.round(safe * 1000);
  const hours = Math.floor(totalMs / 3600000);
  const minutes = Math.floor((totalMs % 3600000) / 60000);
  const secs = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function buildSubtitleCues(rawText, startSec = 0, endSec = 15) {
  const clean = String(rawText || '')
    .replace(/\[[^\]]+\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return [];

  const words = clean.split(/\s+/).filter(Boolean);
  const chunks = [];
  for (let i = 0; i < words.length; i += 6) {
    chunks.push(words.slice(i, i + 6).join(' '));
  }

  const span = Math.max(0.5, endSec - startSec);
  const totalChars = chunks.reduce((sum, c) => sum + Math.max(4, c.length), 0) || 1;
  let cursor = startSec;

  return chunks.map((text, idx) => {
    const share = (Math.max(4, text.length) / totalChars) * span;
    const cueStart = Math.round(cursor * 100) / 100;
    const cueEnd =
      idx === chunks.length - 1
        ? Math.round(endSec * 100) / 100
        : Math.round(Math.min(endSec, cursor + share) * 100) / 100;
    cursor += share;
    return { text, startSec: cueStart, endSec: Math.max(cueStart + 0.25, cueEnd) };
  });
}

export function exportSubtitlesToSrt(cues) {
  return (cues || [])
    .map(
      (cue, idx) =>
        `${idx + 1}\n${formatSrtTimestamp(cue.startSec)} --> ${formatSrtTimestamp(cue.endSec)}\n${cue.text}\n`
    )
    .join('\n');
}

export function generateAbHookVariants(brand, copy) {
  return [
    {
      id: 'hook_no_store_wait',
      angle: 'Zero App Store Wait',
      headline: copy.hook,
      opener: `Skip the App Store queue — open ${brand.name} directly in your browser today.`,
    },
    {
      id: 'hook_ugc_discovery',
      angle: 'UGC Creator Hook',
      headline: `Wait — ${brand.name} runs live in your browser?`,
      opener: `Nobody told me ${brand.name} works straight from mobile Safari or Chrome with zero install.`,
    },
    {
      id: 'hook_executive_roi',
      angle: 'Executive Value Hook',
      headline: `${brand.name}: ${brand.valueProps?.[0]?.slice(0, 42) || 'Live on sentAIent.com'}`,
      opener: `${brand.tagline} Create a free account at sentaient.com/register.`,
    },
  ];
}

/**
 * Generates an omnichannel Maya export kit (.srt subtitles, HTML email card,
 * blog iframe, website concierge snippet, Reddit Markdown, SMS copy, and
 * Icebreaker native clip payload).
 */
export function buildOmnichannelExportKit({ brand, avatar, format, copy, media, subtitles, lang = 'en', outDir }) {
  const emailUrl = buildTrackingUrl(brand.webUrl, { platform: 'email', brandId: brand.id, angle: format.id });
  const signupUrl = buildTrackingUrl(brand.signupUrl || 'https://sentaient.com/register', {
    platform: 'email',
    brandId: brand.id,
    angle: format.id,
  });
  const embedUrl = buildTrackingUrl(brand.webUrl, { platform: 'embed', brandId: brand.id, angle: format.id });
  const smsUrl = buildTrackingUrl(brand.webUrl, { platform: 'sms', brandId: brand.id, angle: format.id });
  const mayaHandoffUrl = copy.mayaHandoffUrl || buildMayaHandoffUrl({
    brand,
    avatar,
    hook: copy.hook,
    platform: 'omnichannel',
    angle: format.id,
    lang,
  });

  const srtContent = exportSubtitlesToSrt(subtitles);
  const srtPath = path.join(outDir, `${brand.id}_subtitles.srt`);
  fs.writeFileSync(srtPath, srtContent, 'utf-8');

  const safeHook = String(copy.hook || brand.name).replace(/"/g, '&quot;');
  const durationLabel = Math.round(media?.durationSec || 15);
  const avatarLabel = avatar?.shortName || 'Maya AI';

  const emailSubject =
    copy.emailSubject || `${brand.name} is live on the web today (${durationLabel}s ${format.label})`;
  const emailHtml = `<div style="font-family:Inter,Arial,sans-serif;max-width:560px;background:#070d1b;color:#f8fafc;border-radius:16px;padding:20px;border:1px solid #334155;">
  <div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:${brand.accentHex || '#38bdf8'};font-weight:700;margin-bottom:8px;">${brand.name} • Presented by ${avatarLabel} (${format.label})</div>
  <h2 style="margin:0 0 10px 0;font-size:20px;color:#ffffff;">${safeHook}</h2>
  <p style="margin:0 0 16px 0;font-size:14px;line-height:1.5;color:#cbd5e1;">${brand.tagline} No App Store or Play Store wait — launch straight in your browser today.</p>
  <a href="${emailUrl}" style="display:block;text-decoration:none;background:${brand.accentHex || '#38bdf8'};color:#05070e;font-weight:800;text-align:center;padding:13px 18px;border-radius:12px;font-size:14px;">Launch ${brand.name} Live on Web</a>
  <p style="margin:12px 0 0 0;font-size:12px;color:#94a3b8;text-align:center;">New to sentAIent? <a href="${signupUrl}" style="color:#7dd3fc;">Sign up free at sentaient.com/register</a></p>
</div>`;

  const blogIframeHtml = `<div style="position:relative;max-width:720px;margin:24px auto;border-radius:16px;overflow:hidden;border:1px solid rgba(148,163,184,0.28);background:#020617;">
  <iframe src="${embedUrl}" title="${safeHook}" width="100%" height="${format.aspectRatios?.[0] === '9:16' ? '560' : '420'}" style="border:0;display:block;" allow="autoplay; microphone" loading="lazy"></iframe>
</div>`;

  const websiteWidgetHtml = `<script src="https://sentaient.com/maya-concierge.js" defer></script>
<a href="${embedUrl}" data-sentaient-clip="true" data-avatar="${avatarLabel}" data-format="${format.id}">${brand.name}: ${safeHook}</a>`;

  const redditTitle =
    copy.redditTitle || `${brand.name} (${format.label}): live in your browser today while mobile store approvals finish`;
  const redditMarkdown =
    copy.redditPost ||
    `**${copy.hook}**\n\n${brand.tagline}\n\n${(brand.valueProps || []).map((v) => `- ${v}`).join('\n')}\n\nTry it directly in your browser (no app store download required): [${brand.webUrl}](${buildTrackingUrl(brand.webUrl, { platform: 'reddit', brandId: brand.id, angle: format.id })})\n\nFree signup: [sentaient.com/register](${buildTrackingUrl(brand.signupUrl, { platform: 'reddit', brandId: brand.id, angle: format.id })})`;

  const smsText = `${copy.hook} — ${brand.tagline} Open ${brand.name} right in your browser: ${smsUrl}`;

  const icebreakerFeedPayload = {
    brandId: brand.id,
    brandName: brand.name,
    formatId: format.id,
    avatarName: avatarLabel,
    avatarRole: avatar?.roleTitle || 'AI Presenter',
    lang,
    title: copy.hook,
    script: copy.voiceoverScript,
    ctaUrl: buildTrackingUrl(brand.webUrl, { platform: 'icebreaker', brandId: brand.id, angle: format.id }),
    signupUrl: buildTrackingUrl(brand.signupUrl, { platform: 'icebreaker', brandId: brand.id, angle: format.id }),
    mayaHandoffUrl,
    durationSec: media?.durationSec || 15,
  };

  const abHookVariants = generateAbHookVariants(brand, copy);
  const kit = {
    formatId: format.id,
    avatarId: avatar?.id || null,
    avatarName: avatarLabel,
    lang,
    mayaHandoffUrl,
    webAppHandoffUrl: copy.webAppHandoffUrl || brand.webUrl,
    srtPath,
    emailSubject,
    emailHtml,
    blogIframeHtml,
    websiteWidgetHtml,
    redditTitle,
    redditMarkdown,
    smsText,
    icebreakerFeedPayload,
    abHookVariants,
  };

  const channelKitPath = path.join(outDir, `${brand.id}_channel_kit.json`);
  fs.writeFileSync(channelKitPath, JSON.stringify(kit, null, 2), 'utf-8');

  return { ...kit, channelKitPath };
}
