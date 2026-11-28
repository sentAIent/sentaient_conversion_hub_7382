import React, { useState, useEffect, useRef } from 'react';
import {
  ShamirCryptoVaultEngine,
  ShamirThresholdPreset,
  ShamirVaultState,
} from '../lib/defense/shamirCryptoVaultEngine';

interface ShamirCryptoVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFocusCache?: (coords: [number, number]) => void;
}

export const ShamirCryptoVaultModal: React.FC<ShamirCryptoVaultModalProps> = ({
  isOpen,
  onClose,
  onFocusCache,
}) => {
  const [state, setState] = useState<ShamirVaultState>(ShamirCryptoVaultEngine.getState());
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmBurn, setConfirmBurn] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const refreshState = () => {
    setState(ShamirCryptoVaultEngine.getState());
  };

  useEffect(() => {
    if (isOpen) {
      refreshState();
    }
  }, [isOpen]);

  // Draw optical QR matrix on canvas
  useEffect(() => {
    if (!isOpen || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 160;
    canvas.width = size;
    canvas.height = size;

    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, size, size);

    if (state.isZeroized) {
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CRYPTO PURGED', size / 2, size / 2);
      return;
    }

    const gridSize = 16;
    const cellSize = size / gridSize;

    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        const isCorner =
          (r < 4 && c < 4) ||
          (r < 4 && c >= gridSize - 4) ||
          (r >= gridSize - 4 && c < 4);
        const rand = (r * 31 + c * 17 + state.thresholdK * 13) % 7;
        const fill = isCorner || rand < 3;
        ctx.fillStyle = fill ? '#a855f7' : '#18181b';
        ctx.fillRect(c * cellSize + 1, r * cellSize + 1, cellSize - 2, cellSize - 2);
      }
    }
  }, [isOpen, state.isZeroized, state.thresholdK]);

  if (!isOpen) return null;

  const handlePresetSelect = (p: ShamirThresholdPreset) => {
    ShamirCryptoVaultEngine.setPreset(p);
    refreshState();
    setStatusMessage(`Threshold scheme set to ${p.replace('_', ' ')}`);
    setTimeout(() => setStatusMessage(null), 2000);
  };

  const handleCopyShare = (shareIndex: number, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(shareIndex);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleZeroize = () => {
    if (!confirmBurn) {
      setConfirmBurn(true);
      setTimeout(() => setConfirmBurn(false), 4000);
      return;
    }
    ShamirCryptoVaultEngine.triggerZeroization();
    setConfirmBurn(false);
    refreshState();
    setStatusMessage('🚨 ZEROIZATION COMPLETE: All memory, keys, and cached shares permanently destroyed');
  };

  const handleReset = () => {
    ShamirCryptoVaultEngine.resetVault();
    refreshState();
    setStatusMessage('Vault re-initialized with standard OPORD keys');
    setTimeout(() => setStatusMessage(null), 2000);
  };

  return (
    <div
      data-testid="shamir-crypto-vault-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-zinc-950/95 border border-purple-800/80 rounded-xl shadow-[0_0_35px_rgba(168,85,247,0.35)] text-gray-200 overflow-hidden font-mono">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-purple-800/60 bg-gradient-to-r from-zinc-950 via-purple-950/40 to-zinc-950">
          <div className="flex items-center gap-3">
            <span className="text-xl">🔐</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-wider text-purple-300">
                  TACTICAL CRYPTO VAULT // SHAMIR (S3) THRESHOLD
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-700 font-bold">
                  GF(256) THRESHOLD {state.thresholdK}-OF-{state.totalN}
                </span>
                {state.isZeroized && (
                  <span className="animate-pulse text-[10px] px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-500 font-bold">
                    🚨 ZEROIZED / PURGED
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-400">
                Air-gapped k-of-n secret sharing, optical QR distribution, & emergency cryptographic burn
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="shamir-modal-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-zinc-800/70 border border-transparent hover:border-zinc-700 transition"
          >
            ✕
          </button>
        </div>

        {/* Status Toast */}
        {statusMessage && (
          <div className="px-5 py-2 bg-purple-950/60 border-b border-purple-800/40 text-xs text-purple-300">
            ℹ {statusMessage}
          </div>
        )}

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Controls Bar: Threshold Chips & Zeroize Burn Button */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Threshold Selector Chips */}
            <div className="md:col-span-2 p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/60 flex flex-col gap-2">
              <span className="text-[11px] text-gray-400 uppercase">
                Threshold Cryptography Scheme (k-of-n):
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: '2_OF_3', label: '2-OF-3 SQUAD' },
                    { id: '3_OF_5', label: '3-OF-5 PLATOON' },
                    { id: '4_OF_7', label: '4-OF-7 COMMAND' },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={state.isZeroized}
                    onClick={() => handlePresetSelect(preset.id)}
                    className={`py-2 px-1 text-xs font-bold rounded border transition truncate ${
                      state.preset === preset.id
                        ? 'bg-purple-950 text-purple-300 border-purple-500 shadow-md shadow-purple-950'
                        : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:border-zinc-700 hover:text-gray-200'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Emergency Zeroization Burn */}
            <div className="p-3.5 rounded-lg border border-red-900/60 bg-red-950/20 flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-red-300 uppercase block">
                  Anti-Tamper Zeroization
                </span>
                <span className="text-[10px] text-gray-400">
                  Instant irreversible purge of tactical secrets and volatile keys
                </span>
              </div>
              <div className="mt-2 flex gap-1.5">
                {state.isZeroized ? (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="w-full py-1.5 rounded bg-zinc-800 text-gray-200 border border-zinc-600 hover:bg-zinc-700 text-xs font-bold transition"
                  >
                    RESTORE DEMO VAULT
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="shamir-zeroize-btn"
                    onClick={handleZeroize}
                    className={`w-full py-1.5 rounded text-xs font-bold border transition ${
                      confirmBurn
                        ? 'bg-red-600 text-white border-red-400 animate-pulse'
                        : 'bg-red-950 text-red-300 border-red-700 hover:bg-red-900'
                    }`}
                  >
                    {confirmBurn ? 'CONFIRM PURGE BURN!' : '🔥 ZEROIZE VAULT'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Optical Matrix QR Canvas & Secret Readout */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/60 flex flex-col items-center justify-center gap-2">
              <span className="text-[11px] text-gray-400 uppercase">Air-Gapped Optical Matrix</span>
              <canvas
                ref={canvasRef}
                className="w-40 h-40 rounded border border-purple-900/80 shadow-md shadow-purple-950"
              />
              <span className="text-[10px] text-purple-400">Scan via Tactical Device Camera</span>
            </div>

            <div className="md:col-span-2 p-3.5 rounded-lg border border-zinc-800 bg-zinc-900/60 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                  <span className="text-xs font-bold uppercase text-purple-300">
                    Vault Secret Payload (Decrypted State)
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-gray-300">
                    AES-256-GCM
                  </span>
                </div>
                <div className="mt-3 p-3 rounded bg-zinc-950 border border-zinc-800 text-xs text-gray-200 break-words font-mono">
                  {state.isZeroized ? (
                    <span className="text-red-400 font-bold">
                      [DATA PURGED - CRYPTOGRAPHIC COLLAPSE EXECUTED]
                    </span>
                  ) : (
                    state.unlockedPayload
                  )}
                </div>
              </div>

              <div className="text-[11px] text-gray-400">
                Polynomial threshold ensures zero information leakage if fewer than {state.thresholdK} shares are captured.
              </div>
            </div>
          </div>

          {/* Generated Tactical Shares List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span className="uppercase font-bold text-purple-300">
                Distributed Key Shares ({state.activeShares.length} Field Shares Generated)
              </span>
              <span>Any {state.thresholdK} Required for Reassembly</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {state.activeShares.map((share) => (
                <div
                  key={share.shareIndex}
                  className="p-3 rounded-lg border border-zinc-800 bg-zinc-900/50 flex items-center justify-between text-xs hover:border-purple-700/60 transition"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.2 rounded bg-purple-950 text-purple-300 border border-purple-700 font-bold text-[10px]">
                        SHARE #{share.shareIndex}
                      </span>
                      <span className="font-bold text-gray-200">{share.assignedRole}</span>
                    </div>
                    <span className="text-[11px] text-gray-400 block font-mono">
                      {share.shareData}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyShare(share.shareIndex, share.shareData)}
                    className="px-2.5 py-1 rounded bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 text-gray-200 text-[11px] font-bold transition shrink-0 ml-2"
                  >
                    {copiedIndex === share.shareIndex ? 'COPIED!' : 'COPY'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-800/80 bg-zinc-950 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-gray-500 text-[11px] flex items-center gap-2">
            <span>CRYPTO: SHAMIR GF(256) / RFC-5869</span>
            <span>•</span>
            <span className="text-purple-400">ZERO-SLIDER VERIFIED</span>
          </div>
          <button
            type="button"
            data-testid="shamir-modal-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-purple-950 text-purple-300 border border-purple-600 hover:bg-purple-900 font-bold transition"
          >
            DISMISS OVERLAY
          </button>
        </div>
      </div>
    </div>
  );
};
export default ShamirCryptoVaultModal;
