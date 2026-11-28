import toast from 'react-hot-toast';

export interface WebhookConfig {
    slackWebhookUrl: string;
    teamsWebhookUrl: string;
    notifyOnAudit: boolean;
    notifyOnTrick: boolean;
    notifyOnDeadline: boolean;
    notifyOnEscrow: boolean;
}

const STORAGE_KEY = 'legaleagle_webhook_config';

const DEFAULT_CONFIG: WebhookConfig = {
    slackWebhookUrl: '',
    teamsWebhookUrl: '',
    notifyOnAudit: true,
    notifyOnTrick: true,
    notifyOnDeadline: true,
    notifyOnEscrow: true
};

export function getWebhookConfig(): WebhookConfig {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return DEFAULT_CONFIG;
        return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
    } catch {
        return DEFAULT_CONFIG;
    }
}

export function saveWebhookConfig(config: WebhookConfig): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch (err) {
        console.error('Failed to save webhook config', err);
    }
}

/**
 * Dispatches a Slack notification with Block Kit formatting.
 */
export async function sendSlackWebhook(url: string, payload: any): Promise<boolean> {
    if (!url || !url.startsWith('https://hooks.slack.com/')) {
        return false;
    }

    try {
        await fetch(url, {
            method: 'POST',
            mode: 'no-cors', // Standard browser fetch to Slack webhooks requires no-cors
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });
        return true;
    } catch (err) {
        console.error('Slack webhook dispatch failed', err);
        return false;
    }
}

/**
 * Dispatches a Microsoft Teams notification with Adaptive Card / MessageCard formatting.
 */
export async function sendTeamsWebhook(url: string, payload: any): Promise<boolean> {
    if (!url || !url.startsWith('https://')) {
        return false;
    }

    try {
        await fetch(url, {
            method: 'POST',
            mode: 'no-cors',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });
        return true;
    } catch (err) {
        console.error('Teams webhook dispatch failed', err);
        return false;
    }
}

/**
 * Sends a contract audit summary alert to configured Slack/Teams channels.
 */
export async function notifyContractAudited(
    contractTitle: string,
    score: number,
    criticalCount: number,
    totalCount: number
) {
    const config = getWebhookConfig();
    if (!config.notifyOnAudit) return;

    const statusEmoji = score >= 90 ? '🟢' : score >= 70 ? '🟡' : '🔴';
    const statusText = score >= 90 ? 'Low Risk (Robust)' : score >= 70 ? 'Moderate Risk' : 'High Risk (Danger)';

    // Slack Block Kit
    if (config.slackWebhookUrl) {
        const slackPayload = {
            text: `${statusEmoji} Legal Eagle Audit: *${contractTitle}* (${score}/100)`,
            blocks: [
                {
                    type: 'header',
                    text: {
                        type: 'plain_text',
                        text: `🦅 Legal Eagle Audit Complete`
                    }
                },
                {
                    type: 'section',
                    fields: [
                        { type: 'mrkdwn', text: `*Document:*\n${contractTitle}` },
                        { type: 'mrkdwn', text: `*Enforceability Score:*\n${statusEmoji} ${score}/100 (${statusText})` },
                        { type: 'mrkdwn', text: `*Critical Traps:*\n${criticalCount}` },
                        { type: 'mrkdwn', text: `*Total Flags:*\n${totalCount}` }
                    ]
                },
                {
                    type: 'context',
                    elements: [
                        {
                            type: 'mrkdwn',
                            text: `Audited with Legal Eagle AI • <https://legaleagle.io|Open Dashboard>`
                        }
                    ]
                }
            ]
        };
        await sendSlackWebhook(config.slackWebhookUrl, slackPayload);
    }

    // Teams MessageCard
    if (config.teamsWebhookUrl) {
        const teamsPayload = {
            '@type': 'MessageCard',
            '@context': 'http://schema.org/extensions',
            themeColor: score >= 90 ? '00FF00' : score >= 70 ? 'FFA500' : 'FF0000',
            summary: `Legal Eagle Audit: ${contractTitle}`,
            sections: [
                {
                    activityTitle: `🦅 Legal Eagle Audit: ${contractTitle}`,
                    activitySubtitle: `Score: ${score}/100 • ${statusText}`,
                    facts: [
                        { name: 'Critical Traps:', value: String(criticalCount) },
                        { name: 'Total Issues Found:', value: String(totalCount) }
                    ],
                    markdown: true
                }
            ]
        };
        await sendTeamsWebhook(config.teamsWebhookUrl, teamsPayload);
    }
}

/**
 * Sends an URGENT Stealth Trick alert when counterparty sneak edits are found.
 */
export async function notifyStealthTrickDetected(
    contractTitle: string,
    trickCategory: string,
    sneakDescription: string
) {
    const config = getWebhookConfig();
    if (!config.notifyOnTrick) return;

    if (config.slackWebhookUrl) {
        const slackPayload = {
            text: `🚨 URGENT: Stealth Trick Detected in *${contractTitle}*`,
            blocks: [
                {
                    type: 'header',
                    text: {
                        type: 'plain_text',
                        text: `🚨 Counterparty Trick Detected`
                    }
                },
                {
                    type: 'section',
                    text: {
                        type: 'mrkdwn',
                        text: `*Document:* ${contractTitle}\n*Category:* ${trickCategory}\n*Details:* ${sneakDescription}`
                    }
                }
            ]
        };
        await sendSlackWebhook(config.slackWebhookUrl, slackPayload);
    }
}

/**
 * Test alert dispatcher
 */
export async function sendTestNotification(platform: 'slack' | 'teams', url: string): Promise<void> {
    if (!url.trim()) {
        toast.error(`Please enter a valid ${platform === 'slack' ? 'Slack' : 'Teams'} webhook URL.`);
        return;
    }

    toast.loading(`Sending test notification to ${platform === 'slack' ? 'Slack' : 'Teams'}...`, { id: 'test-webhook' });
    
    let ok = false;
    if (platform === 'slack') {
        ok = await sendSlackWebhook(url, {
            text: '🦅 Legal Eagle AI Webhook Connected! Real-time contract alerts, sneak-clause detection, and deadline notices are active.'
        });
    } else {
        ok = await sendTeamsWebhook(url, {
            '@type': 'MessageCard',
            '@context': 'http://schema.org/extensions',
            themeColor: '0078D7',
            summary: 'Legal Eagle Connected',
            sections: [
                {
                    activityTitle: '🦅 Legal Eagle Teams Webhook Connected',
                    activitySubtitle: 'Real-time contract audit alerts and trick detection active.'
                }
            ]
        });
    }

    if (ok) {
        toast.success(`Test alert dispatched to ${platform === 'slack' ? 'Slack' : 'Teams'}!`, { id: 'test-webhook' });
    } else {
        toast.error(`Failed to dispatch alert. Please verify webhook URL.`, { id: 'test-webhook' });
    }
}
