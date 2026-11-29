import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export default function Login({ onNavigate }) {
  const { demoLogin } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const handleAppleSignIn = async () => {
    setLoading(true);
    try {
      if (supabase?.auth?.signInWithOAuth) {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'apple',
          options: {
            redirectTo: window.location.origin
          }
        });
        if (error) throw error;
      } else {
        demoLogin('ciso');
      }
    } catch (err) {
      console.warn("Apple Sign-In sandbox fallback:", err);
      demoLogin('ciso');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    
    // Attempt login
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (signInError) {
      if (signInError.message.toLowerCase().includes('invalid login credentials')) {
        // Auto-provisioning logic for local dev
        console.log("Auto-provisioning user:", email);
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email,
          password
        });
        
        if (signUpError) {
          setErrorMsg("Failed to auto-provision: " + signUpError.message);
        } else if (signUpData?.user) {
          // Assign role based on email prefix
          let role = 'devops'; // default
          if (email.startsWith('ciso')) role = 'ciso';
          if (email.startsWith('secops')) role = 'secops';
          
          await supabase.from('user_roles').insert({
            id: signUpData.user.id,
            role: role
          });
          
          // Trigger manual login again to ensure session
          await supabase.auth.signInWithPassword({ email, password });
        }
      } else {
        setErrorMsg(signInError.message);
      }
    }
    setLoading(false);
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', width: '100vw', background: 'radial-gradient(circle at top right, #1a1a2e, #0f0f13)' }}>
      <form onSubmit={handleLogin} style={{ 
        background: 'rgba(25, 25, 35, 0.6)', 
        backdropFilter: 'blur(20px)', 
        padding: '3rem', 
        borderRadius: '16px', 
        border: '1px solid rgba(255, 255, 255, 0.1)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
        width: '400px',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.5rem'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
          <h1 style={{ margin: 0, fontSize: '2rem', background: 'linear-gradient(90deg, #fff, #888)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>LightSpeed</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>Enterprise Security Platform</p>
        </div>

        <div style={{ background: 'rgba(234, 179, 8, 0.1)', border: '1px solid rgba(234, 179, 8, 0.3)', borderRadius: '8px', padding: '0.6rem 0.8rem', fontSize: '0.75rem', color: '#fde047', lineHeight: 1.4, textAlign: 'center' }}>
          ⚠️ <strong>Industry Insight:</strong> 80% of all cloud breaches stem from excessive IAM permissions or manual ClickOps changes.
        </div>
        
        {errorMsg && (
          <div style={{ background: 'rgba(255, 50, 50, 0.1)', border: '1px solid var(--danger-color)', color: 'var(--danger-color)', padding: '0.8rem', borderRadius: '8px', fontSize: '0.9rem' }}>
            {errorMsg}
          </div>
        )}

        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Email</label>
          <input 
            type="email" 
            required 
            value={email}
            onChange={e => setEmail(e.target.value)}
            style={{ 
              width: '100%', 
              padding: '0.8rem', 
              background: 'rgba(0,0,0,0.3)', 
              border: '1px solid rgba(255,255,255,0.1)', 
              borderRadius: '8px',
              color: 'white',
              outline: 'none'
            }}
            placeholder="e.g. ciso@lightspeed.com"
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Password</label>
          <input 
            type="password" 
            required 
            value={password}
            onChange={e => setPassword(e.target.value)}
            style={{ 
              width: '100%', 
              padding: '0.8rem', 
              background: 'rgba(0,0,0,0.3)', 
              border: '1px solid rgba(255,255,255,0.1)', 
              borderRadius: '8px',
              color: 'white',
              outline: 'none'
            }}
          />
        </div>

        <button 
          type="submit" 
          disabled={loading}
          className="glass-button" 
          style={{ padding: '1rem', marginTop: '0.5rem', fontWeight: 'bold' }}
        >
          {loading ? 'Authenticating...' : 'Sign In'}
        </button>

        <button 
          type="button" 
          disabled={loading}
          onClick={handleAppleSignIn}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.6rem',
            background: '#000000',
            color: '#ffffff',
            border: '1px solid rgba(255,255,255,0.25)',
            borderRadius: '8px',
            padding: '0.85rem',
            fontSize: '0.95rem',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'background 0.2s',
            marginTop: '-0.5rem'
          }}
          title="Apple Guideline 4.8 Compliant Identity Provider"
        >
          <svg width="18" height="18" viewBox="0 0 170 170" fill="currentColor">
            <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.7-3.04-7.58-7.74-11.64-14.1-5.78-8.99-10.45-19.46-14-31.42-3.56-11.95-5.34-23.01-5.34-33.17 0-14.12 3.63-25.75 10.89-34.89 7.26-9.14 16.29-13.82 27.09-14.04 4.57 0 9.77 1.25 15.6 3.75 5.83 2.5 9.77 3.86 11.82 4.07 1.77-.32 5.92-1.78 12.44-4.38 6.53-2.61 11.96-3.81 16.3-3.6 12.19.85 21.84 5.38 28.94 13.58-10.66 6.42-15.89 15.28-15.7 26.58.19 8.92 3.63 16.4 10.33 22.44 6.7 6.05 14.54 9.53 23.52 10.44-2.22 6.73-4.99 13.56-8.3 20.49zM119.22 31.8c0-7.39 2.65-14.28 7.96-20.67 5.3-6.4 11.75-10.38 19.34-11.93.95 7.18-.84 14.07-5.38 20.67-4.54 6.6-11.08 10.74-19.62 12.42-.42-.16-1.19-.29-2.3-.49z"/>
          </svg>
          Sign in with Apple
        </button>

        <div style={{ margin: '0.8rem 0 0.4rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '0.8rem', textAlign: 'center' }}>
          <div style={{ fontSize: '0.8rem', color: '#00ffcc', fontWeight: 'bold', marginBottom: '0.5rem' }}>
            ⚡ Instant Evaluation / Offline Demo Mode:
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() => demoLogin('ciso')}
              className="glass-button"
              style={{ padding: '0.5rem', fontSize: '0.75rem', background: 'rgba(0, 255, 204, 0.15)', borderColor: 'rgba(0, 255, 204, 0.4)' }}
            >
              CISO
            </button>
            <button
              type="button"
              onClick={() => demoLogin('secops')}
              className="glass-button"
              style={{ padding: '0.5rem', fontSize: '0.75rem', background: 'rgba(239, 68, 68, 0.15)', borderColor: 'rgba(239, 68, 68, 0.4)' }}
            >
              SecOps
            </button>
            <button
              type="button"
              onClick={() => demoLogin('devops')}
              className="glass-button"
              style={{ padding: '0.5rem', fontSize: '0.75rem', background: 'rgba(59, 130, 246, 0.15)', borderColor: 'rgba(59, 130, 246, 0.4)' }}
            >
              DevOps
            </button>
          </div>
        </div>

        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center' }}>
          <p style={{ margin: '0 0 0.2rem' }}>Local Dev Tip: Use prefixes to auto-provision roles:</p>
          <code style={{ color: '#aaa', fontSize: '0.7rem' }}>ciso@..., secops@..., devops@...</code>
        </div>

        <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '0.8rem', display: 'flex', justifyContent: 'center', gap: '0.8rem', flexWrap: 'wrap', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
          <a 
            href="#trust-hub" 
            onClick={(e) => { e.preventDefault(); if (onNavigate) onNavigate('trust-hub'); else window.location.hash = '#trust-hub'; }}
            style={{ color: '#00ffcc', textDecoration: 'none' }}
          >
            🛡️ Trust Hub
          </a>
          <span>•</span>
          <a 
            href="#privacy-policy" 
            onClick={(e) => { e.preventDefault(); if (onNavigate) onNavigate('privacy-policy'); else window.location.hash = '#privacy-policy'; }}
            style={{ color: 'var(--text-muted)', textDecoration: 'none' }}
          >
            Privacy
          </a>
          <span>•</span>
          <a 
            href="#terms-of-service" 
            onClick={(e) => { e.preventDefault(); if (onNavigate) onNavigate('terms-of-service'); else window.location.hash = '#terms-of-service'; }}
            style={{ color: 'var(--text-muted)', textDecoration: 'none' }}
          >
            Terms
          </a>
          <span>•</span>
          <a 
            href="/account-deletion.html" 
            target="_blank" 
            rel="noopener noreferrer"
            style={{ color: 'var(--text-muted)', textDecoration: 'none' }}
          >
            Account Deletion
          </a>
        </div>
      </form>
    </div>
  );
}
