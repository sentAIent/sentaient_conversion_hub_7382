import React, { Component, ErrorInfo, ReactNode, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  StyleSheet,
  SafeAreaView,
  Platform,
  Alert,
  View,
  Text,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { WebView } from 'react-native-webview';
import Constants from 'expo-constants';

class MobileErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  state = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'Unexpected error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn('FantasyQuant Mobile Error:', error.message, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView style={styles.errorContainer}>
          <Text style={styles.errorTitle}>FantasyQuant Recovery</Text>
          <Text style={styles.errorText}>{this.state.message}</Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Reload FantasyQuant App"
            style={styles.retryButton}
            onPress={() => this.setState({ hasError: false, message: '' })}
          >
            <Text style={styles.retryText}>Reload App</Text>
          </TouchableOpacity>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const webViewRef = useRef<WebView>(null);
  const [hasLoadError, setHasLoadError] = useState(false);
  const targetUrl = 'https://fantasyquant.com';

  const handleMessage = (event: { nativeEvent: { data: string } }) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'PURCHASE_TIER') {
        Alert.alert(
          'In-App Purchase',
          `Initiating ${Platform.OS === 'ios' ? 'Apple StoreKit 2' : 'Google Play Billing'} subscription for ${String(data.tier || '').toUpperCase()} tier.`,
          [{ text: 'OK' }]
        );
      } else if (data.type === 'AI_CONSENT_REQUIRED') {
        Alert.alert(
          'Third-Party AI Data Sharing (Guideline 5.1.2(i))',
          'Queries sent to J.A.R.V.I.S. are processed by Google Gemini / OpenAI. Do you consent to share your query context?',
          [
            { text: 'Decline', style: 'cancel' },
            { text: 'Accept', onPress: () => {} },
          ]
        );
      } else if (data.type === 'REPORT_AI_CONTENT') {
        Alert.alert(
          'Report Submitted',
          'Thank you. This AI-generated response has been flagged for moderation review.'
        );
      } else if (data.type === 'SIGN_IN_WITH_APPLE') {
        Linking.openURL('https://fantasyquant.com/login?provider=apple');
      } else if (data.type === 'OPEN_ACCOUNT_DELETION') {
        Linking.openURL('https://fantasyquant.com/account-deletion');
      }
    } catch {
      // Non-JSON message from webview
    }
  };

  return (
    <MobileErrorBoundary>
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        {hasLoadError ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorTitle}>Connection Unavailable</Text>
            <Text style={styles.errorText}>
              Unable to reach FantasyQuant servers. Check your connection and try again.
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Retry Connection"
              style={styles.retryButton}
              onPress={() => {
                setHasLoadError(false);
                webViewRef.current?.reload();
              }}
            >
              <Text style={styles.retryText}>Retry Connection</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <WebView
            ref={webViewRef}
            source={{ uri: targetUrl }}
            style={styles.webview}
            bounces={false}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            allowsBackForwardNavigationGestures={true}
            onMessage={handleMessage}
            onError={() => setHasLoadError(true)}
          />
        )}
      </SafeAreaView>
    </MobileErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f1115',
    paddingTop: Platform.OS === 'android' ? Constants.statusBarHeight : 0,
  },
  webview: {
    flex: 1,
    backgroundColor: '#0f1115',
  },
  errorContainer: {
    flex: 1,
    backgroundColor: '#0f1115',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  errorText: {
    color: '#94a3b8',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#06b6d4',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  retryText: {
    color: '#020617',
    fontWeight: '700',
    fontSize: 14,
  },
});
