import test from "node:test";
import assert from "node:assert/strict";
import { emptyInventory, applyUpdate } from "../inventory.js";
import {
  applyScanRowsToInventory,
  buildScanReviewRows,
  defaultScanRowMode,
  exactNameMatch,
  parseScanCorrectionInName,
  proposeScanMatch,
  rowsFromFormData,
  validatePhotoScanPayload,
} from "../inventory-photo-scan.js";

const at = "2026-12-15T12:00:00.000Z";

const inv = emptyInventory();
inv.items.push({
  id: "m3",
  name: "M3 screw",
  stock: "plenty",
  count: 20,
  createdAt: at,
  updatedAt: at,
});

test("validatePhotoScanPayload rejects bad JSON shapes", () => {
  assert.equal(validatePhotoScanPayload(null), null);
  assert.equal(validatePhotoScanPayload({ items: [] }), null);
  const ok = validatePhotoScanPayload({
    items: [{ name: "Wood screw", count: 12, confidence: 0.8 }],
  });
  assert.equal(ok.items[0].name, "Wood screw");
  assert.equal(ok.items[0].count, 12);
});

test("proposeScanMatch prefers existing item", () => {
  const exact = proposeScanMatch(inv, "m3 screw");
  assert.equal(exact.item.id, "m3");
  const row = buildScanReviewRows(inv, {
    items: [{ name: "M3 screw", count: 5, note: "", confidence: 0.9 }],
  })[0];
  assert.equal(row.mode, "existing");
  assert.equal(row.existingId, "m3");
});

test("applyScanRowsToInventory adds count to existing", () => {
  const rows = [{
    key: "scan-0",
    name: "M3 screw",
    count: 5,
    include: true,
    mode: "existing",
    existingId: "m3",
  }];
  const touched = applyScanRowsToInventory(inv, rows, applyUpdate);
  assert.equal(touched.length, 1);
  assert.equal(inv.items.find((i) => i.id === "m3").count, 25);
});

test("rowsFromFormData respects include and mode", () => {
  const modalRows = [{
    key: "a",
    name: "Washer",
    count: 2,
    existingId: "m3",
    include: true,
    mode: "existing",
  }];
  const fd = new FormData();
  fd.set("scanInclude_a", "on");
  fd.set("scanName_a", "Washer");
  fd.set("scanCount_a", "3");
  fd.set("scanMode_a", "new");
  const rows = rowsFromFormData(fd, modalRows);
  assert.equal(rows[0].count, 3);
  assert.equal(rows[0].mode, "new");
});

test("exactNameMatch is case-insensitive", () => {
  assert.equal(exactNameMatch(inv, "M3 Screw")?.id, "m3");
});

test("defaultScanRowMode uses existing only on exact name match", () => {
  assert.equal(defaultScanRowMode(inv, "M3 screw").mode, "existing");
  assert.equal(defaultScanRowMode(inv, "Wood screw").mode, "new");
});

test("parseScanCorrectionInName splits name, size, and location", () => {
  const parsed = parseScanCorrectionInName("2L brake fluid, garage", {});
  assert.equal(parsed.name, "Brake fluid");
  assert.match(parsed.amount, /2\s*L/i);
  assert.equal(parsed.location, "garage");
  assert.ok(parsed.hints.includes("location"));
  assert.ok(parsed.hints.includes("amount"));
});

test("rowsFromFormData keeps location and amount fields after name correction", () => {
  const modalRows = [{
    key: "a",
    name: "Wrong label",
    count: 2,
    locationGuess: "Shed",
    include: true,
    mode: "new",
  }];
  const fd = new FormData();
  fd.set("scanInclude_a", "on");
  fd.set("scanName_a", "Cable tie, loft");
  fd.set("scanCount_a", "5");
  fd.set("scanLocation_a", "Loft");
  fd.set("scanAmount_a", "200 mm");
  fd.set("scanMode_a", "new");
  const rows = rowsFromFormData(fd, modalRows, inv);
  assert.equal(rows[0].name, "Cable tie");
  assert.equal(rows[0].location, "Loft");
  assert.equal(rows[0].amountText, "200 mm");
  assert.equal(rows[0].count, 5);
});

test("correct recognition saves location on new item", () => {
  const fresh = emptyInventory();
  const rows = [{
    key: "scan-0",
    name: "Demo widget",
    count: 3,
    location: "Workshop bench",
    amountText: "2 L",
    note: "mock",
    include: true,
    mode: "new",
  }];
  applyScanRowsToInventory(fresh, rows, applyUpdate);
  const item = fresh.items[0];
  assert.equal(item.name, "Demo widget");
  assert.equal(item.count, 3);
  assert.match(item.location || item.legacyLocation, /Workshop bench/i);
  assert.match(item.note, /2 L/);
});

test("wrong recognition then correction saves as new with edited name", () => {
  const fresh = emptyInventory();
  fresh.items.push({
    id: "plug",
    name: "Plug socket",
    stock: "plenty",
    count: 2,
    createdAt: at,
    updatedAt: at,
  });
  const built = buildScanReviewRows(fresh, {
    items: [{ name: "Plug socket", count: 1, confidence: 0.6 }],
  })[0];
  assert.equal(built.mode, "existing");
  const fd = new FormData();
  fd.set("scanInclude_scan-0", "on");
  fd.set("scanName_scan-0", "Fuse");
  fd.set("scanCount_scan-0", "4");
  fd.set("scanLocation_scan-0", "Utility drawer");
  fd.set("scanMode_scan-0", "new");
  const rows = rowsFromFormData(fd, [built], fresh);
  applyScanRowsToInventory(fresh, rows.filter((r) => r.include), applyUpdate);
  assert.equal(fresh.items.find((i) => i.name === "Fuse")?.count, 4);
  assert.equal(fresh.items.find((i) => i.id === "plug")?.count, 2);
});