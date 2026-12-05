'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useUser } from '@/components/supabase-provider';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Check, RotateCcw, ShieldCheck } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Purchases, PurchasesPackage } from '@revenuecat/purchases-capacitor';

export default function PricingPage() {
  const { user } = useUser();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [packages, setPackages] = useState<PurchasesPackage[]>([]);
  const isNative = Capacitor.isNativePlatform();

  useEffect(() => {
    if (isNative) {
      Purchases.getOfferings().then(offerings => {
        if (offerings.current !== null && offerings.current.availablePackages.length !== 0) {
          setPackages(offerings.current.availablePackages);
        }
      }).catch(e => console.error("Error fetching RevenueCat offerings", e));
    }
  }, [isNative]);

  const handleStripeCheckout = async (priceId: string) => {
    if (!user) {
      router.push('/login?redirect=/pricing');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priceId, uid: user.id, email: user.email })
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleRevenueCatPurchase = async (pkg: PurchasesPackage) => {
    if (!user) {
      router.push('/login?redirect=/pricing');
      return;
    }
    setLoading(true);
    setStatusBanner(null);
    try {
      await Purchases.logIn({ appUserID: user.id });
      await Purchases.purchasePackage({ aPackage: pkg });
      setStatusBanner({ type: 'success', message: 'Purchase successful! Welcome to Growth Pro.' });
      router.push('/');
    } catch (e: any) {
      if (!e.userCancelled) {
        setStatusBanner({
          type: 'error',
          message: 'Purchase failed: ' + (e.message || 'Please check your App Store / Google Play account.'),
        });
      }
    }
    setLoading(false);
  };

  const handleRestorePurchases = async () => {
    setLoading(true);
    setStatusBanner(null);
    try {
      const { customerInfo } = await Purchases.restorePurchases();
      if (customerInfo && Object.keys(customerInfo.entitlements.active).length > 0) {
        setStatusBanner({ type: 'success', message: 'Purchases restored successfully!' });
        router.push('/');
      } else {
        setStatusBanner({ type: 'error', message: 'No active subscriptions found to restore.' });
      }
    } catch (e: any) {
      setStatusBanner({
        type: 'error',
        message: 'Failed to restore purchases: ' + (e.message || 'Unknown error'),
      });
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {statusBanner && (
          <div
            className={`mb-6 rounded-xl border px-4 py-3 text-sm text-center ${
              statusBanner.type === 'success'
                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
            }`}
          >
            {statusBanner.message}
          </div>
        )}
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-cyan-400 sm:text-5xl sm:tracking-tight lg:text-6xl">
            Upgrade Your Sentaient Experience
          </h2>
          <p className="mt-5 max-w-xl mx-auto text-xl text-slate-400">
            Choose the ideal plan to unlock real-time voice, custom 3D wardrobes, and deep analytical reasoning.
          </p>

          {isNative && (
            <div className="mt-4 flex justify-center">
              <Button
                variant="outline"
                size="sm"
                onClick={handleRestorePurchases}
                disabled={loading}
                className="border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/10 text-xs font-mono flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
                <span>Restore In-App Purchases</span>
              </Button>
            </div>
          )}
        </div>

        <div className="mt-16 justify-center grid gap-8 lg:grid-cols-3 lg:gap-x-8 max-w-5xl mx-auto">
          {/* Free Tier */}
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white text-2xl">Free Trial</CardTitle>
              <CardDescription className="text-slate-400">For getting to know Kai</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mt-4 flex items-baseline text-5xl font-extrabold text-white">
                $0
                <span className="ml-1 text-xl font-medium text-slate-500">/one-time</span>
              </div>
              <ul className="mt-8 space-y-4">
                <li className="flex items-center text-slate-300">
                  <Check className="h-5 w-5 text-cyan-500 mr-3" />
                  15 Minutes Voice Time
                </li>
                <li className="flex items-center text-slate-300">
                  <Check className="h-5 w-5 text-cyan-500 mr-3" />
                  Basic memory retention
                </li>
              </ul>
            </CardContent>
            <CardFooter>
              <Button className="w-full bg-slate-800 hover:bg-slate-700 text-white" disabled>
                Current Plan
              </Button>
            </CardFooter>
          </Card>

          {/* Pro Tier */}
          <Card className="bg-slate-900 border-cyan-500 shadow-lg shadow-cyan-500/20 transform md:-translate-y-4">
            <CardHeader>
              <CardTitle className="text-cyan-400 text-2xl">Growth Pro</CardTitle>
              <CardDescription className="text-slate-400">For serious personal development</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mt-4 flex items-baseline text-5xl font-extrabold text-white">
                $14.99
                <span className="ml-1 text-xl font-medium text-slate-500">/mo</span>
              </div>
              <ul className="mt-8 space-y-4">
                <li className="flex items-center text-slate-300">
                  <Check className="h-5 w-5 text-cyan-500 mr-3" />
                  300 Minutes Voice Time
                </li>
                <li className="flex items-center text-slate-300">
                  <Check className="h-5 w-5 text-cyan-500 mr-3" />
                  Advanced Insight Extraction
                </li>
                <li className="flex items-center text-slate-300">
                  <Check className="h-5 w-5 text-cyan-500 mr-3" />
                  Priority TTS Generation
                </li>
              </ul>
            </CardContent>
            <CardFooter>
              {isNative ? (
                packages.length > 0 ? (
                  <Button 
                    className="w-full bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-bold" 
                    onClick={() => handleRevenueCatPurchase(packages[0])}
                    disabled={loading}
                  >
                    Subscribe with Apple/Google
                  </Button>
                ) : (
                  <Button className="w-full bg-slate-800 text-slate-400" disabled>Loading...</Button>
                )
              ) : (
                <Button 
                  className="w-full bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-bold" 
                  onClick={() => handleStripeCheckout('price_pro_123')}
                  disabled={loading}
                >
                  Subscribe with Stripe
                </Button>
              )}
            </CardFooter>
          </Card>

          {/* Enterprise Tier */}
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white text-2xl">Enterprise</CardTitle>
              <CardDescription className="text-slate-400">For unrestricted access</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mt-4 flex items-baseline text-5xl font-extrabold text-white">
                $49.99
                <span className="ml-1 text-xl font-medium text-slate-500">/mo</span>
              </div>
              <ul className="mt-8 space-y-4">
                <li className="flex items-center text-slate-300">
                  <Check className="h-5 w-5 text-cyan-500 mr-3" />
                  Unlimited Voice Time
                </li>
                <li className="flex items-center text-slate-300">
                  <Check className="h-5 w-5 text-cyan-500 mr-3" />
                  Custom Data Connectors
                </li>
              </ul>
            </CardContent>
            <CardFooter>
              <Button 
                className="w-full bg-slate-800 hover:bg-slate-700 text-white" 
                onClick={() => isNative ? null : handleStripeCheckout('price_ent_123')}
                disabled={loading || isNative}
              >
                {isNative ? 'Web Only' : 'Subscribe with Stripe'}
              </Button>
            </CardFooter>
          </Card>
        </div>

        {/* Apple App Store & Google Play Required Subscription Disclosures */}
        <div className="mt-16 max-w-3xl mx-auto border-t border-slate-800/80 pt-8 text-center text-xs text-slate-400 space-y-3 font-mono">
          <div className="flex items-center justify-center gap-1.5 text-cyan-400 font-sans font-semibold text-sm">
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
            <span>App Store & Google Play Subscription Terms</span>
          </div>
          <p>
            Payment will be charged to your Apple ID / Google Play account upon confirmation of purchase. Subscriptions automatically renew unless auto-renew is turned off at least 24 hours before the end of the current billing cycle.
          </p>
          <p>
            Your account will be charged for renewal within 24 hours prior to the end of the current period at the rate of the selected plan. You can manage or cancel your subscription at any time in your App Store or Google Play account settings.
          </p>
          <div className="flex items-center justify-center gap-4 text-xs font-sans text-cyan-300 pt-2">
            <Link href="/terms" className="underline hover:text-cyan-200 transition-colors">
              Terms of Service (EULA)
            </Link>
            <span>•</span>
            <Link href="/privacy" className="underline hover:text-cyan-200 transition-colors">
              Privacy Policy
            </Link>
            {isNative && (
              <>
                <span>•</span>
                <button
                  type="button"
                  onClick={handleRestorePurchases}
                  className="underline hover:text-cyan-200 transition-colors"
                >
                  Restore Purchases
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
