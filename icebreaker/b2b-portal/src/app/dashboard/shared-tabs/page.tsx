"use client";

import React, { useState, useEffect } from 'react';
import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { useActiveVenueId, useVenueSSE } from '@/lib/useActiveVenue';

const GET_SHARED_BAR_TABS = gql`
  query GetSharedBarTabs($venueId: String!) {
    getSharedBarTabs(venueId: $venueId) {
      id
      venueName
      totalAmount
      tipPercent
      autoCloseOnExit
      status
      items {
        name
        price
        claimedBy
      }
    }
  }
`;

const ADD_SHARED_TAB_ITEM = gql`
  mutation AddSharedTabItem($tabId: String, $venueId: String!, $venueName: String!, $itemName: String!, $price: Float!) {
    addSharedTabItem(tabId: $tabId, venueId: $venueId, venueName: $venueName, itemName: $itemName, price: $price) {
      id
      totalAmount
      items {
        name
        price
        claimedBy
      }
    }
  }
`;

const CLOSE_SHARED_BAR_TAB = gql`
  mutation CloseSharedBarTab($tabId: String!, $tipPercent: Int) {
    closeSharedBarTab(tabId: $tabId, tipPercent: $tipPercent) {
      id
      status
    }
  }
`;

interface TabItem {
  name: string;
  price: number;
  claimedBy?: string | null;
}

interface SharedTab {
  id: string;
  venueName: string;
  totalAmount: number;
  tipPercent: number;
  autoCloseOnExit: boolean;
  status: 'OPEN' | 'CLOSED';
  items: TabItem[];
}

const INITIAL_TABS: SharedTab[] = [
  {
    id: 'tab-shared-1',
    venueName: 'Neon Underground',
    totalAmount: 112,
    tipPercent: 20,
    autoCloseOnExit: true,
    status: 'OPEN',
    items: [
      { name: '2x Casamigos Blanco', price: 32, claimedBy: 'Liam C.' },
      { name: '2x Espresso Martini', price: 36, claimedBy: 'Sophia R.' },
      { name: 'Round of 4 Tequila Shots', price: 44, claimedBy: null },
    ],
  },
];

export default function SharedTabsPage() {
  const DEFAULT_VENUE_ID = useActiveVenueId();
  const { data, refetch } = useQuery<any>(GET_SHARED_BAR_TABS, {
    variables: { venueId: DEFAULT_VENUE_ID },
    pollInterval: 5000,
  });
  useVenueSSE(DEFAULT_VENUE_ID, () => refetch());
  const [addTabItem] = useMutation<any>(ADD_SHARED_TAB_ITEM);
  const [closeTab] = useMutation<any>(CLOSE_SHARED_BAR_TAB);

  const [tabs, setTabs] = useState<SharedTab[]>(INITIAL_TABS);
  const [itemName, setItemName] = useState('');
  const [itemPrice, setItemPrice] = useState('18');

  useEffect(() => {
    if (data?.getSharedBarTabs?.length) {
      setTabs(data.getSharedBarTabs);
    }
  }, [data]);

  const handleAddRound = async (tabId: string) => {
    if (!itemName.trim()) return;
    const price = Number(itemPrice) || 18;
    setTabs((prev) =>
      prev.map((t) =>
        t.id === tabId
          ? { ...t, totalAmount: t.totalAmount + price, items: [...t.items, { name: itemName.trim(), price, claimedBy: null }] }
          : t
      )
    );
    try {
      await addTabItem({
        variables: { tabId, venueId: DEFAULT_VENUE_ID, venueName: 'Neon Underground', itemName: itemName.trim(), price },
      });
    } catch {
      // Optimistic fallback
    }
    setItemName('');
  };

  const handleCloseTab = async (tabId: string) => {
    setTabs((prev) => prev.map((t) => (t.id === tabId ? { ...t, status: 'CLOSED' } : t)));
    try {
      await closeTab({ variables: { tabId, tipPercent: 20 } });
    } catch {
      // Optimistic fallback
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-semibold uppercase tracking-wider mb-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          Auto-Close Geofence Tabs
        </div>
        <h1 className="text-3xl font-bold text-white tracking-tight">Live Shared Bar Tabs</h1>
        <p className="text-gray-400 text-sm mt-1">
          Zero forgotten credit cards. Guests claim individual rounds and tabs auto-close + tip 20% on venue exit.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {tabs.map((tab) => (
          <div key={tab.id} className="p-6 rounded-2xl bg-neutral-900/80 border border-white/10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div>
                <h2 className="text-lg font-bold text-white">{tab.venueName} • Group Tab</h2>
                <p className="text-xs text-gray-400">
                  Auto-Close on Exit: {tab.autoCloseOnExit ? 'Enabled (20% Tip)' : 'Manual'}
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                  tab.status === 'OPEN' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-neutral-800 text-gray-400'
                }`}
              >
                {tab.status}
              </span>
            </div>

            <div className="space-y-2">
              {tab.items.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-white/5 text-sm">
                  <span className="text-white font-medium">{item.name}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs px-2 py-0.5 rounded bg-white/5 text-gray-300">
                      {item.claimedBy ? `Claimed: ${item.claimedBy}` : 'Shared Split'}
                    </span>
                    <span className="font-mono font-bold text-[#00ffcc]">${item.price.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>

            {tab.status === 'OPEN' && (
              <div className="pt-3 border-t border-white/10 flex gap-2">
                <input
                  type="text"
                  placeholder="Add round (e.g. 2x Vodka Soda)"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  className="flex-1 bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
                <input
                  type="number"
                  value={itemPrice}
                  onChange={(e) => setItemPrice(e.target.value)}
                  className="w-20 bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                />
                <button
                  onClick={() => handleAddRound(tab.id)}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                >
                  + Add
                </button>
                <button
                  onClick={() => handleCloseTab(tab.id)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  Close Tab
                </button>
              </div>
            )}

            <div className="flex justify-between text-sm font-bold pt-2 text-white">
              <span>Total (+{tab.tipPercent}% Tip)</span>
              <span className="text-[#00ffcc] font-mono">
                ${(tab.totalAmount * (1 + tab.tipPercent / 100)).toFixed(2)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
