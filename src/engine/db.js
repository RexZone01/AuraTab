const DB_NAME = 'AuraTabDB';
const DB_VERSION = 2;
const WALLPAPER_STORE = 'wallpapers';
const AUDIO_STORE = 'audios';
const ACTIVE_AUDIO_KEY = 'active_audio';

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(WALLPAPER_STORE)) {
        db.createObjectStore(WALLPAPER_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(AUDIO_STORE)) {
        db.createObjectStore(AUDIO_STORE, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function addWallpaper(record) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(WALLPAPER_STORE, 'readwrite');
    tx.objectStore(WALLPAPER_STORE).put(record);

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getAllWallpapers() {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(WALLPAPER_STORE, 'readonly');
    const request = tx.objectStore(WALLPAPER_STORE).getAll();

    request.onsuccess = () => {
      db.close();
      const items = request.result || [];
      items.sort(
        (a, b) => (b.createdAt || b.meta?.updatedAt || 0) - (a.createdAt || a.meta?.updatedAt || 0)
      );
      resolve(items);
    };
    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
}

export async function deleteWallpaperById(id) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(WALLPAPER_STORE, 'readwrite');
    tx.objectStore(WALLPAPER_STORE).delete(id);

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function saveCustomAudio({ blob, meta }) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE, 'readwrite');
    tx.objectStore(AUDIO_STORE).put({
      id: ACTIVE_AUDIO_KEY,
      blob,
      meta,
    });

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getActiveCustomAudio() {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE, 'readonly');
    const request = tx.objectStore(AUDIO_STORE).get(ACTIVE_AUDIO_KEY);

    request.onsuccess = () => {
      db.close();
      resolve(request.result || null);
    };
    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
}

export async function deleteActiveCustomAudio() {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE, 'readwrite');
    tx.objectStore(AUDIO_STORE).delete(ACTIVE_AUDIO_KEY);

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getStorageUsage() {
  if (!navigator.storage?.estimate) {
    return { usage: 0, quota: 0 };
  }
  const { usage = 0, quota = 0 } = await navigator.storage.estimate();
  return { usage, quota };
}