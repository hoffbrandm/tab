import test from "node:test";
import assert from "node:assert/strict";
import {
  stripQuantityPhrasesFromName,
  extractQuantityCount,
  cleanupItemNames,
  matchLabelForItem,
} from "../inventory-name-cleanup.js";
import { understandUpdate, applyUpdate, emptyInventory, parseInventory } from "../inventory.js";

const at = "2026-01-01T00:00:00.000Z";

function inventoryFixtureElectrical() {
  return parseInventory({
    version: 2,
    places: [{ id: "p-garage", name: "Garage", createdAt: at, updatedAt: at }],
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
}

test("stripQuantityPhrasesFromName removes stock phrases", () => {
  assert.equal(stripQuantityPhrasesFromName("Two gang socket we've got three of them left"), "Two gang socket");
  assert.equal(stripQuantityPhrasesFromName("Hooks we have only a couple of them"), "Hooks");
});

test("extractQuantityCount from utterance", () => {
  assert.equal(extractQuantityCount("we've got three of them in the box"), 3);
  assert.equal(extractQuantityCount("about 8 left"), 8);
});

test("cleanupItemNames migrates polluted names and backfills count", () => {
  const inv = structuredClone(emptyInventory());
  inv.items.push({
    id: "a",
    name: "Picture hooks we have three of them",
    stock: "plenty",
    note: "About 3 left",
    location: "",
    aliases: [],
    history: [],
    createdAt: 1,
    updatedAt: 1,
  });
  const n = cleanupItemNames(inv);
  assert.equal(n, 1);
  assert.equal(inv.items[0].name, "Picture hooks");
  assert.equal(inv.items[0].count, 3);
});

test("matchLabelForItem ignores pollution on stored name", () => {
  const item = { name: "Sockets we've only got two left" };
  assert.equal(matchLabelForItem(item), "Sockets");
});

test("understandUpdate: two gang socket with count and electrical box", () => {
  const inv = inventoryFixtureElectrical();
  const said = "Two gang socket, we've got three of them, they're in the electrical box";
  const p = understandUpdate(said, inv, {});
  assert.equal(p.name, "Two gang socket");
  assert.equal(p.count, 3);
  assert.match(p.location || p.containerText || "", /electrical/i);
});

test("applyUpdate persists count on new item", () => {
  const inv = emptyInventory();
  const { item } = applyUpdate(inv, {
    name: "Fuse",
    stock: "plenty",
    count: 5,
    location: "Cupboard",
  });
  assert.equal(item.count, 5);
});