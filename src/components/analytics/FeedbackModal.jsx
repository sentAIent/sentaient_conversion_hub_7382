import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { MessageSquarePlus, Star, X, Check, ThumbsUp, Sparkles, Gift, Copy } from 'lucide-react';
import analytics from '../../services/ComprehensiveAnalytics';

const CONSUMER_REWARD_OPTIONS = [
  { id: 'interstellar', appName: 'Interstellar', offer: 'Free Credits' },
  { id: 'elevate_credits', appName: 'Elevate', offer: 'Free Credits' },
  { id: 'elevate_backcountry', appName: 'Backcountry', offer: '50% Off 1 Mo' },
  { id: 'mindwave', appName: 'MindWave', offer: '50% Off 1 Mo' },
  { id: 'maya', appName: 'Maya', offer: '50% Off 1 Mo' },
  { id: 'sphinx', appName: 'Sphinx', offer: '50% Off 1 Mo' },
];

const EMAIL_VALIDATION_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const RATING_LABELS = {
  1: 'Needs work',
  2: 'Fair',
  3: 'Good',
  4: 'Great',
  5: 'Exceptional!',
};

export default function FeedbackModal({ currentApp, currentWorld, triggerClassName, buttonClassName, compact = false, enableAutoPrompt = true, externalOpen = false, onExternalClose, hideTrigger = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [liked, setLiked] = useState('');
  const [suggestions, setSuggestions] = useState('');
  const [email, setEmail] = useState('');
  const [selectedReward, setSelectedReward] = useState('mindwave');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rewardResult, setRewardResult] = useState(null);
  const [rewardError, setRewardError] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [hasAutoPrompted, setHasAutoPrompted] = useState(false);

  const resetAndClose = () => {
    setIsOpen(false);
    onExternalClose?.();
    setHasAutoPrompted(false);
    setSubmitted(false);
    setRating(0);
    setHoverRating(0);
    setLiked('');
    setSuggestions('');
    setEmail('');
    setSelectedReward('mindwave');
    setIsSubmitting(false);
    setRewardResult(null);
    setRewardError('');
    setCopiedCode(false);
  };

  const closeModal = () => {
    setIsOpen(false);
    onExternalClose?.();
  };

  useEffect(() => {
    if (externalOpen) {
      setIsOpen(true);
    }
  }, [externalOpen]);

  const handleCopyCode = async (code) => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {}
  };

  // Auto-prompt after 40 seconds of continuous engagement if user hasn't opened yet
  useEffect(() => {
    if (!enableAutoPrompt) return;
    const timer = setTimeout(() => {
      const alreadyPrompted = sessionStorage.getItem('sentaient_feedback_prompted');
      if (!alreadyPrompted && !isOpen && !submitted) {
        sessionStorage.setItem('sentaient_feedback_prompted', 'true');
        setHasAutoPrompted(true);
      }
    }, 40000);

    return () => clearTimeout(timer);
  }, [enableAutoPrompt, isOpen, submitted]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (submitted) resetAndClose();
        else closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, submitted]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmedEmail = email.trim();
    if (trimmedEmail && !EMAIL_VALIDATION_REGEX.test(trimmedEmail)) {
      setRewardError('Please enter a valid email address to receive your coupon, or leave it blank.');
      return;
    }

    setIsSubmitting(true);
    setRewardError('');
    setRewardResult(null);
    setCopiedCode(false);

    const appName = currentApp || window.location.pathname;
    const worldName = currentWorld || analytics.currentWorld;
    let issuedCode = null;

    if (trimmedEmail) {
      try {
        const res = await fetch('/api/feedback-reward', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: trimmedEmail,
            rewardId: selectedReward,
            rating,
            liked,
            suggestions,
            appName,
            worldName,
          }),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.ok) {
          setRewardResult(data);
          issuedCode = data.couponCode || null;
        } else {
          setRewardError(
            data?.error || 'Could not issue your coupon right now, but your feedback was recorded.'
          );
        }
      } catch (err) {
        setRewardError('Could not reach the reward service right now, but your feedback was recorded.');
      }
    }

    analytics.submitFeedback({
      rating,
      liked,
      suggestions,
      appName,
      worldName,
      email: trimmedEmail,
      preferredReward: trimmedEmail ? selectedReward : null,
      rewardCode: issuedCode,
    });

    setIsSubmitting(false);
    setSubmitted(true);

    if (!trimmedEmail) {
      setTimeout(() => {
        resetAndClose();
      }, 2500);
    }
  };

  const QUICK_LIKES = [
    'Stunning 3D Visuals',
    'Intuitive Interface',
    'Audio & Soundscapes',
    'Fast & Smooth',
    'Innovative Concept'
  ];

  return (
    <>
      {/* Floating Feedback Trigger Pill */}
      {!hideTrigger && (
      <div className={triggerClassName || "fixed bottom-2.5 right-2.5 sm:bottom-5 sm:right-5 z-[80] flex items-center gap-2"}>
        {enableAutoPrompt && hasAutoPrompted && !isOpen && (
          <div 
            onClick={() => setIsOpen(true)}
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-blue-600/90 to-cyan-600/90 text-white text-xs font-semibold rounded-full shadow-lg border border-cyan-400/40 backdrop-blur-md cursor-pointer animate-bounce"
          >
            <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
            <span>Enjoying the experience? Let us know!</span>
            <button 
              onClick={(e) => { e.stopPropagation(); setHasAutoPrompted(false); }}
              className="text-white/70 hover:text-white ml-1 text-sm font-bold"
            >
              ×
            </button>
          </div>
        )}

        <button
          onClick={() => setIsOpen(true)}
          aria-label="Open Feedback Dialog"
          className={
            buttonClassName ||
            `group flex items-center bg-slate-900/90 hover:bg-slate-800 text-slate-200 hover:text-cyan-300 border border-slate-700/80 hover:border-cyan-500/50 rounded-full shadow-xl shadow-black/50 backdrop-blur-md transition-all duration-200 cursor-pointer active:scale-95 ${
              compact ? 'gap-1.5 px-3 py-1.5' : 'gap-1.5 sm:gap-2 p-2.5 sm:px-3.5 sm:py-2.5'
            }`
          }
        >
          <MessageSquarePlus
            className={`${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-cyan-400 group-hover:scale-110 transition-transform`}
          />
          <span
            className={
              buttonClassName
                ? 'text-[11px] font-semibold tracking-tight'
                : compact
                ? 'font-mono text-[11px] font-medium tracking-wide'
                : 'hidden sm:inline font-mono text-xs font-bold tracking-wider'
            }
          >
            {compact ? 'Feedback' : 'FEEDBACK'}
          </span>
        </button>
      </div>
      )}

      {/* Modal Dialog */}
      {isOpen && typeof document !== 'undefined' && createPortal(
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              if (submitted) resetAndClose();
              else closeModal();
            }
          }}
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
        >
          <style>{`
            @keyframes feedbackGlowSpin {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }
            @keyframes feedbackStarGrayWave {
              0%, 100% {
                color: #475569;
                fill: rgba(71, 85, 105, 0.25);
                transform: scale(1);
                filter: drop-shadow(0 0 0 rgba(226, 232, 240, 0));
              }
              45% {
                color: #94a3b8;
                fill: rgba(148, 163, 184, 0.5);
                transform: scale(1.06);
              }
              60% {
                color: #e2e8f0;
                fill: rgba(226, 232, 240, 0.85);
                transform: scale(1.12);
                filter: drop-shadow(0 0 6px rgba(226, 232, 240, 0.45));
              }
              78% {
                color: #64748b;
                fill: rgba(100, 116, 139, 0.35);
                transform: scale(1.02);
              }
            }
          `}</style>
          <div 
            className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 border border-slate-700/80 rounded-2xl p-5 sm:p-6 shadow-2xl shadow-cyan-950/40 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              onClick={() => {
                if (submitted) resetAndClose();
                else closeModal();
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-full hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {submitted ? (
              <div className="py-6 text-center space-y-4">
                <div className="w-12 h-12 mx-auto rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                  <Check className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-xl font-bold text-white">Thank You for Your Feedback!</h3>
                  <p className="text-sm text-slate-400">
                    Your feedback helps us refine sentAIent into the highest-performing experience possible.
                  </p>
                </div>

                {rewardResult && (
                  <div className="text-left rounded-xl bg-slate-950/90 border border-cyan-500/40 p-4 space-y-3 shadow-inner shadow-cyan-950/40">
                    <div className="flex items-center gap-2 text-cyan-300 text-xs font-semibold uppercase tracking-wider">
                      <Gift className="w-4 h-4 shrink-0" />
                      <span>{rewardResult.reward?.headline}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2">
                      <code className="font-mono text-sm font-bold tracking-wider text-cyan-200 select-all">
                        {rewardResult.couponCode}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(rewardResult.couponCode)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 transition-colors cursor-pointer"
                      >
                        {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedCode ? 'Copied!' : 'Copy'}</span>
                      </button>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {rewardResult.emailed
                        ? `Coupon emailed to ${email.trim()} via ${rewardResult.deliveredVia}. Valid for 30 days (single-use).`
                        : 'Your single-use coupon code is ready to copy above (valid 30 days). Copy it now for your records.'}
                    </p>
                  </div>
                )}

                {!rewardResult && rewardError && (
                  <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-xs text-amber-200">
                    {rewardError}
                  </div>
                )}

                {(rewardResult || rewardError) && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={resetAndClose}
                      className="px-6 py-2 text-xs font-bold uppercase tracking-wider text-black bg-cyan-400 hover:bg-cyan-300 rounded-lg shadow-md shadow-cyan-500/25 transition-all cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <form noValidate onSubmit={handleSubmit} className="space-y-4">
                <div className="flex items-center gap-2 text-cyan-400 font-mono text-xs uppercase tracking-widest font-semibold pr-8">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Your Voice Matters</span>
                </div>

                {/* Highlighted Experience & Star Rating Box with Moving Glowing Border */}
                <div className="relative rounded-xl p-[1.5px] overflow-hidden shadow-[0_0_24px_rgba(34,211,238,0.22)]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-[120%] opacity-95"
                    style={{
                      background:
                        'conic-gradient(from 0deg, transparent 0deg, #22d3ee 55deg, #818cf8 115deg, #38bdf8 165deg, transparent 225deg, transparent 360deg)',
                      animation: 'feedbackGlowSpin 4.2s linear infinite',
                    }}
                  />
                  <div className="relative rounded-[10.5px] bg-slate-950/95 px-4 py-3.5 text-center space-y-2.5">
                    <h3 className="text-lg font-bold text-white leading-snug">
                      How is your experience with {currentWorld || currentApp || 'sentAIent'}?
                    </h3>

                    {/* Star Rating */}
                    <div className="flex items-center justify-center gap-2 pt-0.5">
                      {[1, 2, 3, 4, 5].map((star) => {
                        const activeRating = hoverRating || rating;
                        const isUnratedWave = activeRating === 0;
                        const isFilled = activeRating >= star;
                        return (
                          <button
                            type="button"
                            key={star}
                            aria-label={`Rate ${star} out of 5 stars`}
                            onClick={() => setRating(star)}
                            onMouseEnter={() => setHoverRating(star)}
                            onMouseLeave={() => setHoverRating(0)}
                            className="p-1 focus:outline-none transition-transform hover:scale-125 cursor-pointer"
                          >
                            <Star
                              style={
                                isUnratedWave
                                  ? {
                                      animation: 'feedbackStarGrayWave 2.1s ease-in-out infinite',
                                      animationDelay: `${(star - 1) * 0.18}s`,
                                    }
                                  : undefined
                              }
                              className={`w-7 h-7 transition-colors ${
                                isUnratedWave
                                  ? ''
                                  : isFilled
                                  ? 'text-yellow-400 fill-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.5)]'
                                  : 'text-slate-600'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>

                    <div className="text-[11px] font-mono">
                      {(hoverRating || rating) > 0 ? (
                        <span className="text-cyan-300 font-semibold">
                          {hoverRating || rating}/5 • {RATING_LABELS[hoverRating || rating]}
                        </span>
                      ) : (
                        <span className="text-slate-400">Tap a star to rate your experience</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Quick Likes Pills */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    What do you like best?
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_LIKES.map((tag) => (
                      <button
                        type="button"
                        key={tag}
                        onClick={() => setLiked((prev) => prev.includes(tag) ? prev.replace(tag, '').trim() : `${prev} ${tag}`.trim())}
                        className={`text-xs px-2.5 py-1 rounded-full border transition-all ${
                          liked.includes(tag)
                            ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                            : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Suggestions Input */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    What suggestions do you have for improvement or feature enhancements?
                  </label>
                  <textarea
                    rows={3}
                    value={suggestions}
                    onChange={(e) => setSuggestions(e.target.value)}
                    placeholder="Tell us what you'd like to see added, tweaked, or improved..."
                    className="w-full px-3 py-2 bg-slate-950/80 border border-slate-700/80 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors resize-none"
                  />
                </div>

                {/* Optional Email & Consumer Reward Gift Selector */}
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">
                      Your Email <span className="text-slate-500">(Optional: receive a follow-up if desired and a free gift from sentAIent)</span>
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (rewardError) setRewardError('');
                      }}
                      placeholder="you@example.com"
                      className="w-full px-3 py-1.5 bg-slate-950/80 border border-slate-700/80 rounded-lg text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
                    />
                    {rewardError && (
                      <p className="mt-1 text-[11px] text-amber-300">{rewardError}</p>
                    )}
                  </div>

                  <div className="rounded-xl bg-slate-950/70 border border-slate-800/90 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
                        <Gift className="w-3.5 h-3.5" />
                        <span>Choose Your Free Gift (Consumer Apps Only)</span>
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {CONSUMER_REWARD_OPTIONS.map((option) => {
                        const isSelected = selectedReward === option.id;
                        return (
                          <button
                            type="button"
                            key={option.id}
                            onClick={() => setSelectedReward(option.id)}
                            className={`text-left px-2.5 py-2 rounded-lg border transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-cyan-500/15 border-cyan-400 text-white shadow-sm shadow-cyan-500/20'
                                : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                            }`}
                          >
                            <div className="text-xs font-semibold leading-tight">{option.appName}</div>
                            <div className={`text-[10px] font-mono mt-0.5 ${isSelected ? 'text-cyan-300' : 'text-slate-400'}`}>
                              {option.offer}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <p
                      className={`text-[11px] leading-snug ${
                        EMAIL_VALIDATION_REGEX.test(email.trim())
                          ? 'text-emerald-300 font-medium'
                          : 'text-slate-400'
                      }`}
                    >
                      {EMAIL_VALIDATION_REGEX.test(email.trim())
                        ? `Single-use coupon will be sent to ${email.trim()} upon submit.`
                        : 'Enter your email above to receive your single-use coupon code.'}
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={isSubmitting}
                    className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 text-xs font-bold uppercase tracking-wider text-black bg-cyan-400 hover:bg-cyan-300 rounded-lg shadow-md shadow-cyan-500/25 transition-all active:scale-95 flex items-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>{isSubmitting ? 'Sending...' : 'Submit'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
