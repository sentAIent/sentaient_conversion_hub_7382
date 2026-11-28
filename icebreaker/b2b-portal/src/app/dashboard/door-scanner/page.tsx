"use client";

import React, { useState, useEffect, useRef } from 'react';
import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { useActiveVenueId, useVenueSSE } from '@/lib/useActiveVenue';

const GET_VENUE_DOOR_STATS = gql`
  query GetVenueDoorStats($venueId: String!) {
    getVenueDoorStats(venueId: $venueId) {
      venueId
      currentOccupancy
      maxCapacity
      todayAdmitted
    }
  }
`;

const UPDATE_VENUE_OCCUPANCY = gql`
  mutation UpdateVenueOccupancy($venueId: String!, $delta: Int!) {
    updateVenueOccupancy(venueId: $venueId, delta: $delta) {
      venueId
      currentOccupancy
      maxCapacity
      todayAdmitted
    }
  }
`;

const VALIDATE_DOOR_PASS = gql`
  mutation ValidateDoorPass($passId: String!, $venueId: String!) {
    validateDoorPass(passId: $passId, venueId: $venueId) {
      valid
      title
      details
      passId
      holderName
      passType
      admittedCount
      timestamp
    }
  }
`;

interface ScanLog {
  id: string;
  passId: string;
  holder: string;
  type: string;
  time: string;
  status: 'valid' | 'invalid';
}

const INITIAL_LOGS: ScanLog[] = [
  { id: '1', passId: 'VIP-9941-X', holder: 'Alex Reviewer', type: 'VIP Line-Skip', time: '11:42:15 PM', status: 'valid' },
  { id: '2', passId: 'GW-7382-ALL', holder: 'Sophia Rodriguez', type: 'Golden Wristband', time: '11:38:02 PM', status: 'valid' },
  { id: '3', passId: 'TAB-BOOTH-4', holder: 'Liam Chen', type: 'Table Auction Winner (6 Guests)', time: '11:25:40 PM', status: 'valid' },
  { id: '4', passId: 'EXP-992-B', holder: 'Jordan Lee', type: 'Express Drink Voucher', time: '11:14:18 PM', status: 'valid' },
];

export default function DoorScannerPage() {
  const DEFAULT_VENUE_ID = useActiveVenueId();
  const { data: statsData, refetch } = useQuery<any>(GET_VENUE_DOOR_STATS, {
    variables: { venueId: DEFAULT_VENUE_ID },
    pollInterval: 5000,
  });
  useVenueSSE(DEFAULT_VENUE_ID, () => refetch());
  const [updateOccupancy] = useMutation<any>(UPDATE_VENUE_OCCUPANCY);
  const [validatePassMutation] = useMutation<any>(VALIDATE_DOOR_PASS);

  const [headcount, setHeadcount] = useState(284);
  const [maxCapacity, setMaxCapacity] = useState(320);
  const [passInput, setPassInput] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [logs, setLogs] = useState<ScanLog[]>(INITIAL_LOGS);
  const [lastScanResult, setLastScanResult] = useState<{
    valid: boolean;
    title: string;
    details: string;
  } | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const toggleCamera = async () => {
    if (cameraActive) {
      stopCamera();
      return;
    }
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 100);
      if ('BarcodeDetector' in window) {
        const detector = new (window as any).BarcodeDetector({ formats: ['qr_code'] });
        const scanTick = async () => {
          if (!streamRef.current || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              handleVerifyPass(codes[0].rawValue);
              stopCamera();
              return;
            }
          } catch {
            // Ignore single-frame decode errors
          }
          if (streamRef.current) requestAnimationFrame(scanTick);
        };
        requestAnimationFrame(scanTick);
      }
    } catch {
      setCameraError('Camera permission denied or unavailable. Enter Pass ID manually.');
    }
  };

  useEffect(() => {
    if (statsData?.getVenueDoorStats) {
      setHeadcount(statsData.getVenueDoorStats.currentOccupancy);
      setMaxCapacity(statsData.getVenueDoorStats.maxCapacity);
    }
  }, [statsData]);

  const handleAdjust = async (delta: number) => {
    setHeadcount((prev) => Math.max(0, Math.min(maxCapacity, prev + delta)));
    try {
      const res = await updateOccupancy({ variables: { venueId: DEFAULT_VENUE_ID, delta } });
      if (res.data?.updateVenueOccupancy) {
        setHeadcount(res.data.updateVenueOccupancy.currentOccupancy);
      }
    } catch {
      // Optimistic state preserved when offline
    }
  };

  const handleVerifyPass = async (codeToVerify?: string) => {
    const code = (codeToVerify || passInput).trim().toUpperCase();
    if (!code) return;

    let scanTitle = '✅ ACCESS GRANTED: VIP LINE-SKIP';
    let scanDetails = `Pass #${code} • Priority Admitted • 1 Guest`;
    let holderName = 'Staff Verified Guest';
    let passType = code.startsWith('GW') ? 'Golden Wristband' : code.startsWith('TAB') ? 'Table Auction' : 'VIP Line-Skip';
    let admittedCount = code.startsWith('TAB') ? 6 : 1;
    let timestamp = new Date().toLocaleTimeString();

    try {
      const res = await validatePassMutation({ variables: { passId: code, venueId: DEFAULT_VENUE_ID } });
      const result = res.data?.validateDoorPass;
      if (result) {
        scanTitle = result.title;
        scanDetails = result.details;
        holderName = result.holderName;
        passType = result.passType;
        admittedCount = result.admittedCount;
        timestamp = result.timestamp;
      }
    } catch {
      if (code.startsWith('GW')) {
        scanTitle = '🎟️ ACCESS GRANTED: GOLDEN WRISTBAND';
        scanDetails = `Pass #${code} • All-Access District Passholder • Priority Admitted`;
      } else if (code.startsWith('TAB')) {
        scanTitle = '🍾 TABLE AUCTION CONFIRMED';
        scanDetails = `Pass #${code} • Booth #4 Lead • 6 Guests Admitted • Escort to VIP Section`;
      }
    }

    setLastScanResult({
      valid: true,
      title: scanTitle,
      details: scanDetails,
    });

    setHeadcount((prev) => Math.min(maxCapacity, prev + admittedCount));

    const newLog: ScanLog = {
      id: Date.now().toString(),
      passId: code,
      holder: holderName,
      type: passType,
      time: timestamp,
      status: 'valid',
    };

    setLogs([newLog, ...logs]);
    setPassInput('');
  };

  const occupancyPercent = Math.round((headcount / maxCapacity) * 100);

  return (
    <div className="p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 bg-[#00ffcc]/10 border border-[#00ffcc]/30 px-3 py-1 rounded-full text-[#00ffcc] text-xs font-bold mb-2">
            <span>⚡ LIVE DOORKEEPER CONSOLE</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white">Bouncer Fast-Scan Terminal</h1>
          <p className="text-white/60 text-sm mt-1">High-speed guest verification & live capacity headcount</p>
        </div>

        {/* Live Occupancy Status */}
        <div className="bg-[#111827] border border-white/10 rounded-2xl p-4 flex items-center gap-6">
          <div>
            <div className="text-xs font-bold text-white/50 tracking-wider">OCCUPANCY</div>
            <div className="text-2xl font-black text-white">
              {headcount} <span className="text-sm font-normal text-white/40">/ {maxCapacity} ({occupancyPercent}%)</span>
            </div>
          </div>
          <div className={`px-3 py-1.5 rounded-lg text-xs font-bold ${occupancyPercent > 90 ? 'bg-red-500/20 text-red-400 border border-red-500/40' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'}`}>
            {occupancyPercent > 90 ? 'NEAR CAPACITY' : 'SMOOTH ENTRY'}
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Left: Headcount Clicker & Scanner */}
        <div className="space-y-6">
          {/* Quick Headcount Clicker Card */}
          <div className="bg-[#0f172a] border border-white/10 rounded-2xl p-6">
            <h3 className="text-sm font-bold text-white/60 tracking-wider mb-4">DOOR HEADCOUNT CLICKER</h3>
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => handleAdjust(-1)}
                className="py-6 px-4 bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 rounded-xl text-red-400 font-extrabold text-xl flex flex-col items-center justify-center transition-all active:scale-95"
              >
                <span className="text-3xl mb-1">-1</span>
                <span className="text-xs uppercase tracking-wider">Guest Exit</span>
              </button>

              <button
                onClick={() => handleAdjust(1)}
                className="py-6 px-4 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 rounded-xl text-emerald-400 font-extrabold text-xl flex flex-col items-center justify-center transition-all active:scale-95"
              >
                <span className="text-3xl mb-1">+1</span>
                <span className="text-xs uppercase tracking-wider">Guest Entry</span>
              </button>
            </div>
          </div>

          {/* Quick Code Verifier */}
          <div className="bg-[#0f172a] border border-white/10 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white/60 tracking-wider">QR / PASS CODE VERIFICATION</h3>
              <button
                onClick={toggleCamera}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  cameraActive
                    ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                    : 'bg-blue-600/20 text-blue-400 border border-blue-500/40 hover:bg-blue-600/30'
                }`}
              >
                {cameraActive ? 'Stop Camera' : '📷 Live Camera Scan'}
              </button>
            </div>
            {cameraError && (
              <p className="text-xs text-amber-400 mb-3">{cameraError}</p>
            )}
            {cameraActive && (
              <div className="mb-4 overflow-hidden rounded-xl border border-[#00ffcc]/40 bg-black">
                <video ref={videoRef} className="w-full h-48 object-cover" playsInline muted />
              </div>
            )}
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                placeholder="Scan or enter Pass ID (e.g. VIP-8841-X)..."
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleVerifyPass()}
                className="flex-1 bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/40 focus:outline-none focus:border-[#00ffcc]"
              />
              <button
                onClick={() => handleVerifyPass()}
                className="bg-[#00ffcc] text-black font-extrabold px-6 py-3 rounded-xl hover:bg-[#00ffcc]/90 transition-all"
              >
                Verify
              </button>
            </div>

            {/* Quick Test Chips */}
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="text-white/40 py-1">Quick Test:</span>
              <button
                onClick={() => handleVerifyPass('VIP-8841-X')}
                className="bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1 rounded-lg text-white/80"
              >
                Scan VIP Pass
              </button>
              <button
                onClick={() => handleVerifyPass('GW-7382-ALL')}
                className="bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1 rounded-lg text-amber-300"
              >
                Scan Golden Wristband
              </button>
              <button
                onClick={() => handleVerifyPass('TAB-BOOTH-4')}
                className="bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1 rounded-lg text-purple-300"
              >
                Scan Table Auction (6p)
              </button>
            </div>
          </div>

          {/* Scan Result Feedback Alert */}
          {lastScanResult && (
            <div className="bg-emerald-500/10 border-2 border-emerald-500 rounded-2xl p-6 animate-fadeIn">
              <h4 className="text-lg font-black text-emerald-400 mb-1">{lastScanResult.title}</h4>
              <p className="text-white/80 text-sm">{lastScanResult.details}</p>
            </div>
          )}
        </div>

        {/* Right: Real-Time Door Entry Log */}
        <div className="bg-[#0f172a] border border-white/10 rounded-2xl p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white/60 tracking-wider">LIVE DOOR ENTRY LOG</h3>
            <span className="text-xs text-[#00ffcc] font-mono animate-pulse">● LIVE STREAM</span>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto max-h-[460px]">
            {logs.map((log) => (
              <div
                key={log.id}
                className="bg-black/40 border border-white/5 rounded-xl p-3 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs">
                    ✓
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">{log.holder}</div>
                    <div className="text-xs text-white/50">{log.type} • {log.passId}</div>
                  </div>
                </div>
                <div className="text-xs font-mono text-white/40">{log.time}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
