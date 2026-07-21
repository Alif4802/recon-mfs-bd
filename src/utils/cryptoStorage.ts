export interface EncryptedEnvelope {
  ciphertext: string;
  iv: string;
  salt: string;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binaryString = window.atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

async function deriveKey(pin: string, salt: Uint8Array): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(pin),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    baseKey,
    {
      name: 'AES-GCM',
      length: 256,
    },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypts arbitrary data using AES-GCM 256-bit key derived from user PIN.
 * Returns a self-contained base64 serialized envelope.
 */
export async function encryptData(pin: string, data: unknown): Promise<EncryptedEnvelope> {
  const encoder = new TextEncoder();
  const serialized = JSON.stringify(data);
  const encodedData = encoder.encode(serialized);

  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));

  const key = await deriveKey(pin, salt);

  const ciphertextBuffer = await window.crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: iv,
    },
    key,
    encodedData
  );

  return {
    ciphertext: arrayBufferToBase64(ciphertextBuffer),
    iv: arrayBufferToBase64(iv.buffer),
    salt: arrayBufferToBase64(salt.buffer),
  };
}

/**
 * Decrypts a base64 envelope using AES-GCM with key derived from user PIN.
 * Throws an error if key derivation or decryption fails (wrong PIN / corrupted data).
 */
export async function decryptData<T>(pin: string, envelope: EncryptedEnvelope): Promise<T> {
  const iv = new Uint8Array(base64ToArrayBuffer(envelope.iv));
  const salt = new Uint8Array(base64ToArrayBuffer(envelope.salt));
  const ciphertext = base64ToArrayBuffer(envelope.ciphertext);

  const key = await deriveKey(pin, salt);

  const decryptedBuffer = await window.crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: iv,
    },
    key,
    ciphertext
  );

  const decoder = new TextDecoder();
  const decryptedText = decoder.decode(decryptedBuffer);
  return JSON.parse(decryptedText) as T;
}
