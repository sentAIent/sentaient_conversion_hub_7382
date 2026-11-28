import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#050811] text-zinc-300 font-mono p-6 sm:p-12">
      <div className="max-w-3xl mx-auto bg-[#080d1a] border border-cyan-900/60 rounded-xl p-8 space-y-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300">
          <ArrowLeft className="w-4 h-4" /> Return to SPHINX Terminal
        </Link>

        <div className="flex items-center gap-3 text-cyan-400 border-b border-cyan-900/40 pb-4">
          <ShieldCheck className="w-8 h-8 shrink-0" />
          <div>
            <h1 className="text-xl font-bold tracking-wider text-white">SPHINX PRIVACY POLICY</h1>
            <p className="text-xs text-zinc-500">Effective Date: November 2026 • GDPR & CCPA Verified</p>
          </div>
        </div>

        <section className="space-y-3 text-xs leading-relaxed">
          <h2 className="text-sm font-bold text-cyan-300 uppercase">1. Zero-Knowledge Architecture</h2>
          <p>
            SPHINX Tactical OS operates on a local-first philosophy. Your tactical markers, GPS tracklogs, and
            SAR search patterns are encrypted directly on your local device.
          </p>
        </section>

        <section className="space-y-3 text-xs leading-relaxed">
          <h2 className="text-sm font-bold text-cyan-300 uppercase">2. Third-Party AI Data Consent (Apple Guideline 5.1.2)</h2>
          <p>
            No prompt or geospatial query is transmitted to third-party AI inference providers (Google Gemini, Anthropic Claude)
            without explicit prior consent granted via the in-app consent dialog.
          </p>
        </section>

        <section className="space-y-3 text-xs leading-relaxed">
          <h2 className="text-sm font-bold text-cyan-300 uppercase">3. Data Portability & Deletion Rights</h2>
          <p>
            You may export your complete data records at any time directly in Settings via GDPR Article 20 export,
            or permanently expunge your account via our{' '}
            <Link href="/delete-account" className="text-red-400 hover:underline">
              Account Deletion Portal
            </Link>.
          </p>
        </section>
      </div>
    </div>
  );
}
