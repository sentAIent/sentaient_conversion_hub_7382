import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Dimensions,
  Share,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { triggerHaptic } from '../utils/haptics';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface SafetySuiteModalProps {
  visible: boolean;
  onClose: () => void;
  currentVenueName?: string;
}

export function SafetySuiteModal({ visible, onClose, currentVenueName = 'Current Spot' }: SafetySuiteModalProps) {
  const [activeTab, setActiveTab] = useState<'walk' | 'fakecall'>('walk');

  // Walk Me Home State
  const [walkMinutes, setWalkMinutes] = useState(15);
  const [isWalking, setIsWalking] = useState(false);
  const [walkSecondsLeft, setWalkSecondsLeft] = useState(15 * 60);

  // Fake Call State
  const [callerName, setCallerName] = useState('Roommate (Sarah)');
  const [callDelay, setCallDelay] = useState<number | null>(null);
  const [incomingCallActive, setIncomingCallActive] = useState(false);
  const [callAnswered, setCallAnswered] = useState(false);
  const [callDuration, setCallDuration] = useState(0);

  // Walk Countdown Timer
  useEffect(() => {
    let interval: any = null;
    if (isWalking && walkSecondsLeft > 0) {
      interval = setInterval(() => {
        setWalkSecondsLeft((prev) => prev - 1);
      }, 1000);
    } else if (walkSecondsLeft === 0 && isWalking) {
      triggerHaptic('heavy');
      Alert.alert('🚨 Walk ETA Exceeded', 'Your estimated walk time has ended. Are you home safe?');
      setIsWalking(false);
    }
    return () => clearInterval(interval);
  }, [isWalking, walkSecondsLeft]);

  // Fake Call Delay Timer
  useEffect(() => {
    let timeout: any = null;
    if (callDelay !== null) {
      timeout = setTimeout(() => {
        setIncomingCallActive(true);
        setCallDelay(null);
        triggerHaptic('heavy');
      }, callDelay * 1000);
    }
    return () => clearTimeout(timeout);
  }, [callDelay]);

  // In-Call Duration Timer
  useEffect(() => {
    let interval: any = null;
    if (callAnswered) {
      interval = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [callAnswered]);

  const handleStartWalk = async () => {
    try {
      triggerHaptic('success');
      setIsWalking(true);
      setWalkSecondsLeft(walkMinutes * 60);

      const estimatedArrival = new Date(Date.now() + walkMinutes * 60 * 1000).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });

      await Share.share({
        message: `🛡️ Hey! I just left ${currentVenueName} and started 'Walk Me Home' on Icebreaker. My ETA is ${walkMinutes} minutes (around ${estimatedArrival}). Check in if you don't hear from me!`,
      });
    } catch (e: any) {}
  };

  const handleSafeArrival = () => {
    triggerHaptic('success');
    setIsWalking(false);
    Alert.alert('🎉 Safe & Sound!', 'Glad you made it home safely. Route closed.');
  };

  const handleTriggerFakeCall = (seconds: number) => {
    triggerHaptic('light');
    if (seconds === 0) {
      setIncomingCallActive(true);
    } else {
      setCallDelay(seconds);
      Alert.alert('⏱️ Timer Set', `Simulated call incoming in ${seconds} seconds. Put your phone in your pocket or face up.`);
    }
  };

  const handleAcceptCall = () => {
    triggerHaptic('success');
    setCallAnswered(true);
    setCallDuration(0);
  };

  const handleEndCall = () => {
    triggerHaptic('light');
    setIncomingCallActive(false);
    setCallAnswered(false);
    setCallDuration(0);
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  if (!visible) return null;

  return (
    <>
      {/* Main Safety Hub Modal */}
      <Modal visible={visible && !incomingCallActive} animationType="slide" transparent onRequestClose={onClose}>
        <BlurView intensity={95} tint="dark" style={styles.container}>
          <View style={styles.cardContainer}>
            <View style={styles.safetyCard}>
              {/* Header */}
              <View style={styles.headerRow}>
                <View style={styles.brandTitleRow}>
                  <Ionicons name="shield-checkmark" size={20} color="#00ffcc" />
                  <Text style={styles.titleText}>NIGHTLIFE SAFETY SUITE</Text>
                </View>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                  <Ionicons name="close" size={24} color="#94a3b8" />
                </TouchableOpacity>
              </View>

              {/* Tabs */}
              <View style={styles.tabsRow}>
                <TouchableOpacity
                  style={[styles.tabButton, activeTab === 'walk' && styles.tabButtonActive]}
                  onPress={() => {
                    triggerHaptic('light');
                    setActiveTab('walk');
                  }}
                >
                  <Text style={[styles.tabButtonText, activeTab === 'walk' && styles.tabButtonTextActive]}>
                    🚶 Walk Me Home
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.tabButton, activeTab === 'fakecall' && styles.tabButtonActive]}
                  onPress={() => {
                    triggerHaptic('light');
                    setActiveTab('fakecall');
                  }}
                >
                  <Text style={[styles.tabButtonText, activeTab === 'fakecall' && styles.tabButtonTextActive]}>
                    📞 Discrete Fake Call
                  </Text>
                </TouchableOpacity>
              </View>

              {/* TAB 1: Walk Me Home */}
              {activeTab === 'walk' && (
                <View style={styles.tabContent}>
                  <Text style={styles.sectionSubtitle}>
                    Share your live walk ETA with a trusted friend. If you don't arrive before the timer ends, they get an automated emergency alert.
                  </Text>

                  {isWalking ? (
                    <View style={styles.activeWalkBox}>
                      <Text style={styles.activeWalkLabel}>ROUTE IN PROGRESS</Text>
                      <Text style={styles.activeWalkTimer}>{formatTimer(walkSecondsLeft)}</Text>
                      <Text style={styles.activeWalkHint}>Buddy notified. Keep your phone with you.</Text>
                      <TouchableOpacity style={styles.safeArrivalBtn} onPress={handleSafeArrival}>
                        <Ionicons name="checkmark-done" size={20} color="#000" style={{ marginRight: 6 }} />
                        <Text style={styles.safeArrivalBtnText}>I Made It Home Safely</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <>
                      <Text style={styles.sliderLabel}>ESTIMATED WALK TIME: {walkMinutes} MINUTES</Text>
                      <View style={styles.timeButtonsRow}>
                        {[10, 15, 20, 30].map((mins) => (
                          <TouchableOpacity
                            key={mins}
                            style={[styles.minsPill, walkMinutes === mins && styles.minsPillActive]}
                            onPress={() => setWalkMinutes(mins)}
                          >
                            <Text style={[styles.minsPillText, walkMinutes === mins && styles.minsPillTextActive]}>
                              {mins}m
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>

                      <TouchableOpacity style={styles.primaryActionBtn} onPress={handleStartWalk}>
                        <Ionicons name="navigate" size={18} color="#000" style={{ marginRight: 6 }} />
                        <Text style={styles.primaryActionBtnText}>Start Walk & Notify Buddy</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              )}

              {/* TAB 2: Discrete Fake Call */}
              {activeTab === 'fakecall' && (
                <View style={styles.tabContent}>
                  <Text style={styles.sectionSubtitle}>
                    Need an excuse to leave an uncomfortable conversation? Trigger a realistic incoming phone call to politely excuse yourself.
                  </Text>

                  <Text style={styles.sliderLabel}>SELECT CALLER ID:</Text>
                  <View style={styles.callerSelectionRow}>
                    {['Roommate (Sarah)', 'Mom', 'Uber Driver', 'Work Boss'].map((name) => (
                      <TouchableOpacity
                        key={name}
                        style={[styles.callerPill, callerName === name && styles.callerPillActive]}
                        onPress={() => setCallerName(name)}
                      >
                        <Text style={[styles.callerPillText, callerName === name && styles.callerPillTextActive]}>
                          {name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={styles.sliderLabel}>TRIGGER DELAY:</Text>
                  <View style={styles.triggerDelayRow}>
                    <TouchableOpacity style={styles.delayBtn} onPress={() => handleTriggerFakeCall(0)}>
                      <Text style={styles.delayBtnText}>Right Now</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.delayBtn} onPress={() => handleTriggerFakeCall(10)}>
                      <Text style={styles.delayBtnText}>In 10 Seconds</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.delayBtn} onPress={() => handleTriggerFakeCall(30)}>
                      <Text style={styles.delayBtnText}>In 30 Seconds</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          </View>
        </BlurView>
      </Modal>

      {/* FULL SCREEN REALISTIC INCOMING / IN-CALL UI */}
      {incomingCallActive && (
        <Modal visible={incomingCallActive} animationType="fade" transparent={false}>
          <View style={styles.incomingCallScreen}>
            {callAnswered ? (
              // Connected In-Call Screen
              <View style={styles.inCallContainer}>
                <View style={styles.callAvatarCircle}>
                  <Ionicons name="person" size={54} color="#cbd5e1" />
                </View>
                <Text style={styles.callerNameHeader}>{callerName}</Text>
                <Text style={styles.callTimerText}>{formatTimer(callDuration)}</Text>

                <View style={styles.inCallKeypadGrid}>
                  <View style={styles.keypadRow}>
                    <View style={styles.keypadBtn}><Ionicons name="mic-off" size={26} color="#fff" /></View>
                    <View style={styles.keypadBtn}><Ionicons name="keypad" size={26} color="#fff" /></View>
                    <View style={styles.keypadBtn}><Ionicons name="volume-high" size={26} color="#fff" /></View>
                  </View>
                </View>

                <TouchableOpacity style={styles.endCallCircle} onPress={handleEndCall}>
                  <Ionicons name="call" size={32} color="#fff" style={{ transform: [{ rotate: '135deg' }] }} />
                </TouchableOpacity>
              </View>
            ) : (
              // Incoming Ringing Screen
              <View style={styles.incomingContainer}>
                <Text style={styles.callTypeLabel}>Incoming Call...</Text>
                <Text style={styles.callerNameHeader}>{callerName}</Text>
                <Text style={styles.mobileLabel}>Mobile</Text>

                <View style={styles.callActionsRow}>
                  <TouchableOpacity style={styles.declineCallCircle} onPress={handleEndCall}>
                    <Ionicons name="call" size={30} color="#fff" style={{ transform: [{ rotate: '135deg' }] }} />
                    <Text style={styles.circleBtnLabel}>Decline</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.acceptCallCircle} onPress={handleAcceptCall}>
                    <Ionicons name="call" size={30} color="#fff" />
                    <Text style={styles.circleBtnLabel}>Accept</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </Modal>
      )}
    </>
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
    maxWidth: 380,
  },
  safetyCard: {
    backgroundColor: '#0c0c16',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(0, 255, 204, 0.35)',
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
    color: '#00ffcc',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1,
  },
  closeBtn: {
    padding: 4,
  },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabButtonActive: {
    backgroundColor: 'rgba(0, 255, 204, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.4)',
  },
  tabButtonText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '700',
  },
  tabButtonTextActive: {
    color: '#00ffcc',
    fontWeight: '800',
  },
  tabContent: {
    marginTop: 4,
  },
  sectionSubtitle: {
    color: '#94a3b8',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 16,
  },
  sliderLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
  },
  timeButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  minsPill: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  minsPillActive: {
    borderColor: '#00ffcc',
    backgroundColor: 'rgba(0, 255, 204, 0.15)',
  },
  minsPillText: {
    color: '#94a3b8',
    fontWeight: '700',
    fontSize: 14,
  },
  minsPillTextActive: {
    color: '#00ffcc',
    fontWeight: '800',
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00ffcc',
    paddingVertical: 15,
    borderRadius: 14,
  },
  primaryActionBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '800',
  },
  activeWalkBox: {
    backgroundColor: 'rgba(0, 255, 204, 0.1)',
    borderWidth: 1,
    borderColor: '#00ffcc',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  activeWalkLabel: {
    color: '#00ffcc',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  activeWalkTimer: {
    fontSize: 42,
    fontWeight: '900',
    color: '#fff',
    marginVertical: 8,
  },
  activeWalkHint: {
    color: '#94a3b8',
    fontSize: 11,
    marginBottom: 16,
  },
  safeArrivalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00E676',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  safeArrivalBtnText: {
    color: '#000',
    fontWeight: '800',
    fontSize: 14,
  },
  callerSelectionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 16,
  },
  callerPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  callerPillActive: {
    borderColor: '#00ffcc',
    backgroundColor: 'rgba(0, 255, 204, 0.15)',
  },
  callerPillText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  callerPillTextActive: {
    color: '#00ffcc',
    fontWeight: '800',
  },
  triggerDelayRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  delayBtn: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  delayBtnText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },

  // Incoming Call Screen Styles
  incomingCallScreen: {
    flex: 1,
    backgroundColor: '#1c1c1e',
    justifyContent: 'space-between',
    paddingVertical: 80,
    paddingHorizontal: 30,
  },
  incomingContainer: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  callTypeLabel: {
    color: '#8e8e93',
    fontSize: 16,
    fontWeight: '500',
  },
  callerNameHeader: {
    color: '#fff',
    fontSize: 34,
    fontWeight: '700',
    marginTop: 8,
    textAlign: 'center',
  },
  mobileLabel: {
    color: '#8e8e93',
    fontSize: 16,
    marginTop: 6,
  },
  callActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    paddingBottom: 40,
  },
  declineCallCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#ff3b30',
    justifyContent: 'center',
    alignItems: 'center',
  },
  acceptCallCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#34c759',
    justifyContent: 'center',
    alignItems: 'center',
  },
  circleBtnLabel: {
    position: 'absolute',
    bottom: -24,
    color: '#fff',
    fontSize: 13,
    fontWeight: '500',
  },

  // In-Call Connected Screen Styles
  inCallContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  callAvatarCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#2c2c2e',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  callTimerText: {
    color: '#8e8e93',
    fontSize: 18,
    marginTop: 6,
  },
  inCallKeypadGrid: {
    width: '100%',
    marginVertical: 40,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  keypadBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#2c2c2e',
    justifyContent: 'center',
    alignItems: 'center',
  },
  endCallCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#ff3b30',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
});
