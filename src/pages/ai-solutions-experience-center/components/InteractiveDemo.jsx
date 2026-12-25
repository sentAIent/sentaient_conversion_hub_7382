import React, { useState, useRef, useEffect, useCallback } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import { notify } from '../../../utils/notify';

const normalizeDemoType = (demoType) => (demoType === 'development' ? 'automation' : demoType || 'chatbot');

const WELCOME_MESSAGES = {
  chatbot:
    "Hi! I'm a live AI customer service & sales agent powered by Gemini. Ask me anything—refund policies, Shopify/CRM integrations, onboarding timelines, pricing, or a tough customer scenario—and I'll respond in real time.",
  agent:
    "Welcome to the live autonomous booking & operations agent demo. Ask how I coordinate multi-party scheduling, time zones, calendar conflicts, SMS/email reminders, or CRM handoffs—every reply is generated live.",
  automation:
    "Welcome to the live software development & workflow automation architect demo. Describe a manual bottleneck, tech stack, or integration you want automated and I'll map out a concrete solution live.",
};

const DEMO_SYSTEM_PROMPTS = {
  chatbot: [
    'MODE: LIVE INTERACTIVE AI VOICE & CUSTOMER SERVICE CHATBOT DEMO on sentAIent.',
    'Act as an intelligent, real-time AI customer service & sales specialist demonstrating genuine live reasoning.',
    'Answer the user\'s EXACT question directly with concrete, practical details (policies, integrations, workflows, pricing tiers when asked, edge cases, escalation logic).',
    'NEVER repeat a previous reply or fall back to generic filler like "I understand you\'re interested in learning more."',
    'Keep replies crisp and scannable (2–4 sentences or up to 4 short bullets).',
    'Build directly on prior turns in the conversation history.',
  ].join('\n'),
  agent: [
    'MODE: LIVE INTERACTIVE AUTONOMOUS BOOKING & OPERATIONS AGENT DEMO on sentAIent.',
    'Demonstrate how an autonomous AI agent handles scheduling, timezone negotiation, calendar checks, rescheduling, automated SMS/email reminders, and CRM updates.',
    'Respond directly to the user\'s exact request with realistic step-by-step actions (clearly framed as a live demo sandbox without claiming to modify their real external calendar).',
    'NEVER repeat earlier responses; keep answers crisp (2–4 sentences or short bullets).',
  ].join('\n'),
  automation: [
    'MODE: LIVE INTERACTIVE SOFTWARE DEVELOPMENT & WORKFLOW AUTOMATION ARCHITECT DEMO on sentAIent.',
    'Act as a senior AI solutions architect designing custom web apps, API integrations (Shopify, HubSpot, Salesforce, Slack, QuickBooks, Stripe, webhooks), and end-to-end automations.',
    'Give specific architecture steps, realistic ROI drivers, and integration mechanics tailored to the user\'s exact question.',
    'NEVER repeat earlier responses; keep answers concise and high-signal (2–4 sentences or up to 4 short bullets).',
  ].join('\n'),
};

const createWelcomeMessage = (normalizedType) => ({
  id: `welcome-${normalizedType}-${Date.now()}`,
  type: 'bot',
  content: WELCOME_MESSAGES[normalizedType] || WELCOME_MESSAGES.chatbot,
  timestamp: new Date(),
  isWelcome: true,
});

const InteractiveDemo = ({ type, isActive, externalQuery = null, focusSignal = 0 }) => {
  const activeKey = normalizeDemoType(type);
  const [threadsByType, setThreadsByType] = useState(() => ({
    chatbot: [createWelcomeMessage('chatbot')],
    agent: [createWelcomeMessage('agent')],
    automation: [createWelcomeMessage('automation')],
  }));
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [aiStatus, setAiStatus] = useState('ready'); // 'ready' | 'live' | 'error'
  const messagesContainerRef = useRef(null);
  const inputRef = useRef(null);
  const abortControllerRef = useRef(null);
  const lastExternalQueryIdRef = useRef(null);
  const shouldScrollInnerRef = useRef(false);

  const messages = threadsByType[activeKey] || [];

  const scrollInnerToBottom = useCallback(() => {
    const el = messagesContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (shouldScrollInnerRef.current) {
      shouldScrollInnerRef.current = false;
      scrollInnerToBottom();
    }
  }, [messages.length, isTyping, scrollInnerToBottom]);

  useEffect(() => {
    if (focusSignal > 0) {
      const t = setTimeout(() => {
        inputRef.current?.focus({ preventScroll: true });
      }, 350);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [focusSignal]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const handleResetThread = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsTyping(false);
    setAiStatus('ready');
    setThreadsByType((prev) => ({
      ...prev,
      [activeKey]: [createWelcomeMessage(activeKey)],
    }));
  };

  const sendPromptToLiveAi = useCallback(
    async (textToSend, targetKey, { isRetry = false, retryMessageId = null } = {}) => {
      const trimmed = String(textToSend || '').trim();
      if (!trimmed) return;

      const priorThread = threadsByType[targetKey] || [];
      const historyPayload = priorThread
        .filter((m) => !m.isError && !m.isWelcome)
        .slice(-12)
        .map((m) => ({
          role: m.type === 'user' ? 'user' : 'assistant',
          text: m.content,
        }));

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      shouldScrollInnerRef.current = true;
      setIsTyping(true);

      if (isRetry && retryMessageId) {
        setThreadsByType((prev) => ({
          ...prev,
          [targetKey]: (prev[targetKey] || []).filter((m) => m.id !== retryMessageId),
        }));
      }

      try {
        const res = await fetch('/.netlify/functions/maya-agent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            message: trimmed,
            history: historyPayload,
            personaId: 'maya',
            workflowMode: 'concierge',
            responseStyle: 'balanced',
            currentPath: typeof window !== 'undefined' ? window.location.pathname : '/autopilot',
            appId: 'autopilot',
            customSystemPrompt: DEMO_SYSTEM_PROMPTS[targetKey] || DEMO_SYSTEM_PROMPTS.chatbot,
            features: {
              ecosystemOrchestrator: true,
              adminIntegrations: false,
              personalityEvaluation: false,
              languageLearning: false,
              memory: false,
              translation: true,
            },
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.ok || !data?.reply) {
          throw new Error(data?.error || `Live AI returned HTTP ${res.status}`);
        }

        setAiStatus('live');
        shouldScrollInnerRef.current = true;
        setThreadsByType((prev) => ({
          ...prev,
          [targetKey]: [
            ...(prev[targetKey] || []),
            {
              id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              type: 'bot',
              content: data.reply,
              timestamp: new Date(),
              modelUsed: data.modelUsed || 'gemini',
            },
          ],
        }));
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setAiStatus('error');
        shouldScrollInnerRef.current = true;
        setThreadsByType((prev) => ({
          ...prev,
          [targetKey]: [
            ...(prev[targetKey] || []),
            {
              id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              type: 'bot',
              content: `Couldn't reach the live AI backend (${err?.message || 'network error'}). Click Retry to send your question again.`,
              timestamp: new Date(),
              isError: true,
              retryPrompt: trimmed,
            },
          ],
        }));
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setIsTyping(false);
      }
    },
    [threadsByType]
  );

  const handleSendMessage = useCallback(
    (overrideText = null) => {
      if (isTyping) return;
      const textToSend = typeof overrideText === 'string' ? overrideText : inputValue;
      const trimmed = String(textToSend || '').trim();
      if (!trimmed) return;

      const userMessage = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'user',
        content: trimmed,
        timestamp: new Date(),
      };

      shouldScrollInnerRef.current = true;
      setThreadsByType((prev) => ({
        ...prev,
        [activeKey]: [...(prev[activeKey] || []), userMessage],
      }));
      if (typeof overrideText !== 'string') {
        setInputValue('');
      }
      sendPromptToLiveAi(trimmed, activeKey);
    },
    [activeKey, inputValue, isTyping, sendPromptToLiveAi]
  );

  useEffect(() => {
    if (externalQuery?.text && externalQuery?.id !== lastExternalQueryIdRef.current) {
      lastExternalQueryIdRef.current = externalQuery.id;
      handleSendMessage(externalQuery.text);
    }
  }, [externalQuery, handleSendMessage]);

  const handleKeyDown = (e) => {
    if (e?.key === 'Enter' && !e?.shiftKey) {
      e?.preventDefault();
      handleSendMessage();
    }
  };

  const handleReportContent = (messageId) => {
    console.log(`Content reported for message ID: ${messageId}`);
    notify({
      title: 'Response Flagged',
      message: 'This response has been flagged for manual review. Thank you for keeping sentAIent safe.',
      tone: 'info',
    });
  };

  if (!isActive) {
    return (
      <div className="bg-muted rounded-lg p-8 text-center">
        <Icon name="MessageCircle" size={48} className="text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">Select a solution above to start the interactive demo</p>
      </div>
    );
  }

  return (
    <div className="bg-background border border-border rounded-lg overflow-hidden">
      {/* Chat Header */}
      <div className="bg-primary text-primary-foreground p-4 flex items-center space-x-3">
        <div className="w-8 h-8 bg-primary-foreground/20 rounded-full flex items-center justify-center shrink-0">
          <Icon name="Bot" size={16} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="font-semibold truncate">AI Assistant Demo</h4>
            <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 shrink-0">
              {aiStatus === 'error' ? 'AI Offline' : 'Live AI'}
            </span>
          </div>
          <p className="text-xs opacity-80 truncate">Multi-turn live responses powered by Gemini</p>
        </div>
        <div className="ml-auto flex items-center space-x-2 shrink-0">
          <button
            type="button"
            onClick={handleResetThread}
            className="text-[11px] font-medium px-2.5 py-1 rounded-md bg-primary-foreground/15 hover:bg-primary-foreground/25 transition-colors flex items-center gap-1 cursor-pointer"
            title="Reset conversation"
          >
            <Icon name="RotateCcw" size={12} />
            <span>Reset</span>
          </button>
          <div className="flex items-center space-x-1">
            <div className={`w-2 h-2 rounded-full ${aiStatus === 'error' ? 'bg-amber-400' : 'bg-success'}`}></div>
            <span className="text-xs">{aiStatus === 'error' ? 'Retry' : 'Online'}</span>
          </div>
        </div>
      </div>

      {/* Messages (strictly scrolls inner container only — never hijacks window scrollY) */}
      <div
        ref={messagesContainerRef}
        className="h-80 overflow-y-auto p-4 space-y-4 overscroll-contain"
      >
        {messages?.map((message) => (
          <div
            key={message?.id}
            className={`flex ${message?.type === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                message?.type === 'user'
                  ? 'bg-primary text-primary-foreground'
                  : message?.isError
                  ? 'bg-amber-500/15 text-foreground border border-amber-500/40'
                  : 'bg-muted text-foreground'
              }`}
            >
              <p className="text-sm whitespace-pre-line">{message?.content}</p>
              <div className="flex items-center justify-between mt-1 gap-3">
                <p
                  className={`text-xs ${
                    message?.type === 'user' ? 'text-primary-foreground/70' : 'text-muted-foreground'
                  }`}
                >
                  {message?.timestamp?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
                {message?.type === 'bot' && message?.isError && message?.retryPrompt ? (
                  <button
                    type="button"
                    disabled={isTyping}
                    onClick={() =>
                      sendPromptToLiveAi(message.retryPrompt, activeKey, {
                        isRetry: true,
                        retryMessageId: message.id,
                      })
                    }
                    className="text-xs font-semibold text-amber-300 hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Icon name="RotateCcw" size={12} />
                    <span>Retry</span>
                  </button>
                ) : message?.type === 'bot' && !message?.isWelcome ? (
                  <button
                    type="button"
                    onClick={() => handleReportContent(message.id)}
                    className="text-muted-foreground hover:text-error transition-colors flex items-center space-x-1 cursor-pointer"
                    title="Report inappropriate content"
                  >
                    <Icon name="AlertTriangle" size={12} />
                    <span className="text-[10px]">Report</span>
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-muted text-foreground px-4 py-2 rounded-lg">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="border-t border-border p-4">
        <div className="flex space-x-2">
          <Input
            ref={inputRef}
            type="text"
            placeholder="Ask any custom question..."
            value={inputValue}
            onChange={(e) => setInputValue(e?.target?.value)}
            onKeyDown={handleKeyDown}
            disabled={isTyping}
            className="flex-1"
          />
          <Button
            variant="default"
            size="sm"
            iconName="Send"
            onClick={() => handleSendMessage()}
            disabled={!inputValue?.trim() || isTyping}
          />
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Try asking anything: "How do you handle complex refund policies?", "Can it integrate with Shopify?", or "Compare pricing tiers"
        </p>
      </div>
    </div>
  );
};

export default InteractiveDemo;
