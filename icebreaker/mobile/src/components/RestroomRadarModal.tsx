import React, { useState } from 'react';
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
import { gql, useQuery } from '@apollo/client';
import { triggerHaptic } from '../utils/haptics';

const GET_RESTROOM_TELEMETRY = gql`
  query GetRestroomTelemetry($venueId: String!) {
    getRestroomTelemetry(venueId: $venueId) {
      id
      zoneName
      waitMinutes
      cleanlinessScore
      expressPassAvailable
    }
  }
`;

interface RestroomRadarModalProps {
  visible: boolean;
  onClose: () => void;
  venueName?: string;
}

interface RestroomZone {
  id: string;
  name: string;
  location: string;
  womenWaitMin: number;
  menWaitMin: number;
  status: 'packed' | 'short' | 'clear';
}

const RESTROOM_ZONES: RestroomZone[] = [
  {
    id: 'rz-1',
    name: 'VIP Mezzanine Restrooms',
    location: 'Upstairs past VIP Booth #6',
    womenWaitMin: 2,
    menWaitMin: 1,
    status: 'clear',
  },
  {
    id: 'rz-2',
    name: 'Patio Garden Restrooms',
    location: 'Outdoor Patio Left Corner',
    womenWaitMin: 4,
    menWaitMin: 2,
    status: 'short',
  },
  {
    id: 'rz-3',
    name: 'Main Dance Floor Restrooms',
    location: 'Ground Floor hallway by coat check',
    womenWaitMin: 24,
    menWaitMin: 4,
    status: 'packed',
  },
];

export function RestroomRadarModal({
  visible,
  onClose,
  venueName = 'Neon Underground',
}: RestroomRadarModalProps) {
  const [hasExpressPass, setHasExpressPass] = useState(false);
  const [alertSubscribed, setAlertSubscribed] = useState(false);
  const { data } = useQuery(GET_RESTROOM_TELEMETRY, {
    variables: { venueId: 'venue-1' },
    skip: !visible,
  });

  const liveZones: RestroomZone[] = data?.getRestroomTelemetry?.length
    ? data.getRestroomTelemetry.map((z: any) => ({
        id: z.id,
        name: z.zoneName,
        location: `Cleanliness: ${z.cleanlinessScore}%`,
        womenWaitMin: z.waitMinutes,
        menWaitMin: Math.max(1, Math.floor(z.waitMinutes / 2)),
        status: z.waitMinutes <= 2 ? 'clear' : z.waitMinutes <= 6 ? 'short' : 'packed',
      }))
    : RESTROOM_ZONES;

  const handleGetExpressPass = () => {
    triggerHaptic('success');
    setHasExpressPass(true);
    Alert.alert(
      '🚻 Restroom Express Pass Active!',
      'Single-use express restroom turnstile pass unlocked! Scan at the VIP Mezzanine or Patio priority stall to skip the line.',
      [{ text: 'View Pass' }]
    );
  };

  const handleToggleAlert = () => {
    triggerHaptic('light');
    setAlertSubscribed(!alertSubscribed);
    Alert.alert(
      alertSubscribed ? 'Alert Cancelled' : '🔔 Line Alert Set',
      alertSubscribed
        ? 'Restroom line notifications muted.'
        : 'Your phone will buzz when the Main Level restroom line drops below 5 minutes!'
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <BlurView intensity={95} tint="dark" style={styles.modalBackdrop}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <View style={styles.radarBadge}>
                <Ionicons name="water" size={12} color="#000" />
                <Text style={styles.radarBadgeText}>LIVE QUEUE TELEMETRY</Text>
              </View>
              <Text style={styles.title}>Restroom Wait Radar</Text>
              <Text style={styles.subtitle}>{venueName} • Real-time line sensors</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#888" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Quick Hint Hero */}
            <View style={styles.hintCard}>
              <Ionicons name="sparkles" size={20} color="#00ffcc" />
              <View style={{ flex: 1 }}>
                <Text style={styles.hintTitle}>Fastest Restroom Right Now:</Text>
                <Text style={styles.hintText}>
                  Take the stairs to the <Text style={{ color: '#00ffcc', fontWeight: '800' }}>VIP Mezzanine (2 min wait)</Text>. Avoid the ground floor main hallway (24 min wait).
                </Text>
              </View>
            </View>

            {/* Restroom Locations */}
            <Text style={styles.sectionHeader}>RESTROOM QUEUE TIMES IN VENUE</Text>
            <View style={styles.zonesList}>
              {liveZones.map((rz) => {
                const isShort = rz.womenWaitMin <= 5;
                return (
                  <View key={rz.id} style={styles.zoneCard}>
                    <View style={styles.zoneHeader}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.zoneName}>{rz.name}</Text>
                        <Text style={styles.zoneLoc}>📍 {rz.location}</Text>
                      </View>
                      <View
                        style={[
                          styles.statusPill,
                          {
                            backgroundColor: isShort
                              ? 'rgba(0, 255, 204, 0.15)'
                              : 'rgba(239, 68, 68, 0.15)',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusPillText,
                            { color: isShort ? '#00ffcc' : '#ef4444' },
                          ]}
                        >
                          {isShort ? 'FAST' : 'LONG WAIT'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.waitRow}>
                      <View style={styles.waitBox}>
                        <Text style={styles.genderLabel}>WOMEN'S LINE</Text>
                        <Text
                          style={[
                            styles.waitNumber,
                            { color: rz.womenWaitMin > 10 ? '#ef4444' : '#00ffcc' },
                          ]}
                        >
                          {rz.womenWaitMin} min
                        </Text>
                      </View>

                      <View style={styles.divider} />

                      <View style={styles.waitBox}>
                        <Text style={styles.genderLabel}>MEN'S LINE</Text>
                        <Text style={[styles.waitNumber, { color: '#00ffcc' }]}>
                          {rz.menWaitMin} min
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>

            {/* Restroom Line Alert Toggle */}
            <TouchableOpacity style={styles.alertCard} onPress={handleToggleAlert}>
              <Ionicons
                name={alertSubscribed ? 'notifications' : 'notifications-outline'}
                size={20}
                color="#ff9100"
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.alertTitle}>Buzz Me When Lines Clear</Text>
                <Text style={styles.alertSub}>Push alert when main queue drops under 5 minutes</Text>
              </View>
              <View
                style={[
                  styles.alertToggleBtn,
                  alertSubscribed && { backgroundColor: '#22c55e' },
                ]}
              >
                <Text style={styles.alertToggleBtnText}>
                  {alertSubscribed ? 'ACTIVE' : 'SET'}
                </Text>
              </View>
            </TouchableOpacity>
          </ScrollView>

          {/* Footer Action: Express Stall Pass */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.expressPassBtn, hasExpressPass && styles.expressActiveBtn]}
              onPress={handleGetExpressPass}
              disabled={hasExpressPass}
            >
              <Ionicons
                name={hasExpressPass ? 'checkmark-circle' : 'flash'}
                size={18}
                color="#000"
              />
              <Text style={styles.expressPassBtnText}>
                {hasExpressPass
                  ? 'Express Turnstile Pass Active'
                  : 'Get Express Restroom Pass ($3.00)'}
              </Text>
            </TouchableOpacity>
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
  radarBadge: {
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
  radarBadgeText: {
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
  hintCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 255, 204, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.3)',
    borderRadius: 14,
    padding: 14,
    gap: 12,
    marginTop: 16,
    marginBottom: 16,
  },
  hintTitle: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
  },
  hintText: {
    color: '#94a3b8',
    fontSize: 11,
    lineHeight: 15,
    marginTop: 2,
  },
  sectionHeader: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  zonesList: {
    gap: 12,
    marginBottom: 16,
  },
  zoneCard: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  zoneHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  zoneName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
  zoneLoc: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '900',
  },
  waitRow: {
    flexDirection: 'row',
    backgroundColor: '#070a13',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
  },
  waitBox: {
    flex: 1,
    alignItems: 'center',
  },
  genderLabel: {
    color: '#64748b',
    fontSize: 9,
    fontWeight: '800',
  },
  waitNumber: {
    fontSize: 16,
    fontWeight: '900',
    marginTop: 2,
  },
  divider: {
    width: 1,
    height: 24,
    backgroundColor: '#1e293b',
  },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#171420',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 145, 0, 0.3)',
    gap: 12,
    marginBottom: 20,
  },
  alertTitle: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
  },
  alertSub: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 1,
  },
  alertToggleBtn: {
    backgroundColor: '#ff9100',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  alertToggleBtnText: {
    color: '#000',
    fontSize: 11,
    fontWeight: '900',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  expressPassBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00ffcc',
    paddingVertical: 16,
    borderRadius: 14,
    gap: 8,
  },
  expressActiveBtn: {
    backgroundColor: '#22c55e',
  },
  expressPassBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '900',
  },
});
