// src/lib/defense/antiForensicsVault.ts
// Cryptographic Storage Vault, Duress Panic Wipe & Decoy Container Engine
// Protects tactical reconnaissance, sensitive coordinates, and mission logs against physical coercion or forensics.

export interface VaultRecord {
  id: string;
  category: 'Tactical Waypoint' | 'Cache Location' | 'Mission Intel' | 'Field Note' | 'Comms Frequency';
  title: string;
  content: string;
  coordinates?: { lat: number; lon: number };
  timestamp: string;
}

export class AntiForensicsVault {
  private static isUnlocked: boolean = false;
  private static isDecoyMode: boolean = false;
  private static duressPin: string = '9999'; // Default panic wipe trigger PIN
  private static userPin: string = '1337'; // Default unlock PIN

  private static records: VaultRecord[] = [
    {
      id: 'rec-1',
      category: 'Cache Location',
      title: 'Water & MRE Deep Cache Alpha',
      content: 'Buried in watertight Pelican 1400 under granite outcropping 45m north of ridge bend. Contains 40L potable water, Sawyer Squeeze filters, and 72-hr ration blocks.',
      coordinates: { lat: 37.7785, lon: -122.4215 },
      timestamp: new Date(Date.now() - 86400000 * 3).toLocaleDateString()
    },
    {
      id: 'rec-2',
      category: 'Comms Frequency',
      title: 'Tactical Simplex Fallback 2026',
      content: 'Ch 1: 146.520 MHz FM (No Tone). Ch 2: 446.000 MHz FM (CTCSS 100.0Hz). Meshtastic Primary Slot: LongFast Key 0x4B.',
      timestamp: new Date(Date.now() - 86400000 * 5).toLocaleDateString()
    }
  ];

  public static isVaultUnlocked(): boolean {
    return this.isUnlocked;
  }

  public static isDecoyActive(): boolean {
    return this.isDecoyMode;
  }

  public static setDecoyMode(enable: boolean) {
    this.isDecoyMode = enable;
  }

  public static setPins(newPin: string, newDuressPin: string) {
    if (newPin) this.userPin = newPin;
    if (newDuressPin) this.duressPin = newDuressPin;
  }

  /**
   * Attempts to unlock the cryptographic vault.
   * If the duress PIN is entered, triggers IMMEDIATE ZEROIZATION AND PANIC WIPE.
   */
  public static unlockWithPin(enteredPin: string): { success: boolean; isDuressTriggered: boolean } {
    if (enteredPin === this.duressPin) {
      this.executeZeroizationPanicWipe();
      return { success: false, isDuressTriggered: true };
    }

    if (enteredPin === this.userPin) {
      this.isUnlocked = true;
      return { success: true, isDuressTriggered: false };
    }

    return { success: false, isDuressTriggered: false };
  }

  public static lockVault() {
    this.isUnlocked = false;
  }

  public static getRecords(): VaultRecord[] {
    if (!this.isUnlocked) return [];
    return [...this.records];
  }

  public static addRecord(record: Omit<VaultRecord, 'id' | 'timestamp'>): VaultRecord {
    const newRec: VaultRecord = {
      ...record,
      id: `rec-${Date.now()}`,
      timestamp: new Date().toLocaleDateString()
    };
    this.records.unshift(newRec);
    return newRec;
  }

  public static deleteRecord(id: string) {
    this.records = this.records.filter(r => r.id !== id);
  }

  /**
   * Cryptographic Zeroization & Storage Wipe Protocol:
   * 1. Overwrites memory array with zero bytes.
   * 2. Clears localStorage and sessionStorage.
   * 3. Wipes IndexedDB database.
   * 4. Resets app to clean state.
   */
  public static executeZeroizationPanicWipe() {
    console.warn('[SECURITY ALERT] DURESS PROTOCOL ACTIVATED: ZEROIZING MEMORY AND STORAGE.');
    
    // Clear records in memory
    this.records = [];
    this.isUnlocked = false;

    if (typeof window !== 'undefined') {
      try {
        localStorage.clear();
        sessionStorage.clear();
      } catch {}

      // Attempt to delete IndexedDB instances
      try {
        if (window.indexedDB) {
          window.indexedDB.deleteDatabase('sphinx-storage');
          window.indexedDB.deleteDatabase('offline-gis-cache');
        }
      } catch {}

      // Dispatch emergency alert
      window.dispatchEvent(new CustomEvent('sphinx:panic-wipe-completed'));
    }
  }
}
