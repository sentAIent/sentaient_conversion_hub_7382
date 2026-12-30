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

  function hexToRgba(hex, alpha) {
    var clean = String(hex || '').replace('#', '').trim();
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return 'rgba(6, 182, 212, ' + alpha + ')';
    var n = parseInt(clean, 16);
    var r = (n >> 16) & 255;
    var g = (n >> 8) & 255;
    var b = n & 255;
    return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + alpha + ')';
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
  var siteName = cleanText((scriptEl && scriptEl.getAttribute('data-sphinx-site-name')) || cfg.siteName, 60, 'Sphinx');
  var rawColor = String((scriptEl && scriptEl.getAttribute('data-sphinx-color')) || cfg.color || '#06b6d4').trim();
  var color = /^#[0-9a-fA-F]{6}$/.test(rawColor) ? rawColor : '#06b6d4';
  var posAttr = (scriptEl && scriptEl.getAttribute('data-sphinx-position')) || cfg.position;
  var position = posAttr === 'bottom-left' ? 'bottom-left' : 'bottom-right';
  var dockEdge = position === 'bottom-left' ? 'left' : 'right';
  var explicitBottom = Number((scriptEl && scriptEl.getAttribute('data-sphinx-bottom-offset')) || cfg.bottomOffset);
  var bottomOffset = Math.max(12, Math.min(200, Number.isFinite(explicitBottom) && explicitBottom > 0 ? explicitBottom : 20));
  var attrStartExpanded = scriptEl && scriptEl.getAttribute('data-sphinx-start-expanded');
  var defaultCollapsed = !(attrStartExpanded === 'true' || attrStartExpanded === '1' || cfg.startExpanded === true);

  var COLLAPSED_STORAGE_KEY = 'sentaient_sphinx_launcher_collapsed_v1';
  var LEGACY_COLLAPSED_KEY = 'sentaient_sphinx_launcher_collapsed';
  var isPillCollapsed = defaultCollapsed;
  try {
    if (window.localStorage) {
      var savedCollapsed = window.localStorage.getItem(COLLAPSED_STORAGE_KEY);
      if (savedCollapsed !== null) {
        isPillCollapsed = savedCollapsed !== '0';
      } else {
        var legacyCollapsed = window.localStorage.getItem(LEGACY_COLLAPSED_KEY);
        if (legacyCollapsed !== null) {
          isPillCollapsed = legacyCollapsed !== '0';
        }
      }
    }
  } catch (e) {}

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
    if (siteName && siteName !== 'Sphinx' && siteName !== 'SPHINX Live') params.set('siteName', siteName);
    if (position === 'bottom-left') params.set('position', 'bottom-left');
    return hostOrigin + '/sphinx/embed/?' + params.toString();
  }

  var svgNs = 'http://www.w3.org/2000/svg';

  function createChevronSvg(pointLeft, w, h, strokeColor) {
    var svg = document.createElementNS(svgNs, 'svg');
    svg.setAttribute('viewBox', '0 0 12 18');
    svg.setAttribute('width', String(w));
    svg.setAttribute('height', String(h));
    svg.style.overflow = 'visible';
    svg.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(svgNs, 'path');
    p.setAttribute('d', pointLeft ? 'M 8.4 3.4 L 2.8 9 L 8.4 14.6' : 'M 3.6 3.4 L 9.2 9 L 3.6 14.6');
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', strokeColor);
    p.setAttribute('stroke-width', '2.5');
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke-linejoin', 'round');
    p.style.filter = 'drop-shadow(0 0 5px ' + color + ') drop-shadow(0 0 11px ' + color + ')';
    svg.appendChild(p);
    return svg;
  }

  var container = document.createElement('div');
  container.id = 'sentaient-sphinx-embed-root';
  container.style.position = 'fixed';
  container.style.bottom = 'calc(' + bottomOffset + 'px + env(safe-area-inset-bottom, 0px))';
  container.style[dockEdge === 'left' ? 'left' : 'right'] = '16px';
  container.style.display = 'flex';
  container.style.flexDirection = 'column';
  container.style.alignItems = dockEdge === 'left' ? 'flex-start' : 'flex-end';
  container.style.zIndex = '2147482900';
  container.style.fontFamily = 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif';

  var panel = document.createElement('div');
  panel.style.display = 'none';
  panel.style.width = 'min(440px, calc(100vw - 24px))';
  panel.style.height = 'min(650px, calc(100dvh - ' + (bottomOffset + 76) + 'px))';
  panel.style.marginBottom = '10px';
  panel.style.borderRadius = '16px';
  panel.style.overflow = 'hidden';
  panel.style.border = '1px solid ' + hexToRgba(color, 0.45);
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

  // Launcher row (exact MindWave-parity expanded pill + collapsed circular logo orb)
  var launcherRow = document.createElement('div');
  launcherRow.id = 'sentaient-sphinx-launcher-row';
  launcherRow.style.display = 'flex';
  launcherRow.style.alignItems = 'center';
  launcherRow.style.flexDirection = dockEdge === 'right' ? 'row-reverse' : 'row';
  launcherRow.style.gap = '6px';

  // Expanded pill wrapper
  var launcherPill = document.createElement('div');
  launcherPill.id = 'sentaient-sphinx-launcher-pill';
  launcherPill.setAttribute('data-dock-edge', dockEdge);
  launcherPill.style.display = 'inline-flex';
  launcherPill.style.alignItems = 'stretch';
  launcherPill.style.flexDirection = dockEdge === 'left' ? 'row-reverse' : 'row';
  launcherPill.style.borderRadius = '9999px';
  launcherPill.style.overflow = 'hidden';
  launcherPill.style.border = '1px solid ' + hexToRgba(color, 0.65);
  launcherPill.style.background = 'linear-gradient(135deg, rgba(2, 6, 23, 0.96), rgba(6, 24, 38, 0.94))';
  launcherPill.style.backdropFilter = 'blur(16px)';
  launcherPill.style.webkitBackdropFilter = 'blur(16px)';
  launcherPill.style.color = '#ffffff';
  launcherPill.style.boxShadow = '0 10px 30px ' + hexToRgba(color, 0.25) + ', 0 4px 16px rgba(2, 6, 23, 0.5)';
  launcherPill.style.transition = 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease';

  var launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.setAttribute('aria-label', 'Toggle ' + siteName);
  launcher.style.display = 'flex';
  launcher.style.alignItems = 'center';
  launcher.style.gap = '10px';
  launcher.style.padding = '6px 12px 6px 6px';
  launcher.style.border = '0';
  launcher.style.background = 'transparent';
  launcher.style.color = '#ffffff';
  launcher.style.textAlign = 'left';
  launcher.style.cursor = 'pointer';

  var logoWrap = document.createElement('div');
  logoWrap.style.position = 'relative';
  logoWrap.style.width = '40px';
  logoWrap.style.height = '40px';
  logoWrap.style.flexShrink = '0';

  var logoInner = document.createElement('div');
  logoInner.style.width = '100%';
  logoInner.style.height = '100%';
  logoInner.style.borderRadius = '9999px';
  logoInner.style.overflow = 'hidden';
  logoInner.style.border = '1px solid ' + hexToRgba(color, 0.78);
  logoInner.style.background = 'rgba(2, 6, 23, 0.92)';
  logoInner.style.display = 'flex';
  logoInner.style.alignItems = 'center';
  logoInner.style.justifyContent = 'center';
  logoInner.style.padding = '4px';

  var logoImg = document.createElement('img');
  logoImg.src = hostOrigin + '/sphinx_logo_final.png';
  logoImg.alt = siteName;
  logoImg.style.width = '100%';
  logoImg.style.height = '100%';
  logoImg.style.objectFit = 'contain';
  logoInner.appendChild(logoImg);
  logoWrap.appendChild(logoInner);

  var dot = document.createElement('span');
  dot.style.position = 'absolute';
  dot.style.bottom = '-2px';
  dot.style.right = '-2px';
  dot.style.width = '10px';
  dot.style.height = '10px';
  dot.style.borderRadius = '9999px';
  dot.style.background = '#22d3ee';
  dot.style.border = '1px solid #040914';
  dot.style.boxShadow = '0 0 8px ' + color;
  logoWrap.appendChild(dot);

  var textCol = document.createElement('div');
  textCol.style.lineHeight = '1.2';

  var btnLabel = document.createElement('div');
  btnLabel.textContent = siteName;
  btnLabel.style.fontSize = '13px';
  btnLabel.style.fontWeight = '700';
  btnLabel.style.letterSpacing = '-0.01em';

  var subLabel = document.createElement('div');
  subLabel.textContent = 'Threat Intel • Security';
  subLabel.style.fontSize = '10px';
  subLabel.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
  subLabel.style.color = hexToRgba(color, 0.92);
  subLabel.style.whiteSpace = 'nowrap';

  textCol.appendChild(btnLabel);
  textCol.appendChild(subLabel);
  launcher.appendChild(logoWrap);
  launcher.appendChild(textCol);

  // Flush minimize arrow cap attached to expanded pill (matches MindWave)
  var collapseBtn = document.createElement('button');
  collapseBtn.id = 'sentaient-sphinx-launcher-minimize-btn';
  collapseBtn.type = 'button';
  collapseBtn.setAttribute('aria-label', 'Minimize Sphinx button to logo');
  collapseBtn.title = 'Minimize to Sphinx Logo';
  collapseBtn.style.width = '28px';
  collapseBtn.style.flexShrink = '0';
  collapseBtn.style.display = 'flex';
  collapseBtn.style.alignItems = 'center';
  collapseBtn.style.justifyContent = 'center';
  collapseBtn.style.border = '0';
  if (dockEdge === 'left') collapseBtn.style.borderRight = '1px solid rgba(255,255,255,0.14)';
  else collapseBtn.style.borderLeft = '1px solid rgba(255,255,255,0.14)';
  collapseBtn.style.background = 'linear-gradient(180deg, ' + hexToRgba(color, 0.16) + ', ' + hexToRgba(color, 0.08) + ')';
  collapseBtn.style.color = '#e0f2fe';
  collapseBtn.style.cursor = 'pointer';
  collapseBtn.style.padding = '0';
  collapseBtn.appendChild(createChevronSvg(dockEdge === 'left', 10, 15, '#e0f2fe'));

  launcherPill.appendChild(launcher);
  launcherPill.appendChild(collapseBtn);

  // Collapsed circular logo orb with open SVG ring and glowing inline expand arrow (exact MindWave parity)
  var launcherCircle = document.createElement('div');
  launcherCircle.id = 'sentaient-sphinx-launcher-circle';
  launcherCircle.setAttribute('data-dock-edge', dockEdge);
  launcherCircle.style.position = 'relative';
  launcherCircle.style.width = '48px';
  launcherCircle.style.height = '48px';
  launcherCircle.style.borderRadius = '9999px';
  launcherCircle.style.flexShrink = '0';
  launcherCircle.style.background = 'radial-gradient(circle at 50% 42%, #0a2538, #040914)';
  launcherCircle.style.boxShadow = '0 0 18px ' + hexToRgba(color, 0.36) + ', 0 6px 20px rgba(2, 6, 23, 0.55)';
  launcherCircle.style.display = 'none';

  var ringSvg = document.createElementNS(svgNs, 'svg');
  ringSvg.setAttribute('viewBox', '0 0 48 48');
  ringSvg.style.position = 'absolute';
  ringSvg.style.inset = '0';
  ringSvg.style.width = '100%';
  ringSvg.style.height = '100%';
  ringSvg.style.pointerEvents = 'none';
  ringSvg.style.overflow = 'visible';
  ringSvg.setAttribute('aria-hidden', 'true');
  var ringPath = document.createElementNS(svgNs, 'path');
  ringPath.setAttribute(
    'd',
    dockEdge === 'right'
      ? 'M 4.1 15.9 A 21.5 21.5 0 1 1 4.1 32.1'
      : 'M 43.9 32.1 A 21.5 21.5 0 1 1 43.9 15.9'
  );
  ringPath.setAttribute('fill', 'none');
  ringPath.setAttribute('stroke', color);
  ringPath.setAttribute('stroke-width', '1.75');
  ringPath.setAttribute('stroke-opacity', '0.9');
  ringPath.setAttribute('stroke-linecap', 'round');
  ringPath.style.filter = 'drop-shadow(0 0 4px ' + hexToRgba(color, 0.55) + ')';
  ringSvg.appendChild(ringPath);
  launcherCircle.appendChild(ringSvg);

  var circleOpenBtn = document.createElement('button');
  circleOpenBtn.type = 'button';
  circleOpenBtn.setAttribute('aria-label', 'Open ' + siteName);
  circleOpenBtn.title = 'Open ' + siteName;
  circleOpenBtn.style.position = 'absolute';
  circleOpenBtn.style.inset = '0';
  circleOpenBtn.style.borderRadius = '9999px';
  circleOpenBtn.style.border = '0';
  circleOpenBtn.style.background = 'transparent';
  circleOpenBtn.style.display = 'flex';
  circleOpenBtn.style.alignItems = 'center';
  circleOpenBtn.style.justifyContent = 'center';
  circleOpenBtn.style.cursor = 'pointer';
  circleOpenBtn.style.padding = '0';
  var circleImg = document.createElement('img');
  circleImg.src = hostOrigin + '/sphinx_logo_final.png';
  circleImg.alt = siteName;
  circleImg.style.width = '28px';
  circleImg.style.height = '28px';
  circleImg.style.objectFit = 'contain';
  circleImg.style.transform = dockEdge === 'right' ? 'translateX(1px)' : 'translateX(-1px)';
  circleImg.style.filter = 'drop-shadow(0 0 6px ' + hexToRgba(color, 0.48) + ')';
  circleOpenBtn.appendChild(circleImg);
  launcherCircle.appendChild(circleOpenBtn);

  var expandBtn = document.createElement('button');
  expandBtn.id = 'sentaient-sphinx-launcher-expand-btn';
  expandBtn.type = 'button';
  expandBtn.setAttribute('aria-label', 'Expand Sphinx button');
  expandBtn.title = 'Expand Sphinx button';
  expandBtn.style.position = 'absolute';
  expandBtn.style.top = '50%';
  expandBtn.style.transform = 'translateY(-50%)';
  if (dockEdge === 'right') expandBtn.style.left = '-1px';
  else expandBtn.style.right = '-1px';
  expandBtn.style.width = '18px';
  expandBtn.style.height = '32px';
  expandBtn.style.background = 'transparent';
  expandBtn.style.border = '0';
  expandBtn.style.padding = '0';
  expandBtn.style.display = 'flex';
  expandBtn.style.alignItems = 'center';
  expandBtn.style.justifyContent = 'center';
  expandBtn.style.cursor = 'pointer';
  expandBtn.style.zIndex = '20';
  expandBtn.appendChild(createChevronSvg(dockEdge === 'right', 12, 18, '#e0f2fe'));
  launcherCircle.appendChild(expandBtn);

  var circlePulseOuter = document.createElement('span');
  circlePulseOuter.style.position = 'absolute';
  circlePulseOuter.style.bottom = '2px';
  if (dockEdge === 'right') circlePulseOuter.style.right = '2px';
  else circlePulseOuter.style.left = '2px';
  circlePulseOuter.style.width = '8px';
  circlePulseOuter.style.height = '8px';
  circlePulseOuter.style.display = 'flex';
  circlePulseOuter.style.pointerEvents = 'none';

  var circlePulseDot = document.createElement('span');
  circlePulseDot.style.position = 'relative';
  circlePulseDot.style.display = 'inline-flex';
  circlePulseDot.style.width = '8px';
  circlePulseDot.style.height = '8px';
  circlePulseDot.style.borderRadius = '9999px';
  circlePulseDot.style.background = '#22d3ee';
  circlePulseDot.style.border = '1px solid #040914';
  circlePulseDot.style.boxShadow = '0 0 6px ' + color;
  circlePulseOuter.appendChild(circlePulseDot);
  launcherCircle.appendChild(circlePulseOuter);

  function syncCollapsedVisual() {
    launcherPill.style.display = isPillCollapsed ? 'none' : 'inline-flex';
    launcherCircle.style.display = isPillCollapsed ? 'block' : 'none';
  }
  syncCollapsedVisual();

  function setPillCollapsed(nextVal) {
    isPillCollapsed = Boolean(nextVal);
    try {
      if (window.localStorage) {
        window.localStorage.setItem(COLLAPSED_STORAGE_KEY, isPillCollapsed ? '1' : '0');
        window.localStorage.setItem(LEGACY_COLLAPSED_KEY, isPillCollapsed ? '1' : '0');
      }
    } catch (e) {}
    syncCollapsedVisual();
  }

  launcherRow.appendChild(launcherPill);
  launcherRow.appendChild(launcherCircle);
  container.appendChild(panel);
  container.appendChild(launcherRow);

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
    launcherRow.style.display = 'none';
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
    launcherRow.style.display = 'flex';
    syncCollapsedVisual();
    if (wasOpen) {
      sendEmbedAnalytics('sphinx_mode_changed', { fromMode: windowMode, toMode: 'minimized' });
    }
    emit('close', {});
  }

  function toggle() {
    if (isOpen) close(); else open();
  }

  launcher.addEventListener('click', toggle);
  circleOpenBtn.addEventListener('click', toggle);
  collapseBtn.addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    setPillCollapsed(true);
  });
  expandBtn.addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    setPillCollapsed(false);
  });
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
    setCollapsed: setPillCollapsed,
    isCollapsed: function () { return isPillCollapsed; },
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
