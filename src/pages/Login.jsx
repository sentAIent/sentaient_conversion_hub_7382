import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { usePassport } from '../context/PassportContext';
import Button from '../components/ui/Button';
import Header from '../components/ui/Header';
import Icon from '../components/AppIcon';
import { Helmet } from 'react-helmet';
import { supabase } from '../config/supabase';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const { signInPassport } = usePassport();
    const navigate = useNavigate();
    const location = useLocation();

    async function handleSubmit(e) {
        e.preventDefault();

        const cleanEmail = email.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
            return setError('Please enter a valid email address.');
        }
        if (!password) {
            return setError('Please enter your password.');
        }

        try {
            setError('');
            setLoading(true);
            await login(cleanEmail, password);
            signInPassport({ email: cleanEmail });
            const from = location.state?.from;
            const redirectTarget =
                from && typeof from === 'object' && from.pathname
                    ? `${from.pathname}${from.search || ''}${from.hash || ''}`
                    : '/interstellar';
            navigate(redirectTarget, { replace: true });
        } catch (err) {
            const code = err?.code || '';
            if (code === 'auth/too-many-requests') {
                setError('Too many failed attempts. Please wait a moment and try again, or reset your password.');
            } else if (
                code === 'auth/invalid-credential' ||
                code === 'auth/wrong-password' ||
                code === 'auth/user-not-found' ||
                code === 'auth/invalid-email'
            ) {
                setError('Invalid email or password. Please check your credentials or use Forgot password.');
            } else {
                setError('Failed to log in. Please check your credentials.');
            }
            console.error(err);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-[#0B0C10] via-[#12141A] to-[#1A1C24] flex flex-col relative overflow-hidden">
            {/* Background Glows */}
            <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-primary/20 rounded-full blur-[120px] pointer-events-none"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-conversion/20 rounded-full blur-[120px] pointer-events-none"></div>

            <Helmet>
                <title>Login - sentAIent Conversion Hub</title>
            </Helmet>
            <div className="relative z-20">
                <Header />
            </div>

            <div className="flex-1 flex items-center justify-center p-6 lg:p-8 relative z-10">
                <div className="w-full max-w-md bg-black/40 backdrop-blur-2xl border border-white/10 rounded-3xl p-8 shadow-2xl relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"></div>
                    
                    <div className="relative z-10">
                        <div className="text-center mb-8">
                            <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 border border-primary/20 rounded-2xl mb-4 shadow-[0_0_30px_rgba(var(--primary),0.2)]">
                                <Icon name="User" size={32} className="text-primary" />
                            </div>
                            <h1 className="text-3xl font-bold text-white tracking-tight">Welcome Back</h1>
                            <p className="text-white/60 mt-2">Access your AI fleet and strategic data</p>
                        </div>

                        {error && (
                            <div className="mb-6 p-4 bg-error/10 border border-error/20 text-error text-sm rounded-xl flex items-center space-x-2 backdrop-blur-md">
                                <Icon name="AlertTriangle" size={16} />
                                <span>{error}</span>
                            </div>
                        )}

                        <form noValidate onSubmit={handleSubmit} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-white/80 ml-1">Email Address</label>
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all backdrop-blur-md"
                                    placeholder="commander@example.com"
                                />
                            </div>

                            <div className="space-y-2">
                                <div className="flex justify-between items-center ml-1">
                                    <label className="text-sm font-medium text-white/80">Password</label>
                                    <Link to="/forgot-password" size="sm" className="text-xs text-primary hover:text-primary/80 transition-colors">
                                        Forgot password?
                                    </Link>
                                </div>
                                <input
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all backdrop-blur-md"
                                    placeholder="••••••••"
                                />
                            </div>

                            <Button
                                variant="default"
                                size="lg"
                                fullWidth
                                loading={loading}
                                type="submit"
                                className="bg-gradient-to-r from-conversion to-orange-500 hover:from-conversion/90 hover:to-orange-500/90 text-white font-bold h-12 rounded-xl text-lg shadow-[0_0_20px_rgba(249,115,22,0.3)] hover:shadow-[0_0_30px_rgba(249,115,22,0.5)] transition-all border-0"
                            >
                                Log In
                            </Button>
                        </form>

                        <div className="mt-8 flex items-center">
                            <div className="flex-1 border-t border-white/10"></div>
                            <span className="px-3 text-xs text-white/40 uppercase tracking-wider font-semibold">Enterprise</span>
                            <div className="flex-1 border-t border-white/10"></div>
                        </div>

                        <div className="mt-6 space-y-3">
                            <Button
                                variant="outline"
                                size="lg"
                                fullWidth
                                type="button"
                                className="bg-white text-black hover:bg-neutral-200 h-12 rounded-xl text-md font-semibold flex items-center justify-center gap-3 transition-all"
                                onClick={async () => {
                                    try {
                                        const { error: oauthErr } = await supabase.auth.signInWithOAuth({
                                            provider: 'apple',
                                            options: { redirectTo: `${window.location.origin}/interstellar` },
                                        });
                                        if (oauthErr) setError(oauthErr.message);
                                    } catch (e) {
                                        setError('Sign in with Apple could not be started.');
                                    }
                                }}
                            >
                                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z"/>
                                </svg>
                                Sign in with Apple
                            </Button>

                            <Button
                                variant="outline"
                                size="lg"
                                fullWidth
                                type="button"
                                className="bg-white/5 border border-white/10 text-white hover:bg-white/10 h-12 rounded-xl text-md flex items-center justify-center gap-3 transition-all backdrop-blur-md"
                                onClick={() => {
                                    console.log("Initiate SAML/SSO flow via Firebase/Azure AD");
                                }}
                            >
                                <svg className="w-5 h-5 text-[#00a4ef]" viewBox="0 0 23 23" fill="currentColor">
                                    <path d="M0 0h11v11H0zM12 0h11v11H12zM0 12h11v11H0zM12 12h11v11H12z"/>
                                </svg>
                                Sign in with Microsoft
                            </Button>
                        </div>

                        <div className="mt-8 pt-8 border-t border-white/10 text-center space-y-4">
                            <p className="text-white/60 text-sm">
                                Don't have an account?{' '}
                                <Link to="/register" className="text-primary font-semibold hover:text-primary/80 transition-colors">
                                    Create Account
                                </Link>
                            </p>
                            <div className="flex justify-center gap-4 text-xs text-white/40">
                                <Link to="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
                                <span>|</span>
                                <Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
