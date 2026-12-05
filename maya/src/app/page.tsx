'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/components/supabase-provider';
import ConversationalAvatar from '@/components/conversational-avatar';
import OnboardingFlow from '@/components/onboarding-flow';
import { Sparkles } from 'lucide-react';

export default function Home() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [isUserLoading, user, router]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hasSeen = localStorage.getItem('maya_onboarding_seen') || localStorage.getItem('sentaient_onboarding_seen');
      if (!hasSeen) {
        setShowOnboarding(true);
      }
    }
  }, []);

  if (isUserLoading || !user) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-950 via-cyan-950 to-teal-950">
        <div className="flex flex-col items-center gap-4 text-white">
          <div className="w-16 h-16 bg-gradient-to-br from-cyan-400 to-teal-500 rounded-2xl flex items-center justify-center shadow-lg shadow-cyan-500/50 animate-pulse">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <span className="text-lg font-medium">Loading session...</span>
        </div>
      </div>
    );
  }

  if (showOnboarding) {
    return (
      <OnboardingFlow 
        onComplete={() => {
          localStorage.setItem('maya_onboarding_seen', 'true');
          setShowOnboarding(false);
        }}
        onBack={() => {
          if (typeof window !== 'undefined') {
            if (window.history.length > 1) {
              window.history.back();
            } else {
              window.location.href = '/';
            }
          }
        }}
      />
    );
  }

  return <ConversationalAvatar />;
}
