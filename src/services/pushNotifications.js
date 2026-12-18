import { PushNotifications } from '@capacitor/push-notifications';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';

const FCM_TOKEN_KEY = 'sentaient_fcm_token';
let pushListenersBound = false;

export function getStoredPushToken() {
  try {
    return localStorage.getItem(FCM_TOKEN_KEY) || null;
  } catch {
    return null;
  }
}

function resolveNotificationRoute(data) {
  if (!data || typeof data !== 'object') return '/autopilot/planner';
  if (typeof data.route === 'string' && data.route.startsWith('/')) {
    const params = new URLSearchParams();
    if (data.checkinId) params.set('checkin', data.checkinId);
    if (data.horizon) params.set('horizon', data.horizon);
    const qs = params.toString();
    return qs && !data.route.includes('?') ? `${data.route}?${qs}` : data.route;
  }
  if (typeof data.url === 'string' && data.url.includes('/autopilot/planner')) {
    try {
      const u = new URL(data.url);
      return `${u.pathname}${u.search}`;
    } catch {
      return '/autopilot/planner';
    }
  }
  return '/autopilot/planner';
}

async function syncPushTokenToBackends(tokenValue) {
  try {
    localStorage.setItem(FCM_TOKEN_KEY, tokenValue);
  } catch {
    // Ignore storage errors
  }

  const userId = localStorage.getItem('guest_user_id') || window.supabase?.auth?.user?.()?.id;
  if (userId && window.supabase) {
    try {
      await window.supabase.from('profiles').update({ fcm_token: tokenValue }).eq('id', userId);
    } catch {
      // Non-fatal
    }
  }

  try {
    await fetch('/api/autopilot-planner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'save_prefs',
        fcmToken: tokenValue,
        mobilePushEnabled: true,
      }),
    });
  } catch {
    // Non-fatal offline
  }
}

export const registerForPushNotifications = async ({ onNavigate } = {}) => {
  if (Capacitor.isNativePlatform()) {
    try {
      const permStatus = await PushNotifications.requestPermissions();
      if (permStatus.receive === 'granted') {
        await PushNotifications.register();
      }

      if (!pushListenersBound) {
        pushListenersBound = true;

        PushNotifications.addListener('registration', async (token) => {
          if (token?.value) {
            await syncPushTokenToBackends(token.value);
          }
        });

        PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
          const route = resolveNotificationRoute(action?.notification?.data);
          if (typeof onNavigate === 'function') {
            onNavigate(route);
          } else if (typeof window !== 'undefined') {
            window.location.assign(route);
          }
        });

        LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
          const route = resolveNotificationRoute(action?.notification?.extra);
          if (typeof onNavigate === 'function') {
            onNavigate(route);
          } else if (typeof window !== 'undefined') {
            window.location.assign(route);
          }
        });
      }

      return { granted: permStatus.receive === 'granted', platform: Capacitor.getPlatform() };
    } catch (error) {
      return { granted: false, error: error?.message || String(error) };
    }
  }

  if (typeof window !== 'undefined' && 'Notification' in window) {
    try {
      const permission =
        Notification.permission === 'default'
          ? await Notification.requestPermission()
          : Notification.permission;
      return { granted: permission === 'granted', platform: 'web' };
    } catch (err) {
      return { granted: false, platform: 'web', error: err?.message || String(err) };
    }
  }

  return { granted: false, platform: 'unsupported' };
};

/**
 * Schedules a recurring daily proactive Autopilot check-in reminder on native iOS/Android
 * (via Capacitor LocalNotifications) or sends a confirmation browser notification on Web.
 */
export async function scheduleAutopilotMobileReminder({
  title = 'Autopilot Content Check-In Ready',
  body = 'Open SentAIent to review top highest-potential picks & approve your Day/Week/Month plan.',
  route = '/autopilot/planner',
  hour = 8,
  minute = 0,
} = {}) {
  if (Capacitor.isNativePlatform()) {
    try {
      let perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') {
        perm = await LocalNotifications.requestPermissions();
      }
      if (perm.display !== 'granted') {
        return { scheduled: false, mode: 'capacitor_local', error: 'Notification permission denied on device.' };
      }

      await LocalNotifications.schedule({
        notifications: [
          {
            id: 738201,
            title,
            body,
            schedule: { on: { hour, minute }, repeats: true, allowWhileIdle: true },
            extra: { route },
          },
        ],
      });

      const pushRes = await registerForPushNotifications();
      return {
        scheduled: true,
        mode: 'capacitor_local',
        pushRegistered: Boolean(pushRes?.granted),
        time: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
      };
    } catch (err) {
      return { scheduled: false, mode: 'capacitor_local', error: err?.message || String(err) };
    }
  }

  if (typeof window !== 'undefined' && 'Notification' in window) {
    const permission =
      Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    if (permission === 'granted') {
      const n = new Notification(title, { body });
      n.onclick = () => {
        window.focus();
        window.location.assign(route);
      };
      return { scheduled: true, mode: 'web_notification' };
    }
    return { scheduled: false, mode: 'web_notification', error: 'Browser notification permission denied.' };
  }

  return { scheduled: false, mode: 'unsupported' };
}
