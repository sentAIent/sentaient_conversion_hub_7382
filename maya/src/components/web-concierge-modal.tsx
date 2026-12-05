'use client';

import React, { useState } from 'react';
import { Globe, Copy, Check, Sparkles, X, MessageSquare, Send, Calendar, ShieldCheck, Code2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DEFAULT_CONCIERGE_CONFIG,
  generateEmbedSnippet,
  queryConciergeKnowledge,
  captureConciergeLead,
  type ConciergeConfig,
} from '@/lib/web-concierge';

interface WebConciergeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function WebConciergeModal({ isOpen, onClose }: WebConciergeModalProps) {
  const [config, setConfig] = useState<ConciergeConfig>(DEFAULT_CONCIERGE_CONFIG);
  const [copied, setCopied] = useState(false);
  const [testMessage, setTestMessage] = useState('');
  const [chatLog, setChatLog] = useState<{ sender: 'visitor' | 'concierge'; text: string }[]>([
    { sender: 'concierge', text: config.welcomeGreeting },
  ]);
  const [leadEmail, setLeadEmail] = useState('');
  const [leadSubmitted, setLeadSubmitted] = useState(false);

  if (!isOpen) return null;

  const embedCode = generateEmbedSnippet(config);

  const handleCopy = () => {
    navigator.clipboard.writeText(embedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendMessage = () => {
    if (!testMessage.trim()) return;
    const userText = testMessage.trim();
    const newLog = [...chatLog, { sender: 'visitor' as const, text: userText }];
    setChatLog(newLog);
    setTestMessage('');

    setTimeout(() => {
      const match = queryConciergeKnowledge(userText, config.knowledgeBase);
      setChatLog((prev) => [...prev, { sender: 'concierge', text: match.answer }]);
    }, 400);
  };

  const handleCaptureLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadEmail.trim()) return;
    const res = captureConciergeLead({ email: leadEmail, name: 'Web Visitor' });
    if (res.success) {
      setLeadSubmitted(true);
      setTimeout(() => setLeadSubmitted(false), 3000);
      setLeadEmail('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="relative flex flex-col w-full max-w-5xl max-h-[90vh] bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Embeddable 3D Web Concierge</h2>
              <p className="text-xs text-zinc-400">1-line JavaScript widget with real-time 3D avatar & lead capture</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-y-auto">
          {/* Settings & Config Column */}
          <div className="lg:col-span-6 p-6 border-b lg:border-b-0 lg:border-r border-zinc-800 space-y-6 overflow-y-auto">
            <div>
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">Website Name</label>
              <input
                type="text"
                value={config.siteName}
                onChange={(e) => setConfig({ ...config, siteName: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">Welcome Greeting</label>
              <textarea
                value={config.welcomeGreeting}
                onChange={(e) => setConfig({ ...config, welcomeGreeting: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">Brand Accent Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={config.brandPrimaryColor}
                    onChange={(e) => setConfig({ ...config, brandPrimaryColor: e.target.value })}
                    className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                  />
                  <input
                    type="text"
                    value={config.brandPrimaryColor}
                    onChange={(e) => setConfig({ ...config, brandPrimaryColor: e.target.value })}
                    className="flex-1 px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-white text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">Widget Position</label>
                <select
                  value={config.position}
                  onChange={(e) => setConfig({ ...config, position: e.target.value as any })}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500"
                >
                  <option value="bottom-right">Bottom Right</option>
                  <option value="bottom-left">Bottom Left</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">Calendly Demo URL (Optional)</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  value={config.calendlyUrl || ''}
                  onChange={(e) => setConfig({ ...config, calendlyUrl: e.target.value })}
                  placeholder="https://calendly.com/your-team/demo"
                  className="w-full pl-9 pr-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Embed Code Snippet */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5 text-indigo-400" /> Embed Code
                </span>
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied!' : 'Copy Script Tag'}
                </button>
              </div>
              <pre className="p-3 bg-zinc-900/90 border border-zinc-800/80 rounded-xl text-[11px] font-mono text-zinc-300 overflow-x-auto whitespace-pre-wrap">
                {embedCode}
              </pre>
            </div>
          </div>

          {/* Live Preview Column */}
          <div className="lg:col-span-6 p-6 bg-zinc-950 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Live Widget Preview</span>
                <span className="px-2 py-0.5 text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Ready
                </span>
              </div>

              {/* Simulated Website Frame */}
              <div className="relative h-[340px] bg-zinc-900 rounded-xl border border-zinc-800 p-4 overflow-hidden flex flex-col justify-between">
                <div className="space-y-2 opacity-50">
                  <div className="h-4 w-32 bg-zinc-800 rounded" />
                  <div className="h-2 w-48 bg-zinc-800/60 rounded" />
                  <div className="h-24 w-full bg-zinc-800/30 rounded-lg border border-zinc-800/50" />
                </div>

                {/* Floating Concierge Chat Window */}
                <div
                  className={cn(
                    'absolute bottom-3 w-80 bg-zinc-950/95 border border-zinc-800 rounded-2xl shadow-2xl p-3 flex flex-col gap-2 backdrop-blur-md',
                    config.position === 'bottom-right' ? 'right-3' : 'left-3'
                  )}
                >
                  <div className="flex items-center gap-2 pb-2 border-b border-zinc-800/80">
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold"
                      style={{ backgroundColor: config.brandPrimaryColor }}
                    >
                      M
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-white">{config.siteName} Concierge</h4>
                      <p className="text-[10px] text-zinc-400">Powered by Maya AI</p>
                    </div>
                  </div>

                  {/* Chat Area */}
                  <div className="h-28 overflow-y-auto space-y-1.5 pr-1 text-xs">
                    {chatLog.map((c, i) => (
                      <div
                        key={i}
                        className={cn(
                          'p-2 rounded-xl max-w-[85%]',
                          c.sender === 'concierge'
                            ? 'bg-zinc-900 text-zinc-200 border border-zinc-800'
                            : 'ml-auto bg-indigo-600 text-white'
                        )}
                      >
                        {c.text}
                      </div>
                    ))}
                  </div>

                  {/* Input Box */}
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      placeholder="Ask a question..."
                      value={testMessage}
                      onChange={(e) => setTestMessage(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                      className="flex-1 px-2.5 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none"
                    />
                    <button
                      onClick={handleSendMessage}
                      className="p-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Lead Capture Test */}
            <div className="mt-4 pt-4 border-t border-zinc-800/80">
              <form onSubmit={handleCaptureLead} className="flex items-center gap-2">
                <input
                  type="email"
                  placeholder="Test visitor lead capture (email)..."
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  className="flex-1 px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium rounded-xl transition flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  {leadSubmitted ? 'Lead Captured!' : 'Capture Lead'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
