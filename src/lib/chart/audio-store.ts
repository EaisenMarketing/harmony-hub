// El audio se queda en este dispositivo (IndexedDB): nunca se sube ni se comparte.
const DB = 'acorde-live-charts';
const STORE = 'audio';

const open = () => new Promise<IDBDatabase>((resolve, reject) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(STORE);
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
});

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  try {
    const db = await open();
    return await new Promise<T>((resolve, reject) => {
      const req = fn(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }).finally(() => db.close());
  } catch (e) {
    // Navegación privada o sin espacio: el chart funciona igual, solo habrá que volver a elegir el audio.
    console.warn('audio-store', e);
    return undefined;
  }
}

export const saveAudio = (id: string, blob: Blob) => run('readwrite', (s) => s.put(blob, id));
export const loadAudio = (id: string) => run<Blob>('readonly', (s) => s.get(id));
export const deleteAudio = (id: string) => run('readwrite', (s) => s.delete(id));
