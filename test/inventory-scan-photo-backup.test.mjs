import test from "node:test";
import assert from "node:assert/strict";
import { applyUpdate, inventoryToContent, mergeInventories, parseInventory } from "../inventory.js";
import { createInventoryStore, INVENTORY_BACKUP_FILENAME } from "../inventory-store.js";
import {
  applyScanRowsToInventory,
  buildScanReviewRows,
  rowsFromFormData,
  splitScanLocationGuess,
  validatePhotoScanPayload,
} from "../inventory-scan-review.js";
import { INVENTORY_SCANS_FILENAME } from "../inventory-media.js";

const at = "2026-12-01T10:00:00.000Z";
const SEED = {
  version: 2,
  places: [{ id: "pl-gar", name: "Garage", createdAt: at, updatedAt: at }],
  containers: [{ id: "ct-red", name: "Red toolbox", placeId: "pl-gar", createdAt: at, updatedAt: at }],
  items: [{ id: "i1", name: "Claw hammer", placeId: "pl-gar", containerId: "ct-red", count: 1, stock: "plenty", createdAt: at, updatedAt: at }],
};

const form = (entries) => ({ get: (key) => (key in entries ? entries[key] : null) });

test("a scan's place guess becomes Room and Box; a known box brings its room", () => {
  const inv = parseInventory(SEED);
  assert.deepEqual(splitScanLocationGuess(inv, "Red toolbox"), { placeName: "Garage", containerName: "Red toolbox" });
  assert.deepEqual(splitScanLocationGuess(inv, "Loft · Blue crate"), { placeName: "Loft", containerName: "Blue crate" });
  assert.deepEqual(splitScanLocationGuess(inv, ""), { placeName: "", containerName: "" });
});

test("scan rows save Room and Box, keep an existing item where it lives, never fuzzy-merge a new one", () => {
  const inv = parseInventory(SEED);
  const payload = validatePhotoScanPayload({ items: [
    { name: "Claw hammer", count: 2, location_guess: "Kitchen" },
    { name: "Hammer drill", count: 1 },
  ] });
  const rows = buildScanReviewRows(inv, payload);
  assert.equal(rows[0].mode, "existing");
  assert.equal(rows[0].containerName, "Red toolbox", "existing item keeps its own box, not the guess");
  const out = rowsFromFormData(form({
    "scanInclude_scan-0": "on",
    "scanInclude_scan-1": "on",
    "scanPlace_scan-1": "Garage",
    "scanBox_scan-1": "Red toolbox",
  }), rows, inv);
  applyScanRowsToInventory(inv, out, applyUpdate, { scanPhotoId: "sc-test-1" });
  const hammer = inv.items.find((item) => item.id === "i1");
  const drill = inv.items.find((item) => item.name === "Hammer drill");
  assert.equal(hammer.count, 3);
  assert.equal(hammer.containerId, "ct-red");
  assert.ok(drill, "Hammer drill saved as its own item");
  assert.equal(drill.containerId, "ct-red");
  assert.equal(drill.scanPhotoId, "sc-test-1");
  assert.equal(hammer.scanPhotoId, "sc-test-1");
});

test("the scan photo link survives the gist round trip and a merge", () => {
  const inv = parseInventory(SEED);
  applyUpdate(inv, { itemId: "i1", name: "Claw hammer", stock: "plenty", scanPhotoId: "sc-abc-123" });
  const back = parseInventory(JSON.parse(inventoryToContent(inv)));
  assert.equal(back.items[0].scanPhotoId, "sc-abc-123");
  assert.equal(mergeInventories(back, parseInventory(SEED)).items[0].scanPhotoId, "sc-abc-123");
  // Old data with no link still loads exactly as before.
  assert.equal(parseInventory(SEED).items[0].scanPhotoId, undefined);
  assert.equal(parseInventory({ items: [{ id: "x", name: "X", scanPhotoId: "../evil" }] }).items[0].scanPhotoId, null);
});

test("scan thumbnails have their own gist file", () => {
  assert.equal(INVENTORY_SCANS_FILENAME, "inventory-scans.json");
});

test("the first save keeps an untouched copy of inventory.json, once", async () => {
  const original = `${JSON.stringify(SEED, null, 2)}\n`;
  let files = { "tab.json": { content: "{}" }, "inventory.json": { content: original } };
  const patches = [];
  const fetchImpl = async (url, init = {}) => {
    if (init.method === "PATCH") {
      const body = JSON.parse(init.body);
      patches.push(Object.keys(body.files));
      for (const [name, file] of Object.entries(body.files)) files[name] = { content: file.content };
      return new Response("{}", { status: 200 });
    }
    return new Response(JSON.stringify({ id: "g", files }), { status: 200 });
  };
  const client = createInventoryStore({ token: "t", fetchImpl });
  const { inventory } = await client.read("g");
  await client.write(inventory, "g");
  await client.write(inventory, "g");
  assert.deepEqual(patches[0].sort(), ["inventory.json", INVENTORY_BACKUP_FILENAME].sort());
  assert.deepEqual(patches[1], ["inventory.json"]);
  assert.equal(files[INVENTORY_BACKUP_FILENAME].content, original, "backup is byte-for-byte the old file");
});
