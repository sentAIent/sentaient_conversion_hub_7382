import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch, ScrollView } from 'react-native';
import { MockBackend } from '../utils/mockBackend';
import { DOG_BREEDS } from './RescueDog';
import { soundEngine } from './SoundEngine';
import { dataExportService } from '../services/dataExportService';

export function SettingsModal({ onClose, settings = {}, onUpdate = () => {} }) {
  const [currentBreed, setCurrentBreed] = useState(
    (typeof window !== 'undefined' && window.activeDogBreed) || 'saint_bernard'
  );
  const [tramEverywhere, setTramEverywhere] = useState(
    Boolean(typeof window !== 'undefined' && window.tramEverywhereEnabled)
  );

  const toggleSetting = (key) => {
    onUpdate({ ...settings, [key]: !settings[key] });
  };

  const setQuality = (q) => {
    onUpdate({ ...settings, quality: q });
  };

  const handleSelectBreed = (breedId) => {
    setCurrentBreed(breedId);
    if (typeof window !== 'undefined') {
      window.activeDogBreed = breedId;
    }
    soundEngine.playDogBark(breedId);
  };

  const toggleTramEverywhere = () => {
    setTramEverywhere((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        window.tramEverywhereEnabled = next;
      }
      soundEngine.playPop?.();
      return next;
    });
  };

  const handleDeleteData = async () => {
    if (typeof window !== 'undefined' && window.confirm) {
      const confirmed = window.confirm("Are you sure you want to permanently delete your account and all data? This cannot be undone.");
      if (confirmed) {
        await MockBackend.deleteUserData();
        window.location.reload();
      }
    }
  };

  const handleExportData = async () => {
    await dataExportService.exportUserData();
  };

  return (
    <View style={styles.modalOverlay}>
      <View style={styles.modalContent}>
        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
          <Text style={styles.closeText}>✕</Text>
        </TouchableOpacity>
        
        <Text style={styles.title}>GAMEPLAY & ALPINE SETTINGS</Text>

        <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
          {/* 1. ALPINE K-9 RESCUE COMPANION (10 BREEDS) */}
          <View style={[styles.settingSection, { borderColor: 'rgba(245, 158, 11, 0.4)' }]}>
            <View style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={[styles.settingTitle, { color: '#f59e0b' }]}>🐕 ALPINE K-9 COMPANION</Text>
                <Text style={{ fontSize: 11, color: '#10b981', fontWeight: '800' }}>
                  ACTIVE: {DOG_BREEDS.find(b => b.id === currentBreed)?.name.toUpperCase()}
                </Text>
              </View>
              <Text style={styles.settingDesc}>
                Select your loyal freeride companion. Follows your carve lines, alerts to buried beacons, and rides on snowmobiles.
              </Text>
            </View>

            <View style={styles.breedGrid}>
              {DOG_BREEDS.map((breed) => {
                const isActive = currentBreed === breed.id;
                return (
                  <TouchableOpacity
                    key={breed.id}
                    onPress={() => handleSelectBreed(breed.id)}
                    style={[
                      styles.breedCard,
                      isActive && styles.breedCardActive,
                      { borderLeftColor: breed.collarColor }
                    ]}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <Text style={[styles.breedName, isActive && { color: '#f59e0b' }]}>
                        {breed.name}
                      </Text>
                      {isActive && (
                        <View style={styles.activeTag}>
                          <Text style={styles.activeTagText}>ACTIVE</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.breedRole}>{breed.role}</Text>
                    <Text style={styles.breedDesc} numberOfLines={2}>{breed.desc}</Text>
                    <View style={styles.breedStatRow}>
                      <Text style={styles.breedStat}>⚡ {breed.topSpeed} km/h</Text>
                      <Text style={styles.breedStat}>👃 {breed.scentRadius}m Scent</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* 2. AERIAL SKY TRAMWAY EVERYWHERE TOGGLE */}
          <View style={styles.settingRow}>
            <View style={{ flex: 1, paddingRight: 16 }}>
              <Text style={styles.settingTitle}>🚡 Aerial Tramway in All Destinations</Text>
              <Text style={styles.settingDesc}>
                Spawns 4,000m high-altitude cable tramways across every world destination, allowing summit cornice plunge access.
              </Text>
            </View>
            <Switch 
              value={tramEverywhere} 
              onValueChange={toggleTramEverywhere}
              trackColor={{ false: '#333', true: '#0284c7' }}
              thumbColor={tramEverywhere ? '#38bdf8' : '#888'}
            />
          </View>

          {/* 3. AUTO-RECORD TRICKS */}
          <View style={styles.settingRow}>
            <View style={{ flex: 1, paddingRight: 16 }}>
              <Text style={styles.settingTitle}>Auto-Record Epic Tricks</Text>
              <Text style={styles.settingDesc}>Capture big air and massive combos to Replay Theater</Text>
            </View>
            <Switch 
              value={Boolean(settings.autoRecordTricks)} 
              onValueChange={() => toggleSetting('autoRecordTricks')}
              trackColor={{ false: '#333', true: '#ffffff' }}
              thumbColor={settings.autoRecordTricks ? '#000' : '#888'}
            />
          </View>

          {/* 4. AUTO-RECORD WIPEOUTS */}
          <View style={styles.settingRow}>
            <View style={{ flex: 1, paddingRight: 16 }}>
              <Text style={styles.settingTitle}>Auto-Record Wipeouts</Text>
              <Text style={styles.settingDesc}>Capture massive crashes and bails for slow-mo review</Text>
            </View>
            <Switch 
              value={Boolean(settings.autoRecordWipeouts)} 
              onValueChange={() => toggleSetting('autoRecordWipeouts')}
              trackColor={{ false: '#333', true: '#ffffff' }}
              thumbColor={settings.autoRecordWipeouts ? '#000' : '#888'}
            />
          </View>

          {/* 5. RECORDING QUALITY */}
          <View style={styles.settingRow}>
            <View style={{ flex: 1, paddingRight: 16 }}>
              <Text style={styles.settingTitle}>Recording Quality</Text>
              <Text style={styles.settingDesc}>Higher quality uses more system resources</Text>
            </View>
            <View style={styles.qualitySelector}>
              {['480p', '720p', '1080p'].map(q => (
                <TouchableOpacity 
                  key={q} 
                  style={[styles.qualityBtn, settings.quality === q && styles.qualityBtnActive]}
                  onPress={() => setQuality(q)}
                >
                  <Text style={[styles.qualityText, settings.quality === q && styles.qualityTextActive]}>{q}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* 6. GDPR DATA PORTABILITY */}
          <View style={[styles.settingRow, { marginTop: 10, borderColor: 'rgba(56, 189, 248, 0.3)' }]}>
            <View style={{ flex: 1, paddingRight: 20 }}>
              <Text style={[styles.settingTitle, { color: '#38bdf8' }]}>Export Telemetry (GDPR Art. 20)</Text>
              <Text style={styles.settingDesc}>Download full machine-readable JSON archive of your rider stats.</Text>
            </View>
            <TouchableOpacity style={[styles.deleteBtn, { backgroundColor: '#0284c7' }]} onPress={handleExportData}>
              <Text style={styles.deleteBtnText}>EXPORT</Text>
            </TouchableOpacity>
          </View>

          {/* 7. DATA PRIVACY */}
          <View style={[styles.settingRow, { marginTop: 10, borderColor: 'rgba(255, 50, 50, 0.3)' }]}>
            <View style={{ flex: 1, paddingRight: 20 }}>
              <Text style={[styles.settingTitle, { color: '#ff4444' }]}>Delete Account & Data</Text>
              <Text style={styles.settingDesc}>Permanently erase progression, saves, logs, and recorded clips.</Text>
            </View>
            <TouchableOpacity style={styles.deleteBtn} onPress={handleDeleteData}>
              <Text style={styles.deleteBtnText}>DELETE</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center', alignItems: 'center', zIndex: 99999
  },
  modalContent: {
    width: 660, maxWidth: '94%',
    maxHeight: '88vh',
    backgroundColor: '#0a0a0c',
    borderRadius: 20, padding: 24,
    borderWidth: 1, borderColor: '#333',
    boxShadow: '0 20px 60px rgba(0,0,0,0.8)'
  },
  closeBtn: {
    position: 'absolute', top: 18, right: 20,
    padding: 8, zIndex: 10
  },
  closeText: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  title: {
    color: '#fff', fontSize: 20, fontWeight: '900',
    marginBottom: 16, letterSpacing: 1.5
  },
  scrollArea: {
    maxHeight: '74vh'
  },
  settingSection: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    padding: 16, borderRadius: 14, marginBottom: 14,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)'
  },
  settingRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    padding: 16, borderRadius: 14, marginBottom: 12,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)'
  },
  settingTitle: {
    color: '#fff', fontSize: 14, fontWeight: 'bold', marginBottom: 3
  },
  settingDesc: {
    color: 'rgba(255,255,255,0.5)', fontSize: 12, lineHeight: 16
  },
  breedGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8
  },
  breedCard: {
    width: '48.5%',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 10, padding: 10,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    borderLeftWidth: 4, cursor: 'pointer'
  },
  breedCardActive: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderColor: '#f59e0b'
  },
  breedName: {
    color: '#fff', fontSize: 12, fontWeight: '900'
  },
  activeTag: {
    backgroundColor: '#10b981',
    borderRadius: 4, paddingVertical: 1, paddingHorizontal: 5
  },
  activeTagText: {
    color: '#fff', fontSize: 9, fontWeight: '900'
  },
  breedRole: {
    color: '#38bdf8', fontSize: 10, fontWeight: '700', marginTop: 2
  },
  breedDesc: {
    color: '#94a3b8', fontSize: 10, marginTop: 3, lineHeight: 13
  },
  breedStatRow: {
    flexDirection: 'row', gap: 10, marginTop: 6,
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)', paddingTop: 4
  },
  breedStat: {
    color: '#cbd5e1', fontSize: 9, fontWeight: '600'
  },
  qualitySelector: {
    flexDirection: 'row', gap: 8
  },
  qualityBtn: {
    paddingVertical: 6, paddingHorizontal: 12,
    borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1, borderColor: 'transparent'
  },
  qualityBtnActive: {
    backgroundColor: '#fff'
  },
  qualityText: {
    color: '#fff', fontWeight: 'bold', fontSize: 11
  },
  qualityTextActive: {
    color: '#000'
  },
  deleteBtn: { backgroundColor: "rgba(255, 50, 50, 0.2)", paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: "#ff4444" },
  deleteBtnText: { color: "#ff4444", fontWeight: "900", letterSpacing: 1, fontSize: 11 }
});
