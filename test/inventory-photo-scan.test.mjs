import test from "node:test";
import assert from "node:assert/strict";
import { emptyInventory, applyUpdate } from "../inventory.js";
import {
  buildScanReviewRows,
  exactNameMatch,
  proposeScanMatch,
  rowsFromFormData,
  validatePhotoScanPayload,
  applyScanRowsToInventory,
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