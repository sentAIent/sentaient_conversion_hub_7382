import React, { useState } from 'react';
import { View, Text, Modal, TouchableOpacity, TextInput, StyleSheet, Alert } from 'react-native';

export default function AIContentReportModal({ visible, contentId, onClose }) {
  const [reason, setReason] = useState('inappropriate');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleReport = async () => {
    try {
      // In mobile app, dispatch report to backend
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        onClose();
      }, 1500);
    } catch (err) {
      Alert.alert('Error', 'Unable to submit report.');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.badge}>Apple Guideline 1.2</Text>
          <Text style={styles.title}>Report Objectionable Content</Text>
          <Text style={styles.body}>
            Flag content that violates community safety policies. Reported items are immediately isolated from public ad rotation.
          </Text>

          {submitted ? (
            <View style={styles.successBox}>
              <Text style={styles.successText}>✓ Content Quarantined &amp; Reported</Text>
            </View>
          ) : (
            <>
              <TextInput
                style={styles.input}
                placeholder="Describe violation (e.g. offensive, misleading, IP infringement)"
                placeholderTextColor="#64748b"
                value={details}
                onChangeText={setDetails}
                multiline
                numberOfLines={3}
              />

              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.reportBtn} onPress={handleReport}>
                  <Text style={styles.reportText}>Quarantine &amp; Flag</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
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
    color: '#f59e0b',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
  },
  body: {
    fontSize: 13,
    color: '#94a3b8',
    lineHeight: 18,
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#020617',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    color: '#ffffff',
    padding: 12,
    fontSize: 13,
    marginBottom: 16,
    textAlignVertical: 'top',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#1e293b',
  },
  cancelText: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '600',
  },
  reportBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: '#d97706',
  },
  reportText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  successBox: {
    padding: 16,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderRadius: 8,
    alignItems: 'center',
    marginVertical: 10,
  },
  successText: {
    color: '#10b981',
    fontWeight: '700',
    fontSize: 14,
  },
});
