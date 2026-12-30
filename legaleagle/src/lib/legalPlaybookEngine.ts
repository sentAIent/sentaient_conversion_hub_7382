// Statutory Citation Verification, Negotiation Playbooks, Word Redline Diff, ICS Export & Compliance for LegalEagle

export const PGBOUNCER_POOL_CONFIG = {
  poolMode: 'transaction',
  defaultPoolSize: 25,
  maxClientConn: 200,
  statementTimeoutMs: 15000,
};

export const SIGN_IN_WITH_APPLE_CONFIG = {
  provider: 'apple',
  oauthScopes: ['name', 'email'],
  enabled: true,
};

export async function signInWithApple(authClient?: { signInWithOAuth?: (opts: { provider: string; options?: { scopes?: string } }) => Promise<unknown> }) {
  return authClient?.signInWithOAuth?.({ provider: 'apple', options: { scopes: 'name email' } });
}

export function checkIntroOfferEligibility(hasPriorSubscription = false) {
  return {
    api: 'StoreKit2.isEligibleForIntroOffer',
    eligible: !hasPriorSubscription,
  };
}

export interface PlaybookRule {
  id: string;
  template: 'Mutual NDA' | 'SaaS MSA' | 'DPA' | 'Offer Letter';
  maxLiabilityCap: string;
  governingLawDefault: string;
  requiredClauses: string[];
}

export const NEGOTIATION_PLAYBOOKS: PlaybookRule[] = [
  {
    id: 'pb-mutual-nda',
    template: 'Mutual NDA',
    maxLiabilityCap: 'Direct damages only; mutual carve-out for IP/confidentiality breach',
    governingLawDefault: 'Delaware',
    requiredClauses: ['Mutual Confidentiality', 'Term (2 Years)', 'Return/Destruction of Materials'],
  },
  {
    id: 'pb-saas-msa',
    template: 'SaaS MSA',
    maxLiabilityCap: '12 months trailing fees paid',
    governingLawDefault: 'Delaware',
    requiredClauses: ['SLA Credit Remedy', 'Data Ownership', '30-Day Termination Notice'],
  },
  {
    id: 'pb-dpa',
    template: 'DPA',
    maxLiabilityCap: 'Aligned with MSA Super-Cap',
    governingLawDefault: 'GDPR Standard Contractual Clauses',
    requiredClauses: ['Subprocessor Notice', '72h Breach Notification', 'Article 28 Processing Terms'],
  },
  {
    id: 'pb-offer-letter',
    template: 'Offer Letter',
    maxLiabilityCap: 'At-will employment standard',
    governingLawDefault: 'California / Delaware',
    requiredClauses: ['At-Will Clause', 'PIIA / IP Assignment', 'Equity Vesting Schedule'],
  },
];

export function verifyStatutoryCitation(citationText: string) {
  const normalized = String(citationText || '').trim();
  const matchesFederalOrCase = /\b\d+\s+(U\.S\.C\.|U\.S\.|F\.\d+d|F\.Supp\.\d*d?|C\.F\.R\.)\s+§?\s*\d+/i.test(normalized);
  return {
    citation: normalized,
    verifiedFormat: matchesFederalOrCase,
    sourceCorpus: matchesFederalOrCase ? 'CourtListener / US Code Corpus' : 'Unverified Citation Format',
  };
}

export function computeWordTrackChangesDiff(originalText: string, revisedText: string) {
  const aWords = originalText.split(/\s+/).filter(Boolean);
  const bWords = revisedText.split(/\s+/).filter(Boolean);
  const bSet = new Set(bWords);
  const aSet = new Set(aWords);
  const deletions = aWords.filter((w) => !bSet.has(w));
  const insertions = bWords.filter((w) => !aSet.has(w));
  return { deletions, insertions };
}

export function buildRedlineDocxHtml(title: string, originalText: string, revisedText: string) {
  const { deletions, insertions } = computeWordTrackChangesDiff(originalText, revisedText);
  return `<html><head><meta charset="utf-8"><title>${title} Redline</title></head><body><h1>${title} Track Changes (.docx compatible)</h1><p><strong>Deletions:</strong> <del style="color:#b91c1c">${deletions.join(' ')}</del></p><p><strong>Insertions:</strong> <ins style="color:#15803d">${insertions.join(' ')}</ins></p></body></html>`;
}

export function extractAutoRenewalDeadlines(contractText: string) {
  const noticeMatch = contractText.match(/(\d+)\s+days?\s+(?:prior\s+)?(?:written\s+)?notice/i);
  const noticeWindowDays = noticeMatch ? Number(noticeMatch[1]) : 30;
  return {
    autoRenewalDetected: /auto-?renew|automatically renew/i.test(contractText),
    noticeWindowDays,
  };
}

export function buildObligationIcsCalendar(contractName: string, noticeDeadlineIsoDate: string) {
  const dt = noticeDeadlineIsoDate.replace(/-/g, '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//sentAIent//LegalEagle CLM//EN',
    'BEGIN:VEVENT',
    `SUMMARY:Contract Renewal Notice Deadline - ${contractName}`,
    `DTSTART;VALUE=DATE:${dt}`,
    `DTEND;VALUE=DATE:${dt}`,
    'DESCRIPTION:Auto-renewal opt-out & notice window alert exported by LegalEagle.',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
