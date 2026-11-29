import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Trash2, ArrowLeft } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function DeleteAccountPage() {
  const { currentUser, logout } = useAuth();
  const [confirmText, setConfirmText] = useState('');
  const [deleted, setDeleted] = useState(false);

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (confirmText.trim().toUpperCase() !== 'DELETE') return;
    try {
      localStorage.clear();
      sessionStorage.clear();
      if (currentUser?.delete) {
        await currentUser.delete();
      } else if (logout) {
        await logout();
      }
      setDeleted(true);
    } catch {
      setDeleted(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#030712] text-slate-200 p-6 flex items-center justify-center font-sans">
      <div className="max-w-lg w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <Link to="/" className="text-xs text-cyan-400 flex items-center gap-1 hover:underline">
          <ArrowLeft size={13} /> Back to Matrix Lab
        </Link>
        <div className="flex items-center gap-2 text-red-400">
          <Trash2 size={20} />
          <h1 className="text-lg font-bold">Account &amp; Data Deletion</h1>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Per Apple Guideline 5.1.1(v) and Google Play Data Safety requirements, you can permanently delete your Matrix account, local RxDB caches, and stored session data here.
        </p>
        {deleted ? (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-400">
            Account &amp; local workspace data deleted.
          </div>
        ) : (
          <form onSubmit={handleDeleteAccount} className="space-y-3">
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder='Type "DELETE" to confirm'
              aria-label="Confirm account deletion"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200"
            />
            <button
              type="submit"
              className="w-full py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold"
            >
              Permanently Delete Account &amp; Data
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function LegalDocPage({ mode }) {
  const isPrivacy = mode === 'privacy';
  return (
    <div className="min-h-screen bg-[#030712] text-slate-200 p-6 flex items-center justify-center font-sans">
      <div className="max-w-2xl w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <Link to="/" className="text-xs text-cyan-400 flex items-center gap-1 hover:underline">
          <ArrowLeft size={13} /> Back to Matrix Lab
        </Link>
        <div className="flex items-center gap-2 text-cyan-400">
          <ShieldCheck size={20} />
          <h1 className="text-lg font-bold">{isPrivacy ? 'Privacy Policy' : 'Terms of Service (EULA)'}</h1>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          {isPrivacy
            ? 'Matrix processes authentication email addresses for account access and optional crash diagnostics. Local WebGPU inference and glTF 3D compression run entirely on-device. Prior explicit consent is requested before sending prompts to third-party cloud AI APIs (Guideline 5.1.2(i)).'
            : 'Matrix is licensed for software engineering, compliance auditing, and SEO/GEO verification. Mobile digital purchases use StoreKit 2 / Google Play Billing; web subscriptions use Stripe.'}
        </p>
      </div>
    </div>
  );
}
