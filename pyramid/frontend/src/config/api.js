export const PYRAMID_API_BASE =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_PYRAMID_API_URL) || '';

export function apiUrl(path) {
  if (!PYRAMID_API_BASE) return path;
  return `${PYRAMID_API_BASE.replace(/\/+$/, '')}${path}`;
}
