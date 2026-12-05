/**
 * Web Concierge Engine
 * Generates embeddable 3D avatar assistant snippets and manages website visitor interactions.
 */

export interface KnowledgeSnippet {
  id: string;
  question: string;
  answer: string;
  keywords: string[];
  category: 'pricing' | 'features' | 'support' | 'sales' | 'general';
}

export interface ConciergeLead {
  id: string;
  timestamp: number;
  name: string;
  email: string;
  company?: string;
  inquiry: string;
  status: 'new' | 'contacted' | 'qualified';
}

export interface ConciergeConfig {
  siteId: string;
  siteName: string;
  avatarPresetId: string;
  brandPrimaryColor: string;
  brandSecondaryColor: string;
  position: 'bottom-right' | 'bottom-left';
  welcomeGreeting: string;
  proactiveGreetingDelaySeconds: number;
  calendlyUrl?: string;
  fallbackMode: 'webgl_3d' | 'sprite_2d' | 'audio_only';
  knowledgeBase: KnowledgeSnippet[];
}

export const DEFAULT_CONCIERGE_KNOWLEDGE: KnowledgeSnippet[] = [
  {
    id: 'k1',
    question: 'How much does your service cost?',
    answer: 'Our plans start at $29/month for individuals and $199/month for enterprise teams with custom SLA.',
    keywords: ['price', 'pricing', 'cost', 'plans', 'subscription', 'how much'],
    category: 'pricing'
  },
  {
    id: 'k2',
    question: 'Can I book a live demonstration?',
    answer: 'Absolutely! Click the "Book Demo" button in our chat widget to schedule a 15-minute product tour.',
    keywords: ['demo', 'demonstration', 'tour', 'book', 'schedule', 'call'],
    category: 'sales'
  },
  {
    id: 'k3',
    question: 'How do I integrate this into my website?',
    answer: 'Integration requires just pasting a single script tag before the closing </body> tag of your HTML.',
    keywords: ['integrate', 'integration', 'install', 'setup', 'script', 'embed'],
    category: 'features'
  },
  {
    id: 'k4',
    question: 'Is user data encrypted and secure?',
    answer: 'Yes, all communications are end-to-end encrypted with zero retention of sensitive customer credentials.',
    keywords: ['security', 'secure', 'encrypt', 'privacy', 'compliance', 'gdpr'],
    category: 'support'
  }
];

export const DEFAULT_CONCIERGE_CONFIG: ConciergeConfig = {
  siteId: 'site_demo_' + Math.random().toString(36).substring(2, 8),
  siteName: 'My SaaS Platform',
  avatarPresetId: 'maya',
  brandPrimaryColor: '#6366f1',
  brandSecondaryColor: '#8b5cf6',
  position: 'bottom-right',
  welcomeGreeting: 'Hi there! I am Maya, your 24/7 AI guide. How can I assist you with our platform today?',
  proactiveGreetingDelaySeconds: 4,
  calendlyUrl: 'https://calendly.com/demo/maya-tour',
  fallbackMode: 'webgl_3d',
  knowledgeBase: DEFAULT_CONCIERGE_KNOWLEDGE
};

/**
 * Validates a concierge configuration object
 */
export function validateConciergeConfig(config: Partial<ConciergeConfig>): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!config.siteName || config.siteName.trim().length === 0) {
    errors.push('Site name is required.');
  }
  if (!config.brandPrimaryColor || !/^#[0-9A-Fa-f]{6}$/.test(config.brandPrimaryColor)) {
    errors.push('Primary brand color must be a valid hex color code.');
  }
  if (!config.welcomeGreeting || config.welcomeGreeting.trim().length < 5) {
    errors.push('Welcome greeting must be at least 5 characters long.');
  }
  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Generates the 1-line script tag for embedding on external websites
 */
export function generateEmbedSnippet(config: ConciergeConfig): string {
  const safeConfig = {
    siteId: config.siteId,
    siteName: config.siteName,
    avatar: config.avatarPresetId,
    color: config.brandPrimaryColor,
    position: config.position,
    greeting: config.welcomeGreeting,
    delay: config.proactiveGreetingDelaySeconds,
    calendly: config.calendlyUrl || '',
    mode: config.fallbackMode
  };

  const jsonAttr = encodeURIComponent(JSON.stringify(safeConfig));
  return `<!-- Maya Interactive 3D Concierge Embed -->\n<script\n  src="https://cdn.maya.ai/v1/concierge.js"\n  data-maya-config="${jsonAttr}"\n  async\n></script>`;
}

/**
 * Queries the knowledge base with fallback matching
 */
export function queryConciergeKnowledge(
  query: string,
  knowledge: KnowledgeSnippet[] = DEFAULT_CONCIERGE_KNOWLEDGE
): { answer: string; confidence: number; source?: string } {
  const cleanQuery = query.toLowerCase().trim();
  let bestMatch: KnowledgeSnippet | null = null;
  let highestScore = 0;

  for (const item of knowledge) {
    let score = 0;
    for (const kw of item.keywords) {
      if (cleanQuery.includes(kw.toLowerCase())) {
        score += 1;
      }
    }
    if (cleanQuery.includes(item.question.toLowerCase().replace(/[^a-z0-9 ]/g, ''))) {
      score += 3;
    }
    if (score > highestScore) {
      highestScore = score;
      bestMatch = item;
    }
  }

  if (bestMatch && highestScore > 0) {
    const confidence = Math.min(1.0, 0.5 + highestScore * 0.2);
    return {
      answer: bestMatch.answer,
      confidence,
      source: bestMatch.question
    };
  }

  return {
    answer: "I'd be glad to help with that! Would you like me to connect you with our team or schedule a quick walkthrough?",
    confidence: 0.35
  };
}

/**
 * Captures a lead submitted through the concierge widget
 */
export function captureConciergeLead(lead: Partial<ConciergeLead>): { success: boolean; leadId: string; error?: string } {
  if (!lead.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) {
    return { success: false, leadId: '', error: 'Valid email is required.' };
  }
  const leadId = 'lead_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 6);
  return {
    success: true,
    leadId
  };
}
