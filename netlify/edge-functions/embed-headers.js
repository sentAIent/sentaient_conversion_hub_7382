export default async (request, context) => {
  const response = await context.next();
  const headers = new Headers(response.headers);
  headers.delete('x-frame-options');
  headers.delete('X-Frame-Options');
  headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: https://www.googletagmanager.com https://www.google.com https://www.gstatic.com https://apis.google.com https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; connect-src 'self' blob: data: https: wss: http://localhost:3117 ws://localhost:3117 http://127.0.0.1:3117 ws://127.0.0.1:3117; media-src 'self' data: blob: https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https: blob:; font-src 'self' data: https://fonts.gstatic.com; frame-src 'self' https:; frame-ancestors *; object-src 'none'; base-uri 'self'; form-action 'self'; worker-src 'self' blob:;"
  );
  headers.set(
    'Permissions-Policy',
    'geolocation=*, microphone=*, camera=*, autoplay=*, payment=(), usb=()'
  );
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};

export const config = {
  path: ['/embed/*', '/sphinx/embed/*'],
};
