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

  var channelToken = createChannelToken();
  var presetId = cleanText(attrPreset || parsedConfig.preset || parsedConfig.presetId, 40, 'deep-focus');
  var visualId = cleanText(attrVisual || parsedConfig.visual || parsedConfig.visualId, 40, '');
  var currentMode = sanitizeMode(attrMode || parsedConfig.mode || parsedConfig.defaultMode, 'minimized');
  var position = (attrPos || parsedConfig.position) === 'bottom-right' ? 'bottom-right' : 'bottom-left';
  var rawColor = String(attrColor || parsedConfig.accentColor || parsedConfig.color || '#22d3ee');
  var accentColor = /^#[0-9a-fA-F]{6}$/.test(rawColor) ? rawColor : '#22d3ee';
  var allowedOrigins = cleanText(attrOrigins || parsedConfig.allowedOrigins || '', 1024, '');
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
      'preset=' + encodeURIComponent(presetId),
      'position=' + encodeURIComponent(position),
      'color=' + encodeURIComponent(accentColor),
      'mode=' + encodeURIComponent(currentMode === 'fullscreen' ? 'fullscreen' : 'compact'),
    ];
    if (visualId) qs.push('visual=' + encodeURIComponent(visualId));
    if (allowedOrigins) qs.push('allowedOrigins=' + encodeURIComponent(allowedOrigins));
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

  // Launcher row (logo button + optional quick pause button while playing)
  var launcherRow = document.createElement('div');
  launcherRow.id = 'sentaient-mindwave-launcher-row';
  launcherRow.style.display = 'flex';
  launcherRow.style.alignItems = 'center';
  launcherRow.style.gap = '6px';

  var launcher = document.createElement('button');
  launcher.id = 'sentaient-mindwave-launcher';
  launcher.type = 'button';
  launcher.setAttribute('aria-label', 'Open MindWave Binaural Window');
  launcher.style.display = 'inline-flex';
  launcher.style.alignItems = 'center';
  launcher.style.gap = '10px';
  launcher.style.padding = '6px 14px 6px 6px';
  launcher.style.borderRadius = '9999px';
  launcher.style.border = '1px solid ' + hexToRgba(accentColor, 0.72);
  launcher.style.background = 'linear-gradient(135deg, rgba(7, 13, 27, 0.96), rgba(15, 32, 53, 0.94))';
  launcher.style.backdropFilter = 'blur(16px)';
  launcher.style.webkitBackdropFilter = 'blur(16px)';
  launcher.style.color = '#ffffff';
  launcher.style.cursor = 'pointer';
  launcher.style.boxShadow = '0 10px 30px ' + hexToRgba(accentColor, 0.3) + ', 0 4px 16px rgba(2, 6, 23, 0.5)';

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
  subtitleRow.textContent = 'Binaural \u2022 Soundscapes';

  labelWrap.appendChild(titleRow);
  labelWrap.appendChild(subtitleRow);
  launcher.appendChild(avatarWrap);
  launcher.appendChild(labelWrap);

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

  launcherRow.appendChild(launcher);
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
      subtitleRow.textContent = activeBeatHz + ' Hz \u2022 Playing';
      pauseBtn.style.display = 'inline-flex';
      launcher.style.border = '1px solid ' + hexToRgba(accentColor, 0.88);
    } else {
      pulseDot.style.background = '#64748b';
      pulseDot.style.boxShadow = 'none';
      pulsePing.style.opacity = '0';
      pulsePing.style.animation = 'none';
      subtitleRow.textContent = 'Binaural \u2022 Soundscapes';
      pauseBtn.style.display = 'none';
      launcher.style.border = '1px solid ' + hexToRgba(accentColor, 0.72);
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
    }
  });

  function mount() {
    if (document.getElementById('sentaient-mindwave-embed-root')) return;
    container.appendChild(panel);
    container.appendChild(launcherRow);
    document.body.appendChild(container);
    applyHostLayout(currentMode, false);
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
