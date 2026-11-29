/**
 * userDataExport.ts
 * GDPR Article 20 / CCPA Compliant Data Portability Utility.
 * Exports all user-created markers, custom pins, preferences, geofence tripwires,
 * and SITREP logs into an offline JSON archive.
 */

export interface ExportDataPackage {
  metadata: {
    exportDate: string;
    version: string;
    app: string;
    compliance: string;
  };
  userPreferences: Record<string, any>;
  customPins: any[];
  geofenceZones: any[];
  sitrepReports: any[];
  localStorageDump: Record<string, any>;
}

export async function exportUserData(): Promise<void> {
  if (typeof window === 'undefined') return;

  // 1. Collect local storage entries safely
  const localDump: Record<string, any> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && !key.toLowerCase().includes('secret') && !key.toLowerCase().includes('token')) {
      try {
        localDump[key] = JSON.parse(localStorage.getItem(key) || 'null');
      } catch {
        localDump[key] = localStorage.getItem(key);
      }
    }
  }

  // 2. Assemble export bundle
  const bundle: ExportDataPackage = {
    metadata: {
      exportDate: new Date().toISOString(),
      version: '1.0.0',
      app: 'SPHINX Tactical OS',
      compliance: 'GDPR Article 20 Right to Data Portability & CCPA'
    },
    userPreferences: localDump['sphinx_settings'] || {},
    customPins: localDump['sphinx_custom_pins'] || [],
    geofenceZones: localDump['sphinx_geofences'] || [],
    sitrepReports: localDump['sphinx_sitreps'] || [],
    localStorageDump: localDump
  };

  // 3. Trigger JSON file download
  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `sphinx_tactical_data_export_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
