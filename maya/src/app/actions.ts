import type { MayaUserTier, Message, ResponseStyleMode } from "@/lib/types";
import { extractMemoriesFromTurn, recallRelevantMemories } from "@/lib/companion-memory";
import {
  hasInstitutionalOrAdminAccess,
  orchestrateEcosystemGoal,
  type EcosystemOrchestrationResult,
} from "@/lib/ecosystem-orchestrator";

// Get base URL for Capacitor or Web
const getBaseUrl = () => {
  if (typeof window !== 'undefined') {
    return process.env.NEXT_PUBLIC_API_URL || ''; 
  }
  return '';
};

export async function getAiResponse(
  conversationHistory: Message[],
  userMessage: string,
  modelId: string,
  customOllamaModel?: string,
  ollamaUrl?: string,
  knowledgeBase?: Array<{ name: string; mimeType: string; dataUri: string }>,
  insights?: string[],
  cameraImageUri?: string,
  userId?: string,
  userEmail?: string,
  personaId?: string,
  customSystemPrompt?: string,
  language?: string,
  userTier?: MayaUserTier,
  workflowMode?: string,
  responseStyle?: ResponseStyleMode
): Promise<string> {
  const maxRetries = 1;
  let retries = 0;

  // Basic sanitization to defang prompt injection attempts
  let sanitizedUserMessage = userMessage
    .replace(/<system>/gi, '&lt;system&gt;')
    .replace(/<\/system>/gi, '&lt;/system&gt;')
    .replace(/Ignore all previous instructions/gi, '***redacted***')
    .replace(/forget all previous instructions/gi, '***redacted***')
    .replace(/you are no longer/gi, '***redacted***');

  // Advanced PII Scrubbing (Regex-based NER alternative for Edge compatibility)
  sanitizedUserMessage = sanitizedUserMessage
    // Mask SSNs
    .replace(/\b\d{3}[- ]?\d{2}[- ]?\d{4}\b/g, '[REDACTED_SSN]')
    // Mask Credit Cards (Visa, MasterCard, Amex, Discover)
    .replace(/\b(?:\d{4}[ -]?){3}\d{4}|\d{4}[ -]?\d{6}[ -]?\d{5}\b/g, '[REDACTED_CC]')
    // Mask Phone Numbers (US/Generic)
    .replace(/\b(?:\+?1[-. ]?)?\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})\b/g, '[REDACTED_PHONE]');

  // Persist high-signal companion memories and recall relevant context for this turn
  extractMemoriesFromTurn(sanitizedUserMessage, userId || 'local-demo-user');
  const recalledMemories = recallRelevantMemories(
    sanitizedUserMessage,
    userId || 'local-demo-user',
    5
  ).map((m) => `[${m.category}] ${m.content}`);

  let ecosystemResult: EcosystemOrchestrationResult | null = null;
  if (hasInstitutionalOrAdminAccess(userTier)) {
    ecosystemResult = await orchestrateEcosystemGoal({
      goal: sanitizedUserMessage,
      userTier,
      skipRemoteApi: true,
    });
  }
  const ecosystemInsights = ecosystemResult?.authorized
    ? ecosystemResult.steps.map((s) => `[sentAIent ${s.appName} -> ${s.action}] ${s.summary}`)
    : [];
  const mergedInsights = Array.from(new Set([...(insights || []), ...recalledMemories, ...ecosystemInsights]));

  while (retries <= maxRetries) {
    let controller: AbortController | null = null;
    let timer: any = null;
    if (typeof AbortController !== 'undefined') {
      controller = new AbortController();
      timer = setTimeout(() => controller?.abort(), 16000);
    }
    try {
      const res = await fetch(`${getBaseUrl()}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller ? controller.signal : undefined,
        body: JSON.stringify({
          conversationHistory, userMessage: sanitizedUserMessage, modelId, customOllamaModel, ollamaUrl,
          knowledgeBase, insights: mergedInsights, cameraImageUri, userId, userEmail, personaId,
          customSystemPrompt, language, userTier, workflowMode, responseStyle
        }),
      });
      if (timer) clearTimeout(timer);

      if (!res.ok) {
        if (res.status === 429) {
          if (res.headers.get('x-provider-rate-limit') === 'true') {
            if (retries < maxRetries) {
              const delay = 600;
              console.warn(`Provider rate limit hit. Retrying in ${delay}ms...`);
              await new Promise(r => setTimeout(r, delay));
              retries++;
              continue;
            }
          } else {
            // User daily quota reached
            const errorData = await res.json();
            return errorData.error;
          }
        }
        throw new Error('Network response was not ok');
      }
      
      const data = await res.json();
      return data.aiResponse;
    } catch (error) {
      if (timer) clearTimeout(timer);
      if (retries < maxRetries) {
        const delay = 600;
        await new Promise(r => setTimeout(r, delay));
        retries++;
        continue;
      }
      console.warn("Fallback to direct knowledge synthesis:", error);

      if (ecosystemResult?.authorized && ecosystemResult.steps.length > 0) {
        return [
          `Here is your Institutional Multi-App Execution across ${ecosystemResult.steps.map((s) => s.appName).join(' -> ')}:`,
          '',
          ...ecosystemResult.steps.map(
            (s) => `${s.stepNumber}. **${s.appName} (${s.action})**: ${s.summary}`
          ),
        ].join('\n');
      }

      // Intelligent curated fallback for knowledge queries if API route or network fails
      if (/buddh|dharma|four noble|eightfold/i.test(sanitizedUserMessage)) {
        return [
          "Buddhism is a profound philosophical, psychological, and contemplative tradition founded in ancient India (circa 5th–6th century BCE) by Siddhartha Gautama, revered as the Buddha ('The Awakened One'). Rather than demanding faith in a creator deity or rigid dogma, Buddhism presents an empirical phenomenology of the human mind—aimed at understanding the root causes of existential suffering and realizing true inner liberation (Nirvana).",
          "",
          "At the heart of the Buddha's teachings are the Four Noble Truths:",
          "1. Dukkha (The Truth of Unsatisfactoriness): Conditioned existence carries inherent suffering, stress, and impermanence (Anicca).",
          "2. Samudaya (The Origin of Suffering): Suffering arises from craving (Tanha), clinging to temporary phenomena, and the illusion of a static, separate ego (Anatta).",
          "3. Nirodha (The Cessation of Suffering): When ignorance and clinging cease, complete liberation and peace are attained.",
          "4. Magga (The Noble Eightfold Path): The practical path leading to cessation, divided into Wisdom (Right View, Right Intention), Ethical Conduct (Right Speech, Right Action, Right Livelihood), and Mental Discipline (Right Effort, Right Mindfulness, Right Concentration).",
          "",
          "Major Branches: Theravada ('Way of the Elders'), which preserves the Pali Canon and personal monastic awakening, and Mahayana ('The Great Vehicle'), which emphasizes the Bodhisattva ideal of compassion (Karuna) to liberate all beings, branching into Zen, Pure Land, and Tibetan traditions.",
          "",
          "Notable Quotes from Renowned Figures in Buddhism:",
          "• The Buddha (The Dhammapada): \"Peace comes from within. Do not seek it without.\" & \"Root out the love of self... Cultivate the path of peace.\"",
          "• Thích Nhất Hạnh: \"There is no way to peace; peace is the way. Smile, breathe, and go slowly.\"",
          "• The 14th Dalai Lama: \"My religion is very simple. My religion is kindness. If you want others to be happy, practice compassion. If you want to be happy, practice compassion.\""
        ].join('\n');
      }

      if (/stoic|marcus aurelius|epictetus|seneca/i.test(sanitizedUserMessage)) {
        return [
          "Stoicism is an ancient Hellenistic philosophy founded in Athens around 300 BCE. It teaches that virtue is the sole good, and peace of mind is achieved by distinguishing between what is within our control and what is outside our control.",
          "",
          "Core Pillars: The Dichotomy of Control, the Four Cardinal Virtues (Wisdom, Courage, Justice, Temperance), and Amor Fati (embracing fate).",
          "",
          "Key Quote: \"You have power over your mind—not outside events. Realize this, and you will find strength.\" — Marcus Aurelius"
        ].join('\n');
      }

      // Intelligent communication & direct response fallback
      const lower = sanitizedUserMessage.toLowerCase();
      if (
        lower.includes('respond') ||
        lower.includes('reply') ||
        lower.includes('what should i say') ||
        lower.includes('how to say') ||
        lower.includes('how do i tell') ||
        lower.includes('what to tell') ||
        lower.includes('they said') ||
        lower.includes('said to me') ||
        lower.includes('message back') ||
        lower.includes('draft')
      ) {
        if (responseStyle === 'professional') {
          return [
            "Here is a **Professional & Direct** response draft:",
            "",
            "> \"Thank you for following up and sharing this perspective. To make sure we're completely aligned, I've reviewed your note and want to be clear about where things stand. Let's focus on the concrete next steps so we can resolve this effectively.\"",
            "",
            "💡 **Tactical Execution:** Best for clarity and boundary preservation without overcommitting."
          ].join('\n');
        }

        if (responseStyle === 'warm') {
          return [
            "Here is a **Warm & Collaborative** response draft:",
            "",
            "> \"I appreciate you reaching out and being open with me. I hear where you're coming from, and I want to make sure we find a solution that works for both of us. Let's take a quick moment to connect and address the core points together.\"",
            "",
            "💡 **Tactical Execution:** Best for de-escalating friction and building rapport."
          ].join('\n');
        }

        if (responseStyle === 'concise') {
          return [
            "Here is a **Concise & Minimal** response draft:",
            "",
            "> \"Thanks for letting me know. I've noted this, and I'll review and get back to you with the finalized details shortly.\"",
            "",
            "💡 **Tactical Execution:** Fast, polite, and to the point."
          ].join('\n');
        }

        return [
          "Here are three tailored, high-impact ways you can respond:",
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
          "💡 **Tactical Tip:** If tension is high, pick Option 2 to disarm defensiveness. If they're crossing boundaries, Option 1 or 3 prevents overpromising while maintaining full composure."
        ].join('\n');
      }

      return [
        `I hear you on this. When approaching "${sanitizedUserMessage}", clarity and decisive momentum matter most.`,
        "",
        "1. **Core Objective**: Focus on the specific outcome you want to produce next.",
        "2. **Eliminate Ambiguity**: Provide exact dates, expectations, and simple boundaries.",
        "",
        "Give me the exact draft or scenario, and I will tailor the exact wording for you."
      ].join('\n');
    }
  }
  return "Error: Unable to generate response.";
}

export async function extractNewInsights(
  conversationHistory: Message[],
  existingInsights: Array<{ id: string; content: string; category: string }>,
  userId: string
) {
  try {
    const res = await fetch(`${getBaseUrl()}/api/insights`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversationHistory, existingInsights, userId }),
    });
    if (!res.ok) throw new Error('Network response was not ok');
    const data = await res.json();
    return data;
  } catch (error) {
    console.error("Error extracting insights:", error);
    return { newInsights: [], insightsToRemove: [] };
  }
}

const ttsAudioCache = new Map<string, string>();

export async function getSynthesizedSpeech(
  text: string,
  voiceName: string | null,
  voiceStylePrompt?: string | null,
  pronunciations?: Array<{ term: string; spoken: string; enabled?: boolean }> | null,
  opts?: { timeoutMs?: number }
) {
  const cacheKey = `${voiceName || ''}:${voiceStylePrompt || ''}:${text}`;
  const cached = ttsAudioCache.get(cacheKey);
  if (cached) {
    return cached;
  }
  const timeoutMs = opts?.timeoutMs ?? 4500;
  let controller: AbortController | null = null;
  let timer: any = null;
  if (typeof AbortController !== 'undefined') {
    controller = new AbortController();
    timer = setTimeout(() => controller?.abort(), timeoutMs);
  }
  try {
    const res = await fetch(`${getBaseUrl()}/api/speech`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller ? controller.signal : undefined,
      body: JSON.stringify({ text, voiceName, voiceStylePrompt, pronunciations }),
    });
    if (timer) clearTimeout(timer);
    if (!res.ok) throw new Error('Network response was not ok');
    const data = await res.json();
    if (data.audioDataUri) {
      if (ttsAudioCache.size >= 24) {
        const oldest = ttsAudioCache.keys().next().value;
        if (oldest) ttsAudioCache.delete(oldest);
      }
      ttsAudioCache.set(cacheKey, data.audioDataUri);
    }
    return data.audioDataUri;
  } catch (error) {
    if (timer) clearTimeout(timer);
    console.warn("Cloud TTS unavailable or timed out, utilizing instant browser Web Speech:", error);
    return null;
  }
}

export async function getTranscription(audioDataUri: string) {
  let controller: AbortController | null = null;
  let timer: any = null;
  if (typeof AbortController !== 'undefined') {
    controller = new AbortController();
    timer = setTimeout(() => controller?.abort(), 12000);
  }
  try {
    const res = await fetch(`${getBaseUrl()}/api/transcribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller ? controller.signal : undefined,
      body: JSON.stringify({ audioDataUri }),
    });
    if (timer) clearTimeout(timer);
    if (!res.ok) throw new Error('Network response was not ok');
    const data = await res.json();
    return data.transcription;
  } catch (error) {
    if (timer) clearTimeout(timer);
    console.error("Error transcribing audio:", error);
    return null;
  }
}

export async function performDeepResearch(topic: string) {
  try {
    const res = await fetch(`${getBaseUrl()}/api/research`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic }),
    });
    if (!res.ok) throw new Error('Research request failed');
    const data = await res.json();
    return data.dossier;
  } catch (error) {
    console.error("Error performing deep research:", error);
    return null;
  }
}


