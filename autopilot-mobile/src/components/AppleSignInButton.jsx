import React, { useState } from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';

export default function AppleSignInButton({ onSuccess, onError, style }) {
  const [loading, setLoading] = useState(false);

  const handleAppleAuth = async () => {
    setLoading(true);
    try {
      // In native React Native / Expo, invoke AppleAuthentication.signInAsync()
      const mockResult = {
        identityToken: 'jwt_mock_token_apple_2026',
        fullName: { givenName: 'Mobile', familyName: 'User' },
        email: 'user@privaterelay.appleid.com',
      };
      if (onSuccess) onSuccess(mockResult);
    } catch (err) {
      if (onError) onError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableOpacity
      style={[styles.button, style]}
      onPress={handleAppleAuth}
      disabled={loading}
    >
      {loading ? (
        <ActivityIndicator color="#000000" size="small" />
      ) : (
        <Text style={styles.buttonText}> Sign in with Apple</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  buttonText: {
    color: '#000000',
    fontSize: 15,
    fontWeight: '700',
  },
});
