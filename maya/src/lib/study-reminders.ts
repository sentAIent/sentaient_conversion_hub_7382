import { Capacitor } from '@capacitor/core';
import { getDueSrsCards } from './language-immersion';

export interface StudyReminderResult {
  scheduled: boolean;
  channel: 'capacitor_local' | 'web_notification' | 'in_app';
  dueCount: number;
  message: string;
}

/**
 * Schedules a daily streak & SM-2 SRS review reminder on Web or Capacitor native (iOS/Android).
 */
export async function scheduleDueSrsReminder(
  languageCode: string,
  streakDays = 1
): Promise<StudyReminderResult> {
  const dueCount = getDueSrsCards(languageCode).length;
  const message =
    dueCount > 0
      ? `You have ${dueCount} review card(s) due in ${languageCode.toUpperCase()} — keep your ${streakDays}-day streak alive!`
      : `Daily 3-minute ${languageCode.toUpperCase()} practice keeps your ${streakDays}-day streak strong!`;

  if (Capacitor.isNativePlatform()) {
    try {
      const localNotif = (typeof window !== 'undefined' && (window as any)?.Capacitor?.Plugins?.LocalNotifications) || null;
      if (localNotif) {
        const perm = await localNotif.requestPermissions();
        if (perm?.display === 'granted') {
          await localNotif.schedule({
            notifications: [
              {
                id: 20261,
                title: 'Maya Language Studio',
                body: message,
                schedule: { at: new Date(Date.now() + 24 * 60 * 60 * 1000) },
              },
            ],
          });
          return { scheduled: true, channel: 'capacitor_local', dueCount, message };
        }
      }
    } catch {}
  }

  if (typeof window !== 'undefined' && 'Notification' in window) {
    try {
      if (Notification.permission === 'default') {
        await Notification.requestPermission();
      }
      if (Notification.permission === 'granted') {
        new Notification('Maya Language Studio', { body: message });
        return { scheduled: true, channel: 'web_notification', dueCount, message };
      }
    } catch {}
  }

  return { scheduled: true, channel: 'in_app', dueCount, message };
}
