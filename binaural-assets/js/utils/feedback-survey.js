/**
 * User Feedback Survey System
 * Measures product-market fit, feature value, and emotional resonance
 */

import {
    db,
    auth as firebaseAuth,
    collection,
    addDoc,
    serverTimestamp
} from '../services/firebase.js';
import { flowManager, FLOW_PRIORITY } from './modal-manager.js';

// Survey trigger conditions
const TRIGGER_CONDITIONS = {
    AFTER_FIRST_SESSION: 'after_first_session',
    AFTER_THIRD_SESSION: 'after_third_session',
    AFTER_WEEK: 'after_week',
    BEFORE_UPGRADE: 'before_upgrade',
    AFTER_UPGRADE: 'after_upgrade',
    MANUAL: 'manual'
};

/**
 * Show feedback survey
 * @param {string} triggerType - Why survey is being shown
 * @param {Function|null} onClose - Optional callback invoked when modal closes
 */
export function showFeedbackSurvey(triggerType = TRIGGER_CONDITIONS.MANUAL, onClose = null) {
    if (document.getElementById('feedbackSurveyModal')) {
        if (typeof onClose === 'function') onClose({ shown: false });
        return;
    }

    // Don't show if already completed recently
    const lastSurvey = localStorage.getItem('mindwave_last_survey');
    const daysSinceLastSurvey = lastSurvey ? (Date.now() - parseInt(lastSurvey)) / (1000 * 60 * 60 * 24) : 999;

    // Only show survey once per week unless manual
    if (triggerType !== TRIGGER_CONDITIONS.MANUAL && daysSinceLastSurvey < 7) {
        console.log('[Survey] Skipping - surveyed recently');
        if (typeof onClose === 'function') onClose({ shown: false });
        return;
    }

    const modal = createSurveyModal(triggerType, onClose);
    document.body.appendChild(modal);

    // Track survey shown
    if (window.trackFeatureUse) {
        window.trackFeatureUse('survey_shown', triggerType);
    }
}

/**
 * Create survey modal
 */
function createSurveyModal(triggerType, onClose = null) {
    const modal = document.createElement('div');
    modal.id = 'feedbackSurveyModal';
    // Use consistent overlay styles
    modal.className = 'fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md opacity-0 transition-opacity duration-300 survey-contrast-fix';

    // We'll animate opacity in after append
    setTimeout(() => modal.classList.remove('opacity-0'), 10);

    modal.innerHTML = `
        <div class="glass-card w-full max-w-xl max-h-[90vh] overflow-y-auto custom-scrollbar p-6 md:p-10 rounded-3xl relative flex flex-col gap-6 shadow-2xl border border-white/10">
            
            <!-- Close Button -->
            <button type="button" id="closeSurveyBtn" class="absolute top-4 right-4 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-all z-10">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>

            <!-- Header -->
            <div class="text-center space-y-2 mt-2">
                <div class="text-5xl mb-4 animate-bounce-subtle">💫</div>
                <h2 class="text-2xl md:text-3xl font-bold bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent">
                    Help Us Improve
                </h2>
                <p class="text-sm text-[var(--text-muted)]">
                    Your feedback shapes the future of MindWave
                </p>
            </div>

            <!-- Survey Form -->
            <form id="feedbackSurveyForm" novalidate class="flex flex-col gap-8">
                
                <!-- Question 1: NPS Score -->
                <div class="space-y-3" id="npsQuestionGroup">
                    <label class="block text-sm font-bold text-white">
                        How likely are you to recommend MindWave? *
                    </label>
                    <div class="flex flex-wrap gap-2 justify-center">
                        ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(score => `
                            <button type="button" class="nps-btn w-10 h-10 rounded-xl bg-white/5 border border-white/10 text-[var(--text-muted)] font-bold hover:bg-white/10 hover:border-[var(--accent)] hover:text-white transition-all focus:outline-none" data-score="${score}">
                                ${score}
                            </button>
                        `).join('')}
                    </div>
                    <div class="flex justify-between text-[10px] uppercase tracking-wider text-[var(--text-muted)] px-2">
                        <span>Not likely</span>
                        <span>Extremely likely</span>
                    </div>
                    <input type="hidden" name="nps_score" id="nps_score">
                </div>

                <!-- Question 2: Experience -->
                <div class="space-y-3">
                    <label class="block text-sm font-bold text-white">
                        How would you describe your experience? *
                    </label>
                    <div class="relative">
                        <select name="experience" class="w-full bg-black/20 border border-white/10 rounded-xl p-3 text-sm text-white focus:border-[var(--accent)] outline-none appearance-none cursor-pointer hover:bg-black/30 transition-all">
                            <option value="">Select an option...</option>
                            <option value="life_changing">🌟 Life-changing</option>
                            <option value="very_helpful">😊 Very helpful</option>
                            <option value="somewhat_helpful">👍 Somewhat helpful</option>
                            <option value="neutral">😐 Neutral</option>
                            <option value="disappointing">😞 Disappointing</option>
                        </select>
                        <div class="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-white/50">▼</div>
                    </div>
                </div>

                <!-- Question 3: Features -->
                <div class="space-y-3">
                    <label class="block text-sm font-bold text-white">
                        What feature creates the most value? *
                    </label>
                    <div class="relative">
                        <select name="best_feature" class="w-full bg-black/20 border border-white/10 rounded-xl p-3 text-sm text-white focus:border-[var(--accent)] outline-none appearance-none cursor-pointer hover:bg-black/30 transition-all">
                            <option value="">Select a feature...</option>
                            <option value="binaural_beats">🎵 Binaural Beats</option>
                            <option value="visualizer">✨ Visual Meditations</option>
                            <option value="sleep_stories">😴 Sleep Stories</option>
                            <option value="journey_program">🧘 Journey Program</option>
                            <option value="custom_mixes">🎛️ Custom Mixes</option>
                            <option value="ambient_sounds">🌊 Ambient Soundscapes</option>
                        </select>
                        <div class="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-white/50">▼</div>
                    </div>
                </div>

                <!-- Visual Styles -->
                <div class="space-y-3">
                    <label class="block text-sm font-bold text-white">
                        What are your favorite visual styles and combinations?
                    </label>
                    <input type="text" name="favorite_visuals" placeholder="e.g. Interstellar with Gamma waves..." class="w-[100%] bg-black/20 border border-white/10 rounded-xl p-3 text-sm text-white focus:border-[var(--accent)] outline-none placeholder:text-white/20">
                </div>

                <!-- Improvements -->
                <div class="space-y-3">
                    <label class="block text-sm font-bold text-white">
                        What would make MindWave better?
                    </label>
                    <textarea name="improvements" rows="3" placeholder="Share your ideas..." class="w-full bg-black/20 border border-white/10 rounded-xl p-3 text-sm text-white focus:border-[var(--accent)] outline-none resize-none placeholder:text-white/20"></textarea>
                </div>

                <!-- Inline Validation Message -->
                <div id="surveyFormError" class="hidden rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2.5 text-xs text-rose-200 font-medium" role="alert"></div>

                <!-- Submit Button -->
                <button type="submit" id="submitSurveyBtn" class="w-full py-4 rounded-xl font-bold text-base uppercase tracking-wide bg-[var(--accent)] text-[var(--bg-main)] hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-[var(--accent-glow)]">
                    ✨ Submit Feedback
                </button>
                
                <p class="text-center text-xs text-[var(--text-muted)] opacity-60">
                    Thank you for your support! 🙏
                </p>
            </form>
        </div>

        <style>
            .nps-btn.selected {
                background: var(--accent) !important;
                border-color: var(--accent) !important;
                color: var(--bg-main) !important;
                box-shadow: 0 0 15px var(--accent-glow);
                transform: scale(1.05);
            }
        </style>
    `;

    // Set up event handlers
    setupSurveyHandlers(modal, triggerType, onClose);

    return modal;
}



/**
 * Set up survey event handlers
 */
function setupSurveyHandlers(modal, triggerType, onClose = null) {
    let closed = false;
    let escHandler = null;
    const finishSurvey = () => {
        if (closed) return;
        closed = true;
        if (escHandler) {
            document.removeEventListener('keydown', escHandler);
            escHandler = null;
        }
        if (modal.parentNode) modal.remove();
        if (typeof onClose === 'function') onClose({ shown: true });
    };
    modal._finishSurvey = finishSurvey;

    // Close button
    const closeBtn = modal.querySelector('#closeSurveyBtn');
    closeBtn.addEventListener('click', () => {
        finishSurvey();

        if (window.trackFeatureUse) {
            window.trackFeatureUse('survey_closed', 'dismissed');
        }
    });

    // Backdrop & Escape dismiss
    modal.addEventListener('click', (e) => {
        if (e.target === modal) finishSurvey();
    });
    escHandler = (e) => {
        if (e.key === 'Escape') finishSurvey();
    };
    document.addEventListener('keydown', escHandler);

    // NPS score buttons & inline validation clearing
    const npsButtons = modal.querySelectorAll('.nps-btn');
    const npsInput = modal.querySelector('#nps_score');
    const form = modal.querySelector('#feedbackSurveyForm');
    const submitBtn = modal.querySelector('#submitSurveyBtn');
    const errorBanner = modal.querySelector('#surveyFormError');
    const npsGroup = modal.querySelector('#npsQuestionGroup');
    const experienceSelect = form?.querySelector('select[name="experience"]');
    const bestFeatureSelect = form?.querySelector('select[name="best_feature"]');

    const clearFormError = () => {
        if (errorBanner) {
            errorBanner.textContent = '';
            errorBanner.classList.add('hidden');
        }
    };

    const showFormError = (msg) => {
        if (errorBanner) {
            errorBanner.textContent = msg;
            errorBanner.classList.remove('hidden');
        }
    };

    npsButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            npsButtons.forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            npsInput.value = btn.dataset.score;
            clearFormError();
        });
    });

    experienceSelect?.addEventListener('change', clearFormError);
    bestFeatureSelect?.addEventListener('change', clearFormError);

    // Form submission
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearFormError();

        const formData = new FormData(form);
        const rawScore = String(formData.get('nps_score') ?? '').trim();
        const parsedScore = rawScore === '' ? NaN : Number(rawScore);
        if (!Number.isInteger(parsedScore) || parsedScore < 0 || parsedScore > 10) {
            showFormError('Please select a recommendation score from 0 to 10.');
            if (typeof npsGroup?.scrollIntoView === 'function') {
                npsGroup.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            return;
        }

        const experience = String(formData.get('experience') || '').trim();
        if (!experience) {
            showFormError('Please select how you would describe your experience.');
            experienceSelect?.focus();
            return;
        }

        const bestFeature = String(formData.get('best_feature') || '').trim();
        if (!bestFeature) {
            showFormError('Please select the feature that creates the most value.');
            bestFeatureSelect?.focus();
            return;
        }

        // Disable submit button
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';

        try {
            const feedbackData = {
                nps_score: parsedScore,
                experience,
                best_feature: bestFeature,
                use_case: String(formData.get('use_case') || ''),
                feelings: formData.getAll('feelings').map(String),
                favorite_visuals: String(formData.get('favorite_visuals') || ''),
                improvements: String(formData.get('improvements') || ''),
                competitors_used: String(formData.get('competitors_used') || ''),
                trigger_type: triggerType,
                timestamp: new Date().toISOString()
            };

            // Add timeout race to prevent hanging
            const submitPromise = submitFeedback(feedbackData);
            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Request timed out')), 8000)
            );

            await Promise.race([submitPromise, timeoutPromise]);

            // Store that survey was completed
            localStorage.setItem('mindwave_last_survey', Date.now().toString());

            // Show success message
            showSuccessMessage(modal);

            // Track completion
            if (window.trackFeatureUse) {
                window.trackFeatureUse('survey_completed', triggerType);
            }

        } catch (error) {
            console.error('[Survey] Submission error:', error);
            submitBtn.disabled = false;
            submitBtn.textContent = '❌ Error - Try Again';
            showFormError('Could not submit right now. Please try again.');

            setTimeout(() => {
                submitBtn.textContent = '✨ Submit Feedback';
            }, 2000);
        }
    });
}

/**
 * Submit feedback to /api/analytics (primary), Firestore (secondary), and localStorage backup
 */
export async function submitFeedback(data) {
    const rawNps = Number(data?.nps_score);
    const npsScore = Number.isInteger(rawNps) && rawNps >= 0 && rawNps <= 10
        ? rawNps
        : (Number.isFinite(rawNps) ? Math.max(0, Math.min(10, Math.round(rawNps))) : null);

    const rating = npsScore !== null
        ? Math.max(1, Math.min(5, Math.round((npsScore / 10) * 4) + 1))
        : 5;
    const experience = String(data?.experience || '');
    const bestFeature = String(data?.best_feature || '');
    const favoriteVisuals = String(data?.favorite_visuals || '');
    const improvements = String(data?.improvements || '');
    const likedSummary = [
        experience ? `Experience: ${experience}` : '',
        bestFeature ? `Best feature: ${bestFeature}` : '',
        favoriteVisuals ? `Favorite visuals: ${favoriteVisuals}` : ''
    ].filter(Boolean).join(' • ');

    const sanitized = {
        id: `mw_fb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        app: 'MindWave',
        rating,
        liked: likedSummary,
        suggestions: improvements,
        nps_score: npsScore,
        experience,
        best_feature: bestFeature,
        use_case: String(data?.use_case || ''),
        feelings: Array.isArray(data?.feelings) ? data.feelings.map(String) : [],
        favorite_visuals: favoriteVisuals,
        improvements,
        competitors_used: String(data?.competitors_used || ''),
        trigger_type: String(data?.trigger_type || 'manual'),
        timestamp: String(data?.timestamp || new Date().toISOString()),
        userId: firebaseAuth?.currentUser?.uid || 'anonymous',
        userEmail: firebaseAuth?.currentUser?.email || null
    };

    let deliveredToApi = false;
    if (typeof fetch === 'function') {
        try {
            const resp = await fetch('/api/analytics', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    type: 'user_feedback',
                    payload: {
                        appName: 'MindWave',
                        path: (typeof window !== 'undefined' && window.location?.pathname) || '/mindwave',
                        ...sanitized
                    }
                })
            });
            deliveredToApi = Boolean(resp && resp.ok);
        } catch (err) {
            console.warn('[Survey] Analytics API delivery warning:', err?.message || err);
        }
    }

    let deliveredToFirestore = false;
    if (db) {
        try {
            const feedbackDoc = {
                ...sanitized,
                createdAt: serverTimestamp(),
                userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
                screenSize: typeof window !== 'undefined' ? `${window.innerWidth || 0}x${window.innerHeight || 0}` : '0x0'
            };
            await addDoc(collection(db, 'feedback'), feedbackDoc);
            deliveredToFirestore = true;
        } catch (err) {
            console.warn('[Survey] Firestore delivery warning:', err?.message || err);
        }
    }

    let savedLocally = false;
    if (typeof localStorage !== 'undefined') {
        try {
            const existingRaw = localStorage.getItem('mindwave_feedback_submissions');
            const parsed = existingRaw ? JSON.parse(existingRaw) : [];
            const list = Array.isArray(parsed) ? parsed : [];
            list.push(sanitized);
            if (list.length > 20) list.splice(0, list.length - 20);
            localStorage.setItem('mindwave_feedback_submissions', JSON.stringify(list));
            savedLocally = true;
        } catch (err) {
            console.warn('[Survey] Local backup warning:', err?.message || err);
        }
    }

    console.log('[Survey] Feedback processed', { deliveredToApi, deliveredToFirestore, savedLocally });
    return { deliveredToApi, deliveredToFirestore, savedLocally };
}

/**
 * Show success message
 */
function showSuccessMessage(modal) {
    const formEl = modal.querySelector('form');
    const content = formEl ? formEl.parentElement : modal.querySelector('.glass-card');
    if (!content) return;

    content.innerHTML = `
        <div style="text-align: center; padding: 40px 20px;">
            <div style="font-size: 80px; margin-bottom: 24px; animation: bounce 0.6s ease-out;">
                🙏
            </div>
            <h3 style="font-size: 28px; font-weight: 700; color: white; margin-bottom: 16px;">
                Thank You!
            </h3>
            <p style="font-size: 16px; color: rgba(255, 255, 255, 0.7); margin-bottom: 32px; line-height: 1.6;">
                Your feedback helps us create better meditation experiences for everyone.
            </p>
            <button type="button" id="closeFinalBtn" style="padding: 14px 32px; background: linear-gradient(135deg, #60a9ff 0%, #4c94ff 100%); border: none; border-radius: 12px; color: white; font-size: 15px; font-weight: 600; cursor: pointer;">
                Continue Meditation
            </button>
        </div>

        <style>
            @keyframes bounce {
                0%, 100% { transform: translateY(0); }
                50% { transform: translateY(-20px); }
            }
        </style>
    `;

    const closeBtn = content.querySelector('#closeFinalBtn');
    let autoCloseTimer = null;
    const closeModal = () => {
        if (autoCloseTimer) {
            clearTimeout(autoCloseTimer);
            autoCloseTimer = null;
        }
        if (typeof modal._finishSurvey === 'function') {
            modal._finishSurvey();
        } else if (modal.parentNode) {
            modal.remove();
        }
    };
    closeBtn?.addEventListener('click', closeModal);

    // Auto-close after 3 seconds
    autoCloseTimer = setTimeout(closeModal, 3000);
}

/**
 * Check if survey should be triggered
 * Call this strategically throughout the app
 */
export function checkSurveyTrigger() {
    if (!flowManager.isComplianceComplete()) return;

    const sessionCount = parseInt(localStorage.getItem('mindwave_session_count') || '0');
    const accountAge = localStorage.getItem('mindwave_account_created');

    if (!accountAge) return;

    const daysSinceSignup = (Date.now() - parseInt(accountAge)) / (1000 * 60 * 60 * 24);
    let triggerType = null;
    let delayMs = 5000;

    if (sessionCount === 1) {
        triggerType = TRIGGER_CONDITIONS.AFTER_FIRST_SESSION;
    } else if (sessionCount === 3) {
        triggerType = TRIGGER_CONDITIONS.AFTER_THIRD_SESSION;
    } else if (daysSinceSignup >= 7 && daysSinceSignup < 8) {
        triggerType = TRIGGER_CONDITIONS.AFTER_WEEK;
        delayMs = 10000;
    }

    if (!triggerType) return;

    setTimeout(() => {
        flowManager.enqueue('feedback_survey', () => {
            if (!flowManager.isComplianceComplete()) {
                return Promise.resolve({ shown: false });
            }
            return new Promise((resolve) => {
                showFeedbackSurvey(triggerType, (res) => resolve(res || { shown: true }));
            });
        }, FLOW_PRIORITY.FEEDBACK_SURVEY);
    }, delayMs);
}

// Export for global access
export { TRIGGER_CONDITIONS };
