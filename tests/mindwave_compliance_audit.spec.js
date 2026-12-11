import './setup_mock.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { flowManager } from '../binaural-assets/js/utils/modal-manager.js';
import {
    checkEmailPassEligibility,
    recordRegisteredEmail,
    normalizeEmail,
    emailToDocId
} from '../binaural-assets/js/ui/email-capture.js';
import { isAnalyticsAllowed } from '../binaural-assets/js/utils/analytics.js';
import { clearLocalPremiumState } from '../binaural-assets/js/services/firebase.js';
import { VoiceSynth, NEURAL_VOICES, DEFAULT_VOICE_STYLE_PROMPT } from '../binaural-assets/js/audio/voice-synth.js';
import {
    MINDWAVE_MAYA_CONFIG,
    resolveMayaScriptUrl,
    initMayaAvatarAgent,
    openMayaAvatarAgent,
    _resetMayaAgentStateForTests
} from '../binaural-assets/js/services/maya-avatar-agent.js';
import { state } from '../binaural-assets/js/state.js';

function withMockSessionStorage(fn) {
    const store = new Map();
    const prev = globalThis.sessionStorage;
    globalThis.sessionStorage = {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: (k) => store.delete(k),
        clear: () => store.clear()
    };
    return Promise.resolve()
        .then(() => fn(globalThis.sessionStorage))
        .finally(() => {
            if (prev === undefined) delete globalThis.sessionStorage;
            else globalThis.sessionStorage = prev;
        });
}

test('1. checkEmailPassEligibility enforces Age Verification before email capture', async () => {
    localStorage.clear();
    flowManager.reset();
    state.currentUser = null;

    const res = await checkEmailPassEligibility('NewUser@Example.com');
    assert.equal(res.eligible, false);
    assert.equal(res.reason, 'compliance_required');
});

test('2. checkEmailPassEligibility blocks underage-marked sessions even if storage manipulated', async () => {
    await withMockSessionStorage(async (ss) => {
        localStorage.clear();
        flowManager.reset();
        state.currentUser = null;

        localStorage.setItem('mindwave_compliant', '1700000000000');
        ss.setItem('mindwave_underage_blocked', 'true');

        assert.equal(flowManager.isUnderageBlocked(), true);
        assert.equal(flowManager.isComplianceComplete(), false);

        const res = await checkEmailPassEligibility('teen@example.com');
        assert.equal(res.eligible, false);
        assert.equal(res.reason, 'compliance_required');
    });
});

test('3. checkEmailPassEligibility rejects already signed-in users', async () => {
    localStorage.clear();
    flowManager.reset();
    localStorage.setItem('mindwave_compliant', '1700000000000');
    state.currentUser = { uid: 'u1', email: 'signedin@example.com' };

    try {
        const res = await checkEmailPassEligibility('other@example.com');
        assert.equal(res.eligible, false);
        assert.equal(res.reason, 'already_signed_in');
    } finally {
        state.currentUser = null;
    }
});

test('4. checkEmailPassEligibility rejects locally registered or prior-claimed pass emails', async () => {
    localStorage.clear();
    flowManager.reset();
    state.currentUser = null;
    localStorage.setItem('mindwave_compliant', '1700000000000');

    await recordRegisteredEmail('Member@Example.com');
    const regRes = await checkEmailPassEligibility('member@example.com');
    assert.equal(regRes.eligible, false);
    assert.equal(regRes.reason, 'already_registered');
    assert.match(regRes.message, /sign in/i);

    localStorage.setItem('mindwave_email_captured', 'prior@example.com');
    const claimedRes = await checkEmailPassEligibility('PRIOR@EXAMPLE.COM');
    assert.equal(claimedRes.eligible, false);
    assert.equal(claimedRes.reason, 'pass_already_claimed');
    assert.match(claimedRes.message, /sign in/i);
});

test('5. checkEmailPassEligibility rejects Firebase Auth & Firestore existing accounts/passes', async () => {
    localStorage.clear();
    flowManager.reset();
    state.currentUser = null;
    localStorage.setItem('mindwave_compliant', '1700000000000');

    // A. Firebase Auth fetchSignInMethodsForEmail hit
    const authHit = await checkEmailPassEligibility('existing@example.com', {
        getAuth: () => ({ currentUser: null }),
        fetchSignInMethodsForEmail: async () => ['password'],
        db: null
    });
    assert.equal(authHit.eligible, false);
    assert.equal(authHit.reason, 'already_registered');

    localStorage.clear();
    localStorage.setItem('mindwave_compliant', '1700000000000');

    // B. Firestore registered_emails hit
    const firestoreRegHit = await checkEmailPassEligibility('dbuser@example.com', {
        getAuth: () => ({ currentUser: null }),
        fetchSignInMethodsForEmail: async () => [],
        db: {},
        doc: (_db, col, id) => ({ col, id }),
        getDoc: async (ref) => ({ exists: () => ref.col === 'registered_emails' })
    });
    assert.equal(firestoreRegHit.eligible, false);
    assert.equal(firestoreRegHit.reason, 'already_registered');

    localStorage.clear();
    localStorage.setItem('mindwave_compliant', '1700000000000');

    // C. Firestore email_subscribers prior pass hit
    const firestorePassHit = await checkEmailPassEligibility('claimed@example.com', {
        getAuth: () => ({ currentUser: null }),
        fetchSignInMethodsForEmail: async () => [],
        db: {},
        doc: (_db, col, id) => ({ col, id }),
        getDoc: async (ref) => ({ exists: () => ref.col === 'email_subscribers' })
    });
    assert.equal(firestorePassHit.eligible, false);
    assert.equal(firestorePassHit.reason, 'pass_already_claimed');

    localStorage.clear();
    localStorage.setItem('mindwave_compliant', '1700000000000');

    // D. Fresh eligible email
    const fresh = await checkEmailPassEligibility('BrandNew@Example.com', {
        getAuth: () => ({ currentUser: null }),
        fetchSignInMethodsForEmail: async () => [],
        db: {},
        doc: (_db, col, id) => ({ col, id }),
        getDoc: async () => ({ exists: () => false }),
        collection: () => ({}),
        query: () => ({}),
        where: () => ({}),
        limit: () => ({}),
        getDocs: async () => ({ empty: true })
    });
    assert.equal(fresh.eligible, true);
    assert.equal(fresh.email, 'brandnew@example.com');
    assert.equal(normalizeEmail(' BrandNew@Example.com '), 'brandnew@example.com');
    assert.equal(emailToDocId('Brand.New@Example.com'), 'brand_new_example_com');
});

test('6. isAnalyticsAllowed strictly enforces Age Verification + Analytics Consent', async () => {
    await withMockSessionStorage(async (ss) => {
        localStorage.clear();
        window.analyticsDisabled = false;

        assert.equal(isAnalyticsAllowed(), false);

        localStorage.setItem('mindwave_compliant', '1700000000000');
        localStorage.setItem('mindwave_analytics_consent', 'false');
        assert.equal(isAnalyticsAllowed(), false);

        localStorage.setItem('mindwave_analytics_consent', 'true');
        assert.equal(isAnalyticsAllowed(), true);

        ss.setItem('mindwave_underage_blocked', 'true');
        assert.equal(isAnalyticsAllowed(), false);
    });
});

test('7. clearLocalPremiumState prevents cross-account Pro privilege leakage on logout', () => {
    localStorage.setItem('mindwave_premium', 'true');
    localStorage.setItem('mindwave_tier', 'zen');
    localStorage.setItem('mindwave_lifetime', 'true');
    localStorage.setItem('mindwave_premium_unlocked', 'true');
    state.userTier = 'zen';
    state.isLifetime = true;
    window.__MOCK_PREMIUM = true;

    clearLocalPremiumState();

    assert.equal(localStorage.getItem('mindwave_premium'), null);
    assert.equal(localStorage.getItem('mindwave_tier'), null);
    assert.equal(localStorage.getItem('mindwave_lifetime'), null);
    assert.equal(localStorage.getItem('mindwave_premium_unlocked'), null);
    assert.equal(state.userTier, 'free');
    assert.equal(state.isLifetime, false);
    assert.equal(window.__MOCK_PREMIUM, false);
});

test('8. Static audit confirms tracker gating, AI consent + XSS fix, Apple Sign-In, deletion & pricing parity', () => {
    const cwd = process.cwd();
    const html = fs.readFileSync(path.join(cwd, 'mindwave.html'), 'utf8');
    const uiMgr = fs.readFileSync(path.join(cwd, 'binaural-assets/js/core/ui-manager.js'), 'utf8');
    const authCtrl = fs.readFileSync(path.join(cwd, 'binaural-assets/js/ui/auth-controller.js'), 'utf8');
    const delModal = fs.readFileSync(path.join(cwd, 'binaural-assets/js/ui/account-deletion-modal.js'), 'utf8');
    const inquiryForm = fs.readFileSync(path.join(cwd, 'binaural-assets/js/ui/inquiry-form.js'), 'utf8');
    const exitIntent = fs.readFileSync(path.join(cwd, 'binaural-assets/js/ui/exit-intent.js'), 'utf8');

    assert.equal(html.includes('<script src="/sentaient-tracker.js"'), false, 'Tracker must not load unconditionally before Age Verification/Consent');
    assert.ok(html.includes('id="complianceUnderageBtn"'), 'Underage exit button must exist in #complianceModal');

    assert.ok(uiMgr.includes('hasAIConsent()'), 'AI Focus Coach must check explicit AI consent');
    assert.equal(uiMgr.includes('aiChatHistory.innerHTML +='), false, 'AI chat must not use innerHTML concatenation (XSS)');

    assert.ok(authCtrl.includes('appleSignInBtn'), 'Active auth-controller must wire Apple Sign-In');
    assert.equal(authCtrl.includes('firebasejs/10.7.1'), false, 'Must not mix Firebase 10.7.1 CDN import with 10.13.0');
    assert.ok(authCtrl.includes('cred?.user || cred'), 'Signup must extract user from UserCredential');

    assert.ok(delModal.includes('deleteUserAccount()'), 'Account deletion modal must delete Firebase Auth user as well as local data');
    assert.ok(inquiryForm.includes('isComplianceComplete()'), 'Inquiry form must enforce Age Verification');
    assert.equal(exitIntent.includes('$4.99'), false, 'Exit intent must not display misleading $4.99/$9.99 pricing');
    assert.equal(uiMgr.includes('playGreeting('), false, 'UI manager must not trigger unsolicited auto-greetings');
    assert.equal(html.includes("installPrompt.style.display = 'flex'"), false, 'Install MindWave banner must never auto-show');
});

test('9. VoiceSynth synthesizes via /api/maya-speech, caches audio, and never falls back to robotic speechSynthesis', async () => {
    localStorage.clear();
    const cwd = process.cwd();
    const voiceSrc = fs.readFileSync(path.join(cwd, 'binaural-assets/js/audio/voice-synth.js'), 'utf8');
    assert.equal(/speechSynthesis|SpeechSynthesisUtterance/i.test(voiceSrc), false, 'VoiceSynth must not use browser SpeechSynthesis');

    const requests = [];
    const createdAudioUrls = [];

    class FakeAudio {
        constructor(src) {
            this.src = src;
            this.volume = 1;
            this.currentTime = 0;
            this.onended = null;
            this.onerror = null;
            createdAudioUrls.push(src);
        }
        play() {
            queueMicrotask(() => {
                if (typeof this.onended === 'function') this.onended();
            });
            return Promise.resolve();
        }
        pause() {}
    }

    const vs = new VoiceSynth({
        AudioCtor: FakeAudio,
        fetchFn: async (url, init) => {
            requests.push({ url, body: JSON.parse(init.body) });
            return {
                ok: true,
                status: 200,
                json: async () => ({
                    ok: true,
                    audioDataUri: 'data:audio/wav;base64,UklGRg=='
                })
            };
        }
    });

    assert.ok(vs.getVoices().length >= NEURAL_VOICES.length);
    assert.equal(vs.setVoice('Leda'), true);

    await vs.speak('Take a slow deep breath.');
    assert.equal(requests.length, 1);
    assert.equal(requests[0].url, '/api/maya-speech');
    assert.equal(requests[0].body.voiceName, 'Leda');
    assert.equal(requests[0].body.voiceStylePrompt, DEFAULT_VOICE_STYLE_PROMPT);
    assert.equal(createdAudioUrls.length, 1);
    assert.equal(vs.isSpeaking, false);

    // Repeat call for same phrase + voice hits in-memory cache (no second HTTP request)
    await vs.speak('Take a slow deep breath.');
    assert.equal(requests.length, 1);
    assert.equal(createdAudioUrls.length, 2);
});

test('10. VoiceSynth fails silently without robotic fallback when /api/maya-speech is unavailable', async () => {
    let speechCalled = false;
    const prevSynth = globalThis.window.speechSynthesis;
    globalThis.window.speechSynthesis = {
        speak: () => { speechCalled = true; },
        getVoices: () => []
    };

    try {
        const vsUnavailable = new VoiceSynth({
            AudioCtor: class { play() { return Promise.resolve(); } pause() {} },
            fetchFn: async () => ({
                ok: false,
                status: 502,
                json: async () => ({ ok: false, error: 'Upstream quota exceeded' })
            })
        });

        await vsUnavailable.speak('Rest quietly.');
        assert.equal(vsUnavailable.isSpeaking, false);
        assert.equal(speechCalled, false);

        const vsNetworkErr = new VoiceSynth({
            AudioCtor: class { play() { return Promise.resolve(); } pause() {} },
            fetchFn: async () => { throw new Error('Network offline'); }
        });

        await vsNetworkErr.speak('Rest quietly.');
        assert.equal(vsNetworkErr.isSpeaking, false);
        assert.equal(speechCalled, false);
    } finally {
        if (prevSynth === undefined) delete globalThis.window.speechSynthesis;
        else globalThis.window.speechSynthesis = prevSynth;
    }
});

test('11. Maya 3D conversational avatar agent gates on Age Verification & AI Consent before loading/opening', async () => {
    _resetMayaAgentStateForTests();
    localStorage.clear();
    flowManager.reset();

    const appendedScripts = [];
    const widgetRoot = { id: 'sentaient-maya-embed-root', style: {} };
    let openCalls = 0;

    const fakeDoc = {
        getElementById: (id) => (id === 'sentaient-maya-embed-root' ? widgetRoot : null),
        createElement: (tag) => ({ tagName: tag.toUpperCase(), id: '', src: '', async: false, onload: null, onerror: null }),
        body: {
            appendChild: (el) => {
                appendedScripts.push(el);
                fakeWin.MayaConcierge = { open: () => { openCalls += 1; }, close: () => {}, toggle: () => {} };
                if (typeof el.onload === 'function') el.onload();
            }
        }
    };
    const listeners = new Map();
    const fakeWin = {
        location: { hostname: 'localhost' },
        addEventListener: (ev, fn) => listeners.set(ev, fn),
        MayaConciergeConfig: null,
        MayaConcierge: null
    };

    // Before Age Verification: must NOT inject /maya-concierge.js or open
    initMayaAvatarAgent({ flowManager, document: fakeDoc, window: fakeWin });
    assert.equal(appendedScripts.length, 0);
    assert.equal(await openMayaAvatarAgent({ flowManager, document: fakeDoc, window: fakeWin }), false);

    // Complete Age Verification -> compliance-accepted triggers script load cleanly once flowManager is idle
    localStorage.setItem('mindwave_compliant', '1700000000000');
    const listener = listeners.get('mindwave:compliance-accepted');
    assert.equal(typeof listener, 'function');
    listener();

    await new Promise((r) => setTimeout(r, 20));
    assert.equal(appendedScripts.length, 1);
    assert.equal(appendedScripts[0].src, '/maya-concierge.js');
    assert.equal(fakeWin.MayaConciergeConfig.siteId, MINDWAVE_MAYA_CONFIG.siteId);
    assert.equal(fakeWin.MayaConciergeConfig.isExternalClient, false);
    assert.equal(fakeWin.MayaConciergeConfig.delay, 999);
    assert.equal(fakeWin.MayaConciergeConfig.brandPrimaryColor, '#2dd4bf');
    assert.equal(fakeWin.MayaConciergeConfig.features.voice, true);
    assert.equal(widgetRoot.style.zIndex, '9990');
    assert.equal(widgetRoot.style.bottom, '88px');

    // Without AI Consent: opening prompts consent and does not call MayaConcierge.open()
    let consentPrompted = 0;
    const blockedOpen = await openMayaAvatarAgent({
        flowManager,
        document: fakeDoc,
        window: fakeWin,
        hasAIConsent: () => false,
        openAIConsentModal: () => { consentPrompted += 1; }
    });
    assert.equal(blockedOpen, false);
    assert.equal(consentPrompted, 1);
    assert.equal(openCalls, 0);

    // With AI Consent: opens Maya cleanly
    const allowedOpen = await openMayaAvatarAgent({
        flowManager,
        document: fakeDoc,
        window: fakeWin,
        hasAIConsent: () => true,
        openAIConsentModal: () => { consentPrompted += 1; }
    });
    assert.equal(allowedOpen, true);
    assert.equal(openCalls, 1);

    assert.equal(resolveMayaScriptUrl({ hostname: 'sentaient.com' }), '/maya-concierge.js');
    assert.equal(resolveMayaScriptUrl({ hostname: 'mindwave.example.com' }), 'https://sentaient.com/maya-concierge.js');
});

test('12. UI manager and coach modal wire Maya conversational avatar agent properly', () => {
    const cwd = process.cwd();
    const uiMgr = fs.readFileSync(path.join(cwd, 'binaural-assets/js/core/ui-manager.js'), 'utf8');
    const coachModal = fs.readFileSync(path.join(cwd, 'binaural-assets/js/ui/coach-modal.js'), 'utf8');

    assert.ok(uiMgr.includes('initMayaAvatarAgent()'), 'UIManager must initialize Maya avatar agent');
    assert.ok(uiMgr.includes('openMayaAvatarAgent()'), 'UIManager must open Maya avatar agent from #aiCoachBtn');
    assert.ok(coachModal.includes('id="launchMayaCoachBtn"'), 'Coach modal must provide Talk with Maya CTA');
    assert.equal(coachModal.includes('id="voiceSelector"'), false, 'Legacy OS voice selector should be replaced by Maya avatar launcher');
});
