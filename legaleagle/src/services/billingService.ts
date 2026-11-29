import { Capacitor } from '@capacitor/core';
import { supabase } from '@/lib/supabase';
import toast from 'react-hot-toast';

export const isNativePlatform = (): boolean => {
    return Capacitor.isNativePlatform();
};

export interface PurchaseResult {
    success: boolean;
    cancelled?: boolean;
    checkoutUrl?: string;
    error?: string;
}

export interface RestoreResult {
    success: boolean;
    restoredTiers: string[];
    error?: string;
}

/**
 * Platform-aware plan purchase router.
 * Routes to RevenueCat StoreKit / Google Play Billing on iOS and Android.
 * Routes to Stripe Checkout on Web.
 */
export async function purchasePlan(tier: string, isAnnual: boolean): Promise<PurchaseResult> {
    if (isNativePlatform()) {
        try {
            const { Purchases } = await import('@revenuecat/purchases-capacitor');
            
            // Map tier name to RevenueCat identifier
            const normalizedTier = tier.toLowerCase();
            const offeringIdentifier = isAnnual ? `${normalizedTier}_annual` : `${normalizedTier}_monthly`;
            
            const offerings = await Purchases.getOfferings();
            const targetPackage = offerings.current?.availablePackages.find(
                pkg => pkg.identifier.toLowerCase().includes(offeringIdentifier) ||
                       pkg.identifier.toLowerCase().includes(normalizedTier) ||
                       pkg.product.identifier.toLowerCase().includes(normalizedTier)
            ) || offerings.current?.availablePackages[0];

            if (!targetPackage) {
                // If specific native packages aren't configured in RevenueCat sandbox yet, notify gracefully
                toast.error('In-app purchase offering is loading. Please try again shortly or contact support.');
                return { success: false, error: 'Offering package not found' };
            }

            const { customerInfo } = await Purchases.purchasePackage({ aPackage: targetPackage });
            const hasPro = customerInfo.entitlements.active['pro'] !== undefined ||
                           customerInfo.entitlements.active['premium'] !== undefined;

            if (hasPro) {
                toast.success(`Successfully upgraded to ${tier}!`);
                return { success: true };
            }
            return { success: true };
        } catch (err: any) {
            if (err?.userCancelled) {
                return { success: false, cancelled: true };
            }
            console.error('RevenueCat purchase failed:', err);
            toast.error(err?.message || 'In-app purchase failed.');
            return { success: false, error: err?.message };
        }
    } else {
        // Web Platform: Stripe Checkout Session
        try {
            const { data, error } = await supabase.functions.invoke('create-checkout-session', {
                body: { tier, isAnnual }
            });

            if (error) throw error;
            if (data?.url) {
                window.location.href = data.url;
                return { success: true, checkoutUrl: data.url };
            }
            return { success: false, error: 'No checkout URL returned' };
        } catch (err: any) {
            console.error('Stripe checkout initiation failed:', err);
            toast.error('Failed to initiate web checkout session.');
            return { success: false, error: err?.message };
        }
    }
}

/**
 * Restores previous in-app purchases (Mandatory for Apple App Store Guideline 3.1.1).
 */
export async function restorePurchases(): Promise<RestoreResult> {
    if (!isNativePlatform()) {
        toast('Restore Purchases is only required for App Store and Google Play subscriptions.', { icon: 'ℹ️' });
        return { success: true, restoredTiers: [] };
    }

    try {
        const { Purchases } = await import('@revenuecat/purchases-capacitor');
        const { customerInfo } = await Purchases.restorePurchases();
        const activeEntitlements = Object.keys(customerInfo.entitlements.active);

        if (activeEntitlements.length > 0) {
            toast.success(`Restored active subscriptions: ${activeEntitlements.join(', ')}`);
            return { success: true, restoredTiers: activeEntitlements };
        } else {
            toast.error('No previous active subscriptions found for this Apple ID / Google Account.');
            return { success: false, restoredTiers: [] };
        }
    } catch (err: any) {
        console.error('Restore purchases failed:', err);
        toast.error(err?.message || 'Failed to restore purchases.');
        return { success: false, restoredTiers: [], error: err?.message };
    }
}
