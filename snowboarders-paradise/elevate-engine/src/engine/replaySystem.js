// Instant Extreme Slow-Mo Replay Ring Buffer (Pure JS — Node-safe)
// Records ~6 seconds of rider pose/transform snapshots for 360° slow-mo scrubbing anytime.

export function createReplaySystem(capacity = 360) {
  const cap = Math.max(30, capacity);
  const buffer = [];
  let active = false;
  let playing = true;
  let speed = 0.5;
  let cursor = 0;

  function record(frame) {
    if (active || !frame) return;
    buffer.push({ ...frame });
    if (buffer.length > cap) buffer.shift();
  }

  function enter() {
    if (buffer.length === 0) return false;
    active = true;
    playing = true;
    cursor = Math.max(0, buffer.length - 1);
    return true;
  }

  function exit() {
    active = false;
    playing = true;
    return false;
  }

  function setScrub(norm01) {
    if (buffer.length === 0) return 0;
    const n = Math.max(0, Math.min(1, Number(norm01) || 0));
    cursor = Math.round(n * (buffer.length - 1));
    return cursor;
  }

  function setSpeed(mult) {
    const allowed = [0.25, 0.5, 1];
    speed = allowed.includes(mult) ? mult : 0.5;
    return speed;
  }

  function togglePlay() {
    playing = !playing;
    return playing;
  }

  function step(dt = 0.016) {
    if (!active || !playing || buffer.length < 2) return getCurrentFrame();
    cursor += dt * 60 * speed;
    if (cursor >= buffer.length - 1) cursor = 0;
    if (cursor < 0) cursor = buffer.length - 1;
    return getCurrentFrame();
  }

  function getCurrentFrame() {
    if (buffer.length === 0) return null;
    const idx = Math.max(0, Math.min(buffer.length - 1, Math.floor(cursor)));
    return buffer[idx];
  }

  function getState() {
    const denom = Math.max(1, buffer.length - 1);
    return {
      active,
      playing,
      speed,
      frameCount: buffer.length,
      cursor: Math.floor(cursor),
      progress: buffer.length > 1 ? Math.floor(cursor) / denom : 0,
    };
  }

  return {
    record,
    enter,
    exit,
    isActive: () => active,
    setScrub,
    setSpeed,
    togglePlay,
    step,
    getCurrentFrame,
    getState,
    clear() {
      buffer.length = 0;
      cursor = 0;
      active = false;
    },
  };
}
