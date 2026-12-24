import test from "node:test";
import assert from "node:assert/strict";
import { parseInventory, applyUpdate, shoppingList } from "../inventory.js";
import {
  buildRunOutUpdate,
  itemOnToBuyList,
  runOutPriceToastMessage,
  shouldAutoFetchPriceOnRunOut,
} from "../inventory-run-out.js";
import { readAiSettings, writeAiSettings } from "../inventory-ai-settings.js";
import { lookupUkPriceEstimate } from "../inventory-price-ai.js";

const at = "2026-12-20T12:00:00.000Z";

function seedItem(overrides = {}) {
  return {
    id: "i1",
    name: "Demo glue",
    stock: "plenty",
    count: 4,
    createdAt: at,
    updatedAt: at,
    ...overrides,
  };
}

test("buildRunOutUpdate zeros count and sets stock out", () => {
  const change = buildRunOutUpdate(seedItem());
  assert.deepEqual(change, { itemId: "i1", name: "Demo glue", stock: "out", count: 0 });
});

test("applyUpdate keeps stock when only price changes", () => {
  const inv = parseInventory({ version: 2, items: [seedItem({ stock: "out" })], places: [], containers: [], deleted: [] });
  applyUpdate(inv, {
    itemId: "i1",
    priceEstimate: {
      amount_gbp: 3,
      range_low_gbp: 2,
      range_high_gbp: 4,
      checked_at: at,
      user_override: false,
      source_label: "AR bot (rough UK retail)",
    },
  });
  assert.equal(inv.items[0].stock, "out");
  assert.equal(inv.items[0].priceEstimate.amount_gbp, 3);
});

test("applyUpdate run out adds item to shopping list once", () => {
  const inv = parseInventory({ version: 2, items: [seedItem()], places: [], containers: [], deleted: [] });
  applyUpdate(inv, buildRunOutUpdate(inv.items[0]));
  assert.equal(inv.items[0].stock, "out");
  assert.equal(inv.items[0].count, 0);
  assert.ok(itemOnToBuyList(inv.items[0]));
  const list = shoppingList(inv);
  assert.equal(list.length, 1);
  assert.equal(list[0].id, "i1");
  applyUpdate(inv, buildRunOutUpdate(inv.items[0]));
  assert.equal(shoppingList(inv).length, 1);
});

test("shouldAutoFetchPriceOnRunOut respects cached estimate", () => {
  const memory = new Map();
  const storage = { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) };
  writeAiSettings(storage, { apiKey: "k", priceEstimates: true });
  const settings = readAiSettings(storage);
  const withPrice = seedItem({
    priceEstimate: {
      amount_gbp: 6,
      range_low_gbp: 5,
      range_high_gbp: 7,
      checked_at: new Date().toISOString(),
      user_override: false,
      source_label: "AR bot (rough UK retail)",
    },
  });
  assert.equal(shouldAutoFetchPriceOnRunOut(withPrice, settings).fetch, false);
  assert.equal(shouldAutoFetchPriceOnRunOut(seedItem(), settings).fetch, true);
  writeAiSettings(storage, { apiKey: "", priceEstimates: true });
  assert.equal(shouldAutoFetchPriceOnRunOut(seedItem(), readAiSettings(storage)).reason, "no-key");
});

test("runOutPriceToastMessage when price helper off", () => {
  assert.match(runOutPriceToastMessage("no-key"), /To buy/);
});

test("lookup failure does not block run-out data model", async () => {
  const inv = parseInventory({ version: 2, items: [seedItem()], places: [], containers: [], deleted: [] });
  applyUpdate(inv, buildRunOutUpdate(inv.items[0]));
  const result = await lookupUkPriceEstimate(inv.items[0], {
    settings: { apiKey: "k", priceEstimates: true, provider: "gemini" },
    fetchImpl: () => Promise.reject(new Error("offline")),
  });
  assert.equal(result.ok, false);
  assert.equal(inv.items[0].stock, "out");
  assert.equal(shoppingList(inv).length, 1);
});