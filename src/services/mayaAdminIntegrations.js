/**
 * Shared Website Digital Admin Integrations Client
 * Unifies Calendars (Google, Microsoft 365, Apple iCloud .ics, Calendly),
 * Email (Gmail, Outlook, Resend/SendGrid), Banking & Finance via Liquid (Plaid, Ledger, Treasury, Stripe),
 * and Business Software (Slack, HubSpot, Notion, Linear, Documenso, Webhooks).
 * Shares localStorage keys with Maya Studio (/maya) so connections stay synced.
 */

import { getAuthHeaders } from '../utils/authToken';

const MODE_STORAGE_KEY = 'maya_admin_workspace_mode_v1';
const CONNECTOR_STORAGE_KEY = 'maya_admin_connectors_v1';
const AUDIT_STORAGE_KEY = 'maya_admin_integration_audit_v1';
const MAX_AUDIT_ENTRIES = 50;

export const ADMIN_INTEGRATION_CONNECTORS = [
  {
    id: 'google_calendar',
    name: 'Google Calendar',
    category: 'calendar',
    modes: ['personal', 'business'],
    description: 'Read upcoming meetings, find open time slots, and create Google Calendar invites + .ics files.',
    operations: [
      { id: 'list_events', label: 'List Upcoming Events', riskLevel: 'read', description: 'Read upcoming calendar schedule' },
      { id: 'find_free_slots', label: 'Find Open Time Slots', riskLevel: 'read', description: 'Locate open windows for scheduling' },
      { id: 'create_event', label: 'Create Calendar Event', riskLevel: 'write', description: 'Create live Google Calendar invite + .ics' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Google Email / Calendar', placeholder: 'alex@company.com' },
      { key: 'accessToken', label: 'OAuth Access Token', placeholder: 'ya29.... (or server GOOGLE_CALENDAR_ACCESS_TOKEN)', secret: true },
    ],
  },
  {
    id: 'microsoft_calendar',
    name: 'Microsoft Outlook / 365 Calendar',
    category: 'calendar',
    modes: ['personal', 'business'],
    description: 'Check Microsoft Graph calendar availability and schedule Outlook/Teams meetings.',
    operations: [
      { id: 'list_events', label: 'List Calendar View', riskLevel: 'read', description: 'Read Outlook/M365 events' },
      { id: 'find_free_slots', label: 'Check Availability', riskLevel: 'read', description: 'Find open slots in Outlook' },
      { id: 'create_event', label: 'Book Outlook Event', riskLevel: 'write', description: 'Create Microsoft 365 meeting + .ics' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Microsoft 365 Account', placeholder: 'exec@enterprise.com' },
      { key: 'accessToken', label: 'MS Graph Token', placeholder: 'Bearer token (or server MS_GRAPH_ACCESS_TOKEN)', secret: true },
    ],
  },
  {
    id: 'apple_caldav',
    name: 'Apple iCloud / CalDAV',
    category: 'calendar',
    modes: ['personal', 'business'],
    description: 'Universal RFC-5545 .ics invite builder for Apple Calendar on macOS & iOS.',
    operations: [
      { id: 'create_event', label: 'Generate Apple .ICS Invite', riskLevel: 'write', description: 'Create downloadable RFC-5545 .ics invite' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Apple ID / CalDAV Label', placeholder: 'name@icloud.com' },
    ],
  },
  {
    id: 'calendly',
    name: 'Calendly Scheduling',
    category: 'calendar',
    modes: ['personal', 'business'],
    description: 'Share booking links, retrieve scheduled calls, and coordinate external meetings.',
    operations: [
      { id: 'list_events', label: 'Check Scheduled Calls', riskLevel: 'read', description: 'Read scheduled Calendly events' },
      { id: 'create_event', label: 'Prepare Booking Invite', riskLevel: 'write', description: 'Prepare calendar invite + booking link' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Calendly Booking URL', placeholder: 'https://calendly.com/your-team/30min' },
      { key: 'accessToken', label: 'Calendly PAT (Optional)', placeholder: 'Personal Access Token', secret: true },
    ],
  },
  {
    id: 'gmail',
    name: 'Gmail Workspace',
    category: 'email',
    modes: ['personal', 'business'],
    description: 'Triage inbox threads, compose executive drafts, and send Gmail messages with approval.',
    operations: [
      { id: 'list_messages', label: 'Triage Inbox Threads', riskLevel: 'read', description: 'Fetch recent Gmail messages' },
      { id: 'draft_email', label: 'Draft Executive Reply', riskLevel: 'read', description: 'Prepare email draft + mailto link' },
      { id: 'send_email', label: 'Send Email via Gmail', riskLevel: 'write', description: 'Send email live via Gmail API' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Gmail Address', placeholder: 'you@gmail.com' },
      { key: 'accessToken', label: 'Gmail OAuth Token', placeholder: 'ya29.... (or server GMAIL_ACCESS_TOKEN)', secret: true },
    ],
  },
  {
    id: 'outlook_mail',
    name: 'Microsoft Outlook Mail',
    category: 'email',
    modes: ['personal', 'business'],
    description: 'Read Microsoft 365 inbox items and dispatch approved business emails via MS Graph.',
    operations: [
      { id: 'list_messages', label: 'Read Outlook Inbox', riskLevel: 'read', description: 'Fetch recent M365 messages' },
      { id: 'draft_email', label: 'Draft Outlook Email', riskLevel: 'read', description: 'Prepare email draft + mailto link' },
      { id: 'send_email', label: 'Send via Outlook Graph', riskLevel: 'write', description: 'Send email live via MS Graph' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Outlook Email', placeholder: 'team@company.com' },
      { key: 'accessToken', label: 'MS Graph Token', placeholder: 'Bearer token (or server MS_GRAPH_ACCESS_TOKEN)', secret: true },
    ],
  },
  {
    id: 'transactional_email',
    name: 'Resend / SendGrid Executive Dispatch',
    category: 'email',
    modes: ['business'],
    description: 'Send verified company briefings, client follow-ups, and automated admin notifications.',
    operations: [
      { id: 'draft_email', label: 'Draft Executive Brief', riskLevel: 'read', description: 'Preview transactional email before sending' },
      { id: 'send_email', label: 'Dispatch via Resend/SendGrid', riskLevel: 'write', description: 'Send approved transactional email live' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Sender Identity', placeholder: 'Concierge <admin@yourdomain.com>' },
      { key: 'apiKey', label: 'Resend / SendGrid Key (Optional)', placeholder: 're_... or SG....', secret: true },
    ],
  },
  {
    id: 'liquid_banking',
    name: 'Liquid Banking & Plaid Connect',
    category: 'banking_finance',
    modes: ['personal', 'business'],
    description: 'Connect checking, savings, brokerage & institutional bank accounts via sentAIent Liquid (Plaid, GAAP Ledger, Treasury, AP/AR & Tax).',
    liquidRoute: '/liquid/banking',
    operations: [
      { id: 'create_plaid_link_token', label: 'Start Bank Link (Plaid)', riskLevel: 'read', description: 'Initialize Plaid Link token via Liquid Banking' },
      { id: 'get_accounts_and_balances', label: 'Check Bank Balances', riskLevel: 'read', description: 'Query connected bank/treasury balances' },
      { id: 'list_transactions', label: 'Audit Recent Transactions', riskLevel: 'read', description: 'Inspect bank ledger transactions' },
      { id: 'reconcile_ledger', label: 'Reconcile Liquid GAAP Ledger', riskLevel: 'financial_sensitive', description: 'Prepare GAAP categorization & close entries' },
      { id: 'prepare_invoice_or_ap', label: 'Prepare Invoice / AP Bill', riskLevel: 'financial_sensitive', description: 'Draft invoice or AP approval packet for Liquid' },
      { id: 'tax_cashflow_brief', label: 'Treasury & Tax Cashflow Brief', riskLevel: 'read', description: 'Synthesize runway, cashflow & tax outlook' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Institution / Treasury Label', placeholder: 'Mercury Operating / Chase Private' },
      { key: 'plaidAccessToken', label: 'Plaid Access Token (Optional)', placeholder: 'access-production-... (or manage in /liquid/banking)', secret: true },
    ],
  },
  {
    id: 'stripe_billing',
    name: 'Stripe Revenue & Payouts',
    category: 'banking_finance',
    modes: ['business'],
    description: 'Inspect live Stripe available/pending balances, subscription MRR, and payout status.',
    liquidRoute: '/liquid/treasury',
    operations: [
      { id: 'list_balance_and_payouts', label: 'Check Stripe Balance', riskLevel: 'read', description: 'Query live Stripe /v1/balance' },
      { id: 'prepare_invoice_or_ap', label: 'Prepare Billing Action', riskLevel: 'financial_sensitive', description: 'Stage customer invoice or refund review' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Stripe Account Label', placeholder: 'sentAIent Live Stripe' },
      { key: 'apiKey', label: 'Stripe Restricted Key (Optional)', placeholder: 'rk_live_...', secret: true },
    ],
  },
  {
    id: 'slack',
    name: 'Slack Workspace',
    category: 'business_software',
    modes: ['business'],
    description: 'Post executive briefings, alerts, and approval summaries to Slack channels.',
    operations: [
      { id: 'post_message', label: 'Post to Slack Channel', riskLevel: 'write', description: 'Send formatted summary to Slack' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Default Channel', placeholder: '#executive-ops' },
      { key: 'webhookUrl', label: 'Slack Webhook URL', placeholder: 'https://hooks.slack.com/services/...', secret: true },
      { key: 'accessToken', label: 'Or Bot Token (xoxb-)', placeholder: 'xoxb-...', secret: true },
    ],
  },
  {
    id: 'hubspot',
    name: 'HubSpot CRM',
    category: 'business_software',
    modes: ['business'],
    description: 'Search client contacts, pipeline deals, and log leads into HubSpot CRM.',
    operations: [
      { id: 'search_contacts', label: 'Search CRM Contacts', riskLevel: 'read', description: 'Search HubSpot contacts' },
      { id: 'create_or_update_contact', label: 'Create / Update Contact', riskLevel: 'write', description: 'Upsert contact in HubSpot CRM' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'HubSpot Portal Label', placeholder: 'Growth CRM' },
      { key: 'accessToken', label: 'HubSpot Private App Token', placeholder: 'pat-na1-...', secret: true },
    ],
  },
  {
    id: 'notion',
    name: 'Notion Knowledge & Docs',
    category: 'business_software',
    modes: ['personal', 'business'],
    description: 'Publish meeting notes, SOPs, and admin action plans to Notion databases or pages.',
    operations: [
      { id: 'create_page', label: 'Create Notion Page', riskLevel: 'write', description: 'Publish structured briefing page into Notion' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Notion Database / Parent ID', placeholder: '32-char page or database ID' },
      { key: 'accessToken', label: 'Notion Integration Token', placeholder: 'secret_... or ntn_...', secret: true },
    ],
  },
  {
    id: 'linear_jira',
    name: 'Linear / Issue Tracker',
    category: 'business_software',
    modes: ['business'],
    description: 'Convert executive directives into tracked engineering or ops tasks in Linear.',
    operations: [
      { id: 'create_issue', label: 'Create Action Issue', riskLevel: 'write', description: 'File prioritized task in Linear' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Team Key / ID', placeholder: 'OPS or team UUID' },
      { key: 'apiKey', label: 'Linear API Key', placeholder: 'lin_api_...', secret: true },
    ],
  },
  {
    id: 'documenso_esign',
    name: 'Liquid Documenso E-Signature',
    category: 'business_software',
    modes: ['business'],
    description: 'Coordinate NDA, MSA, and investor signature packets through Liquid Documenso & Legal Eagle.',
    liquidRoute: '/liquid/compliance',
    operations: [
      { id: 'prepare_signature_packet', label: 'Prepare E-Sign Packet', riskLevel: 'financial_sensitive', description: 'Stage document packet for signature in Liquid Documenso' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Signing Workspace', placeholder: 'Legal & Corporate Exec' },
    ],
  },
  {
    id: 'webhook_automation',
    name: 'Zapier / Make / n8n Webhook Bridge',
    category: 'business_software',
    modes: ['personal', 'business'],
    description: 'Trigger external SaaS, QuickBooks, Xero, or custom workflows via HTTPS webhook.',
    operations: [
      { id: 'fire_webhook', label: 'Dispatch Signed Webhook', riskLevel: 'write', description: 'POST structured JSON payload to HTTPS webhook' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Workflow Label', placeholder: 'Zapier Executive Router' },
      { key: 'webhookUrl', label: 'Target HTTPS Webhook URL', placeholder: 'https://hooks.zapier.com/hooks/catch/...', secret: true },
    ],
  },
  {
    id: 'mercury_banking',
    name: 'Mercury Business Banking',
    category: 'banking_finance',
    modes: ['business'],
    description: 'Check Mercury treasury accounts, AP cash sweeps, and prepare ACH/wire payouts.',
    liquidRoute: '/liquid/treasury',
    operations: [
      { id: 'get_accounts', label: 'Query Mercury Balances', riskLevel: 'read', description: 'Inspect treasury balances' },
      { id: 'initiate_ach_transfer', label: 'Stage ACH Transfer', riskLevel: 'financial_sensitive', description: 'Stage ACH payout with approval' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Treasury Account', placeholder: 'Mercury Operating' },
      { key: 'apiKey', label: 'Mercury API Token', placeholder: 'secret-token:...', secret: true },
    ],
  },
  {
    id: 'quickbooks_online',
    name: 'QuickBooks Online & Xero Accounting',
    category: 'banking_finance',
    modes: ['business'],
    description: 'Pull P&L reports, sync GAAP journal entries, and automate accounting close.',
    liquidRoute: '/liquid/accounting',
    operations: [
      { id: 'get_pnl_report', label: 'Fetch QBO P&L', riskLevel: 'read', description: 'Read consolidated P&L' },
      { id: 'post_journal_entry', label: 'Post Journal Entry', riskLevel: 'financial_sensitive', description: 'Post double-entry journal' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Company Realm ID', placeholder: '1234567890' },
      { key: 'accessToken', label: 'OAuth Access Token', placeholder: 'eyJ...', secret: true },
    ],
  },
  {
    id: 'taxjar_avalara',
    name: 'TaxJar / Avalara & IRS Quarterly Tax Ops',
    category: 'banking_finance',
    modes: ['business'],
    description: 'Compute nexus sales tax, 25% IRS quarterly reserves, and 1099-NEC filings.',
    liquidRoute: '/liquid/taxes',
    operations: [
      { id: 'calculate_tax', label: 'Calculate Tax Obligation', riskLevel: 'read', description: 'Compute nexus & quarterly reserve' },
      { id: 'prepare_tax_filing', label: 'Prepare Tax Filing', riskLevel: 'financial_sensitive', description: 'Stage tax filing batch' },
    ],
    credentialFields: [
      { key: 'apiKey', label: 'TaxJar / Avalara Key', placeholder: 'API token', secret: true },
    ],
  },
  {
    id: 'gusto_payroll',
    name: 'Gusto / Rippling / Deel HR & Payroll',
    category: 'business_software',
    modes: ['business'],
    description: 'Manage team onboarding, employee directory, contractor payouts, and payroll runs.',
    liquidRoute: '/liquid/accounting',
    operations: [
      { id: 'list_employees', label: 'Review Workforce Roster', riskLevel: 'read', description: 'Fetch active team & contractors' },
      { id: 'submit_payroll', label: 'Approve Payroll Run', riskLevel: 'financial_sensitive', description: 'Stage payroll disbursement with sign-off' },
    ],
    credentialFields: [
      { key: 'accessToken', label: 'Gusto / Rippling Token', placeholder: 'OAuth token', secret: true },
    ],
  },
  {
    id: 'vanta_drata',
    name: 'Vanta / Drata SOC2 & Compliance',
    category: 'business_software',
    modes: ['business'],
    description: 'Monitor SOC2/ISO/GDPR security controls and assemble compliance evidence packs.',
    liquidRoute: '/lightspeed/',
    operations: [
      { id: 'audit_controls', label: 'Audit SOC2 Controls', riskLevel: 'read', description: 'Check control health & alerts' },
      { id: 'export_evidence_pack', label: 'Export Evidence Pack', riskLevel: 'write', description: 'Compile auditor bundle' },
    ],
    credentialFields: [
      { key: 'apiKey', label: 'Vanta API Token', placeholder: 'vanta_...', secret: true },
    ],
  },
  {
    id: 'salesforce',
    name: 'Salesforce / Twenty / Zendesk CRM',
    category: 'business_software',
    modes: ['business'],
    description: 'Inspect enterprise pipeline deals, support tickets, and update CRM opportunities.',
    liquidRoute: '/maya/index.html',
    operations: [
      { id: 'query_opportunities', label: 'Query Pipeline Deals', riskLevel: 'read', description: 'Inspect ARR opportunities' },
      { id: 'update_opportunity', label: 'Update Deal Stage', riskLevel: 'write', description: 'Update opportunity stage' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Instance URL', placeholder: 'https://yourorg.my.salesforce.com' },
      { key: 'accessToken', label: 'CRM OAuth Token', placeholder: 'Bearer token', secret: true },
    ],
  },
  {
    id: 'meta_ads',
    name: 'Meta Ads / Google Ads / Klaviyo Growth',
    category: 'business_software',
    modes: ['business'],
    description: 'Monitor ROAS, CAC, and email campaign performance; gate ad budget changes.',
    liquidRoute: '/autopilot',
    operations: [
      { id: 'get_campaign_roas', label: 'Fetch Ad Spend & ROAS', riskLevel: 'read', description: 'Inspect live campaign ROI' },
      { id: 'update_ad_budget', label: 'Adjust Campaign Budget', riskLevel: 'financial_sensitive', description: 'Modify daily ad spend cap' },
    ],
    credentialFields: [
      { key: 'accessToken', label: 'Ads Manager Token', placeholder: 'EAAB...', secret: true },
    ],
  },
  {
    id: 'web_research',
    name: 'Exa / Perplexity / SEC Market Research',
    category: 'business_software',
    modes: ['personal', 'business'],
    description: 'Run deep competitor analysis, SEC EDGAR filings lookups, and strategy briefs.',
    operations: [
      { id: 'search_market_intel', label: 'Run Market Research', riskLevel: 'read', description: 'Query live web/SEC intelligence' },
    ],
    credentialFields: [
      { key: 'apiKey', label: 'Exa / Perplexity Key', placeholder: 'exa_... or pplx-...', secret: true },
    ],
  },
];

export function getAdminConnector(connectorId) {
  return ADMIN_INTEGRATION_CONNECTORS.find((c) => c.id === connectorId);
}

export function getConnectorsForMode(mode = 'business') {
  return ADMIN_INTEGRATION_CONNECTORS.filter((c) => c.modes.includes(mode));
}

export function getOperationRiskLevel(connectorId, operation) {
  const conn = getAdminConnector(connectorId);
  const found = conn?.operations.find((o) => o.id === operation);
  if (found) return found.riskLevel;
  if (/create|send|post|fire|update|prepare|reconcile|submit|initiate|payroll|tax/i.test(String(operation || ''))) {
    return /reconcile|invoice|ap|signature|submit|initiate|payroll|tax|budget|journal/i.test(String(operation || '')) ? 'financial_sensitive' : 'write';
  }
  return 'read';
}

export function validateSafeWebhookUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return { valid: false, reason: 'Webhook URL is required.' };
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'Malformed webhook URL.' };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Only HTTPS webhook URLs are permitted.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '[::1]' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  ) {
    return { valid: false, reason: 'Private, loopback, or internal network addresses are blocked.' };
  }
  return { valid: true };
}

function formatIcsDate(isoInput, offsetMinutes = 0) {
  const base = isoInput ? new Date(isoInput) : new Date(Date.now() + 3600_000);
  const d = Number.isNaN(base.getTime()) ? new Date(Date.now() + 3600_000) : base;
  const shifted = new Date(d.getTime() + offsetMinutes * 60_000);
  return shifted.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(val) {
  return String(val || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function buildIcsCalendarEvent({ title, startIso, endIso, description, location, attendees } = {}) {
  const safeTitle = String(title || '').trim() || 'Maya Scheduled Meeting';
  const dtStart = formatIcsDate(startIso, 0);
  const dtEnd = endIso ? formatIcsDate(endIso, 0) : formatIcsDate(startIso, 30);
  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const uid = `maya-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@sentaient.com`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//sentAIent//Maya Digital Admin//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(safeTitle)}`,
  ];
  if (description) lines.push(`DESCRIPTION:${escapeIcsText(description)}`);
  if (location) lines.push(`LOCATION:${escapeIcsText(location)}`);
  if (Array.isArray(attendees)) {
    for (const att of attendees) {
      const clean = String(att || '').trim();
      if (clean.includes('@')) lines.push(`ATTENDEE:mailto:${clean}`);
    }
  }
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.join('\r\n');
}

export function buildGoogleCalendarUrl({ title, startIso, endIso, description, location } = {}) {
  const start = formatIcsDate(startIso, 0);
  const end = endIso ? formatIcsDate(endIso, 0) : formatIcsDate(startIso, 30);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: String(title || '').trim() || 'Maya Scheduled Meeting',
    dates: `${start}/${end}`,
  });
  if (description) params.set('details', description);
  if (location) params.set('location', location);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildMailtoUrl({ to, subject, body } = {}) {
  const encodedTo = encodeURIComponent(String(to || '').trim());
  const params = new URLSearchParams();
  if (subject) params.set('subject', subject);
  if (body) params.set('body', body);
  const qs = params.toString();
  return `mailto:${encodedTo}${qs ? `?${qs}` : ''}`;
}

export function loadAdminWorkspaceMode() {
  if (typeof window === 'undefined' || !window.localStorage) return 'business';
  return window.localStorage.getItem(MODE_STORAGE_KEY) === 'personal' ? 'personal' : 'business';
}

export function saveAdminWorkspaceMode(mode) {
  const next = mode === 'personal' ? 'personal' : 'business';
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, next);
    } catch {}
  }
  return next;
}

export function loadConnectorConfigs() {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(CONNECTOR_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveConnectorConfig(connectorId, patch) {
  const current = loadConnectorConfigs();
  const next = {
    ...current,
    [connectorId]: {
      ...(current[connectorId] || {}),
      ...patch,
      connectorId,
      updatedAt: Date.now(),
    },
  };
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(CONNECTOR_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

export function disconnectConnector(connectorId) {
  const current = loadConnectorConfigs();
  const next = { ...current };
  delete next[connectorId];
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(CONNECTOR_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

export function loadIntegrationAuditLog() {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(AUDIT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendIntegrationAuditLog(entry) {
  const current = loadIntegrationAuditLog();
  const next = [entry, ...current].slice(0, MAX_AUDIT_ENTRIES);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

export function clearIntegrationAuditLog() {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(AUDIT_STORAGE_KEY);
    } catch {}
  }
}

function buildLocalArtifacts(req) {
  const p = req.params || {};
  const artifacts = {};
  const conn = getAdminConnector(req.connectorId);
  if (conn?.category === 'calendar') {
    artifacts.icsContent = buildIcsCalendarEvent({
      title: p.title || p.summary || 'Executive Meeting',
      startIso: p.startIso,
      endIso: p.endIso,
      description: p.description || p.body,
      location: p.location,
      attendees: Array.isArray(p.attendees) ? p.attendees : p.to ? [String(p.to)] : undefined,
    });
    artifacts.googleCalendarUrl = buildGoogleCalendarUrl({
      title: p.title || p.summary || 'Executive Meeting',
      startIso: p.startIso,
      endIso: p.endIso,
      description: p.description || p.body,
      location: p.location,
    });
  } else if (conn?.category === 'email') {
    artifacts.mailtoUrl = buildMailtoUrl({ to: p.to, subject: p.subject, body: p.body });
  } else if (req.connectorId === 'liquid_banking' || req.connectorId === 'stripe_billing' || req.connectorId === 'documenso_esign') {
    artifacts.liquidUrl = conn?.liquidRoute || '/liquid/banking';
    artifacts.deepLinks = [
      { label: 'Liquid Banking (Plaid)', href: '/liquid/banking' },
      { label: 'Treasury & Cashflow', href: '/liquid/treasury' },
      { label: 'GAAP Accounting', href: '/liquid/accounting' },
      { label: 'AP Spend & Bills', href: '/liquid/ap-spend' },
      { label: 'Invoicing', href: '/liquid/invoicing' },
    ];
  }
  return artifacts;
}

export async function fetchServerIntegrationStatus() {
  try {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/admin/integrations', { method: 'GET', headers });
    if (res.ok) {
      const data = await res.json();
      if (data?.providers && typeof data.providers === 'object') return data.providers;
    }
  } catch {}
  return {};
}

export async function executeAdminIntegration(req) {
  const mode = req.workspaceMode === 'personal' ? 'personal' : 'business';
  const riskLevel = getOperationRiskLevel(req.connectorId, req.operation);
  const localArtifacts = buildLocalArtifacts(req);
  const storedCreds = loadConnectorConfigs()[req.connectorId] || {};
  const mergedCredentials = {};
  for (const [k, v] of Object.entries(storedCreds)) {
    if (typeof v === 'string' && v.trim()) mergedCredentials[k] = v.trim();
  }
  if (req.credentials) {
    for (const [k, v] of Object.entries(req.credentials)) {
      if (typeof v === 'string' && v.trim()) mergedCredentials[k] = v.trim();
    }
  }

  if (riskLevel !== 'read' && req.approved !== true) {
    return {
      ok: true,
      status: 'approval_required',
      connectorId: req.connectorId,
      operation: req.operation,
      riskLevel,
      summary: `Explicit approval required before executing ${req.connectorId}:${req.operation} (${riskLevel.replace('_', ' ')}).`,
      preview: { workspaceMode: mode, ...(req.params || {}) },
      artifacts: localArtifacts,
      timestamp: Date.now(),
    };
  }

  if (req.connectorId === 'webhook_automation' || (req.connectorId === 'slack' && mergedCredentials.webhookUrl)) {
    const targetUrl = String(req.params?.webhookUrl || mergedCredentials.webhookUrl || '');
    if (targetUrl) {
      const check = validateSafeWebhookUrl(targetUrl);
      if (!check.valid) {
        return {
          ok: false,
          status: 'error',
          connectorId: req.connectorId,
          operation: req.operation,
          riskLevel,
          summary: check.reason || 'Webhook URL failed security validation.',
          error: check.reason,
          timestamp: Date.now(),
        };
      }
    }
  }

  try {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch('/api/admin/integrations', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        connectorId: req.connectorId,
        operation: req.operation,
        workspaceMode: mode,
        approved: Boolean(req.approved),
        params: req.params || {},
        credentials: mergedCredentials,
      }),
    });
    const json = await res.json().catch(() => null);
    if (json && typeof json.status === 'string') {
      const result = {
        ok: Boolean(json.ok),
        status: json.status,
        connectorId: req.connectorId,
        operation: req.operation,
        riskLevel: json.riskLevel || riskLevel,
        summary: json.summary || 'Integration call processed.',
        preview: json.preview,
        data: json.data,
        artifacts: { ...localArtifacts, ...(json.artifacts || {}) },
        error: json.error,
        timestamp: Date.now(),
      };
      appendIntegrationAuditLog({
        auditId: `aud_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: result.timestamp,
        connectorId: req.connectorId,
        operation: req.operation,
        workspaceMode: mode,
        riskLevel: result.riskLevel,
        status: result.status,
        summary: result.summary,
      });
      return result;
    }
  } catch {}

  const fallbackStatus =
    req.connectorId === 'liquid_banking' || req.connectorId === 'stripe_billing'
      ? 'connect_via_liquid'
      : Object.keys(localArtifacts).length > 0
      ? 'executed'
      : 'not_configured';

  const fallbackResult = {
    ok: fallbackStatus !== 'not_configured',
    status: fallbackStatus,
    connectorId: req.connectorId,
    operation: req.operation,
    riskLevel,
    summary:
      fallbackStatus === 'connect_via_liquid'
        ? 'Ready to link & reconcile financial accounts directly inside sentAIent Liquid (/liquid/banking).'
        : fallbackStatus === 'executed'
        ? `Prepared local executive artifact for ${req.connectorId}:${req.operation}.`
        : `Server endpoint unavailable and no BYOK credentials configured for ${req.connectorId}.`,
    preview: req.params || {},
    artifacts: localArtifacts,
    timestamp: Date.now(),
  };

  appendIntegrationAuditLog({
    auditId: `aud_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: fallbackResult.timestamp,
    connectorId: req.connectorId,
    operation: req.operation,
    workspaceMode: mode,
    riskLevel,
    status: fallbackResult.status,
    summary: fallbackResult.summary,
  });

  return fallbackResult;
}
