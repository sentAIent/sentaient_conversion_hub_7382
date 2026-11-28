"use client";

import React, { useState, useEffect } from 'react';
import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { useActiveVenueId, useVenueSSE } from '@/lib/useActiveVenue';

const GET_LOST_ITEMS = gql`
  query GetLostItems($venueId: String!, $category: String) {
    getLostItems(venueId: $venueId, category: $category) {
      id
      itemCode
      category
      description
      zoneFound
      storageBin
      foundTime
      status
      claim {
        claimantName
        claimantContact
        submittedAt
        proofNotes
        matchScore
      }
    }
  }
`;

const SUBMIT_LOST_ITEM = gql`
  mutation SubmitLostItem($venueId: String!, $category: String!, $description: String!, $zoneFound: String!, $storageBin: String) {
    submitLostItem(venueId: $venueId, category: $category, description: $description, zoneFound: $zoneFound, storageBin: $storageBin) {
      id
      itemCode
      category
      description
      zoneFound
      storageBin
      foundTime
      status
    }
  }
`;

const UPDATE_LOST_ITEM_STATUS = gql`
  mutation UpdateLostItemStatus($itemId: String!, $status: String!) {
    updateLostItemStatus(itemId: $itemId, status: $status) {
      id
      status
    }
  }
`;

interface LostItem {
  id: string;
  itemCode: string;
  category: 'Phone' | 'Jacket/Coat' | 'Wallet/ID' | 'Keys' | 'Bag/Accessories';
  description: string;
  zoneFound: string;
  storageBin: string;
  foundTime: string;
  status: 'IN_VAULT' | 'CLAIM_PENDING' | 'RETURNED';
  claim?: {
    claimantName: string;
    claimantContact: string;
    submittedAt: string;
    proofNotes: string;
    matchScore: number;
  };
}

const INITIAL_ITEMS: LostItem[] = [
  {
    id: 'item-01',
    itemCode: 'LF-8841',
    category: 'Phone',
    description: 'Black iPhone 15 Pro with translucent glitter case, photo card inside back',
    zoneFound: 'VIP Booth #3 floor',
    storageBin: 'Safe Vault - Drawer A',
    foundTime: 'Sunday 2:45 AM',
    status: 'CLAIM_PENDING',
    claim: {
      claimantName: 'Elena Rostova',
      claimantContact: 'elena@gmail.com',
      submittedAt: 'Sunday 9:15 AM',
      proofNotes: 'Lockscreen has a golden retriever photo. Inside case is a Tokyo subway pass card.',
      matchScore: 98
    }
  },
  {
    id: 'item-02',
    itemCode: 'LF-8842',
    category: 'Jacket/Coat',
    description: 'Zara Black Oversized Leather Biker Jacket with silver zippers, size M',
    zoneFound: 'Coat Check Rack #4',
    storageBin: 'Hanger #118',
    foundTime: 'Sunday 3:10 AM',
    status: 'IN_VAULT'
  },
  {
    id: 'item-03',
    itemCode: 'LF-8843',
    category: 'Keys',
    description: 'Subaru smart key fob with purple carabiner and mini titanium bottle opener',
    zoneFound: 'Restroom Hallway Lounge',
    storageBin: 'Bin #3-C',
    foundTime: 'Sunday 1:30 AM',
    status: 'CLAIM_PENDING',
    claim: {
      claimantName: 'Jordan Vance',
      claimantContact: '555-019-2831',
      submittedAt: 'Sunday 10:04 AM',
      proofNotes: 'Car key with purple ring and gym tag 8892',
      matchScore: 92
    }
  },
  {
    id: 'item-04',
    itemCode: 'LF-8844',
    category: 'Wallet/ID',
    description: 'Brown leather cardholder with NY Driver License',
    zoneFound: 'Main Bar Rail Station #1',
    storageBin: 'Safe Vault - Drawer B',
    foundTime: 'Saturday 11:55 PM',
    status: 'RETURNED'
  }
];

export default function LostAndFoundPage() {
  const DEFAULT_VENUE_ID = useActiveVenueId();
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const { data, refetch } = useQuery<any>(GET_LOST_ITEMS, {
    variables: { venueId: DEFAULT_VENUE_ID, category: filterCategory },
    pollInterval: 8000,
  });
  useVenueSSE(DEFAULT_VENUE_ID, () => refetch());
  const [submitLostItem] = useMutation<any>(SUBMIT_LOST_ITEM);
  const [updateLostItemStatus] = useMutation<any>(UPDATE_LOST_ITEM_STATUS);

  const [items, setItems] = useState<LostItem[]>(INITIAL_ITEMS);
  const [selectedItemId, setSelectedItemId] = useState<string>('item-01');

  useEffect(() => {
    if (data?.getLostItems && data.getLostItems.length > 0) {
      setItems(data.getLostItems);
      setSelectedItemId((prev) => (data.getLostItems.some((i: any) => i.id === prev) ? prev : data.getLostItems[0].id));
    }
  }, [data]);

  // Intake Form State
  const [newCategory, setNewCategory] = useState<LostItem['category']>('Phone');
  const [newDesc, setNewDesc] = useState('');
  const [newZone, setNewZone] = useState('');
  const [newBin, setNewBin] = useState('');
  const [showForm, setShowForm] = useState(false);

  const selectedItem = items.find((i) => i.id === selectedItemId) || items[0];

  const handleApproveClaim = async (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'RETURNED' } : item))
    );
    try {
      await updateLostItemStatus({ variables: { itemId: id, status: 'RETURNED' } });
    } catch {
      // Optimistic state preserved if offline
    }
  };

  const handleRejectClaim = async (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'IN_VAULT', claim: undefined } : item))
    );
    try {
      await updateLostItemStatus({ variables: { itemId: id, status: 'IN_VAULT' } });
    } catch {
      // Optimistic state preserved if offline
    }
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDesc || !newZone) return;

    const optimisticItem: LostItem = {
      id: `item-${Date.now()}`,
      itemCode: `LF-${Math.floor(1000 + Math.random() * 9000)}`,
      category: newCategory,
      description: newDesc,
      zoneFound: newZone,
      storageBin: newBin || 'Unsorted Bin #1',
      foundTime: 'Just Now',
      status: 'IN_VAULT'
    };

    try {
      const res = await submitLostItem({
        variables: {
          venueId: DEFAULT_VENUE_ID,
          category: newCategory,
          description: newDesc,
          zoneFound: newZone,
          storageBin: newBin || 'Unsorted Bin #1',
        },
      });
      const created = res.data?.submitLostItem || optimisticItem;
      setItems((prev) => [created, ...prev]);
      setSelectedItemId(created.id);
    } catch {
      setItems((prev) => [optimisticItem, ...prev]);
      setSelectedItemId(optimisticItem.id);
    }

    setNewDesc('');
    setNewZone('');
    setNewBin('');
    setShowForm(false);
  };

  const filteredItems = items.filter((item) => {
    if (filterCategory === 'ALL') return true;
    return item.category === filterCategory;
  });

  const pendingClaimsCount = items.filter((i) => i.status === 'CLAIM_PENDING').length;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
            Nightclub Lost & Found Vault
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Sunday Morning Concierge</h1>
          <p className="text-gray-400 text-sm mt-1">
            Log items found during closing sweep. Match guest AI search inquiries and issue secure door retrieval passes.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider transition-colors shadow-lg shadow-blue-600/20"
          >
            {showForm ? 'Cancel' : '+ Log Found Item'}
          </button>
        </div>
      </div>

      {/* Intake Modal / Form Drawer */}
      {showForm && (
        <form
          onSubmit={handleCreateItem}
          className="p-6 rounded-3xl bg-neutral-900 border border-white/10 space-y-4 animate-fade-in"
        >
          <h2 className="text-lg font-bold text-white">Log Item Discovered in Venue</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-xs font-medium text-gray-400 block mb-1">Category</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as LostItem['category'])}
                className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
              >
                <option value="Phone">Phone</option>
                <option value="Jacket/Coat">Jacket/Coat</option>
                <option value="Wallet/ID">Wallet/ID</option>
                <option value="Keys">Keys</option>
                <option value="Bag/Accessories">Bag/Accessories</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-400 block mb-1">Zone Discovered</label>
              <input
                type="text"
                placeholder="e.g. VIP Booth #2, Patio bar rail"
                value={newZone}
                onChange={(e) => setNewZone(e.target.value)}
                className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-400 block mb-1">Vault Storage Location</label>
              <input
                type="text"
                placeholder="e.g. Safe Vault Drawer A, Hanger #44"
                value={newBin}
                onChange={(e) => setNewBin(e.target.value)}
                className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="md:col-span-4">
              <label className="text-xs font-medium text-gray-400 block mb-1">Visual Description & Identifiers</label>
              <input
                type="text"
                placeholder="Color, brand, stickers, lockscreen wallpaper, distinguishing scuffs..."
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                required
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl text-gray-400 hover:text-white text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase"
            >
              Save to Vault Catalog
            </button>
          </div>
        </form>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {['ALL', 'Phone', 'Jacket/Coat', 'Wallet/ID', 'Keys', 'Bag/Accessories'].map((cat) => (
          <button
            key={cat}
            onClick={() => setFilterCategory(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              filterCategory === cat
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                : 'bg-neutral-900 border border-white/5 text-gray-400 hover:text-white hover:bg-neutral-800'
            }`}
          >
            {cat === 'ALL' ? 'All Items' : cat}
          </button>
        ))}

        <div className="ml-auto text-xs text-amber-400 font-semibold bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-xl">
          🔔 {pendingClaimsCount} Claims Requiring Review
        </div>
      </div>

      {/* Main Catalog & Claim Detail View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Items List */}
        <div className="space-y-3 lg:col-span-1">
          {filteredItems.map((item) => {
            const isSelected = item.id === selectedItemId;

            return (
              <div
                key={item.id}
                onClick={() => setSelectedItemId(item.id)}
                className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-blue-950/40 border-blue-500 shadow-md shadow-blue-500/10'
                    : 'bg-neutral-900/60 border-white/10 hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-blue-400">{item.itemCode}</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                      item.status === 'CLAIM_PENDING'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : item.status === 'RETURNED'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                        : 'bg-neutral-800 text-gray-400 border border-white/10'
                    }`}
                  >
                    {item.status === 'CLAIM_PENDING'
                      ? 'Claim Submitted'
                      : item.status === 'RETURNED'
                      ? 'Returned'
                      : 'In Safe Vault'}
                  </span>
                </div>

                <div className="font-bold text-white text-sm mt-1">{item.category}</div>
                <p className="text-xs text-gray-400 line-clamp-2 mt-1">{item.description}</p>

                <div className="mt-3 pt-2 border-t border-white/5 flex items-center justify-between text-[11px] text-gray-500">
                  <span>Found: {item.zoneFound}</span>
                  <span>{item.storageBin}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Column: Selected Item & Claim Verification */}
        <div className="lg:col-span-2 bg-neutral-900/80 border border-white/10 p-6 rounded-3xl space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-white/10 gap-4">
            <div>
              <div className="flex items-center gap-3">
                <span className="text-2xl font-black text-white">{selectedItem.category}</span>
                <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/30">
                  {selectedItem.itemCode}
                </span>
              </div>
              <p className="text-sm text-gray-300 mt-2">{selectedItem.description}</p>
            </div>

            <div className="text-right">
              <span className="text-xs text-gray-500 block">Found Location</span>
              <span className="text-sm font-semibold text-white">{selectedItem.zoneFound}</span>
              <span className="text-xs text-emerald-400 block mt-0.5">{selectedItem.storageBin}</span>
            </div>
          </div>

          {/* Claim Section */}
          {selectedItem.claim ? (
            <div className="p-5 rounded-2xl bg-black/40 border border-amber-500/30 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                    Guest Match Verification
                  </span>
                  <div className="text-base font-bold text-white mt-0.5">
                    {selectedItem.claim.claimantName} ({selectedItem.claim.claimantContact})
                  </div>
                </div>

                <div className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs font-black">
                  {selectedItem.claim.matchScore}% AI Match
                </div>
              </div>

              <div>
                <span className="text-xs text-gray-400 font-semibold">Guest Provided Proof Notes:</span>
                <p className="text-sm text-white/90 bg-neutral-950 p-3 rounded-xl border border-white/5 mt-1 italic">
                  "{selectedItem.claim.proofNotes}"
                </p>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-gray-500">Submitted {selectedItem.claim.submittedAt}</span>

                {selectedItem.status === 'CLAIM_PENDING' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleRejectClaim(selectedItem.id)}
                      className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-red-400 text-xs font-bold uppercase transition-colors"
                    >
                      Reject Proof
                    </button>
                    <button
                      onClick={() => handleApproveClaim(selectedItem.id)}
                      className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase transition-colors shadow-lg shadow-emerald-600/20"
                    >
                      Approve & Issue Door Retrieval Pass ✅
                    </button>
                  </div>
                )}

                {selectedItem.status === 'RETURNED' && (
                  <span className="text-xs text-emerald-400 font-bold">
                    ✅ Claim Approved. Item Collected by Guest.
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-black/30 border border-white/5 text-center space-y-2">
              <span className="text-3xl">📦</span>
              <p className="text-sm font-semibold text-white">No Guest Claims Submitted Yet</p>
              <p className="text-xs text-gray-500 max-w-md mx-auto">
                This item is cataloged in the venue vault. When guests search the Icebreaker mobile app for their lost belongings, AI image/keyword matching will surface this listing for identity verification.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
