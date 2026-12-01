import test from "node:test";
import assert from "node:assert/strict";
import {
  ESTIMATE_SOURCE_MANUAL,
  formatEstimateChip,
  formatGbp,
  parseGbpField,
  parsePriceEstimate,
  roundEstimateGbp,
  shoppingEstimateTotal,
} from "../inventory-price-estimate.js";
import { lookupUkPriceEstimate, validatePricePayload } from "../inventory-price-ai.js";
import { applyExtendedItemFields } from "../inventory-extended.js";

test("roundEstimateGbp clamps and rounds", () => {
  assert.equal(roundEstimateGbp(4.6), 4.6);
  assert.equal(roundEstimateGbp(4.567), 4.57);
  assert.equal(roundEstimateGbp(-1), null);
  assert.equal(roundEstimateGbp("5"), 5);
});

test("parsePriceEstimate normalises override", () => {
  const est = parsePriceEstimate({
    amount_gbp: 5.2,
    range_low_gbp: 3,
    range_high_gbp: 8,
    source_label: "AR bot (rough UK retail)",
    checked_at: "2026-12-01T12:00:00.000Z",
    user_override: false,
  });
  assert.equal(est.amount_gbp, 5.2);
  assert.equal(est.range_low_gbp, 3);
  assert.equal(est.range_high_gbp, 8);
  assert.equal(formatEstimateChip(est), "~£5.20");
});

test("manual override merge", () => {
  const est = parsePriceEstimate({
    amount_gbp: 12,
    source_label: ESTIMATE_SOURCE_MANUAL,
    user_override: true,
    checked_at: "2026-12-01T12:00:00.000Z",
  });
  assert.equal(est.user_override, true);
  assert.equal(formatGbp(est.amount_gbp), "£12");
});

test("shoppingEstimateTotal sums to-buy items only", () => {
  const items = [
    { priceEstimate: { amount_gbp: 5 } },
    { priceEstimate: { amount_gbp: 3.5 } },
    {},
  ];
  const t = shoppingEstimateTotal(items);
  assert.equal(t.withEstimate, 2);
  assert.equal(t.itemCount, 3);
  assert.equal(t.total_gbp, 8.5);
});

test("validatePricePayload from model JSON", () => {
  const est = validatePricePayload({ amount_gbp: 4.8, range_low_gbp: 3, range_high_gbp: 7 });
  assert.ok(est);
  assert.equal(est.amount_gbp, 4.8);
  assert.equal(est.user_override, false);
});

test("parseGbpField accepts £ prefix", () => {
  assert.equal(parseGbpField("£12.50"), 12.5);
});

test("applyExtendedItemFields stores estimate on item", () => {
  const item = { name: "Demo" };
  applyExtendedItemFields(item, {
    priceEstimate: {
      amount_gbp: 7,
      source_label: ESTIMATE_SOURCE_MANUAL,
      checked_at: "2026-12-01T12:00:00.000Z",
      user_override: true,
    },
  });
  assert.equal(item.priceEstimate.amount_gbp, 7);
  assert.equal(item.priceEstimate.user_override, true);
});

test("lookupUkPriceEstimate returns cached without fetch", async () => {
  const item = {
    name: "Demo tape",
    priceEstimate: {
      amount_gbp: 4,
      checked_at: new Date().toISOString(),
      user_override: false,
      source_label: "AR bot (rough UK retail)",
    },
  };
  const result = await lookupUkPriceEstimate(item, {
    settings: { apiKey: "test-key", priceEstimates: true, provider: "gemini" },
    fetchImpl: () => Promise.reject(new Error("network blocked")),
  });
  assert.equal(result.ok, true);
  assert.equal(result.cached, true);
});