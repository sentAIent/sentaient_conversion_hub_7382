import { pipeline, env } from '@xenova/transformers';

// Disable downloading of remote models if you want to strictly use local ones,
// but for standard setup, we can allow it or specify a local path.
// env.allowLocalModels = false;
// env.useBrowserCache = false;

class PipelineSingleton {
    static task = 'token-classification';
    static model = 'Xenova/bert-base-NER';
    static instance: any = null;

    static async getInstance(progress_callback = undefined) {
        if (this.instance === null) {
            this.instance = await pipeline(this.task as any, this.model, { progress_callback });
        }
        return this.instance;
    }
}

/**
 * Uses a lightweight NER (Named Entity Recognition) model from Hugging Face 
 * via transformers.js to redact PII (like names, locations, organizations).
 */
export async function redactPII(text: string): Promise<string> {
    try {
        const classifier = await PipelineSingleton.getInstance();
        const results = await classifier(text);
        
        let redactedText = text;
        
        // Sort in reverse order to not mess up indices during replacement,
        // though xenova transformers often just return the entity strings.
        for (const entity of results) {
            if (['PER', 'LOC', 'ORG'].includes(entity.entity_group)) {
                // Replace the exact word with a placeholder
                const placeholder = `[${entity.entity_group}]`;
                redactedText = redactedText.replace(entity.word, placeholder);
            }
        }
        
        return redactedText;
    } catch (error) {
        console.error("Transformers.js PII Redaction Error:", error);
        return text; // Fallback to original text if model fails
    }
}
