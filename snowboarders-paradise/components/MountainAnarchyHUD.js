// GTA-Style Unstrap & Mountain Anarchy HUD + Red Bull Cinema Preset Switcher
import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import {
  WEAPONS,
  WEAPON_ORDER,
  getAnarchyRuntime,
  setAnarchyRuntime,
  subscribeAnarchy,
  toggleUnstrapMode,
  cycleWeaponMode,
  getHeatTierLabel,
} from '../services/anarchyCombatEngine';
import { getCinemaPreset } from '../services/alpineVisuals';
import { soundEngine } from './SoundEngine';

export function MountainAnarchyHUD({ skyMode = 'RED_BULL_CINEMA', onCycleSky }) {
  const [anarchy, setAnarchy] = useState(() => getAnarchyRuntime());

  useEffect(() => {
    setAnarchy(getAnarchyRuntime());
    return subscribeAnarchy((next) => {
      setAnarchy(next);
    });
  }, []);

  const cinemaPreset = getCinemaPreset(skyMode);

  const handleToggleUnstrap = () => {
    if (typeof window === 'undefined') return;
    if (window.playerRidingSnowmobile || window.playerRidingSnowcat || window.playerPilotingHeli || window.playerRidingGondola) {
      return;
    }
    const p = window.playerWorldPos || { x: 0, y: 0, z: 900, rotationY: Math.PI };
    const next = toggleUnstrapMode(getAnarchyRuntime(), p, p.rotationY ?? Math.PI);
    setAnarchyRuntime(next, true);
    if (next.isUnstrapped) {
      soundEngine.playPop?.();
    } else {
      soundEngine.playCarabinerSnap?.();
    }
  };

  const handleSelectWeapon = (weaponId) => {
    setAnarchyRuntime(cycleWeaponMode(getAnarchyRuntime(), weaponId), true);
  };

  const handleAttack = (kind) => {
    if (typeof window !== 'undefined' && window.triggerAnarchyAttack) {
      window.triggerAnarchyAttack(kind);
    }
  };

  const hpPct = Math.max(0, Math.min(100, ((anarchy.hp ?? 100) / (anarchy.maxHp || 100)) * 100));
  const stamPct = Math.max(0, Math.min(100, ((anarchy.stamina ?? 100) / (anarchy.maxStamina || 100)) * 100));
  const ragePct = Math.max(0, Math.min(100, anarchy.rage || 0));
  const stars = Math.max(0, Math.min(5, anarchy.wantedStars || 0));
  const heatTier = getHeatTierLabel(stars);

  return (
    <View style={styles.root} pointerEvents="box-none">
      {/* Always-visible compact bottom-left quick bar (clear of top nav & bottom-right MOUNTAIN OPS) */}
      <View style={styles.quickBar} pointerEvents="box-none">
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleToggleUnstrap}
          style={[styles.quickBtn, anarchy.isUnstrapped ? styles.unstrapActiveBtn : styles.unstrapIdleBtn]}
        >
          <Text style={styles.quickBtnIcon}>{anarchy.isUnstrapped ? '🏂' : '🥊'}</Text>
          <Text style={[styles.quickBtnText, anarchy.isUnstrapped && { color: '#fef2f2' }]}>
            {anarchy.isUnstrapped ? 'STRAP IN [F]' : 'UNSTRAP / FIGHT [F]'}
          </Text>
        </TouchableOpacity>

        {onCycleSky && (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onCycleSky}
            style={[styles.quickBtn, styles.cinemaBtn]}
          >
            <Text style={styles.cinemaBtnText}>{cinemaPreset.shortLabel} [L]</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Active GTA Mountain Anarchy Combat HUD */}
      {anarchy.isUnstrapped && (
        <>
          {/* Top-Right GTA Wanted Stars & Anarchy Heat */}
          <View style={styles.wantedCard} pointerEvents="none">
            <View style={styles.starsRow}>
              {[0, 1, 2, 3, 4].map((idx) => (
                <Text
                  key={idx}
                  style={[styles.starGlyph, idx < stars ? styles.starLit : styles.starDim]}
                >
                  ★
                </Text>
              ))}
            </View>
            <Text style={styles.heatLabel}>{heatTier}</Text>
            <View style={styles.scoreRow}>
              <Text style={styles.scoreText}>ANARCHY {(anarchy.anarchyScore || 0).toLocaleString()}</Text>
              {(anarchy.koStreak || 0) > 0 && (
                <Text style={styles.streakBadge}>KO ×{anarchy.koStreak}</Text>
              )}
            </View>
          </View>

          {/* Left-Edge Live Brawl Feed */}
          {Array.isArray(anarchy.brawlFeed) && anarchy.brawlFeed.length > 0 && (
            <View style={styles.feedWrap} pointerEvents="none">
              {anarchy.brawlFeed.slice(0, 4).map((item, i) => (
                <View key={item.id || i} style={[styles.feedItem, { opacity: Math.max(0.45, 1 - i * 0.18) }]}>
                  <Text style={styles.feedText}>{item.text}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Bottom-Center Health / Stamina / Weapon Strip / Action Buttons */}
          <View style={styles.combatBar} pointerEvents="box-none">
            {/* Status Meters */}
            <View style={styles.metersRow} pointerEvents="none">
              <View style={styles.meterWrap}>
                <Text style={styles.meterLabel}>HP {Math.round(anarchy.hp ?? 100)}</Text>
                <View style={styles.meterTrack}>
                  <View style={[styles.meterFill, { width: `${hpPct}%`, backgroundColor: hpPct < 30 ? '#ef4444' : '#22c55e' }]} />
                </View>
              </View>
              <View style={styles.meterWrap}>
                <Text style={styles.meterLabel}>STAM</Text>
                <View style={styles.meterTrack}>
                  <View style={[styles.meterFill, { width: `${stamPct}%`, backgroundColor: '#38bdf8' }]} />
                </View>
              </View>
              <View style={styles.meterWrap}>
                <Text style={styles.meterLabel}>RAGE</Text>
                <View style={styles.meterTrack}>
                  <View style={[styles.meterFill, { width: `${ragePct}%`, backgroundColor: '#f59e0b' }]} />
                </View>
              </View>
            </View>

            {/* Weapon Selector */}
            <View style={styles.weaponsRow}>
              {WEAPON_ORDER.map((wId) => {
                const w = WEAPONS[wId];
                const active = anarchy.weaponMode === wId;
                return (
                  <TouchableOpacity
                    key={wId}
                    onPress={() => handleSelectWeapon(wId)}
                    style={[styles.weaponBtn, active && styles.weaponBtnActive]}
                  >
                    <Text style={[styles.weaponBtnText, active && { color: '#fef08a' }]}>
                      {w.icon} {w.label} [{w.hotkey}]
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Action Triggers */}
            <View style={styles.actionsRow}>
              <TouchableOpacity onPress={() => handleAttack('LIGHT')} style={[styles.actionBtn, styles.punchBtn]}>
                <Text style={styles.actionBtnText}>PUNCH [M / CLICK]</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleAttack('HEAVY')} style={[styles.actionBtn, styles.smashBtn]}>
                <Text style={styles.actionBtnText}>SMASH [SHIFT]</Text>
              </TouchableOpacity>
              <View style={[styles.actionBtn, styles.dodgeHint]}>
                <Text style={styles.actionBtnText}>BLOCK [Q]</Text>
              </View>
            </View>
          </View>

          {/* Fullscreen WASTED Banner */}
          {anarchy.status === 'WASTED' && (
            <View style={styles.wastedOverlay} pointerEvents="none">
              <Text style={styles.wastedTitle}>WASTED</Text>
              <Text style={styles.wastedSub}>ALPINE MEDEVAC RESPAWN IN {(anarchy.wastedTimer || 0).toFixed(1)}s</Text>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9998,
    pointerEvents: 'box-none',
  },
  quickBar: {
    position: 'absolute',
    left: 18,
    bottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  unstrapIdleBtn: {
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    borderColor: '#f59e0b',
  },
  unstrapActiveBtn: {
    backgroundColor: 'rgba(185, 28, 28, 0.94)',
    borderColor: '#fca5a5',
  },
  quickBtnIcon: {
    fontSize: 15,
  },
  quickBtnText: {
    color: '#fbbf24',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  cinemaBtn: {
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    borderColor: 'rgba(56, 189, 248, 0.55)',
  },
  cinemaBtnText: {
    color: '#e0f2fe',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  wantedCard: {
    position: 'absolute',
    top: 66,
    right: 18,
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    borderWidth: 1.5,
    borderColor: 'rgba(245, 158, 11, 0.65)',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignItems: 'flex-end',
  },
  starsRow: {
    flexDirection: 'row',
    gap: 3,
  },
  starGlyph: {
    fontSize: 20,
    fontWeight: '900',
  },
  starLit: {
    color: '#facc15',
    textShadowColor: 'rgba(234, 179, 8, 0.8)',
    textShadowRadius: 8,
  },
  starDim: {
    color: 'rgba(148, 163, 184, 0.35)',
  },
  heatLabel: {
    color: '#fca5a5',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.1,
    marginTop: 2,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  scoreText: {
    color: '#f8fafc',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  streakBadge: {
    backgroundColor: '#dc2626',
    color: '#fff',
    fontSize: 10,
    fontWeight: '900',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  feedWrap: {
    position: 'absolute',
    left: 18,
    bottom: 84,
    gap: 4,
    maxWidth: 260,
  },
  feedItem: {
    backgroundColor: 'rgba(15, 23, 42, 0.82)',
    borderLeftWidth: 3,
    borderLeftColor: '#f59e0b',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
  },
  feedText: {
    color: '#fef3c7',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  combatBar: {
    position: 'absolute',
    bottom: 22,
    left: '50%',
    transform: [{ translateX: -190 }],
    width: 380,
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    borderWidth: 1.5,
    borderColor: 'rgba(248, 113, 113, 0.5)',
    borderRadius: 14,
    padding: 10,
    gap: 7,
  },
  metersRow: {
    flexDirection: 'row',
    gap: 8,
  },
  meterWrap: {
    flex: 1,
  },
  meterLabel: {
    color: '#e2e8f0',
    fontSize: 9,
    fontWeight: '900',
    marginBottom: 2,
    letterSpacing: 0.5,
  },
  meterTrack: {
    height: 7,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    borderRadius: 4,
  },
  weaponsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  weaponBtn: {
    flex: 1,
    paddingVertical: 5,
    borderRadius: 7,
    backgroundColor: 'rgba(30, 41, 59, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.25)',
    alignItems: 'center',
  },
  weaponBtnActive: {
    backgroundColor: 'rgba(180, 83, 9, 0.65)',
    borderColor: '#facc15',
  },
  weaponBtnText: {
    color: '#cbd5e1',
    fontSize: 9,
    fontWeight: '800',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 7,
    alignItems: 'center',
  },
  punchBtn: {
    backgroundColor: '#dc2626',
  },
  smashBtn: {
    backgroundColor: '#d97706',
  },
  dodgeHint: {
    backgroundColor: 'rgba(51, 65, 85, 0.9)',
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  wastedOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(127, 29, 29, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  wastedTitle: {
    color: '#fef2f2',
    fontSize: 72,
    fontWeight: '900',
    letterSpacing: 8,
    textShadowColor: '#000',
    textShadowRadius: 24,
  },
  wastedSub: {
    color: '#fde68a',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 2,
    marginTop: 8,
  },
});
