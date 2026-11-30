import test from "node:test";
import assert from "node:assert/strict";
import { applyUpdate, parseInventory, shoppingList } from "../inventory.js";
import {
  DEFAULT_LOW_COUNT_THRESHOLD,
  inventoryValueTotals,
  itemNeedsBuying,
  itemsExpiringSoon,
  itemsLent,
} from "../inventory-extended.js";

const at = "2026-12-01T12:00:00.000Z";

test("minCount overrides default threshold for To buy", () => {
  const inv = parseInventory({
    version: 2,
    items: [
      { id: "a", name: "Demo cable", stock: "plenty", count: 4, minCount: 5, updatedAt: at, createdAt: at },
      { id: "b", name: "Demo tape", stock: "plenty", count: 4, updatedAt: at, createdAt: at },
    ],
    places: [],
    containers: [],
    deleted: [],
  });
  assert.equal(DEFAULT_LOW_COUNT_THRESHOLD, 5);
  assert.ok(itemNeedsBuying(inv.items[0]));
  assert.ok(itemNeedsBuying(inv.items[1]));
  assert.deepEqual(shoppingList(inv).map((i) => i.id).sort(), ["a", "b"]);
});

test("expiring soon within 30 days", () => {
  const inv = parseInventory({
    version: 2,
    items: [
      { id: "x", name: "Sealer tube", stock: "plenty", expiryDate: "2026-12-20", updatedAt: at, createdAt: at },
      { id: "y", name: "Glue", stock: "plenty", expiryDate: "2027-06-01", updatedAt: at, createdAt: at },
    ],
    places: [],
    containers: [],
    deleted: [],
  });
  const soon = itemsExpiringSoon(inv, { now: new Date("2026-12-01T12:00:00Z") });
  assert.deepEqual(soon.map((i) => i.id), ["x"]);
});

test("value totals by room", () => {
  const inv = parseInventory({
    version: 2,
    places: [{ id: "loft", name: "Loft", createdAt: at, updatedAt: at }],
    containers: [],
    items: [
      { id: "1", name: "Lamp", stock: "plenty", valuePence: 2500, placeId: "loft", updatedAt: at, createdAt: at },
      { id: "2", name: "Bulb", stock: "plenty", valuePence: 500, placeId: "loft", updatedAt: at, createdAt: at },
    ],
    deleted: [],
  });
  const t = inventoryValueTotals(inv);
  assert.equal(t.householdPence, 3000);
  assert.equal(t.byRoom[0].label, "Loft");
  assert.equal(t.byRoom[0].pence, 3000);
});

test("lending parse and clear via applyUpdate", () => {
  const inv = parseInventory({});
  applyUpdate(inv, { name: "Torque wrench", stock: "plenty", lentTo: "Alex", lentReturn: "2026-12-15" });
  assert.equal(itemsLent(inv).length, 1);
  applyUpdate(inv, { itemId: inv.items[0].id, name: "Torque wrench", stock: "plenty", lentTo: "" });
  assert.equal(itemsLent(inv).length, 0);
});