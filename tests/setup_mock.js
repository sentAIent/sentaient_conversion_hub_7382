// Mock browser globals for test environment
if (typeof globalThis.window === 'undefined') {
    globalThis.window = {
        Capacitor: { isNativePlatform: () => false },
        dispatchEvent: () => true,
        addEventListener: () => {},
        removeEventListener: () => {},
        showToast: () => {}
    };
}
if (typeof globalThis.CustomEvent === 'undefined') {
    globalThis.CustomEvent = class CustomEvent { constructor(t, opts) { this.type = t; this.detail = opts?.detail; } };
}
if (typeof globalThis.document === 'undefined') {
    globalThis.document = {
        readyState: 'complete',
        documentElement: { lang: 'en', dir: 'ltr' },
        addEventListener: () => {},
        removeEventListener: () => {},
        getElementById: () => null,
        querySelector: () => null,
        querySelectorAll: () => [],
        createElement: () => ({ appendChild: () => {}, remove: () => {}, style: {}, classList: { add: () => {}, remove: () => {} } }),
        body: { appendChild: () => {}, insertAdjacentHTML: () => {} }
    };
}
if (typeof globalThis.navigator === 'undefined') {
    globalThis.navigator = {
        userAgent: 'NodeTest',
        bluetooth: undefined
    };
}
if (typeof globalThis.localStorage === 'undefined') {
    const storage = new Map();
    globalThis.localStorage = {
        getItem: (k) => storage.get(k) || null,
        setItem: (k, v) => storage.set(k, String(v)),
        removeItem: (k) => storage.delete(k),
        clear: () => storage.clear(),
        key: (i) => Array.from(storage.keys())[i] || null,
        get length() { return storage.size; }
    };
}
