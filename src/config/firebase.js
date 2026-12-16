import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, setLogLevel } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";
import { getStorage } from "firebase/storage";
import { getFunctions } from "firebase/functions";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";

// Silence Firestore network warnings since we're often running offline or without proper backend
setLogLevel('silent');


const metaEnv = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : {};

// Firebase configuration using Zod validated environment variables
const firebaseConfig = {
    apiKey: metaEnv.VITE_FIREBASE_API_KEY || "AIzaSyBTZveJffu2Ed33hhU_G025FVMedIKyg28",
    authDomain: metaEnv.VITE_FIREBASE_AUTH_DOMAIN || "mindwave-binaural-beats.firebaseapp.com",
    projectId: metaEnv.VITE_FIREBASE_PROJECT_ID || "mindwave-binaural-beats",
    storageBucket: metaEnv.VITE_FIREBASE_STORAGE_BUCKET || "mindwave-binaural-beats.firebasestorage.app",
    messagingSenderId: metaEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || "281133643186",
    appId: metaEnv.VITE_FIREBASE_APP_ID || "1:281133643186:web:f61fb74e2fcf4cc4e660ab",
    measurementId: metaEnv.VITE_FIREBASE_MEASUREMENT_ID || "G-XZNENWWFQG"
};

// Initialize Firebase safely to prevent app crashes on invalid config
let app;
let auth;
let db;
let analytics = null;

try {
    if (!getApps().length) {
        app = initializeApp(firebaseConfig);
    } else {
        app = getApp();
    }
    auth = getAuth(app);
    db = getFirestore(app);
    
    // Only initialize analytics in a real DOM browser client and if a measurement ID is provided
    if (
        typeof window !== "undefined" &&
        typeof document !== "undefined" &&
        typeof document.getElementsByTagName === "function" &&
        firebaseConfig.measurementId
    ) {
        analytics = getAnalytics(app);
    }

    // Initialize Firebase App Check with reCAPTCHA Enterprise
    if (typeof window !== "undefined" && metaEnv.VITE_RECAPTCHA_SITE_KEY) {
        if (metaEnv.DEV || window.location.hostname === 'localhost') {
            self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
        }
        try {
            initializeAppCheck(app, {
                provider: new ReCaptchaEnterpriseProvider(metaEnv.VITE_RECAPTCHA_SITE_KEY),
                isTokenAutoRefreshEnabled: true
            });
        } catch (e) {
            console.warn("AppCheck initialization failed (expected in local dev if recaptcha isn't configured for localhost):", e);
        }
    }
} catch (error) {
    console.error("Firebase initialization error:", error);
}

export { auth, db, analytics };
export default app;
