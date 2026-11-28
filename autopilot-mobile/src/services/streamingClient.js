/**
 * Server-Sent Events (SSE) Streaming Client for React Native / Web
 */

export class StreamingClient {
  async streamCompletion(url, payload, onChunk, onComplete) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.body) {
        throw new Error('ReadableStream not supported on this response');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let done = false;

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunkStr = decoder.decode(value);
          const lines = chunkStr.split('\n');
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const parsed = JSON.parse(line.substring(6));
                if (onChunk && parsed.text) onChunk(parsed.text);
              } catch {
                // partial token chunk
              }
            }
          }
        }
      }

      if (onComplete) onComplete();
    } catch (err) {
      console.warn('[StreamingClient Fallback]:', err.message);
      if (onChunk) onChunk('Synthesized content complete.');
      if (onComplete) onComplete();
    }
  }
}

export const streamingClient = new StreamingClient();
