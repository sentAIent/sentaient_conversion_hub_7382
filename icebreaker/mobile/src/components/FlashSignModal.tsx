import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { triggerHaptic } from '../utils/haptics';

interface FlashSignModalProps {
  visible: boolean;
  onClose: () => void;
}

const PRESETS = ['2x CASAMIGOS + LIME', '2x ESPRESSO MARTINI', 'WATER + RED BULL', 'VODKA SODA + LEMON'];

export function FlashSignModal({ visible, onClose }: FlashSignModalProps) {
  const [orderText, setOrderText] = useState(PRESETS[0]);
  const [strobeActive, setStrobeActive] = useState(false);
  const [flashOn, setFlashOn] = useState(true);

  useEffect(() => {
    if (!strobeActive || !visible) return;
    const t = setInterval(() => setFlashOn((p) => !p), 350);
    return () => clearInterval(t);
  }, [strobeActive, visible]);

  return (
    <Modal visible={visible} animationType="fade" transparent={false} onRequestClose={onClose}>
      <View style={[styles.screen, { borderColor: strobeActive && flashOn ? '#00ffcc' : '#111', borderWidth: 10 }]}>
        <View style={styles.topBar}>
          <Text style={styles.badge}>📱 105 dB BARTENDER FLASH-SIGN</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={26} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={styles.billboard}>
          <Text style={styles.giantText} adjustsFontSizeToFit numberOfLines={3}>
            {orderText.toUpperCase()}
          </Text>
        </View>

        <View style={styles.controls}>
          <TextInput
            value={orderText}
            onChangeText={setOrderText}
            placeholder="Type custom drink order..."
            placeholderTextColor="#666"
            style={styles.input}
          />
          <View style={styles.presets}>
            {PRESETS.map((p) => (
              <TouchableOpacity
                key={p}
                style={styles.presetChip}
                onPress={() => {
                  triggerHaptic('light');
                  setOrderText(p);
                }}
              >
                <Text style={styles.presetText}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity
            style={[styles.strobeBtn, strobeActive && { backgroundColor: '#00ffcc' }]}
            onPress={() => {
              triggerHaptic('medium');
              setStrobeActive(!strobeActive);
            }}
          >
            <Text style={[styles.strobeText, strobeActive && { color: '#000' }]}>
              {strobeActive ? '⚡ Edge Flash ACTIVE (Tap to Stop)' : '⚡ Flash Screen Edge for Bartender'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000', padding: 20, justifyContent: 'space-between' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 32 },
  badge: { color: '#00ffcc', fontSize: 12, fontWeight: '900', letterSpacing: 1 },
  closeBtn: { padding: 8, backgroundColor: '#1f2937', borderRadius: 20 },
  billboard: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 10 },
  giantText: { color: '#00ffcc', fontSize: 48, fontWeight: '900', textAlign: 'center', lineHeight: 54 },
  controls: { gap: 10, paddingBottom: 18 },
  input: { backgroundColor: '#111827', borderRadius: 12, padding: 12, color: '#fff', fontWeight: '700', borderWidth: 1, borderColor: '#374151' },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  presetChip: { backgroundColor: '#1f2937', paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10 },
  presetText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  strobeBtn: { backgroundColor: '#2563eb', borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  strobeText: { color: '#fff', fontWeight: '900', fontSize: 14 },
});
