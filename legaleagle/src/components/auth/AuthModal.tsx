import React, { useState } from 'react';
import { X, Loader2, Mail, Lock } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface AuthModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
    const [isSignUp, setIsSignUp] = useState(false);
    const [isSSO, setIsSSO] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [domain, setDomain] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);

    if (!isOpen) return null;

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setMessage(null);

        try {
            if (isSSO) {
                if (!domain) throw new Error('Please enter your company domain.');
                // Trigger SSO
                const { error } = await supabase.auth.signInWithSSO({
                    domain: domain,
                });
                if (error) throw error;
                // SSO redirects to IdP, so we don't close modal here
            } else if (isSignUp) {
                const { error } = await supabase.auth.signUp({ email, password });
                if (error) throw error;
                setMessage('Account created successfully! You can now log in.');
                setIsSignUp(false);
            } else {
                const { error } = await supabase.auth.signInWithPassword({ email, password });
                if (error) throw error;
                onClose();
            }
        } catch (err: any) {
            setError(err.message || 'An error occurred during authentication.');
        } finally {
            setLoading(false);
        }
    };

    const handleOAuth = async (provider: 'apple' | 'google') => {
        setLoading(true);
        setError(null);
        try {
            const { error } = await supabase.auth.signInWithOAuth({
                provider,
                options: {
                    redirectTo: `${window.location.origin}/legaleagle/`
                }
            });
            if (error) throw error;
        } catch (err: any) {
            setError(err.message || `Failed to sign in with ${provider}`);
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                {/* Header */}
                <div className="flex justify-between items-center p-6 border-b bg-slate-50">
                    <h2 className="text-xl font-bold text-slate-800">
                        {isSSO ? 'Enterprise Login' : isSignUp ? 'Create Account' : 'Welcome Back'}
                    </h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6">
                    {error && (
                        <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100">
                            {error}
                        </div>
                    )}
                    {message && (
                        <div className="mb-4 p-3 bg-green-50 text-green-600 text-sm rounded-lg border border-green-100">
                            {message}
                        </div>
                    )}

                    <form onSubmit={handleAuth} className="space-y-4">
                        {isSSO ? (
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Company Domain</label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                    <input
                                        type="text"
                                        required
                                        value={domain}
                                        onChange={(e) => setDomain(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                                        placeholder="lawfirm.com"
                                    />
                                </div>
                            </div>
                        ) : (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                        <input
                                            type="email"
                                            required
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                                            placeholder="you@lawfirm.com"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                                    <div className="relative">
                                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                        <input
                                            type="password"
                                            required
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                                            placeholder="••••••••"
                                            minLength={6}
                                        />
                                    </div>
                                </div>
                            </>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-lg transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                            {isSSO ? 'Continue with SSO' : isSignUp ? 'Sign Up' : 'Sign In'}
                        </button>

                        <div className="relative my-4 text-center">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-slate-200"></div>
                            </div>
                            <span className="relative bg-white px-3 text-xs text-slate-400 uppercase tracking-wider">or continue with</span>
                        </div>

                        <div className="flex flex-col gap-2">
                            <button
                                type="button"
                                onClick={() => handleOAuth('apple')}
                                disabled={loading}
                                className="w-full bg-black hover:bg-neutral-800 text-white font-medium py-2.5 px-4 rounded-lg transition-all flex items-center justify-center gap-2 shadow-sm text-sm"
                            >
                                <svg className="w-4 h-4 fill-current" viewBox="0 0 170 170">
                                    <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.7-3.08-7.71-7.96-12.01-14.64-5.65-8.8-10.15-18.77-13.5-29.89-3.35-11.12-5.03-21.78-5.03-31.98 0-14.24 3.49-26.06 10.47-35.47 6.98-9.41 15.93-14.23 26.85-14.47 4.9 0 10.23 1.25 15.99 3.75 5.76 2.5 9.77 3.8 12.02 3.91 2.04 0 6.09-1.28 12.16-3.83 6.07-2.55 11.28-3.78 15.63-3.69 8.27.42 15.7 3.23 22.3 8.43 6.6 5.2 11.23 11.75 13.88 19.65-7.39 4.48-12.69 10.42-15.91 17.82-3.22 7.4-4.83 15.35-4.83 23.85 0 10.02 2.76 18.77 8.28 26.24 5.52 7.47 12.44 12.48 20.76 15.03-2.12 6.2-4.78 12.55-7.98 19.06zM119.22 33.15c0-6.19 2.17-12.33 6.51-18.42 4.34-6.09 9.94-10.66 16.8-13.73.53 5.33-.48 10.74-3.03 16.24-2.55 5.5-6.52 10.02-11.91 13.56-4.52 3.01-8.52 4.67-12.01 4.98-.24-.87-.36-1.74-.36-2.63z" />
                                </svg>
                                <span>Sign in with Apple</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleOAuth('google')}
                                disabled={loading}
                                className="w-full bg-white hover:bg-slate-50 text-slate-700 font-medium py-2.5 px-4 rounded-lg border border-slate-300 transition-all flex items-center justify-center gap-2 shadow-sm text-sm"
                            >
                                <svg className="w-4 h-4" viewBox="0 0 24 24">
                                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                                </svg>
                                <span>Sign in with Google</span>
                            </button>
                        </div>
                    </form>

                    <div className="mt-6 flex flex-col gap-2 text-center text-sm text-slate-500">
                        <div>
                            {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
                            <button
                                onClick={() => { setIsSignUp(!isSignUp); setIsSSO(false); }}
                                className="text-blue-600 font-bold hover:underline"
                            >
                                {isSignUp ? 'Sign In' : 'Sign Up'}
                            </button>
                        </div>
                        <div>
                            <button
                                onClick={() => { setIsSSO(!isSSO); setIsSignUp(false); }}
                                className="text-slate-600 font-medium hover:underline flex items-center justify-center gap-1 w-full mt-2"
                            >
                                {isSSO ? 'Use Email/Password instead' : 'Log in with Enterprise SSO'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
