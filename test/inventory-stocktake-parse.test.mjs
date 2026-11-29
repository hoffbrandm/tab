import test from "node:test";
import assert from "node:assert/strict";
import { understandUpdate, parseInventory } from "../inventory.js";
import { formatDisplayName } from "../inventory-text.js";
import { deleteContainer, mergePlacesAndContainers } from "../inventory-places.js";
import { mergeInventories, recordInventoryTombstone } from "../inventory.js";

test("2.5 mm cable keeps the size in the item name", () => {
  const got = understandUpdate("2.5 mm electrical cable in the workshop", parseInventory({}));
  assert.match(got.name, /2\.5/i);
  assert.match(got.name, /mm/i);
  assert.match(got.name, /cable/i);
  assert.ok(!/^2$/i.test(got.name.trim()));
});

test("count is not duplicated into About N left note", () => {
  const got = understandUpdate("we have five RJ45 connectors in the network box", parseInventory({}));
  assert.equal(got.count, 5);
  assert.equal(got.note, "");
});

test("loads and lots set plenty stock", () => {
  const plenty = understandUpdate("ethernet switch in the cupboard, we've got loads", parseInventory({}));
  assert.equal(plenty.stock, "plenty");
  const lots = understandUpdate("timer plug in the kitchen, lots left", parseInventory({}));
  assert.equal(lots.stock, "plenty");
});

test("quantity of them stripped from item name", () => {
  const got = understandUpdate("four of them RJ45 patch cables in the loft", parseInventory({}));
  assert.ok(!/\bof them\b/i.test(got.name));
  assert.equal(got.count, 4);
});

test("RJ45 and Cat 5 casing in formatDisplayName", () => {
  assert.equal(formatDisplayName("male rj45 plug"), "Male RJ45 plug");
  assert.equal(formatDisplayName("cat 5 cable"), "Cat 5 cable");
  assert.equal(formatDisplayName("Short Cat 5 cable"), "Short Cat 5 cable");
  assert.equal(formatDisplayName("patch cat 5e lead"), "Patch Cat 5e lead");
  assert.equal(formatDisplayName("long cat 6 run"), "Long Cat 6 run");
  assert.equal(formatDisplayName("2.5 mm wire"), "2.5 mm wire");
});

test("deleted container stays deleted after merge", () => {
  const at = "2026-11-29T12:00:00.000Z";
  const local = parseInventory({
    places: [{ id: "p1", name: "Workshop", createdAt: at, updatedAt: at }],
    containers: [{ id: "c-old", name: "Spare box", placeId: "p1", createdAt: at, updatedAt: at }],
    items: [],
    deleted: [],
  });
  deleteContainer(local, "c-old", { now: new Date(at) });
  const remote = parseInventory({
    places: [{ id: "p1", name: "Workshop", createdAt: at, updatedAt: at }],
    containers: [{ id: "c-old", name: "Spare box", placeId: "p1", createdAt: at, updatedAt: "2026-11-28T12:00:00.000Z" }],
    items: [],
    deleted: [],
  });
  const merged = mergeInventories(local, remote);
  assert.ok(!merged.containers.some((c) => c.id === "c-old"));
});