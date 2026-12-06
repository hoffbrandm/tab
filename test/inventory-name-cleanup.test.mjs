import test from "node:test";
import assert from "node:assert/strict";
import {
  stripQuantityPhrasesFromName,
  extractQuantityCount,
  cleanupItemNames,
  matchLabelForItem,
} from "../inventory-name-cleanup.js";
import { understandUpdate, applyUpdate, emptyInventory, parseInventory } from "../inventory.js";
import { buildRulesAddProposal } from "../inventory-intent.js";
import { syncItemLocationFields } from "../inventory-places.js";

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

test("quite a few of them is stripped from the item name", () => {
  assert.equal(
    stripQuantityPhrasesFromName("Plug socket screws quite a few of them"),
    "Plug socket screws",
  );
});

test("extractQuantityCount handles a couple and a dozen", () => {
  assert.equal(extractQuantityCount("we have a couple of them"), 2);
  assert.equal(extractQuantityCount("a dozen in the tub"), 12);
});

test("buildRulesAddProposal: plug socket screws quite a few", () => {
  const inv = inventoryFixtureElectrical();
  inv.places.push({ id: "p-work", name: "Workshop", createdAt: at, updatedAt: at });
  inv.containers.push({
    id: "c-spares",
    name: "Electrical spares box",
    placeId: "p-work",
    needsPlace: false,
    createdAt: at,
    updatedAt: at,
  });
  inv.items.push({
    id: "sock",
    name: "Single gang plug socket",
    stock: "plenty",
    count: 2,
    containerId: "c-spares",
    placeId: null,
    location: "",
    aliases: [],
    history: [],
    createdAt: at,
    updatedAt: at,
  });
  syncItemLocationFields(inv);
  const p = buildRulesAddProposal("plug socket screws quite a few of them", inv);
  assert.equal(p.name, "Plug socket screws");
  assert.equal(p.stock, "plenty");
  assert.equal(p.count, null);
  assert.equal(p.placeId, null);
  assert.equal(p.containerId, null);
});

test("buildRulesAddProposal: screws in box in workshop with quite a few", () => {
  const inv = inventoryFixtureElectrical();
  inv.places.push({ id: "p-work", name: "Workshop", createdAt: at, updatedAt: at });
  inv.containers.push({
    id: "c-spares",
    name: "Electrical spares box",
    placeId: "p-work",
    needsPlace: false,
    createdAt: at,
    updatedAt: at,
  });
  syncItemLocationFields(inv);
  const said = "plug socket screws in the electrical spares box in the workshop, quite a few";
  const p = buildRulesAddProposal(said, inv);
  assert.equal(p.name, "Plug socket screws");
  assert.equal(p.stock, "plenty");
  assert.equal(p.count, null);
  assert.equal(p.placeId, "p-work");
  assert.equal(p.containerId, "c-spares");
});

test("strip trailing object pronouns in varied order", () => {
  assert.equal(stripQuantityPhrasesFromName("Hooks them"), "Hooks");
  assert.equal(stripQuantityPhrasesFromName("Hooks of them"), "Hooks");
  assert.equal(stripQuantityPhrasesFromName("Hooks of 'em"), "Hooks");
});

test("buildRulesAddProposal: kitchen cabinet feet 12 in wheels box in workshop", () => {
  const inv = inventoryFixtureElectrical();
  inv.places.push({ id: "p-work", name: "Workshop", createdAt: at, updatedAt: at });
  inv.containers.push(
    {
      id: "c-wf",
      name: "Wheels and feet box",
      placeId: "p-work",
      needsPlace: false,
      createdAt: at,
      updatedAt: at,
    },
    {
      id: "c-eth",
      name: "Ethernet box",
      placeId: "p-wi",
      needsPlace: false,
      createdAt: at,
      updatedAt: at,
    },
  );
  inv.places.push({ id: "p-wi", name: "Walk-in", createdAt: at, updatedAt: at });
  syncItemLocationFields(inv);
  const said = "Kitchen cabinet feet 12 in the wheels and feet box in the Workshop";
  const p = buildRulesAddProposal(said, inv);
  assert.equal(p.name, "Kitchen cabinet feet");
  assert.equal(p.count, 12);
  assert.equal(p.showContainerPicker, false);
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