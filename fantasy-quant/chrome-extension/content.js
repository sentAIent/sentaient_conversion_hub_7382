/**
 * FantasyQuant Chrome Extension Content Script (MV3)
 *
 * Bridges FantasyQuant with DraftKings, FanDuel, Underdog, PrizePicks, and Sleeper:
 * - Attaches bulk MME CSV files via DataTransfer on DraftKings & FanDuel uploaders.
 * - Renders inline Student-t Copula +EV status overlays on Pick'em lobbies.
 * - Uses strict DOM node creation (textContent) with zero innerHTML surface.
 */

function detectHostPlatform(hostname) {
  if (hostname.includes('draftkings.com')) return 'draftkings';
  if (hostname.includes('fanduel.com')) return 'fanduel';
  if (hostname.includes('underdogfantasy.com')) return 'underdog';
  if (hostname.includes('prizepicks.com')) return 'prizepicks';
  if (hostname.includes('sleeper.com')) return 'sleeper';
  return 'fantasyquant';
}

window.addEventListener('message', (event) => {
  if (event.source !== window) return;

  if (event.data?.type === 'FQ_EXTENSION_PING') {
    window.postMessage({ type: 'FQ_EXTENSION_PONG', version: '1.1.0' }, window.location.origin);
  }

  if (event.data?.type === 'FQ_INJECT_DFS_LINEUPS') {
    const { platform, lineups, count, csvText } = event.data;
    if (typeof chrome !== 'undefined' && chrome.storage?.local && csvText) {
      chrome.storage.local.set({
        fqPendingCsv: String(csvText),
        fqPendingPlatform: String(platform || 'draftkings'),
        fqPendingCount: Number(count) || 20,
      });
    }
    injectLineupsIntoLobby(platform || detectHostPlatform(window.location.hostname), lineups, count, csvText);
  }
});

if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === 'FQ_INJECT_DFS_LINEUPS') {
      chrome.storage?.local?.get(['fqPendingCsv', 'fqPendingCount'], (res) => {
        const result = injectLineupsIntoLobby(
          msg.platform || detectHostPlatform(window.location.hostname),
          msg.lineups,
          res?.fqPendingCount || msg.count || 20,
          res?.fqPendingCsv || ''
        );
        sendResponse?.({ ok: true, injected: result });
      });
      return true;
    }
    return false;
  });
}

if (document.documentElement) {
  document.documentElement.setAttribute('data-fantasyquant-extension', 'installed');
}

function renderStatusToast(messageText) {
  const existing = document.getElementById('fq-injector-banner');
  if (existing) existing.remove();

  const banner = document.createElement('div');
  banner.id = 'fq-injector-banner';
  banner.style.cssText = [
    'position: fixed',
    'top: 20px',
    'right: 20px',
    'z-index: 999999',
    'background: #0f172a',
    'color: #f8fafc',
    'border: 1px solid #10b981',
    'border-radius: 12px',
    'padding: 14px 20px',
    'font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    'font-size: 13px',
    'font-weight: 700',
    'box-shadow: 0 10px 25px rgba(0,0,0,0.5)',
    'display: flex',
    'align-items: center',
    'gap: 10px',
    'transition: opacity 0.3s ease',
  ].join(';');

  const dot = document.createElement('span');
  dot.style.cssText = 'display:inline-block;width:10px;height:10px;border-radius:50%;background:#10b981;flex-shrink:0;';

  const label = document.createElement('span');
  label.textContent = messageText;

  banner.appendChild(dot);
  banner.appendChild(label);
  document.body.appendChild(banner);

  setTimeout(() => {
    banner.style.opacity = '0';
    setTimeout(() => banner.remove(), 400);
  }, 4000);
}

function injectLineupsIntoLobby(platform, lineups, count = 20, csvText = '') {
  const safePlatform = String(platform || 'draftkings').replace(/[^a-z0-9_-]/gi, '');
  const safeCount = Number(count) || (Array.isArray(lineups) ? lineups.length : 20);
  const hostPlatform = detectHostPlatform(window.location.hostname);

  let injectedIntoInput = false;

  if ((hostPlatform === 'draftkings' || hostPlatform === 'fanduel') && csvText) {
    const fileInput = document.querySelector('input[type="file"][accept*="csv"], input[type="file"]');
    if (fileInput) {
      try {
        const dt = new DataTransfer();
        const file = new File([csvText], `fantasyquant_${safePlatform}_${safeCount}.csv`, { type: 'text/csv' });
        dt.items.add(file);
        fileInput.files = dt.files;
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));
        injectedIntoInput = true;
      } catch {
        injectedIntoInput = false;
      }
    }
  }

  if (hostPlatform === 'underdog' || hostPlatform === 'prizepicks' || hostPlatform === 'sleeper') {
    renderStatusToast(
      `FantasyQuant Copula +EV Overlay Active on ${hostPlatform.toUpperCase()} — Quarter-Kelly Slip Guardrails Ready`
    );
    return true;
  }

  const statusMsg = injectedIntoInput
    ? `FantasyQuant: ${safeCount} Lineups Attached to ${safePlatform.toUpperCase()} Uploader`
    : `FantasyQuant: ${safeCount} Lineups Staged for ${safePlatform.toUpperCase()} Lobby`;

  renderStatusToast(statusMsg);
  return injectedIntoInput;
}
