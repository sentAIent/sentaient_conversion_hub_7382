import { describe, it, expect, beforeEach } from 'vitest';
import {
  ADMIN_INTEGRATION_CONNECTORS,
  buildGoogleCalendarUrl,
  buildIcsCalendarEvent,
  buildMailtoUrl,
  executeAdminIntegration,
  getConnectorsForMode,
  getOperationRiskLevel,
  validateSafeWebhookUrl,
} from '@/lib/admin-integrations';

describe('Maya Personal & Business Digital Admin Integrations Hub', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as Record<string, unknown>).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, String(v));
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
    };
  });

  it('registers all 15 Calendar, Email, Liquid Banking, and Business Software connectors and filters by workspace mode', () => {
    expect(ADMIN_INTEGRATION_CONNECTORS).toHaveLength(15);

    const personal = getConnectorsForMode('personal');
    const business = getConnectorsForMode('business');
    expect(business).toHaveLength(15);
    expect(personal.some((c) => c.id === 'google_calendar')).toBe(true);
    expect(personal.some((c) => c.id === 'gmail')).toBe(true);
    expect(personal.some((c) => c.id === 'liquid_banking')).toBe(true);
    expect(personal.some((c) => c.id === 'slack')).toBe(false);
    expect(business.some((c) => c.id === 'stripe_billing')).toBe(true);

    const serialized = JSON.stringify(ADMIN_INTEGRATION_CONNECTORS).toLowerCase();
    expect(serialized).not.toContain('cloveh2o');
  });

  it('classifies read, write, and financial_sensitive operation risk levels accurately', () => {
    expect(getOperationRiskLevel('google_calendar', 'list_events')).toBe('read');
    expect(getOperationRiskLevel('liquid_banking', 'get_accounts_and_balances')).toBe('read');
    expect(getOperationRiskLevel('gmail', 'send_email')).toBe('write');
    expect(getOperationRiskLevel('google_calendar', 'create_event')).toBe('write');
    expect(getOperationRiskLevel('slack', 'post_message')).toBe('write');
    expect(getOperationRiskLevel('webhook_automation', 'fire_webhook')).toBe('write');
    expect(getOperationRiskLevel('liquid_banking', 'reconcile_ledger')).toBe('financial_sensitive');
    expect(getOperationRiskLevel('liquid_banking', 'prepare_invoice_or_ap')).toBe('financial_sensitive');
  });

  it('enforces explicit human approval on write and financial_sensitive actions and produces artifacts on approval', async () => {
    const blockedEmail = await executeAdminIntegration({
      connectorId: 'gmail',
      operation: 'send_email',
      approved: false,
      params: { to: 'partner@firm.com', subject: 'Q4 Memo', body: 'Ready for review.' },
    });
    expect(blockedEmail.status).toBe('approval_required');
    expect(blockedEmail.riskLevel).toBe('write');
    expect(blockedEmail.artifacts?.mailtoUrl).toContain('mailto:partner%40firm.com');

    const blockedLedger = await executeAdminIntegration({
      connectorId: 'liquid_banking',
      operation: 'reconcile_ledger',
      approved: false,
      params: { amount: '12500', body: 'Close Q4 entries' },
    });
    expect(blockedLedger.status).toBe('approval_required');
    expect(blockedLedger.riskLevel).toBe('financial_sensitive');

    const approvedCalendar = await executeAdminIntegration({
      connectorId: 'google_calendar',
      operation: 'create_event',
      workspaceMode: 'business',
      approved: true,
      params: {
        title: 'Board Sync',
        startIso: '2026-12-10T17:00:00.000Z',
        endIso: '2026-12-10T17:30:00.000Z',
        to: 'exec@company.com',
      },
    });
    expect(approvedCalendar.ok).toBe(true);
    expect(approvedCalendar.artifacts?.icsContent).toContain('BEGIN:VCALENDAR');
    expect(approvedCalendar.artifacts?.icsContent).toContain('SUMMARY:Board Sync');
    expect(approvedCalendar.artifacts?.googleCalendarUrl).toContain('calendar.google.com/calendar/render');
  });

  it('builds valid RFC-5545 .ics events, Google Calendar links, and mailto URLs', () => {
    const ics = buildIcsCalendarEvent({
      title: 'Investor Review, Q4',
      startIso: '2026-12-12T15:00:00.000Z',
      endIso: '2026-12-12T16:00:00.000Z',
      description: 'Review Liquid metrics',
      location: 'Boardroom',
      attendees: ['cfo@company.com'],
    });
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('SUMMARY:Investor Review\\, Q4');
    expect(ics).toContain('ATTENDEE:mailto:cfo@company.com');
    expect(ics).toContain('END:VEVENT');
    expect(ics).toContain('END:VCALENDAR');

    const gUrl = buildGoogleCalendarUrl({ title: 'Team Sync', startIso: '2026-12-12T15:00:00.000Z' });
    expect(gUrl).toContain('action=TEMPLATE');
    expect(gUrl).toContain('Team+Sync');

    const mUrl = buildMailtoUrl({ to: 'ops@company.com', subject: 'Briefing', body: 'Hello' });
    expect(mUrl).toBe('mailto:ops%40company.com?subject=Briefing&body=Hello');
  });

  it('blocks private/SSRF webhook targets and accepts valid HTTPS automation hooks', () => {
    expect(validateSafeWebhookUrl('http://hooks.zapier.com/test').valid).toBe(false);
    expect(validateSafeWebhookUrl('https://localhost:3000/hook').valid).toBe(false);
    expect(validateSafeWebhookUrl('https://127.0.0.1/hook').valid).toBe(false);
    expect(validateSafeWebhookUrl('https://169.254.169.254/latest/meta-data').valid).toBe(false);
    expect(validateSafeWebhookUrl('https://10.0.0.5/hook').valid).toBe(false);
    expect(validateSafeWebhookUrl('https://192.168.1.25/hook').valid).toBe(false);
    expect(validateSafeWebhookUrl('https://hooks.zapier.com/hooks/catch/123456/abcdef').valid).toBe(true);
  });
});
