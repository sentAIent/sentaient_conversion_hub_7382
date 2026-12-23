import React from 'react';
import Icon from './AppIcon';

export default function PyramidFullMayaLauncher() {
  return (
    <a
      href="/maya/index.html?mayaApp=pyramid"
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-cyan-500 to-purple-600 text-white text-xs font-bold shadow-lg shadow-cyan-950/50 hover:opacity-95 transition-all"
    >
      <Icon name="Sparkles" size={14} />
      <span>Open Full 3D Maya Studio</span>
    </a>
  );
}
