'use client';

import React from 'react';
import Link from 'next/link';
import { useLocale } from '@/components/i18n/LocaleProvider';

export default function GlobalFooter() {
  const { t } = useLocale();

  return (
    <footer className="border-t border-slate-900 bg-slate-950/90 text-slate-400 px-6 py-8 pb-24 md:pb-8 font-sans">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 font-mono">
          <Link href="/explore" className="text-cyan-400 hover:text-cyan-300 transition-colors font-semibold">
            All Views Directory
          </Link>
          <Link href="/quant-ledger" className="hover:text-white transition-colors">
            Quant Ledger
          </Link>
          <Link href="/football-analytics" className="hover:text-white transition-colors">
            Football Analytics
          </Link>
          <Link href="/player-matchup-intel" className="hover:text-white transition-colors">
            Matchup Intel
          </Link>
          <Link href="/privacy" className="hover:text-white transition-colors">
            {t.privacyPolicy}
          </Link>
          <Link href="/terms" className="hover:text-white transition-colors">
            {t.termsOfService}
          </Link>
          <Link href="/account-deletion" className="hover:text-white transition-colors">
            {t.accountDeletion}
          </Link>
          <Link href="/pricing" className="hover:text-white transition-colors">
            {t.upgradeCta}
          </Link>
          <Link href="/dictionary" className="hover:text-white transition-colors">
            {t.navDictionary}
          </Link>
          <Link href="/calibration-backtest" className="hover:text-white transition-colors">
            Brier Backtest
          </Link>
          <Link href="/developer" className="hover:text-white transition-colors">
            Developer API
          </Link>
          <Link href="/settings/account" className="hover:text-white transition-colors">
            {t.navAccount}
          </Link>
          <Link href="/login" className="hover:text-cyan-400 transition-colors font-semibold">
            {t.navSignIn}
          </Link>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('fq:open-feedback'))}
            className="text-emerald-400 hover:text-emerald-300 transition-colors font-semibold"
          >
            Report Data Discrepancy
          </button>
        </div>

        <p className="text-[11px] text-slate-500 text-center md:text-right max-w-md leading-relaxed">
          {t.footerDisclaimer}
        </p>
      </div>
    </footer>
  );
}
