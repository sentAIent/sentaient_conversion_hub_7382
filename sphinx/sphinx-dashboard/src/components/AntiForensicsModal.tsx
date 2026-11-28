// src/components/AntiForensicsModal.tsx
"use client";
import React, { useState, useEffect } from 'react';
import {
  Lock, Unlock, ShieldAlert, Key, Trash2, Eye, EyeOff,
  AlertOctagon, Plus, MapPin, X, Check, FileText
} from 'lucide-react';
import {
  AntiForensicsVault, VaultRecord
} from '../lib/defense/antiForensicsVault';

interface AntiForensicsModalProps {
  isOpen: boolean;
  onClose: () => void;
  mapCenter?: { lat: number; lon: number };
}

export function AntiForensicsModal({ isOpen, onClose, mapCenter }: AntiForensicsModalProps) {
  const [isUnlocked, setIsUnlocked] = useState(AntiForensicsVault.isVaultUnlocked());
  const [pinInput, setPinInput] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [records, setRecords] = useState<VaultRecord[]>([]);
  const [isAddingRecord, setIsAddingRecord] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState<VaultRecord['category']>('Tactical Waypoint');
  const [showDuressNotice, setShowDuressNotice] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setIsUnlocked(AntiForensicsVault.isVaultUnlocked());
    if (AntiForensicsVault.isVaultUnlocked()) {
      setRecords(AntiForensicsVault.getRecords());
    }
    setPinInput('');
    setErrorMessage(null);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDigit = (digit: string) => {
    if (pinInput.length < 4) {
      setPinInput(prev => prev + digit);
    }
  };

  const handleClearPin = () => {
    setPinInput('');
    setErrorMessage(null);
  };

  const handleUnlock = () => {
    if (pinInput.length < 4) {
      setErrorMessage('Enter 4-digit PIN');
      return;
    }

    const res = AntiForensicsVault.unlockWithPin(pinInput);
    if (res.isDuressTriggered) {
      setShowDuressNotice(true);
      setIsUnlocked(false);
      setRecords([]);
      return;
    }

    if (res.success) {
      setIsUnlocked(true);
      setRecords(AntiForensicsVault.getRecords());
      setErrorMessage(null);
    } else {
      setErrorMessage('Access Denied: Invalid Cryptographic Key');
      setPinInput('');
    }
  };

  const handleAddRecord = () => {
    if (!newTitle.trim() || !newContent.trim()) return;
    AntiForensicsVault.addRecord({
      title: newTitle.trim(),
      content: newContent.trim(),
      category: newCategory,
      coordinates: mapCenter ? { lat: mapCenter.lat, lon: mapCenter.lon } : undefined
    });
    setRecords(AntiForensicsVault.getRecords());
    setNewTitle('');
    setNewContent('');
    setIsAddingRecord(false);
  };

  const handleDeleteRecord = (id: string) => {
    AntiForensicsVault.deleteRecord(id);
    setRecords(AntiForensicsVault.getRecords());
  };

  const handleLock = () => {
    AntiForensicsVault.lockVault();
    setIsUnlocked(false);
    setRecords([]);
    setPinInput('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-3xl max-h-[92vh] bg-neutral-950 border border-purple-500/30 rounded-xl shadow-[0_0_50px_rgba(168,85,247,0.2)] flex flex-col overflow-hidden text-gray-200 font-sans">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-purple-500/20 bg-neutral-900/80 shrink-0">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/30 shadow-[0_0_12px_rgba(168,85,247,0.2)]">
              {isUnlocked ? <Unlock className="w-5 h-5 text-emerald-400" /> : <Lock className="w-5 h-5" />}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-wider text-white font-mono uppercase">
                  Cryptographic Vault & Anti-Forensics
                </h2>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
                  isUnlocked ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40' : 'bg-purple-950 text-purple-300 border border-purple-500/40'
                }`}>
                  {isUnlocked ? 'AES-256 UNLOCKED' : 'AIR-GAPPED ENCRYPTED'}
                </span>
              </div>
              <p className="text-xs text-gray-400 font-mono">
                Duress Panic Wipe • Zero-Storage Zeroization • Decoy Protective Shell
              </p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* DURESS PANIC NOTICE */}
        {showDuressNotice && (
          <div className="p-4 bg-red-950 border-b border-red-500/80 text-red-200 text-xs font-mono space-y-1 animate-pulse">
            <div className="font-bold flex items-center gap-2">
              <AlertOctagon className="w-4 h-4 text-red-400" />
              <span>DURESS PANIC PROTOCOL EXECUTED</span>
            </div>
            <p>
              Storage zeroized. Memory keys wiped with zero bytes. Decoy state presented to hostile party.
            </p>
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">

          {/* LOCKED STATE: NUMPAD PIN ENTRY (100% Zero-Slider Rule) */}
          {!isUnlocked ? (
            <div className="max-w-xs mx-auto py-6 space-y-5 font-mono text-center">
              <div className="space-y-1">
                <div className="text-sm font-bold text-white uppercase tracking-wider">Enter Master Vault PIN</div>
                <div className="text-[11px] text-gray-400">Default Auth PIN: 1337 • Panic Duress PIN: 9999</div>
              </div>

              {/* PIN Indicator Dots */}
              <div className="flex items-center justify-center gap-3">
                {[0, 1, 2, 3].map(i => (
                  <div
                    key={i}
                    className={`w-4 h-4 rounded-full border transition-all ${
                      pinInput.length > i
                        ? 'bg-purple-400 border-purple-300 shadow-[0_0_10px_rgba(168,85,247,0.5)]'
                        : 'bg-black/50 border-gray-700'
                    }`}
                  />
                ))}
              </div>

              {errorMessage && (
                <div className="text-xs text-red-400 font-bold">{errorMessage}</div>
              )}

              {/* Numeric Keypad Buttons (0 Sliders) */}
              <div className="grid grid-cols-3 gap-2 pt-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map(key => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      if (key === 'C') handleClearPin();
                      else if (key === 'OK') handleUnlock();
                      else handleDigit(key);
                    }}
                    className={`h-12 rounded-xl text-sm font-bold transition-all flex items-center justify-center ${
                      key === 'OK'
                        ? 'bg-purple-600 hover:bg-purple-500 text-white font-black'
                        : key === 'C'
                          ? 'bg-neutral-800 hover:bg-neutral-700 text-red-400'
                          : 'bg-neutral-900/80 hover:bg-neutral-800 border border-white/10 text-white active:scale-95'
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* UNLOCKED STATE: VAULT RECORDS MANAGEMENT */
            <div className="space-y-4 font-mono text-xs">
              <div className="flex items-center justify-between">
                <span className="text-emerald-300 font-bold uppercase text-[11px]">
                  Vault Entries ({records.length} Secure Records)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddingRecord(!isAddingRecord)}
                    className="px-2.5 py-1 rounded bg-purple-900/60 hover:bg-purple-800 border border-purple-500/50 text-purple-200 text-[10px] font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>New Record</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLock}
                    className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-gray-300 text-[10px] font-bold border border-white/10 flex items-center gap-1"
                  >
                    <Lock className="w-3 h-3" />
                    <span>Lock Vault</span>
                  </button>
                </div>
              </div>

              {/* Add Record Form */}
              {isAddingRecord && (
                <div className="p-4 rounded-xl bg-black/60 border border-purple-500/30 space-y-3">
                  <div className="text-white font-bold uppercase text-[11px]">Create Encrypted Vault Record:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['Tactical Waypoint', 'Cache Location', 'Mission Intel', 'Field Note', 'Comms Frequency'] as VaultRecord['category'][]).map(c => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewCategory(c)}
                        className={`px-2 py-0.5 rounded text-[10px] border transition-colors ${
                          newCategory === c
                            ? 'bg-purple-950 border-purple-400 text-purple-300 font-bold'
                            : 'bg-neutral-900 border-gray-800 text-gray-400'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    placeholder="Record title..."
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full px-3 py-1.5 bg-neutral-900 border border-white/15 rounded-lg text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-400"
                  />

                  <textarea
                    rows={3}
                    placeholder="Confidential coordinates, frequencies, or reconnaissance details..."
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    className="w-full px-3 py-1.5 bg-neutral-900 border border-white/15 rounded-lg text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-400 resize-none"
                  />

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAddingRecord(false)}
                      className="px-3 py-1 rounded bg-neutral-800 text-gray-400 text-[10px]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleAddRecord}
                      className="px-4 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white font-bold text-[10px]"
                    >
                      Save & Encrypt
                    </button>
                  </div>
                </div>
              )}

              {/* Records List */}
              <div className="space-y-2">
                {records.map(rec => (
                  <div key={rec.id} className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-500/30">
                          {rec.category}
                        </span>
                        <span className="font-bold text-white">{rec.title}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteRecord(rec.id)}
                        className="text-gray-500 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="text-gray-300 leading-relaxed text-xs">{rec.content}</p>

                    <div className="flex items-center justify-between text-[10px] text-gray-500 pt-1 border-t border-white/5">
                      <span>{rec.timestamp}</span>
                      {rec.coordinates && (
                        <span className="text-amber-400 flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {rec.coordinates.lat.toFixed(4)}°N, {rec.coordinates.lon.toFixed(4)}°W
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-white/10 bg-neutral-900/60 flex items-center justify-between shrink-0 font-mono text-xs">
          <span className="text-purple-300 text-[11px]">
            AES-GCM-256 Encryption • In-Memory Key Zeroization
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold transition-colors"
          >
            Acknowledge & Close
          </button>
        </div>

      </div>
    </div>
  );
}
