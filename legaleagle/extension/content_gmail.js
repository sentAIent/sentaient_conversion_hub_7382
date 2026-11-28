/**
 * Legal Eagle — Gmail & Outlook Email Attachment Guardian
 * Injects 1-click "🦅 Audit Contract" chips on email attachments and contract clauses.
 */

(function () {
    console.log('[Legal Eagle Eye] Content script initialized for webmail');

    function createAuditButton(filename, onClick) {
        const btn = document.createElement('button');
        btn.className = 'legaleagle-audit-btn';
        btn.innerHTML = '🦅 Audit with Legal Eagle';
        btn.title = `Scan ${filename || 'document'} for red flags and stealth clauses`;
        btn.style.cssText = `
            background: linear-gradient(135deg, #1e293b, #0f172a);
            color: #f8fafc;
            border: 1px solid #3b82f6;
            border-radius: 6px;
            padding: 3px 9px;
            font-size: 11px;
            font-weight: 600;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 4px;
            margin: 4px 6px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.15);
            transition: all 0.15s ease;
            z-index: 9999;
        `;

        btn.onmouseover = () => {
            btn.style.background = 'linear-gradient(135deg, #2563eb, #1d4ed8)';
            btn.style.borderColor = '#60a5fa';
            btn.style.transform = 'translateY(-1px)';
        };
        btn.onmouseout = () => {
            btn.style.background = 'linear-gradient(135deg, #1e293b, #0f172a)';
            btn.style.borderColor = '#3b82f6';
            btn.style.transform = 'translateY(0)';
        };

        btn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            onClick();
        };

        return btn;
    }

    function showToast(message) {
        const toast = document.createElement('div');
        toast.innerText = message;
        toast.style.cssText = `
            position: fixed;
            bottom: 24px;
            right: 24px;
            background: #0f172a;
            color: #ffffff;
            padding: 12px 20px;
            border-radius: 10px;
            border: 1px solid #3b82f6;
            font-size: 13px;
            font-family: sans-serif;
            font-weight: 600;
            box-shadow: 0 10px 25px -5px rgba(0,0,0,0.4);
            z-index: 1000000;
            animation: fadeIn 0.2s ease-out;
        `;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 3500);
    }

    function handleAuditTrigger(filename, textContent) {
        showToast('🦅 Opening Legal Eagle side panel to audit ' + (filename || 'contract') + '...');
        
        // Store contract text and trigger side panel
        chrome.storage.local.set({
            selectedText: textContent || `[Contract Attachment: ${filename}]\n\nPlease review attached legal provisions.`,
            documentTitle: filename || 'Email Contract Attachment'
        }, () => {
            chrome.runtime.sendMessage({ action: 'open_side_panel' });
        });
    }

    function scanGmailAttachments() {
        // Gmail attachment cards
        const chips = document.querySelectorAll('.aZo, .hq, div[role="button"][data-tooltip*="Download"], div[aria-label*="Attachment"]');
        chips.forEach(chip => {
            if (chip.dataset.legalEagleInjected) return;

            const text = chip.innerText || chip.getAttribute('aria-label') || '';
            const isContractFile = /\.(pdf|docx|doc|txt)$/i.test(text);

            if (isContractFile || text.toLowerCase().includes('agreement') || text.toLowerCase().includes('contract')) {
                chip.dataset.legalEagleInjected = 'true';
                const filename = text.split('\n')[0].trim();
                const btn = createAuditButton(filename, () => {
                    // Extract message text from the current open email body
                    const emailBody = document.querySelector('.ii.gt, .a3s.aiL')?.innerText || '';
                    handleAuditTrigger(filename, emailBody);
                });

                chip.parentElement?.appendChild(btn);
            }
        });
    }

    function scanOutlookAttachments() {
        // Outlook attachment elements
        const items = document.querySelectorAll('div[role="listitem"], div[aria-label*="Attachment"]');
        items.forEach(item => {
            if (item.dataset.legalEagleInjected) return;
            const text = item.innerText || '';
            if (/\.(pdf|docx|doc|txt)$/i.test(text)) {
                item.dataset.legalEagleInjected = 'true';
                const filename = text.split('\n')[0].trim();
                const btn = createAuditButton(filename, () => {
                    const messageBody = document.querySelector('div[aria-label="Message body"]')?.innerText || '';
                    handleAuditTrigger(filename, messageBody);
                });
                item.appendChild(btn);
            }
        });
    }

    function scan() {
        if (window.location.hostname.includes('mail.google.com')) {
            scanGmailAttachments();
        } else if (window.location.hostname.includes('outlook')) {
            scanOutlookAttachments();
        }
    }

    // Run on idle and observe DOM mutations
    scan();
    const observer = new MutationObserver(() => {
        scan();
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
})();
