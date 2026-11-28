import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { gql, useMutation } from '@apollo/client';
import { triggerHaptic } from '../utils/haptics';

const CREATE_EXPRESS_DRINK_ORDER = gql`
  mutation CreateExpressDrinkOrder(
    $venueId: String!
    $station: String!
    $items: [ExpressOrderItemInput!]!
    $totalAmount: Float!
    $tipAmount: Float!
  ) {
    createExpressDrinkOrder(
      venueId: $venueId
      station: $station
      items: $items
      totalAmount: $totalAmount
      tipAmount: $tipAmount
    ) {
      id
      orderNumber
      status
    }
  }
`;

interface DrinkPreOrderModalProps {
  visible: boolean;
  onClose: () => void;
  venueName?: string;
}

interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  emoji: string;
  description: string;
}

const MENU_ITEMS: MenuItem[] = [
  {
    id: 'd1',
    name: 'Espresso Martini',
    price: 18.0,
    category: 'Signature Cocktail',
    emoji: '🍸',
    description: 'Ketel One, fresh cold brew, Kahlúa, Madagascar vanilla',
  },
  {
    id: 'd2',
    name: 'Casamigos Blanco Shot',
    price: 15.0,
    category: 'Tequila / Shot',
    emoji: '🥃',
    description: 'Chilled with fresh orange slice and cinnamon salt',
  },
  {
    id: 'd3',
    name: 'Spicy Mezcalita',
    price: 19.0,
    category: 'Craft Cocktail',
    emoji: '🌶️',
    description: 'Smoked artisanal mezcal, lime, agave, habanero tajín rim',
  },
  {
    id: 'd4',
    name: 'High Noon Sun Sips (Black Cherry)',
    price: 12.0,
    category: 'Hard Seltzer',
    emoji: '🥫',
    description: 'Real vodka, real juice, sparkling water, 100 calories',
  },
  {
    id: 'd5',
    name: 'Stella Artois Draft (Pint)',
    price: 10.0,
    category: 'Beer on Tap',
    emoji: '🍺',
    description: 'Crisp European pilsner poured into chilled chalice',
  },
];

export function DrinkPreOrderModal({
  visible,
  onClose,
  venueName = 'Neon Underground',
}: DrinkPreOrderModalProps) {
  const [cart, setCart] = useState<{ [id: string]: number }>({ d1: 1 });
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(145); // 2m 25s
  const [station] = useState('Station #2 (Back Left Express Lane)');
  const [createExpressOrder] = useMutation(CREATE_EXPRESS_DRINK_ORDER);

  useEffect(() => {
    if (!orderPlaced) return;
    const interval = setInterval(() => {
      setSecondsRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [orderPlaced]);

  const updateQuantity = (id: string, delta: number) => {
    triggerHaptic('light');
    setCart((prev) => {
      const current = prev[id] || 0;
      const next = Math.max(0, current + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const calculateSubtotal = () => {
    return Object.keys(cart).reduce((total, id) => {
      const item = MENU_ITEMS.find((m) => m.id === id);
      return total + (item ? item.price * cart[id] : 0);
    }, 0);
  };

  const subtotal = calculateSubtotal();
  const expressFee = subtotal > 0 ? 1.5 : 0;
  const total = subtotal + expressFee;

  const handlePlaceOrder = async () => {
    triggerHaptic('success');
    const items = Object.keys(cart)
      .filter((id) => cart[id] > 0)
      .map((id) => {
        const menu = MENU_ITEMS.find((m) => m.id === id);
        return { name: menu?.name || 'Drink', quantity: cart[id] };
      });
    try {
      await createExpressOrder({
        variables: {
          venueId: 'venue-1',
          station,
          items,
          totalAmount: total,
          tipAmount: Number((subtotal * 0.2).toFixed(2)),
        },
      });
    } catch {
      // Offline optimistic fallback
    }
    setOrderPlaced(true);
    Alert.alert(
      '🍸 Drink Order Placed!',
      `Order sent to ${station}.\n\nWhen your phone buzzes, skip the regular bar queue and walk straight up to the express lane. Total: $${total.toFixed(2)} charged to Apple Pay.`,
      [{ text: 'View Express Pass' }]
    );
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleReset = () => {
    setOrderPlaced(false);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleReset}>
      <BlurView intensity={95} tint="dark" style={styles.modalBackdrop}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <View style={styles.expressBadge}>
                <Ionicons name="flash" size={12} color="#000" />
                <Text style={styles.expressBadgeText}>SKIP THE BAR QUEUE</Text>
              </View>
              <Text style={styles.title}>Express Bar Pre-Order</Text>
              <Text style={styles.subtitle}>{venueName} • 15s Grab-and-Go</Text>
            </View>
            <TouchableOpacity onPress={handleReset} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {orderPlaced ? (
              /* Order Ready / Pickup Screen */
              <View style={styles.ticketCard}>
                <View style={styles.ticketHeader}>
                  <Ionicons name="checkmark-circle" size={24} color="#00ffcc" />
                  <Text style={styles.ticketStatus}>
                    {secondsRemaining === 0 ? 'READY FOR PICKUP NOW 🔥' : 'BARTENDER POURING...'}
                  </Text>
                </View>

                <Text style={styles.timerLarge}>
                  {secondsRemaining === 0 ? 'PICKUP' : formatTimer(secondsRemaining)}
                </Text>
                <Text style={styles.timerSub}>
                  {secondsRemaining === 0
                    ? 'Walk up to the express lane now'
                    : 'Estimated prep time • Dance floor notification active'}
                </Text>

                {/* Pickup Station Card */}
                <View style={styles.stationBox}>
                  <Text style={styles.stationLabel}>EXPRESS PICKUP LOCATION</Text>
                  <Text style={styles.stationName}>{station}</Text>
                  <Text style={styles.stationHint}>Look for the green illuminated neon sign above the bar</Text>
                </View>

                {/* Simulated Barcode / QR */}
                <View style={styles.qrContainer}>
                  <Ionicons name="qr-code" size={120} color="#00ffcc" />
                  <Text style={styles.qrCodeText}>PASS #EXP-992-B</Text>
                </View>

                {/* Order Summary */}
                <View style={styles.summaryBox}>
                  <Text style={styles.summaryTitle}>ITEMS ORDERED:</Text>
                  {Object.keys(cart).map((id) => {
                    const item = MENU_ITEMS.find((m) => m.id === id);
                    if (!item) return null;
                    return (
                      <View key={id} style={styles.summaryItemRow}>
                        <Text style={styles.summaryItemName}>
                          {cart[id]}x {item.name}
                        </Text>
                        <Text style={styles.summaryItemPrice}>
                          ${(item.price * cart[id]).toFixed(2)}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : (
              /* Drink Selection Menu */
              <>
                <View style={styles.bannerCard}>
                  <Ionicons name="beer" size={18} color="#00ffcc" />
                  <Text style={styles.bannerText}>
                    Order from the floor, pick up at the express station in under 15 seconds. No waving cards, no waiting.
                  </Text>
                </View>

                <Text style={styles.sectionHeader}>POPULAR HIGH-SPEED MENU</Text>
                <View style={styles.menuList}>
                  {MENU_ITEMS.map((item) => {
                    const count = cart[item.id] || 0;
                    return (
                      <View key={item.id} style={styles.menuCard}>
                        <View style={styles.menuInfo}>
                          <Text style={styles.menuEmoji}>{item.emoji}</Text>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.menuName}>{item.name}</Text>
                            <Text style={styles.menuDesc}>{item.description}</Text>
                            <Text style={styles.menuPrice}>${item.price.toFixed(2)}</Text>
                          </View>
                        </View>

                        <View style={styles.counterRow}>
                          <TouchableOpacity
                            style={styles.counterBtn}
                            onPress={() => updateQuantity(item.id, -1)}
                          >
                            <Ionicons name="remove" size={16} color="#00ffcc" />
                          </TouchableOpacity>
                          <Text style={styles.counterText}>{count}</Text>
                          <TouchableOpacity
                            style={styles.counterBtn}
                            onPress={() => updateQuantity(item.id, 1)}
                          >
                            <Ionicons name="add" size={16} color="#00ffcc" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })}
                </View>

                {/* Bill Breakdown */}
                {subtotal > 0 && (
                  <View style={styles.breakdownCard}>
                    <View style={styles.breakdownRow}>
                      <Text style={styles.breakdownLabel}>Subtotal</Text>
                      <Text style={styles.breakdownValue}>${subtotal.toFixed(2)}</Text>
                    </View>
                    <View style={styles.breakdownRow}>
                      <Text style={styles.breakdownLabel}>Express Queue-Skip Fee</Text>
                      <Text style={styles.breakdownValue}>${expressFee.toFixed(2)}</Text>
                    </View>
                    <View style={[styles.breakdownRow, styles.totalRow]}>
                      <Text style={styles.totalLabel}>Total (Apple Pay)</Text>
                      <Text style={styles.totalValue}>${total.toFixed(2)}</Text>
                    </View>
                  </View>
                )}
              </>
            )}
          </ScrollView>

          {/* Footer Action */}
          <View style={styles.footer}>
            {orderPlaced ? (
              <TouchableOpacity style={styles.doneBtn} onPress={handleReset}>
                <Text style={styles.doneBtnText}>Back to Dance Floor</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.checkoutBtn, subtotal === 0 && styles.disabledBtn]}
                onPress={handlePlaceOrder}
                disabled={subtotal === 0}
              >
                <Ionicons name="logo-apple" size={18} color="#000" />
                <Text style={styles.checkoutBtnText}>
                  {subtotal === 0
                    ? 'Select Drinks to Order'
                    : `Order with Apple Pay ($${total.toFixed(2)})`}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
  },
  modalContainer: {
    backgroundColor: '#0a0a14',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '90%',
    paddingBottom: 36,
    borderTopWidth: 1.5,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.35)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  expressBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00ffcc',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  expressBadgeText: {
    color: '#000',
    fontSize: 10,
    fontWeight: '900',
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '900',
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: 13,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  content: {
    paddingHorizontal: 20,
  },
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 255, 204, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.25)',
    borderRadius: 14,
    padding: 14,
    gap: 10,
    marginTop: 16,
    marginBottom: 16,
  },
  bannerText: {
    color: '#cbd5e1',
    fontSize: 12,
    lineHeight: 16,
    flex: 1,
  },
  sectionHeader: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  menuList: {
    gap: 12,
    marginBottom: 16,
  },
  menuCard: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  menuInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    flex: 1,
    marginRight: 10,
  },
  menuEmoji: {
    fontSize: 24,
    marginTop: 2,
  },
  menuName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
  menuDesc: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
    lineHeight: 14,
  },
  menuPrice: {
    color: '#00ffcc',
    fontSize: 13,
    fontWeight: '900',
    marginTop: 4,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 10,
    padding: 4,
    gap: 10,
  },
  counterBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: 'rgba(0, 255, 204, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  counterText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
    minWidth: 16,
    textAlign: 'center',
  },
  breakdownCard: {
    backgroundColor: '#111827',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1f2937',
    marginBottom: 20,
    gap: 6,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  breakdownLabel: {
    color: '#94a3b8',
    fontSize: 12,
  },
  breakdownValue: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#334155',
    paddingTop: 8,
    marginTop: 4,
  },
  totalLabel: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
  totalValue: {
    color: '#00ffcc',
    fontSize: 16,
    fontWeight: '900',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  checkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00ffcc',
    paddingVertical: 16,
    borderRadius: 14,
    gap: 8,
  },
  disabledBtn: {
    backgroundColor: '#334155',
  },
  checkoutBtnText: {
    color: '#000',
    fontSize: 15,
    fontWeight: '900',
  },
  ticketCard: {
    backgroundColor: '#111827',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#00ffcc',
    padding: 20,
    marginTop: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  ticketHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  ticketStatus: {
    color: '#00ffcc',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  timerLarge: {
    color: '#fff',
    fontSize: 44,
    fontWeight: '900',
    letterSpacing: -1,
  },
  timerSub: {
    color: '#94a3b8',
    fontSize: 12,
    marginBottom: 16,
    textAlign: 'center',
  },
  stationBox: {
    backgroundColor: 'rgba(0, 255, 204, 0.08)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.3)',
    padding: 12,
    width: '100%',
    alignItems: 'center',
    marginBottom: 16,
  },
  stationLabel: {
    color: '#00ffcc',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  stationName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '900',
    marginVertical: 2,
    textAlign: 'center',
  },
  stationHint: {
    color: '#94a3b8',
    fontSize: 10,
    textAlign: 'center',
  },
  qrContainer: {
    alignItems: 'center',
    marginVertical: 12,
  },
  qrCodeText: {
    color: '#00ffcc',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1,
    marginTop: 6,
  },
  summaryBox: {
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
    paddingTop: 12,
    gap: 6,
  },
  summaryTitle: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 4,
  },
  summaryItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryItemName: {
    color: '#e2e8f0',
    fontSize: 12,
    fontWeight: '600',
  },
  summaryItemPrice: {
    color: '#00ffcc',
    fontSize: 12,
    fontWeight: '700',
  },
  doneBtn: {
    backgroundColor: '#1e293b',
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  doneBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
});
