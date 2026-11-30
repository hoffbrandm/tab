import { InventoryError } from "./inventory-store.js";
import { INVENTORY_MEDIA_FILENAME, mediaToContent, parseMediaStore } from "./inventory-media.js";

const GITHUB_API = "https://api.github.com";

export function createMediaStore({ token, fetchImpl = (...args) => fetch(...args), filename = INVENTORY_MEDIA_FILENAME } = {}) {
  if (!token) throw new InventoryError("A GitHub token is required.");

  async function github(path, init = {}) {
    const response = await fetchImpl(`${GITHUB_API}${path}`, {
      ...init,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...init.headers,
      },
    });
    if (!response.ok) throw new InventoryError(`GitHub could not complete that request (${response.status}).`, String(response.status));
    return response.json();
  }

  async function read(gistId) {
    if (!gistId) throw new InventoryError("The private gist is not open yet.");
    const gist = await github(`/gists/${gistId}`);
    const file = gist?.files?.[filename];
    if (!file) return { media: parseMediaStore(null), exists: false };
    let text = typeof file.content === "string" && !file.truncated ? file.content : null;
    if (text == null && file.raw_url) {
      const raw = await fetchImpl(file.raw_url, { headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github.raw" } });
      if (!raw.ok) throw new InventoryError("The media file could not be downloaded.", String(raw.status));
      text = await raw.text();
    }
    if (!text?.trim()) return { media: parseMediaStore(null), exists: true };
    try {
      return { media: parseMediaStore(JSON.parse(text)), exists: true };
    } catch {
      throw new InventoryError("inventory-media.json is not valid JSON.", "corrupt");
    }
  }

  async function write(local, gistId) {
    const remote = await read(gistId);
    const merged = {
      version: 1,
      blobs: { ...(remote.media?.blobs || {}), ...(local?.blobs || {}) },
    };
    await github(`/gists/${gistId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ files: { [filename]: { content: mediaToContent(merged) } } }),
    });
    return parseMediaStore(merged);
  }

  return { read, write };
}

export function createMemoryMediaStore(initial = null) {
  let held = parseMediaStore(initial);
  return {
    async read() { return { media: parseMediaStore(held), exists: true }; },
    async write(local) {
      held = parseMediaStore({ version: 1, blobs: { ...held.blobs, ...local.blobs } });
      return held;
    },
  };
}