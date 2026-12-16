import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Lock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

function isAuthorizedStaffEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  return clean.endsWith('@sentaient.com') || clean.endsWith('@sentaient.ai');
}

export default function AdminRoute({ children }) {
  const { currentUser, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050811]">
        <div className="w-8 h-8 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const authorized = Boolean(
    currentUser &&
      (currentUser.isAdmin === true || isAuthorizedStaffEmail(currentUser.email))
  );

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#050811] text-white flex items-center justify-center px-4">
        <div
          className="w-full max-w-md rounded-2xl border border-white/15 p-6 sm:p-8 shadow-2xl space-y-5 text-center"
          style={{
            background:
              'linear-gradient(155deg, rgba(13, 24, 52, 0.96) 0%, rgba(7, 13, 29, 0.98) 60%, rgba(4, 7, 18, 0.99) 100%)',
          }}
        >
          <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center mx-auto">
            {currentUser ? (
              <ShieldAlert className="w-6 h-6 text-amber-400" />
            ) : (
              <Lock className="w-6 h-6 text-sky-400" />
            )}
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold tracking-tight">
              Admin Authentication Required
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {currentUser
                ? `Signed in as ${currentUser.email}, which does not have @sentaient.com administrative privileges.`
                : 'Sign in with an authorized @sentaient.com administrator account to access live telemetry, analytics, and executive controls.'}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <Link
              to="/login"
              state={{ from: location }}
              className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 font-bold text-xs tracking-wide hover:brightness-110 transition"
            >
              Sign In as Admin
            </Link>
            <Link
              to="/"
              className="flex-1 py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Hub
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
