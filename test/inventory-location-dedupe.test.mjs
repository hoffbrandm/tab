import test from "node:test";
import assert from "node:assert/strict";
import {
  dedupeInventoryLocations,
  locationEntityKey,
  resolveLocationOnProposal,
  upgradeInventoryModel,
} from "../inventory-places.js";
import { parseInventory } from "../inventory.js";

const at = "2026-01-01T00:00:00.000Z";

test("locationEntityKey normalises case, articles, and walk-in", () => {
  assert.equal(locationEntityKey("The Walk in"), locationEntityKey("walk-in"));
  assert.equal(locationEntityKey("  OFFICE  "), locationEntityKey("the office"));
});

test("dedupeInventoryLocations merges duplicate places and containers", () => {
  const inv = {
    version: 2,
    places: [
      { id: "p1", name: "Office", createdAt: at, updatedAt: at },
      { id: "p2", name: "the office", createdAt: at, updatedAt: "2026-02-01T00:00:00.000Z" },
      { id: "p3", name: "Walk-in", createdAt: at, updatedAt: at },
      { id: "p4", name: "Walk in", createdAt: at, updatedAt: at },
    ],
    containers: [
      { id: "c1", name: "Dad drawer", placeId: "p1", needsPlace: false, createdAt: at, updatedAt: at },
      { id: "c2", name: "dad drawer", placeId: "p2", needsPlace: false, createdAt: at, updatedAt: at },
      { id: "c3", name: "Sticky stuff box", placeId: "p3", needsPlace: false, createdAt: at, updatedAt: at },
      { id: "c4", name: "Sticky stuff box", placeId: "p4", needsPlace: false, createdAt: at, updatedAt: at },
    ],
    items: [
      { id: "i1", name: "Tape", containerId: "c2", stock: "plenty", updatedAt: at },
      { id: "i2", name: "Glue", containerId: "c4", stock: "plenty", updatedAt: at },
    ],
    deleted: [],
  };
  const { changed, placesMerged, containersMerged } = dedupeInventoryLocations(inv);
  assert.equal(changed, true);
  assert.ok(placesMerged >= 2);
  assert.ok(containersMerged >= 2);
  assert.equal(inv.places.length, 2);
  assert.equal(inv.containers.length, 2);
  assert.ok(inv.items.every((row) => ["c1", "c3"].includes(row.containerId) || inv.containers.some((c) => c.id === row.containerId)));
});

test("parseInventory twice does not grow place count after duped seed", () => {
  const duped = {
    version: 2,
    places: [
      { id: "p1", name: "Playroom", createdAt: at, updatedAt: at },
      { id: "p2", name: "playroom", createdAt: at, updatedAt: at },
    ],
    containers: [
      { id: "c1", name: "Dad drawer", placeId: "p1", needsPlace: false, createdAt: at, updatedAt: at },
      { id: "c2", name: "Dad drawer", placeId: "p2", needsPlace: false, createdAt: at, updatedAt: at },
    ],
    items: [],
    deleted: [],
  };
  const once = parseInventory(structuredClone(duped));
  const twice = parseInventory(JSON.parse(JSON.stringify(once)));
  assert.equal(once.places.length, 1);
  assert.equal(once.containers.length, 1);
  assert.equal(twice.places.length, 1);
  assert.equal(twice.containers.length, 1);
});

test("upgradeInventoryModel is idempotent on v2 data", () => {
  const inv = parseInventory({
    version: 2,
    places: [{ id: "p1", name: "Playroom", createdAt: at, updatedAt: at }],
    containers: [{
      id: "c1",
      name: "Dad drawer",
      placeId: "p1",
      needsPlace: false,
      createdAt: at,
      updatedAt: at,
    }],
    items: [{
      id: "i1",
      name: "Scissors",
      containerId: "c1",
      stock: "plenty",
      updatedAt: at,
    }],
  });
  const stats = upgradeInventoryModel(inv);
  assert.equal(stats.placesCreated ?? 0, 0);
  assert.equal(stats.containersCreated ?? 0, 0);
  assert.equal(inv.places.length, 1);
  assert.equal(inv.containers.length, 1);
});

test("resolveLocationOnProposal infers room from known container", () => {
  const inv = parseInventory({
    version: 2,
    places: [{ id: "p1", name: "Playroom", createdAt: at, updatedAt: at }],
    containers: [{
      id: "c1",
      name: "Dad drawer",
      placeId: "p1",
      needsPlace: false,
      createdAt: at,
      updatedAt: at,
    }],
    items: [],
  });
  const proposal = resolveLocationOnProposal(inv, {
    containerText: "Dad drawer",
    placeText: "",
    location: "",
    forceNewContainer: false,
  });
  assert.equal(proposal.placeId, "p1");
  assert.equal(proposal.needsPlace, false);
  assert.match(proposal.location, /Dad drawer · Playroom/);
});