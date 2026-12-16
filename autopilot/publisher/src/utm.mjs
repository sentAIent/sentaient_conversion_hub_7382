/**
 * Appends clean UTM parameters and contextual Maya AI Avatar handoff query parameters
 * so viewers tapping any social link land directly in Maya pre-primed with the app & topic.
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

export function buildMayaHandoffUrl({
  brand,
  avatar = null,
  hook = '',
  platform = 'social',
  angle = 'web_launch',
  lang = 'en',
} = {}) {
  const url = new URL('https://sentaient.com/embed/maya');
  url.searchParams.set('app', brand?.id || 'sentaient');
  if (avatar?.id) url.searchParams.set('avatar', avatar.id);
  if (hook) url.searchParams.set('topic', String(hook).slice(0, 120));
  url.searchParams.set('from', String(platform).toLowerCase().replace(/[^a-z0-9_-]/g, '_'));
  if (lang && lang !== 'en') url.searchParams.set('lang', lang);
  url.searchParams.set('utm_source', String(platform).toLowerCase().replace(/[^a-z0-9_-]/g, '_'));
  url.searchParams.set('utm_medium', 'autopilot_maya');
  url.searchParams.set('utm_campaign', brand?.id || 'sentaient');
  url.searchParams.set('utm_content', angle);
  return url.toString();
}

export function buildWebAppHandoffUrl({
  brand,
  avatar = null,
  hook = '',
  platform = 'social',
  angle = 'web_launch',
  lang = 'en',
} = {}) {
  const tracked = new URL(
    buildTrackingUrl(brand?.webUrl || 'https://sentaient.com', {
      platform,
      brandId: brand?.id || 'sentaient',
      angle,
    })
  );
  tracked.searchParams.set('mayaOpen', '1');
  tracked.searchParams.set('mayaApp', brand?.id || 'sentaient');
  if (avatar?.id) tracked.searchParams.set('mayaAvatar', avatar.id);
  if (hook) tracked.searchParams.set('mayaTopic', String(hook).slice(0, 100));
  if (lang && lang !== 'en') tracked.searchParams.set('lang', lang);
  return tracked.toString();
}
