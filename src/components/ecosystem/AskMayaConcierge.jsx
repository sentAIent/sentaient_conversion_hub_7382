import React, { useState } from 'react';
import { Sparkles, Send, Mic, X, Compass, ArrowRight, KeyRound } from 'lucide-react';
import { ECOSYSTEM_APPS, ROLE_STACKS, navigateToWorldByApp } from '../../services/ecosystemBridge';
import { usePassport } from '../../context/PassportContext';
import analytics from '../../services/ComprehensiveAnalytics';

function buildMayaReply(rawInput) {
  const q = rawInput.trim().toLowerCase();

  // Direct world / app lookup
  const matchedApp = ECOSYSTEM_APPS.find(
    (a) => q.includes(a.name.toLowerCase()) || q.includes(a.id)
  );
  if (matchedApp) {
    return {
      text: `${matchedApp.name} (${matchedApp.category}): ${matchedApp.tagline}. Connected bridges: ${matchedApp.bridges.join(', ')}.`,
      actions: [
        { label: `Fly to ${matchedApp.name}`, type: 'fly', appId: matchedApp.id },
        { label: `Try ${matchedApp.name} Live`, type: 'sandbox', appId: matchedApp.id },
      ],
    };
  }

  if (q.includes('real estate') || q.includes('property') || q.includes('lease') || q.includes('deed')) {
    const stack = ROLE_STACKS.find((s) => s.id === 'real-estate');
    return {
      text: `For Real Estate, use Sphinx (parcel & geospatial recon) bridged with Legal Eagle (deed & lease audits), Liquid (property GAAP), and Maya (24/7 buyer/tenant concierge).`,
      actions: [
        { label: 'Fly to Sphinx', type: 'fly', appId: 'sphinx' },
        { label: 'Open Sphinx Sandbox', type: 'sandbox', appId: 'sphinx' },
        { label: stack.name, type: 'link', href: '/pricing#stack-builder' },
      ],
    };
  }

  if (q.includes('trade') || q.includes('quant') || q.includes('finance') || q.includes('tax') || q.includes('accounting')) {
    return {
      text: `For Finance & Quant, Contango handles algorithmic trading and syncs fills directly into Liquid's GAAP & tax-harvest ledger, while FantasyQuant handles Kelly-criterion modeling.`,
      actions: [
        { label: 'Fly to Contango', type: 'fly', appId: 'contango' },
        { label: 'Try Contango↔Liquid Sync', type: 'sandbox', appId: 'contango' },
      ],
    };
  }

  if (q.includes('stack') || q.includes('price') || q.includes('pricing') || q.includes('buy') || q.includes('recommend')) {
    return {
      text: `I can match you with a tailored bundle across Real Estate, Quant Finance, Autonomous Revenue, AI CTO/Security, or Peak Performance — or run a free AI assessment.`,
      actions: [
        { label: 'Open AI Stack Builder', type: 'link', href: '/pricing#stack-builder' },
        { label: 'Free AI Assessment', type: 'link', href: '/free-ai-assessment-portal' },
      ],
    };
  }

  return {
    text: `I can fly you to any of our 14+ live platforms (try "Take me to Sphinx", "Real estate AI", "Contango", "Legal Eagle", or "Recommend a stack").`,
    actions: [
      { label: 'Explore Real Estate (Sphinx)', type: 'fly', appId: 'sphinx' },
      { label: 'AI Stack Builder', type: 'link', href: '/pricing#stack-builder' },
    ],
  };
}

export function PassportModal({ isOpen, onClose }) {
  const { passport, signInPassport, signOutPassport } = usePassport();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    signInPassport({ email, name });
    setEmail('');
    setName('');
  };

  return (
    <div className="fixed inset-0 z-[125] flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#070d1b] border border-white/15 shadow-2xl text-white p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-emerald-400" />
            <h3 className="text-base font-bold">sentAIent Universal Passport</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg bg-white/5 hover:bg-white/15 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/25 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-mono uppercase text-emerald-300">{passport.tier}</div>
            <div className="text-sm font-bold text-white">
              {passport.isAuthenticated ? passport.user?.email : 'Guest Explorer'}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-mono text-slate-400">SHARED WALLET</div>
            <div className="text-base font-extrabold text-emerald-400">{passport.credits} CR</div>
          </div>
        </div>

        {!passport.isAuthenticated ? (
          <form onSubmit={handleSubmit} className="space-y-2.5">
            <p className="text-xs text-slate-300">
              Activate one Passport to carry credits & session tokens across Matrix, Legal Eagle, Sphinx, Contango, Liquid, and Maya (+250 bonus CR).
            </p>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name (optional)"
              className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15 text-xs text-white"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/15 text-xs text-white"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
            >
              ACTIVATE UNIVERSAL PASSPORT
            </button>
          </form>
        ) : (
          <div className="space-y-3">
            {passport.recentActivity.length > 0 && (
              <div className="space-y-1 max-h-32 overflow-y-auto">
                <div className="text-[10px] font-mono uppercase text-slate-400">Recent Cross-App Activity</div>
                {passport.recentActivity.map((act, i) => (
                  <div key={i} className="text-xs text-slate-300 bg-white/5 px-2.5 py-1.5 rounded-lg">
                    {act.label}
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={signOutPassport}
              className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              Sign Out Passport
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AskMayaConcierge({ isOpen, onClose, onOpenSandbox }) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'maya',
      text: 'Hi, I am Maya. Ask me about any of our 14+ platforms, real estate intelligence (Sphinx), quant trading (Contango↔Liquid), or say "take me to..." to fly there.',
      actions: [
        { label: 'Real Estate AI (Sphinx)', type: 'fly', appId: 'sphinx' },
        { label: 'Recommend a Stack', type: 'link', href: '/pricing#stack-builder' },
      ],
    },
  ]);

  if (!isOpen) return null;

  const sendMessage = (textToSend) => {
    const clean = (textToSend ?? input).trim();
    if (!clean) return;
    analytics.trackIntent('maya_query', { query: clean });
    const reply = buildMayaReply(clean);
    setMessages((prev) => [...prev, { role: 'user', text: clean }, { role: 'maya', ...reply }]);
    setInput('');
  };

  const startVoice = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return;
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript;
      if (transcript) sendMessage(transcript);
    };
    rec.start();
  };

  const hasSpeech = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

  return (
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center sm:justify-start bg-black/60 backdrop-blur-sm p-2 sm:p-5">
      <div className="w-full sm:w-[390px] max-h-[82dvh] flex flex-col rounded-2xl bg-[#070d1b] border border-indigo-400/35 shadow-2xl text-white overflow-hidden">
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between bg-indigo-500/10">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <div>
              <div className="text-sm font-bold leading-tight">Ask Maya Concierge</div>
              <div className="text-[10px] text-indigo-300 font-mono">3D NAVIGATION & STACK GUIDE</div>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
          {messages.map((m, idx) => (
            <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[88%] px-3 py-2 rounded-xl text-xs leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'bg-white/[0.06] border border-white/10 text-slate-200'
                }`}
              >
                {m.text}
              </div>
              {m.actions && m.actions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {m.actions.map((act, aIdx) =>
                    act.type === 'link' ? (
                      <a
                        key={aIdx}
                        href={act.href}
                        className="px-2.5 py-1 rounded-lg bg-indigo-500/25 hover:bg-indigo-500/40 border border-indigo-400/30 text-[11px] font-semibold text-indigo-200 inline-flex items-center gap-1"
                      >
                        {act.label} <ArrowRight className="w-3 h-3" />
                      </a>
                    ) : (
                      <button
                        key={aIdx}
                        onClick={() => {
                          if (act.type === 'fly') {
                            navigateToWorldByApp(act.appId);
                            onClose();
                          } else if (act.type === 'sandbox') {
                            onClose();
                            onOpenSandbox(act.appId);
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/30 text-[11px] font-semibold text-sky-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Compass className="w-3 h-3" /> {act.label}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3 border-t border-white/10 flex items-center gap-2 bg-black/30"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Try "Take me to Sphinx" or "Real Estate"...'
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-400 outline-none"
          />
          {hasSpeech && (
            <button
              type="button"
              onClick={startVoice}
              title="Voice Command"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-indigo-300 cursor-pointer"
            >
              <Mic className="w-4 h-4" />
            </button>
          )}
          <button
            type="submit"
            className="p-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
