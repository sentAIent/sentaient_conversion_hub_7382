// Real-Time Modular Synthesizer & Alpine Eurorack Audio Rack
// Interactive Eurorack analog synth rack ([M]) controlling live Web Audio synthesis nodes
// (filter cutoff, resonance, stereo tape delay, 808 sub-bass, biometric speed evolution),
// with 4 presets: Retrowave Glacier, Peak Techno, Alpine Ambient, Lo-Fi Powder.

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { soundEngine } from './SoundEngine';

const PRESETS = [
  {
    id: 'retrowave',
    name: 'Retrowave Glacier',
    cutoff: 1200,
    resonance: 3.5,
    delayTime: 0.32,
    feedback: 0.45,
    wet: 0.35,
    desc: 'Warm analog Moog lowpass sweeps with tape delay.',
  },
  {
    id: 'techno',
    name: 'Peak Techno',
    cutoff: 2400,
    resonance: 7.2,
    delayTime: 0.18,
    feedback: 0.55,
    wet: 0.4,
    desc: 'Driving resonant acid bite with rapid slapback delay.',
  },
  {
    id: 'ambient',
    name: 'Alpine Ambient',
    cutoff: 5500,
    resonance: 1.2,
    delayTime: 0.65,
    feedback: 0.65,
    wet: 0.55,
    desc: 'Spacious crystalline alpine reverb and lush echoes.',
  },
  {
    id: 'lofi',
    name: 'Lo-Fi Powder',
    cutoff: 520,
    resonance: 2.0,
    delayTime: 0.24,
    feedback: 0.3,
    wet: 0.25,
    desc: 'Warm muffled tape cassette saturation for mellow lines.',
  },
];

export function ModularSynthHUD() {
  const [isOpen, setIsOpen] = useState(false);
  const [activePreset, setActivePreset] = useState(0);
  const [cutoff, setCutoff] = useState(1200);
  const [resonance, setResonance] = useState(3.5);
  const [delayTime, setDelayTime] = useState(0.32);
  const [feedback, setFeedback] = useState(0.45);
  const [biometricSync, setBiometricSync] = useState(true);

  // Toggle rack with [M]
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key.toLowerCase() === 'm') {
        setIsOpen((prev) => !prev);
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }
  }, []);

  // Biometric speed / altitude evolution loop
  useEffect(() => {
    const interval = setInterval(() => {
      if (!biometricSync || typeof window === 'undefined') return;
      const speed = window.playerCurrentSpeed || 0;
      const isAirborne = Boolean(window.playerIsAirborne);

      // Evolve filter cutoff with speed: 400Hz up to 16,000Hz
      const dynamicCutoff = Math.min(18000, 450 + (speed / 100) * 12000);
      const dynamicResonance = isAirborne ? 6.5 : resonance;

      soundEngine.setModularFilter(dynamicCutoff, dynamicResonance);
    }, 150);
    return () => clearInterval(interval);
  }, [biometricSync, resonance]);

  const selectPreset = (idx) => {
    const p = PRESETS[idx];
    setActivePreset(idx);
    setCutoff(p.cutoff);
    setResonance(p.resonance);
    setDelayTime(p.delayTime);
    setFeedback(p.feedback);

    soundEngine.setModularFilter(p.cutoff, p.resonance);
    soundEngine.setModularDelay(p.delayTime, p.feedback, p.wet);
    soundEngine.triggerModular808Bass(55, 0.45);
  };

  const adjustCutoff = (delta) => {
    const next = Math.max(200, Math.min(18000, cutoff + delta));
    setCutoff(next);
    soundEngine.setModularFilter(next, resonance);
  };

  const adjustResonance = (delta) => {
    const next = Math.max(0.5, Math.min(15.0, resonance + delta));
    setResonance(next);
    soundEngine.setModularFilter(cutoff, next);
  };

  const trigger808 = () => {
    soundEngine.triggerModular808Bass(48, 0.6);
    soundEngine.triggerHaptic('heavy', 200);
  };

  if (!isOpen) {
    return (
      <View style={styles.minimizedContainer}>
        <TouchableOpacity style={styles.miniButton} onPress={() => setIsOpen(true)}>
          <Text style={styles.miniKey}>[M]</Text>
          <Text style={styles.miniText}>EURORACK SYNTH</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const currentP = PRESETS[activePreset];

  return (
    <View style={styles.rackContainer} pointerEvents="box-none">
      <View style={styles.eurorackChassis}>
        {/* Rack Header */}
        <View style={styles.rackHeader}>
          <View style={styles.brandGroup}>
            <Text style={styles.brandTitle}>ALPINE EURORACK MODULAR SYNTH</Text>
            <Text style={styles.brandSub}>ANALOG 24dB/OCT VCF & BBD TAPE DELAY</Text>
          </View>
          <TouchableOpacity style={styles.closeButton} onPress={() => setIsOpen(false)}>
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* Preset Bank Selector */}
        <View style={styles.presetRow}>
          {PRESETS.map((p, idx) => (
            <TouchableOpacity
              key={p.id}
              style={[styles.presetButton, activePreset === idx && styles.presetButtonActive]}
              onPress={() => selectPreset(idx)}
            >
              <Text
                style={[styles.presetText, activePreset === idx && styles.presetTextActive]}
              >
                {p.name.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.presetDesc}>{currentP.desc}</Text>

        {/* Modular Control Knobs */}
        <View style={styles.moduleRow}>
          {/* Module 1: 24dB Ladder Lowpass Filter */}
          <View style={styles.synthModule}>
            <Text style={styles.moduleTitle}>VCF CUTOFF</Text>
            <Text style={styles.knobValue}>{Math.round(cutoff)} Hz</Text>
            <View style={styles.buttonGroup}>
              <TouchableOpacity style={styles.adjBtn} onPress={() => adjustCutoff(-300)}>
                <Text style={styles.adjText}>-</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.adjBtn} onPress={() => adjustCutoff(300)}>
                <Text style={styles.adjText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Module 2: Resonance Q */}
          <View style={styles.synthModule}>
            <Text style={styles.moduleTitle}>RESONANCE (Q)</Text>
            <Text style={styles.knobValue}>{resonance.toFixed(1)}</Text>
            <View style={styles.buttonGroup}>
              <TouchableOpacity style={styles.adjBtn} onPress={() => adjustResonance(-0.5)}>
                <Text style={styles.adjText}>-</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.adjBtn} onPress={() => adjustResonance(0.5)}>
                <Text style={styles.adjText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Module 3: BBD Stereo Delay */}
          <View style={styles.synthModule}>
            <Text style={styles.moduleTitle}>TAPE ECHO</Text>
            <Text style={styles.knobValue}>{Math.round(delayTime * 1000)} ms</Text>
            <Text style={styles.feedbackText}>{Math.round(feedback * 100)}% FDBK</Text>
          </View>

          {/* Module 4: 808 Sub-Bass Trigger */}
          <View style={styles.synthModule}>
            <Text style={styles.moduleTitle}>808 SUB BASS</Text>
            <TouchableOpacity style={styles.triggerButton} onPress={trigger808}>
              <Text style={styles.triggerText}>DROP 808</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Biometric Dynamics Toggle */}
        <View style={styles.footerRow}>
          <TouchableOpacity
            style={[styles.bioToggle, biometricSync && styles.bioToggleActive]}
            onPress={() => setBiometricSync(!biometricSync)}
          >
            <View style={[styles.bioDot, biometricSync && styles.bioDotActive]} />
            <Text style={styles.bioText}>
              BIOMETRIC CARVE SYNC: {biometricSync ? 'SPEED & AIR EVOLUTION ON' : 'MANUAL'}
            </Text>
          </TouchableOpacity>
          <Text style={styles.hintKey}>Press [M] to Close Rack</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  minimizedContainer: {
    position: 'absolute',
    top: 25,
    right: 20,
    zIndex: 950,
  },
  miniButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(20, 24, 34, 0.88)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1.5,
    borderColor: '#e040fb',
  },
  miniKey: {
    color: '#000',
    backgroundColor: '#e040fb',
    fontWeight: '900',
    fontSize: 11,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 3,
    marginRight: 6,
  },
  miniText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  rackContainer: {
    position: 'absolute',
    bottom: 25,
    alignSelf: 'center',
    zIndex: 980,
  },
  eurorackChassis: {
    width: 520,
    backgroundColor: '#161920',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#e040fb',
    padding: 14,
    shadowColor: '#e040fb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
  },
  rackHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(224, 64, 251, 0.25)',
    paddingBottom: 8,
  },
  brandGroup: {
    flex: 1,
  },
  brandTitle: {
    color: '#e040fb',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  brandSub: {
    color: 'rgba(255, 255, 255, 0.55)',
    fontSize: 9,
    fontWeight: '700',
    marginTop: 1,
  },
  closeButton: {
    padding: 4,
  },
  closeText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    fontWeight: '900',
  },
  presetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  presetButton: {
    flex: 1,
    marginHorizontal: 3,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#20242e',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#323847',
  },
  presetButtonActive: {
    backgroundColor: '#e040fb',
    borderColor: '#ffffff',
  },
  presetText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 9,
    fontWeight: '800',
  },
  presetTextActive: {
    color: '#000000',
    fontWeight: '900',
  },
  presetDesc: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 10,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 6,
  },
  moduleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 12,
  },
  synthModule: {
    flex: 1,
    backgroundColor: '#0e1015',
    borderRadius: 8,
    padding: 8,
    alignItems: 'center',
    marginHorizontal: 3,
    borderWidth: 1,
    borderColor: '#242936',
  },
  moduleTitle: {
    color: '#e040fb',
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  knobValue: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '900',
    fontFamily: 'monospace',
    marginVertical: 4,
  },
  feedbackText: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 8,
    fontWeight: '700',
  },
  buttonGroup: {
    flexDirection: 'row',
    marginTop: 4,
  },
  adjBtn: {
    backgroundColor: '#262c3b',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginHorizontal: 3,
  },
  adjText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '900',
  },
  triggerButton: {
    backgroundColor: '#ff1744',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 2,
  },
  triggerText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '900',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    paddingTop: 8,
  },
  bioToggle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bioToggleActive: {},
  bioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#555',
    marginRight: 6,
  },
  bioDotActive: {
    backgroundColor: '#00e676',
  },
  bioText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 10,
    fontWeight: '700',
  },
  hintKey: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 9,
    fontWeight: '600',
  },
});
