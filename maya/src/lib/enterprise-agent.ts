import { redactPII } from './pii-redaction';

export interface KnowledgeDocument {
  id: string;
  title: string;
  content: string;
  tenantId?: string;
  sourceUrl?: string;
}

export interface GroundedCitation {
  documentId: string;
  title: string;
  excerpt: string;
  score: number;
  sourceUrl?: string;
}

export interface ConfidenceGateResult {
  allowed: boolean;
  confidence: number;
  shouldEscalate: boolean;
  reason?: string;
}

export interface LeadQualificationInput {
  name?: string;
  company?: string;
  email?: string;
  need?: string;
  budget?: string;
  timeline?: string;
  authority?: string;
}

export interface LeadQualificationResult {
  score: number; // 0..100
  tier: 'hot' | 'warm' | 'nurture';
  missingFields: string[];
  summary: string;
}

export interface SupportTicketInput {
  customerEmail?: string;
  subject: string;
  description: string;
  priority?: 'low' | 'medium' | 'high' | 'critical';
  tenantId?: string;
}

export interface SupportTicketRecord {
  ticketId: string;
  tenantId: string;
  subject: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  slaMinutes: number;
  status: 'open';
  createdAt: string;
}

export interface HumanHandoffPayload {
  handoffId: string;
  tenantId: string;
  conversationId: string;
  reason: string;
  sentiment: 'positive' | 'neutral' | 'frustrated' | 'urgent';
  leadScore?: number;
  summary: string;
  transcriptExcerpt: Array<{ role: string; content: string }>;
  createdAt: string;
}

export interface EnterpriseAuditEvent {
  id: string;
  tenantId: string;
  type:
    | 'interaction'
    | 'citation_verified'
    | 'pii_redacted'
    | 'lead_qualified'
    | 'ticket_created'
    | 'escalated';
  metadata?: Record<string, unknown>;
  createdAt: string;
}

const auditEvents: EnterpriseAuditEvent[] = [];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2);
}

/**
 * Retrieves grounded knowledge base citations with normalized confidence scores.
 */
export function retrieveGroundedCitations(
  query: string,
  documents: KnowledgeDocument[],
  limit = 3,
  minScore = 0.15
): GroundedCitation[] {
  const qTokens = Array.from(new Set(tokenize(query)));
  if (!qTokens.length || !documents.length) return [];

  const citations: GroundedCitation[] = [];

  for (const doc of documents) {
    const docText = `${doc.title} ${doc.content}`.toLowerCase();
    let hits = 0;
    for (const token of qTokens) {
      if (docText.includes(token)) hits += 1;
    }
    const score = Number((hits / qTokens.length).toFixed(3));
    if (score >= minScore) {
      citations.push({
        documentId: doc.id,
        title: doc.title,
        excerpt: doc.content.slice(0, 240).trim(),
        score,
        sourceUrl: doc.sourceUrl,
      });
    }
  }

  citations.sort((a, b) => b.score - a.score);
  return citations.slice(0, limit);
}

/**
 * Prevents hallucination on high-stakes enterprise queries (pricing, SLAs, legal, security)
 * when grounding confidence is below threshold.
 */
export function evaluateConfidenceGate(
  query: string,
  citations: GroundedCitation[],
  threshold = 0.35
): ConfidenceGateResult {
  const highStakesPattern =
    /\b(price|pricing|discount|contract|sla|hipaa|soc2|refund|legal|warranty|guarantee)\b/i;
  const isHighStakes = highStakesPattern.test(query);
  const topScore = citations[0]?.score ?? 0;

  if (isHighStakes && topScore < threshold) {
    return {
      allowed: false,
      confidence: topScore,
      shouldEscalate: true,
      reason: 'High-stakes enterprise query lacks sufficient verified knowledge-base grounding.',
    };
  }

  return {
    allowed: true,
    confidence: topScore || 0.5,
    shouldEscalate: false,
  };
}

/**
 * Scores a prospect using BANT/MEDDIC dimensions and returns qualification tier.
 */
export function qualifySalesLead(input: LeadQualificationInput): LeadQualificationResult {
  let score = 0;
  const missingFields: string[] = [];

  if (input.need?.trim()) score += 25;
  else missingFields.push('need');

  if (input.budget?.trim()) score += 25;
  else missingFields.push('budget');

  if (input.timeline?.trim()) score += 20;
  else missingFields.push('timeline');

  if (input.authority?.trim()) score += 15;
  else missingFields.push('authority');

  if (input.company?.trim()) score += 10;
  else missingFields.push('company');

  if (input.email?.trim()) score += 5;
  else missingFields.push('email');

  const tier: 'hot' | 'warm' | 'nurture' =
    score >= 75 ? 'hot' : score >= 45 ? 'warm' : 'nurture';

  recordEnterpriseAuditEvent('default', 'lead_qualified', { score, tier });

  return {
    score,
    tier,
    missingFields,
    summary: redactPII(
      `Lead (${input.company || 'Unknown Company'}) scored ${score}/100 [${tier.toUpperCase()}]. Need: ${input.need || 'TBD'}`
    ),
  };
}

const PRIORITY_SLA_MINUTES: Record<'low' | 'medium' | 'high' | 'critical', number> = {
  critical: 15,
  high: 60,
  medium: 240,
  low: 1440,
};

/**
 * Creates a PII-redacted support ticket with SLA target based on priority.
 */
export function createSupportTicket(input: SupportTicketInput): SupportTicketRecord {
  const priority = input.priority || 'medium';
  const tenantId = input.tenantId || 'default';
  const ticket: SupportTicketRecord = {
    ticketId: `TKT-${Date.now().toString(36).toUpperCase()}`,
    tenantId,
    subject: redactPII(input.subject.trim()),
    description: redactPII(input.description.trim()),
    priority,
    slaMinutes: PRIORITY_SLA_MINUTES[priority],
    status: 'open',
    createdAt: new Date().toISOString(),
  };

  recordEnterpriseAuditEvent(tenantId, 'ticket_created', {
    ticketId: ticket.ticketId,
    priority,
  });

  return ticket;
}

/**
 * Builds a warm human-agent handoff payload with redacted transcript excerpt.
 */
export function buildHumanHandoffPayload(params: {
  conversationId: string;
  reason: string;
  sentiment?: 'positive' | 'neutral' | 'frustrated' | 'urgent';
  transcript?: Array<{ role: string; content: string }>;
  leadScore?: number;
  tenantId?: string;
}): HumanHandoffPayload {
  const tenantId = params.tenantId || 'default';
  const excerpt = (params.transcript || []).slice(-8).map((m) => ({
    role: m.role,
    content: redactPII(String(m.content || '')),
  }));

  recordEnterpriseAuditEvent(tenantId, 'escalated', {
    conversationId: params.conversationId,
    reason: params.reason,
  });

  return {
    handoffId: `HO-${Date.now().toString(36).toUpperCase()}`,
    tenantId,
    conversationId: params.conversationId,
    reason: redactPII(params.reason),
    sentiment: params.sentiment || 'neutral',
    leadScore: params.leadScore,
    summary: redactPII(
      `Escalated conversation ${params.conversationId}: ${params.reason}`
    ),
    transcriptExcerpt: excerpt,
    createdAt: new Date().toISOString(),
  };
}

export function recordEnterpriseAuditEvent(
  tenantId: string,
  type: EnterpriseAuditEvent['type'],
  metadata?: Record<string, unknown>
): EnterpriseAuditEvent {
  const event: EnterpriseAuditEvent = {
    id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    tenantId: tenantId || 'default',
    type,
    metadata,
    createdAt: new Date().toISOString(),
  };
  auditEvents.unshift(event);
  if (auditEvents.length > 500) auditEvents.length = 500;
  return event;
}

export function getEnterpriseMetrics(tenantId?: string) {
  const scoped = tenantId
    ? auditEvents.filter((e) => e.tenantId === tenantId)
    : auditEvents;

  const totalInteractions = scoped.filter((e) => e.type === 'interaction').length;
  const escalatedToHuman = scoped.filter((e) => e.type === 'escalated').length;
  const qualifiedLeads = scoped.filter((e) => e.type === 'lead_qualified').length;
  const ticketsCreated = scoped.filter((e) => e.type === 'ticket_created').length;
  const piiRedactedCount = scoped.filter((e) => e.type === 'pii_redacted').length;
  const containedWithoutHuman = Math.max(0, totalInteractions - escalatedToHuman);
  const containmentRate =
    totalInteractions > 0
      ? Number(((containedWithoutHuman / totalInteractions) * 100).toFixed(1))
      : 100;

  return {
    totalInteractions,
    containedWithoutHuman,
    escalatedToHuman,
    qualifiedLeads,
    ticketsCreated,
    piiRedactedCount,
    containmentRate,
    recentEvents: scoped.slice(0, 20),
  };
}
