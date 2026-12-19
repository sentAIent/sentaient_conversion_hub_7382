const crypto = require('crypto');

function toBase64Url(buf) {
  return Buffer.from(buf)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function fromBase64Url(str) {
  const clean = String(str || '').trim().replace(/-/g, '+').replace(/_/g, '/');
  const pad = clean.length % 4 === 0 ? '' : '='.repeat(4 - (clean.length % 4));
  return Buffer.from(clean + pad, 'base64');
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

function generateVapidKeyPair() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', {
    namedCurve: 'prime256v1',
  });
  const pubJwk = publicKey.export({ format: 'jwk' });
  const privJwk = privateKey.export({ format: 'jwk' });
  const xBuf = fromBase64Url(pubJwk.x);
  const yBuf = fromBase64Url(pubJwk.y);
  const dBuf = fromBase64Url(privJwk.d);
  const rawPublic = Buffer.concat([Buffer.from([0x04]), xBuf, yBuf]);
  return {
    publicKey: toBase64Url(rawPublic),
    privateKey: toBase64Url(dBuf),
  };
}

function buildVapidAuthHeader(
  endpointUrl,
  subject,
  publicKeyB64Url,
  privateKeyB64Url,
  expSeconds = 43200
) {
  const parsed = new URL(endpointUrl);
  const aud = parsed.origin;
  const nowSec = Math.floor(Date.now() / 1000);
  const headerB64 = toBase64Url(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const payloadB64 = toBase64Url(
    JSON.stringify({
      aud,
      exp: nowSec + Math.max(60, Math.min(86400, Number(expSeconds) || 43200)),
      sub: subject || 'mailto:alerts@sentaient.com',
    })
  );
  const signingInput = `${headerB64}.${payloadB64}`;

  const rawPublic = fromBase64Url(publicKeyB64Url);
  const rawPrivate = fromBase64Url(privateKeyB64Url);
  if (rawPublic.length !== 65 || rawPublic[0] !== 0x04) {
    throw new Error('Invalid VAPID public key (expected 65-byte uncompressed P-256 point).');
  }
  if (rawPrivate.length !== 32) {
    throw new Error('Invalid VAPID private key (expected 32-byte P-256 scalar).');
  }

  const x = toBase64Url(rawPublic.subarray(1, 33));
  const y = toBase64Url(rawPublic.subarray(33, 65));
  const d = toBase64Url(rawPrivate);
  const privateKeyObj = crypto.createPrivateKey({
    key: { kty: 'EC', crv: 'P-256', x, y, d },
    format: 'jwk',
  });

  const signature = crypto.sign('sha256', Buffer.from(signingInput), {
    key: privateKeyObj,
    dsaEncoding: 'ieee-p1363',
  });
  const jwt = `${signingInput}.${toBase64Url(signature)}`;
  return `vapid t=${jwt}, k=${publicKeyB64Url}`;
}

function hkdfExpandSha256(ikm, salt, info, length) {
  return Buffer.from(crypto.hkdfSync('sha256', ikm, salt, info, length));
}

function encryptWebPushPayload(payloadUtf8, p256dhB64Url, authB64Url) {
  const clientPublicKey = fromBase64Url(p256dhB64Url);
  const authSecret = fromBase64Url(authB64Url);
  if (clientPublicKey.length !== 65 || clientPublicKey[0] !== 0x04) {
    throw new Error('Invalid subscription p256dh key.');
  }
  if (authSecret.length !== 16) {
    throw new Error('Invalid subscription auth secret.');
  }

  const ecdh = crypto.createECDH('prime256v1');
  ecdh.generateKeys();
  const serverPublicKey = ecdh.getPublicKey(); // 65-byte uncompressed point
  const sharedSecret = ecdh.computeSecret(clientPublicKey);
  const salt = crypto.randomBytes(16);

  const keyInfo = Buffer.concat([
    Buffer.from('WebPush: info\0', 'utf8'),
    clientPublicKey,
    serverPublicKey,
  ]);
  const ikm = hkdfExpandSha256(sharedSecret, authSecret, keyInfo, 32);

  const cek = hkdfExpandSha256(
    ikm,
    salt,
    Buffer.from('Content-Encoding: aes128gcm\0', 'utf8'),
    16
  );
  const nonce = hkdfExpandSha256(
    ikm,
    salt,
    Buffer.from('Content-Encoding: nonce\0', 'utf8'),
    12
  );

  const plaintext = Buffer.concat([
    Buffer.from(String(payloadUtf8 || ''), 'utf8'),
    Buffer.from([0x02]),
  ]);

  const cipher = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();

  const rsBuf = Buffer.alloc(4);
  rsBuf.writeUInt32BE(4096, 0);
  const idlenBuf = Buffer.from([serverPublicKey.length]);

  const body = Buffer.concat([salt, rsBuf, idlenBuf, serverPublicKey, encrypted, authTag]);
  return {
    body,
    headers: {
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
    },
  };
}

async function sendWebPushNotification(
  subscription,
  payloadObj,
  env = process.env,
  fetchImpl = fetch
) {
  const publicKey = String(env.VAPID_PUBLIC_KEY || '').trim();
  const privateKey = String(env.VAPID_PRIVATE_KEY || '').trim();
  const subject = String(env.VAPID_SUBJECT || 'mailto:alerts@sentaient.com').trim();

  if (!publicKey || !privateKey) {
    return {
      status: 'unconfigured',
      provider: 'web_push',
      message: 'Set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY in Netlify env.',
    };
  }

  const endpoint = String(subscription?.endpoint || '').trim();
  let parsed;
  try {
    parsed = new URL(endpoint);
  } catch {
    return { status: 'failed', provider: 'web_push', message: 'Invalid push subscription endpoint URL.' };
  }
  if (parsed.protocol !== 'https:' || isPrivateOrBlockedHost(parsed.hostname)) {
    return { status: 'failed', provider: 'web_push', message: 'Blocked push subscription host.' };
  }

  const p256dh = String(subscription?.keys?.p256dh || '').trim();
  const auth = String(subscription?.keys?.auth || '').trim();
  if (!p256dh || !auth) {
    return { status: 'failed', provider: 'web_push', message: 'Missing push subscription encryption keys.' };
  }

  const severity = String(payloadObj?.severity || 'medium');
  const serialized = JSON.stringify({
    title: payloadObj?.title || 'SPHINX Tactical Alert',
    body: payloadObj?.body || payloadObj?.description || 'Perimeter advisory triggered.',
    severity,
    alertId: payloadObj?.alertId || payloadObj?.id || null,
    tag: payloadObj?.tag || payloadObj?.alertId || payloadObj?.id || 'sphinx-alert',
    coords: payloadObj?.coords || payloadObj?.targetCoords || null,
    url: payloadObj?.url || payloadObj?.mapUrl || '/sphinx/',
  });

  let encrypted;
  let authorization;
  try {
    encrypted = encryptWebPushPayload(serialized, p256dh, auth);
    authorization = buildVapidAuthHeader(endpoint, subject, publicKey, privateKey);
  } catch (err) {
    return {
      status: 'failed',
      provider: 'web_push',
      message: err?.message || 'Web Push encryption/signing error.',
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        ...encrypted.headers,
        Authorization: authorization,
        TTL: '300',
        Urgency: severity === 'critical' || severity === 'high' ? 'high' : 'normal',
        'Content-Length': String(encrypted.body.length),
      },
      body: encrypted.body,
      signal: controller.signal,
    });

    if (res.ok) {
      return { status: 'delivered', provider: 'web_push', statusCode: res.status };
    }
    if (res.status === 404 || res.status === 410) {
      return {
        status: 'expired',
        provider: 'web_push',
        expired: true,
        statusCode: res.status,
        message: `Push subscription expired (HTTP ${res.status}).`,
      };
    }
    return {
      status: 'failed',
      provider: 'web_push',
      statusCode: res.status,
      message: `Push service returned HTTP ${res.status}.`,
    };
  } catch (err) {
    return {
      status: 'failed',
      provider: 'web_push',
      message: err?.name === 'AbortError' ? 'Push delivery timed out (10s).' : err?.message || 'Push fetch failed.',
    };
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = {
  toBase64Url,
  fromBase64Url,
  generateVapidKeyPair,
  buildVapidAuthHeader,
  encryptWebPushPayload,
  sendWebPushNotification,
};
