import { state } from '../state.js';

/**
 * Curated studio neural voices supported by /api/maya-speech (Gemini 2.5 Flash Preview TTS + OpenAI TTS fallback).
 */
export const NEURAL_VOICES = [
    { name: 'Aoede', label: 'Aoede — Warm & Gentle (Default)', lang: 'en-US', tone: 'warm' },
    { name: 'Leda', label: 'Leda — Serene & Airy', lang: 'en-US', tone: 'serene' },
    { name: 'Zephyr', label: 'Zephyr — Clear & Grounded', lang: 'en-US', tone: 'clear' },
    { name: 'Sulafat', label: 'Sulafat — Velvet & Deep', lang: 'en-US', tone: 'deep' },
    { name: 'Enceladus', label: 'Enceladus — Calm Baritone', lang: 'en-US', tone: 'baritone' },
    { name: 'Umbriel', label: 'Umbriel — Deep & Restorative', lang: 'en-US', tone: 'restorative' }
];

export const DEFAULT_VOICE_STYLE_PROMPT =
    'Speak in a soft, warm, unhurried, deeply calming human mindfulness-guide voice with natural breath pauses and intimate studio presence. Never rushed or robotic.';

const MAX_CACHE_ENTRIES = 30;
const VOICE_PREF_KEY = 'mindwave_preferred_voice_name';

/**
 * Studio neural voice guide synthesizer powered by /api/maya-speech.
 * Fails silently rather than falling back to robotic browser OS voices.
 */
export class VoiceSynth {
    constructor(options = {}) {
        this.endpoint = options.endpoint || '/api/maya-speech';
        this.fetchFn = options.fetchFn || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
        this.AudioCtor = options.AudioCtor || (typeof Audio !== 'undefined' ? Audio : null);
        this.voices = [...NEURAL_VOICES];
        this.voice = this._resolveInitialVoice();
        this.audioCache = new Map();
        this.isSpeaking = false;
        this.currentAudio = null;
        this._abortController = null;
        this._speakGeneration = 0;
        this._activeCleanup = null;
    }

    _resolveInitialVoice() {
        try {
            const savedPref = typeof localStorage !== 'undefined' ? localStorage.getItem(VOICE_PREF_KEY) : null;
            if (savedPref) {
                const match = this.voices.find((v) => v.name === savedPref);
                if (match) return match;
            }
        } catch (e) {}
        return this.voices[0];
    }

    /**
     * Returns curated list of calming neural voices suitable for mindfulness guidance.
     */
    getVoices() {
        return [...this.voices];
    }

    /**
     * Selects a studio neural voice by name and persists the preference.
     * @param {string} voiceName
     * @returns {boolean}
     */
    setVoice(voiceName) {
        const found = this.voices.find((v) => v.name === voiceName || v.label === voiceName);
        if (!found) return false;
        this.voice = found;
        try {
            if (typeof localStorage !== 'undefined') {
                localStorage.setItem(VOICE_PREF_KEY, found.name);
            }
        } catch (e) {}
        return true;
    }

    /**
     * Smooths punctuation to encourage natural breath pauses during synthesis.
     * @param {string} text
     * @returns {string}
     */
    _humanizeText(text) {
        if (!text) return '';
        return String(text)
            .replace(/\.{3,}/g, ', ')
            .replace(/([.!?])\s+/g, '$1  ')
            .replace(/ - /g, ', ')
            .trim();
    }

    _cacheAudio(cacheKey, audioDataUri) {
        if (this.audioCache.has(cacheKey)) {
            this.audioCache.delete(cacheKey);
        } else if (this.audioCache.size >= MAX_CACHE_ENTRIES) {
            const oldestKey = this.audioCache.keys().next().value;
            if (oldestKey !== undefined) {
                this.audioCache.delete(oldestKey);
            }
        }
        this.audioCache.set(cacheKey, audioDataUri);
    }

    /**
     * Plays a soft 432Hz Solfeggio harmonic chime before spoken guidance begins.
     */
    _playWarmChime() {
        if (!state.audioCtx || state.audioCtx.state !== 'running') return;
        try {
            const ctx = state.audioCtx;
            const now = ctx.currentTime;

            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const filter = ctx.createBiquadFilter();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(432, now);
            osc.frequency.exponentialRampToValueAtTime(216, now + 0.6);

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1200, now);
            filter.Q.setValueAtTime(1.0, now);

            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(0.05, now + 0.08);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(state.masterGain || ctx.destination);

            osc.start(now);
            osc.stop(now + 0.8);
        } catch (e) {
            // Non-critical if audio context is suspended
        }
    }

    _cancelCurrent(restoreDuck = false) {
        if (this._abortController) {
            try {
                this._abortController.abort();
            } catch (e) {}
            this._abortController = null;
        }
        if (typeof this._activeCleanup === 'function') {
            this._activeCleanup(restoreDuck);
            return;
        }
        if (this.currentAudio) {
            try {
                this.currentAudio.pause();
                this.currentAudio.currentTime = 0;
            } catch (e) {}
            this.currentAudio = null;
        }
        this.isSpeaking = false;
        if (restoreDuck) {
            this._duckAudio(false);
        }
    }

    /**
     * Synthesizes and plays calming neural human speech via /api/maya-speech.
     * Caches generated audio and resolves silently if neural synthesis is unavailable.
     * @param {string} text
     * @param {object} [options]
     * @returns {Promise<void>}
     */
    async speak(text, options = {}) {
        const generation = ++this._speakGeneration;
        this._cancelCurrent(false);

        const humanizedText = this._humanizeText(text);
        if (!humanizedText || !this.fetchFn || !this.AudioCtor) {
            this.isSpeaking = false;
            this._duckAudio(false);
            return;
        }

        const voiceName =
            options.voiceName && this.voices.some((v) => v.name === options.voiceName)
                ? options.voiceName
                : (this.voice?.name || 'Aoede');
        const voiceStylePrompt = options.voiceStylePrompt || DEFAULT_VOICE_STYLE_PROMPT;
        const cacheKey = `${voiceName}::${humanizedText}`;

        let audioDataUri = this.audioCache.get(cacheKey) || null;

        if (!audioDataUri) {
            const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
            this._abortController = controller;

            try {
                const res = await this.fetchFn(this.endpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    ...(controller ? { signal: controller.signal } : {}),
                    body: JSON.stringify({
                        text: humanizedText,
                        voiceName,
                        voiceStylePrompt
                    })
                });

                if (generation !== this._speakGeneration) return;

                const data = await res.json().catch(() => ({}));
                if (!res.ok || !data?.ok || !data?.audioDataUri) {
                    console.warn('[VoiceSynth] Neural voice unavailable:', data?.error || `HTTP ${res.status}`);
                    this.isSpeaking = false;
                    this._duckAudio(false);
                    return;
                }

                audioDataUri = data.audioDataUri;
                this._cacheAudio(cacheKey, audioDataUri);
            } catch (err) {
                if (err?.name !== 'AbortError') {
                    console.warn('[VoiceSynth] Neural voice request skipped:', err?.message || err);
                }
                if (generation === this._speakGeneration) {
                    this.isSpeaking = false;
                    this._duckAudio(false);
                }
                return;
            } finally {
                if (this._abortController === controller) {
                    this._abortController = null;
                }
            }
        }

        if (generation !== this._speakGeneration || !audioDataUri) return;

        await this._playAudioUri(audioDataUri, generation);
    }

    _playAudioUri(audioDataUri, generation) {
        return new Promise((resolve) => {
            if (generation !== this._speakGeneration) {
                resolve();
                return;
            }

            let audio;
            try {
                audio = new this.AudioCtor(audioDataUri);
            } catch (err) {
                console.warn('[VoiceSynth] Audio element init failed:', err?.message || err);
                this.isSpeaking = false;
                this._duckAudio(false);
                resolve();
                return;
            }

            let finished = false;
            const cleanup = (restoreDuck = true) => {
                if (finished) return;
                finished = true;
                this._activeCleanup = null;
                if (this.currentAudio === audio) {
                    this.currentAudio = null;
                }
                try {
                    audio.onended = null;
                    audio.onerror = null;
                    audio.pause();
                } catch (e) {}
                this.isSpeaking = false;
                if (restoreDuck) {
                    this._duckAudio(false);
                }
                resolve();
            };

            this._activeCleanup = cleanup;
            this.currentAudio = audio;
            this.isSpeaking = true;
            audio.volume = 0.95;

            this._playWarmChime();
            this._duckAudio(true);

            audio.onended = () => cleanup(true);
            audio.onerror = () => cleanup(true);

            try {
                const playResult = audio.play();
                if (playResult && typeof playResult.catch === 'function') {
                    playResult.catch((err) => {
                        console.warn('[VoiceSynth] Playback deferred or blocked:', err?.message || err);
                        cleanup(true);
                    });
                }
            } catch (err) {
                console.warn('[VoiceSynth] Playback failed:', err?.message || err);
                cleanup(true);
            }
        });
    }

    /**
     * Gently cushions master audio while voice guidance is active.
     * @param {boolean} duck
     */
    _duckAudio(duck) {
        if (!state.audioCtx || !state.masterGain) return;
        try {
            const now = state.audioCtx.currentTime;
            const currentVol = state.masterGain.gain.value;
            const parsedVol = parseFloat(document.getElementById('masterVolSlider')?.value);
            const masterSliderVol = isNaN(parsedVol) ? 1.0 : Math.max(0, Math.min(1, parsedVol));

            state.masterGain.gain.cancelScheduledValues(now);
            state.masterGain.gain.setValueAtTime(currentVol, now);

            if (duck) {
                const duckVol = masterSliderVol * 0.65;
                state.masterGain.gain.linearRampToValueAtTime(duckVol, now + 0.7);
            } else if (state.isPlaying) {
                state.masterGain.gain.linearRampToValueAtTime(masterSliderVol, now + 1.6);
            }
        } catch (e) {}
    }

    /**
     * Immediately stops any pending synthesis request or active voice playback.
     */
    stop() {
        this._speakGeneration += 1;
        this._cancelCurrent(true);
    }
}

export const voiceSynth = new VoiceSynth();

if (typeof window !== 'undefined') {
    window.stopVoiceGuide = () => voiceSynth.stop();
}
