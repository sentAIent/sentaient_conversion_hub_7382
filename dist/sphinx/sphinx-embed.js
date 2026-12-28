(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__sphinxEmbedMounted) return;
  window.__sphinxEmbedMounted = true;

  var scriptEl = document.currentScript;
  var scriptSrc = (scriptEl && scriptEl.src) || '';
  var hostOrigin = 'https://sentaient.com';
  try {
    if (scriptSrc) {
      var parsedUrl = new URL(scriptSrc, window.location.href);
      if (parsedUrl.protocol === 'https:' || parsedUrl.protocol === 'http:') {
        hostOrigin = parsedUrl.origin;
      }
    }
  } catch (e) {}

  var rawCfg = (scriptEl && scriptEl.getAttribute('data-sphinx-config')) || '';
  var cfg = {};
  if (rawCfg) {
    try {
      cfg = JSON.parse(decodeURIComponent(rawCfg));
    } catch (e) {
      try { cfg = JSON.parse(rawCfg); } catch (err) {}
    }
  } else if (window.SphinxEmbedConfig && typeof window.SphinxEmbedConfig === 'object') {
    cfg = window.SphinxEmbedConfig;
  }

  function cleanText(val, maxLen, fallback) {
    var s = String(val === undefined || val === null ? '' : val)
      .replace(/[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g, '')
      .trim();
    return s ? s.slice(0, maxLen) : fallback;
  }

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
    return 'sx_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
  }

  var channelToken = createChannelToken();
  var preset = cleanText((scriptEl && scriptEl.getAttribute('data-sphinx-preset')) || cfg.preset, 20, 'all');
  var mode = cleanText((scriptEl && scriptEl.getAttribute('data-sphinx-mode')) || cfg.mode, 20, 'map');
  var rawLat = (scriptEl && scriptEl.getAttribute('data-sphinx-lat')) || cfg.lat;
  var rawLon = (scriptEl && scriptEl.getAttribute('data-sphinx-lon')) || cfg.lon;
  var label = cleanText((scriptEl && scriptEl.getAttribute('data-sphinx-label')) || cfg.label, 80, '');
  var siteName = cleanText((scriptEl && scriptEl.getAttribute('data-sphinx-site-name')) || cfg.siteName, 60, 'SPHINX Live');
  var rawColor = String((scriptEl && scriptEl.getAttribute('data-sphinx-color')) || cfg.color || '#06b6d4').trim();
  var color = /^#[0-9a-fA-F]{6}$/.test(rawColor) ? rawColor : '#06b6d4';
  var posAttr = (scriptEl && scriptEl.getAttribute('data-sphinx-position')) || cfg.position;
  var position = posAttr === 'bottom-left' ? 'bottom-left' : 'bottom-right';
  var explicitBottom = Number((scriptEl && scriptEl.getAttribute('data-sphinx-bottom-offset')) || cfg.bottomOffset);
  var bottomOffset = Math.max(12, Math.min(200, Number.isFinite(explicitBottom) && explicitBottom > 0 ? explicitBottom : 20));

  var isOpen = false;
  var windowMode = 'compact';
  var reportedContentHeight = 0;
  var isReady = false;
  var listeners = {};
  var pendingMessages = [];
  var embedAnalytics = {
    opens: 0,
    closes: 0,
    eventsCount: 0,
    lastEvent: null,
    events: [],
  };

  function emit(name, payload) {
    var list = listeners[name] || [];
    for (var i = 0; i < list.length; i += 1) {
      try { list[i](payload); } catch (e) {}
    }
  }

  function sendEmbedAnalytics(eventName, extra) {
    var payload = Object.assign({
      eventName: eventName,
      embedSource: 'external_script',
      hostOrigin: window.location.origin || 'unknown',
      hostDomain: (window.location.hostname || 'unknown').toLowerCase(),
      hostPath: window.location.pathname || '/',
      windowMode: isOpen ? windowMode : 'minimized',
      preset: preset,
      timestamp: new Date().toISOString(),
    }, extra || {});
    embedAnalytics.eventsCount += 1;
    embedAnalytics.lastEvent = payload;
    embedAnalytics.events.unshift(payload);
    if (embedAnalytics.events.length > 50) embedAnalytics.events.pop();
    emit('analytics', payload);
    try {
      var ingestUrl = hostOrigin + '/.netlify/functions/analytics-ingest';
      var bodyStr = JSON.stringify({ type: 'sphinx_embed_event', payload: payload });
      if (navigator && typeof navigator.sendBeacon === 'function') {
        var blob = typeof Blob !== 'undefined' ? new Blob([bodyStr], { type: 'application/json' }) : bodyStr;
        if (navigator.sendBeacon(ingestUrl, blob)) return;
      }
      if (typeof fetch === 'function') {
        fetch(ingestUrl, {
          method: 'POST',
          mode: 'cors',
          headers: { 'Content-Type': 'application/json' },
          body: bodyStr,
          keepalive: true,
        }).catch(function () {});
      }
    } catch (e) {}
  }

  function buildUrl() {
    var params = new URLSearchParams();
    params.set('channelToken', channelToken);
    params.set('parentOrigin', window.location.origin || '');
    params.set('embedSource', 'external_script');
    params.set('hostOrigin', window.location.origin || '');
    params.set('hostPath', window.location.pathname || '/');
    if (preset && preset !== 'all') params.set('preset', preset);
    if (mode && mode !== 'map') params.set('mode', mode);
    if (rawLat !== null && rawLat !== undefined && rawLat !== '' && rawLon !== null && rawLon !== undefined && rawLon !== '') {
      params.set('lat', String(rawLat));
      params.set('lon', String(rawLon));
    }
    if (label) params.set('label', label);
    if (color.toLowerCase() !== '#06b6d4') params.set('color', color);
    if (siteName && siteName !== 'SPHINX Live') params.set('siteName', siteName);
    if (position === 'bottom-left') params.set('position', 'bottom-left');
    return hostOrigin + '/sphinx/embed/?' + params.toString();
  }

  var container = document.createElement('div');
  container.id = 'sentaient-sphinx-embed-root';
  container.style.position = 'fixed';
  container.style.bottom = 'calc(' + bottomOffset + 'px + env(safe-area-inset-bottom, 0px))';
  container.style[position === 'bottom-left' ? 'left' : 'right'] = '20px';
  container.style.display = 'flex';
  container.style.flexDirection = 'column';
  container.style.alignItems = position === 'bottom-left' ? 'flex-start' : 'flex-end';
  container.style.zIndex = '2147482900';
  container.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

  var panel = document.createElement('div');
  panel.style.display = 'none';
  panel.style.width = 'min(440px, calc(100vw - 24px))';
  panel.style.height = 'min(650px, calc(100dvh - ' + (bottomOffset + 76) + 'px))';
  panel.style.marginBottom = '10px';
  panel.style.borderRadius = '16px';
  panel.style.overflow = 'hidden';
  panel.style.border = '1px solid ' + color + '66';
  panel.style.boxShadow = '0 24px 64px rgba(0, 0, 0, 0.72)';
  panel.style.background = '#040914';
  panel.style.transition = 'width 0.2s ease, height 0.2s ease';

  var iframe = document.createElement('iframe');
  iframe.title = siteName + ' Environmental & Hazard Intelligence';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.setAttribute('allow', 'geolocation');
  iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox');
  iframe.style.width = '100%';
  iframe.style.height = '100%';
  iframe.style.border = 'none';
  iframe.style.display = 'block';
  panel.appendChild(iframe);

  var launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.setAttribute('aria-label', 'Toggle ' + siteName);
  launcher.style.display = 'inline-flex';
  launcher.style.alignItems = 'center';
  launcher.style.gap = '8px';
  launcher.style.padding = '10px 16px';
  launcher.style.borderRadius = '9999px';
  launcher.style.border = '1px solid ' + color;
  launcher.style.background = 'rgba(4, 9, 20, 0.94)';
  launcher.style.color = '#f8fafc';
  launcher.style.fontSize = '12px';
  launcher.style.fontWeight = '700';
  launcher.style.letterSpacing = '0.06em';
  launcher.style.cursor = 'pointer';
  launcher.style.boxShadow = '0 10px 28px rgba(0,0,0,0.55), 0 0 18px ' + color + '44';
  launcher.style.backdropFilter = 'blur(12px)';

  var dot = document.createElement('span');
  dot.style.width = '8px';
  dot.style.height = '8px';
  dot.style.borderRadius = '50%';
  dot.style.background = color;
  dot.style.boxShadow = '0 0 8px ' + color;

  var btnLabel = document.createElement('span');
  btnLabel.textContent = siteName.toUpperCase();

  launcher.appendChild(dot);
  launcher.appendChild(btnLabel);
  container.appendChild(panel);
  container.appendChild(launcher);

  function ensureIframeLoaded() {
    if (!iframe.src) {
      iframe.src = buildUrl();
    }
  }

  function postToIframe(type, payload) {
    var msg = Object.assign({ type: type, channelToken: channelToken }, payload || {});
    if (isReady && iframe.contentWindow) {
      try { iframe.contentWindow.postMessage(msg, hostOrigin); } catch (e) {}
    } else {
      pendingMessages.push(msg);
    }
  }

  function applyPanelLayout() {
    var vw = window.innerWidth || 1280;
    var vh = window.innerHeight || 900;
    if (windowMode === 'fullscreen') {
      panel.style.position = 'fixed';
      panel.style.top = '16px';
      panel.style.left = '16px';
      panel.style.right = '16px';
      panel.style.bottom = '16px';
      panel.style.marginBottom = '0';
      panel.style.width = Math.max(300, vw - 32) + 'px';
      panel.style.height = Math.max(360, vh - 32) + 'px';
      return;
    }
    panel.style.position = 'relative';
    panel.style.top = '';
    panel.style.left = '';
    panel.style.right = '';
    panel.style.bottom = '';
    panel.style.marginBottom = '10px';
    if (windowMode === 'tall') {
      panel.style.width = 'min(480px, calc(100vw - 24px))';
      panel.style.height = 'calc(100dvh - ' + (bottomOffset + 68) + 'px)';
      return;
    }
    var maxCompact = Math.max(460, vh - bottomOffset - 76);
    var desired = reportedContentHeight ? reportedContentHeight : 720;
    panel.style.width = 'min(440px, calc(100vw - 24px))';
    panel.style.height = Math.min(Math.max(desired, 620), maxCompact) + 'px';
  }

  function setWindowMode(nextMode) {
    var normalized = nextMode === 'tall' || nextMode === 'fullscreen' ? nextMode : 'compact';
    var prevMode = windowMode;
    windowMode = normalized;
    applyPanelLayout();
    postToIframe('sphinx:window-mode', { windowMode: windowMode });
    if (isOpen && prevMode !== windowMode) {
      sendEmbedAnalytics('sphinx_mode_changed', { fromMode: prevMode, toMode: windowMode });
    }
  }

  function setExpanded(next) {
    setWindowMode(next ? 'fullscreen' : 'compact');
  }

  function open() {
    ensureIframeLoaded();
    var wasClosed = !isOpen;
    if (wasClosed) {
      embedAnalytics.opens += 1;
    }
    isOpen = true;
    applyPanelLayout();
    panel.style.display = 'block';
    btnLabel.textContent = 'CLOSE';
    if (wasClosed) {
      postToIframe('sphinx:window-mode', { windowMode: windowMode });
      sendEmbedAnalytics('sphinx_mode_changed', { fromMode: 'minimized', toMode: windowMode });
    }
    emit('open', {});
  }

  function close() {
    var wasOpen = isOpen;
    if (wasOpen) {
      embedAnalytics.closes += 1;
    }
    isOpen = false;
    panel.style.display = 'none';
    btnLabel.textContent = siteName.toUpperCase();
    if (wasOpen) {
      sendEmbedAnalytics('sphinx_mode_changed', { fromMode: windowMode, toMode: 'minimized' });
    }
    emit('close', {});
  }

  function toggle() {
    if (isOpen) close(); else open();
  }

  launcher.addEventListener('click', toggle);
  window.addEventListener('resize', applyPanelLayout);

  window.addEventListener('message', function (ev) {
    if (ev.origin !== hostOrigin) return;
    var data = ev.data;
    if (!data || typeof data !== 'object' || data.channelToken !== channelToken) return;
    if (data.type === 'sphinx:ready') {
      isReady = true;
      postToIframe('sphinx:window-mode', { windowMode: windowMode });
      while (pendingMessages.length > 0 && iframe.contentWindow) {
        try { iframe.contentWindow.postMessage(pendingMessages.shift(), hostOrigin); } catch (e) {}
      }
      emit('ready', data);
    } else if (data.type === 'sphinx:location-changed') {
      sendEmbedAnalytics('sphinx_location_updated', { label: data.label || null });
      emit('location-changed', data);
    } else if (data.type === 'sphinx:profile-saved') {
      sendEmbedAnalytics('sphinx_profile_saved', { label: data.label || null });
      emit('profile-saved', data);
    } else if (data.type === 'sphinx:content-height') {
      var nextH = Number(data.preferredHeight);
      if (Number.isFinite(nextH) && nextH > 0) {
        reportedContentHeight = Math.round(Math.min(1400, Math.max(360, nextH)));
        if (windowMode === 'compact') applyPanelLayout();
      }
    } else if (data.type === 'sphinx:analytics-event' && data.event && typeof data.event === 'object') {
      if (data.event.eventName && data.event.eventName !== 'embed_ready') {
        sendEmbedAnalytics(data.event.eventName, data.event);
      }
    } else if (data.type === 'sphinx:set-window-mode') {
      setWindowMode(data.windowMode);
    } else if (data.type === 'sphinx:toggle-expand') {
      setExpanded(typeof data.expanded === 'boolean' ? data.expanded : windowMode !== 'fullscreen');
    } else if (data.type === 'sphinx:close') {
      close();
    }
  });

  function mount() {
    if (!document.getElementById('sentaient-sphinx-embed-root')) {
      document.body.appendChild(container);
      sendEmbedAnalytics('sphinx_embed_impression', { windowMode: 'minimized' });
    }
  }

  if (document.body) {
    mount();
  } else {
    document.addEventListener('DOMContentLoaded', mount);
  }

  window.SphinxEmbed = {
    open: open,
    close: close,
    toggle: toggle,
    setWindowMode: setWindowMode,
    setExpanded: setExpanded,
    setLocation: function (lat, lon, nextLabel) {
      rawLat = lat;
      rawLon = lon;
      if (typeof nextLabel === 'string') label = cleanText(nextLabel, 80, '');
      postToIframe('sphinx:set-location', { lat: Number(lat), lon: Number(lon), label: label });
    },
    setPreset: function (nextPreset) {
      preset = cleanText(nextPreset, 20, 'all');
      postToIframe('sphinx:set-preset', { preset: preset });
    },
    setMode: function (nextMode) {
      mode = nextMode === 'compact' ? 'compact' : 'map';
      postToIframe('sphinx:set-mode', { mode: mode });
    },
    on: function (eventName, fn) {
      if (typeof fn !== 'function') return;
      listeners[eventName] = listeners[eventName] || [];
      listeners[eventName].push(fn);
    },
    off: function (eventName, fn) {
      if (!listeners[eventName]) return;
      listeners[eventName] = listeners[eventName].filter(function (item) { return item !== fn; });
    },
    getAnalytics: function () {
      return {
        opens: embedAnalytics.opens,
        closes: embedAnalytics.closes,
        eventsCount: embedAnalytics.eventsCount,
        lastEvent: embedAnalytics.lastEvent,
        events: embedAnalytics.events.slice(),
      };
    },
  };
})();
