(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__mayaConciergeMounted) return;
  window.__mayaConciergeMounted = true;

  var scriptEl = document.currentScript;
  var scriptSrc = (scriptEl && scriptEl.src) || '';
  var hostOrigin = 'https://sentaient.com';
  try {
    if (scriptSrc) {
      hostOrigin = new URL(scriptSrc, window.location.href).origin;
    }
  } catch (e) {}

  var rawAttr = (scriptEl && scriptEl.getAttribute('data-maya-config')) || '';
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

  var color = /^#[0-9a-fA-F]{6}$/.test(String(parsedConfig.color || parsedConfig.brandPrimaryColor || ''))
    ? String(parsedConfig.color || parsedConfig.brandPrimaryColor)
    : '#6366f1';
  var position = parsedConfig.position === 'bottom-left' ? 'bottom-left' : 'bottom-right';
  var siteName = String(parsedConfig.siteName || 'AI Concierge');
  var delaySec = Math.max(0, Number(parsedConfig.delay || parsedConfig.proactiveGreetingDelaySeconds || 4) || 4);
  var greetingText = String(parsedConfig.greeting || parsedConfig.welcomeGreeting || ('Hi! Ask ' + siteName + ' anything.'));

  var isOpen = false;
  var encoded = encodeURIComponent(JSON.stringify(parsedConfig));
  var embedUrl = hostOrigin + '/embed/maya?config=' + encoded;

  var container = document.createElement('div');
  container.id = 'sentaient-maya-embed-root';
  container.style.position = 'fixed';
  container.style.bottom = '20px';
  container.style[position === 'bottom-left' ? 'left' : 'right'] = '20px';
  container.style.zIndex = '2147483000';
  container.style.fontFamily = 'Inter, system-ui, -apple-system, sans-serif';

  var panel = document.createElement('div');
  panel.style.display = 'none';
  panel.style.width = 'min(420px, calc(100vw - 24px))';
  panel.style.height = 'min(660px, calc(100vh - 96px))';
  panel.style.marginBottom = '12px';
  panel.style.borderRadius = '18px';
  panel.style.overflow = 'hidden';
  panel.style.boxShadow = '0 24px 60px rgba(2, 6, 23, 0.55)';
  panel.style.background = '#070d1b';

  var iframe = document.createElement('iframe');
  iframe.title = siteName + ' 3D AI Concierge';
  iframe.allow = 'microphone; camera; autoplay; clipboard-write';
  iframe.style.width = '100%';
  iframe.style.height = '100%';
  iframe.style.border = '0';
  panel.appendChild(iframe);

  var proactiveBubble = document.createElement('div');
  proactiveBubble.style.display = 'none';
  proactiveBubble.style.maxWidth = '260px';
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

  function openWidget() {
    if (!iframe.src) {
      iframe.src = embedUrl;
    }
    isOpen = true;
    proactiveBubble.style.display = 'none';
    panel.style.display = 'block';
    launcher.textContent = 'Close ' + siteName;
  }

  function closeWidget() {
    isOpen = false;
    panel.style.display = 'none';
    launcher.textContent = 'Ask ' + siteName;
  }

  function toggleWidget() {
    if (isOpen) closeWidget();
    else openWidget();
  }

  launcher.addEventListener('click', toggleWidget);
  proactiveBubble.addEventListener('click', openWidget);

  window.addEventListener('message', function (ev) {
    if (ev.origin !== hostOrigin) return;
    if (ev.data && ev.data.type === 'maya:close') {
      closeWidget();
    }
  });

  function mount() {
    if (document.getElementById('sentaient-maya-embed-root')) return;
    container.appendChild(panel);
    container.appendChild(proactiveBubble);
    container.appendChild(launcher);
    document.body.appendChild(container);
    if (delaySec > 0 && delaySec < 60) {
      window.setTimeout(function () {
        if (!isOpen) proactiveBubble.style.display = 'block';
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
    updateConfig: function (nextCfg) {
      parsedConfig = Object.assign({}, parsedConfig, nextCfg || {});
      if (iframe.contentWindow) {
        iframe.contentWindow.postMessage({ type: 'maya:update-config', config: parsedConfig }, hostOrigin);
      }
    },
  };
})();
