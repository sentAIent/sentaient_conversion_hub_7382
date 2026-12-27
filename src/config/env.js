import { z } from 'zod';

const FIREBASE_DEFAULTS = {
  VITE_FIREBASE_API_KEY: 'AIzaSyBTZveJffu2Ed33hhU_G025FVMedIKyg28',
  VITE_FIREBASE_AUTH_DOMAIN: 'mindwave-binaural-beats.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'mindwave-binaural-beats',
  VITE_FIREBASE_STORAGE_BUCKET: 'mindwave-binaural-beats.firebasestorage.app',
  VITE_FIREBASE_MESSAGING_SENDER_ID: '281133643186',
  VITE_FIREBASE_APP_ID: '1:281133643186:web:f61fb74e2fcf4cc4e660ab',
};

const envSchema = z.object({
  VITE_FIREBASE_API_KEY: z.string().min(1).default(FIREBASE_DEFAULTS.VITE_FIREBASE_API_KEY),
  VITE_FIREBASE_AUTH_DOMAIN: z.string().min(1).default(FIREBASE_DEFAULTS.VITE_FIREBASE_AUTH_DOMAIN),
  VITE_FIREBASE_PROJECT_ID: z.string().min(1).default(FIREBASE_DEFAULTS.VITE_FIREBASE_PROJECT_ID),
  VITE_FIREBASE_STORAGE_BUCKET: z.string().min(1).default(FIREBASE_DEFAULTS.VITE_FIREBASE_STORAGE_BUCKET),
  VITE_FIREBASE_MESSAGING_SENDER_ID: z.string().min(1).default(FIREBASE_DEFAULTS.VITE_FIREBASE_MESSAGING_SENDER_ID),
  VITE_FIREBASE_APP_ID: z.string().min(1).default(FIREBASE_DEFAULTS.VITE_FIREBASE_APP_ID),
  VITE_FIREBASE_MEASUREMENT_ID: z.string().optional(),
  
  VITE_SUPABASE_URL: z.string().optional(),
  VITE_SUPABASE_ANON_KEY: z.string().optional(),
  
  VITE_RECAPTCHA_SITE_KEY: z.string().optional(),
  
  VITE_MAXUN_API_URL: z.string().optional(),
  VITE_MAXUN_API_KEY: z.string().optional(),
  VITE_SCREENPIPE_API_URL: z.string().default('http://localhost:3030').optional(),
});

const hasViteKeys = (obj) =>
  Boolean(obj && typeof obj === 'object' && Object.keys(obj).some((k) => k.startsWith('VITE_')));

const metaEnv = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
const nodeEnv = typeof process !== 'undefined' && process.env ? process.env : {};
const envVars = hasViteKeys(metaEnv) ? metaEnv : hasViteKeys(nodeEnv) ? nodeEnv : metaEnv;

const parsed = envSchema.safeParse(envVars);
let env;
if (parsed.success) {
  env = parsed.data;
} else {
  console.warn('⚠️ Environment variable validation warnings:', parsed.error.flatten().fieldErrors);
  env = {
    ...FIREBASE_DEFAULTS,
    ...envVars,
  };
}

export { env };
