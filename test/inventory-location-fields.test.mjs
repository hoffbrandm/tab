import test from "node:test";
import assert from "node:assert/strict";
import {
  entityMatchesQuery,
  suggestContainersForInput,
  locationNamesFromProposal,
  parseLegacyLocationParts,
  proposalHadSpokenLocation,
  clearResolvedLocationFromProposal,
} from "../inventory-places.js";
import { buildRulesAddProposal } from "../inventory-intent.js";
import { headNounConflict } from "../inventory-match.js";
import { parseInventory } from "../inventory.js";

const at = "2026-01-01T00:00:00.000Z";

const inv = parseInventory({
  version: 2,
  places: [{ id: "p-w", name: "Workshop", createdAt: at, updatedAt: at }],
  containers: [{
    id: "c-e",
    name: "Electrical spares box",
    placeId: "p-w",
    needsPlace: false,
    createdAt: at,
    updatedAt: at,
  }],
  items: [],
});

test("entityMatchesQuery matches word prefixes case-insensitively", () => {
  assert.equal(entityMatchesQuery("Electrical spares box", "Ele"), true);
  assert.equal(entityMatchesQuery("Workshop", "wor"), true);
  assert.equal(entityMatchesQuery("Kitchen", "gar"), false);
});

test("suggestContainersForInput finds Electrical spares box for Ele", () => {
  const rows = suggestContainersForInput(inv, "Ele", {}, 6);
  assert.equal(rows[0].name, "Electrical spares box");
  assert.equal(rows[0].placeName, "Workshop");
});

test("suggest label shows box and room but pick uses separate field values", () => {
  const rows = suggestContainersForInput(inv, "Ele", {}, 6);
  const row = rows[0];
  const uiLabel = `${row.name} · ${row.placeName}`;
  assert.equal(uiLabel, "Electrical spares box · Workshop");
  assert.ok(!row.name.includes("·"));
  assert.equal(row.placeName, "Workshop");
});

test("locationNamesFromProposal splits legacy box and room", () => {
  const names = locationNamesFromProposal(inv, null, {
    location: "Electrical spares box · Workshop",
  });
  assert.equal(names.containerName, "Electrical spares box");
  assert.equal(names.placeName, "Workshop");
});

test("parseLegacyLocationParts does not merge into one field value", () => {
  const parts = parseLegacyLocationParts("Electrical spares box · Workshop");
  assert.equal(parts.containerName, "Electrical spares box");
  assert.equal(parts.placeName, "Workshop");
});

test("headNounConflict rejects screws vs socket update match", () => {
  assert.equal(headNounConflict("plug socket screws", "Single gang plug socket"), true);
  assert.equal(headNounConflict("M3 screw", "M3 screw"), false);
});

test("short add with no place leaves room and box empty on confirm", () => {
  const seeded = parseInventory({
    ...inv,
    items: [{
      id: "sock",
      name: "Single gang plug socket",
      stock: "plenty",
      count: 2,
      containerId: "c-e",
      createdAt: at,
      updatedAt: at,
    }],
  });
  const said = "plug socket screws quite a few of them";
  const p = buildRulesAddProposal(said, seeded);
  p.pickId = "new";
  assert.equal(p.name, "Plug socket screws");
  assert.equal(proposalHadSpokenLocation(p), false);
  const names = locationNamesFromProposal(seeded, seeded.items[0], p);
  assert.equal(names.placeName, "");
  assert.equal(names.containerName, "");
  clearResolvedLocationFromProposal(p);
  assert.equal(p.containerId, null);
  assert.equal(p.placeId, null);
});