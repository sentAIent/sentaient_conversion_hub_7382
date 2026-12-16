// Universal sentAIent Passport Bridge for standalone sub-apps (/sphinx, /contango, /liquid, /legaleagle, /lightspeed, /maya, /icebreaker)
(function initSentaientPassportBridge() {
  if (typeof window === 'undefined') return;
  var STORAGE_KEY = 'sentaient_passport_v1';

  function isTrustedOrigin(origin) {
    if (!origin || origin === 'null') return false;
    try {
      var u = new URL(origin);
      var h = u.hostname.toLowerCase();
      if (u.protocol === 'http:' && (h === 'localhost' || h === '127.0.0.1')) return true;
      if (u.protocol !== 'https:') return false;
      return (
        h === 'sentaient.com' ||
        h.endsWith('.sentaient.com') ||
        h === 'sentaient.ai' ||
        h.endsWith('.sentaient.ai') ||
        h === 'fantasyquant.com' ||
        h.endsWith('.fantasyquant.com') ||
        h === 'sentaient-icebreaker-857.netlify.app'
      );
    } catch (_) {
      return false;
    }
  }

  try {
    var stored = {};
    try {
      stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}');
    } catch (_) {
      stored = {};
    }

    // Legacy query-param scrub (always remove any exposed token from URL bar)
    var url = new URL(window.location.href);
    var token = url.searchParams.get('passport_token');
    if (token) {
      stored.isAuthenticated = true;
      stored.token = token;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
      url.searchParams.delete('passport_token');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    }

    // Preferred zero-URL postMessage session handoff + forwards session into MayaConcierge SDK if present
    window.addEventListener('message', function (ev) {
      if (!isTrustedOrigin(ev && ev.origin)) return;
      var payload = ev.data;
      if (!payload || typeof payload !== 'object') return;
      if (payload.type === 'maya:passport-sync' && payload.session && payload.session.email) {
        stored.isAuthenticated = true;
        stored.user = {
          email: String(payload.session.email).slice(0, 160),
          name: String(payload.session.name || '').slice(0, 100),
        };
        if (payload.session.token) {
          stored.token = String(payload.session.token).slice(0, 2048);
        }
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
        window.SENTAIENT_PASSPORT = stored;
        if (window.MayaConcierge && typeof window.MayaConcierge.setPassportSession === 'function') {
          window.MayaConcierge.setPassportSession(payload.session);
        }
      }
    });

    if (stored.isAuthenticated && stored.user && stored.user.email && window.MayaConcierge) {
      window.MayaConcierge.setPassportSession({
        email: stored.user.email,
        name: stored.user.name,
        token: stored.token,
      });
    }

    window.SENTAIENT_PASSPORT = stored;
  } catch (_) {}
})();
