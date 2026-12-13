/**
 * Email Capture Modal
 * Shows a 7-Day Zen Pass / newsletter signup for non-logged-in, age-verified new users.
 */

import { flowManager, FLOW_PRIORITY } from '../utils/modal-manager.js';
import { state } from '../state.js';
import {
    db,
    auth,
    getAuth,
    doc,
    getDoc,
    setDoc,
    collection,
    query,
    where,
    limit,
    getDocs,
    serverTimestamp,
    fetchSignInMethodsForEmail
} from '../services/firebase.js';

const EMAIL_CAPTURE_KEY = 'mindwave_email_captured';
const REGISTERED_EMAILS_KEY = 'mindwave_registered_emails';
const CLAIMED_PASS_EMAILS_KEY = 'mindwave_claimed_pass_emails';
const DELAY_MS = 120000; // 2 minutes

let emailModalShown = false;
let emailTimerScheduled = false;
let complianceListenerBound = false;
let emailCloseCallback = null;
let emailEscHandler = null;

export function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
}

export function emailToDocId(email) {
    return normalizeEmail(email).replace(/[^a-z0-9]/g, '_');
}

function readEmailList(storageKey) {
    try {
        if (typeof localStorage === 'undefined') return [];
        const raw = localStorage.getItem(storageKey);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.map(normalizeEmail).filter(Boolean) : [];
    } catch (e) {
        return [];
    }
}

function appendEmailList(storageKey, email) {
    const normalized = normalizeEmail(email);
    if (!normalized || typeof localStorage === 'undefined') return;
    const list = readEmailList(storageKey);
    if (!list.includes(normalized)) {
        list.push(normalized);
        try {
            localStorage.setItem(storageKey, JSON.stringify(list));
        } catch (e) {}
    }
}

export async function recordRegisteredEmail(email, deps = {}) {
    const normalized = normalizeEmail(email);
    if (!normalized) return;
    appendEmailList(REGISTERED_EMAILS_KEY, normalized);

    const activeDb = deps.db ?? db;
    const activeDoc = deps.doc ?? doc;
    const activeSetDoc = deps.setDoc ?? setDoc;
    const activeTimestamp = deps.serverTimestamp ?? serverTimestamp;

    if (activeDb && typeof activeSetDoc === 'function') {
        try {
            await activeSetDoc(activeDoc(activeDb, 'registered_emails', emailToDocId(normalized)), {
                email: normalized,
                registeredAt: activeTimestamp()
            }, { merge: true });
        } catch (e) {
            console.warn('[Email Capture] Could not persist registered email index:', e?.message || e);
        }
    }
}

function recordClaimedPassEmail(email) {
    const normalized = normalizeEmail(email);
    if (!normalized) return;
    appendEmailList(CLAIMED_PASS_EMAILS_KEY, normalized);
}

export function hasUserRegisteredOrClaimedLocally(email) {
    const normalized = normalizeEmail(email);
    if (!normalized) return null;

    if (readEmailList(REGISTERED_EMAILS_KEY).includes(normalized)) {
        return 'already_registered';
    }
    if (readEmailList(CLAIMED_PASS_EMAILS_KEY).includes(normalized)) {
        return 'pass_already_claimed';
    }
    try {
        const captured = normalizeEmail(typeof localStorage !== 'undefined' ? localStorage.getItem(EMAIL_CAPTURE_KEY) : '');
        if (captured && !captured.startsWith('failed_') && captured === normalized) {
            return 'pass_already_claimed';
        }
    } catch (e) {}
    return null;
}

export async function checkEmailPassEligibility(email, deps = {}) {
    const normalized = normalizeEmail(email);
    if (!normalized || !normalized.includes('@') || !normalized.includes('.')) {
        return {
            eligible: false,
            reason: 'invalid_email',
            message: 'Please enter a valid email address.'
        };
    }

    const fm = deps.flowManager ?? flowManager;
    if (!fm.isComplianceComplete() || (typeof fm.isUnderageBlocked === 'function' && fm.isUnderageBlocked())) {
        return {
            eligible: false,
            reason: 'compliance_required',
            message: 'Please complete Age Verification (16+) before claiming an offer.'
        };
    }

    const appState = deps.state ?? state;
    const getAuthFn = deps.getAuth ?? getAuth;
    let currentAuth = null;
    try {
        currentAuth = typeof getAuthFn === 'function' ? getAuthFn() : auth;
    } catch (e) {
        currentAuth = auth;
    }

    if (appState?.currentUser || currentAuth?.currentUser) {
        return {
            eligible: false,
            reason: 'already_signed_in',
            message: 'You are already signed in. The Free 7-Day Zen Pass is only available for new users.'
        };
    }

    const localStatus = hasUserRegisteredOrClaimedLocally(normalized);
    if (localStatus === 'already_registered') {
        return {
            eligible: false,
            reason: 'already_registered',
            message: 'This email is already registered. You cannot claim another Free 7-Day Zen Pass — please sign in to your account.'
        };
    }
    if (localStatus === 'pass_already_claimed') {
        return {
            eligible: false,
            reason: 'pass_already_claimed',
            message: 'This email has already claimed a Free 7-Day Zen Pass. Please sign in to your existing account.'
        };
    }

    const fetchMethodsFn = deps.fetchSignInMethodsForEmail ?? fetchSignInMethodsForEmail;
    if (currentAuth && typeof fetchMethodsFn === 'function') {
        try {
            const methods = await fetchMethodsFn(currentAuth, normalized);
            if (Array.isArray(methods) && methods.length > 0) {
                appendEmailList(REGISTERED_EMAILS_KEY, normalized);
                return {
                    eligible: false,
                    reason: 'already_registered',
                    message: 'This email is already registered. You cannot claim another Free 7-Day Zen Pass — please sign in to your account.'
                };
            }
        } catch (err) {
            console.warn('[Email Capture] Auth sign-in method check skipped:', err?.message || err);
        }
    }

    const activeDb = deps.db ?? db;
    const docFn = deps.doc ?? doc;
    const getDocFn = deps.getDoc ?? getDoc;
    const collectionFn = deps.collection ?? collection;
    const queryFn = deps.query ?? query;
    const whereFn = deps.where ?? where;
    const limitFn = deps.limit ?? limit;
    const getDocsFn = deps.getDocs ?? getDocs;

    if (activeDb && typeof getDocFn === 'function') {
        const docId = emailToDocId(normalized);
        try {
            const regSnap = await getDocFn(docFn(activeDb, 'registered_emails', docId));
            if (regSnap && typeof regSnap.exists === 'function' && regSnap.exists()) {
                appendEmailList(REGISTERED_EMAILS_KEY, normalized);
                return {
                    eligible: false,
                    reason: 'already_registered',
                    message: 'This email is already registered. You cannot claim another Free 7-Day Zen Pass — please sign in to your account.'
                };
            }
        } catch (err) {
            console.warn('[Email Capture] registered_emails check skipped:', err?.message || err);
        }

        try {
            const subSnap = await getDocFn(docFn(activeDb, 'email_subscribers', docId));
            if (subSnap && typeof subSnap.exists === 'function' && subSnap.exists()) {
                recordClaimedPassEmail(normalized);
                return {
                    eligible: false,
                    reason: 'pass_already_claimed',
                    message: 'This email has already claimed a Free 7-Day Zen Pass. Please sign in to your existing account.'
                };
            }
        } catch (err) {
            console.warn('[Email Capture] email_subscribers check skipped:', err?.message || err);
        }

        if (typeof getDocsFn === 'function' && typeof queryFn === 'function') {
            try {
                const usersSnap = await getDocsFn(
                    queryFn(collectionFn(activeDb, 'users'), whereFn('email', '==', normalized), limitFn(1))
                );
                if (usersSnap && usersSnap.empty === false) {
                    appendEmailList(REGISTERED_EMAILS_KEY, normalized);
                    return {
                        eligible: false,
                        reason: 'already_registered',
                        message: 'This email is already registered. You cannot claim another Free 7-Day Zen Pass — please sign in to your account.'
                    };
                }
            } catch (err) {
                console.warn('[Email Capture] users collection check skipped:', err?.message || err);
            }
        }
    }

    return { eligible: true, email: normalized };
}

export function initEmailCapture() {
    // Don't show if already captured email or already scheduled or underage blocked
    if (localStorage.getItem(EMAIL_CAPTURE_KEY) || emailModalShown || emailTimerScheduled || flowManager.isUnderageBlocked()) {
        return;
    }

    // Strictly wait for Age Verification (16+) before starting the timer
    if (!flowManager.isComplianceComplete()) {
        if (!complianceListenerBound && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
            complianceListenerBound = true;
            window.addEventListener('mindwave:compliance-accepted', () => {
                complianceListenerBound = false;
                initEmailCapture();
            }, { once: true });
        }
        return;
    }

    emailTimerScheduled = true;

    // Wait before showing (also gives Firebase time to initialize)
    setTimeout(() => {
        if (localStorage.getItem(EMAIL_CAPTURE_KEY) || emailModalShown || flowManager.isUnderageBlocked()) return;

        let currentUser = state.currentUser;
        try {
            currentUser = currentUser || getAuth()?.currentUser || auth?.currentUser;
        } catch (err) {}
        if (currentUser) return;

        flowManager.enqueue('email_capture', () => {
            let signedInUser = state.currentUser;
            try {
                signedInUser = signedInUser || getAuth()?.currentUser || auth?.currentUser;
            } catch (err) {}

            if (localStorage.getItem(EMAIL_CAPTURE_KEY) || emailModalShown || signedInUser || !flowManager.isComplianceComplete() || flowManager.isUnderageBlocked()) {
                return Promise.resolve({ shown: false });
            }
            return new Promise((resolve) => {
                showEmailCaptureModal(() => resolve({ shown: true }));
            });
        }, FLOW_PRIORITY.EMAIL_CAPTURE);
    }, DELAY_MS);
}


function showEmailCaptureModal(onClose = null) {
    if (document.getElementById('emailCaptureModal')) {
        if (typeof onClose === 'function') onClose();
        return;
    }
    emailModalShown = true;
    emailCloseCallback = onClose;

    const modal = document.createElement('div');
    modal.id = 'emailCaptureModal';
    modal.className = 'fixed inset-0 z-[9999] flex items-center justify-center p-4';
    modal.style.cssText = `
        background: rgba(0, 0, 0, 0.85);
        backdrop-filter: blur(10px);
        animation: fadeIn 0.3s ease;
    `;

    modal.innerHTML = `
        <style>
            @keyframes slideUpFade { 
                0% { transform: translateY(40px) scale(0.95); opacity: 0; } 
                100% { transform: translateY(0) scale(1); opacity: 1; } 
            }
            @keyframes pulseGlow {
                0% { box-shadow: 0 0 0 0 rgba(139, 92, 246, 0.4); }
                70% { box-shadow: 0 0 0 15px rgba(139, 92, 246, 0); }
                100% { box-shadow: 0 0 0 0 rgba(139, 92, 246, 0); }
            }
            .email-input-wrapper {
                position: relative;
                margin-bottom: 24px;
            }
            .email-input-wrapper input {
                width: 100%;
                padding: 16px 20px;
                background: rgba(255, 255, 255, 0.03);
                border: 1px solid rgba(255, 255, 255, 0.1);
                border-radius: 16px;
                color: white;
                font-size: 16px;
                outline: none;
                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            }
            .email-input-wrapper input:focus {
                background: rgba(255, 255, 255, 0.05);
                border-color: #8b5cf6;
                box-shadow: 0 0 20px rgba(139, 92, 246, 0.3), inset 0 0 10px rgba(139, 92, 246, 0.1);
            }
            .email-input-wrapper input:focus + label,
            .email-input-wrapper input:not(:placeholder-shown) + label {
                transform: translateY(-24px) scale(0.85);
                color: #8b5cf6;
                background: linear-gradient(180deg, rgba(20,25,40,1) 0%, rgba(20,25,40,0) 100%);
                padding: 0 8px;
            }
            .email-input-wrapper label {
                position: absolute;
                left: 16px;
                top: 16px;
                color: #64748b;
                font-size: 16px;
                pointer-events: none;
                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                transform-origin: left top;
            }
            .premium-submit-btn {
                width: 100%;
                padding: 16px;
                background: linear-gradient(135deg, #8b5cf6, #3b82f6);
                border: none;
                border-radius: 16px;
                color: white;
                font-size: 16px;
                font-weight: 700;
                cursor: pointer;
                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                box-shadow: 0 10px 25px -5px rgba(139, 92, 246, 0.4);
                position: relative;
                overflow: hidden;
            }
            .premium-submit-btn:hover {
                transform: translateY(-2px);
                box-shadow: 0 15px 35px -5px rgba(139, 92, 246, 0.5);
            }
            .premium-submit-btn:active {
                transform: translateY(1px);
            }
        </style>
        <div style="
            max-width: 440px;
            width: 100%;
            max-height: min(92vh, 92dvh);
            overflow-y: auto;
            -webkit-overflow-scrolling: touch;
            box-sizing: border-box;
            background: linear-gradient(180deg, rgba(30, 35, 50, 0.8), rgba(15, 20, 30, 0.95));
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-top: 1px solid rgba(255, 255, 255, 0.15);
            border-radius: 32px;
            padding: clamp(24px, 4vw, 40px) clamp(20px, 4vw, 36px);
            text-align: center;
            animation: slideUpFade 0.5s cubic-bezier(0.16, 1, 0.3, 1);
            position: relative;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255,255,255,0.02);
            backdrop-filter: blur(24px);
            -webkit-backdrop-filter: blur(24px);
        ">
            <!-- Close Button -->
            <button type="button" id="emailCaptureClose" style="
                position: absolute;
                top: 20px;
                right: 20px;
                width: 36px;
                height: 36px;
                border-radius: 50%;
                background: rgba(255, 255, 255, 0.05);
                border: 1px solid rgba(255, 255, 255, 0.05);
                color: rgba(255,255,255,0.6);
                font-size: 20px;
                cursor: pointer;
                transition: all 0.2s;
                display: flex;
                align-items: center;
                justify-content: center;
            " onmouseover="this.style.background='rgba(255,255,255,0.1)'; this.style.color='white'" onmouseout="this.style.background='rgba(255,255,255,0.05)'; this.style.color='rgba(255,255,255,0.6)'">×</button>
            
            <!-- Icon with Glow -->
            <div style="
                width: 88px;
                height: 88px;
                margin: 0 auto 24px;
                background: linear-gradient(135deg, #8b5cf6, #3b82f6);
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 40px;
                box-shadow: 0 0 40px rgba(139, 92, 246, 0.4), inset 0 0 20px rgba(255,255,255,0.2);
                animation: pulseGlow 3s infinite;
            ">✨</div>
            
            <!-- Title -->
            <h2 style="
                font-size: 28px;
                font-weight: 800;
                color: white;
                margin-bottom: 12px;
                letter-spacing: -0.5px;
            ">Unlock Your Energy</h2>
            
            <!-- Subtitle -->
            <p style="
                font-size: 16px;
                color: #94a3b8;
                margin-bottom: 24px;
                line-height: 1.6;
            ">Join 10,000+ elite performers. We'll send you a <strong style="color: #c084fc">Free 7-Day Zen Pass</strong> instantly.</p>

            <!-- Inline Eligibility Alert -->
            <div id="emailCaptureAlert" role="alert" style="
                display: none;
                margin-bottom: 20px;
                padding: 14px 16px;
                border-radius: 14px;
                background: rgba(245, 158, 11, 0.12);
                border: 1px solid rgba(245, 158, 11, 0.45);
                color: #fde68a;
                font-size: 13px;
                line-height: 1.5;
                text-align: left;
            "></div>
            
            <!-- Form -->
            <form id="emailCaptureForm" novalidate>
                <div class="email-input-wrapper">
                    <input 
                        type="email" 
                        id="emailCaptureInput"
                        placeholder=" "
                    >
                    <label for="emailCaptureInput">Your best email address</label>
                </div>
                <button 
                    type="submit"
                    id="emailCaptureSubmit"
                    class="premium-submit-btn"
                >Get Instant Access</button>
            </form>

            <!-- Sign In Option -->
            <div style="margin-top: 16px;">
                <button type="button" id="emailCaptureSignInLink" style="
                    background: none;
                    border: none;
                    color: #94a3b8;
                    font-size: 13px;
                    cursor: pointer;
                    text-decoration: underline;
                    text-underline-offset: 3px;
                ">Already have an account? <strong style="color: #c084fc;">Sign In</strong></button>
            </div>
            
            <!-- Privacy Note -->
            <div style="
                font-size: 12px;
                color: #475569;
                margin-top: 24px;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
            ">
                <span style="color: #10b981">🔒</span> 100% secure. Unsubscribe anytime.
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    // Event listeners
    modal.querySelector('#emailCaptureClose').addEventListener('click', hideEmailCapture);
    modal.querySelector('#emailCaptureForm').addEventListener('submit', handleEmailSubmit);
    modal.querySelector('#emailCaptureSignInLink')?.addEventListener('click', () => {
        const emailVal = normalizeEmail(document.getElementById('emailCaptureInput')?.value);
        hideEmailCapture();
        if (window.openAuthModal) window.openAuthModal(emailVal || null);
    });

    // Close on backdrop click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) hideEmailCapture();
    });

    // Close on Escape
    emailEscHandler = (e) => {
        if (e.key === 'Escape') {
            hideEmailCapture();
        }
    };
    document.addEventListener('keydown', emailEscHandler);
}

function renderEmailCaptureAlert(message, prefillEmail = '', showSignInCta = true) {
    const alertBox = document.getElementById('emailCaptureAlert');
    if (!alertBox) return;
    alertBox.innerHTML = '';

    const msgEl = document.createElement('div');
    msgEl.textContent = message;
    alertBox.appendChild(msgEl);

    if (showSignInCta) {
        const signInBtn = document.createElement('button');
        signInBtn.type = 'button';
        signInBtn.id = 'emailCaptureAlertSignInBtn';
        signInBtn.textContent = 'Sign In to Your Account';
        signInBtn.style.cssText = 'margin-top:10px;width:100%;padding:10px 14px;border-radius:10px;border:1px solid rgba(96,169,255,0.5);background:rgba(96,169,255,0.2);color:#ffffff;font-weight:700;font-size:13px;cursor:pointer;';
        signInBtn.addEventListener('click', () => {
            hideEmailCapture();
            if (window.openAuthModal) {
                window.openAuthModal(prefillEmail || null);
            }
        });
        alertBox.appendChild(signInBtn);
    }

    alertBox.style.display = 'block';
}

async function handleEmailSubmit(e) {
    e.preventDefault();

    const input = document.getElementById('emailCaptureInput');
    const button = document.getElementById('emailCaptureSubmit');
    const alertBox = document.getElementById('emailCaptureAlert');
    if (alertBox) alertBox.style.display = 'none';

    const rawEmail = input?.value || '';
    const email = normalizeEmail(rawEmail);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    if (!email || !emailRegex.test(email)) {
        renderEmailCaptureAlert('Please enter a valid email address.', '', false);
        input?.focus();
        return;
    }

    // Show checking state
    button.textContent = 'Checking eligibility...';
    button.disabled = true;

    try {
        const eligibility = await checkEmailPassEligibility(email);
        if (!eligibility.eligible) {
            if (eligibility.reason === 'compliance_required') {
                renderEmailCaptureAlert(eligibility.message, '', false);
                if (window.showToast) window.showToast(eligibility.message, 'warning');
                hideEmailCapture();
                flowManager.enqueue('compliance', () => import('../compliance.js').then((m) => m.initCompliance()), FLOW_PRIORITY.COMPLIANCE);
                button.disabled = false;
                button.textContent = 'Get Instant Access';
                return;
            }

            if (eligibility.reason === 'already_registered' || eligibility.reason === 'pass_already_claimed' || eligibility.reason === 'already_signed_in') {
                renderEmailCaptureAlert(eligibility.message, email, true);
                if (window.showToast) {
                    window.showToast(eligibility.message, 'warning');
                }
                button.disabled = false;
                button.textContent = 'Get Instant Access';
                return;
            }

            renderEmailCaptureAlert(eligibility.message, '', false);
            button.disabled = false;
            button.textContent = 'Get Instant Access';
            return;
        }

        button.textContent = 'Saving...';

        if (db && typeof setDoc === 'function') {
            try {
                await setDoc(doc(db, 'email_subscribers', emailToDocId(email)), {
                    email,
                    passType: '7_day_zen_pass',
                    source: 'email_capture_modal',
                    complianceVerifiedAt: localStorage.getItem('mindwave_compliant') || null,
                    createdAt: serverTimestamp(),
                    userAgent: navigator.userAgent,
                    url: window.location.href
                });
            } catch (dbErr) {
                console.warn('[Email Capture] Firestore subscriber save skipped:', dbErr?.message || dbErr);
            }
        }

        if (typeof fetch === 'function') {
            fetch('/api/analytics', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    type: 'signup_conversion',
                    payload: {
                        appName: 'MindWave',
                        path: (typeof window !== 'undefined' && window.location?.pathname) || '/mindwave',
                        email,
                        passType: '7_day_zen_pass',
                        source: 'email_capture_modal'
                    }
                })
            }).catch(() => {});
        }

        console.log('[Email Capture] Email saved:', email);

        // Mark as captured & claimed
        localStorage.setItem(EMAIL_CAPTURE_KEY, email);
        recordClaimedPassEmail(email);

        // Show success
        button.textContent = '✓ You\'re in!';
        button.style.background = '#10b981';

        setTimeout(() => {
            hideEmailCapture();

            // Show toast
            if (window.showToast) {
                window.showToast('Welcome! Check your email for your free trial.', 'success');
            }
        }, 1500);

    } catch (err) {
        console.error('[Email Capture] Error:', err);

        button.textContent = 'Error - Try Again';
        button.style.background = '#ef4444';
        button.disabled = false;

        setTimeout(() => {
            button.textContent = 'Get Instant Access';
            button.style.background = 'linear-gradient(135deg, #8b5cf6, #3b82f6)';
        }, 2000);
    }
}

function hideEmailCapture() {
    if (emailEscHandler) {
        document.removeEventListener('keydown', emailEscHandler);
        emailEscHandler = null;
    }
    const modal = document.getElementById('emailCaptureModal');
    if (modal) {
        modal.style.opacity = '0';
        setTimeout(() => {
            modal.remove();
            if (typeof emailCloseCallback === 'function') {
                const cb = emailCloseCallback;
                emailCloseCallback = null;
                cb();
            }
        }, 300);
    } else if (typeof emailCloseCallback === 'function') {
        const cb = emailCloseCallback;
        emailCloseCallback = null;
        cb();
    }
}
