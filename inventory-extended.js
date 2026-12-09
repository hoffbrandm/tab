/**
 * Extended item fields: low threshold, expiry, value, lending.
 * Synthetic test data only in tests — no real household fixtures.
 */

import { ensureContainer, ensurePlace, findContainer, findPlace } from "./inventory-places.js";
import { applyPriceEstimateField } from "./inventory-price-estimate.js";

/** Default when minCount is unset — matches legacy LOW_STOCK_COUNT_THRESHOLD. */
export const DEFAULT_LOW_COUNT_THRESHOLD = 5;

const MS_DAY = 86400000;

function cleanString(value, max) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

export function parseMinCount(raw) {
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(9999, Math.round(n)));
}

export function parseExpiryDate(raw) {
  const text = String(raw ?? "").trim();
  if (!text) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const t = Date.parse(`${text}T12:00:00.000Z`);
  return Number.isNaN(t) ? null : text;
}

export function parseValuePence(raw) {
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(99_999_999, Math.round(n)));
}

export function parseLentTo(raw) {
  const text = cleanString(raw, 60);
  return text || null;
}

export function parseLentReturn(raw) {
  return parseExpiryDate(raw);
}

export function parsePhotoId(raw) {
  const id = String(raw ?? "").trim();
  if (!id || id.length > 80) return null;
  return /^ph-[\w-]+$/.test(id) ? id : null;
}

/** The photo-scan thumbnail an item was saved from (inventory-scans.json). */
export function parseScanPhotoId(raw) {
  const id = String(raw ?? "").trim();
  if (!id || id.length > 80) return null;
  return /^sc-[\w-]+$/.test(id) ? id : null;
}

function parseRefId(raw) {
  const id = String(raw ?? "").trim();
  if (!id || id === "__new__") return null;
  return id.length <= 80 ? id : null;
}

export function parseAwayPlaceId(raw) {
  return parseRefId(raw);
}

export function parseAwayContainerId(raw) {
  return parseRefId(raw);
}

/** Apply extended fields from a raw item or change payload onto a model item. */
export function applyExtendedItemFields(item, source = {}) {
  if (source.minCount !== undefined) item.minCount = parseMinCount(source.minCount);
  else if (source.minCount == null && "minCount" in source) item.minCount = null;
  if ("expiryDate" in source) item.expiryDate = parseExpiryDate(source.expiryDate);
  if ("valuePence" in source) item.valuePence = parseValuePence(source.valuePence);
  if ("lentTo" in source) {
    const lent = parseLentTo(source.lentTo);
    item.lentTo = lent;
    if (!lent) item.lentReturn = null;
    else if ("lentReturn" in source) item.lentReturn = parseLentReturn(source.lentReturn);
  } else if ("lentReturn" in source && item.lentTo) {
    item.lentReturn = parseLentReturn(source.lentReturn);
  }
  if ("minCount" in source && source.minCount === null) item.minCount = null;
  if ("valuePence" in source && (source.valuePence === null || source.valuePence === "")) item.valuePence = null;
  if ("scanPhotoId" in source) item.scanPhotoId = parseScanPhotoId(source.scanPhotoId);
  if ("photoId" in source) item.photoId = parsePhotoId(source.photoId);
  if (source.photoId === null || source.photoId === "") item.photoId = null;
  if ("awayPlaceId" in source) item.awayPlaceId = parseAwayPlaceId(source.awayPlaceId);
  if ("awayContainerId" in source) item.awayContainerId = parseAwayContainerId(source.awayContainerId);
  if (source.awayPlaceId === "" || source.awayPlaceId === null) item.awayPlaceId = null;
  if (source.awayContainerId === "" || source.awayContainerId === null) item.awayContainerId = null;
  applyPriceEstimateField(item, source);
}

export function itemLowThreshold(item) {
  if (item?.minCount != null) return item.minCount;
  return DEFAULT_LOW_COUNT_THRESHOLD;
}

/** Whether the item should appear on To buy (stock or count threshold). */
export function itemNeedsBuying(item) {
  if (!item) return false;
  if (item.stock === "out" || item.stock === "low") return true;
  if (item.count == null) return false;
  return item.count <= itemLowThreshold(item);
}

export function shoppingListFromItems(items) {
  const rank = { out: 0, low: 1, count: 2 };
  return items
    .filter(itemNeedsBuying)
    .map((item) => ({
      item,
      reason: item.stock === "out" ? "out"
        : item.stock === "low" ? "low"
          : "count",
    }))
    .sort((a, b) => {
      const ra = rank[a.reason] ?? 2;
      const rb = rank[b.reason] ?? 2;
      if (ra !== rb) return ra - rb;
      return a.item.name.localeCompare(b.item.name);
    })
    .map((row) => row.item);
}

export function daysUntilExpiry(expiryDate, now = new Date()) {
  if (!expiryDate) return null;
  const end = Date.parse(`${expiryDate}T23:59:59.000Z`);
  if (Number.isNaN(end)) return null;
  return Math.ceil((end - now.getTime()) / MS_DAY);
}

export function itemExpiringSoon(item, { withinDays = 30, now = new Date() } = {}) {
  const days = daysUntilExpiry(item?.expiryDate, now);
  if (days == null) return false;
  return days >= 0 && days <= withinDays;
}

export function itemsExpiringSoon(inventory, options = {}) {
  return (inventory?.items || []).filter((item) => itemExpiringSoon(item, options))
    .sort((a, b) => (a.expiryDate || "").localeCompare(b.expiryDate || ""));
}

export function itemsLent(inventory) {
  return (inventory?.items || []).filter((item) => item.lentTo)
    .sort((a, b) => (a.lentReturn || "9999").localeCompare(b.lentReturn || "9999"));
}

export function clearItemLending(item) {
  item.lentTo = null;
  item.lentReturn = null;
}

export function itemIsAway(item) {
  return Boolean(item?.awayContainerId || item?.awayPlaceId);
}

export function itemsAway(inventory) {
  return (inventory?.items || []).filter(itemIsAway)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function clearItemAway(item) {
  item.awayPlaceId = null;
  item.awayContainerId = null;
}

export function awayDisplayLabel(inventory, item) {
  if (!item) return "";
  if (item.awayContainerId) {
    const box = findContainer(inventory, item.awayContainerId);
    return box?.name || "Box";
  }
  if (item.awayPlaceId) {
    return findPlace(inventory, item.awayPlaceId)?.name || "Room";
  }
  return "";
}

/** Extra location text for search (home location stays on item.location). */
export function applyAwayLocationChange(inventory, item, change, at) {
  if (change.clearAway) {
    clearItemAway(item);
    return;
  }
  if (change.awayContainerId) {
    item.awayContainerId = change.awayContainerId;
    item.awayPlaceId = null;
    return;
  }
  if (change.awayContainerName) {
    let place = change.awayPlaceId ? findPlace(inventory, change.awayPlaceId) : null;
    if (!place && change.awayPlaceName) place = ensurePlace(inventory, change.awayPlaceName, at);
    const container = ensureContainer(inventory, {
      name: change.awayContainerName,
      placeId: place?.id || null,
      needsPlace: !place,
    }, at);
    item.awayContainerId = container.id;
    item.awayPlaceId = null;
    return;
  }
  if (change.awayPlaceId) {
    item.awayPlaceId = change.awayPlaceId;
    item.awayContainerId = null;
    return;
  }
  if (change.awayPlaceName) {
    const place = ensurePlace(inventory, change.awayPlaceName, at);
    item.awayPlaceId = place.id;
    item.awayContainerId = null;
  }
}

export function awaySearchText(inventory, item) {
  if (!itemIsAway(item)) return "";
  const box = item.awayContainerId ? findContainer(inventory, item.awayContainerId) : null;
  const room = item.awayPlaceId
    ? findPlace(inventory, item.awayPlaceId)
    : (box?.placeId ? findPlace(inventory, box.placeId) : null);
  if (room && box) return `${room.name} › ${box.name}`;
  if (box) return box.name;
  if (room) return room.name;
  return "";
}

export function inventoryValueTotals(inventory) {
  const byPlace = new Map();
  let householdPence = 0;
  for (const item of inventory?.items || []) {
    const pence = item.valuePence;
    if (pence == null || pence <= 0) continue;
    householdPence += pence;
    const placeId = item.placeId
      || (item.containerId
        ? inventory.containers?.find((c) => c.id === item.containerId)?.placeId
        : null);
    const key = placeId || "";
    const label = placeId ? (findPlace(inventory, placeId)?.name || "Unknown room") : "No room";
    const row = byPlace.get(key) || { placeId: key || null, label, pence: 0 };
    row.pence += pence;
    byPlace.set(key, row);
  }
  const byRoom = [...byPlace.values()].sort((a, b) => b.pence - a.pence || a.label.localeCompare(b.label));
  return { householdPence, byRoom };
}