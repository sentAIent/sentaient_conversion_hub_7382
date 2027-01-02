(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__mindwaveEmbedMounted) return;
  window.__mindwaveEmbedMounted = true;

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

  var rawAttr = (scriptEl && scriptEl.getAttribute('data-mindwave-config')) || '';
  if (rawAttr.length > 16384) {
    rawAttr = rawAttr.slice(0, 16384);
  }
  var parsedConfig = {};
  if (rawAttr) {
    try {
      parsedConfig = JSON.parse(decodeURIComponent(rawAttr));
    } catch (e) {
      try {
        parsedConfig = JSON.parse(rawAttr);
      } catch (err) {}
    }
  } else if (window.MindWaveEmbedConfig && typeof window.MindWaveEmbedConfig === 'object') {
    parsedConfig = window.MindWaveEmbedConfig;
  }

  function cleanText(val, maxLen, fallback) {
    var str = String(val === undefined || val === null ? '' : val)
      .replace(/[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g, '')
      .trim();
    if (!str) return fallback;
    return str.slice(0, maxLen);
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
    return 'mw_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
  }

  function sanitizeMode(val, fallback) {
    var m = String(val || '').trim().toLowerCase();
    if (m === 'minimized' || m === 'compact' || m === 'fullscreen') return m;
    if (m === 'min' || m === 'logo' || m === 'close') return 'minimized';
    if (m === 'open' || m === 'restore' || m === 'window') return 'compact';
    if (m === 'max' || m === 'maximize' || m === 'full') return 'fullscreen';
    return fallback || 'minimized';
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

  var attrPreset = scriptEl && scriptEl.getAttribute('data-mindwave-preset');
  var attrVisual = scriptEl && scriptEl.getAttribute('data-mindwave-visual');
  var attrMode = scriptEl && scriptEl.getAttribute('data-mindwave-mode');
  var attrPos = scriptEl && scriptEl.getAttribute('data-mindwave-position');
  var attrColor = scriptEl && scriptEl.getAttribute('data-mindwave-color');
  var attrBottom = scriptEl && scriptEl.getAttribute('data-mindwave-bottom');
  var attrOrigins = scriptEl && scriptEl.getAttribute('data-mindwave-allowed-origins');
  var attrBeatSync = scriptEl && scriptEl.getAttribute('data-mindwave-beat-sync');

  var channelToken = createChannelToken();
  var presetId = cleanText(attrPreset || parsedConfig.preset || parsedConfig.presetId, 40, 'deep-focus');
  var visualId = cleanText(attrVisual || parsedConfig.visual || parsedConfig.visualId, 40, '');
  var currentMode = sanitizeMode(attrMode || parsedConfig.mode || parsedConfig.defaultMode, 'minimized');
  var position = (attrPos || parsedConfig.position) === 'bottom-right' ? 'bottom-right' : 'bottom-left';
  var rawColor = String(attrColor || parsedConfig.accentColor || parsedConfig.color || '#22d3ee');
  var accentColor = /^#[0-9a-fA-F]{6}$/.test(rawColor) ? rawColor : '#22d3ee';
  var allowedOrigins = cleanText(attrOrigins || parsedConfig.allowedOrigins || '', 1024, '');
  var beatSyncEnabled = attrBeatSync === '1' || attrBeatSync === 'true' || parsedConfig.beatSync === true;
  var explicitBottom = Number(attrBottom || parsedConfig.bottomOffset);
  var bottomOffset = Math.max(
    12,
    Math.min(240, Number.isFinite(explicitBottom) && explicitBottom > 0 ? explicitBottom : 20)
  );

  var isReady = false;
  var isPlaying = false;
  var activeBeatHz = 40;
  var iframeLoaded = false;
  var pendingCommands = [];
  var eventListeners = {};
  var hostPath = (window.location && window.location.pathname) || '/';
  var embedSource = /(^|\.)sentaient\.com$/i.test((window.location && window.location.hostname) || '')
    ? 'first_party_embed'
    : 'external_embed';

  function sendImpressionBeacon() {
    try {
      if (typeof window.fetch !== 'function') return;
      var payload = {
        type: 'mindwave_embed_event',
        payload: {
          eventName: 'mindwave_embed_impression',
          embedSource: embedSource,
          hostOrigin: (window.location && window.location.origin) || '',
          hostDomain: (window.location && window.location.hostname) || 'unknown',
          hostPath: hostPath,
          windowMode: currentMode,
          presetId: presetId,
          visualId: visualId || null,
          timestamp: new Date().toISOString(),
        },
      };
      window
        .fetch(hostOrigin + '/.netlify/functions/analytics-ingest', {
          method: 'POST',
          mode: 'cors',
          keepalive: true,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        .catch(function () {});
    } catch (e) {}
  }

  function emitBridge(eventName, payload) {
    var list = eventListeners[eventName] || [];
    for (var i = 0; i < list.length; i += 1) {
      try {
        list[i](payload);
      } catch (err) {}
    }
  }

  function buildEmbedUrl() {
    var qs = [
      'channelToken=' + encodeURIComponent(channelToken),
      'parentOrigin=' + encodeURIComponent(window.location.origin || ''),
      'hostPath=' + encodeURIComponent(hostPath),
      'embedSource=' + encodeURIComponent(embedSource),
      'preset=' + encodeURIComponent(presetId),
      'position=' + encodeURIComponent(position),
      'color=' + encodeURIComponent(accentColor),
      'mode=' + encodeURIComponent(currentMode === 'fullscreen' ? 'fullscreen' : 'compact'),
    ];
    if (visualId) qs.push('visual=' + encodeURIComponent(visualId));
    if (allowedOrigins) qs.push('allowedOrigins=' + encodeURIComponent(allowedOrigins));
    if (beatSyncEnabled) qs.push('beatSync=1');
    return hostOrigin + '/embed/mindwave?' + qs.join('&');
  }

  function ensureStyles() {
    if (document.getElementById('sentaient-mindwave-embed-styles')) return;
    var styleEl = document.createElement('style');
    styleEl.id = 'sentaient-mindwave-embed-styles';
    styleEl.textContent =
      '@keyframes sentaientMwPing{75%,100%{transform:scale(2.1);opacity:0;}}' +
      '#sentaient-mindwave-launcher{transition:transform 0.2s ease,box-shadow 0.2s ease,border-color 0.2s ease;}' +
      '#sentaient-mindwave-launcher:hover{transform:scale(1.03);}' +
      '#sentaient-mindwave-launcher:active{transform:scale(0.98);}' +
      '#sentaient-mindwave-launcher:hover .sentaient-mw-logo-img{transform:scale(1.06);}';
    (document.head || document.documentElement).appendChild(styleEl);
  }
  ensureStyles();

  var container = document.createElement('div');
  container.id = 'sentaient-mindwave-embed-root';
  container.setAttribute('data-window-mode', currentMode);
  container.style.position = 'fixed';
  container.style.bottom = 'calc(' + bottomOffset + 'px + env(safe-area-inset-bottom, 0px))';
  container.style[position === 'bottom-right' ? 'right' : 'left'] = '16px';
  container.style.display = 'flex';
  container.style.flexDirection = 'column';
  container.style.alignItems = position === 'bottom-right' ? 'flex-end' : 'flex-start';
  container.style.zIndex = '2147482900';
  container.style.fontFamily = 'Inter, system-ui, -apple-system, sans-serif';

  var panel = document.createElement('div');
  panel.id = 'sentaient-mindwave-embed-panel';
  panel.style.overflow = 'hidden';
  panel.style.background = '#060b16';
  panel.style.boxShadow = '0 24px 70px rgba(2, 6, 23, 0.72)';
  panel.style.transition = 'width 0.22s ease, height 0.22s ease, border-radius 0.22s ease, opacity 0.18s ease';
  panel.style.border = '1px solid ' + hexToRgba(accentColor, 0.45);

  var iframe = document.createElement('iframe');
  iframe.id = 'sentaient-mindwave-embed-iframe';
  iframe.title = 'MindWave Binaural Beats & Visuals';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.setAttribute(
    'sandbox',
    'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox'
  );
  iframe.allow = 'autoplay; clipboard-write; fullscreen';
  iframe.style.width = '100%';
  iframe.style.height = '100%';
  iframe.style.border = '0';
  iframe.style.display = 'block';
  panel.appendChild(iframe);

  // Launcher row (expanded pill or collapsed logo circle + optional quick pause button while playing)
  var dockEdge = position === 'bottom-right' ? 'right' : 'left';
  var COLLAPSED_STORAGE_KEY = 'sentaient_mindwave_launcher_collapsed_v1';
  var attrStartExpanded = scriptEl && scriptEl.getAttribute('data-mindwave-start-expanded');
  var defaultCollapsed = !(attrStartExpanded === 'true' || attrStartExpanded === '1' || parsedConfig.startExpanded === true);
  var isPillCollapsed = defaultCollapsed;
  try {
    if (window.localStorage) {
      var savedCollapsed = window.localStorage.getItem(COLLAPSED_STORAGE_KEY);
      if (savedCollapsed !== null) {
        isPillCollapsed = savedCollapsed !== '0';
      }
    }
  } catch (e) {}

  var launcherRow = document.createElement('div');
  launcherRow.id = 'sentaient-mindwave-launcher-row';
  launcherRow.style.display = 'flex';
  launcherRow.style.alignItems = 'center';
  launcherRow.style.flexDirection = dockEdge === 'right' ? 'row-reverse' : 'row';
  launcherRow.style.gap = '6px';

  // Expanded pill wrapper
  var launcherPill = document.createElement('div');
  launcherPill.id = 'sentaient-mindwave-launcher-pill';
  launcherPill.setAttribute('data-dock-edge', dockEdge);
  launcherPill.style.display = 'inline-flex';
  launcherPill.style.alignItems = 'stretch';
  launcherPill.style.flexDirection = dockEdge === 'left' ? 'row-reverse' : 'row';
  launcherPill.style.borderRadius = '9999px';
  launcherPill.style.overflow = 'hidden';
  launcherPill.style.border = '1px solid ' + hexToRgba(accentColor, 0.72);
  launcherPill.style.background = 'linear-gradient(135deg, rgba(7, 13, 27, 0.96), rgba(15, 32, 53, 0.94))';
  launcherPill.style.backdropFilter = 'blur(16px)';
  launcherPill.style.webkitBackdropFilter = 'blur(16px)';
  launcherPill.style.color = '#ffffff';
  launcherPill.style.boxShadow = '0 10px 30px ' + hexToRgba(accentColor, 0.3) + ', 0 4px 16px rgba(2, 6, 23, 0.5)';
  launcherPill.style.transition = 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease';

  var launcher = document.createElement('button');
  launcher.id = 'sentaient-mindwave-launcher';
  launcher.type = 'button';
  launcher.setAttribute('aria-label', 'Open MindWave Binaural Window');
  launcher.style.display = 'inline-flex';
  launcher.style.alignItems = 'center';
  launcher.style.gap = '10px';
  launcher.style.padding = '6px 12px 6px 6px';
  launcher.style.border = '0';
  launcher.style.background = 'transparent';
  launcher.style.color = '#ffffff';
  launcher.style.cursor = 'pointer';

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
  avatarRing.style.border = '1px solid ' + hexToRgba(accentColor, 0.78);
  avatarRing.style.background = 'rgba(2, 6, 23, 0.92)';
  avatarRing.style.display = 'flex';
  avatarRing.style.alignItems = 'center';
  avatarRing.style.justifyContent = 'center';
  avatarRing.style.padding = '4px';
  avatarRing.style.boxSizing = 'border-box';

  var logoImg = document.createElement('img');
  logoImg.className = 'sentaient-mw-logo-img';
  logoImg.src = hostOrigin + '/mindwave-logo-clean.png';
  logoImg.alt = 'MindWave';
  logoImg.style.width = '100%';
  logoImg.style.height = '100%';
  logoImg.style.objectFit = 'contain';
  logoImg.style.transition = 'transform 0.25s ease';
  avatarRing.appendChild(logoImg);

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
  pulsePing.style.background = accentColor;
  pulsePing.style.opacity = '0';
  pulsePing.style.animation = 'none';

  var pulseDot = document.createElement('span');
  pulseDot.style.position = 'relative';
  pulseDot.style.display = 'inline-flex';
  pulseDot.style.width = '10px';
  pulseDot.style.height = '10px';
  pulseDot.style.borderRadius = '9999px';
  pulseDot.style.background = '#64748b';
  pulseDot.style.border = '1px solid #070d1b';

  pulseOuter.appendChild(pulsePing);
  pulseOuter.appendChild(pulseDot);
  avatarWrap.appendChild(avatarRing);
  avatarWrap.appendChild(pulseOuter);

  var labelWrap = document.createElement('div');
  labelWrap.style.textAlign = 'left';
  labelWrap.style.lineHeight = '1.2';

  var titleRow = document.createElement('div');
  titleRow.style.fontSize = '13px';
  titleRow.style.fontWeight = '700';
  titleRow.style.letterSpacing = '-0.01em';
  titleRow.textContent = 'MindWave';

  var subtitleRow = document.createElement('div');
  subtitleRow.style.fontSize = '10px';
  subtitleRow.style.fontFamily = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
  subtitleRow.style.color = hexToRgba(accentColor, 0.92);
  subtitleRow.textContent = 'Energy \u2022 Frequency \u2022 Vibration';

  labelWrap.appendChild(titleRow);
  labelWrap.appendChild(subtitleRow);
  launcher.appendChild(avatarWrap);
  launcher.appendChild(labelWrap);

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
    p.style.filter = 'drop-shadow(0 0 5px ' + accentColor + ') drop-shadow(0 0 11px ' + accentColor + ')';
    svg.appendChild(p);
    return svg;
  }

  // Collapse arrow cap attached to expanded pill
  var collapseBtn = document.createElement('button');
  collapseBtn.id = 'sentaient-mindwave-launcher-minimize-btn';
  collapseBtn.type = 'button';
  collapseBtn.setAttribute('aria-label', 'Minimize MindWave button to logo');
  collapseBtn.title = 'Minimize to MindWave Logo';
  collapseBtn.style.width = '28px';
  collapseBtn.style.flexShrink = '0';
  collapseBtn.style.display = 'flex';
  collapseBtn.style.alignItems = 'center';
  collapseBtn.style.justifyContent = 'center';
  collapseBtn.style.border = '0';
  if (dockEdge === 'left') collapseBtn.style.borderRight = '1px solid rgba(255,255,255,0.14)';
  else collapseBtn.style.borderLeft = '1px solid rgba(255,255,255,0.14)';
  collapseBtn.style.background = 'linear-gradient(180deg, ' + hexToRgba(accentColor, 0.16) + ', ' + hexToRgba(accentColor, 0.08) + ')';
  collapseBtn.style.color = '#e0f2fe';
  collapseBtn.style.cursor = 'pointer';
  collapseBtn.style.padding = '0';
  collapseBtn.appendChild(createChevronSvg(dockEdge === 'left', 10, 15, '#e0f2fe'));

  launcherPill.appendChild(launcher);
  launcherPill.appendChild(collapseBtn);

  // Collapsed circular logo orb with open SVG ring and glowing inline expand arrow
  var launcherCircle = document.createElement('div');
  launcherCircle.id = 'sentaient-mindwave-launcher-circle';
  launcherCircle.setAttribute('data-dock-edge', dockEdge);
  launcherCircle.style.position = 'relative';
  launcherCircle.style.width = '48px';
  launcherCircle.style.height = '48px';
  launcherCircle.style.borderRadius = '9999px';
  launcherCircle.style.flexShrink = '0';
  launcherCircle.style.background = 'radial-gradient(circle at 50% 42%, #0f2035, #070d1b)';
  launcherCircle.style.boxShadow = '0 0 18px ' + hexToRgba(accentColor, 0.36) + ', 0 6px 20px rgba(2, 6, 23, 0.55)';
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
  ringPath.setAttribute('stroke', accentColor);
  ringPath.setAttribute('stroke-width', '1.75');
  ringPath.setAttribute('stroke-opacity', '0.9');
  ringPath.setAttribute('stroke-linecap', 'round');
  ringPath.style.filter = 'drop-shadow(0 0 4px ' + hexToRgba(accentColor, 0.55) + ')';
  ringSvg.appendChild(ringPath);
  launcherCircle.appendChild(ringSvg);

  var circleOpenBtn = document.createElement('button');
  circleOpenBtn.type = 'button';
  circleOpenBtn.setAttribute('aria-label', 'Open MindWave Binaural Window');
  circleOpenBtn.title = 'Open MindWave Binaural Player';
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
  circleImg.src = hostOrigin + '/mindwave-logo-clean.png';
  circleImg.alt = 'MindWave';
  circleImg.style.width = '28px';
  circleImg.style.height = '28px';
  circleImg.style.objectFit = 'contain';
  circleImg.style.transform = dockEdge === 'right' ? 'translateX(1px)' : 'translateX(-1px)';
  circleImg.style.filter = 'drop-shadow(0 0 6px ' + hexToRgba(accentColor, 0.48) + ')';
  circleOpenBtn.appendChild(circleImg);
  launcherCircle.appendChild(circleOpenBtn);

  var expandBtn = document.createElement('button');
  expandBtn.id = 'sentaient-mindwave-launcher-expand-btn';
  expandBtn.type = 'button';
  expandBtn.setAttribute('aria-label', 'Expand MindWave button');
  expandBtn.title = 'Expand MindWave button';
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

  var circlePulsePing = document.createElement('span');
  circlePulsePing.style.position = 'absolute';
  circlePulsePing.style.inset = '0';
  circlePulsePing.style.borderRadius = '9999px';
  circlePulsePing.style.background = accentColor;
  circlePulsePing.style.opacity = '0';
  circlePulsePing.style.animation = 'none';

  var circlePulseDot = document.createElement('span');
  circlePulseDot.style.position = 'relative';
  circlePulseDot.style.display = 'inline-flex';
  circlePulseDot.style.width = '8px';
  circlePulseDot.style.height = '8px';
  circlePulseDot.style.borderRadius = '9999px';
  circlePulseDot.style.background = '#64748b';
  circlePulseDot.style.border = '1px solid #070d1b';

  circlePulseOuter.appendChild(circlePulsePing);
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
      if (window.localStorage) window.localStorage.setItem(COLLAPSED_STORAGE_KEY, isPillCollapsed ? '1' : '0');
    } catch (e) {}
    syncCollapsedVisual();
  }

  var pauseBtn = document.createElement('button');
  pauseBtn.type = 'button';
  pauseBtn.setAttribute('aria-label', 'Pause MindWave audio');
  pauseBtn.title = 'Pause audio';
  pauseBtn.style.display = 'none';
  pauseBtn.style.width = '32px';
  pauseBtn.style.height = '32px';
  pauseBtn.style.borderRadius = '9999px';
  pauseBtn.style.border = '1px solid ' + hexToRgba(accentColor, 0.65);
  pauseBtn.style.background = 'rgba(2, 6, 23, 0.92)';
  pauseBtn.style.color = accentColor;
  pauseBtn.style.alignItems = 'center';
  pauseBtn.style.justifyContent = 'center';
  pauseBtn.style.cursor = 'pointer';
  pauseBtn.style.boxShadow = '0 8px 20px rgba(2, 6, 23, 0.45)';
  pauseBtn.textContent = '\u23F8';

  launcherRow.appendChild(launcherPill);
  launcherRow.appendChild(launcherCircle);
  launcherRow.appendChild(pauseBtn);

  function ensureIframeLoaded() {
    if (!iframeLoaded) {
      iframeLoaded = true;
      iframe.src = buildEmbedUrl();
    }
  }

  function postToIframe(message) {
    if (!isReady || !iframe.contentWindow) {
      pendingCommands.push(message);
      return false;
    }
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

  function flushPending() {
    if (!isReady || !iframe.contentWindow) return;
    while (pendingCommands.length > 0) {
      var cmd = pendingCommands.shift();
      try {
        iframe.contentWindow.postMessage(
          Object.assign({}, cmd, { channelToken: channelToken }),
          hostOrigin
        );
      } catch (e) {}
    }
  }

  function updatePlaybackBadge() {
    if (isPlaying) {
      pulseDot.style.background = accentColor;
      pulseDot.style.boxShadow = '0 0 8px ' + accentColor;
      pulsePing.style.opacity = '0.75';
      pulsePing.style.background = accentColor;
      pulsePing.style.animation = 'sentaientMwPing 1.3s cubic-bezier(0, 0, 0.2, 1) infinite';
      circlePulseDot.style.background = accentColor;
      circlePulseDot.style.boxShadow = '0 0 6px ' + accentColor;
      circlePulsePing.style.opacity = '0.75';
      circlePulsePing.style.background = accentColor;
      circlePulsePing.style.animation = 'sentaientMwPing 1.3s cubic-bezier(0, 0, 0.2, 1) infinite';
      subtitleRow.textContent = activeBeatHz + ' Hz \u2022 Playing';
      pauseBtn.style.display = 'inline-flex';
      launcherPill.style.border = '1px solid ' + hexToRgba(accentColor, 0.88);
      launcherCircle.style.boxShadow = '0 0 22px ' + hexToRgba(accentColor, 0.48) + ', 0 6px 20px rgba(2, 6, 23, 0.55)';
    } else {
      pulseDot.style.background = '#64748b';
      pulseDot.style.boxShadow = 'none';
      pulsePing.style.opacity = '0';
      pulsePing.style.animation = 'none';
      circlePulseDot.style.background = '#64748b';
      circlePulseDot.style.boxShadow = 'none';
      circlePulsePing.style.opacity = '0';
      circlePulsePing.style.animation = 'none';
      subtitleRow.textContent = 'Energy \u2022 Frequency \u2022 Vibration';
      pauseBtn.style.display = 'none';
      launcherPill.style.border = '1px solid ' + hexToRgba(accentColor, 0.72);
      launcherCircle.style.boxShadow = '0 0 18px ' + hexToRgba(accentColor, 0.36) + ', 0 6px 20px rgba(2, 6, 23, 0.55)';
    }
  }

  function checkMayaCollisionOffset() {
    if (currentMode === 'fullscreen') return;
    var mayaRoot = document.getElementById('sentaient-maya-embed-root');
    var extra = 0;
    if (mayaRoot && mayaRoot.style) {
      var mayaOnSameSide =
        (position === 'bottom-right' && mayaRoot.style.right && mayaRoot.style.right !== 'auto') ||
        (position === 'bottom-left' && mayaRoot.style.left && mayaRoot.style.left !== 'auto');
      if (mayaOnSameSide) {
        extra = 68;
      }
    }
    container.style.bottom = 'calc(' + (bottomOffset + extra) + 'px + env(safe-area-inset-bottom, 0px))';
  }

  function applyHostLayout(mode, notifyIframe) {
    currentMode = sanitizeMode(mode, 'minimized');
    container.setAttribute('data-window-mode', currentMode);

    if (currentMode === 'minimized') {
      // Collapse panel visually while KEEPING the iframe alive so audio never stops!
      panel.style.position = 'absolute';
      panel.style.width = '0px';
      panel.style.height = '0px';
      panel.style.opacity = '0';
      panel.style.pointerEvents = 'none';
      panel.style.border = '0';
      panel.style.marginBottom = '0';
      panel.style.borderRadius = '18px';

      container.style.top = 'auto';
      container.style.left = position === 'bottom-left' ? '16px' : 'auto';
      container.style.right = position === 'bottom-right' ? '16px' : 'auto';
      container.style.width = 'auto';
      container.style.height = 'auto';
      container.style.zIndex = '2147482900';
      checkMayaCollisionOffset();

      launcherRow.style.display = 'flex';
    } else if (currentMode === 'fullscreen') {
      ensureIframeLoaded();
      panel.style.position = 'fixed';
      panel.style.inset = '0';
      panel.style.width = '100vw';
      panel.style.height = '100dvh';
      panel.style.opacity = '1';
      panel.style.pointerEvents = 'auto';
      panel.style.border = '0';
      panel.style.borderRadius = '0';
      panel.style.marginBottom = '0';

      container.style.zIndex = '2147483100';
      launcherRow.style.display = 'none';
    } else {
      // compact chatbot-sized window
      ensureIframeLoaded();
      panel.style.position = 'relative';
      panel.style.inset = 'auto';
      panel.style.width = 'min(404px, calc(100vw - 24px))';
      panel.style.height = 'min(590px, calc(100dvh - 36px))';
      panel.style.opacity = '1';
      panel.style.pointerEvents = 'auto';
      panel.style.border = '1px solid ' + hexToRgba(accentColor, 0.45);
      panel.style.borderRadius = '18px';
      panel.style.marginBottom = '0';

      container.style.top = 'auto';
      container.style.left = position === 'bottom-left' ? '16px' : 'auto';
      container.style.right = position === 'bottom-right' ? '16px' : 'auto';
      container.style.width = 'auto';
      container.style.height = 'auto';
      container.style.zIndex = '2147482900';
      checkMayaCollisionOffset();

      launcherRow.style.display = 'none';
    }

    if (notifyIframe !== false && iframeLoaded) {
      postToIframe({ type: 'mindwave:set-mode', mode: currentMode });
    }
    emitBridge('mode-change', { mode: currentMode });
  }

  launcher.addEventListener('click', function () {
    applyHostLayout('compact', true);
  });

  circleOpenBtn.addEventListener('click', function () {
    applyHostLayout('compact', true);
  });

  collapseBtn.addEventListener('click', function (ev) {
    ev.preventDefault();
    ev.stopPropagation();
    setPillCollapsed(true);
  });

  expandBtn.addEventListener('click', function (ev) {
    ev.preventDefault();
    ev.stopPropagation();
    setPillCollapsed(false);
  });

  pauseBtn.addEventListener('click', function (ev) {
    ev.stopPropagation();
    postToIframe({ type: 'mindwave:toggle-play' });
  });

  window.addEventListener('message', function (ev) {
    if (ev.origin !== hostOrigin || !ev.data || typeof ev.data !== 'object') return;
    if (ev.source && iframe.contentWindow && ev.source !== iframe.contentWindow) return;
    if (ev.data.channelToken && ev.data.channelToken !== channelToken) return;

    var t = ev.data.type;
    if (t === 'mindwave:ready') {
      isReady = true;
      flushPending();
      emitBridge('ready', { presetId: ev.data.presetId || presetId });
    } else if (t === 'mindwave:mode-change' && ev.data.mode) {
      applyHostLayout(ev.data.mode, false);
    } else if (t === 'mindwave:state') {
      isPlaying = Boolean(ev.data.isPlaying);
      if (Number.isFinite(Number(ev.data.beatHz))) {
        activeBeatHz = Number(ev.data.beatHz);
      }
      updatePlaybackBadge();
      emitBridge('state', ev.data);
    } else if (t === 'mindwave:analytics') {
      emitBridge('analytics', ev.data.event || ev.data);
    }
  });

  function mount() {
    if (document.getElementById('sentaient-mindwave-embed-root')) return;
    container.appendChild(panel);
    container.appendChild(launcherRow);
    document.body.appendChild(container);
    applyHostLayout(currentMode, false);
    sendImpressionBeacon();
    window.addEventListener('resize', checkMayaCollisionOffset);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }

  window.MindWaveEmbed = {
    open: function () { applyHostLayout('compact', true); },
    minimize: function () { applyHostLayout('minimized', true); },
    maximize: function () { applyHostLayout('fullscreen', true); },
    restore: function () { applyHostLayout('compact', true); },
    setMode: function (mode) { applyHostLayout(mode, true); },
    toggle: function () {
      if (currentMode === 'minimized') applyHostLayout('compact', true);
      else applyHostLayout('minimized', true);
    },
    setPreset: function (id, autoStart) {
      ensureIframeLoaded();
      postToIframe({ type: 'mindwave:set-preset', presetId: String(id || ''), autoStart: autoStart !== false });
    },
    setVisual: function (id) {
      ensureIframeLoaded();
      postToIframe({ type: 'mindwave:set-visual', visualId: String(id || '') });
    },
    togglePlay: function () {
      ensureIframeLoaded();
      postToIframe({ type: 'mindwave:toggle-play' });
    },
    setVolume: function (vol) {
      ensureIframeLoaded();
      postToIframe({ type: 'mindwave:set-volume', volume: Number(vol) });
    },
    on: function (eventName, cb) {
      if (!eventName || typeof cb !== 'function') return;
      if (!eventListeners[eventName]) eventListeners[eventName] = [];
      eventListeners[eventName].push(cb);
    },
    off: function (eventName, cb) {
      if (!eventName || !eventListeners[eventName]) return;
      eventListeners[eventName] = eventListeners[eventName].filter(function (fn) { return fn !== cb; });
    },
  };
})();
