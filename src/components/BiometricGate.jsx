import React, { useEffect, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { useBiometricAuth } from '../hooks/useBiometricAuth';
import { notify } from '../utils/notify';

const BiometricGate = ({ children }) => {
  const { isAvailable, authenticate: promptBiometric } = useBiometricAuth();
  const [isLocked, setIsLocked] = useState(false);
  const [lastBackgroundTime, setLastBackgroundTime] = useState(null);
  const [showPinForm, setShowPinForm] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [authError, setAuthError] = useState('');
  
  const TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes

  useEffect(() => {
    // Only apply biometric timeout on native mobile apps
    if (!window.Capacitor || !window.Capacitor.isNative) return;

    const setupListener = async () => {
      const listener = await CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        if (!isActive) {
          // App went to background
          setLastBackgroundTime(Date.now());
        } else {
          // App came to foreground
          if (lastBackgroundTime && (Date.now() - lastBackgroundTime > TIMEOUT_MS)) {
            setIsLocked(true);
            authenticate();
          }
        }
      });
      return listener;
    };

    let activeListener;
    setupListener().then(l => activeListener = l);

    return () => {
      if (activeListener) activeListener.remove();
    };
  }, [lastBackgroundTime]);

  const authenticate = async () => {
    setAuthError('');
    try {
      if (isAvailable) {
        const success = await promptBiometric("Unlock Sentaient");
        if (success) {
          setIsLocked(false);
          setLastBackgroundTime(null);
          setShowPinForm(false);
          setPinInput('');
        } else {
          const msg = "Biometric authentication failed or cancelled.";
          setAuthError(msg);
          notify({ title: 'Authentication Cancelled', message: msg, tone: 'warning' });
        }
      } else {
        setShowPinForm(true);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handlePinSubmit = (e) => {
    e.preventDefault();
    if (pinInput.trim() === "1234") {
      setIsLocked(false);
      setLastBackgroundTime(null);
      setShowPinForm(false);
      setPinInput('');
      setAuthError('');
    } else {
      const msg = "Incorrect PIN. Please try again.";
      setAuthError(msg);
      notify({ title: 'Authentication Failed', message: msg, tone: 'error' });
    }
  };

  if (isLocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#070d1b] p-4 text-slate-100">
        <div className="w-full max-w-sm rounded-2xl bg-[#0c1630]/95 border border-white/15 backdrop-blur-2xl p-6 text-center space-y-4 shadow-2xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#FB7185" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#60A9FF]">App Locked</h2>
            <p className="text-xs text-slate-400 mt-1">Please authenticate to continue.</p>
          </div>
          {authError && (
            <div className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-400/40 text-xs text-rose-200">
              {authError}
            </div>
          )}
          {showPinForm && !isAvailable ? (
            <form noValidate onSubmit={handlePinSubmit} className="space-y-2.5 text-left">
              <input
                type="password"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  if (authError) setAuthError('');
                }}
                placeholder="Enter unlock PIN"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/15 text-xs text-white placeholder-slate-500 outline-none focus:border-[#60A9FF]"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#60A9FF] hover:bg-blue-400 text-slate-950 font-bold text-xs cursor-pointer transition-colors"
              >
                Unlock Session
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={authenticate}
              className="w-full py-2.5 px-4 rounded-xl bg-[#60A9FF] hover:bg-blue-400 text-slate-950 font-bold text-xs cursor-pointer transition-colors"
            >
              Unlock with FaceID / TouchID
            </button>
          )}
        </div>
      </div>
    );
  }

  return children;
};

export default BiometricGate;
