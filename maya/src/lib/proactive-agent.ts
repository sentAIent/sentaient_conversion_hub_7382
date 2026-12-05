import { MayaSettings } from './types';

export class ProactiveAgent {
  private checkInterval: NodeJS.Timeout | null = null;
  private hasPermission: boolean = false;

  async requestPermission() {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      console.warn('This browser does not support desktop notification');
      return false;
    }

    if (Notification.permission === 'granted') {
      this.hasPermission = true;
      return true;
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      this.hasPermission = permission === 'granted';
      return this.hasPermission;
    }

    return false;
  }

  start(settings: MayaSettings, onNotificationClick?: () => void) {
    if (!this.hasPermission || !settings.enableNotifications) return;

    if (this.checkInterval) {
      clearInterval(this.checkInterval);
    }

    // Check every hour
    this.checkInterval = setInterval(() => {
      this.checkTime(settings.checkinTime, onNotificationClick);
    }, 60 * 60 * 1000); 

    // Initial check
    this.checkTime(settings.checkinTime, onNotificationClick);
  }

  stop() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  private checkTime(checkinTime?: string, onNotificationClick?: () => void) {
    if (!checkinTime) return;

    const now = new Date();
    const currentHours = now.getHours();
    const currentMinutes = now.getMinutes();

    const [targetHours, targetMinutes] = checkinTime.split(':').map(Number);

    // Give a 5-minute window for the check-in to trigger
    if (
      currentHours === targetHours &&
      Math.abs(currentMinutes - targetMinutes) <= 5
    ) {
      this.triggerNotification("Companion Check-in", "Hey, just checking in! Want to chat?", onNotificationClick);
    }
  }

  private triggerNotification(title: string, body: string, onClick?: () => void) {
    if (this.hasPermission) {
      const notification = new Notification(title, { body });
      if (onClick) {
        notification.onclick = onClick;
      }
    }
  }
}

export const proactiveAgent = new ProactiveAgent();
