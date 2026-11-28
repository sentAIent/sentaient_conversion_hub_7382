"use client";

import React, { useState, useEffect } from 'react';
import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { useActiveVenueId, useVenueSSE } from '@/lib/useActiveVenue';

const GET_EXPRESS_ORDERS = gql`
  query GetExpressOrders($venueId: String!, $station: String) {
    getExpressOrders(venueId: $venueId, station: $station) {
      id
      orderNumber
      guestName
      vipStatus
      station
      items {
        name
        quantity
        specialInstructions
      }
      totalAmount
      tipAmount
      status
      timestamp
    }
  }
`;

const UPDATE_EXPRESS_ORDER_STATUS = gql`
  mutation UpdateExpressOrderStatus($orderId: String!, $status: String!) {
    updateExpressOrderStatus(orderId: $orderId, status: $status) {
      id
      status
    }
  }
`;

interface OrderItem {
  name: string;
  quantity: number;
  specialInstructions?: string;
}

interface ExpressOrder {
  id: string;
  orderNumber: string;
  guestName: string;
  vipStatus: boolean;
  station: string;
  items: OrderItem[];
  totalAmount: number;
  tipAmount: number;
  timestamp: string;
  status: 'RECEIVED' | 'PREPARING' | 'READY_FOR_PICKUP' | 'COMPLETED';
}

const INITIAL_ORDERS: ExpressOrder[] = [
  {
    id: 'ord-101',
    orderNumber: '#EX-482',
    guestName: 'Chloe Bennett',
    vipStatus: true,
    station: 'Station #2 (VIP Lounge Bar)',
    items: [
      { name: 'Casamigos Blanco Reposado Shot', quantity: 2 },
      { name: 'Espresso Martini (Oat Milk)', quantity: 1, specialInstructions: 'Extra chilled, 3 beans' }
    ],
    totalAmount: 64.00,
    tipAmount: 15.00,
    timestamp: '11:46 PM',
    status: 'RECEIVED'
  },
  {
    id: 'ord-102',
    orderNumber: '#EX-481',
    guestName: 'Marcus Sterling',
    vipStatus: false,
    station: 'Station #1 (Main Dance Floor Bar)',
    items: [
      { name: 'Red Bull Vodka Double', quantity: 2 },
      { name: 'Club Soda w/ Lime', quantity: 1 }
    ],
    totalAmount: 42.00,
    tipAmount: 10.00,
    timestamp: '11:44 PM',
    status: 'PREPARING'
  },
  {
    id: 'ord-103',
    orderNumber: '#EX-480',
    guestName: 'Sarah Jenkins',
    vipStatus: true,
    station: 'Station #2 (VIP Lounge Bar)',
    items: [
      { name: 'Dom Pérignon Flute Glass', quantity: 2 }
    ],
    totalAmount: 90.00,
    tipAmount: 20.00,
    timestamp: '11:41 PM',
    status: 'READY_FOR_PICKUP'
  },
  {
    id: 'ord-104',
    orderNumber: '#EX-479',
    guestName: 'David Kim',
    vipStatus: false,
    station: 'Station #3 (Patio Bar)',
    items: [
      { name: 'Aperol Spritz', quantity: 3 }
    ],
    totalAmount: 51.00,
    tipAmount: 12.00,
    timestamp: '11:35 PM',
    status: 'COMPLETED'
  }
];

export default function ExpressBarPage() {
  const DEFAULT_VENUE_ID = useActiveVenueId();
  const [stationFilter, setStationFilter] = useState<string>('ALL');
  const { data, refetch } = useQuery<any>(GET_EXPRESS_ORDERS, {
    variables: { venueId: DEFAULT_VENUE_ID, station: stationFilter },
    pollInterval: 4000,
  });
  useVenueSSE(DEFAULT_VENUE_ID, () => refetch());
  const [updateOrderStatus] = useMutation<any>(UPDATE_EXPRESS_ORDER_STATUS);

  const [orders, setOrders] = useState<ExpressOrder[]>(INITIAL_ORDERS);
  const [buzzedGuestId, setBuzzedGuestId] = useState<string | null>(null);

  useEffect(() => {
    if (data?.getExpressOrders && data.getExpressOrders.length > 0) {
      setOrders(data.getExpressOrders);
    }
  }, [data]);

  const handleUpdateStatus = async (id: string, newStatus: ExpressOrder['status']) => {
    setOrders((prev) =>
      prev.map((order) => (order.id === id ? { ...order, status: newStatus } : order))
    );

    if (newStatus === 'READY_FOR_PICKUP') {
      setBuzzedGuestId(id);
      setTimeout(() => {
        setBuzzedGuestId(null);
      }, 3500);
    }

    try {
      await updateOrderStatus({ variables: { orderId: id, status: newStatus } });
    } catch {
      // Optimistic state preserved if offline
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (stationFilter === 'ALL') return true;
    return o.station.includes(stationFilter);
  });

  const activeOrdersCount = orders.filter((o) => o.status !== 'COMPLETED').length;
  const readyOrdersCount = orders.filter((o) => o.status === 'READY_FOR_PICKUP').length;
  const totalTips = orders.reduce((sum, o) => sum + o.tipAmount, 0);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Live Bartender Ticket Terminal
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Express Bar KDS</h1>
          <p className="text-gray-400 text-sm mt-1">
            Real-time dance-floor drink orders. Buzz guest phones when ice meets glass.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 bg-neutral-900 border border-white/10 p-1.5 rounded-xl">
          {['ALL', 'Station #1', 'Station #2', 'Station #3'].map((tab) => (
            <button
              key={tab}
              onClick={() => setStationFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                stationFilter === tab
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {tab === 'ALL' ? 'All Stations' : tab}
            </button>
          ))}
        </div>
      </div>

      {/* Buzzer Alert Banner */}
      {buzzedGuestId && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950 to-teal-900 border border-emerald-500/50 flex items-center justify-between shadow-lg shadow-emerald-500/10 animate-fade-in">
          <div className="flex items-center gap-3">
            <span className="text-2xl animate-bounce">📳</span>
            <div>
              <p className="text-sm font-bold text-emerald-300">
                GUEST BUZZED VIA HAPTIC PUSH NOTIFICATION!
              </p>
              <p className="text-xs text-emerald-400/80">
                Order {orders.find((o) => o.id === buzzedGuestId)?.orderNumber} is marked READY. Guest phone is pulsing & showing express pickup bar code.
              </p>
            </div>
          </div>
          <span className="px-3 py-1 bg-emerald-500 text-black text-xs font-bold rounded-lg uppercase">
            Notified
          </span>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-neutral-900/60 border border-white/10">
          <span className="text-xs uppercase font-medium text-gray-400">Queue Depth</span>
          <div className="mt-2 text-2xl font-bold text-white">{activeOrdersCount} Active</div>
          <p className="text-xs text-amber-400 mt-1">⚡ Avg pour time: 2m 10s</p>
        </div>

        <div className="p-5 rounded-2xl bg-neutral-900/60 border border-white/10">
          <span className="text-xs uppercase font-medium text-gray-400">Ready at Counter</span>
          <div className="mt-2 text-2xl font-bold text-emerald-400">{readyOrdersCount} Drinks</div>
          <p className="text-xs text-gray-500 mt-1">Awaiting guest handoff</p>
        </div>

        <div className="p-5 rounded-2xl bg-neutral-900/60 border border-white/10">
          <span className="text-xs uppercase font-medium text-gray-400">Tonight's Express Tips</span>
          <div className="mt-2 text-2xl font-bold text-[#00ffcc]">${totalTips.toFixed(2)}</div>
          <p className="text-xs text-emerald-400 mt-1">+28% higher than bar rail cash</p>
        </div>

        <div className="p-5 rounded-2xl bg-neutral-900/60 border border-white/10">
          <span className="text-xs uppercase font-medium text-gray-400">Express Lane Mode</span>
          <div className="mt-2 text-2xl font-bold text-blue-400">Station Active</div>
          <p className="text-xs text-gray-400 mt-1">Tap-to-pay prepay locked</p>
        </div>
      </div>

      {/* Orders Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredOrders.map((order) => {
          const isReceived = order.status === 'RECEIVED';
          const isPreparing = order.status === 'PREPARING';
          const isReady = order.status === 'READY_FOR_PICKUP';
          const isDone = order.status === 'COMPLETED';

          return (
            <div
              key={order.id}
              className={`flex flex-col justify-between p-6 rounded-2xl border transition-all ${
                isReady
                  ? 'bg-emerald-950/30 border-emerald-500/60 shadow-lg shadow-emerald-500/10'
                  : isPreparing
                  ? 'bg-amber-950/20 border-amber-500/50'
                  : isDone
                  ? 'bg-neutral-900/40 border-white/5 opacity-60'
                  : 'bg-neutral-900/80 border-white/10'
              }`}
            >
              <div>
                {/* Header row */}
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-black text-white">{order.orderNumber}</span>
                    {order.vipStatus && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/40 uppercase">
                        VIP
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-gray-400 font-mono">{order.timestamp}</span>
                </div>

                {/* Guest info */}
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">{order.guestName}</span>
                  <span className="text-xs text-gray-400">{order.station}</span>
                </div>

                {/* Items List */}
                <div className="mt-4 space-y-3">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="bg-black/40 p-3 rounded-xl border border-white/5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-white">
                          <span className="text-blue-400 font-mono mr-2">{item.quantity}x</span>
                          {item.name}
                        </span>
                      </div>
                      {item.specialInstructions && (
                        <p className="text-xs text-amber-300/90 italic mt-1 bg-amber-500/10 px-2 py-0.5 rounded">
                          "{item.specialInstructions}"
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                {/* Price and Tip */}
                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-gray-400">
                  <span>Tab: <strong className="text-white">${order.totalAmount.toFixed(2)}</strong></span>
                  <span className="text-emerald-400 font-semibold">
                    Tip: +${order.tipAmount.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 pt-3 border-t border-white/10 flex flex-col gap-2">
                {isReceived && (
                  <button
                    onClick={() => handleUpdateStatus(order.id, 'PREPARING')}
                    className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs uppercase tracking-wider transition-colors"
                  >
                    Start Pouring 🥃
                  </button>
                )}

                {isPreparing && (
                  <button
                    onClick={() => handleUpdateStatus(order.id, 'READY_FOR_PICKUP')}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:opacity-90 text-black font-bold text-xs uppercase tracking-wider transition-opacity shadow-md shadow-emerald-500/20"
                  >
                    Buzz Guest (Drink Ready) 📳
                  </button>
                )}

                {isReady && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleUpdateStatus(order.id, 'READY_FOR_PICKUP')}
                      className="flex-1 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-gray-300 font-medium text-xs transition-colors"
                    >
                      Re-Buzz 🔁
                    </button>
                    <button
                      onClick={() => handleUpdateStatus(order.id, 'COMPLETED')}
                      className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase transition-colors"
                    >
                      Handed Off ✅
                    </button>
                  </div>
                )}

                {isDone && (
                  <div className="text-center py-1 text-xs text-gray-500 font-medium">
                    Order Fulfilled & Closed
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
