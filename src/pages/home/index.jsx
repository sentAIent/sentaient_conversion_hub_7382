import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { LayoutGrid, KeyRound } from 'lucide-react';
import Header from '../../components/ui/Header';
import HeroSection from './components/HeroSection';
import PortfolioSection from './components/PortfolioSection';
import CoreValuesSection from './components/CoreValuesSection';
import StackBuilder from '../../components/ecosystem/StackBuilder';
import AskMayaConcierge, { MayaLauncherButton, PassportModal } from '../../components/ecosystem/AskMayaConcierge';
import EcosystemDirectoryModal from '../../components/ecosystem/EcosystemDirectoryModal';
import MiniSandboxDrawer from '../../components/ecosystem/MiniSandboxDrawer';
import { usePassport } from '../../context/PassportContext';
import { startStripeCheckout } from '../../services/checkoutClient';

const PortfolioHome = () => {
  const { passport } = usePassport();
  const [mayaOpen, setMayaOpen] = useState(false);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);
  const [sandboxApp, setSandboxApp] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-[#050505] font-sans selection:bg-blue-500/30">
      <Helmet>
        <title>sentAIent | Next-Generation AI Platforms</title>
        <meta
          name="description"
          content="sentAIent builds and scales proprietary AI revenue drivers. Explore our portfolio of autonomous marketing, legal analysis, wellness, and interactive entertainment platforms."
        />
        <meta name="theme-color" content="#050505" />
      </Helmet>

      {/* Reusing existing Header but ensuring it works with dark theme */}
      <Header />

      <main>
        <HeroSection />
        <PortfolioSection />
        <section className="max-w-7xl mx-auto px-6 lg:px-8 py-12">
          <StackBuilder
            onCheckoutStack={(stack, estMonthly) => {
              const skuKey = `stack_${stack.id.replace(/-/g, '_')}`;
              startStripeCheckout({
                productKey: skuKey,
                name: stack.name,
                description: stack.description,
                amountDollars: estMonthly,
                mode: 'subscription',
                interval: 'month',
                cancelPath: '/#stack-builder',
                metadata: { stackId: stack.id },
              }).catch(() => {
                window.location.href = `/pricing?buy=${encodeURIComponent(skuKey)}`;
              });
            }}
          />
        </section>
        <CoreValuesSection />
      </main>

      {/* Ecosystem Quick-Access Dock */}
      <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2">
        <button
          onClick={() => setDirectoryOpen(true)}
          className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-sky-500/25 via-slate-900/90 to-slate-950/90 hover:from-sky-500/35 hover:to-slate-900/95 border border-sky-400/55 hover:border-sky-300/85 text-sky-100 text-xs font-semibold tracking-tight shadow-[0_4px_18px_rgba(14,165,233,0.22)] hover:-translate-y-0.5 backdrop-blur-md transition-all cursor-pointer"
          title="Explore all 14+ sentAIent apps (⌘K)"
        >
          <LayoutGrid className="w-3.5 h-3.5 text-sky-300 group-hover:scale-110 transition-transform" />
          <span>Explore Apps</span>
          <span className="px-1.5 py-0.2 rounded-full bg-sky-400/20 text-sky-200 text-[10px] font-mono font-bold">
            14+
          </span>
        </button>
        <button
          onClick={() => setPassportOpen(true)}
          className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-emerald-500/25 via-emerald-950/90 to-slate-950/90 hover:from-emerald-500/35 hover:to-emerald-900/95 border border-emerald-400/55 hover:border-emerald-300/85 text-emerald-100 text-xs font-semibold tracking-tight shadow-[0_4px_18px_rgba(16,185,129,0.24)] hover:-translate-y-0.5 backdrop-blur-md transition-all cursor-pointer"
          title="sentAIent Universal Passport & Shared Credits"
        >
          <KeyRound className="w-3.5 h-3.5 text-emerald-300 group-hover:scale-110 transition-transform" />
          <span className="hidden sm:inline">Passport</span>
          <span className="px-1.5 py-0.2 rounded-full bg-emerald-400/20 text-emerald-200 text-[10px] font-mono font-bold">
            {passport.credits} CR
          </span>
        </button>
      </div>

      <MayaLauncherButton
        isOpen={mayaOpen}
        onClick={() => setMayaOpen(true)}
        appId="sentaient"
        analyticsContext={{
          embedSource: 'sentaient_site',
          appId: 'sentaient',
          hostOrigin: typeof window !== 'undefined' ? window.location.origin : 'https://sentaient.com',
          hostPath: '/landing',
        }}
      />
      <AskMayaConcierge
        isOpen={mayaOpen}
        onClose={() => setMayaOpen(false)}
        appId="sentaient"
        analyticsContext={{
          embedSource: 'sentaient_site',
          appId: 'sentaient',
          hostOrigin: typeof window !== 'undefined' ? window.location.origin : 'https://sentaient.com',
          hostPath: '/landing',
        }}
        onOpenSandbox={(id) => setSandboxApp(id)}
      />
      <EcosystemDirectoryModal isOpen={directoryOpen} onClose={() => setDirectoryOpen(false)} onOpenSandbox={(id) => setSandboxApp(id)} />
      <MiniSandboxDrawer appNameOrId={sandboxApp} isOpen={Boolean(sandboxApp)} onClose={() => setSandboxApp(null)} />
      <PassportModal isOpen={passportOpen} onClose={() => setPassportOpen(false)} />

      {/* Expanded Footer with Bento Grid */}
      <footer className="bg-[#0A0A0B] border-t border-white/5 py-12">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 mb-16">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { name: 'MindWave', tag: 'Cognitive Entrainment', logo: '/mindwave-logo.png', gradient: 'from-blue-600/20 to-[#60a9ff]/20', scale: 'scale-[2.2]' },
              { name: 'Legal Eagle', tag: 'AI Document Analysis', logo: '/legal_eagle_logo.png', gradient: 'from-violet-600/20 to-purple-600/20', scale: 'scale-125' },
              { name: 'Icebreaker', tag: 'Real-world Social', logo: '/icebreaker_logo.png', gradient: 'from-rose-600/20 to-orange-600/20', scale: 'scale-[0.85]' },
              { name: 'Interstellar', tag: 'Cosmic Exploration', logo: '/interstellar_logo.png', gradient: 'from-gray-800/40 to-indigo-900/40', scale: 'scale-100' },
              {name: 'AutoPilot', tag: 'B2B Marketing', logo: '/autopilot_logo.png', gradient: 'from-[#8E9AAF]/25 to-[#4A5568]/25', scale: 'scale-[1.4] translate-y-2'},
              { name: 'Sphinx', tag: 'Real Estate Intel', logo: '/sphinx_logo_final.png', gradient: 'from-amber-500/20 to-orange-500/20', scale: 'scale-100' }
            ].map((app, i) => (
              <a
                key={app.name}
                href="#platforms"
                className={`group flex flex-col items-center justify-center p-5 rounded-xl bg-gradient-to-br ${app.gradient} border border-white/5 hover:border-white/20 transition-all hover:-translate-y-1 overflow-hidden`}
              >
                <div className="w-16 h-16 mb-4 bg-[#202733] rounded-2xl shadow-inner flex items-center justify-center border border-white/5 relative overflow-hidden">
                  <img src={app.logo} alt={app.name} className={`w-full h-full object-contain ${app.scale}`} />
                </div>
                <h4 className="text-white font-semibold text-sm mb-1">{app.name}</h4>
                <p className="text-white/50 text-[11px] text-center">{app.tag}</p>
              </a>
            ))}
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6 border-t border-white/5 pt-8">
          <div className="flex items-center space-x-3">
            <img 
              src="/sentAIent_logo_Aug2025_BG-Transparent_TEXT-60A9FF_A-202733_I-60A9FF_INFINITY-ORANGE-Horizontal_990x990.png" 
              alt="sentAIent" 
              className="h-24 w-auto object-contain opacity-80" 
            />
          </div>
          <div className="text-gray-500 text-xs">
            © {new Date().getFullYear()} sentAIent. All rights reserved.
          </div>
          <div className="flex gap-6 text-xs text-gray-500">
            <a href="#" className="hover:text-white transition-colors">Privacy</a>
            <a href="#" className="hover:text-white transition-colors">Terms</a>
            <a href="#" className="hover:text-white transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PortfolioHome;
