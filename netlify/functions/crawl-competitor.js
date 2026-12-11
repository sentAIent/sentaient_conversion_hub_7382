const {
  checkRateLimit,
  fetchWithSafeRedirects,
  getClientIp,
  getSecurityHeaders,
  parseJsonBody,
} = require('./_security');

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, { methods: 'POST, OPTIONS' });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  const rl = checkRateLimit(`crawl:${getClientIp(event)}`, 15, 60_000);
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ error: 'Rate limit exceeded. Please try again shortly.' }),
    };
  }

  const parsedBody = parseJsonBody(event, 16_384);
  if (!parsedBody.ok) {
    return { statusCode: parsedBody.statusCode, headers, body: JSON.stringify({ error: parsedBody.error }) };
  }

  const url = String(parsedBody.data.url || '').trim();
  if (!url) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'URL is required' }) };
  }

  try {
    const res = await fetchWithSafeRedirects(
      url,
      { headers: { 'User-Agent': 'SentAIentCrawler/1.0' } },
      { requireHttps: false, resolveDns: true, maxRedirects: 3, timeoutMs: 8000, maxBytes: 1_500_000 }
    );
    const rawHtml = await res.text();
    const html = rawHtml.slice(0, 500_000);

    const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : '';

    const descMatch =
      html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i) ||
      html.match(/<meta\s+content=["']([^"']*)["']\s+name=["']description["']/i);
    const description = descMatch ? descMatch[1].trim() : '';

    const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    const h1 = h1Match ? h1Match[1].replace(/<[^>]+>/g, '').trim() : '';

    const headersList = [];
    const headerRegex = /<h[23][^>]*>([\s\S]*?)<\/h[23]>/gi;
    let match;
    while ((match = headerRegex.exec(html)) !== null && headersList.length < 10) {
      const clean = match[1].replace(/<[^>]+>/g, '').trim();
      if (clean) headersList.push(clean);
    }

    const pricingIndicators = [];
    const textChunks = html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .split(/\s{2,}|\n/);
    for (const chunk of textChunks) {
      const trimmed = chunk.trim();
      if ((trimmed.includes('$') || trimmed.toLowerCase().includes('pricing')) && trimmed.length > 2 && trimmed.length < 100) {
        pricingIndicators.push(trimmed);
        if (pricingIndicators.length >= 5) break;
      }
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: { url, title, description, h1, headers: headersList, pricingIndicators },
      }),
    };
  } catch (error) {
    const isBlocked = String(error?.message || '').startsWith('SSRF_BLOCKED');
    if (isBlocked) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'Target URL is not allowed.' }) };
    }
    return {
      statusCode: 502,
      headers,
      body: JSON.stringify({ error: 'Unable to fetch target website safely.' }),
    };
  }
};
