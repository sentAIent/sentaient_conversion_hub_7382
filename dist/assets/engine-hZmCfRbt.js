import { state, els, SOUNDSCAPES, STATE_INSIGHTS, SOUND_INSIGHTS, VISUALIZER_VERSION } from '../state.js';
import { getVisualizer, initVisualizer, pauseVisuals, setVisualSpeed } from '../visuals/visualizer_lazy.js';
import { stopRecording } from '../export/recorder.js';
import { DailyLimitService } from '../services/daily-limit.js';
import { showPricingModal } from '../ui/pricing-3tier.js';
import { isPremiumUser } from '../services/stripe-simple.js';
import { isHapticsEnabled, hapticPulse } from '../utils/haptics.js';
import { SpatialEngine } from './spatial-engine.js';
import { ambientSynth } from './ambient-synth.js';

let uiCallback = null;

export function registerUICallback(cb) {
    uiCallback = cb;
}

// Audio Context & Nodes
const AudioContext = window.AudioContext || window.webkitAudioContext;

// Multi-tab audio coordination to prevent acoustic phasing
export function handleCrossTabAudioStarted() {
    stopAudio(true);
    try {
        pauseVisuals();
    } catch (e) { }
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        window.dispatchEvent(new CustomEvent('mindwave:external-audio-stop', {
            detail: { reason: 'another-tab' }
        }));
    }
}

const audioSyncChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('mindwave_audio_sync') : null;
if (audioSyncChannel) {
    if (typeof audioSyncChannel.unref === 'function') audioSyncChannel.unref();
    audioSyncChannel.onmessage = (event) => {
        if (event.data?.type === 'audio-started' && isAudioPlaying()) {
            console.log('[AudioSync] Another tab started playback. Pausing to avoid collision.');
            handleCrossTabAudioStarted();
        }
    };
}

// Worklet Code
const recorderWorkletCode = `
class RecorderProcessor extends AudioWorkletProcessor {
    constructor() {
        super();
        this.buffers = [];
    }
    process(inputs, outputs, parameters) {
        const input = inputs[0];
        if (input.length > 0) {
            const left = new Float32Array(input[0]);
            const right = new Float32Array(input[1] || input[0]);
            this.port.postMessage([left, right], [left.buffer, right.buffer]);
        }
        return true;
    }
}
registerProcessor('recorder-processor', RecorderProcessor);
`;

const binauralProcessorCode = `
class BinauralProcessor extends AudioWorkletProcessor {
    constructor() {
        super();
        this.phaseLeft = 0;
        this.phaseRight = 0;
        this.isoPhase = 0;
        this.mode = 'binaural';
        this.baseFreq = 200;
        this.beatFreq = 10;
        this.currentBaseFreq = 200;
        this.currentBeatFreq = 10;
        this.port.onmessage = (event) => {
            if (event.data.type === 'setFrequencies') {
                const b = Number(event.data.baseFreq);
                const bt = Number(event.data.beatFreq);
                if (Number.isFinite(b)) this.baseFreq = Math.max(20, Math.min(20000, b));
                if (Number.isFinite(bt)) this.beatFreq = Math.max(0, Math.min(200, bt));
            } else if (event.data.type === 'setMode') {
                this.mode = event.data.mode || 'binaural';
            }
        };
    }
    process(inputs, outputs, parameters) {
        const output = outputs[0];
        const channelLeft = output[0];
        const channelRight = output[1];
        if (!channelLeft || !channelRight) return true;
        const sampleRate = globalThis.sampleRate || 44100;
        const TWO_PI = Math.PI * 2;
        const smoothCoeff = 0.002;
        for (let i = 0; i < channelLeft.length; i++) {
            this.currentBaseFreq += (this.baseFreq - this.currentBaseFreq) * smoothCoeff;
            this.currentBeatFreq += (this.beatFreq - this.currentBeatFreq) * smoothCoeff;
            const freqLeft = this.currentBaseFreq;
            const freqRight = this.mode === 'isochronic' ? this.currentBaseFreq : this.currentBaseFreq + this.currentBeatFreq;
            const phaseIncLeft = (freqLeft * TWO_PI) / sampleRate;
            const phaseIncRight = (freqRight * TWO_PI) / sampleRate;
            this.phaseLeft += phaseIncLeft;
            this.phaseRight += phaseIncRight;
            if (this.phaseLeft > TWO_PI) this.phaseLeft -= TWO_PI;
            if (this.phaseRight > TWO_PI) this.phaseRight -= TWO_PI;
            const sampleLeft = Math.sin(this.phaseLeft);
            const sampleRight = Math.sin(this.phaseRight);
            if (this.mode === 'binaural') {
                channelLeft[i] = sampleLeft;
                channelRight[i] = sampleRight;
            } else if (this.mode === 'monaural') {
                const mix = (sampleLeft + sampleRight) * 0.5;
                channelLeft[i] = mix;
                channelRight[i] = mix;
            } else if (this.mode === 'isochronic') {
                const isoPhaseInc = (this.currentBeatFreq * TWO_PI) / sampleRate;
                this.isoPhase += isoPhaseInc;
                if (this.isoPhase > TWO_PI) this.isoPhase -= TWO_PI;
                const pulse = 0.5 * (1 + Math.sin(this.isoPhase));
                channelLeft[i] = sampleLeft * pulse;
                channelRight[i] = sampleRight * pulse;
            }
        }
        return true;
    }
}
registerProcessor('binaural-processor', BinauralProcessor);
`;

export function initAudio() {
    if (!state.audioCtx || state.audioCtx.state === 'closed') {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        window.__debugAudioCtx = state.audioCtx = new AudioContextClass();
        state.workletInitialized = false;
        state.audioCtx.onstatechange = () => {
            console.log('[Audio] Context state changed:', state.audioCtx.state);
            if (state.audioCtx.state === 'suspended' && state.isPlaying) {
                if (uiCallback) uiCallback(false);
            } else if (state.audioCtx.state === 'running' && state.isPlaying) {
                if (uiCallback) uiCallback(true);
            }
        };
    }
    if (state.audioCtx.state === 'suspended') {
        state.audioCtx.resume().catch(e => console.warn("Resume aborted", e));
    }
}

async function setupWorklet() {
    console.log('[Worklet] setupWorklet called - workletInitialized:', state.workletInitialized);
    if (state.workletInitialized) {
        console.log('[Worklet] Already initialized');
        return;
    }
    if (state.audioCtx && state.audioCtx.audioWorklet) {
        try {
            console.log('[Worklet] Creating worklet module...');
            const blob = new Blob([recorderWorkletCode], { type: "application/javascript" });
            const url = URL.createObjectURL(blob);
            await state.audioCtx.audioWorklet.addModule(url);
            const binauralBlob = new Blob([binauralProcessorCode], { type: "application/javascript" });
            const binauralUrl = URL.createObjectURL(binauralBlob);
            await state.audioCtx.audioWorklet.addModule(binauralUrl);
            state.workletInitialized = true;
            console.log('[Worklet] Successfully initialized');
        } catch (e) {
            console.error("[Worklet] Setup FAILED:", e);
            state.workletInitialized = false;
        }
    } else {
        console.warn('[Worklet] AudioContext or audioWorklet not available');
    }
}

export function getSafeMasterVolume() {
    if (!els.masterVolSlider) return 1.0;
    const v = parseFloat(els.masterVolSlider.value);
    return isNaN(v) ? 1.0 : Math.max(0, Math.min(1, v));
}

export function getSafeBeatsVolume() {
    if (!els.volSlider) return 0.5;
    const v = parseFloat(els.volSlider.value);
    return isNaN(v) ? 0.5 : Math.max(0, Math.min(1, v));
}

export function getSafeAtmosVolume() {
    if (!els.atmosMasterSlider) return 0.8;
    const v = parseFloat(els.atmosMasterSlider.value);
    return isNaN(v) ? 0.8 : Math.max(0, Math.min(1, v));
}

export function ensureMasterAudioChain() {
    if (!state.audioCtx || state.audioCtx.state === 'closed') initAudio();
    if (!state.masterGain) {
        state.masterGain = state.audioCtx.createGain();
        state.masterGain.gain.value = 0;
        state.masterPanner = state.audioCtx.createStereoPanner ? state.audioCtx.createStereoPanner() : state.audioCtx.createGain();
        state.masterCompressor = state.audioCtx.createDynamicsCompressor();
        state.masterCompressor.threshold.value = -3;
        state.masterCompressor.knee.value = 12;
        state.masterCompressor.ratio.value = 2;
        state.masterCompressor.attack.value = 0.05;
        state.masterCompressor.release.value = 0.1;
        state.analyserLeft = state.audioCtx.createAnalyser();
        state.analyserRight = state.audioCtx.createAnalyser();
        state.analyserLeft.fftSize = 2048;
        state.analyserRight.fftSize = 2048;
        state.limiter = state.audioCtx.createDynamicsCompressor();
        state.limiter.threshold.value = -1.0;
        state.limiter.knee.value = 0;
        state.limiter.ratio.value = 20.0;
        state.limiter.attack.value = 0.001;
        state.limiter.release.value = 0.1;
        state.masterGain.connect(state.analyserLeft);
        state.masterGain.connect(state.analyserRight);
        state.masterGain.connect(state.masterPanner);
        state.masterPanner.connect(state.masterCompressor);
        state.masterCompressor.connect(state.limiter);
        state.limiter.connect(state.audioCtx.destination);
        state.videoCaptureGain = state.audioCtx.createGain();
        state.videoCaptureGain.gain.value = 1;
        state.limiter.connect(state.videoCaptureGain);
    }
    if (!state.masterAtmosGain) {
        state.masterAtmosGain = state.audioCtx.createGain();
        state.masterAtmosGain.gain.value = 0;
        state.masterAtmosGain.connect(state.masterGain);
    }
    if (!state.beatsGain) {
        state.beatsGain = state.audioCtx.createGain();
        state.beatsGain.gain.value = 0;
        state.beatsGain.connect(state.masterGain);
    }
}

export async function startAudio() {
    // Cancel any pending stop/fade sequences to prevent "intermittent" cutoffs
    cancelStopAudio();
    cancelFadeOut();

    if (state.isStarting) return;
    state.isStarting = true;
    if (audioSyncChannel) audioSyncChannel.postMessage({ type: 'audio-started', timestamp: Date.now() });
    console.log("[Audio] Starting engine...");

    try {
        // Force new context creation inside user gesture if needed
        if (!state.audioCtx || state.audioCtx.state === 'closed') {
            window.__debugAudioCtx = state.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            state.workletInitialized = false; // Reset worklet flag if context is new
        }

        // Resume context immediately if suspended (common browser requirement)
        if (state.audioCtx.state === 'suspended') {
            await state.audioCtx.resume();
            console.log("[Audio] Context resumed");
        }

        await setupWorklet();
        // Removed MediaStreamDestination here to prevent Safari Muting Bug

        // Ensure master audio bus is initialized and ready
        ensureMasterAudioChain();

        // Clean up any leftover tone generator nodes before allocating fresh ones
        if (state.binauralNode) {
            try { state.binauralNode.disconnect(); } catch (e) {}
            state.binauralNode = null;
        }
        if (state.oscLeft) {
            try { state.oscLeft.stop(); state.oscLeft.disconnect(); } catch (e) {}
            state.oscLeft = null;
        }
        if (state.oscRight) {
            try { state.oscRight.stop(); state.oscRight.disconnect(); } catch (e) {}
            state.oscRight = null;
        }
        if (state.isochronicLFO) {
            try { state.isochronicLFO.stop(); state.isochronicLFO.disconnect(); } catch (e) {}
            state.isochronicLFO = null;
        }
        if (state.isochronicGain) {
            try { state.isochronicGain.disconnect(); } catch (e) {}
            state.isochronicGain = null;
        }

        if (state.workletInitialized) {
            try {
                state.binauralNode = new AudioWorkletNode(state.audioCtx, 'binaural-processor', {
                    outputChannelCount: [2]
                });
            } catch(e) {
                console.error("Binaural Worklet failed to create", e);
            }
        }
        if (!state.binauralNode) {
            try {
                const merger = state.audioCtx.createChannelMerger(2);
                state.oscLeft = state.audioCtx.createOscillator();
                state.oscRight = state.audioCtx.createOscillator();
                state.oscLeft.type = 'sine';
                state.oscRight.type = 'sine';
                state.oscLeft.connect(merger, 0, 0);
                state.oscRight.connect(merger, 0, 1);
                merger.connect(state.beatsGain);
                state.oscLeft.start();
                state.oscRight.start();
                console.log('[Audio] Dual oscillator fallback connected');
            } catch (err) {
                console.warn('[Audio] Dual oscillator fallback failed:', err);
            }
        }

        // Connections
        if (state.binauralNode) {
            state.binauralNode.connect(state.beatsGain);
        }

        // Worklet Node
        console.log('[Worklet] Creating worklet node - workletInitialized:', state.workletInitialized);
        if (state.workletInitialized && !state.workletNode) {
            try {
                state.workletNode = new AudioWorkletNode(state.audioCtx, 'recorder-processor');
                console.log('[Worklet] Node created successfully');
                // Ensure no direct output to destination here to avoid double audio
                // It listens via specific routing when recording starts
            } catch (e) {
                console.error("[Worklet] Node creation FAILED:", e);
                state.workletNode = null;
            }
        } else if (!state.workletInitialized) {
            console.warn('[Worklet] Skipping node creation - worklet not initialized');
        }

        // Initialize Frequencies & Volumes with Safe Defaults
        const parsedBase = parseFloat(els.baseSlider ? els.baseSlider.value : 200);
        const parsedBeat = parseFloat(els.beatSlider ? els.beatSlider.value : 10);
        const baseFreq = Number.isFinite(parsedBase) ? Math.max(20, Math.min(20000, parsedBase)) : 200;
        const beatFreq = Number.isFinite(parsedBeat) ? Math.max(0, Math.min(200, parsedBeat)) : 10;
        console.log(`[Audio] startAudio reading sliders: Base=${baseFreq}Hz, Beat=${beatFreq}Hz`);

        const safeVol = getSafeBeatsVolume();
        const safeMaster = getSafeMasterVolume();
        const safeAtmos = getSafeAtmosVolume();
        state.masterVolume = safeMaster;
        state.binauralVolume = safeVol;
        state.atmosVolume = safeAtmos;

        state.isPlaying = true;
        if (state.binauralNode && state.binauralNode.port) {
            state.binauralNode.port.postMessage({ type: 'setFrequencies', baseFreq, beatFreq });
            state.binauralNode.port.postMessage({ type: 'setMode', mode: state.audioMode || 'binaural' });
        }
        updateFrequencies();
        applyAudioMode();
        
        // Start Ambient Synth
        await ambientSynth.init(state.audioCtx);
        ambientSynth.start();

        const now = state.audioCtx.currentTime;

        // Initial Gain Ramp
        state.beatsGain.gain.cancelScheduledValues(now);
        state.beatsGain.gain.setValueAtTime(0, now);
        state.beatsGain.gain.linearRampToValueAtTime(safeVol, now + 0.5);

        state.masterAtmosGain.gain.cancelScheduledValues(now);
        state.masterAtmosGain.gain.setValueAtTime(0, now);
        state.masterAtmosGain.gain.linearRampToValueAtTime(safeAtmos, now + 0.3);

        state.masterGain.gain.cancelScheduledValues(now);
        state.masterGain.gain.setValueAtTime(0, now);
        state.masterGain.gain.linearRampToValueAtTime(safeMaster, now + 0.3);

        // Setup Media Session for lock screen controls
        setupMediaSession();

        console.log(`[Audio] Started. Base: ${baseFreq}Hz, Beat: ${beatFreq}Hz, Vol: ${safeVol}`);
        console.log(`[Audio Diagnostics] Ctx State: ${state.audioCtx.state}`);
        console.log(`[Audio Diagnostics] Master Gain: ${state.masterGain.gain.value}`);
        console.log(`[Audio Diagnostics] Beats Gain Target: ${state.beatsGain.gain.value}`);
        console.log(`[Audio Diagnostics] Lazy Dest Node Deferred Successfully.`);

        // Start Soundscapes
        if (state.soundscapeSettings) {
            Object.keys(state.soundscapeSettings).forEach(id => {
                const s = state.soundscapeSettings[id];
                const canvas = els.canvas || document.getElementById('visualizer');
                if (s && s.vol > 0) {
                    startSingleSoundscape(id, s.vol, s.tone, s.speed);
                }
            });
        }

        if (uiCallback) uiCallback(true);
        initVisualizer();

        // Start Daily Limit Check
        startDailyLimitCheck();

        // Start Phase 7 Haptic Sync
        startHapticSync();

    } catch (e) {
        console.error("Audio Start Error:", e);
        alert("Audio Engine Error: " + e.message);
        state.isPlaying = false;
        if (uiCallback) uiCallback(false);
    } finally {
        state.isStarting = false;
    }
}

// --- MEDIA SESSION API (Lock Screen / Background Controls) ---
function setupMediaSession() {
    if (!('mediaSession' in navigator)) {
        console.log('[MediaSession] Not supported');
        return;
    }

    // Get current preset info for metadata
    const beatFreq = parseFloat(els.beatSlider?.value || 10);
    let presetName = 'Custom Session';
    if (beatFreq < 4) presetName = 'Delta - Deep Sleep';
    else if (beatFreq < 8) presetName = 'Theta - Meditation';
    else if (beatFreq < 14) presetName = 'Alpha - Relaxation';
    else if (beatFreq < 30) presetName = 'Beta - Focus';
    else if (beatFreq < 50) presetName = 'Gamma - Awareness';
    else presetName = 'Hyper-Gamma - Peak Performance';

    navigator.mediaSession.metadata = new MediaMetadata({
        title: presetName,
        artist: 'MindWave',
        album: 'Binaural Beats Session',
        artwork: [
            { src: '/binaural-assets/icons/icon-96x96.png', sizes: '96x96', type: 'image/png' },
            { src: '/binaural-assets/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: '/binaural-assets/icons/icon-512x512.png', sizes: '512x512', type: 'image/png' }
        ]
    });

    navigator.mediaSession.playbackState = 'playing';

    // Action handlers
    navigator.mediaSession.setActionHandler('play', () => {
        if (!state.isPlaying && state.audioCtx) {
            state.audioCtx.resume();
            console.log('[MediaSession] Play triggered');
        }
    });

    navigator.mediaSession.setActionHandler('pause', () => {
        if (state.isPlaying && state.audioCtx) {
            state.audioCtx.suspend();
            console.log('[MediaSession] Pause triggered');
        }
    });

    navigator.mediaSession.setActionHandler('stop', () => {
        stopAudio();
        console.log('[MediaSession] Stop triggered');
    });

    console.log('[MediaSession] Setup complete');
}

// --- DAILY LIMIT CHECK ---
let dailyLimitTriggered = false;

function startDailyLimitCheck() {
    if (state.dailyLimitInterval) clearInterval(state.dailyLimitInterval);
    dailyLimitTriggered = false;

    // Check every second
    state.dailyLimitInterval = setInterval(async () => {
        if (!state.isPlaying || dailyLimitTriggered) return;

        // Use cached tier from state directly
        const currentTier = state.userTier || 'free';

        // Increment usage (service handles storage logic based on tier)
        const limitReached = DailyLimitService.increment(1, currentTier);

        if (limitReached) {
            dailyLimitTriggered = true; // Prevent re-entry
            console.log(`[DailyLimit] Time limit reached for ${currentTier} tier! Stopping audio.`);

            // Clear interval first to prevent any further calls
            clearInterval(state.dailyLimitInterval);
            state.dailyLimitInterval = null;

            pauseVisuals(); // Stop visuals to reset UI button
            stopAudio(false); // Fade out

            // Show new viral paywall
            import('../ui/paywall-modal.js').then(module => {
                module.showPaywall();
            });
        }
    }, 1000);
}

// Update media session when stopped
function clearMediaSession() {
    if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'none';
    }
}

export function stopAudio(immediate = false) {
    if (typeof window !== 'undefined') {
        try { if (window.stopClassical) window.stopClassical(); } catch (e) { }
        try { if (window.stopStory) window.stopStory(); } catch (e) { }
        try { if (window.stopCustomAudio) window.stopCustomAudio(); } catch (e) { }
        try { if (window.stopAllLoops) window.stopAllLoops(); } catch (e) { }
        try { if (window.stopVoiceGuide) window.stopVoiceGuide(); } catch (e) { }
        try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { }
    }
    const hasAudio = state.isPlaying || state.binauralNode || state.oscLeft || (state.activeSoundscapes && Object.keys(state.activeSoundscapes).length > 0) || state.brownNoiseNode || state.pinkNoiseNode || (ambientSynth && ambientSynth.isPlaying);
    if (!hasAudio) {
        state.isPlaying = false;
        if (uiCallback) uiCallback(false);
        return;
    }
    if (state.isRecording) stopRecording();

    // Stop daily limit check
    if (state.dailyLimitInterval) {
        clearInterval(state.dailyLimitInterval);
        state.dailyLimitInterval = null;
    }

    // Mark as not playing IMMEDIATELY for accurate button sync
    state.isPlaying = false;

    // Stop any active sweep
    if (state.sweepInterval) {
        clearInterval(state.sweepInterval);
        state.sweepInterval = null;
        state.sweepActive = false;
    }

    // Stop isochronic LFO if active
    if (state.isochronicLFO) {
        state.isochronicLFO.stop();
        state.isochronicLFO.disconnect();
        state.isochronicLFO = null;
    }
    if (state.isochronicGain) {
        state.isochronicGain.disconnect();
        state.isochronicGain = null;
    }

    // Clean up Generative Audio Hooks
    if (state.pinkNoiseNode) { try { state.pinkNoiseNode.stop(); } catch (e) { } state.pinkNoiseNode.disconnect(); state.pinkNoiseNode = null; }
    if (state.pinkNoiseGain) { state.pinkNoiseGain.disconnect(); state.pinkNoiseGain = null; }
    if (state.brownNoiseNode) { try { state.brownNoiseNode.stop(); } catch (e) { } state.brownNoiseNode.disconnect(); state.brownNoiseNode = null; }
    if (state.brownNoiseGain) { state.brownNoiseGain.disconnect(); state.brownNoiseGain = null; }
    if (state.customAudioSource) { try { state.customAudioSource.disconnect(); } catch (e) { } state.customAudioSource = null; }
    try { ambientSynth.stop(immediate); } catch (e) { }

    const now = state.audioCtx ? state.audioCtx.currentTime : 0;

    if (immediate || !state.masterGain) {
        // IMMEDIATE STOP: No fade-out, kill audio instantly
        if (state.masterGain && state.audioCtx) {
            try {
                state.masterGain.gain.cancelScheduledValues(now);
                state.masterGain.gain.setValueAtTime(0, now);
            } catch (e) { }
        }

        // Stop oscillators immediately (no timeout)
        if (state.binauralNode) { try { state.binauralNode.disconnect(); } catch (e) { } state.binauralNode = null; }
        if (state.oscLeft) { try { state.oscLeft.stop(); } catch (e) { } state.oscLeft.disconnect(); state.oscLeft = null; }
        if (state.oscRight) { try { state.oscRight.stop(); } catch (e) { } state.oscRight.disconnect(); state.oscRight = null; }

        // Cleanup isochronic nodes
        if (state.isochronicLFO) { try { state.isochronicLFO.stop(); } catch (e) { } state.isochronicLFO.disconnect(); state.isochronicLFO = null; }
        if (state.isochronicGain) { state.isochronicGain.disconnect(); state.isochronicGain = null; }

        // Cleanup noise nodes
        if (state.brownNoiseNode) { try { state.brownNoiseNode.stop(); } catch (e) { } state.brownNoiseNode.disconnect(); state.brownNoiseNode = null; }
        if (state.pinkNoiseNode) { try { state.pinkNoiseNode.stop(); } catch (e) { } state.pinkNoiseNode.disconnect(); state.pinkNoiseNode = null; }
        if (state.brownNoiseGain) { state.brownNoiseGain.disconnect(); state.brownNoiseGain = null; }
        if (state.pinkNoiseGain) { state.pinkNoiseGain.disconnect(); state.pinkNoiseGain = null; }

        Object.keys(state.activeSoundscapes).forEach(id => stopSingleSoundscape(id, true));
    } else {
        // Mark active soundscapes as stopping immediately so isAudioPlaying() reflects stopped state for synchronous UI sync
        Object.values(state.activeSoundscapes).forEach(sc => {
            if (sc) sc.stopping = true;
        });

        // NORMAL STOP: Fade out gracefully
        if (state.masterGain && state.audioCtx) {
            try {
                state.masterGain.gain.cancelScheduledValues(now);
                state.masterGain.gain.setValueAtTime(state.masterGain.gain.value, now);
                state.masterGain.gain.linearRampToValueAtTime(0, now + 0.05);
            } catch (e) { }
        }

        // Delay oscillator cleanup to allow for volume micro-fade
        if (state.stopTimeout) clearTimeout(state.stopTimeout);

        state.stopTimeout = setTimeout(() => {
            if (state.binauralNode) { try { state.binauralNode.disconnect(); } catch (e) { } state.binauralNode = null; }
            if (state.oscLeft) { try { state.oscLeft.stop(); } catch (e) { } state.oscLeft.disconnect(); state.oscLeft = null; }
            if (state.oscRight) { try { state.oscRight.stop(); } catch (e) { } state.oscRight.disconnect(); state.oscRight = null; }

            // Cleanup isochronic nodes
            if (state.isochronicLFO) { try { state.isochronicLFO.stop(); } catch (e) { } state.isochronicLFO.disconnect(); state.isochronicLFO = null; }
            if (state.isochronicGain) { state.isochronicGain.disconnect(); state.isochronicGain = null; }

            // Cleanup noise nodes
            if (state.brownNoiseNode) { try { state.brownNoiseNode.stop(); } catch (e) { } state.brownNoiseNode.disconnect(); state.brownNoiseNode = null; }
            if (state.pinkNoiseNode) { try { state.pinkNoiseNode.stop(); } catch (e) { } state.pinkNoiseNode.disconnect(); state.pinkNoiseNode = null; }
            if (state.brownNoiseGain) { state.brownNoiseGain.disconnect(); state.brownNoiseGain = null; }
            if (state.pinkNoiseGain) { state.pinkNoiseGain.disconnect(); state.pinkNoiseGain = null; }

            Object.keys(state.activeSoundscapes).forEach(id => stopSingleSoundscape(id, true));
            state.stopTimeout = null;
            if (uiCallback) uiCallback(false);
        }, 60);
    }

    // Clear lock screen controls
    clearMediaSession();

    // Stop haptic sync
    stopHapticSync();

    // Trigger UI update
    if (uiCallback) uiCallback(false);
}

export function cancelStopAudio() {
    if (state.stopTimeout) {
        clearTimeout(state.stopTimeout);
        state.stopTimeout = null;
    }
}

// --- AUDIO MODE SWITCHING ---
// Modes: 'binaural' (default), 'isochronic', 'monaural'

export function setAudioMode(mode) {
    if (!['binaural', 'isochronic', 'monaural'].includes(mode)) {
        console.warn('[Audio] Invalid mode:', mode);
        return;
    }

    const wasPlaying = state.isPlaying;
    const prevMode = state.audioMode;
    state.audioMode = mode;

    console.log(`[Audio] Mode changed: ${prevMode} → ${mode}`);

    // If audio is playing, reconfigure the routing
    if (wasPlaying) {
        applyAudioMode();
    }
}

function applyAudioMode() {
    if (!state.audioCtx) return;

    if (state.binauralNode && state.binauralNode.port) {
        state.binauralNode.port.postMessage({
            type: 'setMode',
            mode: state.audioMode || 'binaural'
        });
        console.log(`[Audio] Applied mode (Worklet): ${state.audioMode}`);
    } else if (state.oscLeft && state.oscRight) {
        updateFrequencies();
    }
}

export function getAudioMode() {
    return state.audioMode;
}

// --- PHASE 7: HAPTIC SYNTHESIS ---

/**
 * Sync device vibration with current beat frequency
 */
export function startHapticSync() {
    stopHapticSync(); // Clear existing

    if (!isHapticsEnabled()) return;

    console.log('[Haptics] Starting Beat Sync...');

    state.hapticInterval = setInterval(() => {
        if (!state.isPlaying || !isHapticsEnabled()) {
            stopHapticSync();
            return;
        }

        const beatFreq = parseFloat(els.beatSlider?.value || 10);

        // Pulse duration is 25% of the beat period, capped at 20ms and min 5ms
        const periodMs = 1000 / Math.max(1, beatFreq);
        const pulseDuration = Math.min(20, Math.max(5, periodMs * 0.25));

        hapticPulse(pulseDuration);

        // Dynamic interval adjustment if beat frequency changes SIGNIFICANTLY
        // But setInterval is simple. We'll restart it if beat changes?
        // Actually, for Phase 7, a more robust approach is to check if frequency changed.
    }, 1000 / Math.max(1, parseFloat(els.beatSlider?.value || 10)));
}

export function stopHapticSync() {
    if (state.hapticInterval) {
        clearInterval(state.hapticInterval);
        state.hapticInterval = null;
    }
}

/**
 * Restart haptics when frequency changes significantly to maintain sync
 */
export function updateHapticSync() {
    if (state.isPlaying && isHapticsEnabled()) {
        startHapticSync();
    }
}

// --- FREQUENCY SWEEP FUNCTIONS ---

// Sweep Preset Programs
export const SWEEP_PRESETS = {
    wakeUp: {
        name: 'Wake Up',
        description: 'Gentle transition from sleep to alertness',
        startFreq: 4,    // Theta
        endFreq: 20,     // Beta
        duration: 300,   // 5 minutes
        icon: '🌅'
    },
    windDown: {
        name: 'Wind Down',
        description: 'Transition from active to relaxed state',
        startFreq: 20,   // Beta
        endFreq: 8,      // Alpha
        duration: 600,   // 10 minutes
        icon: '🌙'
    },
    deepSleep: {
        name: 'Deep Sleep Journey',
        description: 'Guide into deep restorative sleep',
        startFreq: 10,   // Alpha
        endFreq: 2,      // Delta
        duration: 1200,  // 20 minutes
        icon: '💤'
    },
    focusBuilder: {
        name: 'Focus Builder',
        description: 'Build concentration gradually',
        startFreq: 8,    // Alpha
        endFreq: 18,     // Beta
        duration: 300,   // 5 minutes
        icon: '🎯'
    },
    meditation: {
        name: 'Meditation Descent',
        description: 'Descend into deep meditative state',
        startFreq: 12,   // Alpha
        endFreq: 5,      // Theta
        duration: 600,   // 10 minutes
        icon: '🧘'
    },
    creativity: {
        name: 'Creative Flow',
        description: 'Unlock creative theta state',
        startFreq: 14,   // Low Beta
        endFreq: 6,      // Theta
        duration: 480,   // 8 minutes
        icon: '🎨'
    }
};

export function startSweep(startFreq, endFreq, durationSec) {
    if (!state.isPlaying) {
        console.warn('[Sweep] Audio must be playing to start sweep');
        return false;
    }

    // Stop any existing sweep
    if (state.sweepInterval) {
        clearInterval(state.sweepInterval);
    }

    // Store original beat frequency BEFORE starting the sweep
    state.preSweepBeatFreq = parseFloat(els.beatSlider?.value || 10);
    console.log('[Sweep] Storing original beat frequency:', state.preSweepBeatFreq);

    state.sweepActive = true;
    state.sweepStartFreq = startFreq;
    state.sweepEndFreq = endFreq;
    state.sweepDuration = durationSec;

    const startTime = Date.now();
    const freqDiff = endFreq - startFreq;

    console.log(`[Sweep] Starting: ${startFreq}Hz → ${endFreq}Hz over ${durationSec}s`);

    state.sweepInterval = setInterval(() => {
        const elapsed = (Date.now() - startTime) / 1000;
        const progress = Math.min(elapsed / durationSec, 1);

        // Calculate current frequency (linear interpolation)
        const currentFreq = startFreq + (freqDiff * progress);

        // Update the beat slider value
        // Update the beat slider value
        if (els.beatSlider) {
            els.beatSlider.value = currentFreq.toFixed(1);
            if (els.beatValue) {
                els.beatValue.textContent = currentFreq.toFixed(1) + ' Hz';
            }
        }

        // Apply the frequency change
        updateFrequencies();

        // Check if sweep complete
        if (progress >= 1) {
            clearInterval(state.sweepInterval);
            state.sweepInterval = null;
            state.sweepActive = false;
            console.log('[Sweep] Complete');

            // Dispatch custom event for UI updates
            window.dispatchEvent(new CustomEvent('sweepComplete', {
                detail: { endFreq }
            }));
        }
    }, 100); // Update every 100ms for smooth transitions

    return true;
}


export function stopSweep(restore = true) {
    if (state.sweepInterval) {
        clearInterval(state.sweepInterval);
        state.sweepInterval = null;
    }
    state.sweepActive = false;

    // If restore is false, we skip restoring old frequency (e.g. when Story takes over)
    if (!restore) {
        console.log('[Sweep] Skipping restore (restore=false)');
        return;
    }

    // Restore to original beat frequency (saved when sweep started)
    const originalBeat = state.preSweepBeatFreq || 10;
    console.log('[Sweep] Restoring original beat frequency:', originalBeat);

    if (els.beatSlider) {
        els.beatSlider.value = originalBeat;
        if (els.beatValue) {
            els.beatValue.textContent = originalBeat + ' Hz';
        }
    }

    // Apply the frequency change to audio
    if (state.isPlaying) {
        updateFrequencies();
    }

    // Clear the stored frequency
    state.preSweepBeatFreq = null;

    console.log('[Sweep] Stopped - Restored to', originalBeat, 'Hz');
}



export function startSweepPreset(presetKey) {
    const preset = SWEEP_PRESETS[presetKey];
    if (!preset) {
        console.warn('[Sweep] Unknown preset:', presetKey);
        return false;
    }

    console.log(`[Sweep] Starting preset: ${preset.name}`);
    return startSweep(preset.startFreq, preset.endFreq, preset.duration);
}

export function isSweepActive() {
    return state.sweepActive;
}

// Check if audio is currently playing across any engine or subsystem
export function isAudioPlaying() {
    const hasActiveSoundscapes = !!(state.activeSoundscapes && Object.values(state.activeSoundscapes).some(sc => sc && !sc.stopTimer && !sc.stopping));
    const hasCoreAudio = state.isPlaying || hasActiveSoundscapes || (ambientSynth && ambientSynth.isPlaying);
    const hasClassical = typeof window !== 'undefined' && typeof window.isClassicalPlaying === 'function' && window.isClassicalPlaying();
    const hasStory = typeof window !== 'undefined' && typeof window.isStoryPlaying === 'function' && window.isStoryPlaying();
    const hasCustom = typeof window !== 'undefined' && typeof window.isCustomAudioPlaying === 'function' && window.isCustomAudioPlaying();
    const hasDJLoop = typeof window !== 'undefined' && typeof window.getActiveDJLoopCount === 'function' && window.getActiveDJLoopCount() > 0;
    return !!(hasCoreAudio || hasClassical || hasStory || hasCustom || hasDJLoop);
}

const noiseBufferCache = {};
let _cacheSampleRate = 0;

function createPinkNoiseBuffer() {
    if (!state.audioCtx) return null;
    const currentSR = state.audioCtx.sampleRate;
    if (noiseBufferCache.pink && _cacheSampleRate === currentSR) return noiseBufferCache.pink;
    
    _cacheSampleRate = currentSR;
    const bs = 2 * currentSR;
    const b = state.audioCtx.createBuffer(1, bs, currentSR);
    const o = b.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bs; i++) {
        const w = (Math.random() * 2 - 1);
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        o[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362;
        o[i] *= 0.11;
        b6 = w * 0.115926;
    }
    let maxVal = 0;
    for (let i = 0; i < bs; i++) { if (Math.abs(o[i]) > maxVal) maxVal = Math.abs(o[i]); }
    if (maxVal > 0) { for (let i = 0; i < bs; i++) { o[i] = o[i] / maxVal; } }
    noiseBufferCache.pink = b;
    return b;
}

function createWhiteNoiseBuffer() {
    if (!state.audioCtx) return null;
    const currentSR = state.audioCtx.sampleRate;
    if (noiseBufferCache.white && _cacheSampleRate === currentSR) return noiseBufferCache.white;
    
    _cacheSampleRate = currentSR;
    const bs = 2 * currentSR;
    const b = state.audioCtx.createBuffer(1, bs, currentSR);
    const o = b.getChannelData(0);
    for (let i = 0; i < bs; i++) {
        o[i] = Math.random() * 2 - 1;
    }
    noiseBufferCache.white = b;
    return b;
}

function createBrownNoiseBuffer() {
    if (!state.audioCtx) return null;
    const currentSR = state.audioCtx.sampleRate;
    if (noiseBufferCache.brown && _cacheSampleRate === currentSR) return noiseBufferCache.brown;
    
    _cacheSampleRate = currentSR;
    const bs = 2 * currentSR;
    const b = state.audioCtx.createBuffer(1, bs, state.audioCtx.sampleRate);
    const o = b.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bs; i++) {
        const white = Math.random() * 2 - 1;
        o[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = o[i];
        o[i] *= 3.5; // Normalize
    }
    // Normalize
    let maxVal = 0;
    for (let i = 0; i < bs; i++) { if (Math.abs(o[i]) > maxVal) maxVal = Math.abs(o[i]); }
    if (maxVal > 0) { for (let i = 0; i < bs; i++) { o[i] = o[i] / maxVal; } }
    noiseBufferCache.brown = b;
    return b;
}

/**
 * Fade in master audio over specified duration
 * @param {number} duration - Fade duration in seconds (default 2s)
 */
export function fadeIn(duration = 2) {
    if (!state.masterGain || !state.audioCtx) return;
    const now = state.audioCtx.currentTime;
    const targetVol = getSafeMasterVolume();
    const currentVol = state.masterGain.gain.value;
    const startVol = Math.min(currentVol, targetVol);
    state.masterGain.gain.cancelScheduledValues(now);
    state.masterGain.gain.setValueAtTime(startVol, now);
    state.masterGain.gain.linearRampToValueAtTime(targetVol, now + duration);
    console.log(`[Audio] Fade in: ${duration}s from ${startVol.toFixed(2)} to ${targetVol.toFixed(2)}`);
}

/**
/**
 * Fade out master audio over specified duration (Cancellable)
 * @param {number} duration - Fade duration in seconds (default 2s)
 * @param {Function} onComplete - Callback when fade completes
 */
export function fadeOut(duration = 2, onComplete = null) {
    if (!state.masterGain || !state.audioCtx) {
        if (typeof onComplete === 'function') onComplete();
        return;
    }
    const now = state.audioCtx.currentTime;

    // Clear any existing timeout
    if (state.fadeTimeout) {
        clearTimeout(state.fadeTimeout);
        state.fadeTimeout = null;
    }

    state.masterGain.gain.cancelScheduledValues(now);
    state.masterGain.gain.setValueAtTime(state.masterGain.gain.value, now);
    state.masterGain.gain.linearRampToValueAtTime(0, now + duration);
    console.log(`[Audio] Fade out: ${duration}s`);

    // Store timeout so we can cancel it if user resumes
    state.fadeTimeout = setTimeout(() => {
        state.fadeTimeout = null;
        if (onComplete) onComplete();
    }, duration * 1000);
}

/**
 * Cancel any pending fade out callback
 */
export function cancelFadeOut() {
    if (state.fadeTimeout) {
        console.log('[Audio] Cancelling pending fade out');
        clearTimeout(state.fadeTimeout);
        state.fadeTimeout = null;
    }
    if (state.masterGain && state.audioCtx) {
        const now = state.audioCtx.currentTime;
        const cur = state.masterGain.gain.value;
        state.masterGain.gain.cancelScheduledValues(now);
        state.masterGain.gain.setValueAtTime(cur, now);
    }
}



/**
 * Check if volume is above safe threshold and return warning
 * @returns {boolean} true if volume is above 85%
 */
export function isVolumeHigh() {
    const masterVol = parseFloat(els.masterVolSlider?.value || 0);
    return masterVol > 0.85;
}

/**
 * Play a gentle completion chime when session ends
 * Uses FM synthesis for a pleasant bell-like tone
 */
export function playCompletionChime() {
    if (!state.audioCtx) return;

    const ctx = state.audioCtx;
    const now = ctx.currentTime;

    // Create a gentle bell-like chime using FM synthesis
    const frequencies = [523.25, 659.25, 783.99]; // C5, E5, G5 (C major chord)

    frequencies.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const modulator = ctx.createOscillator();
        const modGain = ctx.createGain();
        const oscGain = ctx.createGain();
        oscGain.gain.value = 0;

        // Modulator for FM synthesis
        modulator.frequency.value = freq * 2;
        modGain.gain.setValueAtTime(freq * 0.5, now);
        modGain.gain.exponentialRampToValueAtTime(0.01, now + 2);

        // Carrier oscillator
        osc.type = 'sine';
        osc.frequency.value = freq;

        // Amplitude envelope
        const startTime = now + (i * 0.1); // Stagger notes
        oscGain.gain.setValueAtTime(0, startTime);
        oscGain.gain.linearRampToValueAtTime(0.15, startTime + 0.02);
        oscGain.gain.exponentialRampToValueAtTime(0.001, startTime + 2.5);

        // Connections
        modulator.connect(modGain);
        modGain.connect(osc.frequency);
        osc.connect(oscGain);
        oscGain.connect(ctx.destination);

        // Start and stop
        modulator.start(startTime);
        osc.start(startTime);
        modulator.stop(startTime + 3);
        osc.stop(startTime + 3);
    });

    console.log('[Audio] Completion chime played');
}


export function updateHarmonicsLevel(val) {
    const level = parseFloat(val);
    state.harmonicsLevel = level;
    if (state.harmonicsGain && state.audioCtx) {
        const now = state.audioCtx.currentTime;
        state.harmonicsGain.gain.cancelScheduledValues(now);
        // Max level 0.15 to keep it as a subtle "color" overtone
        state.harmonicsGain.gain.linearRampToValueAtTime(level * 0.15, now + 0.1);
    }
}

export function updateFrequencies() {
    if (!els.baseSlider || !els.beatSlider) return;
    const rawBase = parseFloat(els.baseSlider.value);
    const rawBeat = parseFloat(els.beatSlider.value);
    const fallbackBase = Number.isFinite(state.baseFrequency) ? state.baseFrequency : 200;
    const fallbackBeat = Number.isFinite(state.beatFrequency) ? state.beatFrequency : 10;
    const base = Number.isFinite(rawBase) ? Math.max(20, Math.min(20000, rawBase)) : fallbackBase;
    const beat = Number.isFinite(rawBeat) ? Math.max(0, Math.min(200, rawBeat)) : fallbackBeat;

    // Store in global state for visualizer access
    state.baseFrequency = base;
    state.beatFrequency = beat;

    console.log(`[Freq] Update: Base=${base}Hz, Beat=${beat}Hz`);
    if (els.baseValue && !els.baseValue.classList?.contains('is-editing')) {
        els.baseValue.textContent = `${base % 1 === 0 ? base.toFixed(0) : base.toFixed(1)} Hz`;
    }
    if (els.beatValue && !els.beatValue.classList?.contains('is-editing')) {
        const decimals = (beat.toString().split('.')[1] || '').length;
        const precision = Math.min(Math.max(decimals, 1), 2);
        els.beatValue.textContent = `${beat.toFixed(precision)} Hz`;
    }

    if (state.binauralNode && state.binauralNode.port) {
        state.binauralNode.port.postMessage({
            type: 'setFrequencies',
            baseFreq: base,
            beatFreq: beat
        });
    } else if (state.oscLeft && state.oscRight && state.audioCtx) {
        const now = state.audioCtx.currentTime;
        const rightFreq = state.audioMode === 'isochronic' ? base : base + beat;
        state.oscLeft.frequency.cancelScheduledValues(now);
        state.oscLeft.frequency.setValueAtTime(state.oscLeft.frequency.value || base, now);
        state.oscLeft.frequency.setTargetAtTime(base, now, 0.03);
        state.oscRight.frequency.cancelScheduledValues(now);
        state.oscRight.frequency.setValueAtTime(state.oscRight.frequency.value || rightFreq, now);
        state.oscRight.frequency.setTargetAtTime(rightFreq, now, 0.03);
    }

    // Auto Visual Speed Calculation
    if (state.visualSpeedAuto) {
        // For healing presets (high base Hz), use base frequency to influence speed
        // For brainwave presets, use beat frequency
        // Hyper-gamma (80Hz beat) should be faster than gamma (40Hz)
        // New range: 0.1 - 40.0 (8x higher max)
        let targetSpeed;

        if (base >= 100) {
            // Healing frequencies: speed based on base Hz (higher = faster) 
            targetSpeed = Math.min(base / 100, 15.0);
        } else {
            // Brainwave presets: LINEAR proportional to Hz
            // Alpha (10Hz) = 1.0x baseline, all others scale proportionally
            // Delta (2.5Hz) -> 0.25x, Theta (6Hz) -> 0.6x, Alpha (10Hz) -> 1x
            // Beta (18Hz) -> 1.8x, Gamma (40Hz) -> 4x, Hyper-Gamma (80Hz) -> 8x
            targetSpeed = Math.min(beat / 10, 15.0);
        }

        if (targetSpeed < 0.1) targetSpeed = 0.1;
        if (targetSpeed > 15.0) targetSpeed = 15.0;

        // Update UI Slider position (Quadratic mapping: p = sqrt((v - 0.1) / 14.9))
        const p = Math.sqrt(Math.max(0, targetSpeed - 0.1) / 14.9);
        if (els.visualSpeedSlider) {
            els.visualSpeedSlider.value = p;
        }
        if (els.speedValue) {
            els.speedValue.textContent = targetSpeed.toFixed(1) + 'x';
        }

        // Sync compact elements if they exist
        const compactSlider = document.querySelector('.compact-speed-slider');
        const compactValue = document.querySelector('.compact-speed-value');
        if (compactSlider) compactSlider.value = p;
        if (compactValue) compactValue.textContent = targetSpeed.toFixed(1) + 'x';

        // Update Visualizer
        setVisualSpeed(targetSpeed);

    }

    // --- ADVANCED GENERATIVE AUDIO HOOKS ---
    if (state.isPlaying && state.audioCtx) {
        const now = state.audioCtx.currentTime;

        // Ensure nodes exist for Generative synthesis
        if (!state.brownNoiseNode) {
            state.brownNoiseNode = state.audioCtx.createBufferSource();
            state.brownNoiseNode.buffer = createBrownNoiseBuffer();
            state.brownNoiseNode.loop = true;
            state.brownNoiseGain = state.audioCtx.createGain();
            state.brownNoiseGain.gain.value = 0;
            state.brownNoiseGain.gain.setValueAtTime(0, now);
            state.brownNoiseNode.connect(state.brownNoiseGain);
            state.brownNoiseGain.connect(state.masterAtmosGain);
            state.brownNoiseNode.start(now);
        }
        if (!state.pinkNoiseNode) {
            state.pinkNoiseNode = state.audioCtx.createBufferSource();
            state.pinkNoiseNode.buffer = createPinkNoiseBuffer();
            state.pinkNoiseNode.loop = true;
            state.pinkNoiseGain = state.audioCtx.createGain();
            state.pinkNoiseGain.gain.value = 0;
            state.pinkNoiseGain.gain.setValueAtTime(0, now);
            state.pinkNoiseNode.connect(state.pinkNoiseGain);
            state.pinkNoiseGain.connect(state.masterAtmosGain);
            state.pinkNoiseNode.start(now);
        }

        // DELTA (Deep Sleep) -> Fade in Brown Noise (Rumble)
        if (beat < 4) {
            state.brownNoiseGain.gain.setTargetAtTime(0.15, now, 2.0);
            state.pinkNoiseGain.gain.setTargetAtTime(0, now, 2.0);
        }
        // GAMMA (High Focus) -> Fade in Pink Noise (Static focus)
        else if (beat >= 30) {
            state.brownNoiseGain.gain.setTargetAtTime(0, now, 2.0);
            state.pinkNoiseGain.gain.setTargetAtTime(0.1, now, 2.0);
        }
        // NORMAL -> Fade both out
        else {
            state.brownNoiseGain.gain.setTargetAtTime(0, now, 2.0);
            state.pinkNoiseGain.gain.setTargetAtTime(0, now, 2.0);
        }
    }

    // Update Haptic Sync if active
    updateHapticSync();

    updateAIContext();
}

function applySmoothGainTarget(gainParam, targetVol, timeConstant = 0.03) {
    if (!gainParam) return;
    if (state.audioCtx) {
        const now = state.audioCtx.currentTime;
        gainParam.cancelScheduledValues(now);
        gainParam.setValueAtTime(gainParam.value, now);
        gainParam.setTargetAtTime(targetVol, now, timeConstant);
    } else {
        gainParam.value = targetVol;
    }
}

export function updateBeatsVolume(optionalVal) {
    let vol;
    if (optionalVal !== undefined && Number.isFinite(Number(optionalVal))) {
        vol = Math.max(0, Math.min(1, Number(optionalVal)));
        if (els.volSlider) els.volSlider.value = vol;
    } else {
        if (!els.volSlider) return;
        vol = getSafeBeatsVolume();
    }
    state.binauralVolume = vol;
    if (els.volValue && !els.volValue.classList?.contains('is-editing')) els.volValue.textContent = `${Math.round(vol * 100)}%`;
    if (state.beatsGain) {
        applySmoothGainTarget(state.beatsGain.gain, vol, 0.03);
    }
}

export function updateMasterVolume(optionalVal) {
    let vol;
    if (optionalVal !== undefined && Number.isFinite(Number(optionalVal))) {
        vol = Math.max(0, Math.min(1, Number(optionalVal)));
        if (els.masterVolSlider) els.masterVolSlider.value = vol;
    } else {
        if (!els.masterVolSlider) return;
        vol = getSafeMasterVolume();
    }
    state.masterVolume = vol;
    if (els.masterVolValue && !els.masterVolValue.classList?.contains('is-editing')) els.masterVolValue.textContent = `${Math.round(vol * 100)}%`;
    if (state.masterGain) {
        applySmoothGainTarget(state.masterGain.gain, vol, 0.03);
    }
}

// ---- New Programmatic Volume Control Setters ----
export function setMasterVolume(vol) {
    updateMasterVolume(vol);
}

export function setBeatsVolume(vol) {
    updateBeatsVolume(vol);
}

export function setAtmosVolume(vol) {
    updateAtmosMaster(vol);
}

export function updateMasterBalance(optionalVal) {
    let val;
    if (optionalVal !== undefined && Number.isFinite(Number(optionalVal))) {
        val = Math.max(-1, Math.min(1, Number(optionalVal)));
        if (els.balanceSlider) els.balanceSlider.value = val;
    } else {
        if (!els.balanceSlider) return;
        const parsed = parseFloat(els.balanceSlider.value);
        val = Number.isFinite(parsed) ? Math.max(-1, Math.min(1, parsed)) : 0;
    }
    if (els.balanceValue && !els.balanceValue.classList?.contains('is-editing')) {
        const percent = Math.round(val * 100);
        const text = percent === 0 ? "0" : percent < 0 ? `L ${Math.abs(percent)}` : `R ${percent}`;
        els.balanceValue.textContent = text;
    }
    if (state.masterPanner && state.masterPanner.pan) {
        applySmoothGainTarget(state.masterPanner.pan, val, 0.03);
    }
}

export function updateAtmosMaster(optionalVal) {
    let vol;
    if (optionalVal !== undefined && Number.isFinite(Number(optionalVal))) {
        vol = Math.max(0, Math.min(1, Number(optionalVal)));
        if (els.atmosMasterSlider) els.atmosMasterSlider.value = vol;
    } else {
        if (!els.atmosMasterSlider) return;
        vol = getSafeAtmosVolume();
    }
    state.atmosVolume = vol;
    if (els.atmosMasterValue && !els.atmosMasterValue.classList?.contains('is-editing')) els.atmosMasterValue.textContent = `${Math.round(vol * 100)}%`;
    if (state.masterAtmosGain) {
        applySmoothGainTarget(state.masterAtmosGain.gain, vol, 0.03);
    }
}

export function toggleSpatialOrbit(active) {
    state.spatialOrbitActive = active;
    if (state.spatialEngine) {
        state.spatialEngine.setOrbitActive(active);
    }
}

export function updateSoundscape(id, type, val) {
    if (!state.soundscapeSettings[id]) {
        state.soundscapeSettings[id] = { vol: 0, tone: 0.5, speed: 0.5 };
    }
    state.soundscapeSettings[id][type] = val;

    if (type === 'vol') {
        updateAIContext();

        // Start/stop/modify soundscapes regardless of whether healing frequencies are playing
        if (val > 0 && !state.activeSoundscapes[id]) {
            startSingleSoundscape(id, val, state.soundscapeSettings[id].tone, state.soundscapeSettings[id].speed);
        } else if (val > 0 && state.activeSoundscapes[id]) {
            // RESURRECTION: Cancel any pending stop timer if we are fading back in
            const sc = state.activeSoundscapes[id];
            if (sc.stopTimer) {
                clearTimeout(sc.stopTimer);
                sc.stopTimer = null;
            }
            // If gainNode was disconnected/partially stopped, ensure it's valid? 
            // Usually we catch it before disconnect.
            try {
                sc.gainNode.gain.cancelScheduledValues(state.audioCtx.currentTime);
                sc.gainNode.gain.setTargetAtTime(val, state.audioCtx.currentTime, 0.1);
            } catch (e) { }
        } else if (val === 0 && state.activeSoundscapes[id]) {
            stopSingleSoundscape(id);
        }
    } else {
        // Only update tone/speed if soundscape is currently active
        // ... (unchanged)
        if (state.activeSoundscapes[id]) {
            if (type === 'tone') {
                updateSoundscapeTone(id, val);
            } else if (type === 'speed') {
                updateSoundscapeSpeed(id, val);
            }
        }
    }
}

function updateAIContext() {
    const rawBeat = parseFloat(els.beatSlider ? els.beatSlider.value : state.beatFrequency);
    const beatFreq = Number.isFinite(rawBeat) ? rawBeat : 10;
    let cat = beatFreq < 4 ? 'delta' : beatFreq < 8 ? 'theta' : beatFreq < 14 ? 'alpha' : beatFreq < 30 ? 'beta' : 'gamma';
    let text = STATE_INSIGHTS[cat][Math.floor(Math.max(0, beatFreq) * 10) % STATE_INSIGHTS[cat].length];
    const activeIds = Object.keys(state.soundscapeSettings).filter(id => state.soundscapeSettings[id].vol > 0.1);
    if (activeIds.length > 0) {
        const dominantId = activeIds.sort((a, b) => state.soundscapeSettings[b].vol - state.soundscapeSettings[a].vol)[0];
        text += ` ${SOUND_INSIGHTS[dominantId] || ""}`;
    }
    if (els.aiPrompt && els.aiPrompt.textContent !== `"${text}"`) {
        els.aiPrompt.style.opacity = 0;
        setTimeout(() => { els.aiPrompt.textContent = `"${text}"`; els.aiPrompt.style.opacity = 1; }, 200);
    }
}

function updateSoundscapeTone(id, toneVal) {
    const sc = state.activeSoundscapes[id]; if (!sc) return; const t = state.audioCtx.currentTime;
    const filter = sc.nodes.find(n => n instanceof BiquadFilterNode);
    if (filter) {
        let min = 200, max = 5000;
        if (id === 'pink') { min = 200; max = 10000; } else if (id === 'rain') { min = 200; max = 2000; } else if (id === 'strings') { min = 500; max = 8000; }
        filter.frequency.setTargetAtTime(min + (toneVal * (max - min)), t, 0.2);
    }
    if (['strings', 'brass', 'winds'].includes(id)) {
        const detune = (toneVal - 0.5) * 2400;
        sc.nodes.filter(n => n instanceof OscillatorNode && n.frequency.value > 20).forEach(osc => osc.detune.setTargetAtTime(detune, t, 0.1));
    }
}

function updateSoundscapeSpeed(id, speedVal) {
    const sc = state.activeSoundscapes[id]; if (!sc) return; const t = state.audioCtx.currentTime;
    const rate = 0.2 + (speedVal * 3.8);
    if (['pink', 'rain', 'wind', 'ocean'].includes(id)) sc.nodes.filter(n => n instanceof AudioBufferSourceNode).forEach(src => src.playbackRate.setTargetAtTime(rate * (id === 'ocean' ? 0.5 : 1), t, 0.1));
    if (['brass', 'strings', 'winds'].includes(id)) {
        sc.nodes.filter(n => n instanceof OscillatorNode && n.frequency.value < 20).forEach(lfo => {
            let base = 0.1; if (id === 'strings') base = 3.0; if (id === 'brass') base = 0.2; if (id === 'winds') base = 4.0;
            lfo.frequency.setTargetAtTime(base * rate, t, 0.2);
        });
    }
}

function startSingleSoundscape(id, vol, tone, speed) {
    // Prevent orphaned nodes: stop existing soundscape before creating a new one
    if (state.activeSoundscapes[id]) {
        console.warn(`[Soundscape] ${id} already active. Stopping old instance to prevent orphans.`);
        stopSingleSoundscape(id, true); // Immediate stop of the old instance
    }

    // Ensure audio context exists and is resumed
    initAudio();

    if (!state.audioCtx) {
        console.warn('[Soundscape] AudioContext not available');
        return;
    }

    // Lazy initialization of atmos chain through the canonical master chain
    ensureMasterAudioChain();
    if (!state.isPlaying && state.audioCtx) {
        const scWakeNow = state.audioCtx.currentTime;
        if (state.masterGain) {
            state.masterGain.gain.cancelScheduledValues(scWakeNow);
            state.masterGain.gain.setTargetAtTime(getSafeMasterVolume(), scWakeNow, 0.03);
        }
        if (state.masterAtmosGain) {
            state.masterAtmosGain.gain.cancelScheduledValues(scWakeNow);
            state.masterAtmosGain.gain.setTargetAtTime(getSafeAtmosVolume(), scWakeNow, 0.03);
        }
    }
    if (!state.spatialEngine && state.masterAtmosGain) {
        state.spatialEngine = new SpatialEngine(state.audioCtx, state.masterAtmosGain);
        if (state.spatialOrbitActive) state.spatialEngine.setOrbitActive(true);
    }

    const channelGain = state.audioCtx.createGain();
    channelGain.gain.value = 0;
    const scNow = state.audioCtx.currentTime;
    channelGain.gain.setValueAtTime(0, scNow);
    channelGain.gain.linearRampToValueAtTime(vol, scNow + 0.08);
    
    let spatialNode = null;
    if (state.spatialEngine) {
        spatialNode = state.spatialEngine.createSpatialNode();
        channelGain.connect(spatialNode);
    } else {
        channelGain.connect(state.masterAtmosGain);
    }
    
    let nodes = [], cleanupFn = null;

    const rate = 0.2 + (speed * 3.8);

    const createDrone = (freqs, type, fFreq, fType, lfoBase) => {
        fFreq = fFreq * (0.5 + tone);
        const f = state.audioCtx.createBiquadFilter(); f.type = fType; f.frequency.value = fFreq; f.connect(channelGain); nodes.push(f);
        const lfo = state.audioCtx.createOscillator(); lfo.frequency.value = lfoBase * rate;
        const lfoG = state.audioCtx.createGain(); lfoG.gain.value = 200; lfo.connect(lfoG);
        if (type === 'strings') { lfoG.gain.value = 15; } else { lfoG.connect(f.frequency); }
        lfo.start(); nodes.push(lfo, lfoG);
        const detuneOffset = (tone - 0.5) * 2400;
        freqs.forEach(fr => { [0, -5, 5].forEach(d => { const osc = state.audioCtx.createOscillator(); osc.type = type; osc.frequency.value = fr; osc.detune.value = d + detuneOffset; if (type === 'strings') lfoG.connect(osc.detune); osc.connect(f); osc.start(); nodes.push(osc); }); });
    }

    if (id === 'pink') { const n = state.audioCtx.createBufferSource(); n.buffer = createPinkNoiseBuffer(); n.loop = true; n.playbackRate.value = rate; const f = state.audioCtx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 200 + (tone * 10000); n.connect(f); f.connect(channelGain); n.start(); nodes.push(n, f); }
    else if (id === 'white') {
        const n = state.audioCtx.createBufferSource();
        n.buffer = createWhiteNoiseBuffer();
        n.loop = true;
        n.playbackRate.value = rate;
        const f = state.audioCtx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 500 + (tone * 15000); // Full range for white noise
        n.connect(f);
        f.connect(channelGain);
        n.start();
        nodes.push(n, f);
    }
    else if (id === 'brown') {
        const n = state.audioCtx.createBufferSource();
        n.buffer = createBrownNoiseBuffer();
        n.loop = true;
        n.playbackRate.value = rate;
        const f = state.audioCtx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 100 + (tone * 800); // Lower range for brown noise
        n.connect(f);
        f.connect(channelGain);
        n.start();
        nodes.push(n, f);
    }
    else if (id === 'rain') { const n = state.audioCtx.createBufferSource(); n.buffer = createPinkNoiseBuffer(); n.loop = true; n.playbackRate.value = rate; const f = state.audioCtx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 200 + (tone * 1800); n.connect(f); f.connect(channelGain); n.start(); nodes.push(n, f); }
    else if (id === 'wind' || id === 'mountain_wind') {
        const n = state.audioCtx.createBufferSource();
        n.buffer = createPinkNoiseBuffer();
        n.loop = true;
        n.playbackRate.value = rate;
        const f = state.audioCtx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = (id === 'mountain_wind' ? 400 : 200) + (tone * 800);
        f.Q.value = id === 'mountain_wind' ? 2.5 : 1;
        const lfo = state.audioCtx.createOscillator();
        lfo.frequency.value = (id === 'mountain_wind' ? 0.05 : 0.1) * rate;
        const lfoG = state.audioCtx.createGain();
        lfoG.gain.value = id === 'mountain_wind' ? 150 : 200;
        lfo.connect(lfoG);
        lfoG.connect(f.frequency);
        n.connect(f);
        f.connect(channelGain);
        n.start();
        lfo.start();
        nodes.push(n, f, lfo, lfoG);
    }
    else if (id === 'river') {
        // Mountain River: pink noise + bandpass + fast rippling LFO
        const n = state.audioCtx.createBufferSource();
        n.buffer = createPinkNoiseBuffer();
        n.loop = true;
        n.playbackRate.value = rate * 0.8;
        const f = state.audioCtx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = 800 + (tone * 2000);
        f.Q.value = 0.8;

        // Ripple LFO (Fast volume/filter modulation)
        const rippleLFO = state.audioCtx.createOscillator();
        rippleLFO.frequency.value = 4.0 * rate;
        const rippleGain = state.audioCtx.createGain();
        rippleGain.gain.value = 0.2;
        rippleLFO.connect(rippleGain);
        rippleGain.connect(channelGain.gain);

        const filterLFO = state.audioCtx.createOscillator();
        filterLFO.frequency.value = 0.5 * rate;
        const filterLG = state.audioCtx.createGain();
        filterLG.gain.value = 400;
        filterLFO.connect(filterLG);
        filterLG.connect(f.frequency);

        n.connect(f);
        f.connect(channelGain);
        n.start();
        rippleLFO.start();
        filterLFO.start();
        nodes.push(n, f, rippleLFO, rippleGain, filterLFO, filterLG);
    }
    else if (id === 'fireplace') {
        // Fireplace: brown noise base + random crackle simulation
        const baseNoise = state.audioCtx.createBufferSource();
        baseNoise.buffer = createBrownNoiseBuffer();
        baseNoise.loop = true;
        baseNoise.playbackRate.value = rate * 0.7; // Slower for deeper rumble

        // Low-pass filter for warm rumble
        const rumbleFilter = state.audioCtx.createBiquadFilter();
        rumbleFilter.type = 'lowpass';
        rumbleFilter.frequency.value = 150 + (tone * 400);
        rumbleFilter.Q.value = 0.5;

        // Amplitude modulation for flickering effect
        const flickerLFO = state.audioCtx.createOscillator();
        flickerLFO.type = 'sine';
        flickerLFO.frequency.value = 12 + (Math.random() * 8); // 12-20 Hz flicker
        const flickerGain = state.audioCtx.createGain();
        flickerGain.gain.value = 0.1; // Subtle flicker
        const baseGain = state.audioCtx.createGain();
        baseGain.gain.value = 0.5;
        flickerLFO.connect(flickerGain);
        flickerGain.connect(baseGain.gain);

        // Create random crackles with scheduled oscillators
        const crackleGain = state.audioCtx.createGain();
        crackleGain.gain.value = 0;

        // Schedule random crackles
        const scheduleCrackle = () => {
            if (!state.activeSoundscapes[id]) return; // Stop if soundscape removed
            const crackle = state.audioCtx.createOscillator();
            crackle.type = 'square';
            crackle.frequency.value = 200 + (Math.random() * 800);
            const crackleEnv = state.audioCtx.createGain();
            crackleEnv.gain.value = 0;
            const now = state.audioCtx.currentTime;
            crackleEnv.gain.setValueAtTime(0, now);
            crackleEnv.gain.linearRampToValueAtTime(0.15, now + 0.01);
            crackleEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
            crackle.connect(crackleEnv);
            crackleEnv.connect(crackleGain);
            crackle.start(now);
            crackle.stop(now + 0.12);
            // Schedule next crackle
            const nextCrackle = 100 + (Math.random() * 400); // 100-500ms between crackles
            setTimeout(scheduleCrackle, nextCrackle / rate);
        };
        scheduleCrackle();

        // Connect everything
        baseNoise.connect(rumbleFilter);
        rumbleFilter.connect(baseGain);
        baseGain.connect(channelGain);
        crackleGain.connect(channelGain);

        baseNoise.start();
        flickerLFO.start();
        nodes.push(baseNoise, rumbleFilter, baseGain, flickerLFO, flickerGain, crackleGain);
    }
    else if (id === 'ocean') {
        // Ocean waves: noise with slow amplitude modulation for wave rhythm
        const n = state.audioCtx.createBufferSource();
        n.buffer = createPinkNoiseBuffer();
        n.loop = true;
        n.playbackRate.value = rate * 0.5; // Slower playback for deeper sound

        // Low pass filter for rumble
        const f = state.audioCtx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 200 + (tone * 600);
        f.Q.value = 0.7;

        // LFO for wave rhythm (amplitude modulation)
        const lfo = state.audioCtx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.08 * rate; // ~5 second wave cycle at speed 1

        const lfoGain = state.audioCtx.createGain();
        lfoGain.gain.value = 0.4; // Modulation depth

        const ampGain = state.audioCtx.createGain();
        ampGain.gain.value = 0.6; // Base amplitude

        lfo.connect(lfoGain);
        lfoGain.connect(ampGain.gain);

        // Second LFO for filter sweep (higher freq for "spray" effect)
        const lfo2 = state.audioCtx.createOscillator();
        lfo2.type = 'sine';
        lfo2.frequency.value = 0.12 * rate;
        const lfo2Gain = state.audioCtx.createGain();
        lfo2Gain.gain.value = 150 + (tone * 200);
        lfo2.connect(lfo2Gain);
        lfo2Gain.connect(f.frequency);

        n.connect(f);
        f.connect(ampGain);
        ampGain.connect(channelGain);

        n.start();
        lfo.start();
        lfo2.start();
        nodes.push(n, f, lfo, lfoGain, ampGain, lfo2, lfo2Gain);
    }
    else if (id === 'strings') createDrone([65.41, 98.00, 130.81], 'sawtooth', 1500, 'lowpass', 3.0);
    else if (id === 'brass') createDrone([130.81, 196.00, 261.63], 'sawtooth', 400, 'lowpass', 0.2);
    else if (id === 'winds') createDrone([261.63, 329.63, 392.00], 'triangle', 1000, 'bandpass', 4.0);
    else if (['bells', 'wood', 'timpani', 'orch_perc', 'forest_birds'].includes(id)) {
        let active = true;
        const loop = () => {
            if (!active || !state.isPlaying) return;
            // Safety check for settings existence
            const sSettings = state.soundscapeSettings[id];
            const currentTone = sSettings ? sSettings.tone : 0.5;
            playOneShot(id, channelGain, currentTone);

            // Use BPM from SOUNDSCAPES definition
            const soundscapeData = SOUNDSCAPES.find(s => s.id === id);
            const bpm = soundscapeData && soundscapeData.bpm ? soundscapeData.bpm : 60;

            // Convert BPM to milliseconds per beat (60000ms per minute / BPM)
            const msPerBeat = 60000 / bpm;

            // Apply speed rate (0.2 to 4.0)
            const currentSpeed = state.soundscapeSettings[id].speed;
            const currentRate = 0.2 + (currentSpeed * 3.8);

            // Calculate interval: base interval scaled by speed, with slight randomness
            const interval = (msPerBeat / currentRate) + (Math.random() * (200 / currentRate));
            setTimeout(loop, interval);
        };
        loop(); cleanupFn = () => { active = false; };
    }
    state.activeSoundscapes[id] = { gainNode: channelGain, spatialNode: spatialNode, nodes: nodes, cleanup: cleanupFn };
}

function playOneShot(type, dest, tone) {
    const t = state.audioCtx.currentTime;
    const safeTone = isNaN(tone) ? 0.5 : tone;
    const pitchMult = 0.5 + (safeTone * 1.5);

    if (type === 'bells') {
        const fund = (200 + Math.random() * 300) * pitchMult;
        const osc = state.audioCtx.createOscillator(), mod = state.audioCtx.createOscillator();
        const oscGain = state.audioCtx.createGain(), modGain = state.audioCtx.createGain();

        mod.frequency.value = fund * 1.4;
        modGain.gain.setValueAtTime(fund, t);
        modGain.gain.exponentialRampToValueAtTime(0.01, t + 2);

        osc.frequency.value = fund;
        oscGain.gain.setValueAtTime(0.3, t); // Boosted from 0.1 to 0.3
        oscGain.gain.exponentialRampToValueAtTime(0.001, t + 3.5);

        mod.connect(modGain);
        modGain.connect(osc.frequency);
        osc.connect(oscGain);
        oscGain.connect(dest);

        mod.start(t); osc.start(t);
        mod.stop(t + 4); osc.stop(t + 4);
    }
    else if (type === 'wood') { const osc = state.audioCtx.createOscillator(), env = state.audioCtx.createGain(); osc.frequency.setValueAtTime((800 + Math.random() * 200) * pitchMult, t); osc.frequency.exponentialRampToValueAtTime(100, t + 0.1); env.gain.setValueAtTime(0.3, t); env.gain.exponentialRampToValueAtTime(0.001, t + 0.15); osc.connect(env); env.connect(dest); osc.start(t); osc.stop(t + 0.2); }
    else if (type === 'timpani') { const osc = state.audioCtx.createOscillator(), gain = state.audioCtx.createGain(); gain.gain.value = 0; const freq = (60 + Math.random() * 30) * pitchMult; osc.frequency.setValueAtTime(freq + (50 * pitchMult), t); osc.frequency.exponentialRampToValueAtTime(freq, t + 0.1); gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(0.6, t + 0.02); gain.gain.exponentialRampToValueAtTime(0.001, t + 2.0); osc.connect(gain); gain.connect(dest); osc.start(t); osc.stop(t + 2.5); }
    else if (type === 'forest_birds') {
        // Birds: high pitched sine chirps
        const fund = (2000 + Math.random() * 3000) * pitchMult;
        const osc = state.audioCtx.createOscillator();
        const gain = state.audioCtx.createGain();
        gain.gain.value = 0;
        osc.frequency.setValueAtTime(fund, t);
        // Quick frequency slide for "chirp"
        osc.frequency.exponentialRampToValueAtTime(fund * 1.5, t + 0.05);
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.1, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.15);
    }
    else if (type === 'orch_perc') { const r = Math.random(); if (r < 0.33) { const osc = state.audioCtx.createOscillator(), gain = state.audioCtx.createGain(); osc.frequency.setValueAtTime(80 * pitchMult, t); osc.frequency.exponentialRampToValueAtTime(10, t + 0.5); gain.gain.setValueAtTime(0.7, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6); osc.connect(gain); gain.connect(dest); osc.start(t); osc.stop(t + 0.7); } else if (r < 0.66) { const noise = state.audioCtx.createBufferSource(); noise.buffer = createPinkNoiseBuffer(); const filter = state.audioCtx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 2000 * pitchMult; const gain = state.audioCtx.createGain(); gain.gain.setValueAtTime(0.4, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2); noise.connect(filter); filter.connect(gain); gain.connect(dest); noise.start(t); noise.stop(t + 0.3); } else { const noise = state.audioCtx.createBufferSource(); noise.buffer = createPinkNoiseBuffer(); const filter = state.audioCtx.createBiquadFilter(); filter.type = 'highpass'; filter.frequency.value = 5000 * pitchMult; const gain = state.audioCtx.createGain(); gain.gain.setValueAtTime(0.05, t); gain.gain.linearRampToValueAtTime(0.15, t + 0.2); gain.gain.exponentialRampToValueAtTime(0.001, t + 3.5); noise.connect(filter); filter.connect(gain); gain.connect(dest); noise.start(t); noise.stop(t + 4.0); } }
}


export function stopSingleSoundscape(id, immediate = false) {
    console.log(`[Audio] stopSingleSoundscape called for ${id}, immediate=${immediate}`);
    const sc = state.activeSoundscapes[id];
    if (!sc) {
        console.warn(`[Audio] No active soundscape found for ${id}`);
        return;
    }

    // Helper to safely stop nodes
    const cleanupNodes = () => {
        console.log(`[Audio] Cleaning up nodes for ${id}`);
        if (sc.cleanup) sc.cleanup();
        if (sc.nodes) {
            sc.nodes.forEach(n => {
                try {
                    if (n.stop) {
                        try { n.stop(); } catch (e) { }
                    }
                    if (n.loop) n.loop = false; // Disable looping
                    if (n.buffer) n.buffer = null; // Detach buffer
                    n.disconnect();
                    n.onended = null;
                } catch (e) {
                    console.warn(`[Audio] Error stopping node for ${id}:`, e);
                }
            });
            sc.nodes = []; // Clear references
        }
        if (sc.gainNode) {
            try {
                sc.gainNode.disconnect();
                sc.gainNode = null;
            } catch (e) { }
        }
        if (sc.spatialNode && state.spatialEngine) {
            try {
                state.spatialEngine.removeSpatialNode(sc.spatialNode);
                sc.spatialNode = null;
            } catch (e) { }
        }
    };

    if (immediate) {
        // IMMEDIATE STOP: Kill instantly
        try {
            sc.gainNode.gain.cancelScheduledValues(state.audioCtx.currentTime);
            sc.gainNode.gain.setValueAtTime(0, state.audioCtx.currentTime);
        } catch (e) { }

        cleanupNodes();

        // Critical: Only delete if it's still the active one (prevent race condition ghosting)
        if (state.activeSoundscapes[id] === sc) {
            delete state.activeSoundscapes[id];
        } else {
            console.warn(`[Audio] Race detected: stopSingleSoundscape for ${id} tried to delete checking new instance.`);
        }
    } else {
        // NORMAL STOP: Micro-fade out gracefully (50ms)
        try {
            sc.gainNode.gain.cancelScheduledValues(state.audioCtx.currentTime);
            sc.gainNode.gain.setTargetAtTime(0, state.audioCtx.currentTime, 0.015); // ~50ms decay
        } catch (e) { }

        // Store timeout ID on the soundscape object itself to allow cancellation if needed
        sc.stopTimer = setTimeout(() => {
            cleanupNodes();
            // Critical identity check logic
            if (state.activeSoundscapes[id] === sc) {
                delete state.activeSoundscapes[id];
            }
        }, 60);
    }
}

/**
 * NUCLEAR OPTION: Force disconnect all soundscapes by cutting the mix bus.
 * Use this when switching presets to guarantee silence.
 */
export function resetAllSoundscapes() {
    console.log('[Audio] Nuclear Reset: Disconnecting Master Atmos Gain');

    // 1. Disconnect the entire bus
    if (state.masterAtmosGain) {
        try {
            state.masterAtmosGain.disconnect();
        } catch (e) { }
        state.masterAtmosGain = null;
    }

    // 2. Aggressively clear state
    Object.keys(state.activeSoundscapes).forEach(id => {
        stopSingleSoundscape(id, true);
    });
    state.activeSoundscapes = {};

    // 3. Re-initialize master bus first, then recreate connected masterAtmosGain
    if (state.audioCtx) {
        ensureMasterAudioChain();
        if (!state.masterAtmosGain) {
            state.masterAtmosGain = state.audioCtx.createGain();
            state.masterAtmosGain.connect(state.masterGain);
        }
        state.masterAtmosGain.gain.value = getSafeAtmosVolume();
        if (state.spatialEngine) {
            if (typeof state.spatialEngine.setDestination === 'function') {
                state.spatialEngine.setDestination(state.masterAtmosGain);
            } else {
                state.spatialEngine.destination = state.masterAtmosGain;
            }
        }
    }
}

// --- CUSTOM LOCAL AUDIO MIXING ---
export function connectCustomAudio(audioElement) {
    if (!state.audioCtx) initAudio();
    ensureMasterAudioChain();
    if (!state.isPlaying && state.audioCtx) {
        const wakeNow = state.audioCtx.currentTime;
        if (state.masterGain) {
            state.masterGain.gain.cancelScheduledValues(wakeNow);
            state.masterGain.gain.setTargetAtTime(getSafeMasterVolume(), wakeNow, 0.03);
        }
        if (state.masterAtmosGain) {
            state.masterAtmosGain.gain.cancelScheduledValues(wakeNow);
            state.masterAtmosGain.gain.setTargetAtTime(getSafeAtmosVolume(), wakeNow, 0.03);
        }
    }

    // Disconnect previous if exists
    if (state.customAudioSource) {
        try { state.customAudioSource.disconnect(); } catch (e) { }
        state.customAudioSource = null;
    }

    // Create new route directly to Atmos master controls 
    try {
        state.customAudioSource = state.audioCtx.createMediaElementSource(audioElement);
        state.customAudioSource.connect(state.masterAtmosGain);
        console.log('[Engine] Custom Audio dynamically routed into Master WebAudio Chain');
    } catch (err) {
        console.warn('[Engine] Failed to route custom audio (already connected?):', err);
    }
}
window.connectCustomAudio = connectCustomAudio;

// --- SLEEP & AUTO-SHUTOFF TIMER WITH GENTLE FADE ---
let sleepTimerId = null;
let sleepTimerEndTime = null;
let sleepTimerOriginalVolume = null;

export function startSleepTimer(minutes, onTick, onComplete) {
    cancelSleepTimer();
    if (!minutes || minutes <= 0) return;
    const durationMs = minutes * 60 * 1000;
    sleepTimerEndTime = Date.now() + durationMs;
    sleepTimerOriginalVolume = getSafeMasterVolume();
    console.log(`[SleepTimer] Started for ${minutes} min (ends at ${new Date(sleepTimerEndTime).toLocaleTimeString()})`);
    
    sleepTimerId = setInterval(() => {
        const remainingMs = sleepTimerEndTime - Date.now();
        const remainingSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
        if (typeof onTick === 'function') onTick(remainingSeconds);
        window.dispatchEvent(new CustomEvent('mw-sleep-timer-tick', { detail: { remainingSeconds } }));
        
        if (remainingSeconds <= 30 && remainingSeconds > 0) {
            const fadeFactor = remainingSeconds / 30;
            const targetVol = sleepTimerOriginalVolume * fadeFactor;
            if (state.masterGain && state.audioCtx) {
                const now = state.audioCtx.currentTime;
                state.masterGain.gain.cancelScheduledValues(now);
                state.masterGain.gain.setValueAtTime(Math.max(0.001, targetVol), now);
            }
        }
        if (remainingMs <= 0) {
            cancelSleepTimer();
            console.log('[SleepTimer] Completed. Fading out and stopping audio.');
            stopAudio(false);
            if (typeof onComplete === 'function') onComplete();
            window.dispatchEvent(new CustomEvent('mw-sleep-timer-complete'));
        }
    }, 1000);
}

export function cancelSleepTimer() {
    if (sleepTimerId) {
        clearInterval(sleepTimerId);
        sleepTimerId = null;
    }
    if (sleepTimerOriginalVolume !== null && state.masterGain && state.audioCtx) {
        const now = state.audioCtx.currentTime;
        state.masterGain.gain.cancelScheduledValues(now);
        state.masterGain.gain.setValueAtTime(sleepTimerOriginalVolume, now);
    }
    sleepTimerEndTime = null;
    sleepTimerOriginalVolume = null;
    window.dispatchEvent(new CustomEvent('mw-sleep-timer-cancelled'));
}

export function getRemainingSleepTime() {
    if (!sleepTimerEndTime) return 0;
    return Math.max(0, Math.ceil((sleepTimerEndTime - Date.now()) / 1000));
}

window.startSleepTimer = startSleepTimer;
window.cancelSleepTimer = cancelSleepTimer;
window.getRemainingSleepTime = getRemainingSleepTime;
