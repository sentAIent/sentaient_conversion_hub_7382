import fs from 'fs';
import path from 'path';
import { PUBLISHER_ROOT, REPO_ROOT, loadPublisherEnv } from './env.mjs';
import { loadRemoteJsonState, saveRemoteJsonState } from './library-publisher.mjs';
import { loadScheduleConfigSynced, normalizeReportingConfig } from './schedule-config.mjs';
import { loadHealthStateSynced } from './health-watchdog.mjs';

export const REMOTE_DAILY_REPORT_STATUS_OBJECT = 'daily-report-status.json';

function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function splitIntoChunks(lines = [], maxLen = 3700) {
  const chunks = [];
  let cur = '';
  for (const line of lines) {
    const next = cur ? `${cur}\n${line}` : line;
    if (next.length > maxLen && cur) {
      chunks.push(cur);
      cur = line;
    } else {
      cur = next;
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

function formatDateLabel(date = new Date(), tz = 'America/Los_Angeles') {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function renderHtmlTable(headers = [], rows = []) {
  if (!rows.length) return '<p style="color:#94a3b8;font-size:12px;">Awaiting initial data points.</p>';
  const ths = headers.map((h) => `<th style="text-align:left;padding:6px 8px;border-bottom:1px solid #334155;color:#94a3b8;font-size:11px;">${escHtml(h)}</th>`).join('');
  const trs = rows
    .map(
      (r) =>
        `<tr>${r.map((cell) => `<td style="padding:6px 8px;border-bottom:1px solid #1e293b;color:#e2e8f0;font-size:12px;">${escHtml(cell)}</td>`).join('')}</tr>`
    )
    .join('');
  return `<table style="width:100%;border-collapse:collapse;margin-top:6px;"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>`;
}

/**
 * Builds rich Telegram chunks, dark-mode agency HTML email digest, and concise SMS summary
 * honoring `reportingConfig.includeSections`.
 */
export function buildDailyAnalyticsReport({
  evalReport = {},
  healthStatus = {},
  reportingConfig = {},
  now = new Date(),
  resultsUrl = 'https://sentaient.com/autopilot/planner?tab=results',
} = {}) {
  const cfg = normalizeReportingConfig(reportingConfig);
  const sec = cfg.includeSections;
  const dateLabel = formatDateLabel(now, cfg.timezone);
  const totals = evalReport?.totals || {};
  const deep = evalReport?.deepAnalytics || {};
  const views = Number(totals.actualViews || totals.views || 0);
  const reach = Number(totals.reach || 0);
  const likes = Number(totals.likes || 0);
  const eng = Number(totals.actualEngagements || totals.engagements || 0);
  const avgEngRate = views > 0 ? Math.round((eng / views) * 10000) / 100 : 0;
  const trackedCount = Number(evalReport?.totalPublishedTracked || deep?.totalPostsAnalyzed || 0);
  const conversions = Number(evalReport?.totalConversions || 0);
  const revenueDollars = ((Number(evalReport?.totalRevenueCents) || 0) / 100).toFixed(2);
  const openIncidents = Object.values(healthStatus?.incidents || {}).filter((i) => i?.status === 'open');

  const tgLines = [
    `📊 SENTAIENT AUTOPILOT — DAILY DEEP ANALYTICS (${dateLabel})`,
    `Full Lab: ${resultsUrl}`,
    '',
  ];
  const htmlSections = [];

  // 1. Executive Summary
  if (sec.executiveSummary) {
    tgLines.push(
      `🏆 EXECUTIVE SUMMARY`,
      `• Views: ${views.toLocaleString()} | Reach: ${reach.toLocaleString()} | Engagements: ${eng} (${avgEngRate}%)`,
      `• Likes: ${likes} | Tracked Posts: ${trackedCount} | Conversions: ${conversions} ($${revenueDollars})`,
      ''
    );
    htmlSections.push(`
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:16px 0;">
        <div style="background:#1e293b;padding:12px;border-radius:10px;"><div style="font-size:10px;color:#94a3b8;text-transform:uppercase;">Views</div><div style="font-size:22px;font-weight:800;color:#22d3ee;">${views.toLocaleString()}</div></div>
        <div style="background:#1e293b;padding:12px;border-radius:10px;"><div style="font-size:10px;color:#94a3b8;text-transform:uppercase;">Engagements</div><div style="font-size:22px;font-weight:800;color:#34d399;">${eng} <span style="font-size:12px;">(${avgEngRate}%)</span></div></div>
        <div style="background:#1e293b;padding:12px;border-radius:10px;"><div style="font-size:10px;color:#94a3b8;text-transform:uppercase;">Tracked Posts</div><div style="font-size:22px;font-weight:800;color:#f8fafc;">${trackedCount}</div></div>
        <div style="background:#1e293b;padding:12px;border-radius:10px;"><div style="font-size:10px;color:#94a3b8;text-transform:uppercase;">Reach</div><div style="font-size:18px;font-weight:700;color:#e2e8f0;">${reach.toLocaleString()}</div></div>
        <div style="background:#1e293b;padding:12px;border-radius:10px;"><div style="font-size:10px;color:#94a3b8;text-transform:uppercase;">Conversions</div><div style="font-size:18px;font-weight:700;color:#fbbf24;">${conversions}</div></div>
        <div style="background:#1e293b;padding:12px;border-radius:10px;"><div style="font-size:10px;color:#94a3b8;text-transform:uppercase;">Revenue</div><div style="font-size:18px;font-weight:700;color:#34d399;">$${revenueDollars}</div></div>
      </div>
    `);
  }

  // 2. Titles & Subtitles
  if (sec.titleAndSubtitleAnalysis && deep?.titleAnalysis) {
    const topOpenings = (deep.titleAnalysis.openingTypes || []).slice(0, 3);
    const topWords = (deep.titleAnalysis.wordCountBuckets || []).slice(0, 3);
    const topTitles = (deep.titleAnalysis.topTitles || []).slice(0, 4);
    const topSubs = (deep.subtitleAnalysis?.topSubtitles || []).slice(0, 3);

    tgLines.push(`✍️ TITLES & SUBTITLES`);
    if (topOpenings.length) tgLines.push(`• Openings: ${topOpenings.map((o) => `${o.key}=${o.avgViews}v`).join(' | ')}`);
    if (topWords.length) tgLines.push(`• Length: ${topWords.map((w) => `${w.key}=${w.avgViews}v`).join(' | ')}`);
    for (const t of topTitles.slice(0, 3)) {
      tgLines.push(`  - [${t.brandName}] "${String(t.headline || '').slice(0, 52)}" → ${t.views}v / ${t.engagements} eng`);
    }
    if (topSubs.length) {
      tgLines.push(`• Top Subtitle: [${topSubs[0].brandName}] "${String(topSubs[0].subtitle || '').slice(0, 64)}" (${topSubs[0].views}v)`);
    }
    tgLines.push('');

    htmlSections.push(`
      <h3 style="color:#38bdf8;margin:20px 0 6px;">Titles, Hooks &amp; Subtitles</h3>
      ${renderHtmlTable(
        ['Brand', 'Headline', 'Opening', 'Words', 'Views', 'Eng %'],
        topTitles.map((t) => [t.brandName, t.headline, t.openingType, t.wordCount, t.views, `${t.engagementRate}%`])
      )}
      ${topSubs.length ? `<div style="margin-top:10px;font-size:12px;color:#cbd5e1;"><strong>Top Subtitles:</strong> ${topSubs.map((s) => `${escHtml(s.brandName)}: "${escHtml(s.subtitle)}" (${s.views}v)`).join(' • ')}</div>` : ''}
    `);
  }

  // 3. Text Copy & Hashtags
  if (sec.textAndHashtagAnalysis) {
    const structs = (deep?.textCopyAnalysis?.structureSignals || []).slice(0, 4);
    const tags = (deep?.hashtagAnalysis?.perHashtagLeaderboard || []).slice(0, 8);
    tgLines.push(`#️⃣ TEXT & HASHTAGS`);
    if (structs.length) {
      tgLines.push(`• Copy signals: ${structs.map((s) => `${s.key}=${s.avgViews}v`).join(' | ')}`);
    }
    if (tags.length) {
      tgLines.push(`• Top tags: ${tags.slice(0, 6).map((t) => `${t.key}(${t.avgViews}v)`).join(' ')}`);
    } else {
      tgLines.push(`• Hashtags: Tracking starts with all new traced publishes.`);
    }
    tgLines.push('');

    htmlSections.push(`
      <h3 style="color:#a78bfa;margin:20px 0 6px;">Copy Structure &amp; Hashtag Leaderboard</h3>
      ${structs.length ? renderHtmlTable(['Signal', 'Posts', 'Avg Views', 'Avg Eng %'], structs.map((s) => [s.key, s.count, s.avgViews, `${s.avgEngRate}%`])) : ''}
      ${renderHtmlTable(['Hashtag', 'Uses', 'Total Views', 'Avg Views', 'Eng %'], tags.map((t) => [t.key, t.count, t.views, t.avgViews, `${t.avgEngRate}%`]))}
    `);
  }

  // 4. Visuals & Formats
  if (sec.visualsAndFormats && deep?.visualsAnalysis) {
    const fmts = (deep.visualsAnalysis.postFormats || []).slice(0, 5);
    const archs = (deep.visualsAnalysis.archetypes || []).slice(0, 5);
    const pols = (deep.visualsAnalysis.polarities || []).slice(0, 4);
    tgLines.push(`🎨 VISUALS, FORMATS & POLARITY`);
    if (fmts.length) tgLines.push(`• Formats: ${fmts.map((f) => `${f.key}=${f.avgViews}v/${f.avgEngRate}%`).join(' | ')}`);
    if (archs.length) tgLines.push(`• Archetypes: ${archs.slice(0, 3).map((a) => `${a.key}=${a.avgViews}v`).join(' | ')}`);
    if (pols.length) tgLines.push(`• Polarity: ${pols.map((p) => `${p.key}=${p.avgViews}v`).join(' | ')}`);
    tgLines.push('');

    htmlSections.push(`
      <h3 style="color:#f472b6;margin:20px 0 6px;">Visuals, Formats &amp; Color Polarity</h3>
      ${renderHtmlTable(['Format', 'Posts', 'Views', 'Avg Views', 'Eng %'], fmts.map((f) => [f.key, f.count, f.views, f.avgViews, `${f.avgEngRate}%`]))}
      ${renderHtmlTable(['Archetype', 'Posts', 'Views', 'Avg Views', 'Eng %'], archs.map((a) => [a.key, a.count, a.views, a.avgViews, `${a.avgEngRate}%`]))}
    `);
  }

  // 5. Alternatives Considered / Counterfactual Audit
  if (sec.alternativesAudit && deep?.alternativesAnalysis) {
    const sum = deep.alternativesAnalysis.summary || {};
    const audits = (deep.alternativesAnalysis.recentDecisionAudits || []).slice(0, 4);
    tgLines.push(`🧪 ALTERNATIVES CONSIDERED (COUNTERFACTUALS)`);
    tgLines.push(`• Traced Posts: ${sum.postsWithTraces || 0} | Alternatives Logged: ${sum.totalAlternativesLogged || 0}`);
    for (const a of audits.slice(0, 2)) {
      const altTitle = a.alternatives?.titles?.[0]?.text || 'none logged';
      tgLines.push(`  - ${a.brandName}: Picked "${String(a.selected?.title || '').slice(0, 34)}" over "${String(altTitle).slice(0, 34)}" → ${a.verdict}`);
    }
    tgLines.push('');

    htmlSections.push(`
      <h3 style="color:#fbbf24;margin:20px 0 6px;">Alternatives Considered During Production (${sum.totalAlternativesLogged || 0} logged)</h3>
      ${renderHtmlTable(
        ['Brand', 'Selected Headline / Format', 'Top Alternative Considered', 'Views', 'Verdict'],
        audits.map((a) => [
          a.brandName,
          `${a.selected?.title || ''} (${a.selected?.format || ''})`,
          a.alternatives?.titles?.[0]?.text || a.alternatives?.formats?.[0]?.format || 'Baseline',
          a.views,
          a.verdict,
        ])
      )}
    `);
  }

  // 6. Health & Self-Healing
  if (sec.healthAndSelfHealing) {
    const statusLabel = openIncidents.length === 0 ? 'ALL SYSTEMS HEALTHY' : `${openIncidents.length} OPEN INCIDENT(S)`;
    tgLines.push(
      `🩺 HEALTH & SELF-HEALING`,
      `• Status: ${statusLabel} | Auto-Heals: ${healthStatus?.totalSelfHealsSucceeded || 0}/${healthStatus?.totalSelfHealsAttempted || 0}`,
      ''
    );
    htmlSections.push(`
      <h3 style="color:${openIncidents.length === 0 ? '#34d399' : '#f87171'};margin:20px 0 6px;">Watchdog Health: ${statusLabel}</h3>
      <p style="font-size:12px;color:#cbd5e1;margin:0;">Autonomous self-heals succeeded: <strong>${healthStatus?.totalSelfHealsSucceeded || 0}</strong> of ${healthStatus?.totalSelfHealsAttempted || 0} attempted.${openIncidents.length ? ` Open: ${openIncidents.map((i) => escHtml(i.title)).join(', ')}` : ''}</p>
    `);
  }

  // 6b. Funnel Attribution (Comments -> DMs -> Maya Replies -> Sales)
  const funnel = evalReport?.funnelAttribution || deep?.funnelAttribution || null;
  if (funnel) {
    const fRev = ((Number(funnel.revenueCents) || 0) / 100).toFixed(2);
    tgLines.push(
      `💬 FUNNEL: COMMENTS → DMs → SALES`,
      `• Comments Replied: ${funnel.commentsReplied || 0} | DMs Sent: ${funnel.dmsSent || 0} | Maya DM Replies: ${funnel.dmRepliesHandled || 0}`,
      `• Escalations: ${funnel.dmEscalations || 0} | Checkouts: ${funnel.checkouts || 0} (${funnel.dmToSaleRate || 0}% DM→Sale) | $${fRev}`,
      ''
    );
    htmlSections.push(`
      <h3 style="color:#34d399;margin:20px 0 6px;">Full-Funnel Attribution (Comments → DMs → Sales)</h3>
      ${renderHtmlTable(
        ['Comments Replied', 'DMs Sent', 'Maya DM Replies', 'Escalations', 'Checkouts', 'DM→Sale %', 'Revenue'],
        [[funnel.commentsReplied || 0, funnel.dmsSent || 0, funnel.dmRepliesHandled || 0, funnel.dmEscalations || 0, funnel.checkouts || 0, `${funnel.dmToSaleRate || 0}%`, `$${fRev}`]]
      )}
    `);
  }

  // 6c. Trial Reel Winners & Sequel Queue
  const trialEval = evalReport?.trialReelEvaluation || null;
  if (trialEval && (trialEval.totalTrialReels > 0 || (trialEval.winners || []).length > 0)) {
    const topWinners = (trialEval.winners || []).slice(0, 3);
    tgLines.push(
      `🎬 TRIAL REELS & SEQUEL QUEUE`,
      `• Total: ${trialEval.totalTrialReels} | Winners: ${trialEval.winnersCount} | Testing: ${trialEval.testingCount} | Retired: ${trialEval.retiredCount}`,
      ...topWinners.map((w) => `  - [${w.brandName}] "${String(w.winningTitle || '').slice(0, 44)}" (${w.views}v, ${w.engagementRate}% eng)`),
      ''
    );
    htmlSections.push(`
      <h3 style="color:#c084fc;margin:20px 0 6px;">Trial Reel Winners &amp; Sequel Queue</h3>
      ${renderHtmlTable(
        ['Brand', 'Winning Title', 'Views', 'Eng %', 'Recommended Sequel'],
        topWinners.map((w) => [w.brandName, w.winningTitle, w.views, `${w.engagementRate}%`, w.sequelAngle])
      )}
    `);
  }

  // 6d. Autonomous Pricing & Promo Advisor
  const pricingAdv = evalReport?.pricingRecommendations || null;
  if (pricingAdv && Array.isArray(pricingAdv.recommendations) && pricingAdv.recommendations.length > 0) {
    const topRecs = pricingAdv.recommendations.slice(0, 3);
    tgLines.push(
      `💵 PRICING & PROMO ADVISOR`,
      ...topRecs.map((r) => `• [${String(r.severity || 'info').toUpperCase()}] ${r.title} — ${r.rationale}`),
      ''
    );
    htmlSections.push(`
      <h3 style="color:#fbbf24;margin:20px 0 6px;">Autonomous Pricing &amp; Promo Advisor</h3>
      ${renderHtmlTable(
        ['Priority', 'Brand', 'Recommendation', 'Rationale'],
        topRecs.map((r) => [String(r.severity || '').toUpperCase(), r.brandId, r.title, r.rationale])
      )}
    `);
  }

  // 7. Next-Day Recommendations
  if (sec.nextDayRecommendations) {
    const insights = [
      ...(deep?.strategicInsights || []),
      ...(evalReport?.improvementDirectives || []),
    ].slice(0, 5);
    if (insights.length) {
      tgLines.push(`🎯 NEXT-DAY RECOMMENDATIONS`);
      for (const s of insights) tgLines.push(`• ${s}`);
      htmlSections.push(`
        <h3 style="color:#22d3ee;margin:20px 0 6px;">Autonomous Next-Day Recommendations</h3>
        <ul style="color:#e2e8f0;font-size:12px;line-height:1.6;padding-left:18px;margin:4px 0;">
          ${insights.map((s) => `<li>${escHtml(s)}</li>`).join('')}
        </ul>
      `);
    }
  }

  const emailSubject = `SentAIent Autopilot Daily Analytics (${dateLabel}) — ${views.toLocaleString()} views, ${eng} eng (${avgEngRate}%)`;
  const emailHtml = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:680px;margin:0 auto;padding:24px;background:#0b1120;color:#e2e8f0;border-radius:16px;border:1px solid #1e293b;">
      <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#22d3ee;font-weight:700;">SentAIent Autopilot • Deep Content Intelligence</div>
      <h2 style="margin:6px 0 2px;color:#ffffff;">Daily Analytics &amp; Production Audit — ${escHtml(dateLabel)}</h2>
      <p style="font-size:12px;color:#94a3b8;margin:0;">Element-level performance across titles, subtitles, text, visuals, hashtags &amp; alternatives considered.</p>
      ${htmlSections.join('\n')}
      <p style="margin-top:24px;text-align:center;">
        <a href="${escHtml(resultsUrl)}" style="display:inline-block;padding:12px 22px;background:linear-gradient(90deg,#06b6d4,#10b981);color:#0f172a;font-weight:800;border-radius:10px;text-decoration:none;">Open Full Deep Analytics Lab →</a>
      </p>
    </div>
  `.trim();

  const smsText = `Autopilot Daily (${dateLabel}): ${views} views, ${eng} eng (${avgEngRate}%), ${trackedCount} posts. Health: ${openIncidents.length === 0 ? 'OK' : openIncidents.length + ' open'}. Full report: ${resultsUrl}`.slice(0, 300);

  return {
    dateLabel,
    emailSubject,
    emailHtml,
    telegramChunks: splitIntoChunks(tgLines, 3700),
    smsText,
  };
}

/**
 * Dispatches the daily analytics report to ALL configured destinations:
 * Telegram chat IDs, multiple Email addresses (Resend/SendGrid), multiple SMS numbers (Twilio),
 * Slack & Discord webhooks. Never mocks unconfigured delivery.
 */
export async function dispatchDailyAnalyticsReport({
  evalReport = {},
  healthStatus = {},
  reportingConfig = {},
  dryRun = false,
  env = process.env,
  fetchImpl = fetch,
  resultsUrl = 'https://sentaient.com/autopilot/planner?tab=results',
  now = new Date(),
} = {}) {
  const cfg = normalizeReportingConfig(reportingConfig);
  const report = buildDailyAnalyticsReport({ evalReport, healthStatus, reportingConfig: cfg, now, resultsUrl });

  const tgTargets = cfg.telegramChatIds.length > 0
    ? cfg.telegramChatIds
    : env.TELEGRAM_CHAT_ID
    ? [String(env.TELEGRAM_CHAT_ID).trim()]
    : [];
  const emailTargets = cfg.emails.length > 0
    ? cfg.emails
    : String(env.AUTOPILOT_NOTIFY_EMAIL || env.AUTOPILOT_EMAIL_RECIPIENTS || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
  const smsTargets = cfg.smsNumbers.length > 0
    ? cfg.smsNumbers
    : String(env.AUTOPILOT_NOTIFY_PHONE || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const delivery = {};

  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      sentAt: now.toISOString(),
      reportMeta: {
        dateLabel: report.dateLabel,
        emailSubject: report.emailSubject,
        telegramChunks: report.telegramChunks.length,
        smsLength: report.smsText.length,
      },
      plannedTargets: {
        telegram: cfg.channels.telegram ? tgTargets.length : 0,
        email: cfg.channels.email ? emailTargets.length : 0,
        sms: cfg.channels.sms ? smsTargets.length : 0,
        slack: cfg.channels.slack && Boolean(cfg.slackWebhookUrl || env.SLACK_WEBHOOK_URL),
        discord: cfg.channels.discord && Boolean(cfg.discordWebhookUrl || env.DISCORD_WEBHOOK_URL),
      },
    };
  }

  // 1. Telegram (supports multiple chat IDs & chunked long reports)
  if (cfg.channels.telegram) {
    if (!env.TELEGRAM_BOT_TOKEN || tgTargets.length === 0) {
      delivery.telegram = { status: 'not_configured', sentCount: 0, detail: 'Missing TELEGRAM_BOT_TOKEN or chat ID.' };
    } else {
      let sentCount = 0;
      let lastErr = null;
      for (const chatId of tgTargets) {
        let chatOk = true;
        for (const chunk of report.telegramChunks) {
          try {
            const res = await fetchImpl(
              `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ chat_id: chatId, text: chunk, disable_web_page_preview: true }),
              }
            );
            if (!res.ok) {
              chatOk = false;
              lastErr = `HTTP ${res.status}`;
            }
          } catch (err) {
            chatOk = false;
            lastErr = err?.message || 'network_error';
          }
        }
        if (chatOk) sentCount += 1;
      }
      delivery.telegram = {
        status: sentCount > 0 ? 'sent' : 'error',
        sentCount,
        targetCount: tgTargets.length,
        ...(lastErr ? { detail: lastErr } : {}),
      };
    }
  }

  // 2. Email (supports multiple recipients via Resend or SendGrid)
  if (cfg.channels.email) {
    if (emailTargets.length === 0) {
      delivery.email = { status: 'not_configured', sentCount: 0, detail: 'No email addresses configured.' };
    } else if (env.RESEND_API_KEY) {
      try {
        const res = await fetchImpl('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: 'SentAIent Autopilot <autopilot@sentaient.com>',
            to: emailTargets,
            subject: report.emailSubject,
            html: report.emailHtml,
          }),
        });
        delivery.email = {
          status: res.ok ? 'sent' : 'error',
          provider: 'resend',
          sentCount: res.ok ? emailTargets.length : 0,
          targetCount: emailTargets.length,
          httpStatus: res.status,
        };
      } catch (err) {
        delivery.email = { status: 'error', provider: 'resend', sentCount: 0, detail: err?.message };
      }
    } else if (env.SENDGRID_API_KEY) {
      try {
        const res = await fetchImpl('https://api.sendgrid.com/v3/mail/send', {
          method: 'POST',
          headers: { Authorization: `Bearer ${env.SENDGRID_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            personalizations: [{ to: emailTargets.map((email) => ({ email })) }],
            from: { email: 'autopilot@sentaient.com', name: 'SentAIent Autopilot' },
            subject: report.emailSubject,
            content: [{ type: 'text/html', value: report.emailHtml }],
          }),
        });
        delivery.email = {
          status: res.ok ? 'sent' : 'error',
          provider: 'sendgrid',
          sentCount: res.ok ? emailTargets.length : 0,
          targetCount: emailTargets.length,
          httpStatus: res.status,
        };
      } catch (err) {
        delivery.email = { status: 'error', provider: 'sendgrid', sentCount: 0, detail: err?.message };
      }
    } else {
      delivery.email = {
        status: 'not_configured',
        sentCount: 0,
        targetCount: emailTargets.length,
        detail: 'Add RESEND_API_KEY or SENDGRID_API_KEY in GitHub Secrets / Netlify env to enable email delivery.',
      };
    }
  }

  // 3. SMS (supports multiple E.164 phone numbers via Twilio)
  if (cfg.channels.sms) {
    const hasTwilio = Boolean(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM_NUMBER);
    if (!hasTwilio || smsTargets.length === 0) {
      delivery.sms = {
        status: 'not_configured',
        sentCount: 0,
        targetCount: smsTargets.length,
        detail: hasTwilio ? 'No SMS numbers configured.' : 'Add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER.',
      };
    } else {
      const auth = Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString('base64');
      let sentCount = 0;
      let lastErr = null;
      for (const phone of smsTargets) {
        try {
          const form = new URLSearchParams({ From: env.TWILIO_FROM_NUMBER, To: phone, Body: report.smsText });
          const res = await fetchImpl(
            `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(env.TWILIO_ACCOUNT_SID)}/Messages.json`,
            {
              method: 'POST',
              headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
              body: form.toString(),
            }
          );
          if (res.ok) sentCount += 1;
          else lastErr = `HTTP ${res.status}`;
        } catch (err) {
          lastErr = err?.message;
        }
      }
      delivery.sms = {
        status: sentCount > 0 ? 'sent' : 'error',
        provider: 'twilio',
        sentCount,
        targetCount: smsTargets.length,
        ...(lastErr ? { detail: lastErr } : {}),
      };
    }
  }

  // 4. Slack
  if (cfg.channels.slack) {
    const url = cfg.slackWebhookUrl || env.SLACK_WEBHOOK_URL || '';
    if (!url) {
      delivery.slack = { status: 'not_configured', detail: 'No Slack webhook URL configured.' };
    } else {
      try {
        const res = await fetchImpl(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: report.telegramChunks.join('\n\n').slice(0, 3900) }),
        });
        delivery.slack = { status: res.ok ? 'sent' : 'error', httpStatus: res.status };
      } catch (err) {
        delivery.slack = { status: 'error', detail: err?.message };
      }
    }
  }

  // 5. Discord
  if (cfg.channels.discord) {
    const url = cfg.discordWebhookUrl || env.DISCORD_WEBHOOK_URL || '';
    if (!url) {
      delivery.discord = { status: 'not_configured', detail: 'No Discord webhook URL configured.' };
    } else {
      try {
        const res = await fetchImpl(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: report.telegramChunks[0]?.slice(0, 1900) || report.smsText }),
        });
        delivery.discord = { status: res.ok ? 'sent' : 'error', httpStatus: res.status };
      } catch (err) {
        delivery.discord = { status: 'error', detail: err?.message };
      }
    }
  }

  const summary = {
    ok: Object.values(delivery).some((d) => d?.status === 'sent'),
    dryRun: false,
    sentAt: now.toISOString(),
    dateLabel: report.dateLabel,
    emailSubject: report.emailSubject,
    delivery,
  };
  await saveRemoteJsonState(REMOTE_DAILY_REPORT_STATUS_OBJECT, summary, env).catch(() => false);
  return summary;
}

async function cliMain() {
  loadPublisherEnv();
  const argv = process.argv.slice(2);
  const dryRun = argv.includes('--dry-run');
  const force = argv.includes('--force');
  const getVal = (flag) => {
    const idx = argv.indexOf(flag);
    return idx !== -1 && argv[idx + 1] && !argv[idx + 1].startsWith('--') ? argv[idx + 1] : null;
  };

  const scheduleCfg = await loadScheduleConfigSynced();
  const reportingConfig = { ...(scheduleCfg.reportingConfig || {}) };
  const emailsArg = getVal('--emails');
  const smsArg = getVal('--sms');
  if (emailsArg) reportingConfig.emails = emailsArg;
  if (smsArg) reportingConfig.smsNumbers = smsArg;

  if (!force && !dryRun && reportingConfig.enabled === false) {
    console.log('[DailyReport] Reporting is disabled in Settings — skipping.');
    return;
  }

  let evalReport = await loadRemoteJsonState('autopilot-eval-report.json');
  if (!evalReport) {
    const localPath = path.join(REPO_ROOT, 'public', 'data', 'autopilot-eval-report.json');
    if (fs.existsSync(localPath)) {
      evalReport = JSON.parse(fs.readFileSync(localPath, 'utf-8'));
    }
  }
  const healthStatus = await loadHealthStateSynced();
  const res = await dispatchDailyAnalyticsReport({
    evalReport: evalReport || {},
    healthStatus: healthStatus || {},
    reportingConfig,
    dryRun,
  });

  console.log('\n=== AUTOPILOT DAILY ANALYTICS REPORT ===');
  console.log(JSON.stringify(res, null, 2));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  cliMain().catch((err) => {
    console.error('[DailyReport] Fatal error:', err?.message || err);
    process.exit(1);
  });
}
