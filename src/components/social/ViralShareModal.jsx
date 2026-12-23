import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { usePassport } from '../../context/PassportContext';
import { MODAL_BACKDROP_CLASS, useModalOverlaySync } from '../../hooks/useModalOverlaySync';

export const ViralShareModal = ({ isOpen, onClose, agentName = "Autonomous Quant Sentinel", computeCreditsBonus = 500 }) => {
  const { passport, signInPassport } = usePassport();
  const [copied, setCopied] = useState(false);
  const [shareNotice, setShareNotice] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [activating, setActivating] = useState(false);
  const noticeTimerRef = useRef(null);

  useModalOverlaySync(isOpen);

  const referralCode = passport?.isAuthenticated && passport?.referralCode ? passport.referralCode : null;
  const shareUrl = referralCode ? `https://sentaient.com?ref=${referralCode}` : '';
  const shareText = referralCode
    ? `🚀 Exploring sentAIent's Autonomous AI App Ecosystem! Use my code ${referralCode} to claim ${computeCreditsBonus} free compute credits: ${shareUrl}`
    : '';

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const showNotice = (msg) => {
    setShareNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setShareNotice(''), 3500);
  };

  const copyText = (text) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
      return;
    }
    if (typeof document === 'undefined') return;
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (_) {}
    document.body.removeChild(ta);
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Sentaient Cognitive Agent Studio',
          text: shareText,
          url: shareUrl,
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          handleCopy();
        }
      }
    } else {
      handleCopy();
    }
  };

  const handleCopy = () => {
    copyText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const shareToX = () => {
    const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`;
    window.open(tweetUrl, '_blank', 'noopener,noreferrer');
  };

  const shareToLinkedIn = () => {
    const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;
    window.open(linkedInUrl, '_blank', 'noopener,noreferrer');
  };

  const shareToFacebook = () => {
    const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareText)}`;
    window.open(fbUrl, '_blank', 'noopener,noreferrer');
  };

  const shareToInstagram = () => {
    copyText(shareText);
    showNotice('Post caption & link copied — paste in Instagram');
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
  };

  const shareToTikTok = () => {
    copyText(shareText);
    showNotice('Post caption & link copied — paste in TikTok');
    window.open('https://www.tiktok.com/upload', '_blank', 'noopener,noreferrer');
  };

  const shareToIcebreaker = () => {
    copyText(shareText);
    showNotice('Invite copied — opening Icebreaker');
    const icebreakerUrl = `https://sentaient.com/icebreaker?share=${encodeURIComponent(shareText)}&ref=${encodeURIComponent(referralCode)}`;
    window.open(icebreakerUrl, '_blank', 'noopener,noreferrer');
  };

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose?.();
        }}
        className={`fixed inset-0 z-[999999] flex items-center justify-center p-4 ${MODAL_BACKDROP_CLASS} transition-colors duration-200`}
      >
        <motion.div
          onClick={(e) => e.stopPropagation()}
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="bg-[#0f141c] border border-cyan-500/30 rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 text-white shadow-2xl relative"
        >
          {/* Neon decorative glow */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent blur-sm"></div>

          <div className="flex justify-between items-start mb-5">
            <div>
              <span className="text-[10px] font-mono tracking-widest text-cyan-400 uppercase bg-cyan-950/60 border border-cyan-800/50 px-2 py-0.5 rounded">
                Viral Growth Engine
              </span>
              <h3 className="text-xl font-bold text-white mt-1">Share Agent & Earn Credits</h3>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white p-1 rounded-lg bg-gray-800/50 transition-colors"
            >
              ✕
            </button>
          </div>

          {/* Social Proof Card Preview */}
          <div className="bg-gradient-to-br from-gray-900 to-[#121824] border border-cyan-500/20 rounded-xl p-4 mb-5 shadow-inner">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300 font-mono font-bold">
                AI
              </div>
              <div>
                <h4 className="font-semibold text-sm text-cyan-100">{agentName}</h4>
                <p className="text-xs text-gray-400">Cognitive Studio</p>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-gray-800 flex justify-between items-center text-xs text-gray-300">
              <span>Referral Bonus:</span>
              <span className="text-emerald-400 font-mono font-bold">+{computeCreditsBonus} Credits Each</span>
            </div>
            {referralCode && (
              <div className="mt-2 pt-2 border-t border-gray-800/70 flex justify-between items-center text-[11px] text-gray-400">
                <span>Your Verified Payouts:</span>
                <span className="text-cyan-300 font-mono font-semibold">
                  {passport.referralStats?.totalReferrals || 0} referred · +{passport.referralStats?.creditsEarned || 0} CR earned
                </span>
              </div>
            )}
          </div>

          {!referralCode ? (
            <form
              noValidate
              onSubmit={async (e) => {
                e.preventDefault();
                const cleanEmail = emailInput.trim();
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
                  setAuthError('Enter a valid email to generate your persistent referral link.');
                  return;
                }
                setAuthError('');
                setActivating(true);
                try {
                  const res = await signInPassport({ email: cleanEmail });
                  if (res?.ok === false) {
                    setAuthError(res.error || 'Could not activate Passport.');
                    return;
                  }
                  setEmailInput('');
                  showNotice('Passport linked — your persistent Share & Earn link is ready.');
                } finally {
                  setActivating(false);
                }
              }}
              className="space-y-3 bg-black/40 border border-white/10 rounded-xl p-4"
            >
              <div className="text-xs font-semibold text-white">
                Activate your Universal Passport to generate your tracked invite link
              </div>
              <p className="text-[11px] text-gray-400 leading-relaxed">
                Every friend who activates a sentAIent Passport through your link earns <strong className="text-emerald-300">+{computeCreditsBonus} CR</strong> and automatically credits <strong className="text-emerald-300">+{computeCreditsBonus} CR</strong> to your wallet.
              </p>
              {authError && (
                <div className="text-xs text-rose-300 bg-rose-500/15 border border-rose-400/35 rounded-lg px-2.5 py-1.5">
                  {authError}
                </div>
              )}
              <input
                type="email"
                value={emailInput}
                onChange={(e) => {
                  setEmailInput(e.target.value);
                  if (authError) setAuthError('');
                }}
                placeholder="you@company.com"
                className="w-full px-3 py-2 rounded-xl bg-black/60 border border-gray-700 text-xs text-white placeholder-gray-500 outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                disabled={activating}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 hover:brightness-110 disabled:opacity-60 text-slate-950 font-bold text-xs tracking-wide cursor-pointer"
              >
                {activating ? 'Creating Invite Link...' : 'Activate Passport & Get My Invite Link'}
              </button>
            </form>
          ) : (
            <>
              {/* Referral Link Box */}
              <div className="mb-5">
                <label className="text-xs text-gray-400 block mb-1.5 font-medium">Your Tracked Invite Link</label>
                <div className="flex items-center gap-2 bg-black/60 border border-gray-700 rounded-xl p-1.5 pl-3">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    className="bg-transparent border-none text-xs text-gray-300 flex-1 outline-none font-mono truncate"
                  />
                  <button
                    onClick={handleCopy}
                    className="px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-bold rounded-lg transition-colors flex items-center gap-1 shadow-md cursor-pointer"
                  >
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2.5">
                <button
                  onClick={handleNativeShare}
                  className="w-full py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-bold text-sm rounded-xl transition-all transform active:scale-[0.98] shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  <svg className="w-4 h-4 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                  </svg>
                  Share (iOS / Android)
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={shareToX}
                    className="py-2.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs font-semibold rounded-xl text-neutral-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span className="font-bold">𝕏</span> Post to X
                  </button>
                  <button
                    onClick={shareToLinkedIn}
                    className="py-2.5 bg-[#0077b5]/20 hover:bg-[#0077b5]/30 border border-[#0077b5]/40 text-xs font-semibold rounded-xl text-cyan-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    Share on LinkedIn
                  </button>
                  <button
                    onClick={shareToFacebook}
                    className="py-2.5 bg-[#1877F2]/20 hover:bg-[#1877F2]/30 border border-[#1877F2]/40 text-xs font-semibold rounded-xl text-blue-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <svg className="w-3.5 h-3.5 shrink-0 fill-current text-[#60A5FA]" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M22.675 0h-21.35C.597 0 0 .597 0 1.326v21.348C0 23.403.597 24 1.326 24h11.495v-9.294H9.691v-3.622h3.13V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116C23.403 24 24 23.403 24 22.674V1.326C24 .597 23.403 0 22.675 0z" />
                    </svg>
                    Post on Facebook
                  </button>
                  <button
                    onClick={shareToInstagram}
                    className="py-2.5 bg-gradient-to-r from-[#833AB4]/25 via-[#E1306C]/25 to-[#F77737]/25 hover:from-[#833AB4]/35 hover:via-[#E1306C]/35 hover:to-[#F77737]/35 border border-pink-500/40 text-xs font-semibold rounded-xl text-pink-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <svg className="w-3.5 h-3.5 shrink-0 text-pink-300" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" />
                      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                    </svg>
                    Post on Instagram
                  </button>
                  <button
                    onClick={shareToTikTok}
                    className="py-2.5 bg-neutral-900 hover:bg-neutral-800 border border-rose-500/35 text-xs font-semibold rounded-xl text-rose-100 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <svg className="w-3.5 h-3.5 shrink-0 fill-current text-cyan-300" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.27 8.27 0 004.84 1.56V6.79a4.85 4.85 0 01-1.07-.1z" />
                    </svg>
                    Post on TikTok
                  </button>
                  <button
                    onClick={shareToIcebreaker}
                    className="py-2.5 bg-[#A5F3FC]/15 hover:bg-[#A5F3FC]/25 border border-[#A5F3FC]/40 text-xs font-semibold rounded-xl text-[#A5F3FC] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <svg className="w-3.5 h-3.5 shrink-0 text-[#A5F3FC]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 2v20M4.93 6.5l14.14 11M19.07 6.5L4.93 17.5M12 6l2.5-1.5M12 6L9.5 4.5M12 18l2.5 1.5M12 18l-2.5 1.5" />
                    </svg>
                    Post on Icebreaker
                  </button>
                </div>

                {shareNotice && (
                  <div className="px-3 py-2 rounded-lg bg-cyan-500/10 border border-cyan-400/30 text-[11px] font-medium text-cyan-200 text-center">
                    {shareNotice}
                  </div>
                )}
              </div>
            </>
          )}
        </motion.div>
      </div>
    </AnimatePresence>,
    document.body
  );
};

export default ViralShareModal;
