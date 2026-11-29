import React from 'react';

const HologramGuide = ({ appId, position }) => {
  // Lightweight spatial anchor placeholder for per-world hologram placement.
  return (
    <group position={position}>
    </group>
  );
};

export default HologramGuide;
