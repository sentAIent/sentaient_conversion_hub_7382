import { NativeBiometric } from '@capgo/capacitor-native-biometric';

export const biometricAuth = {
  isAvailable: async (): Promise<{ has: boolean; biometryType: string }> => {
    try {
      const result = await NativeBiometric.isAvailable();
      return { 
        has: result.isAvailable, 
        biometryType: result.biometryType.toString() 
      };
    } catch (error) {
      console.warn("Biometric check failed, likely on web:", error);
      return { has: false, biometryType: 'None' };
    }
  },
  verify: async (reason: string): Promise<boolean> => {
    try {
      await NativeBiometric.verifyIdentity({
        reason: reason,
        title: "Log in to Maya",
        subtitle: "Authenticate",
        description: "Please authenticate to continue"
      });
      return true;
    } catch (error) {
      console.error("Biometric verification failed:", error);
      return false;
    }
  }
};
