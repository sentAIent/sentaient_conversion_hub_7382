/**
 * compliance.js
 * Handles the Global Compliance Onboarding Gate (Age Verification, Medical Disclaimer, Cookie Consent).
 */

import { state } from './state.js';

function dispatchComplianceAccepted() {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        window.dispatchEvent(new CustomEvent('mindwave:compliance-accepted'));
    }
}

function isUnderageSession() {
    try {
        return typeof sessionStorage !== 'undefined' && sessionStorage.getItem('mindwave_underage_blocked') === 'true';
    } catch (e) {
        return false;
    }
}

export function initCompliance() {
    const complianceModal = document.getElementById('complianceModal');
    if (!complianceModal) {
        return Promise.resolve({ shown: false });
    }

    // Check if user has already accepted the compliance gate (and is not underage-blocked)
    const isCompliant = localStorage.getItem('mindwave_compliant') && !isUnderageSession();
    if (isCompliant) {
        // User already accepted. Sync safety disclaimer & setup analytics based on their preference
        state.disclaimerAccepted = true;
        localStorage.setItem('mindwave_disclaimer_accepted', 'true');
        setupAnalytics();
        dispatchComplianceAccepted();
        return Promise.resolve({ shown: false });
    }

    return new Promise((resolve) => {
        // Escape #appOverlay (z-10, pointer-events-none) so modal sits at root stacking context
        if (typeof document.body?.appendChild === 'function' && complianceModal.parentElement && complianceModal.parentElement !== document.body) {
            document.body.appendChild(complianceModal);
        }

        // Show modal above all other overlays, freeze background, and ensure pointer events work
        complianceModal.style.zIndex = '10050';
        complianceModal.style.pointerEvents = 'auto';
        complianceModal.classList.remove('hidden', 'fade-out');
        document.body.classList.add('overflow-hidden');

        // Optional: If you have an app wrapper that can be blurred
        const appWrapper = document.getElementById('appWrapper');
        if (appWrapper) appWrapper.style.filter = 'blur(10px)';

        const ageCheck = document.getElementById('complianceAge');
        const medCheck = document.getElementById('complianceMedical');
        const analyticsCheck = document.getElementById('complianceAnalytics');
        const acceptBtn = document.getElementById('complianceAcceptBtn');
        const underageBtn = document.getElementById('complianceUnderageBtn');

        if (!ageCheck || !medCheck || !acceptBtn) {
            resolve({ shown: false });
            return;
        }

        const showUnderageNotice = () => {
            try {
                if (typeof sessionStorage !== 'undefined') {
                    sessionStorage.setItem('mindwave_underage_blocked', 'true');
                }
            } catch (e) {}
            localStorage.removeItem('mindwave_compliant');
            localStorage.setItem('mindwave_analytics_consent', 'false');
            window.analyticsDisabled = true;

            const card = complianceModal.firstElementChild || complianceModal;
            card.innerHTML = `
                <div class="p-8 text-center space-y-4">
                    <div class="w-12 h-12 mx-auto rounded-full bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400 text-xl font-bold">16+</div>
                    <h2 class="text-xl font-bold text-white">Age Restriction (16+)</h2>
                    <p class="text-sm text-[var(--text-muted)] leading-relaxed">
                        MindWave is restricted to users 16 years of age or older. We do not collect personal information or allow access to the app if you do not meet the age requirement.
                    </p>
                </div>
            `;
        };

        if (isUnderageSession()) {
            showUnderageNotice();
            return;
        }

        // Default analytics to true, user can uncheck it if they want
        if (analyticsCheck) {
            analyticsCheck.checked = true;
        }

        function validate() {
            if (ageCheck.checked && medCheck.checked) {
                acceptBtn.disabled = false;
                acceptBtn.classList.remove('opacity-50', 'cursor-not-allowed');
                acceptBtn.classList.add('hover:bg-[var(--accent)]', 'hover:text-white', 'shadow-[0_0_15px_var(--accent-glow)]');
            } else {
                acceptBtn.disabled = true;
                acceptBtn.classList.add('opacity-50', 'cursor-not-allowed');
                acceptBtn.classList.remove('hover:bg-[var(--accent)]', 'hover:text-white', 'shadow-[0_0_15px_var(--accent-glow)]');
            }
        }

        // Keep latest resolver on the element so repeated initCompliance calls never bind duplicate listeners
        complianceModal._resolveFlow = resolve;

        if (complianceModal.dataset.bound !== 'true') {
            complianceModal.dataset.bound = 'true';
            ageCheck.addEventListener('change', validate);
            medCheck.addEventListener('change', validate);

            acceptBtn.addEventListener('click', () => {
                if (acceptBtn.disabled) return;

                const analyticsEnabled = analyticsCheck ? analyticsCheck.checked : true;

                // Save compliance, cookie preference, and safety disclaimer state together
                try {
                    if (typeof sessionStorage !== 'undefined') {
                        sessionStorage.removeItem('mindwave_underage_blocked');
                    }
                } catch (e) {}
                localStorage.setItem('mindwave_compliant', Date.now().toString());
                localStorage.setItem('mindwave_analytics_consent', analyticsEnabled ? 'true' : 'false');
                localStorage.setItem('mw_cookie_consent', analyticsEnabled ? 'accepted' : 'rejected');
                localStorage.setItem('mindwave_disclaimer_accepted', 'true');
                state.disclaimerAccepted = true;

                // Apply analytics settings immediately
                setupAnalytics();
                dispatchComplianceAccepted();

                // Hide modal
                complianceModal.classList.add('fade-out');
                setTimeout(() => {
                    complianceModal.classList.add('hidden');
                    document.body.classList.remove('overflow-hidden');
                    const wrapper = document.getElementById('appWrapper');
                    if (wrapper) wrapper.style.filter = 'none';
                    if (typeof complianceModal._resolveFlow === 'function') {
                        const done = complianceModal._resolveFlow;
                        complianceModal._resolveFlow = null;
                        done({ shown: true });
                    }
                }, 300);
            });

            if (underageBtn) {
                underageBtn.addEventListener('click', showUnderageNotice);
            }
        }

        validate();
    });
}

export function initCookieConsent() {
    const isNative = typeof window !== 'undefined' && window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform();
    const banner = document.getElementById('cookieConsentBanner');

    if (isNative || !banner || localStorage.getItem('mw_cookie_consent')) {
        return Promise.resolve({ shown: false });
    }

    return new Promise((resolve) => {
        if (typeof document.body?.appendChild === 'function' && banner.parentElement && banner.parentElement !== document.body) {
            document.body.appendChild(banner);
        }
        banner.style.zIndex = '10020';
        banner.style.pointerEvents = 'auto';
        banner.classList.remove('hidden');
        banner.classList.add('flex');
        banner._resolveFlow = resolve;

        const finish = (accepted) => {
            localStorage.setItem('mw_cookie_consent', accepted ? 'accepted' : 'rejected');
            localStorage.setItem('mindwave_analytics_consent', accepted ? 'true' : 'false');
            setupAnalytics();
            banner.classList.add('hidden');
            banner.classList.remove('flex');
            if (typeof banner._resolveFlow === 'function') {
                const done = banner._resolveFlow;
                banner._resolveFlow = null;
                done({ shown: true });
            }
        };

        if (banner.dataset.bound !== 'true') {
            banner.dataset.bound = 'true';
            document.getElementById('acceptCookiesBtn')?.addEventListener('click', () => finish(true));
            document.getElementById('rejectCookiesBtn')?.addEventListener('click', () => finish(false));
        }
    });
}

function loadSentaientTracker() {
    if (typeof document === 'undefined' || !document.head) return;
    if (typeof document.querySelector === 'function' && document.querySelector('script[src*="/sentaient-tracker.js"]')) return;
    const isNative = typeof window !== 'undefined' && window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform();
    if (isNative) return;
    const s = document.createElement('script');
    s.src = '/sentaient-tracker.js';
    s.defer = true;
    document.head.appendChild(s);
}

function setupAnalytics() {
    const analyticsConsent = localStorage.getItem('mindwave_analytics_consent') === 'true';
    const compliant = Boolean(localStorage.getItem('mindwave_compliant')) && !isUnderageSession();
    if (!analyticsConsent || !compliant) {
        console.log('[Compliance] Analytics tracking disabled by user preference.');
        window.analyticsDisabled = true;
    } else {
        console.log('[Compliance] Analytics tracking enabled.');
        window.analyticsDisabled = false;
        import('./utils/analytics.js')
            .then((m) => m.initAnalytics && m.initAnalytics())
            .catch(() => {});
        loadSentaientTracker();
    }
}
