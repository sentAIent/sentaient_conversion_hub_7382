import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Mail,
  Send,
  Copy,
  Check,
  Sparkles,
  ShieldCheck,
  Clock,
  ExternalLink,
  AlertTriangle,
  ChevronDown,
} from 'lucide-react';
import { ECOSYSTEM_APPS } from '../../services/ecosystemBridge';
import analytics from '../../services/ComprehensiveAnalytics';
import { notify } from '../../utils/notify';
import { MODAL_BACKDROP_CLASS, useModalOverlaySync } from '../../hooks/useModalOverlaySync';

const SUPPORT_EMAIL = 'support@sentaient.com';

const TOPICS = [
  'Enterprise & Custom AI',
  'Platform Demo',
  'Partnership',
  'Support',
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function getEmailProviderLinks({ to, subject, body }) {
  const encTo = encodeURIComponent(to);
  const encSubj = encodeURIComponent(subject);
  const encBody = encodeURIComponent(body);
  return [
    {
      id: 'gmail',
      label: 'Gmail',
      href: `https://mail.google.com/mail/?view=cm&fs=1&to=${encTo}&su=${encSubj}&body=${encBody}`,
      external: true,
    },
    {
      id: 'outlook',
      label: 'Outlook',
      href: `https://outlook.live.com/mail/0/deeplink/compose?to=${encTo}&subject=${encSubj}&body=${encBody}`,
      external: true,
    },
    {
      id: 'yahoo',
      label: 'Yahoo Mail',
      href: `https://compose.mail.yahoo.com/?to=${encTo}&subject=${encSubj}&body=${encBody}`,
      external: true,
    },
    {
      id: 'default',
      label: 'Default Mail App',
      href: `mailto:${to}?subject=${encSubj}&body=${encBody}`,
      external: false,
    },
  ];
}

export default function ContactModal({ isOpen, onClose }) {
  const [topic, setTopic] = useState(TOPICS[0]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [platform, setPlatform] = useState('General');
  const [message, setMessage] = useState('');
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedFullMsg, setCopiedFullMsg] = useState(false);
  const [showCardProviders, setShowCardProviders] = useState(false);
  const [showConfirmProviders, setShowConfirmProviders] = useState(false);

  useModalOverlaySync(isOpen);

  useEffect(() => {
    if (!isOpen) return undefined;
    setErrorMsg('');

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyFullMessage = async (subject, bodyText) => {
    try {
      await navigator.clipboard.writeText(`To: ${SUPPORT_EMAIL}\nSubject: ${subject}\n\n${bodyText}`);
      setCopiedFullMsg(true);
      setTimeout(() => setCopiedFullMsg(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleOpenMaya = () => {
    onClose?.();
    if (typeof window !== 'undefined' && typeof window._openMayaConcierge === 'function') {
      window._openMayaConcierge();
    }
  };

  const handleResetForm = () => {
    setResult(null);
    setSubmittedEmail('');
    setShowConfirmProviders(false);
    setErrorMsg('');
    setMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSending) return;

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    if (!cleanName) {
      setErrorMsg('Please enter your name.');
      return;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (cleanMessage.length < 5) {
      setErrorMsg('Please include a brief message (at least 5 characters).');
      return;
    }

    setIsSending(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/contact-inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          company: company.trim(),
          topic,
          platform,
          message: cleanMessage,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setErrorMsg(data?.error || 'Could not send your message right now. Please try direct email.');
        setIsSending(false);
        return;
      }

      analytics.trackIntent('contact_inquiry_submitted', { topic, platform, referenceId: data.referenceId });
      setSubmittedEmail(cleanEmail);
      setShowConfirmProviders(!data.emailed);
      setResult(data);
      notify({
        title: 'Inquiry Sent',
        message: 'Our team has been notified and a receipt was emailed to you.',
        tone: 'success',
      });
    } catch {
      setErrorMsg(`Unable to reach the contact service. Please email ${SUPPORT_EMAIL} directly.`);
    } finally {
      setIsSending(false);
    }
  };

  const composeSubject = result?.referenceId
    ? `[sentAIent Contact] ${topic} (${result.referenceId})`
    : `[sentAIent Contact] ${topic} (${platform})`;
  const composeBody = [
    result?.referenceId ? `Reference: ${result.referenceId}` : null,
    name.trim() ? `From: ${name.trim()} (${email.trim()})` : null,
    company.trim() ? `Organization: ${company.trim()}` : null,
    `Platform: ${platform}`,
    '',
    message.trim() || '',
  ]
    .filter((line) => line !== null)
    .join('\n');

  const cardProviders = getEmailProviderLinks({
    to: SUPPORT_EMAIL,
    subject: `[sentAIent Inquiry] ${topic}`,
    body: '',
  });
  const confirmProviders = getEmailProviderLinks({
    to: SUPPORT_EMAIL,
    subject: composeSubject,
    body: composeBody,
  });

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      className={`fixed inset-0 z-[130] flex items-center justify-center ${MODAL_BACKDROP_CLASS} p-3 sm:p-6 animate-fadeIn transition-colors duration-200`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sentaient-contact-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl max-h-[88dvh] flex flex-col rounded-2xl bg-[#070d1b]/95 border border-white/15 shadow-[0_32px_90px_-16px_rgba(0,0,0,0.88),0_0_55px_rgba(96,169,255,0.18)] text-white overflow-hidden"
      >
        {/* Subtle Ambient Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-[#60A9FF]/15 blur-3xl"
        />

        {/* Header */}
        <div className="relative z-10 px-4 sm:px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3 bg-white/[0.02]">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/sentaient_logo_final.png"
              alt="sentAIent"
              className="h-5 sm:h-6 w-auto object-contain drop-shadow-[0_0_8px_rgba(96,169,255,0.45)] shrink-0"
            />
            <div className="h-4 w-px bg-white/15 shrink-0" />
            <h2 id="sentaient-contact-title" className="text-sm sm:text-base font-bold text-white truncate">
              Contact sentAIent
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Contact Dialog"
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 md:grid-cols-5 gap-5">
          {/* Left Column: Direct Channels */}
          <div className="md:col-span-2 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-widest text-[#60A9FF] font-semibold">
                  Concierge &amp; Enterprise Desk
                </div>
                <h3 className="text-lg font-bold text-white mt-1 leading-snug">
                  Connect directly with our team.
                </h3>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  Enterprise rollouts, bespoke autonomous agents, strategic partnerships, or dedicated support across all 14+ platforms.
                </p>
              </div>

              {/* Direct Email Card */}
              <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                    <Mail className="w-3.5 h-3.5 text-[#60A9FF]" />
                    <span>Direct Email</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCardProviders((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#60A9FF] hover:text-white cursor-pointer transition-colors"
                  >
                    <span>Open App</span>
                    <ChevronDown className={`w-3 h-3 transition-transform ${showCardProviders ? 'rotate-180' : ''}`} />
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 bg-slate-950/75 border border-white/10 rounded-lg px-2.5 py-1.5">
                  <span className="text-xs font-mono text-[#B8D9FF] truncate select-all">
                    {SUPPORT_EMAIL}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-white cursor-pointer shrink-0 transition-colors"
                  >
                    {copiedEmail ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedEmail ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                {showCardProviders && (
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    {cardProviders.map((provider) => (
                      <a
                        key={provider.id}
                        href={provider.href}
                        target={provider.external ? '_blank' : undefined}
                        rel={provider.external ? 'noreferrer' : undefined}
                        className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-white/[0.06] hover:bg-[#60A9FF]/20 border border-white/10 hover:border-[#60A9FF]/45 text-[11px] font-medium text-slate-200 hover:text-white transition-colors"
                      >
                        <ExternalLink className="w-3 h-3 text-[#60A9FF]" />
                        <span>{provider.label}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {/* Ask Maya Quick Action */}
              <div className="p-3.5 rounded-xl bg-gradient-to-br from-[#D8B4FE]/15 via-slate-900/60 to-[#A855F7]/10 border border-[#D8B4FE]/40 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#D8B4FE]">
                  <Sparkles className="w-3.5 h-3.5 text-[#D8B4FE]" />
                  <span>Need Instant Answers?</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Chat or speak live with Maya for walkthroughs, stack advice, and architecture questions.
                </p>
                <button
                  type="button"
                  onClick={handleOpenMaya}
                  className="w-full py-1.5 px-3 rounded-lg bg-[#D8B4FE]/20 hover:bg-[#D8B4FE]/30 border border-[#D8B4FE]/50 text-xs font-semibold text-[#F3E8FF] cursor-pointer transition-colors"
                >
                  Ask Maya Now
                </button>
              </div>
            </div>

            {/* SLA Badges */}
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 pt-2 border-t border-white/10">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                &lt; 24h response
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#60A9FF]" />
                NDA available
              </span>
            </div>
          </div>

          {/* Right Column: Form or Confirmation */}
          <div className="md:col-span-3">
            {result ? (
              <div className="h-full flex flex-col justify-center items-center text-center p-5 rounded-xl bg-white/[0.03] border border-white/10 space-y-4">
                <div
                  className={`w-12 h-12 rounded-full border flex items-center justify-center ${
                    result.emailed
                      ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                      : 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                  }`}
                >
                  {result.emailed ? <Check className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
                </div>
                <div className="space-y-1">
                  <h4 className="text-lg font-bold text-white">
                    {result.emailed ? 'Message Sent!' : 'Inquiry Saved — Choose Email App to Send'}
                  </h4>
                  <p className="text-xs font-mono text-[#60A9FF]">Reference: {result.referenceId}</p>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed max-w-sm">
                  {result.emailed && result.receiptEmailed
                    ? `Delivered to ${SUPPORT_EMAIL} via ${result.deliveredVia}, and a confirmation of receipt was emailed to ${submittedEmail}.`
                    : result.emailed
                    ? `Delivered to ${SUPPORT_EMAIL} via ${result.deliveredVia}, though the confirmation receipt to ${submittedEmail} could not be sent automatically.`
                    : !result.emailConfigured
                    ? `Your inquiry (${result.referenceId}) is saved, but automatic email delivery requires RESEND_API_KEY or SENDGRID_API_KEY on this server. Choose an email provider below to send directly to ${SUPPORT_EMAIL}.`
                    : `Your inquiry (${result.referenceId}) was saved, but automatic delivery returned ${result.emailError || 'an error'}. Choose an email provider below to send directly to ${SUPPORT_EMAIL}.`}
                </p>

                <div className="w-full max-w-sm space-y-2">
                  <button
                    type="button"
                    onClick={() => setShowConfirmProviders((prev) => !prev)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white cursor-pointer transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#60A9FF]" />
                    <span>Open in Mail App ({SUPPORT_EMAIL})</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${showConfirmProviders ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {showConfirmProviders && (
                    <div className="p-2.5 rounded-xl bg-slate-950/85 border border-white/15 space-y-2 text-left">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-0.5">
                        Select Email Provider
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {confirmProviders.map((provider) => (
                          <a
                            key={provider.id}
                            href={provider.href}
                            target={provider.external ? '_blank' : undefined}
                            rel={provider.external ? 'noreferrer' : undefined}
                            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-white/[0.06] hover:bg-[#60A9FF]/25 border border-white/10 hover:border-[#60A9FF]/50 text-xs font-semibold text-white transition-colors"
                          >
                            <ExternalLink className="w-3 h-3 text-[#60A9FF]" />
                            <span>{provider.label}</span>
                          </a>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyFullMessage(composeSubject, composeBody)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] font-semibold text-slate-200 cursor-pointer transition-colors"
                      >
                        {copiedFullMsg ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedFullMsg ? 'Message Copied to Clipboard!' : 'Copy Recipient, Subject & Message'}</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200 cursor-pointer transition-colors"
                  >
                    Send Another
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2 rounded-lg bg-[#60A9FF] hover:bg-[#7BB8FF] text-slate-950 text-xs font-bold cursor-pointer transition-colors"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form noValidate onSubmit={handleSubmit} className="space-y-3">
                {/* Topic Selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    How can we help?
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {TOPICS.map((t) => {
                      const selected = topic === t;
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTopic(t)}
                          className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                            selected
                              ? 'bg-[#60A9FF]/25 border-[#60A9FF] text-white'
                              : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/30'
                          }`}
                        >
                          {t}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Name + Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Name *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-950/80 border border-white/15 text-xs text-white placeholder-slate-500 outline-none focus:border-[#60A9FF]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">Email *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-950/80 border border-white/15 text-xs text-white placeholder-slate-500 outline-none focus:border-[#60A9FF]"
                    />
                  </div>
                </div>

                {/* Company + Platform */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Organization <span className="text-slate-500">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Company or team"
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-950/80 border border-white/15 text-xs text-white placeholder-slate-500 outline-none focus:border-[#60A9FF]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Platform of Interest
                    </label>
                    <select
                      value={platform}
                      onChange={(e) => setPlatform(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950/90 border border-white/15 text-xs text-white outline-none focus:border-[#60A9FF]"
                    >
                      <option value="General">General / Full Ecosystem</option>
                      {ECOSYSTEM_APPS.map((app) => (
                        <option key={app.id} value={app.name}>
                          {app.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Message */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Message *</label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us about your goals, timeline, or questions..."
                    className="w-full px-3 py-2 rounded-lg bg-slate-950/80 border border-white/15 text-xs text-white placeholder-slate-500 outline-none focus:border-[#60A9FF] resize-none"
                  />
                </div>

                {errorMsg && (
                  <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
                    {errorMsg}
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSending}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSending}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#60A9FF] hover:bg-[#7BB8FF] text-slate-950 text-xs font-bold uppercase tracking-wider shadow-[0_0_20px_rgba(96,169,255,0.3)] transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSending ? 'Sending...' : 'Send Message'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
