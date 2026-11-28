// Zero-dependency local socket client (bundler & offline safe)
class AlpineSocketClient {
  constructor() {
    this.id = 'local_' + Math.random().toString(36).substring(2, 9);
    this.listeners = {};
    this.connected = false;
  }
  on(event, cb) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(cb);
  }
  off(event, cb) {
    if (!this.listeners[event]) return;
    this.listeners[event] = this.listeners[event].filter(fn => fn !== cb);
  }
  emit(event, data) {
    if (this.listeners[event]) this.listeners[event].forEach(fn => fn(data));
  }
  connect() { this.connected = true; }
  disconnect() { this.connected = false; }
}

export const socket = (typeof window !== 'undefined' && window.io)
  ? window.io('http://localhost:3001', { autoConnect: false, reconnectionAttempts: 3, reconnectionDelay: 2000 })
  : new AlpineSocketClient();
