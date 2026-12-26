import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

const STREAM_URL_KEY = 'sphinx_uav_stream_url_v1';

export const DroneFeed: React.FC<{ onClose?: () => void }> = ({ onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [streamUrl, setStreamUrl] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return window.localStorage.getItem(STREAM_URL_KEY) || '';
  });
  const [activeUrl, setActiveUrl] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState('');
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    if (!activeUrl) return;
    let flvPlayer: any = null;
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/flv.js/1.6.2/flv.min.js';
    script.async = true;

    script.onload = () => {
      const flvjs = (window as any).flvjs;
      if (flvjs && flvjs.isSupported() && videoRef.current) {
        flvPlayer = flvjs.createPlayer({
          type: 'flv',
          isLive: true,
          url: activeUrl,
        });
        flvPlayer.attachMediaElement(videoRef.current);
        flvPlayer.load();
        flvPlayer.on(flvjs.Events.ERROR, (errType: string) => {
          setError(`Stream error: ${errType}`);
          setIsPlaying(false);
        });
        (videoRef.current as any).player = flvPlayer;
      } else {
        setError('flv.js not supported in this browser');
      }
    };

    document.body.appendChild(script);

    return () => {
      if (videoRef.current && (videoRef.current as any).player) {
        try {
          (videoRef.current as any).player.destroy();
        } catch {}
      }
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, [activeUrl]);

  if (!isVisible) return null;

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = streamUrl.trim();
    if (!clean) {
      setError('Enter an FLV/HTTP UAV stream URL first.');
      return;
    }
    setError('');
    setIsPlaying(false);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STREAM_URL_KEY, clean);
      } catch {}
    }
    setActiveUrl(clean);
  };

  return (
    <div className="fixed top-20 right-4 z-40 w-80 max-w-[calc(100vw-24px)] bg-black/95 border border-cyan-900 rounded-xl overflow-hidden shadow-[0_0_20px_rgba(8,145,178,0.35)] font-mono">
      <div className="bg-cyan-950/60 px-3 py-2 text-cyan-300 text-[11px] flex justify-between items-center border-b border-cyan-900">
        <span className="font-bold">UAV VIDEO INGEST {isPlaying ? '• LIVE' : '• STANDBY'}</span>
        <div className="flex items-center space-x-2">
          {isPlaying && <span className="animate-pulse text-red-400 text-[10px] font-bold">● LIVE</span>}
          <button
            type="button"
            data-testid="btn-close-drone-feed"
            onClick={() => {
              setIsVisible(false);
              if (onClose) onClose();
            }}
            className="text-cyan-400 hover:text-white transition-colors p-0.5 rounded cursor-pointer"
            title="Close UAV Feed"
          >
            <X size={14} />
          </button>
        </div>
      </div>
      <div className="relative w-full aspect-video bg-gray-950 flex items-center justify-center text-center px-3">
        {error ? (
          <span className="text-red-400 text-[10px] z-10">{error}</span>
        ) : !activeUrl ? (
          <span className="text-gray-400 text-[10px] z-10">NO STREAM CONFIGURED — ENTER UAV FLV URL BELOW</span>
        ) : !isPlaying ? (
          <span className="text-cyan-300 text-[10px] z-10">CONNECTING TO STREAM...</span>
        ) : null}
        <video
          ref={videoRef}
          className="absolute inset-0 w-full h-full object-cover z-0"
          autoPlay
          muted
          onPlay={() => {
            setIsPlaying(true);
            setError('');
          }}
        />
      </div>
      <form onSubmit={handleConnect} className="p-2 flex gap-1.5 border-t border-cyan-950 bg-black/80">
        <input
          type="url"
          value={streamUrl}
          onChange={(e) => setStreamUrl(e.target.value)}
          placeholder="http://localhost:8000/live/drone.flv"
          className="flex-1 min-w-0 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[10px] text-white focus:outline-none focus:border-cyan-400"
        />
        <button
          type="submit"
          className="px-2.5 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-black font-bold text-[10px] cursor-pointer shrink-0"
        >
          Connect
        </button>
      </form>
    </div>
  );
};
