export default async (request, context) => {
  const response = await context.next();
  const headers = new Headers(response.headers);
  headers.delete('x-frame-options');
  headers.delete('X-Frame-Options');
  headers.set('Access-Control-Allow-Origin', '*');
  headers.set('Cross-Origin-Resource-Policy', 'cross-origin');
  headers.set('Cache-Control', 'public, max-age=300, must-revalidate');
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};

export const config = {
  path: ['/maya-concierge.js', '/maya/maya-concierge.js', '/mindwave-embed.js', '/sphinx-embed.js', '/sphinx/sphinx-embed.js'],
};
