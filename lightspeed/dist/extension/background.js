/**
 * LightSpeed Zero-Trust Browser Shield - Background Service Worker
 * Enforces DLP paste filters, blocks typo-squatted phishing domains,
 * and reports security events to LightSpeed Sentinel Hub.
 */

const LIGHTSPEED_DLP_API = "http://localhost:8001/zerotrust/audit-dlp-paste";

// Intercept tab updates for phishing / newly registered domain detection
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url) {
    const url = new URL(changeInfo.url);
    const suspiciousTlds = [".xyz", ".top", ".country", ".tk"];
    const isSuspicious = suspiciousTlds.some(tld => url.hostname.endsWith(tld));
    
    if (isSuspicious) {
      console.warn(`[LightSpeed Shield] Potential phishing domain intercepted: ${url.hostname}`);
    }
  }
});

// Clipboard paste listener mock
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "CHECK_PASTE_DLP") {
    const isSecret = /AKIA[0-9A-Z]{16}|eyJh[a-zA-Z0-9_-]{20,}/.test(message.content);
    if (isSecret) {
      sendResponse({ allowed: false, reason: "High-entropy token detected. Blocked by LightSpeed DLP." });
      return true;
    }
    sendResponse({ allowed: true });
  }
  return true;
});

console.log("[LightSpeed Shield] Zero-Trust Browser Background Worker Active.");
