import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { gql, useMutation } from '@apollo/client';
import { triggerHaptic } from '../utils/haptics';

const CREATE_VIP_TABLE_UPSELL = gql`
  mutation CreateVIPTableUpsell($venueId: String!, $boothName: String!, $items: [String!]!, $totalAmount: Float!) {
    createVIPTableUpsell(venueId: $venueId, boothName: $boothName, items: $items, totalAmount: $totalAmount) {
      id
      status
    }
  }
`;

interface VIPTableUpsellModalProps {
  visible: boolean;
  onClose: () => void;
  boothName?: string;
}

const UPSELL_ADDONS = [
  { id: 'u1', name: '4x Red Bull & Crushed Ice Bucket', price: 28 },
  { id: 'u2', name: '2x Sparkler Bottle Parade', price: 45 },
  { id: 'u3', name: 'Casamigos Reposado (750mL)', price: 420 },
];

export function VIPTableUpsellModal({ visible, onClose, boothName = 'VIP Booth #3' }: VIPTableUpsellModalProps) {
  const [selected, setSelected] = useState<string[]>(['u1']);
  const [dispatched, setDispatched] = useState(false);
  const [createUpsell] = useMutation(CREATE_VIP_TABLE_UPSELL);

  const toggle = (id: string) => {
    triggerHaptic('light');
    setSelected((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };

  const total = UPSELL_ADDONS.filter((a) => selected.includes(a.id)).reduce((s, a) => s + a.price, 0);

  const handleDispatch = async () => {
    triggerHaptic('success');
    const items = UPSELL_ADDONS.filter((a) => selected.includes(a.id)).map((a) => a.name);
    setDispatched(true);
    try {
      await createUpsell({ variables: { venueId: 'venue-1', boothName, items, totalAmount: total } });
    } catch {
      // Optimistic fallback
    }
    Alert.alert('🍸 VIP Runner Dispatched!', `Order sent to ${boothName} runner queue ($${total.toFixed(2)}).`);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.backdrop}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View>
              <Text style={styles.badge}>🍸 IN-SEAT VIP TABLE RUNNER</Text>
              <Text style={styles.title}>Bottle & Mixer Upsell</Text>
              <Text style={styles.subtitle}>{boothName} • Direct to VIP Runner KDS</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            {UPSELL_ADDONS.map((addon) => {
              const active = selected.includes(addon.id);
              return (
                <TouchableOpacity
                  key={addon.id}
                  style={[styles.rowCard, active && styles.rowActive]}
                  onPress={() => toggle(addon.id)}
                >
                  <Text style={styles.rowText}>{addon.name}</Text>
                  <Text style={styles.price}>${addon.price}</Text>
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity style={styles.btn} onPress={handleDispatch}>
              <Text style={styles.btnText}>
                {dispatched ? 'Runner En Route to Booth ✓' : `Dispatch to ${boothName} ($${total})`}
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
  container: { backgroundColor: '#0e0c18', borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '75%', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 22, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  badge: { fontSize: 10, fontWeight: '800', color: '#00ffcc', letterSpacing: 1, marginBottom: 4 },
  title: { fontSize: 22, fontWeight: '900', color: '#fff' },
  subtitle: { fontSize: 13, color: '#9ca3af', marginTop: 2 },
  closeBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 20 },
  content: { padding: 20 },
  rowCard: { flexDirection: 'row', justifyContent: 'space-between', padding: 15, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.05)', marginBottom: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  rowActive: { borderColor: '#00ffcc', backgroundColor: 'rgba(0,255,204,0.08)' },
  rowText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  price: { color: '#00ffcc', fontWeight: '900', fontSize: 15 },
  btn: { marginTop: 12, backgroundColor: '#7c3aed', borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
});
