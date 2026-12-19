"use client";
import React, { useState } from 'react';
import { Shield, CreditCard, Lock, CheckCircle2, ArrowRight, X, AlertTriangle, Loader2 } from 'lucide-react';
import { UserTier } from '../lib/useSettings';
import { getBillingApiBaseUrl } from '../lib/apiConfig';
import { storeKitService } from '../lib/billing/storeKitService';

interface PaymentCheckoutModalProps {
  isOpen: boolean;
  tier: 'pro' | 'sovereign';
  onClose: () => void;
  onSuccess: (tier: UserTier) => void;
}

export const PaymentCheckoutModal: React.FC<PaymentCheckoutModalProps> = ({
  isOpen,
  tier,
  onClose,
  onSuccess
}) => {
  const [customerEmail, setCustomerEmail] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successState, setSuccessState] = useState(false);

  if (!isOpen) return null;

  const price = tier === 'pro' ? 29 : 99;
  const planName = tier === 'pro' ? 'PRO TACTICAL' : 'SOVEREIGN SENTINEL';
  const productKey = tier === 'pro' ? 'sphinx_pro_tactical' : 'sphinx_sovereign_sentinel';
  const isNativeIos =
    typeof window !== 'undefined' &&
    Boolean((window as any).Capacitor && (window as any).Capacitor.getPlatform?.() === 'ios');

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsProcessing(true);

    try {
      if (isNativeIos) {
        const res = await storeKitService.purchaseTier(tier === 'pro' ? 'tier_pro' : 'tier_sovereign');
        if (!res.success) {
          throw new Error(res.error || 'App Store purchase could not be completed.');
        }
        setSuccessState(true);
        setTimeout(() => {
          onSuccess(tier);
          onClose();
          setSuccessState(false);
        }, 1000);
        return;
      }

      const currentPath =
        typeof window !== 'undefined' && window.location.pathname.startsWith('/sphinx')
          ? '/sphinx/'
          : '/';

      const endpoint = `${getBillingApiBaseUrl()}/api/matrix/stripe/checkout`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productKey,
          mode: 'subscription',
          interval: 'month',
          origin: typeof window !== 'undefined' ? window.location.origin : undefined,
          customerEmail: customerEmail.trim() || undefined,
          successPath: `${currentPath}?checkout_status=success`,
          cancelPath: `${currentPath}?checkout_status=cancelled`,
          metadata: {
            app: 'sphinx',
            sphinxTier: tier
          }
        })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data?.url) {
        throw new Error(data?.error || `Checkout session creation failed (HTTP ${response.status}).`);
      }

      if (typeof window !== 'undefined') {
        window.location.assign(data.url);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to start secure checkout.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      data-testid="payment-checkout-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
    >
      <div
        className="w-full max-w-md bg-black border border-cyan-800/80 rounded-2xl shadow-[0_0_50px_rgba(6,182,212,0.3)] overflow-hidden flex flex-col font-mono text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 bg-gradient-to-r from-cyan-950/80 via-black to-purple-950/80 border-b border-cyan-900/60 flex justify-between items-center">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 rounded-xl border ${tier === 'pro' ? 'border-cyan-500 bg-cyan-950/60 text-cyan-400' : 'border-purple-500 bg-purple-950/60 text-purple-400'}`}>
              <Shield size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white tracking-wider">{planName}</h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-white/10 text-cyan-300 border border-cyan-500/30">
                  ${price}/mo
                </span>
              </div>
              <p className="text-[10px] text-gray-400">Hosted Stripe Checkout • PCI-DSS Level 1</p>
            </div>
          </div>
          <button
            type="button"
            data-testid="btn-close-checkout"
            onClick={onClose}
            className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {successState ? (
          <div className="p-10 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center text-emerald-400">
              <CheckCircle2 size={32} />
            </div>
            <h4 className="text-base font-bold text-white">SUBSCRIPTION ACTIVATED</h4>
            <p className="text-gray-400 text-xs max-w-xs">
              <strong>{planName}</strong> entitlements have been verified and unlocked.
            </p>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="p-5 space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-950 border border-gray-800 space-y-1">
              <div className="flex items-center justify-between text-white font-bold">
                <span>SPHINX {planName}</span>
                <span>${price}.00 / month</span>
              </div>
              <p className="text-[11px] text-gray-400">
                {isNativeIos
                  ? 'Billed securely through Apple In-App Purchase (StoreKit 2). Cancel anytime in Apple ID Subscriptions.'
                  : 'You will be redirected to Stripe’s encrypted hosted checkout (Card, Apple Pay, Link). Card data never touches SPHINX servers.'}
              </p>
            </div>

            {!isNativeIos && (
              <div>
                <label className="text-gray-400 block mb-1 uppercase text-[10px] font-bold">
                  Receipt Email (Optional)
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="operator@sentaient.com"
                  className="w-full p-2.5 bg-slate-900 border border-gray-700 rounded-lg text-white font-mono placeholder:text-gray-600 focus:outline-none focus:border-cyan-400"
                />
              </div>
            )}

            {errorMessage && (
              <div className="p-3 rounded-lg bg-red-950/50 border border-red-500/50 text-red-200 flex items-start gap-2">
                <AlertTriangle size={14} className="text-red-400 shrink-0 mt-0.5" />
                <span className="text-[11px] leading-relaxed">{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              data-testid="btn-submit-card-pay"
              disabled={isProcessing}
              className={`w-full py-3 rounded-xl font-black flex items-center justify-center gap-2 transition-all text-xs cursor-pointer disabled:opacity-50 ${
                tier === 'pro'
                  ? 'bg-cyan-500 hover:bg-cyan-400 text-black shadow-[0_0_15px_rgba(6,182,212,0.4)]'
                  : 'bg-purple-600 hover:bg-purple-500 text-white shadow-[0_0_15px_rgba(168,85,247,0.5)]'
              }`}
            >
              {isProcessing ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>CONNECTING TO {isNativeIos ? 'APP STORE' : 'STRIPE'}...</span>
                </>
              ) : (
                <>
                  <CreditCard size={14} />
                  <span>{isNativeIos ? `SUBSCRIBE VIA APP STORE ($${price}/mo)` : 'CONTINUE TO SECURE STRIPE CHECKOUT'}</span>
                  <ArrowRight size={14} />
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[10px] text-gray-500 pt-1">
              <Lock size={10} />
              <span>{isNativeIos ? 'Secured by Apple StoreKit 2' : 'Encrypted by Stripe • Cancel anytime'}</span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
