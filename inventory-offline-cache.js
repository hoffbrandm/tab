/** Last-known inventory + media for offline reopen (browser storage). */

export const OFFLINE_INVENTORY_KEY = "tab.offline.inventory.v1";
export const OFFLINE_MEDIA_KEY = "tab.offline.media.v1";

export function writeOfflineSnapshot(inventory, media, storage) {
  const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);
  if (!store) return;
  try {
    store.setItem(OFFLINE_INVENTORY_KEY, JSON.stringify(inventory));
    store.setItem(OFFLINE_MEDIA_KEY, JSON.stringify(media ?? { version: 1, blobs: {} }));
  } catch { /* private mode / quota */ }
}

export function readOfflineSnapshot(storage) {
  const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);
  if (!store) return null;
  try {
    const invRaw = store.getItem(OFFLINE_INVENTORY_KEY);
    if (!invRaw) return null;
    const medRaw = store.getItem(OFFLINE_MEDIA_KEY);
    return {
      inventory: JSON.parse(invRaw),
      media: medRaw ? JSON.parse(medRaw) : { version: 1, blobs: {} },
    };
  } catch {
    return null;
  }
}