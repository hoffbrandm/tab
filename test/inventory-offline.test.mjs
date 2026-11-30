import test from "node:test";
import assert from "node:assert/strict";
import { readOfflineSnapshot, writeOfflineSnapshot } from "../inventory-offline-cache.js";
import { buildInsuranceReportHtml } from "../inventory-insurance-report.js";

test("offline snapshot round-trip", () => {
  const memory = new Map();
  const storage = {
    getItem: (k) => memory.get(k) ?? null,
    setItem: (k, v) => memory.set(k, v),
  };
  const inv = { version: 2, items: [{ id: "a", name: "Demo", updatedAt: "2026-12-01T12:00:00.000Z", createdAt: "2026-12-01T12:00:00.000Z" }], places: [], containers: [], deleted: [] };
  const media = { version: 1, blobs: {} };
  writeOfflineSnapshot(inv, media, storage);
  const read = readOfflineSnapshot(storage);
  assert.deepEqual(read.inventory.items[0].name, "Demo");
});

test("insurance report html lists items", () => {
  const inv = {
    version: 2,
    items: [{ id: "x", name: "Tripod", valuePence: 5000, updatedAt: "2026-12-01T12:00:00.000Z", createdAt: "2026-12-01T12:00:00.000Z" }],
    places: [],
    containers: [],
    deleted: [],
  };
  const html = buildInsuranceReportHtml(inv, { version: 1, blobs: {} }, { generatedAt: new Date("2026-12-02T12:00:00Z") });
  assert.match(html, /Tripod/);
  assert.match(html, /£50\.00/);
});