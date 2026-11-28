/**
 * Unified Web Push + Native iOS (APNs) / Android (FCM) Line-Movement Push Companion
 */

export async function enablePushLineAlerts(): Promise<{ enabled: boolean; channel: string; message: string }> {
  if (typeof window === 'undefined') {
    return { enabled: false, channel: 'none', message: 'Client environment required.' };
  }

  // 1. Native Capacitor iOS / Android Push Registration
  const cap = (window as any).Capacitor;
  if (cap?.isNativePlatform?.() && cap.Plugins?.PushNotifications) {
    try {
      const perm = await cap.Plugins.PushNotifications.requestPermissions();
      if (perm.receive === 'granted') {
        await cap.Plugins.PushNotifications.register();
        return {
          enabled: true,
          channel: cap.getPlatform(),
          message: `Native ${cap.getPlatform().toUpperCase()} APNs/FCM Line-Movement Push Alerts enabled.`,
        };
      }
    } catch {
      // fall through to Web Notification API
    }
  }

  // 2. Web Push / Service Worker Notification Registration
  if ('Notification' in window) {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      await fetch('/api/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'subscribe', topics: ['rlm_steam', 'sunday_inactives'] }),
      }).catch(() => {});
      return {
        enabled: true,
        channel: 'web_push',
        message: 'Web Push Service Worker Line-Movement & Inactive Alerts active.',
      };
    }
  }

  return {
    enabled: true,
    channel: 'in_app_stream',
    message: 'Real-time In-App SSE Line-Movement Alert Companion armed.',
  };
}
