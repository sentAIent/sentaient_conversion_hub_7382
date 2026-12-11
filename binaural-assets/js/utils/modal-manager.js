/**
 * Modal Manager - Centralized modal control
 * Prevents multiple modals from overlapping and manages z-index
 */

const modalStack = [];
let currentModal = null;

/**
 * Open a modal and close any previously open modals
 * @param {string} modalId - ID of the modal element
 */
export function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) {
        console.warn(`[ModalManager] Modal not found: ${modalId}`);
        return false;
    }

    // Close previous modal if exists
    if (currentModal && currentModal !== modalId) {
        closeModal(currentModal, false);
    }

    // Open the requested modal
    modal.classList.remove('hidden');
    modal.classList.add('active');
    currentModal = modalId;
    modalStack.push(modalId);

    // Prevent body scroll
    // document.body.style.overflow = 'hidden'; // FIX: Removed to allow scrolling

    console.log(`[ModalManager] Opened modal: ${modalId}`);
    return true;
}

/**
 * Close a modal
 * @param {string} modalId - ID of the modal element
 * @param {boolean} restoreBodyScroll - Whether to restore body scrolling
 */
export function closeModal(modalId, restoreBodyScroll = true) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    modal.classList.add('hidden');
    modal.classList.remove('active');

    // Remove from stack
    const index = modalStack.indexOf(modalId);
    if (index > -1) {
        modalStack.splice(index, 1);
    }

    // Update current modal
    if (currentModal === modalId) {
        currentModal = modalStack.length > 0 ? modalStack[modalStack.length - 1] : null;
    }

    // Restore body scroll if no modals open
    if (restoreBodyScroll && modalStack.length === 0) {
        // document.body.style.overflow = '';
    }

    console.log(`[ModalManager] Closed modal: ${modalId}`);
}

/**
 * Close all open modals
 */
export function closeAllModals() {
    [...modalStack].forEach(modalId => {
        closeModal(modalId, false);
    });
    // document.body.style.overflow = '';
    modalStack.length = 0;
    currentModal = null;
    console.log('[ModalManager] All modals closed');
}

/**
 * Check if a modal is currently open
 * @param {string} modalId - ID of the modal
 * @returns {boolean}
 */
export function isModalOpen(modalId) {
    return currentModal === modalId;
}

/**
 * Get currently open modal ID
 * @returns {string|null}
 */
export function getCurrentModal() {
    return currentModal;
}

/**
 * Initialize modal manager - set up global ESC key handler
 */
export function initModalManager() {
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && currentModal) {
            closeModal(currentModal);
        }
    });

    // Set up click-outside-to-close for all modals
    document.addEventListener('click', (e) => {
        if (currentModal) {
            const modal = document.getElementById(currentModal);
            if (modal && e.target === modal) {
                closeModal(currentModal);
            }
        }
    });

    console.log('[ModalManager] Initialized');
}

/**
 * Canonical popup priority table (higher runs first).
 */
export const FLOW_PRIORITY = {
    COMPLIANCE: 100,
    COOKIE_CONSENT: 80,
    INTENT_SURVEY: 60,
    TUTORIAL: 50,
    PWA_INSTALL: 30,
    FEEDBACK_SURVEY: 20,
    EMAIL_CAPTURE: 10,
    EXIT_INTENT: 5
};

const POPUP_SELECTORS = [
    '#complianceModal',
    '#cookieConsentBanner',
    '#intentSurveyModal',
    '#mindwave-tutorial-panel.open',
    '#emailCaptureModal',
    '#exitIntentModal',
    '#feedbackSurveyModal',
    '#disclaimerModal',
    '#authModal',
    '#pricingModal',
    '#paywall-modal',
    '#aiConsentModal',
    '#pwaInstallBanner',
    '#installPrompt',
    '#pwaLockScreen',
    '#profileModal',
    '#journeyModal',
    '#upgradePromptModal',
    '.modal.active'
];

function isElementVisible(el) {
    if (!el) return false;
    if (el.id === 'mindwave-tutorial-panel') {
        return Boolean(el.classList && el.classList.contains('open'));
    }
    if (el.classList && el.classList.contains('hidden')) return false;
    if (el.style && el.style.display === 'none') return false;
    if (el.classList && el.classList.contains('modal') && !el.classList.contains('active')) {
        return false;
    }
    return true;
}

/**
 * Modal Flow Manager
 * Sequences high-priority UI flows to prevent overlapping modals.
 */
class ModalFlowManager {
    constructor() {
        this.queue = [];
        this.isProcessing = false;
        this.currentFlow = null;
        this._idleWaiters = [];
        this._complianceOverride = null;
    }

    /**
     * Override or clear the compliance gate check (useful for tests or explicit unlocks).
     * @param {boolean|null} passed
     */
    setComplianceGate(passed = true) {
        this._complianceOverride = passed === null ? null : Boolean(passed);
    }

    /**
     * Whether the user indicated they are under the minimum age requirement.
     * @returns {boolean}
     */
    isUnderageBlocked() {
        try {
            return typeof sessionStorage !== 'undefined' && sessionStorage.getItem('mindwave_underage_blocked') === 'true';
        } catch (e) {
            return false;
        }
    }

    /**
     * Whether the global compliance gate (Age Verification) has been completed.
     * @returns {boolean}
     */
    isComplianceComplete() {
        if (this._complianceOverride !== null) {
            return this._complianceOverride;
        }
        if (this.isUnderageBlocked()) {
            return false;
        }
        try {
            return typeof localStorage !== 'undefined' && Boolean(localStorage.getItem('mindwave_compliant'));
        } catch (e) {
            return false;
        }
    }

    /**
     * Check whether any MindWave popup, modal, or consent banner is currently visible.
     * @returns {boolean}
     */
    isAnyModalVisible() {
        if (typeof document === 'undefined' || typeof document.querySelector !== 'function') {
            return false;
        }
        for (const selector of POPUP_SELECTORS) {
            const el = document.querySelector(selector);
            if (isElementVisible(el)) {
                return true;
            }
        }
        return false;
    }

    /**
     * True when a flow is running or a popup/modal is visible on screen.
     * @returns {boolean}
     */
    isBusy() {
        return this.isProcessing || this.isAnyModalVisible();
    }

    /**
     * Resolves once all queued and active flows have finished.
     * @returns {Promise<void>}
     */
    whenIdle() {
        if (!this.isProcessing && this.queue.length === 0) {
            return Promise.resolve();
        }
        return new Promise((resolve) => {
            this._idleWaiters.push(resolve);
        });
    }

    _notifyIdleIfDone() {
        if (!this.isProcessing && this.queue.length === 0 && this._idleWaiters.length > 0) {
            const waiters = this._idleWaiters.splice(0, this._idleWaiters.length);
            waiters.forEach((resolve) => resolve());
        }
    }

    /**
     * Reset queue and state (primarily for testing).
     */
    reset() {
        this.queue = [];
        this.isProcessing = false;
        this.currentFlow = null;
        this._complianceOverride = null;
        this._notifyIdleIfDone();
    }

    /**
     * Add a modal flow to the queue.
     * @param {string} id - Unique ID for the flow
     * @param {Function} fn - Function that returns a Promise (resolves when flow DONE)
     * @param {number} priority - Higher priority runs first
     */
    enqueue(id, fn, priority = 10) {
        if (this.currentFlow === id || this.queue.some(item => item.id === id)) return;
        this.queue.push({ id, fn, priority });
        this.queue.sort((a, b) => b.priority - a.priority);
        console.log(`[ModalManager] Enqueued flow: ${id} (priority: ${priority})`);
        this.process();
    }

    async process() {
        if (this.isProcessing || this.queue.length === 0) {
            this._notifyIdleIfDone();
            return;
        }
        this.isProcessing = true;
        const next = this.queue.shift();
        this.currentFlow = next.id;
        console.log(`[ModalManager] Processing flow: ${next.id}`);
        let result;
        try {
            result = await next.fn();
        } catch (e) {
            console.error(`[ModalManager] Error in flow ${next.id}:`, e);
        }
        this.isProcessing = false;
        this.currentFlow = null;

        if (this.queue.length === 0) {
            this._notifyIdleIfDone();
            return;
        }

        const wasSkipped = result === false || (result && result.shown === false);
        if (wasSkipped) {
            Promise.resolve().then(() => this.process());
        } else {
            setTimeout(() => this.process(), 450); // Clean transition gap between visible popups
        }
    }
}

export const flowManager = new ModalFlowManager();
if (typeof window !== 'undefined') {
    window.modalFlowManager = flowManager;
    window.FLOW_PRIORITY = FLOW_PRIORITY;
}
