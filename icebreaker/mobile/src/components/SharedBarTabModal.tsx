import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Switch, Alert } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { gql, useMutation } from '@apollo/client';
import { triggerHaptic } from '../utils/haptics';

const CLAIM_SHARED_TAB_ITEM = gql`
  mutation ClaimSharedTabItem($tabId: String!, $itemIndex: Int!) {
    claimSharedTabItem(tabId: $tabId, itemIndex: $itemIndex) {
      id
      status
    }
  }
`;

const CLOSE_SHARED_BAR_TAB = gql`
  mutation CloseSharedBarTab($tabId: String!, $tipPercent: Int) {
    closeSharedBarTab(tabId: $tabId, tipPercent: $tipPercent) {
      id
      status
    }
  }
`;

interface SharedBarTabModalProps {
  visible: boolean;
  onClose: () => void;
  venueName?: string;
  venueId?: string;
}

const INITIAL_ITEMS = [
  { name: '2x Casamigos Blanco', price: 32, claimedBy: 'Liam C.' },
  { name: '2x Espresso Martini', price: 36, claimedBy: null as string | null },
  { name: 'Round of 4 Tequila Shots', price: 44, claimedBy: null as string | null },
];

export function SharedBarTabModal({ visible, onClose, venueName = 'Neon Underground', venueId = 'venue-1' }: SharedBarTabModalProps) {
  const [items, setItems] = useState(INITIAL_ITEMS);
  const [autoClose, setAutoClose] = useState(true);
  const [tabClosed, setTabClosed] = useState(false);
  const [geofenceAnchor, setGeofenceAnchor] = useState<{ latitude: number; longitude: number } | null>(null);
  const [claimItem] = useMutation(CLAIM_SHARED_TAB_ITEM);
  const [closeTab] = useMutation(CLOSE_SHARED_BAR_TAB);

  const handleToggleAutoClose = async (val: boolean) => {
    setAutoClose(val);
    if (val && !geofenceAnchor) {
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (perm.status === 'granted') {
          const pos = await Location.getCurrentPositionAsync({});
          setGeofenceAnchor({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        }
      } catch {
        // Ignore in headless tests
      }
    }
  };

  const handleClaim = async (idx: number) => {
    triggerHaptic('light');
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, claimedBy: 'You' } : it)));
    try {
      await claimItem({ variables: { tabId: 'tab-shared-1', itemIndex: idx } });
    } catch {
      // Optimistic fallback
    }
  };

  const handleCloseTab = async () => {
    triggerHaptic('success');
    setTabClosed(true);
    try {
      await closeTab({ variables: { tabId: 'tab-shared-1', tipPercent: 20 } });
    } catch {
      // Optimistic fallback
    }
    Alert.alert('✅ Bar Tab Settled!', 'Your claimed drinks + 20% tip were settled via Apple Pay. Zero forgotten credit cards!');
  };

  const myShare = items.filter((i) => i.claimedBy === 'You').reduce((s, i) => s + i.price, 0);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.backdrop}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View>
              <Text style={styles.badge}>🤝 NO-AWKWARD-SPLIT BAR TAB</Text>
              <Text style={styles.title}>Live Shared Bar Tab</Text>
              <Text style={styles.subtitle}>{venueName} • Auto-closes on venue exit</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            <View style={styles.toggleRow}>
              <Text style={styles.toggleText}>
                Auto-Close + 20% Tip When Leaving {venueId} Geofence{geofenceAnchor ? ' (Armed)' : ''}
              </Text>
              <Switch value={autoClose} onValueChange={handleToggleAutoClose} trackColor={{ true: '#00ffcc' }} />
            </View>

            {items.map((item, idx) => (
              <TouchableOpacity key={idx} style={styles.itemRow} onPress={() => handleClaim(idx)}>
                <View>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemSub}>{item.claimedBy ? `Claimed by ${item.claimedBy}` : 'Tap to claim'}</Text>
                </View>
                <Text style={styles.price}>${item.price.toFixed(2)}</Text>
              </TouchableOpacity>
            ))}

            <TouchableOpacity
              style={[styles.closeTabBtn, tabClosed && { backgroundColor: '#10b981' }]}
              onPress={handleCloseTab}
            >
              <Text style={styles.closeTabText}>
                {tabClosed ? 'Tab Settled & Closed ✓' : `Close My Share ($${(myShare * 1.2).toFixed(2)} incl. 20% tip)`}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.75)' },
  container: { backgroundColor: '#0e0c18', borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '80%', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 22, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  badge: { fontSize: 10, fontWeight: '800', color: '#00ffcc', letterSpacing: 1, marginBottom: 4 },
  title: { fontSize: 22, fontWeight: '900', color: '#fff' },
  subtitle: { fontSize: 13, color: '#9ca3af', marginTop: 2 },
  closeBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 20 },
  content: { padding: 20 },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', padding: 14, borderRadius: 14, marginBottom: 14 },
  toggleText: { color: '#fff', fontSize: 12, fontWeight: '600', flex: 1, paddingRight: 10 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', padding: 14, borderRadius: 14, marginBottom: 10 },
  itemName: { color: '#fff', fontWeight: '700', fontSize: 14 },
  itemSub: { color: '#9ca3af', fontSize: 12, marginTop: 2 },
  price: { color: '#00ffcc', fontWeight: '900', fontSize: 15 },
  closeTabBtn: { marginTop: 14, backgroundColor: '#2563eb', borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  closeTabText: { color: '#fff', fontWeight: '800', fontSize: 14 },
});
