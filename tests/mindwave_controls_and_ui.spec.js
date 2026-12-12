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
