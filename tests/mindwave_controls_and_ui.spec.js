import './setup_mock.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Ensure browser-like AudioContext exists before importing engine.js
function createFakeAudioContext() {
    const makeGainNode = () => ({
        gain: {
            value: 1,
            cancelScheduledValues: () => {},
            setValueAtTime: () => {},
            linearRampToValueAtTime: () => {},
            setTargetAtTime: () => {}
        },
        connections: [],
        connect(dest) {
            this.connections.push(dest);
            return dest;
        },
        disconnect() {
            this.connections = [];
        }
    });

    const ctx = {
        state: 'running',
        currentTime: 0,
        sampleRate: 44100,
        destination: { kind: 'destination' },
        resume: async () => { ctx.state = 'running'; },
        suspend: async () => { ctx.state = 'suspended'; },
        createGain: () => makeGainNode(),
        createStereoPanner: () => ({ pan: { value: 0, setValueAtTime: () => {} }, connect: (d) => d, disconnect: () => {} }),
        createDynamicsCompressor: () => ({
            threshold: { value: 0 },
            knee: { value: 0 },
            ratio: { value: 0 },
            attack: { value: 0 },
            release: { value: 0 },
            connect: (d) => d,
            disconnect: () => {}
        }),
        createAnalyser: () => ({ fftSize: 2048, connect: () => {}, disconnect: () => {} }),
        createChannelMerger: () => ({ connect: () => {}, disconnect: () => {} }),
        createOscillator: () => ({
            type: 'sine',
            frequency: { value: 200, setValueAtTime: () => {}, setTargetAtTime: () => {} },
            detune: { value: 0 },
            connect: (d) => d,
            disconnect: () => {},
            start: () => {},
            stop: () => {}
        }),
        createBiquadFilter: () => ({
            type: 'lowpass',
            frequency: { value: 1000, setValueAtTime: () => {}, setTargetAtTime: () => {} },
            Q: { value: 1 },
            connect: (d) => d,
            disconnect: () => {}
        }),
        createConvolver: () => ({ buffer: null, connect: (d) => d, disconnect: () => {} }),
        createBuffer: (ch, len) => ({ getChannelData: () => new Float32Array(len) }),
        createBufferSource: () => ({ buffer: null, loop: false, playbackRate: { value: 1 }, connect: (d) => d, disconnect: () => {}, start: () => {}, stop: () => {} }),
        createPanner: () => ({
            panningModel: 'HRTF',
            distanceModel: 'inverse',
            positionX: { value: 0 },
            positionY: { value: 0 },
            positionZ: { value: 0 },
            setPosition: () => {},
            connect: (d) => d,
            disconnect: () => {}
        }),
        listener: {
            positionX: { value: 0 },
            positionY: { value: 0 },
            positionZ: { value: 0 },
            forwardX: { value: 0 },
            forwardY: { value: 0 },
            forwardZ: { value: -1 },
            upX: { value: 0 },
            upY: { value: 1 },
            upZ: { value: 0 },
            setPosition: () => {},
            setOrientation: () => {}
        }
    };
    return ctx;
}

if (typeof globalThis.window.location === 'undefined') {
    globalThis.window.location = {
        hostname: 'localhost',
        port: '',
        origin: 'http://localhost:5173',
        href: 'http://localhost:5173/'
    };
}
if (typeof globalThis.window.AudioContext === 'undefined') {
    globalThis.window.AudioContext = function AudioContext() {
        return createFakeAudioContext();
    };
    globalThis.AudioContext = globalThis.window.AudioContext;
}

const { state, els } = await import('../binaural-assets/js/state.js');
const { resetAllSoundscapes, startAudio, stopAudio } = await import('../binaural-assets/js/audio/engine.js');
const { stopSession } = await import('../binaural-assets/js/audio/session-timer.js');
const { applyComboPreset, syncAllButtons } = await import('../binaural-assets/js/ui/controls_v3.js');
const { resolveButtonTooltip, initGlobalTooltips, TOOLTIP_ID } = await import('../binaural-assets/js/ui/tooltip-manager.js');

test('1. resetAllSoundscapes keeps masterAtmosGain connected to masterGain even when masterGain started null', () => {
    state.audioCtx = createFakeAudioContext();
    state.masterGain = null;
    state.masterAtmosGain = null;
    state.beatsGain = null;
    state.activeSoundscapes = {};

    resetAllSoundscapes();

    assert.ok(state.masterGain, 'masterGain must be created');
    assert.ok(state.masterAtmosGain, 'masterAtmosGain must be created');
    assert.ok(
        state.masterAtmosGain.connections.includes(state.masterGain),
        'masterAtmosGain must connect directly to masterGain instead of being orphaned'
    );
});

test('2. applyComboPreset synchronously unlocks audio, activates soundscapes in state, and engages timer UI', async () => {
    localStorage.clear();
    state.audioCtx = createFakeAudioContext();
    state.audioCtx.state = 'suspended';
    state.masterGain = null;
    state.masterAtmosGain = null;
    state.beatsGain = null;
    state.isPlaying = false;
    state.activeComboPreset = null;
    state.activePresetType = null;
    state.soundscapeSettings = {};

    if (typeof globalThis.requestAnimationFrame === 'undefined') {
        globalThis.requestAnimationFrame = () => 0;
    }

    const fakeBaseSlider = { value: '200' };
    const fakeBeatSlider = { value: '10' };
    const fakeAtmosSlider = { value: '0.8' };
    const fakeAtmosValue = { textContent: '' };
    const fakeDuration = { value: '15' };
    const fakeTimerDisplay = {
        textContent: '00:00',
        style: { opacity: '1' },
        classList: { add: () => {}, remove: () => {} }
    };
    const fakeTimerRing = {
        style: { opacity: '0' },
        classList: { add: () => {}, remove: () => {} }
    };

    els.baseSlider = fakeBaseSlider;
    els.beatSlider = fakeBeatSlider;
    els.atmosMasterSlider = fakeAtmosSlider;
    els.atmosMasterValue = fakeAtmosValue;
    els.sessionDuration = fakeDuration;
    els.timerDisplay = fakeTimerDisplay;
    els.timerRing = fakeTimerRing;
    els.presetButtons = [];

    const prevGetEl = document.getElementById;
    const prevSetVis = globalThis.window.setVisualMode;
    globalThis.window.setVisualMode = () => {};
    document.getElementById = (id) => {
        if (id === 'soundscapeContainer') return null; // Simulates unrendered container case
        return null;
    };

    try {
        const ok = await applyComboPreset('lofi-rain', null);
        assert.equal(ok, true);
        assert.equal(state.activeComboPreset, 'lofi-rain');
        assert.equal(state.isPlaying, true, 'Combo preset must start audio engine');
        assert.equal(state.audioCtx.state, 'running', 'Combo preset must resume suspended AudioContext');
        assert.ok(state.soundscapeSettings.rain?.vol > 0, 'Combo soundscape rain volume must be engaged in state');
        assert.equal(fakeBaseSlider.value, 120);
        assert.equal(fakeBeatSlider.value, 10);
        assert.equal(fakeAtmosSlider.value, 0.6);
        assert.equal(fakeTimerRing.style.opacity, '1', 'Timer ring should illuminate when combo starts');
        assert.equal(fakeTimerDisplay.style.opacity, '1', 'Timer readout must stay visible');
        await new Promise((r) => setTimeout(r, 80));
    } finally {
        stopSession();
        stopAudio(true);
        document.getElementById = prevGetEl;
        if (prevSetVis === undefined) delete globalThis.window.setVisualMode;
        else globalThis.window.setVisualMode = prevSetVis;
        syncAllButtons();
    }
});

test('3. Top menu is organized into 4 groups, timer is never hidden with opacity-0, and button audit issues are resolved', () => {
    const cwd = process.cwd();
    const html = fs.readFileSync(path.join(cwd, 'mindwave.html'), 'utf8');
    const ctrl = fs.readFileSync(path.join(cwd, 'binaural-assets/js/ui/controls_v3.js'), 'utf8');
    const pwaJs = fs.readFileSync(path.join(cwd, 'binaural-assets/js/utils/pwa-install.js'), 'utf8');
    const complianceJs = fs.readFileSync(path.join(cwd, 'binaural-assets/js/compliance.js'), 'utf8');

    // Top menu organization
    for (const grp of ['ai-wellness', 'focus-team', 'create-share', 'studio']) {
        assert.ok(html.includes(`data-menu-group="${grp}"`), `Top bar must include organized group "${grp}"`);
    }

    // Timer contrast & visibility
    const timerLine = html.split('\n').find((l) => l.includes('id="timerDisplay"'));
    assert.ok(timerLine, 'timerDisplay element must exist');
    assert.equal(timerLine.includes('opacity-0'), false, 'timerDisplay must never be hidden with opacity-0');
    assert.equal(ctrl.includes("els.timerDisplay.style.opacity = '0'"), false, 'hideTimerUI must keep timerDisplay visible');

    // Duplicate play listener removed & recursion-safe proxies
    const playLine = html.split('\n').find((l) => l.includes('id="playBtn"'));
    assert.equal(playLine.includes('onclick='), false, 'playBtn must not duplicate click listener with inline onclick');
    assert.ok(html.includes('window.showInfoModal !== proxyShowInfoModal'), 'Inline proxies must guard against self-recursion');

    // Hidden install button until beforeinstallprompt + compliant disclaimer sync
    assert.equal(pwaJs.includes("dockInstallBtn.classList.remove('hidden');\n        dockInstallBtn.addEventListener"), false, 'installBtn must stay hidden until beforeinstallprompt fires');
    assert.ok(complianceJs.includes('state.disclaimerAccepted = true'), 'Returning compliant users must sync state.disclaimerAccepted');
});

test('4. resolveButtonTooltip provides non-empty Title and Description for EVERY button in mindwave.html', () => {
    const cwd = process.cwd();
    const html = fs.readFileSync(path.join(cwd, 'mindwave.html'), 'utf8');
    const buttonMatches = [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)];

    assert.ok(buttonMatches.length > 400, 'Expected full set of MindWave buttons');

    for (const m of buttonMatches) {
        const attrs = m[1];
        const innerHtml = m[2];
        const getAttr = (name) => {
            const rx = new RegExp(`\\b${name}="([^"]*)"`, 'i');
            const found = attrs.match(rx);
            return found ? found[1] : null;
        };

        const mockEl = {
            id: getAttr('id') || '',
            textContent: innerHtml,
            getAttribute: (name) => getAttr(name)
        };

        const tip = resolveButtonTooltip(mockEl);
        assert.ok(tip, `Expected tooltip object for button ${mockEl.id || innerHtml.slice(0, 30)}`);
        assert.ok(tip.title && tip.title.trim().length > 0, `Missing tooltip title for button id="${mockEl.id}"`);
        assert.ok(tip.description && tip.description.trim().length > 0, `Missing tooltip description for button id="${mockEl.id}"`);
    }

    // Also verify initGlobalTooltips binds cleanly once
    const listeners = {};
    const children = [];
    const fakeTitleNode = { className: 'mw-tooltip-title', textContent: '' };
    const fakeDescNode = { className: 'mw-tooltip-desc', textContent: '' };
    const fakeTipEl = {
        id: '',
        style: {},
        classList: { add: () => {}, remove: () => {} },
        setAttribute: () => {},
        appendChild: (c) => children.push(c),
        querySelector: (sel) => (sel === '.mw-tooltip-title' ? fakeTitleNode : sel === '.mw-tooltip-desc' ? fakeDescNode : null)
    };
    const fakeDoc = {
        _mwTooltipsBound: false,
        body: { appendChild: () => {} },
        getElementById: (id) => (id === TOOLTIP_ID ? null : null),
        createElement: () => fakeTipEl,
        addEventListener: (ev, fn) => { listeners[ev] = fn; }
    };
    initGlobalTooltips(fakeDoc);
    assert.equal(typeof listeners.pointerover, 'function');
    assert.equal(typeof listeners.focusin, 'function');
});
