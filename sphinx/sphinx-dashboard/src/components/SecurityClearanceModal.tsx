"use client";
import React, { useState } from 'react';
import { X, Lock, KeyRound, ShieldCheck, AlertCircle, Fingerprint, RefreshCw } from 'lucide-react';
import { CompartmentalizedRbacEngine, SecurityClearance, ClearanceProfile } from '../lib/intel/compartmentalizedRbacEngine';

interface SecurityClearanceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SecurityClearanceModal: React.FC<SecurityClearanceModalProps> = ({ isOpen, onClose }) => {
  const [profile, setProfile] = useState<ClearanceProfile>(CompartmentalizedRbacEngine.getProfile());
  const [isVerifyingPasskey, setIsVerifyingPasskey] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSelectClearance = (clr: SecurityClearance) => {
    CompartmentalizedRbacEngine.setClearance(clr);
    setProfile(CompartmentalizedRbacEngine.getProfile());
  };

  const handleToggleLock = () => {
    CompartmentalizedRbacEngine.toggleLock();
    setProfile(CompartmentalizedRbacEngine.getProfile());
  };

  const handlePasskeyAuth = async () => {
    setIsVerifyingPasskey(true);
    await CompartmentalizedRbacEngine.verifyPasskeyAuth();
    setProfile(CompartmentalizedRbacEngine.getProfile());
    setIsVerifyingPasskey(false);
  };

  const clearances: SecurityClearance[] = [
    'UNCLASSIFIED',
    'RESTRICTED',
    'CONFIDENTIAL',
    'SECRET',
    'TOP_SECRET',
    'TOP_SECRET_SCI'
  ];

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 backdrop-blur-md p-2 sm:p-4 font-mono text-gray-200">
      <div className="relative w-full max-w-3xl bg-gray-950/95 border border-emerald-500/40 rounded-xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-emerald-950/40 border-b border-emerald-500/30">
          <div className="flex items-center gap-2.5">
            <Lock className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white tracking-wider flex items-center gap-2">
                COMPARTMENTALIZED CLEARANCE & ZERO-TRUST SESSION LOCKS
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-900/60 text-emerald-300 border border-emerald-500/40">DEFENSE SOTA BENCHMARK</span>
              </h2>
              <p className="text-[11px] text-gray-400">Multi-Level Security (MLS), hardware WebAuthn passkey tokens & Row-Level Security isolation</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 space-y-4 overflow-y-auto text-xs">
          {/* Active Profile Status */}
          <div className="p-3.5 rounded-lg bg-gray-900/80 border border-gray-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-gray-500 text-[10px] uppercase">Active Operator Profile</span>
              <p className="font-bold text-sm text-white">{profile.callsign}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-emerald-400 font-bold">Clearance: {profile.activeClearance.replace(/_/g, ' ')}</span>
                <span className="text-gray-500">•</span>
                <span className="text-cyan-400">Lockout Timeout: {profile.sessionTimeoutRemainingSec}s</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleToggleLock}
                className={`px-3 py-1.5 rounded font-bold border transition-colors flex items-center gap-1.5 ${
                  profile.sessionLocked
                    ? 'bg-red-950 text-red-300 border-red-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]'
                    : 'bg-emerald-950 text-emerald-300 border-emerald-500'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                {profile.sessionLocked ? 'SESSION LOCKED' : 'LOCK SESSION'}
              </button>
            </div>
          </div>

          {/* Clearance Level Selector (Zero Sliders) */}
          <div>
            <span className="text-gray-400 text-xs font-bold uppercase tracking-wider block mb-2">
              Select Operating Security Clearance Tier
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {clearances.map(clr => (
                <button
                  key={clr}
                  onClick={() => handleSelectClearance(clr)}
                  className={`p-2.5 rounded-lg border text-left font-bold transition-all ${
                    profile.activeClearance === clr
                      ? 'bg-emerald-950/80 border-emerald-400 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                      : 'bg-gray-900/60 border-gray-800 text-gray-400 hover:text-white hover:border-gray-700'
                  }`}
                >
                  <span className="block text-[10px] text-gray-500">Tier Level</span>
                  <span className="text-xs">{clr.replace(/_/g, ' ')}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Compartments & Hardware Token */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-gray-900/60 border border-gray-800">
              <span className="text-gray-500 text-[10px] uppercase block mb-1.5">Authorized Intelligence Compartments</span>
              <div className="flex flex-wrap gap-1.5">
                {profile.authorizedCompartments.map(comp => (
                  <span key={comp} className="px-2 py-0.5 rounded bg-black/60 border border-emerald-700/60 text-emerald-400 font-bold text-[10px]">
                    {comp}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-gray-900/60 border border-gray-800 flex flex-col justify-between">
              <div>
                <span className="text-gray-500 text-[10px] uppercase block mb-1">Hardware Token & Passkey Gate</span>
                <p className="text-[11px] text-gray-300">FIDO2 / WebAuthn cryptographic hardware token status: <strong className="text-emerald-400">ENROLLED</strong></p>
              </div>

              {profile.sessionLocked && (
                <button
                  onClick={handlePasskeyAuth}
                  disabled={isVerifyingPasskey}
                  className="mt-2 w-full py-1.5 rounded font-bold text-xs bg-emerald-950 text-emerald-300 border border-emerald-500 hover:bg-emerald-900 transition-colors flex items-center justify-center gap-1.5 shadow-[0_0_10px_rgba(16,185,129,0.3)]"
                >
                  <Fingerprint className="w-4 h-4 text-emerald-400" />
                  {isVerifyingPasskey ? 'Verifying Hardware Passkey...' : 'Unlock Session with FIDO2 Passkey'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
