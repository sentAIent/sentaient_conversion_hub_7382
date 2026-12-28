// Cross-browser / cross-OS wheel & touch navigation helpers for the 3D hub.
// Swipe convention (natural mobile reading / scroll direction):
//   Finger moves UP (endY < startY, deltaY > 0) -> forward (+1)
//   Finger moves DOWN (endY > startY, deltaY < 0) -> back (-1)

const INTERACTIVE_SELECTOR = [
  'input',
  'textarea',
  'select',
  'button',
  'a[href]',
  '[role="dialog"]',
  '[role="menu"]',
  '[role="listbox"]',
  '.scrollable-modal',
  '.demo3d-side-dossier-card',
  '.mini-world-card',
  '[data-tint-exempt]',
  '[data-no-3d-swipe="true"]',
].join(', ');

export function isInteractiveOrScrollableTarget(target) {
  if (!target || typeof target !== 'object') return false;

  if (typeof target.closest === 'function' && target.closest(INTERACTIVE_SELECTOR)) {
    return true;
  }

  // Walk ancestors up to document.body looking for independently scrollable containers
  let node = target;
  let depth = 0;
  while (node && depth < 8) {
    if (node.tagName === 'BODY' || node.tagName === 'HTML') break;
    if (node.nodeType === 1 && typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      const style = window.getComputedStyle(node);
      const overflowY = style?.overflowY;
      if (
        (overflowY === 'auto' || overflowY === 'scroll') &&
        node.scrollHeight > node.clientHeight + 4
      ) {
        // Ignore the R3F ScrollControls host container itself
        if (window._scrollEl && node === window._scrollEl) {
          return false;
        }
        return true;
      }
    }
    node = node.parentElement;
    depth += 1;
  }

  return false;
}

export function resolveTouchAxis(startX, startY, currentX, currentY, lockThreshold = 8) {
  if (
    !Number.isFinite(startX) ||
    !Number.isFinite(startY) ||
    !Number.isFinite(currentX) ||
    !Number.isFinite(currentY)
  ) {
    return null;
  }
  const dx = Math.abs(currentX - startX);
  const dy = Math.abs(currentY - startY);
  if (dx < lockThreshold && dy < lockThreshold) return null;
  return dy >= dx ? 'y' : 'x';
}

export function resolveTouchSwipeDirection(startY, endY, startX = 0, endX = 0, threshold = 32) {
  if (
    !Number.isFinite(startY) ||
    !Number.isFinite(endY) ||
    !Number.isFinite(startX) ||
    !Number.isFinite(endX)
  ) {
    return 0;
  }

  const deltaY = startY - endY; // positive => finger moved UP => forward (+1)
  const deltaX = startX - endX;

  if (Math.abs(deltaY) < threshold) return 0;
  if (Math.abs(deltaX) > Math.abs(deltaY) * 1.15) return 0;

  return deltaY > 0 ? 1 : -1;
}

export function normalizeWheelDeltaY(deltaY, deltaMode = 0, pageHeight = 800) {
  if (!Number.isFinite(deltaY)) return 0;
  const scale =
    deltaMode === 1
      ? 28
      : deltaMode === 2
        ? Math.max(320, Math.min(Number.isFinite(pageHeight) ? pageHeight : 800, 800))
        : 1;
  const raw = deltaY * scale;
  return Math.max(-160, Math.min(160, raw));
}
