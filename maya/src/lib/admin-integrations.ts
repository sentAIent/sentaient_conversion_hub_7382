export type AdminWorkspaceMode = 'personal' | 'business';

export type IntegrationCategory =
  | 'calendar'
  | 'email'
  | 'banking_finance'
  | 'business_software';

export type IntegrationRiskLevel = 'read' | 'write' | 'financial_sensitive';

export type AdminConnectorId =
  | 'google_calendar'
  | 'microsoft_calendar'
  | 'apple_caldav'
  | 'calendly'
  | 'gmail'
  | 'outlook_mail'
  | 'transactional_email'
  | 'liquid_banking'
  | 'stripe_billing'
  | 'slack'
  | 'hubspot'
  | 'notion'
  | 'linear_jira'
  | 'documenso_esign'
  | 'webhook_automation';

export interface AdminOperationSpec {
  id: string;
  label: string;
  riskLevel: IntegrationRiskLevel;
  description: string;
}

export interface CredentialFieldSpec {
  key: string;
  label: string;
  placeholder: string;
  secret?: boolean;
}

export interface AdminConnectorSpec {
  id: AdminConnectorId;
  name: string;
  category: IntegrationCategory;
  modes: AdminWorkspaceMode[];
  description: string;
  operations: AdminOperationSpec[];
  credentialFields: CredentialFieldSpec[];
  liquidRoute?: string;
  docsHint: string;
}

export interface ConnectorCredentialEntry {
  connectorId: AdminConnectorId;
  accountLabel?: string;
  accessToken?: string;
  apiKey?: string;
  webhookUrl?: string;
  plaidAccessToken?: string;
  clientId?: string;
  secret?: string;
  extra?: Record<string, string>;
  updatedAt?: number;
}

export interface AdminIntegrationRequest {
  connectorId: AdminConnectorId;
  operation: string;
  workspaceMode?: AdminWorkspaceMode;
  approved?: boolean;
  params?: Record<string, any>;
  credentials?: Record<string, string>;
}

export interface AdminIntegrationArtifacts {
  icsContent?: string;
  googleCalendarUrl?: string;
  mailtoUrl?: string;
  liquidUrl?: string;
  deepLinks?: Array<{ label: string; href: string }>;
  linkToken?: string;
}

export interface AdminIntegrationResult {
  ok: boolean;
  status: 'executed' | 'approval_required' | 'connect_via_liquid' | 'not_configured' | 'error';
  connectorId: AdminConnectorId;
  operation: string;
  riskLevel: IntegrationRiskLevel;
  summary: string;
  preview?: Record<string, any>;
  data?: Record<string, any>;
  artifacts?: AdminIntegrationArtifacts;
  error?: string;
  timestamp: number;
}

export interface AdminIntegrationAuditEntry {
  auditId: string;
  timestamp: number;
  connectorId: AdminConnectorId;
  operation: string;
  workspaceMode: AdminWorkspaceMode;
  riskLevel: IntegrationRiskLevel;
  status: AdminIntegrationResult['status'];
  summary: string;
}

const MODE_STORAGE_KEY = 'maya_admin_workspace_mode_v1';
const CONNECTOR_STORAGE_KEY = 'maya_admin_connectors_v1';
const AUDIT_STORAGE_KEY = 'maya_admin_integration_audit_v1';
const MAX_AUDIT_ENTRIES = 50;

export const ADMIN_INTEGRATION_CONNECTORS: AdminConnectorSpec[] = [
  {
    id: 'google_calendar',
    name: 'Google Calendar',
    category: 'calendar',
    modes: ['personal', 'business'],
    description: 'Read upcoming meetings, find open time slots, and book Google Calendar invites + .ics files.',
    operations: [
      { id: 'list_events', label: 'List Upcoming Events', riskLevel: 'read', description: 'Read upcoming calendar schedule' },
      { id: 'find_free_slots', label: 'Find Open Time Slots', riskLevel: 'read', description: 'Locate open windows for scheduling' },
      { id: 'create_event', label: 'Create Calendar Event', riskLevel: 'write', description: 'Create live Google Calendar invite + .ics' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Google Email / Calendar', placeholder: 'alex@company.com' },
      { key: 'accessToken', label: 'OAuth Access Token', placeholder: 'ya29.... (or server GOOGLE_CALENDAR_ACCESS_TOKEN)', secret: true },
    ],
    docsHint: 'Connects via OAuth Access Token or generates instant .ics & Google Calendar quick-add links.',
  },
  {
    id: 'microsoft_calendar',
    name: 'Microsoft Outlook / 365 Calendar',
    category: 'calendar',
    modes: ['personal', 'business'],
    description: 'Check Microsoft Graph calendar availability and schedule Teams/Outlook meetings.',
    operations: [
      { id: 'list_events', label: 'List Calendar View', riskLevel: 'read', description: 'Read Outlook/M365 events' },
      { id: 'find_free_slots', label: 'Check Availability', riskLevel: 'read', description: 'Find open slots in Outlook' },
      { id: 'create_event', label: 'Book Outlook Event', riskLevel: 'write', description: 'Create Microsoft 365 meeting + .ics' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Microsoft 365 Account', placeholder: 'exec@enterprise.com' },
      { key: 'accessToken', label: 'MS Graph Token', placeholder: 'Bearer token (or server MS_GRAPH_ACCESS_TOKEN)', secret: true },
    ],
    docsHint: 'Uses Microsoft Graph /me/calendarView & /me/events with RFC-5545 .ics export.',
  },
  {
    id: 'apple_caldav',
    name: 'Apple iCloud / CalDAV',
    category: 'calendar',
    modes: ['personal', 'business'],
    description: 'Universal RFC-5545 .ics invite builder & iCloud CalDAV sync for macOS/iOS Calendar.',
    operations: [
      { id: 'create_event', label: 'Generate Apple .ICS Invite', riskLevel: 'write', description: 'Create downloadable RFC-5545 .ics invite' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Apple ID / CalDAV Label', placeholder: 'name@icloud.com' },
    ],
    docsHint: 'Produces native .ics files importable in Apple Calendar, Fantastical, and iOS.',
  },
  {
    id: 'calendly',
    name: 'Calendly Scheduling',
    category: 'calendar',
    modes: ['personal', 'business'],
    description: 'Share booking links, retrieve scheduled appointments, and coordinate external meetings.',
    operations: [
      { id: 'list_events', label: 'Check Scheduled Calls', riskLevel: 'read', description: 'Read scheduled Calendly events' },
      { id: 'create_event', label: 'Prepare Booking Invite', riskLevel: 'write', description: 'Prepare calendar invite + booking link' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Calendly Booking URL', placeholder: 'https://calendly.com/your-team/30min' },
      { key: 'accessToken', label: 'Calendly PAT (Optional)', placeholder: 'Personal Access Token', secret: true },
    ],
    docsHint: 'Paste your Calendly link or Personal Access Token for API synchronization.',
  },
  {
    id: 'gmail',
    name: 'Gmail Workspace',
    category: 'email',
    modes: ['personal', 'business'],
    description: 'Triage inbox threads, compose executive drafts, and send Gmail messages with explicit approval.',
    operations: [
      { id: 'list_messages', label: 'Triage Inbox Threads', riskLevel: 'read', description: 'Fetch recent Gmail messages' },
      { id: 'draft_email', label: 'Draft Executive Reply', riskLevel: 'read', description: 'Prepare email draft + mailto link' },
      { id: 'send_email', label: 'Send Email via Gmail', riskLevel: 'write', description: 'Send email live via Gmail API (requires approval)' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Gmail Address', placeholder: 'you@gmail.com' },
      { key: 'accessToken', label: 'Gmail OAuth Token', placeholder: 'ya29.... (or server GMAIL_ACCESS_TOKEN)', secret: true },
    ],
    docsHint: 'Connects via Gmail REST API v1 or drafts cleanly into your mail client.',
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
      { id: 'send_email', label: 'Send via Outlook Graph', riskLevel: 'write', description: 'Send email live via MS Graph (requires approval)' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Outlook Email', placeholder: 'team@company.com' },
      { key: 'accessToken', label: 'MS Graph Token', placeholder: 'Bearer token (or server MS_GRAPH_ACCESS_TOKEN)', secret: true },
    ],
    docsHint: 'Uses Microsoft Graph /me/messages and /me/sendMail.',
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
      { key: 'apiKey', label: 'Resend / SendGrid Key (Optional)', placeholder: 're_... or SG.... (server env supported)', secret: true },
    ],
    docsHint: 'Uses server RESEND_API_KEY / SENDGRID_API_KEY automatically or optional BYOK API key.',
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
      { id: 'get_accounts_and_balances', label: 'Check Bank Balances', riskLevel: 'read', description: 'Query live connected bank/treasury balances' },
      { id: 'list_transactions', label: 'Audit Recent Transactions', riskLevel: 'read', description: 'Inspect bank ledger transactions' },
      { id: 'reconcile_ledger', label: 'Reconcile Liquid GAAP Ledger', riskLevel: 'financial_sensitive', description: 'Prepare GAAP categorization & close entries in Liquid' },
      { id: 'prepare_invoice_or_ap', label: 'Prepare Invoice / AP Bill', riskLevel: 'financial_sensitive', description: 'Draft invoice or AP approval packet for Liquid' },
      { id: 'tax_cashflow_brief', label: 'Treasury & Tax Cashflow Brief', riskLevel: 'read', description: 'Synthesize runway, cashflow & tax reserve outlook' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Institution / Treasury Label', placeholder: 'Mercury Operating / Chase Private' },
      { key: 'plaidAccessToken', label: 'Plaid Access Token (Optional)', placeholder: 'access-production-... (or manage inside /liquid/banking)', secret: true },
    ],
    docsHint: 'Bridges Plaid bank connections into Liquid Banking, Treasury, AP Spend, Invoicing & Tax Prep.',
  },
  {
    id: 'stripe_billing',
    name: 'Stripe Revenue & Payouts',
    category: 'banking_finance',
    modes: ['business'],
    description: 'Inspect live Stripe available/pending balances, subscription MRR, and payout status.',
    liquidRoute: '/liquid/treasury',
    operations: [
      { id: 'list_balance_and_payouts', label: 'Check Stripe Balance', riskLevel: 'read', description: 'Query live Stripe /v1/balance via secret key' },
      { id: 'prepare_invoice_or_ap', label: 'Prepare Billing Action', riskLevel: 'financial_sensitive', description: 'Stage customer invoice or refund review' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Stripe Account Label', placeholder: 'sentAIent Live Stripe' },
      { key: 'apiKey', label: 'Stripe Restricted Key (Optional)', placeholder: 'rk_live_... (server STRIPE_SECRET_KEY supported)', secret: true },
    ],
    docsHint: 'Reads live /v1/balance via server STRIPE_SECRET_KEY or read-only Stripe restricted key.',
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
    docsHint: 'Supports Slack Incoming Webhooks (HTTPS validated) or Bot Token chat.postMessage.',
  },
  {
    id: 'hubspot',
    name: 'HubSpot CRM',
    category: 'business_software',
    modes: ['business'],
    description: 'Look up client contacts, pipeline deals, and log new leads into HubSpot CRM.',
    operations: [
      { id: 'search_contacts', label: 'Search CRM Contacts', riskLevel: 'read', description: 'Search HubSpot contacts by email or query' },
      { id: 'create_or_update_contact', label: 'Create / Update Contact', riskLevel: 'write', description: 'Upsert contact in HubSpot CRM' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'HubSpot Portal Label', placeholder: 'Growth CRM' },
      { key: 'accessToken', label: 'HubSpot Private App Token', placeholder: 'pat-na1-...', secret: true },
    ],
    docsHint: 'Connects directly to HubSpot CRM v3 /crm/v3/objects/contacts.',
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
    docsHint: 'Uses Notion REST API v1 (/v1/pages) with explicit approval before writing.',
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
    docsHint: 'Dispatches GraphQL issueCreate mutations to api.linear.app.',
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
    docsHint: 'Connects with /liquid/api/documenso and /legaleagle/ for contract verification.',
  },
  {
    id: 'webhook_automation',
    name: 'Zapier / Make / n8n Webhook Bridge',
    category: 'business_software',
    modes: ['personal', 'business'],
    description: 'Trigger any external SaaS, ERP, QuickBooks, Xero, or custom automation via HTTPS webhook.',
    operations: [
      { id: 'fire_webhook', label: 'Dispatch Signed Webhook', riskLevel: 'write', description: 'POST structured JSON payload to HTTPS automation URL' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Workflow Label', placeholder: 'Zapier Executive Router' },
      { key: 'webhookUrl', label: 'Target HTTPS Webhook URL', placeholder: 'https://hooks.zapier.com/hooks/catch/...', secret: true },
    ],
    docsHint: 'Enforces HTTPS-only SSRF validation (blocks localhost & private IP ranges).',
  },
];

export function getAdminConnector(connectorId: AdminConnectorId | string): AdminConnectorSpec | undefined {
  return ADMIN_INTEGRATION_CONNECTORS.find((c) => c.id === connectorId);
}

export function getConnectorsForMode(mode: AdminWorkspaceMode): AdminConnectorSpec[] {
  return ADMIN_INTEGRATION_CONNECTORS.filter((c) => c.modes.includes(mode));
}

export function getOperationRiskLevel(
  connectorId: AdminConnectorId | string,
  operation: string
): IntegrationRiskLevel {
  const conn = getAdminConnector(connectorId);
  const found = conn?.operations.find((o) => o.id === operation);
  if (found) return found.riskLevel;
  if (/create|send|post|fire|update|prepare|reconcile/i.test(operation)) {
    return /reconcile|invoice|ap|signature/i.test(operation) ? 'financial_sensitive' : 'write';
  }
  return 'read';
}

export function validateSafeWebhookUrl(rawUrl: string): { valid: boolean; reason?: string } {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return { valid: false, reason: 'Webhook URL is required.' };
  }
  let parsed: URL;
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

function formatIcsDate(isoInput?: string, offsetMinutes = 0): string {
  const base = isoInput ? new Date(isoInput) : new Date(Date.now() + 3600_000);
  const d = Number.isNaN(base.getTime()) ? new Date(Date.now() + 3600_000) : base;
  const shifted = new Date(d.getTime() + offsetMinutes * 60_000);
  return shifted.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(val: string): string {
  return String(val || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function buildIcsCalendarEvent(input: {
  title?: string;
  startIso?: string;
  endIso?: string;
  description?: string;
  location?: string;
  attendees?: string[];
}): string {
  const title = input.title?.trim() || 'Maya Scheduled Meeting';
  const dtStart = formatIcsDate(input.startIso, 0);
  const dtEnd = input.endIso ? formatIcsDate(input.endIso, 0) : formatIcsDate(input.startIso, 30);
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
    `SUMMARY:${escapeIcsText(title)}`,
  ];
  if (input.description) lines.push(`DESCRIPTION:${escapeIcsText(input.description)}`);
  if (input.location) lines.push(`LOCATION:${escapeIcsText(input.location)}`);
  if (Array.isArray(input.attendees)) {
    for (const att of input.attendees) {
      const clean = String(att || '').trim();
      if (clean.includes('@')) lines.push(`ATTENDEE:mailto:${clean}`);
    }
  }
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.join('\r\n');
}

export function buildGoogleCalendarUrl(input: {
  title?: string;
  startIso?: string;
  endIso?: string;
  description?: string;
  location?: string;
}): string {
  const start = formatIcsDate(input.startIso, 0);
  const end = input.endIso ? formatIcsDate(input.endIso, 0) : formatIcsDate(input.startIso, 30);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: input.title?.trim() || 'Maya Scheduled Meeting',
    dates: `${start}/${end}`,
  });
  if (input.description) params.set('details', input.description);
  if (input.location) params.set('location', input.location);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildMailtoUrl(input: { to?: string; subject?: string; body?: string }): string {
  const to = encodeURIComponent(String(input.to || '').trim());
  const params = new URLSearchParams();
  if (input.subject) params.set('subject', input.subject);
  if (input.body) params.set('body', input.body);
  const qs = params.toString();
  return `mailto:${to}${qs ? `?${qs}` : ''}`;
}

export function loadAdminWorkspaceMode(): AdminWorkspaceMode {
  if (typeof window === 'undefined' || !window.localStorage) return 'business';
  const stored = window.localStorage.getItem(MODE_STORAGE_KEY);
  return stored === 'personal' ? 'personal' : 'business';
}

export function saveAdminWorkspaceMode(mode: AdminWorkspaceMode): AdminWorkspaceMode {
  const next: AdminWorkspaceMode = mode === 'personal' ? 'personal' : 'business';
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, next);
    } catch {}
  }
  return next;
}

export function loadConnectorConfigs(): Partial<Record<AdminConnectorId, ConnectorCredentialEntry>> {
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

export function saveConnectorConfig(
  connectorId: AdminConnectorId,
  patch: Partial<ConnectorCredentialEntry>
): Partial<Record<AdminConnectorId, ConnectorCredentialEntry>> {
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

export function disconnectConnector(
  connectorId: AdminConnectorId
): Partial<Record<AdminConnectorId, ConnectorCredentialEntry>> {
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

export function loadIntegrationAuditLog(): AdminIntegrationAuditEntry[] {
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

export function appendIntegrationAuditLog(entry: AdminIntegrationAuditEntry): AdminIntegrationAuditEntry[] {
  const current = loadIntegrationAuditLog();
  const next = [entry, ...current].slice(0, MAX_AUDIT_ENTRIES);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

export function clearIntegrationAuditLog(): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(AUDIT_STORAGE_KEY);
    } catch {}
  }
}

function buildLocalArtifacts(req: AdminIntegrationRequest): AdminIntegrationArtifacts {
  const p = req.params || {};
  const artifacts: AdminIntegrationArtifacts = {};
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
    artifacts.mailtoUrl = buildMailtoUrl({
      to: p.to,
      subject: p.subject,
      body: p.body,
    });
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

export async function fetchServerIntegrationStatus(): Promise<Record<string, boolean>> {
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/maya')) {
    return {};
  }
  const endpoints = ['/api/admin/integrations', '/maya/api/admin/integrations'];
  for (const url of endpoints) {
    try {
      const res = await fetch(url, { method: 'GET' });
      if (res.ok) {
        const data = await res.json();
        if (data?.providers && typeof data.providers === 'object') {
          return data.providers;
        }
      }
    } catch {}
  }
  return {};
}

export async function executeAdminIntegration(
  req: AdminIntegrationRequest
): Promise<AdminIntegrationResult> {
  const mode: AdminWorkspaceMode = req.workspaceMode === 'personal' ? 'personal' : 'business';
  const riskLevel = getOperationRiskLevel(req.connectorId, req.operation);
  const localArtifacts = buildLocalArtifacts(req);
  const storedCreds = loadConnectorConfigs()[req.connectorId];
  const mergedCredentials: Record<string, string> = {};
  if (storedCreds) {
    for (const [k, v] of Object.entries(storedCreds)) {
      if (typeof v === 'string' && v.trim()) mergedCredentials[k] = v.trim();
    }
  }
  if (req.credentials) {
    for (const [k, v] of Object.entries(req.credentials)) {
      if (typeof v === 'string' && v.trim()) mergedCredentials[k] = v.trim();
    }
  }

  // Human-in-the-loop gate before any write or financial_sensitive side effect
  if (riskLevel !== 'read' && req.approved !== true) {
    const previewRes: AdminIntegrationResult = {
      ok: true,
      status: 'approval_required',
      connectorId: req.connectorId,
      operation: req.operation,
      riskLevel,
      summary: `Explicit approval required before executing ${req.connectorId}:${req.operation} (${riskLevel.replace('_', ' ')}).`,
      preview: {
        workspaceMode: mode,
        ...(req.params || {}),
      },
      artifacts: localArtifacts,
      timestamp: Date.now(),
    };
    return previewRes;
  }

  // SSRF guard before firing any webhook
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

  const endpoints = ['/api/admin/integrations', '/maya/api/admin/integrations'];
  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
        const result: AdminIntegrationResult = {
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
    } catch {
      // Try next endpoint or local artifact response below
    }
  }

  const fallbackStatus: AdminIntegrationResult['status'] =
    req.connectorId === 'liquid_banking' || req.connectorId === 'stripe_billing'
      ? 'connect_via_liquid'
      : Object.keys(localArtifacts).length > 0
      ? 'executed'
      : 'not_configured';

  const fallbackSummary =
    fallbackStatus === 'connect_via_liquid'
      ? 'Ready to link & reconcile financial accounts directly inside sentAIent Liquid (/liquid/banking).'
      : fallbackStatus === 'executed'
      ? `Prepared local executive artifact for ${req.connectorId}:${req.operation}. Connect server API credentials to dispatch automatically.`
      : `Server integration endpoint unavailable and no BYOK credentials configured for ${req.connectorId}.`;

  const fallbackResult: AdminIntegrationResult = {
    ok: fallbackStatus !== 'not_configured',
    status: fallbackStatus,
    connectorId: req.connectorId,
    operation: req.operation,
    riskLevel,
    summary: fallbackSummary,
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
