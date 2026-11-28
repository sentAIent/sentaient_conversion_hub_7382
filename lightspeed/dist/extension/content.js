/**
 * LightSpeed Zero-Trust Enterprise Browser Shield - Content Script
 * Intercepts DOM paste events to prevent credential leaks, API token exposure,
 * and high-entropy secret dissemination to external web applications.
 *
 * Core Value Metric: 80% of all cloud breaches stem from excessive IAM permissions or manual ClickOps changes.
 */

(function () {
  const SECRET_PATTERNS = [
    { name: "AWS Access Key", regex: /AKIA[0-9A-Z]{16}/ },
    { name: "GitHub Personal Access Token", regex: /ghp_[a-zA-Z0-9]{36}/ },
    { name: "JSON Web Token (JWT)", regex: /eyJh[a-zA-Z0-9_-]{20,}\.eyJh[a-zA-Z0-9_-]{20,}\.[a-zA-Z0-9_-]{20,}/ },
    { name: "Private RSA/EC Key", regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
    { name: "Generic High-Entropy API Key", regex: /(?:api[_-]?key|secret[_-]?token)[\s:=]+['"]?([a-zA-Z0-9-_]{32,})['"]?/i }
  ];

  function showBlockNotification(secretType) {
    const existing = document.getElementById("lightspeed-dlp-toast");
    if (existing) existing.remove();

    const toast = document.createElement("div");
    toast.id = "lightspeed-dlp-toast";
    toast.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 2147483647;
      background: #0f172a;
      border: 1px solid #ef4444;
      box-shadow: 0 10px 25px -5px rgba(239, 68, 68, 0.4);
      color: #f8fafc;
      padding: 16px 20px;
      border-radius: 8px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 13px;
      max-width: 420px;
      line-height: 1.5;
      animation: lightspeedFadeIn 0.25s ease-out;
    `;

    toast.innerHTML = `
      <div style="display: flex; align-items: flex-start; gap: 12px;">
        <span style="color: #ef4444; font-size: 20px;">🛡️</span>
        <div>
          <div style="font-weight: 700; color: #fca5a5; font-size: 14px; margin-bottom: 4px;">
            LightSpeed Zero-Trust Shield: Clipboard DLP Block
          </div>
          <div style="color: #cbd5e1; margin-bottom: 8px;">
            Detected high-risk credential (<strong>${secretType}</strong>). Paste operation prevented.
          </div>
          <div style="font-size: 11px; color: #94a3b8; border-top: 1px solid #334155; padding-top: 6px;">
            <em>80% of all cloud breaches stem from excessive IAM permissions or manual ClickOps changes.</em>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(toast);

    setTimeout(() => {
      if (toast.parentNode) {
        toast.style.opacity = "0";
        toast.style.transition = "opacity 0.5s ease";
        setTimeout(() => toast.remove(), 500);
      }
    }, 6000);
  }

  document.addEventListener("paste", function (e) {
    const text = (e.clipboardData || window.clipboardData)?.getData("text");
    if (!text) return;

    for (const pattern of SECRET_PATTERNS) {
      if (pattern.regex.test(text)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        showBlockNotification(pattern.name);

        if (typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
          chrome.runtime.sendMessage({
            type: "CHECK_PASTE_DLP",
            content: text,
            detectedType: pattern.name,
            url: window.location.href,
            timestamp: new Date().toISOString()
          }, function (response) {
            if (chrome.runtime.lastError) {
              // Service worker waking or unhandled
            }
          });
        }
        return false;
      }
    }
  }, true);

  console.log("[LightSpeed Shield] Zero-Trust DLP Content Script Active.");
})();
