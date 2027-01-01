/**
 * Maya Connected Apps & Institutions Engine — 50 Major Apps Across
 * Investing & Brokerages, Banking & Cards, Calendars, Email & Messaging,
 * Docs/Tasks/Drive, CRM/Commerce/Dev, and Health & Lifestyle.
 *
 * 1:1 mirror of maya/src/lib/maya-connected-apps.ts (shared localStorage + event).
 * Zero crypto/Web3/NFT connectors. Zero secret exposure in context/exports/sync.
 */

export const MAYA_CONNECTED_APPS_STORAGE_KEY = 'sentaient_maya_connected_apps_v1';
export const MAYA_CONNECTED_APPS_CHANGE_EVENT = 'sentaient-maya-connected-apps-change';
export const LEGACY_ADMIN_CONNECTOR_KEY = 'maya_admin_connectors_v1';
export const MAX_CONNECTION_AUDIT_ENTRIES = 60;

const SECRET_FIELD_NAMES = new Set([
  'accessToken',
  'apiKey',
  'apiSecret',
  'secret',
  'plaidAccessToken',
  'clientSecret',
  'webhookUrl',
  'refreshToken',
  'password',
  'token',
  'credentials',
]);

export const CONNECTED_APP_CATEGORIES = [
  { id: 'all', label: 'All Apps', icon: '🧩' },
  { id: 'investing', label: 'Investing & Brokerages', icon: '📈' },
  { id: 'banking', label: 'Banking & Cards', icon: '🏦' },
  { id: 'calendars', label: 'Calendars', icon: '📅' },
  { id: 'email_messaging', label: 'Email & Messaging', icon: '💬' },
  { id: 'productivity', label: 'Docs, Tasks & Drive', icon: '🗂️' },
  { id: 'crm_dev', label: 'CRM, Commerce & Dev', icon: '⚙️' },
  { id: 'health_lifestyle', label: 'Health & Lifestyle', icon: '💓' },
];

const PLAID_INVESTMENT_OPS = [
  { id: 'get_holdings', label: 'Portfolio Holdings & Value', riskLevel: 'read', description: 'Read positions, market value, cost basis & allocation' },
  { id: 'get_transactions', label: 'Recent Investment Trades', riskLevel: 'read', description: 'Review recent buys, sells & dividend activity' },
  { id: 'create_plaid_link_token', label: 'Start Plaid Brokerage Link', riskLevel: 'read', description: 'Initialize secure Plaid Link token for investing' },
];

const PLAID_BANKING_OPS = [
  { id: 'get_balances', label: 'Check Account Balances', riskLevel: 'read', description: 'Read checking, savings & card balances' },
  { id: 'get_transactions', label: 'Audit Recent Transactions', riskLevel: 'read', description: 'Inspect recent deposits, charges & recurring bills' },
  { id: 'create_plaid_link_token', label: 'Start Plaid Bank Link', riskLevel: 'read', description: 'Initialize secure Plaid Link token for banking' },
];

const PLAID_INV_CREDS = [
  { key: 'accountLabel', label: 'Account / Nickname', placeholder: 'Joint Brokerage / IRA' },
  { key: 'plaidAccessToken', label: 'Plaid Access Token', placeholder: 'access-production-... (or manage in /liquid/banking)', secret: true },
  { key: 'clientId', label: 'Plaid Client ID (Optional)', placeholder: 'Override server PLAID_CLIENT_ID', secret: false },
  { key: 'secret', label: 'Plaid Secret (Optional)', placeholder: 'Override server PLAID_SECRET', secret: true },
];

const PLAID_BANK_CREDS = [
  { key: 'accountLabel', label: 'Account / Nickname', placeholder: 'Primary Checking / Card' },
  { key: 'plaidAccessToken', label: 'Plaid Access Token', placeholder: 'access-production-... (or manage in /liquid/banking)', secret: true },
  { key: 'clientId', label: 'Plaid Client ID (Optional)', placeholder: 'Override server PLAID_CLIENT_ID', secret: false },
  { key: 'secret', label: 'Plaid Secret (Optional)', placeholder: 'Override server PLAID_SECRET', secret: true },
];

const DEFAULT_READ_SCOPES_FINANCE = [
  { id: 'balances', label: 'Read balances & net worth', defaultEnabled: true, riskLevel: 'read' },
  { id: 'transactions', label: 'Read transaction history', defaultEnabled: true, riskLevel: 'read' },
  { id: 'holdings', label: 'Read positions & allocation', defaultEnabled: true, riskLevel: 'read' },
];

const DEFAULT_CAL_SCOPES = [
  { id: 'events_read', label: 'Read calendar events & free/busy', defaultEnabled: true, riskLevel: 'read' },
  { id: 'events_write', label: 'Create/update events (with approval)', defaultEnabled: false, riskLevel: 'write' },
];

const DEFAULT_MAIL_SCOPES = [
  { id: 'messages_read', label: 'Read & summarize threads', defaultEnabled: true, riskLevel: 'read' },
  { id: 'messages_send', label: 'Send replies (with approval)', defaultEnabled: false, riskLevel: 'write' },
];

const DEFAULT_WORK_SCOPES = [
  { id: 'workspace_read', label: 'Read items, docs & status', defaultEnabled: true, riskLevel: 'read' },
  { id: 'workspace_write', label: 'Create or update items (with approval)', defaultEnabled: false, riskLevel: 'write' },
];

const DEFAULT_HEALTH_SCOPES = [
  { id: 'readiness_read', label: 'Read readiness, sleep & recovery', defaultEnabled: true, riskLevel: 'read' },
];

export const MAYA_CONNECTED_APP_CATALOG = [
  // ── 1. Investing & Brokerages (11) ─────────────────────────────────────────
  {
    id: 'plaid_investments',
    name: 'Plaid Investments (12,000+ Brokerages)',
    shortName: 'Plaid Invest',
    icon: '📊',
    accentColor: '#10b981',
    category: 'investing',
    connectionProtocol: 'plaid',
    liveApiSupported: true,
    defaultReadOnly: true,
    liquidRoute: '/liquid/banking',
    description: 'Universal read-only bridge to 12,000+ brokerages, IRAs, 401(k)s, and wealth advisors via Plaid Investments.',
    scopes: DEFAULT_READ_SCOPES_FINANCE,
    operations: PLAID_INVESTMENT_OPS,
    credentialFields: PLAID_INV_CREDS,
    habitStarterPrompt: 'Review my Plaid Investments holdings, top daily movers, concentration risk, and dividend schedule.',
  },
  {
    id: 'snaptrade_brokerages',
    name: 'SnapTrade Universal Brokerage Bridge',
    shortName: 'SnapTrade',
    icon: '🔀',
    accentColor: '#0ea5e9',
    category: 'investing',
    connectionProtocol: 'brokerage_bridge',
    liveApiSupported: true,
    defaultReadOnly: true,
    liquidRoute: '/liquid/banking',
    description: 'Unified brokerage API across Fidelity, Schwab, Robinhood, IBKR, and Webull portfolios.',
    scopes: DEFAULT_READ_SCOPES_FINANCE,
    operations: [
      { id: 'get_holdings', label: 'Unified Portfolio Snapshot', riskLevel: 'read', description: 'Aggregate multi-broker positions & allocation' },
      { id: 'get_transactions', label: 'Trade Execution Feed', riskLevel: 'read', description: 'List recent fills across connected brokers' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Portfolio Group Label', placeholder: 'All Brokerages' },
      { key: 'clientId', label: 'SnapTrade Client ID', placeholder: 'ST-...', secret: false },
      { key: 'apiKey', label: 'Consumer Key / User Secret', placeholder: 'sk_...', secret: true },
    ],
    habitStarterPrompt: 'Synthesize my unified brokerage allocation and flag any drift above 5% from target.',
  },
  {
    id: 'charles_schwab',
    name: 'Charles Schwab',
    shortName: 'Schwab',
    icon: '🏛️',
    accentColor: '#0284c7',
    category: 'investing',
    connectionProtocol: 'plaid',
    liveApiSupported: true,
    defaultReadOnly: true,
    liquidRoute: '/liquid/banking',
    description: 'Track Schwab brokerage, rollover IRA, cash sweep balances, and equity/ETF allocations.',
    scopes: DEFAULT_READ_SCOPES_FINANCE,
    operations: PLAID_INVESTMENT_OPS,
    credentialFields: PLAID_INV_CREDS,
    habitStarterPrompt: 'Give me a morning Charles Schwab portfolio briefing with allocation drift, cash sweep, and top movers.',
  },
  {
    id: 'fidelity_investments',
    name: 'Fidelity Investments',
    shortName: 'Fidelity',
    icon: '🟢',
    accentColor: '#16a34a',
    category: 'investing',
    connectionProtocol: 'plaid',
    liveApiSupported: true,
    defaultReadOnly: true,
    liquidRoute: '/liquid/banking',
    description: 'Monitor Fidelity 401(k), Roth IRA, brokerage positions, and core money market yield.',
    scopes: DEFAULT_READ_SCOPES_FINANCE,
    operations: PLAID_INVESTMENT_OPS,
    credentialFields: PLAID_INV_CREDS,
    habitStarterPrompt: 'Summarize my Fidelity retirement and brokerage accounts with yield and rebalancing signals.',
  },
  {
    id: 'vanguard',
    name: 'Vanguard',
    shortName: 'Vanguard',
    icon: '⛵',
    accentColor: '#b91c1c',
    category: 'investing',
    connectionProtocol: 'plaid',
    liveApiSupported: true,
    defaultReadOnly: true,
    liquidRoute: '/liquid/banking',
    description: 'Index fund, ETF, and retirement balance monitoring across Vanguard personal & institutional plans.',
    scopes: DEFAULT_READ_SCOPES_FINANCE,
    operations: PLAID_INVESTMENT_OPS,
    credentialFields: PLAID_INV_CREDS,
    habitStarterPrompt: 'Check my Vanguard index fund allocation, expense ratio efficiency, and YTD contribution pace.',
  },
  {
    id: 'robinhood',
    name: 'Robinhood',
    shortName: 'Robinhood',
    icon: '🪶',
    accentColor: '#22c55e',
    category: 'investing',
    connectionProtocol: 'plaid',
    liveApiSupported: true,
    defaultReadOnly: true,
    liquidRoute: '/liquid/banking',
    description: 'Read-only equity, ETF, and cash sweep monitoring for Robinhood individual and IRA accounts.',
    scopes: DEFAULT_READ_SCOPES_FINANCE,
    operations: PLAID_INVESTMENT_OPS,
    credentialFields: PLAID_INV_CREDS,
    habitStarterPrompt: 'Brief me on my Robinhood holdings, biggest intraday swings, and upcoming earnings.',
  },
  {
    id: 'interactive_brokers',
    name: 'Interactive Brokers (IBKR)',
    shortName: 'IBKR',
    icon: '📉',
    accentColor: '#dc2626',
    category: 'investing',
    connectionProtocol: 'brokerage_bridge',
    liveApiSupported: true,
    defaultReadOnly: true,
    liquidRoute: '/liquid/banking',
    description: 'Global equities, options, futures, margin excess liquidity, and multi-currency exposure.',
    scopes: DEFAULT_READ_SCOPES_FINANCE,
    operations: [
      { id: 'get_holdings', label: 'Positions & Margin Health', riskLevel: 'read', description: 'Inspect IBKR positions, Greeks & excess liquidity' },
      { id: 'get_transactions', label: 'Recent Executions', riskLevel: 'read', description: 'Audit fills, commissions & dividends' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'IBKR Account Alias', placeholder: 'U1234567' },
      { key: 'plaidAccessToken', label: 'Plaid / Flex Query Token', placeholder: 'Token or access-production-...', secret: true },
    ],
    habitStarterPrompt: 'Audit my Interactive Brokers margin utilization, delta exposure, and overnight risk.',
  },
  {
    id: 'alpaca_markets',
    name: 'Alpaca Markets (Live & Paper API)',
    shortName: 'Alpaca',
    icon: '🦙',
    accentColor: '#eab308',
    category: 'investing',
    connectionProtocol: 'api_key',
    liveApiSupported: true,
    defaultReadOnly: true,
    liquidRoute: '/liquid/banking',
    description: 'Direct brokerage API for live or paper equities accounts, buying power, and position tracking.',
    scopes: [
      ...DEFAULT_READ_SCOPES_FINANCE,
      { id: 'orders_write', label: 'Stage paper/live orders (approval required)', defaultEnabled: false, riskLevel: 'financial_sensitive' },
    ],
    operations: [
      { id: 'get_holdings', label: 'Account & Open Positions', riskLevel: 'read', description: 'Live /v2/account + /v2/positions' },
      { id: 'get_transactions', label: 'Recent Orders', riskLevel: 'read', description: 'Review recent filled & open orders' },
      { id: 'stage_order', label: 'Stage Order Ticket', riskLevel: 'financial_sensitive', description: 'Requires explicit human approval' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Environment Label', placeholder: 'Paper Trading / Live Margin' },
      { key: 'apiKey', label: 'APCA-API-KEY-ID', placeholder: 'PK... or AK...', secret: true },
      { key: 'apiSecret', label: 'APCA-API-SECRET-KEY', placeholder: 'Alpaca secret key', secret: true },
      { key: 'environment', label: 'Mode (paper or live)', placeholder: 'paper' },
    ],
    habitStarterPrompt: 'Check my Alpaca Markets buying power, open positions P&L, and overnight risk.',
  },
  {
    id: 'etrade_morgan_stanley',
    name: 'E*TRADE / Morgan Stanley',
    shortName: 'E*TRADE',
    icon: '🟣',
    accentColor: '#7c3aed',
    category: 'investing',
    connectionProtocol: 'plaid',
    liveApiSupported: true,
    defaultReadOnly: true,
    liquidRoute: '/liquid/banking',
    description: 'Monitor E*TRADE brokerage, Morgan Stanley wealth accounts, and vested equity RSUs.',
    scopes: DEFAULT_READ_SCOPES_FINANCE,
    operations: PLAID_INVESTMENT_OPS,
    credentialFields: PLAID_INV_CREDS,
    habitStarterPrompt: 'Summarize my E*TRADE / Morgan Stanley portfolio and upcoming RSU vesting dates.',
  },
  {
    id: 'betterment',
    name: 'Betterment',
    shortName: 'Betterment',
    icon: '🔵',
    accentColor: '#2563eb',
    category: 'investing',
    connectionProtocol: 'plaid',
    liveApiSupported: true,
    defaultReadOnly: true,
    liquidRoute: '/liquid/banking',
    description: 'Automated goal-based investing, cash reserve APY, and tax-loss harvesting summaries.',
    scopes: DEFAULT_READ_SCOPES_FINANCE,
    operations: PLAID_INVESTMENT_OPS,
    credentialFields: PLAID_INV_CREDS,
    habitStarterPrompt: 'Report on my Betterment investment goals, reserve APY, and tax-loss harvesting YTD.',
  },
  {
    id: 'wealthfront',
    name: 'Wealthfront',
    shortName: 'Wealthfront',
    icon: '🧭',
    accentColor: '#4f46e5',
    category: 'investing',
    connectionProtocol: 'plaid',
    liveApiSupported: true,
    defaultReadOnly: true,
    liquidRoute: '/liquid/banking',
    description: 'Automated index portfolios, bond ladders, and high-yield cash account tracking.',
    scopes: DEFAULT_READ_SCOPES_FINANCE,
    operations: PLAID_INVESTMENT_OPS,
    credentialFields: PLAID_INV_CREDS,
    habitStarterPrompt: 'Summarize my Wealthfront cash APY, portfolio drift, and automated bond ladder yield.',
  },

  // ── 2. Banking & Cards (11) ────────────────────────────────────────────────
  {
    id: 'plaid_banking',
    name: 'Plaid Bank Link (12,000+ Banks)',
    shortName: 'Plaid Banks',
    icon: '🏦',
    accentColor: '#06b6d4',
    category: 'banking',
    connectionProtocol: 'plaid',
    liveApiSupported: true,
    defaultReadOnly: true,
    liquidRoute: '/liquid/banking',
    description: 'Connect checking, savings, HYSA, loans, and credit cards across 12,000+ institutions via Plaid.',
    scopes: DEFAULT_READ_SCOPES_FINANCE,
    operations: PLAID_BANKING_OPS,
    credentialFields: PLAID_BANK_CREDS,
    habitStarterPrompt: 'Deliver a weekly cashflow audit across all my Plaid-linked bank accounts and credit cards.',
  },
  {
    id: 'chase_bank',
    name: 'Chase / JPMorgan',
    shortName: 'Chase',
    icon: '🔷',
    accentColor: '#1d4ed8',
    category: 'banking',
    connectionProtocol: 'plaid',
    liveApiSupported: true,
    defaultReadOnly: true,
    liquidRoute: '/liquid/banking',
    description: 'Checking, savings, Chase Ink / Sapphire cards, and Private Client balances.',
    scopes: DEFAULT_READ_SCOPES_FINANCE,
    operations: PLAID_BANKING_OPS,
    credentialFields: PLAID_BANK_CREDS,
    habitStarterPrompt: 'Summarize my Chase checking balance, Sapphire/Ink spending, and upcoming auto-pays.',
  },
  {
    id: 'bank_of_america',
    name: 'Bank of America',
    shortName: 'BofA',
    icon: '🔴',
    accentColor: '#dc2626',
    category: 'banking',
    connectionProtocol: 'plaid',
    liveApiSupported: true,
    defaultReadOnly: true,
    liquidRoute: '/liquid/banking',
    description: 'Personal & business checking, Preferred Rewards, and Merrill-linked cash overview.',
    scopes: DEFAULT_READ_SCOPES_FINANCE,
    operations: PLAID_BANKING_OPS,
    credentialFields: PLAID_BANK_CREDS,
    habitStarterPrompt: 'Check my Bank of America balances, large debits, and weekly spending velocity.',
  },
  {
    id: 'wells_fargo',
    name: 'Wells Fargo',
    shortName: 'Wells Fargo',
    icon: '🟡',
    accentColor: '#d97706',
    category: 'banking',
    connectionProtocol: 'plaid',
    liveApiSupported: true,
    defaultReadOnly: true,
    liquidRoute: '/liquid/banking',
    description: 'Personal & commercial checking, savings, mortgage escrow, and card balances.',
    scopes: DEFAULT_READ_SCOPES_FINANCE,
    operations: PLAID_BANKING_OPS,
    credentialFields: PLAID_BANK_CREDS,
    habitStarterPrompt: 'Audit my Wells Fargo accounts for balance changes and upcoming recurring bills.',
  },
  {
    id: 'citibank',
    name: 'Citibank',
    shortName: 'Citi',
    icon: '🌐',
    accentColor: '#0369a1',
    category: 'banking',
    connectionProtocol: 'plaid',
    liveApiSupported: true,
    defaultReadOnly: true,
    liquidRoute: '/liquid/banking',
    description: 'Global checking, savings, Citi Double Cash / Strata cards, and multi-currency alerts.',
    scopes: DEFAULT_READ_SCOPES_FINANCE,
    operations: PLAID_BANKING_OPS,
    credentialFields: PLAID_BANK_CREDS,
    habitStarterPrompt: 'Review my Citibank balances, international charges, and statement due dates.',
  },
  {
    id: 'american_express',
    name: 'American Express',
    shortName: 'Amex',
    icon: '💳',
    accentColor: '#0284c7',
    category: 'banking',
    connectionProtocol: 'plaid',
    liveApiSupported: true,
    defaultReadOnly: true,
    liquidRoute: '/liquid/banking',
    description: 'Track Platinum, Gold, and Business card spend categories, rewards points, and statement due dates.',
    scopes: DEFAULT_READ_SCOPES_FINANCE,
    operations: PLAID_BANKING_OPS,
    credentialFields: PLAID_BANK_CREDS,
    habitStarterPrompt: 'Break down my American Express card spend by category and flag duplicate subscriptions.',
  },
  {
    id: 'capital_one',
    name: 'Capital One',
    shortName: 'Capital One',
    icon: '🛡️',
    accentColor: '#ef4444',
    category: 'banking',
    connectionProtocol: 'plaid',
    liveApiSupported: true,
    defaultReadOnly: true,
    liquidRoute: '/liquid/banking',
    description: '360 Checking/Savings, Venture X & Spark business card monitoring and alerts.',
    scopes: DEFAULT_READ_SCOPES_FINANCE,
    operations: PLAID_BANKING_OPS,
    credentialFields: PLAID_BANK_CREDS,
    habitStarterPrompt: 'Check my Capital One 360 balances, Venture X statement, and savings interest.',
  },
  {
    id: 'mercury_banking',
    name: 'Mercury Business Banking',
    shortName: 'Mercury',
    icon: '⚗️',
    accentColor: '#6366f1',
    category: 'banking',
    connectionProtocol: 'api_key',
    liveApiSupported: true,
    defaultReadOnly: true,
    liquidRoute: '/liquid/treasury',
    description: 'Direct Mercury API for operating cash, treasury yield, runway calculation, and AP payouts.',
    scopes: [
      ...DEFAULT_READ_SCOPES_FINANCE,
      { id: 'ach_write', label: 'Stage ACH payouts (approval required)', defaultEnabled: false, riskLevel: 'financial_sensitive' },
    ],
    operations: [
      { id: 'get_balances', label: 'Treasury & Account Balances', riskLevel: 'read', description: 'Live GET /api/v1/accounts' },
      { id: 'get_transactions', label: 'Recent Wires & ACH', riskLevel: 'read', description: 'Inspect treasury cashflow items' },
      { id: 'stage_ach', label: 'Stage ACH Transfer', riskLevel: 'financial_sensitive', description: 'Requires explicit human approval' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Company Treasury Name', placeholder: 'Operating & Treasury' },
      { key: 'apiKey', label: 'Mercury API Token', placeholder: 'secret-token:...', secret: true },
    ],
    habitStarterPrompt: 'Deliver a Mercury treasury snapshot with operating balance, net burn, and runway months.',
  },
  {
    id: 'brex_ramp',
    name: 'Brex / Ramp Corporate Cards',
    shortName: 'Brex/Ramp',
    icon: '🧾',
    accentColor: '#f59e0b',
    category: 'banking',
    connectionProtocol: 'api_key',
    liveApiSupported: false,
    defaultReadOnly: true,
    liquidRoute: '/liquid/ap-spend',
    description: 'Corporate card spend velocity, vendor limits, missing receipts, and SaaS renewal alerts.',
    scopes: DEFAULT_READ_SCOPES_FINANCE,
    operations: [
      { id: 'get_balances', label: 'Card Utilization & Cash', riskLevel: 'read', description: 'Check monthly burn & credit limit usage' },
      { id: 'get_transactions', label: 'Flag Uncategorized Spend', riskLevel: 'read', description: 'Audit recent vendor charges & receipts' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Spend Platform Label', placeholder: 'Ramp Corporate' },
      { key: 'apiKey', label: 'Read-Only API Key', placeholder: 'ramp_... or brx_...', secret: true },
    ],
    habitStarterPrompt: 'Summarize corporate card spend on Brex/Ramp and highlight top 5 vendors or missing receipts.',
  },
  {
    id: 'stripe_billing',
    name: 'Stripe Revenue & Payouts',
    shortName: 'Stripe',
    icon: '💸',
    accentColor: '#8b5cf6',
    category: 'banking',
    connectionProtocol: 'api_key',
    liveApiSupported: true,
    defaultReadOnly: true,
    liquidRoute: '/liquid/treasury',
    description: 'Direct Stripe restricted key integration for live available/pending balances, MRR, and payouts.',
    scopes: DEFAULT_READ_SCOPES_FINANCE,
    operations: [
      { id: 'get_balances', label: 'Live Stripe Balance', riskLevel: 'read', description: 'GET /v1/balance available & pending' },
      { id: 'get_transactions', label: 'Recent Payouts & MRR', riskLevel: 'read', description: 'Check recent payouts & failed charges' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Stripe Account', placeholder: 'Production Stripe' },
      { key: 'apiKey', label: 'Stripe Restricted Key', placeholder: 'rk_live_...', secret: true },
    ],
    habitStarterPrompt: 'Check Stripe available/pending balance, daily gross volume, and any failed subscription renewals.',
  },
  {
    id: 'quickbooks_xero',
    name: 'QuickBooks Online & Xero',
    shortName: 'QBO / Xero',
    icon: '📒',
    accentColor: '#10b981',
    category: 'banking',
    connectionProtocol: 'oauth2',
    liveApiSupported: false,
    defaultReadOnly: true,
    liquidRoute: '/liquid/accounting',
    description: 'Sync P&L, balance sheet, AR/AP aging, and GAAP journal close drafts with Liquid.',
    scopes: [
      ...DEFAULT_READ_SCOPES_FINANCE,
      { id: 'journal_write', label: 'Stage journal entries (approval required)', defaultEnabled: false, riskLevel: 'financial_sensitive' },
    ],
    operations: [
      { id: 'get_balances', label: 'P&L & AR/AP Summary', riskLevel: 'read', description: 'Read monthly revenue, EBITDA & overdue AR' },
      { id: 'post_journal_entry', label: 'Stage Journal Entry', riskLevel: 'financial_sensitive', description: 'Requires explicit human approval' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Company Realm / Org ID', placeholder: '1234567890' },
      { key: 'accessToken', label: 'OAuth Access Token', placeholder: 'eyJ...', secret: true },
    ],
    habitStarterPrompt: 'Summarize my QuickBooks/Xero P&L trend, overdue AR invoices, and month-end close items.',
  },

  // ── 3. Calendars (5) ───────────────────────────────────────────────────────
  {
    id: 'google_calendar',
    name: 'Google Calendar',
    shortName: 'Google Cal',
    icon: '📅',
    accentColor: '#4285f4',
    category: 'calendars',
    connectionProtocol: 'oauth2',
    liveApiSupported: true,
    defaultReadOnly: true,
    description: 'Read upcoming meetings, detect conflicts, find open focus blocks, and create invites.',
    scopes: DEFAULT_CAL_SCOPES,
    operations: [
      { id: 'list_events', label: 'Upcoming Schedule', riskLevel: 'read', description: 'Read next events via Google Calendar API' },
      { id: 'create_event', label: 'Create Calendar Event', riskLevel: 'write', description: 'Requires approval before creating invite' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Google Calendar Email', placeholder: 'you@company.com' },
      { key: 'accessToken', label: 'OAuth Access Token', placeholder: 'ya29....', secret: true },
    ],
    habitStarterPrompt: 'Prep my day from Google Calendar: meetings, prep notes, conflicts, and open focus blocks.',
  },
  {
    id: 'apple_calendar',
    name: 'Apple iCloud Calendar / CalDAV',
    shortName: 'Apple Cal',
    icon: '🍎',
    accentColor: '#f43f5e',
    category: 'calendars',
    connectionProtocol: 'caldav_ics',
    liveApiSupported: false,
    defaultReadOnly: true,
    description: 'Universal RFC-5545 .ics calendar invites & iCloud scheduling for macOS and iOS.',
    scopes: DEFAULT_CAL_SCOPES,
    operations: [
      { id: 'list_events', label: 'Agenda Preview', riskLevel: 'read', description: 'Preview upcoming iCloud schedule' },
      { id: 'create_event', label: 'Generate .ICS Invite', riskLevel: 'write', description: 'Requires approval to generate invite' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Apple ID / Calendar Label', placeholder: 'name@icloud.com' },
    ],
    habitStarterPrompt: 'Outline my Apple Calendar schedule and suggest the best deep-work windows.',
  },
  {
    id: 'outlook_calendar',
    name: 'Microsoft Outlook / 365 Calendar',
    shortName: 'Outlook Cal',
    icon: '🗓️',
    accentColor: '#0078d4',
    category: 'calendars',
    connectionProtocol: 'oauth2',
    liveApiSupported: true,
    defaultReadOnly: true,
    description: 'Microsoft Graph calendar read, Teams meeting lookup, and free/busy coordination.',
    scopes: DEFAULT_CAL_SCOPES,
    operations: [
      { id: 'list_events', label: 'List Outlook Events', riskLevel: 'read', description: 'GET MS Graph /me/events' },
      { id: 'create_event', label: 'Book Outlook Meeting', riskLevel: 'write', description: 'Requires approval before booking' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Microsoft 365 Email', placeholder: 'exec@company.com' },
      { key: 'accessToken', label: 'MS Graph Token', placeholder: 'Bearer token', secret: true },
    ],
    habitStarterPrompt: 'Review my Outlook/Teams meetings today and surface prep actions for external calls.',
  },
  {
    id: 'calendly',
    name: 'Calendly',
    shortName: 'Calendly',
    icon: '⏰',
    accentColor: '#006bff',
    category: 'calendars',
    connectionProtocol: 'oauth2',
    liveApiSupported: false,
    defaultReadOnly: true,
    description: 'Track booked discovery calls, share booking links, and prep prospect dossiers.',
    scopes: DEFAULT_CAL_SCOPES,
    operations: [
      { id: 'list_events', label: 'Booked Calls', riskLevel: 'read', description: 'Review upcoming Calendly bookings' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Calendly Booking URL', placeholder: 'https://calendly.com/you/30min' },
      { key: 'accessToken', label: 'Personal Access Token', placeholder: 'eyJ...', secret: true },
    ],
    habitStarterPrompt: 'List today’s Calendly discovery calls with quick talking points for each invitee.',
  },
  {
    id: 'notion_calendar',
    name: 'Notion Calendar',
    shortName: 'Notion Cal',
    icon: '⬛',
    accentColor: '#94a3b8',
    category: 'calendars',
    connectionProtocol: 'oauth2',
    liveApiSupported: false,
    defaultReadOnly: true,
    description: 'Time-block Notion project deadlines alongside personal and work calendars.',
    scopes: DEFAULT_CAL_SCOPES,
    operations: [
      { id: 'list_events', label: 'Time-Blocks & Deadlines', riskLevel: 'read', description: 'Inspect linked calendar milestones' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Workspace Email', placeholder: 'you@company.com' },
    ],
    habitStarterPrompt: 'Check my Notion Calendar deadlines this week and recommend time blocks.',
  },

  // ── 4. Email & Messaging (7) ───────────────────────────────────────────────
  {
    id: 'gmail',
    name: 'Gmail',
    shortName: 'Gmail',
    icon: '✉️',
    accentColor: '#ea4335',
    category: 'email_messaging',
    connectionProtocol: 'oauth2',
    liveApiSupported: true,
    defaultReadOnly: true,
    description: 'Triage unread threads, highlight urgent replies, and stage drafts with human approval.',
    scopes: DEFAULT_MAIL_SCOPES,
    operations: [
      { id: 'list_messages', label: 'Triage Inbox', riskLevel: 'read', description: 'Read recent Gmail threads' },
      { id: 'send_email', label: 'Send Reply', riskLevel: 'write', description: 'Requires approval before sending' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Gmail Address', placeholder: 'you@gmail.com' },
      { key: 'accessToken', label: 'Gmail OAuth Token', placeholder: 'ya29....', secret: true },
    ],
    habitStarterPrompt: 'Triage my Gmail inbox into Act Now, Waiting, and Archive — draft replies for the top 2.',
  },
  {
    id: 'outlook_mail',
    name: 'Microsoft Outlook Mail',
    shortName: 'Outlook Mail',
    icon: '📧',
    accentColor: '#0078d4',
    category: 'email_messaging',
    connectionProtocol: 'oauth2',
    liveApiSupported: true,
    defaultReadOnly: true,
    description: 'Microsoft 365 inbox triage, flagged messages, and executive response drafting.',
    scopes: DEFAULT_MAIL_SCOPES,
    operations: [
      { id: 'list_messages', label: 'Read Outlook Inbox', riskLevel: 'read', description: 'GET MS Graph /me/messages' },
      { id: 'send_email', label: 'Send Outlook Email', riskLevel: 'write', description: 'Requires approval before sending' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Outlook Email', placeholder: 'you@company.com' },
      { key: 'accessToken', label: 'MS Graph Token', placeholder: 'Bearer token', secret: true },
    ],
    habitStarterPrompt: 'Summarize priority Outlook emails from clients and leadership awaiting my response.',
  },
  {
    id: 'apple_mail',
    name: 'Apple iCloud Mail',
    shortName: 'Apple Mail',
    icon: '🕊️',
    accentColor: '#38bdf8',
    category: 'email_messaging',
    connectionProtocol: 'caldav_ics',
    liveApiSupported: false,
    defaultReadOnly: true,
    description: 'Prepare clean executive drafts and mailto launch links for Apple Mail.',
    scopes: DEFAULT_MAIL_SCOPES,
    operations: [
      { id: 'list_messages', label: 'Draft Queue Summary', riskLevel: 'read', description: 'Review drafted replies' },
      { id: 'send_email', label: 'Prepare Mailto Draft', riskLevel: 'write', description: 'Requires approval before launching' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'iCloud Email', placeholder: 'name@icloud.com' },
    ],
    habitStarterPrompt: 'Draft concise follow-ups for my key Apple Mail conversations.',
  },
  {
    id: 'slack',
    name: 'Slack',
    shortName: 'Slack',
    icon: '💬',
    accentColor: '#a855f7',
    category: 'email_messaging',
    connectionProtocol: 'webhook',
    liveApiSupported: true,
    defaultReadOnly: true,
    description: 'Post habit briefings, alerts, and team digests via Slack Webhook or Bot Token.',
    scopes: DEFAULT_MAIL_SCOPES,
    operations: [
      { id: 'list_messages', label: 'Channel Digest Preview', riskLevel: 'read', description: 'Preview recent mentions & threads' },
      { id: 'post_message', label: 'Post to Channel', riskLevel: 'write', description: 'Requires approval before posting' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Default Channel', placeholder: '#executive-ops' },
      { key: 'webhookUrl', label: 'Slack Incoming Webhook URL', placeholder: 'https://hooks.slack.com/services/...', secret: true },
      { key: 'accessToken', label: 'Or Bot Token (xoxb-)', placeholder: 'xoxb-...', secret: true },
    ],
    habitStarterPrompt: 'Summarize my Slack highlights and stage a crisp morning standup post.',
  },
  {
    id: 'microsoft_teams',
    name: 'Microsoft Teams',
    shortName: 'MS Teams',
    icon: '👥',
    accentColor: '#6264a7',
    category: 'email_messaging',
    connectionProtocol: 'webhook',
    liveApiSupported: true,
    defaultReadOnly: true,
    description: 'Deliver scheduled summaries and executive cards to Teams channels via HTTPS webhook.',
    scopes: DEFAULT_MAIL_SCOPES,
    operations: [
      { id: 'post_message', label: 'Send Teams Card', riskLevel: 'write', description: 'Requires approval before posting' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Channel Label', placeholder: 'Leadership Updates' },
      { key: 'webhookUrl', label: 'Teams Workflow Webhook URL', placeholder: 'https://...', secret: true },
    ],
    habitStarterPrompt: 'Draft a leadership status update ready to send to Microsoft Teams.',
  },
  {
    id: 'discord_webhook',
    name: 'Discord',
    shortName: 'Discord',
    icon: '🎮',
    accentColor: '#5865f2',
    category: 'email_messaging',
    connectionProtocol: 'webhook',
    liveApiSupported: true,
    defaultReadOnly: true,
    description: 'Push automated community updates, habit alerts, or trading summaries to Discord.',
    scopes: DEFAULT_MAIL_SCOPES,
    operations: [
      { id: 'post_message', label: 'Post to Discord Webhook', riskLevel: 'write', description: 'Requires approval before posting' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Server / Channel', placeholder: '#maya-alerts' },
      { key: 'webhookUrl', label: 'Discord Webhook URL', placeholder: 'https://discord.com/api/webhooks/...', secret: true },
    ],
    habitStarterPrompt: 'Prepare a clean Discord update summarizing today’s top wins and habit alerts.',
  },
  {
    id: 'twilio_whatsapp_sms',
    name: 'Twilio SMS / WhatsApp Alerts',
    shortName: 'SMS/WhatsApp',
    icon: '📱',
    accentColor: '#f43f5e',
    category: 'email_messaging',
    connectionProtocol: 'api_key',
    liveApiSupported: false,
    defaultReadOnly: true,
    description: 'Deliver high-priority habit nudges and time-sensitive approvals to SMS or WhatsApp.',
    scopes: DEFAULT_MAIL_SCOPES,
    operations: [
      { id: 'post_message', label: 'Send SMS / WhatsApp', riskLevel: 'write', description: 'Requires approval before dispatching' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Destination Phone', placeholder: '+15551234567' },
      { key: 'apiKey', label: 'Twilio Account SID', placeholder: 'AC...', secret: false },
      { key: 'apiSecret', label: 'Twilio Auth Token', placeholder: 'Auth token', secret: true },
    ],
    habitStarterPrompt: 'Send me a 1-line SMS reminder when an urgent meeting or financial alert triggers.',
  },

  // ── 5. Docs, Tasks & Drive (7) ─────────────────────────────────────────────
  {
    id: 'google_drive',
    name: 'Google Drive & Docs',
    shortName: 'Google Drive',
    icon: '📁',
    accentColor: '#34a853',
    category: 'productivity',
    connectionProtocol: 'oauth2',
    liveApiSupported: true,
    defaultReadOnly: true,
    description: 'Search recent Drive documents, spreadsheets, decks, and investor memos.',
    scopes: DEFAULT_WORK_SCOPES,
    operations: [
      { id: 'list_items', label: 'Recent Files & Docs', riskLevel: 'read', description: 'GET Drive v3 recent files' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Google Account', placeholder: 'you@company.com' },
      { key: 'accessToken', label: 'Drive OAuth Token', placeholder: 'ya29....', secret: true },
    ],
    habitStarterPrompt: 'List the most recently updated Google Drive docs I need to review before today’s meetings.',
  },
  {
    id: 'notion',
    name: 'Notion',
    shortName: 'Notion',
    icon: '📝',
    accentColor: '#e2e8f0',
    category: 'productivity',
    connectionProtocol: 'api_key',
    liveApiSupported: true,
    defaultReadOnly: true,
    description: 'Query databases, save executive memos, and log Maya habit outputs straight into Notion.',
    scopes: DEFAULT_WORK_SCOPES,
    operations: [
      { id: 'list_items', label: 'Search Pages & Databases', riskLevel: 'read', description: 'POST /v1/search in Notion' },
      { id: 'create_item', label: 'Create Notion Page', riskLevel: 'write', description: 'Requires approval before creating' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Default Page / DB ID', placeholder: '32-char Notion ID' },
      { key: 'apiKey', label: 'Notion Integration Token', placeholder: 'ntn_... or secret_...', secret: true },
    ],
    habitStarterPrompt: 'Check my active Notion sprint pages and capture today’s key takeaways.',
  },
  {
    id: 'todoist',
    name: 'Todoist',
    shortName: 'Todoist',
    icon: '✅',
    accentColor: '#e44332',
    category: 'productivity',
    connectionProtocol: 'api_key',
    liveApiSupported: true,
    defaultReadOnly: true,
    description: 'Read today’s due tasks, overdue items, and create quick follow-up tasks via REST v2.',
    scopes: DEFAULT_WORK_SCOPES,
    operations: [
      { id: 'list_items', label: 'Due & Overdue Tasks', riskLevel: 'read', description: 'Live GET /rest/v2/tasks' },
      { id: 'create_item', label: 'Add Todoist Task', riskLevel: 'write', description: 'Requires approval before creating' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Todoist Label', placeholder: 'Personal & Work' },
      { key: 'apiKey', label: 'Todoist API Token', placeholder: 'Personal API token', secret: true },
    ],
    habitStarterPrompt: 'List my top 3 overdue and due-today Todoist tasks and suggest a time-boxed order.',
  },
  {
    id: 'linear',
    name: 'Linear',
    shortName: 'Linear',
    icon: '🎯',
    accentColor: '#5e6ad2',
    category: 'productivity',
    connectionProtocol: 'api_key',
    liveApiSupported: true,
    defaultReadOnly: true,
    description: 'Track product cycles, engineering blockers, and file action issues via Linear GraphQL.',
    scopes: DEFAULT_WORK_SCOPES,
    operations: [
      { id: 'list_items', label: 'Active Cycle Issues', riskLevel: 'read', description: 'Query open Linear issues' },
      { id: 'create_item', label: 'Create Issue', riskLevel: 'write', description: 'Requires approval before creating' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Team ID / Key', placeholder: 'OPS' },
      { key: 'apiKey', label: 'Linear API Key', placeholder: 'lin_api_...', secret: true },
    ],
    habitStarterPrompt: 'Highlight blocked or high-priority Linear issues in our current cycle.',
  },
  {
    id: 'asana_trello',
    name: 'Asana / Trello',
    shortName: 'Asana/Trello',
    icon: '📋',
    accentColor: '#f06a6a',
    category: 'productivity',
    connectionProtocol: 'api_key',
    liveApiSupported: false,
    defaultReadOnly: true,
    description: 'Review project board status, upcoming milestones, and overdue deliverables.',
    scopes: DEFAULT_WORK_SCOPES,
    operations: [
      { id: 'list_items', label: 'Upcoming Milestones', riskLevel: 'read', description: 'Inspect open board tasks' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Board / Project Name', placeholder: 'Q1 Launch Plan' },
      { key: 'apiKey', label: 'Personal Access Token', placeholder: 'PAT token', secret: true },
    ],
    habitStarterPrompt: 'Give me a milestone status check from my Asana/Trello boards.',
  },
  {
    id: 'dropbox_onedrive',
    name: 'Dropbox / OneDrive',
    shortName: 'Cloud Drive',
    icon: '☁️',
    accentColor: '#0061ff',
    category: 'productivity',
    connectionProtocol: 'oauth2',
    liveApiSupported: false,
    defaultReadOnly: true,
    description: 'Reference shared contracts, PDFs, and financial exports stored in Dropbox or OneDrive.',
    scopes: DEFAULT_WORK_SCOPES,
    operations: [
      { id: 'list_items', label: 'Recent Shared Files', riskLevel: 'read', description: 'Inspect recently modified folders' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Account Email', placeholder: 'you@company.com' },
      { key: 'accessToken', label: 'OAuth Access Token', placeholder: 'Bearer token', secret: true },
    ],
    habitStarterPrompt: 'Surface newly added contracts or exports in Dropbox/OneDrive.',
  },
  {
    id: 'apple_notes_reminders',
    name: 'Apple Notes & Reminders',
    shortName: 'Apple Notes',
    icon: '🗒️',
    accentColor: '#facc15',
    category: 'productivity',
    connectionProtocol: 'caldav_ics',
    liveApiSupported: false,
    defaultReadOnly: true,
    description: 'Export crisp habit summaries and reminder lists tailored for Apple Notes & Shortcuts.',
    scopes: DEFAULT_WORK_SCOPES,
    operations: [
      { id: 'list_items', label: 'Reminder Snapshot', riskLevel: 'read', description: 'Preview daily reminder queue' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'iCloud Label', placeholder: 'Personal Notes' },
    ],
    habitStarterPrompt: 'Generate a structured daily note and checklist ready for Apple Notes & Reminders.',
  },

  // ── 6. CRM, Commerce & Dev (5) ─────────────────────────────────────────────
  {
    id: 'hubspot',
    name: 'HubSpot CRM',
    shortName: 'HubSpot',
    icon: '🧲',
    accentColor: '#ff7a59',
    category: 'crm_dev',
    connectionProtocol: 'api_key',
    liveApiSupported: true,
    defaultReadOnly: true,
    description: 'Search contacts, review active pipeline deals, and log executive follow-ups.',
    scopes: DEFAULT_WORK_SCOPES,
    operations: [
      { id: 'list_items', label: 'Pipeline & Contacts', riskLevel: 'read', description: 'Search HubSpot CRM contacts' },
      { id: 'create_item', label: 'Upsert Contact', riskLevel: 'write', description: 'Requires approval before writing' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Portal Name', placeholder: 'Growth CRM' },
      { key: 'apiKey', label: 'Private App Token', placeholder: 'pat-na1-...', secret: true },
    ],
    habitStarterPrompt: 'Review my HubSpot pipeline deals closing this month and flag stalled follow-ups.',
  },
  {
    id: 'salesforce',
    name: 'Salesforce CRM',
    shortName: 'Salesforce',
    icon: '🌩️',
    accentColor: '#00a1e0',
    category: 'crm_dev',
    connectionProtocol: 'oauth2',
    liveApiSupported: false,
    defaultReadOnly: true,
    description: 'Inspect enterprise ARR opportunities, renewal health, and forecast coverage.',
    scopes: DEFAULT_WORK_SCOPES,
    operations: [
      { id: 'list_items', label: 'Enterprise Forecast', riskLevel: 'read', description: 'Review open ARR opportunities' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Instance URL', placeholder: 'https://yourorg.my.salesforce.com' },
      { key: 'accessToken', label: 'OAuth Token', placeholder: 'Bearer token', secret: true },
    ],
    habitStarterPrompt: 'Deliver a weekly Salesforce enterprise forecast and renewal risk briefing.',
  },
  {
    id: 'github',
    name: 'GitHub',
    shortName: 'GitHub',
    icon: '🐙',
    accentColor: '#cbd5e1',
    category: 'crm_dev',
    connectionProtocol: 'api_key',
    liveApiSupported: true,
    defaultReadOnly: true,
    description: 'Monitor open pull requests, CI status, release velocity, and code review queues.',
    scopes: DEFAULT_WORK_SCOPES,
    operations: [
      { id: 'list_items', label: 'Open PRs & Profile', riskLevel: 'read', description: 'Live GitHub REST API check' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Repo (owner/name)', placeholder: 'sentAIent/sentaient_conversion_hub_7382' },
      { key: 'apiKey', label: 'GitHub Token (Optional)', placeholder: 'ghp_... or github_pat_...', secret: true },
    ],
    habitStarterPrompt: 'Summarize open GitHub pull requests, failing checks, and review priorities.',
  },
  {
    id: 'shopify',
    name: 'Shopify',
    shortName: 'Shopify',
    icon: '🛍️',
    accentColor: '#95bf47',
    category: 'crm_dev',
    connectionProtocol: 'api_key',
    liveApiSupported: false,
    defaultReadOnly: true,
    description: 'Track daily store revenue, order count, AOV, refunds, and inventory alerts.',
    scopes: DEFAULT_READ_SCOPES_FINANCE,
    operations: [
      { id: 'get_balances', label: 'Store Sales Snapshot', riskLevel: 'read', description: 'Check GMV, orders & conversion' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Store Domain', placeholder: 'mystore.myshopify.com' },
      { key: 'apiKey', label: 'Admin Access Token', placeholder: 'shpat_...', secret: true },
    ],
    habitStarterPrompt: 'Report yesterday’s Shopify sales, AOV, top products, and low-inventory alerts.',
  },
  {
    id: 'zapier_make_n8n',
    name: 'Zapier / Make / n8n Webhook',
    shortName: 'Zapier / n8n',
    icon: '⚡',
    accentColor: '#ff4f00',
    category: 'crm_dev',
    connectionProtocol: 'webhook',
    liveApiSupported: true,
    defaultReadOnly: true,
    description: 'Connect Maya to 7,000+ external apps using SSRF-protected HTTPS automation webhooks.',
    scopes: [
      { id: 'webhook_dispatch', label: 'Dispatch signed JSON webhook (with approval)', defaultEnabled: false, riskLevel: 'write' },
    ],
    operations: [
      { id: 'fire_webhook', label: 'Trigger HTTPS Webhook', riskLevel: 'write', description: 'Requires approval before dispatching' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Workflow Name', placeholder: 'Zapier Executive Router' },
      { key: 'webhookUrl', label: 'HTTPS Webhook URL', placeholder: 'https://hooks.zapier.com/hooks/catch/...', secret: true },
    ],
    habitStarterPrompt: 'Trigger my Zapier/Make automation summary payload once reviewed.',
  },

  // ── 7. Health & Lifestyle (4) ──────────────────────────────────────────────
  {
    id: 'oura_ring',
    name: 'Oura Ring',
    shortName: 'Oura',
    icon: '💍',
    accentColor: '#38bdf8',
    category: 'health_lifestyle',
    connectionProtocol: 'api_key',
    liveApiSupported: true,
    defaultReadOnly: true,
    description: 'Pull daily readiness, sleep score, HRV, and recovery trends via Oura API v2.',
    scopes: DEFAULT_HEALTH_SCOPES,
    operations: [
      { id: 'get_readiness', label: 'Readiness & Sleep Score', riskLevel: 'read', description: 'Live GET /v2/usercollection/daily_readiness' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Profile Label', placeholder: 'Oura Gen 4' },
      { key: 'apiKey', label: 'Personal Access Token', placeholder: 'Oura API v2 token', secret: true },
    ],
    habitStarterPrompt: 'Check my Oura readiness and sleep score, then suggest how to pace today’s calendar.',
  },
  {
    id: 'whoop',
    name: 'WHOOP',
    shortName: 'WHOOP',
    icon: '⌚',
    accentColor: '#14b8a6',
    category: 'health_lifestyle',
    connectionProtocol: 'oauth2',
    liveApiSupported: false,
    defaultReadOnly: true,
    description: 'Recovery %, strain target, sleep performance, and resting heart rate tracking.',
    scopes: DEFAULT_HEALTH_SCOPES,
    operations: [
      { id: 'get_readiness', label: 'Recovery & Strain', riskLevel: 'read', description: 'Read daily recovery & strain budget' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Member Label', placeholder: 'WHOOP 4.0' },
      { key: 'accessToken', label: 'OAuth Access Token', placeholder: 'Bearer token', secret: true },
    ],
    habitStarterPrompt: 'Review my WHOOP recovery score and recommend today’s workout intensity.',
  },
  {
    id: 'apple_health',
    name: 'Apple Health',
    shortName: 'Apple Health',
    icon: '❤️',
    accentColor: '#f43f5e',
    category: 'health_lifestyle',
    connectionProtocol: 'caldav_ics',
    liveApiSupported: false,
    defaultReadOnly: true,
    description: 'Integrate daily steps, workouts, sleep duration, and mindfulness minutes via Shortcuts.',
    scopes: DEFAULT_HEALTH_SCOPES,
    operations: [
      { id: 'get_readiness', label: 'Daily Vitals Snapshot', riskLevel: 'read', description: 'Steps, sleep & active energy summary' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Device Name', placeholder: 'iPhone / Apple Watch' },
    ],
    habitStarterPrompt: 'Pair my Apple Health sleep and step trend with gentle posture and walk nudges.',
  },
  {
    id: 'spotify',
    name: 'Spotify',
    shortName: 'Spotify',
    icon: '🎧',
    accentColor: '#1db954',
    category: 'health_lifestyle',
    connectionProtocol: 'oauth2',
    liveApiSupported: false,
    defaultReadOnly: true,
    description: 'Match focus playlists, wind-down audio, and energy moods to your scheduled habits.',
    scopes: [
      { id: 'playback_read', label: 'Read playlists & listening mood', defaultEnabled: true, riskLevel: 'read' },
    ],
    operations: [
      { id: 'get_readiness', label: 'Mood & Focus Playlists', riskLevel: 'read', description: 'Suggest playlists for current habit' },
    ],
    credentialFields: [
      { key: 'accountLabel', label: 'Spotify Display Name', placeholder: 'My Spotify' },
      { key: 'accessToken', label: 'Spotify OAuth Token', placeholder: 'BQ...', secret: true },
    ],
    habitStarterPrompt: 'Recommend a Spotify focus or evening wind-down playlist matching my schedule.',
  },
];

export const MAYA_CONNECTION_BUNDLES = [
  {
    id: 'bundle_wealth_investing',
    icon: '📈',
    title: 'Wealth & Investing Pulse',
    description: 'Connect Plaid Investments, Charles Schwab, Fidelity, Chase, and American Express in 1 click (Sandbox Preview ready to upgrade to Live anytime).',
    appIds: ['plaid_investments', 'charles_schwab', 'fidelity_investments', 'chase_bank', 'american_express'],
  },
  {
    id: 'bundle_executive_day',
    icon: '🗓️',
    title: 'Executive Calendar & Inbox',
    description: 'Unify Google Calendar, Gmail, Slack, Notion, and Google Drive for daily morning dossiers and meeting prep.',
    appIds: ['google_calendar', 'gmail', 'slack', 'notion', 'google_drive'],
  },
  {
    id: 'bundle_founder_finance',
    icon: '🏦',
    title: 'Founder Treasury & Ops',
    description: 'Link Plaid Bank Link, Mercury, Stripe, QuickBooks/Xero, HubSpot, and Linear for complete operating clarity.',
    appIds: ['plaid_banking', 'mercury_banking', 'stripe_billing', 'quickbooks_xero', 'hubspot', 'linear'],
  },
  {
    id: 'bundle_flow_wellness',
    icon: '💓',
    title: 'Daily Flow & Wellness',
    description: 'Combine Oura Ring, Apple Health, Apple Calendar, Todoist, and Spotify so Maya paces habits to your recovery.',
    appIds: ['oura_ring', 'apple_health', 'apple_calendar', 'todoist', 'spotify'],
  },
];

const LEGACY_ID_MAP = {
  google_calendar: 'google_calendar',
  outlook_calendar: 'microsoft_calendar',
  apple_calendar: 'apple_caldav',
  calendly: 'calendly',
  gmail: 'gmail',
  outlook_mail: 'outlook_mail',
  plaid_banking: 'liquid_banking',
  plaid_investments: 'liquid_banking',
  stripe_billing: 'stripe_billing',
  mercury_banking: 'mercury_banking',
  quickbooks_xero: 'quickbooks_online',
  slack: 'slack',
  hubspot: 'hubspot',
  notion: 'notion',
  linear: 'linear_jira',
  zapier_make_n8n: 'webhook_automation',
};

export function createEmptyConnectedAppsState() {
  return {
    version: 1,
    connections: {},
    auditLog: [],
    lastSyncedAt: null,
  };
}

export function getCatalogApp(appId) {
  return MAYA_CONNECTED_APP_CATALOG.find((a) => a.id === appId) || null;
}

export function getAppsByCategory(categoryId = 'all', query = '') {
  const q = String(query || '').trim().toLowerCase();
  return MAYA_CONNECTED_APP_CATALOG.filter((app) => {
    const catOk = categoryId === 'all' || app.category === categoryId;
    if (!catOk) return false;
    if (!q) return true;
    return (
      app.name.toLowerCase().includes(q) ||
      app.shortName.toLowerCase().includes(q) ||
      app.description.toLowerCase().includes(q) ||
      app.category.toLowerCase().includes(q)
    );
  });
}

function emitChange(state) {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(MAYA_CONNECTED_APPS_CHANGE_EVENT, { detail: state }));
  } catch {}
}

export function stripSecretFields(obj = {}) {
  if (!obj || typeof obj !== 'object') return {};
  const clean = {};
  for (const [key, val] of Object.entries(obj)) {
    if (SECRET_FIELD_NAMES.has(key)) continue;
    if (typeof val === 'string' && /^(sk_|pk_|rk_|ya29\.|ghp_|github_pat_|xoxb-|pat-|secret_|ntn_|lin_api_|access-(production|sandbox|development)-)/i.test(val.trim())) {
      continue;
    }
    clean[key] = val;
  }
  return clean;
}

function syncToLegacyAdminStore(appId, entry) {
  const legacyId = LEGACY_ID_MAP[appId];
  if (!legacyId || typeof localStorage === 'undefined') return;
  try {
    const raw = localStorage.getItem(LEGACY_ADMIN_CONNECTOR_KEY);
    const current = raw ? JSON.parse(raw) : {};
    if (!entry) {
      delete current[legacyId];
    } else {
      current[legacyId] = {
        ...(current[legacyId] || {}),
        connectorId: legacyId,
        accountLabel: entry.accountLabel || '',
        ...(entry.credentials?.accessToken ? { accessToken: entry.credentials.accessToken } : {}),
        ...(entry.credentials?.apiKey ? { apiKey: entry.credentials.apiKey } : {}),
        ...(entry.credentials?.webhookUrl ? { webhookUrl: entry.credentials.webhookUrl } : {}),
        ...(entry.credentials?.plaidAccessToken ? { plaidAccessToken: entry.credentials.plaidAccessToken } : {}),
        updatedAt: Date.now(),
      };
    }
    localStorage.setItem(LEGACY_ADMIN_CONNECTOR_KEY, JSON.stringify(current));
  } catch {}
}

export function normalizeConnectedAppsState(raw) {
  if (!raw || typeof raw !== 'object') return createEmptyConnectedAppsState();
  return {
    version: 1,
    connections: raw.connections && typeof raw.connections === 'object' ? raw.connections : {},
    auditLog: Array.isArray(raw.auditLog) ? raw.auditLog.slice(0, MAX_CONNECTION_AUDIT_ENTRIES) : [],
    lastSyncedAt: raw.lastSyncedAt ? String(raw.lastSyncedAt) : null,
  };
}

export function loadConnectedAppsState() {
  if (typeof localStorage === 'undefined') return createEmptyConnectedAppsState();
  try {
    const raw = localStorage.getItem(MAYA_CONNECTED_APPS_STORAGE_KEY);
    if (!raw) return createEmptyConnectedAppsState();
    return normalizeConnectedAppsState(JSON.parse(raw));
  } catch {
    return createEmptyConnectedAppsState();
  }
}

export function saveConnectedAppsState(state, { emit = true } = {}) {
  const normalized = normalizeConnectedAppsState(state);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(MAYA_CONNECTED_APPS_STORAGE_KEY, JSON.stringify(normalized));
    } catch {}
  }
  if (emit) emitChange(normalized);
  return normalized;
}

export function connectApp(stateInput, appId, opts = {}) {
  const spec = getCatalogApp(appId);
  if (!spec) return normalizeConnectedAppsState(stateInput);
  const state = normalizeConnectedAppsState(stateInput);
  const existing = state.connections[appId];
  const defaultScopes = {};
  for (const s of spec.scopes) {
    defaultScopes[s.id] = Boolean(s.defaultEnabled);
  }
  const mode = opts.mode === 'live' ? 'live' : 'sandbox';
  const entry = {
    appId,
    mode,
    accountLabel: String(opts.accountLabel || existing?.accountLabel || (mode === 'sandbox' ? `${spec.shortName} Sandbox` : `${spec.shortName} Account`)).trim().slice(0, 80),
    credentials: {
      ...(existing?.credentials || {}),
      ...(opts.credentials || {}),
    },
    scopes: opts.scopes ? { ...defaultScopes, ...opts.scopes } : (existing?.scopes || defaultScopes),
    readOnly: opts.readOnly !== undefined ? Boolean(opts.readOnly) : (existing?.readOnly ?? spec.defaultReadOnly),
    allowInHabits: opts.allowInHabits !== undefined ? Boolean(opts.allowInHabits) : (existing?.allowInHabits ?? true),
    requireWriteApproval: opts.requireWriteApproval !== undefined ? Boolean(opts.requireWriteApproval) : (existing?.requireWriteApproval ?? true),
    status: mode === 'live' ? 'connected_live' : 'connected_sandbox',
    connectedAt: existing?.connectedAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lastCheckedAt: opts.lastCheckedAt || existing?.lastCheckedAt || null,
  };
  const next = saveConnectedAppsState({
    ...state,
    connections: {
      ...state.connections,
      [appId]: entry,
    },
    auditLog: [
      {
        id: `conn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        appId,
        appName: spec.shortName,
        operation: existing ? 'update_connection' : 'connect',
        mode,
        status: 'ok',
        summary: `${existing ? 'Updated' : 'Connected'} ${spec.name} (${mode === 'live' ? 'Live' : 'Sandbox Preview'}).`,
        timestamp: new Date().toISOString(),
      },
      ...state.auditLog,
    ].slice(0, MAX_CONNECTION_AUDIT_ENTRIES),
  });
  syncToLegacyAdminStore(appId, entry);
  return next;
}

export function disconnectApp(stateInput, appId) {
  const state = normalizeConnectedAppsState(stateInput);
  const spec = getCatalogApp(appId);
  const nextConnections = { ...state.connections };
  delete nextConnections[appId];
  const next = saveConnectedAppsState({
    ...state,
    connections: nextConnections,
    auditLog: [
      {
        id: `conn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        appId,
        appName: spec?.shortName || appId,
        operation: 'disconnect',
        mode: 'none',
        status: 'ok',
        summary: `Disconnected ${spec?.name || appId}.`,
        timestamp: new Date().toISOString(),
      },
      ...state.auditLog,
    ].slice(0, MAX_CONNECTION_AUDIT_ENTRIES),
  });
  syncToLegacyAdminStore(appId, null);
  return next;
}

export function updateAppPermissions(stateInput, appId, patch = {}) {
  const state = normalizeConnectedAppsState(stateInput);
  const existing = state.connections[appId];
  if (!existing) return state;
  return connectApp(state, appId, {
    ...existing,
    ...patch,
    scopes: patch.scopes ? { ...existing.scopes, ...patch.scopes } : existing.scopes,
  });
}

export function connectBundleSandbox(stateInput, bundleId) {
  const bundle = MAYA_CONNECTION_BUNDLES.find((b) => b.id === bundleId);
  if (!bundle) return normalizeConnectedAppsState(stateInput);
  let state = normalizeConnectedAppsState(stateInput);
  for (const appId of bundle.appIds) {
    if (!state.connections[appId]) {
      state = connectApp(state, appId, { mode: 'sandbox', readOnly: true, allowInHabits: true, requireWriteApproval: true });
    }
  }
  return state;
}

export function getConnectedAppsList(stateInput) {
  const state = normalizeConnectedAppsState(stateInput);
  return Object.values(state.connections)
    .map((entry) => ({
      ...entry,
      spec: getCatalogApp(entry.appId),
    }))
    .filter((item) => Boolean(item.spec));
}

export function getHabitEligibleApps(stateInput) {
  return getConnectedAppsList(stateInput).filter((item) => item.allowInHabits !== false);
}

/**
 * Returns a compact, SECRET-FREE summary for Maya chat context.
 */
export function buildSafeConnectionsContextForMaya(stateInput) {
  const list = getConnectedAppsList(stateInput);
  if (list.length === 0) return { count: 0, apps: [], summary: 'No external apps or financial institutions connected yet.' };
  const apps = list.map((item) => ({
    id: item.appId,
    name: item.spec.shortName,
    category: item.spec.category,
    mode: item.mode,
    readOnly: Boolean(item.readOnly),
    enabledScopes: Object.entries(item.scopes || {})
      .filter(([, v]) => Boolean(v))
      .map(([k]) => k),
  }));
  const summary = `Connected apps (${apps.length}): ${apps.map((a) => `${a.name} [${a.mode}${a.readOnly ? ', read-only' : ''}]`).join(', ')}. Never request or print raw credentials.`;
  return { count: apps.length, apps, summary };
}

/**
 * Strips all secret fields (tokens, API keys, secrets, webhook URLs) before export.
 */
export function exportConnectedAppsSanitizedJson(stateInput) {
  const state = normalizeConnectedAppsState(stateInput);
  const sanitizedConnections = {};
  for (const [id, entry] of Object.entries(state.connections)) {
    sanitizedConnections[id] = {
      ...stripSecretFields(entry),
      appId: id,
      mode: entry.mode,
      accountLabel: entry.accountLabel || '',
      scopes: entry.scopes || {},
      readOnly: Boolean(entry.readOnly),
      allowInHabits: entry.allowInHabits !== false,
      requireWriteApproval: entry.requireWriteApproval !== false,
      connectedAt: entry.connectedAt,
      updatedAt: entry.updatedAt,
    };
  }
  return JSON.stringify(
    {
      schema: 'sentaient_maya_connected_apps_v1',
      secretsStripped: true,
      exportedAt: new Date().toISOString(),
      connections: sanitizedConnections,
      auditLog: state.auditLog.slice(0, MAX_CONNECTION_AUDIT_ENTRIES),
    },
    null,
    2
  );
}

/**
 * Transparent, clearly-tagged sandbox preview data so users can test investing,
 * banking, calendar, inbox, task, and health workflows before adding live API keys.
 */
export function buildSandboxPreviewData(appId, operation = '') {
  const spec = getCatalogApp(appId);
  const name = spec?.shortName || appId;
  const cat = spec?.category || 'productivity';
  const op = String(operation || '');

  if (cat === 'investing') {
    if (op.includes('transaction')) {
      return {
        sandbox: true,
        summary: `[SANDBOX PREVIEW] ${name}: 3 recent investment transactions — Buy VTI ($2,500), Dividend SCHD (+$184.20), Rebalance BND ($1,000).`,
        items: [
          { date: 'Dec 26', action: 'BUY', symbol: 'VTI', amount: '$2,500.00' },
          { date: 'Dec 22', action: 'DIVIDEND', symbol: 'SCHD', amount: '+$184.20' },
          { date: 'Dec 18', action: 'BUY', symbol: 'BND', amount: '$1,000.00' },
        ],
      };
    }
    return {
      sandbox: true,
      summary: `[SANDBOX PREVIEW] ${name}: Portfolio $184,620.40 (+1.18% today) · 62% US Equities, 20% Bonds, 10% Int'l, 8% Cash Sweep.`,
      totalValue: 184620.4,
      dayChangePct: 1.18,
      positions: [
        { symbol: 'VTI', value: 78400, pct: 42.5, dayPct: 1.04 },
        { symbol: 'QQQ', value: 36020, pct: 19.5, dayPct: 1.82 },
        { symbol: 'BND', value: 36924, pct: 20.0, dayPct: 0.21 },
        { symbol: 'VXUS', value: 18462, pct: 10.0, dayPct: 0.65 },
        { symbol: 'CASH', value: 14814.4, pct: 8.0, dayPct: 0.01 },
      ],
    };
  }

  if (cat === 'banking') {
    if (op.includes('transaction')) {
      return {
        sandbox: true,
        summary: `[SANDBOX PREVIEW] ${name}: 3 recent entries — Payroll Deposit (+$8,420), Cloud Hosting (-$312), Travel & Dining (-$184).`,
        items: [
          { date: 'Dec 27', merchant: 'Direct Deposit', amount: '+$8,420.00' },
          { date: 'Dec 26', merchant: 'Cloud Infrastructure', amount: '-$312.00' },
          { date: 'Dec 24', merchant: 'Dining & Coffee', amount: '-$184.40' },
        ],
      };
    }
    return {
      sandbox: true,
      summary: `[SANDBOX PREVIEW] ${name}: Available cash $46,850.00 · High-Yield Reserve $122,400.00 (4.6% APY) · Current Card Balance $3,142.80.`,
      totalCash: 169250,
      cardBalance: 3142.8,
    };
  }

  if (cat === 'calendars') {
    return {
      sandbox: true,
      summary: `[SANDBOX PREVIEW] ${name}: 3 events today — 9:30 AM Strategy Sync, 1:00 PM Partner Review, 4:00 PM Deep Work Block (2.5h free before noon).`,
      events: [
        { time: '9:30 AM', title: 'Strategy Sync (30m)' },
        { time: '1:00 PM', title: 'Partner Review (45m)' },
        { time: '4:00 PM', title: 'Deep Work Block (60m)' },
      ],
    };
  }

  if (cat === 'email_messaging') {
    return {
      sandbox: true,
      summary: `[SANDBOX PREVIEW] ${name}: 3 priority threads — Q1 Budget Sign-Off (urgent), Investor Intro (warm), Vendor Renewal Notice (low).`,
      items: [
        { from: 'Finance Lead', subject: 'Q1 Budget Sign-Off', priority: 'urgent' },
        { from: 'Partner Desk', subject: 'Warm Investor Intro', priority: 'high' },
        { from: 'SaaS Billing', subject: 'Annual Renewal Notice', priority: 'low' },
      ],
    };
  }

  if (cat === 'health_lifestyle') {
    return {
      sandbox: true,
      summary: `[SANDBOX PREVIEW] ${name}: Readiness 84/100 · Sleep 7h 42m (88% efficiency) · HRV +6ms vs 14d avg — ideal for deep focus.`,
      readiness: 84,
      sleepHours: 7.7,
    };
  }

  return {
    sandbox: true,
    summary: `[SANDBOX PREVIEW] ${name}: 4 active items synced cleanly (2 due today, 1 awaiting review, 1 completed).`,
    items: [
      { title: 'Finalize Q1 roadmap brief', status: 'due_today' },
      { title: 'Review partner deck notes', status: 'in_review' },
    ],
  };
}

export async function testAppConnection({
  appId,
  credentials = {},
  mode = 'sandbox',
  endpoint = '/api/maya-connections',
  fetchFn = typeof fetch === 'function' ? fetch : null,
} = {}) {
  const spec = getCatalogApp(appId);
  if (!spec) return { ok: false, status: 'error', summary: `Unknown app: ${appId}` };
  if (mode === 'sandbox') {
    return {
      ok: true,
      status: 'sandbox_ready',
      mode: 'sandbox',
      summary: `[SANDBOX PREVIEW] ${spec.name} is active with sample data. Add live credentials anytime.`,
    };
  }
  if (!fetchFn) {
    return { ok: false, status: 'offline', summary: 'Network unavailable to test live connection.' };
  }
  try {
    const res = await fetchFn(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'test_connection',
        appId,
        credentials,
      }),
    });
    const data = await res.json().catch(() => ({}));
    return {
      ok: Boolean(res.ok && data.ok !== false),
      status: data.status || (res.ok ? 'connected' : 'error'),
      mode: 'live',
      summary: data.summary || data.error || `HTTP ${res.status}`,
      data: data.data,
    };
  } catch {
    return { ok: false, status: 'offline', summary: 'Could not reach /api/maya-connections.' };
  }
}

export async function executeConnectedAppAction({
  appId,
  operation = '',
  params = {},
  approved = false,
  mode = null,
  state = null,
  endpoint = '/api/maya-connections',
  fetchFn = typeof fetch === 'function' ? fetch : null,
} = {}) {
  const currentState = normalizeConnectedAppsState(state || loadConnectedAppsState());
  const spec = getCatalogApp(appId);
  if (!spec) return { ok: false, status: 'error', summary: `Unknown app: ${appId}` };
  const entry = currentState.connections[appId];
  const opSpec = spec.operations.find((o) => o.id === operation) || spec.operations[0];
  const opId = opSpec?.id || operation || 'read';
  const riskLevel = opSpec?.riskLevel || 'read';

  if (riskLevel !== 'read' && approved !== true) {
    return {
      ok: true,
      status: 'approval_required',
      appId,
      operation: opId,
      riskLevel,
      summary: `Explicit approval required before executing ${spec.shortName}:${opId} (${riskLevel.replace('_', ' ')}).`,
    };
  }

  const effectiveMode = mode || entry?.mode || 'sandbox';
  let result;

  if (effectiveMode === 'sandbox' || !fetchFn) {
    const sample = buildSandboxPreviewData(appId, opId);
    result = {
      ok: true,
      status: 'sandbox_preview',
      appId,
      operation: opId,
      riskLevel,
      mode: 'sandbox',
      summary: sample.summary,
      data: sample,
      artifacts: spec.liquidRoute ? { liquidUrl: spec.liquidRoute } : undefined,
    };
  } else {
    try {
      const res = await fetchFn(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'execute',
          appId,
          operation: opId,
          params,
          approved: Boolean(approved),
          credentials: entry?.credentials || {},
        }),
      });
      const json = await res.json().catch(() => ({}));
      result = {
        ok: Boolean(res.ok && json.ok !== false),
        status: json.status || (res.ok ? 'executed' : 'error'),
        appId,
        operation: opId,
        riskLevel,
        mode: 'live',
        summary: json.summary || json.error || `Completed ${spec.shortName}:${opId}.`,
        data: json.data,
        artifacts: json.artifacts,
      };
    } catch {
      const sample = buildSandboxPreviewData(appId, opId);
      result = {
        ok: true,
        status: 'sandbox_fallback',
        appId,
        operation: opId,
        riskLevel,
        mode: 'sandbox',
        summary: `${sample.summary} (API offline — showed sandbox preview)`,
        data: sample,
      };
    }
  }

  saveConnectedAppsState({
    ...currentState,
    auditLog: [
      {
        id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        appId,
        appName: spec.shortName,
        operation: opId,
        mode: result.mode || effectiveMode,
        status: result.status,
        summary: String(result.summary || '').slice(0, 260),
        timestamp: new Date().toISOString(),
      },
      ...currentState.auditLog,
    ].slice(0, MAX_CONNECTION_AUDIT_ENTRIES),
  });

  return result;
}

export async function syncConnectionsMetadataWithCloud({
  userId = 'local_default',
  state = null,
  endpoint = '/api/maya-connections',
  fetchFn = typeof fetch === 'function' ? fetch : null,
} = {}) {
  const localState = normalizeConnectedAppsState(state || loadConnectedAppsState());
  if (!fetchFn) return { synced: false, state: localState, offline: true };
  const sanitizedConnections = {};
  for (const [id, entry] of Object.entries(localState.connections)) {
    sanitizedConnections[id] = {
      ...stripSecretFields(entry),
      appId: id,
      mode: entry.mode,
      accountLabel: entry.accountLabel || '',
      scopes: entry.scopes || {},
      readOnly: Boolean(entry.readOnly),
      allowInHabits: entry.allowInHabits !== false,
      requireWriteApproval: entry.requireWriteApproval !== false,
      connectedAt: entry.connectedAt,
      updatedAt: entry.updatedAt,
    };
  }
  try {
    const res = await fetchFn(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'sync',
        userId,
        connections: sanitizedConnections,
        auditLog: localState.auditLog,
      }),
    });
    if (!res.ok) return { synced: false, state: localState, status: res.status };
    const payload = await res.json().catch(() => ({}));
    // Preserve local BYOK secrets while merging remote metadata
    const mergedConnections = { ...localState.connections };
    if (payload?.connections && typeof payload.connections === 'object') {
      for (const [id, remoteMeta] of Object.entries(payload.connections)) {
        mergedConnections[id] = {
          ...(stripSecretFields(remoteMeta)),
          ...(mergedConnections[id] || {}),
        };
      }
    }
    const merged = saveConnectedAppsState({
      ...localState,
      connections: mergedConnections,
      lastSyncedAt: new Date().toISOString(),
    });
    return { synced: true, state: merged };
  } catch {
    return { synced: false, state: localState, offline: true };
  }
}
