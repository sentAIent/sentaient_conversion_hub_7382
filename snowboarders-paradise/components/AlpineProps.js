import React, { useMemo } from 'react';
import * as THREE from 'three';
import { getTerrainHeight } from './Terrain';
import { getZoneConfig } from './ZoneData';

// 1. Evergreen Alpine Pine Tree (Alaska, Baker, Tahoe, Whistler, Zermatt, NZ, Himalayas)
export const AlpinePineTree = ({ position, scale = 1.0 }) => {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 10, 0]}>
        <cylinderGeometry args={[2, 3.5, 20, 8]} />
        <meshStandardMaterial color="#2d1c0c" roughness={0.9} />
      </mesh>
      {[
        { y: 22, rB: 18, rT: 0, h: 22 },
        { y: 34, rB: 14, rT: 0, h: 20 },
        { y: 45, rB: 10, rT: 0, h: 18 },
        { y: 55, rB: 6,  rT: 0, h: 14 }
      ].map((tier, idx) => (
        <group key={idx} position={[0, tier.y, 0]}>
          <mesh position={[0, 0, 0]}>
            <coneGeometry args={[tier.rB, tier.h, 7]} />
            <meshStandardMaterial color="#063e26" roughness={0.8} />
          </mesh>
          <mesh position={[0, tier.h * 0.22, 0]}>
            <coneGeometry args={[tier.rB * 0.92, tier.h * 0.65, 7]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.5} metalness={0.02} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// 2. Golden Aspen Tree (Vail Back Bowls)
export const GoldenAspenTree = ({ position, scale = 1.0 }) => {
  return (
    <group position={position} scale={scale}>
      {/* White/cream chalky bark trunk */}
      <mesh position={[0, 14, 0]}>
        <cylinderGeometry args={[1.4, 2.2, 28, 7]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.95} />
      </mesh>
      {/* Black eye markings on bark */}
      {[8, 14, 20].map((by, i) => (
        <mesh key={i} position={[0, by, 0]}>
          <cylinderGeometry args={[1.5, 1.5, 1.2, 7]} />
          <meshBasicMaterial color="#1e293b" />
        </mesh>
      ))}
      {/* Shimmering autumn golden foliage clumps with snow dust */}
      {[
        { y: 24, r: 8.5 },
        { y: 32, r: 9.5 },
        { y: 40, r: 7.0 },
      ].map((clump, idx) => (
        <group key={idx} position={[0, clump.y, 0]}>
          <mesh>
            <dodecahedronGeometry args={[clump.r, 1]} />
            <meshStandardMaterial color="#eab308" roughness={0.65} />
          </mesh>
          <mesh position={[0, clump.r * 0.35, 0]}>
            <dodecahedronGeometry args={[clump.r * 0.85, 1]} />
            <meshStandardMaterial color="#fef08a" roughness={0.6} />
          </mesh>
          <mesh position={[0, clump.r * 0.65, 0]}>
            <coneGeometry args={[clump.r * 0.7, 4, 6]} />
            <meshStandardMaterial color="#ffffff" roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// 3. Japanese White Birch Tree (Niseko Grand Hirafu)
export const JapaneseWhiteBirch = ({ position, scale = 1.0 }) => {
  return (
    <group position={position} scale={scale}>
      {/* Slender snow-white birch trunk leaning naturally */}
      <mesh position={[0.8, 15, 0]} rotation={[0, 0, 0.05]}>
        <cylinderGeometry args={[1.1, 1.8, 30, 7]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </mesh>
      {/* Horizontal bark ring accents */}
      {[7, 13, 19, 25].map((by, i) => (
        <mesh key={i} position={[0.8, by, 0]}>
          <cylinderGeometry args={[1.2, 1.2, 0.8, 7]} />
          <meshBasicMaterial color="#334155" />
        </mesh>
      ))}
      {/* Tiered delicate snowy branch canopies */}
      {[
        { y: 22, r: 7.5, ox: -1.5 },
        { y: 29, r: 8.0, ox: 2.0 },
        { y: 36, r: 6.5, ox: -0.5 },
        { y: 42, r: 4.5, ox: 0.8 },
      ].map((canopy, idx) => (
        <group key={idx} position={[canopy.ox, canopy.y, 0]}>
          <mesh>
            <dodecahedronGeometry args={[canopy.r, 1]} />
            <meshStandardMaterial color="#64748b" roughness={0.8} />
          </mesh>
          <mesh position={[0, canopy.r * 0.4, 0]}>
            <coneGeometry args={[canopy.r * 0.95, canopy.r * 0.8, 6]} />
            <meshStandardMaterial color="#ffffff" roughness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// 4. Lenga Beech Tree (Patagonia Cerro Catedral)
export const LengaBeechTree = ({ position, scale = 1.0 }) => {
  return (
    <group position={position} scale={scale}>
      {/* Wind-bent, gnarled Patagonian trunk */}
      <mesh position={[-2.5, 12, 0]} rotation={[0, 0, -0.22]}>
        <cylinderGeometry args={[1.8, 3.2, 24, 7]} />
        <meshStandardMaterial color="#3f2e1e" roughness={0.95} />
      </mesh>
      {/* Compact, dense wind-sculpted leafy crown */}
      {[
        { y: 19, ox: -4.5, r: 9.0 },
        { y: 25, ox: -3.0, r: 10.0 },
        { y: 30, ox: -1.0, r: 7.5 },
      ].map((crown, idx) => (
        <group key={idx} position={[crown.ox, crown.y, 0]}>
          <mesh>
            <dodecahedronGeometry args={[crown.r, 1]} />
            <meshStandardMaterial color="#166534" roughness={0.85} />
          </mesh>
          <mesh position={[0, crown.r * 0.45, 0]}>
            <dodecahedronGeometry args={[crown.r * 0.8, 1]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// 5. Swiss Timber Chalet (Zermatt Matterhorn)
export const SwissChalet = ({ position = [120, -135, -1000] }) => {
  return (
    <group position={position}>
      {/* Lower stone masonry foundation */}
      <mesh position={[0, 12, 0]}>
        <boxGeometry args={[110, 24, 75]} />
        <meshStandardMaterial color="#475569" roughness={0.9} />
      </mesh>
      {/* Rich dark wood timbers */}
      <mesh position={[0, 36, 0]}>
        <boxGeometry args={[105, 26, 70]} />
        <meshStandardMaterial color="#451a03" roughness={0.8} />
      </mesh>
      {/* Gabled roof with heavy snow cap */}
      <mesh position={[0, 62, 0]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[65, 65, 82]} />
        <meshStandardMaterial color="#ffffff" roughness={0.4} metalness={0.02} />
      </mesh>
      {/* Wooden exterior balcony */}
      <mesh position={[0, 30, 37]}>
        <boxGeometry args={[95, 6, 8]} />
        <meshStandardMaterial color="#78350f" roughness={0.8} />
      </mesh>
      {/* Warm glowing alpine windows */}
      <mesh position={[-25, 34, 36]}>
        <planeGeometry args={[16, 14]} />
        <meshBasicMaterial color="#fef08a" />
      </mesh>
      <mesh position={[25, 34, 36]}>
        <planeGeometry args={[16, 14]} />
        <meshBasicMaterial color="#fef08a" />
      </mesh>
      <pointLight position={[0, 34, 45]} color="#f59e0b" intensity={5} distance={150} />
      {/* Swiss Flag Banner */}
      <group position={[48, 48, 38]}>
        <mesh position={[0, 0, 0]}>
          <planeGeometry args={[12, 12]} />
          <meshBasicMaterial color="#dc2626" side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0, 0.1]}>
          <planeGeometry args={[4, 10]} />
          <meshBasicMaterial color="#ffffff" side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0, 0.1]}>
          <planeGeometry args={[10, 4]} />
          <meshBasicMaterial color="#ffffff" side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
};

// 6. Japanese Torii Gate & Red Lanterns (Niseko Grand Hirafu)
export const JapaneseTorii = ({ position = [0, 1680, 520] }) => {
  return (
    <group position={position}>
      {/* Main Pillars */}
      <mesh position={[-32, 28, 0]}>
        <cylinderGeometry args={[2.5, 3.2, 56, 12]} />
        <meshStandardMaterial color="#dc2626" roughness={0.5} />
      </mesh>
      <mesh position={[32, 28, 0]}>
        <cylinderGeometry args={[2.5, 3.2, 56, 12]} />
        <meshStandardMaterial color="#dc2626" roughness={0.5} />
      </mesh>
      {/* Upper Crossbeam (Kasagi) with upturned curved ends */}
      <mesh position={[0, 56, 0]}>
        <boxGeometry args={[84, 5.5, 7]} />
        <meshStandardMaterial color="#dc2626" roughness={0.5} />
      </mesh>
      {/* Kasagi Snow Cap */}
      <mesh position={[0, 59.5, 0]}>
        <boxGeometry args={[86, 3, 8]} />
        <meshStandardMaterial color="#ffffff" roughness={0.3} />
      </mesh>
      {/* Lower Crossbeam (Nuki) */}
      <mesh position={[0, 44, 0]}>
        <boxGeometry args={[72, 4, 5]} />
        <meshStandardMaterial color="#dc2626" roughness={0.5} />
      </mesh>
      {/* Hanging Japanese Red Paper Lanterns */}
      {[-20, 20].map((lx, i) => (
        <group key={i} position={[lx, 38, 0]}>
          <mesh>
            <sphereGeometry args={[4, 12, 12]} />
            <meshStandardMaterial color="#ef4444" emissive="#b91c1c" emissiveIntensity={0.8} />
          </mesh>
          <pointLight color="#f87171" intensity={3} distance={60} />
        </group>
      ))}
    </group>
  );
};

// 7. Buddhist Stupa & Fluttering Prayer Flags (Himalayas Gulmarg/Annapurna)
export const BuddhistStupa = ({ position = [0, 1720, 520] }) => {
  return (
    <group position={position}>
      {/* Multi-tier square plinth */}
      <mesh position={[0, 8, 0]}>
        <boxGeometry args={[42, 16, 42]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.85} />
      </mesh>
      {/* Hemispherical white dome (Bum-pa) */}
      <mesh position={[0, 26, 0]}>
        <sphereGeometry args={[18, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#ffffff" roughness={0.4} />
      </mesh>
      {/* Golden spire tiers & pinnacle */}
      <mesh position={[0, 44, 0]}>
        <coneGeometry args={[5, 22, 12]} />
        <meshStandardMaterial color="#eab308" metalness={0.75} roughness={0.2} />
      </mesh>
      {/* Fluttering Prayer Flags (Blue, White, Red, Green, Yellow) */}
      {[
        { x1: -45, y1: 15, z1: 25, x2: 0, y2: 44, z2: 0 },
        { x1: 45, y1: 15, z1: 25, x2: 0, y2: 44, z2: 0 },
        { x1: 0, y1: 15, z1: -45, x2: 0, y2: 44, z2: 0 },
      ].map((line, idx) => (
        <group key={idx}>
          {["#3b82f6", "#ffffff", "#ef4444", "#22c55e", "#eab308"].map((col, flagIdx) => {
            const t = (flagIdx + 1) / 6;
            const fx = line.x1 + (line.x2 - line.x1) * t;
            const fy = line.y1 + (line.y2 - line.y1) * t;
            const fz = line.z1 + (line.z2 - line.z1) * t;
            return (
              <mesh key={flagIdx} position={[fx, fy - 1.5, fz]} rotation={[0.2, 0.4, 0.1]}>
                <planeGeometry args={[4.5, 3.2]} />
                <meshBasicMaterial color={col} side={THREE.DoubleSide} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
};

// 8. Whistler Inukshuk Stone Monument (Whistler Blackcomb)
export const WhistlerInukshuk = ({ position = [0, 1720, 520] }) => {
  return (
    <group position={position}>
      {/* Twin granite legs */}
      <mesh position={[-9, 14, 0]}>
        <boxGeometry args={[10, 28, 14]} />
        <meshStandardMaterial color="#334155" roughness={0.9} />
      </mesh>
      <mesh position={[9, 14, 0]}>
        <boxGeometry args={[10, 28, 14]} />
        <meshStandardMaterial color="#334155" roughness={0.9} />
      </mesh>
      {/* Torso cross-slab */}
      <mesh position={[0, 32, 0]}>
        <boxGeometry args={[36, 12, 16]} />
        <meshStandardMaterial color="#475569" roughness={0.88} />
      </mesh>
      {/* Outstretched arms */}
      <mesh position={[0, 42, 0]}>
        <boxGeometry args={[56, 10, 14]} />
        <meshStandardMaterial color="#1e293b" roughness={0.9} />
      </mesh>
      {/* Stone head */}
      <mesh position={[0, 52, 0]}>
        <dodecahedronGeometry args={[8, 1]} />
        <meshStandardMaterial color="#475569" roughness={0.9} />
      </mesh>
      {/* Summit snow cap */}
      <mesh position={[0, 58, 0]}>
        <coneGeometry args={[7, 4, 6]} />
        <meshStandardMaterial color="#ffffff" roughness={0.4} />
      </mesh>
    </group>
  );
};

// 9. Berber Stone Watchtower (Morocco Oukaïmeden)
export const BerberWatchtower = ({ position = [80, 1720, 520] }) => {
  return (
    <group position={position}>
      {/* Terracotta desert clay masonry base */}
      <mesh position={[0, 32, 0]}>
        <cylinderGeometry args={[14, 18, 64, 8]} />
        <meshStandardMaterial color="#9a3412" roughness={0.92} />
      </mesh>
      {/* Battlements / Crenellations */}
      <mesh position={[0, 66, 0]}>
        <cylinderGeometry args={[16, 14, 8, 8]} />
        <meshStandardMaterial color="#7c2d12" roughness={0.9} />
      </mesh>
      {/* Slit arrow windows */}
      {[24, 42, 54].map((wy, i) => (
        <mesh key={i} position={[0, wy, 15]}>
          <boxGeometry args={[3, 9, 2]} />
          <meshBasicMaterial color="#1c1917" />
        </mesh>
      ))}
      <pointLight position={[0, 68, 0]} color="#f97316" intensity={4} distance={90} />
    </group>
  );
};

// 10. Polar Research Station & Distant Icebergs (Antarctica Mount Vinson)
export const PolarResearchStation = ({ position = [90, -130, -960] }) => {
  return (
    <group position={position}>
      {/* High-visibility red geodesic dome hut */}
      <mesh position={[0, 18, 0]}>
        <sphereGeometry args={[24, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#dc2626" roughness={0.6} />
      </mesh>
      {/* Stilted steel foundation on ice pack */}
      {[-16, 16].map((sx, i) =>
        [-16, 16].map((sz, j) => (
          <mesh key={`${i}-${j}`} position={[sx, 4, sz]}>
            <cylinderGeometry args={[1.5, 1.5, 12, 6]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} />
          </mesh>
        ))
      )}
      {/* Meteorological radio mast & anemometer */}
      <mesh position={[0, 42, 0]}>
        <cylinderGeometry args={[0.8, 1.4, 38, 6]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} />
      </mesh>
      <pointLight position={[0, 60, 0]} color="#ef4444" intensity={5} distance={120} />
      {/* Large coastal blue icebergs in distant bay */}
      <group position={[-500, -80, -1200]}>
        <mesh position={[0, 60, 0]}>
          <dodecahedronGeometry args={[90, 1]} />
          <meshStandardMaterial color="#0284c7" roughness={0.2} metalness={0.1} />
        </mesh>
        <mesh position={[180, 80, -100]}>
          <dodecahedronGeometry args={[130, 1]} />
          <meshStandardMaterial color="#38bdf8" roughness={0.3} metalness={0.05} />
        </mesh>
      </group>
    </group>
  );
};

// 11. Olympic Monument (Lake Tahoe Palisades)
export const OlympicMonument = ({ position = [75, 1720, 520] }) => {
  return (
    <group position={position}>
      {/* Granite plinth */}
      <mesh position={[0, 12, 0]}>
        <boxGeometry args={[45, 24, 18]} />
        <meshStandardMaterial color="#475569" roughness={0.85} />
      </mesh>
      {/* Olympic Rings */}
      <group position={[0, 30, 9.2]}>
        {[
          { x: -14, y: 5, col: "#0284c7" },
          { x: 0,   y: 5, col: "#0f172a" },
          { x: 14,  y: 5, col: "#ef4444" },
          { x: -7,  y: -2, col: "#eab308" },
          { x: 7,   y: -2, col: "#22c55e" },
        ].map((ring, i) => (
          <mesh key={i} position={[ring.x, ring.y, 0]}>
            <torusGeometry args={[5, 0.9, 8, 20]} />
            <meshStandardMaterial color={ring.col} roughness={0.4} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

// 12. Mount Baker Wooden Road-Gap Bridge (Mount Baker)
export const WoodenRoadGap = ({ position = [0, 465, 465] }) => {
  return (
    <group position={position}>
      {/* Heavy timber support trestles */}
      <mesh position={[-25, -20, 0]}>
        <boxGeometry args={[6, 50, 14]} />
        <meshStandardMaterial color="#3f2e1e" roughness={0.9} />
      </mesh>
      <mesh position={[25, -20, 0]}>
        <boxGeometry args={[6, 50, 14]} />
        <meshStandardMaterial color="#3f2e1e" roughness={0.9} />
      </mesh>
      {/* Wood log kicker deck */}
      <mesh position={[0, 4, 0]} rotation={[0.15, 0, 0]}>
        <boxGeometry args={[58, 4, 38]} />
        <meshStandardMaterial color="#573b22" roughness={0.85} />
      </mesh>
      {/* Snow layer on deck */}
      <mesh position={[0, 7, 0]} rotation={[0.15, 0, 0]}>
        <boxGeometry args={[54, 2.5, 34]} />
        <meshStandardMaterial color="#ffffff" roughness={0.4} />
      </mesh>
    </group>
  );
};

// Unified Container Component for Regional Alpine Flora and Landmarks
export function AlpineZoneProps({ zoneId = 'alaska' }) {
  const cfg = getZoneConfig(zoneId);
  const treeType = cfg.treeType || 'pine';

  // Deterministic tree coordinates along left & right couloir borders
  const treePositions = useMemo(() => {
    const list = [];
    // Spaced out down the mountain from Z = 700 to Z = -850
    for (let z = 650; z > -850; z -= 55) {
      // Left couloir wall trees
      const xLeft = -38 - Math.sin(z * 0.02) * 18;
      const yLeft = getTerrainHeight(xLeft, z);
      list.push({ x: xLeft, y: yLeft, z, scale: 0.85 + (Math.abs(z) % 10) * 0.04 });

      // Right couloir wall trees
      const xRight = 38 + Math.cos(z * 0.02) * 18;
      const yRight = getTerrainHeight(xRight, z);
      list.push({ x: xRight, y: yRight, z, scale: 0.85 + ((Math.abs(z) + 5) % 10) * 0.04 });
    }
    return list;
  }, [zoneId]);

  const TreeComponent =
    treeType === 'aspen'
      ? GoldenAspenTree
      : treeType === 'birch'
      ? JapaneseWhiteBirch
      : treeType === 'beech'
      ? LengaBeechTree
      : AlpinePineTree;

  return (
    <group>
      {/* Regional Tree Forest */}
      {treePositions.map((pos, idx) => (
        <TreeComponent key={idx} position={[pos.x, pos.y, pos.z]} scale={pos.scale} />
      ))}

      {/* Regional Cultural Landmarks */}
      {(zoneId === 'niseko' || zoneId === 'hakuba') && (
        <JapaneseTorii position={[0, getTerrainHeight(0, 520), 520]} />
      )}
      {(zoneId === 'zermatt' || zoneId === 'chamonix') && (
        <SwissChalet position={[95, getTerrainHeight(95, -780), -780]} />
      )}
      {zoneId === 'nepal' && (
        <BuddhistStupa position={[0, getTerrainHeight(0, 510), 510]} />
      )}
      {zoneId === 'baker' && (
        <WoodenRoadGap position={[0, getTerrainHeight(0, 460) + 12, 460]} />
      )}
      {zoneId === 'tahoe' && (
        <OlympicMonument position={[65, getTerrainHeight(65, 520), 520]} />
      )}
      {zoneId === 'antarctica' && (
        <PolarResearchStation position={[80, getTerrainHeight(80, -820), -820]} />
      )}
    </group>
  );
}
