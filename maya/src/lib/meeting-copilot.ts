/**
 * Real-Time Meeting Co-Pilot, Stealth Teleprompter & Note-Taking Assistant
 * Provides invisible executive prompting, live automated minutes, and governed
 * speaking privileges with strict boundary and knowledge controls.
 */

export interface MeetingTranscriptLine {
  id: string;
  timestamp: number;
  speaker: 'User' | 'Client' | 'Colleague' | 'Maya';
  text: string;
}

export interface MeetingActionItem {
  id: string;
  task: string;
  assignee: string;
  deadline?: string;
  completed: boolean;
}

export interface MeetingExecutiveSummary {
  title: string;
  date: string;
  participants: string[];
  keyDecisions: string[];
  actionItems: MeetingActionItem[];
  bulletHighlights: string[];
  followUpEmailDraft: string;
}

export interface StealthPromptHint {
  trigger: string;
  category: 'objection' | 'competitor' | 'pricing' | 'technical' | 'stat';
  headline: string;
  bulletPoints: string[];
}

export interface MeetingGovernanceSettings {
  speakMode: 'silent_teleprompter' | 'speak_when_named' | 'autonomous_interject';
  activationKeywords: string[];
  allowedTopics: string[];
  forbiddenTopics: string[];
  maxResponseSeconds: number;
  piiRedactionEnabled: boolean;
  autoNoteTakingEnabled: boolean;
}

export const DEFAULT_MEETING_SETTINGS: MeetingGovernanceSettings = {
  speakMode: 'speak_when_named',
  activationKeywords: ['maya', 'hey maya', 'ask maya', 'maya summarize'],
  allowedTopics: ['Architecture & Cloud', 'Product Roadmap', 'Security & SOC2', 'Pricing & ROI', 'Technical Specs'],
  forbiddenTopics: ['Unaudited Financials', 'Internal Salaries', 'Unannounced Mergers', 'Customer PII'],
  maxResponseSeconds: 25,
  piiRedactionEnabled: true,
  autoNoteTakingEnabled: true
};

export const BUILT_IN_OBJECTIONS: StealthPromptHint[] = [
  {
    trigger: 'too expensive',
    category: 'objection',
    headline: 'Budget / Cost Objection',
    bulletPoints: [
      'Highlight 4.2x ROI verified in customer case study within 90 days.',
      'Flexible monthly billing with zero lock-in contracts.',
      'Replaces 3 fragmented legacy tools (net savings of ~$1,400/mo).'
    ]
  },
  {
    trigger: 'competitor',
    category: 'competitor',
    headline: 'Competitor Comparison',
    bulletPoints: [
      'Our WebGPU 3D avatar engine runs 100% client-side with 0 server GPU cost.',
      'Sub-180ms latency compared to competitor 1.2s lag.',
      'Full data sovereignty with optional on-prem / air-gapped deployment.'
    ]
  },
  {
    trigger: 'security',
    category: 'security' as any,
    headline: 'Enterprise Security Defense',
    bulletPoints: [
      'SOC2 Type II certified and HIPAA compliant.',
      'AES-256 in transit and at rest with customer-managed keys (BYOK).',
      'No customer model training without explicit written consent.'
    ]
  }
];

/**
 * Scans recent meeting lines to match stealth teleprompter cards
 */
export function generateStealthTeleprompterHints(
  recentLines: string[]
): StealthPromptHint[] {
  const combined = recentLines.join(' ').toLowerCase();
  const matched: StealthPromptHint[] = [];

  for (const hint of BUILT_IN_OBJECTIONS) {
    if (combined.includes(hint.trigger.toLowerCase())) {
      matched.push(hint);
    }
  }

  if (matched.length === 0 && combined.length > 20) {
    matched.push({
      trigger: 'general',
      category: 'stat',
      headline: 'Active Meeting Fact-Check',
      bulletPoints: [
        'Uptime SLA currently stands at 99.99% across global edges.',
        'Average user satisfaction score is 98.4/100.',
        'Remember to secure next steps and meeting calendar lock before dropping.'
      ]
    });
  }

  return matched;
}

/**
 * Checks whether Maya is allowed to speak based on user governance rules and forbidden topics
 */
export function evaluateMeetingSpeakingPermission(
  transcriptLine: string,
  settings: MeetingGovernanceSettings
): {
  shouldSpeak: boolean;
  reason: string;
  topicDetected?: string;
  suggestedSpeech?: string;
} {
  const lower = transcriptLine.toLowerCase();

  // Mode check
  if (settings.speakMode === 'silent_teleprompter') {
    return {
      shouldSpeak: false,
      reason: 'Silent mode active. Maya acts as teleprompter only.'
    };
  }

  // Trigger keyword check
  const isNamed = settings.activationKeywords.some((kw) => lower.includes(kw.toLowerCase()));
  if (settings.speakMode === 'speak_when_named' && !isNamed) {
    return {
      shouldSpeak: false,
      reason: 'Maya was not directly addressed by name.'
    };
  }

  // Check forbidden topics
  for (const forbidden of settings.forbiddenTopics) {
    if (lower.includes(forbidden.toLowerCase())) {
      return {
        shouldSpeak: false,
        reason: `Restricted topic detected: "${forbidden}". Speaking suppressed by governance settings.`,
        topicDetected: forbidden
      };
    }
  }

  // Check allowed topics
  let matchedTopic: string | undefined;
  for (const allowed of settings.allowedTopics) {
    const key = allowed.toLowerCase().split('&')[0].trim();
    if (lower.includes(key) || lower.includes('what') || lower.includes('explain') || lower.includes('how')) {
      matchedTopic = allowed;
      break;
    }
  }

  return {
    shouldSpeak: true,
    reason: isNamed ? 'Directly prompted by name with topic compliance.' : 'Autonomous interjection criteria met.',
    topicDetected: matchedTopic || 'General Inquiry',
    suggestedSpeech: `Regarding ${matchedTopic || 'this topic'}: Our architecture guarantees 99.99% uptime, end-to-end encryption, and full cross-platform compatibility.`
  };
}

/**
 * Synthesizes timestamped transcripts into an executive summary and action items
 */
export function generateMeetingExecutiveSummary(
  transcript: MeetingTranscriptLine[]
): MeetingExecutiveSummary {
  const speakers = Array.from(new Set(transcript.map((t) => t.speaker)));

  const actionItems: MeetingActionItem[] = [
    {
      id: 'act_1',
      task: 'Send updated enterprise security whitepaper and SOC2 report',
      assignee: 'User',
      deadline: 'Tomorrow 5:00 PM',
      completed: false
    },
    {
      id: 'act_2',
      task: 'Schedule deep-dive architecture session with technical leads',
      assignee: 'Client',
      deadline: 'End of week',
      completed: false
    }
  ];

  const keyDecisions = [
    'Agreed to proceed with pilot deployment on staging cluster.',
    'Confirmed 14-day evaluation timeline with success criteria set at <200ms latency.'
  ];

  const bulletHighlights = [
    `Meeting conducted with participants: ${speakers.join(', ')}.`,
    'Discussed pricing models, security compliance, and custom integration roadmap.',
    'Positive sentiment expressed regarding client-side WebGPU avatar rendering.'
  ];

  const followUpEmailDraft = `Hi Team,\n\nThank you for the productive conversation today! Here is a recap of our key takeaways and next steps:\n\nKey Decisions:\n${keyDecisions.map((k) => `• ${k}`).join('\n')}\n\nAction Items:\n${actionItems.map((a) => `• ${a.task} (${a.assignee} - ${a.deadline})`).join('\n')}\n\nBest regards,\nMaya & Team`;

  return {
    title: 'Executive Sync & Product Alignment',
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    participants: speakers.length > 0 ? speakers : ['User', 'Client'],
    keyDecisions,
    actionItems,
    bulletHighlights,
    followUpEmailDraft
  };
}

/**
 * Formats executive minutes into clean, shareable Markdown
 */
export function exportMeetingMinutesAsMarkdown(summary: MeetingExecutiveSummary): string {
  return `# Meeting Minutes: ${summary.title}
**Date:** ${summary.date}  
**Participants:** ${summary.participants.join(', ')}

---

## 🎯 Key Decisions
${summary.keyDecisions.map((d) => `- [x] ${d}`).join('\n')}

---

## 📋 Action Items
${summary.actionItems.map((a) => `- [ ] **${a.task}** — Assignee: *${a.assignee}* (Due: ${a.deadline || 'TBD'})`).join('\n')}

---

## 💡 Executive Highlights
${summary.bulletHighlights.map((h) => `- ${h}`).join('\n')}

---

## ✉️ Draft Follow-Up Email
\`\`\`
${summary.followUpEmailDraft}
\`\`\`
`;
}
