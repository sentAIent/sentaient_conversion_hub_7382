/**
 * Maya Conversational 3D Avatar Agent Integration for MindWave
 * Imports the shared sentAIent /maya-concierge.js widget (/embed/maya)
 * while enforcing MindWave's Age Verification gate, popup flow queue, AI consent, and layout.
 */

import { flowManager } from '../utils/modal-manager.js';
import { hasAIConsent, openAIConsentModal } from '../ui/ai-consent-modal.js';

export const MAYA_SCRIPT_ID = 'mindwave-maya-concierge-script';
export const MAYA_ROOT_ID = 'sentaient-maya-embed-root';

export const MINDWAVE_MAYA_CONFIG = {
    isExternalClient: false,
    appId: 'mindwave',
    siteId: 'mindwave_studio',
    siteName: 'Maya',
    specializedRole: 'custom',
    roleTitle: 'MindWave Soundscape & Wellness Guide',
    roleInstructions:
        'You are Maya, the calming 3D conversational wellness and soundscape guide inside MindWave. Help users choose binaural beat frequencies (Delta for deep sleep, Theta for meditation, Alpha for calm focus, Beta/Gamma for peak cognition), Solfeggio tones, ambient soundscapes, and guided breathing or recovery sessions. Speak warmly and concisely; never diagnose medical conditions or prescribe treatments.',
    avatarUrl: '/avatars/avatar-sample-a.vrm',
    framing: 'portrait',
    brandPrimaryColor: '#2dd4bf',
    color: '#2dd4bf',
    position: 'bottom-right',
    bottomOffset: 88,
    welcomeGreeting:
        "Hi, I'm Maya — your MindWave soundscape & wellness guide. Tell me how you're feeling or what state of mind you'd like to reach, and let's tune your session together.",
    greeting:
        "Hi, I'm Maya — your MindWave soundscape & wellness guide. Tell me how you're feeling or what state of mind you'd like to reach, and let's tune your session together.",
    delay: 999,
    proactiveGreetingDelaySeconds: 999,
    features: {
        voice: true,
        vision: false,
        attachments: true,
        avatarPicker: true,
        livePhotorealistic: true,
        expressionControls: true,
        themePicker: true,
        memory: true,
        workflows: true,
        personas: true,
        translation: true,
        languageLearning: false,
        ecosystemOrchestrator: true,
        studioLink: true,
        leadCapture: false
    }
};

let loadPromise = null;
let complianceListenerBound = false;

function waitForOfficialReactMaya(win, timeoutMs = 4500) {
    if (!win) return Promise.resolve(null);
    if (win.__mindwaveOfficialMaya || win.MayaConcierge?.isOfficialReactMount) {
        return Promise.resolve(win.__mindwaveOfficialMaya || win.MayaConcierge);
    }
    if (typeof win.addEventListener !== 'function') {
        return Promise.resolve(null);
    }
    return new Promise((resolve) => {
        let settled = false;
        const finish = () => {
            if (settled) return;
            settled = true;
            resolve(win.__mindwaveOfficialMaya || (win.MayaConcierge?.isOfficialReactMount ? win.MayaConcierge : null));
        };
        const onReady = () => {
            clearTimeout(timer);
            finish();
        };
        const timer = setTimeout(() => {
            win.removeEventListener?.('mindwave:official-maya-ready', onReady);
            finish();
        }, timeoutMs);
        win.addEventListener('mindwave:official-maya-ready', onReady, { once: true });
    });
}

/**
 * Resolves the appropriate script URL for Maya Concierge based on the host environment.
 * Uses same-origin when hosted on sentAIent / localhost / Netlify preview; falls back to sentaient.com otherwise.
 * @param {Location|object|null} [loc]
 * @returns {string}
 */
export function resolveMayaScriptUrl(loc = typeof window !== 'undefined' ? window.location : null) {
    const hostname = String(loc?.hostname || '').toLowerCase();
    if (
        hostname === 'localhost' ||
        hostname === '127.0.0.1' ||
        hostname === 'sentaient.com' ||
        hostname === 'www.sentaient.com' ||
        hostname.endsWith('.netlify.app')
    ) {
        return '/maya-concierge.js';
    }
    return 'https://sentaient.com/maya-concierge.js';
}

/**
 * Keeps Maya's floating launcher above MindWave's bottom bar and strictly below MindWave compliance/tutorial overlays.
 * @param {Document|null} [doc]
 */
export function positionMayaWidget(doc = typeof document !== 'undefined' ? document : null) {
    const root = doc?.getElementById?.(MAYA_ROOT_ID);
    if (!root || !root.style) return false;
    root.style.zIndex = '9990';
    root.style.bottom = '88px';
    root.style.right = '20px';
    root.style.pointerEvents = 'auto';
    return true;
}

/**
 * Idempotently loads /maya-concierge.js after Age Verification passes.
 * @param {object} [deps]
 * @returns {Promise<boolean>}
 */
export function loadMayaConciergeScript(deps = {}) {
    const fm = deps.flowManager ?? flowManager;
    const doc = deps.document ?? (typeof document !== 'undefined' ? document : null);
    const win = deps.window ?? (typeof window !== 'undefined' ? window : null);

    if (!fm?.isComplianceComplete?.() || fm?.isUnderageBlocked?.()) {
        return Promise.resolve(false);
    }
    if (!doc || !win) {
        return Promise.resolve(false);
    }

    if (win.__mindwaveOfficialMaya || win.MayaConcierge?.isOfficialReactMount) {
        win.__mindwaveOfficialMaya?.syncCompliance?.();
        return Promise.resolve(true);
    }

    if (win.__mindwaveUseOfficialReactMaya) {
        return waitForOfficialReactMaya(win).then((api) => {
            api?.syncCompliance?.();
            return Boolean(api);
        });
    }

    if (win.MayaConcierge) {
        positionMayaWidget(doc);
        return Promise.resolve(true);
    }

    if (loadPromise) {
        return loadPromise;
    }

    win.MayaConciergeConfig = {
        ...MINDWAVE_MAYA_CONFIG,
        features: { ...MINDWAVE_MAYA_CONFIG.features }
    };

    const existingScript = doc.getElementById?.(MAYA_SCRIPT_ID);
    if (existingScript) {
        positionMayaWidget(doc);
        if (win.__mindwaveOfficialMaya || win.MayaConcierge?.isOfficialReactMount) {
        win.__mindwaveOfficialMaya?.syncCompliance?.();
        return Promise.resolve(true);
    }

    if (win.__mindwaveUseOfficialReactMaya) {
        return waitForOfficialReactMaya(win).then((api) => {
            api?.syncCompliance?.();
            return Boolean(api);
        });
    }

    if (win.MayaConcierge) {
            return Promise.resolve(true);
        }
        if (typeof existingScript.addEventListener === 'function' && existingScript.dataset?.loadFailed !== 'true') {
            return new Promise((resolve) => {
                existingScript.addEventListener('load', () => {
                    positionMayaWidget(doc);
                    resolve(Boolean(win.MayaConcierge));
                }, { once: true });
                existingScript.addEventListener('error', () => {
                    loadPromise = null;
                    resolve(false);
                }, { once: true });
            });
        }
        if (typeof existingScript.remove === 'function') {
            existingScript.remove();
        } else {
            return Promise.resolve(false);
        }
    }

    loadPromise = new Promise((resolve) => {
        const script = doc.createElement('script');
        script.id = MAYA_SCRIPT_ID;
        script.src = resolveMayaScriptUrl(win.location);
        script.setAttribute?.('data-maya-app', 'mindwave');
        script.async = true;

        script.onload = () => {
            positionMayaWidget(doc);
            if (typeof setTimeout === 'function') {
                setTimeout(() => positionMayaWidget(doc), 250);
            }
            resolve(true);
        };

        script.onerror = (err) => {
            console.warn('[MayaAgent] Failed to load Maya concierge script:', err?.message || err);
            if (script.dataset) script.dataset.loadFailed = 'true';
            loadPromise = null;
            resolve(false);
        };

        const target = doc.body || doc.head || doc.documentElement;
        if (!target || typeof target.appendChild !== 'function') {
            loadPromise = null;
            resolve(false);
            return;
        }
        target.appendChild(script);
    });

    return loadPromise;
}

/**
 * Initializes Maya only after Age Verification and active onboarding flows settle.
 * @param {object} [deps]
 */
export function initMayaAvatarAgent(deps = {}) {
    const fm = deps.flowManager ?? flowManager;
    const win = deps.window ?? (typeof window !== 'undefined' ? window : null);

    if (!fm || fm.isUnderageBlocked?.()) {
        return;
    }

    if (!fm.isComplianceComplete?.()) {
        if (!complianceListenerBound && win && typeof win.addEventListener === 'function') {
            complianceListenerBound = true;
            win.addEventListener(
                'mindwave:compliance-accepted',
                () => {
                    complianceListenerBound = false;
                    initMayaAvatarAgent(deps);
                },
                { once: true }
            );
        }
        return;
    }

    if (win?.__mindwaveOfficialMaya || win?.MayaConcierge?.isOfficialReactMount) {
        win.__mindwaveOfficialMaya?.syncCompliance?.();
        return;
    }

    if (win?.__mindwaveUseOfficialReactMaya) {
        win.addEventListener?.(
            'mindwave:official-maya-ready',
            () => {
                win.__mindwaveOfficialMaya?.syncCompliance?.();
            },
            { once: true }
        );
        return;
    }

    loadMayaConciergeScript(deps);
}

/**
 * Opens Maya after confirming Age Verification and explicit AI processing consent.
 * @param {object} [deps]
 * @returns {Promise<boolean>}
 */
export async function openMayaAvatarAgent(deps = {}) {
    const fm = deps.flowManager ?? flowManager;
    const doc = deps.document ?? (typeof document !== 'undefined' ? document : null);
    const win = deps.window ?? (typeof window !== 'undefined' ? window : null);
    const checkAIConsent = deps.hasAIConsent ?? hasAIConsent;
    const promptAIConsent = deps.openAIConsentModal ?? openAIConsentModal;

    if (!fm?.isComplianceComplete?.() || fm?.isUnderageBlocked?.()) {
        return false;
    }

    if (!checkAIConsent()) {
        promptAIConsent(() => {
            openMayaAvatarAgent(deps);
        });
        return false;
    }

    if (win?.__mindwaveOfficialMaya && typeof win.__mindwaveOfficialMaya.openDirect === 'function') {
        return Boolean(win.__mindwaveOfficialMaya.openDirect());
    }

    if (win?.__mindwaveUseOfficialReactMaya) {
        const officialApi = await waitForOfficialReactMaya(win);
        if (officialApi && typeof officialApi.openDirect === 'function') {
            return Boolean(officialApi.openDirect());
        }
        return false;
    }

    const loaded = await loadMayaConciergeScript({ ...deps, flowManager: fm, document: doc, window: win });
    if (!loaded) return false;

    positionMayaWidget(doc);
    if (win?.MayaConcierge && typeof win.MayaConcierge.open === 'function') {
        win.MayaConcierge.open();
        return true;
    }
    return false;
}

/**
 * Closes Maya widget if open.
 * @param {object} [deps]
 */
export function closeMayaAvatarAgent(deps = {}) {
    const win = deps.window ?? (typeof window !== 'undefined' ? window : null);
    if (win?.__mindwaveOfficialMaya && typeof win.__mindwaveOfficialMaya.close === 'function') {
        win.__mindwaveOfficialMaya.close();
        return;
    }
    if (win?.MayaConcierge && typeof win.MayaConcierge.close === 'function') {
        win.MayaConcierge.close();
    }
}

/**
 * Toggles Maya widget visibility (respecting compliance & AI consent when opening).
 * @param {object} [deps]
 */
export function toggleMayaAvatarAgent(deps = {}) {
    const win = deps.window ?? (typeof window !== 'undefined' ? window : null);
    if (win?.__mindwaveOfficialMaya && typeof win.__mindwaveOfficialMaya.toggle === 'function') {
        const fm = deps.flowManager ?? flowManager;
        const checkAIConsent = deps.hasAIConsent ?? hasAIConsent;
        const promptAIConsent = deps.openAIConsentModal ?? openAIConsentModal;
        if (!fm?.isComplianceComplete?.() || fm?.isUnderageBlocked?.()) return false;
        if (!checkAIConsent()) {
            promptAIConsent(() => toggleMayaAvatarAgent(deps));
            return false;
        }
        return Boolean(win.__mindwaveOfficialMaya.toggle());
    }
    if (win?.__mindwaveUseOfficialReactMaya) {
        const fm = deps.flowManager ?? flowManager;
        const checkAIConsent = deps.hasAIConsent ?? hasAIConsent;
        const promptAIConsent = deps.openAIConsentModal ?? openAIConsentModal;
        if (!fm?.isComplianceComplete?.() || fm?.isUnderageBlocked?.()) return false;
        if (!checkAIConsent()) {
            promptAIConsent(() => toggleMayaAvatarAgent(deps));
            return false;
        }
        return waitForOfficialReactMaya(win).then((officialApi) => {
            if (officialApi && typeof officialApi.toggle === 'function') {
                return Boolean(officialApi.toggle());
            }
            return false;
        });
    }
    if (win?.MayaConcierge && typeof win.MayaConcierge.toggle === 'function') {
        const fm = deps.flowManager ?? flowManager;
        const checkAIConsent = deps.hasAIConsent ?? hasAIConsent;
        const promptAIConsent = deps.openAIConsentModal ?? openAIConsentModal;
        if (!fm?.isComplianceComplete?.() || fm?.isUnderageBlocked?.()) return false;
        if (!checkAIConsent()) {
            promptAIConsent(() => toggleMayaAvatarAgent(deps));
            return false;
        }
        positionMayaWidget(deps.document);
        win.MayaConcierge.toggle();
        return true;
    }
    return openMayaAvatarAgent(deps);
}

/**
 * Resets internal singleton loader state for automated unit tests.
 */
export function _resetMayaAgentStateForTests() {
    loadPromise = null;
    complianceListenerBound = false;
}

if (typeof window !== 'undefined') {
    window.openMayaAgent = openMayaAvatarAgent;
    window._openMayaConcierge = openMayaAvatarAgent;
}
