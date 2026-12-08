/**
 * Global non-blocking frosted-glass notification dispatcher.
 * Replaces native browser alert()/confirm() popups across sentAIent.
 */
export const SENTAIENT_NOTIFY_EVENT = 'sentaient:notify';

export function notify(input, fallbackTone = 'info') {
  if (typeof window === 'undefined') return null;

  const payload =
    typeof input === 'string'
      ? { message: input, tone: fallbackTone }
      : { ...(input || {}) };

  const detail = {
    id:
      payload.id ||
      `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: payload.title || '',
    message: String(payload.message || ''),
    tone: payload.tone || fallbackTone || 'info',
    duration: typeof payload.duration === 'number' ? payload.duration : 4200,
  };

  if (!detail.title && !detail.message) return null;

  window.dispatchEvent(new CustomEvent(SENTAIENT_NOTIFY_EVENT, { detail }));
  return detail.id;
}

export default notify;
