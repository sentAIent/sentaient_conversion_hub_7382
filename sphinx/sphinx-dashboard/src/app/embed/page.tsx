'use client';
import dynamic from 'next/dynamic';

const SphinxEmbedWidget = dynamic(() => import('@/components/SphinxEmbedWidget'), {
  ssr: false,
  loading: () => (
    <div className="h-dvh w-screen bg-[#040914] flex items-center justify-center text-cyan-400 font-mono text-xs">
      LOADING SPHINX EMBED...
    </div>
  ),
});

export default function SphinxEmbedPage() {
  return <SphinxEmbedWidget />;
}
