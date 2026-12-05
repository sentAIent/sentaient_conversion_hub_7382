import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
// In a real E2E system, this key is derived client-side and passed via headers.
// For this implementation, we derive a deterministic key from the userId to simulate
// user-specific keys that DB admins do not have access to.
export function getUserKey(userId: string): Buffer {
  return crypto.scryptSync(userId, 'avatar-salt-v1', 32);
}

export function encryptText(text: string, userId: string): string {
  const key = getUserKey(userId);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(text, 'utf8', 'base64');
  encrypted += cipher.final('base64');
  
  const authTag = cipher.getAuthTag().toString('base64');
  
  // Format: iv:authTag:encryptedText
  return `${iv.toString('base64')}:${authTag}:${encrypted}`;
}

export function decryptText(encryptedPayload: string, userId: string): string {
  try {
    const parts = encryptedPayload.split(':');
    if (parts.length !== 3) return encryptedPayload; // Not encrypted or old format
    
    const [ivStr, authTagStr, encryptedTextStr] = parts;
    const key = getUserKey(userId);
    const iv = Buffer.from(ivStr, 'base64');
    const authTag = Buffer.from(authTagStr, 'base64');
    
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encryptedTextStr, 'base64', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.error("Decryption failed:", err);
    return "[Encrypted Memory Unreadable]";
  }
}
