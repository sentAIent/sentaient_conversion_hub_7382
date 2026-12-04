'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';

export default function LandingHeroClient() {
  const { t } = useLocale();

  return (
    <section className="text-center max-w-4xl mx-auto mb-32 space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-1000">
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-4">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-medium">
          <span>✦</span> {t.heroBadge}
        </div>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-sm font-medium">
          10Hz Telemetry · Student-t Copulas · Quarter-Kelly
        </div>
      </div>

      <h1 className="text-5xl sm:text-6xl lg:text-8xl font-black tracking-tighter leading-[1.1]">
        {t.heroHeadlinePrefix}{' '}
        <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-indigo-500 to-purple-600">
          {t.heroHeadlineHighlight}
        </span>
      </h1>

      <p className="text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed">
        {t.heroSubtitle}
      </p>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8">
        <Link
          href="/dfs"
          className="w-full sm:w-auto px-8 py-4 bg-white text-black rounded-full font-semibold hover:scale-105 transition-transform flex items-center justify-center gap-2"
        >
          {t.heroLaunchCta} <ArrowRight className="w-4 h-4" />
        </Link>
        <Link
          href="/calibration-backtest"
          className="w-full sm:w-auto px-8 py-4 bg-gray-900 border border-gray-800 text-white rounded-full font-semibold hover:bg-gray-800 transition-colors"
        >
          {t.heroExploreCta}
        </Link>
      </div>
    </section>
  );
}
