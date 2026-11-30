/**
 * Possible-duplicate pairs: dismissal persistence and qualifier-aware matching.
 */

import { normalise } from "./inventory-text.js";
import { itemQualifierConflict } from "./inventory-model-tokens.js";
import { itemSimilarityScore, normaliseItemKey } from "./inventory-match.js";

function cleanId(value) {
  return String(value ?? "").trim().slice(0, 80);
}

/** Stable key for a pair of item ids (order-independent). */
export function duplicatePairKey(idA, idB) {
  const a = cleanId(idA);
  const b = cleanId(idB);
  if (!a || !b || a === b) return "";
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

export function normaliseNotDuplicateEntry(entry) {
  if (!entry) return null;
  if (typeof entry === "string") {
    const [x, y] = entry.split(":").map(cleanId);
    if (!x || !y || x === y) return null;
    return { a: x < y ? x : y, b: x < y ? y : x, at: null };
  }
  if (typeof entry !== "object") return null;
  const key = duplicatePairKey(entry.a ?? entry.idA, entry.b ?? entry.idB);
  if (!key) return null;
  const [a, b] = key.split(":");
  const at = entry.at && /^\d{4}-\d{2}-\d{2}/.test(String(entry.at)) ? String(entry.at) : null;
  return { a, b, at };
}

export function parseNotDuplicates(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const out = [];
  for (const entry of raw) {
    const row = normaliseNotDuplicateEntry(entry);
    if (!row) continue;
    const key = duplicatePairKey(row.a, row.b);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
  }
  return out;
}

export function mergeNotDuplicatesLists(a = [], b = []) {
  const byKey = new Map();
  for (const row of [...parseNotDuplicates(a), ...parseNotDuplicates(b)]) {
    const key = duplicatePairKey(row.a, row.b);
    const held = byKey.get(key);
    if (!held || (row.at && (!held.at || row.at > held.at))) byKey.set(key, row);
    else if (!held) byKey.set(key, row);
  }
  return [...byKey.values()].sort((x, y) => (y.at || "").localeCompare(x.at || ""));
}

export function isPairDismissed(inventory, idA, idB) {
  const key = duplicatePairKey(idA, idB);
  if (!key) return false;
  return (inventory?.notDuplicates || []).some((row) => duplicatePairKey(row.a, row.b) === key);
}

export function recordNotDuplicate(inventory, idA, idB, { now = new Date() } = {}) {
  const row = normaliseNotDuplicateEntry({ a: idA, b: idB, at: now.toISOString() });
  if (!row) return inventory;
  const key = duplicatePairKey(row.a, row.b);
  inventory.notDuplicates = [
    ...(inventory.notDuplicates || []).filter((e) => duplicatePairKey(e.a, e.b) !== key),
    row,
  ];
  return inventory;
}

export function nearDuplicatePairs(inventory, { minScore = 0.88, limit = 5 } = {}) {
  const items = inventory?.items || [];
  const pairs = [];
  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      const a = items[i];
      const b = items[j];
      if (normaliseItemKey(a.name) === normaliseItemKey(b.name)) continue;
      if (itemQualifierConflict(a.name, b.name)) continue;
      if (isPairDismissed(inventory, a.id, b.id)) continue;
      const score = itemSimilarityScore(a.name, b);
      if (score >= minScore) pairs.push({ a, b, score: Number(score.toFixed(2)) });
    }
  }
  return pairs.sort((x, y) => y.score - x.score).slice(0, limit);
}

export function duplicateDisplayMeta(inventory, item) {
  const count = item.count != null ? String(item.count) : "";
  let room = "not set";
  let box = "not set";
  const container = item.containerId ? inventory.containers?.find((c) => c.id === item.containerId) : null;
  const place = item.placeId
    ? inventory.places?.find((p) => p.id === item.placeId)
    : (container?.placeId ? inventory.places?.find((p) => p.id === container.placeId) : null);
  if (place?.name) room = place.name;
  if (container?.name) box = container.name;
  else if (!place?.name && item.location) {
    const loc = String(item.location);
    if (loc.includes("›") || loc.includes(" · ")) {
      const parts = loc.split(/›|·/).map((p) => p.trim()).filter(Boolean);
      if (parts.length >= 2) {
        box = parts[0];
        room = parts[parts.length - 1];
      } else if (parts.length === 1) room = parts[0];
    } else if (loc && !/^(?:no place|not set)/i.test(loc)) {
      room = loc;
    }
  }
  if (/^(?:no place yet)$/i.test(room)) room = "not set";
  return { count, room, box };
}