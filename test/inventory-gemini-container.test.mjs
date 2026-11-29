import test from "node:test";
import assert from "node:assert/strict";
import {
  aiChangeToProposal,
  validateUpdatePayload,
} from "../inventory-understand-schema.js";
import { parseInventory } from "../inventory.js";
import { moveContainerToPlace } from "../inventory-places.js";

test("validateUpdatePayload accepts container field", () => {
  const payload = validateUpdatePayload({
    changes: [{
      action: "add",
      item: "Tape",
      container: "Sticky stuff box",
      place: ["Walk-in"],
      stock: "plenty",
      note: "",
    }],
  });
  assert.equal(payload.changes[0].container, "Sticky stuff box");
  assert.deepEqual(payload.changes[0].place, ["Walk-in"]);
});

test("aiChangeToProposal maps container and place from Gemini", () => {
  const inv = parseInventory({
    version: 2,
    items: [],
    places: [{ id: "p1", name: "Walk-in", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }],
    containers: [],
  });
  const p = aiChangeToProposal({
    action: "add",
    item: "Tape",
    container: "sticky stuff box",
    place: ["Walk-in"],
    stock: "plenty",
    note: "",
  }, inv, "tape in the sticky stuff box in the walk-in");
  assert.match(p.containerText, /sticky stuff box/i);
  assert.match(p.placeText, /walk-in/i);
  assert.match(p.location, /Sticky stuff box · Walk-in/);
});

test("moveContainerToPlace clears needsPlace", () => {
  const inv = parseInventory({
    version: 2,
    items: [{ id: "i1", name: "Glue", containerId: "c1", stock: "plenty", updatedAt: "2026-01-01T00:00:00.000Z" }],
    places: [{ id: "p1", name: "Hall", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }],
    containers: [{
      id: "c1",
      name: "Kitchen drawer",
      placeId: null,
      needsPlace: true,
      legacyLocation: "Kitchen drawer",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    }],
  });
  moveContainerToPlace(inv, "c1", "p1");
  assert.equal(inv.containers[0].needsPlace, false);
  assert.match(inv.items[0].location, /Kitchen drawer · Hall/);
});

test("aiChangeToProposal: container only resolves stored room", () => {
  const inv = parseInventory({
    version: 2,
    items: [],
    places: [{ id: "p1", name: "Playroom", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }],
    containers: [{
      id: "c1",
      name: "Dad drawer",
      placeId: "p1",
      needsPlace: false,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    }],
  });
  const p = aiChangeToProposal({
    action: "move",
    item: "Tape",
    container: "Dad drawer",
    place: [],
    stock: "unchanged",
    note: "",
  }, inv, "put the tape in the dad drawer");
  assert.match(p.location, /Dad drawer · Playroom/);
  assert.equal(p.needsPlace, false);
});