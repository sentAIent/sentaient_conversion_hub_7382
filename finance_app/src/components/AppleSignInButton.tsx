"use client";

import React, { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import toast from 'react-hot-toast';

export default function AppleSignInButton({ mode = 'signin' }: { mode?: 'signin' | 'signup' }) {
  const [loading, setLoading] = useState(false);

  const handleAppleAuth = async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'apple',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`
        }
      });
      if (error) {
        throw error;
      }
    } catch (err: any) {
      console.warn('Apple Sign-In error:', err);
      toast.error(err.message || 'Apple Sign-In is initializing...');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleAppleAuth}
      disabled={loading}
      className="w-full flex items-center justify-center space-x-3 py-3 px-4 bg-black hover:bg-neutral-900 text-white font-medium text-sm rounded-lg transition-all shadow-sm border border-neutral-800 disabled:opacity-50"
    >
      <svg className="w-4 h-4 fill-current" viewBox="0 0 170 170">
        <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.69-3.04-7.58-7.79-11.67-14.25-6.41-10.04-11.35-21.39-14.81-34.06-3.46-12.67-5.19-24.34-5.19-35.01 0-16.59 4.34-30.08 13.02-40.48 8.68-10.4 19.38-15.7 32.09-15.91 5.86 0 12.06 1.48 18.59 4.43 6.53 2.95 10.74 4.54 12.63 4.77 1.45-.23 5.88-1.9 13.3-5.01 7.42-3.11 13.78-4.52 19.09-4.24 14.43.64 25.79 5.83 34.08 15.57-12.6 7.64-18.79 17.89-18.58 30.75.21 10.18 4.2 18.72 11.97 25.62 7.77 6.9 17.15 10.97 28.14 12.21-2.45 7.64-5.46 15.02-9.02 22.14zM119.22 31.84c0-7.72 2.76-14.99 8.28-21.81 5.52-6.82 12.38-10.99 20.58-12.51.35 1.5.53 3.01.53 4.53 0 7.83-2.92 15.28-8.76 22.35-5.84 7.07-12.83 11.19-20.97 12.36-.23-1.63-.34-3.27-.34-4.92z" />
      </svg>
      <span>{mode === 'signup' ? 'Sign up with Apple' : 'Sign in with Apple'}</span>
    </button>
  );
}
