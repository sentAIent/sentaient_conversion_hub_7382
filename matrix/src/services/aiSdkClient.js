/**
 * Lightweight AI SDK Client using native fetch
 * Supports Gemini API (VITE_GEMINI_API_KEY) and OpenAI API (VITE_OPENAI_API_KEY).
 */
export class AISdkClient {
    static async generate(prompt, model = 'gemini-2.5-flash') {
        const geminiKey = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_GEMINI_API_KEY : null;
        const openaiKey = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_OPENAI_API_KEY : null;

        if (!geminiKey && !openaiKey) {
            throw new Error('No AI API key configured. Set VITE_GEMINI_API_KEY or VITE_OPENAI_API_KEY in .env, or use LocalWebLLM for offline WebGPU inference.');
        }

        if (geminiKey) {
            const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                }),
            });
            if (!res.ok) {
                const errText = await res.text();
                throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 160)}`);
            }
            const data = await res.json();
            return data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response returned from Gemini.';
        }

        const res = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${openaiKey}`,
            },
            body: JSON.stringify({
                model: model.startsWith('gpt-') ? model : 'gpt-4o-mini',
                messages: [{ role: 'user', content: prompt }],
            }),
        });
        if (!res.ok) {
            const errText = await res.text();
            throw new Error(`OpenAI API error (${res.status}): ${errText.slice(0, 160)}`);
        }
        const data = await res.json();
        return data.choices?.[0]?.message?.content || 'No response returned from OpenAI.';
    }

    static async stream(prompt, onChunk, model) {
        const text = await this.generate(prompt, model);
        onChunk(text);
        return text;
    }
}

export default AISdkClient;
