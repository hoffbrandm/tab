import test from "node:test";
import assert from "node:assert/strict";
import { applyUpdate, parseInventory } from "../inventory.js";
import { findExistingByName } from "../inventory-match.js";

test("fuzzy 0.78+ would merge without forceNew (Plug socket → Male plug socket)", () => {
  const inv = parseInventory({});
  applyUpdate(inv, { name: "Male plug socket", stock: "plenty", count: 3, forceNew: true });
  const hit = findExistingByName(inv, "Plug socket");
  assert.ok(hit && hit.score >= 0.78);
  const silent = applyUpdate(parseInventory({ items: [...inv.items] }), {
    name: "Plug socket",
    stock: "plenty",
    count: 5,
    forceNew: false,
  });
  assert.equal(silent.item.id, inv.items[0].id);
  assert.equal(silent.item.count, 5);
});

test("manual add path uses forceNew so Plug socket stays a second item", () => {
  const inv = parseInventory({});
  applyUpdate(inv, { name: "Male plug socket", stock: "plenty", count: 3, forceNew: true });
  const second = applyUpdate(inv, {
    name: "Plug socket",
    stock: "plenty",
    count: 5,
    forceNew: true,
  });
  assert.equal(inv.items.length, 2);
  assert.notEqual(second.item.id, inv.items[0].id);
  assert.equal(inv.items[0].count, 3);
  assert.equal(second.item.count, 5);
});

test("voice update still merges when pickId is the existing item", () => {
  const inv = parseInventory({});
  const first = applyUpdate(inv, { name: "Male plug socket", stock: "plenty", forceNew: true });
  const updated = applyUpdate(inv, {
    itemId: first.item.id,
    name: "Male plug socket",
    stock: "low",
    count: 2,
  });
  assert.equal(inv.items.length, 1);
  assert.equal(updated.item.stock, "low");
  assert.equal(updated.item.count, 2);
});