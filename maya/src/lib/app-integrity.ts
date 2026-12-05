/**
 * Play Integrity / Firebase AppCheck Anti-Abuse Attestation Helper
 */

export interface IntegrityAttestation {
  platform: 'android' | 'ios' | 'web';
  token: string;
  issuedAt: string;
}

export async function getAppIntegrityHeaders(): Promise<Record<string, string>> {
  const platform: IntegrityAttestation['platform'] =
    typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent)
      ? 'android'
      : typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent)
      ? 'ios'
      : 'web';

  let token = '';
  if (typeof window !== 'undefined') {
    const w = window as unknown as {
      PlayIntegrity?: { requestIntegrityToken?: () => Promise<string> };
      __APP_CHECK_TOKEN__?: string;
    };
    if (w.PlayIntegrity?.requestIntegrityToken) {
      try {
        token = await w.PlayIntegrity.requestIntegrityToken();
      } catch {
        token = '';
      }
    } else if (w.__APP_CHECK_TOKEN__) {
      token = w.__APP_CHECK_TOKEN__;
    }
  }

  return {
    'X-App-Platform': platform,
    ...(token ? { 'X-Play-Integrity-Token': token } : {}),
  };
}
