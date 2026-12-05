import { CreateMLCEngine, InitProgressReport, MLCEngineInterface, ChatCompletionMessageParam } from "@mlc-ai/web-llm";

export class WebGPUEngine {
  private engine: MLCEngineInterface | null = null;
  private isInitializing: boolean = false;

  async init(
    modelId: string = "Llama-3-8B-Instruct-q4f32_1-MLC",
    progressCallback?: (progress: InitProgressReport) => void
  ) {
    if (this.engine) return;
    if (this.isInitializing) return;
    
    this.isInitializing = true;
    try {
      this.engine = await CreateMLCEngine(modelId, { initProgressCallback: progressCallback });
    } catch (e) {
      console.error("Failed to initialize WebGPU Engine:", e);
      this.engine = null;
      throw e;
    } finally {
      this.isInitializing = false;
    }
  }

  async generate(prompt: string, onUpdate?: (text: string) => void, systemPrompt?: string): Promise<string> {
    if (!this.engine) throw new Error("Engine not initialized");
    
    const messages: ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt || "You are a helpful AI assistant running locally via WebGPU." },
      { role: "user", content: prompt }
    ];

    if (onUpdate) {
      const chunks = await this.engine.chat.completions.create({
        messages,
        stream: true,
      });

      let reply = "";
      for await (const chunk of chunks) {
        const content = chunk.choices[0]?.delta?.content || "";
        reply += content;
        onUpdate(reply);
      }
      return reply;
    } else {
      const reply = await this.engine.chat.completions.create({
        messages,
      });
      return reply.choices[0].message.content || "";
    }
  }

  isLoaded(): boolean {
    return this.engine !== null;
  }
}

export const webgpuEngine = new WebGPUEngine();
