import Link from 'next/link';
import { ArrowLeft, FileText } from 'lucide-react';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#050811] text-zinc-300 font-mono p-6 sm:p-12">
      <div className="max-w-3xl mx-auto bg-[#080d1a] border border-cyan-900/60 rounded-xl p-8 space-y-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300">
          <ArrowLeft className="w-4 h-4" /> Return to SPHINX Terminal
        </Link>

        <div className="flex items-center gap-3 text-cyan-400 border-b border-cyan-900/40 pb-4">
          <FileText className="w-8 h-8 shrink-0" />
          <div>
            <h1 className="text-xl font-bold tracking-wider text-white">TERMS OF SERVICE & EULA</h1>
            <p className="text-xs text-zinc-500">Apple App Store Guideline 1.2 Compliant End User License Agreement</p>
          </div>
        </div>

        <section className="space-y-3 text-xs leading-relaxed">
          <h2 className="text-sm font-bold text-cyan-300 uppercase">1. Zero Tolerance for Objectionable Content & Abuse</h2>
          <p>
            There is zero tolerance for objectionable content or abusive users. Users who submit abusive or harassing
            content or use tactical tools for unlawful surveillance will be permanently banned.
          </p>
        </section>

        <section className="space-y-3 text-xs leading-relaxed">
          <h2 className="text-sm font-bold text-cyan-300 uppercase">2. Tactical Navigation Disclaimer</h2>
          <p>
            SPHINX Tactical OS is a field decision-support tool. Operators must maintain secondary certified
            navigational tools (paper topographical maps and magnetic compass) during all critical missions.
          </p>
        </section>
      </div>
    </div>
  );
}
