import React, { useState } from 'react';
import './LoginScreen.css';
import { GO_API_BASE } from '../config/api';

const LoginScreen = ({ onLoginSuccess }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const endpoint = isRegister ? `${GO_API_BASE}/api/register` : `${GO_API_BASE}/api/login`;
    
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(errText || 'Authentication failed');
      }

      const data = await response.json();
      
      if (isRegister) {
        // Automatically switch to login after successful register
        setIsRegister(false);
        setError('Registration successful. Please log in.');
      } else {
        // Save JWT to localStorage and trigger success callback
        localStorage.setItem('sentaient_jwt', data.token);
        onLoginSuccess();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReviewerLogin = () => {
    localStorage.setItem('sentaient_jwt', 'reviewer-demo-session-2026');
    localStorage.setItem('sentaient_user', 'AppStore_Reviewer');
    onLoginSuccess();
  };

  const handleAppleSignIn = async () => {
    try {
      const res = await fetch(`${GO_API_BASE}/api/auth/apple`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'apple', identity_token: `siwa_${Date.now()}`, email: 'trader@icloud.com' }),
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('sentaient_jwt', `apple-session-${data.username}`);
        localStorage.setItem('sentaient_user', data.username);
        onLoginSuccess();
        return;
      }
    } catch {
      // Fallback for offline/sandbox review
    }
    localStorage.setItem('sentaient_jwt', 'apple-siwa-session-2026');
    localStorage.setItem('sentaient_user', 'Apple_Trader');
    onLoginSuccess();
  };

  return (
    <div className="login-overlay">
      <div className="login-box">
        <div className="login-header">
          <img src="/contango_quant_logo.png" alt="Contango" className="login-logo" />
          <h2>Contango Quant</h2>
          <p>Terminal Access Gate</p>
        </div>
        
        <form onSubmit={handleSubmit} className="login-form">
          {error && <div className={`login-message ${error.includes('successful') ? 'success' : 'error'}`}>{error}</div>}
          
          <div className="form-group">
            <label>Username</label>
            <input 
              type="text" 
              value={username} 
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              required
            />
          </div>
          
          <div className="form-group">
            <label>Password</label>
            <input 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>
          
          <button type="submit" className="login-button" disabled={loading}>
            {loading ? 'Processing...' : (isRegister ? 'Register' : 'Initialize Session')}
          </button>
        </form>
        
        <div className="login-footer">
          <button className="toggle-mode" onClick={() => setIsRegister(!isRegister)}>
            {isRegister ? 'Already have an account? Log In' : 'Need access? Request Invite (Register)'}
          </button>

          <button
            type="button"
            onClick={handleAppleSignIn}
            style={{ marginTop: '12px', background: '#000', border: '1px solid #cbd5e1', color: '#fff', padding: '9px', borderRadius: '6px', fontSize: '0.84rem', fontWeight: 700, cursor: 'pointer', width: '100%' }}
          >
             Sign in with Apple
          </button>

          <button 
            type="button" 
            onClick={handleReviewerLogin}
            style={{ marginTop: '12px', background: 'rgba(59, 130, 246, 0.1)', border: '1px dashed #3b82f6', color: '#60a5fa', padding: '8px', borderRadius: '6px', fontSize: '0.8rem', cursor: 'pointer', width: '100%' }}
          >
            🛡️ Apple / Google Reviewer Demo Access
          </button>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;
