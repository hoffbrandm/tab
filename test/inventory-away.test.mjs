import test from "node:test";
import assert from "node:assert/strict";
import {
  applyUpdate,
  awayDisplayLabel,
  awaySearchText,
  clearItemAway,
  itemIsAway,
  itemsAway,
  itemsInPlace,
  parseInventory,
  searchItems,
} from "../inventory.js";

test("temporary away location filters and search", () => {
  const inv = parseInventory({
    version: 2,
    places: [{ id: "p1", name: "Loft", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }],
    containers: [
      { id: "c-home", name: "Home box", placeId: "p1", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" },
      { id: "c-away", name: "Site crate", placeId: "p1", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" },
    ],
    items: [{
      id: "i1",
      name: "Demo widget",
      placeId: "p1",
      containerId: "c-home",
      stock: "plenty",
      awayContainerId: "c-away",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    }],
    deleted: [],
    notDuplicates: [],
  });
  assert.ok(itemIsAway(inv.items[0]));
  assert.equal(awayDisplayLabel(inv, inv.items[0]), "Site crate");
  assert.ok(itemsInPlace(inv, "p1", "c-away").some((row) => row.id === "i1"));
  assert.ok(itemsInPlace(inv, "p1", "c-home").some((row) => row.id === "i1"));
  const found = searchItems(inv, { tokens: ["crate"], concepts: [], place: "", query: "crate", said: "" });
  assert.ok(found.results.some((row) => row.item.id === "i1"));
  clearItemAway(inv.items[0]);
  assert.equal(itemsAway(inv).length, 0);
});

test("applyUpdate sets away container", () => {
  const inv = parseInventory({
    version: 2,
    places: [{ id: "p1", name: "Garage", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }],
    containers: [{ id: "c1", name: "Van", placeId: "p1", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }],
    items: [{ id: "i1", name: "Drill", stock: "plenty", placeId: "p1", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }],
    deleted: [],
    notDuplicates: [],
  });
  applyUpdate(inv, { itemId: "i1", name: "Drill", stock: "plenty", awayContainerId: "c1" });
  assert.equal(inv.items[0].awayContainerId, "c1");
  assert.ok(awaySearchText(inv, inv.items[0]).includes("Van"));
});