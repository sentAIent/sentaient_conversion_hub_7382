import React from 'react';
import { Link } from 'react-router-dom';

export default function Header() {
  return (
    <header className="fixed top-0 inset-x-0 z-40 h-16 bg-[#07090e]/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-8 flex items-center justify-between">
      <Link to="/pyramid/order" className="flex items-center gap-2.5 text-white font-bold tracking-tight">
        <span className="w-7 h-7 rounded-lg bg-gradient-to-tr from-cyan-500 to-purple-600 flex items-center justify-center text-xs font-extrabold text-black">
          P
        </span>
        <span>Pyramid OS</span>
      </Link>
      <nav aria-label="Primary Navigation" className="flex items-center gap-4 text-xs font-semibold text-slate-300">
        <a href="/privacy.html" className="hover:text-cyan-400">Privacy</a>
        <a href="/terms.html" className="hover:text-cyan-400">Terms</a>
        <a href="/account-deletion.html" className="hover:text-rose-400">Delete Account</a>
      </nav>
    </header>
  );
}
