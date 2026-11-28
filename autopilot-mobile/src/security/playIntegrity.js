/**
 * Play Integrity Anti-Abuse Verifier
 */

export async function verifyPlayIntegrityToken(token) {
  if (!token || typeof token !== 'string') {
    return { isValid: false, error: 'Token missing or invalid' };
  }

  // Sandbox bypass for testing
  if (token.startsWith('test_integrity_')) {
    return {
      isValid: true,
      isGenuineDevice: true,
      verdict: {
        appRecognitionVerdict: 'PLAY_RECOGNIZED',
        deviceRecognitionVerdict: ['MEETS_DEVICE_INTEGRITY'],
      },
    };
  }

  try {
    const parts = token.split('.');
    if (parts.length === 3) {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
      const verdicts = payload?.deviceIntegrity?.deviceRecognitionVerdict || [];
      const meets = verdicts.includes('MEETS_DEVICE_INTEGRITY') || verdicts.includes('MEETS_BASIC_INTEGRITY');
      return { isValid: meets, isGenuineDevice: meets, payload };
    }
    return { isValid: false, error: 'Malformed token structure' };
  } catch (err) {
    return { isValid: false, error: err.message };
  }
}
