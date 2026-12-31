const DB_NAME = "campuscare-audio";
const DB_VERSION = 1;
const STORE_NAME = "notes";

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available in this browser."));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Could not open local audio storage."));
  });
}

async function runTx<T>(
  mode: IDBTransactionMode,
  op: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openAudioDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode);
    const req = op(tx.objectStore(STORE_NAME));
    let result: T;
    req.onsuccess = () => {
      result = req.result;
    };
    req.onerror = () => reject(req.error ?? new Error("Local audio storage error."));
    tx.oncomplete = () => {
      db.close();
      resolve(result);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Local audio transaction failed."));
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error ?? new Error("Local audio transaction aborted."));
    };
  });
}

export async function saveAudio(id: string, blob: Blob): Promise<void> {
  await runTx("readwrite", (store) => store.put(blob, id));
}

export async function loadAudio(id: string): Promise<Blob | null> {
  const res = await runTx<Blob | undefined>("readonly", (store) => store.get(id));
  return res ?? null;
}

export async function deleteAudio(id: string): Promise<void> {
  await runTx("readwrite", (store) => store.delete(id));
}

export async function clearAllAudio(): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  await runTx("readwrite", (store) => store.clear());
}
