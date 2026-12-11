/**
 * Appends clean UTM parameters to a SentAIent URL so all social clicks
 * and registrations can be attributed per platform, brand, and creative angle.
 */
export function buildTrackingUrl(baseUrl, { platform = 'social', brandId = 'sentaient', angle = 'web_launch' } = {}) {
  const normalizedBase = baseUrl || 'https://sentaient.com';
  const url = new URL(normalizedBase);
  url.searchParams.set('utm_source', String(platform).toLowerCase().replace(/[^a-z0-9_-]/g, '_'));
  url.searchParams.set('utm_medium', 'autopilot');
  url.searchParams.set('utm_campaign', String(brandId).toLowerCase().replace(/[^a-z0-9_-]/g, '_'));
  url.searchParams.set('utm_content', String(angle).toLowerCase().replace(/[^a-z0-9_-]/g, '_'));
  return url.toString();
}
