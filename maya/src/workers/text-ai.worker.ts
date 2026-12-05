// src/workers/text-ai.worker.ts
import { pipeline, env } from '@xenova/transformers';

// Disable downloading of remote models to strictly use local ones if configured,
// but for standard setup, we can allow it or specify a local path.
// env.allowLocalModels = false;
// env.useBrowserCache = true;

// Singleton pipelines
class PipelineFactory {
    static nerInstance: unknown = null;
    static sentimentInstance: unknown = null;

    static asrInstance: unknown = null;

    static async getNER(progress_callback?: Function) {
        if (this.nerInstance === null) {
            this.nerInstance = await pipeline('token-classification', 'Xenova/bert-base-NER', { progress_callback });
        }
        return this.nerInstance;
    }

    static async getSentiment(progress_callback?: Function) {
        if (this.sentimentInstance === null) {
            this.sentimentInstance = await pipeline('sentiment-analysis', 'Xenova/distilbert-base-uncased-finetuned-sst-2-english', { progress_callback });
        }
        return this.sentimentInstance;
    }

    static async getASR(progress_callback?: Function) {
        if (this.asrInstance === null) {
            this.asrInstance = await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny.en', { progress_callback });
        }
        return this.asrInstance;
    }
}

// Handle incoming messages from the main thread
self.addEventListener('message', async (event) => {
    const { action, text, audioData, id } = event.data;

    try {
        if (action === 'redact_pii') {
            const classifier = await PipelineFactory.getNER();
            const results = await (classifier as Function)(text);
            let redactedText = text;

            for (const entity of results) {
                if (['PER', 'LOC', 'ORG'].includes(entity.entity_group)) {
                    const placeholder = `[${entity.entity_group}]`;
                    redactedText = redactedText.replace(entity.word, placeholder);
                }
            }
            
            self.postMessage({ status: 'complete', action, result: redactedText, id });
        } 
        
        else if (action === 'analyze_sentiment') {
            const classifier = await PipelineFactory.getSentiment();
            const results = await (classifier as Function)(text);
            self.postMessage({ status: 'complete', action, result: results, id });
        } 
        
        else if (action === 'transcribe_audio') {
            const transcriber = await PipelineFactory.getASR();
            const results = await (transcriber as Function)(audioData);
            self.postMessage({ status: 'complete', action, result: results.text, id });
        }

        else if (action === 'preload') {
            // Optional: load models ahead of time and send progress
            await PipelineFactory.getNER((p: unknown) => self.postMessage({ status: 'progress', action, progress: p }));
            await PipelineFactory.getSentiment((p: unknown) => self.postMessage({ status: 'progress', action, progress: p }));
            await PipelineFactory.getASR((p: unknown) => self.postMessage({ status: 'progress', action, progress: p }));
            self.postMessage({ status: 'complete', action, result: 'Models preloaded' });
        }

    } catch (error: unknown) {
        self.postMessage({ status: 'error', action, error: error instanceof Error ? error.message : String(error), id });
    }
});
