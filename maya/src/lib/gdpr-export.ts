/**
 * GDPR / User Data Portability & Export Utility
 */

export interface UserDataExportBundle {
  exportedAt: string;
  schemaVersion: '1.0';
  app: 'Maya / Sentaient';
  userId?: string | null;
  localStorageData: Record<string, unknown>;
}

const EXPORTABLE_KEY_PREFIXES = [
  'maya_',
  'sentaient_',
  'lang_',
  'ielts_',
  'srs_',
];

export function buildUserDataExportBundle(userId?: string | null): UserDataExportBundle {
  const localStorageData: Record<string, unknown> = {};

  if (typeof window !== 'undefined' && window.localStorage) {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key) continue;
      if (!EXPORTABLE_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) continue;
      const raw = window.localStorage.getItem(key);
      if (raw === null) continue;
      try {
        localStorageData[key] = JSON.parse(raw);
      } catch {
        localStorageData[key] = raw;
      }
    }
  }

  return {
    exportedAt: new Date().toISOString(),
    schemaVersion: '1.0',
    app: 'Maya / Sentaient',
    userId: userId || null,
    localStorageData,
  };
}

export function downloadUserDataJson(userId?: string | null): UserDataExportBundle {
  const bundle = buildUserDataExportBundle(userId);
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `maya-user-data-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
  return bundle;
}

export const exportUserData = downloadUserDataJson;

