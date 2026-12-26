const crypto = require('crypto');
const { sendWebPushNotification } = require('./lib/webPushSender');

function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
    body: JSON.stringify(payload),
  };
}

function isPrivateOrBlockedHost(hostname) {
  if (!hostname) return true;
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    h === 'localhost' ||
    h.endsWith('.localhost') ||
    h.endsWith('.local') ||
    h === '::1' ||
    h === '0.0.0.0' ||
    h.startsWith('fe80:') ||
    (h.includes(':') && (h.startsWith('fc') || h.startsWith('fd')))
  ) {
    return true;
  }
  const ipv4Match = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, a, b] = ipv4Match.map(Number);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  return false;
}

function validateSafeHttpsUrl(rawUrl, allowedHosts = null) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { valid: false, error: 'URL is required.' };
  }
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, error: 'Invalid URL format.' };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, error: 'Only HTTPS URLs are permitted.' };
  }
  if (isPrivateOrBlockedHost(parsed.hostname)) {
    return { valid: false, error: 'Private, loopback, or link-local hosts are blocked (SSRF protection).' };
  }
  if (allowedHosts && !allowedHosts.some((h) => parsed.hostname === h || parsed.hostname.endsWith(`.${h}`))) {
    return { valid: false, error: `Host ${parsed.hostname} is not an allowed endpoint for this channel.` };
  }
  return { valid: true, url: parsed.toString() };
}

function getConfiguredProviders(env = process.env) {
  const email = env.RESEND_API_KEY
    ? 'resend'
    : env.SENDGRID_API_KEY
      ? 'sendgrid'
      : env.MAILGUN_API_KEY && env.MAILGUN_DOMAIN
        ? 'mailgun'
        : null;
  const hasTwilio = Boolean(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM_NUMBER);
  const hasTextbelt = Boolean(env.TEXTBELT_API_KEY);
  const sms = hasTextbelt ? 'textbelt' : hasTwilio ? 'twilio' : null;
  return {
    email,
    sms,
    smsProviders: { textbelt: hasTextbelt, twilio: hasTwilio },
    telegramServerBot: Boolean(env.TELEGRAM_BOT_TOKEN),
    pushoverServerApp: Boolean(env.PUSHOVER_APP_TOKEN),
    webPush: Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY),
    vapidPublicKey: env.VAPID_PUBLIC_KEY ? String(env.VAPID_PUBLIC_KEY).trim() : null,
    discord: true,
    slack: true,
    ntfy: true,
    webhook: true,
  };
}

async function checkTextbeltQuota(apiKeyOverride, env = process.env) {
  const key = String(apiKeyOverride || env.TEXTBELT_API_KEY || '').trim();
  if (!key) {
    return { ok: false, quotaRemaining: null, error: 'No Textbelt API key configured.' };
  }
  try {
    const res = await fetchWithTimeout(`https://textbelt.com/quota/${encodeURIComponent(key)}`, { method: 'GET' }, 8000);
    const d = await res.json().catch(() => ({}));
    return {
      ok: Boolean(res.ok && d.success),
      quotaRemaining: typeof d.quotaRemaining === 'number' ? d.quotaRemaining : null,
      keySource: apiKeyOverride ? (key === 'textbelt' ? 'free_test' : 'custom') : 'server',
      error: d?.error || (!res.ok ? `HTTP ${res.status}` : undefined),
    };
  } catch (err) {
    return {
      ok: false,
      quotaRemaining: null,
      error: err?.name === 'AbortError' ? 'Textbelt quota request timed out.' : err?.message || 'Unable to reach Textbelt.',
    };
  }
}

async function detectTelegramChatId(botTokenOverride, env = process.env) {
  const token = String(botTokenOverride || env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!token) {
    return { ok: false, error: 'Enter your Telegram Bot Token first (or set TELEGRAM_BOT_TOKEN on server).' };
  }
  try {
    const res = await fetchWithTimeout(
      `https://api.telegram.org/bot${encodeURIComponent(token)}/getUpdates?limit=10`,
      { method: 'GET' },
      8000
    );
    const d = await res.json().catch(() => ({}));
    if (!res.ok || !d.ok) {
      return { ok: false, error: d?.description || `Telegram HTTP ${res.status}` };
    }
    const updates = Array.isArray(d.result) ? d.result : [];
    for (let i = updates.length - 1; i >= 0; i -= 1) {
      const chat = updates[i]?.message?.chat || updates[i]?.channel_post?.chat || updates[i]?.my_chat_member?.chat;
      if (chat && chat.id != null) {
        const label = chat.username ? `@${chat.username}` : chat.title || chat.first_name || String(chat.id);
        return { ok: true, chatId: String(chat.id), label };
      }
    }
    return { ok: false, error: 'No messages found yet — open your bot in Telegram and send /start, then try again.' };
  } catch (err) {
    return {
      ok: false,
      error: err?.name === 'AbortError' ? 'Telegram request timed out.' : err?.message || 'Unable to reach Telegram.',
    };
  }
}

function severityColorInt(severity) {
  switch (severity) {
    case 'critical':
      return 0xef4444;
    case 'high':
      return 0xf59e0b;
    case 'medium':
      return 0x06b6d4;
    default:
      return 0x64748b;
  }
}

function ntfyPriority(severity) {
  switch (severity) {
    case 'critical':
      return '5';
    case 'high':
      return '4';
    case 'medium':
      return '3';
    default:
      return '2';
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 10000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

function normalizePhoneE164(raw) {
  const cleaned = String(raw || '').trim().replace(/[\s().-]+/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) return `+${cleaned.slice(1).replace(/\D/g, '')}`;
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  return digits ? `+${digits}` : '';
}

function formatDistanceLabel(distanceMeters) {
  if (typeof distanceMeters === 'number' && Number.isFinite(distanceMeters) && distanceMeters > 0) {
    return distanceMeters >= 1000 ? `${(distanceMeters / 1000).toFixed(1)} km` : `${Math.round(distanceMeters)} m`;
  }
  return 'Local Sector';
}

function buildTextSummary(alert) {
  const coordsText = alert.targetCoords
    ? `${Number(alert.targetCoords.lat).toFixed(4)}, ${Number(alert.targetCoords.lng).toFixed(4)}`
    : 'N/A';
  const distKm = formatDistanceLabel(alert.distanceMeters);
  return [
    `[SPHINX ${(alert.severity || 'medium').toUpperCase()} ALERT] ${alert.title}`,
    alert.description,
    alert.actionText ? `Recommended Action: ${alert.actionText}` : null,
    `Category: ${alert.type || 'system_tactical'} | Range: ${distKm} | Coords: ${coordsText}`,
    alert.mapUrl ? `Open in SPHINX: ${alert.mapUrl}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}

function buildHtmlEmail(alert) {
  const sev = String(alert.severity || 'medium').toUpperCase();
  const color = alert.severity === 'critical' ? '#ef4444' : alert.severity === 'high' ? '#f59e0b' : '#06b6d4';
  const coordsText = alert.targetCoords
    ? `${Number(alert.targetCoords.lat).toFixed(4)}, ${Number(alert.targetCoords.lng).toFixed(4)}`
    : 'N/A';
  const distKm = formatDistanceLabel(alert.distanceMeters);

  return `
  <div style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; background:#050811; color:#e2e8f0; padding:24px; border-radius:12px; border:1px solid ${color}; max-width:600px;">
    <div style="font-size:11px; letter-spacing:2px; color:${color}; font-weight:700; margin-bottom:8px;">SPHINX TACTICAL SENTINEL // ${escapeHtml(sev)}</div>
    <h2 style="margin:0 0 10px 0; color:#ffffff; font-size:18px;">${escapeHtml(alert.title)}</h2>
    <p style="margin:0 0 14px 0; color:#cbd5e1; font-size:13px; line-height:1.5;">${escapeHtml(alert.description)}</p>
    ${alert.actionText ? `<p style="margin:0 0 14px 0; color:#67e8f9; font-size:12px;"><strong>Recommended Action:</strong> ${escapeHtml(alert.actionText)}</p>` : ''}
    <table style="width:100%; border-collapse:collapse; font-size:12px; margin-bottom:16px;">
      <tr><td style="padding:6px 0; color:#94a3b8;">Category</td><td style="color:#ffffff; font-weight:700;">${escapeHtml(alert.type || 'tactical')}</td></tr>
      <tr><td style="padding:6px 0; color:#94a3b8;">Range</td><td style="color:#ffffff; font-weight:700;">${escapeHtml(distKm)}</td></tr>
      <tr><td style="padding:6px 0; color:#94a3b8;">Coordinates</td><td style="color:#ffffff; font-weight:700;">${escapeHtml(coordsText)}</td></tr>
      <tr><td style="padding:6px 0; color:#94a3b8;">Time (UTC)</td><td style="color:#ffffff;">${new Date(alert.timestamp || Date.now()).toISOString()}</td></tr>
    </table>
    ${alert.mapUrl ? `<a href="${escapeHtml(alert.mapUrl)}" style="display:inline-block; background:${color}; color:#050811; text-decoration:none; font-weight:700; padding:10px 16px; border-radius:8px; font-size:12px;">OPEN IN SPHINX HUD</a>` : ''}
  </div>`;
}

async function sendEmail(alert, emailCfg, env = process.env) {
  const recipients = Array.isArray(emailCfg?.recipients)
    ? emailCfg.recipients.map((e) => String(e).trim().toLowerCase()).filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e))
    : [];
  if (recipients.length === 0) {
    return { status: 'failed', message: 'No valid email recipients provided.' };
  }

  const fromEmail = env.ALERT_FROM_EMAIL || 'SPHINX Alerts <alerts@sentaient.com>';
  const subject = `[SPHINX ${String(alert.severity || 'medium').toUpperCase()}] ${alert.title}`;
  const textBody = buildTextSummary(alert);
  const htmlBody = buildHtmlEmail(alert);

  if (env.RESEND_API_KEY) {
    const res = await fetchWithTimeout('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: fromEmail, to: recipients, subject, text: textBody, html: htmlBody }),
    });
    const data = await res.json().catch(() => ({}));
    return res.ok
      ? { status: 'delivered', provider: 'resend', detail: `Sent to ${recipients.length} recipient(s)` }
      : { status: 'failed', provider: 'resend', message: data?.message || `HTTP ${res.status}` };
  }

  if (env.SENDGRID_API_KEY) {
    const fromAddr = fromEmail.includes('<') ? fromEmail.match(/<([^>]+)>/)?.[1] || fromEmail : fromEmail;
    const res = await fetchWithTimeout('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.SENDGRID_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        personalizations: [{ to: recipients.map((email) => ({ email })) }],
        from: { email: fromAddr, name: 'SPHINX Tactical Alerts' },
        subject,
        content: [
          { type: 'text/plain', value: textBody },
          { type: 'text/html', value: htmlBody },
        ],
      }),
    });
    return res.ok
      ? { status: 'delivered', provider: 'sendgrid', detail: `Sent to ${recipients.length} recipient(s)` }
      : { status: 'failed', provider: 'sendgrid', message: `HTTP ${res.status}` };
  }

  if (env.MAILGUN_API_KEY && env.MAILGUN_DOMAIN) {
    const form = new URLSearchParams();
    form.set('from', fromEmail);
    recipients.forEach((r) => form.append('to', r));
    form.set('subject', subject);
    form.set('text', textBody);
    form.set('html', htmlBody);
    const auth = Buffer.from(`api:${env.MAILGUN_API_KEY}`).toString('base64');
    const res = await fetchWithTimeout(`https://api.mailgun.net/v3/${encodeURIComponent(env.MAILGUN_DOMAIN)}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    });
    return res.ok
      ? { status: 'delivered', provider: 'mailgun', detail: `Sent to ${recipients.length} recipient(s)` }
      : { status: 'failed', provider: 'mailgun', message: `HTTP ${res.status}` };
  }

  return {
    status: 'unconfigured',
    message: 'Set RESEND_API_KEY, SENDGRID_API_KEY, or MAILGUN_API_KEY + MAILGUN_DOMAIN on the server.',
  };
}

async function sendSms(alert, smsCfg, env = process.env) {
  const recipients = Array.isArray(smsCfg?.recipients)
    ? [...new Set(smsCfg.recipients.map((p) => normalizePhoneE164(p)).filter((p) => /^\+[1-9]\d{7,14}$/.test(p)))]
    : [];
  if (recipients.length === 0) {
    return { status: 'failed', message: 'No valid E.164 phone numbers provided.' };
  }

  const bodyText = buildTextSummary(alert).slice(0, 1500);
  const requestedProvider = smsCfg?.provider || 'auto';
  const tbKey = String(smsCfg?.textbeltApiKey || env.TEXTBELT_API_KEY || '').trim();
  const hasTwilio = Boolean(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM_NUMBER);
  const useTextbelt =
    requestedProvider === 'textbelt' || Boolean(smsCfg?.textbeltApiKey) || (requestedProvider !== 'twilio' && Boolean(tbKey));

  if (useTextbelt) {
    if (!tbKey) {
      return {
        status: 'unconfigured',
        message: 'Add a Textbelt API key in the SMS card (or set TEXTBELT_API_KEY in server env). No Twilio account needed.',
      };
    }
    let sent = 0;
    let lastQuota = null;
    const errors = [];
    for (const phone of recipients) {
      const res = await fetchWithTimeout('https://textbelt.com/text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, message: bodyText, key: tbKey }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.success) {
        sent += 1;
        if (typeof d.quotaRemaining === 'number') lastQuota = d.quotaRemaining;
      } else {
        errors.push(d.error || `HTTP ${res.status}`);
      }
    }
    const quotaNote = lastQuota !== null ? ` (${lastQuota} credit${lastQuota === 1 ? '' : 's'} left)` : '';
    return sent > 0
      ? { status: 'delivered', provider: 'textbelt', detail: `Sent ${sent}/${recipients.length} SMS via Textbelt${quotaNote}`, quotaRemaining: lastQuota }
      : { status: 'failed', provider: 'textbelt', message: errors.join('; ') || 'Textbelt dispatch failed' };
  }

  if (hasTwilio) {
    const auth = Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString('base64');
    let sent = 0;
    const errors = [];
    for (const to of recipients) {
      const form = new URLSearchParams();
      form.set('To', to);
      form.set('From', env.TWILIO_FROM_NUMBER);
      form.set('Body', bodyText);
      const res = await fetchWithTimeout(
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
      if (res.ok) {
        sent += 1;
      } else {
        const d = await res.json().catch(() => ({}));
        errors.push(d?.message || `HTTP ${res.status}`);
      }
    }
    return sent > 0
      ? { status: 'delivered', provider: 'twilio', detail: `Sent ${sent}/${recipients.length} SMS` }
      : { status: 'failed', provider: 'twilio', message: errors.join('; ') || 'Twilio dispatch failed' };
  }

  return {
    status: 'unconfigured',
    message: 'Add a Textbelt API key (no Twilio needed) in the SMS card or set TEXTBELT_API_KEY in server env.',
  };
}

async function sendDiscord(alert, cfg) {
  const check = validateSafeHttpsUrl(cfg?.webhookUrl, ['discord.com', 'discordapp.com']);
  if (!check.valid) return { status: 'failed', message: check.error };
  const coords = alert.targetCoords ? `${Number(alert.targetCoords.lat).toFixed(4)}, ${Number(alert.targetCoords.lng).toFixed(4)}` : 'N/A';
  const distKm = formatDistanceLabel(alert.distanceMeters);
  const res = await fetchWithTimeout(check.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'SPHINX // MAYA SENTINEL',
      embeds: [
        {
          title: `[${String(alert.severity || 'medium').toUpperCase()}] ${alert.title}`,
          description: alert.description,
          color: severityColorInt(alert.severity),
          fields: [
            { name: 'Category', value: String(alert.type || 'tactical'), inline: true },
            { name: 'Range', value: distKm, inline: true },
            { name: 'Coordinates', value: coords, inline: true },
          ],
          ...(alert.mapUrl ? { url: alert.mapUrl } : {}),
          timestamp: new Date(alert.timestamp || Date.now()).toISOString(),
        },
      ],
    }),
  });
  return res.ok
    ? { status: 'delivered', provider: 'discord', detail: 'Delivered to Discord webhook' }
    : { status: 'failed', provider: 'discord', message: `HTTP ${res.status}` };
}

async function sendSlack(alert, cfg) {
  const check = validateSafeHttpsUrl(cfg?.webhookUrl, ['hooks.slack.com']);
  if (!check.valid) return { status: 'failed', message: check.error };
  const color = alert.severity === 'critical' ? '#ef4444' : alert.severity === 'high' ? '#f59e0b' : '#06b6d4';
  const res = await fetchWithTimeout(check.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: `*[SPHINX ${String(alert.severity || 'medium').toUpperCase()}]* ${alert.title}`,
      attachments: [
        {
          color,
          text: buildTextSummary(alert),
          footer: 'SPHINX Tactical Sentinel',
          ts: Math.floor((alert.timestamp || Date.now()) / 1000),
        },
      ],
    }),
  });
  return res.ok
    ? { status: 'delivered', provider: 'slack', detail: 'Delivered to Slack webhook' }
    : { status: 'failed', provider: 'slack', message: `HTTP ${res.status}` };
}

async function sendTelegram(alert, cfg, env = process.env) {
  const token = String(cfg?.botToken || env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatId = String(cfg?.chatId || '').trim();
  if (!token) return { status: 'unconfigured', message: 'Telegram bot token not configured.' };
  if (!chatId) return { status: 'failed', message: 'Telegram chatId is required.' };
  const html = `<b>[SPHINX ${escapeHtml(String(alert.severity || 'medium').toUpperCase())}]</b> ${escapeHtml(alert.title)}\n${escapeHtml(alert.description)}${alert.actionText ? `\n<i>Action: ${escapeHtml(alert.actionText)}</i>` : ''}${alert.mapUrl ? `\n<a href="${escapeHtml(alert.mapUrl)}">Open in SPHINX</a>` : ''}`;
  const res = await fetchWithTimeout(`https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: html, parse_mode: 'HTML', disable_web_page_preview: true }),
  });
  const d = await res.json().catch(() => ({}));
  return res.ok && d.ok
    ? { status: 'delivered', provider: 'telegram', detail: 'Delivered via Telegram Bot' }
    : { status: 'failed', provider: 'telegram', message: d?.description || `HTTP ${res.status}` };
}

async function sendPushover(alert, cfg, env = process.env) {
  const token = String(cfg?.appToken || env.PUSHOVER_APP_TOKEN || '').trim();
  const user = String(cfg?.userKey || '').trim();
  if (!token) return { status: 'unconfigured', message: 'Pushover app token not configured.' };
  if (!user) return { status: 'failed', message: 'Pushover user key is required.' };
  const form = new URLSearchParams();
  form.set('token', token);
  form.set('user', user);
  form.set('title', `[SPHINX ${String(alert.severity || 'medium').toUpperCase()}] ${alert.title}`);
  form.set('message', buildTextSummary(alert));
  const useEmergency = Boolean(cfg?.emergencyBypassDnd) && alert.severity === 'critical';
  if (useEmergency) {
    form.set('priority', '2');
    form.set('retry', '60');
    form.set('expire', '600');
  } else {
    form.set('priority', alert.severity === 'critical' || alert.severity === 'high' ? '1' : '0');
  }
  if (cfg?.sound && cfg.sound !== 'default') {
    form.set('sound', String(cfg.sound));
  }
  if (alert.mapUrl) form.set('url', alert.mapUrl);
  const res = await fetchWithTimeout('https://api.pushover.net/1/messages.json', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });
  const d = await res.json().catch(() => ({}));
  return res.ok && d.status === 1
    ? { status: 'delivered', provider: 'pushover', detail: useEmergency ? 'Delivered via Pushover (DND Bypass P2)' : 'Delivered via Pushover' }
    : { status: 'failed', provider: 'pushover', message: (d?.errors || []).join(', ') || `HTTP ${res.status}` };
}

async function sendNtfy(alert, cfg) {
  const check = validateSafeHttpsUrl(cfg?.topicUrl);
  if (!check.valid) return { status: 'failed', message: check.error };
  const tags = alert.severity === 'critical' ? 'rotating_light,warning' : alert.severity === 'high' ? 'warning' : 'satellite';
  const prio =
    cfg?.priorityOverride && cfg.priorityOverride !== 'auto'
      ? String(cfg.priorityOverride)
      : ntfyPriority(alert.severity);
  const headers = {
    Title: `[SPHINX ${String(alert.severity || 'medium').toUpperCase()}] ${alert.title}`.slice(0, 120),
    Priority: prio,
    Tags: tags,
    ...(alert.mapUrl ? { Click: alert.mapUrl } : {}),
  };
  if (cfg?.authToken) {
    headers.Authorization = `Bearer ${String(cfg.authToken).trim()}`;
  }
  const res = await fetchWithTimeout(check.url, {
    method: 'POST',
    headers,
    body: buildTextSummary(alert),
  });
  return res.ok
    ? { status: 'delivered', provider: 'ntfy', detail: 'Delivered via ntfy push' }
    : { status: 'failed', provider: 'ntfy', message: `HTTP ${res.status}` };
}

async function sendWebPush(alert, cfg, env = process.env) {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
    return {
      status: 'unconfigured',
      provider: 'web_push',
      message: 'Set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY in Netlify env.',
    };
  }
  const subs = Array.isArray(cfg?.subscriptions) ? cfg.subscriptions.slice(0, 10) : [];
  if (subs.length === 0) {
    return {
      status: 'failed',
      provider: 'web_push',
      message: 'No registered browser/device Web Push subscriptions yet.',
    };
  }
  const payloadObj = {
    title: `[SPHINX ${String(alert.severity || 'medium').toUpperCase()}] ${alert.title}`,
    body: buildTextSummary(alert),
    severity: alert.severity || 'medium',
    alertId: alert.id || null,
    tag: alert.id || `sphinx-${alert.type || 'alert'}`,
    coords: alert.targetCoords || null,
    url: alert.mapUrl || '/sphinx/',
  };
  const results = await Promise.all(
    subs.map((sub) => sendWebPushNotification(sub, payloadObj, env))
  );
  const deliveredCount = results.filter((r) => r.status === 'delivered').length;
  const expiredEndpoints = [];
  results.forEach((r, i) => {
    if (r.expired && subs[i]?.endpoint) expiredEndpoints.push(subs[i].endpoint);
  });
  if (deliveredCount > 0) {
    return {
      status: 'delivered',
      provider: 'web_push',
      detail: `Delivered to ${deliveredCount} device${deliveredCount === 1 ? '' : 's'}`,
      expiredEndpoints,
    };
  }
  const firstErr = results.find((r) => r.message)?.message || 'Web Push delivery failed.';
  return {
    status: 'failed',
    provider: 'web_push',
    message: firstErr,
    expiredEndpoints,
  };
}

async function sendWebhook(alert, cfg) {
  const check = validateSafeHttpsUrl(cfg?.url);
  if (!check.valid) return { status: 'failed', message: check.error };
  const payload = JSON.stringify({ event: 'sphinx.alert', alert, sentAt: new Date().toISOString() });
  const headers = { 'Content-Type': 'application/json' };
  if (cfg?.secret) {
    const sig = crypto.createHmac('sha256', String(cfg.secret)).update(payload).digest('hex');
    headers['X-Sphinx-Signature'] = `sha256=${sig}`;
  }
  const res = await fetchWithTimeout(check.url, { method: 'POST', headers, body: payload });
  return res.ok
    ? { status: 'delivered', provider: 'webhook', detail: `Webhook HTTP ${res.status}` }
    : { status: 'failed', provider: 'webhook', message: `Webhook HTTP ${res.status}` };
}

async function dispatchToServerChannels(alert, channels = {}, env = process.env) {
  const tasks = {};
  if (channels.email?.enabled) tasks.email = sendEmail(alert, channels.email, env);
  if (channels.sms?.enabled) tasks.sms = sendSms(alert, channels.sms, env);
  if (channels.discord?.enabled) tasks.discord = sendDiscord(alert, channels.discord);
  if (channels.slack?.enabled) tasks.slack = sendSlack(alert, channels.slack);
  if (channels.telegram?.enabled) tasks.telegram = sendTelegram(alert, channels.telegram, env);
  if (channels.pushover?.enabled) tasks.pushover = sendPushover(alert, channels.pushover, env);
  if (channels.web_push?.enabled) tasks.web_push = sendWebPush(alert, channels.web_push, env);
  if (channels.ntfy?.enabled) tasks.ntfy = sendNtfy(alert, channels.ntfy);
  if (channels.webhook?.enabled) tasks.webhook = sendWebhook(alert, channels.webhook);

  const entries = Object.entries(tasks);
  const settled = await Promise.all(
    entries.map(async ([key, promise]) => {
      try {
        return [key, await promise];
      } catch (err) {
        return [key, { status: 'failed', message: err?.name === 'AbortError' ? 'Dispatch timed out (10s)' : err?.message || 'Dispatch error' }];
      }
    })
  );
  return Object.fromEntries(settled);
}

exports.getConfiguredProviders = getConfiguredProviders;
exports.validateSafeHttpsUrl = validateSafeHttpsUrl;
exports.normalizePhoneE164 = normalizePhoneE164;
exports.checkTextbeltQuota = checkTextbeltQuota;
exports.detectTelegramChatId = detectTelegramChatId;
exports.dispatchToServerChannels = dispatchToServerChannels;

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return jsonResponse(204, {});
  }

  const reqPath = event.path || '';
  if (event.httpMethod === 'GET' && (reqPath.endsWith('/channels') || reqPath.endsWith('/status') || reqPath.endsWith('/alert-dispatch'))) {
    return jsonResponse(200, { ok: true, providers: getConfiguredProviders(process.env) });
  }

  if (event.httpMethod === 'POST') {
    try {
      const body = event.body ? JSON.parse(event.body) : {};
      if (body.action === 'textbelt_quota') {
        return jsonResponse(200, await checkTextbeltQuota(body.apiKey, process.env));
      }
      if (body.action === 'telegram_detect_chat') {
        return jsonResponse(200, await detectTelegramChatId(body.botToken, process.env));
      }
      const alert = body.alert;
      if (!alert || !alert.title) {
        return jsonResponse(400, { ok: false, error: 'Missing alert payload with title.' });
      }
      const results = await dispatchToServerChannels(alert, body.channels || {}, process.env);
      return jsonResponse(200, {
        ok: true,
        alertId: alert.id || `alert_${Date.now()}`,
        results,
        dispatchedAt: new Date().toISOString(),
      });
    } catch (err) {
      return jsonResponse(400, { ok: false, error: err?.message || 'Invalid alert dispatch payload.' });
    }
  }

  return jsonResponse(404, { ok: false, error: 'Route not found' });
};
