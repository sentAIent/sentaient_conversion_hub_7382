// Universal sentAIent Passport Bridge for standalone sub-apps (/sphinx, /contango, /liquid, /legaleagle, /lightspeed, /maya, /icebreaker)
(function initSentaientPassportBridge() {
  if (typeof window === 'undefined') return;
  var STORAGE_KEY = 'sentaient_passport_v1';
  try {
    var url = new URL(window.location.href);
    var token = url.searchParams.get('passport_token');
    var stored = {};
    try {
      stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}');
    } catch (_) {
      stored = {};
    }
    if (token) {
      stored.isAuthenticated = true;
      stored.token = token;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
      url.searchParams.delete('passport_token');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    }
    window.SENTAIENT_PASSPORT = stored;
  } catch (_) {}
})();
