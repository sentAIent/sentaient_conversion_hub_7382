"use client";

import React, { useState, useEffect } from 'react';
import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { useActiveVenueId, useVenueSSE } from '@/lib/useActiveVenue';

const GET_COAT_CHECK_TICKETS = gql`
  query GetCoatCheckTickets($venueId: String!) {
    getCoatCheckTickets(venueId: $venueId) {
      id
      ticketCode
      guestName
      rackLocation
      itemDescription
      status
      createdAt
    }
  }
`;

const CHECK_IN_COAT = gql`
  mutation CheckInCoat($venueId: String!, $rackLocation: String!, $itemDescription: String!) {
    checkInCoat(venueId: $venueId, rackLocation: $rackLocation, itemDescription: $itemDescription) {
      id
      ticketCode
      guestName
      rackLocation
      itemDescription
      status
      createdAt
    }
  }
`;

const COMPLETE_COAT_PICKUP = gql`
  mutation CompleteCoatPickup($ticketId: String!) {
    completeCoatPickup(ticketId: $ticketId) {
      id
      status
    }
  }
`;

interface CoatTicket {
  id: string;
  ticketCode: string;
  guestName: string;
  rackLocation: string;
  itemDescription: string;
  status: 'CHECKED_IN' | 'RETRIEVAL_REQUESTED' | 'PICKED_UP';
  createdAt: string;
}

const INITIAL_TICKETS: CoatTicket[] = [
  {
    id: 'cc-1',
    ticketCode: 'CC-1142',
    guestName: 'Elena Rostova',
    rackLocation: 'Rack B • Hanger #114',
    itemDescription: 'Black Wool Trench Coat + Silver Tote',
    status: 'RETRIEVAL_REQUESTED',
    createdAt: '10:42 PM',
  },
  {
    id: 'cc-2',
    ticketCode: 'CC-1143',
    guestName: 'Marcus Sterling',
    rackLocation: 'Rack A • Hanger #042',
    itemDescription: 'Dark Navy Puffer Jacket',
    status: 'CHECKED_IN',
    createdAt: '11:05 PM',
  },
  {
    id: 'cc-3',
    ticketCode: 'CC-1144',
    guestName: 'Chloe Bennett',
    rackLocation: 'Rack C • Hanger #209',
    itemDescription: 'Cropped Leather Moto Jacket',
    status: 'CHECKED_IN',
    createdAt: '11:28 PM',
  },
];

export default function CoatCheckPage() {
  const DEFAULT_VENUE_ID = useActiveVenueId();
  const { data, refetch } = useQuery<any>(GET_COAT_CHECK_TICKETS, {
    variables: { venueId: DEFAULT_VENUE_ID },
    pollInterval: 4000,
  });
  useVenueSSE(DEFAULT_VENUE_ID, () => refetch());
  const [checkInCoat] = useMutation<any>(CHECK_IN_COAT);
  const [completePickup] = useMutation<any>(COMPLETE_COAT_PICKUP);

  const [tickets, setTickets] = useState<CoatTicket[]>(INITIAL_TICKETS);
  const [rackInput, setRackInput] = useState('');
  const [descInput, setDescInput] = useState('');

  useEffect(() => {
    if (data?.getCoatCheckTickets && data.getCoatCheckTickets.length > 0) {
      setTickets(data.getCoatCheckTickets);
    }
  }, [data]);

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rackInput.trim() || !descInput.trim()) return;

    const optimistic: CoatTicket = {
      id: `cc-${Date.now()}`,
      ticketCode: `CC-${Math.floor(1000 + Math.random() * 9000)}`,
      guestName: 'Walk-Up Guest',
      rackLocation: rackInput.trim(),
      itemDescription: descInput.trim(),
      status: 'CHECKED_IN',
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    try {
      const res = await checkInCoat({
        variables: {
          venueId: DEFAULT_VENUE_ID,
          rackLocation: rackInput.trim(),
          itemDescription: descInput.trim(),
        },
      });
      setTickets((prev) => [res.data?.checkInCoat || optimistic, ...prev]);
    } catch {
      setTickets((prev) => [optimistic, ...prev]);
    }

    setRackInput('');
    setDescInput('');
  };

  const handleHandOff = async (id: string) => {
    setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, status: 'PICKED_UP' } : t)));
    try {
      await completePickup({ variables: { ticketId: id } });
    } catch {
      // Optimistic fallback
    }
  };

  const retrievalCount = tickets.filter((t) => t.status === 'RETRIEVAL_REQUESTED').length;
  const activeCount = tickets.filter((t) => t.status !== 'PICKED_UP').length;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
            Digital Coat Check & Pre-Call Queue
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Coat Check Terminal</h1>
          <p className="text-gray-400 text-sm mt-1">
            Stage coats 5 minutes before guests leave the dance floor. Zero lost paper tickets.
          </p>
        </div>

        <div className="flex items-center gap-4 bg-neutral-900 border border-white/10 px-5 py-3 rounded-2xl">
          <div>
            <span className="text-[11px] text-gray-400 uppercase font-medium">5-Min Pre-Calls</span>
            <div className="text-xl font-bold text-amber-400">{retrievalCount} Urgent</div>
          </div>
          <div className="w-px h-8 bg-white/10" />
          <div>
            <span className="text-[11px] text-gray-400 uppercase font-medium">On Racks</span>
            <div className="text-xl font-bold text-white">{activeCount} Items</div>
          </div>
        </div>
      </div>

      {/* Quick Check-In Form */}
      <form
        onSubmit={handleCheckIn}
        className="p-5 rounded-2xl bg-neutral-900/70 border border-white/10 grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
      >
        <div>
          <label className="text-xs font-medium text-gray-400 block mb-1">Rack & Hanger #</label>
          <input
            type="text"
            placeholder="e.g. Rack B • Hanger #118"
            value={rackInput}
            onChange={(e) => setRackInput(e.target.value)}
            className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            required
          />
        </div>
        <div>
          <label className="text-xs font-medium text-gray-400 block mb-1">Item Description</label>
          <input
            type="text"
            placeholder="e.g. Black Leather Jacket + Scarf"
            value={descInput}
            onChange={(e) => setDescInput(e.target.value)}
            className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            required
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-wider transition-colors"
        >
          + Issue Digital Hanger Ticket
        </button>
      </form>

      {/* Tickets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tickets.map((ticket) => {
          const isPreCall = ticket.status === 'RETRIEVAL_REQUESTED';
          const isPickedUp = ticket.status === 'PICKED_UP';

          return (
            <div
              key={ticket.id}
              className={`p-6 rounded-2xl border flex flex-col justify-between transition-all ${
                isPreCall
                  ? 'bg-amber-950/30 border-amber-500/60 shadow-lg shadow-amber-500/10'
                  : isPickedUp
                  ? 'bg-neutral-900/30 border-white/5 opacity-55'
                  : 'bg-neutral-900/80 border-white/10'
              }`}
            >
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <span className="font-mono text-sm font-black text-indigo-400">{ticket.ticketCode}</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      isPreCall
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse'
                        : isPickedUp
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-neutral-800 text-gray-300 border border-white/10'
                    }`}
                  >
                    {isPreCall ? 'Guest En Route (5m)' : isPickedUp ? 'Picked Up' : 'On Rack'}
                  </span>
                </div>

                <h3 className="text-base font-bold text-white mt-3">{ticket.rackLocation}</h3>
                <p className="text-sm text-gray-300 mt-1">{ticket.itemDescription}</p>
                <div className="mt-3 text-xs text-gray-500">
                  Guest: <span className="text-gray-300 font-medium">{ticket.guestName}</span>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-white/10">
                {!isPickedUp ? (
                  <button
                    onClick={() => handleHandOff(ticket.id)}
                    className={`w-full py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors ${
                      isPreCall
                        ? 'bg-amber-500 hover:bg-amber-400 text-black'
                        : 'bg-blue-600 hover:bg-blue-500 text-white'
                    }`}
                  >
                    {isPreCall ? 'Staged & Handed to Guest ✅' : 'Complete Pickup ✅'}
                  </button>
                ) : (
                  <div className="text-center text-xs text-emerald-400 font-semibold">
                    Returned to Guest
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
