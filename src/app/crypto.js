import { normalizeVaultPayload } from './accounts.js';

export function bytesToBase64(bytes) {
  // Chunked encode — spreading large ciphertexts into fromCharCode blows the stack.
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < view.length; i += chunkSize) {
    binary += String.fromCharCode(...view.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function base64ToBytes(base64) {
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

export async function sha256Hex(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function authHashFor(username, pin) {
  return sha256Hex(`account-vault-auth:v1:${username}:${pin}`);
}

export async function deriveVaultKey(pin, salt) {
  const encoded = new TextEncoder().encode(pin);
  const material = await crypto.subtle.importKey('raw', encoded, 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptVault(nextVaultData, key, salt, keyMode = 'pin') {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(JSON.stringify(normalizeVaultPayload(nextVaultData)));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
  const encrypted = {
    version: 1,
    keyMode,
    kdf: keyMode === 'google' ? 'SERVER-MANAGED-RANDOM-KEY' : 'PBKDF2-SHA256',
    cipher: 'AES-GCM-256',
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
    updatedAt: new Date().toISOString()
  };
  if (keyMode === 'pin') encrypted.iterations = 250000;
  return encrypted;
}

export async function decryptVault(stored, key) {
  const iv = base64ToBytes(stored.iv);
  const ciphertext = base64ToBytes(stored.ciphertext);
  const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
  return normalizeVaultPayload(JSON.parse(new TextDecoder().decode(decrypted)));
}
