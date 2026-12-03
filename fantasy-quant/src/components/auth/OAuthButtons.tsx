'use client';

import React, { useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/components/common/ToastProvider';

export default function OAuthButtons() {
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);
  const { showToast } = useToast();

  const handleOAuth = async (provider: 'apple' | 'google') => {
    setLoadingProvider(provider);
    try {
      const supabase = createClient();
      const redirectUrl = `${window.location.origin}/auth/callback`;
      
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: redirectUrl,
        },
      });

      if (error) {
        console.error(`${provider} sign-in error:`, error.message);
        showToast(`Authentication error: ${error.message}`, 'error');
        setLoadingProvider(null);
      }
    } catch (e: any) {
      console.error(e);
      setLoadingProvider(null);
    }
  };

  return (
    <div className="space-y-3 mt-6">
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-slate-800" />
        </div>
        <div className="relative flex justify-center text-xs uppercase font-mono">
          <span className="bg-slate-900 px-3 text-slate-500">Or continue with</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
        {/* Apple Sign In (Mandatory for App Store Approval) */}
        <button
          type="button"
          onClick={() => handleOAuth('apple')}
          disabled={loadingProvider !== null}
          className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 bg-white hover:bg-slate-100 text-black font-semibold text-xs rounded-xl transition-all shadow-sm disabled:opacity-50"
        >
          {loadingProvider === 'apple' ? (
            <Loader2 className="animate-spin" size={16} />
          ) : (
            <svg className="w-4 h-4 fill-current" viewBox="0 0 170 170">
              <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.69-3.08-7.73-7.98-12.13-14.7-6.08-9.24-10.88-19.8-14.4-31.7-3.52-11.89-5.28-22.95-5.28-33.17 0-14.28 3.52-25.95 10.57-35.01 7.05-9.06 16.03-13.72 26.94-13.98 4.8.12 10.08 1.45 15.84 3.99 5.76 2.54 9.68 3.86 11.76 3.99 1.68-.26 5.86-1.69 12.54-4.29 6.68-2.6 12.28-3.71 16.8-3.33 12.63 1.03 22.47 5.77 29.53 14.22-11.05 6.68-16.45 15.93-16.19 27.76.26 9.4 3.91 17.18 10.96 23.35 7.05 6.16 15.22 9.65 24.51 10.45-2.09 6.27-4.66 12.43-7.72 18.49zM119.22 31.84c0-7.39 2.68-14.25 8.04-20.57 5.36-6.33 11.89-10.43 19.59-12.31.25 1.13.38 2.22.38 3.27 0 7.39-2.82 14.44-8.45 21.14-5.63 6.7-12.35 10.74-20.17 12.11-.26-1.13-.39-2.22-.39-3.27z" />
            </svg>
          )}
          <span>Sign in with Apple</span>
        </button>

        {/* Google Sign In */}
        <button
          type="button"
          onClick={() => handleOAuth('google')}
          disabled={loadingProvider !== null}
          className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs rounded-xl transition-all border border-slate-700 shadow-sm disabled:opacity-50"
        >
          {loadingProvider === 'google' ? (
            <Loader2 className="animate-spin" size={16} />
          ) : (
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
          )}
          <span>Sign in with Google</span>
        </button>
      </div>
    </div>
  );
}
