// Freeride Career & Sponsorship Progression Engine
// Tiered mountain contracts across 14 global zones with unlockable gear

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { soundEngine } from './SoundEngine';

export const SPONSOR_CONTRACTS = [
  {
    id: 'contract_alaska_720',
    zoneId: 'alaska',
    sponsor: 'RED BULL BACKCOUNTRY',
    title: 'THE CHUGACH SPINE',
    target: 'Stomp a 720 over Cliff 1 with zero edge catches',
    reward: 'Carbon Pro Topsheet Finish',
    rewardType: 'deck_finish',
    pts: 5000,
  },
  {
    id: 'contract_baker_skiers',
    zoneId: 'baker',
    sponsor: 'VOLCOM STONE PATROL',
    title: 'BLOWER POW BURIER',
    target: 'Bury 3 skiers in powder & loot 4 gear items',
    reward: 'Baker Cedar Woodgrain Base',
    rewardType: 'deck_finish',
    pts: 4000,
  },
  {
    id: 'contract_zermatt_speed',
    zoneId: 'zermatt',
    sponsor: 'OAKLEY ALPINE OPTICS',
    title: 'MATTERHORN SPEED TRAP',
    target: 'Clock 115+ km/h on the Big-Mountain Gun',
    reward: 'Glacier Polarized Blue Goggles',
    rewardType: 'optics',
    pts: 4500,
  },
  {
    id: 'contract_japan_combo',
    zoneId: 'japan',
    sponsor: 'SALOMON FREERIDE',
    title: 'JAPOW PILLOW SURF',
    target: 'String together a 5x Combo with Method Air',
    reward: 'Prism Holographic Foil Topsheet',
    rewardType: 'deck_finish',
    pts: 6000,
  },
  {
    id: 'contract_patagonia_avalanche',
    zoneId: 'patagonia',
    sponsor: 'PATAGONIA MOUNTAINEERING',
    title: 'FITZ ROY SLAB ESCAPE',
    target: 'Outrun the slab avalanche with less than 30m gap',
    reward: 'Rose Gold Alpenglow Optic Tint',
    rewardType: 'optics',
    pts: 7500,
  },
  {
    id: 'contract_vail_grind',
    zoneId: 'vail',
    sponsor: 'BURTON US OPEN',
    title: 'BACK BOWLS JIB MASTER',
    target: 'Slide 3 separate rails in a single run',
    reward: 'High-Contrast Amber Night Lens',
    rewardType: 'optics',
    pts: 3500,
  },
  {
    id: 'contract_zermatt_gold_chain',
    zoneId: 'zermatt',
    sponsor: 'ROLEX ALPINE HEIST',
    title: 'MATTERHORN GOLD RUSH',
    target: 'Snatch an 18K Solid Gold Rope Chain off a luxury resort skier in Zermatt or Vail',
    reward: '24K Gold Plated Metallic Edges',
    rewardType: 'deck_finish',
    pts: 8000,
  },
];

export function getCompletedContracts() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem('snowboard_career_completed');
      if (saved) return JSON.parse(saved);
    }
  } catch (_) {}
  return [];
}

export function completeContract(contractId) {
  const completed = getCompletedContracts();
  if (!completed.includes(contractId)) {
    completed.push(contractId);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem('snowboard_career_completed', JSON.stringify(completed));
      }
    } catch (_) {}
    soundEngine.playPerfectLanding();
  }
}

// 2D Career & Sponsorship Contracts Modal HUD
export function CareerContractsHUD({ visible = false, onClose = null }) {
  const [completed, setCompleted] = useState(getCompletedContracts());

  useEffect(() => {
    if (visible) {
      setCompleted(getCompletedContracts());
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <View style={styles.backdrop}>
      <View style={styles.modal}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>🏆 FREERIDE PEAK CONTRACTS</Text>
            <Text style={styles.subtitle}>Sponsorship challenges across all worldwide alpine zones</Text>
          </View>
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.closeBtn}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* Scrollable Contracts List */}
        <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
          {SPONSOR_CONTRACTS.map((contract) => {
            const isDone = completed.includes(contract.id);
            return (
              <View key={contract.id} style={[styles.card, isDone && styles.cardDone]}>
                <View style={styles.cardHeader}>
                  <Text style={styles.sponsorText}>{contract.sponsor}</Text>
                  <Text style={[styles.statusText, { color: isDone ? '#4ade80' : '#f59e0b' }]}>
                    {isDone ? '✓ SIGNED & CLAIMED' : 'OPEN CONTRACT'}
                  </Text>
                </View>

                <Text style={styles.contractTitle}>{contract.title}</Text>
                <Text style={styles.targetText}>🎯 {contract.target}</Text>

                <View style={styles.rewardRow}>
                  <Text style={styles.rewardLabel}>REWARD:</Text>
                  <Text style={styles.rewardValue}>🎁 {contract.reward} (+{contract.pts.toLocaleString()} PTS)</Text>
                </View>
              </View>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(2, 6, 23, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  modal: {
    width: '90%',
    maxWidth: 680,
    maxHeight: '80%',
    backgroundColor: 'rgba(15, 23, 42, 0.96)',
    borderColor: '#38bdf8',
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56, 189, 248, 0.25)',
    paddingBottom: 12,
  },
  title: {
    color: '#38bdf8',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 1.0,
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    color: '#94a3b8',
    fontSize: 22,
    fontWeight: '800',
    padding: 4,
  },
  list: {
    maxHeight: 460,
  },
  card: {
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.25)',
  },
  cardDone: {
    borderColor: 'rgba(74, 222, 128, 0.5)',
    backgroundColor: 'rgba(20, 83, 45, 0.25)',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  sponsorText: {
    color: '#38bdf8',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },
  contractTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 6,
  },
  targetText: {
    color: '#e2e8f0',
    fontSize: 13,
    marginBottom: 10,
    lineHeight: 18,
  },
  rewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  rewardLabel: {
    color: '#f59e0b',
    fontSize: 10,
    fontWeight: '800',
    marginRight: 6,
  },
  rewardValue: {
    color: '#f8fafc',
    fontSize: 11,
    fontWeight: '700',
  },
});
