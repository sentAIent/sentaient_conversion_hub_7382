document.getElementById('inject-btn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab) {
    chrome.tabs.sendMessage(tab.id, {
      type: 'FQ_INJECT_DFS_LINEUPS',
      platform: tab.url.includes('fanduel.com') ? 'fanduel' : 'draftkings',
      count: 20,
    });
  }
});
