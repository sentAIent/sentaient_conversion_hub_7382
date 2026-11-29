/**
 * Contract Obligation & Calendar Synchronization Service
 * Extracts dates, milestones, and notice deadlines and exports to RFC 5545 .ics / Google Calendar.
 */

import { saveAs } from 'file-saver';

export interface ContractObligation {
    id: string;
    title: string;
    date: Date;
    type: 'RENEWAL_DEADLINE' | 'PAYMENT_DUE' | 'MILESTONE' | 'EXPIRATION' | 'NOTICE_PERIOD';
    description: string;
    actionRequired: string;
    reminderDays: number[];
}

/**
 * Extracts key dates and deadlines from contract text or recommendations.
 */
export function extractContractObligations(contractText: string): ContractObligation[] {
    const obligations: ContractObligation[] = [];
    const now = new Date();

    // 1. Look for explicit date formats (e.g., "January 15, 2027", "2027-06-30", "12/31/2026")
    const dateRegex = /(?:commence(?:s)?\s+on|effective\s+as\s+of|terminat(?:es|ion)\s+on|due\s+on|prior\s+to)\s+([A-Z][a-z]+ \d{1,2}, \d{4}|\d{1,2}\/\d{1,2}\/\d{4})/gi;
    let match;
    let count = 0;

    while ((match = dateRegex.exec(contractText)) !== null && count < 6) {
        const parsed = new Date(match[1]);
        if (!isNaN(parsed.getTime())) {
            obligations.push({
                id: `ob-date-${count}`,
                title: `Contract Milestone: ${match[0].slice(0, 30)}...`,
                date: parsed,
                type: 'MILESTONE',
                description: `Extracted date from contract text: "${match[0]}"`,
                actionRequired: 'Verify contract milestone compliance.',
                reminderDays: [30, 14, 7]
            });
            count++;
        }
    }

    // 2. Check for Automatic Renewal Notice Deadlines (e.g., "60 days prior written notice")
    const noticeMatch = contractText.match(/(\d+)\s*(?:days?|calendar days?)\s*(?:prior\s*)?(?:written\s*)?notice/i);
    const noticeDays = noticeMatch ? parseInt(noticeMatch[1], 10) : 30;

    // Projected 1-year renewal deadline
    const renewalDate = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
    const optOutDeadline = new Date(renewalDate.getTime() - noticeDays * 24 * 60 * 60 * 1000);

    obligations.push({
        id: 'ob-renewal-cutoff',
        title: `Auto-Renewal Cancellation Deadline (${noticeDays}d Notice Cutoff)`,
        date: optOutDeadline,
        type: 'RENEWAL_DEADLINE',
        description: `Must give at least ${noticeDays} days advance written notice to prevent automatic contract renewal.`,
        actionRequired: `Send formal termination notice before this date to prevent lock-in.`,
        reminderDays: [60, 30, 14, 7]
    });

    // 3. Projected 1-Year Expiration / Review Date
    obligations.push({
        id: 'ob-annual-review',
        title: 'Annual Contract Performance Review & Expiration',
        date: renewalDate,
        type: 'EXPIRATION',
        description: 'End of primary term. Review performance metrics and renegotiate terms.',
        actionRequired: 'Conduct annual audit and renegotiation.',
        reminderDays: [45, 15]
    });

    return obligations;
}

/**
 * Formats a Date object to RFC 5545 iCalendar UTC string (e.g., "20261130T090000Z")
 */
function formatDateToICS(d: Date): string {
    return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

/**
 * Generates an RFC 5545 compliant .ics file string.
 */
export function generateICS(obligation: ContractObligation, contractTitle = 'Commercial Contract'): string {
    const startDate = formatDateToICS(obligation.date);
    const endDate = formatDateToICS(new Date(obligation.date.getTime() + 60 * 60 * 1000)); // 1 hour duration
    const now = formatDateToICS(new Date());

    return [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Legal Eagle//Contract Obligations Calendar//EN',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'BEGIN:VEVENT',
        `UID:${obligation.id}-${Date.now()}@legaleagle.sentaient.com`,
        `DTSTAMP:${now}`,
        `DTSTART:${startDate}`,
        `DTEND:${endDate}`,
        `SUMMARY:Legal Eagle: ${obligation.title}`,
        `DESCRIPTION:${obligation.description}\\n\\nAction Required: ${obligation.actionRequired}\\nContract: ${contractTitle}`,
        `LOCATION:Contract Administration`,
        'STATUS:CONFIRMED',
        'BEGIN:VALARM',
        'TRIGGER:-P30D',
        'ACTION:DISPLAY',
        `DESCRIPTION:Reminder: 30 days until ${obligation.title}`,
        'END:VALARM',
        'BEGIN:VALARM',
        'TRIGGER:-P7D',
        'ACTION:DISPLAY',
        `DESCRIPTION:Urgent Reminder: 7 days until ${obligation.title}`,
        'END:VALARM',
        'END:VEVENT',
        'END:VCALENDAR'
    ].join('\r\n');
}

/**
 * Downloads .ics file to user's device for 1-click import into Apple Calendar, Outlook, or Thunderbird.
 */
export function downloadICS(obligation: ContractObligation, contractTitle = 'Contract'): void {
    const icsContent = generateICS(obligation, contractTitle);
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    saveAs(blob, `LegalEagle_Deadline_${obligation.id}.ics`);
}

/**
 * Generates direct Google Calendar Quick-Add Web URL.
 */
export function getGoogleCalendarUrl(obligation: ContractObligation, contractTitle = 'Contract'): string {
    const start = formatDateToICS(obligation.date);
    const end = formatDateToICS(new Date(obligation.date.getTime() + 60 * 60 * 1000));
    const title = encodeURIComponent(`Legal Eagle: ${obligation.title}`);
    const details = encodeURIComponent(`${obligation.description}\n\nAction Required: ${obligation.actionRequired}\nContract: ${contractTitle}`);

    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${end}&details=${details}&add=alert`;
}
