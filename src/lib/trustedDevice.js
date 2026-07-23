const DB_NAME = 'account-vault-trusted-device';
const DB_VERSION = 1;
const STORE_NAME = 'credentials';

function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase();
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) database.createObjectStore(STORE_NAME);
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

// Compatibility cleanup only: Google vaults no longer persist a PIN on a
// trusted device. Remove any credential created by the previous implementation.
export async function forgetTrustedDevice(email) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return;
  await withStore('readwrite', (store) => requestValue(store.clear()));
}
