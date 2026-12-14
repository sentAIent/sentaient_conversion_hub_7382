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

  var rawAttr = (scriptEl && scriptEl.getAttribute('data-maya-config')) || '';
  if (rawAttr.length > 32768) {
    rawAttr = rawAttr.slice(0, 32768);
  }
  var appAttr = (scriptEl && scriptEl.getAttribute('data-maya-app')) || '';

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
  var bottomOffset = Math.max(12, Math.min(200, Number(parsedConfig.bottomOffset) || 20));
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
      '/embed/maya?channelToken=' +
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
  container.style.bottom = bottomOffset + 'px';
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

  var launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.setAttribute('aria-label', 'Open ' + siteName + ' AI Concierge');
  launcher.style.display = 'inline-flex';
  launcher.style.alignItems = 'center';
  launcher.style.gap = '8px';
  launcher.style.padding = '11px 18px';
  launcher.style.borderRadius = '9999px';
  launcher.style.border = '1px solid rgba(255,255,255,0.22)';
  launcher.style.background = color;
  launcher.style.color = '#ffffff';
  launcher.style.fontWeight = '700';
  launcher.style.fontSize = '13px';
  launcher.style.cursor = 'pointer';
  launcher.style.boxShadow = '0 12px 28px rgba(2, 6, 23, 0.38)';
  launcher.textContent = 'Ask ' + siteName;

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
      launcher.style.background = color;
      proactiveBubble.style.border = '1px solid ' + color;
    }
    if (nextSiteName) {
      siteName = cleanText(nextSiteName, 80, siteName);
      launcher.textContent = (isOpen ? 'Close ' : 'Ask ') + siteName;
      iframe.title = siteName + ' 3D AI Concierge';
      launcher.setAttribute('aria-label', 'Open ' + siteName + ' AI Concierge');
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
    isOpen = true;
    proactiveBubble.style.display = 'none';
    panel.style.display = 'block';
    launcher.textContent = 'Close ' + siteName;
    if (pendingNudgeContext) {
      setContext(pendingNudgeContext);
      pendingNudgeContext = null;
    }
    emitBridge('open', { appId: appId || null });
  }

  function closeWidget() {
    isOpen = false;
    panel.style.display = 'none';
    launcher.textContent = 'Ask ' + siteName;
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
        panel.style.width = 'min(760px, calc(100vw - 24px))';
        panel.style.height = 'min(680px, ' + maxHCalc + ')';
      } else {
        panel.style.width = 'min(420px, calc(100vw - 24px))';
        panel.style.height = 'min(620px, ' + maxHCalc + ')';
      }
    } else if (t === 'maya:speaking-start') {
      emitBridge('speaking-start', { appId: appId || null });
    } else if (t === 'maya:speaking-end') {
      emitBridge('speaking-end', { appId: appId || null });
    } else if (t === 'maya:stage-visible') {
      emitBridge('stage-visible', { visible: Boolean(ev.data.visible), appId: appId || null });
    } else if (t === 'maya:navigate' && ev.data.path) {
      emitBridge('navigate', { path: String(ev.data.path) });
    } else if (t === 'maya:invoke-action') {
      var reqId = ev.data.requestId;
      var actionName = String(ev.data.name || '').trim();
      var isAllowedAction = registeredActionDefs.some(function (a) { return a.name === actionName; });
      if (!isAllowedAction || !registeredActionHandler) {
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
          postToIframe({
            type: 'maya:action-result',
            requestId: reqId,
            ok: true,
            result: res === undefined ? { executed: true } : res,
          });
        })
        .catch(function (err) {
          postToIframe({
            type: 'maya:action-result',
            requestId: reqId,
            ok: false,
            error: (err && err.message) || 'Host action execution failed.',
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
  };
})();
