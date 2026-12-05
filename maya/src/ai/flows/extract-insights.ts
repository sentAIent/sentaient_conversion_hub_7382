

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ExtractInsightsInputSchema = z.object({
  conversationHistory: z.array(
    z.object({
      role: z.string(),
      content: z.string(),
    })
  ).describe('The recent conversation history between the user and companion.'),
  existingInsights: z.array(
    z.object({
      id: z.string(),
      content: z.string(),
      category: z.string(),
    })
  ).describe('The list of insights already logged about the user.'),
});
export type ExtractInsightsInput = z.infer<typeof ExtractInsightsInputSchema>;

const ExtractInsightsOutputSchema = z.object({
  newInsights: z.array(
    z.object({
      content: z.string().describe('The content of the new learned insight (short, clear statement).'),
      category: z.enum(['personal', 'professional', 'spiritual']).describe('The category this insight falls under.'),
    })
  ).describe('List of new insights to be logged.'),
  insightsToRemove: z.array(
    z.string().describe('The database IDs of existing insights that have been superseded, corrected, or are no longer accurate.')
  ).describe('List of insights that should be removed.'),
});
export type ExtractInsightsOutput = z.infer<typeof ExtractInsightsOutputSchema>;

export async function extractInsights(input: ExtractInsightsInput): Promise<ExtractInsightsOutput> {
  return extractInsightsFlow(input);
}

const extractInsightsFlow = ai.defineFlow(
  {
    name: 'extractInsightsFlow',
    inputSchema: ExtractInsightsInputSchema,
    outputSchema: ExtractInsightsOutputSchema,
  },
  async (input) => {
    // Format conversation for the prompt
    const formattedHistory = input.conversationHistory
      .map((msg) => `${msg.role === 'user' ? 'User' : 'Companion'}: ${msg.content}`)
      .join('\n');

    // Format existing insights
    const formattedExisting = input.existingInsights
      .map((insight) => `- [ID: ${insight.id}] (${insight.category}): ${insight.content}`)
      .join('\n');

    const prompt = `
You are the memory manager for Kai, an AI growth companion. Your task is to analyze the recent conversation transcript between the User and the Companion and manage the list of learned insights (memory notes) about the user.

Here are the existing insights we have saved about the user:
${formattedExisting || 'None'}

Here is the recent conversation transcript:
${formattedHistory}

Your objective:
1. Identify any NEW insights about the user that were shared in the recent transcript. This includes new facts, goals, hobbies, preferences, relationships, values, habits, or self-reflections. Keep them short, warm, and clear (e.g., "User is starting a new React-based business", "User struggles to focus in the mornings", "User values family time on Sundays").
2. Assign each new insight a category: "personal" (habits, relationships, feelings, personal goals), "professional" (work, career, creative projects), or "spiritual" (mindfulness, values, inner peace).
3. If any of the recent messages update, correct, contradict, or make an existing saved insight obsolete, list the ID of the insight that should be removed.

Be conservative: only extract high-quality, meaningful information. Do not create duplicate notes.
`;

    const response = await ai.generate({
      model: 'googleai/gemini-flash-latest',
      prompt: prompt,
      output: {
        schema: ExtractInsightsOutputSchema,
      },
    });

    if (!response.output) {
      return {
        newInsights: [],
        insightsToRemove: [],
      };
    }

    return response.output;
  }
);
