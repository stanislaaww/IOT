import type { Reading } from '../types';

const DB_NAME = 'greenhouse';
const STORE = 'readings';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { autoIncrement: true });
        store.createIndex('ts', 'timestamp');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Сохранить измерение в IndexedDB (best-effort: ошибки не роняют приложение). */
export async function saveReading(r: Reading): Promise<void> {
  try {
    const db = await openDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).add(r);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  } catch {
    // IndexedDB может быть недоступен (приватный режим) — просто пропускаем.
  }
}

/** История из IndexedDB: ISO-строки сортируются лексикографически, поэтому lowerBound работает. */
export async function loadReadings(deviceId: string, sinceIso: string): Promise<Reading[]> {
  const db = await openDb();
  try {
    return await new Promise<Reading[]>((resolve, reject) => {
      const out: Reading[] = [];
      const tx = db.transaction(STORE, 'readonly');
      const idx = tx.objectStore(STORE).index('ts');
      const req = idx.openCursor(IDBKeyRange.lowerBound(sinceIso));
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) {
          resolve(out);
          return;
        }
        const r = cursor.value as Reading;
        if (r.deviceId === deviceId) out.push(r);
        cursor.continue();
      };
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}
