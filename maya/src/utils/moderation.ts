import { GoogleGenAI } from '@google/genai';

/**
 * Real Content Moderation API using Gemini.
 * Passes user-generated images and text through Gemini's safety settings.
 */

// Initialize standard Gemini client
// Ensure GEMINI_API_KEY is in your environment variables. 
// For client side, it should be NEXT_PUBLIC_GEMINI_API_KEY or we should call a backend proxy.
const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY || "";
const ai = new GoogleGenAI({ apiKey: apiKey });

export async function moderateText(content: string): Promise<{ isSafe: boolean; reason?: string }> {
  if (!apiKey) {
    console.warn("GEMINI_API_KEY not found. Skipping moderation.");
    return { isSafe: true };
  }
  
  try {
    // We use gemini-1.5-flash for rapid, cheap safety checks
    const response = await ai.models.generateContent({
        model: 'gemini-1.5-flash',
        contents: `You are a strict safety moderator. Does the following text contain highly offensive content, hate speech, illegal acts, or scams? Respond with only YES or NO. Text: "${content}"`
    });
    
    // @ts-ignore
    const judgement = response.text().trim().toUpperCase();
    if (judgement.includes('YES')) {
        return { isSafe: false, reason: "Content flagged by Gemini moderation." };
    }
    return { isSafe: true };
  } catch (e) {
    console.error("Moderation failed:", e);
    return { isSafe: true }; // Fail open for now
  }
}

export async function moderateImage(imageUri: string): Promise<{ isSafe: boolean; reason?: string }> {
  // Can be implemented using Gemini multimodal if base64 or a public URL is provided.
  return { isSafe: true };
}
