import { supabase } from '@/components/supabase-provider';

/**
 * Registers the service worker and subscribes the user to Web Push.
 */
export async function subscribeToPushNotifications(userId: string) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    console.warn("Push notifications not supported in this browser.");
    return false;
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js');
    console.log('Service Worker registered');

    // Wait for the service worker to be ready
    await navigator.serviceWorker.ready;

    // We need the VAPID public key from environment variables
    const applicationServerKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!applicationServerKey) {
      console.warn("VAPID public key not found. Cannot subscribe to push.");
      return false;
    }

    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey
    });

    // Save the subscription object to Supabase
    const { error } = await supabase
      .from('maya_settings')
      .update({ push_subscription: subscription })
      .eq('user_id', userId);

    if (error) {
      console.error("Failed to save push subscription to DB:", error);
      return false;
    }

    return true;
  } catch (err) {
    console.error("Failed to subscribe to push notifications:", err);
    return false;
  }
}
