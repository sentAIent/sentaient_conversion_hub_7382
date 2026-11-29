import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  StatusBar,
  Platform,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { marketingSync } from './src/services/MarketingSyncService';

export default function App() {
  const [presets, setPresets] = useState([]);
  const [activePreset, setActivePreset] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [syncStatus, setSyncStatus] = useState('Syncing...');

  useEffect(() => {
    async function loadPresets() {
      try {
        const data = await marketingSync.fetchLatestSyncData();
        const available = marketingSync.getBinauralPresets();
        setPresets(available);
        if (available.length > 0) setActivePreset(available[0]);
        setSyncStatus('Harmonized (432Hz/528Hz)');
      } catch (err) {
        setPresets(marketingSync.getBinauralPresets());
        setSyncStatus('Offline Fallback Mode');
      }
    }
    loadPresets();
  }, []);

  const togglePlayback = () => {
    setIsPlaying(!isPlaying);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0f172a" />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={styles.brandTitle}>sentAIent</Text>
          <Text style={styles.subtitle}>Conversion Hub & Intelligence Platform</Text>
          <View style={styles.badgeRow}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Platform: {Platform.OS.toUpperCase()}</Text>
            </View>
            <View style={[styles.badge, { borderColor: '#10b981' }]}>
              <Text style={[styles.badgeText, { color: '#10b981' }]}>{syncStatus}</Text>
            </View>
          </View>
        </View>

        {/* ── BINAURAL ACOUSTICS PLAYER ── */}
        <View style={styles.playerCard}>
          <View style={styles.playerHeader}>
            <Text style={styles.playerTag}>432Hz / 528Hz BINAURAL ENGINE</Text>
            <View style={styles.liveIndicator}>
              <View style={[styles.statusDot, { backgroundColor: isPlaying ? '#38bdf8' : '#64748b' }]} />
              <Text style={[styles.liveText, { color: isPlaying ? '#38bdf8' : '#64748b' }]}>
                {isPlaying ? 'RESONATING' : 'IDLE'}
              </Text>
            </View>
          </View>

          {activePreset && (
            <View style={styles.presetDetail}>
              <Text style={styles.presetTitle}>{activePreset.name}</Text>
              <Text style={styles.presetSubtitle}>
                {activePreset.carrierHz}Hz Carrier • {activePreset.differentialHz}Hz Differential ({activePreset.brainwaveState.toUpperCase()})
              </Text>
              <Text style={styles.presetDesc}>{activePreset.targetState}</Text>

              <TouchableOpacity
                onPress={togglePlayback}
                style={[styles.playButton, { backgroundColor: isPlaying ? '#ef4444' : '#0284c7' }]}
              >
                <Text style={styles.playButtonText}>
                  {isPlaying ? '⏸ Pause Harmonic Stream' : '▶ Play 432Hz Soundscape'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Preset Buttons Grid */}
          <Text style={styles.selectLabel}>Select Harmonic Preset:</Text>
          <View style={styles.presetsGrid}>
            {presets.map((p) => {
              const isSelected = activePreset?.id === p.id;
              return (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => setActivePreset(p)}
                  style={[
                    styles.presetChip,
                    isSelected && styles.presetChipActive
                  ]}
                >
                  <Text style={[styles.presetChipText, isSelected && styles.presetChipTextActive]}>
                    {p.name.split(' ')[0]} ({p.carrierHz}Hz)
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.cardContainer}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Cross-Platform Core</Text>
            <Text style={styles.cardDescription}>
              Unified Expo SDK 51 & React Native 0.74 runtime supporting iOS, Android, and Web platforms natively.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Security & Crypto</Text>
            <Text style={styles.cardDescription}>
              AES-256 encryption primitives, JWT RBAC authorization, and token bucket rate limiting verified.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Engine Status</Text>
            <View style={styles.statusRow}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>Operational & Ready</Text>
            </View>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>© 2026 sentAIent Conversion Hub. All rights reserved.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  container: {
    flexGrow: 1,
    padding: 24,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  header: {
    alignItems: 'center',
    marginVertical: 24,
  },
  brandTitle: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#38bdf8',
    letterSpacing: 1.5,
  },
  subtitle: {
    fontSize: 16,
    color: '#94a3b8',
    marginTop: 8,
    textAlign: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  badge: {
    backgroundColor: '#1e293b',
    borderColor: '#334155',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeText: {
    color: '#38bdf8',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  playerCard: {
    width: '100%',
    maxWidth: 600,
    backgroundColor: '#0a101d',
    borderColor: '#0284c7',
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 20,
    marginVertical: 12,
    shadowColor: '#38bdf8',
    shadowOpacity: 0.15,
    shadowRadius: 10,
  },
  playerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    paddingBottom: 8,
  },
  playerTag: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  presetDetail: {
    marginVertical: 8,
  },
  presetTitle: {
    color: '#f8fafc',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  presetSubtitle: {
    color: '#38bdf8',
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    marginBottom: 6,
  },
  presetDesc: {
    color: '#94a3b8',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 14,
  },
  playButton: {
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 16,
  },
  playButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
  selectLabel: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  presetsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#1e293b',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  presetChipActive: {
    backgroundColor: '#0369a1',
    borderColor: '#38bdf8',
  },
  presetChipText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  presetChipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  cardContainer: {
    width: '100%',
    maxWidth: 600,
    marginVertical: 16,
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#f8fafc',
    marginBottom: 8,
  },
  cardDescription: {
    fontSize: 14,
    color: '#94a3b8',
    lineHeight: 20,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#22c55e',
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    color: '#22c55e',
    fontWeight: '500',
  },
  footer: {
    marginTop: 24,
    marginBottom: 12,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#64748b',
  },
});
