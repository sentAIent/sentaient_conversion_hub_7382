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

  var rawAttr = (scriptEl && scriptEl.getAttribute('data-maya-config')) || '';
  if (rawAttr.length > 32768) {
    rawAttr = rawAttr.slice(0, 32768);
  }
  var appAttr = (scriptEl && scriptEl.getAttribute('data-maya-app')) || '';
  var bottomAttr = (scriptEl && scriptEl.getAttribute('data-maya-bottom-offset')) || '';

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
  var color = /^#[0-9a-fA-F]{6}$/.test(String(parsedConfig.color || parsedConfig.brandPrimaryColor || ''))
    ? String(parsedConfig.color || parsedConfig.brandPrimaryColor)
    : '#6366f1';
  var position = parsedConfig.position === 'bottom-left' ? 'bottom-left' : 'bottom-right';
  var normalizedAppId = String(appId || '').toLowerCase();
  var isNarrowViewport = typeof window !== 'undefined' && window.innerWidth > 0 && window.innerWidth < 768;
  var defaultAppBottom =
    normalizedAppId === 'sphinx'
      ? 62
      : normalizedAppId === 'fantasy' && isNarrowViewport
        ? 68
        : 20;
  var explicitBottom = Number(bottomAttr || parsedConfig.bottomOffset);
  var bottomOffset = Math.max(
    12,
    Math.min(200, Number.isFinite(explicitBottom) && explicitBottom > 0 ? explicitBottom : defaultAppBottom)
  );
  var siteName = cleanText(parsedConfig.siteName || (appId ? 'Maya • ' + appId : ''), 80, 'AI Concierge');
  var delaySec = Math.max(0, Math.min(60, Number(parsedConfig.delay || parsedConfig.proactiveGreetingDelaySeconds || 4) || 4));
  var greetingText = cleanText(
    parsedConfig.greeting || parsedConfig.welcomeGreeting,
    400,
    'Hi! Ask ' + siteName + ' anything.'
  );

  var isOpen = false;
  var isReady = false;
  var isDisabledByRemote = false;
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

  function buildEmbedUrl() {
    var encoded = encodeURIComponent(JSON.stringify(parsedConfig || {}));
    var url =
      hostOrigin +
      '/embed/maya/?channelToken=' +
      encodeURIComponent(channelToken) +
      '&parentOrigin=' +
      encodeURIComponent(window.location.origin || '');
    if (appId) {
      url += '&app=' + encodeURIComponent(appId);
    }
    if (rawAttr || (parsedConfig && Object.keys(parsedConfig).length > 0)) {
      url += '&config=' + encoded;
    }
    return url;
  }

  var container = document.createElement('div');
  container.id = 'sentaient-maya-embed-root';
  container.style.position = 'fixed';
  container.style.bottom = 'calc(' + bottomOffset + 'px + env(safe-area-inset-bottom, 0px))';
  container.style[position === 'bottom-left' ? 'left' : 'right'] = '20px';
  container.style.display = 'flex';
  container.style.flexDirection = 'column';
  container.style.alignItems = position === 'bottom-left' ? 'flex-start' : 'flex-end';
  container.style.zIndex = '2147483000';
  container.style.fontFamily = 'Inter, system-ui, -apple-system, sans-serif';

  var maxHCalc = 'calc(100dvh - ' + (bottomOffset + 76) + 'px)';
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

  function hexToRgba(hex, alpha) {
    var clean = String(hex || '').replace('#', '').trim();
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return 'rgba(45, 212, 191, ' + alpha + ')';
    var n = parseInt(clean, 16);
    var r = (n >> 16) & 255;
    var g = (n >> 8) & 255;
    var b = n & 255;
    return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + alpha + ')';
  }

  function getLauncherDisplayName(name) {
    var clean = cleanText(name, 80, 'Maya');
    if (/^maya\b/i.test(clean) || /^ai concierge$/i.test(clean)) return 'Maya';
    return clean;
  }

  function ensureLauncherStyles() {
    if (document.getElementById('sentaient-maya-launcher-styles')) return;
    var styleEl = document.createElement('style');
    styleEl.id = 'sentaient-maya-launcher-styles';
    styleEl.textContent =
      '@keyframes sentaientMayaPing{75%,100%{transform:scale(2);opacity:0;}}' +
      '#sentaient-maya-launcher{transition:transform 0.2s ease,box-shadow 0.2s ease,border-color 0.2s ease;}' +
      '#sentaient-maya-launcher:hover{transform:scale(1.03);}' +
      '#sentaient-maya-launcher:active{transform:scale(0.98);}' +
      '#sentaient-maya-launcher:hover .sentaient-maya-avatar-img{transform:scale(1.05);}';
    (document.head || document.documentElement).appendChild(styleEl);
  }
  ensureLauncherStyles();

  var launcher = document.createElement('button');
  launcher.id = 'sentaient-maya-launcher';
  launcher.type = 'button';
  launcher.setAttribute('aria-label', 'Ask Maya sentAIent 4D AI Concierge');
  launcher.style.display = 'inline-flex';
  launcher.style.alignItems = 'center';
  launcher.style.gap = '10px';
  launcher.style.padding = '7px 16px 7px 8px';
  launcher.style.borderRadius = '9999px';
  launcher.style.border = '1px solid ' + hexToRgba(color, 0.7);
  launcher.style.background = 'linear-gradient(135deg, #0b132b, #131d42)';
  launcher.style.backdropFilter = 'blur(16px)';
  launcher.style.webkitBackdropFilter = 'blur(16px)';
  launcher.style.color = '#ffffff';
  launcher.style.cursor = 'pointer';
  launcher.style.boxShadow = '0 8px 32px ' + hexToRgba(color, 0.3) + ', 0 4px 16px rgba(15, 23, 42, 0.35)';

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
  avatarRing.style.padding = '3.5px';
  avatarRing.style.boxSizing = 'border-box';

  var avatarImg = document.createElement('img');
  avatarImg.className = 'sentaient-maya-avatar-img';
  avatarImg.src = hostOrigin + '/maya_logo_final.png';
  avatarImg.alt = 'Maya AI';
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

  var titleRow = document.createElement('div');
  titleRow.style.display = 'flex';
  titleRow.style.alignItems = 'center';
  titleRow.style.gap = '6px';
  titleRow.style.fontSize = '13px';
  titleRow.style.fontWeight = '700';
  titleRow.style.letterSpacing = '-0.01em';

  var launcherTitle = document.createElement('span');
  launcherTitle.setAttribute('data-maya-launcher-title', 'true');
  launcherTitle.textContent = 'Ask ' + getLauncherDisplayName(siteName);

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
  subtitleRow.textContent = 'sentAIent 4D \u2022 Voice';

  labelWrap.appendChild(titleRow);
  labelWrap.appendChild(subtitleRow);
  launcher.appendChild(avatarWrap);
  launcher.appendChild(labelWrap);

  function updateLauncherStateText() {
    var disp = getLauncherDisplayName(siteName);
    launcherTitle.textContent = (isOpen ? 'Close ' : 'Ask ') + disp;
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
    if (queuedContext) {
      postToIframe({ type: 'maya:context', context: queuedContext });
    }
    if (registeredActionDefs.length > 0) {
      postToIframe({ type: 'maya:register-actions', actions: registeredActionDefs });
    }
    if (pendingPassportSession) {
      postToIframe({ type: 'maya:passport-sync', session: pendingPassportSession });
    }
  }

  function applyThemeVisuals(nextColor, nextSiteName, nextGreeting) {
    if (/^#[0-9a-fA-F]{6}$/.test(String(nextColor || ''))) {
      color = String(nextColor);
      launcher.style.border = '1px solid ' + hexToRgba(color, 0.7);
      launcher.style.boxShadow = '0 8px 32px ' + hexToRgba(color, 0.3) + ', 0 4px 16px rgba(15, 23, 42, 0.35)';
      avatarRing.style.border = '1px solid ' + hexToRgba(color, 0.75);
      sparklesSvg.setAttribute('stroke', color);
      subtitleRow.style.color = hexToRgba(color, 0.9);
      proactiveBubble.style.border = '1px solid ' + color;
    }
    if (nextSiteName) {
      siteName = cleanText(nextSiteName, 80, siteName);
      updateLauncherStateText();
      iframe.title = siteName + ' 3D AI Concierge';
      launcher.setAttribute('aria-label', 'Ask ' + getLauncherDisplayName(siteName) + ' sentAIent 4D AI Concierge');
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

  function openWidget() {
    if (isDisabledByRemote) return;
    if (!iframe.src) {
      iframe.src = buildEmbedUrl();
    }
    if (!isOpen) {
      widgetStats.opens += 1;
      widgetStats.openStartedAt = Date.now();
      markStatEvent();
    }
    isOpen = true;
    proactiveBubble.style.display = 'none';
    panel.style.display = 'block';
    updateLauncherStateText();
    if (pendingNudgeContext) {
      setContext(pendingNudgeContext);
      pendingNudgeContext = null;
    }
    emitBridge('open', { appId: appId || null });
  }

  function closeWidget() {
    if (isOpen) {
      widgetStats.closes += 1;
      if (widgetStats.openStartedAt) {
        widgetStats.totalOpenSeconds += Math.max(1, Math.round((Date.now() - widgetStats.openStartedAt) / 1000));
        widgetStats.openStartedAt = null;
      }
      markStatEvent();
    }
    isOpen = false;
    panel.style.display = 'none';
    updateLauncherStateText();
    emitBridge('close', { appId: appId || null });
    emitBridge('stage-visible', { visible: false, appId: appId || null });
  }

  function toggleWidget() {
    if (isOpen) closeWidget();
    else openWidget();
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
    if (context && typeof context === 'object') {
      pendingNudgeContext = context;
    }
    if (!isOpen) {
      proactiveBubble.style.display = 'block';
    } else if (pendingNudgeContext) {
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

  launcher.addEventListener('pointerenter', prefetchOrigin);
  launcher.addEventListener('click', toggleWidget);
  proactiveBubble.addEventListener('click', openWidget);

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
        .then(function () {
          return registeredActionHandler(actionName, ev.data.params || {});
        })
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
    container.appendChild(launcher);
    document.body.appendChild(container);
    fetchRemoteAppConfig();
    if (delaySec > 0 && delaySec < 60) {
      window.setTimeout(function () {
        if (!isOpen && !isDisabledByRemote) proactiveBubble.style.display = 'block';
      }, delaySec * 1000);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }

  window.MayaConcierge = {
    open: openWidget,
    close: closeWidget,
    toggle: toggleWidget,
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
