const fs = require('fs');
const path = require('path');
const Stripe = require('stripe');

const CATALOG_PATH = path.resolve(__dirname, '../../matrix/server/stripe-catalog.json');

function loadCatalog() {
  try {
    if (fs.existsSync(CATALOG_PATH)) {
      return JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
    }
  } catch {}
  return {};
}

function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
    body: JSON.stringify(payload),
  };
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return jsonResponse(204, {});
  }

  const reqPath = event.path || '';
  const catalog = loadCatalog();
  const secretKey = process.env.STRIPE_SECRET_KEY || '';
  const stripe = /^sk_(test|live)_/.test(secretKey) ? new Stripe(secretKey) : null;
  const origin =
    event.headers?.origin ||
    (event.headers?.host ? `https://${event.headers.host}` : 'https://sentaient.com');

  try {
    if (reqPath.endsWith('/catalog') && event.httpMethod === 'GET') {
      return jsonResponse(200, { catalog });
    }

    if (reqPath.endsWith('/status') && event.httpMethod === 'GET') {
      if (!stripe) return jsonResponse(200, { configured: false });
      const acct = await stripe.accounts.retrieve();
      return jsonResponse(200, {
        configured: true,
        livemode: secretKey.startsWith('sk_live_'),
        accountId: acct.id,
        businessName: acct.business_profile?.name || acct.id,
      });
    }

    if (reqPath.endsWith('/verify-session') && event.httpMethod === 'GET') {
      const sessionId = event.queryStringParameters?.session_id;
      if (!stripe || !sessionId) return jsonResponse(200, { verified: false });
      const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ['line_items'] });
      const firstItem = session.line_items?.data?.[0];
      return jsonResponse(200, {
        verified: true,
        id: session.id,
        status: session.status,
        paymentStatus: session.payment_status,
        amountTotalDollars: typeof session.amount_total === 'number' ? session.amount_total / 100 : null,
        currency: (session.currency || 'usd').toUpperCase(),
        customerEmail: session.customer_details?.email || session.customer_email || null,
        productName: firstItem?.description || session.metadata?.productKey || 'sentAIent Order',
      });
    }

    if (event.httpMethod === 'POST') {
      const body = event.body ? JSON.parse(event.body) : {};

      // Support /api/checkout/create (PyramidOrderPortal)
      const isPyramidCreate = reqPath.includes('/api/checkout/create');
      const params = isPyramidCreate
        ? {
            name: `Pyramid OS — ${body.tier_title || 'Autonomous Venture Tier'}`,
            description: `Venture Vertical: ${body.venture_type || 'enterprise'}`,
            amountDollars: Number(body.amount_dollars) || 95,
            mode: 'payment',
            customerEmail: body.client_email,
            cancelPath: '/pyramid',
            metadata: { venture_type: body.venture_type || 'enterprise' },
          }
        : body;

      const item = params.productKey ? catalog[params.productKey] : null;
      if (!stripe) {
        if (item?.paymentLinkUrl) {
          return isPyramidCreate
            ? jsonResponse(200, { success: true, checkout_session: { checkout_url: item.paymentLinkUrl, session_id: 'plink' } })
            : jsonResponse(200, { ok: true, url: item.paymentLinkUrl, sessionId: 'plink', via: 'payment_link' });
        }
        return jsonResponse(400, { error: 'STRIPE_SECRET_KEY is not configured in environment.' });
      }

      const customAmount = params.amountDollars ? Number(params.amountDollars) : null;
      const effectiveMode =
        params.mode === 'subscription' || (!params.mode && item?.mode === 'subscription')
          ? 'subscription'
          : 'payment';
      const effectiveInterval = params.interval === 'year' || item?.interval === 'year' ? 'year' : 'month';
      const effectivePrice = customAmount && customAmount > 0 ? customAmount : Number(item?.price || 0);
      if (!effectivePrice || effectivePrice <= 0) {
        return jsonResponse(400, { error: 'Invalid or missing price/productKey.' });
      }

      const canUsePriceId =
        Boolean(item?.stripePriceId) &&
        !item.needsStripeSync &&
        (!customAmount || Math.abs(customAmount - Number(item.price)) < 0.005) &&
        effectiveMode === item.mode;

      const quantity = Math.max(1, Number(params.quantity) || 1);
      const lineItem = canUsePriceId
        ? { price: item.stripePriceId, quantity }
        : {
            price_data: {
              currency: (params.currency || item?.currency || 'usd').toLowerCase(),
              unit_amount: Math.round(effectivePrice * 100),
              product_data: {
                name: params.name || item?.name || 'sentAIent Order',
                ...(params.description || item?.description ? { description: params.description || item.description } : {}),
              },
              ...(effectiveMode === 'subscription' ? { recurring: { interval: effectiveInterval } } : {}),
            },
            quantity,
          };

      const successPath = params.successPath || '/checkout-success';
      const cancelPath = params.cancelPath || '/pricing';
      const joinChar = successPath.includes('?') ? '&' : '?';

      const session = await stripe.checkout.sessions.create({
        mode: effectiveMode,
        line_items: [lineItem],
        allow_promotion_codes: true,
        billing_address_collection: effectiveMode === 'subscription' ? 'required' : 'auto',
        success_url: `${origin}${successPath}${joinChar}session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}${cancelPath}`,
        ...(params.clientReferenceId ? { client_reference_id: String(params.clientReferenceId) } : {}),
        ...(params.customerEmail && params.customerEmail.includes('@') ? { customer_email: params.customerEmail } : {}),
        metadata: {
          productKey: params.productKey || 'custom_order',
          ...(item?.credits ? { credits: String(item.credits) } : {}),
          ...(params.productKey === 'proPilotMonthly' ? { type: 'pro_pilot', proPilot: 'true' } : {}),
          ...(params.metadata || {}),
        },
      });

      if (isPyramidCreate) {
        return jsonResponse(200, {
          success: true,
          checkout_session: { checkout_url: session.url, session_id: session.id },
        });
      }
      return jsonResponse(200, { ok: true, url: session.url, sessionId: session.id, via: 'checkout_session' });
    }

    return jsonResponse(404, { error: 'Route not found' });
  } catch (err) {
    return jsonResponse(500, { error: err.message || 'Stripe checkout error' });
  }
};
