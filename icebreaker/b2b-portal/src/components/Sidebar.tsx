"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { gql } from '@apollo/client';
import { useMutation } from '@apollo/client/react';

const VERIFY_STAFF_PIN = gql`
  mutation VerifyStaffPin($venueId: String!, $pinCode: String!) {
    verifyStaffPin(venueId: $venueId, pinCode: $pinCode) {
      id
      name
      role
      active
    }
  }
`;

export default function Sidebar() {
  const pathname = usePathname();
  const [staffPin, setStaffPin] = useState('');
  const [activeRole, setActiveRole] = useState('OWNER');
  const [pinError, setPinError] = useState<string | null>(null);
  const [verifyStaffPin] = useMutation<any>(VERIFY_STAFF_PIN);

  useEffect(() => {
    const savedRole = localStorage.getItem('icebreaker_staff_role');
    const savedPin = localStorage.getItem('icebreaker_staff_pin');
    if (savedRole) setActiveRole(savedRole);
    if (savedPin) setStaffPin(savedPin);
  }, []);

  const handleSetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    const trimmed = staffPin.trim();
    if (!trimmed) {
      localStorage.removeItem('icebreaker_staff_pin');
      localStorage.setItem('icebreaker_staff_role', 'OWNER');
      setActiveRole('OWNER');
      return;
    }
    try {
      const res = await verifyStaffPin({ variables: { venueId: 'venue-1', pinCode: trimmed } });
      const verified = res.data?.verifyStaffPin;
      if (verified?.role) {
        localStorage.setItem('icebreaker_staff_pin', trimmed);
        localStorage.setItem('icebreaker_staff_role', verified.role);
        setActiveRole(verified.role);
        return;
      }
    } catch (err: any) {
      if (err?.message && !err.message.toLowerCase().includes('fetch')) {
        setPinError('Invalid PIN');
        return;
      }
      // Offline local preview fallback when backend is unreachable
      const roleMap: Record<string, string> = {
        '1111': 'BOUNCER',
        '2222': 'BARTENDER',
        '3333': 'COAT_CHECK',
        '4444': 'DJ',
        '0000': 'OWNER',
      };
      const nextRole = roleMap[trimmed] || 'STAFF';
      localStorage.setItem('icebreaker_staff_pin', trimmed);
      localStorage.setItem('icebreaker_staff_role', nextRole);
      setActiveRole(nextRole);
    }
  };

  const links = [
    { name: 'Dashboard', href: '/dashboard', icon: '📊' },
    { name: 'Swarm Campaigns', href: '/dashboard/campaigns', icon: '🐝' },
    { name: 'Bounties', href: '/dashboard/bounties/new', icon: '💰' },
    { name: 'Storefront', href: '/dashboard/storefront', icon: '🏪' },
    { name: 'Door Terminal', href: '/dashboard/door-scanner', icon: '🚪' },
    { name: 'Express Bar KDS', href: '/dashboard/express-bar', icon: '🍸' },
    { name: 'Table Quorum', href: '/dashboard/table-quorum', icon: '🍾' },
    { name: 'Coat Check', href: '/dashboard/coat-check', icon: '🧥' },
    { name: 'DJ Booth', href: '/dashboard/dj-booth', icon: '🎛️' },
    { name: 'Shared Bar Tabs', href: '/dashboard/shared-tabs', icon: '🤝' },
    { name: 'Yield & Security', href: '/dashboard/yield-engine', icon: '📈' },
    { name: 'Perks & Requests', href: '/dashboard/perks-and-requests', icon: '🎁' },
    { name: 'QR Launch Kit', href: '/dashboard/qr-kit', icon: '🖨️' },
    { name: 'Lost & Found', href: '/dashboard/lost-and-found', icon: '🔍' },
    { name: 'Wallet', href: '/dashboard/wallet', icon: '💳' },
  ];

  return (
    <aside className="w-64 border-r border-white/10 flex flex-col bg-black">
      <div className="p-6 border-b border-white/10">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-[#00ffcc] to-[#3b82f6]" />
          <span className="font-bold">Icebreaker Business</span>
        </Link>
      </div>
      <nav className="flex-1 p-4 space-y-2">
        {links.map((link) => {
          const isActive = pathname === link.href || (link.href !== '/dashboard' && pathname.startsWith(link.href));
          return (
            <Link
              key={link.href}
              href={link.href}
                className={`flex items-center px-4 py-3 mb-2 rounded-xl text-sm font-medium transition-colors ${
                  pathname === link.href 
                    ? 'bg-blue-600 text-white' 
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <span className="mr-3">{link.icon}</span>
                {link.name}
              </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="space-y-1">
          <span className="text-[10px] text-gray-400 uppercase font-semibold">Active Venue</span>
          <select
            defaultValue={typeof window !== 'undefined' ? localStorage.getItem('icebreaker_venue_id') || 'venue-1' : 'venue-1'}
            onChange={(e) => {
              localStorage.setItem('icebreaker_venue_id', e.target.value);
              window.dispatchEvent(new Event('icebreaker_venue_changed'));
            }}
            className="w-full bg-neutral-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
          >
            <option value="venue-1">Neon Underground (venue-1)</option>
            <option value="venue-2">The Electric Rooftop (venue-2)</option>
            <option value="venue-3">Koyo Lounge (venue-3)</option>
          </select>
        </div>
        <form onSubmit={handleSetPin} className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-gray-400 uppercase font-semibold">Terminal Role</span>
            <span className="text-[#00ffcc] font-bold">{activeRole}</span>
          </div>
          <div className="flex gap-1.5">
            <input
              type="password"
              maxLength={4}
              placeholder="Staff PIN"
              value={staffPin}
              onChange={(e) => setStaffPin(e.target.value)}
              className="w-full bg-neutral-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-colors"
            >
              Set
            </button>
          </div>
          {pinError && <p className="text-[11px] text-red-400">{pinError}</p>}
        </form>
        <button
          onClick={() => {
            localStorage.removeItem('icebreaker_b2b_token');
            localStorage.removeItem('icebreaker_staff_pin');
            localStorage.setItem('icebreaker_staff_role', 'OWNER');
            setStaffPin('');
            setActiveRole('OWNER');
          }}
          className="w-full text-left px-4 py-2 text-red-400 hover:bg-white/5 rounded-lg transition-colors font-medium text-sm"
        >
          Lock / Log out
        </button>
      </div>
    </aside>
  );
}
