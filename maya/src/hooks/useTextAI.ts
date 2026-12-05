import { useEffect, useRef, useState, useCallback } from 'react';

type SentimentResult = { label: 'POSITIVE' | 'NEGATIVE', score: number }[];

export function useTextAI() {
    const worker = useRef<Worker | null>(null);
    const [isReady, setIsReady] = useState(true);
    const [loadingProgress, setLoadingProgress] = useState<any>(null);
    
    // Simple promise resolution map
    const resolvers = useRef<{ [id: string]: { resolve: (val: any) => void, reject: (err: any) => void } }>({});

    useEffect(() => {
        if (!worker.current && typeof window !== 'undefined' && typeof Worker !== 'undefined') {
            try {
                // Instantiate Web Worker
                const w = new Worker(new URL('../workers/text-ai.worker.ts', import.meta.url), {
                    type: 'module'
                });
                worker.current = w;

                w.addEventListener('message', (event) => {
                    const { status, action, result, error, id, progress } = event.data || {};

                    if (status === 'progress') {
                        setLoadingProgress(progress);
                    } else if (status === 'complete' && id && resolvers.current[id]) {
                        resolvers.current[id].resolve(result);
                        delete resolvers.current[id];
                    } else if (status === 'error' && id && resolvers.current[id]) {
                        resolvers.current[id].reject(new Error(error));
                        delete resolvers.current[id];
                    } else if (status === 'complete' && action === 'preload') {
                        setIsReady(true);
                    }
                });
            } catch (e) {
                worker.current = null;
            }
        }

        return () => {
            if (worker.current) {
                worker.current.terminate();
                worker.current = null;
            }
        };
    }, []);

    const redactPII = useCallback((text: string): Promise<string> => {
        return new Promise((resolve) => {
            if (!worker.current) return resolve(text);
            const id = Math.random().toString(36).substring(7);
            const timer = setTimeout(() => {
                delete resolvers.current[id];
                resolve(text);
            }, 250);
            resolvers.current[id] = {
                resolve: (val: string) => {
                    clearTimeout(timer);
                    resolve(val || text);
                },
                reject: () => {
                    clearTimeout(timer);
                    resolve(text);
                },
            };
            try {
                worker.current.postMessage({ action: 'redact_pii', text, id });
            } catch {
                clearTimeout(timer);
                delete resolvers.current[id];
                resolve(text);
            }
        });
    }, []);

    const analyzeSentiment = useCallback((text: string): Promise<SentimentResult> => {
        return new Promise((resolve) => {
            if (!worker.current) return resolve([]);
            const id = Math.random().toString(36).substring(7);
            const timer = setTimeout(() => {
                delete resolvers.current[id];
                resolve([]);
            }, 250);
            resolvers.current[id] = {
                resolve: (val: SentimentResult) => {
                    clearTimeout(timer);
                    resolve(Array.isArray(val) ? val : []);
                },
                reject: () => {
                    clearTimeout(timer);
                    resolve([]);
                },
            };
            try {
                worker.current.postMessage({ action: 'analyze_sentiment', text, id });
            } catch {
                clearTimeout(timer);
                delete resolvers.current[id];
                resolve([]);
            }
        });
    }, []);

    const transcribeAudio = useCallback((audioData: Float32Array): Promise<string> => {
        return new Promise((resolve, reject) => {
            if (!worker.current) return resolve('');
            const id = Math.random().toString(36).substring(7);
            resolvers.current[id] = { resolve, reject };
            worker.current.postMessage({ action: 'transcribe_audio', audioData, id });
        });
    }, []);

    return {
        isReady,
        loadingProgress,
        redactPII,
        analyzeSentiment,
        transcribeAudio
    };
}
