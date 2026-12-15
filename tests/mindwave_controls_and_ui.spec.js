import './setup_mock.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Ensure browser-like AudioContext exists before importing engine.js
function createFakeAudioContext() {
    const makeParam = (initVal = 1) => {
        const param = {
            value: initVal,
            cancelCalls: 0,
            targetCalls: [],
            cancelScheduledValues: () => { param.cancelCalls += 1; },
            setValueAtTime: (v) => { param.value = v; },
            linearRampToValueAtTime: (v) => { param.value = v; },
            setTargetAtTime: (v, t, tc) => {
                param.targetCalls.push({ v, t, tc });
                param.value = v;
            }
        };
        return param;
    };

    const makeGainNode = () => ({
        gain: makeParam(1),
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
        createStereoPanner: () => ({
            pan: makeParam(0),
            connections: [],
            connect(d) { this.connections.push(d); return d; },
            disconnect() { this.connections = []; }
        }),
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
            frequency: makeParam(200),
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
const { resetAllSoundscapes, startAudio, stopAudio, isAudioPlaying, handleCrossTabAudioStarted } = await import('../binaural-assets/js/audio/engine.js');
const { stopSession } = await import('../binaural-assets/js/audio/session-timer.js');
const { applyComboPreset, syncAllButtons, handleExternalAudioStop } = await import('../binaural-assets/js/ui/controls_v3.js');
const { applyPromoAccessUnlock } = await import('../binaural-assets/js/ui/pricing-3tier.js');
const { resolveButtonTooltip, initGlobalTooltips, TOOLTIP_ID } = await import('../binaural-assets/js/ui/tooltip-manager.js');
const { INTERACTIVE_CURSOR_SELECTOR, TEXT_INPUT_CURSOR_SELECTOR, buildCursorCss } = await import('../binaural-assets/js/ui/cursor.js');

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
    globalThis.window.setVisualMode = () => {};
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

test('5. Custom cursor CSS covers Theme Gallery cards and all interactive elements without OS hand pointer leaks', () => {
    const cwd = process.cwd();
    const css = buildCursorCss('url("normal") 16 16, auto', 'url("hover") 11 11, auto');

    for (const requiredSel of [
        '.theme-card',
        '.theme-card *',
        '.mw-slider::-webkit-slider-thumb',
        'input[type="range"]::-webkit-slider-thumb',
        '.tab-pill',
        '.preset-btn',
        '.tutorial-step',
        '.pricing-card',
        '.gallery-item',
        '.intent-card',
        '[style*="cursor: pointer"]'
    ]) {
        assert.ok(INTERACTIVE_CURSOR_SELECTOR.includes(requiredSel), `Interactive cursor selector must cover "${requiredSel}"`);
    }

    assert.ok(TEXT_INPUT_CURSOR_SELECTOR.includes('textarea'));
    assert.ok(TEXT_INPUT_CURSOR_SELECTOR.includes('.editable-value'));
    assert.ok(css.includes('cursor: text !important'), 'Text inputs must keep text I-beam cursor');
    assert.ok(css.includes('#dockResizeHandle { cursor: ns-resize !important; }'));
    assert.ok(css.includes('.panel-resize-handle { cursor: ew-resize !important; }'));

    const intentSurvey = fs.readFileSync(path.join(cwd, 'binaural-assets/js/ui/intent-survey.js'), 'utf8');
    assert.equal(intentSurvey.includes('cursor: pointer !important'), false, 'intent-survey.js must not override custom cursor with cursor: pointer !important');

    const ctrl = fs.readFileSync(path.join(cwd, 'binaural-assets/js/ui/controls_v3.js'), 'utf8');
    assert.ok(ctrl.includes("card.setAttribute('role', 'button')"), 'Theme cards must include role=button for custom cursor & a11y');
    assert.ok(ctrl.includes("card.setAttribute('data-tooltip-title'"), 'Theme cards must expose tooltip title');
});

test('6. /mindwave routes map cleanly across Netlify, Vite, and React fallback, and left sidebar shows MindWave label under logo', () => {
    const cwd = process.cwd();
    const toml = fs.readFileSync(path.join(cwd, 'netlify.toml'), 'utf8');
    const pubRedir = fs.readFileSync(path.join(cwd, 'public/_redirects'), 'utf8');
    const distRedir = fs.readFileSync(path.join(cwd, 'dist/_redirects'), 'utf8');
    const viteCfg = fs.readFileSync(path.join(cwd, 'vite.config.js'), 'utf8');
    const routesJsx = fs.readFileSync(path.join(cwd, 'src/Routes.jsx'), 'utf8');
    const html = fs.readFileSync(path.join(cwd, 'mindwave.html'), 'utf8');

    assert.match(toml, /from = "\/mindwave"\s+to = "\/mindwave\.html"\s+status = 200/);
    assert.match(toml, /from = "\/mindwave\/"\s+to = "\/mindwave"\s+status = 301/);
    assert.ok(pubRedir.includes('/mindwave /mindwave.html 200'));
    assert.ok(distRedir.includes('/mindwave /mindwave.html 200'));
    assert.ok(viteCfg.includes("if (urlPath === '/mindwave')"));
    assert.ok(routesJsx.includes('<Route path="/mindwave" element={<MindWaveRedirect />} />'));
    assert.ok(routesJsx.includes('<Route path="/mindwave.html" element={<MindWaveRedirect />} />'));

    const logoIdx = html.indexOf('src="./mindwave-logo.png"');
    const titleIdx = html.indexOf('id="mindwaveBrandTitle"');
    assert.ok(logoIdx !== -1 && titleIdx !== -1, 'Left sidebar logo and MindWave title must exist');
    assert.ok(titleIdx > logoIdx && titleIdx - logoIdx < 300, 'MindWave title must appear directly under the sidebar logo');
    assert.ok(html.includes('>MindWave</span>'));
});

test('7. Cross-tab audio-started yield immediately stops audio & soundscapes and resets all play/pause buttons to Play', () => {
    const makeClassList = (initial = []) => {
        const set = new Set(initial);
        return {
            add: (...cls) => cls.forEach((c) => set.add(c)),
            remove: (...cls) => cls.forEach((c) => set.delete(c)),
            toggle: (c, force) => {
                if (force === undefined) {
                    if (set.has(c)) { set.delete(c); return false; }
                    set.add(c); return true;
                }
                if (force) set.add(c);
                else set.delete(c);
                return !!force;
            },
            contains: (c) => set.has(c),
        };
    };
    const makeBtn = (playing = true) => ({
        classList: makeClassList(playing ? ['playing'] : []),
        style: { boxShadow: playing ? '0 0 20px var(--accent-glow)' : '' },
    });
    const makeIcon = (hidden = false) => ({
        classList: makeClassList(hidden ? ['hidden'] : []),
    });

    const savedEls = {
        audioPlayBtn: els.audioPlayBtn,
        audioPlayIcon: els.audioPlayIcon,
        audioPauseIcon: els.audioPauseIcon,
        visualPlayBtn: els.visualPlayBtn,
        visualPlayIcon: els.visualPlayIcon,
        visualPauseIcon: els.visualPauseIcon,
        playBtn: els.playBtn,
        playIcon: els.playIcon,
        pauseIcon: els.pauseIcon,
        mobilePlayBtn: els.mobilePlayBtn,
        mobilePlayIcon: els.mobilePlayIcon,
        mobilePauseIcon: els.mobilePauseIcon,
        recordBtn: els.recordBtn,
        statusIndicator: els.statusIndicator,
        appOverlay: els.appOverlay,
        presetButtons: els.presetButtons,
    };
    const prevDispatchEvent = globalThis.window.dispatchEvent;

    // Put UI controls in active PAUSE-visible state
    els.audioPlayBtn = makeBtn(true);
    els.audioPlayIcon = makeIcon(true);
    els.audioPauseIcon = makeIcon(false);
    els.visualPlayBtn = makeBtn(true);
    els.visualPlayIcon = makeIcon(true);
    els.visualPauseIcon = makeIcon(false);
    els.playBtn = makeBtn(true);
    els.playIcon = makeIcon(true);
    els.pauseIcon = makeIcon(false);
    els.mobilePlayBtn = makeBtn(true);
    els.mobilePlayIcon = makeIcon(true);
    els.mobilePauseIcon = makeIcon(false);
    els.recordBtn = { disabled: false };
    els.statusIndicator = { classList: makeClassList(['bg-teal-400', 'animate-pulse']) };
    els.appOverlay = { classList: makeClassList([]) };
    els.presetButtons = [];

    const dispatched = [];
    globalThis.window.dispatchEvent = (evt) => {
        dispatched.push(evt?.type);
        if (evt?.type === 'mindwave:external-audio-stop') {
            handleExternalAudioStop();
        }
        return true;
    };

    try {
        state.audioCtx = createFakeAudioContext();
        state.isPlaying = true;
        state.isStopping = false;
        state.isAudioStopping = false;
        state.activePresetType = 'focus';
        state.activeComboPreset = 'lofi-rain';
        state.activeSoundscapes = {
            rain: {
                gainNode: { gain: { value: 0.4, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {} }, disconnect() {} },
                sourceNode: { stop() {}, disconnect() {} },
            },
        };
        assert.equal(isAudioPlaying(), true);

        handleCrossTabAudioStarted();

        assert.equal(state.isPlaying, false, 'state.isPlaying must be cleared synchronously');
        assert.equal(isAudioPlaying(), false, 'isAudioPlaying() must return false synchronously even if soundscapes were active');
        assert.equal(Object.keys(state.activeSoundscapes).length, 0, 'immediate cross-tab yield must remove activeSoundscapes synchronously');
        assert.ok(dispatched.includes('mindwave:external-audio-stop'), 'must emit mindwave:external-audio-stop event');

        assert.equal(els.audioPlayIcon.classList.contains('hidden'), false, 'Audio Play icon must be visible after yield');
        assert.equal(els.audioPauseIcon.classList.contains('hidden'), true, 'Audio Pause icon must be hidden after yield');
        assert.equal(els.audioPlayBtn.classList.contains('playing'), false, 'Audio button must lose .playing class');

        assert.equal(els.visualPlayIcon.classList.contains('hidden'), false, 'Visual Play icon must be visible after yield');
        assert.equal(els.visualPauseIcon.classList.contains('hidden'), true, 'Visual Pause icon must be hidden after yield');
        assert.equal(els.visualPlayBtn.classList.contains('playing'), false, 'Visual button must lose .playing class');

        assert.equal(els.playIcon.classList.contains('hidden'), false, 'Main Play icon must be visible after yield');
        assert.equal(els.pauseIcon.classList.contains('hidden'), true, 'Main Pause icon must be hidden after yield');
        assert.equal(els.playBtn.classList.contains('playing'), false, 'Main Play button must lose .playing class');

        assert.equal(els.mobilePlayIcon.classList.contains('hidden'), false, 'Mobile Play icon must be visible after yield');
        assert.equal(els.mobilePauseIcon.classList.contains('hidden'), true, 'Mobile Pause icon must be hidden after yield');
        assert.equal(els.mobilePlayBtn.classList.contains('playing'), false, 'Mobile Play button must lose .playing class');

        assert.equal(state.activePresetType, null, 'activePresetType must clear on cross-tab yield');
        assert.equal(state.activeComboPreset, null, 'activeComboPreset must clear on cross-tab yield');
    } finally {
        stopSession();
        stopAudio(true);
        globalThis.window.dispatchEvent = prevDispatchEvent;
        Object.assign(els, savedEls);
    }
});

test('8. YOGANANDA promo unlocks Nirvana in-place without reload, and top menu preserves organized layout', () => {
    const cwd = process.cwd();
    const pricingJs = fs.readFileSync(path.join(cwd, 'binaural-assets/js/ui/pricing-3tier.js'), 'utf8');
    const html = fs.readFileSync(path.join(cwd, 'mindwave.html'), 'utf8');
    const css = fs.readFileSync(path.join(cwd, 'binaural-assets/css/style.css'), 'utf8');

    assert.equal(pricingJs.includes('window.location.reload'), false, 'pricing-3tier.js must not reload page after promo unlock');
    assert.equal(pricingJs.includes('replaceChild(tempModal'), false, 'showPricingModal must update in place without tearing down coupon input');
    assert.equal(pricingJs.includes('id="couponInputCont" class="hidden'), false, 'couponInputCont must not mix hidden class with inline flex display');
    assert.ok(pricingJs.includes("e.key === 'Enter'"), 'couponCodeInput should submit cleanly on Enter without form reload');

    assert.ok(html.includes('id="topHeader"'), 'header must expose id="topHeader" for resize-panels centering');
    assert.equal(html.includes('top-menu-label hidden xl:inline'), false, 'top-menu-label must not depend on uncompiled xl:inline');
    assert.ok(html.includes("window.location.hostname !== 'localhost'"), 'SW registration must skip localhost dev server');
    assert.ok(css.includes('#topControlBar .top-menu-group') && css.includes('flex-shrink: 0;'), 'style.css must keep top menu groups on a single row');
    assert.ok(css.includes('#topControlBar.control-bar-medium .top-menu-label'), 'style.css must adaptively hide labels when sidebars narrow the center gap');

    const prevDispatchEvent = globalThis.window.dispatchEvent;
    const prevTier = state.userTier;
    const prevLifetime = state.isLifetime;
    const prevMock = globalThis.window.__MOCK_PREMIUM;
    const events = [];
    globalThis.window.dispatchEvent = (evt) => {
        events.push(evt?.type);
        return true;
    };

    try {
        const res = applyPromoAccessUnlock('yogananda');
        assert.deepEqual(res, { tier: 'nirvana', isLifetime: false, code: 'YOGANANDA' });
        assert.equal(localStorage.getItem('mindwave_premium'), 'true');
        assert.equal(localStorage.getItem('mindwave_premium_unlocked'), 'true');
        assert.equal(localStorage.getItem('mindwave_tier'), 'nirvana');
        assert.equal(localStorage.getItem('mindwave_special_tier'), 'Yogananda');
        assert.equal(state.userTier, 'nirvana');
        assert.ok(events.includes('mindwave:tier-updated'), 'applyPromoAccessUnlock must notify live UI listeners');
    } finally {
        localStorage.removeItem('mindwave_premium');
        localStorage.removeItem('mindwave_premium_unlocked');
        localStorage.removeItem('mindwave_tier');
        localStorage.removeItem('mindwave_special_tier');
        state.userTier = prevTier;
        state.isLifetime = prevLifetime;
        globalThis.window.__MOCK_PREMIUM = prevMock;
        globalThis.window.dispatchEvent = prevDispatchEvent;
    }
});

test('9. Core audio sliders cancel active ramps, sync state/nodes, route ambientSynth through masterGain, and round-trip prefs', async () => {
    const engine = await import('../binaural-assets/js/audio/engine.js');
    const { ambientSynth } = await import('../binaural-assets/js/audio/ambient-synth.js');
    const { loadUserPreferences } = await import('../binaural-assets/js/services/persistence.js');
    const { storyState, setStoryVolume, setStoryMasterScale } = await import('../binaural-assets/js/content/stories.js');

    const savedEls = { ...els };
    const savedState = {
        audioCtx: state.audioCtx,
        isPlaying: state.isPlaying,
        masterGain: state.masterGain,
        beatsGain: state.beatsGain,
        masterAtmosGain: state.masterAtmosGain,
        masterPanner: state.masterPanner,
        oscLeft: state.oscLeft,
        oscRight: state.oscRight,
        binauralNode: state.binauralNode,
        audioMode: state.audioMode
    };

    try {
        els.masterVolSlider = { value: '0.8' };
        els.masterVolValue = { textContent: '', classList: { contains: () => false } };
        els.volSlider = { value: '0.5' };
        els.volValue = { textContent: '', classList: { contains: () => false } };
        els.atmosMasterSlider = { value: '0.6' };
        els.atmosMasterValue = { textContent: '', classList: { contains: () => false } };
        els.balanceSlider = { value: '0' };
        els.balanceValue = { textContent: '', classList: { contains: () => false } };
        els.baseSlider = { value: '200' };
        els.baseValue = { textContent: '', classList: { contains: () => false } };
        els.beatSlider = { value: '10' };
        els.beatValue = { textContent: '', classList: { contains: () => false } };

        const fakeCtx = createFakeAudioContext();
        state.audioCtx = fakeCtx;
        state.masterGain = null;
        state.beatsGain = null;
        state.masterAtmosGain = null;
        state.masterPanner = null;
        engine.ensureMasterAudioChain();

        // Simulate playing dual-oscillator fallback
        state.oscLeft = fakeCtx.createOscillator();
        state.oscRight = fakeCtx.createOscillator();
        state.binauralNode = null;
        state.isPlaying = true;

        // 1. Master Volume cancels active ramp, updates gain & state
        els.masterVolSlider.value = '0.35';
        engine.updateMasterVolume();
        assert.equal(state.masterVolume, 0.35);
        assert.ok(state.masterGain.gain.cancelCalls >= 1, 'updateMasterVolume must cancelScheduledValues before setTargetAtTime');
        assert.equal(state.masterGain.gain.value, 0.35);
        assert.equal(els.masterVolValue.textContent, '35%');

        // 2. Beats Volume & Atmos Master update state + gain + UI even when !isPlaying
        state.isPlaying = false;
        els.volSlider.value = '0.72';
        engine.updateBeatsVolume();
        assert.equal(state.binauralVolume, 0.72);
        assert.equal(state.beatsGain.gain.value, 0.72);
        assert.equal(els.volValue.textContent, '72%');

        els.atmosMasterSlider.value = '0.44';
        engine.updateAtmosMaster();
        assert.equal(state.atmosVolume, 0.44);
        assert.equal(state.masterAtmosGain.gain.value, 0.44);
        assert.equal(els.atmosMasterValue.textContent, '44%');

        // 3. L/R Balance updates stereo panner smoothly
        els.balanceSlider.value = '-0.5';
        engine.updateMasterBalance();
        assert.ok(state.masterPanner.pan.cancelCalls >= 1, 'updateMasterBalance must cancelScheduledValues');
        assert.equal(state.masterPanner.pan.value, -0.5);
        assert.equal(els.balanceValue.textContent, 'L 50');

        // 4. Base Pitch & Beat Freq respect audioMode on fallback oscillators
        state.audioMode = 'binaural';
        els.baseSlider.value = '432';
        els.beatSlider.value = '12.5';
        engine.updateFrequencies();
        assert.equal(state.baseFrequency, 432);
        assert.equal(state.beatFrequency, 12.5);
        assert.equal(state.oscLeft.frequency.value, 432);
        assert.equal(state.oscRight.frequency.value, 444.5);

        state.audioMode = 'isochronic';
        engine.updateFrequencies();
        assert.equal(state.oscRight.frequency.value, 432, 'isochronic fallback keeps carrier matched on right channel');

        // 5. ambientSynth routes into state.masterGain so Master Volume & L/R Balance govern ambient pad
        await ambientSynth.init(fakeCtx);
        assert.ok(ambientSynth.masterGain.connections.includes(state.masterGain), 'ambientSynth.masterGain must connect into state.masterGain');

        // 6. Story master scale multiplies without mutating track volume
        const prevAudioEl = storyState.audioElement;
        storyState.audioElement = { volume: 1 };
        try {
            setStoryVolume(0.8);
            setStoryMasterScale(0.25);
            assert.equal(storyState.volume, 0.8, 'master scaling must preserve user track volume');
            assert.ok(Math.abs(storyState.audioElement.volume - 0.2) < 1e-6, 'story audioElement volume must be volume * masterScale');
        } finally {
            storyState.audioElement = prevAudioEl;
            setStoryMasterScale(1.0);
        }

        // 7. Persistence deep-merges partial prefs without losing nested defaults
        localStorage.setItem('mindwave_prefs_v1', JSON.stringify({ volumes: { master: 0.42 } }));
        const loaded = loadUserPreferences();
        assert.equal(loaded.volumes.master, 0.42);
        assert.equal(loaded.volumes.binaural, 0.5);
        assert.equal(loaded.volumes.atmos, 0.3);
        localStorage.removeItem('mindwave_prefs_v1');
    } finally {
        ambientSynth.stop();
        Object.assign(state, savedState);
        Object.assign(els, savedEls);
    }
});

test('10. Codebase logic audit regressions: daily-limit, CSS slider hitbox, marketing-recorder syntax, and controls_v3 fixes', async () => {
    const cwd = process.cwd();
    const { DailyLimitService } = await import('../binaural-assets/js/services/daily-limit.js');

    // 1. DailyLimitService pro unlimited + safe JSON/integer parsing
    localStorage.setItem('mindwave_daily_usage', JSON.stringify({ date: new Date().toISOString().split('T')[0], seconds: 42 }));
    assert.equal(DailyLimitService.getUsage(), 42);
    assert.equal(DailyLimitService.increment(1, 'pro'), false, 'pro tier must never hit daily time limit');
    localStorage.removeItem('mindwave_daily_usage');

    // 2. Style CSS has full 24px slider hit zone + runnable track
    const css = fs.readFileSync(path.join(cwd, 'binaural-assets/css/style.css'), 'utf8');
    assert.ok(css.includes('height: 24px;'), '.mw-slider must use a 24px vertical hitbox');
    assert.ok(css.includes('.mw-slider::-webkit-slider-runnable-track'), '.mw-slider must style ::-webkit-slider-runnable-track');
    assert.ok(css.includes('[data-theme="light"] .mw-slider::-webkit-slider-runnable-track'), 'light theme slider track must stay visible');

    // 3. controls_v3.js logic audit regressions
    const controlsJs = fs.readFileSync(path.join(cwd, 'binaural-assets/js/ui/controls_v3.js'), 'utf8');
    assert.equal(controlsJs.includes('updateSoundscape(id, true,'), false, 'applyAIPreset must pass vol type string instead of boolean true');
    assert.equal(controlsJs.includes('updateSoundscape(id, preset.settings.soundscapes[id], false)'), false, 'applyCommunityPreset must pass vol type string');
    assert.equal(controlsJs.includes('masterBalanceSlider'), false, 'syncSliderDisplays must use els.balanceSlider instead of missing els.masterBalanceSlider');
    assert.equal(controlsJs.includes('Object.defineProperty(beatSlider'), false, 'controls_v3 must not intercept HTMLInputElement.prototype.value on beatSlider');
    assert.ok(controlsJs.includes("'dimmerValue': 'globalDimmerSlider'"), 'editable value badges must map dimmerValue');
    assert.ok(controlsJs.includes("'speedValue': 'visualSpeedSlider'"), 'editable value badges must map speedValue');
    assert.ok(controlsJs.includes('if (allSoundscapesOff && !state.isPlaying)'), 'muting soundscapes must not stop active binaural beat playback');

    // 4. marketing-recorder.js compiles without escaped template literal syntax errors
    const marketingJs = fs.readFileSync(path.join(cwd, 'binaural-assets/js/ui/marketing-recorder.js'), 'utf8');
    assert.equal(marketingJs.includes('\\`'), false, 'marketing-recorder.js must not contain escaped template backticks');
});

test('11. Top menu bar dynamically tracks sidebar state, avoids HUB overlap, switches all 5 width tiers, and resets below 1024px', async () => {
    const { updateTopBarWidth } = await import('../binaural-assets/js/ui/resize-panels.js');

    const makeClassList = (initial = []) => {
        const set = new Set(initial);
        return {
            add: (...cls) => cls.forEach(c => set.add(c)),
            remove: (...cls) => cls.forEach(c => set.delete(c)),
            contains: (c) => set.has(c)
        };
    };

    const topBar = {
        style: {},
        clientWidth: 0,
        scrollWidth: 0,
        classList: makeClassList()
    };
    const topHeader = { style: {} };
    const tapZone = { style: {} };
    const hubBackLink = { style: {}, offsetWidth: 70, classList: makeClassList() };
    const leftPanel = {
        style: { width: '320px' },
        offsetWidth: 320,
        classList: makeClassList(),
        // Simulate stale mid-transition rect to ensure target class state wins immediately
        getBoundingClientRect: () => ({ right: 320 })
    };
    const rightPanel = {
        style: { width: '320px' },
        offsetWidth: 320,
        classList: makeClassList(),
        getBoundingClientRect: () => ({ left: 800 })
    };

    const prevGetEl = globalThis.document.getElementById;
    const prevInnerWidth = globalThis.window.innerWidth;

    const elements = { topControlBar: topBar, topHeader, tapZone, hubBackLink, leftPanel, rightPanel };
    globalThis.document.getElementById = (id) => elements[id] || null;

    try {
        // 1. Wide screen with both sidebars closed -> Full mode (>=1100px available), standard 16px padding
        leftPanel.classList.add('-translate-x-full');
        rightPanel.classList.add('translate-x-full');
        globalThis.window.innerWidth = 1440;
        updateTopBarWidth();
        assert.equal(topHeader.style.left, '0px');
        assert.equal(topHeader.style.right, '0px');
        assert.equal(topHeader.style.paddingLeft, '16px');
        assert.equal(topBar.classList.contains('control-bar-medium'), false);
        assert.equal(topBar.classList.contains('control-bar-narrow'), false);
        assert.equal(topBar.classList.contains('control-bar-compact'), false);
        assert.equal(topBar.classList.contains('control-bar-wrap'), false);

        // 2. Immediately open both 320px sidebars on 1600px viewport -> gap=960, reserve HUB (70+24=94px), availableWidth=850 -> medium
        leftPanel.classList.remove('-translate-x-full');
        rightPanel.classList.remove('translate-x-full');
        globalThis.window.innerWidth = 1600;
        updateTopBarWidth();
        assert.equal(topHeader.style.left, '320px');
        assert.equal(topHeader.style.right, '320px');
        assert.equal(topHeader.style.paddingLeft, '94px');
        assert.equal(topBar.classList.contains('control-bar-medium'), true);

        // 3. Narrow tier (1360px with 320px left + 320px right -> gap=720, avail=610 -> narrow)
        globalThis.window.innerWidth = 1360;
        updateTopBarWidth();
        assert.equal(topBar.classList.contains('control-bar-narrow'), true);
        assert.equal(topBar.classList.contains('control-bar-compact'), false);

        // 4. Compact single-row tier (1200px with 320+320 -> gap=560, avail=450 -> compact, not wrapped)
        globalThis.window.innerWidth = 1200;
        updateTopBarWidth();
        assert.equal(topBar.classList.contains('control-bar-compact'), true);
        assert.equal(topBar.classList.contains('control-bar-wrap'), false);

        // 5. Wrapped compact tier (1060px with 320+320 -> gap=420, avail=310 -> compact + wrap)
        globalThis.window.innerWidth = 1060;
        updateTopBarWidth();
        assert.equal(topBar.classList.contains('control-bar-compact'), true);
        assert.equal(topBar.classList.contains('control-bar-wrap'), true);

        // 6. Idle-hidden sidebars yield 0px immediately even before CSS transition ends
        leftPanel.classList.add('idle-hidden');
        rightPanel.classList.add('idle-hidden');
        globalThis.window.innerWidth = 1440;
        updateTopBarWidth();
        assert.equal(topHeader.style.left, '0px');
        assert.equal(topHeader.style.right, '0px');
        assert.equal(topBar.classList.contains('control-bar-medium'), false);

        // 7. Mobile breakpoint (<1024px) clears inline styles and tier classes cleanly
        globalThis.window.innerWidth = 800;
        updateTopBarWidth();
        assert.equal(topHeader.style.left, '');
        assert.equal(topHeader.style.right, '');
        assert.equal(topHeader.style.paddingLeft, '');
        assert.equal(topBar.style.maxWidth, '');
        assert.equal(topBar.classList.contains('control-bar-compact'), false);
    } finally {
        globalThis.document.getElementById = prevGetEl;
        globalThis.window.innerWidth = prevInnerWidth;
    }
});

test('12. Snowflake visual supports switching to MindWave logo and preserves all snow options across rebuilds', async () => {
    const cwd = process.cwd();
    const html = fs.readFileSync(path.join(cwd, 'mindwave.html'), 'utf8');
    const controlsJs = fs.readFileSync(path.join(cwd, 'binaural-assets/js/ui/controls_v3.js'), 'utf8');
    const vizSrc = fs.readFileSync(path.join(cwd, 'binaural-assets/js/visuals/visualizer_v4.js'), 'utf8');

    // 1. UI controls exist in both sidebar and floating panels with tooltip metadata
    for (const id of ['snowflakeShapeCrystalBtn', 'snowflakeShapeLogoBtn', 'snowFloatingShapeCrystalBtn', 'snowFloatingShapeLogoBtn']) {
        assert.ok(html.includes(`id="${id}"`), `mindwave.html must expose #${id}`);
    }
    assert.ok(controlsJs.includes("window.setSnowflakeShape = updateAllSnowShapes"), 'controls_v3 must expose setSnowflakeShape');
    assert.ok(controlsJs.includes("localStorage.getItem('mindwave_snow_shape')"), 'controls_v3 must restore saved snow shape');

    // 2. Shader & texture contracts in visualizer_v4.js
    assert.ok(vizSrc.includes('createSnowflakeLogoTexture()'), 'visualizer_v4 must implement createSnowflakeLogoTexture');
    assert.ok(vizSrc.includes('tex.flipY = false'), 'MindWave logo texture must disable flipY so particles render upright');
    assert.ok(vizSrc.includes('/mindwave-logo-clean.png'), 'MindWave logo texture must load /mindwave-logo-clean.png');
    assert.ok(vizSrc.includes('uUseTextureColor'), 'Snowflake shader must support preserving texture RGB for logo mode');

    // 3. Runtime execution of Visualizer3D snow methods & state preservation across setSnowCount()
    const { Visualizer3D } = await import('../binaural-assets/js/visuals/visualizer_v4.js');
    const THREE = await import('../binaural-assets/js/vendor/three.module.js');

    const noop = () => {};
    const makeFakeCtx2d = () => ({
        clearRect: noop, save: noop, restore: noop, translate: noop, rotate: noop,
        beginPath: noop, moveTo: noop, lineTo: noop, quadraticCurveTo: noop,
        closePath: noop, stroke: noop, fill: noop, drawImage: noop
    });
    const prevCreateElement = globalThis.document.createElement;
    globalThis.document.createElement = (tag) => {
        if (tag === 'canvas') {
            return { width: 0, height: 0, getContext: () => makeFakeCtx2d() };
        }
        return prevCreateElement(tag);
    };

    try {
        const fakeViz = Object.create(Visualizer3D.prototype);
        fakeViz.textures = {};
        fakeViz.snowflakeGroup = new THREE.Group();
        fakeViz.snowflakeGroup.visible = true;
        fakeViz.snowCount = 200;
        fakeViz.snowSizeOverride = 0.3;
        fakeViz.snowSpinRate = 1.0;
        fakeViz.snowShape = 'snowflake';
        fakeViz.snowGlowAmount = 0.5;
        fakeViz.snowDriftMultiplier = 1.0;
        fakeViz.snowColorOverride = null;
        fakeViz.renderSingleFrame = noop;

        fakeViz.initSnowflake();
        assert.equal(fakeViz._snowData.material.uniforms.uUseTextureColor.value, 0.0);

        // Engage MindWave logo & customize every snowflake setting
        fakeViz.setSnowShape('logo');
        assert.equal(fakeViz.getSnowShape(), 'logo');
        assert.equal(fakeViz._snowData.material.uniforms.uUseTextureColor.value, 1.0);
        assert.equal(fakeViz._snowData.material.uniforms.uTexture.value, fakeViz.textures.snowflakeLogo);

        fakeViz.setSnowSize(0.1);
        fakeViz.setSnowSpinRate(0.0);
        fakeViz.setSnowDrift(0.0);
        fakeViz.setSnowGlow(0.92);
        fakeViz.setSnowColor('#ff44cc');

        assert.equal(fakeViz._snowData.material.uniforms.uSizeMultiplier.value, 0.1);
        assert.equal(fakeViz._snowData.material.uniforms.uSpinRate.value, 0.0);
        assert.equal(fakeViz.snowDriftMultiplier, 0.0);
        assert.equal(fakeViz._snowData.material.uniforms.uGlowAmount.value, 0.92);
        assert.equal(fakeViz._snowData.material.uniforms.uHasCustomColor.value, 1.0);

        // Rebuilding geometry via setSnowCount must preserve MindWave logo + all user settings
        fakeViz.setSnowCount(500);
        assert.equal(fakeViz._snowData.count, 500);
        assert.equal(fakeViz._snowData.material.uniforms.uUseTextureColor.value, 1.0);
        assert.equal(fakeViz._snowData.material.uniforms.uTexture.value, fakeViz.textures.snowflakeLogo);
        assert.equal(fakeViz._snowData.material.uniforms.uSizeMultiplier.value, 0.1);
        assert.equal(fakeViz._snowData.material.uniforms.uSpinRate.value, 0.0);
        assert.equal(fakeViz._snowData.material.uniforms.uGlowAmount.value, 0.92);
        assert.equal(fakeViz._snowData.material.uniforms.uHasCustomColor.value, 1.0);

        // Switch back to snowflake crystal and ensure settings stay active
        fakeViz.setSnowShape('snowflake');
        assert.equal(fakeViz.getSnowShape(), 'snowflake');
        assert.equal(fakeViz._snowData.material.uniforms.uUseTextureColor.value, 0.0);
        assert.equal(fakeViz._snowData.material.uniforms.uSizeMultiplier.value, 0.1);
    } finally {
        globalThis.document.createElement = prevCreateElement;
    }
});

test('13. Help Us Improve feedback validates visibly, delivers to /api/analytics + local backup, and is permitted in firestore.rules', async () => {
    const cwd = process.cwd();
    const feedbackJs = fs.readFileSync(path.join(cwd, 'binaural-assets/js/utils/feedback-survey.js'), 'utf8');
    const rules = fs.readFileSync(path.join(cwd, 'firestore.rules'), 'utf8');

    // 1. Form markup uses novalidate, #surveyFormError, and no broken hidden required input
    assert.ok(feedbackJs.includes('<form id="feedbackSurveyForm" novalidate'), 'feedback form must use novalidate for explicit visible errors');
    assert.ok(feedbackJs.includes('id="surveyFormError"'), 'feedback modal must render #surveyFormError banner');
    assert.equal(feedbackJs.includes('id="nps_score" required'), false, 'hidden #nps_score input must not use native HTML5 required attribute');

    // 2. Firestore rules permit bounded feedback creation with admin-only read/delete
    assert.ok(rules.includes('match /feedback/{docId}'), 'firestore.rules must include match /feedback/{docId}');
    assert.ok(rules.includes("request.resource.data.keys().hasAll(['experience', 'best_feature'])"), 'feedback rule must validate required fields');
    assert.ok(
        rules.includes('function isAdmin()') && rules.includes('bleonard@sentaient.com') && (rules.includes('allow read, delete: if isAdmin()') || rules.includes('allow read, delete: if request.auth != null')),
        'feedback rule must restrict read/delete to admin'
    );

    // 3. submitFeedback delivers POST /api/analytics (type user_feedback) + localStorage backup cleanly
    const { submitFeedback } = await import('../binaural-assets/js/utils/feedback-survey.js');
    const prevFetch = globalThis.fetch;
    const fetchCalls = [];
    globalThis.fetch = async (url, opts) => {
        fetchCalls.push({ url, opts });
        return { ok: true, status: 200 };
    };
    localStorage.removeItem('mindwave_feedback_submissions');

    try {
        const result = await submitFeedback({
            nps_score: '9',
            experience: 'very_helpful',
            best_feature: 'visualizer',
            favorite_visuals: 'MindWave snow + ocean',
            improvements: 'Keep refining audio sliders',
            trigger_type: 'manual'
        });

        assert.equal(result.deliveredToApi, true);
        assert.equal(result.savedLocally, true);
        assert.equal(fetchCalls.length, 1);
        assert.equal(fetchCalls[0].url, '/api/analytics');

        const parsedBody = JSON.parse(fetchCalls[0].opts.body);
        assert.equal(parsedBody.type, 'user_feedback');
        assert.equal(parsedBody.payload.appName, 'MindWave');
        assert.equal(parsedBody.payload.app, 'MindWave');
        assert.ok(String(parsedBody.payload.id || '').startsWith('mw_fb_'), 'feedback payload must include id');
        assert.equal(parsedBody.payload.rating, 5);
        assert.ok(String(parsedBody.payload.liked).includes('MindWave snow + ocean'));
        assert.equal(parsedBody.payload.suggestions, 'Keep refining audio sliders');
        assert.equal(parsedBody.payload.nps_score, 9);
        assert.equal(parsedBody.payload.experience, 'very_helpful');
        assert.equal(parsedBody.payload.best_feature, 'visualizer');

        const css = fs.readFileSync(path.join(cwd, 'binaural-assets/css/style.css'), 'utf8');
        assert.ok(css.includes('body #feedbackSurveyModal.survey-contrast-fix input'), 'style.css must style feedback modal text input dark');
        assert.ok(css.includes('body #feedbackSurveyModal input:-webkit-autofill'), 'style.css must override white browser autofill fill on feedback inputs');

        const adminJs = fs.readFileSync(path.join(cwd, 'src/pages/analytics/AdminAnalyticsDashboard.jsx'), 'utf8');
        assert.ok(adminJs.includes('const safeRating = Math.max('), 'AdminAnalyticsDashboard must clamp fb.rating safely');

        const savedList = JSON.parse(localStorage.getItem('mindwave_feedback_submissions') || '[]');
        assert.equal(savedList.length, 1);
        assert.equal(savedList[0].nps_score, 9);

        // NaN NPS sanitization check
        const resNan = await submitFeedback({ nps_score: NaN, experience: 'neutral', best_feature: 'binaural_beats' });
        assert.equal(resNan.savedLocally, true);
        const listAfterNan = JSON.parse(localStorage.getItem('mindwave_feedback_submissions') || '[]');
        assert.equal(listAfterNan[1].nps_score, null);
    } finally {
        globalThis.fetch = prevFetch;
        localStorage.removeItem('mindwave_feedback_submissions');
    }
});

test('14. Deep app audit fixes: Classical player URLs & IDs, GDPR export, Inquiry & Email forms, icons, and Firestore rules', async () => {
    const cwd = process.cwd();
    const html = fs.readFileSync(path.join(cwd, 'mindwave.html'), 'utf8');
    const classicalJs = fs.readFileSync(path.join(cwd, 'binaural-assets/js/content/classical.js'), 'utf8');
    const authJs = fs.readFileSync(path.join(cwd, 'binaural-assets/js/ui/auth-controller.js'), 'utf8');
    const inquiryJs = fs.readFileSync(path.join(cwd, 'binaural-assets/js/ui/inquiry-form.js'), 'utf8');
    const emailJs = fs.readFileSync(path.join(cwd, 'binaural-assets/js/ui/email-capture.js'), 'utf8');
    const engineJs = fs.readFileSync(path.join(cwd, 'binaural-assets/js/audio/engine.js'), 'utf8');
    const notifJs = fs.readFileSync(path.join(cwd, 'binaural-assets/js/services/notifications.js'), 'utf8');
    const rules = fs.readFileSync(path.join(cwd, 'firestore.rules'), 'utf8');

    // 1. Classical pieces point to real /binaural-assets/audio/classical/*.ogg assets and match mindwave.html IDs
    const { BUILTIN_CLASSICAL_PIECES } = await import('../binaural-assets/js/content/classical.js');
    assert.equal(BUILTIN_CLASSICAL_PIECES.length, 9);
    for (const p of BUILTIN_CLASSICAL_PIECES) {
        assert.ok(p.url.startsWith('/binaural-assets/audio/classical/'), `classical track ${p.id} must use /binaural-assets/audio/classical/`);
        assert.ok(fs.existsSync(path.join(cwd, p.url.slice(1))), `classical file ${p.url} must exist on disk`);
    }
    for (const id of ['classicalPlayerPanel', 'classicalPlayBtn', 'classicalTitle', 'classicalDuration', 'classicalProgressBar', 'classicalProgressContainer']) {
        assert.ok(html.includes(`id="${id}"`), `mindwave.html must contain #${id}`);
        assert.ok(classicalJs.includes(`'${id}'`), `classical.js must reference #${id}`);
    }

    // 2. Active ui/auth-controller.js binds #downloadDataBtn
    assert.ok(authJs.includes("document.getElementById('downloadDataBtn')"), 'ui/auth-controller.js must wire #downloadDataBtn');

    // 3. Group discount inquiry form validates cleanly & delivers POST /api/contact-inquiry + local backup
    assert.ok(inquiryJs.includes('<form id="inquiryForm" novalidate'), 'inquiryForm must use novalidate');
    assert.ok(inquiryJs.includes('id="inquiryFormError"'), 'inquiry modal must render #inquiryFormError');
    const { submitInquiry } = await import('../binaural-assets/js/ui/inquiry-form.js');
    const prevFetch = globalThis.fetch;
    const calls = [];
    globalThis.fetch = async (url, opts) => { calls.push({ url, opts }); return { ok: true, status: 200 }; };
    localStorage.removeItem('mindwave_inquiries');
    try {
        const res = await submitInquiry({ name: 'Ada', email: 'ada@example.com', organization: 'MindLab', group_size: '11-50', details: 'Team meditation' });
        assert.equal(res.deliveredToApi, true);
        assert.equal(res.savedLocally, true);
        assert.equal(calls.length, 1);
        assert.equal(calls[0].url, '/api/contact-inquiry');
        const body = JSON.parse(calls[0].opts.body);
        assert.equal(body.platform, 'MindWave');
        assert.equal(body.company, 'MindLab');
    } finally {
        globalThis.fetch = prevFetch;
        localStorage.removeItem('mindwave_inquiries');
    }

    // 4. Email capture form uses novalidate and visible invalid-email feedback
    assert.ok(emailJs.includes('<form id="emailCaptureForm" novalidate>'), 'emailCaptureForm must use novalidate');
    assert.ok(emailJs.includes("renderEmailCaptureAlert('Please enter a valid email address.'"), 'email capture must show visible error on invalid email');

    // 5. MediaSession & Notification icons use existing /binaural-assets/icons/*.png files
    assert.equal(engineJs.includes("'/icons/"), false, 'engine.js must not reference non-existent /icons/');
    assert.equal(notifJs.includes("'/icons/"), false, 'notifications.js must not reference non-existent /icons/');
    for (const sz of [96, 192, 512]) {
        assert.ok(fs.existsSync(path.join(cwd, `binaural-assets/icons/icon-${sz}x${sz}.png`)), `icon-${sz}x${sz}.png must exist`);
    }

    // 6. Firestore rules cover all MindWave collections
    for (const pattern of ['match /{document=**}', 'match /feedback/{docId}', 'match /inquiries/{docId}', 'match /email_subscribers/{docId}', 'match /registered_emails/{docId}', 'match /discount_usage/{docId}']) {
        assert.ok(rules.includes(pattern), `firestore.rules must include ${pattern}`);
    }
});

test('15. Blind-spot fixes: Sleep Stories play/stop & isDraft, analytics remote/local merge, visual intensity & modal autofill', async () => {
    const cwd = process.cwd();

    // 1. Sleep Stories: resolveStoryId, no ReferenceError: isDraft, and hardcoded .play-story-btn SVG toggle
    const prevDoc = globalThis.document;
    const prevAudio = globalThis.Audio;
    const prevRaf = globalThis.requestAnimationFrame;
    const prevHost = globalThis.window.location?.hostname;
    const prevPath = globalThis.window.location?.pathname;
    const prevSetVisualMode = globalThis.window.setVisualMode;

    const makeMockBtn = (onclickVal) => {
        const cardClasses = new Set(['story-card']);
        const mockCard = {
            classList: {
                add: (c) => cardClasses.add(c),
                remove: (c) => cardClasses.delete(c),
                contains: (c) => cardClasses.has(c)
            }
        };
        const attrs = { onclick: onclickVal };
        return {
            innerHTML: '<polygon points="5 3 19 12 5 21 5 3"></polygon>',
            getAttribute: (k) => attrs[k] || null,
            setAttribute: (k, v) => { attrs[k] = String(v); },
            closest: (sel) => (sel === '.story-card' ? mockCard : null),
            _card: mockCard
        };
    };

    const cosmicBtn = makeMockBtn("playMeditationStory('cosmic-voyage', this)");
    const otherBtn = makeMockBtn("playMeditationStory('rainforest-healing', this)");
    const stopStoryBtn = {
        classList: {
            _hidden: true,
            toggle: (cls, force) => { if (cls === 'hidden') stopStoryBtn.classList._hidden = Boolean(force); }
        }
    };
    const elementsById = { stopStoryBtn };

    globalThis.requestAnimationFrame = () => 0;
    globalThis.window.setVisualMode = () => {};
    globalThis.Audio = class MockAudio {
        constructor(src) { this.src = src; this.volume = 1; this.loop = false; }
        addEventListener() {}
        play() { return Promise.resolve(); }
        pause() {}
    };
    globalThis.document = {
        ...prevDoc,
        getElementById: (id) => elementsById[id] || prevDoc.getElementById?.(id) || null,
        querySelector: () => null,
        querySelectorAll: (sel) => {
            if (sel === '.story-card') return [cosmicBtn._card, otherBtn._card];
            if (sel === '.play-story-btn') return [cosmicBtn, otherBtn];
            return [];
        }
    };

    try {
        const storiesMod = await import('../binaural-assets/js/content/stories.js');
        assert.equal(storiesMod.resolveStoryId('cosmic-voyage'), 'story-cosmic-journey');

        const played = await storiesMod.playStory('cosmic-voyage', true);
        assert.equal(played, true, 'playStory should resolve without ReferenceError: isDraft');
        assert.equal(storiesMod.storyState.isPlaying, true);
        assert.ok(cosmicBtn.innerHTML.includes('<rect'), 'active hardcoded story button should switch to pause/stop icon');
        assert.equal(cosmicBtn._card.classList.contains('playing'), true);
        assert.ok(otherBtn.innerHTML.includes('<polygon'), 'inactive story button should stay play icon');

        storiesMod.stopStory();
        assert.equal(storiesMod.storyState.isPlaying, false);
        assert.ok(cosmicBtn.innerHTML.includes('<polygon'), 'stopStory should restore play icon');
        assert.equal(cosmicBtn._card.classList.contains('playing'), false);
    } finally {
        stopAudio(true);
        globalThis.window.setVisualMode = prevSetVisualMode;
        globalThis.document = prevDoc;
        globalThis.Audio = prevAudio;
        globalThis.requestAnimationFrame = prevRaf;
    }

    // 2. ComprehensiveAnalytics: merge mindwave_feedback_submissions + remote Supabase feedback even when sessions=[]
    const prevFetch = globalThis.fetch;
    localStorage.setItem('sentaient_analytics_feedback', JSON.stringify([
        { id: 'fb_1', app: 'Global', rating: 4, liked: '3D worlds', suggestions: '', timestamp: '2026-12-10T10:00:00.000Z' }
    ]));
    localStorage.setItem('mindwave_feedback_submissions', JSON.stringify([
        { id: 'mw_fb_1', app: 'MindWave', rating: 'not-a-number', favorite: 'Snow logo', improvements: 'None', submittedAt: '2026-12-11T10:00:00.000Z' },
        { id: 'fb_1', app: 'MindWave', rating: 4, liked: '3D worlds', suggestions: '', timestamp: '2026-12-10T10:00:00.000Z' }
    ]));

    try {
        const { analytics } = await import('../src/services/ComprehensiveAnalytics.js');
        const localAgg = analytics.getAllAnalyticsData();
        assert.equal(localAgg.feedback.length, 2, 'should merge local MindWave and core feedback without duplicating fb_1');
        assert.equal(localAgg.kpis.totalFeedback, 2);
        assert.equal(Number.isNaN(Number(localAgg.kpis.csatScore)), false, 'csatScore must never be NaN');

        if (globalThis.window.location) {
            globalThis.window.location.hostname = 'sentaient.com';
            globalThis.window.location.pathname = '/admin/analytics';
        }
        globalThis.fetch = async () => ({
            ok: true,
            status: 200,
            json: async () => ({
                source: 'supabase',
                sessions: [],
                feedback: [
                    { id: 'fb_remote_1', app: 'MindWave', rating: 5, liked: 'Preset combos', suggestions: 'Keep going', timestamp: '2026-12-12T08:00:00.000Z' }
                ],
                errors: [],
                kpis: { totalSessions: 0, totalFeedback: 1, csatScore: '5.0' }
            })
        });

        const remoteMerged = await analytics.fetchRemoteAnalyticsData();
        assert.equal(remoteMerged.dataSource, 'supabase', 'must accept Supabase payload when feedback exists even if sessions=[]');
        assert.equal(remoteMerged.feedback.length, 3, 'must preserve both Supabase remote feedback and local-only MindWave feedback');
        assert.equal(remoteMerged.kpis.totalFeedback, 3);
    } finally {
        globalThis.fetch = prevFetch;
        if (globalThis.window.location) {
            if (prevHost !== undefined) globalThis.window.location.hostname = prevHost;
            if (prevPath !== undefined) globalThis.window.location.pathname = prevPath;
        }
        localStorage.removeItem('sentaient_analytics_feedback');
        localStorage.removeItem('mindwave_feedback_submissions');
    }

    // 3. Visual intensity handler & controls_v3 global brightness bindings
    const controlsJs = fs.readFileSync(path.join(cwd, 'binaural-assets/js/ui/controls_v3.js'), 'utf8');
    const mainJs = fs.readFileSync(path.join(cwd, 'binaural-assets/js/main_vFINAL.js'), 'utf8');
    assert.ok(controlsJs.includes('setVisualBrightness:'), 'controls_v3.js must expose setVisualBrightness on window.controls');
    assert.ok(controlsJs.includes('window.setVisualIntensity = setVisualBrightness'), 'controls_v3.js must bind window.setVisualIntensity');

    const matchIntensity = mainJs.match(/window\.updateVisualIntensity\s*=\s*(\([^)]*\)\s*=>\s*\{[\s\S]*?\n\});/);
    assert.ok(matchIntensity, 'main_vFINAL.js must define window.updateVisualIntensity');

    let brightnessReceived = null;
    const mockLabel = { textContent: '' };
    const prevDocIntensity = globalThis.document;
    const prevControls = globalThis.window.controls;
    globalThis.document = { ...prevDocIntensity, getElementById: (id) => (id === 'flowIntensityVal' ? mockLabel : null) };
    globalThis.window.controls = { setVisualBrightness: (val) => { brightnessReceived = val; } };
    try {
        const fn = new Function('window', 'document', `return (${matchIntensity[1]});`)(globalThis.window, globalThis.document);
        fn('1.5', 'flowIntensityVal');
        assert.equal(mockLabel.textContent, '150%');
        assert.equal(brightnessReceived, 1.5);
    } finally {
        globalThis.document = prevDocIntensity;
        globalThis.window.controls = prevControls;
    }

    // 4. Autofill dark override covers all dark MindWave modals
    const css = fs.readFileSync(path.join(cwd, 'binaural-assets/css/style.css'), 'utf8');
    for (const modalId of ['#feedbackSurveyModal', '#inquiryModal', '#authModal', '#emailCaptureModal', '#saveModal', '#leantimeAuthModal', '#aiSettingsModal', '#profileModal']) {
        assert.ok(css.includes(`${modalId} input:-webkit-autofill`), `style.css must include dark autofill override for ${modalId}`);
    }
});

test('16. Anti-autofill root-cause fix: zero formless password inputs, hardened non-auth fields, and CSS hooks', async () => {
    const cwd = process.cwd();
    const html = fs.readFileSync(path.join(cwd, 'mindwave.html'), 'utf8');
    const css = fs.readFileSync(path.join(cwd, 'binaural-assets/css/style.css'), 'utf8');
    const controlsJs = fs.readFileSync(path.join(cwd, 'binaural-assets/js/ui/controls_v3.js'), 'utf8');

    // 1. Only #authPassword may use type="password" (no formless password fields anywhere else in mindwave.html)
    const passwordInputs = [...html.matchAll(/<input\b[^>]*type=["']password["'][^>]*>/gi)].map(m => m[0]);
    assert.equal(passwordInputs.length, 1, 'mindwave.html must only have one type="password" input (#authPassword)');
    assert.ok(passwordInputs[0].includes('id="authPassword"'), 'the sole password input must be #authPassword');
    assert.ok(passwordInputs[0].includes('autocomplete="current-password"'), '#authPassword must specify autocomplete="current-password"');

    // #leantimeApiKey and #aiGeminiKey must be inside named forms using masked text inputs instead of type="password"
    const authEmailTag = html.match(/<input\b[^>]*id="authEmail"[^>]*>/i)?.[0] || '';
    assert.ok(authEmailTag.includes('autocomplete="username"'), '#authEmail must specify autocomplete="username"');

    for (const secretCheck of [
        { formId: 'leantimeAuthForm', inputId: 'leantimeApiKey' },
        { formId: 'aiSettingsForm', inputId: 'aiGeminiKey' }
    ]) {
        const formMatch = html.match(new RegExp(`<form[^>]*id="${secretCheck.formId}"[^>]*>[\\s\\S]*?<\\/form>`, 'i'));
        assert.ok(formMatch, `mindwave.html must wrap #${secretCheck.inputId} in #${secretCheck.formId}`);
        const tag = formMatch[0].match(new RegExp(`<input\\b[^>]*id="${secretCheck.inputId}"[^>]*>`, 'i'))?.[0] || '';
        assert.ok(tag.includes('type="text"'), `#${secretCheck.inputId} must not use type="password"`);
        assert.ok(tag.includes('mw-masked-secret'), `#${secretCheck.inputId} must use mw-masked-secret masking class`);
        assert.ok(tag.includes('autocomplete="off"'), `#${secretCheck.inputId} must set autocomplete="off"`);
    }

    // 2. Hardened non-credential text/search inputs
    for (const id of ['matrixTextInput', 'cyberTextInput', 'aiGoalInput', 'aiChatInput', 'saveNameInput']) {
        const tag = html.match(new RegExp(`<input\\b[^>]*id="${id}"[^>]*>`, 'i'))?.[0] || '';
        assert.ok(tag, `mindwave.html must contain #${id}`);
        for (const attr of ['readonly', 'autocomplete="off"', 'data-lpignore="true"', 'data-1p-ignore="true"', 'data-bwignore="true"', 'data-form-type="other"']) {
            assert.ok(tag.includes(attr), `#${id} must include ${attr}`);
        }
    }
    assert.ok(/<form\b[^>]*>\s*<input\b[^>]*id="matrixTextInput"/i.test(html), '#matrixTextInput must be isolated in its own form');
    assert.ok(/<form\b[^>]*>\s*<input\b[^>]*id="cyberTextInput"/i.test(html), '#cyberTextInput must be isolated in its own form');
    assert.ok(/<form\b[^>]*>\s*<input\b[^>]*id="saveNameInput"/i.test(html), '#saveNameInput must be isolated in its own form');

    // 3. CSS & JS hooks
    assert.ok(css.includes('.mw-masked-secret'), 'style.css must define .mw-masked-secret');
    assert.ok(css.includes('@keyframes mwAutofillStart'), 'style.css must define @keyframes mwAutofillStart');
    assert.ok(controlsJs.includes("document.getElementById('cyberTextInput')"), 'controls_v3.js must guard #cyberTextInput');
});

test('17. Mouse-wheel slider opt-in (off by default), reorganized top bar + dropdown, right quick strip, and user context adaptation', async () => {
    const cwd = process.cwd();
    const html = fs.readFileSync(path.join(cwd, 'mindwave.html'), 'utf8');

    // 1. HTML structure: wheel toggle inside #profileModal, 5 labeled header pills, sibling #topMoreDropdown, right quick strip
    const profileSectionIdx = html.indexOf('id="profileModal"');
    const wheelToggleIdx = html.indexOf('id="wheelSliderToggle"');
    assert.ok(wheelToggleIdx > profileSectionIdx, '#wheelSliderToggle must live inside #profileModal');
    const wheelTag = html.match(/<input\b[^>]*id="wheelSliderToggle"[^>]*>/i)?.[0] || '';
    assert.equal(/\bchecked\b/i.test(wheelTag), false, '#wheelSliderToggle must be OFF (unchecked) by default');

    const topBarMatch = html.match(/id="topControlBar"[\s\S]*?<\/header>/i)?.[0] || '';
    const beforeDropdown = topBarMatch.split('id="topMoreDropdown"')[0] || '';
    for (const primaryId of ['aiCoachBtn', 'coachBtn', 'themeBtn', 'topMoreMenuBtn', 'profileBtn']) {
        assert.ok(beforeDropdown.includes(`id="${primaryId}"`), `#topControlBar must include primary pill #${primaryId}`);
    }
    const dropdownBlock = html.match(/id="topMoreDropdown"[\s\S]*?<!-- CENTER/i)?.[0] || '';
    for (const toolId of ['bioBtn', 'solarBtn', 'leantimeBtn', 'assessmentBtn', 'enterpriseBtn', 'snapshotBtn', 'vibeBtn', 'socialShareBtn', 'emailMarketingBtn']) {
        assert.ok(dropdownBlock.includes(`id="${toolId}"`), `#topMoreDropdown must include #${toolId}`);
    }
    assert.ok(dropdownBlock.includes('top-dropdown-title') && dropdownBlock.includes('top-dropdown-desc'), '#topMoreDropdown must render visible title and description per tool');

    const rightPanelHead = html.match(/id="rightPanel"[\s\S]*?id="tour-visuals-tab"/i)?.[0] || '';
    assert.ok(rightPanelHead.includes('id="rightPanelTierTitle"'), '#rightPanel header must expose #rightPanelTierTitle');
    assert.ok(rightPanelHead.includes('id="rightPanelQuickActions"'), '#rightPanel must place #rightPanelQuickActions above tabs');
    for (const studioId of ['tutorialBtn', 'lockUIBtn', 'feedbackBtn', 'installBtn']) {
        assert.ok(rightPanelHead.includes(`id="${studioId}"`), `#rightPanelQuickActions must include #${studioId}`);
    }

    // 2. Runtime behavior: wheel slider guard + user context adaptation
    const controls = await import('../binaural-assets/js/ui/controls_v3.js');
    localStorage.removeItem('mindwave_wheel_sliders');
    localStorage.removeItem('mindwave_onboarding_complete');
    localStorage.removeItem('mindwave_premium');
    localStorage.removeItem('mindwave_tier');
    localStorage.removeItem('mindwave_special_tier');

    const wheelListeners = {};
    const fakeSlider = {
        id: 'wheelTestSlider',
        tagName: 'INPUT',
        type: 'range',
        value: '0.5',
        min: '0',
        max: '1',
        step: '0.1',
        dataset: {},
        addEventListener: (ev, fn) => { (wheelListeners[ev] ||= []).push(fn); },
        dispatchEvent: () => true
    };
    const fakeValEl = {
        id: 'wheelTestValue',
        textContent: '50%',
        dataset: {},
        classList: { add: () => {}, remove: () => {}, contains: () => false },
        closest: () => null,
        setAttribute: () => {},
        addEventListener: (ev, fn) => { (wheelListeners[`val_${ev}`] ||= []).push(fn); }
    };

    const makeClassList = (initial = []) => {
        const set = new Set(initial);
        return {
            add: (c) => set.add(c),
            remove: (c) => set.delete(c),
            toggle: (c, force) => (force === undefined ? (set.has(c) ? set.delete(c) : set.add(c)) : (force ? set.add(c) : set.delete(c))),
            contains: (c) => set.has(c)
        };
    };

    const mockTutorialBtn = { classList: makeClassList() };
    const mockProfileLabel = { textContent: '' };
    const mockTierTitle = { textContent: '' };
    const mockWheelToggle = { checked: true, dataset: {}, addEventListener: () => {} };
    const mockDropdown = { classList: makeClassList(['hidden']), style: {}, querySelectorAll: () => [] };
    const mockMenuBtn = { setAttribute: () => {}, contains: () => false, getBoundingClientRect: () => ({ left: 400, bottom: 56, width: 80 }) };
    const mockChevron = { style: {} };

    const prevDoc = globalThis.document;
    const prevTier = state.userTier;
    const prevLifetime = state.isLifetime;
    globalThis.document = {
        ...prevDoc,
        activeElement: null,
        addEventListener: () => {},
        getElementById: (id) => {
            if (id === 'wheelTestSlider') return fakeSlider;
            if (id === 'wheelSliderToggle') return mockWheelToggle;
            if (id === 'tutorialBtn') return mockTutorialBtn;
            if (id === 'profileBtnLabel') return mockProfileLabel;
            if (id === 'rightPanelTierTitle') return mockTierTitle;
            if (id === 'topMoreDropdown') return mockDropdown;
            if (id === 'topMoreMenuBtn') return mockMenuBtn;
            if (id === 'topMoreMenuChevron') return mockChevron;
            return prevDoc.getElementById?.(id) || null;
        },
        querySelectorAll: (sel) => (String(sel).includes('Value') ? [fakeValEl] : [])
    };

    try {
        assert.equal(controls.isWheelSliderEnabled(), false, 'Mouse wheel over sliders must default to OFF');
        controls.initWheelSliderSetting();
        assert.equal(mockWheelToggle.checked, false, 'Toggle UI must reflect OFF default');
        controls.initEditableValueDisplays();

        // Dispatch wheel while disabled -> must NOT preventDefault and must NOT mutate value
        let prevented = false;
        wheelListeners.wheel[0]({ deltaY: -100, preventDefault: () => { prevented = true; } });
        assert.equal(prevented, false, 'Wheel event must not call preventDefault when slider wheel is disabled');
        assert.equal(fakeSlider.value, '0.5', 'Slider value must stay unchanged when wheel control is disabled');

        // Enable wheel setting -> persists & increments slider value
        controls.setWheelSliderEnabled(true);
        assert.equal(localStorage.getItem('mindwave_wheel_sliders'), 'true');
        wheelListeners.wheel[0]({ deltaY: -100, preventDefault: () => { prevented = true; } });
        assert.equal(prevented, true, 'Wheel event should preventDefault when explicitly enabled');
        assert.equal(Number(fakeSlider.value), 0.6, 'Enabled wheel scroll up should step slider from 0.5 to 0.6');

        // New vs Existing user adaptation + Subscription label
        state.userTier = 'free';
        state.isLifetime = false;
        controls.syncHeaderUserContext();
        assert.equal(mockTutorialBtn.classList.contains('mw-new-user-highlight'), true, 'New user should see Guide highlighted');
        assert.equal(mockProfileLabel.textContent, 'Account', 'New guest user should see Account label');
        assert.equal(mockTierTitle.textContent, 'MindWave Free');

        localStorage.setItem('mindwave_onboarding_complete', 'true');
        localStorage.setItem('mindwave_premium', 'true');
        localStorage.setItem('mindwave_tier', 'nirvana');
        controls.syncHeaderUserContext();
        assert.equal(mockTutorialBtn.classList.contains('mw-new-user-highlight'), false, 'Returning user should not see Guide highlighted');
        assert.equal(mockProfileLabel.textContent, 'Settings', 'Returning user should see Settings label');
        assert.equal(mockTierTitle.textContent, 'MindWave Nirvana');

        // Tools dropdown open/close
        controls.toggleTopToolsMenu();
        assert.equal(mockDropdown.classList.contains('hidden'), false, 'toggleTopToolsMenu should open dropdown');
        controls.closeTopToolsMenu();
        assert.equal(mockDropdown.classList.contains('hidden'), true, 'closeTopToolsMenu should hide dropdown');
    } finally {
        localStorage.removeItem('mindwave_wheel_sliders');
        localStorage.removeItem('mindwave_onboarding_complete');
        localStorage.removeItem('mindwave_premium');
        localStorage.removeItem('mindwave_tier');
        localStorage.removeItem('mindwave_special_tier');
        state.userTier = prevTier;
        state.isLifetime = prevLifetime;
        globalThis.document = prevDoc;
    }
});

test('18. Official React AskMayaConcierge & MayaLauncherButton mounted natively in MindWave', () => {
    const cwd = process.cwd();
    const html = fs.readFileSync(path.join(cwd, 'mindwave.html'), 'utf8');
    const mountSrc = fs.readFileSync(path.join(cwd, 'src/mindwave/mountOfficialMaya.jsx'), 'utf8');
    const mountCss = fs.readFileSync(path.join(cwd, 'src/mindwave/maya-mount.css'), 'utf8');
    const mayaAgentSrc = fs.readFileSync(path.join(cwd, 'binaural-assets/js/services/maya-avatar-agent.js'), 'utf8');

    assert.equal(html.includes('/maya-concierge.js'), false, 'mindwave.html must not load legacy /maya-concierge.js wrapper');
    assert.ok(html.includes('/src/mindwave/mountOfficialMaya.jsx'), 'mindwave.html must mount official React Maya module');
    const aiCoachBtnMatch = html.match(/id="aiCoachBtn"[\s\S]*?<\/button>/i)?.[0] || '';
    assert.ok(aiCoachBtnMatch.includes('/maya_logo_final.png'), '#aiCoachBtn must use official /maya_logo_final.png emblem');
    assert.ok(aiCoachBtnMatch.includes('Ask Maya'), '#aiCoachBtn must display Ask Maya');

    assert.ok(mountSrc.includes("from '../components/ecosystem/AskMayaConcierge'"), 'mountOfficialMaya must import official AskMayaConcierge & MayaLauncherButton');
    assert.ok(mountSrc.includes('<MayaLauncherButton') && mountSrc.includes('<AskMayaConcierge'), 'mountOfficialMaya must render official Maya components');
    assert.ok(mountSrc.includes("resolveFirstPartyAppConfig('mindwave')"), 'mountOfficialMaya must use first-party mindwave preset');
    assert.ok(mountSrc.includes('PassportProvider'), 'mountOfficialMaya must wrap with PassportProvider');
    assert.ok(mountSrc.includes('maya:speaking-start') && mountSrc.includes('maya:speaking-end'), 'mountOfficialMaya must duck MindWave audio while Maya speaks');
    assert.ok(mountSrc.includes('mindwave-official-maya-root'), 'mountOfficialMaya must mount into #mindwave-official-maya-root');
    assert.equal(mountSrc.includes('whenIdle'), false, 'mountOfficialMaya must not stall Ask Maya button on flowManager.whenIdle()');

    assert.ok(mountCss.includes('@tailwind utilities;'), 'maya-mount.css must include Tailwind utilities');
    assert.equal(mountCss.includes('@tailwind base;'), false, 'maya-mount.css must NOT inject Tailwind base resets into MindWave');

    assert.ok(mayaAgentSrc.includes("appId: 'mindwave'"), 'maya-avatar-agent.js must declare appId: mindwave');
    assert.ok(mayaAgentSrc.includes('__mindwaveOfficialMaya'), 'maya-avatar-agent.js must delegate cleanly to window.__mindwaveOfficialMaya');
});

test('19. Ask Maya launcher dynamically avoids sidebars, bottom dock, toggles, top bar, and mobile drawers', async () => {
    const { computeMindWaveMayaLauncherPosition, measureMindWaveLayoutObstacles } = await import('../src/mindwave/mayaLauncherLayout.js');

    // 1. Wide desktop (1600x900) with both 320px sidebars open + center dock + #rightToggle
    const wide = computeMindWaveMayaLauncherPosition({
        viewportWidth: 1600,
        viewportHeight: 900,
        buttonWidth: 196,
        buttonHeight: 58,
        leftPanelWidth: 320,
        rightPanelWidth: 320,
        topObstacleBottom: 60,
        bottomObstacles: [
            { left: 336, right: 384, top: 820, bottom: 868 }, // #leftToggle
            { left: 560, right: 1040, top: 710, bottom: 868 }, // center play/volume dock
            { left: 1216, right: 1264, top: 820, bottom: 868 }, // #rightToggle
        ],
    });
    assert.equal(wide.visible, true);
    assert.equal(wide.right, 336);
    const wideBtnRight = 1600 - wide.right;
    const wideBtnLeft = wideBtnRight - 196;
    const wideBtnBottom = 900 - wide.bottom;
    assert.ok(wideBtnRight <= 1600 - 320 - 16, 'Must stay strictly left of #rightPanel');
    assert.ok(wideBtnLeft >= 320 + 16, 'Must stay strictly right of #leftPanel');
    assert.ok(wideBtnBottom <= 820 - 14, 'Must stay strictly above #rightToggle');

    // 2. Medium desktop (1148x800) with both 320px sidebars open + center play/volume dock spanning center
    const medium = computeMindWaveMayaLauncherPosition({
        viewportWidth: 1148,
        viewportHeight: 800,
        buttonWidth: 196,
        buttonHeight: 58,
        leftPanelWidth: 320,
        rightPanelWidth: 320,
        topObstacleBottom: 56,
        bottomObstacles: [
            { left: 336, right: 812, top: 550, bottom: 768 },
        ],
    });
    assert.equal(medium.visible, true);
    assert.equal(medium.right, 336);
    const medBtnBottom = 800 - medium.bottom;
    const medBtnTop = medBtnBottom - 58;
    assert.ok(medBtnBottom <= 550 - 14, 'Medium viewport button must lift cleanly above Play/Volume dock');
    assert.ok(medBtnTop >= 56 + 14, 'Medium viewport button must remain strictly below #topHeader');

    // 3. Drag-resized #rightPanel (440px wide on 1440x900)
    const resized = computeMindWaveMayaLauncherPosition({
        viewportWidth: 1440,
        viewportHeight: 900,
        buttonWidth: 196,
        buttonHeight: 58,
        leftPanelWidth: 320,
        rightPanelWidth: 440,
        topObstacleBottom: 60,
        bottomObstacles: [],
    });
    assert.equal(resized.visible, true);
    assert.equal(resized.right, 456);

    // 4. Collapsed #rightPanel (0px)
    const collapsedRight = computeMindWaveMayaLauncherPosition({
        viewportWidth: 1440,
        viewportHeight: 900,
        buttonWidth: 196,
        buttonHeight: 58,
        leftPanelWidth: 320,
        rightPanelWidth: 0,
        topObstacleBottom: 60,
        bottomObstacles: [{ left: 1380, right: 1424, top: 820, bottom: 868 }],
    });
    assert.equal(collapsedRight.visible, true);
    assert.equal(collapsedRight.right, 16);
    assert.ok(900 - collapsedRight.bottom <= 820 - 14);

    // 5. Idle-hidden UI (0 panels, 0 bottom obstacles, ignores high top-right pomodoro overlay)
    const idleHidden = computeMindWaveMayaLauncherPosition({
        viewportWidth: 1440,
        viewportHeight: 900,
        buttonWidth: 196,
        buttonHeight: 58,
        leftPanelWidth: 0,
        rightPanelWidth: 0,
        topObstacleBottom: 0,
        bottomObstacles: [],
        sideObstacles: [{ left: 1120, right: 1408, top: 96, bottom: 260 }],
    });
    assert.equal(idleHidden.visible, true);
    assert.equal(idleHidden.right, 16);
    assert.equal(idleHidden.bottom, 16);

    // 6. Mobile (375x812): closed drawers vs open right drawer (320px)
    const mobileClosed = computeMindWaveMayaLauncherPosition({
        viewportWidth: 375,
        viewportHeight: 812,
        buttonWidth: 140,
        buttonHeight: 50,
        leftPanelWidth: 0,
        rightPanelWidth: 0,
        topObstacleBottom: 54,
        bottomObstacles: [{ left: 16, right: 359, top: 650, bottom: 790 }],
    });
    assert.equal(mobileClosed.visible, true);
    assert.equal(mobileClosed.right, 12);
    assert.ok(812 - mobileClosed.bottom <= 650 - 14);

    const mobileDrawerOpen = computeMindWaveMayaLauncherPosition({
        viewportWidth: 375,
        viewportHeight: 812,
        buttonWidth: 140,
        buttonHeight: 50,
        leftPanelWidth: 0,
        rightPanelWidth: 320,
        topObstacleBottom: 54,
        bottomObstacles: [],
    });
    assert.equal(mobileDrawerOpen.visible, false);

    // 7. Ground-truth rect measurement ignores stale translate-x-full class when desktop CSS shows #rightPanel
    const makeClassList = (classes = []) => ({
        contains: (c) => classes.includes(c),
    });
    const fakeRightPanelWithStaleClass = {
        classList: makeClassList(['translate-x-full']),
        style: {},
        offsetWidth: 320,
        getBoundingClientRect: () => ({ left: 1280, right: 1600, top: 0, bottom: 900, width: 320, height: 900 }),
    };
    const fakeLeftPanelOpen = {
        classList: makeClassList(['translate-x-0']),
        style: {},
        offsetWidth: 320,
        getBoundingClientRect: () => ({ left: 0, right: 320, top: 0, bottom: 900, width: 320, height: 900 }),
    };
    const measuredWithStaleClass = measureMindWaveLayoutObstacles(
        {
            getElementById: (id) => {
                if (id === 'leftPanel') return fakeLeftPanelOpen;
                if (id === 'rightPanel') return fakeRightPanelWithStaleClass;
                return null;
            },
        },
        { innerWidth: 1600, innerHeight: 900 },
        { offsetWidth: 196, offsetHeight: 58, getBoundingClientRect: () => ({ width: 196, height: 58 }) }
    );
    assert.equal(measuredWithStaleClass.visible, true);
    assert.equal(measuredWithStaleClass.right, 336, 'Must rely on rendered rect so stale translate-x-full never puts Ask Maya over #rightPanel');
});
