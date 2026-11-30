import test from "node:test";
import assert from "node:assert/strict";
import {
  mergeInventories,
  parseInventory,
} from "../inventory.js";
import {
  duplicatePairKey,
  isPairDismissed,
  nearDuplicatePairs,
  parseNotDuplicates,
  recordNotDuplicate,
} from "../inventory-duplicates.js";
import { itemQualifierConflict } from "../inventory-model-tokens.js";

const at = "2026-11-29T12:00:00.000Z";

function inv(items, notDuplicates = []) {
  return parseInventory({
    version: 2,
    places: [],
    containers: [],
    items: items.map((row) => ({ ...row, createdAt: at, updatedAt: at, stock: row.stock || "plenty" })),
    deleted: [],
    notDuplicates,
  });
}

test("duplicatePairKey is order-independent", () => {
  assert.equal(duplicatePairKey("b", "a"), "a:b");
  assert.equal(duplicatePairKey("a", "b"), "a:b");
});

test("parseNotDuplicates accepts string keys and objects", () => {
  const rows = parseNotDuplicates(["x:y", { a: "p", b: "q", at }]);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], { a: "x", b: "y", at: null });
  assert.equal(rows[1].a, "p");
  assert.equal(rows[1].b, "q");
});

test("recordNotDuplicate persists through parse and merge", () => {
  let inventory = inv([
    { id: "a", name: "Ethernet cable" },
    { id: "b", name: "Ethernet cables" },
  ]);
  recordNotDuplicate(inventory, "a", "b", { now: new Date(at) });
  assert.ok(isPairDismissed(inventory, "a", "b"));
  const round = parseInventory(JSON.parse(JSON.stringify(inventory)));
  assert.ok(isPairDismissed(round, "a", "b"));
  const merged = mergeInventories(inventory, { version: 2, items: [], places: [], containers: [], deleted: [], notDuplicates: [] });
  assert.ok(isPairDismissed(merged, "a", "b"));
});

test("dismissed pairs are not suggested", () => {
  const inventory = inv(
    [
      { id: "a", name: "Velcro strip" },
      { id: "b", name: "Velcro strips" },
    ],
    [{ a: "a", b: "b", at }],
  );
  assert.equal(nearDuplicatePairs(inventory).length, 0);
});

test("qualifier conflicts block near-duplicate suggestions", () => {
  const pairs = [
    ["Male plug socket", "Female plug socket"],
    ["Switched flex outlet", "Unswitched flex outlet"],
    ["Pass-through powerline adapter", "Non pass-through powerline adapter"],
    ["Single gang switch", "Double gang switch"],
    ["Plug-in night light", "Wall mounted night light"],
  ];
  for (const [a, b] of pairs) {
    assert.ok(itemQualifierConflict(a, b), `${a} vs ${b}`);
    const inventory = inv([
      { id: "1", name: a },
      { id: "2", name: b },
    ]);
    assert.equal(nearDuplicatePairs(inventory).length, 0, `${a} / ${b}`);
  }
});

test("similar names without qualifiers can still pair", () => {
  const inventory = inv([
    { id: "a", name: "Picture hook (small)" },
    { id: "b", name: "Small picture hook" },
  ]);
  assert.ok(nearDuplicatePairs(inventory).length >= 1);
});