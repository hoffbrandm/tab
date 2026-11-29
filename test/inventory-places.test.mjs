import test from "node:test";
import assert from "node:assert/strict";
import {
  formatItemLocation,
  moveContainerToPlace,
  parseLegacyLocationParts,
  resolveLocationOnProposal,
  upgradeInventoryModel,
} from "../inventory-places.js";
import { parseInventory, understandUpdate } from "../inventory.js";

const FAKE = {
  version: 1,
  items: [
    { id: "i1", name: "Tape", location: "Sticky stuff box in Walk-in", stock: "plenty", updatedAt: "2026-01-01T00:00:00.000Z" },
    { id: "i2", name: "Hooks", location: "Cupboard upstairs › X box", stock: "plenty", updatedAt: "2026-01-01T00:00:00.000Z" },
    { id: "i3", name: "Keys", location: "Hall", stock: "plenty", updatedAt: "2026-01-01T00:00:00.000Z" },
    { id: "i4", name: "Glue", location: "Kitchen drawer", stock: "plenty", updatedAt: "2026-01-01T00:00:00.000Z" },
  ],
};

test("parseLegacyLocationParts: container in place", () => {
  const got = parseLegacyLocationParts("Sticky stuff box in Walk-in");
  assert.equal(got.containerName, "Sticky stuff box");
  assert.equal(got.placeName, "Walk-in");
});

test("parseLegacyLocationParts: legacy arrow form", () => {
  const got = parseLegacyLocationParts("Cupboard upstairs › X box");
  assert.equal(got.containerName, "X box");
  assert.equal(got.placeName, "Cupboard upstairs");
});

test("upgradeInventoryModel migrates fake gist without losing legacy", () => {
  const inv = parseInventory(FAKE);
  assert.equal(inv.version, 2);
  assert.equal(inv.items[0].legacyLocation, "Sticky stuff box in Walk-in");
  assert.match(formatItemLocation(inv, inv.items[0]), /Sticky stuff box · Walk-in/);
  assert.equal(inv.items[2].placeId && !inv.items[2].containerId, true);
  const glue = inv.items.find((row) => row.name === "Glue");
  assert.ok(glue.containerId);
  const container = inv.containers.find((c) => c.id === glue.containerId);
  assert.equal(container.name, "Kitchen drawer");
  assert.equal(container.needsPlace, true);
  const stats = upgradeInventoryModel({ ...inv, version: 1, places: [], containers: [] });
  assert.equal(stats.itemsTotal, 4);
});

test("resolveLocationOnProposal: the electrical box picks existing container and garage", () => {
  const inv = parseInventory({
    version: 2,
    places: [{ id: "p1", name: "Garage", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }],
    containers: [{
      id: "c1",
      name: "Electrical box",
      placeId: "p1",
      needsPlace: false,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    }],
    items: [],
  });
  const proposal = { locationRaw: "in the electrical box", location: "the electrical box" };
  resolveLocationOnProposal(inv, proposal);
  assert.equal(proposal.pickContainerId, "c1");
  assert.equal(proposal.pickPlaceId, "p1");
  assert.equal(proposal.placeId, "p1");
  assert.equal(proposal.showContainerPicker, false);
  assert.equal(proposal.showPlacePicker, false);
  assert.match(proposal.location, /Electrical box · Garage/);
});

test("understandUpdate electrical box utterance does not offer container picker", () => {
  const inv = parseInventory({
    version: 2,
    places: [{ id: "p1", name: "Garage", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }],
    containers: [{
      id: "c1",
      name: "Electrical box",
      placeId: "p1",
      needsPlace: false,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    }],
    items: [],
  });
  const got = understandUpdate("Two gang socket in the electrical box, three of them", inv, {});
  assert.equal(got.pickContainerId, "c1");
  assert.equal(got.pickPlaceId, "p1");
  assert.equal(got.showContainerPicker, false);
  assert.equal(got.showPlacePicker, false);
  assert.equal(got.name, "Two gang socket");
  assert.equal(got.count, 3);
});

test("understandUpdate sticky box in walk-in", () => {
  const inv = parseInventory({
    items: [],
    places: [{ id: "p1", name: "Walk-in", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }],
    containers: [{ id: "c1", name: "Sticky stuff box", placeId: "p1", needsPlace: false, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }],
    version: 2,
  });
  const got = understandUpdate("Put the tape in the sticky stuff box in the walk-in", inv);
  assert.match(got.containerText || got.location, /sticky stuff box/i);
  assert.match(got.placeText || got.location, /walk-in/i);
});

test("moving container updates item display", () => {
  const inv = parseInventory(FAKE);
  const container = inv.containers.find((c) => /sticky/i.test(c.name));
  const place = inv.places.find((p) => /garage/i.test(p.name)) || { id: "pg", name: "Garage", createdAt: "2026-01-02T00:00:00.000Z", updatedAt: "2026-01-02T00:00:00.000Z" };
  if (!inv.places.find((p) => p.id === place.id)) inv.places.push(place);
  moveContainerToPlace(inv, container.id, place.id);
  const item = inv.items.find((row) => row.id === "i1");
  assert.match(item.location, /Sticky stuff box · Garage/);
});