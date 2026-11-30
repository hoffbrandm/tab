import test from "node:test";
import assert from "node:assert/strict";
import { parseMediaStore } from "../inventory-media.js";
import { parsePhotoId as parseItemPhotoId } from "../inventory-extended.js";
import { parseInventory } from "../inventory.js";

test("parseMediaStore drops oversize blobs", () => {
  const store = parseMediaStore({
    version: 1,
    blobs: {
      ok: { mime: "image/jpeg", data: "YWJj", w: 10, h: 10 },
      big: { mime: "image/jpeg", data: "x".repeat(200_000) },
      bad: { mime: "text/plain", data: "x" },
    },
  });
  assert.ok(store.blobs.ok);
  assert.equal(store.blobs.big, undefined);
  assert.equal(store.blobs.bad, undefined);
});

test("photoId on items and boxes", () => {
  const id = "ph-demo12-ab";
  assert.equal(parseItemPhotoId(id), id);
  assert.equal(parseItemPhotoId("not-valid"), null);
  const inv = parseInventory({
    version: 2,
    items: [{ id: "i1", name: "Lens", photoId: id, updatedAt: "2026-12-01T12:00:00.000Z", createdAt: "2026-12-01T12:00:00.000Z" }],
    containers: [{ id: "c1", name: "Case", photoId: id, updatedAt: "2026-12-01T12:00:00.000Z", createdAt: "2026-12-01T12:00:00.000Z" }],
    places: [],
    deleted: [],
  });
  assert.equal(inv.items[0].photoId, id);
  assert.equal(inv.containers[0].photoId, id);
});