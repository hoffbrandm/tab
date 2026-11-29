import test from "node:test";
import assert from "node:assert/strict";
import { applyUpdate, itemsInPlace, mergeInventories, parseInventory } from "../inventory.js";
import { resolveLocationText } from "../inventory-places.js";

const at = "2026-01-01T00:00:00.000Z";

test("resolveLocationText matches partial box name to existing container", () => {
  const inv = parseInventory({
    version: 2,
    places: [{ id: "p1", name: "Garage", createdAt: at, updatedAt: at }],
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
  const resolved = resolveLocationText(inv, "Electrical");
  assert.equal(resolved.containerId, "c1");
  const { item } = applyUpdate(inv, { name: "Two gang socket", location: "Electrical", stock: "plenty", forceNew: true });
  assert.match(item.location, /Electrical box · Garage/);
  assert.equal(item.containerId, "c1");
});

test("new item is hidden by room filter but exists in full list", () => {
  const inv = parseInventory({
    version: 2,
    places: [
      { id: "p-office", name: "Office", createdAt: at, updatedAt: at },
      { id: "p-garage", name: "Garage", createdAt: at, updatedAt: at },
    ],
    containers: [{
      id: "c-electrical",
      name: "Electrical box",
      placeId: "p-garage",
      needsPlace: false,
      createdAt: at,
      updatedAt: at,
    }],
    items: [],
  });
  const { item } = applyUpdate(inv, {
    name: "Two gang socket",
    location: "Electrical",
    stock: "plenty",
    forceNew: true,
  });
  assert.equal(itemsInPlace(inv, "p-office", "").length, 0);
  assert.equal(itemsInPlace(inv, "", "").some((row) => row.id === item.id), true);
  assert.equal(itemsInPlace(inv, "p-garage", "").some((row) => row.id === item.id), true);
});

test("revealNewInventoryItem state: filter and active search would hide a new row", () => {
  const inv = parseInventory({
    version: 2,
    places: [
      { id: "p-office", name: "Office", createdAt: at, updatedAt: at },
      { id: "p-garage", name: "Garage", createdAt: at, updatedAt: at },
    ],
    containers: [{
      id: "c-electrical",
      name: "Electrical box",
      placeId: "p-garage",
      needsPlace: false,
      createdAt: at,
      updatedAt: at,
    }],
    items: [],
  });
  const { item } = applyUpdate(inv, {
    name: "Two gang socket",
    location: "Electrical",
    stock: "plenty",
    forceNew: true,
  });
  const officeOnly = itemsInPlace(inv, "p-office", "");
  assert.equal(officeOnly.some((row) => row.id === item.id), false);
  assert.ok(itemsInPlace(inv, "", "").some((row) => row.id === item.id));
  assert.match(item.location, /Electrical box/);
});

test("new manual add survives gist merge against empty remote", () => {
  const inv = parseInventory({ version: 2, items: [], places: [], containers: [] });
  const { item } = applyUpdate(inv, {
    name: "Two gang socket",
    location: "Office",
    stock: "plenty",
    forceNew: true,
  });
  const merged = mergeInventories(
    inv,
    parseInventory({ version: 2, items: [], places: [], containers: [] }),
  );
  assert.ok(merged.items.some((row) => row.id === item.id && row.name === "Two gang socket"));
});