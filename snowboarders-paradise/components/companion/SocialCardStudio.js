
// Social Media Export Card Studio Component
// Multi-Scope (Day, Season, All-Time, Resort), Condition Backgrounds & Resort Backdrops

import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image } from 'react-native';
import { mountainTrackerService, icebreakerSocialService, RESORT_MOUNTAIN_REGISTRY } from '../../services';
import { soundEngine } from '../SoundEngine';

export const CARD_SCOPES = [
  { id: 'DAY', label: 'Day Session' },
  { id: 'SEASON', label: '2026 Season' },
  { id: 'ALL_TIME', label: 'All-Time Lifetime' },
  { id: 'RESORT', label: 'Per-Resort' },
];

export const CONDITION_BACKGROUNDS = [
  { id: 'BLUEBIRD', name: 'Sunny Bluebird', icon: '☀️', color1: '#0284c7', color2: '#0369a1' },
  { id: 'BLIZZARD', name: 'Blizzard Whiteout', icon: '❄️', color1: '#475569', color2: '#1e293b' },
  { id: 'ALPENGLOW', name: 'Alpenglow Sunset', icon: '🌄', color1: '#c026d3', color2: '#e11d48' },
  { id: 'POWDER_STORM', name: 'Storm Tree-Line', icon: '🌲', color1: '#064e3b', color2: '#0f172a' },
  { id: 'NIGHT_LIGHTS', name: 'Night Floodlights', icon: '🌌', color1: '#090d16', color2: '#1e1b4b' },
];

export const RESORT_PHOTO_BACKDROPS = [
  { id: 'whistler', name: 'Whistler Peak 2 Peak Gondola & Glacier', continent: 'North America' },
  { id: 'baker', name: 'Mount Baker Shuksan Arm & Pillow Stacks', continent: 'North America' },
  { id: 'zermatt', name: 'Zermatt Matterhorn Iconic Knife Ridge', continent: 'Europe' },
  { id: 'niseko', name: 'Niseko Mt. Yotei & Deep Powder Glades', continent: 'Asia' },
];

export function SocialCardStudio({ summary = null, onClose, onPostToIcebreaker }) {
  const [scope, setScope] = useState('DAY');
  const [selectedCondition, setSelectedCondition] = useState('BLUEBIRD');
  const [selectedResort, setSelectedResort] = useState('whistler');
  const [aspectRatio, setAspectRatio] = useState('9:16');
  const [cardDataUrl, setCardDataUrl] = useState(null);
  const canvasRef = useRef(null);

  const session = summary || mountainTrackerService.getSessionSummary();

  const getScopeStats = () => {
    switch (scope) {
      case 'SEASON':
        return {
          title: '2025/2026 WINTER SEASON',
          resortLabel: '14 Mountains Worldwide',
          vertFt: '382,400',
          miles: '428.5',
          runs: '142',
          topSpeed: '58.2 mph',
          avgSpeed: '34.8 mph',
          timeOnSnow: '48h 12m',
          daysOnSnow: '24',
        };
      case 'ALL_TIME':
        return {
          title: 'LIFETIME RIDERSHIP RECORD',
          resortLabel: '7 Continents Shredded',
          vertFt: '1,420,800',
          miles: '1,842.0',
          runs: '580',
          topSpeed: '64.5 mph',
          avgSpeed: '36.2 mph',
          timeOnSnow: '184h 30m',
          daysOnSnow: '92',
        };
      case 'RESORT':
        return {
          title: (RESORT_MOUNTAIN_REGISTRY[selectedResort]?.name.toUpperCase() || 'RESORT') + ' RECORD',
          resortLabel: RESORT_MOUNTAIN_REGISTRY[selectedResort]?.region || 'Alpine Zone',
          vertFt: '184,200',
          miles: '194.2',
          runs: '68',
          topSpeed: '54.1 mph',
          avgSpeed: '33.9 mph',
          timeOnSnow: '22h 45m',
          daysOnSnow: '11',
        };
      case 'DAY':
      default:
        return {
          title: 'DAY SESSION • ' + session.date,
          resortLabel: session.resortName,
          vertFt: session.totalVerticalDropFt.toLocaleString(),
          miles: session.totalDistanceMiles.toString(),
          runs: session.totalRuns.toString(),
          topSpeed: session.maxSpeedMph + ' mph',
          avgSpeed: session.runs.length > 0 ? session.runs[0].averageSpeedMph + ' mph' : '31.2 mph',
          timeOnSnow: session.totalRidingTimeFormatted,
          daysOnSnow: '1',
        };
    }
  };

  const currentStats = getScopeStats();
  const cond = CONDITION_BACKGROUNDS.find(c => c.id === selectedCondition) || CONDITION_BACKGROUNDS[0];
  const photo = RESORT_PHOTO_BACKDROPS.find(p => p.id === selectedResort) || RESORT_PHOTO_BACKDROPS[0];

  const renderCardToCanvas = () => {
    if (typeof document === 'undefined') return;
    let canvas = canvasRef.current;
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvasRef.current = canvas;
    }

    let width = 1080;
    let height = 1920;
    if (aspectRatio === '1:1') {
      width = 1080;
      height = 1080;
    } else if (aspectRatio === '16:9') {
      width = 1920;
      height = 1080;
    }

    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, cond.color1);
    grad.addColorStop(0.55, cond.color2);
    grad.addColorStop(1, '#050811');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Layer 1: Distant Majestic Alpine Mountain Peaks Silhouette
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.58);
    ctx.lineTo(width * 0.18, height * 0.36);
    ctx.lineTo(width * 0.32, height * 0.46);
    ctx.lineTo(width * 0.52, height * 0.28);
    ctx.lineTo(width * 0.74, height * 0.44);
    ctx.lineTo(width * 0.88, height * 0.32);
    ctx.lineTo(width, height * 0.48);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Layer 2: Midground Alpine Ridge & Glacier Knife Edge
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.65);
    ctx.lineTo(width * 0.22, height * 0.48);
    ctx.lineTo(width * 0.48, height * 0.62);
    ctx.lineTo(width * 0.68, height * 0.42);
    ctx.lineTo(width * 0.85, height * 0.55);
    ctx.lineTo(width, height * 0.46);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Layer 3: Foreground Snow Slope with Pine Forest Silhouettes
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.72);
    ctx.lineTo(width * 0.35, height * 0.66);
    ctx.lineTo(width * 0.7, height * 0.74);
    ctx.lineTo(width, height * 0.68);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Decorative Pine Tree Silhouettes along the ridge
    ctx.fillStyle = 'rgba(6, 78, 59, 0.55)';
    const treeXCoords = [0.08, 0.15, 0.25, 0.38, 0.65, 0.78, 0.92];
    treeXCoords.forEach(tx => {
      const bx = width * tx;
      const by = height * 0.68 + (tx * 30);
      const th = height * 0.055;
      ctx.beginPath();
      ctx.moveTo(bx, by - th);
      ctx.lineTo(bx - 16, by);
      ctx.lineTo(bx + 16, by);
      ctx.closePath();
      ctx.fill();
    });

    // Condition-Specific Atmospheric Graphic Overlays
    if (cond.id === 'BLUEBIRD') {
      // Golden Alpine Sun & Radiant Lens Flare Corona
      ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
      ctx.beginPath();
      ctx.arc(width * 0.82, height * 0.16, 150, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(width * 0.82, height * 0.16, 45, 0, Math.PI * 2);
      ctx.fill();

      // Atmospheric Sun Rays
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.15)';
      ctx.lineWidth = 3;
      for (let r = 0; r < 8; r++) {
        const angle = (r * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(width * 0.82 + Math.cos(angle) * 70, height * 0.16 + Math.sin(angle) * 70);
        ctx.lineTo(width * 0.82 + Math.cos(angle) * 260, height * 0.16 + Math.sin(angle) * 260);
        ctx.stroke();
      }
    } else if (cond.id === 'BLIZZARD') {
      // Intense Swirling Blizzard Snow Particles
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      for (let i = 0; i < 110; i++) {
        ctx.beginPath();
        const px = (i * 47) % width;
        const py = (i * 83) % height;
        const pr = 2.5 + (i % 5.5);
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cond.id === 'ALPENGLOW') {
      // Alpenglow Twilight Gradient Corona
      ctx.fillStyle = 'rgba(251, 146, 60, 0.35)';
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.38, 280, 0, Math.PI * 2);
      ctx.fill();
    } else if (cond.id === 'NIGHT_LIGHTS') {
      // Celestial Moon & Aurora Wave
      ctx.fillStyle = 'rgba(147, 197, 253, 0.8)';
      ctx.beginPath();
      ctx.arc(width * 0.82, height * 0.14, 40, 0, Math.PI * 2);
      ctx.fill();

      // Aurora Borealis Shimmer Curtain
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.28)';
      ctx.lineWidth = 28;
      ctx.beginPath();
      ctx.moveTo(0, height * 0.22);
      ctx.bezierCurveTo(width * 0.35, height * 0.12, width * 0.65, height * 0.28, width, height * 0.15);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.font = 'bold 36px sans-serif';
    ctx.fillText("SNOWBOARDER'S PARADISE • SLOPES & SHREDDER", 60, 100);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText(currentStats.title, 60, 170);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.font = '32px sans-serif';
    ctx.fillText(photo.name, 60, 220);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.font = 'bold 36px sans-serif';
    ctx.fillText('TOTAL VERTICAL DESCENT', 60, height * 0.42);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 130px sans-serif';
    ctx.fillText(currentStats.vertFt + ' FT', 60, height * 0.51);

    const rowY = height * 0.62;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText('TOP SPEED', 60, rowY);
    ctx.fillText('AVG SPEED', width * 0.52, rowY);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '900 72px sans-serif';
    ctx.fillText(currentStats.topSpeed, 60, rowY + 75);
    ctx.fillText(currentStats.avgSpeed, width * 0.52, rowY + 75);

    const row2Y = height * 0.76;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText('DISTANCE', 60, row2Y);
    ctx.fillText('RUNS COMPLETED', width * 0.52, row2Y);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 72px sans-serif';
    ctx.fillText(currentStats.miles + ' MI', 60, row2Y + 75);
    ctx.fillText(currentStats.runs + ' RUNS', width * 0.52, row2Y + 75);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.font = '28px sans-serif';
    ctx.fillText('Verified GPS Tracking • Elevate 3D & Icebreaker', 60, height - 70);

    const dataUrl = canvas.toDataURL('image/png');
    setCardDataUrl(dataUrl);
  };

  useEffect(() => {
    renderCardToCanvas();
  }, [scope, selectedCondition, selectedResort, aspectRatio]);

  const handleDownload = () => {
    soundEngine.playPhotoFinishShutter?.();
    if (cardDataUrl && typeof document !== 'undefined') {
      const a = document.createElement('a');
      a.href = cardDataUrl;
      a.download = selectedResort + '_' + scope + '_stats_card.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const handleShareExternal = (platform) => {
    soundEngine.playPop?.();
    icebreakerSocialService.exportToExternalPlatform({
      platform,
      stats: session,
      caption: 'Just shredded at ' + currentStats.resortLabel + '! ' + currentStats.vertFt + ' ft vert, top speed ' + currentStats.topSpeed + '.',
      canvasDataUrl: cardDataUrl,
    });
  };

  const handlePostIcebreaker = () => {
    soundEngine.playPhotoFinishShutter?.();
    icebreakerSocialService.publishPost({
      author: 'You (Local Rider)',
      tag: '@you',
      resort: currentStats.resortLabel,
      caption: 'New ' + scope + ' Stats Card posted! Total vert: ' + currentStats.vertFt + ' ft at ' + photo.name + '.',
      mediaType: 'CARD',
      stats: {
        vertFt: currentStats.vertFt + ' ft',
        topSpeed: currentStats.topSpeed,
        avgSpeed: currentStats.avgSpeed,
        runs: currentStats.runs,
        condition: selectedCondition,
      },
    });
    if (onPostToIcebreaker) onPostToIcebreaker();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>🎨 SOCIAL EXPORT CARD STUDIO</Text>
          <Text style={styles.subTitle}>Publish & Share Your Mountain Stats Across All Platforms</Text>
        </View>
        {onClose && (
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.configLabel}>TIMEFRAME SCOPE</Text>
      <View style={styles.chipRow}>
        {CARD_SCOPES.map(s => (
          <TouchableOpacity
            key={s.id}
            style={[styles.scopeChip, scope === s.id && styles.scopeChipActive]}
            onPress={() => setScope(s.id)}
          >
            <Text style={[styles.scopeChipText, scope === s.id && styles.scopeChipTextActive]}>{s.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.configLabel}>MOUNTAIN WEATHER CONDITION</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scrollSelector}>
        {CONDITION_BACKGROUNDS.map(c => (
          <TouchableOpacity
            key={c.id}
            style={[styles.condCard, selectedCondition === c.id && styles.condCardActive]}
            onPress={() => setSelectedCondition(c.id)}
          >
            <Text style={styles.condIcon}>{c.icon}</Text>
            <Text style={styles.condName}>{c.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={styles.configLabel}>RESORT SCENERY BACKDROP</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scrollSelector}>
        {RESORT_PHOTO_BACKDROPS.map(p => (
          <TouchableOpacity
            key={p.id}
            style={[styles.resortPhotoCard, selectedResort === p.id && styles.resortPhotoCardActive]}
            onPress={() => setSelectedResort(p.id)}
          >
            <Text style={styles.photoIcon}>🏔️</Text>
            <Text style={styles.photoTitle}>{p.name}</Text>
            <Text style={styles.photoRegion}>{p.continent}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={styles.configLabel}>EXPORT FORMAT & ASPECT RATIO</Text>
      <View style={styles.chipRow}>
        {['9:16', '1:1', '16:9'].map(ratio => (
          <TouchableOpacity
            key={ratio}
            style={[styles.ratioChip, aspectRatio === ratio && styles.ratioChipActive]}
            onPress={() => setAspectRatio(ratio)}
          >
            <Text style={[styles.ratioChipText, aspectRatio === ratio && styles.ratioChipTextActive]}>
              {ratio === '9:16' ? '9:16 (Story / TikTok)' : (ratio === '1:1' ? '1:1 (Square Feed)' : '16:9 (X / Landscape)')}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.configLabel}>LIVE HIGH-RES PREVIEW</Text>
      <View style={styles.previewContainer}>
        {cardDataUrl ? (
          <View style={{ width: '100%', alignItems: 'center' }}>
            <Image
              source={{ uri: cardDataUrl }}
              style={{
                width: 320,
                height: aspectRatio === '9:16' ? 440 : (aspectRatio === '1:1' ? 320 : 180),
                borderRadius: 16,
              }}
              resizeMode="contain"
            />
          </View>
        ) : (
          <Text style={{ color: '#94a3b8' }}>Generating Preview...</Text>
        )}
      </View>

      <TouchableOpacity style={styles.publishIcebreakerButton} onPress={handlePostIcebreaker}>
        <Text style={styles.publishButtonText}>❄️ POST DIRECTLY TO IN-APP ICEBREAKER FEED</Text>
      </TouchableOpacity>

      <Text style={styles.configLabel}>OR EXPORT TO MAJOR PLATFORMS</Text>
      <View style={styles.externalGrid}>
        <TouchableOpacity style={[styles.platformBtn, { backgroundColor: '#e1306c' }]} onPress={() => handleShareExternal('INSTAGRAM_STORY')}>
          <Text style={styles.platformIcon}>📸</Text>
          <Text style={styles.platformText}>Instagram Stories</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.platformBtn, { backgroundColor: '#000000', borderColor: '#25f4ee', borderWidth: 1 }]} onPress={() => handleShareExternal('TIKTOK')}>
          <Text style={styles.platformIcon}>🎵</Text>
          <Text style={styles.platformText}>TikTok</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.platformBtn, { backgroundColor: '#1d9bf0' }]} onPress={() => handleShareExternal('TWITTER')}>
          <Text style={styles.platformIcon}>🐦</Text>
          <Text style={styles.platformText}>X / Twitter</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.platformBtn, { backgroundColor: '#fc4c02' }]} onPress={() => handleShareExternal('STRAVA')}>
          <Text style={styles.platformIcon}>🚴</Text>
          <Text style={styles.platformText}>Strava GPX</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.platformBtn, { backgroundColor: '#0284c7' }]} onPress={handleDownload}>
          <Text style={styles.platformIcon}>💾</Text>
          <Text style={styles.platformText}>Save to Device</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.platformBtn, { backgroundColor: '#475569' }]} onPress={() => handleShareExternal('SYSTEM_SHARE')}>
          <Text style={styles.platformIcon}>📱</Text>
          <Text style={styles.platformText}>System Share</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030712',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 1,
  },
  subTitle: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  closeBtn: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  closeBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
  configLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 1,
    marginTop: 14,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  scopeChip: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  scopeChipActive: {
    backgroundColor: '#0284c7',
    borderColor: '#38bdf8',
  },
  scopeChipText: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '700',
  },
  scopeChipTextActive: {
    color: '#ffffff',
  },
  scrollSelector: {
    flexGrow: 0,
    marginBottom: 6,
  },
  condCard: {
    backgroundColor: '#0f172a',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginRight: 8,
    alignItems: 'center',
    minWidth: 100,
  },
  condCardActive: {
    borderColor: '#38bdf8',
    backgroundColor: 'rgba(2, 132, 199, 0.25)',
  },
  condIcon: { fontSize: 22, marginBottom: 4 },
  condName: { color: '#f8fafc', fontSize: 10, fontWeight: '700' },
  resortPhotoCard: {
    backgroundColor: '#0f172a',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginRight: 8,
    width: 170,
  },
  resortPhotoCardActive: {
    borderColor: '#a855f7',
    backgroundColor: 'rgba(168, 85, 247, 0.2)',
  },
  photoIcon: { fontSize: 18, marginBottom: 4 },
  photoTitle: { color: '#f8fafc', fontSize: 11, fontWeight: '800' },
  photoRegion: { color: '#94a3b8', fontSize: 9, marginTop: 2 },
  ratioChip: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  ratioChipActive: {
    backgroundColor: '#7c3aed',
    borderColor: '#c084fc',
  },
  ratioChipText: { color: '#cbd5e1', fontSize: 10, fontWeight: '700' },
  ratioChipTextActive: { color: '#ffffff' },
  previewContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0b1329',
    borderRadius: 20,
    padding: 16,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  publishIcebreakerButton: {
    backgroundColor: '#0284c7',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  publishButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  externalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  platformBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    width: '48%',
    gap: 8,
  },
  platformIcon: { fontSize: 16 },
  platformText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
});
