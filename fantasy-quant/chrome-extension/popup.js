function resolvePlatformFromUrl(urlString) {
  const url = String(urlString || '').toLowerCase();
  if (url.includes('fanduel.com')) return 'fanduel';
  if (url.includes('draftkings.com')) return 'draftkings';
  if (url.includes('underdogfantasy.com')) return 'underdog';
  if (url.includes('prizepicks.com')) return 'prizepicks';
  if (url.includes('sleeper.com')) return 'sleeper';
  return 'fantasyquant';
}

document.addEventListener('DOMContentLoaded', async () => {
  const hostEl = document.getElementById('detected-host');
  const badgeEl = document.getElementById('status-badge');
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const platform = resolvePlatformFromUrl(tab?.url);

  if (hostEl) {
    hostEl.textContent = `Active Platform: ${platform.toUpperCase()}`;
  }

  document.getElementById('inject-btn')?.addEventListener('click', () => {
    if (!tab?.id) return;
    chrome.tabs.sendMessage(
      tab.id,
      {
        type: 'FQ_INJECT_DFS_LINEUPS',
        platform,
        count: 20,
      },
      () => {
        if (badgeEl) badgeEl.textContent = 'INJECTED';
      }
    );
  });
});
