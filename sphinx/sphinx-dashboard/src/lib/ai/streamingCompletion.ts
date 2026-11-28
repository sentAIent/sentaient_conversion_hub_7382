/**
 * streamingCompletion.ts
 * Typewriter streaming token UX utility for SPHINX AI Assistant.
 */

export interface StreamHandlers {
  onToken: (token: string) => void;
  onComplete: (fullText: string) => void;
  onError?: (err: Error) => void;
}

export async function streamTextToUI(
  fullText: string,
  handlers: StreamHandlers,
  wordsPerSecond: number = 30
): Promise<void> {
  const words = fullText.split(' ');
  const delayMs = Math.max(15, Math.floor(1000 / wordsPerSecond));
  let currentOutput = '';

  for (let i = 0; i < words.length; i++) {
    const piece = (i === 0 ? '' : ' ') + words[i];
    currentOutput += piece;
    handlers.onToken(piece);
    await new Promise((res) => setTimeout(res, delayMs));
  }

  handlers.onComplete(currentOutput);
}
