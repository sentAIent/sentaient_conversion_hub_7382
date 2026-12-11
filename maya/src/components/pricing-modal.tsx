"use client";

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Check, Star, Sparkles, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

import type { MayaUserTier } from '@/lib/types';

export type PricingModalProps = {
  isOpen: boolean;
  onClose: () => void;
  currentTier: MayaUserTier;
};

export function PricingModal({ isOpen, onClose, currentTier }: PricingModalProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState<string | null>(null);

  const handleUpgrade = async (tier: 'pro' | 'ultra') => {
    setIsLoading(tier);
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier })
      });
      const data = await response.json();
      
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error("No checkout URL returned");
      }
    } catch (err) {
      toast({
        title: "Checkout failed",
        description: "Could not initiate secure checkout.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(null);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[800px]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-center">Upgrade Your Experience</DialogTitle>
          <DialogDescription className="text-center">
            Unlock the full potential of your AI companions.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
          {/* PRO TIER */}
          <div className="relative border rounded-xl p-6 bg-background shadow-sm hover:shadow-md transition-shadow">
            {currentTier === 'pro' && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-xs font-bold px-3 py-1 rounded-full">
                CURRENT PLAN
              </div>
            )}
            <div className="flex items-center space-x-2 mb-2">
              <Star className="w-5 h-5 text-blue-500" />
              <h3 className="text-xl font-bold">Pro</h3>
            </div>
            <div className="mb-4">
              <span className="text-3xl font-bold">$9.99</span>
              <span className="text-muted-foreground"> / month</span>
            </div>
            <ul className="space-y-3 mb-6">
              <li className="flex items-start"><Check className="w-5 h-5 text-green-500 mr-2 shrink-0" /><span className="text-sm">Store up to 20 custom avatars (Local)</span></li>
              <li className="flex items-start"><Check className="w-5 h-5 text-green-500 mr-2 shrink-0" /><span className="text-sm">VRoid Hub Import (Access 1000s of avatars)</span></li>
              <li className="flex items-start"><Check className="w-5 h-5 text-green-500 mr-2 shrink-0" /><span className="text-sm">Unwatermarked video exports</span></li>
              <li className="flex items-start"><Check className="w-5 h-5 text-green-500 mr-2 shrink-0" /><span className="text-sm">Proactive Push Notifications</span></li>
            </ul>
            <Button 
              className="w-full" 
              variant={currentTier === 'pro' ? 'outline' : 'default'}
              disabled={currentTier === 'pro' || currentTier === 'ultra' || isLoading !== null}
              onClick={() => handleUpgrade('pro')}
            >
              {isLoading === 'pro' ? <Loader2 className="w-4 h-4 animate-spin" /> : currentTier === 'pro' ? 'Active' : 'Upgrade to Pro'}
            </Button>
          </div>

          {/* ULTRA TIER */}
          <div className="relative border-2 border-purple-500 rounded-xl p-6 bg-purple-500/5 shadow-md hover:shadow-lg transition-shadow">
            {currentTier === 'ultra' && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-purple-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                CURRENT PLAN
              </div>
            )}
            <div className="flex items-center space-x-2 mb-2">
              <Sparkles className="w-5 h-5 text-purple-500" />
              <h3 className="text-xl font-bold text-purple-600 dark:text-purple-400">Ultra</h3>
            </div>
            <div className="mb-4">
              <span className="text-3xl font-bold">$29.99</span>
              <span className="text-muted-foreground"> / month</span>
            </div>
            <ul className="space-y-3 mb-6">
              <li className="flex items-start"><Check className="w-5 h-5 text-purple-500 mr-2 shrink-0" /><span className="text-sm font-medium">Everything in Pro, plus:</span></li>
              <li className="flex items-start"><Check className="w-5 h-5 text-green-500 mr-2 shrink-0" /><span className="text-sm">Generative AI Text-to-3D Avatar Creation</span></li>
              <li className="flex items-start"><Check className="w-5 h-5 text-green-500 mr-2 shrink-0" /><span className="text-sm">Real-time Emotion Recognition</span></li>
              <li className="flex items-start"><Check className="w-5 h-5 text-green-500 mr-2 shrink-0" /><span className="text-sm">Unlimited Cloud Sync Storage</span></li>
            </ul>
            <Button 
              className="w-full bg-purple-600 hover:bg-purple-700 text-white" 
              disabled={currentTier === 'ultra' || isLoading !== null}
              onClick={() => handleUpgrade('ultra')}
            >
              {isLoading === 'ultra' ? <Loader2 className="w-4 h-4 animate-spin" /> : currentTier === 'ultra' ? 'Active' : 'Upgrade to Ultra'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
