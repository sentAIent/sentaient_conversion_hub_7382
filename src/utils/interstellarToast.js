/**
 * Non-blocking in-HUD toast dispatcher for Interstellar overlays.
 * Replaces blocking browser alert() calls with sleek cyberpunk HUD notifications.
 */
export function notifyInterstellar(message, tone = 'info') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('interstellar-toast', {
      detail: {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        message,
        tone, // 'info' | 'success' | 'warning' | 'danger'
      },
    })
  );
}
