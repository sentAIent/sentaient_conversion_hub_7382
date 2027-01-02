(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__mayaConciergeMounted) return;
  window.__mayaConciergeMounted = true;

  var scriptEl = document.currentScript;
  var scriptSrc = (scriptEl && scriptEl.src) || '';
  var hostOrigin = 'https://sentaient.com';
  try {
    if (scriptSrc) {
      var parsedScriptUrl = new URL(scriptSrc, window.location.href);
      if (parsedScriptUrl.protocol === 'https:' || parsedScriptUrl.protocol === 'http:') {
        hostOrigin = parsedScriptUrl.origin;
      }
    }
  } catch (e) {}

  try {
    if (window.location.origin === hostOrigin && 'serviceWorker' in navigator && navigator.serviceWorker.getRegistrations) {
      navigator.serviceWorker.getRegistrations().then(function (regs) {
        for (var i = 0; i < regs.length; i += 1) {
          try { regs[i].update(); } catch (e) {}
        }
      }).catch(function () {});
    }
  } catch (e) {}

  function getAttr(name) {
    return (scriptEl && scriptEl.getAttribute(name)) || '';
  }

  var rawAttr = getAttr('data-maya-config');
  if (rawAttr.length > 32768) {
    rawAttr = rawAttr.slice(0, 32768);
  }
  var appAttr = getAttr('data-maya-app');

  var parsedConfig = {};
  if (rawAttr) {
    try {
      parsedConfig = JSON.parse(decodeURIComponent(rawAttr));
    } catch (e) {
      try {
        parsedConfig = JSON.parse(rawAttr);
      } catch (err) {}
    }
  } else if (window.MayaConciergeConfig && typeof window.MayaConciergeConfig === 'object') {
    parsedConfig = window.MayaConciergeConfig;
  }

  function cleanText(val, maxLen, fallback) {
    var str = String(val === undefined || val === null ? '' : val)
      .replace(/[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g, '')
      .trim();
    if (!str) return fallback;
    return str.slice(0, maxLen);
  }

  function clampNum(val, min, max, fallback) {
    var n = Number(val);
    if (!isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, Math.round(n)));
  }

  function parseBoolAttr(val) {
    if (val === '' || val === null || val === undefined) return undefined;
    var s = String(val).trim().toLowerCase();
    if (s === 'true' || s === '1' || s === 'yes') return true;
    if (s === 'false' || s === '0' || s === 'no') return false;
    return undefined;
  }

  function sanitizeSelector(raw) {
    if (typeof raw !== 'string') return '';
    var cleaned = raw.trim().slice(0, 80);
    if (!cleaned) return '';
    if (!/^[a-zA-Z0-9#._\- >[\]=:]+$/.test(cleaned)) return '';
    if (/['"`<\\;{}()]/.test(cleaned)) return '';
    return cleaned;
  }

  function sanitizeRoutes(raw) {
    var list = [];
    if (Array.isArray(raw)) list = raw;
    else if (typeof raw === 'string') list = raw.split(/[\n,]+/);
    else return [];
    var out = [];
    var seen = {};
    for (var i = 0; i < list.length; i += 1) {
      var clean = cleanText(list[i], 120, '');
      if (!clean) continue;
      var norm = clean.charAt(0) === '/' || clean.charAt(0) === '*' ? clean : '/' + clean;
      if (seen[norm]) continue;
      seen[norm] = true;
      out.push(norm);
      if (out.length >= 20) break;
    }
    return out;
  }

  var VALID_POSITIONS = {
    'bottom-right': { h: 'right', v: 'bottom', edge: 'right' },
    'bottom-left': { h: 'left', v: 'bottom', edge: 'left' },
    'top-right': { h: 'right', v: 'top', edge: 'right' },
    'top-left': { h: 'left', v: 'top', edge: 'left' },
    'middle-right': { h: 'right', v: 'middle', edge: 'right' },
    'middle-left': { h: 'left', v: 'middle', edge: 'left' },
    'bottom-center': { h: 'center', v: 'bottom', edge: 'right' },
    'top-center': { h: 'center', v: 'top', edge: 'right' },
  };

  function createChannelToken() {
    if (window.crypto && window.crypto.getRandomValues) {
      var bytes = new Uint8Array(16);
      window.crypto.getRandomValues(bytes);
      var out = '';
      for (var i = 0; i < bytes.length; i += 1) {
        out += ('0' + bytes[i].toString(16)).slice(-2);
      }
      return out;
    }
    return 'mc_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
  }

  var channelToken = createChannelToken();
  var appId = cleanText(appAttr || parsedConfig.appId || parsedConfig.app, 40, '');
  var normalizedAppId = String(appId || '').toLowerCase();
  var color = /^#[0-9a-fA-F]{6}$/.test(String(parsedConfig.color || parsedConfig.brandPrimaryColor || ''))
    ? String(parsedConfig.color || parsedConfig.brandPrimaryColor)
    : '#6366f1';
  var siteName = cleanText(parsedConfig.siteName || (appId ? 'Maya • ' + appId : ''), 80, 'AI Concierge');
  var delaySec = Math.max(0, Math.min(60, Number(parsedConfig.delay || parsedConfig.proactiveGreetingDelaySeconds || 4) || 4));
  var greetingText = cleanText(
    parsedConfig.greeting || parsedConfig.welcomeGreeting,
    400,
    'Hi! Ask ' + siteName + ' anything.'
  );

  var APP_BRAND_NAMES = {
    sentaient: 'sentAIent',
    sphinx: 'Sphinx',
    contango: 'Contango',
    liquid: 'Liquid',
    legal: 'Legal Eagle',
    autopilot: 'Autopilot',
    pyramid: 'Pyramid',
    matrix: 'Matrix',
    lightspeed: 'LightSpeed',
    fantasy: 'FantasyQuant',
    mindwave: 'MindWave',
    elevate: 'Elevate',
    icebreaker: 'Icebreaker',
    interstellar: 'Interstellar',
    maya: 'sentAIent',
  };

  var LEGACY_SUBTITLE_RE = /^(?:(?:sentAIent\s*)?[\u2022\u00B7|\-\u2013\u2014]?\s*(?:4D(?:\s*[\u2022\u00B7|\-\u2013\u2014]?\s*(?:AI|Voice|Chat))*|AI(?:\s*[\u2022\u00B7|\-\u2013\u2014]?\s*(?:4D|Voice|Chat))+)|(?:4D|AI)\s*[\u2022\u00B7|\-\u2013\u2014]?\s*Voice)$/i;

  function formatBrandAvatarsSubtitle(rawBrand, fallback) {
    var fb = fallback || 'sentAIent Avatars';
    var clean = cleanText(rawBrand, 40, '').replace(/^(?:maya\s*[\u2022\u00B7-]\s*|ask\s+)/i, '').trim();
    if (!clean || /^(?:ai concierge|maya|my website|sentaient ecosystem hub|website)$/i.test(clean)) {
      return fb;
    }
    clean = clean.replace(/\s+avatars$/i, '').trim();
    if (!clean) return fb;
    return (clean + ' Avatars').slice(0, 48);
  }

  var defaultBrandSubtitle = parsedConfig.brandName
    ? formatBrandAvatarsSubtitle(parsedConfig.brandName)
    : (normalizedAppId && APP_BRAND_NAMES[normalizedAppId]
      ? formatBrandAvatarsSubtitle(APP_BRAND_NAMES[normalizedAppId])
      : formatBrandAvatarsSubtitle(parsedConfig.siteName || siteName));

  function getLauncherDisplayName(name) {
    var clean = cleanText(name, 80, 'Maya');
    if (/^maya\b/i.test(clean) || /^ai concierge$/i.test(clean)) return 'Maya';
    return clean;
  }

  function getDefaultAppOffsetY(id) {
    if (id === 'sphinx') return 62;
    return 20;
  }

  function normalizeLauncher(raw, fallback) {
    var base = fallback || {
      position: 'bottom-right',
      offsetX: 20,
      offsetY: getDefaultAppOffsetY(normalizedAppId),
      mobilePosition: 'inherit',
      mobileOffsetX: 12,
      mobileOffsetY: normalizedAppId === 'fantasy' ? 68 : 14,
      size: 'md',
      zIndex: 2147483000,
      allowMinimize: true,
      defaultState: normalizedAppId === 'interstellar' ? 'minimized' : 'expanded',
      minimizedEdge: 'auto',
      draggable: false,
      autoMinimizeSeconds: 0,
      hideOnMobile: false,
      hideOnRoutes: [],
      anchorSelector: '',
      label: 'Ask ' + getLauncherDisplayName(siteName),
      subtitle: defaultBrandSubtitle,
      showSubtitle: true,
      persistUserState: true,
    };
    var src = raw && typeof raw === 'object' ? raw : {};
    var pos = VALID_POSITIONS[src.position] ? src.position : (VALID_POSITIONS[base.position] ? base.position : 'bottom-right');
    var mobPos = src.mobilePosition === 'inherit' || VALID_POSITIONS[src.mobilePosition]
      ? src.mobilePosition
      : (base.mobilePosition === 'inherit' || VALID_POSITIONS[base.mobilePosition] ? base.mobilePosition : 'inherit');
    var sizeStr = String(src.size !== undefined ? src.size : base.size).toLowerCase();
    var size = sizeStr === 'sm' || sizeStr === 'lg' ? sizeStr : 'md';
    var stateStr = String(src.defaultState !== undefined ? src.defaultState : base.defaultState).toLowerCase();
    var defaultState = stateStr === 'minimized' ? 'minimized' : 'expanded';
    var edgeStr = String(src.minimizedEdge !== undefined ? src.minimizedEdge : base.minimizedEdge).toLowerCase();
    var minimizedEdge = edgeStr === 'left' || edgeStr === 'right' ? edgeStr : 'auto';
    var autoRaw = Number(src.autoMinimizeSeconds !== undefined ? src.autoMinimizeSeconds : base.autoMinimizeSeconds);
    var autoMinimizeSeconds = isFinite(autoRaw) && autoRaw > 0 ? Math.max(5, Math.min(120, Math.round(autoRaw))) : 0;
    var offYRaw = src.offsetY !== undefined ? src.offsetY : src.bottomOffset;

    return {
      position: pos,
      offsetX: clampNum(src.offsetX !== undefined ? src.offsetX : base.offsetX, 0, 320, base.offsetX),
      offsetY: clampNum(offYRaw !== undefined ? offYRaw : base.offsetY, 0, 320, base.offsetY),
      mobilePosition: mobPos,
      mobileOffsetX: clampNum(src.mobileOffsetX !== undefined ? src.mobileOffsetX : base.mobileOffsetX, 0, 160, base.mobileOffsetX),
      mobileOffsetY: clampNum(src.mobileOffsetY !== undefined ? src.mobileOffsetY : base.mobileOffsetY, 0, 220, base.mobileOffsetY),
      size: size,
      zIndex: clampNum(src.zIndex !== undefined ? src.zIndex : base.zIndex, 10, 2147483000, base.zIndex),
      allowMinimize: typeof src.allowMinimize === 'boolean' ? src.allowMinimize : Boolean(base.allowMinimize),
      defaultState: defaultState,
      minimizedEdge: minimizedEdge,
      draggable: typeof src.draggable === 'boolean' ? src.draggable : Boolean(base.draggable),
      autoMinimizeSeconds: autoMinimizeSeconds,
      hideOnMobile: typeof src.hideOnMobile === 'boolean' ? src.hideOnMobile : Boolean(base.hideOnMobile),
      hideOnRoutes: src.hideOnRoutes !== undefined ? sanitizeRoutes(src.hideOnRoutes) : sanitizeRoutes(base.hideOnRoutes),
      anchorSelector: src.anchorSelector !== undefined ? sanitizeSelector(src.anchorSelector) : sanitizeSelector(base.anchorSelector),
      label: cleanText(src.label !== undefined ? src.label : base.label, 40, base.label),
      subtitle: (function () {
        var fb = base.subtitle || defaultBrandSubtitle;
        var s = cleanText(src.subtitle !== undefined ? src.subtitle : fb, 48, fb);
        return LEGACY_SUBTITLE_RE.test(s) ? fb : s;
      })(),
      showSubtitle: typeof src.showSubtitle === 'boolean' ? src.showSubtitle : Boolean(base.showSubtitle),
      persistUserState: typeof src.persistUserState === 'boolean' ? src.persistUserState : Boolean(base.persistUserState),
    };
  }

  // Merge legacy fields, parsedConfig.launcher, and explicit data-maya-* attributes
  var attrLauncher = {};
  if (getAttr('data-maya-position')) attrLauncher.position = getAttr('data-maya-position');
  if (getAttr('data-maya-offset-x')) attrLauncher.offsetX = Number(getAttr('data-maya-offset-x'));
  if (getAttr('data-maya-offset-y')) attrLauncher.offsetY = Number(getAttr('data-maya-offset-y'));
  else if (getAttr('data-maya-bottom-offset')) attrLauncher.offsetY = Number(getAttr('data-maya-bottom-offset'));
  if (getAttr('data-maya-mobile-position')) attrLauncher.mobilePosition = getAttr('data-maya-mobile-position');
  if (getAttr('data-maya-mobile-offset-x')) attrLauncher.mobileOffsetX = Number(getAttr('data-maya-mobile-offset-x'));
  if (getAttr('data-maya-mobile-offset-y')) attrLauncher.mobileOffsetY = Number(getAttr('data-maya-mobile-offset-y'));
  if (getAttr('data-maya-size')) attrLauncher.size = getAttr('data-maya-size');
  if (getAttr('data-maya-z-index')) attrLauncher.zIndex = Number(getAttr('data-maya-z-index'));
  if (getAttr('data-maya-default-state')) attrLauncher.defaultState = getAttr('data-maya-default-state');
  var bAllowMin = parseBoolAttr(getAttr('data-maya-allow-minimize'));
  if (bAllowMin !== undefined) attrLauncher.allowMinimize = bAllowMin;
  if (getAttr('data-maya-minimized-edge')) attrLauncher.minimizedEdge = getAttr('data-maya-minimized-edge');
  var bDrag = parseBoolAttr(getAttr('data-maya-draggable'));
  if (bDrag !== undefined) attrLauncher.draggable = bDrag;
  if (getAttr('data-maya-auto-minimize')) attrLauncher.autoMinimizeSeconds = Number(getAttr('data-maya-auto-minimize'));
  var bHideMob = parseBoolAttr(getAttr('data-maya-hide-mobile'));
  if (bHideMob !== undefined) attrLauncher.hideOnMobile = bHideMob;
  if (getAttr('data-maya-hide-routes')) attrLauncher.hideOnRoutes = getAttr('data-maya-hide-routes');
  if (getAttr('data-maya-anchor')) attrLauncher.anchorSelector = getAttr('data-maya-anchor');
  if (getAttr('data-maya-label')) attrLauncher.label = getAttr('data-maya-label');
  if (getAttr('data-maya-subtitle')) attrLauncher.subtitle = getAttr('data-maya-subtitle');
  var bShowSub = parseBoolAttr(getAttr('data-maya-show-subtitle'));
  if (bShowSub !== undefined) attrLauncher.showSubtitle = bShowSub;
  var bPersist = parseBoolAttr(getAttr('data-maya-persist-state'));
  if (bPersist !== undefined) attrLauncher.persistUserState = bPersist;

  var rawLauncherMerged = Object.assign(
    {},
    parsedConfig.position ? { position: parsedConfig.position } : {},
    parsedConfig.bottomOffset !== undefined ? { offsetY: parsedConfig.bottomOffset } : {},
    parsedConfig.offsetX !== undefined ? { offsetX: parsedConfig.offsetX } : {},
    parsedConfig.offsetY !== undefined ? { offsetY: parsedConfig.offsetY } : {},
    parsedConfig.defaultState ? { defaultState: parsedConfig.defaultState } : {},
    parsedConfig.launcher && typeof parsedConfig.launcher === 'object' ? parsedConfig.launcher : {},
    attrLauncher
  );
  var launcherCfg = normalizeLauncher(rawLauncherMerged);

  var storageKey = 'sentaient_maya_launcher_minimized_v1:' + (normalizedAppId || cleanText(parsedConfig.siteId, 40, 'embed'));

  function readPersistedMinimized() {
    if (!launcherCfg.persistUserState) return launcherCfg.defaultState === 'minimized';
    try {
      var v = window.localStorage.getItem(storageKey);
      if (v === '1' || v === 'true') return true;
      if (v === '0' || v === 'false') return false;
    } catch (e) {}
    return launcherCfg.defaultState === 'minimized';
  }

  function writePersistedMinimized(val) {
    if (!launcherCfg.persistUserState) return;
    try {
      window.localStorage.setItem(storageKey, val ? '1' : '0');
    } catch (e) {}
  }

  function shouldHideOnCurrentRoute() {
    var routes = launcherCfg.hideOnRoutes;
    if (!routes || routes.length === 0) return false;
    var path = String((window.location && window.location.pathname) || '/').split('?')[0].split('#')[0].toLowerCase() || '/';
    for (var i = 0; i < routes.length; i += 1) {
      var pat = routes[i].toLowerCase();
      if (pat === '*') return true;
      if (pat.indexOf('*') !== -1) {
        var re = new RegExp('^' + pat.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
        if (re.test(path)) return true;
      } else if (path === pat || (pat !== '/' && path.indexOf(pat.replace(/\/+$/, '') + '/') === 0)) {
        return true;
      }
    }
    return false;
  }

  function isMobileViewport() {
    return typeof window !== 'undefined' && window.innerWidth > 0 && window.innerWidth < 768;
  }

  function getActivePositionId() {
    if (isMobileViewport() && launcherCfg.mobilePosition !== 'inherit' && VALID_POSITIONS[launcherCfg.mobilePosition]) {
      return launcherCfg.mobilePosition;
    }
    return launcherCfg.position;
  }

  function getDockEdge() {
    if (dragState && (dragState.edge === 'left' || dragState.edge === 'right')) {
      return dragState.edge;
    }
    if (launcherCfg.minimizedEdge === 'left' || launcherCfg.minimizedEdge === 'right') {
      return launcherCfg.minimizedEdge;
    }
    var meta = VALID_POSITIONS[getActivePositionId()] || VALID_POSITIONS['bottom-right'];
    return meta.edge;
  }

  var isOpen = false;
  var isReady = false;
  var isDisabledByRemote = false;
  var isMinimized = launcherCfg.allowMinimize && readPersistedMinimized();
  var isHovered = false;
  var autoMinTimer = null;
  var dragState = null;
  var pointerDrag = null;
  var suppressClick = false;
  var queuedContext = null;
  var pendingNudgeContext = null;
  var registeredActionDefs = [];
  var registeredActionHandler = null;
  var pendingPassportSession = null;
  var eventListeners = {};
  var widgetStats = {
    appId: appId || null,
    opens: 0,
    closes: 0,
    queries: 0,
    turns: 0,
    actions: 0,
    errors: 0,
    speakingCount: 0,
    openStartedAt: null,
    totalOpenSeconds: 0,
    lastEventAt: null,
  };

  function markStatEvent() {
    widgetStats.lastEventAt = new Date().toISOString();
  }

  function emitBridge(eventName, payload) {
    var list = eventListeners[eventName] || [];
    for (var i = 0; i < list.length; i += 1) {
      try {
        list[i](payload);
      } catch (err) {}
    }
  }

  var hostDomain = String((window.location && window.location.hostname) || 'unknown').toLowerCase() || 'unknown';
  var isFirstPartyHost =
    /(^|\.)sentaient\.com$/i.test(hostDomain) ||
    /(^|\.)fantasyquant\.com$/i.test(hostDomain) ||
    /(^|\.)icebreaker\.app$/i.test(hostDomain) ||
    hostDomain === 'localhost' ||
    hostDomain === '127.0.0.1';
  var embedSource = appId || isFirstPartyHost ? 'first_party_embed' : 'external_embed';

  function getOrCreateEmbedId(storage, key, prefix) {
    try {
      if (storage) {
        var existing = storage.getItem(key);
        if (existing) return existing;
        var created = prefix + '_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        storage.setItem(key, created);
        return created;
      }
    } catch (e) {}
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  var embedSessionId = getOrCreateEmbedId(window.sessionStorage, 'sentaient_analytics_session_id', 's');
  var embedVisitorId = getOrCreateEmbedId(window.localStorage, 'sentaient_analytics_visitor_id', 'v');

  function trackEmbedEvent(eventName, extra, useBeacon) {
    var payload = Object.assign(
      {
        eventName: String(eventName || 'maya_embed_event'),
        timestamp: new Date().toISOString(),
        sessionId: embedSessionId,
        visitorId: embedVisitorId,
        embedSource: embedSource,
        appId: normalizedAppId || 'external',
        siteId: cleanText(parsedConfig.siteId, 60, '') || normalizedAppId || hostDomain,
        siteName: siteName,
        hostOrigin: (window.location && window.location.origin) || '',
        hostDomain: hostDomain,
        hostPath: (window.location && window.location.pathname) || '/',
        launcherPosition: getActivePositionId(),
        launcherState: isMinimized ? 'minimized' : 'expanded',
      },
      extra && typeof extra === 'object' ? extra : {}
    );
    try {
      if (window.location && window.location.origin === hostOrigin && window.localStorage) {
        var rawLocal = window.localStorage.getItem('sentaient_maya_embed_events_v1');
        var list = rawLocal ? JSON.parse(rawLocal) : [];
        if (!Array.isArray(list)) list = [];
        list.unshift(payload);
        if (list.length > 500) list = list.slice(0, 500);
        window.localStorage.setItem('sentaient_maya_embed_events_v1', JSON.stringify(list));
      }
    } catch (e) {}
    var ingestUrl = hostOrigin + '/.netlify/functions/analytics-ingest';
    var bodyStr = JSON.stringify({ type: 'maya_embed_event', payload: payload });
    if (useBeacon && navigator && typeof navigator.sendBeacon === 'function') {
      try {
        var blob = typeof Blob === 'function' ? new Blob([bodyStr], { type: 'application/json' }) : bodyStr;
        if (navigator.sendBeacon(ingestUrl, blob)) return;
      } catch (e) {}
    }
    if (typeof window.fetch === 'function') {
      try {
        var req = window.fetch(ingestUrl, {
          method: 'POST',
          mode: 'cors',
          headers: { 'Content-Type': 'application/json' },
          body: bodyStr,
          keepalive: true,
        });
        if (req && typeof req.catch === 'function') req.catch(function () {});
      } catch (e) {}
    }
  }

  function buildEmbedUrl() {
    var cfgCopy = Object.assign({}, parsedConfig || {}, {
      position: launcherCfg.position,
      launcher: launcherCfg,
    });
    var encoded = encodeURIComponent(JSON.stringify(cfgCopy));
    var url =
      hostOrigin +
      '/embed/maya/?channelToken=' +
      encodeURIComponent(channelToken) +
      '&parentOrigin=' +
      encodeURIComponent(window.location.origin || '') +
      '&embedSource=' +
      encodeURIComponent(embedSource) +
      '&hostPath=' +
      encodeURIComponent((window.location && window.location.pathname) || '/');
    if (appId) {
      url += '&app=' + encodeURIComponent(appId);
    }
    if (rawAttr || (parsedConfig && Object.keys(parsedConfig).length > 0)) {
      url += '&config=' + encoded;
    }
    return url;
  }

  function hexToRgba(hex, alpha) {
    var clean = String(hex || '').replace('#', '').trim();
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return 'rgba(45, 212, 191, ' + alpha + ')';
    var n = parseInt(clean, 16);
    var r = (n >> 16) & 255;
    var g = (n >> 8) & 255;
    var b = n & 255;
    return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + alpha + ')';
  }

  function ensureLauncherStyles() {
    if (document.getElementById('sentaient-maya-launcher-styles')) return;
    var styleEl = document.createElement('style');
    styleEl.id = 'sentaient-maya-launcher-styles';
    styleEl.textContent =
      '@keyframes sentaientMayaPing{75%,100%{transform:scale(2);opacity:0;}}' +
      '#sentaient-maya-launcher-wrap{transition:all 0.22s ease;}' +
      '#sentaient-maya-launcher{transition:transform 0.2s ease,box-shadow 0.2s ease,border-color 0.2s ease,padding 0.2s ease,border-radius 0.2s ease;}' +
      '#sentaient-maya-launcher:hover{transform:scale(1.02);}' +
      '#sentaient-maya-launcher:active{transform:scale(0.98);}' +
      '#sentaient-maya-launcher:hover .sentaient-maya-avatar-img{transform:scale(1.08);}' +
      '#sentaient-maya-minimize-btn:hover,#sentaient-maya-expand-btn:hover{background:rgba(255,255,255,0.18)!important;}';
    (document.head || document.documentElement).appendChild(styleEl);
  }
  ensureLauncherStyles();

  var container = document.createElement('div');
  container.id = 'sentaient-maya-embed-root';
  container.style.position = 'fixed';
  container.style.display = 'flex';
  container.style.flexDirection = 'column';
  container.style.alignItems = 'flex-end';
  container.style.zIndex = String(launcherCfg.zIndex || 2147483000);
  container.style.fontFamily = 'Inter, system-ui, -apple-system, sans-serif';

  var maxHCalc = 'calc(100dvh - 104px)';
  var panel = document.createElement('div');
  panel.style.display = 'none';
  panel.style.width = 'min(420px, calc(100vw - 24px))';
  panel.style.height = 'min(620px, ' + maxHCalc + ')';
  panel.style.marginBottom = '12px';
  panel.style.borderRadius = '18px';
  panel.style.overflow = 'hidden';
  panel.style.boxShadow = '0 24px 60px rgba(2, 6, 23, 0.55)';
  panel.style.background = '#070d1b';
  panel.style.transition = 'width 0.2s ease, height 0.2s ease';

  var iframe = document.createElement('iframe');
  iframe.title = siteName + ' 3D AI Concierge';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.setAttribute(
    'sandbox',
    'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox'
  );
  iframe.allow = 'microphone; camera; autoplay; clipboard-write; fullscreen';
  iframe.style.width = '100%';
  iframe.style.height = '100%';
  iframe.style.border = '0';
  panel.appendChild(iframe);

  var proactiveBubble = document.createElement('div');
  proactiveBubble.style.display = 'none';
  proactiveBubble.style.maxWidth = '280px';
  proactiveBubble.style.marginBottom = '10px';
  proactiveBubble.style.padding = '10px 14px';
  proactiveBubble.style.borderRadius = '14px';
  proactiveBubble.style.background = '#0b1328';
  proactiveBubble.style.color = '#f8fafc';
  proactiveBubble.style.border = '1px solid ' + color;
  proactiveBubble.style.fontSize = '12px';
  proactiveBubble.style.lineHeight = '1.45';
  proactiveBubble.style.boxShadow = '0 12px 30px rgba(2, 6, 23, 0.45)';
  proactiveBubble.style.cursor = 'pointer';
  proactiveBubble.textContent = greetingText;

  var launcherWrap = document.createElement('div');
  launcherWrap.id = 'sentaient-maya-launcher-wrap';
  launcherWrap.style.display = 'inline-flex';
  launcherWrap.style.alignItems = 'center';
  launcherWrap.style.gap = '6px';

  var minRingSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  minRingSvg.id = 'sentaient-maya-min-ring';
  minRingSvg.setAttribute('viewBox', '0 0 48 48');
  minRingSvg.setAttribute('aria-hidden', 'true');
  minRingSvg.style.position = 'absolute';
  minRingSvg.style.inset = '0';
  minRingSvg.style.width = '100%';
  minRingSvg.style.height = '100%';
  minRingSvg.style.pointerEvents = 'none';
  minRingSvg.style.overflow = 'visible';
  minRingSvg.style.display = 'none';
  var minRingPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  minRingPath.setAttribute('d', 'M 4.1 15.9 A 21.5 21.5 0 1 1 4.1 32.1');
  minRingPath.setAttribute('fill', 'none');
  minRingPath.setAttribute('stroke', color);
  minRingPath.setAttribute('stroke-width', '1.75');
  minRingPath.setAttribute('stroke-opacity', '0.88');
  minRingPath.setAttribute('stroke-linecap', 'round');
  minRingPath.style.filter = 'drop-shadow(0 0 4px ' + hexToRgba(color, 0.55) + ')';
  minRingSvg.appendChild(minRingPath);

  var expandBtn = document.createElement('button');
  expandBtn.id = 'sentaient-maya-expand-btn';
  expandBtn.type = 'button';
  expandBtn.setAttribute('data-maya-expand', 'true');
  expandBtn.setAttribute('aria-label', 'Expand Ask Maya button');
  expandBtn.title = 'Expand Ask Maya button';
  expandBtn.style.display = 'none';
  expandBtn.style.position = 'absolute';
  expandBtn.style.top = '50%';
  expandBtn.style.transform = 'translateY(-50%)';
  expandBtn.style.left = '-1px';
  expandBtn.style.width = '18px';
  expandBtn.style.height = '32px';
  expandBtn.style.zIndex = '20';
  expandBtn.style.border = '0';
  expandBtn.style.background = 'transparent';
  expandBtn.style.color = '#f5d0fe';
  expandBtn.style.cursor = 'pointer';
  expandBtn.style.padding = '0';
  expandBtn.style.alignItems = 'center';
  expandBtn.style.justifyContent = 'center';

  function makeChevronSvg(direction) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', '12');
    svg.setAttribute('height', '18');
    svg.setAttribute('viewBox', '0 0 12 18');
    svg.setAttribute('fill', 'none');
    svg.style.overflow = 'visible';
    svg.style.filter = 'drop-shadow(0 0 5px #d8b4fe) drop-shadow(0 0 11px ' + color + ')';
    var path = document.createElementNS(ns, 'path');
    path.setAttribute('stroke', '#f5d0fe');
    path.setAttribute('stroke-width', '2.5');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    path.setAttribute('d', direction === 'left' ? 'M 8.4 3.4 L 2.8 9 L 8.4 14.6' : 'M 3.6 3.4 L 9.2 9 L 3.6 14.6');
    svg.appendChild(path);
    return svg;
  }

  function setBtnChevron(btn, direction) {
    while (btn.firstChild) btn.removeChild(btn.firstChild);
    btn.appendChild(makeChevronSvg(direction));
  }
  setBtnChevron(expandBtn, 'left');

  var launcher = document.createElement('div');
  launcher.id = 'sentaient-maya-launcher';
  launcher.setAttribute('role', 'button');
  launcher.setAttribute('tabindex', '0');
  launcher.setAttribute('aria-label', launcherCfg.label + ' sentAIent AI Concierge');
  launcher.style.display = 'inline-flex';
  launcher.style.alignItems = 'stretch';
  launcher.style.gap = '0px';
  launcher.style.padding = '0px';
  launcher.style.overflow = 'hidden';
  launcher.style.borderRadius = '9999px';
  launcher.style.border = '1px solid ' + hexToRgba(color, 0.72);
  launcher.style.background = 'linear-gradient(135deg, #0b132b, #131d42)';
  launcher.style.backdropFilter = 'blur(16px)';
  launcher.style.webkitBackdropFilter = 'blur(16px)';
  launcher.style.color = '#ffffff';
  launcher.style.cursor = 'pointer';
  launcher.style.boxSizing = 'border-box';
  launcher.style.boxShadow = '0 8px 32px ' + hexToRgba(color, 0.3) + ', 0 4px 16px rgba(15, 23, 42, 0.35)';

  var mainArea = document.createElement('div');
  mainArea.id = 'sentaient-maya-launcher-main';
  mainArea.style.display = 'inline-flex';
  mainArea.style.alignItems = 'center';
  mainArea.style.gap = '8px';
  mainArea.style.padding = '6px 10px 6px 8px';

  var avatarWrap = document.createElement('div');
  avatarWrap.style.position = 'relative';
  avatarWrap.style.width = '38px';
  avatarWrap.style.height = '38px';
  avatarWrap.style.flexShrink = '0';

  var avatarRing = document.createElement('div');
  avatarRing.style.width = '100%';
  avatarRing.style.height = '100%';
  avatarRing.style.borderRadius = '9999px';
  avatarRing.style.overflow = 'hidden';
  avatarRing.style.border = '1px solid ' + hexToRgba(color, 0.75);
  avatarRing.style.background = 'rgba(30, 27, 75, 0.9)';
  avatarRing.style.boxShadow = 'inset 0 2px 4px rgba(0, 0, 0, 0.45)';
  avatarRing.style.display = 'flex';
  avatarRing.style.alignItems = 'center';
  avatarRing.style.justifyContent = 'center';
  avatarRing.style.padding = '3px';
  avatarRing.style.boxSizing = 'border-box';

  var avatarImg = document.createElement('img');
  avatarImg.className = 'sentaient-maya-avatar-img';
  avatarImg.src = hostOrigin + '/maya_logo_final.png';
  avatarImg.alt = 'Maya Lotus';
  avatarImg.style.width = '100%';
  avatarImg.style.height = '100%';
  avatarImg.style.objectFit = 'contain';
  avatarImg.style.transition = 'transform 0.2s ease';
  avatarRing.appendChild(avatarImg);

  var pulseOuter = document.createElement('span');
  pulseOuter.style.position = 'absolute';
  pulseOuter.style.bottom = '-2px';
  pulseOuter.style.right = '-2px';
  pulseOuter.style.width = '10px';
  pulseOuter.style.height = '10px';
  pulseOuter.style.display = 'flex';

  var pulsePing = document.createElement('span');
  pulsePing.style.position = 'absolute';
  pulsePing.style.inset = '0';
  pulsePing.style.borderRadius = '9999px';
  pulsePing.style.background = '#D8B4FE';
  pulsePing.style.opacity = '0.75';
  pulsePing.style.animation = 'sentaientMayaPing 1.2s cubic-bezier(0, 0, 0.2, 1) infinite';

  var pulseDot = document.createElement('span');
  pulseDot.style.position = 'relative';
  pulseDot.style.display = 'inline-flex';
  pulseDot.style.width = '10px';
  pulseDot.style.height = '10px';
  pulseDot.style.borderRadius = '9999px';
  pulseDot.style.background = '#D8B4FE';
  pulseDot.style.border = '1px solid #0b132b';
  pulseDot.style.boxShadow = '0 0 8px #D8B4FE';

  pulseOuter.appendChild(pulsePing);
  pulseOuter.appendChild(pulseDot);
  avatarWrap.appendChild(avatarRing);
  avatarWrap.appendChild(pulseOuter);

  var labelWrap = document.createElement('div');
  labelWrap.style.textAlign = 'left';
  labelWrap.style.lineHeight = '1.2';
  labelWrap.style.paddingRight = '4px';

  var titleRow = document.createElement('div');
  titleRow.style.display = 'flex';
  titleRow.style.alignItems = 'center';
  titleRow.style.gap = '6px';
  titleRow.style.fontSize = '13px';
  titleRow.style.fontWeight = '700';
  titleRow.style.letterSpacing = '-0.01em';
  titleRow.style.whiteSpace = 'nowrap';

  var launcherTitle = document.createElement('span');
  launcherTitle.setAttribute('data-maya-launcher-title', 'true');
  launcherTitle.textContent = launcherCfg.label;

  var svgNs = 'http://www.w3.org/2000/svg';
  var sparklesSvg = document.createElementNS(svgNs, 'svg');
  sparklesSvg.setAttribute('width', '14');
  sparklesSvg.setAttribute('height', '14');
  sparklesSvg.setAttribute('viewBox', '0 0 24 24');
  sparklesSvg.setAttribute('fill', 'none');
  sparklesSvg.setAttribute('stroke', color);
  sparklesSvg.setAttribute('stroke-width', '2');
  sparklesSvg.setAttribute('stroke-linecap', 'round');
  sparklesSvg.setAttribute('stroke-linejoin', 'round');
  sparklesSvg.style.flexShrink = '0';
  [
    { tag: 'path', attrs: { d: 'M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z' } },
    { tag: 'path', attrs: { d: 'M20 3v4' } },
    { tag: 'path', attrs: { d: 'M22 5h-4' } },
    { tag: 'path', attrs: { d: 'M4 17v2' } },
    { tag: 'path', attrs: { d: 'M5 18H3' } },
  ].forEach(function (spec) {
    var node = document.createElementNS(svgNs, spec.tag);
    Object.keys(spec.attrs).forEach(function (k) { node.setAttribute(k, spec.attrs[k]); });
    sparklesSvg.appendChild(node);
  });

  titleRow.appendChild(launcherTitle);
  titleRow.appendChild(sparklesSvg);

  var subtitleRow = document.createElement('div');
  subtitleRow.style.fontSize = '10px';
  subtitleRow.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
  subtitleRow.style.color = hexToRgba(color, 0.9);
  subtitleRow.style.whiteSpace = 'nowrap';
  subtitleRow.textContent = launcherCfg.subtitle;

  labelWrap.appendChild(titleRow);
  labelWrap.appendChild(subtitleRow);

  var minimizeBtn = document.createElement('button');
  minimizeBtn.id = 'sentaient-maya-minimize-btn';
  minimizeBtn.type = 'button';
  minimizeBtn.setAttribute('data-maya-minimize', 'true');
  minimizeBtn.setAttribute('aria-label', 'Minimize Ask Maya to side lotus');
  minimizeBtn.title = 'Minimize to Maya Lotus';
  minimizeBtn.style.width = '28px';
  minimizeBtn.style.alignSelf = 'stretch';
  minimizeBtn.style.border = '0';
  minimizeBtn.style.borderLeft = '1px solid rgba(255,255,255,0.15)';
  minimizeBtn.style.background = 'linear-gradient(180deg, rgba(192,132,252,0.16), ' + hexToRgba(color, 0.12) + ')';
  minimizeBtn.style.color = '#f3e8ff';
  minimizeBtn.style.cursor = 'pointer';
  minimizeBtn.style.padding = '0';
  minimizeBtn.style.display = 'inline-flex';
  minimizeBtn.style.alignItems = 'center';
  minimizeBtn.style.justifyContent = 'center';
  minimizeBtn.style.flexShrink = '0';
  setBtnChevron(minimizeBtn, 'right');

  mainArea.appendChild(avatarWrap);
  mainArea.appendChild(labelWrap);
  launcher.appendChild(minRingSvg);
  launcher.appendChild(expandBtn);
  launcher.appendChild(mainArea);
  launcher.appendChild(minimizeBtn);

  launcherWrap.appendChild(launcher);

  function updateLauncherStateText() {
    var disp = getLauncherDisplayName(siteName);
    var baseLabel = launcherCfg.label || ('Ask ' + disp);
    launcherTitle.textContent = isOpen ? 'Close ' + disp : baseLabel;
    subtitleRow.textContent = launcherCfg.subtitle;
    subtitleRow.style.display = launcherCfg.showSubtitle && launcherCfg.subtitle ? 'block' : 'none';
  }

  function applyPlacementLayout() {
    var hiddenByEnv = isDisabledByRemote || shouldHideOnCurrentRoute() || (isMobileViewport() && launcherCfg.hideOnMobile);
    container.style.display = hiddenByEnv ? 'none' : 'flex';
    if (hiddenByEnv) return;

    var activePos = getActivePositionId();
    var meta = VALID_POSITIONS[activePos] || VALID_POSITIONS['bottom-right'];
    var offX = isMobileViewport() ? launcherCfg.mobileOffsetX : launcherCfg.offsetX;
    var offY = isMobileViewport() ? launcherCfg.mobileOffsetY : launcherCfg.offsetY;
    var dockEdge = getDockEdge();
    var showMin = launcherCfg.allowMinimize && isMinimized && !isOpen;

    // Optional inline container mount when expanded
    if (launcherCfg.anchorSelector && !showMin && !isOpen) {
      try {
        var target = document.querySelector(launcherCfg.anchorSelector);
        if (target && container.parentNode !== target) {
          target.appendChild(container);
        }
        if (target) {
          container.style.position = 'relative';
          container.style.top = '';
          container.style.bottom = '';
          container.style.left = '';
          container.style.right = '';
          container.style.transform = '';
          container.style.zIndex = String(launcherCfg.zIndex || 2147483000);
        }
      } catch (e) {}
    } else if (document.body && container.parentNode !== document.body) {
      document.body.appendChild(container);
    }

    if (!launcherCfg.anchorSelector || showMin || isOpen || container.parentNode === document.body) {
      container.style.position = 'fixed';
      container.style.zIndex = String(launcherCfg.zIndex || 2147483000);
      container.style.top = '';
      container.style.bottom = '';
      container.style.left = '';
      container.style.right = '';
      container.style.transform = '';

      if (showMin) {
        container.style[dockEdge] = '0px';
        if (dragState && isFinite(dragState.topPx)) {
          container.style.top = Math.max(8, Math.round(dragState.topPx)) + 'px';
        } else if (meta.v === 'top') {
          container.style.top = 'calc(' + offY + 'px + env(safe-area-inset-top, 0px))';
        } else if (meta.v === 'middle') {
          container.style.top = '50%';
          container.style.transform = 'translateY(-50%)';
        } else {
          container.style.bottom = 'calc(' + offY + 'px + env(safe-area-inset-bottom, 0px))';
        }
      } else if (dragState && isFinite(dragState.topPx)) {
        container.style[dockEdge] = offX + 'px';
        container.style.top = Math.max(8, Math.round(dragState.topPx)) + 'px';
      } else {
        if (meta.v === 'top') {
          container.style.top = 'calc(' + offY + 'px + env(safe-area-inset-top, 0px))';
        } else if (meta.v === 'middle') {
          container.style.top = '50%';
        } else {
          container.style.bottom = 'calc(' + offY + 'px + env(safe-area-inset-bottom, 0px))';
        }

        if (meta.h === 'left') {
          container.style.left = offX + 'px';
          if (meta.v === 'middle') container.style.transform = 'translateY(-50%)';
        } else if (meta.h === 'center') {
          container.style.left = '50%';
          container.style.transform = meta.v === 'middle' ? 'translate(-50%, -50%)' : 'translateX(-50%)';
        } else {
          container.style.right = offX + 'px';
          if (meta.v === 'middle') container.style.transform = 'translateY(-50%)';
        }
      }
    }

    // Smart panel direction (top anchors open downward cleanly)
    var openDown = meta.v === 'top' && !dragState;
    container.style.flexDirection = openDown ? 'column-reverse' : 'column';
    container.style.alignItems = meta.h === 'left' ? 'flex-start' : (meta.h === 'center' ? 'center' : 'flex-end');
    panel.style.marginTop = openDown ? '12px' : '0px';
    panel.style.marginBottom = openDown ? '0px' : '12px';
    proactiveBubble.style.marginTop = openDown ? '10px' : '0px';
    proactiveBubble.style.marginBottom = openDown ? '0px' : '10px';
    maxHCalc = 'calc(100dvh - ' + (Math.min(180, offY) + 84) + 'px)';
    if (!isOpen) {
      panel.style.height = 'min(620px, ' + maxHCalc + ')';
    }

    container.setAttribute('data-launcher-position', activePos);
    container.setAttribute('data-dock-edge', dockEdge);
    container.setAttribute('data-minimized', showMin ? 'true' : 'false');

    // Apply expanded pill vs minimized pure circular Lotus medallion (arrow built into circular border ring)
    if (showMin) {
      proactiveBubble.style.display = 'none';
      labelWrap.style.display = 'none';
      minimizeBtn.style.display = 'none';
      minRingSvg.style.display = 'block';
      minRingPath.setAttribute(
        'd',
        dockEdge === 'right'
          ? 'M 4.1 15.9 A 21.5 21.5 0 1 1 4.1 32.1'
          : 'M 43.9 32.1 A 21.5 21.5 0 1 1 43.9 15.9'
      );
      expandBtn.style.display = 'inline-flex';
      expandBtn.style.left = dockEdge === 'right' ? '-1px' : 'auto';
      expandBtn.style.right = dockEdge === 'left' ? '-1px' : 'auto';
      setBtnChevron(expandBtn, dockEdge === 'right' ? 'left' : 'right');
      launcherWrap.style.paddingRight = dockEdge === 'right' ? '8px' : '0px';
      launcherWrap.style.paddingLeft = dockEdge === 'left' ? '8px' : '0px';
      launcher.style.position = 'relative';
      launcher.style.width = '48px';
      launcher.style.height = '48px';
      launcher.style.padding = '0px';
      launcher.style.overflow = 'visible';
      launcher.style.borderRadius = '9999px';
      launcher.style.border = '0';
      launcher.style.background = 'radial-gradient(circle at 50% 42%, #1e1b4b, #0b132b)';
      launcher.style.boxShadow = '0 0 18px ' + hexToRgba(color, 0.36) + ', 0 6px 20px rgba(2, 6, 23, 0.55)';
      launcher.style.alignItems = 'center';
      launcher.style.justifyContent = 'center';
      mainArea.style.gap = '0px';
      mainArea.style.padding = '0px';
      avatarWrap.style.width = '28px';
      avatarWrap.style.height = '28px';
      avatarRing.style.border = '0';
      avatarRing.style.background = 'transparent';
      avatarRing.style.boxShadow = 'none';
      avatarRing.style.padding = '0';
      pulseOuter.style.bottom = '-6px';
      pulseOuter.style.right = dockEdge === 'right' ? '-6px' : 'auto';
      pulseOuter.style.left = dockEdge === 'left' ? '-6px' : 'auto';
      launcher.setAttribute('aria-label', launcherCfg.label + ' (minimized lotus) \u2014 click to open');
    } else {
      labelWrap.style.display = 'block';
      minRingSvg.style.display = 'none';
      expandBtn.style.display = 'none';
      minimizeBtn.style.display = launcherCfg.allowMinimize && !isOpen ? 'inline-flex' : 'none';
      setBtnChevron(minimizeBtn, dockEdge === 'left' ? 'left' : 'right');
      minimizeBtn.style.borderLeft = dockEdge === 'left' ? '0' : '1px solid rgba(255,255,255,0.15)';
      minimizeBtn.style.borderRight = dockEdge === 'left' ? '1px solid rgba(255,255,255,0.15)' : '0';
      launcherWrap.style.paddingRight = '0px';
      launcherWrap.style.paddingLeft = '0px';
      launcher.style.position = 'relative';
      launcher.style.width = 'auto';
      launcher.style.height = 'auto';
      launcher.style.overflow = 'hidden';
      launcher.style.flexDirection = dockEdge === 'left' ? 'row-reverse' : 'row';
      launcher.style.alignItems = 'stretch';
      launcher.style.justifyContent = 'flex-start';
      launcher.style.padding = '0px';
      launcher.style.background = 'linear-gradient(135deg, #0b132b, #131d42)';
      launcher.style.boxShadow = '0 8px 32px ' + hexToRgba(color, 0.3) + ', 0 4px 16px rgba(15, 23, 42, 0.35)';
      var avSize = launcherCfg.size === 'sm' ? '30px' : (launcherCfg.size === 'lg' ? '44px' : '38px');
      avatarWrap.style.width = avSize;
      avatarWrap.style.height = avSize;
      avatarRing.style.border = '1px solid ' + hexToRgba(color, 0.75);
      avatarRing.style.background = 'rgba(30, 27, 75, 0.9)';
      avatarRing.style.boxShadow = 'inset 0 2px 4px rgba(0, 0, 0, 0.45)';
      avatarRing.style.padding = '3px';
      pulseOuter.style.bottom = '-2px';
      pulseOuter.style.right = '-2px';
      pulseOuter.style.left = 'auto';
      mainArea.style.gap = launcherCfg.size === 'sm' ? '6px' : (launcherCfg.size === 'lg' ? '10px' : '8px');
      mainArea.style.padding = launcherCfg.size === 'sm' ? '5px 8px 5px 6px' : (launcherCfg.size === 'lg' ? '8px 12px 8px 10px' : '6px 10px 6px 8px');
      titleRow.style.fontSize = launcherCfg.size === 'sm' ? '12px' : (launcherCfg.size === 'lg' ? '15px' : '13px');
      subtitleRow.style.fontSize = launcherCfg.size === 'sm' ? '9px' : (launcherCfg.size === 'lg' ? '11px' : '10px');
      launcher.style.borderRadius = '9999px';
      launcher.style.border = '1px solid ' + hexToRgba(color, 0.72);
      launcher.style.cursor = launcherCfg.draggable ? 'grab' : 'pointer';
      launcher.setAttribute('aria-label', launcherCfg.label + ' sentAIent AI Concierge');
    }

    updateLauncherStateText();
  }

  function resetAutoMinimizeTimer() {
    if (autoMinTimer) {
      window.clearTimeout(autoMinTimer);
      autoMinTimer = null;
    }
    if (!isOpen && !isMinimized && !isHovered && launcherCfg.allowMinimize && launcherCfg.autoMinimizeSeconds > 0) {
      autoMinTimer = window.setTimeout(function () {
        setMinimized(true, 'auto_timer');
      }, launcherCfg.autoMinimizeSeconds * 1000);
    }
  }

  function setMinimized(val, reason) {
    var next = Boolean(val) && launcherCfg.allowMinimize;
    var changed = next !== isMinimized;
    isMinimized = next;
    writePersistedMinimized(next);
    applyPlacementLayout();
    resetAutoMinimizeTimer();
    if (changed || reason === 'user') {
      trackEmbedEvent(next ? 'maya_launcher_minimized' : 'maya_launcher_expanded', {
        trigger: reason || 'user',
        dockEdge: getDockEdge(),
      });
    }
    emitBridge(next ? 'minimize' : 'expand', { appId: appId || null, minimized: next });
  }

  function minimizeWidget() { setMinimized(true, 'user'); }
  function expandWidget() { setMinimized(false, 'user'); }

  function setPlacement(patch) {
    if (!patch || typeof patch !== 'object') return launcherCfg;
    launcherCfg = normalizeLauncher(Object.assign({}, launcherCfg, patch), launcherCfg);
    if (patch.defaultState === 'minimized') isMinimized = launcherCfg.allowMinimize;
    if (patch.defaultState === 'expanded') isMinimized = false;
    dragState = null;
    applyPlacementLayout();
    resetAutoMinimizeTimer();
    trackEmbedEvent('maya_launcher_placement_changed', {
      launcherPosition: launcherCfg.position,
      launcherState: isMinimized ? 'minimized' : 'expanded',
    });
    return Object.assign({}, launcherCfg);
  }

  function getPlacement() {
    return Object.assign({}, launcherCfg);
  }

  function postToIframe(message) {
    if (!iframe.contentWindow) return false;
    try {
      iframe.contentWindow.postMessage(
        Object.assign({}, message, { channelToken: channelToken }),
        hostOrigin
      );
      return true;
    } catch (e) {
      return false;
    }
  }

  function flushPendingToIframe() {
    if (!isReady || !iframe.contentWindow) return;
    if (queuedContext) postToIframe({ type: 'maya:context', context: queuedContext });
    if (registeredActionDefs.length > 0) postToIframe({ type: 'maya:register-actions', actions: registeredActionDefs });
    if (pendingPassportSession) postToIframe({ type: 'maya:passport-sync', session: pendingPassportSession });
  }

  function applyThemeVisuals(nextColor, nextSiteName, nextGreeting) {
    if (/^#[0-9a-fA-F]{6}$/.test(String(nextColor || ''))) {
      color = String(nextColor);
      launcher.style.border = '1px solid ' + hexToRgba(color, 0.72);
      launcher.style.boxShadow = '0 8px 32px ' + hexToRgba(color, 0.3) + ', 0 4px 16px rgba(15, 23, 42, 0.35)';
      avatarRing.style.border = '1px solid ' + hexToRgba(color, 0.75);
      sparklesSvg.setAttribute('stroke', color);
      subtitleRow.style.color = hexToRgba(color, 0.9);
      proactiveBubble.style.border = '1px solid ' + color;
      minimizeBtn.style.border = '0';
      minimizeBtn.style.borderLeft = '1px solid rgba(255,255,255,0.15)';
      minRingPath.setAttribute('stroke', color);
      minRingPath.style.filter = 'drop-shadow(0 0 4px ' + hexToRgba(color, 0.55) + ')';
      expandBtn.style.border = '0';
    }
    if (nextSiteName) {
      siteName = cleanText(nextSiteName, 80, siteName);
      if (!attrLauncher.label && !rawLauncherMerged.label) {
        launcherCfg.label = 'Ask ' + getLauncherDisplayName(siteName);
      }
      iframe.title = siteName + ' 3D AI Concierge';
      updateLauncherStateText();
    }
    if (nextGreeting) {
      greetingText = cleanText(nextGreeting, 400, greetingText);
      proactiveBubble.textContent = greetingText;
    }
  }

  function fetchRemoteAppConfig() {
    if (!appId || typeof window.fetch !== 'function') return;
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = controller ? window.setTimeout(function () { controller.abort(); }, 3000) : null;
    var opts = { method: 'GET' };
    if (controller) opts.signal = controller.signal;
    window
      .fetch(hostOrigin + '/api/maya-app-config?app=' + encodeURIComponent(appId), opts)
      .then(function (r) {
        if (!r.ok) return null;
        return r.json();
      })
      .then(function (data) {
        if (timer) window.clearTimeout(timer);
        if (!data || !data.config) return;
        if (data.disabled) {
          isDisabledByRemote = true;
          container.style.display = 'none';
          return;
        }
        var cfg = data.config;
        if (cfg.launcher && typeof cfg.launcher === 'object') {
          launcherCfg = normalizeLauncher(
            Object.assign({}, cfg.launcher, attrLauncher, parsedConfig.launcher || {}),
            launcherCfg
          );
          applyPlacementLayout();
        }
        if (!parsedConfig.siteName && cfg.siteName) applyThemeVisuals(cfg.brandPrimaryColor, cfg.siteName, cfg.welcomeGreeting);
        else applyThemeVisuals(parsedConfig.color || cfg.brandPrimaryColor, null, null);
        if (isReady) {
          postToIframe({ type: 'maya:update-config', config: cfg });
        }
      })
      .catch(function () {
        if (timer) window.clearTimeout(timer);
      });
  }

  var prefetched = false;
  function prefetchOrigin() {
    if (prefetched) return;
    prefetched = true;
    try {
      var link = document.createElement('link');
      link.rel = 'preconnect';
      link.href = hostOrigin;
      document.head.appendChild(link);
    } catch (e) {}
  }

  function openWidget(trigger) {
    if (isDisabledByRemote) return;
    if (!iframe.src) iframe.src = buildEmbedUrl();
    if (!isOpen) {
      widgetStats.opens += 1;
      widgetStats.openStartedAt = Date.now();
      markStatEvent();
    }
    isOpen = true;
    proactiveBubble.style.display = 'none';
    panel.style.display = 'block';
    applyPlacementLayout();
    resetAutoMinimizeTimer();
    if (pendingNudgeContext) {
      setContext(pendingNudgeContext);
      pendingNudgeContext = null;
    }
    trackEmbedEvent('maya_embed_opened', { trigger: typeof trigger === 'string' ? trigger : 'launcher' });
    emitBridge('open', { appId: appId || null });
  }

  function closeWidget() {
    var wasOpen = isOpen;
    if (wasOpen) {
      widgetStats.closes += 1;
      if (widgetStats.openStartedAt) {
        widgetStats.totalOpenSeconds += Math.max(1, Math.round((Date.now() - widgetStats.openStartedAt) / 1000));
        widgetStats.openStartedAt = null;
      }
      markStatEvent();
    }
    isOpen = false;
    panel.style.display = 'none';
    applyPlacementLayout();
    resetAutoMinimizeTimer();
    if (wasOpen) {
      trackEmbedEvent('maya_embed_closed', { trigger: 'close' });
    }
    emitBridge('close', { appId: appId || null });
    emitBridge('stage-visible', { visible: false, appId: appId || null });
  }

  function toggleWidget(trigger) {
    if (isOpen) closeWidget();
    else openWidget(typeof trigger === 'string' ? trigger : 'launcher');
  }

  function setContext(ctx) {
    if (!ctx || typeof ctx !== 'object') return;
    queuedContext = {
      route: cleanText(ctx.route, 200, ''),
      entityType: cleanText(ctx.entityType, 60, ''),
      entityId: cleanText(ctx.entityId, 80, ''),
      entitySummary: cleanText(ctx.entitySummary, 800, ''),
      metrics: ctx.metrics && typeof ctx.metrics === 'object' ? ctx.metrics : undefined,
      errors: Array.isArray(ctx.errors) ? ctx.errors.slice(0, 5).map(function (e) { return cleanText(e, 180, ''); }) : undefined,
      updatedAt: new Date().toISOString(),
    };
    postToIframe({ type: 'maya:context', context: queuedContext });
  }

  function registerActions(actionDefs, handler) {
    if (!Array.isArray(actionDefs)) return;
    registeredActionDefs = actionDefs
      .slice(0, 16)
      .filter(function (a) { return a && typeof a.name === 'string' && a.name.trim(); })
      .map(function (a) {
        return {
          name: cleanText(a.name, 60, ''),
          description: cleanText(a.description, 240, ''),
          riskLevel: a.riskLevel === 'write' || a.riskLevel === 'financial_sensitive' ? a.riskLevel : 'read',
          parameters: a.parameters && typeof a.parameters === 'object' ? a.parameters : undefined,
        };
      });
    registeredActionHandler = typeof handler === 'function' ? handler : null;
    postToIframe({ type: 'maya:register-actions', actions: registeredActionDefs });
  }

  function nudge(message, context) {
    if (isDisabledByRemote) return;
    var cleanMsg = cleanText(message, 280, '');
    if (!cleanMsg) return;
    proactiveBubble.textContent = cleanMsg;
    if (context && typeof context === 'object') pendingNudgeContext = context;
    if (!isOpen && !isMinimized) {
      proactiveBubble.style.display = 'block';
      trackEmbedEvent('maya_proactive_nudge_shown', { trigger: 'api' });
    } else if (pendingNudgeContext && isOpen) {
      setContext(pendingNudgeContext);
      pendingNudgeContext = null;
    }
  }

  function setPassportSession(session) {
    if (!session || typeof session !== 'object') return;
    pendingPassportSession = {
      token: session.token ? String(session.token).slice(0, 2048) : undefined,
      email: session.email ? cleanText(session.email, 160, '') : undefined,
      name: session.name ? cleanText(session.name, 100, '') : undefined,
    };
    postToIframe({ type: 'maya:passport-sync', session: pendingPassportSession });
  }

  launcher.addEventListener('pointerenter', function () {
    isHovered = true;
    prefetchOrigin();
    resetAutoMinimizeTimer();
  });
  launcher.addEventListener('pointerleave', function () {
    isHovered = false;
    resetAutoMinimizeTimer();
  });
  launcher.addEventListener('pointerdown', function (ev) {
    if (!launcherCfg.draggable || ev.button !== 0) return;
    if (ev.target && (ev.target === minimizeBtn || minimizeBtn.contains(ev.target) || ev.target === expandBtn || expandBtn.contains(ev.target))) return;
    var rect = container.getBoundingClientRect();
    pointerDrag = { startX: ev.clientX, startY: ev.clientY, startTop: rect.top, moved: false };
    var onMove = function (mv) {
      if (!pointerDrag) return;
      var dx = mv.clientX - pointerDrag.startX;
      var dy = mv.clientY - pointerDrag.startY;
      if (Math.sqrt(dx * dx + dy * dy) > 6) pointerDrag.moved = true;
      if (!pointerDrag.moved) return;
      var edge = mv.clientX < window.innerWidth / 2 ? 'left' : 'right';
      var topPx = Math.max(8, Math.min(window.innerHeight - 64, pointerDrag.startTop + dy));
      dragState = { edge: edge, topPx: topPx };
      applyPlacementLayout();
    };
    var onUp = function () {
      if (pointerDrag && pointerDrag.moved) {
        suppressClick = true;
        window.setTimeout(function () { suppressClick = false; }, 80);
      }
      pointerDrag = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  });
  launcher.addEventListener('click', function (ev) {
    if (suppressClick) {
      ev.preventDefault();
      ev.stopPropagation();
      return;
    }
    if (ev.target && (ev.target === minimizeBtn || minimizeBtn.contains(ev.target) || ev.target === expandBtn || expandBtn.contains(ev.target))) return;
    toggleWidget();
  });
  launcher.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      toggleWidget();
    }
  });
  minimizeBtn.addEventListener('click', function (ev) {
    ev.preventDefault();
    ev.stopPropagation();
    minimizeWidget();
  });
  expandBtn.addEventListener('click', function (ev) {
    ev.preventDefault();
    ev.stopPropagation();
    expandWidget();
  });
  proactiveBubble.addEventListener('click', function () {
    openWidget('proactive_bubble');
  });
  window.addEventListener('resize', applyPlacementLayout);
  window.addEventListener('popstate', applyPlacementLayout);

  window.addEventListener('message', function (ev) {
    if (ev.origin !== hostOrigin || !ev.data || typeof ev.data !== 'object') return;
    if (ev.source && iframe.contentWindow && ev.source !== iframe.contentWindow) return;
    if (ev.data.channelToken && ev.data.channelToken !== channelToken) return;

    var t = ev.data.type;
    if (t === 'maya:ready') {
      isReady = true;
      flushPendingToIframe();
      emitBridge('ready', { appId: ev.data.appId || appId || null });
    } else if (ev.data.type === 'maya:close') {
      closeWidget();
    } else if (ev.data.type === 'maya:minimize') {
      closeWidget();
      minimizeWidget();
    } else if (ev.data.type === 'maya:resize') {
      if (ev.data.expanded) {
        panel.style.width = 'min(1040px, calc(100vw - 24px))';
        panel.style.height = 'min(740px, ' + maxHCalc + ')';
      } else {
        panel.style.width = 'min(420px, calc(100vw - 24px))';
        panel.style.height = 'min(620px, ' + maxHCalc + ')';
      }
    } else if (t === 'maya:speaking-start') {
      widgetStats.speakingCount += 1;
      markStatEvent();
      emitBridge('speaking-start', { appId: appId || null });
    } else if (t === 'maya:speaking-end') {
      markStatEvent();
      emitBridge('speaking-end', { appId: appId || null });
    } else if (t === 'maya:query') {
      widgetStats.queries += 1;
      markStatEvent();
      emitBridge('query', {
        appId: appId || null,
        query: ev.data.query || '',
        personaId: ev.data.personaId || null,
        workflowMode: ev.data.workflowMode || null,
        vision: Boolean(ev.data.vision),
      });
    } else if (t === 'maya:turn-completed') {
      widgetStats.turns += 1;
      markStatEvent();
      emitBridge('turn-completed', {
        appId: appId || null,
        latencyMs: Number(ev.data.latencyMs) || 0,
        mode: ev.data.mode || 'offline',
        modelUsed: ev.data.modelUsed || null,
        emotion: ev.data.emotion || null,
        actionsCount: Number(ev.data.actionsCount) || 0,
        success: ev.data.success !== false,
      });
    } else if (t === 'maya:action-executed') {
      widgetStats.actions += 1;
      markStatEvent();
      emitBridge('action-executed', {
        appId: appId || null,
        actionName: ev.data.name || ev.data.actionName || 'host_action',
        ok: ev.data.ok !== false,
        error: ev.data.error || null,
      });
    } else if (t === 'maya:error') {
      widgetStats.errors += 1;
      markStatEvent();
      emitBridge('error', {
        appId: appId || null,
        type: ev.data.errorType || ev.data.type || 'maya_error',
        message: ev.data.message || 'Embedded Maya error',
        stage: ev.data.stage || 'iframe',
      });
    } else if (t === 'maya:stage-visible') {
      emitBridge('stage-visible', { visible: Boolean(ev.data.visible), appId: appId || null });
    } else if (t === 'maya:navigate' && ev.data.path) {
      emitBridge('navigate', { path: String(ev.data.path) });
    } else if (t === 'maya:analytics') {
      emitBridge('analytics', ev.data.event || ev.data);
    } else if (t === 'maya:invoke-action') {
      var reqId = ev.data.requestId;
      var actionName = String(ev.data.name || '').trim();
      var isAllowedAction = registeredActionDefs.some(function (a) { return a.name === actionName; });
      if (!isAllowedAction || !registeredActionHandler) {
        widgetStats.actions += 1;
        markStatEvent();
        emitBridge('action-executed', {
          appId: appId || null,
          actionName: actionName,
          ok: false,
          error: 'Action "' + actionName + '" is not registered by host app.',
        });
        postToIframe({
          type: 'maya:action-result',
          requestId: reqId,
          ok: false,
          error: 'Action "' + actionName + '" is not registered by host app.',
        });
        return;
      }
      Promise.resolve()
        .then(function () { return registeredActionHandler(actionName, ev.data.params || {}); })
        .then(function (res) {
          widgetStats.actions += 1;
          markStatEvent();
          emitBridge('action-executed', {
            appId: appId || null,
            actionName: actionName,
            ok: true,
            error: null,
          });
          postToIframe({
            type: 'maya:action-result',
            requestId: reqId,
            ok: true,
            result: res === undefined ? { executed: true } : res,
          });
        })
        .catch(function (err) {
          var errMsg = (err && err.message) || 'Host action execution failed.';
          widgetStats.actions += 1;
          widgetStats.errors += 1;
          markStatEvent();
          emitBridge('action-executed', {
            appId: appId || null,
            actionName: actionName,
            ok: false,
            error: errMsg,
          });
          postToIframe({
            type: 'maya:action-result',
            requestId: reqId,
            ok: false,
            error: errMsg,
          });
        });
    }
  });

  function mount() {
    if (document.getElementById('sentaient-maya-embed-root')) return;
    container.appendChild(panel);
    container.appendChild(proactiveBubble);
    container.appendChild(launcherWrap);
    document.body.appendChild(container);
    applyPlacementLayout();
    resetAutoMinimizeTimer();
    fetchRemoteAppConfig();
    trackEmbedEvent('maya_embed_impression', {
      trigger: 'script_mount',
      allowMinimize: launcherCfg.allowMinimize,
    });
    if (delaySec > 0 && delaySec < 60) {
      window.setTimeout(function () {
        if (!isOpen && !isMinimized && !isDisabledByRemote && !shouldHideOnCurrentRoute()) {
          proactiveBubble.style.display = 'block';
          trackEmbedEvent('maya_proactive_nudge_shown', { trigger: 'delay_timer' });
        }
      }, delaySec * 1000);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }

  window.MayaConcierge = {
    open: function () { openWidget('api'); },
    close: closeWidget,
    toggle: toggleWidget,
    minimize: minimizeWidget,
    expand: expandWidget,
    setMinimized: setMinimized,
    isMinimized: function () { return Boolean(isMinimized); },
    setPlacement: setPlacement,
    getPlacement: getPlacement,
    setContext: setContext,
    registerActions: registerActions,
    nudge: nudge,
    setPassportSession: setPassportSession,
    on: function (eventName, cb) {
      if (!eventName || typeof cb !== 'function') return;
      if (!eventListeners[eventName]) eventListeners[eventName] = [];
      eventListeners[eventName].push(cb);
    },
    off: function (eventName, cb) {
      if (!eventName || !eventListeners[eventName]) return;
      eventListeners[eventName] = eventListeners[eventName].filter(function (fn) { return fn !== cb; });
    },
    updateConfig: function (nextCfg) {
      parsedConfig = Object.assign({}, parsedConfig, nextCfg || {});
      if (nextCfg && nextCfg.launcher) {
        setPlacement(nextCfg.launcher);
      }
      postToIframe({ type: 'maya:update-config', config: parsedConfig });
    },
    getStats: function () {
      var liveOpenSeconds = widgetStats.openStartedAt
        ? Math.max(1, Math.round((Date.now() - widgetStats.openStartedAt) / 1000))
        : 0;
      return {
        appId: widgetStats.appId,
        opens: widgetStats.opens,
        closes: widgetStats.closes,
        queries: widgetStats.queries,
        turns: widgetStats.turns,
        actions: widgetStats.actions,
        errors: widgetStats.errors,
        speakingCount: widgetStats.speakingCount,
        totalOpenSeconds: widgetStats.totalOpenSeconds + liveOpenSeconds,
        isOpen: isOpen,
        isReady: isReady,
        lastEventAt: widgetStats.lastEventAt,
      };
    },
  };
})();
