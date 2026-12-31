const Stripe = require('stripe');
const admin = require('firebase-admin');
const { getSupabaseServiceConfig } = require('./_security');

function getFirestoreDb() {
  try {
    if (!admin.apps.length) {
      const projectId = process.env.FIREBASE_PROJECT_ID;
      const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
      const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
      if (!projectId || !clientEmail || !privateKey) {
        return null;
      }
      admin.initializeApp({
        credential: admin.credential.cert({ projectId, clientEmail, privateKey }),
      });
    }
    return admin.firestore();
  } catch (err) {
    console.warn('[Stripe Webhook] Firebase Admin init skipped:', err?.message || err);
    return null;
  }
}

async function claimSupabaseStripeEvent(stripeEvent) {
  const cfg = getSupabaseServiceConfig();
  if (!cfg.enabled) return { claimed: true, via: 'no_supabase' };

  try {
    const checkRes = await fetch(
      `${cfg.url}/rest/v1/stripe_events?id=eq.${encodeURIComponent(stripeEvent.id)}&select=id&limit=1`,
      {
        headers: {
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
        },
      }
    );
    if (checkRes.ok) {
      const existing = await checkRes.json().catch(() => []);
      if (Array.isArray(existing) && existing.length > 0) {
        return { claimed: false, duplicate: true, via: 'supabase_select' };
      }
    }

    const insertRes = await fetch(`${cfg.url}/rest/v1/stripe_events`, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        id: stripeEvent.id,
        type: stripeEvent.type,
        data: stripeEvent.data?.object || {},
      }),
    });

    if (insertRes.status === 409) {
      return { claimed: false, duplicate: true, via: 'supabase_conflict' };
    }
  } catch (err) {
    console.warn('[Stripe Webhook] Supabase idempotency check warning:', err?.message || err);
  }
  return { claimed: true, via: 'supabase' };
}

async function claimFirestoreStripeEvent(db, stripeEvent) {
  if (!db) return { claimed: true };
  try {
    const ref = db.collection('stripe_events').doc(stripeEvent.id);
    const claimed = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists) return false;
      tx.set(ref, {
        type: stripeEvent.type,
        processedAt: new Date().toISOString(),
      });
      return true;
    });
    return { claimed, duplicate: !claimed };
  } catch (err) {
    console.warn('[Stripe Webhook] Firestore idempotency check warning:', err?.message || err);
    return { claimed: true };
  }
}

function resolveTierFromSession(productKey = '', metadata = {}) {
  if (metadata?.tierGranted) return metadata.tierGranted;
  if (productKey === 'autopilot_agency') return 'Autopilot Agency';
  if (productKey === 'autopilot_pro') return 'Autopilot Pro';
  if (productKey === 'autopilot_starter') return 'Autopilot Starter';
  if (productKey === 'enterpriseMonthly' || productKey === 'aiImplementationPro') return 'Enterprise';
  if (productKey.startsWith('stack_')) return 'Pro Stack';
  if (
    productKey.startsWith('bundle_') ||
    productKey === 'aiImplementationStarter' ||
    productKey === 'aiImplementationMonthly' ||
    productKey === 'aiCompanionMonthly' ||
    productKey === 'proPilotMonthly'
  ) {
    return 'Premium';
  }
  return null;
}

async function logSupabaseConversionEvent({
  eventType,
  productKey = '',
  amountCents = 0,
  currency = 'usd',
  email = null,
  sessionId = null,
  metadata = {},
}) {
  const cfg = getSupabaseServiceConfig();
  if (!cfg.enabled || !eventType) return { ok: false, skipped: true };

  const brand =
    metadata?.brand ||
    (productKey && productKey.startsWith('autopilot_') ? 'autopilot' : metadata?.utm_campaign || 'sentaient');
  const emailDomain = email && String(email).includes('@') ? String(email).split('@')[1].toLowerCase() : null;
  const payload = {
    amount_cents: Math.max(0, Math.round(Number(amountCents || 0))),
    currency: String(currency || 'usd').toLowerCase(),
    productKey: productKey || metadata?.productKey || null,
    brand,
    emailDomain,
    utm_source: metadata?.utm_source || null,
    utm_medium: metadata?.utm_medium || null,
    utm_campaign: metadata?.utm_campaign || null,
    utm_content: metadata?.utm_content || null,
    utm_term: metadata?.utm_term || null,
    landingPath: metadata?.landingPath || null,
    stripeSessionId: sessionId || null,
    experimentId: metadata?.experimentId || null,
    variantId: metadata?.variantId || null,
    promoCode: metadata?.promoCode || null,
    discountAmountCents: Number(metadata?.discountAmountCents || 0),
    tenantId: metadata?.tenantId || 'sentaient',
  };

  try {
    const res = await fetch(`${cfg.url}/rest/v1/analytics_events`, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        event_type: eventType,
        app_name: brand,
        path: metadata?.landingPath || '/checkout-success',
        payload,
      }),
    });
    return { ok: res.ok, status: res.status };
  } catch (err) {
    console.warn('[Stripe Webhook] analytics_events conversion log warning:', err?.message || err);
    return { ok: false, error: err?.message || String(err) };
  }
}

async function fulfillSupabasePassportCheckout({ email, session, productKey, creditAmount }) {
  const cfg = getSupabaseServiceConfig();
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cfg.enabled || !cleanEmail || !cleanEmail.includes('@')) return;

  const headers = {
    apikey: cfg.key,
    Authorization: `Bearer ${cfg.key}`,
    'Content-Type': 'application/json',
  };

  try {
    const res = await fetch(
      `${cfg.url}/rest/v1/passport_accounts?email=eq.${encodeURIComponent(cleanEmail)}&limit=1`,
      { headers }
    );
    const rows = res.ok ? await res.json().catch(() => []) : [];
    const existing = Array.isArray(rows) ? rows[0] : null;

    const grantedTier = resolveTierFromSession(productKey, session.metadata);
    const stackId = session.metadata?.stackId || (productKey.startsWith('stack_') ? productKey.replace(/^stack_/, '').replace(/_/g, '-') : null);
    const currentStacks = Array.isArray(existing?.unlocked_stacks) ? existing.unlocked_stacks : [];
    const nextStacks = stackId ? Array.from(new Set([...currentStacks, stackId])) : currentStacks;

    const currentCredits = Number(existing?.credits ?? 500);
    const nextCredits = currentCredits + (creditAmount > 0 ? creditAmount : 0);
    const nextTier = existing?.is_admin
      ? 'Admin'
      : grantedTier || existing?.tier || 'Passport Member';

    const activityEntry = {
      label: `Stripe Verified: ${session.metadata?.stackName || productKey || 'sentAIent Order'}${creditAmount > 0 ? ` (+${creditAmount} CR)` : ''}`,
      at: new Date().toISOString(),
    };
    const prevActivity = Array.isArray(existing?.recent_activity) ? existing.recent_activity : [];
    const nextActivity = [activityEntry, ...prevActivity].slice(0, 15);

    const subscriptionId = typeof session.subscription === 'string' ? session.subscription : null;
    const customerId = typeof session.customer === 'string' ? session.customer : null;

    const upsertBody = {
      email: cleanEmail,
      tier: nextTier,
      credits: nextCredits,
      unlocked_stacks: nextStacks,
      recent_activity: nextActivity,
      ...(customerId ? { stripe_customer_id: customerId } : {}),
      ...(subscriptionId ? { stripe_subscription_id: subscriptionId } : {}),
      updated_at: new Date().toISOString(),
    };

    if (!existing) {
      upsertBody.referral_code = `SENT-${require('crypto').randomBytes(4).toString('hex').toUpperCase().slice(0, 6)}`;
    }

    await fetch(`${cfg.url}/rest/v1/passport_accounts?on_conflict=email`, {
      method: 'POST',
      headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(upsertBody),
    });

    if (creditAmount > 0) {
      await fetch(`${cfg.url}/rest/v1/passport_credit_ledger`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'return=minimal' },
        body: JSON.stringify({
          email: cleanEmail,
          delta: creditAmount,
          reason: `Stripe checkout (${productKey || session.id})`,
          idempotency_key: `stripe:${session.id}`,
          metadata: { productKey, sessionId: session.id, paymentStatus: session.payment_status },
        }),
      }).catch(() => {});
    }
  } catch (err) {
    console.warn('[Stripe Webhook] Supabase Passport fulfillment warning:', err?.message || err);
  }
}

exports.handler = async (event) => {
  const secretKey = process.env.STRIPE_SECRET_KEY || '';
  const stripe = /^sk_(test|live)_/.test(secretKey) ? Stripe(secretKey) : null;
  const sig = event.headers['stripe-signature'] || event.headers['Stripe-Signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripe || !webhookSecret) {
    console.error('[Stripe Webhook] Missing Stripe secret key or webhook secret');
    return { statusCode: 500, body: 'Webhook secret or Stripe key not configured' };
  }

  let stripeEvent;
  try {
    stripeEvent = stripe.webhooks.constructEvent(event.body, sig, webhookSecret);
  } catch (err) {
    console.error('[Stripe Webhook] Signature verification failed:', err.message);
    return { statusCode: 400, body: `Webhook Error: ${err.message}` };
  }

  const db = getFirestoreDb();
  const [sbClaim, fsClaim] = await Promise.all([
    claimSupabaseStripeEvent(stripeEvent),
    claimFirestoreStripeEvent(db, stripeEvent),
  ]);

  if (sbClaim.duplicate || fsClaim.duplicate) {
    return {
      statusCode: 200,
      body: JSON.stringify({ received: true, duplicate: true }),
    };
  }

  try {
    switch (stripeEvent.type) {
      case 'checkout.session.completed':
        await handleCheckoutComplete(db, stripeEvent.data.object);
        break;
      case 'customer.subscription.updated':
        await handleSubscriptionUpdate(db, stripeEvent.data.object);
        break;
      case 'customer.subscription.deleted':
        await handleSubscriptionCancel(db, stripeEvent.data.object);
        break;
      case 'invoice.payment_succeeded':
        await handlePaymentSuccess(db, stripeEvent.data.object);
        break;
      default:
        console.log('[Stripe Webhook] Unhandled event type:', stripeEvent.type);
    }

    return { statusCode: 200, body: JSON.stringify({ received: true }) };
  } catch (error) {
    console.error('[Stripe Webhook] Error processing event:', error);
    return { statusCode: 500, body: 'Error processing Stripe event' };
  }
};

async function handleCheckoutComplete(db, session) {
  const userId = session.client_reference_id;
  const productKey = session.metadata?.productKey || '';
  const creditAmount = parseInt(session.metadata?.credits, 10) || 0;
  const customerEmail =
    session.customer_details?.email ||
    session.customer_email ||
    session.metadata?.passport_email ||
    (typeof userId === 'string' && userId.includes('@') ? userId : null);

  await fulfillSupabasePassportCheckout({
    email: customerEmail,
    session,
    productKey,
    creditAmount,
  });

  await logSupabaseConversionEvent({
    eventType: 'checkout_completed',
    productKey,
    amountCents: Number(session.amount_total || 0),
    currency: session.currency || 'usd',
    email: customerEmail,
    sessionId: session.id || null,
    metadata: {
      ...(session.metadata || {}),
      discountAmountCents: Number(session.total_details?.amount_discount || session.metadata?.discountAmountCents || 0),
    },
  });

  if (session.mode === 'subscription') {
    await logSupabaseConversionEvent({
      eventType: 'subscription_started',
      productKey,
      amountCents: Number(session.amount_total || 0),
      currency: session.currency || 'usd',
      email: customerEmail,
      sessionId: session.id || null,
      metadata: session.metadata || {},
    });
  }

  if (!db || !userId || String(userId).includes('@')) {
    return;
  }

  if (creditAmount > 0) {
    await handleCreditPackPurchase(db, userId, creditAmount, session);
    return;
  }

  const isProPilot = session.metadata?.type === 'pro_pilot' || session.metadata?.proPilot === 'true';
  const subscriptionId = session.subscription;
  if (subscriptionId && isProPilot) {
    await grantProPilotBenefits(db, userId, subscriptionId);
  }
}

async function handleCreditPackPurchase(db, userId, creditAmount, session) {
  const userDocRef = db.collection('users').doc(userId);
  const userDoc = await userDocRef.get();

  if (userDoc.exists) {
    await userDocRef.update({
      aetherCredits: admin.firestore.FieldValue.increment(creditAmount),
      totalCreditsEarned: admin.firestore.FieldValue.increment(creditAmount),
      lastPurchaseAt: new Date().toISOString(),
    });
  } else {
    await userDocRef.set({
      aetherCredits: creditAmount,
      totalCreditsEarned: creditAmount,
      upgrades: { thruster: 1, armor: 1, shield: 1, weapon: 1, scanner: 1, collector: 1 },
      stats: { totalPlayTime: 0, gemsCollected: 0, hazardsAvoided: 0, upgradesUnlocked: 0 },
      createdAt: new Date().toISOString(),
      lastPurchaseAt: new Date().toISOString(),
    });
  }

  await db.collection('credit_transactions').add({
    userId,
    credits: creditAmount,
    sessionId: session.id,
    productKey: session.metadata?.productKey || 'unknown',
    type: 'purchase',
    createdAt: new Date().toISOString(),
  });
}

async function grantProPilotBenefits(db, userId, subscriptionId) {
  const userDocRef = db.collection('users').doc(userId);
  const userDoc = await userDocRef.get();

  const now = new Date();
  const endDate = new Date(now);
  endDate.setMonth(endDate.getMonth() + 1);

  const proShips = ['quantum-scout', 'star-phoenix', 'nebula-racer'];
  const proSkins = ['pro-gold', 'nebula-streak', 'cosmic-flame', 'void-walker'];

  if (userDoc.exists) {
    const userData = userDoc.data();
    const currentShips = userData.shipConfig?.unlockedShips || ['default'];
    const currentSkins = userData.shipConfig?.unlockedSkins || ['default'];

    await userDocRef.update({
      'subscription.isProPilot': true,
      'subscription.planId': subscriptionId,
      'subscription.startDate': now.toISOString(),
      'subscription.endDate': endDate.toISOString(),
      'subscription.monthlyCreditsGranted': now.toISOString(),
      aetherCredits: admin.firestore.FieldValue.increment(2000),
      'shipConfig.unlockedShips': [...new Set([...currentShips, ...proShips])],
      'shipConfig.unlockedSkins': [...new Set([...currentSkins, ...proSkins])],
    });
  } else {
    await userDocRef.set({
      subscription: {
        isProPilot: true,
        planId: subscriptionId,
        startDate: now.toISOString(),
        endDate: endDate.toISOString(),
        monthlyCreditsGranted: now.toISOString(),
      },
      aetherCredits: 2000,
      shipConfig: {
        selectedShip: 'default',
        unlockedShips: ['default', ...proShips],
        selectedSkin: 'default',
        unlockedSkins: ['default', ...proSkins],
      },
      upgrades: { thruster: 1, armor: 1, shield: 1, weapon: 1, scanner: 1, collector: 1 },
      stats: { totalPlayTime: 0, gemsCollected: 0, hazardsAvoided: 0, upgradesUnlocked: 0 },
      createdAt: new Date().toISOString(),
    });
  }
}

async function handleSubscriptionUpdate(db, subscription) {
  const cfg = getSupabaseServiceConfig();
  if (cfg.enabled && subscription?.id) {
    try {
      const headers = {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json',
      };
      const isCancelledOrUnpaid = ['canceled', 'unpaid', 'incomplete_expired'].includes(subscription.status);
      if (isCancelledOrUnpaid) {
        await fetch(
          `${cfg.url}/rest/v1/passport_accounts?stripe_subscription_id=eq.${encodeURIComponent(subscription.id)}&is_admin=eq.false`,
          {
            method: 'PATCH',
            headers: { ...headers, Prefer: 'return=minimal' },
            body: JSON.stringify({
              tier: 'Passport Member',
              stripe_subscription_id: null,
              updated_at: new Date().toISOString(),
            }),
          }
        );
      }
    } catch (err) {
      console.warn('[Stripe Webhook] Subscription update warning:', err?.message || err);
    }
  }

  if (!db || !subscription?.id) return;
  try {
    const snap = await db.collection('users').where('subscription.planId', '==', subscription.id).limit(1).get();
    if (!snap.empty) {
      const periodEnd = subscription.current_period_end
        ? new Date(subscription.current_period_end * 1000).toISOString()
        : new Date().toISOString();
      await snap.docs[0].ref.update({
        'subscription.isProPilot': subscription.status === 'active' || subscription.status === 'trialing',
        'subscription.endDate': periodEnd,
      });
    }
  } catch (err) {
    console.warn('[Stripe Webhook] Firestore subscription update warning:', err?.message || err);
  }
}

async function handleSubscriptionCancel(db, subscription) {
  const cfg = getSupabaseServiceConfig();
  if (cfg.enabled && subscription?.id) {
    try {
      await fetch(
        `${cfg.url}/rest/v1/passport_accounts?stripe_subscription_id=eq.${encodeURIComponent(subscription.id)}&is_admin=eq.false`,
        {
          method: 'PATCH',
          headers: {
            apikey: cfg.key,
            Authorization: `Bearer ${cfg.key}`,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
          },
          body: JSON.stringify({
            tier: 'Passport Member',
            stripe_subscription_id: null,
            updated_at: new Date().toISOString(),
          }),
        }
      );
    } catch (err) {
      console.warn('[Stripe Webhook] Supabase cancel sync warning:', err?.message || err);
    }
  }

  if (!db) return;
  const usersSnapshot = await db
    .collection('users')
    .where('subscription.planId', '==', subscription.id)
    .limit(1)
    .get();

  if (!usersSnapshot.empty) {
    const userId = usersSnapshot.docs[0].id;
    await db.collection('users').doc(userId).update({
      'subscription.isProPilot': false,
      'subscription.endDate': new Date().toISOString(),
    });
  }
}

async function handlePaymentSuccess(db, invoice) {
  const subscriptionId = invoice.subscription;
  const invMeta = invoice?.subscription_details?.metadata || invoice?.metadata || {};
  await logSupabaseConversionEvent({
    eventType: 'payment_succeeded',
    productKey: invMeta.productKey || '',
    amountCents: Number(invoice?.amount_paid || 0),
    currency: invoice?.currency || 'usd',
    email: invoice?.customer_email || invMeta.passport_email || null,
    sessionId: invoice?.id || null,
    metadata: invMeta,
  });
  if (!subscriptionId) return;

  if (!db) return;
  const usersSnapshot = await db
    .collection('users')
    .where('subscription.planId', '==', subscriptionId)
    .where('subscription.isProPilot', '==', true)
    .limit(1)
    .get();

  if (!usersSnapshot.empty) {
    const userDoc = usersSnapshot.docs[0];
    const userData = userDoc.data();
    const lastGranted = userData.subscription?.monthlyCreditsGranted;
    const now = new Date();

    if (!lastGranted || new Date(lastGranted).getMonth() !== now.getMonth()) {
      await userDoc.ref.update({
        aetherCredits: admin.firestore.FieldValue.increment(2000),
        'subscription.monthlyCreditsGranted': now.toISOString(),
        'subscription.endDate': new Date(now.setMonth(now.getMonth() + 1)).toISOString(),
      });
    }
  }
}

exports._test = {
  logSupabaseConversionEvent,
  resolveTierFromSession,
};
