/**
 * Real Conversion Pipeline powered by persistent Maya memory, live behavioral telemetry,
 * Gemini 2.5 Flash tool calling (/api/maya-agent), and Supabase analytics ingest (/api/analytics).
 */

import analytics from '../services/ComprehensiveAnalytics';
import { loadMayaMemories, sendMayaTurn } from '../services/mayaEngine';

const retrieveMemoryNode = async (state) => {
  const memories = loadMayaMemories();
  const summary = typeof analytics?.getSummary === 'function' ? analytics.getSummary() : null;
  return {
    memoryContext: {
      memoriesCount: memories.length,
      memories,
      intentScore: summary?.currentSession?.behavioral?.intentScore || 25,
      intentTier: summary?.currentSession?.behavioral?.intentTier || 'Warm',
    },
  };
};

const analyzeLeadNode = async (state) => {
  const baseScore = Number(state?.memoryContext?.intentScore) || 25;
  const hasEmail = Boolean(state?.leadData?.email);
  const messageCount = Array.isArray(state?.messages) ? state.messages.length : 0;
  const computedScore = Math.min(100, baseScore + (hasEmail ? 35 : 0) + Math.min(25, messageCount * 5));

  let action = 'nurture';
  if (computedScore >= 75) action = 'schedule_meeting';
  else if (computedScore >= 45 || hasEmail) action = 'create_crm_contact';

  return { actionRequired: action, computedScore };
};

const executeConversionDispatchNode = async (state) => {
  const summary = `Intent score ${state.computedScore || 50} (${state.actionRequired}) for ${
    state?.leadData?.interest || 'sentAIent Ecosystem'
  }`;

  try {
    await analytics?.trackIntent?.('conversion_graph_qualified', {
      actionRequired: state.actionRequired,
      score: state.computedScore,
      interest: state?.leadData?.interest || null,
    });
  } catch {
    // Non-fatal analytics error
  }

  let agentReply = null;
  if (state?.leadData?.query) {
    agentReply = await sendMayaTurn({
      message: state.leadData.query,
      memories: state?.memoryContext?.memories || [],
      workflowMode: 'concierge',
      personaId: 'maya',
    });
  }

  return {
    messages: [
      ...(state.messages || []),
      {
        role: 'system',
        content: agentReply?.reply || summary,
        actions: agentReply?.actions || [],
      },
    ],
  };
};

export async function runConversionAgent({ leadData = {}, messages = [] } = {}) {
  const state1 = { messages, leadData, ...(await retrieveMemoryNode({ messages, leadData })) };
  const state2 = { ...state1, ...(await analyzeLeadNode(state1)) };
  const state3 = { ...state2, ...(await executeConversionDispatchNode(state2)) };
  return state3;
}

export const createConversionGraph = () => ({
  invoke: runConversionAgent,
});
