// Universal sentAIent Telemetry & GA4 Tracker for standalone sub-apps
(function initSentaientSubappTracker() {
  if (typeof window === 'undefined' || window.__SENTAIENT_TRACKER_INIT__) return;
  window.__SENTAIENT_TRACKER_INIT__ = true;

  var GA_ID = 'G-BZL3614FTX';
  var INGEST_URL = '/.netlify/functions/analytics-ingest';
  var isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

  // 1. Load & configure GA4 if not already present
  if (!window.gtag) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    if (!document.querySelector('script[src*="' + GA_ID + '"]')) {
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
      document.head && document.head.appendChild(s);
    }
  }

  // 2. Shared Visitor & Session IDs (continuous with ComprehensiveAnalytics.js)
  var visitorId = 'v_sub_' + Date.now().toString(36);
  var sessionId = 's_sub_' + Date.now().toString(36);
  try {
    visitorId = localStorage.getItem('sentaient_analytics_visitor_id') || visitorId;
    localStorage.setItem('sentaient_analytics_visitor_id', visitorId);
    sessionId = sessionStorage.getItem('sentaient_analytics_session_id') || sessionId;
    sessionStorage.setItem('sentaient_analytics_session_id', sessionId);
  } catch (_) {}

  var path = window.location.pathname || '/';
  var seg = (path.split('/').filter(Boolean)[0] || 'subapp').replace(/\.html$/i, '');
  var appName = seg;
  var startTime = Date.now();
  var maxScrollPct = 0;

  function collectSignals() {
    var ua = (navigator && navigator.userAgent) || '';
    var browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) && !/Chrome\//.test(ua) ? 'Safari' : /Firefox\//.test(ua) ? 'Firefox' : 'Other';
    var os = /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'Other';
    var deviceType = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) ? (/iPad|Tablet/i.test(ua) ? 'Tablet' : 'Mobile') : 'Desktop';
    var tz = 'UTC';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (_) {}

    var params = new URLSearchParams(window.location.search || '');
    var ref = (document.referrer || '').toLowerCase();
    var channel = params.get('utm_source') ? 'Paid / Campaign'
      : /perplexity|chatgpt|openai|claude|anthropic|copilot/.test(ref) ? 'AI Search (GEO)'
      : /google|bing|duckduckgo|yahoo/.test(ref) ? 'Organic Search'
      : /linkedin|twitter|x\.com|reddit|youtube|instagram|facebook|tiktok/.test(ref) ? 'Social'
      : ref ? 'Referral' : 'Direct';

    var emailDomain = null;
    var accountType = 'Unknown';
    try {
      var p = JSON.parse(localStorage.getItem('sentaient_passport_v1') || '{}');
      var email = p && p.user && p.user.email;
      if (email && email.indexOf('@') !== -1) {
        emailDomain = email.split('@')[1].toLowerCase();
        var free = { 'gmail.com': 1, 'yahoo.com': 1, 'hotmail.com': 1, 'outlook.com': 1, 'icloud.com': 1, 'proton.me': 1, 'protonmail.com': 1, 'aol.com': 1 };
        accountType = free[emailDomain] ? 'Personal' : 'Corporate';
      }
    } catch (_) {}

    var webgl2 = false;
    try { webgl2 = Boolean(document.createElement('canvas').getContext('webgl2')); } catch (_) {}

    return {
      demographics: {
        locale: (navigator && navigator.language) || 'en-US',
        timezone: tz,
        regionHint: tz.split('/')[0] || 'Unknown',
        acquisitionChannel: channel,
      },
      technographics: {
        browser: browser,
        os: os,
        deviceType: deviceType,
        cores: (navigator && navigator.hardwareConcurrency) || null,
        memoryGb: (navigator && navigator.deviceMemory) || null,
        connectionType: (navigator && navigator.connection && navigator.connection.effectiveType) || 'unknown',
        dpr: window.devicePixelRatio || 1,
        webgl2: webgl2,
        webgpu: Boolean(navigator && navigator.gpu),
      },
      firmographics: {
        emailDomain: emailDomain,
        accountType: accountType,
      },
    };
  }

  function recordLocalAppDwell(seconds) {
    try {
      var allApps = JSON.parse(localStorage.getItem('sentaient_analytics_app_dwell') || '{}');
      if (!allApps[appName]) allApps[appName] = { totalSeconds: 0, visitCount: 0, avgSeconds: 0 };
      allApps[appName].totalSeconds += seconds;
      allApps[appName].visitCount += 1;
      allApps[appName].avgSeconds = Math.round(allApps[appName].totalSeconds / allApps[appName].visitCount);
      allApps[appName].lastVisited = Date.now();
      localStorage.setItem('sentaient_analytics_app_dwell', JSON.stringify(allApps));
    } catch (_) {}
  }

  function buildPayload(eventType) {
    var elapsed = Math.max(1, Math.round((Date.now() - startTime) / 1000));
    var signals = collectSignals();
    var appsVisited = {};
    appsVisited[appName] = elapsed;
    return {
      type: eventType,
      payload: {
        sessionId: sessionId,
        visitorId: visitorId,
        appName: appName,
        path: path,
        durationSeconds: elapsed,
        maxScrollDepthPct: maxScrollPct,
        session: {
          sessionId: sessionId,
          visitorId: visitorId,
          entryPath: path,
          referrer: document.referrer || 'Direct',
          deviceType: signals.technographics.deviceType,
          screenResolution: window.screen ? window.screen.width + 'x' + window.screen.height : 'unknown',
          totalDurationSeconds: elapsed,
          engagementScore: Math.min(100, 50 + Math.round(elapsed / 6)),
          demographics: signals.demographics,
          technographics: signals.technographics,
          firmographics: signals.firmographics,
          behavioral: {
            maxScrollDepthPct: maxScrollPct,
            pagesVisited: [path],
            intentEvents: [{ name: eventType, appId: appName, ts: Date.now() }],
            intentScore: Math.min(100, 35 + Math.round(maxScrollPct * 0.2)),
            intentTier: maxScrollPct > 60 ? 'Warm' : 'Cold',
            inferredPersona: appName === 'sphinx' ? 'Real Estate & Geospatial Buyer' : (appName === 'contango' || appName === 'liquid') ? 'Quant & Finance Trader' : 'Explorer',
          },
          worldsVisited: {},
          appsVisited: appsVisited,
        },
      },
    };
  }

  function dispatch(eventType, useBeacon) {
    if (isLocal) return;
    try {
      var bodyStr = JSON.stringify(buildPayload(eventType));
      if (useBeacon && navigator && typeof navigator.sendBeacon === 'function') {
        var blob = new Blob([bodyStr], { type: 'application/json' });
        if (navigator.sendBeacon(INGEST_URL, blob)) return;
      }
      fetch(INGEST_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyStr,
        keepalive: true,
      }).catch(function () {});
    } catch (_) {}
  }

  window.addEventListener('scroll', function () {
    var doc = document.documentElement;
    var maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    var pct = Math.min(100, Math.round((window.scrollY / maxScroll) * 100));
    if (pct > maxScrollPct) maxScrollPct = pct;
  }, { passive: true });

  dispatch('subapp_pageview', false);

  var lastFlush = Date.now();
  setInterval(function () {
    var now = Date.now();
    var delta = Math.max(1, Math.round((now - lastFlush) / 1000));
    lastFlush = now;
    recordLocalAppDwell(delta);
    dispatch('subapp_heartbeat', false);
  }, 30000);

  function flushOnExit() {
    var now = Date.now();
    var delta = Math.max(1, Math.round((now - lastFlush) / 1000));
    lastFlush = now;
    recordLocalAppDwell(delta);
    dispatch('subapp_heartbeat', true);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') flushOnExit();
  });
  window.addEventListener('pagehide', flushOnExit);
})();
