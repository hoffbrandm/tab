export const SESSION_KEY = "tab.session.v1";
export const SAFARI_HOME_HINT_KEY = "tab.hint.safari-home.v1";

const IDB_NAME = "tab-credentials";
const IDB_STORE = "kv";
const IDB_SESSION_KEY = "session";

function parseSessionRaw(raw) {
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw);
    if (saved?.token && typeof saved.token === "string") {
      return { token: saved.token, login: saved.login || "" };
    }
  } catch { /* Ignore a corrupt session. */ }
  return null;
}

/** In browser: open IndexedDB for session backup. In Node/tests: no-op unless injected. */
export function createBrowserIdb() {
  if (typeof indexedDB === "undefined") {
    return {
      async get() { return null; },
      async set() {},
      async remove() {},
    };
  }
  let dbPromise = null;
  function openDb() {
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains(IDB_STORE)) {
            req.result.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }
    return dbPromise;
  }
  return {
    async get() {
      const db = await openDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).get(IDB_SESSION_KEY);
        req.onsuccess = () => resolve(typeof req.result === "string" ? req.result : null);
        req.onerror = () => reject(req.error);
      });
    },
    async set(value) {
      const db = await openDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(value, IDB_SESSION_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    },
    async remove() {
      const db = await openDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).delete(IDB_SESSION_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    },
  };
}

export function createMemoryIdb() {
  let held = null;
  return {
    async get() { return held; },
    async set(value) { held = value; },
    async remove() { held = null; },
  };
}

/** Legacy single-storage session (tests). */
export function createSession({ storage }) {
  if (!storage) throw new Error("Session storage is required.");
  return {
    read() {
      return parseSessionRaw(storage.getItem(SESSION_KEY));
    },
    write({ token, login }) {
      if (!token) throw new Error("A token is required to sign in.");
      storage.setItem(SESSION_KEY, JSON.stringify({ token, login: login || "" }));
    },
    clear() {
      storage.removeItem(SESSION_KEY);
    },
  };
}

/**
 * GitHub token: localStorage + IndexedDB, with one-time migration from sessionStorage.
 * Never logs the token. sessionStorage is cleared after migration so iOS tab churn cannot
 * be the only copy.
 */
export function createPersistentSession({
  localStorage: local = typeof localStorage !== "undefined" ? localStorage : null,
  sessionStorage: session = typeof sessionStorage !== "undefined" ? sessionStorage : null,
  idb = createBrowserIdb(),
} = {}) {
  if (!local) throw new Error("localStorage is required for a persistent session.");

  async function writeAll({ token, login }) {
    if (!token) throw new Error("A token is required to sign in.");
    const payload = JSON.stringify({ token, login: login || "" });
    try { local.setItem(SESSION_KEY, payload); } catch { /* quota / private mode */ }
    try { session?.removeItem(SESSION_KEY); } catch { /* ignore */ }
    try { await idb.set(payload); } catch { /* IDB unavailable */ }
  }

  return {
    /** @returns {Promise<{ token: string, login: string } | null>} */
    async read() {
      let raw = null;
      let shouldBackfill = false;
      try { raw = local.getItem(SESSION_KEY); } catch { raw = null; }
      if (!raw && session) {
        try {
          const legacy = session.getItem(SESSION_KEY);
          if (legacy) {
            raw = legacy;
            shouldBackfill = true;
          }
        } catch { /* ignore */ }
      }
      if (!raw) {
        try { raw = await idb.get(); } catch { raw = null; }
        if (raw) shouldBackfill = true;
      }
      const parsed = parseSessionRaw(raw);
      if (parsed && shouldBackfill) await writeAll(parsed);
      return parsed;
    },
    async write({ token, login }) {
      await writeAll({ token, login });
    },
    async clear() {
      try { local.removeItem(SESSION_KEY); } catch { /* ignore */ }
      try { session?.removeItem(SESSION_KEY); } catch { /* ignore */ }
      try { await idb.remove(); } catch { /* ignore */ }
    },
  };
}

/** Ask the browser to exempt this origin from aggressive storage eviction (iOS PWA / some browsers). */
export async function requestPersistentStorage() {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) return false;
  try {
    if (navigator.storage.persisted && await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export function isStandaloneDisplay() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia?.("(display-mode: standalone)").matches) return true;
  return Boolean(window.navigator.standalone);
}

export function isLikelyIosSafariTab() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return ios && !isStandaloneDisplay();
}

export function shouldShowSafariHomeHint(storage = typeof localStorage !== "undefined" ? localStorage : null) {
  if (!storage || isStandaloneDisplay()) return false;
  if (!isLikelyIosSafariTab()) return false;
  try { return storage.getItem(SAFARI_HOME_HINT_KEY) !== "1"; } catch { return false; }
}

export function dismissSafariHomeHint(storage = typeof localStorage !== "undefined" ? localStorage : null) {
  try { storage?.setItem(SAFARI_HOME_HINT_KEY, "1"); } catch { /* ignore */ }
}