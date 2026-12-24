/**
 * One-tap "Run out" — zero count, To buy (via stock out), optional UK price fetch.
 */

import { priceEstimatesEnabled } from "./inventory-ai-settings.js";
import { estimateNeedsRefresh } from "./inventory-price-estimate.js";
import { itemNeedsBuying } from "./inventory-extended.js";

/** Inventory change payload to mark an item run out. */
export function buildRunOutUpdate(item) {
  if (!item?.id) return null;
  return {
    itemId: item.id,
    name: item.name,
    stock: "out",
    count: 0,
  };
}

/**
 * Whether Run out should call the AR price bot (existing estimate rules).
 * Keeps manual overrides and fresh cached estimates.
 */
export function shouldAutoFetchPriceOnRunOut(item, settings) {
  if (!item) return { fetch: false, reason: "no-item" };
  if (!priceEstimatesEnabled(settings)) return { fetch: false, reason: "no-key" };
  const est = item.priceEstimate;
  if (est?.amount_gbp != null && !estimateNeedsRefresh(est)) {
    return { fetch: false, reason: "cached" };
  }
  return { fetch: true };
}

export function runOutPriceToastMessage(reason, code) {
  if (reason === "no-key") return "Price helper isn't set up — added to To buy.";
  if (reason === "cached") return null;
  return code === "bad-response" || code === "error"
    ? "Couldn't fetch a price — still on To buy."
    : "Couldn't fetch a price — still on To buy.";
}

export function itemOnToBuyList(item) {
  return itemNeedsBuying(item);
}