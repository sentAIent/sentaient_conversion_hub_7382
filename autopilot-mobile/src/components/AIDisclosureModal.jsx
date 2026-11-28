import React from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet } from 'react-native';

export default function AIDisclosureModal({ visible, onAccept, onDecline }) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.badge}>Apple Guideline 5.1.2(i)</Text>
          <Text style={styles.title}>AI Generation & Data Disclosure</Text>
          <Text style={styles.body}>
            AutoPilot utilizes enterprise artificial intelligence models (Claude 3.5 Sonnet, DeepSeek V3, Gemini 1.5 Pro) to synthesize marketing copy, generate voice visemes, and simulate target audiences.
          </Text>
          <Text style={styles.bodyHighlight}>
            • Your prompts and assets are never used to train foundational AI models.
            {"\n"}• Data is processed ephemerally over encrypted TLS 1.3 channels.
            {"\n"}• You retain 100% intellectual property ownership of generated outputs.
          </Text>

          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.declineBtn} onPress={onDecline}>
              <Text style={styles.declineText}>Decline</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.acceptBtn} onPress={onAccept}>
              <Text style={styles.acceptText}>Accept &amp; Continue</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 24,
    maxWidth: 440,
    width: '100%',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  badge: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 12,
  },
  body: {
    fontSize: 13,
    color: '#94a3b8',
    lineHeight: 18,
    marginBottom: 12,
  },
  bodyHighlight: {
    fontSize: 12,
    color: '#cbd5e1',
    lineHeight: 18,
    backgroundColor: '#020617',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  declineBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#1e293b',
  },
  declineText: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '600',
  },
  acceptBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: '#2563eb',
  },
  acceptText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});
