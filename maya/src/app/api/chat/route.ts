import { NextResponse } from 'next/server';
import { generateAiResponse, generateIntelligentCompanionResponse } from '@/ai/flows/generate-ai-messages';
import { redactPII } from '@/lib/pii-redaction';
import { recordEnterpriseAuditEvent } from '@/lib/enterprise-agent';
import { redactSensitiveSecrets, sanitizePromptInput } from '@/lib/security-guard';

export async function POST(req: Request) {
  let userMessage = '';
  let conversationHistory: any[] = [];
  let requestResponseStyle: 'professional' | 'warm' | 'concise' | 'all' = 'all';
  try {
    const body = await req.json();
    conversationHistory = Array.isArray(body.conversationHistory) ? body.conversationHistory.slice(-16) : [];
    const rawUserMessage = sanitizePromptInput(body.userMessage || '', 4000);
    userMessage = redactPII(rawUserMessage);
    if (userMessage !== rawUserMessage) {
      recordEnterpriseAuditEvent(String(body.tenantId || 'default'), 'pii_redacted', {
        source: '/api/chat',
      });
    }
    recordEnterpriseAuditEvent(String(body.tenantId || 'default'), 'interaction', {
      personaId: body.personaId || 'default',
    });
    requestResponseStyle = body.responseStyle || 'all';
    const {
      modelId = 'gemini',
      customOllamaModel,
      ollamaUrl,
      knowledgeBase,
      insights,
      cameraImageUri,
      personaId,
      customSystemPrompt,
      language,
      cefrLevel,
      languageScenario,
      userTier,
      workflowMode,
      responseStyle = 'all',
    } = body;

    const mappedHistory = (conversationHistory || []).map((m: any) => ({
      role: (m.role === 'assistant' || m.role === 'model' ? 'model' : 'user') as 'user' | 'model',
      parts: [{ text: String(m.content || '') }],
    }));

    const result = await generateAiResponse({
      conversationHistory: mappedHistory,
      userMessage,
      modelId,
      customOllamaModel,
      ollamaUrl,
      knowledgeBase,
      insights,
      cameraImageUri,
      personaId,
      customSystemPrompt: sanitizePromptInput(customSystemPrompt || '', 2500),
      language,
      cefrLevel,
      languageScenario,
      userTier,
      workflowMode,
      responseStyle,
    });

    return NextResponse.json({ aiResponse: redactSensitiveSecrets(result.aiResponse) });
  } catch (err: any) {
    console.error('Error in /api/chat:', err);
    if (err.status === 429) {
      return NextResponse.json(
        { error: 'Rate limit exceeded' },
        { status: 429, headers: err.providerRateLimit ? { 'x-provider-rate-limit': 'true' } : {} }
      );
    }
    const fallbackResponse = generateIntelligentCompanionResponse(
      userMessage,
      conversationHistory,
      requestResponseStyle
    );
    return NextResponse.json({
      aiResponse: fallbackResponse,
    });
  }
}
