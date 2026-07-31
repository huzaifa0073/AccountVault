const DB_NAME = 'account-vault-trusted-device';
const DB_VERSION = 1;
const STORE_NAME = 'credentials';
const DEVICE_KEY_ID = '__device_key__';

function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase();
}

function bytesToBase64(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value) {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Trusted-device storage is unavailable.'));
  });
}

async function withStore(mode, operation) {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, mode);
      const store = transaction.objectStore(STORE_NAME);
      let result;

      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => reject(transaction.error ?? new Error('Trusted-device storage failed.'));
      transaction.onabort = () => reject(transaction.error ?? new Error('Trusted-device storage was cancelled.'));

      Promise.resolve(operation(store))
        .then((value) => {
          result = value;
        })
        .catch((error) => {
          transaction.abort();
          reject(error);
        });
    });
  } finally {
    database.close();
  }
}

function requestValue(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Trusted-device storage failed.'));
  });
}

async function deviceKey() {
  const existing = await withStore('readonly', (store) => requestValue(store.get(DEVICE_KEY_ID)));
  if (existing instanceof CryptoKey) return existing;

  const generated = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt'
  ]);
  await withStore('readwrite', (store) => requestValue(store.put(generated, DEVICE_KEY_ID)));
  return generated;
}

export async function rememberTrustedDevicePin(email, pin) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail || !/^\d{4}$/.test(pin)) return false;

  const key = await deviceKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const additionalData = new TextEncoder().encode(`account-vault-device:v1:${normalizedEmail}`);
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData },
    key,
    new TextEncoder().encode(pin)
  );

  await withStore('readwrite', (store) =>
    requestValue(
      store.put(
        {
          version: 1,
          iv: bytesToBase64(iv),
          ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
          updatedAt: new Date().toISOString()
        },
        normalizedEmail
      )
    )
  );
  return true;
}

export async function readTrustedDevicePin(email) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return '';

  try {
    const credential = await withStore('readonly', (store) => requestValue(store.get(normalizedEmail)));
    if (!credential?.iv || !credential?.ciphertext) return '';

    const key = await deviceKey();
    const additionalData = new TextEncoder().encode(`account-vault-device:v1:${normalizedEmail}`);
    const decrypted = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: base64ToBytes(credential.iv),
        additionalData
      },
      key,
      base64ToBytes(credential.ciphertext)
    );
    const pin = new TextDecoder().decode(decrypted);
    return /^\d{4}$/.test(pin) ? pin : '';
  } catch {
    return '';
  }
}

export async function forgetTrustedDevice(email) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return;
  await withStore('readwrite', (store) => requestValue(store.delete(normalizedEmail)));
}
