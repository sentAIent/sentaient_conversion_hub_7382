import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  clearAllStoredConversations,
  createNewConversation,
  getStoredConversation,
  getStoredConversations,
  isConversationHistoryEnabled,
  recordConversationPublishedChannel,
  saveStoredConversation,
  setConversationHistoryEnabled,
  type StoredConversation,
} from '@/lib/conversation-store';
import {
  CONTENT_GOALS,
  SOCIAL_PUBLISH_PLATFORMS,
  buildDirectPublishUrl,
  buildMultiChannelPublishPackage,
  catalogConversationsForStudio,
  dismissContentFlag,
  escapeHtml,
  evaluateConversationForContent,
  loadContentStudioState,
  markContentReviewed,
  resetContentStudioState,
  restoreContentFlag,
} from '@/lib/content-creation-studio';
import {
  evaluateConversationForContent as evaluateWidgetContent,
  buildMultiChannelPublishPackage as buildWidgetPublishPackage,
  catalogConversationsForStudio as catalogWidgetStudio,
} from '../../../src/services/mayaContentCreationStudio.js';
import {
  clearAllWidgetConversations,
  createNewWidgetConversation,
  getWidgetConversations,
  isWidgetConversationHistoryEnabled,
  saveWidgetConversation,
  setWidgetConversationHistoryEnabled,
} from '../../../src/services/mayaConversationHistory.js';
import {
  EXTERNAL_CLIENT_DEFAULT_FEATURES,
  SENTAIENT_SITE_DEFAULT_FEATURES,
} from '../../../src/services/mayaWidgetConfig.js';

function createRichBusinessConversation(id = 'conv_rich_business_1'): StoredConversation {
  const now = new Date().toISOString();
  return {
    id,
    title: 'How Automated AI Avatars Increase Prospect Conversion & Education',
    createdAt: now,
    updatedAt: now,
    avatarName: 'Maya Chen',
    messages: [
      {
        role: 'user',
        content: 'How can our B2B team use AI avatars to educate prospects and improve onboarding ROI?',
        timestamp: now,
      },
      {
        role: 'assistant',
        content:
          'Great question! Teams typically see 38% faster onboarding and higher qualified demo bookings by turning live avatar sessions into structured education assets:\n\n' +
          '1. Answer top buyer objections and pricing questions 24/7 with consistent product clarity.\n' +
          '2. Package recurring workflow walkthroughs into bite-sized video scripts, email guides, and website FAQs.\n' +
          '3. Route high-intent prospects straight into interactive scheduling without slowing down sales teams.',
        timestamp: now,
      },
      {
        role: 'user',
        content: 'What specific strategy works best for educating existing clients after they sign up?',
        timestamp: now,
      },
      {
        role: 'assistant',
        content:
          'The secret is translating every onboarding step into clear, repeatable frameworks. When clients see exact playbooks and measurable time-saved milestones in the first 14 days, retention and referrals climb immediately.',
        timestamp: now,
      },
    ],
  };
}

function createCasualConversation(id = 'conv_casual_1'): StoredConversation {
  const now = new Date().toISOString();
  return {
    id,
    title: 'Quick hello',
    createdAt: now,
    updatedAt: now,
    messages: [
      { role: 'user', content: 'hi', timestamp: now },
      { role: 'assistant', content: 'Hello!', timestamp: now },
    ],
  };
}

describe('Conversation History Opt-Out & Content Creation Studio', () => {
  beforeEach(() => {
    setConversationHistoryEnabled(true);
    clearAllStoredConversations();
    resetContentStudioState();
    setWidgetConversationHistoryEnabled(true);
    clearAllWidgetConversations();
  });

  afterEach(() => {
    setConversationHistoryEnabled(true);
    setWidgetConversationHistoryEnabled(true);
  });

  it('saves conversations by default and respects disabling conversation history', () => {
    expect(isConversationHistoryEnabled()).toBe(true);

    const saved = createNewConversation('Default Saved Thread');
    saved.messages.push({ role: 'user', content: 'Save this message please.' });
    saveStoredConversation(saved);
    expect(getStoredConversations()).toHaveLength(1);

    // Disable history recording
    setConversationHistoryEnabled(false);
    expect(isConversationHistoryEnabled()).toBe(false);

    const ephemeral = createNewConversation('Incognito Session');
    ephemeral.messages.push({ role: 'user', content: 'Do not persist this.' });
    saveStoredConversation(ephemeral);

    // Storage remains untouched at 1 conversation
    const storedAfterDisable = getStoredConversations();
    expect(storedAfterDisable).toHaveLength(1);
    expect(getStoredConversation(ephemeral.id)).toBeNull();

    // Explicit force option still updates existing metadata
    const recorded = recordConversationPublishedChannel(saved.id, 'LinkedIn', 'promote_business');
    expect(recorded?.publishedChannels?.[0]?.channel).toBe('LinkedIn');

    // Re-enabling resumes normal persistence
    setConversationHistoryEnabled(true);
    const resumed = createNewConversation('Resumed Thread');
    saveStoredConversation(resumed);
    expect(getStoredConversations()).toHaveLength(2);
  });

  it('reviews conversations deterministically, flagging rich business/edu sessions while skipping casual chatter', () => {
    const rich = createRichBusinessConversation();
    const casual = createCasualConversation();

    const richReview = evaluateConversationForContent(rich);
    const casualReview = evaluateConversationForContent(casual);

    expect(richReview.overallScore).toBeGreaterThanOrEqual(65);
    expect(richReview.isPromising).toBe(true);
    expect(['viral_gold', 'promising']).toContain(richReview.tier);
    expect(richReview.bestQuote.length).toBeGreaterThan(20);
    expect(richReview.keyTakeaways.length).toBeGreaterThanOrEqual(2);
    expect(richReview.recommendedChannels.length).toBeGreaterThan(0);
    expect(richReview.flagReason).toContain('Auto-flagged');

    expect(casualReview.overallScore).toBeLessThan(45);
    expect(casualReview.isPromising).toBe(false);
    expect(casualReview.tier).toBe('casual');
  });

  it('catalogs conversations, tracks unread promising notifications, and handles markReviewed/dismiss/restore', () => {
    const rich1 = createRichBusinessConversation('conv_rich_a');
    const rich2 = createRichBusinessConversation('conv_rich_b');
    const casual = createCasualConversation('conv_casual_c');

    const initialCatalog = catalogConversationsForStudio([casual, rich1, rich2], loadContentStudioState());
    expect(initialCatalog.promisingCatalog).toHaveLength(2);
    expect(initialCatalog.flaggedNotifications).toHaveLength(2);
    expect(initialCatalog.unreadCount).toBe(2);

    // Mark one reviewed -> unread drops to 1, still stays in promisingCatalog
    markContentReviewed(rich1.id);
    const afterReview = catalogConversationsForStudio([casual, rich1, rich2], loadContentStudioState());
    expect(afterReview.unreadCount).toBe(1);
    expect(afterReview.promisingCatalog).toHaveLength(2);

    // Dismiss the second -> removed from promisingCatalog and unread drops to 0
    dismissContentFlag(rich2.id);
    const afterDismiss = catalogConversationsForStudio([casual, rich1, rich2], loadContentStudioState());
    expect(afterDismiss.unreadCount).toBe(0);
    expect(afterDismiss.promisingCatalog).toHaveLength(1);

    // Restore flag brings it back as unread
    restoreContentFlag(rich2.id);
    const afterRestore = catalogConversationsForStudio([casual, rich1, rich2], loadContentStudioState());
    expect(afterRestore.promisingCatalog).toHaveLength(2);
    expect(afterRestore.unreadCount).toBe(1);
  });

  it('builds complete, XSS-safe multi-channel publish packages for Social, Website, Blog, Email, SMS & Video', () => {
    expect(CONTENT_GOALS).toHaveLength(6);
    expect(SOCIAL_PUBLISH_PLATFORMS.length).toBeGreaterThanOrEqual(8);

    const xssConv = createRichBusinessConversation('conv_xss_test');
    xssConv.messages[0].content =
      'How do teams improve client education ROI <script>alert("xss")</script> without extra headcount?';

    const pkg = buildMultiChannelPublishPackage(xssConv, {
      goal: 'promote_business',
      toneId: 'executive',
      brandName: 'Acme Corp',
      websiteUrl: 'https://acme.example.com',
      ctaText: 'Book your strategy demo',
    });

    // Social
    expect(pkg.social.posts.x.length).toBeLessThanOrEqual(280);
    expect(pkg.social.posts.linkedin).toContain('Book your strategy demo');
    expect(buildDirectPublishUrl('x', pkg)).toContain('https://twitter.com/intent/tweet');
    expect(buildDirectPublishUrl('linkedin', pkg)).toContain('https://www.linkedin.com/');
    expect(buildDirectPublishUrl('reddit', pkg)).toContain('https://www.reddit.com/submit');
    expect(buildDirectPublishUrl('icebreaker', pkg)).toContain('/icebreaker/create-post');

    // Website HTML & JSON-LD with XSS protection
    expect(pkg.website.htmlCard).not.toContain('<script>alert');
    expect(pkg.website.htmlCard).toContain('&lt;script&gt;alert');
    expect(pkg.website.embedSnippet).toContain('application/ld+json');
    expect(pkg.website.faqJsonLd).toContain('FAQPage');
    expect(escapeHtml('<b>Test</b>')).toBe('&lt;b&gt;Test&lt;/b&gt;');

    // Blog
    expect(pkg.blog.slug.length).toBeGreaterThan(3);
    expect(pkg.blog.markdown).toContain('# ');
    expect(pkg.blog.markdown).toContain('## Key Takeaways');
    expect(pkg.blog.html).toContain('<h1>');

    // Email
    expect(pkg.email.subject.length).toBeGreaterThan(5);
    expect(pkg.email.mailtoUrl.startsWith('mailto:?subject=')).toBe(true);
    expect(pkg.email.html).toContain('Acme Corp');

    // SMS strictly <= 320 chars
    expect(pkg.sms.charCount).toBeLessThanOrEqual(320);
    expect(pkg.sms.message.length).toBeLessThanOrEqual(320);
    expect(pkg.sms.smsUrl.startsWith('sms:?&body=')).toBe(true);

    // Avatar Video script
    expect(pkg.videoScript.script.length).toBeGreaterThan(20);
    expect(pkg.videoScript.estimatedSeconds).toBeGreaterThanOrEqual(8);
  });

  it('maintains 1:1 parity across sentAIent Website Widget JS services and Maya TypeScript engines', () => {
    const rich = createRichBusinessConversation('conv_parity_1');
    const tsScore = evaluateConversationForContent(rich);
    const jsScore = evaluateWidgetContent(rich);

    expect(jsScore.overallScore).toBe(tsScore.overallScore);
    expect(jsScore.tier).toBe(tsScore.tier);
    expect(jsScore.isPromising).toBe(tsScore.isPromising);
    expect(jsScore.primaryGoal).toBe(tsScore.primaryGoal);

    const jsPkg = buildWidgetPublishPackage(rich, {
      goal: 'client_prospect_education',
      toneId: 'casual',
      brandName: 'sentAIent',
    });
    expect(jsPkg.social.posts.x.length).toBeLessThanOrEqual(280);
    expect(jsPkg.sms.message.length).toBeLessThanOrEqual(320);
    expect(jsPkg.website.embedSnippet).toContain('FAQPage');

    const jsCatalog = catalogWidgetStudio([rich]);
    expect(jsCatalog.unreadCount).toBe(1);

    // Widget history disable guard
    expect(isWidgetConversationHistoryEnabled()).toBe(true);
    const w1 = createNewWidgetConversation('Widget Thread 1');
    saveWidgetConversation(w1);
    expect(getWidgetConversations()).toHaveLength(1);

    setWidgetConversationHistoryEnabled(false);
    const w2 = createNewWidgetConversation('Widget Incognito');
    saveWidgetConversation(w2);
    expect(getWidgetConversations()).toHaveLength(1);

    // Config feature flags present on both sentAIent and external client widgets
    expect(SENTAIENT_SITE_DEFAULT_FEATURES.conversationHistory).toBe(true);
    expect(SENTAIENT_SITE_DEFAULT_FEATURES.contentStudio).toBe(true);
    expect(EXTERNAL_CLIENT_DEFAULT_FEATURES.conversationHistory).toBe(true);
    expect(EXTERNAL_CLIENT_DEFAULT_FEATURES.contentStudio).toBe(true);
  });
});
