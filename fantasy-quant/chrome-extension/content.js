/**
 * FantasyQuant Chrome Extension Content Script
 *
 * Bridges FantasyQuant web application with DraftKings and FanDuel contest lobbies.
 * Stores exported CSV payloads in chrome.storage.local and populates contest file
 * upload inputs in DraftKings/FanDuel lobbies via DataTransfer.
 */

window.addEventListener('message', (event) => {
  if (event.data?.type === 'FQ_EXTENSION_PING') {
    window.postMessage({ type: 'FQ_EXTENSION_PONG', version: '1.0.0' }, '*');
  }

  if (event.data?.type === 'FQ_INJECT_DFS_LINEUPS') {
    const { platform, lineups, count, csvText } = event.data;
    if (typeof chrome !== 'undefined' && chrome.storage?.local && csvText) {
      chrome.storage.local.set({ fqPendingCsv: csvText, fqPendingPlatform: platform, fqPendingCount: count });
    }
    injectLineupsIntoLobby(platform, lineups, count, csvText);
  }
});

if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg?.type === 'FQ_INJECT_DFS_LINEUPS') {
      chrome.storage?.local?.get(['fqPendingCsv', 'fqPendingCount'], (res) => {
        injectLineupsIntoLobby(msg.platform, msg.lineups, res?.fqPendingCount || msg.count, res?.fqPendingCsv);
      });
    }
  });
}

if (document.documentElement) {
  document.documentElement.setAttribute('data-fantasyquant-extension', 'installed');
}

function injectLineupsIntoLobby(platform, lineups, count = 20, csvText = '') {
  const isDfsSite =
    window.location.hostname.includes('draftkings.com') ||
    window.location.hostname.includes('fanduel.com');

  let injectedIntoInput = false;

  if (isDfsSite && csvText) {
    // Locate DraftKings / FanDuel CSV bulk upload <input type="file">
    const fileInput = document.querySelector('input[type="file"][accept*="csv"], input[type="file"]');
    if (fileInput) {
      try {
        const dt = new DataTransfer();
        const file = new File([csvText], `fantasyquant_${platform}_${count}.csv`, { type: 'text/csv' });
        dt.items.add(file);
        fileInput.files = dt.files;
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));
        injectedIntoInput = true;
      } catch {
        injectedIntoInput = false;
      }
    }
  }

  const banner = document.createElement('div');
  banner.id = 'fq-injector-banner';
  banner.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 999999;
    background: #0f172a;
    color: #f8fafc;
    border: 1px solid #10b981;
    border-radius: 12px;
    padding: 14px 20px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 13px;
    font-weight: bold;
    box-shadow: 0 10px 25px rgba(0,0,0,0.5);
    display: flex;
    align-items: center;
    gap: 10px;
    transition: all 0.3s ease;
  `;

  const statusMsg = injectedIntoInput
    ? `FantasyQuant: ${count} Lineups Attached to ${platform.toUpperCase()} Uploader!`
    : `FantasyQuant: ${lineups?.length || count} Lineups Ready for ${platform.toUpperCase()} Lobby`;

  banner.innerHTML = `
    <span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:#10b981;"></span>
    <span>${statusMsg}</span>
  `;

  document.body.appendChild(banner);

  setTimeout(() => {
    banner.style.opacity = '0';
    setTimeout(() => banner.remove(), 400);
  }, 4000);
}
