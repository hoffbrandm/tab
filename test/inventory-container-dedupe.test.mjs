import test from "node:test";
import assert from "node:assert/strict";
import {
  containerSemanticKey,
  ensureContainer,
  resolveLocationOnProposal,
  dedupeInventoryLocations,
} from "../inventory-places.js";
import { parseInventory } from "../inventory.js";

const at = "2026-11-29T12:00:00.000Z";

function garageInv(name = "Electrical spares box") {
  return parseInventory({
    version: 2,
    places: [{ id: "p1", name: "Garage", createdAt: at, updatedAt: at }],
    containers: [{
      id: "c1",
      name,
      placeId: "p1",
      needsPlace: false,
      createdAt: at,
      updatedAt: at,
    }],
    items: [],
    deleted: [],
  });
}

const ELECTRICAL_VARIANTS = [
  "electrical spare box",
  "electrical spare parts",
  "electrical spare parts box",
  "electrical box",
  "electrical spares box",
  "the electrical spare box",
];

for (const spoken of ELECTRICAL_VARIANTS) {
  test(`resolve picks Electrical spares box for “${spoken}”`, () => {
    const inv = garageInv();
    const proposal = { locationRaw: `in ${spoken}`, location: spoken };
    resolveLocationOnProposal(inv, proposal);
    assert.equal(proposal.pickContainerId, "c1");
    assert.equal(proposal.showContainerPicker, false);
  });
}

const ETHERNET_VARIANTS = ["ethanet box", "e ethanet box", "ethernet box"];

test("ensureContainer semantic match for ethernet family", () => {
  const inv = parseInventory({
    version: 2,
    places: [{ id: "p1", name: "Office", createdAt: at, updatedAt: at }],
    containers: [{
      id: "e1",
      name: "Ethernet box",
      placeId: "p1",
      needsPlace: false,
      createdAt: at,
      updatedAt: at,
    }],
    items: [],
  });
  for (const label of ETHERNET_VARIANTS) {
    const c = ensureContainer(inv, { name: label, placeId: "p1" }, at);
    assert.equal(c.id, "e1", label);
  }
  assert.equal(inv.containers.length, 1);
});

test("containerSemanticKey aligns electrical variants", () => {
  const canon = containerSemanticKey("Electrical spares box");
  for (const v of ELECTRICAL_VARIANTS) {
    assert.equal(containerSemanticKey(v), canon, v);
  }
});

test("parse and dedupe collapse near-duplicate electrical boxes to one", () => {
  const inv = parseInventory({
    version: 2,
    places: [{ id: "p1", name: "Garage", createdAt: at, updatedAt: at }],
    containers: [
      { id: "a", name: "Electrical box", placeId: "p1", needsPlace: false, createdAt: at, updatedAt: at },
      { id: "b", name: "Electrical spare parts", placeId: "p1", needsPlace: false, createdAt: at, updatedAt: "2026-11-28T12:00:00.000Z" },
      { id: "c", name: "Electrical spares box", placeId: "p1", needsPlace: false, createdAt: at, updatedAt: "2026-11-27T12:00:00.000Z" },
    ],
    items: [],
  });
  assert.equal(inv.containers.length, 1);
  assert.equal(containerSemanticKey(inv.containers[0].name), containerSemanticKey("Electrical spares box"));
  const raw = {
    version: 2,
    places: [{ id: "p1", name: "Garage", createdAt: at, updatedAt: at }],
    containers: [
      { id: "a", name: "Electrical box", placeId: "p1", needsPlace: false, createdAt: at, updatedAt: at },
      { id: "b", name: "Electrical spare parts", placeId: "p1", needsPlace: false, createdAt: at, updatedAt: "2026-11-28T12:00:00.000Z" },
      { id: "c", name: "Electrical spares box", placeId: "p1", needsPlace: false, createdAt: at, updatedAt: "2026-11-27T12:00:00.000Z" },
    ],
    items: [],
    deleted: [],
  };
  const { containersMerged } = dedupeInventoryLocations(raw, { now: new Date(at) });
  assert.ok(containersMerged >= 2);
  assert.equal(raw.containers.length, 1);
});