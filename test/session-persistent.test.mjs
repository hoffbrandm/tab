import test from "node:test";
import assert from "node:assert/strict";
import {
  SAFARI_HOME_HINT_KEY,
  SESSION_KEY,
  createMemoryIdb,
  createPersistentSession,
  dismissSafariHomeHint,
} from "../session.js";
import { GistError, isDefiniteGitHubAuthRejection } from "../gist-store.js";

function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem(key) { return Object.hasOwn(data, key) ? data[key] : null; },
    setItem(key, value) { data[key] = String(value); },
    removeItem(key) { delete data[key]; },
    data,
  };
}

test("persistent session writes localStorage and IndexedDB, not sessionStorage", async () => {
  const local = memoryStorage();
  const session = memoryStorage();
  const idb = createMemoryIdb();
  const store = createPersistentSession({ localStorage: local, sessionStorage: session, idb });
  await store.write({ token: "gho_test", login: "hoffbrandm" });
  assert.deepEqual(await store.read(), { token: "gho_test", login: "hoffbrandm" });
  assert.equal(local.data[SESSION_KEY]?.includes("gho_test"), true);
  assert.equal(session.getItem(SESSION_KEY), null);
  assert.equal(await idb.get(), local.data[SESSION_KEY]);
});

test("migrates legacy sessionStorage token into durable storage", async () => {
  const legacy = JSON.stringify({ token: "gho_legacy", login: "me" });
  const local = memoryStorage();
  const session = memoryStorage({ [SESSION_KEY]: legacy });
  const idb = createMemoryIdb();
  const store = createPersistentSession({ localStorage: local, sessionStorage: session, idb });
  const got = await store.read();
  assert.deepEqual(got, { token: "gho_legacy", login: "me" });
  assert.equal(local.data[SESSION_KEY], legacy);
  assert.equal(session.getItem(SESSION_KEY), null);
});

test("recovers from IndexedDB when localStorage was cleared", async () => {
  const payload = JSON.stringify({ token: "gho_idb", login: "u" });
  const local = memoryStorage();
  const idb = createMemoryIdb();
  await idb.set(payload);
  const store = createPersistentSession({ localStorage: local, sessionStorage: memoryStorage(), idb });
  assert.deepEqual(await store.read(), { token: "gho_idb", login: "u" });
  assert.equal(local.data[SESSION_KEY], payload);
});

test("clear removes all credential stores", async () => {
  const local = memoryStorage();
  const session = memoryStorage();
  const idb = createMemoryIdb();
  const store = createPersistentSession({ localStorage: local, sessionStorage: session, idb });
  await store.write({ token: "gho_x", login: "" });
  await store.clear();
  assert.equal(await store.read(), null);
  assert.equal(local.getItem(SESSION_KEY), null);
  assert.equal(await idb.get(), null);
});

test("isDefiniteGitHubAuthRejection is only HTTP 401", () => {
  assert.equal(isDefiniteGitHubAuthRejection(new GistError("nope", 401)), true);
  assert.equal(isDefiniteGitHubAuthRejection(new GistError("rate", 403)), false);
  assert.equal(isDefiniteGitHubAuthRejection(new GistError("busy", 503)), false);
  assert.equal(isDefiniteGitHubAuthRejection(new Error("network")), false);
});

test("Safari home-screen hint dismiss flag is stored once", () => {
  const storage = memoryStorage();
  dismissSafariHomeHint(storage);
  assert.equal(storage.getItem(SAFARI_HOME_HINT_KEY), "1");
});