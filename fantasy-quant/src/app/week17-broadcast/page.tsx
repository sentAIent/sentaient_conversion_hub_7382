import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import InteractiveBroadcastPlayer from '@/components/maya/InteractiveBroadcastPlayer';
import type { InteractiveBroadcastIndex } from '@/lib/maya/interactiveBroadcastTypes';

export const metadata: Metadata = {
  title: 'Week 17 Interactive Maya Broadcast | FantasyQuant',
  description:
    'Watch authentic Maya 3D avatars break down Championship Week 17 with instant skip to every player, team, matchup, and prop bet.',
};

export const dynamic = 'force-dynamic';

function loadBroadcastIndex(): InteractiveBroadcastIndex {
  const jsonPath = path.join(
    process.cwd(),
    'public/downloads/fantasyquant-week17-championship-chapters.json'
  );
  const raw = fs.readFileSync(jsonPath, 'utf8');
  return JSON.parse(raw) as InteractiveBroadcastIndex;
}

export default function Week17BroadcastPage() {
  const initialIndex = loadBroadcastIndex();
  return <InteractiveBroadcastPlayer initialIndex={initialIndex} />;
}
