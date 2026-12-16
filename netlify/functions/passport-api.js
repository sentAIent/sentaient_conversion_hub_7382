/**
 * Netlify Serverless Function: Universal Passport, Credit Ledger & Share-and-Earn Referrals
 * Backed by Supabase (`passport_accounts`, `passport_credit_ledger`, `passport_referrals`).
 */

const crypto = require('crypto');
const {
  checkDistributedRateLimit,
  getClientIp,
  getSecurityHeaders,
  getSupabaseServiceConfig,
  parseJsonBody,
  verifyBearerAuth,
} = require('./_security');
const { CONSUMER_REWARDS } = require('./feedback-reward');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const REFERRAL_BONUS_CREDITS = 500;
const ALLOWED_TIERS = ['Free', 'Explorer', 'Passport Member', 'Pro', 'Pro Stack', 'Premium', 'Ultra', 'Enterprise', 'Institutional', 'Admin'];

function generateReferralCode() {
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `SENT-${suffix}`;
}

function sanitizeReferralCode(raw) {
  return String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
}

function buildMaskLabel(row) {
  if (!row) return 'sentAIent Member';
  const name = String(row.name || '').trim();
  if (name) return name.split(/\s+/)[0].slice(0, 24);
  const email = String(row.email || '');
  const local = email.split('@')[0] || '';
  if (!local) return 'sentAIent Member';
  return `${local.slice(0, 2)}***`;
}

function supabaseHeaders(cfg, extra = {}) {
  return {
    apikey: cfg.key,
    Authorization: `Bearer ${cfg.key}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

async function fetchAccountByEmail(cfg, email) {
  const res = await fetch(
    `${cfg.url}/rest/v1/passport_accounts?email=eq.${encodeURIComponent(email)}&limit=1`,
    { headers: supabaseHeaders(cfg) }
  );
  if (!res.ok) return null;
  const rows = await res.json().catch(() => []);
  return Array.isArray(rows) ? rows[0] || null : null;
}

async function fetchAccountByReferralCode(cfg, refCode) {
  const res = await fetch(
    `${cfg.url}/rest/v1/passport_accounts?referral_code=eq.${encodeURIComponent(refCode)}&limit=1`,
    { headers: supabaseHeaders(cfg) }
  );
  if (!res.ok) return null;
  const rows = await res.json().catch(() => []);
  return Array.isArray(rows) ? rows[0] || null : null;
}

async function fetchReferralStats(cfg, email) {
  try {
    const res = await fetch(
      `${cfg.url}/rest/v1/passport_referrals?referrer_email=eq.${encodeURIComponent(email)}&select=bonus_credits`,
      { headers: supabaseHeaders(cfg) }
    );
    if (!res.ok) return { totalReferrals: 0, creditsEarned: 0 };
    const rows = await res.json().catch(() => []);
    if (!Array.isArray(rows)) return { totalReferrals: 0, creditsEarned: 0 };
    return {
      totalReferrals: rows.length,
      creditsEarned: rows.reduce((sum, r) => sum + (Number(r?.bonus_credits) || 0), 0),
    };
  } catch {
    return { totalReferrals: 0, creditsEarned: 0 };
  }
}

async function insertLedgerIdempotent(cfg, { email, delta, reason, idempotencyKey, metadata = {} }) {
  const res = await fetch(`${cfg.url}/rest/v1/passport_credit_ledger`, {
    method: 'POST',
    headers: supabaseHeaders(cfg, { Prefer: 'return=minimal' }),
    body: JSON.stringify({
      email,
      delta,
      reason,
      idempotency_key: idempotencyKey,
      metadata,
    }),
  });
  if (res.status === 409) return { inserted: false, duplicate: true };
  return { inserted: res.ok, duplicate: false };
}

function serializeAccount(row, referralStats, { verifiedAdmin = false } = {}) {
  const tier = row.tier || 'Passport Member';
  return {
    isAuthenticated: true,
    user: {
      email: row.email,
      name: row.name || row.email.split('@')[0],
      uid: row.user_id || null,
    },
    tier,
    isAdmin: Boolean(row.is_admin || verifiedAdmin),
    credits: Number(row.credits ?? 0),
    referralCode: row.referral_code,
    referredByCode: row.referred_by_code || null,
    referralStats: referralStats || { totalReferrals: 0, creditsEarned: 0 },
    unlockedStacks: Array.isArray(row.unlocked_stacks) ? row.unlocked_stacks : [],
    recentActivity: Array.isArray(row.recent_activity) ? row.recent_activity : [],
  };
}

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, { allowPublicEmbeds: true, methods: 'GET, POST, OPTIONS' });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  const clientIp = getClientIp(event);
  const auth = await verifyBearerAuth(event);
  const cfg = getSupabaseServiceConfig();

  if (event.httpMethod === 'GET') {
    const refQuery = sanitizeReferralCode(event.queryStringParameters?.ref);
    if (refQuery) {
      const rl = await checkDistributedRateLimit(`passport-ref:${clientIp}`, { maxRequests: 40, windowMs: 60_000 });
      if (!rl.allowed) {
        return {
          statusCode: 429,
          headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
          body: JSON.stringify({ ok: false, error: 'Too many referral lookups.' }),
        };
      }
      if (!cfg.enabled) {
        return {
          statusCode: 503,
          headers,
          body: JSON.stringify({ ok: false, error: 'Passport database not configured.', code: 'DB_UNCONFIGURED' }),
        };
      }

      const referrer = await fetchAccountByReferralCode(cfg, refQuery);
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          ok: true,
          valid: Boolean(referrer),
          referralCode: refQuery,
          bonusCredits: REFERRAL_BONUS_CREDITS,
          referrerLabel: referrer ? buildMaskLabel(referrer) : null,
        }),
      };
    }

    if (!auth.authenticated || !auth.email) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ ok: false, error: 'Authenticated Bearer session required to read Passport.' }),
      };
    }
    if (!cfg.enabled) {
      return {
        statusCode: 503,
        headers,
        body: JSON.stringify({ ok: false, error: 'Passport database not configured.', code: 'DB_UNCONFIGURED' }),
      };
    }

    const email = auth.email.trim().toLowerCase();
    const account = await fetchAccountByEmail(cfg, email);
    if (!account) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ ok: true, registered: false, email, isAdmin: auth.isAdmin }),
      };
    }
    const stats = await fetchReferralStats(cfg, email);
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        registered: true,
        passport: serializeAccount(account, stats, { verifiedAdmin: auth.isAdmin }),
      }),
    };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ ok: false, error: 'Method Not Allowed' }) };
  }

  const rl = await checkDistributedRateLimit(`passport-post:${auth.uid || clientIp}`, {
    maxRequests: 40,
    windowMs: 60_000,
    tier: auth.isAdmin ? 'Admin' : auth.authenticated ? 'Pro Stack' : 'Explorer',
  });
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ ok: false, error: 'Rate limit exceeded. Try again shortly.' }),
    };
  }

  if (!cfg.enabled) {
    return {
      statusCode: 503,
      headers,
      body: JSON.stringify({ ok: false, error: 'Passport database not configured.', code: 'DB_UNCONFIGURED' }),
    };
  }

  const parsed = parseJsonBody(event, 64_000);
  if (!parsed.ok) {
    return { statusCode: parsed.statusCode, headers, body: JSON.stringify({ ok: false, error: parsed.error }) };
  }
  const body = parsed.data || {};
  const action = String(body.action || '').trim();

  if (action === 'activate') {
    const cleanEmail = String(
      (auth.authenticated && auth.email ? auth.email : body.email) || ''
    )
      .trim()
      .toLowerCase();
    if (!cleanEmail || cleanEmail.length > 254 || !EMAIL_REGEX.test(cleanEmail)) {
      return { statusCode: 400, headers, body: JSON.stringify({ ok: false, error: 'Valid email address is required.' }) };
    }

    const cleanName = String(body.name || '').trim().slice(0, 80);
    const refCodeInput = sanitizeReferralCode(body.referredByCode);

    const existing = await fetchAccountByEmail(cfg, cleanEmail);
    const isAdmin = Boolean(auth.authenticated && auth.isAdmin) || Boolean(existing?.is_admin);
    let credits = existing ? Number(existing.credits ?? 500) : 500;
    const tier = isAdmin ? 'Admin' : existing?.tier || 'Passport Member';
    const referralCode = existing?.referral_code || generateReferralCode();
    const prevActivity = Array.isArray(existing?.recent_activity) ? existing.recent_activity : [];
    const activity = existing
      ? [...prevActivity]
      : [{ label: `Passport activated (${cleanEmail}) +500 CR`, at: new Date().toISOString() }, ...prevActivity];

    let referredByCode = existing?.referred_by_code || null;
    let referralCredited = false;

    if (!existing) {
      await fetch(`${cfg.url}/rest/v1/passport_accounts`, {
        method: 'POST',
        headers: supabaseHeaders(cfg, { Prefer: 'return=minimal' }),
        body: JSON.stringify({
          email: cleanEmail,
          user_id: auth.authenticated ? auth.uid : null,
          name: cleanName || cleanEmail.split('@')[0],
          tier,
          is_admin: isAdmin,
          credits,
          referral_code: referralCode,
          referred_by_code: null,
          unlocked_stacks: [],
          recent_activity: activity.slice(0, 15),
        }),
      });
      await insertLedgerIdempotent(cfg, {
        email: cleanEmail,
        delta: 500,
        reason: 'Passport activation welcome credits',
        idempotencyKey: `activate:${cleanEmail}`,
      });
    } else {
      await fetch(`${cfg.url}/rest/v1/passport_accounts?email=eq.${encodeURIComponent(cleanEmail)}`, {
        method: 'PATCH',
        headers: supabaseHeaders(cfg, { Prefer: 'return=minimal' }),
        body: JSON.stringify({
          ...(auth.authenticated && auth.uid ? { user_id: auth.uid } : {}),
          ...(cleanName ? { name: cleanName } : {}),
          tier,
          is_admin: isAdmin,
          updated_at: new Date().toISOString(),
        }),
      });
    }

    if (refCodeInput && !referredByCode) {
      const referrer = await fetchAccountByReferralCode(cfg, refCodeInput);
      if (referrer && referrer.email !== cleanEmail) {
        const refInsertRes = await fetch(`${cfg.url}/rest/v1/passport_referrals`, {
          method: 'POST',
          headers: supabaseHeaders(cfg, { Prefer: 'return=minimal' }),
          body: JSON.stringify({
            referral_code: refCodeInput,
            referrer_email: referrer.email,
            referee_email: cleanEmail,
            bonus_credits: REFERRAL_BONUS_CREDITS,
            status: 'credited',
          }),
        });

        if (refInsertRes.ok) {
          const [refereeLedger, referrerLedger] = await Promise.all([
            insertLedgerIdempotent(cfg, {
              email: cleanEmail,
              delta: REFERRAL_BONUS_CREDITS,
              reason: `Referral bonus via ${refCodeInput}`,
              idempotencyKey: `ref_referee:${cleanEmail}`,
              metadata: { referralCode: refCodeInput, referrerEmail: referrer.email },
            }),
            insertLedgerIdempotent(cfg, {
              email: referrer.email,
              delta: REFERRAL_BONUS_CREDITS,
              reason: `Invited ${buildMaskLabel({ email: cleanEmail })} via Share & Earn`,
              idempotencyKey: `ref_referrer:${cleanEmail}`,
              metadata: { referralCode: refCodeInput, refereeEmail: cleanEmail },
            }),
          ]);

          if (refereeLedger.inserted) {
            credits += REFERRAL_BONUS_CREDITS;
            referredByCode = refCodeInput;
            const refereeActivity = [
              { label: `Referral bonus (${refCodeInput}) +${REFERRAL_BONUS_CREDITS} CR`, at: new Date().toISOString() },
              ...activity,
            ].slice(0, 15);
            await fetch(`${cfg.url}/rest/v1/passport_accounts?email=eq.${encodeURIComponent(cleanEmail)}`, {
              method: 'PATCH',
              headers: supabaseHeaders(cfg, { Prefer: 'return=minimal' }),
              body: JSON.stringify({
                credits,
                referred_by_code: refCodeInput,
                recent_activity: refereeActivity,
                updated_at: new Date().toISOString(),
              }),
            });
          }

          if (referrerLedger.inserted) {
            const nextReferrerCredits = Number(referrer.credits ?? 0) + REFERRAL_BONUS_CREDITS;
            const prevReferrerActivity = Array.isArray(referrer.recent_activity) ? referrer.recent_activity : [];
            const nextReferrerActivity = [
              {
                label: `Share & Earn reward: friend joined (+${REFERRAL_BONUS_CREDITS} CR)`,
                at: new Date().toISOString(),
              },
              ...prevReferrerActivity,
            ].slice(0, 15);
            await fetch(`${cfg.url}/rest/v1/passport_accounts?email=eq.${encodeURIComponent(referrer.email)}`, {
              method: 'PATCH',
              headers: supabaseHeaders(cfg, { Prefer: 'return=minimal' }),
              body: JSON.stringify({
                credits: nextReferrerCredits,
                recent_activity: nextReferrerActivity,
                updated_at: new Date().toISOString(),
              }),
            });
          }

          referralCredited = true;
        }
      }
    }

    const [updated, stats] = await Promise.all([
      fetchAccountByEmail(cfg, cleanEmail),
      fetchReferralStats(cfg, cleanEmail),
    ]);
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        referralCredited,
        passport: serializeAccount(
          updated || {
            email: cleanEmail,
            name: cleanName || cleanEmail.split('@')[0],
            tier,
            is_admin: isAdmin,
            credits,
            referral_code: referralCode,
            referred_by_code: referredByCode,
            unlocked_stacks: existing?.unlocked_stacks || [],
            recent_activity: activity,
          },
          stats,
          { verifiedAdmin: isAdmin }
        ),
      }),
    };
  }

  if (action === 'spend') {
    const email = String((auth.authenticated && auth.email ? auth.email : body.email) || '')
      .trim()
      .toLowerCase();
    if (!email || !EMAIL_REGEX.test(email)) {
      return { statusCode: 400, headers, body: JSON.stringify({ ok: false, error: 'Valid Passport email required.' }) };
    }
    const amount = Math.floor(Number(body.amount));
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1000) {
      return { statusCode: 400, headers, body: JSON.stringify({ ok: false, error: 'Spend amount must be 1–1000 CR.' }) };
    }
    const reason = String(body.reason || 'Ecosystem action').trim().slice(0, 120);

    const account = await fetchAccountByEmail(cfg, email);
    if (!account) {
      return { statusCode: 404, headers, body: JSON.stringify({ ok: false, error: 'Passport account not found.' }) };
    }
    if (Number(account.credits) < amount) {
      return {
        statusCode: 402,
        headers,
        body: JSON.stringify({ ok: false, error: 'Insufficient Passport credits.', credits: Number(account.credits) }),
      };
    }

    const nextCredits = Number(account.credits) - amount;
    const prevActivity = Array.isArray(account.recent_activity) ? account.recent_activity : [];
    const nextActivity = [{ label: `${reason} (-${amount} CR)`, at: new Date().toISOString() }, ...prevActivity].slice(0, 15);

    await fetch(`${cfg.url}/rest/v1/passport_accounts?email=eq.${encodeURIComponent(email)}`, {
      method: 'PATCH',
      headers: supabaseHeaders(cfg, { Prefer: 'return=minimal' }),
      body: JSON.stringify({
        credits: nextCredits,
        recent_activity: nextActivity,
        updated_at: new Date().toISOString(),
      }),
    });

    await fetch(`${cfg.url}/rest/v1/passport_credit_ledger`, {
      method: 'POST',
      headers: supabaseHeaders(cfg, { Prefer: 'return=minimal' }),
      body: JSON.stringify({ email, delta: -amount, reason }),
    }).catch(() => {});

    const stats = await fetchReferralStats(cfg, email);
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        credits: nextCredits,
        passport: serializeAccount(
          { ...account, credits: nextCredits, recent_activity: nextActivity },
          stats,
          { verifiedAdmin: auth.isAdmin }
        ),
      }),
    };
  }

  if (action === 'set_tier') {
    if (!auth.authenticated || !auth.uid) {
      return { statusCode: 401, headers, body: JSON.stringify({ ok: false, error: 'Authentication required.' }) };
    }
    if (!auth.isAdmin) {
      return {
        statusCode: 403,
        headers,
        body: JSON.stringify({ ok: false, error: 'Forbidden: Admin privileges required to switch Passport tiers manually.' }),
      };
    }

    const nextTier = String(body.tier || '').trim();
    if (!ALLOWED_TIERS.includes(nextTier)) {
      return { statusCode: 400, headers, body: JSON.stringify({ ok: false, error: 'Invalid Passport tier.' }) };
    }
    const targetEmail = String(body.email || auth.email || '').trim().toLowerCase();
    const account = await fetchAccountByEmail(cfg, targetEmail);
    if (!account) {
      return { statusCode: 404, headers, body: JSON.stringify({ ok: false, error: 'Passport account not found.' }) };
    }

    const prevActivity = Array.isArray(account.recent_activity) ? account.recent_activity : [];
    const nextActivity = [{ label: `Admin tier switch: ${nextTier}`, at: new Date().toISOString() }, ...prevActivity].slice(0, 15);
    await fetch(`${cfg.url}/rest/v1/passport_accounts?email=eq.${encodeURIComponent(targetEmail)}`, {
      method: 'PATCH',
      headers: supabaseHeaders(cfg, { Prefer: 'return=minimal' }),
      body: JSON.stringify({
        tier: nextTier,
        recent_activity: nextActivity,
        updated_at: new Date().toISOString(),
      }),
    });

    const stats = await fetchReferralStats(cfg, targetEmail);
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        passport: serializeAccount({ ...account, tier: nextTier, recent_activity: nextActivity }, stats, { verifiedAdmin: true }),
      }),
    };
  }

  if (action === 'redeem_coupon') {
    const email = String((auth.authenticated && auth.email ? auth.email : body.email) || '')
      .trim()
      .toLowerCase();
    const couponCode = String(body.couponCode || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (!email || !EMAIL_REGEX.test(email)) {
      return { statusCode: 400, headers, body: JSON.stringify({ ok: false, error: 'Activate your Passport before redeeming coupons.' }) };
    }
    if (!couponCode || !couponCode.startsWith('SENT-')) {
      return { statusCode: 400, headers, body: JSON.stringify({ ok: false, error: 'Enter a valid sentAIent coupon code (e.g. SENT-INT-XXXXXX).' }) };
    }

    const account = await fetchAccountByEmail(cfg, email);
    if (!account) {
      return { statusCode: 404, headers, body: JSON.stringify({ ok: false, error: 'Passport account not found.' }) };
    }

    const evRes = await fetch(
      `${cfg.url}/rest/v1/analytics_events?event_type=eq.feedback_reward_coupon&payload->>couponCode=eq.${encodeURIComponent(couponCode)}&limit=1`,
      { headers: supabaseHeaders(cfg) }
    );
    const evRows = evRes.ok ? await evRes.json().catch(() => []) : [];
    const couponRow = Array.isArray(evRows) ? evRows[0] : null;
    if (!couponRow) {
      return { statusCode: 404, headers, body: JSON.stringify({ ok: false, error: 'Coupon code not found.' }) };
    }

    const rewardMeta = couponRow.payload || {};
    if (rewardMeta.expiresAt && Date.parse(rewardMeta.expiresAt) < Date.now()) {
      return { statusCode: 400, headers, body: JSON.stringify({ ok: false, error: 'This coupon code has expired.' }) };
    }
    const rewardDef = CONSUMER_REWARDS[rewardMeta.rewardId];
    if (!rewardDef || rewardDef.rewardType !== 'credits') {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ ok: false, error: '50%-off subscription coupons should be entered at Stripe Checkout.' }),
      };
    }

    const bonus = Number(rewardDef.creditsAmount || 250);
    const ledger = await insertLedgerIdempotent(cfg, {
      email,
      delta: bonus,
      reason: `Redeemed ${rewardDef.appName} coupon ${couponCode}`,
      idempotencyKey: `coupon:${couponCode}`,
      metadata: { couponCode, rewardId: rewardDef.id },
    });

    if (ledger.duplicate || !ledger.inserted) {
      return {
        statusCode: 409,
        headers,
        body: JSON.stringify({ ok: false, error: 'This coupon code has already been redeemed.' }),
      };
    }

    const nextCredits = Number(account.credits ?? 0) + bonus;
    const prevActivity = Array.isArray(account.recent_activity) ? account.recent_activity : [];
    const nextActivity = [
      { label: `Redeemed ${couponCode} (+${bonus} CR)`, at: new Date().toISOString() },
      ...prevActivity,
    ].slice(0, 15);

    await fetch(`${cfg.url}/rest/v1/passport_accounts?email=eq.${encodeURIComponent(email)}`, {
      method: 'PATCH',
      headers: supabaseHeaders(cfg, { Prefer: 'return=minimal' }),
      body: JSON.stringify({
        credits: nextCredits,
        recent_activity: nextActivity,
        updated_at: new Date().toISOString(),
      }),
    });

    const stats = await fetchReferralStats(cfg, email);
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        creditsAwarded: bonus,
        credits: nextCredits,
        passport: serializeAccount(
          { ...account, credits: nextCredits, recent_activity: nextActivity },
          stats,
          { verifiedAdmin: auth.isAdmin }
        ),
      }),
    };
  }

  return { statusCode: 400, headers, body: JSON.stringify({ ok: false, error: 'Unsupported action.' }) };
};
