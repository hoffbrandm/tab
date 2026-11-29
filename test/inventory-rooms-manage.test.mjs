import test from "node:test";
import assert from "node:assert/strict";
import {
  countItemsForContainer,
  countItemsForPlace,
  deleteContainer,
  deletePlace,
  ensureContainer,
  ensurePlace,
  findContainer,
  itemsInPlace,
} from "../inventory-places.js";
import { applyUpdate, parseInventory } from "../inventory.js";

const at = "2026-01-01T00:00:00.000Z";

test("countItemsForPlace and countItemsForContainer", () => {
  const inv = parseInventory({
    version: 2,
    places: [
      { id: "p1", name: "Garage", createdAt: at, updatedAt: at },
      { id: "p2", name: "Office", createdAt: at, updatedAt: at },
    ],
    containers: [{
      id: "c1",
      name: "Electrical box",
      placeId: "p1",
      needsPlace: false,
      createdAt: at,
      updatedAt: at,
    }],
    items: [],
  });
  applyUpdate(inv, { name: "Socket", containerId: "c1", stock: "plenty", forceNew: true });
  applyUpdate(inv, { name: "Stapler", placeId: "p2", stock: "plenty", forceNew: true });
  assert.equal(countItemsForContainer(inv, "c1"), 1);
  assert.equal(countItemsForPlace(inv, "p1"), 1);
  assert.equal(countItemsForPlace(inv, "p2"), 1);
});

test("deleteContainer drops box but items keep the room", () => {
  const inv = parseInventory({
    version: 2,
    places: [{ id: "p1", name: "Garage", createdAt: at, updatedAt: at }],
    containers: [{
      id: "c1",
      name: "Toolbox",
      placeId: "p1",
      needsPlace: false,
      createdAt: at,
      updatedAt: at,
    }],
    items: [],
  });
  const { item } = applyUpdate(inv, { name: "Hammer", containerId: "c1", stock: "plenty", forceNew: true });
  const ok = deleteContainer(inv, "c1");
  assert.equal(ok.ok, true);
  assert.equal(findContainer(inv, "c1"), null);
  const row = inv.items.find((row) => row.id === item.id);
  assert.equal(row.containerId, null);
  assert.equal(row.placeId, "p1");
  assert.equal(itemsInPlace(inv, "p1", "").length, 1);
});

test("deletePlace moves boxes and loose items to another room", () => {
  const inv = parseInventory({
    version: 2,
    places: [
      { id: "p1", name: "Garage", createdAt: at, updatedAt: at },
      { id: "p2", name: "Office", createdAt: at, updatedAt: at },
    ],
    containers: [{
      id: "c1",
      name: "Electrical box",
      placeId: "p1",
      needsPlace: false,
      createdAt: at,
      updatedAt: at,
    }],
    items: [],
  });
  applyUpdate(inv, { name: "Fuse", containerId: "c1", stock: "plenty", forceNew: true });
  applyUpdate(inv, { name: "Chair", placeId: "p1", stock: "plenty", forceNew: true });
  const ok = deletePlace(inv, "p1", { moveToPlaceId: "p2" });
  assert.equal(ok.ok, true);
  assert.equal(inv.places.some((p) => p.id === "p1"), false);
  assert.equal(findContainer(inv, "c1")?.placeId, "p2");
  assert.equal(countItemsForPlace(inv, "p2"), 2);
});

test("deletePlace with no target leaves boxes unplaced", () => {
  const inv = parseInventory({ version: 2, places: [], containers: [], items: [] });
  const now = new Date(at);
  const garage = ensurePlace(inv, "Garage", at);
  const box = ensureContainer(inv, { name: "Loose tub", placeId: garage.id }, at);
  applyUpdate(inv, { name: "Tape", containerId: box.id, stock: "plenty", forceNew: true });
  const ok = deletePlace(inv, garage.id, { moveToPlaceId: null, now });
  assert.equal(ok.ok, true);
  assert.equal(findContainer(inv, box.id)?.placeId, null);
  assert.ok(findContainer(inv, box.id)?.needsPlace);
  assert.equal(inv.items[0].containerId, box.id);
  assert.equal(countItemsForContainer(inv, box.id), 1);
});