/**
 * Centralized API & WebSocket Base URLs for Contango Quant.
 * Reads Vite environment variables for cloud / iOS / Android builds,
 * falling back to local development servers when unset.
 */
const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};

export const PY_API_BASE = env.VITE_PY_API_URL || 'http://127.0.0.1:8000';
export const GO_API_BASE = env.VITE_GO_API_URL || 'http://127.0.0.1:8080';
export const GO_WS_BASE = env.VITE_GO_WS_URL || 'ws://127.0.0.1:8080';
