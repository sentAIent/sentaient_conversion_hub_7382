import './setup_mock.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { flowManager, FLOW_PRIORITY } from '../binaural-assets/js/utils/modal-manager.js';
import { initCompliance, initCookieConsent } from '../binaural-assets/js/compliance.js';
import { getLocalDateKey, shouldShowDailyIntentSurvey, initIntentSurvey } from '../binaural-assets/js/ui/intent-survey.js';
import { state } from '../binaural-assets/js/state.js';

function createMockClassList(initial = []) {
    const set = new Set(initial);
    return {
        add: (...cls) => cls.forEach((c) => set.add(c)),
        remove: (...cls) => cls.forEach((c) => set.delete(c)),
        contains: (c) => set.has(c),
        toggle: (c, force) => {
            if (force === undefined) {
                if (set.has(c)) set.delete(c);
                else set.add(c);
            } else if (force) {
                set.add(c);
            } else {
                set.delete(c);
            }
        }
    };
}

function createMockElement(id, classes = []) {
    const listeners = new Map();
    return {
        id,
        classList: createMockClassList(classes),
        style: {},
        dataset: {},
        checked: false,
        disabled: true,
        addEventListener: (type, fn) => {
            if (!listeners.has(type)) listeners.set(type, []);
            listeners.get(type).push(fn);
        },
        dispatch: (type) => {
            const list = listeners.get(type) || [];
            list.forEach((fn) => fn({ target: this }));
        }
    };
}

test('1. FLOW_PRIORITY enforces Age Verification first and strict descending order', () => {
    assert.equal(FLOW_PRIORITY.COMPLIANCE, 100);
    assert.ok(FLOW_PRIORITY.COMPLIANCE > FLOW_PRIORITY.COOKIE_CONSENT);
    assert.ok(FLOW_PRIORITY.COOKIE_CONSENT > FLOW_PRIORITY.INTENT_SURVEY);
    assert.ok(FLOW_PRIORITY.INTENT_SURVEY > FLOW_PRIORITY.TUTORIAL);
    assert.ok(FLOW_PRIORITY.TUTORIAL > FLOW_PRIORITY.PWA_INSTALL);
    assert.ok(FLOW_PRIORITY.PWA_INSTALL > FLOW_PRIORITY.FEEDBACK_SURVEY);
    assert.ok(FLOW_PRIORITY.FEEDBACK_SURVEY > FLOW_PRIORITY.EMAIL_CAPTURE);
    assert.ok(FLOW_PRIORITY.EMAIL_CAPTURE > FLOW_PRIORITY.EXIT_INTENT);
});

test('2. ModalFlowManager runs one popup at a time in strict priority order', async () => {
    flowManager.reset();
    const executionOrder = [];
    let concurrentActive = 0;
    let maxConcurrent = 0;
    let releaseCompliance;

    flowManager.enqueue('compliance', () => new Promise((resolve) => {
        concurrentActive++;
        maxConcurrent = Math.max(maxConcurrent, concurrentActive);
        executionOrder.push('compliance');
        releaseCompliance = () => {
            concurrentActive--;
            resolve({ shown: true });
        };
    }), FLOW_PRIORITY.COMPLIANCE);

    // Enqueue lower-priority flows out of order while compliance is still open
    const makeStep = (name) => () => new Promise((resolve) => {
        concurrentActive++;
        maxConcurrent = Math.max(maxConcurrent, concurrentActive);
        executionOrder.push(name);
        setTimeout(() => {
            concurrentActive--;
            resolve({ shown: true });
        }, 10);
    });

    flowManager.enqueue('email_capture', makeStep('email_capture'), FLOW_PRIORITY.EMAIL_CAPTURE);
    flowManager.enqueue('tutorial_walkthrough', makeStep('tutorial_walkthrough'), FLOW_PRIORITY.TUTORIAL);
    flowManager.enqueue('cookie_consent', makeStep('cookie_consent'), FLOW_PRIORITY.COOKIE_CONSENT);
    flowManager.enqueue('feedback_survey', makeStep('feedback_survey'), FLOW_PRIORITY.FEEDBACK_SURVEY);
    flowManager.enqueue('pwa_install', makeStep('pwa_install'), FLOW_PRIORITY.PWA_INSTALL);
    flowManager.enqueue('intent_survey', makeStep('intent_survey'), FLOW_PRIORITY.INTENT_SURVEY);

    // Only compliance should have started so far
    assert.deepEqual(executionOrder, ['compliance']);
    assert.equal(flowManager.currentFlow, 'compliance');
    assert.equal(flowManager.isBusy(), true);

    releaseCompliance();
    await flowManager.whenIdle();

    assert.equal(maxConcurrent, 1, 'Never more than one popup should run concurrently');
    assert.deepEqual(executionOrder, [
        'compliance',
        'cookie_consent',
        'intent_survey',
        'tutorial_walkthrough',
        'pwa_install',
        'feedback_survey',
        'email_capture'
    ]);
    assert.equal(flowManager.isProcessing, false);
});

test('3. Skipped flows advance immediately and duplicate IDs are deduplicated', async () => {
    flowManager.reset();
    const runs = [];
    let releaseFirst;

    flowManager.enqueue('compliance', () => new Promise((resolve) => {
        runs.push('compliance');
        releaseFirst = () => resolve({ shown: false });
    }), FLOW_PRIORITY.COMPLIANCE);

    // Duplicate of currently running flow should be ignored
    flowManager.enqueue('compliance', async () => {
        runs.push('compliance_dup');
    }, FLOW_PRIORITY.COMPLIANCE);

    // Skipped flow + queued duplicate
    flowManager.enqueue('cookie_consent', async () => {
        runs.push('cookie_consent');
        return { shown: false };
    }, FLOW_PRIORITY.COOKIE_CONSENT);
    flowManager.enqueue('cookie_consent', async () => {
        runs.push('cookie_consent_dup');
    }, FLOW_PRIORITY.COOKIE_CONSENT);

    flowManager.enqueue('intent_survey', async () => {
        runs.push('intent_survey');
        return { shown: true };
    }, FLOW_PRIORITY.INTENT_SURVEY);

    const start = Date.now();
    releaseFirst();
    await flowManager.whenIdle();
    const elapsed = Date.now() - start;

    assert.deepEqual(runs, ['compliance', 'cookie_consent', 'intent_survey']);
    assert.ok(elapsed < 400, `Skipped flows should not incur 450ms delay (elapsed=${elapsed}ms)`);
});

test('4. isComplianceComplete() and isBusy() guard reactive popups cleanly', () => {
    flowManager.reset();
    localStorage.clear();

    assert.equal(flowManager.isComplianceComplete(), false);

    // Simulate closed .modal (like #videoModal in mindwave.html) vs open #complianceModal
    const closedVideoModal = createMockElement('videoModal', ['modal']);
    const visibleCompliance = createMockElement('complianceModal', ['fixed']);
    const hiddenBanner = createMockElement('cookieConsentBanner', ['hidden']);

    const origQuerySelector = document.querySelector;
    document.querySelector = (sel) => {
        if (sel === '.modal.active') return null;
        if (sel === '#complianceModal') return visibleCompliance;
        if (sel === '#cookieConsentBanner') return hiddenBanner;
        if (sel === '#videoModal') return closedVideoModal;
        return null;
    };

    try {
        assert.equal(flowManager.isAnyModalVisible(), true);
        assert.equal(flowManager.isBusy(), true);

        visibleCompliance.classList.add('hidden');
        assert.equal(flowManager.isAnyModalVisible(), false);
        assert.equal(flowManager.isBusy(), false);

        localStorage.setItem('mindwave_compliant', '12345');
        assert.equal(flowManager.isComplianceComplete(), true);
    } finally {
        document.querySelector = origQuerySelector;
    }
});

test('5. initCompliance resolves after Age Verification + Medical Disclaimer and skips duplicate cookie banner', async () => {
    localStorage.clear();
    state.disclaimerAccepted = false;

    const complianceModal = createMockElement('complianceModal', ['fixed', 'hidden']);
    const ageCheck = createMockElement('complianceAge');
    const medCheck = createMockElement('complianceMedical');
    const analyticsCheck = createMockElement('complianceAnalytics');
    const acceptBtn = createMockElement('complianceAcceptBtn');
    const cookieBanner = createMockElement('cookieConsentBanner', ['hidden']);
    const appWrapper = createMockElement('appWrapper');
    const bodyClasses = createMockClassList();

    const elements = {
        complianceModal,
        complianceAge: ageCheck,
        complianceMedical: medCheck,
        complianceAnalytics: analyticsCheck,
        complianceAcceptBtn: acceptBtn,
        cookieConsentBanner: cookieBanner,
        appWrapper
    };

    const origGetEl = document.getElementById;
    const origBody = document.body;
    document.getElementById = (id) => elements[id] || null;
    document.body = { ...origBody, classList: bodyClasses };

    try {
        const compliancePromise = initCompliance();

        // Modal should now be visible with z-index 10050 and button disabled
        assert.equal(complianceModal.classList.contains('hidden'), false);
        assert.equal(complianceModal.style.zIndex, '10050');
        assert.equal(acceptBtn.disabled, true);

        // Checking only age is insufficient
        ageCheck.checked = true;
        ageCheck.dispatch('change');
        assert.equal(acceptBtn.disabled, true);

        // Checking medical enables Accept & Continue
        medCheck.checked = true;
        medCheck.dispatch('change');
        assert.equal(acceptBtn.disabled, false);

        acceptBtn.dispatch('click');
        const res = await compliancePromise;

        assert.deepEqual(res, { shown: true });
        assert.ok(localStorage.getItem('mindwave_compliant'));
        assert.equal(localStorage.getItem('mw_cookie_consent'), 'accepted');
        assert.equal(localStorage.getItem('mindwave_disclaimer_accepted'), 'true');
        assert.equal(state.disclaimerAccepted, true);
        assert.equal(complianceModal.classList.contains('hidden'), true);

        // Next in queue: initCookieConsent should skip since cookie preference was already saved
        const cookieRes = await initCookieConsent();
        assert.deepEqual(cookieRes, { shown: false });
        assert.equal(cookieBanner.classList.contains('hidden'), true);
    } finally {
        document.getElementById = origGetEl;
        document.body = origBody;
    }
});

test('6. mindwave.html and pwa-install.js disable install auto-popups and enforce layering', () => {
    const cwd = process.cwd();
    const html = fs.readFileSync(path.join(cwd, 'mindwave.html'), 'utf8');
    const pwaJs = fs.readFileSync(path.join(cwd, 'binaural-assets/js/utils/pwa-install.js'), 'utf8');

    assert.ok(html.includes('id="complianceModal" class="fixed inset-0 z-[10050]'), 'complianceModal should have z-[10050]');
    assert.ok(html.includes('id="cookieConsentBanner" class="hidden fixed bottom-0 left-0 right-0 bg-[#0f172a] border-t border-white/10 p-4 z-[10020]'), 'cookieConsentBanner should have z-[10020]');
    assert.equal(html.includes("Simple cookie consent logic (Web only)"), false, 'Uncoordinated inline cookie banner script must be removed');
    assert.equal(html.includes("window.modalFlowManager.enqueue('pwa_install'"), false, 'Install MindWave auto-popup must not enqueue');
    assert.equal(html.includes("installPrompt.style.display = 'flex'"), false, 'Install MindWave popup must never auto-show');
    assert.equal(pwaJs.includes('setTimeout(showInstallBanner, 30000)'), false, 'Duplicate pwa-install.js banner timer must be removed');
});

test('7. Daily goal/focus survey is skipped on Day 1 and shown once per day starting Day 2', () => {
    localStorage.clear();

    const now = new Date();
    const day1 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 0, 0);
    const day1Later = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 0);
    const day2 = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0, 0);
    const day3 = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 9, 0, 0);

    // Day 1: first visit should skip daily goal popup and record first_visit_date
    assert.equal(shouldShowDailyIntentSurvey(day1), false);
    assert.equal(localStorage.getItem('mindwave_first_visit_date'), getLocalDateKey(day1));

    let capturedMeta = null;
    const shownDay1 = initIntentSurvey((_intent, meta) => {
        capturedMeta = meta;
    });
    assert.equal(shownDay1, false);
    assert.deepEqual(capturedMeta, { skipped: true });

    // Still Day 1 (later same day): stays suppressed
    assert.equal(shouldShowDailyIntentSurvey(day1Later), false);

    // Day 2: should show once
    assert.equal(shouldShowDailyIntentSurvey(day2), true);

    // After user answers on Day 2, should not show again on Day 2
    localStorage.setItem('mindwave_intent_prompt_date', getLocalDateKey(day2));
    assert.equal(shouldShowDailyIntentSurvey(day2), false);

    // Day 3: should show again on the next day
    assert.equal(shouldShowDailyIntentSurvey(day3), true);
});
