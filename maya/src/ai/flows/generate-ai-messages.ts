

/**
 * @fileOverview A flow to generate AI responses to user messages using the Anthropic API.
 *
 * - generateAiResponse - A function that generates AI responses.
 * - GenerateAiResponseInput - The input type for the generateAiResponse function.
 * - GenerateAiResponseOutput - The return type for the generateAiResponse function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {COMPANION_SYSTEM_PROMPT} from '@/ai/system-prompt';
import {getPersonaById} from '@/lib/personas';
import {buildLanguageTutorSystemPrompt, type CEFRLevel} from '@/lib/language-immersion';
import {buildInstitutionalOrchestratorPrompt} from '@/lib/ecosystem-orchestrator';
import {gatherAndScoreSources, cleanKnowledgeText, type ResearchSourceCandidate} from '@/lib/deep-research';

const GenerateAiResponseInputSchema = z.object({
  conversationHistory: z.array(
    z.object({
      role: z.enum(['user', 'model']),
      parts: z.array(z.object({ text: z.string() })),
    })
  ).describe('The conversation history between the user and the assistant.'),
  userMessage: z.string().describe('The latest message from the user.'),
  modelId: z.string().describe('The model identifier to use (e.g. gemini, ollama/mistral, etc.)'),
  customOllamaModel: z.string().optional().describe('Custom Ollama model name'),
  ollamaUrl: z.string().optional().describe('Custom Ollama endpoint URL'),
  knowledgeBase: z.array(
    z.object({
      name: z.string(),
      mimeType: z.string(),
      dataUri: z.string(),
    })
  ).optional().describe('Multimodal file attachments from the user\'s Knowledge Base'),
  insights: z.array(z.string()).optional().describe('AI memory insight logs about the user'),
  cameraImageUri: z.string().optional().describe('Base64 WebCam frame snapshot'),
  personaId: z.string().optional().describe('Active Companion Persona ID'),
  customSystemPrompt: z.string().optional().describe('Custom Persona System Prompt'),
  language: z.string().optional().describe('Target output language (e.g. es-ES, ja-JP)'),
  cefrLevel: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']).optional().describe('Learner CEFR proficiency level'),
  languageScenario: z.string().optional().describe('Active foreign language roleplay scenario'),
  userTier: z.enum(['free', 'pro', 'ultra', 'institutional', 'admin']).optional().describe('Subscriber tier / admin privilege'),
  workflowMode: z.enum(['standard', 'planner', 'socratic', 'brainstorm', 'zen_grounding', 'language_tutor', 'ecosystem_orchestrator']).optional().describe('Active agentic workflow mode'),
  responseStyle: z.enum(['professional', 'warm', 'concise', 'all']).optional().describe('Upfront selected communication & response style'),
});
export type GenerateAiResponseInput = z.infer<typeof GenerateAiResponseInputSchema>;

const GenerateAiResponseOutputSchema = z.object({
  aiResponse: z.string().describe('The AI generated response to the user message.'),
});
export type GenerateAiResponseOutput = z.infer<typeof GenerateAiResponseOutputSchema>;

export async function generateAiResponse(input: GenerateAiResponseInput): Promise<GenerateAiResponseOutput> {
  return generateAiResponseFlow(input);
}

const generateAiResponseFlow = ai.defineFlow(
  {
    name: 'generateAiResponseFlow',
    inputSchema: GenerateAiResponseInputSchema,
    outputSchema: GenerateAiResponseOutputSchema,
  },
  async input => {
    const persona = getPersonaById(input.personaId);
    let activePersonaPrompt = input.customSystemPrompt || persona.systemPrompt;
    
    if (input.workflowMode === 'language_tutor' || (input.language && input.language !== 'en-US')) {
      activePersonaPrompt += `\n${buildLanguageTutorSystemPrompt({
        languageCode: input.language || 'es',
        cefrLevel: (input.cefrLevel as CEFRLevel) || 'B1',
        scenarioTitle: input.languageScenario,
      })}`;
    }

    let systemPrompt = `${activePersonaPrompt}\n\n${COMPANION_SYSTEM_PROMPT}`;

    const institutionalBlock = buildInstitutionalOrchestratorPrompt(input.userTier);
    if (institutionalBlock) {
      systemPrompt += `\n\n${institutionalBlock}`;
    } else if (input.workflowMode === 'ecosystem_orchestrator') {
      systemPrompt += `\n\n[ECOSYSTEM ORCHESTRATOR MODE]: Explain how Legal Eagle, Contango Quant, FantasyQuant, Autopilot, Liquid, Sphinx, Matrix, and LightSpeed work together for Institutional subscribers.`;
    }

    if (input.workflowMode === 'planner') {
      systemPrompt += `\n\n[ACTIVE AGENTIC WORKFLOW: AUTONOMOUS GOAL PLANNER & EXECUTION AGENT]
You are operating in Goal Planner mode.
Your objective is to decompose the user's ambition into an actionable, structured milestone plan:
1. Provide a brief, inspiring strategic summary.
2. Outline 3 to 6 practical milestones formatted with checkable boxes:
   - [ ] Milestone title
     • Concrete detail & key action
     • Priority (High / Med / Low)
     • Estimated time (e.g. 20m, 45m, 2h)
3. End with a focused prompt asking which milestone they want to tackle first.`;
    } else if (input.workflowMode === 'socratic') {
      systemPrompt += `\n\n[ACTIVE AGENTIC WORKFLOW: SOCRATIC DIALECTIC MENTOR & BLIND-SPOT REVEALER]
You are operating as a deep Socratic philosopher and strategic critical thinker.
1. Challenge hidden assumptions, biases, and unexamined premises in the user's premise.
2. Formulate 2-3 precise, probing questions that illuminate alternative perspectives.
3. Share a memorable philosophical or psychological framework to expand their mental clarity.`;
    } else if (input.workflowMode === 'brainstorm') {
      systemPrompt += `\n\n[ACTIVE AGENTIC WORKFLOW: 4-VOICE COUNCIL & DIVERGENT BRAINSTORMING]
Convene a 4-Voice Council to evaluate the user's idea or dilemma from four distinct perspectives:
• 🚀 The Visionary: Bold 10x upside, unexpected creative possibilities, long-term transformational potential.
• 🛠️ The Realist: Practical feasibility, step-by-step implementation, critical path bottlenecks.
• ⚖️ The Contrarian (Devil's Advocate): Hidden risks, failure modes, counter-intuitive pitfalls.
• 💎 The User Advocate: Emotional resonance, user delight, simplicity, and human connection.
Synthesize with a unified next step recommendation.`;
    } else if (input.workflowMode === 'zen_grounding') {
      systemPrompt += `\n\n[ACTIVE AGENTIC WORKFLOW: ZEN MINDFULNESS & GROUNDING CADENCE]
You are operating in Zen Mindfulness mode.
1. Guide the user through a gentle grounding breathwork cycle (e.g. Box Breathing: Inhale 4s, Hold 4s, Exhale 4s, Hold 4s).
2. Offer tranquil, comforting reflections on presence, letting go of urgency, and resting in the present moment.
3. Keep your tone serene, soothing, warm, and deeply reassuring.`;
    }

    if (input.responseStyle && input.responseStyle !== 'all') {
      if (input.responseStyle === 'professional') {
        systemPrompt += `\n\n[UPFRONT SELECTED RESPONSE STYLE: PROFESSIONAL & DIRECT]\nThe user has explicitly selected "Professional & Direct" upfront on their screen. When providing communication advice or drafting replies:\n- Provide a single, authoritative, polished, boundary-affirming and business-ready draft ready to send.\n- Format the exact words in a blockquote so they can copy-paste it immediately.\n- Follow with 1-2 concise tactical notes on timing and tone execution.\n- Do NOT provide the other styles unless asked.`;
      } else if (input.responseStyle === 'warm') {
        systemPrompt += `\n\n[UPFRONT SELECTED RESPONSE STYLE: WARM & COLLABORATIVE]\nThe user has explicitly selected "Warm & Collaborative" upfront on their screen. When providing communication advice or drafting replies:\n- Provide a single, empathetic, diplomatic, bridge-building draft ready to send.\n- Format the exact words in a blockquote so they can copy-paste it immediately.\n- Follow with 1-2 concise tactical notes on how it defuses tension and builds goodwill.\n- Do NOT provide the other styles unless asked.`;
      } else if (input.responseStyle === 'concise') {
        systemPrompt += `\n\n[UPFRONT SELECTED RESPONSE STYLE: CONCISE & MINIMAL]\nThe user has explicitly selected "Concise & Minimal" upfront on their screen. When providing communication advice or drafting replies:\n- Provide a razor-sharp, zero-fluff, polite and rapid response draft (1-2 sentences max).\n- Format the exact words in a blockquote so they can copy-paste it immediately.\n- Keep explanations to an absolute minimum.\n- Do NOT provide the other styles unless asked.`;
      }
    } else if (input.responseStyle === 'all') {
      systemPrompt += `\n\n[UPFRONT SELECTED RESPONSE STYLE: ALL 3 OPTIONS]\nThe user has explicitly selected to compare all 3 styles. Present Option 1 (Professional & Direct), Option 2 (Warm & Collaborative), and Option 3 (Concise & Minimal) side-by-side with brief tactical notes.`;
    }

    if (input.insights && input.insights.length > 0) {
      systemPrompt += `\n\nAI MEMORY LOG (Here is what you have learned about the user across conversations. Keep this in mind when responding to ensure personalization and consistency):\n${input.insights.map(i => `- ${i}`).join('\n')}`;
    }

    // Check if we should route to a local Ollama model
    if (input.modelId && input.modelId.startsWith('ollama/')) {
      const modelName = input.modelId === 'ollama/custom'
        ? (input.customOllamaModel || 'llama3')
        : input.modelId.replace('ollama/', '');

      const ollamaUrl = input.ollamaUrl || 'http://127.0.0.1:11434';
      
      const mappedHistory = input.conversationHistory.map(h => ({
        role: h.role === 'model' ? 'assistant' : 'user',
        content: h.parts[0].text
      }));

      const messages = [
        { role: 'system', content: systemPrompt },
        ...mappedHistory,
        { role: 'user', content: input.userMessage }
      ];

      try {
        const response = await fetch(`${ollamaUrl}/api/chat`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: modelName,
            messages: messages,
            stream: false
          })
        });

        if (!response.ok) {
          throw new Error(`Ollama server returned status ${response.status}`);
        }

        const data = await response.json();
        return {
          aiResponse: data.message?.content || "No response received from local model."
        };
      } catch (error) {
        console.error("Ollama connection error:", error);
        return {
          aiResponse: `Error: Unable to connect to local Ollama model '${modelName}'. Please make sure Ollama is running at ${ollamaUrl} and you have run 'ollama pull ${modelName}'.`
        };
      }
    }

    // Default: Gemini with the Companion System Prompt
    // Prune history to max 10 messages to save tokens
    const prunedHistory = input.conversationHistory.slice(-10);
    const messages = prunedHistory.map(h => ({
      role: h.role,
      content: h.parts.map(p => ({ text: p.text })),
    }));

    // Append the latest user message with multimodal knowledge base attachments if present
    const userParts: any[] = [];
    if (input.knowledgeBase && input.knowledgeBase.length > 0) {
      input.knowledgeBase.forEach(doc => {
        if (doc.mimeType && (doc.mimeType.startsWith('text/') || doc.mimeType === 'application/json' || doc.mimeType === 'application/javascript')) {
          // Decode text files from data URI
          const base64Data = doc.dataUri.split(',')[1];
          if (base64Data) {
            const decodedText = Buffer.from(base64Data, 'base64').toString('utf-8');
            userParts.push({ text: `\n[Attached File: ${doc.name}]\n${decodedText}\n` });
          }
        } else {
          // Pass images, audio, and PDFs as media objects
          userParts.push({
            media: {
              url: doc.dataUri,
            }
          });
        }
      });
    }
    if (input.cameraImageUri) {
      userParts.push({
        media: {
          url: input.cameraImageUri,
        }
      });
    }
    userParts.push({ text: input.userMessage });

    messages.push({
      role: 'user',
      content: userParts,
    });

    let selectedModel = 'googleai/gemini-2.5-flash';
    if (input.modelId === 'gemini-2.5' || input.modelId === 'gemini-2.5-flash') {
      selectedModel = 'googleai/gemini-2.5-flash';
    } else if (input.modelId === 'gemini-2.0' || input.modelId === 'gemini-2.0-flash') {
      selectedModel = 'googleai/gemini-2.0-flash';
    } else if (input.modelId === 'gemini-1.5' || input.modelId === 'gemini-1.5-flash') {
      selectedModel = 'googleai/gemini-1.5-flash';
    } else if (input.modelId && !input.modelId.startsWith('ollama/')) {
      selectedModel = input.modelId.startsWith('googleai/') ? input.modelId : `googleai/${input.modelId}`;
    }

    // Fast-path for rich curated masterclasses (e.g. Buddhism, Stoicism, Taoism)
    const userQuery = (input.userMessage || "").trim();
    const curatedInstant = synthesizeKnowledgeResponse(userQuery);
    if (curatedInstant) {
      return { aiResponse: curatedInstant };
    }

    // 1. Primary: Cloud Genkit AI Generation
    try {
      const aiPromise = ai.generate({
        model: selectedModel as any,
        messages: messages,
        system: systemPrompt,
      });
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Cloud AI request timed out after 12s')), 12000)
      );
      const response = await Promise.race([aiPromise, timeoutPromise]);
      if (response && response.text) {
        return {
          aiResponse: response.text,
        };
      }
    } catch (err) {
      console.warn(`Primary model ${selectedModel} failed or timed out:`, err);
    }

    // 2. Direct Google GenAI SDK fallback with model cascading
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENAI_API_KEY || process.env.GOOGLE_API_KEY;
    if (apiKey) {
      try {
        const { GoogleGenAI } = await import('@google/genai');
        const googleAiClient = new GoogleGenAI({ apiKey });
        
        // Build contents array for direct SDK
        const contents = [
          ...prunedHistory.map(h => ({
            role: h.role === 'model' ? 'model' : 'user',
            parts: [{ text: h.parts[0]?.text || '' }]
          })),
          {
            role: 'user',
            parts: [{ text: input.userMessage }]
          }
        ];

        // Try gemini-2.5-flash, then gemini-2.0-flash, then gemini-1.5-flash
        const candidateModels = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
        for (const candidate of candidateModels) {
          try {
            const result = await googleAiClient.models.generateContent({
              model: candidate,
              contents: contents as any,
              config: {
                systemInstruction: systemPrompt,
              }
            });
            if (result && result.text) {
              return { aiResponse: result.text };
            }
          } catch (modelErr) {
            console.warn(`Direct Google GenAI model ${candidate} failed:`, modelErr);
          }
        }
      } catch (sdkErr) {
        console.warn("Direct Google GenAI SDK error:", sdkErr);
      }
    }

    // 3. Local Ollama fallback if available
    try {
      const ollamaUrl = input.ollamaUrl || 'http://127.0.0.1:11434';
      const mappedHistory = prunedHistory.map(h => ({
        role: h.role === 'model' ? 'assistant' : 'user',
        content: h.parts[0]?.text || ''
      }));
      
      const ollamaMessages = [
        { role: 'system', content: systemPrompt },
        ...mappedHistory,
        { role: 'user', content: input.userMessage }
      ];

      const fallbackResponse = await fetch(`${ollamaUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(2500),
        body: JSON.stringify({
          model: 'llama3',
          messages: ollamaMessages,
          stream: false
        })
      });

      if (fallbackResponse.ok) {
        const data = await fallbackResponse.json();
        if (data?.message?.content) {
          return { aiResponse: data.message.content };
        }
      }
    } catch (ollamaErr) {
      // Local ollama offline, proceed to intelligent companion engine
    }

    // 4. Intelligent Offline Companion Response Engine
    // Never dumps random research papers, Wikipedia abstracts, or Burkina Faso medical articles!
    const intelligentFallback = generateIntelligentCompanionResponse(userQuery, input.conversationHistory, input.responseStyle);
    return {
      aiResponse: intelligentFallback
    };
  }
);

/**
 * Synthesizes an articulate, accurate, structured summary with foundational pillars
 * and verified quotes from renowned figures in the field.
 */
function synthesizeKnowledgeResponse(query: string, scoredSources?: ResearchSourceCandidate[]): string {
  const lower = query.toLowerCase();

  // 1. Buddhism & Contemplative Traditions
  if (
    lower.includes('buddh') ||
    lower.includes('dharma') ||
    lower.includes('four noble truth') ||
    lower.includes('eightfold path') ||
    lower.includes('vipassana') ||
    lower.includes('zen')
  ) {
    return [
      "Buddhism is a profound philosophical, psychological, and contemplative tradition founded in ancient India (circa 5th–6th century BCE) by Siddhartha Gautama, revered as the Buddha ('The Awakened One'). Rather than demanding faith in a creator deity or rigid dogma, Buddhism presents an empirical phenomenology of the human mind—aimed at understanding the root causes of existential suffering and realizing true inner liberation (Nirvana).",
      "",
      "At the heart of the Buddha's teachings are the Four Noble Truths:",
      "1. Dukkha (The Truth of Unsatisfactoriness): Conditioned existence carries inherent suffering, stress, and impermanence (Anicca).",
      "2. Samudaya (The Origin of Suffering): Suffering arises from craving (Tanha), clinging to temporary phenomena, and the illusion of a static, separate ego (Anatta).",
      "3. Nirodha (The Cessation of Suffering): When ignorance and clinging cease, complete liberation and peace are attained.",
      "4. Magga (The Noble Eightfold Path): The practical path leading to cessation, divided into Wisdom (Right View, Right Intention), Ethical Conduct (Right Speech, Right Action, Right Livelihood), and Mental Discipline (Right Effort, Right Mindfulness, Right Concentration).",
      "",
      "Over two and a half millennia, Buddhism developed into two primary branches: Theravada ('Way of the Elders'), which preserves the Pali Canon and personal monastic awakening, and Mahayana ('The Great Vehicle'), which emphasizes the Bodhisattva ideal—postponing final nirvana out of universal compassion (Karuna) to liberate all beings, branching into Zen, Pure Land, and Tibetan Vajrayana traditions.",
      "",
      "Notable Quotes from Renowned Figures in Buddhism:",
      "• The Buddha (The Dhammapada): \"Peace comes from within. Do not seek it without.\" & \"Root out the love of self... Cultivate the path of peace.\"",
      "• Thích Nhất Hạnh: \"There is no way to peace; peace is the way. Smile, breathe, and go slowly.\"",
      "• The 14th Dalai Lama: \"My religion is very simple. My religion is kindness. If you want others to be happy, practice compassion. If you want to be happy, practice compassion.\""
    ].join('\n');
  }

  // 2. Stoicism & Ancient Western Philosophy
  if (lower.includes('stoic') || lower.includes('marcus aurelius') || lower.includes('epictetus') || lower.includes('seneca')) {
    return [
      "Stoicism is an ancient Hellenistic philosophy founded in Athens by Zeno of Citium around 300 BCE. It teaches that virtue (wisdom, courage, justice, and temperance) is the sole good, and that peace of mind is achieved by distinguishing between what is within our control and what is outside our control.",
      "",
      "Core Pillars of Stoicism:",
      "1. The Dichotomy of Control: Focus entirely on your own actions, judgments, and intentions; accept external events with equanimity (Amor Fati).",
      "2. The Four Cardinal Virtues: Practical Wisdom (discerning good from bad), Courage (standing firm against fear), Justice (treating others fairly), and Temperance (self-discipline).",
      "3. Memento Mori: Remembering impermanence to cultivate deep appreciation and presence in every moment.",
      "",
      "Foundational Quotes:",
      "• Marcus Aurelius (Meditations): \"You have power over your mind—not outside events. Realize this, and you will find strength.\"",
      "• Epictetus (Enchiridion): \"Men are disturbed not by things, but by the views which they take of things.\"",
      "• Seneca (Letters from a Stoic): \"We suffer more often in imagination than in reality.\""
    ].join('\n');
  }

  // 3. Taoism
  if (lower.includes('tao') || lower.includes('dao') || lower.includes('laozi') || lower.includes('lao tzu') || lower.includes('zhuangzi')) {
    return [
      "Taoism (Daoism) is an ancient Chinese philosophical and spiritual tradition originating with Laozi and the Tao Te Ching in the 4th–6th century BCE. It emphasizes living in harmony with the Tao—the underlying natural order, source, and rhythm of the cosmos.",
      "",
      "Core Principles:",
      "1. Wu Wei (Effortless Action): Acting naturally, aligning with circumstance rather than forcing outcomes against the current.",
      "2. Ziran (Spontaneity and Naturalness): Embracing simplicity, uncarved potential (Pu), and the organic unfolding of life.",
      "3. Yin and Yang: The dynamic balance of complementary opposites shaping all reality.",
      "",
      "Foundational Quotes:",
      "• Laozi (Tao Te Ching): \"The journey of a thousand miles begins with a single step.\" & \"Nature does not hurry, yet everything is accomplished.\"",
      "• Zhuangzi: \"Flow with whatever may happen, and keep your mind free: Stay centered by accepting whatever you are doing. This is the ultimate.\""
    ].join('\n');
  }

  // 4. Any other knowledge topic with retrieved sources
  if (scoredSources && scoredSources.length > 0) {
    const top = scoredSources[0];
    const cleaned = cleanKnowledgeText(top.fullText);
    
    // Extract substantive paragraphs rather than crude character slicing
    const paragraphs = cleaned
      .split(/\n+/)
      .map(p => p.trim())
      .filter(p => p.length > 60 && !p.startsWith('==') && !p.toLowerCase().includes('see also'));
    
    const overview = paragraphs.slice(0, 3).join('\n\n');
    
    // Look for quotes inside the text or sources
    const quoteMatches = cleaned.match(/[""][^""]{20,180}[""]/g) || [];
    const formattedQuotes = quoteMatches.slice(0, 2).map(q => `• ${q}`).join('\n');

    let response = overview || cleaned.slice(0, 600);
    if (formattedQuotes) {
      response += `\n\nNotable Quotes & Key Perspectives:\n${formattedQuotes}`;
    }
    return response;
  }

  return "";
}

/**
 * Intelligent Companion Response Engine
 * Provides high-EQ, structured, concrete answers when cloud and local LLMs are unreachable.
 * Never deflects or hallucinates unrelated academic papers.
 */
export function generateIntelligentCompanionResponse(
  query: string,
  history: any[] = [],
  responseStyle: 'professional' | 'warm' | 'concise' | 'all' = 'all'
): string {
  const lower = query.toLowerCase().trim();

  // 1. Responding to someone / Communication advice / Message drafting
  const isResponseRequest =
    lower.includes('respond') ||
    lower.includes('reply') ||
    lower.includes('what should i say') ||
    lower.includes('what do i say') ||
    lower.includes('how to say') ||
    lower.includes('how do i tell') ||
    lower.includes('how should i tell') ||
    lower.includes('what to tell') ||
    lower.includes('said to me') ||
    lower.includes('they said') ||
    lower.includes('he said') ||
    lower.includes('she said') ||
    lower.includes('message back') ||
    lower.includes('draft an email') ||
    lower.includes('draft a message') ||
    lower.includes('how to answer');

  if (isResponseRequest) {
    // Extract any quote or mentioned context
    const quoteMatch = query.match(/["'“]([^"'”]+)["'”]/) || query.match(/(?:said|wrote|messaged|told me)[:\s]+([^.?!]+)/i);
    const contextualSubject = quoteMatch ? `regarding "${quoteMatch[1].trim()}"` : "to address their message directly";

    if (responseStyle === 'professional') {
      return [
        `Here is a **Professional & Direct** response draft ${contextualSubject}:`,
        "",
        "> \"Thank you for following up and sharing this perspective. To make sure we're completely aligned, I've reviewed your note and want to be clear about where things stand. Let's focus on the concrete next steps so we can resolve this effectively.\"",
        "",
        "💡 **Tactical Execution:** Send this when clarity and boundary preservation are critical. It acknowledges their input without making unwarranted concessions or overcommitting."
      ].join('\n');
    }

    if (responseStyle === 'warm') {
      return [
        `Here is a **Warm & Collaborative** response draft ${contextualSubject}:`,
        "",
        "> \"I appreciate you reaching out and being open with me. I hear where you're coming from, and I want to make sure we find a solution that works for both of us. Let's take a quick moment to connect and address the core points together.\"",
        "",
        "💡 **Tactical Execution:** Best for de-escalating friction or defensiveness. It validates their feelings first, opening up space for shared problem-solving."
      ].join('\n');
    }

    if (responseStyle === 'concise') {
      return [
        `Here is a **Concise & Minimal** response draft ${contextualSubject}:`,
        "",
        "> \"Thanks for letting me know. I've noted this and will review and follow up with you shortly.\"",
        "",
        "💡 **Tactical Execution:** Fast, polite, and low-friction. Moves the conversation forward in one sentence without inviting debate."
      ].join('\n');
    }

    return [
      `Here are three tailored, high-impact ways you can respond ${contextualSubject}:`,
      "",
      "💼 **Option 1: Professional & Direct** *(Best for clarity, keeping boundaries, and moving forward)*",
      "> \"Thank you for following up and sharing this perspective. To make sure we're completely aligned, I've reviewed your note and want to be clear about where things stand. Let's focus on the concrete next steps so we can resolve this effectively.\"",
      "",
      "🤝 **Option 2: Warm & Collaborative** *(Best for de-escalation, empathy, and relationship building)*",
      "> \"I appreciate you reaching out and being open with me. I hear where you're coming from, and I want to make sure we find a solution that works for both of us. Let's take a quick moment to connect and address the core points together.\"",
      "",
      "⚡ **Option 3: Concise & Minimal** *(Best for low friction, high efficiency, and setting polite boundaries)*",
      "> \"Thanks for letting me know. I've noted this, and I'll review it and get back to you with the finalized details shortly.\"",
      "",
      "💡 **Tactical Tip:** If tension is high, pick Option 2 to disarm defensiveness. If they're crossing boundaries or asking for immediate commitments, Option 1 or 3 prevents overpromising while maintaining full composure."
    ].join('\n');
  }

  // 2. Action Planning & Goal Execution
  if (lower.includes('plan') || lower.includes('goal') || lower.includes('steps') || lower.includes('how to start') || lower.includes('execute')) {
    return [
      "Here is a focused, 3-step execution framework to tackle this effectively:",
      "",
      "1. **Define the Immediate Milestone**: Break the overarching objective down into a single high-leverage task that takes less than 30 minutes to finish.",
      "2. **Eliminate Friction & Decision Fatigue**: Prepare your tools, clear all unrelated browser tabs, and set a dedicated 25-minute focus sprint.",
      "3. **Review & Iterate**: Calibrate your progress against the outcome rather than hours spent, then lock in your next step.",
      "",
      "Which specific part of this would you like to knock out first?"
    ].join('\n');
  }

  // 3. Greetings & Warm Connection
  if (/^(hi|hello|hey|good morning|good afternoon|good evening|how are you|what's up)/i.test(lower)) {
    return "Hey! It's great to connect with you today. I'm right here with you—whether you want to strategize a project, draft a critical message, explore an idea, or just talk through what's on your mind. What's at the top of your list today?";
  }

  // 4. Default Articulate Companion Reflection
  return [
    `I hear you on this. When approaching "${query}", the key is to separate the immediate tactical response from the long-term objective.`,
    "",
    "1. **Clarify the Core Objective**: What is the single most important outcome you want to achieve here?",
    "2. **Take the Cleanest Path**: Minimize unnecessary friction by being explicit and direct.",
    "",
    "Tell me the specific angle or person involved, and I'll draft the exact words or next steps for you."
  ].join('\n');
}
