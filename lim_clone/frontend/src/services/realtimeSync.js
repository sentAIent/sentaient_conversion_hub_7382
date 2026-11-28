/**
 * Real-time Multiplayer & Multi-Tab Workspace Sync via BroadcastChannel / WebRTC-ready signaling.
 */
const CHANNEL_NAME = 'contango_quant_workspace_sync_v1';

export function subscribeWorkspaceSync(onMessage) {
  if (typeof BroadcastChannel === 'undefined') return () => {};
  const ch = new BroadcastChannel(CHANNEL_NAME);
  ch.onmessage = (ev) => {
    if (onMessage && ev?.data) onMessage(ev.data);
  };
  return () => ch.close();
}

export function broadcastWorkspaceState(payload) {
  if (typeof BroadcastChannel === 'undefined') return;
  const ch = new BroadcastChannel(CHANNEL_NAME);
  ch.postMessage({ ...payload, sentAt: Date.now() });
  ch.close();
}
