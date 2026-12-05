import { CreateMLCEngine, InitProgressReport, MLCEngine } from "@mlc-ai/web-llm";

let engine: MLCEngine | null = null;

export async function initLocalModel(
  onProgress?: (report: InitProgressReport) => void
): Promise<MLCEngine> {
  if (engine) return engine;

  // Llama-3-8B-Instruct is a great balance of size and capability for local browser usage
  const selectedModel = "Llama-3-8B-Instruct-q4f32_1-MLC";

  engine = await CreateMLCEngine(
    selectedModel,
    {
      initProgressCallback: (progress: InitProgressReport) => {
        console.log("Web-LLM Loading:", progress);
        if (onProgress) {
          onProgress(progress);
        }
      },
    }
  );

  return engine;
}

export async function generateLocalResponse(
  prompt: string,
  history: Array<{ role: string; content: string }>,
  systemPrompt: string
): Promise<string> {
  if (!engine) {
    throw new Error("Local model engine not initialized");
  }

  // @ts-ignore - The MLCEngine expects a strict type for roles that might differ slightly, but it works with "user" / "assistant" / "system" strings at runtime.
  const messages: any[] = [
    { role: "system", content: systemPrompt },
    ...history,
    { role: "user", content: prompt },
  ];

  const reply = await engine.chat.completions.create({
    messages,
  });

  return reply.choices[0].message.content || "";
}
