/**
 * One-flag App Store / Google Play launch cutover resolver.
 * Supports both per-brand config in brands.json and environment variable overrides:
 *   AUTOPILOT_IOS_STATUS_<BRAND>=live|pending
 *   AUTOPILOT_ANDROID_STATUS_<BRAND>=live|pending
 *   AUTOPILOT_IOS_URL_<BRAND>=https://apps.apple.com/...
 *   AUTOPILOT_ANDROID_URL_<BRAND>=https://play.google.com/...
 */

export function resolveStoreStatus(brand, env = process.env) {
  const safeId = String(brand?.id || 'sentaient')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '_');
  const base = brand?.mobileStoreStatus || {};

  const ios = String(env[`AUTOPILOT_IOS_STATUS_${safeId}`] || base.ios || 'pending').toLowerCase() === 'live'
    ? 'live'
    : 'pending';
  const android =
    String(env[`AUTOPILOT_ANDROID_STATUS_${safeId}`] || base.android || 'pending').toLowerCase() === 'live'
      ? 'live'
      : 'pending';

  const appStoreUrl = String(env[`AUTOPILOT_IOS_URL_${safeId}`] || base.appStoreUrl || '').trim();
  const playStoreUrl = String(env[`AUTOPILOT_ANDROID_URL_${safeId}`] || base.playStoreUrl || '').trim();

  return {
    ios,
    android,
    appStoreUrl,
    playStoreUrl,
  };
}

export function resolveStoreMessaging(brand, env = process.env) {
  const status = resolveStoreStatus(brand, env);
  const name = brand?.name || 'SentAIent';
  const iosLive = status.ios === 'live';
  const androidLive = status.android === 'live';

  if (iosLive && androidLive) {
    return {
      mode: 'all_live',
      status,
      badgeSuffix: 'NOW ON iOS, ANDROID & WEB',
      ctaBannerTitle: 'DOWNLOAD ON iOS / ANDROID OR LAUNCH ON WEB',
      voiceoverCta: `Now live on Apple App Store, Google Play, and right in your browser at sentaient.com.`,
      directive: `${name} is officially LIVE on iOS App Store, Google Play, and Web! Celebrate the mobile launch while encouraging viewers to start instantly in their browser or download the app.`,
      storeLinks: [
        status.appStoreUrl ? `iOS: ${status.appStoreUrl}` : null,
        status.playStoreUrl ? `Android: ${status.playStoreUrl}` : null,
      ].filter(Boolean),
    };
  }

  if (iosLive) {
    return {
      mode: 'ios_live',
      status,
      badgeSuffix: 'LIVE ON iOS + WEB (ANDROID SOON)',
      ctaBannerTitle: 'NOW ON APP STORE • ANDROID & WEB READY',
      voiceoverCta: `Just approved on the Apple App Store — and Android users can run it live in any browser today at sentaient.com.`,
      directive: `${name} just launched on the Apple App Store! Direct iOS users to the App Store and remind Android/desktop users they can open the full web app today with zero wait.`,
      storeLinks: status.appStoreUrl ? [`iOS: ${status.appStoreUrl}`] : [],
    };
  }

  if (androidLive) {
    return {
      mode: 'android_live',
      status,
      badgeSuffix: 'LIVE ON GOOGLE PLAY + WEB (iOS SOON)',
      ctaBannerTitle: 'NOW ON GOOGLE PLAY • iOS & WEB READY',
      voiceoverCta: `Just approved on Google Play — and iPhone and desktop users can launch it live in Safari or Chrome today at sentaient.com.`,
      directive: `${name} just launched on Google Play! Direct Android users to Google Play and remind iPhone/desktop users they can open it live in Safari/Chrome today with zero wait.`,
      storeLinks: status.playStoreUrl ? [`Android: ${status.playStoreUrl}`] : [],
    };
  }

  return {
    mode: 'web_only_pending',
    status,
    badgeSuffix: 'LIVE ON WEB NOW • ZERO APP STORE WAIT',
    ctaBannerTitle: 'USE IN BROWSER TODAY • SIGN UP FREE',
    voiceoverCta: `Skip the Apple and Google app store wait — launch ${name} straight in your browser today and sign up free at sentaient.com.`,
    directive: `Apple and Google Play native app reviews are pending, so drive users to use ${name} live in their mobile or desktop browser TODAY at ${brand?.webUrl || 'https://sentaient.com'} and register free at ${brand?.signupUrl || 'https://sentaient.com/register'}.`,
    storeLinks: [],
  };
}
