'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Trophy, 
  AlertOctagon, 
  Download, 
  Activity, 
  BookOpen, 
  Search 
} from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  badge?: string;
}

export function MobileBottomNav() {
  const pathname = usePathname();

  const navItems: NavItem[] = [
    { label: 'DFS Hub', href: '/dfs', icon: Trophy },
    { label: 'War Room', href: '/inactive-war-room', icon: AlertOctagon, badge: 'LIVE' },
    { label: 'Integrations', href: '/integrations', icon: Download },
    { label: 'Quant Lab', href: '/copula-modeling', icon: Activity },
    { label: 'Dictionary', href: '/dictionary', icon: BookOpen },
  ];

  const handleOpenSearch = () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }));
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-slate-950/95 backdrop-blur-md border-t border-slate-800/80 px-2 py-1 safe-area-pb">
      <div className="flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1.5 px-2 relative transition-all ${
                isActive ? 'text-emerald-400 font-bold scale-105' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {item.badge && (
                  <span className="absolute -top-1 -right-2.5 px-1 py-0.2 text-[8px] font-black rounded-full bg-red-600 text-white animate-pulse">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] mt-1">{item.label}</span>
              {isActive && (
                <span className="absolute bottom-0 w-6 h-0.5 bg-emerald-400 rounded-full" />
              )}
            </Link>
          );
        })}

        {/* Quick Command Palette Launcher */}
        <button
          type="button"
          onClick={handleOpenSearch}
          className="flex flex-col items-center justify-center py-1.5 px-2 text-slate-400 hover:text-emerald-400 transition-all active:scale-90"
          title="Search (Cmd + K)"
        >
          <Search className="w-5 h-5" />
          <span className="text-[10px] mt-1 font-mono">⌘K</span>
        </button>
      </div>
    </div>
  );
}
