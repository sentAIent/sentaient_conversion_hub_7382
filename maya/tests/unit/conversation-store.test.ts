import { describe, it, expect, beforeEach } from 'vitest';
import {
  createAutoTitle,
  saveStoredConversation,
  getStoredConversations,
  getStoredConversation,
  deleteStoredConversation,
  clearAllStoredConversations,
  togglePinConversation,
  searchAllMessages,
  exportConversation,
  createNewConversation,
  type StoredConversation,
} from '@/lib/conversation-store';
import { generateIntelligentCompanionResponse } from '@/ai/flows/generate-ai-messages';
import { parseNaturalCommand } from '@/lib/voice-commands';
import { RESPONSE_STYLES } from '@/lib/types';

describe('Historical Conversation & Message Store', () => {
  beforeEach(() => {
    clearAllStoredConversations();
  });

  it('should auto-generate clean titles from user prompts', () => {
    expect(createAutoTitle('how do I respond to my boss about the deadline?')).toContain('Respond to my boss');
    expect(createAutoTitle('hey can you help me draft a message to Sarah')).toContain('Draft a message to Sarah');
    expect(createAutoTitle('')).toBe('New Conversation');
  });

  it('should create, save, retrieve, and delete conversations in storage', () => {
    const conv = createNewConversation('Career Discussion');
    expect(conv.id).toBeDefined();
    expect(conv.title).toBe('Career Discussion');

    conv.messages.push({
      role: 'user',
      content: 'What should I do about this promotion?',
      timestamp: new Date().toISOString(),
    });
    conv.messages.push({
      role: 'assistant',
      content: 'Here are three strategic options to consider.',
      timestamp: new Date().toISOString(),
    });

    saveStoredConversation(conv);

    const retrieved = getStoredConversation(conv.id);
    expect(retrieved).not.toBeNull();
    expect(retrieved?.messages.length).toBe(2);
    expect(retrieved?.messages[0].content).toContain('promotion');

    const all = getStoredConversations();
    expect(all.length).toBe(1);

    deleteStoredConversation(conv.id);
    expect(getStoredConversations().length).toBe(0);
  });

  it('should search all historical messages across multiple conversations', () => {
    const conv1 = createNewConversation('Email Help');
    conv1.messages.push({
      role: 'user',
      content: 'How should I reply to John regarding the contract renegotiation?',
      timestamp: new Date().toISOString(),
    });
    saveStoredConversation(conv1);

    const conv2 = createNewConversation('Philosophy Reflection');
    conv2.messages.push({
      role: 'user',
      content: 'Tell me about the Four Noble Truths and Buddhism.',
      timestamp: new Date().toISOString(),
    });
    conv2.messages.push({
      role: 'assistant',
      content: 'Buddhism is a contemplative tradition centered on the cessation of suffering.',
      timestamp: new Date().toISOString(),
    });
    saveStoredConversation(conv2);

    const searchResults = searchAllMessages('contract');
    expect(searchResults.length).toBe(1);
    expect(searchResults[0].conversationTitle).toBe('Email Help');
    expect(searchResults[0].matchSnippet.toLowerCase()).toContain('contract');

    const searchBuddhism = searchAllMessages('suffering');
    expect(searchBuddhism.length).toBe(1);
    expect(searchBuddhism[0].conversationTitle).toBe('Philosophy Reflection');
  });

  it('should export conversations to clean markdown format', () => {
    const conv: StoredConversation = {
      id: 'test_export_1',
      title: 'Strategic Meeting Prep',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: [
        { role: 'user', content: 'Help me draft an agenda' },
        { role: 'assistant', content: 'Here is an actionable 3-part agenda' },
      ],
    };

    const md = exportConversation(conv, 'markdown');
    expect(md).toContain('# Strategic Meeting Prep');
    expect(md).toContain('Help me draft an agenda');
    expect(md).toContain('Here is an actionable 3-part agenda');
  });
});

describe('Intelligent Companion Response Quality', () => {
  it('should immediately provide 3 concrete response options when asked how to respond to someone in "all" mode', () => {
    const query = 'How should I respond to someone based on what they said? They said the project is delayed and they need me to take over their tasks.';
    const response = generateIntelligentCompanionResponse(query, [], 'all');

    // Verify it NEVER deflects with "let's dive deeper" or "tell me more"
    expect(response.toLowerCase()).not.toContain("let's dive deeper");
    expect(response.toLowerCase()).not.toContain("explore that together—tell me more");

    // Verify it provides concrete, labeled options
    expect(response).toContain('Option 1: Professional & Direct');
    expect(response).toContain('Option 2: Warm & Collaborative');
    expect(response).toContain('Option 3: Concise & Minimal');
    expect(response).toContain('Tactical Tip:');

    // Verify it NEVER includes unrelated academic/medical abstracts
    expect(response.toLowerCase()).not.toContain('burkina');
    expect(response.toLowerCase()).not.toContain('menstruation');
  });

  it('should deliver focused Professional & Direct draft when selected upfront', () => {
    const query = 'How should I respond to someone? They said they want a refund after 6 months.';
    const response = generateIntelligentCompanionResponse(query, [], 'professional');

    expect(response).toContain('Professional & Direct');
    expect(response).toContain('Tactical Execution:');
    // Shouldn't clutter with the other 2 styles when professional is selected upfront
    expect(response).not.toContain('Option 2: Warm & Collaborative');
    expect(response).not.toContain('Option 3: Concise & Minimal');
    expect(response.toLowerCase()).not.toContain("let's dive deeper");
  });

  it('should deliver focused Warm & Collaborative draft when selected upfront', () => {
    const query = 'How should I reply to my teammate who is stressed about the launch?';
    const response = generateIntelligentCompanionResponse(query, [], 'warm');

    expect(response).toContain('Warm & Collaborative');
    expect(response).toContain('Tactical Execution:');
    expect(response).not.toContain('Option 1: Professional & Direct');
    expect(response).not.toContain('Option 3: Concise & Minimal');
  });

  it('should deliver focused Concise & Minimal draft when selected upfront', () => {
    const query = 'How should I tell them I received their document?';
    const response = generateIntelligentCompanionResponse(query, [], 'concise');

    expect(response).toContain('Concise & Minimal');
    expect(response).toContain('Tactical Execution:');
    expect(response).not.toContain('Option 1: Professional & Direct');
    expect(response).not.toContain('Option 2: Warm & Collaborative');
  });

  it('should parse natural voice and chat commands for upfront response style switching', () => {
    const profCmd = parseNaturalCommand('switch to professional response style');
    expect(profCmd).not.toBeNull();
    expect(profCmd?.type).toBe('response_style');
    if (profCmd?.type === 'response_style') {
      expect(profCmd.style).toBe('professional');
      expect(profCmd.responseText).toContain('Professional & Direct');
    }

    const warmCmd = parseNaturalCommand('set response style to warm');
    expect(warmCmd?.type).toBe('response_style');
    if (warmCmd?.type === 'response_style') {
      expect(warmCmd.style).toBe('warm');
    }

    const conciseCmd = parseNaturalCommand('switch to concise mode');
    expect(conciseCmd?.type).toBe('response_style');
    if (conciseCmd?.type === 'response_style') {
      expect(conciseCmd.style).toBe('concise');
    }

    const allCmd = parseNaturalCommand('show all response options');
    expect(allCmd?.type).toBe('response_style');
    if (allCmd?.type === 'response_style') {
      expect(allCmd.style).toBe('all');
    }
  });

  it('should expose all 4 response style configurations with icons and descriptions', () => {
    expect(RESPONSE_STYLES.length).toBe(4);
    const ids = RESPONSE_STYLES.map(s => s.id);
    expect(ids).toContain('professional');
    expect(ids).toContain('warm');
    expect(ids).toContain('concise');
    expect(ids).toContain('all');
  });

  it('should provide clear action plans when asked for a plan or steps', () => {
    const query = 'Can you give me a plan to finish my presentation by tomorrow?';
    const response = generateIntelligentCompanionResponse(query);
    expect(response).toContain('execution framework');
    expect(response).toContain('Define the Immediate Milestone');
  });
});
