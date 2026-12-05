export async function deriveKey(password: string, salt: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits', 'deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: enc.encode(salt),
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptData(data: string, key: CryptoKey): Promise<{ cipherText: string, iv: string }> {
  const enc = new TextEncoder();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipherBuffer = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: iv
    },
    key,
    enc.encode(data)
  );
  
  const cipherArray = Array.from(new Uint8Array(cipherBuffer));
  const cipherText = btoa(String.fromCharCode(...cipherArray));
  const ivArray = Array.from(iv);
  const ivString = btoa(String.fromCharCode(...ivArray));
  
  return { cipherText, iv: ivString };
}

export async function decryptData(cipherText: string, ivString: string, key: CryptoKey): Promise<string> {
  const dec = new TextDecoder();
  const ivArray = new Uint8Array(atob(ivString).split('').map(char => char.charCodeAt(0)));
  const cipherArray = new Uint8Array(atob(cipherText).split('').map(char => char.charCodeAt(0)));
  
  const plainBuffer = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: ivArray
    },
    key,
    cipherArray
  );
  return dec.decode(plainBuffer);
}
