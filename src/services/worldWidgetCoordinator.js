export const WORLD_ENTERED_EVENT = 'sentaient:world-entered';
export const EXCLUSIVE_WIDGET_OPEN_EVENT = 'sentaient:exclusive-widget-open';

export const WORLD_AUTO_EXPAND_WIDGETS = new Set(['maya', 'mindwave', 'sphinx', 'icebreaker']);

export function normalizeWorldWidgetId(worldName) {
  if (!worldName) return null;
  const cleaned = String(worldName)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  return cleaned || null;
}

export function emitWorldEntered(worldName) {
  if (typeof window === 'undefined') return;
  const worldId = normalizeWorldWidgetId(worldName);
  const detail = { worldId, worldName: worldId ? String(worldName) : null };
  window.__sentaientActiveWorld = detail;
  window.dispatchEvent(new CustomEvent(WORLD_ENTERED_EVENT, { detail }));
}

export function emitExclusiveWidgetOpen(source) {
  if (typeof window === 'undefined') return;
  const cleanSource = normalizeWorldWidgetId(source);
  if (!cleanSource) return;
  window.dispatchEvent(
    new CustomEvent(EXCLUSIVE_WIDGET_OPEN_EVENT, { detail: { source: cleanSource } })
  );
}

/**
 * Pure decision helper enforcing strictly one auto-expanded floating widget
 * across Maya, MindWave, and Sphinx worlds.
 */
export function resolveWorldWidgetAction(widgetId, enteredWorldId, wasAutoExpanded = false) {
  const wId = normalizeWorldWidgetId(widgetId);
  const eId = normalizeWorldWidgetId(enteredWorldId);
  if (!wId) return 'noop';
  if (eId === wId) return 'expand';
  if (eId && WORLD_AUTO_EXPAND_WIDGETS.has(eId) && eId !== wId) return 'collapse';
  if (wasAutoExpanded && eId !== wId) return 'collapse';
  return 'noop';
}
