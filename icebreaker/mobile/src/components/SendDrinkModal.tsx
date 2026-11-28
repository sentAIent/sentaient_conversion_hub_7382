import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Dimensions,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { triggerHaptic } from '../utils/haptics';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface DrinkOption {
  id: string;
  name: string;
  price: number;
  emoji: string;
  desc: string;
}

interface SendDrinkModalProps {
  visible: boolean;
  onClose: () => void;
  targetUserName?: string;
  venueName?: string;
}

export function SendDrinkModal({
  visible,
  onClose,
  targetUserName = 'Sophia R.',
  venueName = 'The Electric Rooftop',
}: SendDrinkModalProps) {
  const [selectedDrink, setSelectedDrink] = useState<string>('d1');
  const [toastMessage, setToastMessage] = useState('Cheers from across the room! 🥂');
  const [tokenGenerated, setTokenGenerated] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const drinks: DrinkOption[] = [
    { id: 'd1', name: 'Signature Cocktail', price: 14, emoji: '🍸', desc: 'Craft Old Fashioned or Spicy Paloma' },
    { id: 'd2', name: 'Craft Party Shot', price: 10, emoji: '🥃', desc: 'Chilled Reposado or Green Tea' },
    { id: 'd3', name: 'Sparkling Champagne', price: 18, emoji: '🥂', desc: 'Chilled Brut Flute' },
    { id: 'd4', name: 'Top-Shelf Mezcal Pour', price: 22, emoji: '✨', desc: 'Artisanal single-batch mezcal' },
  ];

  const currentDrink = drinks.find((d) => d.id === selectedDrink) || drinks[0];

  const handleSendDrink = () => {
    triggerHaptic('success');
    setIsProcessing(true);

    setTimeout(() => {
      setIsProcessing(false);
      setTokenGenerated(true);
      triggerHaptic('success');
    }, 900);
  };

  const handleDone = () => {
    setTokenGenerated(false);
    onClose();
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.container}>
        <View style={styles.cardContainer}>
          <View style={styles.drinkCard}>
            {/* Header */}
            <View style={styles.headerRow}>
              <View style={styles.brandTitleRow}>
                <Ionicons name="wine" size={20} color="#ff9100" />
                <Text style={styles.titleText}>SEND A DRINK</Text>
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {tokenGenerated ? (
              // Digital Drink Voucher Screen
              <View style={styles.voucherContainer}>
                <View style={styles.voucherBadge}>
                  <Ionicons name="checkmark-circle" size={16} color="#00E676" />
                  <Text style={styles.voucherBadgeText}>DRINK AIRDROP DELIVERED</Text>
                </View>

                <Text style={styles.voucherHeroTitle}>{currentDrink.name} Sent!</Text>
                <Text style={styles.voucherSubText}>
                  A digital drink voucher has been delivered to <Text style={{ color: '#fff', fontWeight: '800' }}>{targetUserName}</Text>'s Icebreaker wallet.
                </Text>

                <View style={styles.qrBox}>
                  <Ionicons name="qr-code" size={130} color="#ff9100" />
                  <Text style={styles.qrHint}>Redeemable at {venueName} main bar</Text>
                </View>

                <View style={styles.messagePreviewBox}>
                  <Text style={styles.messagePreviewLabel}>YOUR TOAST MESSAGE:</Text>
                  <Text style={styles.messagePreviewText}>"{toastMessage}"</Text>
                </View>

                <TouchableOpacity style={styles.doneBtn} onPress={handleDone}>
                  <Text style={styles.doneBtnText}>Done</Text>
                </TouchableOpacity>
              </View>
            ) : (
              // Selection Form
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={styles.recipientHeader}>
                  Treat <Text style={{ color: '#fff', fontWeight: '800' }}>{targetUserName}</Text> to a drink at {venueName}:
                </Text>

                {/* Drinks Selector */}
                <View style={styles.drinksGrid}>
                  {drinks.map((drink) => (
                    <TouchableOpacity
                      key={drink.id}
                      style={[styles.drinkItem, selectedDrink === drink.id && styles.drinkItemSelected]}
                      onPress={() => {
                        triggerHaptic('light');
                        setSelectedDrink(drink.id);
                      }}
                    >
                      <Text style={styles.drinkEmoji}>{drink.emoji}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.drinkName}>{drink.name}</Text>
                        <Text style={styles.drinkDesc}>{drink.desc}</Text>
                      </View>
                      <Text style={styles.drinkPrice}>${drink.price}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Toast Message Input */}
                <Text style={styles.inputLabel}>ATTACH PERSONAL TOAST MESSAGE:</Text>
                <TextInput
                  style={styles.toastInput}
                  value={toastMessage}
                  onChangeText={setToastMessage}
                  placeholder="Add a toast message..."
                  placeholderTextColor="#64748b"
                />

                {/* Quick Presets */}
                <View style={styles.presetsRow}>
                  {['Cheers! 🥂', 'First round on me! 🍸', 'Great vibe tonight! ✨'].map((preset) => (
                    <TouchableOpacity
                      key={preset}
                      style={styles.presetPill}
                      onPress={() => setToastMessage(preset)}
                    >
                      <Text style={styles.presetText}>{preset}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Send Button */}
                <TouchableOpacity
                  style={styles.sendActionBtn}
                  onPress={handleSendDrink}
                  disabled={isProcessing}
                >
                  <Ionicons name="sparkles" size={18} color="#000" style={{ marginRight: 6 }} />
                  <Text style={styles.sendActionBtnText}>
                    {isProcessing ? 'Processing Gift...' : `Send Drink • $${currentDrink.price}.00`}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'rgba(0,0,0,0.75)',
  },
  cardContainer: {
    width: '100%',
    maxWidth: 390,
    maxHeight: '85%',
  },
  drinkCard: {
    backgroundColor: '#0c0c16',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 145, 0, 0.4)',
    maxHeight: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titleText: {
    color: '#ff9100',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1,
  },
  closeBtn: {
    padding: 4,
  },
  recipientHeader: {
    color: '#94a3b8',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16,
  },
  drinksGrid: {
    gap: 10,
    marginBottom: 18,
  },
  drinkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 14,
    padding: 12,
    gap: 12,
  },
  drinkItemSelected: {
    borderColor: '#ff9100',
    backgroundColor: 'rgba(255, 145, 0, 0.12)',
  },
  drinkEmoji: {
    fontSize: 26,
  },
  drinkName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
  drinkDesc: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
  },
  drinkPrice: {
    color: '#ff9100',
    fontSize: 16,
    fontWeight: '900',
  },
  inputLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 6,
  },
  toastInput: {
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 12,
    padding: 12,
    color: '#fff',
    fontSize: 13,
    marginBottom: 10,
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 20,
  },
  presetPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  presetText: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '600',
  },
  sendActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ff9100',
    paddingVertical: 15,
    borderRadius: 14,
  },
  sendActionBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '900',
  },
  voucherContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  voucherBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 230, 118, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(0, 230, 118, 0.4)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 6,
    marginBottom: 12,
  },
  voucherBadgeText: {
    color: '#00E676',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  voucherHeroTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 6,
    textAlign: 'center',
  },
  voucherSubText: {
    color: '#94a3b8',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  qrBox: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 145, 0, 0.3)',
    marginBottom: 16,
  },
  qrHint: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 8,
  },
  messagePreviewBox: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    padding: 12,
    borderRadius: 10,
    marginBottom: 18,
  },
  messagePreviewLabel: {
    color: '#64748b',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 2,
  },
  messagePreviewText: {
    color: '#ff9100',
    fontSize: 13,
    fontWeight: '700',
    fontStyle: 'italic',
  },
  doneBtn: {
    backgroundColor: '#00ffcc',
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  doneBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '900',
  },
});
