import { describe, expect, it } from 'vitest';
import {
  buildHumanHandoffPayload,
  createSupportTicket,
  evaluateConfidenceGate,
  getEnterpriseMetrics,
  qualifySalesLead,
  retrieveGroundedCitations,
} from '@/lib/enterprise-agent';

describe('Enterprise Sales & Support Agent', () => {
  const docs = [
    {
      id: 'doc-sla',
      title: 'Enterprise SLA & Security',
      content:
        'Enterprise plans include 99.95% uptime SLA, SOC2 Type II compliance, and 15-minute critical incident response.',
    },
    {
      id: 'doc-pricing',
      title: 'Enterprise Pricing Tiers',
      content: 'Enterprise seats start at $49 per seat per month with volume discounts.',
    },
  ];

  it('retrieves grounded citations and passes confidence gate for covered queries', () => {
    const citations = retrieveGroundedCitations('What is your Enterprise SLA and SOC2 policy?', docs);
    expect(citations.length).toBeGreaterThan(0);
    expect(citations[0].title).toBe('Enterprise SLA & Security');

    const gate = evaluateConfidenceGate('What is your Enterprise SLA and SOC2 policy?', citations);
    expect(gate.allowed).toBe(true);
    expect(gate.shouldEscalate).toBe(false);
  });

  it('blocks ungrounded high-stakes queries and triggers human escalation', () => {
    const gate = evaluateConfidenceGate('Do you guarantee custom HIPAA indemnification pricing?', []);
    expect(gate.allowed).toBe(false);
    expect(gate.shouldEscalate).toBe(true);
  });

  it('qualifies leads, creates SLA-backed tickets, and redacts PII on human handoff', () => {
    const lead = qualifySalesLead({
      company: 'Acme Robotics',
      need: '24/7 enterprise support avatar',
      budget: '$50k/yr',
      timeline: 'Q1 rollout',
      authority: 'VP Engineering',
      email: 'vp@acme.io',
    });
    expect(lead.score).toBe(100);
    expect(lead.tier).toBe('hot');

    const ticket = createSupportTicket({
      subject: 'SSO SAML metadata configuration',
      description: 'Contact admin@acme.io or 415-555-0199 for setup.',
      priority: 'critical',
      tenantId: 'acme-tenant',
    });
    expect(ticket.slaMinutes).toBe(15);
    expect(ticket.description).toContain('[EMAIL REDACTED]');
    expect(ticket.description).toContain('[PHONE REDACTED]');

    const handoff = buildHumanHandoffPayload({
      conversationId: 'conv-123',
      reason: 'Customer requested custom contract terms',
      sentiment: 'urgent',
      transcript: [{ role: 'user', content: 'Call me at 415-555-0199' }],
      leadScore: lead.score,
      tenantId: 'acme-tenant',
    });
    expect(handoff.transcriptExcerpt[0].content).toContain('[PHONE REDACTED]');

    const metrics = getEnterpriseMetrics('acme-tenant');
    expect(metrics.ticketsCreated).toBeGreaterThanOrEqual(1);
    expect(metrics.escalatedToHuman).toBeGreaterThanOrEqual(1);
  });
});
